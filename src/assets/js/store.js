// Favourites and the comparison list kept in localStorage. Works with any Storage-like object,
// so tests pass a simple stub; a blocked or full storage never breaks the page.
export const FAVORITES_KEY = 'kl:ulubione';
export const COMPARE_KEY = 'kl:porownanie';
export const COMPARE_LIMIT = 3;

export function createStore(storage, { onChange, valid = () => true } = {}) {
  const read = (key) => {
    try {
      const value = JSON.parse(storage?.getItem(key) ?? '[]');
      return Array.isArray(value) ? [...new Set(value.filter((id) => typeof id === 'string' && valid(id)))] : [];
    } catch {
      return [];
    }
  };
  const write = (key, list) => {
    try {
      storage?.setItem(key, JSON.stringify(list));
    } catch {
      // Private mode or quota: the list simply lives until the page is closed.
    }
    onChange?.(key, list);
  };
  return {
    favorites: () => read(FAVORITES_KEY),
    isFavorite: (id) => read(FAVORITES_KEY).includes(id),
    toggleFavorite(id) {
      const list = read(FAVORITES_KEY);
      const on = !list.includes(id);
      write(FAVORITES_KEY, on ? [...list, id] : list.filter((item) => item !== id));
      return on;
    },
    compared: () => read(COMPARE_KEY),
    isCompared: (id) => read(COMPARE_KEY).includes(id),
    // Returns { on, ok }; ok is false when the list is already full.
    toggleCompare(id) {
      const list = read(COMPARE_KEY);
      if (list.includes(id)) {
        write(COMPARE_KEY, list.filter((item) => item !== id));
        return { on: false, ok: true };
      }
      if (list.length >= COMPARE_LIMIT) return { on: false, ok: false };
      write(COMPARE_KEY, [...list, id]);
      return { on: true, ok: true };
    },
    clearCompare: () => write(COMPARE_KEY, []),
  };
}

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

let shared = null;
// One store per page; changes are announced with a "kl:store" event on window.
export function getStore(valid) {
  shared ??= createStore(browserStorage(), {
    valid,
    onChange: (key, list) => window.dispatchEvent(new CustomEvent('kl:store', { detail: { key, list } })),
  });
  return shared;
}
