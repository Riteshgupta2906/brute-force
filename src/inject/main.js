
// src/inject/main.js
import { extractFromNextData, sendQuestionData, resetCache } from './extractors';
import { LeetCodeDBHelper } from './database';

(function() {
  console.log('[LeetCode AI] Injected script loaded');

  // Intercept fetch for run code monitoring
  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const [resource, config] = args;
    const url = typeof resource === 'string' ? resource : resource instanceof Request ? resource.url : '';
    
    // Check for Run Code initiation
    if (url.includes('/interpret_solution/')) {
       console.log('[LeetCode AI] Run initiated');
       window.postMessage({ type: 'LEETCODE_AI_RUN_STATUS', payload: 'RUNNING' }, '*');
    }

    // Check for Submit initiation
    if (url.includes('/submit/')) {
       console.log('[LeetCode AI] Submission initiated');
       window.postMessage({ type: 'LEETCODE_AI_SUBMISSION_STATUS', payload: 'PENDING' }, '*');
    }

    const response = await originalFetch.apply(this, args);
    
    // Check for Status Polling
    if (url.includes('/check/')) {
        const clone = response.clone();
        try {
            const data = await clone.json();
             // Only log if it's relevant to avoid noise
            if (data.state === 'SUCCESS') {
                console.log('[LeetCode AI] Check Completed:', data);
                
                // Determine if it was a Run Code or a Submission
                const isRunCode = data.submission_id && data.submission_id.toString().startsWith('runcode_');
                const messageType = isRunCode ? 'LEETCODE_AI_RUN_COMPLETE' : 'LEETCODE_AI_SUBMISSION_COMPLETE';
                
                 window.postMessage({ 
                     type: messageType, 
                     payload: { status: 'SUCCESS', result: data } 
                 }, '*');
            }
        } catch (e) {
            // Ignore parse errors (might not be json)
        }
    }

    return response;
  };

  const extractAndSendQuestionData = () => {
    console.log('[LeetCode AI] Starting extraction...');
    const data = extractFromNextData();
    if (data) {
      sendQuestionData(data);
    }
  };

  const initialize = () => {
    if (!window.location.pathname.includes('/problems/')) {
      console.log('[LeetCode AI] Not on a problem page');
      return;
    }
    
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', extractAndSendQuestionData);
    } else {
      extractAndSendQuestionData();
    }
  };

  const watchForNavigation = () => {
    let lastPathname = window.location.pathname;
    
    // Wait for body to exist before observing
    const startObserving = () => {
      if (!document.body) {
        setTimeout(startObserving, 100);
        return;
      }

      const observer = new MutationObserver(() => {
        if (window.location.pathname !== lastPathname) {
          console.log('[LeetCode AI] Route changed:', lastPathname, '→', window.location.pathname);
          lastPathname = window.location.pathname;
          
          resetCache();
          
          setTimeout(() => {
            if (window.location.pathname.includes('/problems/')) {
              extractAndSendQuestionData();
            }
          }, 500);
        }
      });
      
      observer.observe(document.body, { 
        childList: true, 
        subtree: true 
      });
      
      console.log('[LeetCode AI] Navigation observer started');
    };

    startObserving();
  };

  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;
    
    if (event.data.type === 'LEETCODE_AI_REQUEST_QUESTION_DATA') {
      console.log('[LeetCode AI] Manual data request received');
      extractAndSendQuestionData();
    }
    
    if (event.data.type === 'LEETCODE_AI_REQUEST_SOLUTIONS') {
      const { questionId } = event.data.payload;
      console.log('[LeetCode AI] Solutions requested for:', questionId);
      
      try {
        const solutions = await LeetCodeDBHelper.getSolutions(questionId);
        console.log('[LeetCode AI] Solutions found:', Object.keys(solutions));
        
        window.postMessage({
            type: 'LEETCODE_AI_SOLUTIONS',
            payload: { questionId, solutions }
        }, '*');
      } catch (err) {
        console.error('[LeetCode AI] Error fetching solutions:', err);
      }
    }
  });

  // Start initialization and navigation watching
  initialize();
  watchForNavigation();
  
  console.log('[LeetCode AI] Injection complete ✅');
})();
