import { describe, expect, it } from 'vitest';
import { ARENA_HEIGHT, ARENA_WIDTH, DUNGEON_MAP_BY_ID } from '../src/game/constants';
import {
  calcXpToNext,
  clampToArena,
  createInitialPlayer,
  resolvePillarCollision,
  rollPlayerDamage,
} from '../src/game/playerFactory';
import { parseSave } from '../src/game/storage';

describe('playerFactory math & physics helpers', () => {
  it('increases XP thresholds strictly monotonically', () => {
    for (let lv = 1; lv < 20; lv++) {
      expect(calcXpToNext(lv + 1)).toBeGreaterThan(calcXpToNext(lv));
    }
  });

  it('guarantees critical hits during post-dash Ambush window', () => {
    const p = createInitialPlayer(parseSave({ selectedClass: 'duelist' }), DUNGEON_MAP_BY_ID.ruins);
    p.critChance = 0;
    p.ambushCritBonus = 0.5;
    p.ambushTimer = 1.0;

    const hit = rollPlayerDamage(p, 100, false);
    expect(hit.isCrit).toBe(true);
    expect(hit.damage).toBe(Math.round(100 * (p.critMultiplier + 0.5)));
  });

  it('clamps entities safely inside arena walls', () => {
    const e = { x: -50, y: ARENA_HEIGHT + 200, radius: 17 };
    clampToArena(e);
    expect(e.x).toBe(33);
    expect(e.y).toBe(ARENA_HEIGHT - 33);
    expect(e.x).toBeLessThan(ARENA_WIDTH);
  });

  it('separates entity out of pillar collider', () => {
    const pillar = { x: 500, y: 500, radius: 34, scale: 1, flip: false };
    const e = { x: 510, y: 500, radius: 17 };
    resolvePillarCollision(e, [pillar]);
    expect(Math.hypot(e.x - pillar.x, e.y - pillar.y)).toBeCloseTo(51, 3);
  });
});
