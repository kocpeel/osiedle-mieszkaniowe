// Shared page behaviour: mobile menu, favourites and comparison buttons, compare bar and dialog,
// toast messages and gentle reveal on scroll.
import { getUnit } from './data.js';
import { COMPARE_LIMIT, getStore } from './store.js';
import { ICONS, compareTable } from './cards.js';

export const store = getStore((id) => Boolean(getUnit(id)));

let toastTimer = 0;
export function toast(message) {
  const box = document.querySelector('[data-toast]');
  if (!box) return;
  box.textContent = message;
  box.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('is-visible'), 3200);
}

function initMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('menu');
  const label = toggle?.querySelector('[data-menu-label]');
  if (!toggle || !nav) return;
  const setOpen = (open) => {
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Zamknij menu' : 'Otwórz menu';
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  matchMedia('(min-width: 1181px)').addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}

function renderCompareBar(ids) {
  const bar = document.querySelector('[data-compare-bar]');
  if (!bar) return;
  bar.hidden = ids.length === 0;
  document.body.classList.toggle('has-compare', ids.length > 0);
  bar.querySelector('[data-compare-count]').textContent = `${ids.length} z ${COMPARE_LIMIT}`;
  bar.querySelector('[data-compare-list]').innerHTML = ids.map((id) => `<li><a href="mieszkanie.html?id=${id}">${id}</a><button type="button" data-action="compare" data-id="${id}" aria-pressed="true" aria-label="Usuń ${id} z porównania">${ICONS.close}</button></li>`).join('');
  bar.querySelector('[data-action="open-compare"]').disabled = ids.length < 2;
}

function renderCompareDialog() {
  const dialog = document.querySelector('[data-compare-dialog]');
  if (!dialog?.open) return;
  const units = store.compared().map(getUnit).filter(Boolean);
  if (units.length === 0) {
    dialog.close();
    return;
  }
  dialog.querySelector('[data-compare-table]').innerHTML = compareTable(units);
}

export function openCompare() {
  const dialog = document.querySelector('[data-compare-dialog]');
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  renderCompareDialog();
}

// Keeps every favourite/compare button, counter and the bar in step with the store.
export function syncState() {
  const favorites = store.favorites();
  const compared = store.compared();
  for (const button of document.querySelectorAll('[data-action="favorite"][data-id]')) button.setAttribute('aria-pressed', String(favorites.includes(button.dataset.id)));
  for (const button of document.querySelectorAll('[data-action="compare"][data-id]')) button.setAttribute('aria-pressed', String(compared.includes(button.dataset.id)));
  for (const counter of document.querySelectorAll('[data-fav-count]')) counter.textContent = String(favorites.length);
  for (const link of document.querySelectorAll('.fav-link')) link.classList.toggle('has-items', favorites.length > 0);
  renderCompareBar(compared);
  renderCompareDialog();
}

function onAction(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  if (action === 'favorite' && id) {
    const on = store.toggleFavorite(id);
    toast(on ? `Mieszkanie ${id} jest w ulubionych.` : `Usunięto ${id} z ulubionych.`);
  } else if (action === 'compare' && id) {
    const result = store.toggleCompare(id);
    if (!result.ok) toast(`Możesz porównać najwyżej ${COMPARE_LIMIT} mieszkania. Usuń jedno z porównania.`);
    else toast(result.on ? `Dodano ${id} do porównania (${store.compared().length} z ${COMPARE_LIMIT}).` : `Usunięto ${id} z porównania.`);
  } else if (action === 'open-compare') {
    openCompare();
  } else if (action === 'clear-compare') {
    store.clearCompare();
    toast('Wyczyszczono porównanie.');
  }
}

function initReveal() {
  const items = document.querySelectorAll('[data-reveal]');
  if (!items.length) return;
  if (!('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((item) => observer.observe(item));
}

// On narrow screens the map scrolls sideways; start with the investment in the middle.
function centerMaps() {
  for (const frame of document.querySelectorAll('.map-frame')) {
    const site = frame.querySelector('.map-pin--site');
    if (site && frame.scrollWidth > frame.clientWidth) frame.scrollLeft = site.offsetLeft - frame.clientWidth / 2;
  }
}

export function initUi() {
  initMenu();
  initReveal();
  centerMaps();
  document.addEventListener('click', onAction);
  window.addEventListener('kl:store', syncState);
  // Another tab changed the lists.
  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith('kl:')) syncState();
  });
  const dialog = document.querySelector('[data-compare-dialog]');
  dialog?.querySelector('[data-close-dialog]')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  syncState();
}
