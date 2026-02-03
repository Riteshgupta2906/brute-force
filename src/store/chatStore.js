import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { createHybridStorage } from '../lib/persistStorage';

const CHAT_TTL_MS = 24 * 60 * 60 * 1000;

const normalizeCreatedAt = (value, now) => {
  if (!value) return now;
  if (typeof value === 'number') return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? now : parsed;
};

const pruneChatHistory = (history, now = Date.now()) => {
  const cutoff = now - CHAT_TTL_MS;
  const pruned = {};

  Object.entries(history || {}).forEach(([questionId, messages]) => {
    if (!Array.isArray(messages)) return;
    const normalized = messages.map((message) => ({
      ...message,
      createdAt: normalizeCreatedAt(message.createdAt, now)
    }));

    const filtered = normalized.filter((message) => message.createdAt >= cutoff);
    if (filtered.length > 0) {
      pruned[questionId] = filtered;
    }
  });

  return pruned;
};

const useChatStore = create(
  persist(
    (set, get) => ({
      isOpen: false,
      chatHistory: {}, // { [questionId]: [messages] }
      currentQuestionId: null,
      context: null, // { title, description, userCode, solution } - Ephemeral

      model: 'gemini-3-flash-preview',
      setModel: (model) => set({ model }),
      
      toggleChat: (open) => set((state) => ({ 
        isOpen: open !== undefined ? open : !state.isOpen,
        chatHistory: (open !== undefined ? open : !state.isOpen)
          ? pruneChatHistory(state.chatHistory)
          : state.chatHistory
      })),

      setCurrentQuestion: (questionId, contextData) => set({ 
        currentQuestionId: questionId,
        context: contextData
      }),
      
      addMessage: (questionId, message) => set((state) => {
        const now = Date.now();
        const currentHistory = state.chatHistory[questionId] || [];
        const normalized = { ...message, createdAt: normalizeCreatedAt(message.createdAt, now) };
        const nextHistory = {
          ...state.chatHistory,
          [questionId]: [...currentHistory, normalized]
        };
        return { chatHistory: pruneChatHistory(nextHistory, now) };
      }),

      setHistory: (questionId, messages) => set((state) => {
        const now = Date.now();
        const normalized = Array.isArray(messages)
          ? messages.map((message) => ({
              ...message,
              createdAt: normalizeCreatedAt(message.createdAt, now)
            }))
          : [];
        const nextHistory = {
          ...state.chatHistory,
          [questionId]: normalized
        };
        return { chatHistory: pruneChatHistory(nextHistory, now) };
      }),

      clearHistory: (questionId) => set((state) => {
        const newHistory = { ...state.chatHistory };
        delete newHistory[questionId];
        return { chatHistory: newHistory };
      }),
    }),
    {
      name: 'leetcode-ai-chat-storage',
      storage: createJSONStorage(() => createHybridStorage()),
      partialize: (state) => ({
        chatHistory: state.chatHistory,
        model: state.model,
      }),
    }
  )
);

export default useChatStore;
