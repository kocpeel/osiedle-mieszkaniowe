// Building picker: floors on the elevation, a tooltip with free units, and the floor plan panel.
// Works with mouse, touch and keyboard (arrow keys move between floors and buildings).
import { BUILDINGS, FLOORS, STATUS, floorName, floorStats, hasPrice, unitsOn } from './data.js';
import { elevationViewBox } from './elevation-svg.js';
import { floorSvg } from './floor-svg.js';
import { formatNumber, formatZl, plural } from './format.js';

const freeLabel = (count) => `${count} ${plural(count, ['wolne', 'wolne', 'wolnych'])}`;
const box = (b) => `${b.x} ${b.y} ${b.w} ${b.h}`;

function tipHtml(building, floor) {
  const stats = floorStats(building, floor);
  const units = unitsOn(building, floor);
  if (!units.length) return `<strong>${BUILDINGS[building].name}, parter</strong>Lokale usługowe, rowerownia i wózkownia`;
  const offered = units.filter((unit) => unit.status === 'wolne');
  const from = offered.length ? Math.min(...offered.map((unit) => unit.price)) : null;
  return `<strong>${BUILDINGS[building].name}, ${floorName(floor).toLowerCase()}</strong><span class="tip-free">${freeLabel(stats.free)}</span> z ${stats.total}${stats.reserved ? `, ${stats.reserved} w rezerwacji` : ''}${from ? `<br>od ${formatZl(from)}` : '<br>brak wolnych mieszkań'}`;
}

function listHtml(units) {
  if (!units.length) {
    return '<p class="floor-note">Na parterze budynku A są cztery lokale usługowe od ulicy Krosiennej, rowerownia i wózkownia. Mieszkania zaczynają się od 1. piętra.</p>';
  }
  const rows = units.map((unit) => `<tr class="is-${unit.status}" data-id="${unit.id}">
    <th scope="row"><a href="mieszkanie.html?id=${unit.id}">${unit.number}</a></th>
    <td>${unit.rooms}</td>
    <td class="num">${formatNumber(unit.area, 2)}</td>
    <td class="num">${hasPrice(unit) ? formatNumber(unit.price) : '—'}</td>
    <td><span class="status status--${unit.status}">${STATUS[unit.status].label}</span></td>
  </tr>`).join('');
  return `<table class="floor-list"><caption class="visually-hidden">Mieszkania na piętrze</caption><thead><tr><th scope="col">Nr</th><th scope="col">Pokoje</th><th scope="col" class="num">m²</th><th scope="col" class="num">Cena, zł</th><th scope="col">Status</th></tr></thead><tbody>${rows}</tbody></table>`;
}

export function initPicker(root) {
  if (!root) return null;
  const svg = root.querySelector('svg.el');
  const stage = root.querySelector('.picker-stage');
  const tip = root.querySelector('[data-picker-tip]');
  const panel = root.querySelector('[data-picker-panel]');
  const chips = [...root.querySelectorAll('[data-floor-chip]')];
  const tabs = [...root.querySelectorAll('[data-building-tab]')];
  const bands = [...svg.querySelectorAll('.el-floor')];
  const bandOf = (building, floor) => bands.find((band) => band.dataset.building === building && Number(band.dataset.floor) === floor);
  const narrow = matchMedia('(max-width: 760px)');
  let current = null;
  let shownBuilding = 'A';

  bands.forEach((band, index) => band.setAttribute('tabindex', index === 0 ? '0' : '-1'));

  function placeTip(band) {
    const rect = band.getBoundingClientRect();
    const host = stage.getBoundingClientRect();
    tip.innerHTML = tipHtml(band.dataset.building, Number(band.dataset.floor));
    tip.hidden = false;
    const half = tip.offsetWidth / 2;
    const x = Math.min(Math.max(rect.left + rect.width / 2 - host.left, half + 4), host.width - half - 4);
    tip.style.left = `${x}px`;
    tip.style.top = `${rect.top - host.top}px`;
  }
  const hideTip = () => {
    tip.hidden = true;
  };

  function showBuilding(building) {
    shownBuilding = building;
    tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.buildingTab === building)));
    svg.setAttribute('viewBox', box(elevationViewBox(narrow.matches ? building : 'all')));
    root.querySelectorAll('.floor-nav-group').forEach((group, index) => group.classList.toggle('is-hidden', narrow.matches && Object.keys(BUILDINGS)[index] !== building));
  }

  function highlight(id, on) {
    panel.querySelector(`.fp-unit[data-id="${id}"]`)?.classList.toggle('is-active', on);
    panel.querySelector(`tr[data-id="${id}"]`)?.classList.toggle('is-active', on);
  }

  function select(building, floor, { focus = false, scroll = false } = {}) {
    current = { building, floor };
    for (const band of bands) {
      const on = band === bandOf(building, floor);
      band.classList.toggle('is-selected', on);
      band.setAttribute('aria-pressed', String(on));
      band.setAttribute('tabindex', on ? '0' : '-1');
    }
    chips.forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.building === building && Number(chip.dataset.floor) === floor)));
    if (narrow.matches && building !== shownBuilding) showBuilding(building);
    const units = unitsOn(building, floor);
    const stats = floorStats(building, floor);
    const b = BUILDINGS[building];
    const index = FLOORS.indexOf(floor);
    panel.innerHTML = `<div class="floor-panel">
  <div class="floor-panel-head">
    <h3 class="floor-panel-title"><small>${b.name} · ${b.views.top} i ${b.views.bottom}</small>${floorName(floor)}</h3>
    ${units.length ? `<p class="floor-panel-stats"><span><span class="swatch swatch--wolne"></span>${freeLabel(stats.free)}</span><span><span class="swatch swatch--rezerwacja"></span>${stats.reserved} w rezerwacji</span><span><span class="swatch swatch--sprzedane"></span>${stats.total - stats.free - stats.reserved} ${plural(stats.total - stats.free - stats.reserved, ['sprzedane', 'sprzedane', 'sprzedanych'])}</span></p>` : ''}
    <div class="floor-panel-nav">
      <button type="button" data-step="1"${index === FLOORS.length - 1 ? ' disabled' : ''}>Piętro wyżej ↑</button>
      <button type="button" data-step="-1"${index === 0 ? ' disabled' : ''}>Piętro niżej ↓</button>
    </div>
  </div>
  <div class="floor-panel-body">
    <div class="floor-plan">${floorSvg(building, floor, units)}</div>
    <div class="floor-units">${listHtml(units)}</div>
  </div>
</div>`;
    if (focus) panel.focus({ preventScroll: true });
    if (scroll) panel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  function step(delta) {
    if (!current) return;
    const index = FLOORS.indexOf(current.floor) + delta;
    if (index >= 0 && index < FLOORS.length) select(current.building, FLOORS[index]);
  }

  // Elevation: hover, click, keyboard.
  for (const band of bands) {
    const { building } = band.dataset;
    const floor = Number(band.dataset.floor);
    band.addEventListener('pointerenter', () => placeTip(band));
    band.addEventListener('pointerleave', hideTip);
    band.addEventListener('focus', () => placeTip(band));
    band.addEventListener('blur', hideTip);
    band.addEventListener('click', () => {
      hideTip();
      select(building, floor, { scroll: narrow.matches || matchMedia('(pointer: coarse)').matches });
    });
    band.addEventListener('keydown', (event) => {
      const moves = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        hideTip();
        select(building, floor, { focus: false });
        return;
      }
      if (!moves[event.key]) return;
      event.preventDefault();
      const ids = Object.keys(BUILDINGS);
      const [db, df] = moves[event.key];
      const nextBuilding = ids[Math.min(Math.max(ids.indexOf(building) + db, 0), ids.length - 1)];
      const nextFloor = FLOORS[Math.min(Math.max(FLOORS.indexOf(floor) + df, 0), FLOORS.length - 1)];
      const target = bandOf(nextBuilding, nextFloor);
      if (!target) return;
      bands.forEach((item) => item.setAttribute('tabindex', item === target ? '0' : '-1'));
      if (nextBuilding !== shownBuilding && narrow.matches) showBuilding(nextBuilding);
      target.focus();
    });
  }

  chips.forEach((chip) => chip.addEventListener('click', () => select(chip.dataset.building, Number(chip.dataset.floor))));
  tabs.forEach((tab) => tab.addEventListener('click', () => showBuilding(tab.dataset.buildingTab)));
  narrow.addEventListener('change', () => showBuilding(current?.building ?? shownBuilding));

  panel.addEventListener('click', (event) => {
    const button = event.target.closest('[data-step]');
    if (button) step(Number(button.dataset.step));
  });
  for (const type of ['pointerover', 'focusin']) {
    panel.addEventListener(type, (event) => {
      const item = event.target.closest('[data-id]');
      panel.querySelectorAll('.is-active').forEach((node) => node.classList.remove('is-active'));
      if (item) highlight(item.dataset.id, true);
    });
  }
  panel.addEventListener('pointerleave', () => panel.querySelectorAll('.is-active').forEach((node) => node.classList.remove('is-active')));

  showBuilding('A');
  const initial = root.dataset.initial?.split('-');
  if (initial?.length === 2) select(initial[0], Number(initial[1]));
  return { select };
}
