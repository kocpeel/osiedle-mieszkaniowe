import assert from 'node:assert/strict';
import test from 'node:test';

import { CATEGORIES, MAP, PLACES, WALK_SPEED, mapSvg, placesByDistance, walkingDistance, walkingMinutes } from '../src/assets/js/map.js';
import { BUILDING_PROGRESS, DIARY, STAGES, overallProgress, stageStatus, timelineHtml } from '../src/assets/js/progress.js';

test('punkty na mapie: kategorie, numeracja od najbliższego i czas dojścia', () => {
  const ids = new Set(CATEGORIES.map((category) => category.id));
  for (const place of PLACES) {
    assert.ok(ids.has(place.category), place.id);
    assert.ok(place.x > 0 && place.x < MAP.width && place.y > 0 && place.y < MAP.height, `${place.id} poza mapą`);
  }
  const sorted = placesByDistance();
  assert.deepEqual(sorted.map((place) => place.number), PLACES.map((_, index) => index + 1));
  for (let index = 1; index < sorted.length; index += 1) assert.ok(sorted[index].distance >= sorted[index - 1].distance);
  for (const place of sorted) assert.equal(place.minutes, Math.max(1, Math.round(walkingDistance(place) / WALK_SPEED)));
  const tram = PLACES.find((place) => place.id === 'tramwaj');
  assert.equal(walkingMinutes(tram), 2, 'tramwaj 2 minuty pieszo, tak jak w tekstach');
  const park = PLACES.find((place) => place.id === 'park');
  assert.equal(walkingMinutes(park), 1);
});

test('mapa jest rysowana w SVG bez zewnętrznych zasobów', () => {
  const svg = mapSvg();
  assert.match(svg, /^<svg/);
  assert.ok(!/https?:\/\//.test(svg.replace(/xmlns(:\w+)?="[^"]+"/g, '')), 'mapa nie pobiera nic z sieci');
});

test('postęp budowy: 62% z wag etapów', () => {
  assert.equal(STAGES.reduce((sum, stage) => sum + stage.weight, 0), 100);
  assert.equal(overallProgress(), 62);
  assert.equal(overallProgress([{ weight: 1, progress: 100 }, { weight: 1, progress: 0 }]), 50);
  assert.deepEqual(STAGES.map(stageStatus).filter((status) => status === 'current').length, 2);
  assert.ok(BUILDING_PROGRESS.A > BUILDING_PROGRESS.B);
  assert.ok(STAGES.some((stage) => stage.title === 'Odbiory i przekazanie mieszkań' && stage.to === '2027-12'), 'oddanie w IV kwartale 2027');
  for (let index = 1; index < DIARY.length; index += 1) assert.ok(DIARY[index].date < DIARY[index - 1].date);
});

test('oś czasu ma wszystkie etapy i opis postępu', () => {
  const html = timelineHtml();
  assert.equal(html.match(/class="timeline-item/g).length, STAGES.length);
  assert.ok(html.includes('w toku, 70%'));
});
