// Location page: category filter and highlighting between the list and the map pins.
import { initUi } from './ui.js';

initUi();

const filters = document.querySelector('[data-map-filters]');
const pins = [...document.querySelectorAll('.map-pin[data-place]')];
const groups = [...document.querySelectorAll('.places-group')];
const places = [...document.querySelectorAll('.place[data-place]')];

function applyCategories() {
  const on = new Set([...filters.querySelectorAll('input:checked')].map((input) => input.value));
  pins.forEach((pin) => {
    pin.hidden = !on.has(pin.dataset.category);
  });
  groups.forEach((group) => {
    group.hidden = !on.has(group.dataset.category);
  });
}

function activate(id, on) {
  pins.forEach((pin) => pin.classList.toggle('is-active', on && pin.dataset.place === id));
  places.forEach((place) => place.classList.toggle('is-active', on && place.dataset.place === id));
}

filters?.addEventListener('change', applyCategories);
for (const place of places) {
  place.addEventListener('mouseenter', () => activate(place.dataset.place, true));
  place.addEventListener('mouseleave', () => activate(place.dataset.place, false));
  place.addEventListener('focus', () => activate(place.dataset.place, true));
  place.addEventListener('blur', () => activate(place.dataset.place, false));
  // Tap or Enter shows the place on the map, scrolling the map into view on small screens.
  place.addEventListener('click', () => {
    activate(place.dataset.place, true);
    const pin = pins.find((item) => item.dataset.place === place.dataset.place);
    const frame = pin?.closest('.map-frame');
    if (frame && frame.scrollWidth > frame.clientWidth) frame.scrollTo({ left: pin.offsetLeft - frame.clientWidth / 2, behavior: 'smooth' });
    if (matchMedia('(max-width: 960px)').matches) frame?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}
for (const pin of pins) {
  pin.addEventListener('mouseenter', () => activate(pin.dataset.place, true));
  pin.addEventListener('mouseleave', () => activate(pin.dataset.place, false));
}
