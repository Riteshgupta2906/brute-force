
// src/content/messageListener.js
import useStore from '../store/useStore';
import useKeysStore from '../store/keysStore';
import { saveAcceptedSolution, checkSolutionHashExists } from '../services/supabase';

console.log('[LeetCode AI] Initializing message listener...');

// Listen for messages from injected script
window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  
  if (event.data.type === 'LEETCODE_AI_QUESTION_DATA') {
    const questionData = event.data.payload;
    console.log('[LeetCode AI] 📦 Question Data Received:', questionData);
    
    // Update Zustand store (this automatically persists to chrome.storage)
    useStore.getState().setQuestion(questionData);

    const state = useStore.getState();
    if (state.supabase?.enabled && state.fetchCloudSolutions) {
      state.fetchCloudSolutions(questionData.questionId);
    }
    
    console.log('[LeetCode AI] Question Summary:', {
      title: questionData.title,
      difficulty: questionData.difficulty,
      topics: questionData.topicTags?.map(t => t.name).join(', '),
      hintsCount: questionData.hints?.length || 0
    });
  }

  if (event.data.type === 'LEETCODE_AI_SOLUTIONS') {
    const { questionId, solutions } = event.data.payload;
    console.log('[LeetCode AI] 📦 User Solutions Received:', Object.keys(solutions));
    
    useStore.getState().setUserSolutions(questionId, solutions);
    // don't set loadingSolutions false here because we might still be fetching API solutions
    // Actually we should probably have separate loading states or just ignore it for background.
    // Let's keep loading separate or shared? 
    // If I use one `loadingSolutions` for both, it might flicker.
    // The store has `loadingSolutions`. 
    // Let's assume `loadingSolutions` is mainly for the API fetch or general loading. 
    // DB fetch is fast.
    useStore.getState().setLoadingSolutions(false); 
  }

  if (event.data.type === 'LEETCODE_AI_RUN_STATUS') {
    const status = event.data.payload;
    console.log('[LeetCode AI] 🏃 Run Status:', status);
    useStore.getState().setRunStatus(status);
  }

  if (event.data.type === 'LEETCODE_AI_RUN_COMPLETE') {
    const { status, result } = event.data.payload;
    console.log('[LeetCode AI] 🏁 Run Complete:', result);
    useStore.getState().setRunStatus(status);
    useStore.getState().setRunResult(result);
  }

  if (event.data.type === 'LEETCODE_AI_SUBMISSION_STATUS') {
    const status = event.data.payload;
    console.log('[LeetCode AI] 🚀 Submission Status:', status);
    useStore.getState().setSubmissionStatus(status);
  }

  if (event.data.type === 'LEETCODE_AI_SUBMISSION_COMPLETE') {
    const { status, result } = event.data.payload;
    console.log('[LeetCode AI] ✅ Submission Complete:', result);
    useStore.getState().setSubmissionStatus(status);
    useStore.getState().setSubmissionResult(result);

    if (status === 'SUCCESS' && result?.status_msg?.toLowerCase() === 'accepted') {
      syncAcceptedSolution(result);
    }
  }
});

// Helper function to request solutions
export const requestSolutions = (questionId) => {
    useStore.getState().setLoadingSolutions(true);
    window.postMessage({ 
        type: 'LEETCODE_AI_REQUEST_SOLUTIONS', 
        payload: { questionId } 
    }, '*');
};

const waitForUserSolutions = (questionId, timeoutMs = 2500) => new Promise((resolve) => {
  const start = Date.now();

  const check = () => {
    const solutions = useStore.getState().userSolutions?.[questionId];
    if (solutions && Object.keys(solutions).length > 0) {
      resolve(solutions);
      return;
    }

    if (Date.now() - start >= timeoutMs) {
      resolve(null);
      return;
    }

    setTimeout(check, 200);
  };

  requestSolutions(questionId);
  check();
});

const normalizeLang = (value) => (value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const findLanguageKey = (solutions, languageHint) => {
  if (!solutions) return null;

  const keys = Object.keys(solutions);
  if (keys.length === 0) return null;

  if (!languageHint) return keys.length === 1 ? keys[0] : keys[0];

  if (solutions[languageHint]) return languageHint;

  const hintNorm = normalizeLang(languageHint);
  const normalizedMap = {
    python3: 'python',
    py: 'python',
    javascript: 'javascript',
    js: 'javascript',
    typescript: 'typescript',
    ts: 'typescript',
    csharp: 'csharp',
    c: 'c',
    cpp: 'cpp',
    cplusplus: 'cpp',
    java: 'java',
    kotlin: 'kotlin',
    scala: 'scala',
    golang: 'go',
    go: 'go',
    rust: 'rust'
  };

  const canonicalHint = normalizedMap[hintNorm] || hintNorm;
  const normalizedKey = keys.find((key) => normalizeLang(key) === canonicalHint);
  if (normalizedKey) return normalizedKey;

  const looseKey = keys.find((key) => normalizeLang(key).includes(canonicalHint));
  return looseKey || keys[0];
};

const getEditorCode = () => {
  const codeEditor = document.querySelector('.view-lines') ||
    document.querySelector('[class*="monaco"]');
  return codeEditor ? codeEditor.textContent : '';
};

const normalizeSubmittedAt = (value) => {
  if (!value) return new Date().toISOString();
  if (typeof value === 'number') {
    const ms = value > 1e12 ? value : value * 1000;
    return new Date(ms).toISOString();
  }
  return value;
};

const hashString = async (value) => {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return `legacy_${Math.abs(hash)}`;
};

const syncAcceptedSolution = async (result) => {
  const state = useStore.getState();
  const { supabase, question } = state;
  const { supabaseAnonKey } = useKeysStore.getState();

  const anonKey = supabaseAnonKey || supabase?.anonKey;
  if (!supabase?.enabled || !supabase?.url || !anonKey) return;
  if (!question?.questionId) return;

  state.setSyncStatus?.('saving');

  const submissionId = result?.submission_id || result?.submissionId || result?.id;
  if (!submissionId) {
    console.warn('[LeetCode AI] Missing submission_id, skipping Supabase sync');
    state.setSyncStatus?.('error');
    return;
  }

  const deviceId = state.initDeviceId ? state.initDeviceId() : supabase.deviceId;
  if (!deviceId) return;

  const languageHint = result?.lang || result?.lang_name || result?.language || result?.langSlug;
  let solutions = state.userSolutions?.[question.questionId];

  if (!solutions || Object.keys(solutions).length === 0) {
    solutions = await waitForUserSolutions(question.questionId);
  }

  const matchedLang = findLanguageKey(solutions, languageHint);
  let code = matchedLang && solutions?.[matchedLang]
    ? (solutions[matchedLang].code || solutions[matchedLang])
    : null;

  if (!code) {
    code = getEditorCode();
  }

  if (!code) {
    console.warn('[LeetCode AI] No code found, skipping Supabase sync');
    state.setSyncStatus?.('error');
    return;
  }

  const titleSlug = question.titleSlug || question.title_slug || String(question.questionId);
  const solutionHash = await hashString(`${titleSlug}:${code}`);

  try {
    const exists = await checkSolutionHashExists({
      titleSlug,
      solutionHash,
      config: { ...supabase, anonKey }
    });
    if (exists) {
      state.setLastSync?.({ at: new Date().toISOString(), error: null });
      state.fetchCloudSolutions?.(question.questionId);
      return;
    }
  } catch (error) {
    console.error('[LeetCode AI] Supabase hash check failed:', error);
    state.setLastSync?.({ at: new Date().toISOString(), error: error?.message || 'Supabase hash check failed' });
    return;
  }

  const payload = {
    version: String(submissionId),
    device_id: deviceId,
    problem_id: String(question.questionId),
    title_slug: titleSlug,
    language: matchedLang || languageHint || 'unknown',
    code,
    solution_hash: solutionHash,
    status: 'Accepted',
    submitted_at: normalizeSubmittedAt(result?.submitted_at)
  };

  try {
    await saveAcceptedSolution(payload, { ...supabase, anonKey });
    state.setLastSync?.({ at: new Date().toISOString(), error: null });
    state.fetchCloudSolutions?.(question.questionId);
  } catch (error) {
    console.error('[LeetCode AI] Supabase sync failed:', error);
    state.setLastSync?.({ at: new Date().toISOString(), error: error?.message || 'Supabase sync failed' });
  }
};
