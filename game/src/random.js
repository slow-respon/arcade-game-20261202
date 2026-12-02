// Seeded random numbers (mulberry32) so a screenshot or a replay can be rebuilt
// exactly from one seed, and small helpers the game uses everywhere.
/** A fast seeded PRNG returning numbers in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [low, high). */
export function range(rng, low, high) {
  return low + rng() * (high - low);
}

/** A random integer in [low, high]. */
export function int(rng, low, high) {
  return Math.floor(range(rng, low, high + 1));
}

/** One random element of an array. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** True with probability p (0..1). */
export function chance(rng, p) {
  return rng() < p;
}
