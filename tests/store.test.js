import assert from 'node:assert/strict';
import test from 'node:test';

import { COMPARE_KEY, COMPARE_LIMIT, FAVORITES_KEY, createStore } from '../src/assets/js/store.js';

function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    data,
  };
}

test('ulubione: dodanie, usunięcie i zapis', () => {
  const storage = memory();
  const changes = [];
  const store = createStore(storage, { onChange: (key, list) => changes.push([key, list]) });
  assert.equal(store.toggleFavorite('A-3-07'), true);
  assert.equal(store.toggleFavorite('B-1-07'), true);
  assert.deepEqual(store.favorites(), ['A-3-07', 'B-1-07']);
  assert.equal(store.toggleFavorite('A-3-07'), false);
  assert.deepEqual(JSON.parse(storage.getItem(FAVORITES_KEY)), ['B-1-07']);
  assert.equal(store.isFavorite('B-1-07'), true);
  assert.equal(changes.length, 3);
});

test('porównanie mieści najwyżej trzy mieszkania', () => {
  const store = createStore(memory());
  assert.equal(COMPARE_LIMIT, 3);
  for (const id of ['A-1-01', 'A-1-02', 'A-1-03']) assert.deepEqual(store.toggleCompare(id), { on: true, ok: true });
  assert.deepEqual(store.toggleCompare('A-1-04'), { on: false, ok: false });
  assert.deepEqual(store.compared(), ['A-1-01', 'A-1-02', 'A-1-03']);
  assert.deepEqual(store.toggleCompare('A-1-02'), { on: false, ok: true });
  assert.deepEqual(store.toggleCompare('A-1-04'), { on: true, ok: true });
  store.clearCompare();
  assert.deepEqual(store.compared(), []);
});

test('uszkodzone dane, obce numery i brak localStorage nie psują strony', () => {
  const broken = createStore(memory({ [FAVORITES_KEY]: '{nie json', [COMPARE_KEY]: '"tekst"' }));
  assert.deepEqual(broken.favorites(), []);
  assert.deepEqual(broken.compared(), []);
  const filtered = createStore(memory({ [FAVORITES_KEY]: JSON.stringify(['A-3-07', 'Z-9-99', 5, 'A-3-07']) }), { valid: (id) => /^[AB]-/.test(id) });
  assert.deepEqual(filtered.favorites(), ['A-3-07']);
  const blocked = createStore({ getItem: () => { throw new Error('zablokowane'); }, setItem: () => { throw new Error('pełne'); } });
  assert.deepEqual(blocked.favorites(), []);
  assert.equal(blocked.toggleFavorite('A-3-07'), true);
  const none = createStore(null);
  assert.deepEqual(none.compared(), []);
});
