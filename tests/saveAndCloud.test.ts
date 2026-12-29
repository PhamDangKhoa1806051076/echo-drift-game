import { describe, expect, it } from 'vitest';
import { mergeSaveWithCloud } from '../src/game/cloud';
import { createInitialMetaLevels } from '../src/game/meta';
import { parseSave } from '../src/game/storage';
import { makeCloudProfile } from './fixtures';

describe('parseSave & cloud merge integrity', () => {
  it('sanitizes invalid values and preserves legacy shard balance', () => {
    const save = parseSave({
      soulShards: 120,
      unlockedClasses: ['ranger', 'void', 'hacked_class'],
      metaLevels: { might: 99, vitality: -4 },
      brightness: 5,
      fpsLimit: 144,
    });
    expect(save.unlockedClasses).toContain('void');
    expect(save.unlockedClasses).not.toContain('hacked_class');
    expect(save.metaLevels.might).toBe(5);
    expect(save.metaLevels.vitality).toBe(0);
    expect(save.brightness).toBe(1.6);
    expect(save.fpsLimit).toBe(60);
    expect(save.soulShards).toBe(120);
    // void costs 240 + might lv5 (30+55+80+105+130 = 400) => spent 640 => earned 760
    expect(save.totalShardsEarned).toBe(120 + 240 + 400);
  });

  it('prevents shard duplication when spending on Device A before syncing Device B', () => {
    // Device A unlocked Void Stalker (240) out of 500 lifetime shards -> 260 left
    const deviceA = parseSave({
      soulShards: 260,
      totalShardsEarned: 500,
      unlockedClasses: ['ranger', 'duelist', 'warden', 'pyro', 'void'],
      metaLevels: createInitialMetaLevels(),
      updatedAt: 2000,
    });
    const cloudOld = makeCloudProfile({
      soul_shards: 500,
      settings: { brightness: 1.3 },
      updated_at: new Date(1000).toISOString(),
    });

    const merged = mergeSaveWithCloud(deviceA, cloudOld);
    expect(merged.unlockedClasses).toContain('void');
    expect(merged.soulShards).toBe(260);
    expect(merged.totalShardsEarned).toBe(500);
    expect(merged.brightness).toBe(1);
  });

  it('applies newer cloud settings & selected hero/map', () => {
    const local = parseSave({
      brightness: 1.0,
      selectedClass: 'ranger',
      selectedMap: 'ruins',
      updatedAt: 1000,
    });
    const newerCloud = makeCloudProfile({
      high_score: 5000,
      best_time: 240,
      wins: 1,
      total_runs: 5,
      soul_shards: 100,
      selected_class: 'duelist',
      selected_map: 'forge',
      cleared_maps: ['ruins'],
      settings: { brightness: 1.25, aimMode: 'mouse', fpsLimit: 30 },
      updated_at: new Date(5000).toISOString(),
    });

    const merged = mergeSaveWithCloud(local, newerCloud);
    expect(merged.brightness).toBe(1.25);
    expect(merged.aimMode).toBe('mouse');
    expect(merged.fpsLimit).toBe(30);
    expect(merged.selectedClass).toBe('duelist');
    expect(merged.selectedMap).toBe('forge');
  });
});
