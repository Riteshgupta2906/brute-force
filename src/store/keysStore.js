import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { createHybridStorage } from '../lib/persistStorage';

const parsePersisted = (raw) => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.state) {
      return { root: parsed, state: parsed.state, wrapped: true };
    }
    return { root: parsed, state: parsed, wrapped: false };
  } catch {
    return null;
  }
};

const migrateLegacyKeys = async (set, get) => {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;

  const toMigrate = [
    { name: 'leetcode-ai-chat-storage', path: 'apiKey', target: 'geminiApiKey' },
    { name: 'leetcode-ai-storage', path: 'supabase.anonKey', target: 'supabaseAnonKey' }
  ];

  for (const entry of toMigrate) {
    const raw = await new Promise((resolve) => {
      chrome.storage.local.get([entry.name], (result) => resolve(result?.[entry.name]));
    });

    const parsed = parsePersisted(raw);
    if (!parsed?.state) continue;

    const value = entry.path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), parsed.state);
    if (value && !get()[entry.target]) {
      set({ [entry.target]: value });
    }

    if (parsed.state) {
      const keys = entry.path.split('.');
      let cursor = parsed.state;
      keys.forEach((key, index) => {
        if (!cursor || typeof cursor !== 'object') return;
        if (index === keys.length - 1) {
          delete cursor[key];
          return;
        }
        cursor = cursor[key];
      });

      const toWrite = parsed.wrapped ? JSON.stringify(parsed.root) : JSON.stringify(parsed.state);
      await new Promise((resolve) => {
        chrome.storage.local.set({ [entry.name]: toWrite }, () => resolve());
      });
    }
  }
};

const useKeysStore = create(
  persist(
    (set, get) => ({
      geminiApiKey: null,
      supabaseAnonKey: null,

      setGeminiApiKey: (key) => set({ geminiApiKey: key }),
      setSupabaseAnonKey: (key) => set({ supabaseAnonKey: key }),
      clearKeys: () => set({ geminiApiKey: null, supabaseAnonKey: null }),
      migrateLegacyKeys: () => migrateLegacyKeys(set, get)
    }),
    {
      name: 'keys',
      storage: createJSONStorage(() => createHybridStorage({ encryptedFields: ['geminiApiKey', 'supabaseAnonKey'] })),
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return;
        state.migrateLegacyKeys?.();
      },
      partialize: (state) => ({
        geminiApiKey: state.geminiApiKey,
        supabaseAnonKey: state.supabaseAnonKey
      })
    }
  )
);

export default useKeysStore;
