// Polish number, money, area and date formatting. Written by hand rather than with Intl so the
// output is identical in every browser and in Node (Intl skips grouping for four-digit numbers).
const NBSP = '\u00a0';

const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);

export function formatNumber(value, decimals = 0) {
  const fixed = Math.abs(value).toFixed(decimals);
  const [whole, fraction] = fixed.split('.');
  const sign = value < 0 && Number(fixed) !== 0 ? '−' : '';
  return `${sign}${group(whole)}${fraction ? `,${fraction}` : ''}`;
}

// Whole złoty by default; instalments use two decimals.
export const formatZl = (value, decimals = 0) => `${formatNumber(decimals ? value : Math.round(value), decimals)}${NBSP}zł`;
export const formatPerM2 = (value) => `${formatNumber(Math.round(value))}${NBSP}zł/m²`;
export const formatArea = (value, decimals = 2) => `${formatNumber(value, decimals)}${NBSP}m²`;

// 463 400 → "463 tys. zł"; used where space is tight, e.g. on the floor plan.
export const formatThousands = (value) => `${formatNumber(Math.round(value / 1000))}${NBSP}tys.${NBSP}zł`;

// Chooses the Polish plural form: plural(5, ['mieszkanie', 'mieszkania', 'mieszkań']) → 'mieszkań'.
export function plural(count, [one, few, many]) {
  const n = Math.abs(count);
  if (n === 1) return one;
  const tens = n % 100;
  const units = n % 10;
  if (units >= 2 && units <= 4 && (tens < 12 || tens > 14)) return few;
  return many;
}

export const countLabel = (count, forms) => `${count}${NBSP}${plural(count, forms)}`;
export const roomsLabel = (rooms) => countLabel(rooms, ['pokój', 'pokoje', 'pokoi']);
export const unitsLabel = (count) => countLabel(count, ['mieszkanie', 'mieszkania', 'mieszkań']);

const MONTHS = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const MONTHS_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

// "2026-12-14" → "14 grudnia 2026"
export function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

// "2026-12-14" → "14.12.2026"
export const formatDateShort = (iso) => iso.split('-').reverse().join('.');

// "2026-12-14" → "gru 2026", for chart axes.
export function formatMonth(iso) {
  const [year, month] = iso.split('-').map(Number);
  return `${MONTHS_SHORT[month - 1]} ${year}`;
}

// Number typed by a person: "450 000", "450000 zł" or "7,2" → 450000 / 7.2; NaN when empty.
export function parseNumber(text) {
  const cleaned = String(text ?? '').replace(/[\s\u00a0]/g, '').replace(/zł|%|m²|m2/gi, '').replace(',', '.');
  return cleaned === '' ? Number.NaN : Number(cleaned);
}

const MONTHS_NOMINATIVE = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];

// "2026-12" or "2026-12-14" → "grudzień 2026", for the construction timeline.
export function formatMonthYear(iso) {
  const [year, month] = iso.split('-').map(Number);
  return `${MONTHS_NOMINATIVE[month - 1]} ${year}`;
}

// "1. piętro" style label for an apartment, "parter" for floor 0.
export const floorLabel = (floor) => (floor === 0 ? 'parter' : `${floor}.${NBSP}piętro`);
