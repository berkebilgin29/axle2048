/**
 * Deterministic mulberry32 PRNG.
 * Caller stores and restores `state` (uint32) inside undo snapshots so RNG never rerolls.
 */
export function normalizeSeed(seed: number): number {
  return seed >>> 0;
}

export function nextRandom(state: number): { value: number; nextState: number } {
  const nextState = (state + 0x6d2b79f5) >>> 0;
  let t = nextState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}
