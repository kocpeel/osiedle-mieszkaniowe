// SVG drawings of a single apartment: the detailed plan for the apartment page and a small plan
// for cards. Works in the browser and in Node (plain strings), so the tests can check it too.
import { doorShape, transformer } from './geometry.js';
import { formatNumber } from './format.js';

export const num = (value) => String(Math.round(value * 1000) / 1000);
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ENTITIES[char]);

export const OUTER_WALL = 0.24;
export const INNER_WALL = 0.1;

export const rectTag = (r, attrs = '') => `<rect x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}"${attrs ? ` ${attrs}` : ''}/>`;
const line = (x1, y1, x2, y2, attrs = '') => `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}"${attrs ? ` ${attrs}` : ''}/>`;

// The apartment's rooms, doors, windows and furniture moved and mirrored into place.
export function placedPlan(unit, { x0 = 0, y0 = 0 } = {}) {
  const { w, h, flipX, flipY } = unit.slot;
  const t = transformer({ x0, y0, width: w, depth: h, flipX, flipY });
  const point = (orient, s, at) => (orient === 'h' ? t.point(s, at) : t.point(at, s));
  return {
    rooms: unit.plan.rooms.map((room) => t.rect(room)),
    doors: unit.plan.doors.map((door) => ({ ...door, shape: doorShape(door, t) })),
    windows: unit.plan.windows.map((win) => ({ ...win, a: point(win.orient, win.s0, win.at), b: point(win.orient, win.s1, win.at) })),
    furniture: unit.plan.furniture.map((item) => t.rect(item)),
    outdoor: unit.outdoorShape ? t.rect(unit.outdoorShape) : null,
    box: { x: x0, y: y0, w, h },
    flipX,
    flipY,
  };
}

// Rectangle helper for furniture: positions are given along the wall the item stands against
// and away from it, in metres, so one drawing works for every wall and mirror.
function framed(item) {
  const along = item.side === 'top' || item.side === 'bottom' ? item.w : item.h;
  const deep = item.side === 'top' || item.side === 'bottom' ? item.h : item.w;
  const at = (a0, a1, d0, d1) => {
    if (item.side === 'top') return { x: item.x + a0, y: item.y + d0, w: a1 - a0, h: d1 - d0 };
    if (item.side === 'bottom') return { x: item.x + a0, y: item.y + item.h - d1, w: a1 - a0, h: d1 - d0 };
    if (item.side === 'left') return { x: item.x + d0, y: item.y + a0, w: d1 - d0, h: a1 - a0 };
    return { x: item.x + item.w - d1, y: item.y + a0, w: d1 - d0, h: a1 - a0 };
  };
  const pt = (a, d) => {
    const r = at(a, a, d, d);
    return [r.x, r.y];
  };
  return { along, deep, at, pt };
}

const rr = (r, radius, cls) => `<rect x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}" rx="${num(radius)}" class="${cls}"/>`;

function furnitureSvg(item) {
  const { along: L, deep: Dp, at, pt } = framed(item);
  const parts = [];
  switch (item.type) {
    case 'bed': {
      parts.push(rr(at(0, L, 0, Dp), 0.05, 'fu'));
      if (L > 1.2) {
        parts.push(rr(at(0.08, L / 2 - 0.04, 0.07, 0.42), 0.06, 'fu-soft'), rr(at(L / 2 + 0.04, L - 0.08, 0.07, 0.42), 0.06, 'fu-soft'));
      } else parts.push(rr(at(0.1, L - 0.1, 0.07, 0.42), 0.06, 'fu-soft'));
      const [x1, y1] = pt(0, 0.62);
      const [x2, y2] = pt(L, 0.62);
      parts.push(line(x1, y1, x2, y2, 'class="fu-line"'));
      const [x3, y3] = pt(0, 0.78);
      const [x4, y4] = pt(L * 0.55, 0.62);
      parts.push(line(x3, y3, x4, y4, 'class="fu-line"'));
      break;
    }
    case 'nightstand':
    case 'coffee':
      parts.push(rr(at(0, L, 0, Dp), 0.04, 'fu'));
      break;
    case 'wardrobe': {
      parts.push(rr(at(0, L, 0, Dp), 0.02, 'fu'));
      const [x1, y1] = pt(0, 0);
      const [x2, y2] = pt(L, Dp);
      parts.push(line(x1, y1, x2, y2, 'class="fu-line"'));
      const [x3, y3] = pt(L, 0);
      const [x4, y4] = pt(0, Dp);
      parts.push(line(x3, y3, x4, y4, 'class="fu-line"'));
      break;
    }
    case 'kitchen': {
      parts.push(rr(at(0, L, 0, Dp), 0.02, 'fu'));
      // Fridge at the start, sink in the middle of the free part, hob towards the end.
      parts.push(rr(at(0.02, 0.62, 0.02, Dp - 0.02), 0.02, 'fu-soft'));
      const [f1x, f1y] = pt(0.02, 0.02);
      const [f2x, f2y] = pt(0.62, Dp - 0.02);
      parts.push(line(f1x, f1y, f2x, f2y, 'class="fu-line"'));
      const sinkAt = Math.min(0.85, L - 1.5);
      if (L >= 1.7) parts.push(rr(at(sinkAt + 0.05, sinkAt + 0.55, 0.1, Dp - 0.1), 0.06, 'fu-soft'));
      const hobAt = L - 0.72;
      if (L >= 2.3) {
        parts.push(rr(at(hobAt, hobAt + 0.6, 0.06, Dp - 0.06), 0.03, 'fu-soft'));
        for (const [a, d] of [[0.15, 0.17], [0.45, 0.17], [0.15, 0.42], [0.45, 0.42]]) {
          const [cx, cy] = pt(hobAt + a, d);
          parts.push(`<circle cx="${num(cx)}" cy="${num(cy)}" r="0.09" class="fu-line"/>`);
        }
      }
      break;
    }
    case 'table': {
      parts.push(rr(item, 0.06, 'fu'));
      const chairs = item.chairs ?? 4;
      const horizontal = item.w >= item.h;
      const long = horizontal ? item.w : item.h;
      const per = chairs === 2 ? 1 : 2;
      for (let i = 0; i < per; i += 1) {
        const offset = (long / (per + 1)) * (i + 1) - 0.2;
        const pair = horizontal
          ? [{ x: item.x + offset, y: item.y - 0.36, w: 0.4, h: 0.32 }, { x: item.x + offset, y: item.y + item.h + 0.04, w: 0.4, h: 0.32 }]
          : [{ x: item.x - 0.36, y: item.y + offset, w: 0.32, h: 0.4 }, { x: item.x + item.w + 0.04, y: item.y + offset, w: 0.32, h: 0.4 }];
        for (const chair of pair) parts.push(rr(chair, 0.06, 'fu'));
      }
      break;
    }
    case 'sofa': {
      parts.push(rr(at(0, L, 0, Dp), 0.08, 'fu'));
      parts.push(rr(at(0.04, L - 0.04, 0.04, 0.24), 0.05, 'fu-soft'));
      parts.push(rr(at(0.02, 0.2, 0.06, Dp - 0.04), 0.05, 'fu-soft'), rr(at(L - 0.2, L - 0.02, 0.06, Dp - 0.04), 0.05, 'fu-soft'));
      const [x1, y1] = pt(L / 2, 0.26);
      const [x2, y2] = pt(L / 2, Dp - 0.06);
      parts.push(line(x1, y1, x2, y2, 'class="fu-line"'));
      break;
    }
    case 'bathtub': {
      parts.push(rr(at(0, L, 0, Dp), 0.06, 'fu'));
      parts.push(rr(at(0.08, L - 0.08, 0.08, Dp - 0.08), 0.22, 'fu-soft'));
      const [cx, cy] = pt(L - 0.28, Dp / 2);
      parts.push(`<circle cx="${num(cx)}" cy="${num(cy)}" r="0.04" class="fu-line"/>`);
      break;
    }
    case 'shower': {
      parts.push(rr(at(0, L, 0, Dp), 0.02, 'fu'));
      const [x1, y1] = pt(0, 0);
      const [x2, y2] = pt(L, Dp);
      const [x3, y3] = pt(L, 0);
      const [x4, y4] = pt(0, Dp);
      parts.push(line(x1, y1, x2, y2, 'class="fu-line"'), line(x3, y3, x4, y4, 'class="fu-line"'));
      break;
    }
    case 'basin': {
      parts.push(rr(at(0, L, 0, Dp), 0.04, 'fu'));
      const [cx, cy] = pt(L / 2, Dp * 0.55);
      const horizontal = item.side === 'top' || item.side === 'bottom';
      parts.push(`<ellipse cx="${num(cx)}" cy="${num(cy)}" rx="${num(horizontal ? L * 0.32 : Dp * 0.3)}" ry="${num(horizontal ? Dp * 0.3 : L * 0.32)}" class="fu-line"/>`);
      break;
    }
    case 'toilet': {
      parts.push(rr(at(0.02, L - 0.02, 0, 0.18), 0.03, 'fu'));
      const [cx, cy] = pt(L / 2, 0.18 + (Dp - 0.18) / 2);
      const horizontal = item.side === 'top' || item.side === 'bottom';
      const ra = L * 0.42;
      const rb = (Dp - 0.18) / 2;
      parts.push(`<ellipse cx="${num(cx)}" cy="${num(cy)}" rx="${num(horizontal ? ra : rb)}" ry="${num(horizontal ? rb : ra)}" class="fu"/>`);
      break;
    }
    case 'washer': {
      parts.push(rr(at(0, L, 0, Dp), 0.04, 'fu'));
      const [cx, cy] = pt(L / 2, Dp / 2);
      parts.push(`<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(Math.min(L, Dp) * 0.3)}" class="fu-line"/>`);
      break;
    }
    case 'shelves': {
      parts.push(rr(at(0, L, 0, Dp), 0.01, 'fu'));
      for (let a = 0.3; a < L - 0.1; a += 0.3) {
        const [x1, y1] = pt(a, 0);
        const [x2, y2] = pt(a, Dp);
        parts.push(line(x1, y1, x2, y2, 'class="fu-line"'));
      }
      break;
    }
    default:
      break;
  }
  return parts.join('');
}

// Room label: name and area, wrapped or turned when the room is narrow.
function roomLabel(room, area, { size = 0.25 } = {}) {
  const cx = room.x + room.w / 2;
  const cy = room.y + room.h / 2;
  const charWidth = size * 0.54;
  const words = room.label.split(' ');
  const areaText = `${formatNumber(area, 2)} m²`;
  const fits = (text, width) => text.length * charWidth <= width - 0.25;
  const vertical = room.w < 1.45 && room.h > room.w;
  const width = vertical ? room.h : room.w;
  let lines = [room.label];
  if (!fits(room.label, width)) {
    lines = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (current && !fits(next, width)) {
        lines.push(current);
        current = word;
      } else current = next;
    }
    lines.push(current);
  }
  const lineHeight = size * 1.2;
  const total = lines.length * lineHeight + size * 1.05;
  const top = -total / 2 + size * 0.85;
  const tspans = lines.map((text, index) => `<tspan x="0" y="${num(top + index * lineHeight)}">${esc(text)}</tspan>`).join('');
  const rotate = vertical ? ' rotate(-90)' : '';
  return `<g transform="translate(${num(cx)} ${num(cy)})${rotate}" class="ap-label-group"><text class="ap-label" style="font-size:${num(size)}px">${tspans}<tspan x="0" y="${num(top + lines.length * lineHeight + size * 0.05)}" class="ap-area" style="font-size:${num(size * 0.92)}px">${areaText}</tspan></text></g>`;
}

function outdoorSvg(outdoor, prefix, { detailed }) {
  if (!outdoor) return '';
  const cls = `ap-out ap-out--${outdoor.kind === 'ogródek' ? 'ogrodek' : outdoor.kind}`;
  const parts = [rectTag(outdoor, `class="${cls}"${detailed && outdoor.kind !== 'ogródek' ? ` fill="url(#${prefix}-deck)"` : ''}`)];
  if (outdoor.kind === 'ogródek' && detailed) {
    // A low hedge along the outer edge and a few shrubs.
    const inset = 0.25;
    parts.push(rectTag({ x: outdoor.x + inset, y: outdoor.y + inset, w: outdoor.w - 2 * inset, h: outdoor.h - 2 * inset }, 'class="ap-hedge"'));
    const count = Math.max(2, Math.round(outdoor.w / 2.4));
    for (let i = 0; i < count; i += 1) {
      const cx = outdoor.x + ((i + 0.5) * outdoor.w) / count;
      const cy = outdoor.y + outdoor.h * (i % 2 ? 0.35 : 0.6);
      parts.push(`<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(0.45 + (i % 3) * 0.12)}" class="ap-shrub"/>`);
    }
  }
  if (outdoor.kind !== 'ogródek') parts.push(rectTag({ x: outdoor.x + 0.06, y: outdoor.y + 0.06, w: outdoor.w - 0.12, h: outdoor.h - 0.12 }, 'class="ap-rail"'));
  if (detailed) {
    const label = { balkon: 'Balkon', taras: 'Taras', ogródek: 'Ogródek' }[outdoor.kind];
    const cx = outdoor.x + outdoor.w / 2;
    const cy = outdoor.y + outdoor.h / 2;
    const vertical = outdoor.h > outdoor.w * 1.6;
    const rotate = vertical ? ' rotate(-90)' : '';
    parts.push(`<g transform="translate(${num(cx)} ${num(cy)})${rotate}"><text class="ap-label ap-label--out" style="font-size:0.24px"><tspan x="0" y="-0.04">${label}</tspan><tspan x="0" y="0.26" class="ap-area" style="font-size:0.22px">${formatNumber(outdoor.area, 2)} m²</tspan></text></g>`);
  }
  return parts.join('');
}

function doorSvg(door) {
  const { a, b, hinge, leaf, latch, width } = door.shape;
  const horizontal = Math.abs(a.y - b.y) < 0.001;
  const thick = (door.entry ? OUTER_WALL : INNER_WALL) + 0.04;
  const gap = horizontal
    ? { x: Math.min(a.x, b.x), y: a.y - thick / 2, w: Math.abs(b.x - a.x), h: thick }
    : { x: a.x - thick / 2, y: Math.min(a.y, b.y), w: thick, h: Math.abs(b.y - a.y) };
  const parts = [rectTag(gap, 'class="ap-gap"')];
  if (door.open) return parts.join('');
  if (door.slide) {
    const half = width / 2 + 0.05;
    const off = 0.035;
    const panels = horizontal
      ? [{ x: gap.x, y: a.y - off - 0.03, w: half, h: 0.03 }, { x: gap.x + gap.w - half, y: a.y + off, w: half, h: 0.03 }]
      : [{ x: a.x - off - 0.03, y: gap.y, w: 0.03, h: half }, { x: a.x + off, y: gap.y + gap.h - half, w: 0.03, h: half }];
    return parts.concat(panels.map((panel) => rectTag(panel, 'class="ap-door-panel"'))).join('');
  }
  const v1 = { x: leaf.x - hinge.x, y: leaf.y - hinge.y };
  const v2 = { x: latch.x - hinge.x, y: latch.y - hinge.y };
  const sweep = v1.x * v2.y - v1.y * v2.x > 0 ? 1 : 0;
  parts.push(line(hinge.x, hinge.y, leaf.x, leaf.y, 'class="ap-door"'));
  parts.push(`<path d="M${num(leaf.x)} ${num(leaf.y)} A${num(width)} ${num(width)} 0 0 ${sweep} ${num(latch.x)} ${num(latch.y)}" class="ap-swing"/>`);
  return parts.join('');
}

function windowSvg(win) {
  const { a, b } = win;
  const horizontal = Math.abs(a.y - b.y) < 0.001;
  const thick = OUTER_WALL + 0.04;
  const gap = horizontal
    ? { x: Math.min(a.x, b.x), y: a.y - thick / 2, w: Math.abs(b.x - a.x), h: thick }
    : { x: a.x - thick / 2, y: Math.min(a.y, b.y), w: thick, h: Math.abs(b.y - a.y) };
  const parts = [rectTag(gap, 'class="ap-gap ap-gap--window"')];
  for (const offset of [-0.075, 0, 0.075]) {
    parts.push(horizontal
      ? line(gap.x, a.y + offset, gap.x + gap.w, a.y + offset, `class="${offset === 0 ? 'ap-glass' : 'ap-frame'}"`)
      : line(a.x + offset, gap.y, a.x + offset, gap.y + gap.h, `class="${offset === 0 ? 'ap-glass' : 'ap-frame'}"`));
  }
  return parts.join('');
}

// Dimension line with ticks and the length in metres.
function dimension(x1, y1, x2, y2, label, { size = 0.22 } = {}) {
  const horizontal = Math.abs(y1 - y2) < 0.001;
  const tick = 0.14;
  const ticks = horizontal
    ? [line(x1 - tick, y1 + tick, x1 + tick, y1 - tick), line(x2 - tick, y2 + tick, x2 + tick, y2 - tick), line(x1, y1 - 0.25, x1, y1 + 0.25), line(x2, y2 - 0.25, x2, y2 + 0.25)]
    : [line(x1 - tick, y1 + tick, x1 + tick, y1 - tick), line(x2 - tick, y2 + tick, x2 + tick, y2 - tick), line(x1 - 0.25, y1, x1 + 0.25, y1), line(x2 - 0.25, y2, x2 + 0.25, y2)];
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const text = horizontal
    ? `<text x="${num(cx)}" y="${num(cy - 0.1)}" class="ap-dim-text" style="font-size:${num(size)}px">${label}</text>`
    : `<text transform="translate(${num(cx - 0.1)} ${num(cy)}) rotate(-90)" class="ap-dim-text" style="font-size:${num(size)}px">${label}</text>`;
  return `<g class="ap-dim">${line(x1, y1, x2, y2)}${ticks.join('')}${text}</g>`;
}

export function planDefs(prefix) {
  return `<defs>
<pattern id="${prefix}-wood" width="0.16" height="1.4" patternUnits="userSpaceOnUse"><rect width="0.16" height="1.4" class="pat-wood-bg"/><path d="M0 0V1.4M0.16 0V1.4M0 0.9H0.16" class="pat-wood"/></pattern>
<pattern id="${prefix}-tile" width="0.3" height="0.3" patternUnits="userSpaceOnUse"><rect width="0.3" height="0.3" class="pat-tile-bg"/><path d="M0 0H0.3M0 0V0.3" class="pat-tile"/></pattern>
<pattern id="${prefix}-deck" width="0.14" height="2" patternUnits="userSpaceOnUse"><rect width="0.14" height="2" class="pat-deck-bg"/><path d="M0 0V2" class="pat-deck"/></pattern>
</defs>`;
}

// Detailed plan of one apartment for its page and the printed card.
export function apartmentSvg(unit, { prefix = 'ap', title = true } = {}) {
  const p = placedPlan(unit);
  const { box } = p;
  const out = p.outdoor;
  const minX = Math.min(box.x, out?.x ?? box.x) - 1.1;
  const minY = Math.min(box.y, out?.y ?? box.y) - 1.1;
  const maxX = Math.max(box.x + box.w, out ? out.x + out.w : 0) + 1.1;
  const maxY = Math.max(box.y + box.h, out ? out.y + out.h : 0) + 1.1;
  const fill = { living: `url(#${prefix}-wood)`, bed: `url(#${prefix}-wood)`, bath: `url(#${prefix}-tile)`, wc: `url(#${prefix}-tile)` };
  const rooms = p.rooms.map((room) => rectTag(room, `class="ap-room ap-room--${room.kind}"${fill[room.kind] ? ` fill="${fill[room.kind]}"` : ''}`)).join('');
  const walls = p.rooms.map((room) => rectTag(room, 'class="ap-wall-in"')).join('');
  const labels = p.rooms.map((room) => roomLabel(room, room.area)).join('');
  // Dimensions on the corridor side and on the end without a façade.
  const corridorY = unit.slot.flipY ? box.y - 0.7 : box.y + box.h + 0.7;
  const sideX = unit.slot.flipX ? box.x - 0.7 : box.x + box.w + 0.7;
  const dims = [
    dimension(box.x, corridorY, box.x + box.w, corridorY, `${formatNumber(box.w, 2)}`),
    dimension(sideX, box.y, sideX, box.y + box.h, `${formatNumber(box.h, 2)}`),
  ];
  const label = `Rzut mieszkania ${unit.id}: ${unit.roomList.map((room) => `${room.label} ${formatNumber(room.area, 2)} m²`).join(', ')}`;
  return `<svg class="ap ap--detail" viewBox="${num(minX)} ${num(minY)} ${num(maxX - minX)} ${num(maxY - minY)}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${title ? `<title>${esc(label)}</title>` : ''}${planDefs(prefix)}
<g class="ap-outdoor">${outdoorSvg(out, prefix, { detailed: true })}</g>
<g class="ap-rooms">${rooms}</g>
<g class="ap-furniture">${p.furniture.map(furnitureSvg).join('')}</g>
<g class="ap-walls">${walls}${rectTag(box, 'class="ap-wall-out"')}</g>
<g class="ap-openings">${p.doors.map(doorSvg).join('')}${p.windows.map(windowSvg).join('')}</g>
<g class="ap-labels">${labels}</g>
${dims.join('')}
</svg>`;
}

// Small plan for cards and the comparison: rooms, walls and windows only.
export function miniPlanSvg(unit, { label = true } = {}) {
  const p = placedPlan(unit);
  const { box } = p;
  const out = p.outdoor;
  const pad = 0.4;
  const minX = Math.min(box.x, out?.x ?? box.x) - pad;
  const minY = Math.min(box.y, out?.y ?? box.y) - pad;
  const maxX = Math.max(box.x + box.w, out ? out.x + out.w : 0) + pad;
  const maxY = Math.max(box.y + box.h, out ? out.y + out.h : 0) + pad;
  const rooms = p.rooms.map((room) => rectTag(room, `class="ap-room ap-room--${room.kind}"`)).join('');
  const walls = p.rooms.map((room) => rectTag(room, 'class="ap-wall-in"')).join('');
  const openings = p.doors.map(doorSvg).join('') + p.windows.map(windowSvg).join('');
  return `<svg class="ap ap--mini" viewBox="${num(minX)} ${num(minY)} ${num(maxX - minX)} ${num(maxY - minY)}"${label ? ` role="img" aria-label="Rzut mieszkania ${esc(unit.id)}"` : ' aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">
${outdoorSvg(out, 'mini', { detailed: false })}${rooms}<g class="ap-furniture">${p.furniture.map(furnitureSvg).join('')}</g>${walls}${rectTag(box, 'class="ap-wall-out"')}${openings}</svg>`;
}
