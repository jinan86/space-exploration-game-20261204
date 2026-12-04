// rng.js — deterministic pseudo-random numbers for Vela Drift.
// Every random draw in the game comes from a seeded generator, so the same
// seed always builds the same star system and the same asteroid field.
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

export function randomPick(random, items) {
  return items[Math.floor(random() * items.length)];
}
