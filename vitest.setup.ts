import '@testing-library/jest-dom/vitest';

// Node 25+ ships its own `localStorage` global that is unusable without a flag and hides jsdom's.
// Give tests a plain in-memory one so code that stores tokens can be tested.
if (typeof localStorage === 'undefined' || typeof localStorage.clear !== 'function') {
  const values = new Map<string, string>();
  const memory: Storage = {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, String(value)),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: memory, configurable: true });
}
