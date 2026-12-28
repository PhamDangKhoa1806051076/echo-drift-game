/**
 * Fast deterministic PRNG (Mulberry32) used for Daily Seed Challenges and
 * reproducible balance simulations without touching global `Math.random`.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer seed for today's UTC date (`YYYYMMDD`), shared by every player. */
export function getDailySeed(date = new Date()): number {
  return (
    date.getUTCFullYear() * 10000 +
    (date.getUTCMonth() + 1) * 100 +
    date.getUTCDate()
  );
}

export function formatSeedLabel(seed: number): string {
  const s = String(seed);
  if (s.length !== 8) return `#${s}`;
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}
