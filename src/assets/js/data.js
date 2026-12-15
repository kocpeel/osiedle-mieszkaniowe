// The whole offer of Kwartał Lniany, generated deterministically from a seed: buildings, floors,
// apartments with room plans, prices, statuses and price history. No DOM, so the browser, the build
// script and the tests all use the same data.
import { buildPlan, cm, outdoorSpace } from './geometry.js';
import { SEED, random } from './rng.js';

export const SITE_URL = 'https://kocpeel.github.io/osiedle-mieszkaniowe/';
export const DATA_DATE = '2026-12-14';

export const INVESTMENT = {
  name: 'Kwartał Lniany',
  city: 'Łódź',
  street: 'ul. Krosienna (adres przykładowy)',
  handover: 'IV kwartał 2027',
  handoverDate: '2027-12-15',
  ceiling: 2.7,
};

export const DEVELOPER = {
  name: 'Wątek Development',
  legal: 'Wątek Development sp. z o.o.',
  founded: 2011,
};

export const SALES_OFFICE = {
  street: 'ul. Przykładowa 14',
  postal: '90-000',
  city: 'Łódź',
  phone: '+48 42 000 00 00',
  phoneHref: '+48420000000',
  email: 'sprzedaz@example.com',
  hours: [
    { days: 'poniedziałek–piątek', from: '9:00', to: '18:00' },
    { days: 'sobota', from: '10:00', to: '14:00' },
  ],
};

// Geometry of the plates in metres. D is the depth of a row of apartments, C the corridor.
export const D = 7.4;
export const C = 1.8;
export const DEPTH = 2 * D + C;
export const FLOOR_HEIGHT = 3.0;
export const GROUND_HEIGHT = 3.6;
export const SETBACK = 3.0;

const FLOOR_NAMES = ['Parter', '1. piętro', '2. piętro', '3. piętro', '4. piętro', '5. piętro'];
export const floorName = (floor) => FLOOR_NAMES[floor];
export const floorShort = (floor) => (floor === 0 ? 'parter' : `${floor}. piętro`);

// Slot notation: [number, layout, width, mark]. Mark L or R puts a corner apartment at that end
// of the row; m mirrors a middle apartment so neighbours share installation shafts.
// Other slots: ['core', width] (stairs and lift), ['hall', width], ['service', code, width], ['room', name, width].
const A_TYPICAL = {
  top: [['01', 'M3', 9.0, 'L'], ['core', 5.6], ['02', 'K', 3.8], ['03', 'M2', 6.0, 'm'], ['04', 'M3', 9.6, 'R']],
  bottom: [['08', 'M4', 12.2, 'L'], ['07', 'M2w', 6.2], ['06', 'M2w', 6.4, 'm'], ['05', 'M3', 9.2, 'R']],
};
const B_TYPICAL_TOP = [['01', 'M3', 9.2, 'L'], ['02', 'M2w', 6.2], ['core', 5.6], ['03', 'K', 4.0, 'm'], ['04', 'M4', 11.0, 'R']];

export const BUILDINGS = {
  A: {
    id: 'A',
    name: 'Budynek A',
    length: 34.0,
    // In drawings the left end is north; the top row faces east (street), the bottom row west (courtyard).
    ends: { left: 'N', right: 'S' },
    rows: { top: 'E', bottom: 'W' },
    views: { top: 'ulica Krosienna', bottom: 'dziedziniec' },
    note: 'Od strony ulicy, z lokalami usługowymi na parterze',
    floors: {
      0: {
        top: [['service', 'U1', 9.0], ['core', 5.6], ['service', 'U2', 9.8], ['service', 'U3', 9.6]],
        bottom: [['room', 'Rowerownia', 12.2], ['hall', 6.2], ['room', 'Wózkownia i pom. gospodarcze', 6.4], ['service', 'U4', 9.2]],
      },
      1: A_TYPICAL,
      2: A_TYPICAL,
      3: A_TYPICAL,
      4: A_TYPICAL,
      5: {
        offset: SETBACK,
        top: [['01', 'M2', 6.0, 'L'], ['core', 5.6], ['02', 'M2w', 6.4], ['03', 'M3', 10.0, 'R']],
        bottom: [['06', 'M4', 12.6, 'L'], ['05', 'M2w', 6.6, 'm'], ['04', 'M3', 8.8, 'R']],
      },
    },
  },
  B: {
    id: 'B',
    name: 'Budynek B',
    length: 36.0,
    // Drawn with south on the left: the top row faces west (park), the bottom row east (courtyard).
    ends: { left: 'S', right: 'N' },
    rows: { top: 'W', bottom: 'E' },
    views: { top: 'Park Bielniki', bottom: 'dziedziniec' },
    note: 'Od strony parku, z ogródkami na parterze',
    floors: {
      0: {
        top: B_TYPICAL_TOP,
        bottom: [['08', 'M3', 9.6, 'L'], ['07', 'M2w', 6.4], ['hall', 3.8], ['06', 'M2', 6.0, 'm'], ['05', 'M3', 10.2, 'R']],
      },
      ...Object.fromEntries([1, 2, 3, 4].map((floor) => [floor, {
        top: B_TYPICAL_TOP,
        bottom: [['09', 'M3', 9.6, 'L'], ['08', 'M2w', 6.4], ['07', 'K', 3.8, 'm'], ['06', 'M2', 6.0], ['05', 'M3', 10.2, 'R']],
      }])),
      5: {
        offset: SETBACK,
        top: [['01', 'M2', 6.2, 'L'], ['02', 'M2w', 6.2], ['core', 5.6], ['03', 'M4', 12.0, 'R']],
        bottom: [['06', 'M4', 12.4, 'L'], ['05', 'M2w', 6.6, 'm'], ['04', 'M3', 11.0, 'R']],
      },
    },
  },
};

export const FLOORS = [0, 1, 2, 3, 4, 5];

// Price lists since the start of sales. The factor is the general change against the previous list.
export const PRICE_LISTS = [
  { date: '2025-04-01', factor: 0.905, label: 'Start sprzedaży' },
  { date: '2025-07-01', factor: 1.02 },
  { date: '2025-10-01', factor: 1.025 },
  { date: '2026-01-15', factor: 1.015 },
  { date: '2026-04-01', factor: 1.02 },
  { date: '2026-07-01', factor: 1.01 },
  { date: '2026-10-01', factor: 1.015 },
];
export const PROMO = { date: '2026-11-16', label: 'Korekta cen wybranych lokali' };

const BASE_PRICE = 9650; // zł/m² for a reference three-room unit on the 2nd floor, current list

export const EXTRAS = {
  parking: [
    { id: 'brak', label: 'Bez miejsca postojowego', price: 0 },
    { id: 'garaz', label: 'Miejsce w garażu podziemnym', price: 39000, total: 74, free: 29 },
    { id: 'ladowarka', label: 'Miejsce z ładowarką 11\u00a0kW', price: 46000, total: 16, free: 7 },
  ],
  storage: [
    { id: 'brak', label: 'Bez komórki lokatorskiej', price: 0 },
    { id: 'mala', label: 'Komórka ok. 3 m²', price: 11000, total: 40, free: 17 },
    { id: 'duza', label: 'Komórka ok. 5 m²', price: 16500, total: 22, free: 9 },
  ],
};

export const STATUS = {
  wolne: { label: 'Wolne', plural: 'wolne' },
  rezerwacja: { label: 'Rezerwacja', plural: 'w rezerwacji' },
  sprzedane: { label: 'Sprzedane', plural: 'sprzedane' },
};

const COMPASS = { N: 'północ', E: 'wschód', S: 'południe', W: 'zachód' };
export const compassName = (code) => COMPASS[code];

// Expands slot notation into positioned slots of one floor.
export function floorSlots(building, floor) {
  const spec = building.floors[floor];
  const offset = spec.offset ?? 0;
  const length = building.length - 2 * offset;
  const slots = [];
  for (const row of ['top', 'bottom']) {
    let x = offset;
    for (const slot of spec[row]) {
      const [head] = slot;
      const y = row === 'top' ? 0 : D + C;
      if (head === 'core' || head === 'hall') {
        slots.push({ kind: head, row, x, y, w: slot[1], h: D });
        x = cm(x + slot[1]);
      } else if (head === 'service' || head === 'room') {
        slots.push({ kind: head, row, code: slot[1], x, y, w: slot[2], h: D, area: cm(slot[2] * D) });
        x = cm(x + slot[2]);
      } else {
        const [number, type, width, mark] = slot;
        slots.push({ kind: 'unit', row, number, type, x, y, w: width, h: D, corner: mark === 'L' || mark === 'R', end: mark === 'L' ? 'left' : mark === 'R' ? 'right' : null, mirror: mark === 'R' || mark === 'm' });
        x = cm(x + width);
      }
    }
    if (Math.abs(x - offset - length) > 0.001) throw new Error(`${building.id}${floor} ${row}: szerokości nie sumują się do długości (${x - offset} zamiast ${length})`);
  }
  return { offset, length, slots };
}

function exposureOf(building, slot) {
  const sides = [building.rows[slot.row]];
  if (slot.end) sides.push(building.ends[slot.end]);
  const order = ['N', 'E', 'S', 'W'];
  return sides.sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

function outdoorKind(floor, slot) {
  if (floor === 0) return 'ogródek';
  if (floor === 5 && slot.corner) return 'taras';
  return 'balkon';
}

const SIZE_FACTOR = { 1: 1.1, 2: 1.045, 3: 1.0, 4: 0.975 };
const FLOOR_FACTOR = { 0: 0.965, 1: 0.985, 2: 1.0, 3: 1.012, 4: 1.024, 5: 1.06 };

// Current list price per square metre, before the per-unit history is applied. The random part
// stays within ±0.5%, less than one floor step, so the same layout always costs more higher up.
function basePricePerM2(unit, seed) {
  let factor = SIZE_FACTOR[unit.rooms] * FLOOR_FACTOR[unit.floor];
  if (unit.exposure.includes('S')) factor += 0.02;
  if (unit.exposure.includes('W')) factor += 0.01;
  if (unit.exposure.includes('N')) factor -= 0.006;
  if (unit.corner) factor += 0.015;
  if (unit.view === 'Park Bielniki') factor += 0.02;
  if (unit.view === 'ulica Krosienna') factor -= 0.015;
  if (unit.outdoor.kind === 'ogródek') factor += 0.015;
  if (unit.outdoor.kind === 'taras') factor += 0.04;
  factor += (random(`${unit.id}:cena`, seed) - 0.5) * 0.01;
  return BASE_PRICE * factor;
}

export const listPricePerM2 = (unit, seed = SEED) => Math.round(basePricePerM2(unit, seed) / 10) * 10;

const SOLD_CHANCE = { 1: 0.7, 2: 0.56, 3: 0.44, 4: 0.32 };

function statusOf(unit, seed) {
  let chance = SOLD_CHANCE[unit.rooms];
  if (unit.floor === 5) chance += 0.06;
  if (unit.floor === 0) chance -= 0.04;
  if (unit.exposure.includes('S')) chance += 0.05;
  const roll = random(`${unit.id}:status`, seed);
  if (roll < chance) return 'sprzedane';
  if (roll < chance + 0.085) return 'rezerwacja';
  return 'wolne';
}

const addDays = (iso, days) => {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
const daysBetween = (a, b) => Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 86400000);

// Price history: the start price and every later change. Most units follow each price list,
// some skip one, and a few weaker ones get a small correction in November 2026.
function priceHistory(unit, current, seed) {
  const factors = PRICE_LISTS.map((list, index) => (index === 0 ? list.factor : random(`${unit.id}:cennik${index}`, seed) < 0.86 ? list.factor : 1));
  const promo = unit.status === 'wolne' && unit.exposure.length === 1 && unit.exposure[0] === 'E' && random(`${unit.id}:promo`, seed) < 0.45;
  // Counted back from the current price, so a unit that skipped a raise simply started higher.
  const reached = factors.reduce((product, factor) => product * factor, 1);
  const steps = [];
  let level = 1;
  PRICE_LISTS.forEach((list, index) => {
    level *= factors[index];
    steps.push({ date: list.date, perM2: Math.round((current * level) / reached / 10) * 10 });
  });
  if (promo) {
    const cut = 0.97 + random(`${unit.id}:promo-cut`, seed) * 0.01;
    steps.push({ date: PROMO.date, perM2: Math.round((steps.at(-1).perM2 * cut) / 10) * 10 });
  }
  const cutOff = unit.status === 'sprzedane' ? unit.soldAt : DATA_DATE;
  const history = [];
  for (const step of steps) {
    if (step.date > cutOff) break;
    if (history.length && history.at(-1).perM2 === step.perM2) continue;
    history.push({ date: step.date, perM2: step.perM2, price: Math.round(step.perM2 * unit.area) });
  }
  return history;
}

// Generates the whole offer. The default seed gives the published data.
export function generate(seed = SEED) {
  const units = [];
  const spaces = [];
  for (const building of Object.values(BUILDINGS)) {
    for (const floor of FLOORS) {
      const { slots } = floorSlots(building, floor);
      for (const slot of slots) {
        if (slot.kind !== 'unit') {
          if (slot.kind === 'service' || slot.kind === 'room') spaces.push({ building: building.id, floor, ...slot });
          continue;
        }
        const id = `${building.id}-${floor}-${slot.number}`;
        const plan = buildPlan(slot.type, { width: slot.w, depth: slot.h, corner: slot.corner });
        const kind = outdoorKind(floor, slot);
        const outdoor = outdoorSpace(plan, kind, { gardenDepth: slot.row === 'top' ? 5 : 4, terraceDepth: SETBACK });
        const rooms = plan.rooms.map(({ key, label, kind: roomKind, area }) => ({ key, label, kind: roomKind, area }));
        const area = cm(rooms.reduce((sum, room) => sum + room.area, 0));
        const unit = {
          id,
          building: building.id,
          floor,
          number: slot.number,
          type: slot.type,
          rooms: plan.rooms.filter((room) => room.kind === 'living' || room.kind === 'bed').length,
          area,
          roomList: rooms,
          exposure: exposureOf(building, slot),
          corner: slot.corner,
          view: building.views[slot.row],
          outdoor: { kind, area: outdoor.area },
          slot: { row: slot.row, x: slot.x, y: slot.y, w: slot.w, h: slot.h, flipX: slot.mirror, flipY: slot.row === 'bottom' },
          plan,
          outdoorShape: outdoor,
        };
        unit.status = statusOf(unit, seed);
        if (unit.status === 'sprzedane') {
          const span = daysBetween(PRICE_LISTS[0].date, '2026-11-30');
          unit.soldAt = addDays(PRICE_LISTS[0].date, Math.floor(random(`${id}:sprzedaz`, seed) ** 1.35 * span));
        }
        if (unit.status === 'rezerwacja') unit.reservedUntil = addDays(DATA_DATE, 3 + Math.floor(random(`${id}:rezerwacja`, seed) * 11));
        const perM2 = listPricePerM2(unit, seed);
        unit.history = priceHistory(unit, perM2, seed);
        const last = unit.history.at(-1);
        unit.perM2 = last.perM2;
        unit.price = last.price;
        unit.priceSince = last.date;
        units.push(unit);
      }
    }
  }
  // Natural order of the offer: building, floor, number.
  units.sort((a, b) => a.building.localeCompare(b.building) || a.floor - b.floor || a.number.localeCompare(b.number));
  return { units, spaces };
}

export const { units: UNITS, spaces: SPACES } = generate();
const BY_ID = new Map(UNITS.map((unit) => [unit.id, unit]));

export const getUnit = (id) => BY_ID.get(String(id ?? '').trim().toUpperCase()) ?? null;
export const unitsOn = (building, floor) => UNITS.filter((unit) => unit.building === building && unit.floor === floor);

// Whether the public price may be shown: sold units have no offer price.
export const hasPrice = (unit) => unit.status !== 'sprzedane';

export function lastPriceChange(units = UNITS) {
  return units.filter(hasPrice).reduce((latest, unit) => (unit.priceSince > latest ? unit.priceSince : latest), '');
}

export function summary(units = UNITS) {
  const offered = units.filter(hasPrice);
  const free = units.filter((unit) => unit.status === 'wolne');
  const perM2 = offered.map((unit) => unit.perM2);
  const prices = offered.map((unit) => unit.price);
  return {
    total: units.length,
    free: free.length,
    reserved: units.filter((unit) => unit.status === 'rezerwacja').length,
    sold: units.filter((unit) => unit.status === 'sprzedane').length,
    minArea: Math.min(...units.map((unit) => unit.area)),
    maxArea: Math.max(...units.map((unit) => unit.area)),
    minPerM2: Math.min(...perM2),
    maxPerM2: Math.max(...perM2),
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
  };
}

// Description of the floor counts used by the building picker.
export function floorStats(building, floor, units = UNITS) {
  const list = units.filter((unit) => unit.building === building && unit.floor === floor);
  return {
    total: list.length,
    free: list.filter((unit) => unit.status === 'wolne').length,
    reserved: list.filter((unit) => unit.status === 'rezerwacja').length,
  };
}

export { SEED };
