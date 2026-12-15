import assert from 'node:assert/strict';
import test from 'node:test';

import { MESSAGES, addDays, bookableDates, fieldError, isBookable, presentationSlots, validEmail, validPhone, weekday } from '../src/assets/js/forms.js';

test('terminy od jutra przez 30 dni, bez niedziel', () => {
  const today = '2026-12-14';
  const dates = bookableDates(today);
  assert.equal(dates[0], '2026-12-15');
  assert.ok(dates.every((iso) => weekday(iso) !== 0));
  assert.ok(dates.at(-1) <= addDays(today, 30));
  assert.equal(dates.length, 30 - 4, 'w 30 dniach od 15 grudnia są 4 niedziele');
  assert.equal(isBookable(today, today), false);
  assert.equal(isBookable('2026-12-20', today), false, 'niedziela');
  assert.equal(isBookable('2027-01-14', today), false, 'za daleko');
});

test('dodawanie dni przez koniec miesiąca i roku', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(weekday('2026-12-14'), 1);
});

test('godziny prezentacji: dzień roboczy, sobota i niedziela', () => {
  assert.deepEqual(presentationSlots('2026-12-15'), ['9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']);
  assert.deepEqual(presentationSlots('2026-12-19'), ['10:00', '11:00', '12:00', '13:00']);
  assert.deepEqual(presentationSlots('2026-12-20'), []);
});

test('telefon i e-mail', () => {
  for (const phone of ['600 100 200', '+48 600-100-200', '(42) 000 00 00', '48600100200']) assert.ok(validPhone(phone), phone);
  for (const phone of ['600 100', '6001002001', 'abc']) assert.ok(!validPhone(phone), phone);
  assert.ok(validEmail('anna@example.com'));
  assert.ok(!validEmail('anna@example'));
  assert.ok(!validEmail('anna example.com'));
});

test('komunikaty błędów pól', () => {
  const today = '2026-12-14';
  assert.equal(fieldError({ required: true, value: '  ' }, today), MESSAGES.required);
  assert.equal(fieldError({ required: false, value: '' }, today), '');
  assert.equal(fieldError({ type: 'email', value: 'zly' }, today), MESSAGES.email);
  assert.equal(fieldError({ rule: 'phone', value: '123' }, today), MESSAGES.phone);
  assert.equal(fieldError({ rule: 'date', required: true, value: '' }, today), MESSAGES.date);
  assert.equal(fieldError({ rule: 'date', value: '2026-12-20' }, today), MESSAGES.date);
  assert.equal(fieldError({ rule: 'date', value: '2026-12-21' }, today), '');
  assert.equal(fieldError({ rule: 'time', required: true, value: '' }, today), MESSAGES.time);
  assert.equal(fieldError({ type: 'checkbox', required: true, checked: false }, today), MESSAGES.consent);
  assert.equal(fieldError({ type: 'checkbox', required: true, checked: true }, today), '');
});
