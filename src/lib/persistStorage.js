const DEFAULT_STORAGE_SECRET = 'brute-force-extension-storage-v1';

const getChromeStorageArea = (area, fallback) => {
  const hasChromeStorage = typeof chrome !== 'undefined' && chrome.storage && chrome.storage[area];

  return {
    getItem: (key) => new Promise((resolve) => {
      if (hasChromeStorage) {
        chrome.storage[area].get([key], (result) => {
          const error = chrome?.runtime?.lastError;
          if (error) {
            if (fallback) {
              resolve(fallback.getItem(key));
            } else {
              resolve(null);
            }
            return;
          }
          resolve(result?.[key] ?? null);
        });
        return;
      }

      if (fallback) {
        resolve(fallback.getItem(key));
      } else {
        resolve(null);
      }
    }),
    setItem: (key, value) => new Promise((resolve) => {
      if (hasChromeStorage) {
        chrome.storage[area].set({ [key]: value }, () => {
          const error = chrome?.runtime?.lastError;
          if (error && fallback) {
            fallback.setItem(key, value);
          }
          resolve();
        });
        return;
      }

      if (fallback) {
        fallback.setItem(key, value);
      }
      resolve();
    }),
    removeItem: (key) => new Promise((resolve) => {
      if (hasChromeStorage) {
        chrome.storage[area].remove([key], () => {
          const error = chrome?.runtime?.lastError;
          if (error && fallback) {
            fallback.removeItem(key);
          }
          resolve();
        });
        return;
      }

      if (fallback) {
        fallback.removeItem(key);
      }
      resolve();
    })
  };
};

const toPath = (path) => Array.isArray(path) ? path : String(path).split('.');

const getPathValue = (obj, path) => {
  return toPath(path).reduce((acc, key) => (acc ? acc[key] : undefined), obj);
};

const setPathValue = (obj, path, value) => {
  const keys = toPath(path);
  let current = obj;
  keys.forEach((key, index) => {
    if (index === keys.length - 1) {
      current[key] = value;
      return;
    }
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key];
  });
};

const deletePathValue = (obj, path) => {
  const keys = toPath(path);
  let current = obj;
  keys.forEach((key, index) => {
    if (!current || typeof current !== 'object') return;
    if (index === keys.length - 1) {
      delete current[key];
      return;
    }
    current = current[key];
  });
};

const mergeDeep = (target, source) => {
  if (!source || typeof source !== 'object') return target;
  Object.entries(source).forEach(([key, value]) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if (!target[key] || typeof target[key] !== 'object') {
        target[key] = {};
      }
      mergeDeep(target[key], value);
    } else {
      target[key] = value;
    }
  });
  return target;
};

const encodeBase64 = (bytes) => {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

const decodeBase64 = (value) => {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const getCryptoKey = (() => {
  let cachedKey = null;
  return async (secret) => {
    if (cachedKey) return cachedKey;
    const encoder = new TextEncoder();
    const data = encoder.encode(secret);
    const digest = await crypto.subtle.digest('SHA-256', data);
    cachedKey = await crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
    return cachedKey;
  };
})();

const xorWithSecret = (input, secret) => {
  if (!secret) return input;
  let output = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i) ^ secret.charCodeAt(i % secret.length);
    output += String.fromCharCode(code);
  }
  return output;
};

const obfuscateValue = (value, secret) => {
  if (typeof btoa === 'undefined') return value;
  return `obf:${btoa(xorWithSecret(value, secret))}`;
};

const deobfuscateValue = (value, secret) => {
  if (!value.startsWith('obf:') || typeof atob === 'undefined') return value;
  const payload = value.slice(4);
  return xorWithSecret(atob(payload), secret);
};

const encryptValue = async (value, secret) => {
  if (typeof value !== 'string' || !value) return value;
  if (value.startsWith('enc:') || value.startsWith('obf:')) return value;

  if (typeof crypto === 'undefined' || !crypto.subtle || typeof btoa === 'undefined') {
    return obfuscateValue(value, secret);
  }

  try {
    const key = await getCryptoKey(secret);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new TextEncoder().encode(value);
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encrypted), iv.length);
    return `enc:${encodeBase64(combined)}`;
  } catch {
    return obfuscateValue(value, secret);
  }
};

const decryptValue = async (value, secret) => {
  if (typeof value !== 'string' || (!value.startsWith('enc:') && !value.startsWith('obf:'))) return value;
  if (value.startsWith('obf:')) return deobfuscateValue(value, secret);

  if (typeof crypto === 'undefined' || !crypto.subtle || typeof atob === 'undefined') {
    return value;
  }

  try {
    const key = await getCryptoKey(secret);
    const payload = value.slice(4);
    const combined = decodeBase64(payload);
    const iv = combined.slice(0, 12);
    const data = combined.slice(12);
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    return new TextDecoder().decode(decrypted);
  } catch {
    return deobfuscateValue(value, secret);
  }
};

const cloneDeep = (value) => {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

export const createHybridStorage = ({ sessionFields = [], encryptedFields = [], secret = DEFAULT_STORAGE_SECRET } = {}) => {
  const localArea = getChromeStorageArea('local', typeof localStorage !== 'undefined' ? localStorage : null);
  const sessionArea = getChromeStorageArea('session', typeof sessionStorage !== 'undefined' ? sessionStorage : null);

  return {
    getItem: async (name) => {
      const [localRaw, sessionRaw] = await Promise.all([
        localArea.getItem(name),
        sessionArea.getItem(name)
      ]);

      if (localRaw == null && sessionRaw == null) return null;

      let localValue = {};
      let sessionValue = {};

      try {
        localValue = localRaw ? JSON.parse(localRaw) : {};
      } catch {
        localValue = {};
      }

      try {
        sessionValue = sessionRaw ? JSON.parse(sessionRaw) : {};
      } catch {
        sessionValue = {};
      }

      const merged = mergeDeep({ ...localValue }, sessionValue);
      const localValueForWrite = cloneDeep(localValue);
      let needsEncrypt = false;

      for (const field of encryptedFields) {
        const raw = getPathValue(localValue, field);
        if (raw === undefined) continue;

        if (typeof raw === 'string' && raw.startsWith('enc:')) {
          try {
            const decrypted = await decryptValue(raw, secret);
            setPathValue(merged, field, decrypted);
          } catch {
            setPathValue(merged, field, null);
          }
        } else {
          setPathValue(merged, field, raw);
          try {
            const encrypted = await encryptValue(String(raw), secret);
            setPathValue(localValueForWrite, field, encrypted);
            needsEncrypt = true;
          } catch {
            // ignore encryption errors
          }
        }
      }

      if (needsEncrypt) {
        await localArea.setItem(name, JSON.stringify(localValueForWrite));
      }

      return JSON.stringify(merged);
    },
    setItem: async (name, value) => {
      let data = {};
      try {
        data = value ? JSON.parse(value) : {};
      } catch {
        data = {};
      }

      const sessionPayload = {};
      sessionFields.forEach((field) => {
        const fieldValue = getPathValue(data, field);
        if (fieldValue !== undefined) {
          setPathValue(sessionPayload, field, fieldValue);
          deletePathValue(data, field);
        }
      });

      for (const field of encryptedFields) {
        const fieldValue = getPathValue(data, field);
        if (fieldValue !== undefined) {
          try {
            const encrypted = await encryptValue(String(fieldValue), secret);
            setPathValue(data, field, encrypted);
          } catch {
            // keep plaintext if encryption fails
          }
        }
      }

      await Promise.all([
        localArea.setItem(name, JSON.stringify(data)),
        Object.keys(sessionPayload).length > 0
          ? sessionArea.setItem(name, JSON.stringify(sessionPayload))
          : sessionArea.removeItem(name)
      ]);
    },
    removeItem: async (name) => {
      await Promise.all([
        localArea.removeItem(name),
        sessionArea.removeItem(name)
      ]);
    }
  };
};
