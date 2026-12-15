// Content generated from the data module at build time: drawings, tables, numbers and JSON-LD.
// Pages use it as {{gen:name}}; the same modules run in the browser for the interactive parts.
import { pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const js = (file) => import(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'js', file)).href);
const data = await js('data.js');
const format = await js('format.js');
const { elevationSvg } = await js('elevation-svg.js');
const { mapSvg, pinsHtml, placesListHtml, placesByDistance, CATEGORIES } = await js('map.js');
const { sitePlanSvg } = await js('siteplan-svg.js');
const progress = await js('progress.js');
const prices = await js('prices.js');
const cards = await js('cards.js');
const { esc } = await js('plan-svg.js');

const { SITE_URL, UNITS, BUILDINGS, FLOORS, DATA_DATE, EXTRAS, SALES_OFFICE, DEVELOPER, INVESTMENT, STATUS, floorStats, hasPrice, summary, lastPriceChange } = data;
const { formatNumber, formatZl, formatPerM2, formatDate, formatArea, plural } = format;
export { SITE_URL };

const stats = summary(UNITS);
const places = placesByDistance();
const place = (id) => places.find((item) => item.id === id);

function floorNav() {
  return Object.values(BUILDINGS).map((building) => `<div class="floor-nav-group" role="group" aria-label="${building.name}">
  <span class="floor-nav-label">${building.name}</span>
  <div class="floor-nav-chips">${[...FLOORS].reverse().map((floor) => {
    const s = floorStats(building.id, floor, UNITS);
    const services = s.total === 0;
    const note = services ? 'usługi' : `${s.free} ${plural(s.free, ['wolne', 'wolne', 'wolnych'])}`;
    return `<button type="button" class="floor-chip${s.free === 0 && !services ? ' is-empty' : ''}" data-floor-chip data-building="${building.id}" data-floor="${floor}" aria-pressed="false" aria-label="${building.name}, ${data.floorName(floor).toLowerCase()}: ${services ? 'lokale usługowe' : `${s.free} ${plural(s.free, ['wolne', 'wolne', 'wolnych'])} z ${s.total}`}"><span>${floor === 0 ? 'P' : floor}</span><small>${note}</small></button>`;
  }).join('')}</div>
</div>`).join('\n');
}

function priceTable() {
  const rows = UNITS.map((unit) => {
    const priced = hasPrice(unit);
    const history = priced ? prices.historyWithChanges(unit.history) : [];
    return `<tr class="is-${unit.status}" data-id="${unit.id}" data-building="${unit.building}" data-status="${unit.status}">
  <th scope="row"><a href="${cards.href(unit)}">${unit.id}</a></th><td>${unit.building}</td><td>${unit.floor === 0 ? 'P' : unit.floor}</td><td>${unit.rooms}</td><td class="num">${formatNumber(unit.area, 2)}</td>
  <td class="num"><strong>${priced ? formatNumber(unit.price) : '—'}</strong></td><td class="num">${priced ? formatNumber(unit.perM2) : '—'}</td><td>${cards.statusBadge(unit)}</td><td>${priced ? format.formatDateShort(unit.priceSince) : '—'}</td>
  <td>${priced ? `<button type="button" class="text-button" data-history="${unit.id}" aria-expanded="false" aria-controls="historia-${unit.id}">${history.length > 1 ? `${history.length - 1} ${plural(history.length - 1, ['zmiana', 'zmiany', 'zmian'])}` : 'bez zmian'}</button>` : ''}</td>
</tr>${priced ? `<tr class="history-row" id="historia-${unit.id}" hidden><td colspan="10"><ol class="history-list">${history.map((entry) => `<li><span>${format.formatDateShort(entry.date)}</span><span>${formatPerM2(entry.perM2)}</span><span>${formatZl(entry.price)}</span><span class="${entry.change == null ? '' : entry.change < 0 ? 'down' : 'up'}">${entry.change == null ? 'cena początkowa' : `${entry.change > 0 ? '+' : '−'}${formatNumber(Math.abs(entry.change), 1)}%`}</span></li>`).join('')}</ol></td></tr>` : ''}`;
  }).join('\n');
  return `<table class="data-table price-table" data-price-table>
<caption class="visually-hidden">Ceny wszystkich lokali w Kwartale Lnianym</caption>
<thead><tr><th scope="col">Lokal</th><th scope="col">Bud.</th><th scope="col">Piętro</th><th scope="col">Pokoje</th><th scope="col" class="num">Pow., m²</th><th scope="col" class="num">Cena, zł</th><th scope="col" class="num">Cena za m², zł</th><th scope="col">Status</th><th scope="col">Od</th><th scope="col">Historia</th></tr></thead>
<tbody>
${rows}
</tbody></table>`;
}

function extrasTable() {
  const rows = ['parking', 'storage'].flatMap((kind) => EXTRAS[kind].filter((item) => item.price > 0).map((item) => `<tr><th scope="row">${esc(item.label)}</th><td class="num">${formatZl(item.price)}</td><td class="num">${item.free} z ${item.total}</td></tr>`));
  return `<table class="data-table extras-table"><caption class="visually-hidden">Ceny miejsc postojowych i komórek lokatorskich</caption><thead><tr><th scope="col">Dodatek</th><th scope="col" class="num">Cena</th><th scope="col" class="num">Wolne</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function priceLog() {
  return `<table class="data-table log-table"><caption class="visually-hidden">Historia zmian cennika</caption><thead><tr><th scope="col">Data</th><th scope="col">Zmiana</th><th scope="col" class="num">Lokale</th><th scope="col" class="num">Średnio</th></tr></thead><tbody>${prices.priceChangeLog(UNITS).map((row) => `<tr><th scope="row">${format.formatDateShort(row.date)}</th><td>${esc(row.label)}</td><td class="num">${row.count}</td><td class="num">${row.average == null ? '—' : `${row.average > 0 ? '+' : '−'}${formatNumber(Math.abs(row.average), 1)}%`}</td></tr>`).join('')}</tbody></table>`;
}

// Cheapest free apartment of each size, for the home page.
function featured() {
  const picks = [1, 2, 3, 4].map((rooms) => UNITS.filter((unit) => unit.status === 'wolne' && unit.rooms === rooms).sort((a, b) => a.price - b.price)[0]).filter(Boolean);
  return picks.map((unit) => cards.unitCard(unit)).join('\n');
}

function roomsFrom() {
  return [1, 2, 3, 4].map((rooms) => {
    const list = UNITS.filter((unit) => unit.rooms === rooms && hasPrice(unit));
    const free = UNITS.filter((unit) => unit.rooms === rooms && unit.status === 'wolne').length;
    const min = Math.min(...list.map((unit) => unit.price));
    const areas = UNITS.filter((unit) => unit.rooms === rooms).map((unit) => unit.area);
    return `<li><a href="mieszkania.html?pokoje=${rooms}#wyszukiwarka"><span class="rooms-name">${rooms === 1 ? 'Kawalerki' : `${rooms} pokoje`}</span><span class="rooms-area">${formatNumber(Math.min(...areas), 0)}–${formatNumber(Math.max(...areas), 0)} m²</span><span class="rooms-price">od ${formatZl(min)}</span><span class="rooms-free">${free} ${plural(free, ['wolne', 'wolne', 'wolnych'])}</span></a></li>`;
  }).join('');
}

function mapFigure({ compact = false } = {}) {
  return `<div class="map-frame${compact ? ' map-frame--compact' : ''}" data-map><div class="map-canvas">${mapSvg()}${pinsHtml(places)}</div></div>`;
}

function mapFilters() {
  return CATEGORIES.map((category) => `<label class="chip chip--map"><input type="checkbox" name="kategoria" value="${category.id}" checked><span><span class="dot dot--${category.id}" aria-hidden="true"></span>${esc(category.label)}</span></label>`).join('');
}

function nearby() {
  return ['tramwaj', 'park', 'szkola', 'przedzalnia'].map((id) => {
    const item = place(id);
    return `<li><span class="nearby-time">${item.minutes} min</span><span class="nearby-name">${esc(item.name)}</span></li>`;
  }).join('');
}

function progressMeter() {
  const value = progress.overallProgress();
  return `<div class="progress-meter"><div class="progress-value"><span class="progress-number">${value}</span><span class="progress-unit">%</span></div><div class="progress-bar" role="progressbar" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100" aria-label="Zaawansowanie budowy"><span style="width:${value}%"></span></div><p class="progress-note">Stan na ${formatDate(progress.PROGRESS_DATE)}. Budynek A ${progress.BUILDING_PROGRESS.A}%, budynek B ${progress.BUILDING_PROGRESS.B}%.</p></div>`;
}

function currentStage() {
  const stage = progress.STAGES.find((item) => progress.stageStatus(item) === 'current');
  return esc(stage.title.toLowerCase());
}

// Earlier (fictional) projects of the developer, drawn as simple elevations instead of photos.
const PROJECTS = [
  { name: 'Dom Tkacki', year: 2014, units: 28, floors: 5, bays: 6, kind: 'brick', text: 'Kamienica, która uzupełniła pierzeję w śródmieściu. Mieszkania od 32 do 78 m², w podwórzu ogród dla mieszkańców.' },
  { name: 'Osiedle Snowadzka', year: 2016, units: 96, floors: 4, bays: 14, kind: 'render', text: 'Trzy budynki wokół wspólnego podwórza i nasz pierwszy garaż podziemny.' },
  { name: 'Szpulowa 7', year: 2018, units: 42, floors: 4, bays: 9, kind: 'arch', text: 'Przebudowa dawnej farbiarni na lofty. Zostały stropy na stalowych belkach i okna zamknięte łukiem.' },
  { name: 'Zielone Krosna', year: 2021, units: 134, floors: 6, bays: 13, kind: 'render', setback: true, text: 'Dwa budynki przy skwerze, ogródki dla mieszkań na parterze i tarasy na ostatnim piętrze.' },
  { name: 'Kwartał Czółenko', year: 2023, units: 112, floors: 7, bays: 11, kind: 'metal', text: 'Budynek w kształcie litery L z usługami w parterze i rowerownią na 120 rowerów.' },
];

function projectSvg(project) {
  const W = 120;
  const ground = 74;
  const floorH = 9.2;
  const bay = Math.min(7.6, 100 / project.bays);
  const width = bay * project.bays;
  const x0 = (W - width) / 2;
  const top = ground - project.floors * floorH;
  const parts = [`<rect x="${x0}" y="${top}" width="${width}" height="${project.floors * floorH}" class="proj-body proj-body--${project.kind}"/>`];
  if (project.setback) parts.push(`<rect x="${x0}" y="${top}" width="${width}" height="${floorH}" class="proj-setback"/>`);
  for (let floor = 0; floor < project.floors; floor += 1) {
    const y = ground - (floor + 1) * floorH;
    for (let i = 0; i < project.bays; i += 1) {
      const wx = x0 + i * bay + bay * 0.25;
      const ww = bay * 0.5;
      if (floor === 0 && project.kind !== 'arch') parts.push(`<rect x="${wx - bay * 0.1}" y="${y + 1.6}" width="${ww + bay * 0.2}" height="${floorH - 1.6}" class="proj-window"/>`);
      else if (project.kind === 'arch') parts.push(`<path d="M${wx} ${y + floorH - 1.4}V${y + 3.4}A${ww / 2} ${ww / 2} 0 0 1 ${wx + ww} ${y + 3.4}V${y + floorH - 1.4}Z" class="proj-window"/>`);
      else parts.push(`<rect x="${wx}" y="${y + 2}" width="${ww}" height="${floorH - 3.4}" class="proj-window"/>`);
    }
  }
  parts.push(`<rect x="${x0}" y="${top}" width="${width}" height="${project.floors * floorH}" class="proj-outline"/>`);
  // Trees in front of both ends and a figure for scale, as on the main elevation.
  for (const [x, r] of [[x0 - 1.5, 5.2], [x0 + width + 2.5, 4.4]]) {
    parts.push(`<path d="M${x} ${ground}V${ground - r * 1.6}" class="proj-trunk"/><circle cx="${x}" cy="${ground - r * 1.9}" r="${r}" class="proj-tree"/>`);
  }
  const px = x0 + width * 0.62;
  parts.push(`<circle cx="${px}" cy="${ground - 3.9}" r="0.55" class="proj-person"/><path d="M${px - 0.5} ${ground}V${ground - 3.2}H${px + 0.5}V${ground}Z" class="proj-person"/>`);
  parts.push(`<path d="M2 ${ground}H${W - 2}" class="proj-ground"/>`);
  return `<svg class="proj" viewBox="0 0 ${W} 80" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${parts.map((part) => part.replace(/(\d+\.\d{3})\d+/g, '$1')).join('')}</svg>`;
}

function projects() {
  return PROJECTS.map((project) => `<li class="project">
  <div class="project-drawing">${projectSvg(project)}</div>
  <p class="project-year">${project.year}</p>
  <h3>${esc(project.name)}</h3>
  <p class="project-units">${project.units} ${plural(project.units, ['mieszkanie', 'mieszkania', 'mieszkań'])}</p>
  <p>${esc(project.text)}</p>
</li>`).join('\n');
}

// Credits for the photos the pages actually use, read from zdjecia.json.
async function readPhotos() {
  const { readFileSync, readdirSync } = await import('node:fs');
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const list = JSON.parse(readFileSync(join(root, 'zdjecia.json'), 'utf8'));
  const pages = readdirSync(join(root, 'src', 'pages')).map((file) => readFileSync(join(root, 'src', 'pages', file), 'utf8')).join('\n');
  return list.filter((photo) => pages.includes(`assets/img/${photo.file}-`));
}
const PHOTOS = await readPhotos();

export const generators = {
  projects,
  'photo-credits': () => PHOTOS.map((photo) => `<li><a href="${esc(photo.url)}">${esc(photo.description)}</a></li>`).join(''),
  'projects-units': () => String(PROJECTS.reduce((sum, project) => sum + project.units, 0)),
  elevation: () => elevationSvg(UNITS),
  'elevation-static': () => elevationSvg(UNITS, { interactive: false }),
  'floor-nav': floorNav,
  'price-table': priceTable,
  'extras-table': extrasTable,
  'price-log': priceLog,
  featured,
  'rooms-from': roomsFrom,
  map: () => mapFigure(),
  'map-compact': () => mapFigure({ compact: true }),
  'map-filters': mapFilters,
  places: () => placesListHtml(places),
  nearby,
  siteplan: sitePlanSvg,
  timeline: () => progress.timelineHtml(),
  'progress-meter': progressMeter,
  'progress-value': () => String(progress.overallProgress()),
  'current-stage': currentStage,
  diary: () => progress.DIARY.map((entry) => `<li><time datetime="${entry.date}">${formatDate(entry.date)}</time><p>${esc(entry.text)}</p></li>`).join(''),
  'stat-total': () => String(stats.total),
  'stat-free': () => String(stats.free),
  'stat-free-label': () => `${stats.free} ${plural(stats.free, ['wolne mieszkanie', 'wolne mieszkania', 'wolnych mieszkań'])}`,
  'stat-reserved': () => String(stats.reserved),
  'stat-priced': () => String(UNITS.filter(hasPrice).length),
  'stat-area': () => `${formatNumber(Math.floor(stats.minArea))}–${formatNumber(Math.ceil(stats.maxArea))}\u00a0m²`,
  'stat-min-perm2': () => formatPerM2(stats.minPerM2),
  'stat-min-price': () => formatZl(stats.minPrice),
  'tram-minutes': () => String(place('tramwaj').minutes),
  'park-minutes': () => String(place('park').minutes),
  'data-date': () => formatDate(DATA_DATE),
  'data-date-iso': () => DATA_DATE,
  'last-change': () => formatDate(lastPriceChange(UNITS)),
  'garage-total': () => String(EXTRAS.parking.slice(1).reduce((sum, item) => sum + item.total, 0)),
  'storage-total': () => String(EXTRAS.storage.slice(1).reduce((sum, item) => sum + item.total, 0)),
};

const office = {
  '@type': 'PostalAddress',
  streetAddress: `${SALES_OFFICE.street} (adres przykładowy)`,
  postalCode: SALES_OFFICE.postal,
  addressLocality: SALES_OFFICE.city,
  addressCountry: 'PL',
};

const developer = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}#deweloper`,
  name: DEVELOPER.name,
  legalName: DEVELOPER.legal,
  foundingDate: String(DEVELOPER.founded),
  url: SITE_URL,
  logo: `${SITE_URL}assets/favicon.svg`,
  email: SALES_OFFICE.email,
  telephone: SALES_OFFICE.phone,
  address: office,
  description: 'Fikcyjny deweloper w projekcie demonstracyjnym.',
});

const complex = () => ({
  '@context': 'https://schema.org',
  '@type': 'ApartmentComplex',
  '@id': `${SITE_URL}#inwestycja`,
  name: INVESTMENT.name,
  description: 'Dwa budynki z garażem podziemnym i zielonym dziedzińcem w Łodzi. Projekt demonstracyjny z fikcyjnymi danymi.',
  url: SITE_URL,
  image: `${SITE_URL}assets/og.jpg`,
  address: { '@type': 'PostalAddress', streetAddress: INVESTMENT.street, addressLocality: INVESTMENT.city, addressCountry: 'PL' },
  numberOfAccommodationUnits: stats.total,
  numberOfAvailableAccommodationUnits: stats.free,
  amenityFeature: ['Garaż podziemny', 'Stacje ładowania samochodów', 'Rowerownia', 'Komórki lokatorskie', 'Dziedziniec bez samochodów', 'Winda'].map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
  provider: { '@id': `${SITE_URL}#deweloper` },
});

const offers = () => ({
  '@context': 'https://schema.org',
  '@type': 'OfferCatalog',
  name: 'Wolne mieszkania w Kwartale Lnianym',
  url: `${SITE_URL}mieszkania.html`,
  numberOfItems: UNITS.filter((unit) => unit.status === 'wolne').length,
  itemListElement: UNITS.filter((unit) => unit.status === 'wolne').map((unit) => ({
    '@type': 'Offer',
    url: `${SITE_URL}${cards.href(unit)}`,
    price: unit.price,
    priceCurrency: 'PLN',
    availability: 'https://schema.org/InStock',
    validFrom: unit.priceSince,
    seller: { '@type': 'Organization', name: DEVELOPER.name },
    itemOffered: {
      '@type': 'Apartment',
      name: `Mieszkanie ${unit.id}`,
      numberOfRooms: unit.rooms,
      floorLevel: String(unit.floor),
      floorSize: { '@type': 'QuantitativeValue', value: unit.area, unitCode: 'MTK' },
    },
  })),
});

const JSON_LD = { developer, complex, offers };

export function jsonLd(name) {
  if (!(name in JSON_LD)) throw new Error(`Nie ma danych JSON-LD ${name}`);
  return `<script type="application/ld+json">${JSON.stringify(JSON_LD[name]()).replace(/</g, '\\u003c')}</script>`;
}

// Pages in the sitemap plus one address per apartment card.
export function sitemapEntries(files) {
  const pages = files.map((file) => ({ loc: `${SITE_URL}${file === 'index.html' ? '' : file}`, lastmod: DATA_DATE }));
  const units = UNITS.map((unit) => ({ loc: `${SITE_URL}${cards.href(unit)}`, lastmod: DATA_DATE }));
  return [...pages, ...units];
}

export { STATUS };
