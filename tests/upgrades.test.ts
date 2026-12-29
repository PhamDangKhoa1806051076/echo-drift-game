import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../src/game/rng';
import {
  UPGRADES,
  createInitialUpgradeLevels,
  rollUpgradeChoices,
} from '../src/game/upgrades';

describe('upgrades deck filtering & evolutions', () => {
  it('never deals ranged bow cards to melee heroes', () => {
    const levels = createInitialUpgradeLevels();
    const rng = createSeededRng(101);
    const meleeForbidden = new Set([
      'rangerVolley',
      'rangerPierce',
      'rangerDraw',
      'evoRangerStorm',
    ]);

    for (let i = 0; i < 40; i++) {
      const picks = [
        ...rollUpgradeChoices(levels, 'duelist', 3, rng),
        ...rollUpgradeChoices(levels, 'warden', 3, rng),
      ];
      expect(picks.every((card) => !meleeForbidden.has(card.id))).toBe(true);
    }
  });

  it('excludes legacy upgrade IDs from active UPGRADES pool', () => {
    const ids = new Set<string>(UPGRADES.map((u) => u.id));
    for (const legacyId of ['multiShot', 'pierce', 'splashFire', 'evoSoulPiercer']) {
      expect(ids.has(legacyId)).toBe(false);
    }
  });

  it('unlocks class evolution when prerequisite levels are reached', () => {
    const levels = createInitialUpgradeLevels();
    levels.duelistReach = 2;
    levels.duelistFlow = 2;
    const rng = createSeededRng(202);

    let sawEvo = false;
    for (let i = 0; i < 30 && !sawEvo; i++) {
      sawEvo = rollUpgradeChoices(levels, 'duelist', 3, rng).some(
        (c) => c.id === 'evoDuelistTempest'
      );
    }
    expect(sawEvo).toBe(true);
  });

  it('attaches explicit archetype tags instead of guessing from array length', () => {
    const levels = createInitialUpgradeLevels();
    const rng = createSeededRng(303);
    const foundTags = new Set<string>();

    for (let i = 0; i < 50; i++) {
      for (const c of rollUpgradeChoices(levels, 'warden', 3, rng)) {
        if (c.classTag) foundTags.add(c.classTag);
      }
    }
    expect(foundTags.has('Cận chiến')).toBe(true);
    expect(foundTags.has('Gilded Warden')).toBe(true);
  });
});
