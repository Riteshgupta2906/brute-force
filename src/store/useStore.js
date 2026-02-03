
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { initialQuestionLists } from './initialData'

// Custom storage adapter for chrome.storage.local
const chromeStorage = {
  getItem: async (name) => {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.get([name], (result) => {
          resolve(result[name] || null);
        });
      } else {
        resolve(localStorage.getItem(name));
      }
    });
  },
  setItem: async (name, value) => {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.set({ [name]: value }, () => {
          resolve();
        });
      } else {
        localStorage.setItem(name, value);
        resolve();
      }
    });
  },
  removeItem: async (name) => {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.remove([name], () => {
          resolve();
        });
      } else {
        localStorage.removeItem(name);
        resolve();
      }
    });
  },
}

const useStore = create(
  persist(
    (set, get) => ({
      // Question Slice
      question: null,
      lastUpdated: null,
      setQuestion: (data) => set({ question: data, lastUpdated: Date.now() }),
      
      // Solutions Slice
      // userSolutions: keys are questionId, values are { lang: code } from IndexedDB
      userSolutions: {},
      // problemSolutions: keys are questionId, values are external API solutions
      problemSolutions: {},
      
      // Complexity Cache Slice
      // Cache Key: `${questionId}-${lang}-${hash(code)}` -> { time, space }
      complexityCache: {},
      
      loadingSolutions: false,
      analyzingComplexity: false,
      
      // Action for User Solutions (from DB)
      setUserSolutions: (questionId, solutions) => set(state => ({
        userSolutions: {
            ...state.userSolutions,
            [questionId]: solutions
        }
      })),

      setLoadingSolutions: (loading) => set({ loadingSolutions: loading }),
      
      // Action: Analyze Complexity
      fetchComplexity: async (questionId, code, language) => {
          if (!code || !language) return;

          // Simple hash for cache key
          const codeHash = code.split('').reduce((a,b)=>{a=((a<<5)-a)+b.charCodeAt(0);return a&a},0);
          const cacheKey = `${questionId}-${language}-${codeHash}`;
          
          const { complexityCache } = get();
          
          // Return if already analyzing or cached
          if (complexityCache[cacheKey]) return; 
          
          set({ analyzingComplexity: true });

          try {
              // Lazy load AI service to avoid init issues
              const { analyzeComplexity } = await import('../services/ai');
              // Get current model from chat store
              const { model } = (await import('./chatStore')).default.getState();
              
              const result = await analyzeComplexity(code, language, model);
              
              set(state => ({
                  complexityCache: {
                      ...state.complexityCache,
                      [cacheKey]: result || { error: true, timeComplexity: "N/A", spaceComplexity: "N/A" } // Cache failure to prevent loop
                  },
                  analyzingComplexity: false
              }));
          } catch (e) {
              console.error('Analysis failed', e);
              // Also cache failure on error
              set(state => ({
                    complexityCache: {
                        ...state.complexityCache,
                        [cacheKey]: { error: true, timeComplexity: "Error", spaceComplexity: "Error" }
                    },
                  analyzingComplexity: false 
              }));
          }
      },
      
      // Action for Problem Solutions (from API)
      fetchProblemSolutions: async (questionId) => {
        const { problemSolutions } = get();
        // If we already have solutions for this question, don't fetch again
        // UNLESS it looks like the old raw format (has "files" property), then we re-fetch/normalize
        if (problemSolutions[questionId] && !problemSolutions[questionId].files) return;

        set({ loadingSolutions: true });
        try {
            const response = await fetch(`http://127.0.0.1:8000/solutions/${questionId}`);
            if (!response.ok) throw new Error('Failed to fetch solutions');
            
            const data = await response.json();
            // console.log(data);  
            
            // Transform user provided format:
            // {"files": {"1.cpp": "...", "1.py": "..."}}
            // to:
            // {"cpp": {code: "..."}, "python": {code: "..."}}
            
            const normalizedSolutions = {};
            if (data.files) {
                Object.entries(data.files).forEach(([filename, code]) => {
                    const ext = filename.split('.').pop();
                    let lang = ext;
                    if (ext === 'py') lang = 'python';
                    if (ext === 'js') lang = 'javascript';
                    if (ext === 'ts') lang = 'typescript';
                    if (ext === 'cs') lang = 'csharp';
                    if (ext === 'rb') lang = 'ruby';
                    if (ext === 'kt') lang = 'kotlin';
                    if (ext === 'rs') lang = 'rust';
                    if (ext === 'go') lang = 'go';
                    if (ext === 'scala') lang = 'scala';
                    if (ext === 'c') lang = 'c';
                    
                    normalizedSolutions[lang] = { code };
                });
            } else {
                // Fallback if structure is different
                console.warn('[LeetCode AI] Unexpected API format:', data);
            }

            set(state => ({
                problemSolutions: {
                    ...state.problemSolutions,
                    [questionId]: normalizedSolutions
                },
                loadingSolutions: false
            }));
            
        } catch (error) {
            console.error('[LeetCode AI] Error fetching solutions:', error);
            set({ loadingSolutions: false });
        }
      },
      
      // Question Lists Slice
      questionLists: initialQuestionLists,
      
      addTopic: (title) => set(state => ({
        questionLists: [
          ...state.questionLists,
          {
            id: title.toLowerCase().replace(/\s+/g, '-'),
            title,
            subtopics: []
          }
        ]
      })),

      addSubtopic: (topicId, title, description) => set(state => ({
        questionLists: state.questionLists.map(list => {
          if (list.id !== topicId) return list;
          return {
            ...list,
            subtopics: [
              ...list.subtopics,
              {
                title,
                description,
                questions: []
              }
            ]
          };
        })
      })),

      addQuestion: (topicId, subtopicTitle, url) => {
        // Simple logic to extract title/id from URL
        // e.g. https://leetcode.com/problems/two-sum/ -> ID: two-sum, Title: Two Sum
        let id = '';
        let title = '';
        try {
            const urlObj = new URL(url);
            const pathParts = urlObj.pathname.split('/').filter(p => p);
            // usually /problems/question-name/
            const problemIndex = pathParts.indexOf('problems');
            if (problemIndex !== -1 && pathParts[problemIndex + 1]) {
                id = pathParts[problemIndex + 1];
                title = id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
            } else {
                id = Date.now().toString();
                title = url;
            }
        } catch (e) {
             id = Date.now().toString();
             title = url;
        }

        set(state => ({
        questionLists: state.questionLists.map(list => {
          if (list.id !== topicId) return list;
          return {
            ...list,
            subtopics: list.subtopics.map(sub => {
              if (sub.title !== subtopicTitle) return sub;
              return {
                ...sub,
                questions: [
                  ...sub.questions,
                  { 
                      id, 
                      title, 
                      url, 
                      completed: false, 
                      completedAt: null,
                      isRevised: false,
                      review: false, 
                      isKey: false 
                  }
                ]
              };
            })
          };
        })
      }))
      },

      toggleQuestionCompletion: (topicId, subtopicTitle, questionId) => set(state => ({
        questionLists: state.questionLists.map(list => {
          if (list.id !== topicId) return list;
          return {
            ...list,
            subtopics: list.subtopics.map(sub => {
              if (sub.title !== subtopicTitle) return sub;
              return {
                ...sub,
                questions: sub.questions.map(q => {
                  if (q.id !== questionId) return q;
                  return { 
                      ...q, 
                      completed: !q.completed,
                      completedAt: !q.completed ? Date.now() : null 
                  };
                })
              };
            })
          };
        })
      })),
      
      toggleQuestionReview: (topicId, subtopicTitle, questionId) => set(state => ({
        questionLists: state.questionLists.map(list => {
          if (list.id !== topicId) return list;
          return {
            ...list,
            subtopics: list.subtopics.map(sub => {
              if (sub.title !== subtopicTitle) return sub;
              return {
                ...sub,
                questions: sub.questions.map(q => {
                  if (q.id !== questionId) return q;
                  return { ...q, review: !q.review };
                })
              };
            })
          };
        })
      })),

      toggleQuestionRevised: (topicId, subtopicTitle, questionId) => set(state => ({
        questionLists: state.questionLists.map(list => {
          if (list.id !== topicId) return list;
          return {
            ...list,
            subtopics: list.subtopics.map(sub => {
              if (sub.title !== subtopicTitle) return sub;
              return {
                ...sub,
                questions: sub.questions.map(q => {
                  if (q.id !== questionId) return q;
                  return { ...q, isRevised: !q.isRevised };
                })
              };
            })
          };
        })
      })),

      ui: {
        isFloatingDockOpen: true,
        showHint: false,
        showQuestionModal: false,
        showTopicModal: false,
        showSettingsModal: false,
        currentHintIndex: 0,
        dockPosition: 'bottom-center', // 'bottom-left', 'bottom-center', 'bottom-right'
      },
      
      toggleSettingsModal: (show) => set((state) => ({ 
        ui: { ...state.ui, showSettingsModal: show !== undefined ? show : !state.ui.showSettingsModal } 
      })),

      setDockPosition: (position) => set((state) => ({
        ui: { ...state.ui, dockPosition: position }
      })),
      
      toggleTopicModal: (show) => set((state) => ({ 
        ui: { ...state.ui, showTopicModal: show !== undefined ? show : !state.ui.showTopicModal } 
      })),
      
      toggleHint: (show) => set((state) => ({ 
        ui: { ...state.ui, showHint: show !== undefined ? show : !state.ui.showHint } 
      })),
      
      setHintIndex: (index) => set((state) => ({
        ui: { ...state.ui, currentHintIndex: index }
      })),
      
      // Run Status Slice
      runStatus: 'IDLE', // 'IDLE' | 'RUNNING' | 'SUCCESS' | 'ERROR'
      runResult: null,

      setRunStatus: (status) => set({ runStatus: status }),
      setRunResult: (result) => set({ runResult: result }),

      // Submission Status Slice
      submissionStatus: 'IDLE', // 'IDLE' | 'PENDING' | 'SUCCESS' | 'ERROR'
      submissionResult: null,

      setSubmissionStatus: (status) => set({ submissionStatus: status }),
      setSubmissionResult: (result) => set({ submissionResult: result }),
      
      toggleQuestionModal: (show) => set((state) => ({ 
        ui: { ...state.ui, showQuestionModal: show !== undefined ? show : !state.ui.showQuestionModal } 
      })),
      
      resetUI: () => set((state) => ({
        ui: { ...state.ui, showHint: false, showQuestionModal: false, showTopicModal: false }
      })),
    }),
    {
      name: 'leetcode-ai-storage', // name of the item in storage
      storage: createJSONStorage(() => chromeStorage),
      partialize: (state) => ({ 
        question: state.question,
        lastUpdated: state.lastUpdated,
        userSolutions: state.userSolutions,
        problemSolutions: state.problemSolutions,
        complexityCache: state.complexityCache,
        questionLists: state.questionLists
      }),
    }
  )
)

export default useStore
