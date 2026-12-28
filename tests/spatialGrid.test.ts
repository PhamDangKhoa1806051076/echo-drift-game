import { describe, expect, it } from 'vitest';
import { createSeededRng, formatSeedLabel, getDailySeed } from '../src/game/rng';
import { SpatialGrid } from '../src/game/spatialGrid';

describe('SpatialGrid & deterministic RNG', () => {
  it('returns only entities in nearby cells', () => {
    const grid = new SpatialGrid<{ id: number; x: number; y: number }>(1000, 1000, 100);
    const items = [
      { id: 1, x: 120, y: 120 },
      { id: 2, x: 145, y: 130 },
      { id: 3, x: 890, y: 880 },
    ];
    grid.rebuild(items);

    const found: number[] = [];
    grid.forEachNearby(125, 125, 60, (item) => found.push(item.id));
    expect(found.sort()).toEqual([1, 2]);
  });

  it('produces identical sequences for the same seed', () => {
    const a = createSeededRng(20261229);
    const b = createSeededRng(20261229);
    expect([a(), a(), a(), a()]).toEqual([b(), b(), b(), b()]);
  });

  it('formats daily UTC seeds consistently', () => {
    const seed = getDailySeed(new Date('2026-12-29T05:00:00Z'));
    expect(seed).toBe(20261229);
    expect(formatSeedLabel(seed)).toBe('2026-12-29');
  });
});
