// Search state: parsing from and writing to the address, filtering and sorting. No DOM here.
import { hasPrice } from './data.js';

export const SORTS = [
  { id: 'polecane', label: 'Najpierw wolne' },
  { id: 'cena-rosnaco', label: 'Cena: od najniższej' },
  { id: 'cena-malejaco', label: 'Cena: od najwyższej' },
  { id: 'cena-m2-rosnaco', label: 'Cena za m²: od najniższej' },
  { id: 'metraz-rosnaco', label: 'Metraż: od najmniejszego' },
  { id: 'metraz-malejaco', label: 'Metraż: od największego' },
  { id: 'pietro-rosnaco', label: 'Piętro: od najniższego' },
  { id: 'pietro-malejaco', label: 'Piętro: od najwyższego' },
];

// Multi-choice filters: key in the state, name in the address and allowed values in display order.
export const LISTS = {
  pokoje: { param: 'pokoje', values: [1, 2, 3, 4] },
  pietro: { param: 'pietro', values: [0, 1, 2, 3, 4, 5] },
  budynek: { param: 'budynek', values: ['A', 'B'] },
  przestrzen: { param: 'przestrzen', values: ['balkon', 'taras', 'ogrodek'] },
  strona: { param: 'strona', values: ['N', 'E', 'S', 'W'] },
  status: { param: 'status', values: ['wolne', 'rezerwacja', 'sprzedane'] },
};
export const RANGES = { powOd: 'pow-od', powDo: 'pow-do', cenaOd: 'cena-od', cenaDo: 'cena-do' };
export const VIEWS = ['karty', 'tabela'];

export const DEFAULT_STATE = Object.freeze({
  pokoje: [], pietro: [], budynek: [], przestrzen: [], strona: [], status: ['wolne', 'rezerwacja'],
  powOd: null, powDo: null, cenaOd: null, cenaDo: null, ulubione: false, sort: 'polecane', widok: 'karty',
});

export const outdoorKey = (unit) => (unit.outdoor.kind === 'ogródek' ? 'ogrodek' : unit.outdoor.kind);

const sameList = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);

function parseList(key, raw) {
  const { values } = LISTS[key];
  const wanted = String(raw).split(',').map((part) => part.trim().toUpperCase());
  return values.filter((value) => wanted.includes(String(value).toUpperCase()));
}

function parseAmount(raw) {
  if (raw == null || String(raw).trim() === '') return null;
  const value = Number(String(raw).replace(/\s| /g, '').replace(',', '.'));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

// Normalises a state: known values only, in canonical order, ranges with min ≤ max.
export function normalizeState(input = {}) {
  const state = { ...DEFAULT_STATE, ...input };
  for (const key of Object.keys(LISTS)) {
    const list = Array.isArray(state[key]) ? state[key] : [];
    state[key] = LISTS[key].values.filter((value) => list.some((item) => String(item).toUpperCase() === String(value).toUpperCase()));
  }
  for (const key of Object.keys(RANGES)) state[key] = parseAmount(state[key]);
  for (const [low, high] of [['powOd', 'powDo'], ['cenaOd', 'cenaDo']]) {
    if (state[low] != null && state[high] != null && state[low] > state[high]) [state[low], state[high]] = [state[high], state[low]];
  }
  state.ulubione = Boolean(state.ulubione);
  if (!SORTS.some((sort) => sort.id === state.sort)) state.sort = DEFAULT_STATE.sort;
  if (!VIEWS.includes(state.widok)) state.widok = DEFAULT_STATE.widok;
  return state;
}

export function parseState(search) {
  const params = new URLSearchParams(search);
  const state = { ...DEFAULT_STATE };
  for (const [key, { param }] of Object.entries(LISTS)) {
    if (!params.has(param)) continue;
    const raw = params.get(param);
    state[key] = key === 'status' && raw === 'wszystkie' ? [] : parseList(key, raw);
    if (key === 'status' && raw !== 'wszystkie' && state.status.length === 0) state.status = [...DEFAULT_STATE.status];
  }
  for (const [key, param] of Object.entries(RANGES)) state[key] = parseAmount(params.get(param));
  state.ulubione = params.get('ulubione') === '1';
  state.sort = params.get('sort') ?? DEFAULT_STATE.sort;
  state.widok = params.get('widok') ?? DEFAULT_STATE.widok;
  return normalizeState(state);
}

// Query string without defaults, with readable commas: "pokoje=2,3&pietro=4".
export function stateToQuery(input) {
  const state = normalizeState(input);
  const parts = [];
  for (const [key, { param }] of Object.entries(LISTS)) {
    if (sameList(state[key], DEFAULT_STATE[key])) continue;
    const value = key === 'status' && state.status.length === 0 ? 'wszystkie' : state[key].map((item) => encodeURIComponent(item)).join(',');
    if (value) parts.push(`${param}=${value}`);
  }
  for (const [key, param] of Object.entries(RANGES)) if (state[key] != null) parts.push(`${param}=${state[key]}`);
  if (state.ulubione) parts.push('ulubione=1');
  if (state.sort !== DEFAULT_STATE.sort) parts.push(`sort=${state.sort}`);
  if (state.widok !== DEFAULT_STATE.widok) parts.push(`widok=${state.widok}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

// Number of active filters, not counting sorting and view.
export function activeFilters(input) {
  const state = normalizeState(input);
  let count = Object.keys(LISTS).filter((key) => !sameList(state[key], DEFAULT_STATE[key])).length;
  if (state.powOd != null || state.powDo != null) count += 1;
  if (state.cenaOd != null || state.cenaDo != null) count += 1;
  if (state.ulubione) count += 1;
  return count;
}

// Prices in the form are entered in thousands of złoty.
export function applyFilters(units, input, { favorites = [] } = {}) {
  const state = normalizeState(input);
  const priceFilter = state.cenaOd != null || state.cenaDo != null;
  return units.filter((unit) => {
    if (state.pokoje.length && !state.pokoje.includes(Math.min(unit.rooms, 4))) return false;
    if (state.pietro.length && !state.pietro.includes(unit.floor)) return false;
    if (state.budynek.length && !state.budynek.includes(unit.building)) return false;
    if (state.przestrzen.length && !state.przestrzen.includes(outdoorKey(unit))) return false;
    if (state.strona.length && !unit.exposure.some((side) => state.strona.includes(side))) return false;
    if (state.status.length && !state.status.includes(unit.status)) return false;
    if (state.powOd != null && unit.area < state.powOd) return false;
    if (state.powDo != null && unit.area > state.powDo) return false;
    if (priceFilter) {
      if (!hasPrice(unit)) return false;
      if (state.cenaOd != null && unit.price < state.cenaOd * 1000) return false;
      if (state.cenaDo != null && unit.price > state.cenaDo * 1000) return false;
    }
    if (state.ulubione && !favorites.includes(unit.id)) return false;
    return true;
  });
}

const STATUS_ORDER = { wolne: 0, rezerwacja: 1, sprzedane: 2 };
const byId = (a, b) => (a.building === b.building ? a.floor - b.floor || a.number.localeCompare(b.number) : a.building.localeCompare(b.building));
// Units without a public price go last when sorting by price.
const byPrice = (field, direction) => (a, b) => {
  const pa = hasPrice(a);
  const pb = hasPrice(b);
  if (pa !== pb) return pa ? -1 : 1;
  return pa ? (a[field] - b[field]) * direction || byId(a, b) : byId(a, b);
};

const COMPARATORS = {
  polecane: (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || byId(a, b),
  'cena-rosnaco': byPrice('price', 1),
  'cena-malejaco': byPrice('price', -1),
  'cena-m2-rosnaco': byPrice('perM2', 1),
  'metraz-rosnaco': (a, b) => a.area - b.area || byId(a, b),
  'metraz-malejaco': (a, b) => b.area - a.area || byId(a, b),
  'pietro-rosnaco': (a, b) => a.floor - b.floor || byId(a, b),
  'pietro-malejaco': (a, b) => b.floor - a.floor || byId(a, b),
};

export const sortUnits = (units, sort = 'polecane') => [...units].sort(COMPARATORS[sort] ?? COMPARATORS.polecane);
