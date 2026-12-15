import assert from 'node:assert/strict';
import test from 'node:test';

import { BUILDINGS, DATA_DATE, EXTRAS, FLOORS, PRICE_LISTS, STATUS, UNITS, floorStats, generate, getUnit, hasPrice, listPricePerM2, summary, unitsOn } from '../src/assets/js/data.js';
import { SEED, random } from '../src/assets/js/rng.js';

const fingerprint = (units) => JSON.stringify(units.map((unit) => [unit.id, unit.area, unit.status, unit.price, unit.history]));
const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

test('ten sam seed daje te same dane, inny seed inne', () => {
  assert.equal(fingerprint(generate(SEED).units), fingerprint(UNITS));
  assert.notEqual(fingerprint(generate('inne-ziarno').units), fingerprint(UNITS));
  assert.equal(random('A-3-07:cena'), random('A-3-07:cena'));
  assert.ok(random('x') >= 0 && random('x') < 1);
});

test('88 mieszkań o unikalnych numerach w dwóch budynkach', () => {
  assert.equal(UNITS.length, 88);
  assert.equal(new Set(UNITS.map((unit) => unit.id)).size, 88);
  for (const unit of UNITS) {
    assert.match(unit.id, /^[AB]-[0-5]-\d{2}$/);
    assert.equal(unit.id, `${unit.building}-${unit.floor}-${unit.number}`);
    assert.ok(BUILDINGS[unit.building]);
    assert.ok(FLOORS.includes(unit.floor));
  }
  assert.equal(unitsOn('A', 0).length, 0, 'na parterze budynku A są lokale usługowe');
  assert.ok(unitsOn('B', 0).length > 0, 'na parterze budynku B są mieszkania z ogródkami');
});

test('metraże od 28 do 95 m² i od 1 do 4 pokoi', () => {
  for (const unit of UNITS) {
    assert.ok(unit.area >= 28 && unit.area <= 95, `${unit.id}: ${unit.area} m²`);
    assert.ok(unit.rooms >= 1 && unit.rooms <= 4, `${unit.id}: ${unit.rooms} pokoi`);
  }
  for (const rooms of [1, 2, 3, 4]) assert.ok(UNITS.some((unit) => unit.rooms === rooms), `brak mieszkań ${rooms}-pokojowych`);
});

test('przestrzeń zewnętrzna zależy od piętra', () => {
  for (const unit of UNITS) {
    if (unit.floor === 0) assert.equal(unit.outdoor.kind, 'ogródek', unit.id);
    else if (unit.floor === 5 && unit.corner) assert.equal(unit.outdoor.kind, 'taras', unit.id);
    else assert.equal(unit.outdoor.kind, 'balkon', unit.id);
    assert.ok(unit.outdoor.area > 3, `${unit.id}: za mała przestrzeń zewnętrzna`);
  }
});

test('ceny za m² realne dla Łodzi, a cena to metraż razy stawka', () => {
  for (const unit of UNITS) {
    assert.ok(unit.perM2 >= 8000 && unit.perM2 <= 12500, `${unit.id}: ${unit.perM2} zł/m²`);
    for (const entry of unit.history) assert.equal(entry.price, Math.round(entry.perM2 * unit.area));
    assert.equal(unit.price, unit.history.at(-1).price);
    assert.equal(unit.priceSince, unit.history.at(-1).date);
  }
});

test('ten sam układ mieszkania jest droższy na wyższym piętrze', () => {
  let pairs = 0;
  for (const building of Object.keys(BUILDINGS)) {
    const numbers = new Set(UNITS.filter((unit) => unit.building === building).map((unit) => unit.number));
    for (const number of numbers) {
      const column = UNITS.filter((unit) => unit.building === building && unit.number === number && unit.floor >= 1).sort((a, b) => a.floor - b.floor);
      for (let index = 1; index < column.length; index += 1) {
        if (column[index].type !== column[index - 1].type) continue;
        pairs += 1;
        assert.ok(listPricePerM2(column[index]) > listPricePerM2(column[index - 1]), `${column[index].id} powinno być droższe niż ${column[index - 1].id}`);
      }
    }
  }
  assert.ok(pairs > 40);
});

test('średnia cena cennikowa rośnie z każdym piętrem', () => {
  for (const building of Object.keys(BUILDINGS)) {
    const floors = FLOORS.map((floor) => unitsOn(building, floor)).filter((units) => units.length);
    const averages = floors.map((units) => average(units.map((unit) => listPricePerM2(unit))));
    for (let index = 1; index < averages.length; index += 1) assert.ok(averages[index] > averages[index - 1], `budynek ${building}: ${averages.join(' / ')}`);
  }
});

test('mieszkania w ofercie mają cenę z ostatniego cennika albo niższą po obniżce', () => {
  for (const unit of UNITS.filter(hasPrice)) {
    assert.ok(unit.perM2 <= listPricePerM2(unit), unit.id);
    assert.ok(unit.perM2 >= listPricePerM2(unit) * 0.96, unit.id);
  }
});

test('statusy: sprzedane mają datę sprzedaży, rezerwacje datę końca', () => {
  for (const unit of UNITS) {
    assert.ok(STATUS[unit.status], unit.id);
    if (unit.status === 'sprzedane') {
      assert.ok(unit.soldAt >= PRICE_LISTS[0].date && unit.soldAt <= DATA_DATE, unit.id);
      assert.ok(unit.history.at(-1).date <= unit.soldAt, `${unit.id}: cena zmieniona po sprzedaży`);
    }
    if (unit.status === 'rezerwacja') assert.ok(unit.reservedUntil > DATA_DATE, unit.id);
  }
  const stats = summary();
  assert.equal(stats.free + stats.reserved + stats.sold, 88);
  assert.ok(stats.free > 20, 'w ofercie powinno zostać sporo mieszkań');
});

test('historia ceny jest uporządkowana i zaczyna się od startu sprzedaży', () => {
  for (const unit of UNITS) {
    assert.equal(unit.history[0].date, PRICE_LISTS[0].date, unit.id);
    for (let index = 1; index < unit.history.length; index += 1) {
      assert.ok(unit.history[index].date > unit.history[index - 1].date, unit.id);
      assert.notEqual(unit.history[index].perM2, unit.history[index - 1].perM2, `${unit.id}: wpis bez zmiany ceny`);
    }
  }
});

test('statystyki pięter i wyszukiwanie po numerze', () => {
  const stats = floorStats('A', 3);
  const units = unitsOn('A', 3);
  assert.equal(stats.total, units.length);
  assert.equal(stats.free, units.filter((unit) => unit.status === 'wolne').length);
  assert.equal(stats.reserved, units.filter((unit) => unit.status === 'rezerwacja').length);
  assert.equal(getUnit(' a-3-07 ')?.id, 'A-3-07');
  assert.equal(getUnit('C-1-01'), null);
  assert.equal(getUnit(undefined), null);
});

test('dodatki: miejsca postojowe i komórki mają ceny i dostępność', () => {
  for (const kind of ['parking', 'storage']) {
    assert.equal(EXTRAS[kind][0].price, 0);
    for (const item of EXTRAS[kind].slice(1)) {
      assert.ok(item.price > 0 && item.free <= item.total, item.id);
    }
  }
  const garage = EXTRAS.parking.filter((item) => item.total).reduce((sum, item) => sum + item.total, 0);
  assert.equal(garage, 90, 'garaż ma 90 miejsc');
});
