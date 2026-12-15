// Courtyard elevations of both buildings drawn like an architectural elevation. Windows and
// balconies come from the apartment plans, so the drawing always matches the floor plans.
// Each floor is a focusable band used by the building picker.
import { BUILDINGS, FLOORS, FLOOR_HEIGHT, GROUND_HEIGHT, SETBACK, floorName, floorSlots, floorStats } from './data.js';
import { countLabel, formatNumber, plural } from './format.js';
import { esc, num, placedPlan } from './plan-svg.js';

export const ATTIC = 0.7;
export const GAP = 13; // courtyard between the buildings, in the drawing
export const LAYOUT = { A: 0, B: BUILDINGS.A.length + GAP };

export const level = (floor) => (floor === 0 ? 0 : GROUND_HEIGHT + (floor - 1) * FLOOR_HEIGHT);
export const floorHeight = (floor) => (floor === 0 ? GROUND_HEIGHT : FLOOR_HEIGHT);
const TOP = level(5) + FLOOR_HEIGHT; // roof slab of the top floor

const r = (x, y, w, h, cls, extra = '') => `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" class="${cls}"${extra}/>`;
const ln = (x1, y1, x2, y2, cls) => `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}" class="${cls}"/>`;

// Façade extent of a floor (the top floor is set back at both ends).
export function floorExtent(building, floor) {
  const { offset, length } = floorSlots(building, floor);
  return { x: offset, w: length };
}

function windowSvg(x0, x1, sill, head, floorY, { door = false } = {}) {
  const w = x1 - x0;
  const y = floorY - head;
  const h = head - sill;
  const parts = [r(x0, y, w, h, 'el-glass'), r(x0, y, w, h, 'el-frame')];
  // Mullions: a tall window is split into panes roughly 0.9 m wide.
  const panes = Math.max(1, Math.round(w / 0.95));
  for (let i = 1; i < panes; i += 1) parts.push(ln(x0 + (w * i) / panes, y, x0 + (w * i) / panes, y + h, 'el-mullion'));
  if (!door) parts.push(ln(x0, y + h * 0.28, x1, y + h * 0.28, 'el-mullion'));
  else parts.push(ln(x0, y + h - 0.95, x1, y + h - 0.95, 'el-mullion el-mullion--soft'));
  // A light reflection and a sill.
  parts.push(`<path d="M${num(x0 + w * 0.15)} ${num(y + h * 0.92)}L${num(x0 + w * 0.48)} ${num(y + h * 0.12)}" class="el-reflection"/>`);
  if (!door) parts.push(r(x0 - 0.06, floorY - sill, w + 0.12, 0.07, 'el-sill'));
  return parts.join('');
}

function railing(x0, x1, floorY, cls = 'el-rail') {
  const h = 1.1;
  return `${r(x0, floorY - h, x1 - x0, h, `${cls}-glass`)}${ln(x0, floorY - h, x1, floorY - h, `${cls}-top`)}${ln(x0, floorY, x0, floorY - h, `${cls}-post`)}${ln(x1, floorY, x1, floorY - h, `${cls}-post`)}`;
}

function shrubs(x0, x1, groundY, seed) {
  const parts = [];
  const count = Math.max(2, Math.round((x1 - x0) / 1.35));
  let d = '';
  for (let i = 0; i <= count; i += 1) {
    const x = x0 + ((x1 - x0) * i) / count;
    const h = 0.85 + ((i * 7 + seed) % 5) * 0.08;
    d += `${i === 0 ? 'M' : 'L'}${num(x)} ${num(groundY - h)}`;
    if (i < count) {
      const mid = x + (x1 - x0) / count / 2;
      d += `Q${num(mid)} ${num(groundY - h - 0.45)} ${num(x + (x1 - x0) / count)} ${num(groundY - 0.85 - (((i + 1) * 7 + seed) % 5) * 0.08)}`;
    }
  }
  d += `L${num(x1)} ${num(groundY)}L${num(x0)} ${num(groundY)}Z`;
  parts.push(`<path d="${d}" class="el-shrub"/>`);
  return parts.join('');
}

// A deciduous tree drawn with a light, slightly irregular canopy.
function tree(cx, groundY, height, spread, seed = 0) {
  const crownY = groundY - height + spread;
  const points = 14;
  let d = '';
  for (let i = 0; i <= points; i += 1) {
    const angle = (Math.PI * 2 * i) / points;
    const wobble = 1 + (((i * 37 + seed * 11) % 7) - 3) * 0.035;
    const x = cx + Math.cos(angle) * spread * wobble;
    const y = crownY + Math.sin(angle) * spread * 0.92 * wobble;
    d += `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`;
  }
  const trunk = `M${num(cx)} ${num(groundY)}L${num(cx)} ${num(crownY + spread * 0.2)}M${num(cx)} ${num(crownY + spread * 0.55)}L${num(cx - spread * 0.42)} ${num(crownY - spread * 0.05)}M${num(cx)} ${num(crownY + spread * 0.35)}L${num(cx + spread * 0.38)} ${num(crownY - spread * 0.25)}`;
  return `<g class="el-tree"><path d="${d}Z" class="el-crown"/><path d="${trunk}" class="el-trunk"/></g>`;
}

function person(x, groundY, height = 1.75, variant = 0) {
  const head = height * 0.075;
  const shoulders = groundY - height * 0.82;
  const body = variant % 2
    ? `M${num(x - 0.2)} ${num(shoulders)}L${num(x + 0.2)} ${num(shoulders)}L${num(x + 0.17)} ${num(groundY - height * 0.45)}L${num(x + 0.12)} ${num(groundY)}L${num(x + 0.02)} ${num(groundY)}L${num(x)} ${num(groundY - height * 0.42)}L${num(x - 0.02)} ${num(groundY)}L${num(x - 0.12)} ${num(groundY)}L${num(x - 0.17)} ${num(groundY - height * 0.45)}Z`
    : `M${num(x - 0.19)} ${num(shoulders)}L${num(x + 0.19)} ${num(shoulders)}L${num(x + 0.27)} ${num(groundY - height * 0.3)}L${num(x + 0.1)} ${num(groundY - height * 0.3)}L${num(x + 0.1)} ${num(groundY)}L${num(x - 0.1)} ${num(groundY)}L${num(x - 0.1)} ${num(groundY - height * 0.3)}L${num(x - 0.27)} ${num(groundY - height * 0.3)}Z`;
  return `<g class="el-person"><circle cx="${num(x)}" cy="${num(shoulders - head * 1.35)}" r="${num(head)}"/><path d="${body}"/></g>`;
}

// One building: façade materials, openings from the plans, balconies, terraces and gardens.
function buildingSvg(building, units, x0) {
  const parts = [];
  const g = (y) => -y; // levels are drawn upwards from the ground line at y = 0
  const L = building.length;
  const byKey = new Map(units.map((unit) => [`${unit.floor}-${unit.number}`, unit]));

  // Base, body and crown: clinker brick, light render and graphite metal on the set-back floor.
  parts.push(r(x0, g(GROUND_HEIGHT), L, GROUND_HEIGHT, 'el-brick'), r(x0, g(GROUND_HEIGHT), L, GROUND_HEIGHT, 'el-brick-courses', ' fill="url(#el-courses)"'));
  parts.push(r(x0, g(level(5)), L, level(5) - GROUND_HEIGHT, 'el-render'));
  const crown = floorExtent(building, 5);
  parts.push(r(x0 + crown.x, g(TOP + ATTIC), crown.w, FLOOR_HEIGHT + ATTIC, 'el-metal'), r(x0 + crown.x, g(TOP + ATTIC), crown.w, FLOOR_HEIGHT + ATTIC, 'el-metal-seams', ' fill="url(#el-seams)"'));
  // Slab edges between floors give the façade its horizontal rhythm.
  for (let floor = 1; floor <= 5; floor += 1) {
    const ext = floor === 5 ? crown : { x: 0, w: L };
    parts.push(r(x0 + ext.x - 0.05, g(level(floor)) - 0.28, ext.w + 0.1, 0.28, 'el-slab'));
  }
  parts.push(r(x0 - 0.1, g(level(5)) - 0.5, L + 0.2, 0.5, 'el-cornice'));
  parts.push(r(x0 + crown.x - 0.1, g(TOP + ATTIC) - 0.18, crown.w + 0.2, 0.18, 'el-coping'));

  // Openings, floor by floor, from the apartments on the courtyard side (bottom row of the plan).
  for (const floor of FLOORS) {
    const { slots } = floorSlots(building, floor);
    const floorY = g(level(floor));
    for (const slot of slots.filter((s) => s.row === 'bottom')) {
      if (slot.kind === 'unit') {
        const unit = byKey.get(`${floor}-${slot.number}`);
        if (!unit) continue;
        const placed = placedPlan(unit, { x0: x0 + slot.x, y0: slot.y });
        const roomKind = new Map(placed.rooms.map((room) => [room.key, room.kind]));
        if (placed.outdoor?.kind === 'ogródek') {
          parts.push(shrubs(placed.outdoor.x + 0.3, placed.outdoor.x + placed.outdoor.w - 0.3, 0, slot.x));
        }
        for (const win of placed.windows.filter((w) => w.side === 'top')) {
          const xa = Math.min(win.a.x, win.b.x);
          const xb = Math.max(win.a.x, win.b.x);
          const living = roomKind.get(win.room) === 'living';
          parts.push(windowSvg(xa, xb, living ? 0 : 0.9, 2.45, floorY - (floor === 0 ? 0.35 : 0.0), { door: living }));
        }
        if (placed.outdoor?.kind === 'balkon') {
          const { x, w } = placed.outdoor;
          parts.push(r(x - 0.05, floorY - 0.2, w + 0.1, 0.24, 'el-balcony-slab'));
          parts.push(railing(x, x + w, floorY - 0.2));
        }
        if (floor === 0) parts.push(r(placed.box.x, floorY - 0.35, placed.box.w, 0.35, 'el-plinth'));
      } else if (slot.kind === 'hall') {
        const x = x0 + slot.x + 0.5;
        const w = slot.w - 1.0;
        parts.push(windowSvg(x, x + w, 0, 2.9, floorY, { door: true }));
        parts.push(r(x - 0.6, floorY - 3.25, w + 1.2, 0.22, 'el-canopy'));
        parts.push(`<text x="${num(x + w / 2)}" y="${num(floorY - 3.45)}" class="el-sign" style="font-size:0.42px">${building.id}</text>`);
      } else if (slot.kind === 'service') {
        const x = x0 + slot.x + 0.45;
        const w = slot.w - 0.9;
        parts.push(windowSvg(x, x + w, 0.15, 3.0, floorY, { door: true }));
      } else if (slot.kind === 'room') {
        const count = Math.max(2, Math.floor(slot.w / 3));
        for (let i = 0; i < count; i += 1) {
          const cx = x0 + slot.x + ((i + 0.5) * slot.w) / count;
          parts.push(windowSvg(cx - 0.5, cx + 0.5, 1.4, 2.9, floorY));
        }
      }
    }
  }
  // Terraces on the roof of the 4th floor at both ends of the set-back floor.
  const roofY = g(level(5));
  parts.push(railing(x0, x0 + SETBACK - 0.1, roofY, 'el-rail'), railing(x0 + L - SETBACK + 0.1, x0 + L, roofY, 'el-rail'));
  // Outline last, so it sits on top of the materials.
  parts.push(`<path d="M${num(x0)} 0V${num(g(level(5)))}H${num(x0 + crown.x)}V${num(g(TOP + ATTIC))}H${num(x0 + crown.x + crown.w)}V${num(g(level(5)))}H${num(x0 + L)}V0" class="el-outline"/>`);
  return parts.join('');
}

// Bands over each floor of a building, used for hover, focus and selection.
function floorBands(building, units, x0) {
  const parts = [];
  for (const floor of FLOORS) {
    const ext = floorExtent(building, floor);
    const stats = floorStats(building.id, floor, units);
    const bottom = -level(floor);
    const height = floorHeight(floor) + (floor === 5 ? ATTIC : 0);
    const services = floor === 0 && stats.total === 0;
    const label = services
      ? `${building.name}, parter: lokale usługowe, rowerownia i wózkownia`
      : `${building.name}, ${floorName(floor).toLowerCase()}: ${stats.free} ${plural(stats.free, ['wolne', 'wolne', 'wolnych'])} z ${countLabel(stats.total, ['mieszkania', 'mieszkań', 'mieszkań'])}`;
    parts.push(`<g class="el-floor${services ? ' el-floor--services' : ''}" data-building="${building.id}" data-floor="${floor}" data-free="${stats.free}" data-total="${stats.total}" tabindex="0" role="button" aria-label="${esc(label)}">
<rect x="${num(x0 + ext.x)}" y="${num(bottom - height)}" width="${num(ext.w)}" height="${num(height)}" class="el-band"/></g>`);
  }
  return parts.join('');
}

function chimney(cx) {
  const base = 2.8;
  const top = 1.8;
  const height = 28;
  const parts = [`<path d="M${num(cx - base / 2)} 0L${num(cx - top / 2)} ${num(-height)}H${num(cx + top / 2)}L${num(cx + base / 2)} 0Z" class="el-chimney"/>`];
  parts.push(`<path d="M${num(cx - base / 2)} 0L${num(cx - top / 2)} ${num(-height)}H${num(cx + top / 2)}L${num(cx + base / 2)} 0Z" class="el-chimney-courses" fill="url(#el-courses)"/>`);
  for (const y of [height - 0.6, height - 1.6, height - 2.2]) {
    const half = base / 2 - ((base - top) / 2) * (y / height);
    parts.push(r(cx - half - 0.15, -y - 0.3, half * 2 + 0.3, 0.3, 'el-chimney-band'));
  }
  parts.push(r(cx - base / 2 - 0.6, -1.6, base + 1.2, 1.6, 'el-chimney-plinth'));
  return parts.join('');
}

function levelMarks(x) {
  const marks = [[-3.4, '−3,40'], [0, '±0,00'], ...[1, 2, 3, 4, 5].map((floor) => [level(floor), `+${formatNumber(level(floor), 2)}`]), [TOP + ATTIC, `+${formatNumber(TOP + ATTIC, 2)}`]];
  return marks.map(([value, label]) => {
    const y = -value;
    return `<g class="el-level"><path d="M${num(x)} ${num(y)}l0.45 -0.6h-0.9z" class="el-level-mark"/>${ln(x - 0.9, y, x + 1.6, y, 'el-level-line')}<text x="${num(x - 1.2)}" y="${num(y - 0.22)}" class="el-level-text" style="font-size:0.78px">${label}</text></g>`;
  }).join('');
}

function floorNames(x) {
  return FLOORS.map((floor) => {
    const y = -(level(floor) + floorHeight(floor) / 2) + 0.3;
    return `<text x="${num(x)}" y="${num(y)}" class="el-floor-name" style="font-size:0.9px">${floor === 0 ? 'P' : floor}</text>`;
  }).join('');
}

export function elevationViewBox(target = 'all') {
  const top = -(TOP + ATTIC + 4.2);
  if (target === 'A') return { x: -9.5, y: top, w: BUILDINGS.A.length + 13.5, h: -top + 5.4 };
  if (target === 'B') return { x: LAYOUT.B - 4, y: top, w: BUILDINGS.B.length + 9, h: -top + 5.4 };
  const width = LAYOUT.B + BUILDINGS.B.length;
  return { x: -9.5, y: -31.5, w: width + 13.5, h: 31.5 + 5.4 };
}

// Both elevations in one drawing. `units` defaults to the whole offer.
export function elevationSvg(units, { interactive = true } = {}) {
  const a = BUILDINGS.A;
  const b = BUILDINGS.B;
  const box = elevationViewBox('all');
  const right = LAYOUT.B + b.length;
  const parts = [];
  parts.push(`<defs>
<pattern id="el-courses" width="0.9" height="0.36" patternUnits="userSpaceOnUse"><path d="M0 0.36H0.9M0.45 0V0.18M0 0.18V0.36M0.9 0.18V0.36M0 0.18H0.9" class="el-course-line"/></pattern>
<pattern id="el-seams" width="0.55" height="4" patternUnits="userSpaceOnUse"><path d="M0 0V4" class="el-seam-line"/></pattern>
<pattern id="el-earth" width="0.8" height="0.8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V0.8" class="el-earth-line"/></pattern>
</defs>`);
  // Ground, earth and the underground garage under both buildings and the courtyard.
  parts.push(r(box.x, 0, box.w, 3.9, 'el-earth', ' fill="url(#el-earth)"'));
  parts.push(r(-0.6, 0.25, right + 1.2, 3.15, 'el-garage'));
  parts.push(`<text x="${num((LAYOUT.B + right) / 2 - 8)}" y="2.1" class="el-garage-text" style="font-size:0.78px">garaż podziemny · 90 miejsc · komórki lokatorskie</text>`);
  // Background: the chimney of the old spinning mill and trees in the courtyard.
  const middle = a.length + GAP / 2;
  parts.push(`<g class="el-back">${chimney(middle + 1.2)}${tree(middle - 3.4, 0, 9.5, 3.2, 1)}${tree(middle + 4.4, 0, 8.2, 2.7, 4)}</g>`);
  parts.push(`<g class="el-building" data-building="A">${buildingSvg(a, units.filter((u) => u.building === 'A'), LAYOUT.A)}</g>`);
  parts.push(`<g class="el-building" data-building="B">${buildingSvg(b, units.filter((u) => u.building === 'B'), LAYOUT.B)}</g>`);
  parts.push(`<g class="el-front">${tree(right + 2.6, 0, 8.4, 2.9, 3)}${person(middle - 1.2, 0, 1.78, 0)}${person(middle - 0.55, 0, 1.12, 1)}${person(LAYOUT.B + 12.5, 0, 1.74, 0)}${person(a.length * 0.52, 0, 1.7, 1)}</g>`);
  parts.push(`<line x1="${num(box.x)}" y1="0" x2="${num(box.x + box.w)}" y2="0" class="el-ground"/>`);
  parts.push(levelMarks(-5.2), floorNames(-1.6));
  // Building names above the roofs.
  for (const building of [a, b]) {
    const x = LAYOUT[building.id] + building.length / 2;
    const list = units.filter((unit) => unit.building === building.id);
    const free = list.filter((unit) => unit.status === 'wolne').length;
    parts.push(`<text x="${num(x)}" y="${num(-(TOP + ATTIC + 2.6))}" class="el-name" style="font-size:1.7px">${esc(building.name)}</text>`);
    parts.push(`<text x="${num(x)}" y="${num(-(TOP + ATTIC + 1.15))}" class="el-name-sub" style="font-size:0.72px">${countLabel(list.length, ['mieszkanie', 'mieszkania', 'mieszkań']).toUpperCase()} · ${free} ${plural(free, ['wolne', 'wolne', 'wolnych']).toUpperCase()}</text>`);
  }
  if (interactive) parts.push(`<g class="el-bands">${floorBands(a, units, LAYOUT.A)}${floorBands(b, units, LAYOUT.B)}</g>`);
  return `<svg class="el" viewBox="${num(box.x)} ${num(box.y)} ${num(box.w)} ${num(box.h)}" ${interactive ? 'role="group" aria-label="Elewacje budynków A i B od strony dziedzińca. Wybierz piętro, aby zobaczyć jego rzut."' : 'role="img" aria-label="Elewacje budynków A i B od strony dziedzińca: ceglany parter, jasny tynk na piętrach i cofnięte ostatnie piętro w grafitowej blasze."'} xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
${parts.join('\n')}
</svg>`;
}
