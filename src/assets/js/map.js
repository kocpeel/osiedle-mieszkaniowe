// Stylised neighbourhood map drawn in metres (1 unit = 1 m). Street and place names are invented.
import { esc, num } from './plan-svg.js';
import { random } from './rng.js';

export const MAP = { width: 2000, height: 1400 };
export const SITE = { x: 958, y: 760, w: 84, h: 68 };
export const SITE_CENTER = { x: SITE.x + SITE.w / 2, y: SITE.y + SITE.h / 2 };
// Walking at 80 m per minute along streets that are about 25% longer than a straight line.
export const WALK_SPEED = 80;
export const DETOUR = 1.25;

export const CATEGORIES = [
  { id: 'komunikacja', label: 'Komunikacja' },
  { id: 'edukacja', label: 'Edukacja' },
  { id: 'zakupy', label: 'Zakupy' },
  { id: 'zdrowie', label: 'Zdrowie' },
  { id: 'zielen', label: 'Zieleń i sport' },
];

export const PLACES = [
  { id: 'tramwaj', category: 'komunikacja', name: 'Przystanek tramwajowy Przędzalnia', note: 'do centrum ok. 15 minut', x: 1132, y: 868 },
  { id: 'autobus', category: 'komunikacja', name: 'Przystanek autobusowy Motkowa', note: 'linia dzienna i nocna', x: 1118, y: 408 },
  { id: 'rower', category: 'komunikacja', name: 'Stacja roweru miejskiego', note: '12 stojaków', x: 930, y: 884 },
  { id: 'kolej', category: 'komunikacja', name: 'Przystanek kolejowy Bielniki', note: 'pociągi aglomeracyjne', x: 1880, y: 1290 },
  { id: 'zlobek', category: 'edukacja', name: 'Żłobek miejski', note: 'ul. Cewkowa', x: 1290, y: 300 },
  { id: 'przedszkole', category: 'edukacja', name: 'Przedszkole przy Nawojowej', note: 'publiczne, z ogrodem', x: 850, y: 1290 },
  { id: 'szkola', category: 'edukacja', name: 'Szkoła podstawowa', note: 'z halą sportową i boiskiem', x: 1290, y: 1010 },
  { id: 'piekarnia', category: 'zakupy', name: 'Piekarnia z kawiarnią', note: 'w dawnej przędzalni, od 6:30', x: 1106, y: 792 },
  { id: 'spozywczy', category: 'zakupy', name: 'Sklep spożywczy', note: 'codziennie do 22:00', x: 1112, y: 556 },
  { id: 'przedzalnia', category: 'zakupy', name: 'Sklepy w dawnej przędzalni', note: 'drogeria, poczta, restauracje', x: 1240, y: 660 },
  { id: 'supermarket', category: 'zakupy', name: 'Supermarket', note: 'z parkingiem podziemnym', x: 1640, y: 1000 },
  { id: 'hala', category: 'zakupy', name: 'Hala targowa', note: 'warzywa i nabiał od rolników', x: 1690, y: 290 },
  { id: 'przychodnia', category: 'zdrowie', name: 'Przychodnia rodzinna', note: 'lekarze rodzinni i pediatra', x: 1650, y: 560 },
  { id: 'apteka', category: 'zdrowie', name: 'Apteka', note: 'przy przystanku tramwajowym', x: 1202, y: 912 },
  { id: 'park', category: 'zielen', name: 'Park Bielniki', note: 'wejście naprzeciw budynku B', x: 926, y: 784 },
  { id: 'plac-zabaw', category: 'zielen', name: 'Plac zabaw w parku', note: 'z piaskownicą i linarium', x: 760, y: 700 },
  { id: 'staw', category: 'zielen', name: 'Staw i ścieżka biegowa', note: 'pętla 1,2 km', x: 560, y: 470 },
  { id: 'boisko', category: 'zielen', name: 'Boisko i skatepark', note: 'oświetlone do 22:00', x: 430, y: 1020 },
  { id: 'basen', category: 'zielen', name: 'Pływalnia miejska', note: 'basen 25 m', x: 1760, y: 200 },
];

export function walkingDistance(place) {
  const straight = Math.hypot(place.x - SITE_CENTER.x, place.y - SITE_CENTER.y);
  return Math.round((straight * DETOUR) / 10) * 10;
}
export const walkingMinutes = (place) => Math.max(1, Math.round(walkingDistance(place) / WALK_SPEED));

// Places with distances, nearest first, numbered for the map pins.
export function placesByDistance() {
  return PLACES
    .map((place) => ({ ...place, distance: walkingDistance(place), minutes: walkingMinutes(place) }))
    .sort((a, b) => a.distance - b.distance)
    .map((place, index) => ({ ...place, number: index + 1 }));
}

const STREETS = [
  { name: 'al. Bielnikowa', d: 'M-20 860H2020', width: 44, main: true, label: [380, 860] },
  { name: 'ul. Krosienna', d: 'M1060 -20V1420', width: 30, label: [1060, 1290], vertical: true },
  { name: 'ul. Motkowa', d: 'M1060 420H2020', width: 26, label: [1380, 420] },
  { name: 'ul. Czółenkowa', d: 'M1500 -20V1420', width: 26, label: [1500, 760], vertical: true },
  { name: 'ul. Szpulowa', d: 'M190 -20V1420', width: 24, label: [190, 620], vertical: true },
  { name: 'ul. Nawojowa', d: 'M-20 1180H2020', width: 26, label: [1180, 1180] },
  { name: 'ul. Cewkowa', d: 'M190 150H2020', width: 22, label: [1290, 150] },
  { name: 'ul. Bawełniana', d: 'M1500 640L2020 520', width: 22, label: [1780, 576], angle: -13 },
  { name: 'ul. Snowadzka', d: 'M640 860V1420', width: 20, label: [640, 1010], vertical: true },
  { name: 'ul. Tkalnicza', d: 'M1820 150V1420', width: 20, label: [1820, 1010], vertical: true },
];

// Blocks between streets, filled with perimeter buildings unless they have a special use.
const BLOCKS = [
  { x: 214, y: 174, w: 742, h: 662, use: 'park' },
  { x: 958, y: 174, w: 84, h: 562, use: 'housing' },
  { x: 1077, y: 167, w: 410, h: 239, use: 'housing' },
  { x: 1077, y: 437, w: 410, h: 400, use: 'mill' },
  { x: 1513, y: 167, w: 295, h: 240, use: 'housing' },
  { x: 1833, y: 167, w: 190, h: 240, use: 'housing' },
  { x: 1513, y: 437, w: 295, h: 170, use: 'housing' },
  { x: 1833, y: 437, w: 190, h: 110, use: 'housing' },
  { x: 1513, y: 650, w: 295, h: 186, use: 'housing' },
  { x: 1833, y: 585, w: 190, h: 251, use: 'housing' },
  { x: -20, y: 174, w: 198, h: 662, use: 'housing' },
  { x: -20, y: -20, w: 198, h: 158, use: 'housing' },
  { x: 214, y: -20, w: 834, h: 158, use: 'housing' },
  { x: 1077, y: -20, w: 410, h: 158, use: 'housing' },
  { x: 1513, y: -20, w: 295, h: 158, use: 'housing' },
  { x: 1833, y: -20, w: 190, h: 158, use: 'housing' },
  { x: -20, y: 884, w: 198, h: 284, use: 'housing' },
  { x: 214, y: 884, w: 414, h: 284, use: 'sport' },
  { x: 652, y: 884, w: 396, h: 284, use: 'housing' },
  { x: 1077, y: 884, w: 410, h: 284, use: 'school' },
  { x: 1513, y: 884, w: 295, h: 284, use: 'shop' },
  { x: 1833, y: 884, w: 190, h: 284, use: 'housing' },
  { x: -20, y: 1193, w: 198, h: 230, use: 'housing' },
  { x: 214, y: 1193, w: 414, h: 230, use: 'housing' },
  { x: 652, y: 1193, w: 396, h: 230, use: 'kindergarten' },
  { x: 1077, y: 1193, w: 410, h: 230, use: 'housing' },
  { x: 1513, y: 1193, w: 295, h: 230, use: 'housing' },
  { x: 1833, y: 1193, w: 190, h: 230, use: 'rail' },
];

const rect = (r, cls, extra = '') => `<rect x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}" class="${cls}"${extra}/>`;

// Perimeter block: tenement wings along the street edges with a few gates into the yard.
function perimeter(block, key) {
  const depth = 14 + random(`${key}:depth`) * 8;
  const parts = [];
  const edges = [
    { x: block.x, y: block.y, w: block.w, h: depth },
    { x: block.x, y: block.y + block.h - depth, w: block.w, h: depth },
    { x: block.x, y: block.y + depth, w: depth, h: block.h - 2 * depth },
    { x: block.x + block.w - depth, y: block.y + depth, w: depth, h: block.h - 2 * depth },
  ];
  edges.forEach((edge, index) => {
    const horizontal = edge.w > edge.h;
    const length = horizontal ? edge.w : edge.h;
    let at = 0;
    let piece = 0;
    while (at < length - 8) {
      const size = Math.min(length - at, 38 + random(`${key}:${index}:${piece}`) * 70);
      const gap = random(`${key}:${index}:${piece}:gap`) < 0.22 ? 10 + random(`${key}:${index}:${piece}:g`) * 16 : 0;
      const shape = horizontal ? { x: edge.x + at, y: edge.y, w: size - gap, h: edge.h } : { x: edge.x, y: edge.y + at, w: edge.w, h: size - gap };
      if (shape.w > 4 && shape.h > 4) parts.push(rect(shape, 'map-house'));
      at += size;
      piece += 1;
    }
  });
  // A detached house or outbuilding in larger yards.
  if (block.w > 150 && block.h > 150) {
    const w = 30 + random(`${key}:in-w`) * 40;
    const h = 20 + random(`${key}:in-h`) * 26;
    parts.push(rect({ x: block.x + block.w * (0.3 + random(`${key}:in-x`) * 0.3), y: block.y + block.h * (0.35 + random(`${key}:in-y`) * 0.2), w, h }, 'map-house map-house--yard'));
  }
  return parts.join('');
}

function trees(area, count, key, cls = 'map-tree') {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const x = area.x + random(`${key}:tx${i}`) * area.w;
    const y = area.y + random(`${key}:ty${i}`) * area.h;
    parts.push(`<circle cx="${num(x)}" cy="${num(y)}" r="${num(9 + random(`${key}:tr${i}`) * 9)}" class="${cls}"/>`);
  }
  return parts.join('');
}

function block(b, index) {
  const key = `blok${index}`;
  const base = rect({ x: b.x, y: b.y, w: b.w, h: b.h }, `map-block map-block--${b.use}`);
  switch (b.use) {
    case 'park':
      return `${rect(b, 'map-park')}
<path d="M300 250C420 320 470 380 520 470S700 620 820 640S900 700 956 640M214 560C330 560 400 600 470 540M640 174C620 300 700 360 760 420S860 560 956 520M430 836C450 760 520 700 640 700S800 760 860 836" class="map-path"/>
<ellipse cx="560" cy="470" rx="128" ry="66" transform="rotate(-14 560 470)" class="map-water"/>
${trees({ x: 230, y: 190, w: 710, h: 630 }, 120, 'park')}
<rect x="720" y="672" width="80" height="56" rx="6" class="map-play"/>`;
    case 'mill':
      return `${base}<path d="M1100 460h190v120h-190zM1100 600h120v220h-120zM1240 600h228v90h-228zM1310 460h158v120h-158zM1240 710h228v110h-228z" class="map-mill"/>
<path d="M1100 480h190M1100 500h190M1100 520h190M1100 540h190M1100 560h190M1310 480h158M1310 500h158M1310 520h158M1310 540h158M1310 560h158" class="map-mill-roof"/>
<circle cx="1226" cy="700" r="9" class="map-chimney"/>`;
    case 'sport':
      return `${base}<rect x="250" y="920" width="220" height="140" class="map-field"/><path d="M360 920v140M250 990h220" class="map-field-line"/><circle cx="360" cy="990" r="22" class="map-field-line"/><rect x="500" y="940" width="100" height="110" rx="20" class="map-skate"/>${trees({ x: 230, y: 1080, w: 380, h: 70 }, 14, 'sport')}`;
    case 'school':
      return `${base}<path d="M1100 910h170v40h-120v120h-50z" class="map-house map-house--public"/><rect x="1300" y="920" width="160" height="96" class="map-field"/><path d="M1380 920v96" class="map-field-line"/>${trees({ x: 1100, y: 1090, w: 370, h: 60 }, 12, 'school')}`;
    case 'shop':
      return `${base}<rect x="1540" y="930" width="190" height="120" class="map-house map-house--public"/><rect x="1540" y="1070" width="250" height="78" class="map-parking"/>`;
    case 'kindergarten':
      return `${base}<path d="M700 1220h140v50h-80v60h-60z" class="map-house map-house--public"/>${trees({ x: 860, y: 1220, w: 170, h: 180 }, 16, 'kids')}`;
    case 'rail':
      return `${base}<path d="M1833 1300H2023M1833 1316H2023" class="map-rail"/><rect x="1850" y="1268" width="90" height="20" class="map-platform"/>`;
    default:
      return base + perimeter(b, key);
  }
}

function site() {
  const { x, y, w, h } = SITE;
  return `<g class="map-site">
<rect x="${num(x - 6)}" y="${num(y - 6)}" width="${num(w + 12)}" height="${num(h + 12)}" class="map-site-plot"/>
<rect x="${num(x + 8)}" y="${num(y + 16)}" width="16.6" height="36" class="map-site-building"/>
<rect x="${num(x + 60)}" y="${num(y + 17)}" width="16.6" height="34" class="map-site-building"/>
</g>`;
}

export function mapSvg({ rings = true } = {}) {
  const { x: cx, y: cy } = SITE_CENTER;
  const ringSvg = rings
    ? [5, 10, 15].map((minutes) => {
      const r = (minutes * WALK_SPEED) / DETOUR;
      return `<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(r)}" class="map-ring"/><text x="${num(cx + r * Math.cos(-0.82) + 8)}" y="${num(cy + r * Math.sin(-0.82))}" class="map-ring-label">${minutes} min</text>`;
    }).join('')
    : '';
  const streets = STREETS.map((street) => `<path d="${street.d}" class="map-street-casing${street.main ? ' map-street-casing--main' : ''}" style="stroke-width:${street.width + 6}px"/>`).join('')
    + STREETS.map((street) => `<path d="${street.d}" class="map-street" style="stroke-width:${street.width}px"/>`).join('');
  const tram = '<path d="M-20 856H2020M-20 864H2020" class="map-tram"/><rect x="1090" y="836" width="84" height="12" class="map-platform"/><rect x="1090" y="872" width="84" height="12" class="map-platform"/>';
  const labels = STREETS.map((street) => {
    const [lx, ly] = street.label;
    const angle = street.vertical ? -90 : street.angle ?? 0;
    return `<text x="${lx}" y="${ly}" class="map-street-label${street.main ? ' map-street-label--main' : ''}" transform="rotate(${angle} ${lx} ${ly})" dy="0.35em">${esc(street.name)}</text>`;
  }).join('');
  const names = `<text x="520" y="300" class="map-area-label">Park Bielniki</text>
<text x="1282" y="800" class="map-area-label map-area-label--small">Dawna przędzalnia</text>
<text x="360" y="1140" class="map-area-label map-area-label--small">Boiska</text>`;
  return `<svg class="map" viewBox="0 0 ${MAP.width} ${MAP.height}" role="img" aria-label="Mapa okolicy Kwartału Lnianego z parkiem, przystankiem tramwajowym i usługami w promieniu 15 minut pieszo" xmlns="http://www.w3.org/2000/svg">
<rect x="0" y="0" width="${MAP.width}" height="${MAP.height}" class="map-bg"/>
${BLOCKS.map(block).join('')}
${streets}${tram}${site()}${ringSvg}${labels}${names}
</svg>`;
}

// Pins are positioned in percent over the drawing, so they keep their size on every screen.
export function pinsHtml(places = placesByDistance()) {
  return places.map((place) => `<span class="map-pin map-pin--${place.category}" data-place="${place.id}" data-category="${place.category}" style="left:${num((place.x / MAP.width) * 100)}%;top:${num((place.y / MAP.height) * 100)}%" title="${esc(`${place.name}, ${place.minutes} min`)}" aria-hidden="true">${place.number}</span>`).join('')
    + `<span class="map-pin map-pin--site" style="left:${num((SITE_CENTER.x / MAP.width) * 100)}%;top:${num((SITE_CENTER.y / MAP.height) * 100)}%" aria-hidden="true"><span>Kwartał Lniany</span></span>`;
}

export function placesListHtml(places = placesByDistance()) {
  return CATEGORIES.map((category) => {
    const items = places.filter((place) => place.category === category.id);
    return `<section class="places-group" data-category="${category.id}">
  <h3 class="places-title"><span class="dot dot--${category.id}" aria-hidden="true"></span>${esc(category.label)}</h3>
  <ul class="places-list">${items.map((place) => `
    <li><button type="button" class="place" data-place="${place.id}"><span class="place-number" aria-hidden="true">${place.number}</span><span class="place-name">${esc(place.name)}<small>${esc(place.note)}</small></span><span class="place-time"><strong>${place.minutes}&nbsp;min</strong><small>${place.distance}&nbsp;m</small></span></button></li>`).join('')}
  </ul>
</section>`;
  }).join('\n');
}
