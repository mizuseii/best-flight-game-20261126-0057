// Deterministic random numbers for SKYFERRY: one seeded generator so the
// terrain, clouds and screenshot scenes replay exactly the same every run.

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

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Smooth 1-D value noise for the terrain's small bumps.
export function makeNoise1D(seed, step = 220) {
  const rng = mulberry32(seed);
  const knots = new Map();
  function knot(i) {
    if (!knots.has(i)) knots.set(i, rng() * 2 - 1);
    return knots.get(i);
  }
  return function noise(x) {
    const t = x / step;
    const i = Math.floor(t);
    const f = t - i;
    const s = f * f * (3 - 2 * f);
    return knot(i) * (1 - s) + knot(i + 1) * s;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
