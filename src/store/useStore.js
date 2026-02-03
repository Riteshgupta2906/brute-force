
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { initialQuestionLists } from './initialData'
import { fetchCloudSolutionsFromSupabase } from '../services/supabase'
import { createHybridStorage } from '../lib/persistStorage'
import useKeysStore from './keysStore'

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

      // Supabase Sync Slice
      supabase: {
        url: '',
        table: 'leetcode_solutions',
        enabled: false,
        deviceId: null,
        lastSyncAt: null,
        lastSyncError: null,
        syncStatus: 'idle' // 'idle' | 'saving' | 'success' | 'error'
      },
      cloudSolutions: {},
      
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

      setSupabaseConfig: (config) => set(state => {
        const { anonKey, ...rest } = config || {};
        return { supabase: { ...state.supabase, ...rest } };
      }),

      setSyncStatus: (status) => set(state => ({
        supabase: { ...state.supabase, syncStatus: status }
      })),

      initDeviceId: () => {
        const { supabase } = get();
        if (supabase.deviceId) return supabase.deviceId;

        let id = '';
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
          id = crypto.randomUUID();
        } else {
          id = `device_${Date.now()}_${Math.random().toString(16).slice(2)}`;
        }

        set({ supabase: { ...supabase, deviceId: id } });
        return id;
      },

      setLastSync: ({ at, error }) => set(state => ({
        supabase: {
          ...state.supabase,
          lastSyncAt: at || new Date().toISOString(),
          lastSyncError: error || null,
          syncStatus: error ? 'error' : 'success'
        }
      })),

      setCloudSolutions: (questionId, solutions) => set(state => ({
        cloudSolutions: {
          ...state.cloudSolutions,
          [questionId]: solutions
        }
      })),

      fetchCloudSolutions: async (questionId) => {
        const { supabase } = get();
        const { supabaseAnonKey } = useKeysStore.getState();
        const anonKey = supabaseAnonKey || supabase?.anonKey;
        if (!supabase?.enabled || !supabase?.url || !anonKey) return;

        const deviceId = supabase.deviceId || get().initDeviceId();
        if (!deviceId) return;

        try {
          const rows = await fetchCloudSolutionsFromSupabase({
            questionId,
            deviceId,
            config: { ...supabase, anonKey }
          });

          const normalized = rows.reduce((acc, row) => {
            const lang = row.language || 'unknown';
            if (!acc[lang]) acc[lang] = [];
            acc[lang].push({
              version: String(row.version),
              code: row.code,
              submitted_at: row.submitted_at,
              status: row.status
            });
            return acc;
          }, {});

          set(state => ({
            cloudSolutions: {
              ...state.cloudSolutions,
              [questionId]: normalized
            },
            supabase: { ...state.supabase, lastSyncError: null }
          }));
        } catch (error) {
          set(state => ({
            supabase: {
              ...state.supabase,
              lastSyncError: error?.message || 'Failed to fetch cloud solutions'
            }
          }));
        }
      },
      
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

      // Study/Review Settings
      reviewIntervalDays: 7,
      setReviewIntervalDays: (days) => set(state => {
        const parsed = Number(days);
        const normalized = Number.isFinite(parsed) ? Math.max(1, Math.min(365, Math.round(parsed))) : state.reviewIntervalDays;
        return { reviewIntervalDays: normalized };
      }),
      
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
        showCloudSolutionModal: false,
        currentHintIndex: 0,
        dockPosition: 'bottom-center' // 'bottom-left', 'bottom-center', 'bottom-right'
      },
      
      toggleSettingsModal: (show) => set((state) => ({ 
        ui: { ...state.ui, showSettingsModal: show !== undefined ? show : !state.ui.showSettingsModal } 
      })),

      toggleCloudSolutionModal: (show) => set((state) => ({
        ui: { ...state.ui, showCloudSolutionModal: show !== undefined ? show : !state.ui.showCloudSolutionModal }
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
        ui: { 
          ...state.ui, 
          showHint: false, 
          showQuestionModal: false, 
          showTopicModal: false,
          showCloudSolutionModal: false
        }
      })),
    }),
    {
      name: 'leetcode-ai-storage', // name of the item in storage
      storage: createJSONStorage(() => createHybridStorage()),
      partialize: (state) => ({ 
        question: state.question,
        lastUpdated: state.lastUpdated,
        userSolutions: state.userSolutions,
        problemSolutions: state.problemSolutions,
        complexityCache: state.complexityCache,
        reviewIntervalDays: state.reviewIntervalDays,
        questionLists: state.questionLists,
        supabase: (() => {
          const { anonKey, ...rest } = state.supabase || {};
          return rest;
        })()
      }),
    }
  )
)

export default useStore
