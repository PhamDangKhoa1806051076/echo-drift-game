import { describe, expect, it } from 'vitest';
import {
  UPGRADES,
  createInitialUpgradeLevels,
  rollUpgradeChoices,
} from '../src/game/upgrades';

describe('upgrades deck filtering & evolutions', () => {
  it('never deals ranged bow cards to melee heroes', () => {
    const levels = createInitialUpgradeLevels();
    const meleeForbidden = new Set(['rangerVolley', 'rangerPierce', 'rangerDraw', 'evoRangerStorm']);
    for (let i = 0; i < 40; i++) {
      const duelist = rollUpgradeChoices(levels, 'duelist', 3);
      const warden = rollUpgradeChoices(levels, 'warden', 3);
      for (const card of [...duelist, ...warden]) {
        expect(meleeForbidden.has(card.id)).toBe(false);
      }
    }
  });

  it('excludes legacy upgrade IDs from active UPGRADES pool', () => {
    const ids = new Set<string>(UPGRADES.map((u) => u.id));
    expect(ids.has('multiShot')).toBe(false);
    expect(ids.has('pierce')).toBe(false);
    expect(ids.has('splashFire')).toBe(false);
    expect(ids.has('evoSoulPiercer')).toBe(false);
  });

  it('unlocks class evolution when prerequisite levels are reached', () => {
    const levels = createInitialUpgradeLevels();
    levels.duelistReach = 2;
    levels.duelistFlow = 2;
    let sawEvo = false;
    for (let i = 0; i < 30; i++) {
      const picks = rollUpgradeChoices(levels, 'duelist', 3);
      if (picks.some((c) => c.id === 'evoDuelistTempest')) {
        sawEvo = true;
        break;
      }
    }
    expect(sawEvo).toBe(true);
  });

  it('attaches explicit archetype tags instead of guessing from array length', () => {
    const levels = createInitialUpgradeLevels();
    levels.meleeArmor = 0;
    const foundTags = new Set<string>();
    for (let i = 0; i < 50; i++) {
      for (const c of rollUpgradeChoices(levels, 'warden', 3)) {
        if (c.classTag) foundTags.add(c.classTag);
      }
    }
    expect(foundTags.has('Cận chiến')).toBe(true);
    expect(foundTags.has('Gilded Warden')).toBe(true);
  });
});
