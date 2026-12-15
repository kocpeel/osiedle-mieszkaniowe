// Apartment plan geometry in metres. A layout is a slicing tree of rectangular rooms, so the
// rooms always tile the apartment exactly and their areas add up to the usable floor area.
//
// Local coordinates: the main façade is the top edge (y = 0) and the building corridor the
// bottom edge (y = depth). A corner apartment also has a façade on the left edge (x = 0).
// Apartments across the corridor or at the other end of the building are mirror images.

const EPS = 0.004;
export const cm = (value) => Math.round(value * 100) / 100;

export const R = (key, weight) => ({ key, weight });
export const X = (...children) => ({ split: 'x', children });
export const Y = (...children) => ({ split: 'y', children });

export const ROOM_TYPES = {
  dzienny: { label: 'Pokój dzienny z aneksem', kind: 'living' },
  sypialnia: { label: 'Sypialnia', kind: 'bed' },
  pokoj: { label: 'Pokój', kind: 'bed' },
  pokoj2: { label: 'Pokój', kind: 'bed' },
  lazienka: { label: 'Łazienka', kind: 'bath' },
  wc: { label: 'WC', kind: 'wc' },
  przedpokoj: { label: 'Przedpokój', kind: 'hall' },
  korytarz: { label: 'Korytarz', kind: 'hall' },
  garderoba: { label: 'Garderoba', kind: 'store' },
};

// Five layout types. Weights are target room areas at the design width; real areas follow the slot.
export const LAYOUTS = {
  K: {
    rooms: 1,
    name: 'Kawalerka',
    labels: { dzienny: 'Pokój z aneksem kuchennym' },
    tree: Y(R('dzienny', 18.8), X(R('lazienka', 4.1), R('przedpokoj', 5.6))),
    entry: 'przedpokoj',
    doors: [['przedpokoj', 'dzienny', 'open'], ['przedpokoj', 'lazienka']],
  },
  M2: {
    rooms: 2,
    name: 'Dwa pokoje',
    tree: Y(X(R('dzienny', 19), R('sypialnia', 13.5)), X(R('lazienka', 4.8), R('przedpokoj', 6.4))),
    entry: 'przedpokoj',
    doors: [['przedpokoj', 'dzienny', 'open'], ['przedpokoj', 'sypialnia'], ['przedpokoj', 'lazienka']],
  },
  M2w: {
    rooms: 2,
    name: 'Dwa pokoje z garderobą',
    tree: Y(X(R('dzienny', 19.5), R('sypialnia', 13.5)), X(R('lazienka', 4.6), R('przedpokoj', 5.2), R('garderoba', 2.2))),
    entry: 'przedpokoj',
    doors: [['przedpokoj', 'dzienny', 'open'], ['przedpokoj', 'sypialnia'], ['przedpokoj', 'lazienka'], ['sypialnia', 'garderoba', 'slide']],
  },
  M3: {
    rooms: 3,
    name: 'Trzy pokoje, narożne',
    tree: Y(X(R('dzienny', 24), R('sypialnia', 12.5)), X(R('pokoj', 10.5), R('przedpokoj', 8), R('lazienka', 5))),
    entry: 'przedpokoj',
    doors: [['przedpokoj', 'dzienny', 'open'], ['przedpokoj', 'sypialnia'], ['przedpokoj', 'pokoj'], ['przedpokoj', 'lazienka']],
  },
  M4: {
    rooms: 4,
    name: 'Cztery pokoje, narożne',
    tree: Y(
      X(R('dzienny', 25.6), R('sypialnia', 12.6), R('pokoj', 10.5)),
      X(R('pokoj2', 13.1), Y(R('korytarz', 9), X(R('przedpokoj', 7.2), R('lazienka', 5.6), R('wc', 2.2)))),
    ),
    entry: 'przedpokoj',
    doors: [
      ['korytarz', 'dzienny', 'open'], ['korytarz', 'sypialnia'], ['korytarz', 'pokoj'], ['korytarz', 'pokoj2'],
      ['korytarz', 'lazienka'], ['korytarz', 'wc'], ['przedpokoj', 'korytarz', 'open'],
    ],
  },
};

export function weight(node) {
  return node.split ? node.children.reduce((sum, child) => sum + weight(child), 0) : node.weight;
}

// Cuts a rectangle along the tree. Cut lines are rounded to whole centimetres.
export function slice(node, rect, out = []) {
  if (!node.split) {
    out.push({ key: node.key, ...rect });
    return out;
  }
  const total = weight(node);
  const alongX = node.split === 'x';
  const start = alongX ? rect.x : rect.y;
  const size = alongX ? rect.w : rect.h;
  let share = 0;
  let position = start;
  node.children.forEach((child, index) => {
    share += weight(child);
    const end = index === node.children.length - 1 ? start + size : cm(start + (size * share) / total);
    const part = alongX
      ? { x: position, y: rect.y, w: cm(end - position), h: rect.h }
      : { x: rect.x, y: position, w: rect.w, h: cm(end - position) };
    slice(child, part, out);
    position = end;
  });
  return out;
}

// The common wall of two rooms, or null when they only meet at a corner.
export function sharedEdge(a, b) {
  const near = (p, q) => Math.abs(p - q) < EPS;
  if (near(a.x + a.w, b.x) || near(b.x + b.w, a.x)) {
    const at = near(a.x + a.w, b.x) ? b.x : a.x;
    const s0 = Math.max(a.y, b.y);
    const s1 = Math.min(a.y + a.h, b.y + b.h);
    if (s1 - s0 > EPS) return { orient: 'v', at, s0, s1 };
  }
  if (near(a.y + a.h, b.y) || near(b.y + b.h, a.y)) {
    const at = near(a.y + a.h, b.y) ? b.y : a.y;
    const s0 = Math.max(a.x, b.x);
    const s1 = Math.min(a.x + a.w, b.x + b.w);
    if (s1 - s0 > EPS) return { orient: 'h', at, s0, s1 };
  }
  return null;
}

const centre = (room, orient) => (orient === 'h' ? room.x + room.w / 2 : room.y + room.h / 2);
const across = (room, orient) => (orient === 'h' ? room.y + room.h / 2 : room.x + room.w / 2);

// A door in the common wall, close to the corner nearer the room it is entered from.
function placeDoor(from, to, edge, mode) {
  const open = mode === 'open';
  const smallRoom = to.kind === 'bath' || to.kind === 'wc' || to.kind === 'store';
  const span = edge.s1 - edge.s0;
  const width = Math.min(open ? 1.1 : smallRoom ? 0.8 : 0.9, span - 0.1);
  const fromCentre = centre(from, edge.orient);
  let start;
  if (span < width + 0.4) start = edge.s0 + (span - width) / 2;
  else if (Math.abs(fromCentre - edge.s0) <= Math.abs(fromCentre - edge.s1)) start = edge.s0 + 0.15;
  else start = edge.s1 - 0.15 - width;
  const s0 = cm(start);
  const s1 = cm(start + width);
  return {
    from: from.key,
    to: to.key,
    orient: edge.orient,
    at: edge.at,
    s0,
    s1,
    hinge: s0 - edge.s0 <= edge.s1 - s1 ? 's0' : 's1',
    into: Math.sign(across(to, edge.orient) - edge.at),
    open,
    slide: mode === 'slide',
  };
}

// The entrance from the building corridor (bottom edge), opening into the apartment.
function entryDoor(room, depth) {
  const width = Math.min(1.0, room.w - 0.3);
  const s0 = cm(room.x + (room.w - width) / 2);
  return { from: 'klatka', to: room.key, orient: 'h', at: depth, s0, s1: cm(s0 + width), hinge: 's1', into: -1, open: false, slide: false, entry: true };
}

function facadeWindows(rooms, { corner }) {
  const windows = [];
  for (const room of rooms) {
    if (room.kind !== 'living' && room.kind !== 'bed') continue;
    if (room.y < EPS) {
      const size = room.kind === 'living' ? Math.min(room.w - 0.8, 3.2) : Math.min(room.w - 0.9, 1.8);
      if (size >= 0.9) windows.push({ room: room.key, orient: 'h', at: 0, s0: cm(room.x + (room.w - size) / 2), s1: cm(room.x + (room.w + size) / 2), side: 'top' });
    }
    if (corner && room.x < EPS) {
      const size = room.kind === 'living' ? Math.min(room.h - 0.9, 2.4) : Math.min(room.h - 0.9, 1.6);
      if (size >= 0.9) windows.push({ room: room.key, orient: 'v', at: 0, s0: cm(room.y + (room.h - size) / 2), s1: cm(room.y + (room.h + size) / 2), side: 'left' });
    }
  }
  return windows;
}

// Area swept by a door leaf (or kept free in front of an opening), used to keep furniture away.
function doorZone(door) {
  const width = door.s1 - door.s0;
  const reach = door.open ? 0.7 : door.slide ? 0.3 : width;
  const zones = [];
  const sides = door.open || door.slide ? [1, -1] : [door.into, -door.into * 0.6];
  for (const sign of sides) {
    const depth = Math.abs(sign) * reach;
    const start = sign > 0 ? door.at : door.at - depth;
    zones.push(door.orient === 'h'
      ? { x: door.s0 - 0.05, y: start, w: width + 0.1, h: depth }
      : { x: start, y: door.s0 - 0.05, w: depth, h: width + 0.1 });
  }
  return zones;
}

function windowZone(window) {
  const length = window.s1 - window.s0;
  return window.orient === 'h' ? { x: window.s0, y: window.at, w: length, h: 0.5 } : { x: window.at, y: window.s0, w: 0.5, h: length };
}

const overlaps = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;

// Furniture placement: each item stands against one wall of its room.
function furnish(rooms, doors, windows, { width, depth, corner }) {
  const doorZones = doors.flatMap(doorZone);
  const windowZones = windows.map(windowZone);
  const furniture = [];

  for (const room of rooms) {
    const placed = [];
    const outer = {
      top: room.y < EPS,
      bottom: Math.abs(room.y + room.h - depth) < EPS,
      left: room.x < EPS,
      right: Math.abs(room.x + room.w - width) < EPS,
    };
    const facade = { top: room.y < EPS, left: corner && room.x < EPS, bottom: false, right: false };
    const inset = (side) => (outer[side] ? 0.2 : 0.07);

    const rectFor = (side, along, deep, offset) => {
      const horizontal = side === 'top' || side === 'bottom';
      const length = horizontal ? room.w : room.h;
      const first = horizontal ? inset('left') : inset('top');
      const last = horizontal ? inset('right') : inset('bottom');
      let start;
      if (offset === 'start') start = first;
      else if (offset === 'end') start = length - last - along;
      else if (offset === 'centre') start = (length - along) / 2;
      else start = offset;
      if (start < first - EPS || start + along > length - last + EPS) return null;
      const gap = inset(side);
      if (side === 'top') return { x: room.x + start, y: room.y + gap, w: along, h: deep, side };
      if (side === 'bottom') return { x: room.x + start, y: room.y + room.h - gap - deep, w: along, h: deep, side };
      if (side === 'left') return { x: room.x + gap, y: room.y + start, w: deep, h: along, side };
      return { x: room.x + room.w - gap - deep, y: room.y + start, w: deep, h: along, side };
    };

    const inside = (rect) => rect.x >= room.x + 0.05 - EPS && rect.y >= room.y + 0.05 - EPS
      && rect.x + rect.w <= room.x + room.w - 0.05 + EPS && rect.y + rect.h <= room.y + room.h - 0.05 + EPS;
    // The item itself keeps clear of door swings, windows, other items and their clearances;
    // its own clearance (the space needed to use it) only has to stay clear of other items.
    const free = (rect, { avoidWindows = true } = {}) => inside(rect)
      && !doorZones.some((zone) => overlaps(rect, zone))
      && !(avoidWindows && windowZones.some((zone) => overlaps(rect, zone)))
      && !placed.some((item) => overlaps(rect, item) || (item.keepout && overlaps(rect, item.keepout)));
    const clearOf = (keepout) => !placed.some((item) => overlaps(keepout, item));

    const add = (type, rect, extra = {}) => {
      const item = { type, room: room.key, ...rect, ...extra };
      placed.push(item);
      furniture.push(item);
      return item;
    };

    // Tries walls, positions and sizes in order and keeps the first free spot.
    const tryPlace = (type, sides, sizes, offsets = ['centre', 'start', 'end'], options = {}) => {
      for (const [along, deep] of sizes) {
        for (const side of sides) {
          if (!options.allowFacade && facade[side]) continue;
          for (const offset of offsets) {
            const rect = rectFor(side, along, deep, offset);
            if (!rect) continue;
            const keepout = options.clearance ? clip(grow(rect, side, options.clearance), room) : null;
            if (free(rect, options) && (!keepout || clearOf(keepout))) return add(type, rect, keepout ? { keepout } : {});
          }
        }
      }
      return null;
    };

    const walls = ['left', 'right', 'bottom', 'top'];
    if (room.kind === 'bed') {
      const double = Math.min(room.w, room.h) >= 2.5 && room.area >= 9.5;
      const bed = tryPlace('bed', walls, double ? [[1.6, 2.0], [1.4, 2.0]] : [[0.9, 2.0]], ['centre', 'start', 'end'], { clearance: 0.45 });
      if (bed) {
        for (const offset of [-0.5, bed.side === 'left' || bed.side === 'right' ? bed.h + 0.05 : bed.w + 0.05]) {
          const along = bed.side === 'left' || bed.side === 'right' ? bed.y - room.y + offset : bed.x - room.x + offset;
          const stand = rectFor(bed.side, 0.45, 0.4, along);
          if (stand && free(stand)) add('nightstand', stand);
        }
      }
      tryPlace('wardrobe', walls, [[2.0, 0.6], [1.6, 0.6], [1.2, 0.6]], ['start', 'end', 'centre']);
    }

    if (room.kind === 'living') {
      const counter = tryPlace('kitchen', ['bottom', 'right', 'left'], [[3.6, 0.62], [3.0, 0.62], [2.4, 0.62], [1.8, 0.62]], ['start', 'end', 'centre'], { clearance: 0.95 });
      const small = room.area < 21;
      tryPlace('sofa', ['left', 'right', 'bottom'], small ? [[1.8, 0.85]] : [[2.2, 0.9], [1.9, 0.9]], ['centre', 'end', 'start'], { clearance: 0.9 });
      const sofa = placed.find((item) => item.type === 'sofa');
      if (sofa) {
        const table = inFront(sofa, 0.45, sofa.side === 'left' || sofa.side === 'right' ? [0.55, 1.0] : [1.0, 0.55]);
        if (table && inside(table) && !placed.some((item) => item !== sofa && overlaps(table, item))) add('coffee', table);
      }
      if (counter) {
        const size = small ? [0.75, 0.75] : [1.4, 0.85];
        const table = inFront(counter, 1.15, counter.side === 'left' || counter.side === 'right' ? [size[1], size[0]] : size);
        const chairs = table && clip(grow(table, 'all', 0.4), room);
        if (table && inside(chairs) && clearOf(chairs) && !doorZones.some((zone) => overlaps(chairs, zone))) add('table', table, { chairs: small ? 2 : 4 });
      }
    }

    if (room.kind === 'bath') {
      const long = Math.max(room.w, room.h);
      const short = Math.min(room.w, room.h);
      const tub = long >= 1.9 && short >= 1.55 && room.area >= 4.2
        && tryPlace('bathtub', walls, [[1.7, 0.75], [1.6, 0.72]], ['start', 'end'], { allowFacade: true, avoidWindows: false });
      if (!tub) tryPlace('shower', walls, [[0.9, 0.9], [0.8, 0.8]], ['start', 'end'], { allowFacade: true, avoidWindows: false });
      tryPlace('basin', walls, [[0.6, 0.46]], ['centre', 'start', 'end'], { allowFacade: true, clearance: 0.5 });
      tryPlace('toilet', walls, [[0.4, 0.62]], ['start', 'end', 'centre'], { allowFacade: true, clearance: 0.45 });
      if (room.area >= 5) tryPlace('washer', walls, [[0.6, 0.6]], ['start', 'end', 'centre'], { allowFacade: true });
    }

    if (room.kind === 'wc') {
      tryPlace('toilet', ['top', 'bottom', 'left', 'right'], [[0.4, 0.62]], ['centre'], { allowFacade: true });
      tryPlace('basin', walls, [[0.45, 0.32]], ['centre', 'start', 'end'], { allowFacade: true });
    }

    if (room.kind === 'hall' && room.key === 'przedpokoj') {
      tryPlace('wardrobe', walls, [[2.4, 0.6], [1.8, 0.6], [1.2, 0.6], [0.9, 0.5]], ['start', 'end', 'centre']);
    }

    if (room.kind === 'store') {
      const sides = room.w >= room.h ? ['top', 'bottom'] : ['left', 'right'];
      const length = (room.w >= room.h ? room.w : room.h) - 0.3;
      for (const side of sides) tryPlace('shelves', [side], [[cm(length), 0.45], [cm(length - 0.6), 0.45]], ['centre', 'start', 'end'], { allowFacade: true });
    }
  }
  return furniture.map(({ keepout, ...item }) => ({ ...item, x: cm(item.x), y: cm(item.y), w: cm(item.w), h: cm(item.h) }));
}

// The rectangle extended in front of an item (or on all sides) by the given distance.
function grow(rect, side, by) {
  if (side === 'all') return { x: rect.x - by, y: rect.y - by, w: rect.w + 2 * by, h: rect.h + 2 * by };
  if (side === 'top') return { ...rect, h: rect.h + by };
  if (side === 'bottom') return { ...rect, y: rect.y - by, h: rect.h + by };
  if (side === 'left') return { ...rect, w: rect.w + by };
  return { ...rect, x: rect.x - by, w: rect.w + by };
}

function clip(rect, room) {
  const x = Math.max(rect.x, room.x + 0.05);
  const y = Math.max(rect.y, room.y + 0.05);
  return { x, y, w: Math.min(rect.x + rect.w, room.x + room.w - 0.05) - x, h: Math.min(rect.y + rect.h, room.y + room.h - 0.05) - y };
}

// A rectangle of the given size centred in front of an item that stands against a wall.
function inFront(item, gap, [w, h]) {
  const cx = item.x + item.w / 2;
  const cy = item.y + item.h / 2;
  if (item.side === 'top') return { x: cx - w / 2, y: item.y + item.h + gap, w, h };
  if (item.side === 'bottom') return { x: cx - w / 2, y: item.y - gap - h, w, h };
  if (item.side === 'left') return { x: item.x + item.w + gap, y: cy - h / 2, w, h };
  return { x: item.x - gap - w, y: cy - h / 2, w, h };
}

// The full plan of one apartment in local coordinates.
export function buildPlan(type, { width, depth, corner = false }) {
  const layout = LAYOUTS[type];
  if (!layout) throw new Error(`Nieznany typ mieszkania: ${type}`);
  const rooms = slice(layout.tree, { x: 0, y: 0, w: width, h: depth }).map((room) => ({
    ...room,
    label: layout.labels?.[room.key] ?? ROOM_TYPES[room.key].label,
    kind: ROOM_TYPES[room.key].kind,
    area: cm(room.w * room.h),
  }));
  const byKey = Object.fromEntries(rooms.map((room) => [room.key, room]));
  const doors = layout.doors.map(([from, to, mode]) => {
    const edge = sharedEdge(byKey[from], byKey[to]);
    if (!edge) throw new Error(`${type}: ${from} i ${to} nie mają wspólnej ściany`);
    return placeDoor(byKey[from], byKey[to], edge, mode);
  });
  const entry = entryDoor(byKey[layout.entry], depth);
  const windows = facadeWindows(rooms, { corner });
  const furniture = furnish(rooms, [...doors, entry], windows, { width, depth, corner });
  return { type, width, depth, corner, rooms, doors: [...doors, entry], windows, furniture };
}

// Outdoor space in local coordinates: a balcony in front of the living room, a terrace beyond
// the side façade of a top-floor corner apartment, or a garden in front of a ground-floor one.
export function outdoorSpace(plan, kind, { gardenDepth = 4.5, terraceDepth = 3 } = {}) {
  if (kind === 'balkon') {
    const living = plan.rooms.find((room) => room.kind === 'living');
    const length = Math.min(Math.max(living.w - 0.4, 2.6), 5.0);
    const x = cm(living.x + (living.w - length) / 2);
    return { kind, x: Math.max(x, 0.15), y: -1.6, w: cm(length), h: 1.6, area: cm(length * 1.6) };
  }
  if (kind === 'taras') return { kind, x: -terraceDepth, y: 0, w: terraceDepth, h: plan.depth, area: cm(terraceDepth * plan.depth) };
  if (kind === 'ogródek') return { kind, x: 0, y: -gardenDepth, w: plan.width, h: gardenDepth, area: cm(gardenDepth * plan.width) };
  return null;
}

// Mirroring: maps a local rectangle or point into the apartment's place on the floor.
export function transformer({ x0 = 0, y0 = 0, width, depth, flipX = false, flipY = false }) {
  const side = (value) => {
    if (flipX && value === 'left') return 'right';
    if (flipX && value === 'right') return 'left';
    if (flipY && value === 'top') return 'bottom';
    if (flipY && value === 'bottom') return 'top';
    return value;
  };
  return {
    point: (x, y) => ({ x: cm(x0 + (flipX ? width - x : x)), y: cm(y0 + (flipY ? depth - y : y)) }),
    rect: (rect) => ({
      ...rect,
      x: cm(x0 + (flipX ? width - rect.x - rect.w : rect.x)),
      y: cm(y0 + (flipY ? depth - rect.y - rect.h : rect.y)),
      ...(rect.side ? { side: side(rect.side) } : {}),
    }),
    side,
  };
}

// Door geometry after mirroring: opening segment, hinge, leaf end and the swing direction.
export function doorShape(door, transform) {
  const along = (s) => (door.orient === 'h' ? [s, door.at] : [door.at, s]);
  const a = transform.point(...along(door.s0));
  const b = transform.point(...along(door.s1));
  const hinge = door.hinge === 's0' ? a : b;
  const latch = door.hinge === 's0' ? b : a;
  const width = Math.hypot(b.x - a.x, b.y - a.y);
  const normal = door.orient === 'h' ? [0, door.into] : [door.into, 0];
  const probe = transform.point(...(door.orient === 'h' ? [door.s0, door.at + normal[1]] : [door.at + normal[0], door.s0]));
  const origin = transform.point(...along(door.s0));
  const dir = { x: Math.sign(probe.x - origin.x), y: Math.sign(probe.y - origin.y) };
  const leaf = { x: cm(hinge.x + dir.x * width), y: cm(hinge.y + dir.y * width) };
  return { a, b, hinge, latch, leaf, width: cm(width), dir };
}
