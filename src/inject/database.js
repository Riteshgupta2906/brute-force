
// src/inject/database.js

export const LeetCodeDBHelper = {
  DB_NAME: 'LeetCode-problems',
  STORE_NAME: 'problem_code',

  async getSolutions(questionId) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME);

      request.onerror = () => {
        console.error('[LeetCode AI] Failed to open DB');
        resolve({}); // Fail gracefully
      };
      
      request.onsuccess = (event) => {
        const db = event.target.result;
        
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          console.warn('[LeetCode AI] Store not found:', this.STORE_NAME);
          db.close();
          return resolve({});
        }

        const transaction = db.transaction(this.STORE_NAME, 'readonly');
        const store = transaction.objectStore(this.STORE_NAME);
        // We use getAllKeys to find relevant keys for this question
        const requestKeys = store.getAllKeys();

        requestKeys.onsuccess = async () => {
          const keys = requestKeys.result;
          // Filter keys for this question. 
          // Format example: "4_5880641_cpp"
          // Filter criteria: starts with questionId + "_", does NOT end with "-updated-time"
          const questionPrefix = `${questionId}_`;
          
          const solutionKeys = keys.filter(k => 
              typeof k === 'string' && 
              k.startsWith(questionPrefix) && 
              !k.endsWith('-updated-time')
          );

          // Group by language
          const candidates = {};
          solutionKeys.forEach(key => {
              const parts = key.split('_');
              // Format: questionId_submissionId_language
              // We assume there are at least 3 parts.
              if (parts.length >= 3) {
                  // Everything after the second underscore is the language
                  // e.g. 4_5880641_c_sharp -> c_sharp
                  const lang = parts.slice(2).join('_');
                  if (!candidates[lang]) candidates[lang] = [];
                  candidates[lang].push(key);
              }
          });

          const results = {};
          
          // Function to fetch timestamp and code for a specific key
          const fetchDetails = (key) => new Promise(res => {
              const timeKey = `${key}-updated-time`;
              // Get both time and content (we can optimize by getting time first, but batched is ok)
              let timestamp = 0;
              
              const timeReq = store.get(timeKey);
              timeReq.onsuccess = (e) => {
                   timestamp = Number(e.target.result) || 0;
                   res({ key, timestamp });
              };
              timeReq.onerror = () => res({ key, timestamp: 0 });
          });

          // Process each language
          const processLanguages = async () => {
              for (const [lang, keys] of Object.entries(candidates)) {
                  // fetch all timestamps
                  const keyDetails = await Promise.all(keys.map(fetchDetails));
                  
                  // sort by timestamp descending
                  keyDetails.sort((a, b) => b.timestamp - a.timestamp);
                  
                  if (keyDetails.length > 0) {
                      const best = keyDetails[0];
                      // Fetch the actual code for the newest one
                      await new Promise(res => {
                          const codeReq = store.get(best.key);
                          codeReq.onsuccess = (e) => {
                              results[lang] = {
                                  code: e.target.result || '',
                                  timestamp: best.timestamp,
                                  language: lang
                              };
                              res();
                          };
                          codeReq.onerror = () => res(); // skip if fail
                      });
                  }
              }
          };

          await processLanguages();
          
          db.close();
          resolve(results);
        };
        
        requestKeys.onerror = () => {
          console.error('[LeetCode AI] Failed to get keys');
          db.close();
          resolve({});
        }
      };
    });
  }
};
