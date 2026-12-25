import { ARENA_HEIGHT, ARENA_WIDTH, PLAYER_BASE } from './constants';
import { HERO_CLASS_MAP, applyMetaUpgrades } from './meta';
import type {
  CourtyardPillar,
  DungeonMapDefinition,
  Player,
  SaveData,
} from './types';

export function calcXpToNext(level: number): number {
  return 45 + (level - 1) * 30 + Math.floor(Math.pow(level - 1, 1.45) * 10);
}

/** Factory for a fresh Player instance configured with class & meta bonuses. */
export function createInitialPlayer(
  save: SaveData,
  map: DungeonMapDefinition
): Player {
  const classId = save.selectedClass;
  const hero = HERO_CLASS_MAP[classId];
  const p: Player = {
    classId,
    attack: hero.attack,
    x: ARENA_WIDTH / 2,
    y: ARENA_HEIGHT / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER_BASE.radius,
    hp: PLAYER_BASE.maxHp,
    maxHp: PLAYER_BASE.maxHp,
    speed: PLAYER_BASE.speed,
    damage: PLAYER_BASE.damage,
    fireRate: PLAYER_BASE.fireRate,
    fireTimer: 0.15,
    projectileSpeed: PLAYER_BASE.projectileSpeed,
    projectileCount: PLAYER_BASE.projectileCount,
    pierce: PLAYER_BASE.pierce,
    critChance: PLAYER_BASE.critChance,
    critMultiplier: PLAYER_BASE.critMultiplier,
    splashRadius: 0,
    slowOnHit: 0,
    burnOnHit: 0,
    echoNovaOnDetonate: false,
    magnetRange: PLAYER_BASE.magnetRange,
    xpMultiplier: 1,
    xp: 0,
    xpToNext: calcXpToNext(1),
    level: 1,
    invulnTimer: 0,
    hitFlash: 0,
    attackComboStep: 0,
    bowCharge: 0,
    lastBowCharge: 0,
    shieldBlocks: 0,
    hammerCharged: false,
    dashTrailTimer: 0,
    dashHitIds: new Set<number>(),
    armor: 0,
    shieldHp: 0,
    maxShieldHp: 0,
    shieldRegenDelay: 0,
    thorns: 0,
    lifesteal: 0,
    dashDistanceMult: 1,
    dashInvulnBonus: 0,
    ambushTimer: 0,
    ambushCritBonus: 0,
    executeThreshold: 0,
    casterEchoZone: 0,
    elementalDmgMult: 1,
    bowDrawSpeed: 1,
    bowMaxChargeBonus: 0.75,
    bowChargeExplode: false,
    meleeRangeMult: 1,
    duelistWhirlMult: 1.45,
    duelistDashRefund: 0.06,
    duelistDashDamageMult: 1.15,
    duelistDoubleWhirl: false,
    wardenSlamRadiusMult: 1,
    wardenKnockbackMult: 1,
    wardenShieldArcCos: 0.42,
    wardenReflectMult: 1.15,
    wardenBlocksNeeded: 3,
    wardenAftershock: 0,
    wardenAegisHeal: false,
    pyroPoolRadiusMult: 1,
    pyroPoolDurationBonus: 0,
    pyroBurnDamageMult: 1,
    pyroSpreadRadiusMult: 1,
    pyroCataclysm: false,
    frostMaxFlasksBonus: 0,
    frostFlaskRadiusMult: 1,
    frostShatterBonus: 0.45,
    frostFreezeDuration: 1.8,
    frostPermafrost: false,
    voidMarkDamageMult: 1,
    voidMarkDuration: 5.0,
    voidSwapRadiusMult: 1,
    voidMarkRefund: 0.25,
    voidChainMark: false,
    skillTimer: 0,
    skillMaxCooldown: hero.skill.cooldown,
    castTimer: 0,
    stepTimer: 0,
    squashX: 1,
    squashY: 1,
    facingScale: 1,
    levelUpGlow: 0,
    dashTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    dashCooldown: 0,
    dashMaxCooldown: PLAYER_BASE.dashCooldown,
    dashCharges: PLAYER_BASE.dashMaxCharges,
    dashMaxCharges: PLAYER_BASE.dashMaxCharges,
    dashRechargeTimer: 0,
    echoDamageMultiplier: 1,
    echoRadiusMultiplier: 1,
    trail: [],
  };
  hero.apply(p);
  applyMetaUpgrades(p, save.metaLevels);
  p.xpMultiplier *= map.xpRewardMult;
  return p;
}

/** Shared circle-vs-pillar separation helper for players, enemies, and bosses. */
export function resolvePillarCollision(
  entity: { x: number; y: number; radius: number },
  pillars: CourtyardPillar[]
): void {
  for (const pillar of pillars) {
    const dx = entity.x - pillar.x;
    const dy = entity.y - pillar.y;
    const minDist = entity.radius + pillar.radius;
    const dSq = dx * dx + dy * dy;
    if (dSq < minDist * minDist) {
      const d = Math.sqrt(dSq) || 0.001;
      const push = minDist - d;
      entity.x += (dx / d) * push;
      entity.y += (dy / d) * push;
    }
  }
}

export function clampToArena(
  entity: { x: number; y: number; radius: number },
  pad = 16
): void {
  entity.x = Math.max(
    entity.radius + pad,
    Math.min(ARENA_WIDTH - entity.radius - pad, entity.x)
  );
  entity.y = Math.max(
    entity.radius + pad,
    Math.min(ARENA_HEIGHT - entity.radius - pad, entity.y)
  );
}

/** Roll crit (including post-dash Ambush guaranteed crits). */
export function rollPlayerDamage(
  player: Player,
  baseDamage: number,
  isEcho: boolean,
  forceCrit = false
): { damage: number; isCrit: boolean } {
  const isAmbush = !isEcho && player.ambushTimer > 0 && player.ambushCritBonus > 0;
  const isCrit = forceCrit || isAmbush || Math.random() < player.critChance;
  const mult = player.critMultiplier + (isAmbush ? player.ambushCritBonus : 0);
  return {
    damage: isCrit ? Math.round(baseDamage * mult) : baseDamage,
    isCrit,
  };
}
