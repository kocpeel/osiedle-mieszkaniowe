// SVG plan of a whole floor: apartments coloured by status, the stair core, corridor and outdoor
// spaces. Each apartment is a link to its page, so the plan works with a keyboard and on touch.
import { BUILDINGS, C, D, DEPTH, SETBACK, STATUS, floorName, floorSlots, hasPrice } from './data.js';
import { formatNumber, formatZl, roomsLabel } from './format.js';
import { esc, num, placedPlan, rectTag } from './plan-svg.js';

const text = (x, y, content, cls, size, extra = '') => `<text x="${num(x)}" y="${num(y)}" class="${cls}" style="font-size:${num(size)}px"${extra}>${content}</text>`;

export function unitAriaLabel(unit) {
  const price = hasPrice(unit) ? `, ${formatZl(unit.price)}` : '';
  return `Mieszkanie ${unit.id}: ${roomsLabel(unit.rooms)}, ${formatNumber(unit.area, 2)} m², ${STATUS[unit.status].label.toLowerCase()}${price}`;
}

function coreSvg(slot) {
  const { x, y, w, h } = slot;
  const parts = [rectTag(slot, 'class="fp-core"')];
  // Two flights of stairs with a landing, and the lift shaft.
  const sx = x + 0.35;
  const sy = y + 0.45;
  const flight = 1.25;
  const run = h - 2.2;
  parts.push(rectTag({ x: sx, y: sy, w: flight * 2 + 0.2, h: run + 1.2 }, 'class="fp-stair-box"'));
  for (let i = 0; i <= run / 0.28; i += 1) {
    const ty = sy + 1.2 + i * 0.28;
    parts.push(`<line x1="${num(sx)}" y1="${num(ty)}" x2="${num(sx + flight)}" y2="${num(ty)}" class="fp-tread"/><line x1="${num(sx + flight + 0.2)}" y1="${num(ty)}" x2="${num(sx + 2 * flight + 0.2)}" y2="${num(ty)}" class="fp-tread"/>`);
  }
  parts.push(`<line x1="${num(sx + flight + 0.1)}" y1="${num(sy + 1.2)}" x2="${num(sx + flight + 0.1)}" y2="${num(sy + run + 1.2)}" class="fp-stair-line"/>`);
  const lx = x + w - 2.35;
  const ly = y + 0.6;
  parts.push(rectTag({ x: lx, y: ly, w: 1.9, h: 2.1 }, 'class="fp-lift"'));
  parts.push(`<path d="M${num(lx)} ${num(ly)}L${num(lx + 1.9)} ${num(ly + 2.1)}M${num(lx + 1.9)} ${num(ly)}L${num(lx)} ${num(ly + 2.1)}" class="fp-lift-x"/>`);
  parts.push(text(lx + 0.95, ly + 2.75, 'winda', 'fp-small', 0.38));
  return parts.join('');
}

function unitSvg(unit, slot, href) {
  const placed = placedPlan(unit, { x0: slot.x, y0: slot.y });
  const out = placed.outdoor;
  const outdoor = out ? rectTag(out, `class="fp-out fp-out--${out.kind === 'ogródek' ? 'ogrodek' : out.kind}"`) : '';
  const rooms = placed.rooms.map((room) => rectTag(room, `class="fp-room fp-room--${room.kind}"`)).join('');
  const walls = placed.rooms.map((room) => rectTag(room, 'class="fp-wall"')).join('');
  // Windows interrupt the outer wall: a gap in the wall colour with a thin glazing line.
  const windows = placed.windows.map((win) => {
    const horizontal = Math.abs(win.a.y - win.b.y) < 0.001;
    const gap = horizontal
      ? { x: Math.min(win.a.x, win.b.x), y: win.a.y - 0.2, w: Math.abs(win.b.x - win.a.x), h: 0.4 }
      : { x: win.a.x - 0.2, y: Math.min(win.a.y, win.b.y), w: 0.4, h: Math.abs(win.b.y - win.a.y) };
    return `${rectTag(gap, 'class="fp-window-gap"')}<line x1="${num(win.a.x)}" y1="${num(win.a.y)}" x2="${num(win.b.x)}" y2="${num(win.b.y)}" class="fp-window"/>`;
  }).join('');
  const cx = slot.x + slot.w / 2;
  const cy = slot.y + slot.h / 2;
  const tagW = Math.min(slot.w - 0.6, 2.9);
  const tag = rectTag({ x: cx - tagW / 2, y: cy - 1.45, w: tagW, h: 2.9 }, 'class="fp-tag" rx="0.12"');
  const labels = [
    text(cx, cy - 0.45, esc(unit.number), 'fp-number', 0.95),
    text(cx, cy + 0.38, roomsLabel(unit.rooms).replace(' ', '\u00a0'), 'fp-meta', 0.46),
    text(cx, cy + 0.98, `${formatNumber(unit.area, 1)}\u00a0m²`, 'fp-meta fp-meta--area', 0.46),
  ];
  const group = `<a href="${esc(href(unit))}" class="fp-unit is-${unit.status}" data-id="${esc(unit.id)}" aria-label="${esc(unitAriaLabel(unit))}">
<g>${outdoor}${rooms}${walls}${rectTag(slot, 'class="fp-status"')}${rectTag(slot, 'class="fp-unit-outline"')}${tag}${labels.join('')}</g></a>`;
  return { group, windows };
}

function northArrow(x, y, pointsTo) {
  const angle = { N: 0, E: 90, S: 180, W: 270 }[pointsTo];
  return `<g class="fp-north" transform="translate(${num(x)} ${num(y)}) rotate(${angle})"><circle r="1.15" class="fp-north-ring"/><path d="M0 -1.05 L0.42 0.55 L0 0.25 L-0.42 0.55 Z" class="fp-north-arrow"/><text x="0" y="-1.45" class="fp-north-text" style="font-size:0.7px" transform="rotate(${-angle} 0 -1.75)">N</text></g>`;
}

function scaleBar(x, y) {
  const parts = [];
  for (let i = 0; i < 5; i += 1) parts.push(rectTag({ x: x + i, y, w: 1, h: 0.22 }, `class="${i % 2 ? 'fp-scale-light' : 'fp-scale-dark'}"`));
  parts.push(text(x, y + 0.95, '0', 'fp-scale-text', 0.48), text(x + 5, y + 0.95, '5 m', 'fp-scale-text', 0.48));
  return `<g class="fp-scale">${parts.join('')}</g>`;
}

// Plan of one floor. `units` are the apartments of that floor (any order).
export function floorSvg(buildingId, floor, units, { href = (unit) => `mieszkanie.html?id=${unit.id}` } = {}) {
  const building = BUILDINGS[buildingId];
  const { offset, length, slots } = floorSlots(building, floor);
  const byNumber = new Map(units.map((unit) => [unit.number, unit]));
  const top = floor === 0 ? 5 : 1.6;
  const bottom = floor === 0 ? 4 : 1.6;
  const minX = -2.2;
  const maxX = building.length + 2.2;
  const minY = -top - 2.6;
  const maxY = DEPTH + bottom + 3.2;
  const parts = [];

  // The floor below, dashed, shows where the top-floor terraces are.
  const glazing = [];
  if (offset > 0) parts.push(rectTag({ x: 0, y: 0, w: building.length, h: DEPTH }, 'class="fp-below"'));
  parts.push(rectTag({ x: offset, y: D, w: length, h: C }, 'class="fp-corridor"'));

  for (const slot of slots) {
    if (slot.kind === 'core') parts.push(coreSvg(slot));
    else if (slot.kind === 'hall') {
      parts.push(rectTag(slot, 'class="fp-hall"'));
      const cx = slot.x + slot.w / 2;
      const edge = slot.row === 'top' ? slot.y : slot.y + slot.h;
      const dir = slot.row === 'top' ? -1 : 1;
      parts.push(`<path d="M${num(cx)} ${num(edge + dir * 1.9)}V${num(edge + dir * 0.4)}M${num(cx - 0.35)} ${num(edge + dir * 0.85)}L${num(cx)} ${num(edge + dir * 0.4)}L${num(cx + 0.35)} ${num(edge + dir * 0.85)}" class="fp-entry-arrow"/>`);
      parts.push(text(cx, slot.y + slot.h / 2 + 0.2, 'Wejście', 'fp-aux-text', 0.5));
    } else if (slot.kind === 'service') {
      parts.push(rectTag(slot, 'class="fp-service"'), rectTag(slot, 'class="fp-service-hatch" fill="url(#fp-hatch)"'));
      const cx = slot.x + slot.w / 2;
      const cy = slot.y + slot.h / 2;
      parts.push(text(cx, cy - 0.35, esc(slot.code), 'fp-number fp-number--service', 0.9), text(cx, cy + 0.45, 'lokal usługowy', 'fp-meta', 0.46), text(cx, cy + 1.1, `${formatNumber(slot.area, 1)}\u00a0m²`, 'fp-meta', 0.46));
    } else if (slot.kind === 'room') {
      parts.push(rectTag(slot, 'class="fp-aux"'));
      const words = slot.code.split(' ');
      const lines = slot.code.length > 14 ? [words.slice(0, 1).join(' '), words.slice(1).join(' ')] : [slot.code];
      lines.forEach((label, index) => parts.push(text(slot.x + slot.w / 2, slot.y + slot.h / 2 + 0.2 + (index - (lines.length - 1) / 2) * 0.62, esc(label), 'fp-aux-text', 0.48)));
    } else if (slot.kind === 'unit') {
      const unit = byNumber.get(slot.number);
      if (unit) {
        const drawn = unitSvg(unit, slot, href);
        parts.push(drawn.group);
        glazing.push(drawn.windows);
      }
    }
  }
  parts.push(rectTag({ x: offset, y: 0, w: length, h: DEPTH }, 'class="fp-outline"'));
  parts.push(`<g class="fp-glazing" aria-hidden="true">${glazing.join('')}</g>`);

  // Context: what lies on each side of the building.
  parts.push(text(building.length / 2, -top - 1.1, esc(building.views.top), 'fp-context', 0.62));
  parts.push(text(building.length / 2, DEPTH + bottom + 1.6, esc(building.views.bottom), 'fp-context', 0.62));
  const north = building.ends.left === 'N' ? 'W' : 'E';
  parts.push(northArrow(maxX - 1.5, minY + 1.9, north === 'W' ? 'W' : 'E'));
  parts.push(scaleBar(minX + 0.6, maxY - 1.4));

  const label = `${building.name}, ${floorName(floor).toLowerCase()}: plan piętra`;
  return `<svg class="fp" viewBox="${num(minX)} ${num(minY)} ${num(maxX - minX)} ${num(maxY - minY)}" role="group" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">
<defs><pattern id="fp-hatch" width="0.6" height="0.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="0.6" class="fp-hatch-line"/></pattern>
<pattern id="fp-sold" width="0.45" height="0.45" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="0.45" class="fp-sold-line"/></pattern></defs>
${parts.join('\n')}
</svg>`;
}

export { SETBACK };
