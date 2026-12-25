/**
 * Deterministic seeded PRNG (mulberry32) for reproducible curriculum generators.
 */
export function hashSeed(input) {
  const str = String(input);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeSkillRng(skillId, tier, counter) {
  const seedKey = `${skillId}:t${tier}:c${counter}`;
  const seed = hashSeed(seedKey);
  const rand = mulberry32(seed);
  return {
    seed,
    seedKey,
    next: rand,
    int(min, max) {
      return Math.floor(rand() * (max - min + 1)) + min;
    },
    pick(list) {
      return list[Math.floor(rand() * list.length)];
    }
  };
}
