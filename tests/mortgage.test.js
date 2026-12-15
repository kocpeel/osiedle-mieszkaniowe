import assert from 'node:assert/strict';
import test from 'node:test';

import { monthlyPayment, mortgage, mortgageNotes } from '../src/assets/js/mortgage.js';

const round2 = (value) => Math.round(value * 100) / 100;

test('rata równa: 500 000 zł, 7%, 30 lat to 3 326,51 zł', () => {
  assert.equal(round2(monthlyPayment(500000, 7, 30)), 3326.51);
  assert.equal(round2(monthlyPayment(400000, 6.9, 30)), 2634.4);
  assert.equal(round2(monthlyPayment(300000, 0, 25)), 1000);
  assert.equal(monthlyPayment(0, 7, 30), 0);
  assert.equal(monthlyPayment(100000, 7, 0), 0);
});

test('kredyt: kwota, liczba rat, odsetki i harmonogram', () => {
  const result = mortgage({ price: 625000, downPayment: 125000, years: 30, rate: 7 });
  assert.equal(result.loan, 500000);
  assert.equal(result.months, 360);
  assert.equal(result.payment, 3326.51);
  assert.equal(result.schedule.length, 30);
  assert.equal(result.schedule.at(-1).balance, 0);
  const capital = result.schedule.reduce((sum, row) => sum + row.capital, 0);
  assert.ok(Math.abs(capital - 500000) < 1, `spłacony kapitał ${capital}`);
  assert.ok(Math.abs(result.total - result.payment * 360) < 5, 'suma rat zgadza się z całkowitym kosztem');
  assert.ok(Math.abs(result.interest - (result.total - result.loan)) < 0.01);
  assert.equal(result.downShare, 0.2);
  // Interest falls and capital grows from year to year.
  assert.ok(result.schedule[1].interest < result.schedule[0].interest);
  assert.ok(result.schedule[1].capital > result.schedule[0].capital);
});

test('kredyt nie może być ujemny', () => {
  assert.equal(mortgage({ price: 300000, downPayment: 400000, years: 20, rate: 7 }).loan, 0);
});

test('uwagi o wkładzie własnym', () => {
  assert.match(mortgageNotes({ price: 500000, downPayment: 25000 }), /co najmniej 10%/);
  assert.match(mortgageNotes({ price: 500000, downPayment: 75000 }), /poniżej 20%/);
  assert.equal(mortgageNotes({ price: 500000, downPayment: 100000 }), '');
});
