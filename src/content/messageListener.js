
// src/content/messageListener.js
import useStore from '../store/useStore';

console.log('[LeetCode AI] Initializing message listener...');

// Listen for messages from injected script
window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  
  if (event.data.type === 'LEETCODE_AI_QUESTION_DATA') {
    const questionData = event.data.payload;
    console.log('[LeetCode AI] 📦 Question Data Received:', questionData);
    
    // Update Zustand store (this automatically persists to chrome.storage)
    useStore.getState().setQuestion(questionData);
    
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
