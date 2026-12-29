import type { CloudProfileRow } from '../src/game/cloud';
import { DUNGEON_MAP_BY_ID } from '../src/game/constants';
import { createInitialMetaLevels } from '../src/game/meta';
import { createInitialPlayer } from '../src/game/playerFactory';
import { parseSave } from '../src/game/storage';
import type { Enemy, HeroClassId, Player } from '../src/game/types';

export const noop = (): void => {};

export function makePlayer(selectedClass: HeroClassId = 'warden'): Player {
  return createInitialPlayer(
    parseSave({ selectedClass, selectedMap: 'ruins' }),
    DUNGEON_MAP_BY_ID.ruins
  );
}

export function makeEnemy(x: number, y: number): Enemy {
  return {
    id: 99,
    kind: 'chaser',
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: 16,
    hp: 100,
    maxHp: 100,
    speed: 90,
    damage: 10,
    xpValue: 10,
    scoreValue: 10,
    hitFlash: 0,
    slowTimer: 0,
    chillStacks: 0,
    freezeTimer: 0,
    burnTimer: 0,
    burnTickTimer: 0.4,
    voidMarkTimer: 0,
    attackTimer: 1,
    telegraphTimer: 0,
    dashTimer: 0,
    dashDirX: 0,
    dashDirY: 0,
    phase: 0,
    spawnAge: 0,
    castTimer: 0,
    stepTimer: 0,
    hitDirX: 0,
    hitDirY: 0,
    squashX: 1,
    squashY: 1,
    facingScale: 1,
  };
}

export function makeCloudProfile(
  overrides: Partial<CloudProfileRow> = {}
): CloudProfileRow {
  return {
    id: 'user-1',
    display_name: 'Khoa',
    high_score: 1000,
    best_time: 120,
    wins: 0,
    total_runs: 3,
    soul_shards: 0,
    selected_class: 'ranger',
    unlocked_classes: ['ranger', 'duelist', 'warden', 'pyro'],
    selected_map: 'ruins',
    cleared_maps: [],
    meta_levels: createInitialMetaLevels(),
    settings: {},
    updated_at: new Date(1000).toISOString(),
    ...overrides,
  };
}
