import { describe, expect, it, vi } from 'vitest';
import { BiomeHazardSystem } from '../src/game/biomeHazards';
import { DUNGEON_MAP_BY_ID, MAX_XP_ORBS } from '../src/game/constants';
import { LootSystem } from '../src/game/lootSystem';
import { createInitialPlayer } from '../src/game/playerFactory';
import { RELIC_MAP, createDefaultRunModifiers, rollRelicChoices } from '../src/game/relics';
import { createSeededRng } from '../src/game/rng';
import { parseSave } from '../src/game/storage';
import type { Enemy } from '../src/game/types';
import { createInitialUpgradeLevels, rollUpgradeChoices } from '../src/game/upgrades';

function makePlayer() {
  return createInitialPlayer(
    parseSave({ selectedClass: 'warden', selectedMap: 'ruins' }),
    DUNGEON_MAP_BY_ID.ruins
  );
}

function makeEnemy(x: number, y: number): Enemy {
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

describe('Relics & Curses', () => {
  it('rolls deterministically with seeded RNG and excludes owned relics', () => {
    const a = rollRelicChoices([], createSeededRng(20261229), 3);
    const b = rollRelicChoices([], createSeededRng(20261229), 3);
    expect(a.map((r) => r.id)).toEqual(b.map((r) => r.id));
    expect(new Set(a.map((r) => r.id)).size).toBe(3);

    const owned = a.map((r) => r.id);
    const next = rollRelicChoices(owned, createSeededRng(42), 3);
    expect(next.every((r) => !owned.includes(r.id))).toBe(true);
    expect(next).toHaveLength(3);
  });

  it('applies upside and curse trade-offs cleanly', () => {
    const player = makePlayer();
    const mods = createDefaultRunModifiers();
    const startDmg = player.damage;
    const startMaxHp = player.maxHp;

    RELIC_MAP.bloodChalice.apply(player, mods);
    expect(player.damage).toBeGreaterThan(startDmg);
    expect(player.maxHp).toBeLessThan(startMaxHp);

    RELIC_MAP.crackedClock.apply(player, mods);
    expect(mods.enemySpeedMult).toBeGreaterThan(1);

    RELIC_MAP.avariceBadge.apply(player, mods);
    expect(mods.shardMult).toBeGreaterThan(1);
    expect(mods.enemyHpMult).toBeGreaterThan(1);

    RELIC_MAP.stoneAegis.apply(player, mods);
    expect(mods.shieldRegenExtraDelay).toBe(3);
  });
});

describe('Deterministic upgrade drafting', () => {
  it('produces identical upgrade offers for the same daily seed', () => {
    const levels = createInitialUpgradeLevels();
    const first = rollUpgradeChoices(levels, 'ranger', 3, createSeededRng(20261229));
    const second = rollUpgradeChoices(levels, 'ranger', 3, createSeededRng(20261229));
    expect(first.map((c) => c.id)).toEqual(second.map((c) => c.id));
  });
});

describe('BiomeHazardSystem', () => {
  it('keeps Ashen Ruins clear and populates Crypt/Forge biome hazards', () => {
    const player = makePlayer();
    const enemies: Enemy[] = [];
    let nextId = 1;
    const dmgEnemy = vi.fn(() => false);
    const dmgPlayer = vi.fn();

    const sys = new BiomeHazardSystem({
      nextId: () => nextId++,
      getPlayer: () => player,
      getEnemies: () => enemies,
      damageEnemy: dmgEnemy,
      damagePlayer: dmgPlayer,
      spawnShockwave: () => {},
      spawnBurst: () => {},
    });

    sys.populate(DUNGEON_MAP_BY_ID.ruins, DUNGEON_MAP_BY_ID.ruins.pillars, createSeededRng(1));
    expect(sys.items).toHaveLength(0);

    // Frost Crypt ice patches
    sys.populate(DUNGEON_MAP_BY_ID.crypt, DUNGEON_MAP_BY_ID.crypt.pillars, createSeededRng(2));
    expect(sys.items).toHaveLength(4);
    expect(sys.items.every((h) => h.kind === 'icePatch')).toBe(true);

    const patch = sys.items[0];
    player.x = patch.x;
    player.y = patch.y;
    expect(sys.getPlayerSpeedFactor(player)).toBeGreaterThan(1);

    const enemy = makeEnemy(patch.x, patch.y);
    enemies.push(enemy);
    sys.update(0.3);
    expect(enemy.slowTimer).toBeGreaterThan(0);

    // Sunken Forge flame vents
    sys.populate(DUNGEON_MAP_BY_ID.forge, DUNGEON_MAP_BY_ID.forge.pillars, createSeededRng(3));
    expect(sys.items).toHaveLength(4);
    expect(sys.items.every((h) => h.kind === 'flameVent')).toBe(true);

    const vent = sys.items[0];
    vent.timer = vent.cycle - 0.5;
    vent.tickTimer = 0;
    enemy.x = vent.x;
    enemy.y = vent.y;
    player.x = vent.x;
    player.y = vent.y;
    sys.update(0.1);
    expect(vent.active).toBe(true);
    expect(dmgEnemy).toHaveBeenCalled();
    expect(dmgPlayer).toHaveBeenCalled();
  });
});

describe('LootSystem', () => {
  it('merges overflow XP orbs when reaching MAX_XP_ORBS without losing XP', () => {
    const player = makePlayer();
    let nextId = 1;
    const loot = new LootSystem({
      nextId: () => nextId++,
      getPlayer: () => player,
      canLevelUp: () => false,
      onScore: () => {},
      onBonusShards: () => {},
      onLevelUp: () => {},
      spawnShockwave: () => {},
      spawnFloatingText: () => {},
      playXp: () => {},
      playPickup: () => {},
    });

    for (let i = 0; i < MAX_XP_ORBS + 20; i++) {
      loot.spawnXpOrb(100, 100, 0, 0, 5);
    }

    expect(loot.xpOrbs).toHaveLength(MAX_XP_ORBS);
    const totalXp = loot.xpOrbs.reduce((sum, orb) => sum + orb.value, 0);
    expect(totalXp).toBe((MAX_XP_ORBS + 20) * 5);
  });
});
