// Apartments page: building picker and the search with filters kept in the address.
import { initUi, store, syncState } from './ui.js';
import { initPicker } from './picker.js';
import { UNITS } from './data.js';
import { DEFAULT_STATE, LISTS, RANGES, activeFilters, applyFilters, parseState, sortUnits, stateToQuery } from './filters.js';
import { TABLE_HEAD, unitCard, unitRow } from './cards.js';
import { plural } from './format.js';

initUi();
const picker = initPicker(document.querySelector('[data-picker]'));
picker?.select('A', 3);

const form = document.querySelector('[data-filters]');
const results = document.querySelector('[data-results]');
const count = document.querySelector('[data-results-count]');
const sort = document.querySelector('[data-sort]');
const views = [...document.querySelectorAll('[data-view]')];
const toggle = document.querySelector('[data-filters-toggle]');
const toggleCount = document.querySelector('[data-filters-count]');

let state = parseState(location.search);

function writeForm() {
  for (const [key, { param }] of Object.entries(LISTS)) {
    for (const input of form.querySelectorAll(`input[name="${param}"]`)) {
      input.checked = state[key].some((value) => String(value) === input.value);
    }
  }
  for (const [key, param] of Object.entries(RANGES)) form.elements[param].value = state[key] ?? '';
  form.elements.ulubione.checked = state.ulubione;
  sort.value = state.sort;
  views.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === state.widok)));
}

function readForm() {
  const next = { ...state };
  for (const [key, { param }] of Object.entries(LISTS)) {
    next[key] = [...form.querySelectorAll(`input[name="${param}"]:checked`)].map((input) => input.value);
  }
  for (const [key, param] of Object.entries(RANGES)) next[key] = form.elements[param].value;
  next.ulubione = form.elements.ulubione.checked;
  return parseState(stateToQuery(next));
}

const countText = (n) => (n === 0 ? 'Brak mieszkań' : `${n} ${plural(n, ['mieszkanie', 'mieszkania', 'mieszkań'])}`);

function render() {
  const favorites = store.favorites();
  const compared = store.compared();
  const list = sortUnits(applyFilters(UNITS, state, { favorites }), state.sort);
  const flags = (unit) => ({ favorite: favorites.includes(unit.id), compared: compared.includes(unit.id) });
  count.textContent = countText(list.length);
  const active = activeFilters(state);
  toggleCount.textContent = active ? `(${active})` : '';
  if (!list.length) {
    results.innerHTML = `<div class="empty-state"><strong>Nic nie pasuje do wszystkich warunków</strong><p>${state.ulubione && !favorites.length ? 'Nie masz jeszcze ulubionych mieszkań. Dodasz je sercem na karcie mieszkania.' : 'Usuń jeden z filtrów albo zacznij od nowa.'}</p><button type="button" class="button button--ghost button--small" data-reset>Wyczyść filtry</button></div>`;
    return;
  }
  results.innerHTML = state.widok === 'tabela'
    ? `<div class="table-scroll" tabindex="0" role="region" aria-label="Wyniki wyszukiwania"><table class="data-table results-table">${TABLE_HEAD}<tbody>${list.map((unit) => unitRow(unit, flags(unit))).join('')}</tbody></table></div>`
    : `<div class="card-grid">${list.map((unit) => unitCard(unit, flags(unit))).join('')}</div>`;
}

function update({ push = false } = {}) {
  const url = `${location.pathname}${stateToQuery(state)}${location.hash}`;
  if (push) history.pushState(null, '', url);
  else history.replaceState(null, '', url);
  render();
}

let typing = 0;
form.addEventListener('input', (event) => {
  const delay = event.target.type === 'number' ? 350 : 0;
  clearTimeout(typing);
  typing = setTimeout(() => {
    state = readForm();
    update();
  }, delay);
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  state = readForm();
  update();
  form.classList.remove('is-open');
  toggle.setAttribute('aria-expanded', 'false');
  results.scrollIntoView({ block: 'start' });
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-reset]')) return;
  state = { ...DEFAULT_STATE, sort: state.sort, widok: state.widok };
  writeForm();
  update();
});
sort.addEventListener('change', () => {
  state = { ...state, sort: sort.value };
  update();
});
views.forEach((button) => button.addEventListener('click', () => {
  state = { ...state, widok: button.dataset.view };
  views.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  update();
}));
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  form.classList.toggle('is-open', open);
});
window.addEventListener('popstate', () => {
  state = parseState(location.search);
  writeForm();
  render();
});
// Favourites filter depends on the stored list, so re-render when it changes.
window.addEventListener('kl:store', (event) => {
  if (event.detail.key === 'kl:ulubione' && state.ulubione) {
    render();
    syncState();
  }
});

writeForm();
render();
syncState();
