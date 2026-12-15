// Apartment card: one template filled from the data module by ?id=A-3-07.
import { initUi, syncState, toast } from './ui.js';
import { BUILDINGS, DATA_DATE, EXTRAS, SITE_URL, STATUS, UNITS, compassName, floorName, getUnit, hasPrice, unitsOn } from './data.js';
import { apartmentSvg } from './plan-svg.js';
import { floorSvg } from './floor-svg.js';
import { compassSvg, historyChartSvg } from './charts.js';
import { findExtra, historyWithChanges, totalPrice } from './prices.js';
import { unitCard, outdoorLabel, priceCut } from './cards.js';
import { formatArea, formatDate, formatDateShort, formatNumber, formatPerM2, formatZl, floorLabel, roomsLabel } from './format.js';
import { bindForm } from './forms.js';

initUi();

const params = new URLSearchParams(location.search);
const unit = getUnit(params.get('id'));
const $ = (selector) => document.querySelector(selector);
const fill = (name, value, html = false) => document.querySelectorAll(`[data-f="${name}"]`).forEach((node) => {
  if (html) node.innerHTML = value;
  else node.textContent = value;
});

function showMissing() {
  const raw = params.get('id');
  $('[data-unit-missing]').hidden = false;
  if (raw) $('[data-missing-text]').textContent = `Nie ma lokalu o numerze ${raw}. Numer ma postać budynek, piętro i numer, na przykład A-3-07.`;
  else {
    $('[data-missing-title]').textContent = 'Wybierz mieszkanie';
    $('[data-missing-text]').textContent = 'Ta strona pokazuje kartę jednego mieszkania. Wybierz mieszkanie z elewacji albo w wyszukiwarce.';
  }
  document.title = 'Nie znaleziono mieszkania | Kwartał Lniany';
}

function setMeta() {
  const url = `${SITE_URL}mieszkanie.html?id=${unit.id}`;
  const description = `${roomsLabel(unit.rooms)}, ${formatArea(unit.area)}, ${floorLabel(unit.floor)} w budynku ${unit.building}. ${hasPrice(unit) ? `Cena ${formatZl(unit.price)} (${formatPerM2(unit.perM2)}).` : 'Mieszkanie sprzedane.'}`;
  document.title = `Mieszkanie ${unit.id}, ${roomsLabel(unit.rooms)}, ${formatArea(unit.area, 1)} | Kwartał Lniany`;
  $('meta[name="description"]').setAttribute('content', description);
  $('link[rel="canonical"]')?.setAttribute('href', url);
  $('meta[property="og:url"]')?.setAttribute('content', url);
  $('meta[property="og:title"]')?.setAttribute('content', document.title);
  $('meta[property="og:description"]')?.setAttribute('content', description);
  fill('url', url);
  const offer = hasPrice(unit)
    ? { '@type': 'Offer', price: unit.price, priceCurrency: 'PLN', availability: unit.status === 'wolne' ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability', validFrom: unit.priceSince, url, seller: { '@type': 'Organization', name: 'Wątek Development' } }
    : { '@type': 'Offer', availability: 'https://schema.org/SoldOut', url };
  const data = {
    '@context': 'https://schema.org',
    '@type': ['Apartment', 'Product'],
    name: `Mieszkanie ${unit.id} w Kwartale Lnianym`,
    description,
    url,
    numberOfRooms: unit.rooms,
    floorLevel: String(unit.floor),
    floorSize: { '@type': 'QuantitativeValue', value: unit.area, unitCode: 'MTK' },
    containedInPlace: { '@type': 'ApartmentComplex', name: 'Kwartał Lniany', address: { '@type': 'PostalAddress', addressLocality: 'Łódź', addressCountry: 'PL' } },
    offers: offer,
  };
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(data);
  document.head.append(script);
}

function renderRooms() {
  const rows = unit.roomList.map((room) => `<tr><th scope="row">${room.label}</th><td>${formatArea(room.area)}</td></tr>`).join('');
  $('[data-rooms]').innerHTML = `<caption class="visually-hidden">Pomieszczenia i ich powierzchnie</caption><tbody>${rows}<tr class="rooms-outdoor"><th scope="row">${unit.outdoor.kind[0].toUpperCase()}${unit.outdoor.kind.slice(1)} (poza metrażem)</th><td>${formatArea(unit.outdoor.area)}</td></tr></tbody><tfoot><tr><th scope="row">Powierzchnia użytkowa</th><td>${formatArea(unit.area)}</td></tr></tfoot>`;
}

function renderExposure() {
  $('[data-compass]').innerHTML = compassSvg(unit);
  const sides = unit.exposure.map(compassName);
  const view = unit.view === 'dziedziniec' ? 'na dziedziniec' : unit.view === 'Park Bielniki' ? 'na Park Bielniki' : `na ${unit.view.replace('ulica', 'ulicę')}`;
  const light = unit.exposure.includes('S') ? 'Słońce w południe.' : unit.exposure.includes('W') ? 'Słońce po południu i wieczorem.' : unit.exposure.includes('E') ? 'Słońce rano.' : 'Rozproszone światło przez cały dzień.';
  fill('exposure', `Okna na ${sides.join(' i ')}, widok ${view}. ${light}`);
}

function renderHistory() {
  if (!hasPrice(unit)) {
    // The note replaces both the chart and the table, so it also shows on the printed card.
    $('[data-chart]').remove();
    $('.history-wrap').outerHTML = '<p class="floor-note">Historii ceny nie publikujemy po sprzedaży mieszkania.</p>';
    return;
  }
  $('[data-chart]').innerHTML = historyChartSvg(unit.history);
  const rows = historyWithChanges(unit.history).map((entry) => `<tr><th scope="row">${formatDate(entry.date)}</th><td class="num">${formatNumber(entry.perM2)}</td><td class="num">${formatNumber(entry.price)}</td><td class="num">${entry.change == null ? 'start' : `${entry.change > 0 ? '+' : '−'}${formatNumber(Math.abs(entry.change), 1)}%`}</td></tr>`).join('');
  $('[data-history]').innerHTML = `<caption class="visually-hidden">Zmiany ceny mieszkania</caption><thead><tr><th scope="col">Od</th><th scope="col" class="num">Cena za m², zł</th><th scope="col" class="num">Cena, zł</th><th scope="col" class="num">Zmiana</th></tr></thead><tbody>${rows}</tbody>`;
}

function renderFloor() {
  const svg = floorSvg(unit.building, unit.floor, unitsOn(unit.building, unit.floor));
  $('[data-floorplan]').innerHTML = svg;
  const own = $(`[data-floorplan] .fp-unit[data-id="${unit.id}"]`);
  own?.classList.add('is-current');
  own?.setAttribute('aria-current', 'page');
}

// Extras chosen on the card are kept in the address, so a shared or printed card shows the same total.
const extras = {
  parking: findExtra('parking', params.get('miejsce')).id,
  storage: findExtra('storage', params.get('komorka')).id,
};

function extrasOptions(kind, name) {
  return EXTRAS[kind].map((item) => `<label class="extra-option"><input type="radio" name="${name}" value="${item.id}"${extras[kind] === item.id ? ' checked' : ''}><span>${item.label}</span><span class="extra-price">${item.price ? `+ ${formatZl(item.price)}` : '0 zł'}</span>${item.total ? `<small>wolne ${item.free} z ${item.total}</small>` : ''}</label>`).join('');
}

function renderSum() {
  const sum = totalPrice(unit, extras);
  $('[data-sum]').innerHTML = `<div><dt>Mieszkanie</dt><dd>${formatZl(sum.apartment)}</dd></div>
<div><dt>${sum.parking ? sum.parkingItem.label : 'Miejsce postojowe'}</dt><dd>${sum.parking ? formatZl(sum.parking) : '—'}</dd></div>
<div><dt>${sum.storage ? sum.storageItem.label : 'Komórka lokatorska'}</dt><dd>${sum.storage ? formatZl(sum.storage) : '—'}</dd></div>
<div class="price-total"><dt>Razem</dt><dd data-total>${formatZl(sum.total)}</dd></div>`;
  $('[data-f="loan-link"]').setAttribute('href', `kredyt.html?id=${unit.id}&cena=${sum.total}`);
  const message = $('[data-f="inquiry-message"]');
  if (!message.dataset.touched) message.value = inquiryText(sum);
  const query = new URLSearchParams({ id: unit.id });
  if (extras.parking !== 'brak') query.set('miejsce', extras.parking);
  if (extras.storage !== 'brak') query.set('komorka', extras.storage);
  history.replaceState(null, '', `${location.pathname}?${query}${location.hash}`);
}

function inquiryText(sum) {
  const parts = [];
  if (sum.parking) parts.push(sum.parkingItem.label.toLowerCase());
  if (sum.storage) parts.push(sum.storageItem.label.toLowerCase());
  return `Dzień dobry, interesuje mnie mieszkanie ${unit.id}${parts.length ? ` razem z dodatkami: ${parts.join(', ')}` : ''}. Proszę o kontakt w sprawie prezentacji i harmonogramu wpłat.`;
}

function renderPrice() {
  const box = $('[data-price-box]');
  fill('status', `<span class="status status--${unit.status}">${STATUS[unit.status].label}</span>${unit.status === 'rezerwacja' ? ` do ${formatDateShort(unit.reservedUntil)}` : ''}`, true);
  if (!hasPrice(unit)) {
    box.classList.add('price-box--sold');
    fill('price', 'Mieszkanie sprzedane');
    fill('price-meta', 'Podobne wolne mieszkania znajdziesz niżej.');
    $('[data-extras]').remove();
    $('[data-sum]').remove();
    $('[data-f="loan-link"]').remove();
    $('.price-box-note').textContent = `Dane aktualne na ${formatDate(DATA_DATE)}.`;
    return;
  }
  const cut = priceCut(unit);
  fill('price', formatZl(unit.price));
  fill('price-meta', `${formatPerM2(unit.perM2)}${cut ? ` · <span class="unit-note--cut">obniżka ${formatDate(cut.date).replace(/ \d{4}$/, '')}</span>` : ''}`, true);
  fill('since', formatDate(unit.priceSince));
  $('[data-extras-parking]').innerHTML = extrasOptions('parking', 'miejsce');
  $('[data-extras-storage]').innerHTML = extrasOptions('storage', 'komorka');
  $('[data-extras]').addEventListener('change', (event) => {
    if (event.target.name === 'miejsce') extras.parking = event.target.value;
    if (event.target.name === 'komorka') extras.storage = event.target.value;
    renderSum();
  });
  renderSum();
}

function renderSimilar() {
  const similar = UNITS
    .filter((other) => other.id !== unit.id && other.status === 'wolne' && Math.abs(other.rooms - unit.rooms) <= (unit.rooms === 1 ? 1 : 0))
    .sort((a, b) => Math.abs(a.area - unit.area) - Math.abs(b.area - unit.area) || a.price - b.price)
    .slice(0, 3);
  const section = $('.unit-similar');
  if (!similar.length) {
    section.remove();
    return;
  }
  $('[data-similar]').innerHTML = similar.map((other) => unitCard(other)).join('');
}

function bindInquiry() {
  const form = $('[data-inquiry]');
  const message = $('[data-f="inquiry-message"]');
  message.addEventListener('input', () => {
    message.dataset.touched = '1';
  });
  form.elements.mieszkanie.value = unit.id;
  bindForm(form, {
    onSuccess(data) {
      const success = $('[data-inquiry-success]');
      const name = String(data.get('imie')).trim().split(/\s+/)[0];
      success.innerHTML = `<h3>Dziękujemy, ${name.replace(/[<>&"]/g, '')}</h3><p>W prawdziwym serwisie biuro sprzedaży odpisałoby na adres ${String(data.get('email')).replace(/[<>&"]/g, '')} w ciągu jednego dnia roboczego.</p><p><strong>To projekt demonstracyjny, więc zapytanie nie zostało nigdzie wysłane.</strong></p>`;
      form.hidden = true;
      success.hidden = false;
      success.focus();
    },
  });
}

if (!unit) {
  showMissing();
} else {
  const building = BUILDINGS[unit.building];
  $('[data-unit]').hidden = false;
  fill('id', unit.id);
  fill('place', `${building.name} · ${floorName(unit.floor)} · widok: ${unit.view}`);
  fill('summary', `${roomsLabel(unit.rooms)} · ${formatArea(unit.area)} · ${outdoorLabel(unit)}`);
  const floorLink = $('[data-f="floor-link"]');
  floorLink.textContent = `${building.name}, ${floorLabel(unit.floor)}`;
  floorLink.setAttribute('href', `mieszkania.html?budynek=${unit.building}&pietro=${unit.floor}&status=wszystkie#wyszukiwarka`);
  for (const button of document.querySelectorAll('.unit-tools [data-action]')) button.dataset.id = unit.id;
  $('[data-plan]').innerHTML = apartmentSvg(unit, { prefix: 'karta' });
  renderRooms();
  renderExposure();
  renderHistory();
  renderFloor();
  renderPrice();
  renderSimilar();
  bindInquiry();
  setMeta();
  $('[data-print]').addEventListener('click', () => {
    toast('Aby zapisać kartę, wybierz w oknie drukowania opcję "Zapisz jako PDF".');
    window.print();
  });
  syncState();
}
