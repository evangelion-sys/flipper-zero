import { SeededPrng } from '@/core/simulation/types';

/**
 * Deterministic 32-bit Mulberry32 PRNG for repeatable educational hardware
 * simulations and replayable synthetic telemetry.
 */
export function createSeededPrng(seed = 1337): SeededPrng {
  const normalizedInitial = Math.trunc(seed) >>> 0;
  let state = normalizedInitial;

  const nextUint32 = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };

  const next = (): number => {
    return nextUint32() / 4294967296;
  };

  const nextInt = (minInclusive: number, maxInclusive: number): number => {
    const min = Math.ceil(minInclusive);
    const max = Math.floor(maxInclusive);
    if (max < min) {
      throw new RangeError(`Invalid integer range [${minInclusive}, ${maxInclusive}]`);
    }
    return Math.floor(next() * (max - min + 1)) + min;
  };

  const nextFloat = (minInclusive: number, maxExclusive: number): number => {
    if (maxExclusive <= minInclusive) {
      throw new RangeError(`Invalid float range [${minInclusive}, ${maxExclusive})`);
    }
    return minInclusive + next() * (maxExclusive - minInclusive);
  };

  const pick = <T,>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new RangeError('Cannot pick an element from an empty array.');
    }
    return items[nextInt(0, items.length - 1)];
  };

  const nextBytes = (length: number): number[] => {
    const safeLength = Math.max(0, Math.floor(length));
    const bytes: number[] = [];
    for (let i = 0; i < safeLength; i += 1) {
      bytes.push(nextInt(0, 255));
    }
    return bytes;
  };

  const reset = (newSeed?: number): void => {
    state = (newSeed !== undefined ? Math.trunc(newSeed) : normalizedInitial) >>> 0;
  };

  return {
    initialSeed: normalizedInitial,
    next,
    nextInt,
    nextFloat,
    pick,
    nextBytes,
    reset,
  };
}
