import assert from 'node:assert/strict';
import test from 'node:test';

import { formatArea, formatDate, formatDateShort, formatMonth, formatNumber, formatPerM2, formatZl, parseNumber, plural, roomsLabel, unitsLabel } from '../src/assets/js/format.js';

const NBSP = '\u00a0';

test('liczby z twardą spacją i przecinkiem', () => {
  assert.equal(formatNumber(1234), `1${NBSP}234`);
  assert.equal(formatNumber(469811), `469${NBSP}811`);
  assert.equal(formatNumber(1234567.891, 2), `1${NBSP}234${NBSP}567,89`);
  assert.equal(formatNumber(999), '999');
  assert.equal(formatNumber(-2.5, 1), '−2,5');
  assert.equal(formatNumber(-0.01, 1), '0,0');
});

test('kwoty, ceny za metr i metraże', () => {
  assert.equal(formatZl(469811.4), `469${NBSP}811${NBSP}zł`);
  assert.equal(formatZl(2634.4, 2), `2${NBSP}634,40${NBSP}zł`);
  assert.equal(formatPerM2(10240), `10${NBSP}240${NBSP}zł/m²`);
  assert.equal(formatArea(45.88), `45,88${NBSP}m²`);
  assert.equal(formatArea(5.2, 1), `5,2${NBSP}m²`);
});

test('odmiana: 1, 2–4 i 5+', () => {
  const forms = ['mieszkanie', 'mieszkania', 'mieszkań'];
  const expected = { 0: 'mieszkań', 1: 'mieszkanie', 2: 'mieszkania', 4: 'mieszkania', 5: 'mieszkań', 11: 'mieszkań', 12: 'mieszkań', 14: 'mieszkań', 21: 'mieszkań', 22: 'mieszkania', 24: 'mieszkania', 25: 'mieszkań', 112: 'mieszkań', 122: 'mieszkania' };
  for (const [count, form] of Object.entries(expected)) assert.equal(plural(Number(count), forms), form, `${count}`);
  assert.equal(roomsLabel(1), `1${NBSP}pokój`);
  assert.equal(roomsLabel(3), `3${NBSP}pokoje`);
  assert.equal(unitsLabel(88), `88${NBSP}mieszkań`);
});

test('daty po polsku', () => {
  assert.equal(formatDate('2026-12-14'), '14 grudnia 2026');
  assert.equal(formatDate('2025-04-01'), '1 kwietnia 2025');
  assert.equal(formatDateShort('2026-11-16'), '16.11.2026');
  assert.equal(formatMonth('2026-10-01'), 'paź 2026');
});

test('liczby wpisane przez człowieka', () => {
  assert.equal(parseNumber('450 000'), 450000);
  assert.equal(parseNumber(`450${NBSP}000 zł`), 450000);
  assert.equal(parseNumber('6,9'), 6.9);
  assert.equal(parseNumber('7,2%'), 7.2);
  assert.ok(Number.isNaN(parseNumber('')));
  assert.ok(Number.isNaN(parseNumber(null)));
  assert.ok(Number.isNaN(parseNumber('abc')));
});
