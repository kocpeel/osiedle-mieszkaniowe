// Deterministic pseudo-random numbers. The same seed and key always give the same value,
// so the generated offer looks the same on every visit, in the build and in the tests.
export const SEED = 'kwartal-lniany-4';

// FNV-1a hash of a string, as an unsigned 32-bit number.
export function hash(text) {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

// Mulberry32: a small, fast generator with a good spread for this purpose.
export function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One number in [0, 1) for a key such as "A-3-07:status". Keys make values independent of order,
// so adding a unit or a field does not reshuffle the rest of the offer.
export function random(key, seed = SEED) {
  return generator(hash(`${seed}|${key}`))();
}
