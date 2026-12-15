import assert from 'node:assert/strict';
import test from 'node:test';

import { DATA_DATE, EXTRAS, UNITS, getUnit, hasPrice } from '../src/assets/js/data.js';
import { CSV_COLUMNS, FILE_BASE, findExtra, historyWithChanges, priceChangeLog, pricesCsv, pricesJson, totalPrice } from '../src/assets/js/prices.js';

test('cena z dodatkami', () => {
  const unit = getUnit('A-3-07');
  const base = totalPrice(unit);
  assert.equal(base.total, unit.price);
  assert.equal(base.parking + base.storage, 0);
  const full = totalPrice(unit, { parking: 'ladowarka', storage: 'duza' });
  assert.equal(full.total, unit.price + 46000 + 16500);
  assert.equal(full.parkingItem.label, 'Miejsce z ładowarką 11\u00a0kW');
  assert.equal(totalPrice(unit, { parking: 'garaz', storage: 'mala' }).total, unit.price + 39000 + 11000);
  // An unknown extra falls back to "none" rather than breaking the total.
  assert.equal(totalPrice(unit, { parking: 'helikopter' }).total, unit.price);
  assert.equal(findExtra('storage', 'nie-ma').id, 'brak');
});

test('historia ceny ze zmianami w procentach', () => {
  const history = [
    { date: '2025-04-01', perM2: 9000, price: 450000 },
    { date: '2025-07-01', perM2: 9180, price: 459000 },
    { date: '2026-11-16', perM2: 8900, price: 445000 },
  ];
  const withChanges = historyWithChanges(history);
  assert.equal(withChanges[0].change, null);
  assert.equal(withChanges[1].change, 2);
  assert.equal(withChanges[2].change, -3.1);
  assert.deepEqual(historyWithChanges([]), []);
});

test('rejestr zmian cennika od najnowszej', () => {
  const log = priceChangeLog(UNITS);
  assert.ok(log.length >= 5);
  for (let index = 1; index < log.length; index += 1) assert.ok(log[index].date < log[index - 1].date);
  assert.equal(log.at(-1).label, 'Start sprzedaży');
  assert.equal(log.at(-1).average, null);
  assert.equal(log.at(-1).count, UNITS.filter(hasPrice).length);
  const promo = log.find((row) => row.date === '2026-11-16');
  assert.ok(promo && promo.average < 0, 'listopadowa korekta obniża ceny');
});

test('CSV: BOM, średniki, CRLF, puste ceny sprzedanych', () => {
  const csv = pricesCsv(UNITS);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.endsWith('\r\n'));
  const lines = csv.slice(1).trimEnd().split('\r\n');
  assert.equal(lines[0], CSV_COLUMNS.join(';'));
  const rows = lines.slice(1).map((line) => line.split(';'));
  assert.ok(rows.every((row) => row.length === CSV_COLUMNS.length));
  const units = rows.filter((row) => /^[AB]-\d-\d{2}$/.test(row[0]));
  assert.equal(units.length, UNITS.length);
  const extras = rows.filter((row) => row[0].startsWith('Dodatek: '));
  assert.equal(extras.length, EXTRAS.parking.length + EXTRAS.storage.length - 2);
  const sold = UNITS.find((unit) => unit.status === 'sprzedane');
  const soldRow = units.find((row) => row[0] === sold.id);
  assert.deepEqual(soldRow.slice(9, 12), ['', '', '']);
  const unit = getUnit('A-3-07');
  const row = units.find((item) => item[0] === unit.id);
  assert.equal(row[4], unit.area.toFixed(2).replace('.', ','));
  assert.equal(row[10], String(unit.price));
  assert.equal(row.at(-1), DATA_DATE);
  assert.ok(!/\d\.\d/.test(lines.slice(1).join('\n').replace(/\d{4}-\d{2}-\d{2}/g, '')), 'liczby z przecinkiem dziesiętnym');
});

test('CSV cytuje pola ze średnikiem lub cudzysłowem', () => {
  const unit = { ...getUnit('A-3-07'), id: 'X;1"2' };
  const line = pricesCsv([unit]).split('\r\n')[1];
  assert.ok(line.startsWith('"X;1""2";'));
});

test('JSON: wszystkie lokale, dodatki i opis bez udawania oficjalnego formatu', () => {
  const json = JSON.parse(pricesJson(UNITS));
  assert.equal(json.dataAktualizacji, DATA_DATE);
  assert.equal(json.lokale.length, UNITS.length);
  assert.match(json.opis, /nie ma oficjalnego formatu/);
  assert.equal(json.dodatki.length, 4);
  const unit = getUnit('A-3-07');
  const entry = json.lokale.find((item) => item.id === unit.id);
  assert.equal(entry.cenaCalkowita, unit.price);
  assert.equal(entry.historia.length, unit.history.length);
  assert.equal(entry.historia.at(-1).cenaCalkowita, unit.price);
  const sold = json.lokale.find((item) => item.status === 'sprzedane');
  assert.equal(sold.cenaCalkowita, null);
  assert.deepEqual(sold.historia, []);
  assert.ok(FILE_BASE.endsWith(DATA_DATE));
});
