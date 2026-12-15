// Site plan of the plot, north up, in metres. Building A runs along ul. Krosienna (east),
// building B along the park (west); the courtyard between them sits on the garage roof.
import { esc, num } from './plan-svg.js';
import { random } from './rng.js';

const A = { x: 60, y: 17, w: 16.6, h: 34 };
const B = { x: 8, y: 16, w: 16.6, h: 36 };
const PLOT = { x: 0, y: 0, w: 84, h: 68 };

const rect = (r, cls, extra = '') => `<rect x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}" class="${cls}"${extra}/>`;
const label = (x, y, text, cls = 'sp-label', extra = '') => `<text x="${num(x)}" y="${num(y)}" class="${cls}"${extra}>${esc(text)}</text>`;

function tree(x, y, r, key) {
  const lobes = [];
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2;
    const rr = r * (0.85 + random(`${key}:${i}`) * 0.25);
    lobes.push(`${num(x + Math.cos(angle) * rr)} ${num(y + Math.sin(angle) * rr)}`);
  }
  return `<g class="sp-tree"><polygon points="${lobes.join(' ')}" class="sp-crown"/><circle cx="${num(x)}" cy="${num(y)}" r="0.35" class="sp-trunk"/></g>`;
}

export function sitePlanSvg() {
  const parts = [];
  // Surroundings: park to the west, street to the east, neighbours to the north and south.
  parts.push(rect({ x: -22, y: -12, w: 22, h: 80 }, 'sp-park'));
  for (let i = 0; i < 13; i += 1) parts.push(tree(-18 + random(`p${i}x`) * 14, 3 + i * 4.8 + random(`p${i}y`) * 1.5, 2.1 + random(`p${i}r`) * 1.3, `park${i}`));
  parts.push('<path d="M-8 -12C-4 10 -12 26 -6 42S-4 60 -9 68" class="sp-park-path"/>');
  parts.push(rect({ x: 84, y: -12, w: 4, h: 80 }, 'sp-sidewalk'), rect({ x: 88, y: -12, w: 14, h: 80 }, 'sp-street'), '<path d="M95 -12V68" class="sp-street-line"/>');
  parts.push(rect({ x: -22, y: 68, w: 124, h: 3 }, 'sp-sidewalk'), rect({ x: -22, y: 71, w: 124, h: 9 }, 'sp-street'), '<path d="M-22 75.5H102" class="sp-street-line"/>');
  for (let i = 0; i < 8; i += 1) parts.push(tree(85.8, 2 + i * 8.6, 1.7, `street${i}`));
  parts.push(rect({ x: 0, y: -12, w: 84, h: 10 }, 'sp-neighbour'), label(42, -6.2, 'zabudowa mieszkaniowa', 'sp-small sp-small--muted'));

  // Plot, garage outline and the ramp along the northern boundary.
  parts.push(rect(PLOT, 'sp-plot'));
  parts.push(rect({ x: 4, y: 11, w: 76, h: 51 }, 'sp-garage'));
  parts.push(rect({ x: 40, y: 2.5, w: 44, h: 6.5 }, 'sp-ramp'));
  for (let x = 42; x < 64; x += 1.6) parts.push(`<path d="M${num(x)} 2.5V9" class="sp-ramp-line"/>`);
  parts.push('<path d="M82 5.75H47M50 4.2L46.6 5.75L50 7.3" class="sp-arrow"/>');

  // Courtyard: lawn, paths, playground, rain garden and the gardens of ground-floor flats.
  parts.push(rect({ x: B.x + B.w, y: 11, w: A.x - B.x - B.w, h: 51 }, 'sp-lawn'));
  parts.push(rect({ x: B.x + B.w, y: B.y, w: 4, h: B.h }, 'sp-garden'), rect({ x: 3, y: B.y, w: 5, h: B.h }, 'sp-garden'));
  parts.push(`<path d="M${num(B.x + B.w + 4)} ${num(B.y)}V${num(B.y + B.h)}M3 ${num(B.y)}V${num(B.y + B.h)}" class="sp-hedge"/>`);
  parts.push('<path d="M28.6 34.1H60M44 34.1V68M60 56.5H84M44 56.5H60" class="sp-path"/>');
  parts.push('<path d="M33 22C38 18 46 18 52 22S56 30 52 31" class="sp-path sp-path--thin"/>');
  parts.push(rect({ x: 31, y: 40, w: 10, h: 10 }, 'sp-play', ' rx="1"'), '<circle cx="34" cy="43.5" r="1.4" class="sp-play-item"/><circle cx="38" cy="46.5" r="1.1" class="sp-play-item"/><rect x="33" y="46" width="2.6" height="2.6" class="sp-play-item"/>');
  parts.push('<path d="M47 41C51 39 56 40 57 44S54 51 50 51S45 46 47 41Z" class="sp-rain"/>');
  for (const [x, y] of [[46.5, 37], [53, 37], [48, 54], [55.5, 53], [36.6, 37]]) parts.push(`<rect x="${num(x)}" y="${num(y)}" width="2.2" height="0.7" class="sp-bench"/>`);
  for (const [i, [x, y, r]] of [[30, 16, 2.6], [36, 13.5, 2.2], [54, 14, 2.8], [31, 28, 2.4], [55, 27, 2.6], [29.5, 55, 2.5], [37, 58.5, 2.3], [52, 59, 2.4], [40.5, 25.5, 2], [48.8, 27.5, 2.2]].entries()) parts.push(tree(x, y, r, `yard${i}`));
  parts.push(label(67.5, 13.4, 'wjazd do garażu', 'sp-small'));
  parts.push(rect({ x: 33, y: 63.2, w: 7, h: 2.2 }, 'sp-bikes'));
  for (let x = 33.6; x < 40; x += 0.9) parts.push(`<path d="M${num(x)} 63.4V65.2" class="sp-bike-line"/>`);

  // Buildings with entrances from the courtyard.
  parts.push(rect(B, 'sp-building'), rect(A, 'sp-building'));
  parts.push(rect({ x: A.x + 2, y: A.y + 2, w: A.w - 4, h: A.h - 4 }, 'sp-roof'), rect({ x: B.x + 2, y: B.y + 2, w: B.w - 4, h: B.h - 4 }, 'sp-roof'));
  parts.push('<path d="M57.5 32.3H60M58.6 31.2L60 32.3L58.6 33.4" class="sp-entry"/><path d="M27.1 34.1H24.6M26 33L24.6 34.1L26 35.2" class="sp-entry"/>');
  parts.push(label(A.x + A.w / 2, A.y + A.h / 2 - 0.4, 'Budynek A', 'sp-building-label'), label(A.x + A.w / 2, A.y + A.h / 2 + 2.6, '38 mieszkań', 'sp-building-sub'));
  parts.push(label(B.x + B.w / 2, B.y + B.h / 2 - 0.4, 'Budynek B', 'sp-building-label'), label(B.x + B.w / 2, B.y + B.h / 2 + 2.6, '50 mieszkań', 'sp-building-sub'));
  parts.push(label(81, 34, 'lokale usługowe', 'sp-small', ' transform="rotate(-90 81 34)"'));
  parts.push(label(44, 22.6, 'Dziedziniec', 'sp-area-label'));
  parts.push(label(36, 52.3, 'plac zabaw', 'sp-small'), label(52, 47, 'ogród', 'sp-small'), label(52, 48.7, 'deszczowy', 'sp-small'));
  parts.push(label(36.5, 67.2, 'rowery gości', 'sp-small'), label(48.6, 66.6, 'furtka', 'sp-small'));
  parts.push(label(20, 76.4, 'al. Bielnikowa', 'sp-context sp-context--street'));
  parts.push(label(-11, 34, 'Park Bielniki', 'sp-context', ' transform="rotate(-90 -11 34)"'));
  parts.push(label(95, 30, 'ul. Krosienna', 'sp-context sp-context--street', ' transform="rotate(-90 95 30)"'));

  // North arrow and scale bar.
  parts.push('<g transform="translate(-15 -6.5)"><circle r="2.6" class="sp-north-ring"/><path d="M0 -2.3L0.95 1.1L0 0.5L-0.95 1.1Z" class="sp-north"/><text y="-3.4" class="sp-north-text">N</text></g>');
  parts.push('<g transform="translate(70 82.5)">');
  for (let i = 0; i < 4; i += 1) parts.push(rect({ x: i * 5, y: 0, w: 5, h: 0.8 }, i % 2 ? 'sp-scale-light' : 'sp-scale-dark'));
  parts.push(label(0, 2.9, '0', 'sp-scale-text'), label(20, 2.9, '20 m', 'sp-scale-text'), '</g>');

  return `<svg class="siteplan" viewBox="-22 -12 124 98" role="img" aria-label="Plan zagospodarowania: budynek A wzdłuż ulicy Krosiennej, budynek B od strony parku, między nimi dziedziniec bez samochodów nad garażem podziemnym" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`;
}
