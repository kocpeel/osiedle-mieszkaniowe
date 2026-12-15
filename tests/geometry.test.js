import assert from 'node:assert/strict';
import test from 'node:test';

import { DEPTH, UNITS, floorSlots, BUILDINGS, FLOORS } from '../src/assets/js/data.js';
import { LAYOUTS, buildPlan, cm, sharedEdge } from '../src/assets/js/geometry.js';
import { apartmentSvg } from '../src/assets/js/plan-svg.js';
import { floorSvg } from '../src/assets/js/floor-svg.js';
import { elevationSvg } from '../src/assets/js/elevation-svg.js';

const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

test('suma pomieszczeń równa się metrażowi mieszkania', () => {
  for (const unit of UNITS) {
    const sum = cm(unit.roomList.reduce((total, room) => total + room.area, 0));
    assert.equal(sum, unit.area, unit.id);
    // Rounding each room to 0.01 m² may move the total by a few hundredths.
    assert.ok(Math.abs(unit.area - unit.plan.width * unit.plan.depth) <= 0.03, `${unit.id}: ${unit.area} wobec ${unit.plan.width} × ${unit.plan.depth}`);
  }
});

test('pomieszczenia wypełniają obrys i nie nachodzą na siebie', () => {
  for (const unit of UNITS) {
    const { rooms, width, depth } = unit.plan;
    const covered = rooms.reduce((total, room) => total + room.w * room.h, 0);
    assert.ok(Math.abs(covered - width * depth) < 1e-6, unit.id);
    rooms.forEach((room, index) => {
      assert.ok(room.x >= -1e-9 && room.y >= -1e-9 && room.x + room.w <= width + 1e-9 && room.y + room.h <= depth + 1e-9, `${unit.id}: ${room.key} poza obrysem`);
      for (const other of rooms.slice(index + 1)) assert.ok(overlap(room, other) < 1e-6, `${unit.id}: ${room.key} nachodzi na ${other.key}`);
    });
  }
});

test('pomieszczenia mają rozsądne wymiary', () => {
  const minimum = { living: 16, bed: 8, bath: 3.5, wc: 1.5, hall: 3, store: 1.5 };
  for (const unit of UNITS) {
    for (const room of unit.plan.rooms) {
      assert.ok(room.area >= (minimum[room.kind] ?? 1), `${unit.id}: ${room.label} ma ${room.area} m²`);
      assert.ok(Math.min(room.w, room.h) >= 1.0, `${unit.id}: ${room.label} węższe niż 1 m`);
    }
    const living = unit.plan.rooms.filter((room) => room.kind === 'living');
    assert.equal(living.length, 1, `${unit.id}: powinien być jeden pokój dzienny`);
    assert.ok(unit.plan.rooms.some((room) => room.kind === 'bath'), `${unit.id}: brak łazienki`);
  }
});

test('drzwi leżą na wspólnych ścianach, a pokoje mają okna', () => {
  for (const unit of UNITS) {
    assert.ok(unit.plan.doors.length >= unit.plan.rooms.length - 1, `${unit.id}: za mało drzwi`);
    for (const room of unit.plan.rooms.filter((item) => item.kind === 'living' || item.kind === 'bed')) {
      assert.ok(unit.plan.windows.some((window) => window.room === room.key), `${unit.id}: ${room.label} bez okna`);
    }
  }
  assert.ok(sharedEdge({ x: 0, y: 0, w: 2, h: 2 }, { x: 2, y: 0, w: 2, h: 2 }));
  assert.equal(sharedEdge({ x: 0, y: 0, w: 2, h: 2 }, { x: 3, y: 0, w: 2, h: 2 }), null);
});

test('każdy typ układu da się zbudować w kilku szerokościach', () => {
  for (const type of Object.keys(LAYOUTS)) {
    const slot = UNITS.find((unit) => unit.type === type);
    if (!slot) continue;
    for (const delta of [-0.2, 0, 0.2]) {
      const plan = buildPlan(type, { width: slot.plan.width + delta, depth: slot.plan.depth, corner: slot.corner });
      assert.ok(plan.rooms.length >= 3, type);
    }
  }
  assert.throws(() => buildPlan('nie-ma', { width: 6, depth: 7 }), /Nieznany typ/);
});

test('mieszkania na piętrze mieszczą się w obrysie budynku i się nie nakładają', () => {
  for (const building of Object.values(BUILDINGS)) {
    for (const floor of FLOORS) {
      const units = UNITS.filter((unit) => unit.building === building.id && unit.floor === floor).map((unit) => ({ id: unit.id, ...unit.slot }));
      units.forEach((unit, index) => {
        assert.ok(unit.x >= -1e-9 && unit.x + unit.w <= building.length + 1e-9 && unit.y >= -1e-9 && unit.y + unit.h <= DEPTH + 1e-9, `${unit.id} poza budynkiem`);
        for (const other of units.slice(index + 1)) assert.ok(overlap(unit, other) < 1e-6, `${unit.id} nachodzi na ${other.id}`);
      });
      assert.ok(floorSlots(building, floor).slots.length > 0);
    }
  }
});

test('rysunki SVG powstają z danych', () => {
  const unit = UNITS.find((item) => item.id === 'A-3-07');
  const plan = apartmentSvg(unit);
  assert.match(plan, /^<svg/);
  for (const room of unit.roomList) assert.ok(plan.includes(room.label), `rzut bez etykiety ${room.label}`);
  const floor = floorSvg('A', 3, UNITS.filter((item) => item.building === 'A' && item.floor === 3));
  assert.equal(floor.match(/class="fp-unit /g).length, 8);
  const elevation = elevationSvg(UNITS);
  assert.equal(elevation.match(/<g class="el-floor[ "]/g).length, 12, 'po 6 kondygnacji w dwóch budynkach');
  assert.equal(elevation.match(/el-floor--services/g).length, 1, 'parter budynku A to lokale usługowe');
});
