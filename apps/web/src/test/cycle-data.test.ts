import { describe, expect, it } from 'vitest';
import {
  getCycleDetail,
  isCheckpointUnlocked,
  progressPercent,
} from '@/lib/cycle-data';

const cycle = getCycleDetail('sci-fi-after-dark', 'duna');
const [cp1, cp2, cp3] = cycle.checkpoints;

describe('cycle checkpoints', () => {
  it('at chapter 8 only Cap. 1–10 is unlocked', () => {
    expect([cp1, cp2, cp3].map((c) => isCheckpointUnlocked(c!, 8))).toEqual([
      true,
      false,
      false,
    ]);
  });
  it('chapter 11 unlocks Cap. 11–20 and 21 unlocks the end', () => {
    expect(isCheckpointUnlocked(cp2!, 11)).toBe(true);
    expect(isCheckpointUnlocked(cp3!, 20)).toBe(false);
    expect(isCheckpointUnlocked(cp3!, 21)).toBe(true);
  });
  it('8 of 25 chapters is 32%', () => {
    expect(progressPercent(8, 25)).toBe(32);
  });
});
