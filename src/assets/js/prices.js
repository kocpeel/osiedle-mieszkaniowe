// Prices with extras, the price change log and the CSV/JSON price statements built in the browser.
import { DATA_DATE, DEVELOPER, EXTRAS, INVESTMENT, PRICE_LISTS, PROMO, STATUS, compassName, hasPrice } from './data.js';

export const FILE_BASE = `kwartal-lniany-ceny-${DATA_DATE}`;

export const findExtra = (kind, id) => EXTRAS[kind].find((item) => item.id === id) ?? EXTRAS[kind][0];

// Apartment price plus the chosen parking space and storage room.
export function totalPrice(unit, { parking = 'brak', storage = 'brak' } = {}) {
  const parkingItem = findExtra('parking', parking);
  const storageItem = findExtra('storage', storage);
  return {
    apartment: unit.price,
    parking: parkingItem.price,
    storage: storageItem.price,
    parkingItem,
    storageItem,
    total: unit.price + parkingItem.price + storageItem.price,
  };
}

// Change of each price against the previous entry, in percent with one decimal.
export function historyWithChanges(history) {
  return history.map((entry, index) => ({
    ...entry,
    change: index === 0 ? null : Math.round(((entry.perM2 - history[index - 1].perM2) / history[index - 1].perM2) * 1000) / 10,
  }));
}

// One row per price list: how many offered units changed and the average change.
export function priceChangeLog(units) {
  const lists = [...PRICE_LISTS.map((list) => ({ date: list.date, label: list.label ?? 'Nowy cennik' })), { date: PROMO.date, label: PROMO.label }];
  const offered = units.filter(hasPrice);
  return lists
    .map(({ date, label }, index) => {
      const changes = [];
      for (const unit of offered) {
        const at = unit.history.findIndex((entry) => entry.date === date);
        if (at > 0) changes.push((unit.history[at].perM2 - unit.history[at - 1].perM2) / unit.history[at - 1].perM2);
        if (at === 0 && index === 0) changes.push(0);
      }
      const average = changes.length ? Math.round((changes.reduce((sum, value) => sum + value, 0) / changes.length) * 1000) / 10 : 0;
      return { date, label, count: changes.length, average: index === 0 ? null : average };
    })
    .filter((row) => row.count > 0)
    .reverse();
}

const decimal = (value, digits = 2) => value.toFixed(digits).replace('.', ',');
const cell = (value) => {
  const text = String(value ?? '');
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const CSV_COLUMNS = [
  'Lokal', 'Budynek', 'Kondygnacja', 'Liczba pokoi', 'Powierzchnia użytkowa [m2]', 'Strony świata',
  'Przestrzeń zewnętrzna', 'Powierzchnia przestrzeni zewnętrznej [m2]', 'Status', 'Cena za m2 [zł]',
  'Cena całkowita [zł]', 'Cena obowiązuje od', 'Data aktualizacji',
];

// Semicolon separated, decimal comma and a BOM, so a spreadsheet in Polish locale opens it directly.
export function pricesCsv(units) {
  const rows = units.map((unit) => {
    const priced = hasPrice(unit);
    return [
      unit.id, unit.building, unit.floor, unit.rooms, decimal(unit.area), unit.exposure.map(compassName).join(', '),
      unit.outdoor.kind, decimal(unit.outdoor.area), STATUS[unit.status].label.toLowerCase(),
      priced ? unit.perM2 : '', priced ? unit.price : '', priced ? unit.priceSince : '', DATA_DATE,
    ];
  });
  const extras = [];
  for (const kind of ['parking', 'storage']) {
    for (const item of EXTRAS[kind].filter((extra) => extra.price > 0)) {
      extras.push([`Dodatek: ${item.label}`, '', '', '', '', '', '', '', `wolne: ${item.free} z ${item.total}`, '', item.price, '', DATA_DATE]);
    }
  }
  const lines = [CSV_COLUMNS, ...rows, ...extras].map((row) => row.map(cell).join(';'));
  return `﻿${lines.join('\r\n')}\r\n`;
}

export function pricesJson(units) {
  const statement = {
    opis: 'Przykładowe zestawienie cen ofertowych w projekcie demonstracyjnym. Dane są fikcyjne, a plik nie ma oficjalnego formatu.',
    inwestycja: INVESTMENT.name,
    miasto: INVESTMENT.city,
    deweloper: DEVELOPER.legal,
    dataAktualizacji: DATA_DATE,
    waluta: 'PLN',
    dodatki: ['parking', 'storage'].flatMap((kind) => EXTRAS[kind].filter((item) => item.price > 0).map((item) => ({
      rodzaj: kind === 'parking' ? 'miejsce postojowe' : 'komórka lokatorska',
      nazwa: item.label,
      cena: item.price,
      wolne: item.free,
      wszystkie: item.total,
    }))),
    lokale: units.map((unit) => {
      const priced = hasPrice(unit);
      return {
        id: unit.id,
        budynek: unit.building,
        kondygnacja: unit.floor,
        pokoje: unit.rooms,
        powierzchnia: unit.area,
        stronySwiata: unit.exposure,
        przestrzenZewnetrzna: { rodzaj: unit.outdoor.kind, powierzchnia: unit.outdoor.area },
        status: unit.status,
        cenaZaM2: priced ? unit.perM2 : null,
        cenaCalkowita: priced ? unit.price : null,
        obowiazujeOd: priced ? unit.priceSince : null,
        historia: priced ? unit.history.map((entry) => ({ data: entry.date, cenaZaM2: entry.perM2, cenaCalkowita: entry.price })) : [],
      };
    }),
  };
  return `${JSON.stringify(statement, null, 2)}\n`;
}
