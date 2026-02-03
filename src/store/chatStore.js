import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Custom storage adapter for chrome.storage.local (reused logic)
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
};

const useChatStore = create(
  persist(
    (set, get) => ({
      apiKey: null,
      isOpen: false,
      chatHistory: {}, // { [questionId]: [messages] }
      currentQuestionId: null,
      context: null, // { title, description, userCode, solution } - Ephemeral

      setApiKey: (key) => set({ apiKey: key }),
      
      model: 'gemini-3-flash-preview',
      setModel: (model) => set({ model }),
      
      toggleChat: (open) => set((state) => ({ 
        isOpen: open !== undefined ? open : !state.isOpen 
      })),

      setCurrentQuestion: (questionId, contextData) => set({ 
        currentQuestionId: questionId,
        context: contextData
      }),
      
      addMessage: (questionId, message) => set((state) => {
        const currentHistory = state.chatHistory[questionId] || [];
        return {
          chatHistory: {
            ...state.chatHistory,
            [questionId]: [...currentHistory, message]
          }
        };
      }),

      setHistory: (questionId, messages) => set((state) => ({
        chatHistory: {
          ...state.chatHistory,
          [questionId]: messages
        }
      })),

      clearHistory: (questionId) => set((state) => {
        const newHistory = { ...state.chatHistory };
        delete newHistory[questionId];
        return { chatHistory: newHistory };
      }),
    }),
    {
      name: 'leetcode-ai-chat-storage',
      storage: createJSONStorage(() => chromeStorage),
      partialize: (state) => ({
      apiKey: state.apiKey,
        chatHistory: state.chatHistory,
        model: state.model,
      }),
    }
  )
);

export default useChatStore;
