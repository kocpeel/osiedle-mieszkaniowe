// Shared HTML for apartment cards, table rows and the comparison table.
import { STATUS, compassName, hasPrice } from './data.js';
import { formatArea, formatDate, formatDateShort, formatNumber, formatPerM2, formatZl, floorLabel, roomsLabel } from './format.js';
import { esc, miniPlanSvg } from './plan-svg.js';

export const ICONS = {
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"/></svg>',
  compare: '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="M4 5h7v14H4zM13 5h7v14h-7z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

export const href = (unit) => `mieszkanie.html?id=${unit.id}`;
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
export const outdoorLabel = (unit) => `${unit.outdoor.kind} ${formatNumber(unit.outdoor.area, 1)} m²`;
export const exposureLabel = (unit) => unit.exposure.map(compassName).join(', ');
export const statusBadge = (unit) => `<span class="status status--${unit.status}">${STATUS[unit.status].label}</span>`;
export const placeLabel = (unit) => `Budynek ${unit.building}, ${floorLabel(unit.floor)}`;

// Last price change was a cut (e.g. the November correction).
export function priceCut(unit) {
  const [previous, current] = unit.history.slice(-2);
  return hasPrice(unit) && unit.history.length > 1 && current.perM2 < previous.perM2 ? current : null;
}

function priceBlock(unit) {
  if (!hasPrice(unit)) return '<p class="unit-price unit-price--none">Mieszkanie sprzedane</p>';
  const cut = priceCut(unit);
  return `<p class="unit-price"><strong>${formatZl(unit.price)}</strong><span>${formatPerM2(unit.perM2)}</span></p>
    ${unit.status === 'rezerwacja' ? `<p class="unit-note">Rezerwacja do ${formatDateShort(unit.reservedUntil)}</p>` : cut ? `<p class="unit-note unit-note--cut">Cena obniżona ${formatDate(cut.date).replace(/ \d{4}$/, '')}</p>` : ''}`;
}

export function actionButtons(unit, { favorite = false, compared = false } = {}) {
  return `<button type="button" class="icon-button" data-action="favorite" data-id="${unit.id}" aria-pressed="${favorite}" aria-label="Ulubione: ${unit.id}" title="Dodaj do ulubionych">${ICONS.heart}</button>
    <button type="button" class="icon-button" data-action="compare" data-id="${unit.id}" aria-pressed="${compared}" aria-label="Porównaj: ${unit.id}" title="Dodaj do porównania">${ICONS.compare}</button>`;
}

export function unitCard(unit, state = {}) {
  return `<article class="unit-card is-${unit.status}" data-id="${unit.id}">
  <a class="unit-card-plan" href="${href(unit)}" tabindex="-1" aria-hidden="true">${miniPlanSvg(unit, { label: false })}</a>
  <div class="unit-card-body">
    <p class="unit-card-top">${statusBadge(unit)}<span>${esc(placeLabel(unit))}</span></p>
    <div class="unit-card-head">
      <h3 class="unit-card-title"><a href="${href(unit)}"><span class="visually-hidden">Mieszkanie </span>${unit.id}</a></h3>
      <div class="unit-card-actions">${actionButtons(unit, state)}</div>
    </div>
    <p class="unit-facts"><span>${roomsLabel(unit.rooms)}</span><span>${formatArea(unit.area)}</span></p>
    <p class="unit-meta">${esc(capitalize(outdoorLabel(unit)))} · okna: ${esc(exposureLabel(unit))}</p>
    ${priceBlock(unit)}
  </div>
</article>`;
}

export function unitRow(unit, state = {}) {
  const priced = hasPrice(unit);
  return `<tr class="is-${unit.status}" data-id="${unit.id}">
  <th scope="row"><a href="${href(unit)}">${unit.id}</a></th>
  <td>${unit.building}</td>
  <td>${unit.floor === 0 ? 'P' : unit.floor}</td>
  <td>${unit.rooms}</td>
  <td class="num">${formatNumber(unit.area, 2)}</td>
  <td>${esc(unit.outdoor.kind)}</td>
  <td>${esc(unit.exposure.map((side) => ({ N: 'Pn', E: 'Wsch', S: 'Pd', W: 'Zach' })[side]).join(', '))}</td>
  <td>${statusBadge(unit)}</td>
  <td class="num">${priced ? formatNumber(unit.perM2) : '—'}</td>
  <td class="num"><strong>${priced ? formatNumber(unit.price) : '—'}</strong></td>
  <td class="actions">${actionButtons(unit, state)}</td>
</tr>`;
}

export const TABLE_HEAD = `<thead><tr><th scope="col">Lokal</th><th scope="col">Bud.</th><th scope="col">Piętro</th><th scope="col">Pokoje</th><th scope="col" class="num">m²</th><th scope="col">Na zewnątrz</th><th scope="col">Okna</th><th scope="col">Status</th><th scope="col" class="num">zł/m²</th><th scope="col" class="num">Cena, zł</th><th scope="col"><span class="visually-hidden">Akcje</span></th></tr></thead>`;

// Side-by-side comparison of up to three apartments; the best value in a row is marked.
export function compareTable(units) {
  const rows = [
    ['Status', (unit) => statusBadge(unit)],
    ['Położenie', (unit) => esc(placeLabel(unit))],
    ['Pokoje', (unit) => roomsLabel(unit.rooms), (unit) => unit.rooms, 'max'],
    ['Powierzchnia', (unit) => formatArea(unit.area), (unit) => unit.area, 'max'],
    ['Na zewnątrz', (unit) => esc(outdoorLabel(unit)), (unit) => unit.outdoor.area, 'max'],
    ['Okna', (unit) => esc(exposureLabel(unit))],
    ['Widok', (unit) => esc(unit.view)],
    ['Cena', (unit) => (hasPrice(unit) ? formatZl(unit.price) : 'sprzedane'), (unit) => (hasPrice(unit) ? unit.price : null), 'min'],
    ['Cena za m²', (unit) => (hasPrice(unit) ? formatPerM2(unit.perM2) : '—'), (unit) => (hasPrice(unit) ? unit.perM2 : null), 'min'],
  ];
  const body = rows.map(([label, cell, value, best]) => {
    let winner = null;
    if (value && units.length > 1) {
      const values = units.map(value).filter((v) => v != null);
      winner = best === 'max' ? Math.max(...values) : Math.min(...values);
      if (values.every((v) => v === winner)) winner = null;
    }
    return `<tr><th scope="row">${label}</th>${units.map((unit) => `<td${winner != null && value(unit) === winner ? ' class="is-best"' : ''}>${cell(unit)}</td>`).join('')}</tr>`;
  }).join('');
  return `<table class="compare-table">
  <thead><tr><td></td>${units.map((unit) => `<th scope="col"><div class="compare-plan">${miniPlanSvg(unit, { label: false })}</div><a href="${href(unit)}">Mieszkanie ${unit.id}</a><button type="button" class="text-button" data-action="compare" data-id="${unit.id}" aria-pressed="true">Usuń</button></th>`).join('')}</tr></thead>
  <tbody>${body}</tbody>
</table>`;
}
