import assert from 'node:assert/strict';
import test from 'node:test';

import { UNITS, hasPrice } from '../src/assets/js/data.js';
import { DEFAULT_STATE, activeFilters, applyFilters, normalizeState, parseState, sortUnits, stateToQuery } from '../src/assets/js/filters.js';

const ids = (units) => units.map((unit) => unit.id);

test('pusty adres daje stan domyślny: wolne i w rezerwacji', () => {
  const state = parseState('');
  assert.deepEqual(state, { ...DEFAULT_STATE });
  assert.equal(stateToQuery(state), '');
  assert.equal(activeFilters(state), 0);
  const list = applyFilters(UNITS, state);
  assert.equal(list.length, UNITS.filter((unit) => unit.status !== 'sprzedane').length);
});

test('stan przechodzi przez adres i wraca bez zmian', () => {
  const state = normalizeState({ pokoje: [3, 2], pietro: [4, 0], budynek: ['B'], przestrzen: ['taras'], strona: ['S', 'W'], status: ['wolne'], powOd: '45', powDo: 80, cenaOd: 400, cenaDo: '700,5', ulubione: true, sort: 'cena-rosnaco', widok: 'tabela' });
  const query = stateToQuery(state);
  assert.equal(query, '?pokoje=2,3&pietro=0,4&budynek=B&przestrzen=taras&strona=S,W&status=wolne&pow-od=45&pow-do=80&cena-od=400&cena-do=700.5&ulubione=1&sort=cena-rosnaco&widok=tabela');
  assert.deepEqual(parseState(query), state);
  assert.equal(activeFilters(state), 9);
});

test('błędne wartości w adresie są pomijane', () => {
  const state = parseState('?pokoje=2,9,x&pietro=7&budynek=c,a&pow-od=-5&cena-do=abc&sort=losowo&widok=mapa&status=zle');
  assert.deepEqual(state.pokoje, [2]);
  assert.deepEqual(state.pietro, []);
  assert.deepEqual(state.budynek, ['A']);
  assert.equal(state.powOd, null);
  assert.equal(state.cenaDo, null);
  assert.equal(state.sort, 'polecane');
  assert.equal(state.widok, 'karty');
  assert.deepEqual(state.status, ['wolne', 'rezerwacja']);
});

test('odwrócony zakres jest zamieniany, a status=wszystkie pokazuje też sprzedane', () => {
  const state = parseState('?pow-od=80&pow-do=40&status=wszystkie');
  assert.equal(state.powOd, 40);
  assert.equal(state.powDo, 80);
  assert.deepEqual(state.status, []);
  assert.equal(stateToQuery(state), '?status=wszystkie&pow-od=40&pow-do=80');
  assert.equal(applyFilters(UNITS, state).length, UNITS.filter((unit) => unit.area >= 40 && unit.area <= 80).length);
});

test('filtry łączą się warunkiem i', () => {
  const list = applyFilters(UNITS, parseState('?pokoje=2,3&budynek=B&pietro=1,2,3&strona=S'));
  assert.ok(list.length > 0);
  for (const unit of list) {
    assert.ok([2, 3].includes(unit.rooms) && unit.building === 'B' && [1, 2, 3].includes(unit.floor) && unit.exposure.includes('S'));
    assert.notEqual(unit.status, 'sprzedane');
  }
  const expected = UNITS.filter((unit) => [2, 3].includes(unit.rooms) && unit.building === 'B' && [1, 2, 3].includes(unit.floor) && unit.exposure.includes('S') && unit.status !== 'sprzedane');
  assert.deepEqual(ids(list), ids(expected));
});

test('filtr ceny podaje się w tysiącach i pomija lokale bez ceny', () => {
  const list = applyFilters(UNITS, parseState('?cena-od=400&cena-do=600&status=wszystkie'));
  assert.ok(list.length > 0);
  for (const unit of list) assert.ok(hasPrice(unit) && unit.price >= 400000 && unit.price <= 600000);
});

test('przestrzeń zewnętrzna i ulubione', () => {
  assert.ok(applyFilters(UNITS, parseState('?przestrzen=ogrodek')).every((unit) => unit.floor === 0 && unit.building === 'B'));
  assert.ok(applyFilters(UNITS, parseState('?przestrzen=taras')).every((unit) => unit.floor === 5));
  const favorites = ['A-3-07', 'B-1-07', 'A-1-01'];
  const list = applyFilters(UNITS, parseState('?ulubione=1&status=wszystkie'), { favorites });
  assert.deepEqual(ids(list).sort(), [...favorites].sort());
  assert.equal(applyFilters(UNITS, parseState('?ulubione=1')).length, 0);
});

test('sortowanie po cenie, metrażu i piętrze', () => {
  const offered = applyFilters(UNITS, parseState(''));
  const byPrice = sortUnits(offered, 'cena-rosnaco');
  for (let index = 1; index < byPrice.length; index += 1) assert.ok(byPrice[index].price >= byPrice[index - 1].price);
  const byPriceDown = sortUnits(offered, 'cena-malejaco');
  assert.equal(byPriceDown[0].id, byPrice.at(-1).id);
  const byArea = sortUnits(UNITS, 'metraz-malejaco');
  for (let index = 1; index < byArea.length; index += 1) assert.ok(byArea[index].area <= byArea[index - 1].area);
  const byFloor = sortUnits(UNITS, 'pietro-malejaco');
  assert.equal(byFloor[0].floor, 5);
  assert.equal(byFloor.at(-1).floor, 0);
});

test('sprzedane bez ceny trafiają na koniec przy sortowaniu po cenie', () => {
  const all = sortUnits(UNITS, 'cena-rosnaco');
  const firstSold = all.findIndex((unit) => !hasPrice(unit));
  assert.ok(firstSold > 0);
  assert.ok(all.slice(firstSold).every((unit) => !hasPrice(unit)));
  const recommended = sortUnits(UNITS, 'polecane');
  assert.equal(recommended[0].status, 'wolne');
  assert.equal(recommended.at(-1).status, 'sprzedane');
  assert.deepEqual(sortUnits(UNITS, 'nieznane'), recommended);
});
