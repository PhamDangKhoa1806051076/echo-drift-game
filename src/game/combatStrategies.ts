import { ARENA_HEIGHT, ARENA_WIDTH, COLORS } from './constants';
import { HERO_CLASS_MAP } from './meta';
import { rollPlayerDamage } from './playerFactory';
import type { AttackFlare, Enemy, HeroAttackKind, Player, Projectile } from './types';

export interface ProjectileExtras {
  speedMult?: number;
  radius?: number;
  life?: number;
  color?: string;
  spawnFirePool?: boolean;
  bowCharge?: number;
  appliesVoidMark?: boolean;
  armorPiercing?: boolean;
}

/** Narrow interface injected into every HeroCombatStrategy (DIP). */
export interface HeroCombatContext {
  player: Player;
  enemies: Enemy[];
  spawnProjectile: (
    originX: number,
    originY: number,
    angle: number,
    damage: number,
    isEcho: boolean,
    pierceLeft: number,
    extra?: ProjectileExtras
  ) => void;
  spawnFirePool: (
    x: number,
    y: number,
    radius: number,
    damage: number,
    duration: number
  ) => void;
  spawnFrostFlask: (x: number, y: number, damage: number, maxFlasks: number) => void;
  detonateVoidMark: (enemy: Enemy) => void;
  queueEnemyHit: (
    enemy: Enemy,
    damage: number,
    color: string,
    armorPiercing: boolean,
    burnDuration?: number
  ) => void;
  damageEnemy: (
    enemy: Enemy,
    amount: number,
    fromEcho: boolean,
    isCrit: boolean,
    customColor?: string,
    armorPiercing?: boolean
  ) => boolean;
  damageCratesInRadius: (x: number, y: number, radius: number, damage: number) => void;
  clearEnemyBullets: (x: number, y: number, radius: number) => void;
  spawnShockwave: (
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    lineWidth: number
  ) => void;
  spawnBurst: (x: number, y: number, color: string, count: number, speed: number) => void;
  spawnDust: (x: number, y: number, count: number, color: string) => void;
  spawnFlare: (
    x: number,
    y: number,
    angle: number,
    radius: number,
    color: string,
    kind: AttackFlare['kind']
  ) => void;
  spawnFloatingText: (
    x: number,
    y: number,
    text: string,
    color: string,
    size: number
  ) => void;
  addShake: (amount: number) => void;
  playShoot: (isEcho: boolean) => void;
  playDash: () => void;
  playHit: (killed: boolean) => void;
  playPickup: () => void;
  playEchoBlast: () => void;
  playOverdrive: () => void;
}

/**
 * Strategy interface (OCP): add a new hero weapon by registering a strategy here.
 * Optional lifecycle hooks replace scattered `if (p.attack === ...)` checks in GameEngine.
 */
export interface HeroCombatStrategy {
  performAttack: (
    ctx: HeroCombatContext,
    originX: number,
    originY: number,
    baseAngle: number,
    damage: number,
    isEcho: boolean,
    echoBowCharge?: number
  ) => void;
  triggerSkill: (ctx: HeroCombatContext) => void;
  onDashTick?: (ctx: HeroCombatContext, dt: number) => void;
  onEchoBurst?: (ctx: HeroCombatContext, x: number, y: number, radius: number) => void;
  onEnemyKilled?: (ctx: HeroCombatContext, enemy: Enemy) => void;
  onEnemyBulletBlock?: (ctx: HeroCombatContext, proj: Projectile) => boolean;
}

const bowStrategy: HeroCombatStrategy = {
  performAttack(ctx, originX, originY, baseAngle, damage, isEcho, echoBowCharge = 0) {
    const p = ctx.player;
    const charge = isEcho ? echoBowCharge : p.bowCharge;
    if (!isEcho) p.lastBowCharge = charge;
    const chargedDmg = Math.round(damage * (1 + charge * p.bowMaxChargeBonus));
    const extraPierce = Math.floor(charge * 2);
    const count = p.projectileCount;
    const spreadStep = count === 1 ? 0 : 0.12;
    const startOffset = -((count - 1) * spreadStep) / 2;

    for (let i = 0; i < count; i++) {
      const a = baseAngle + startOffset + i * spreadStep;
      ctx.spawnProjectile(
        originX,
        originY,
        a,
        chargedDmg,
        isEcho,
        p.pierce + extraPierce,
        charge > 0.5
          ? {
              speedMult: 1 + charge * 0.25,
              radius: 5.5 + charge * 2.1,
              color: isEcho ? COLORS.echoBullet : '#f2d37a',
              bowCharge: charge,
              armorPiercing: charge > 0.85,
            }
          : undefined
      );
    }
    ctx.spawnFlare(
      originX + Math.cos(baseAngle) * 20,
      originY + Math.sin(baseAngle) * 20 - 10,
      baseAngle,
      isEcho ? 24 : 20 + charge * 10,
      charge > 0.5
        ? '#f5d47a'
        : isEcho
          ? COLORS.echoBullet
          : HERO_CLASS_MAP[p.classId].accent,
      'muzzle'
    );
    ctx.playShoot(isEcho);
  },

  triggerSkill(ctx) {
    const p = ctx.player;
    const accent = HERO_CLASS_MAP[p.classId].accent;
    for (let i = 0; i < 8; i++) {
      const a = p.angle + (Math.PI * 2 * i) / 8;
      ctx.spawnProjectile(p.x, p.y, a, Math.round(p.damage * 1.4), true, p.pierce + 1);
    }
    ctx.spawnShockwave(p.x, p.y, 140, accent, 3.5);
    ctx.playEchoBlast();
  },
};

const bladesStrategy: HeroCombatStrategy = {
  performAttack(ctx, originX, originY, baseAngle, damage, isEcho) {
    const p = ctx.player;
    const step = isEcho ? 2 : p.attackComboStep;
    if (!isEcho) p.attackComboStep = (p.attackComboStep + 1) % 3;
    const isWhirl = step === 2 || (p.duelistDoubleWhirl && step === 1);
    const range = (isWhirl ? 116 : 98) * p.meleeRangeMult;
    const hitDamage = Math.round(damage * (isWhirl ? p.duelistWhirlMult : 1.0));
    const arcCos = isWhirl ? -1 : -0.15;
    const color = isEcho ? COLORS.echoBullet : isWhirl ? '#f7b2a8' : '#e08074';

    ctx.spawnFlare(
      originX + Math.cos(baseAngle) * (isWhirl ? 0 : 20),
      originY + Math.sin(baseAngle) * (isWhirl ? 0 : 20),
      step === 1 ? baseAngle + 0.35 : baseAngle,
      range * 0.86,
      color,
      isWhirl ? 'slam' : 'slash'
    );
    if (isWhirl) {
      ctx.spawnShockwave(originX, originY, range * 0.95, color, 2.8);
      ctx.clearEnemyBullets(originX, originY, range * 0.92);
    }

    const fdx = Math.cos(baseAngle);
    const fdy = Math.sin(baseAngle);
    let hits = 0;
    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e) continue;
      const dx = e.x - originX;
      const dy = e.y - originY;
      const d = Math.hypot(dx, dy) || 1;
      if (d <= range + e.radius) {
        const dot = (dx * fdx + dy * fdy) / d;
        if (isWhirl || dot >= arcCos) {
          const rolled = rollPlayerDamage(p, hitDamage, isEcho);
          if (p.burnOnHit > 0) e.burnTimer = Math.max(e.burnTimer, p.burnOnHit);
          if (p.slowOnHit > 0) e.slowTimer = Math.max(e.slowTimer, p.slowOnHit);
          ctx.damageEnemy(e, rolled.damage, isEcho, rolled.isCrit, undefined, true);
          hits += 1;
          if (!isEcho) {
            const kb = e.kind === 'boss' || e.kind === 'miniboss' ? 14 : 65;
            e.vx += (dx / d) * kb;
            e.vy += (dy / d) * kb;
          }
        }
      }
    }
    if (hits > 0 && !isEcho) {
      p.dashRechargeTimer = Math.min(
        p.dashMaxCooldown,
        p.dashRechargeTimer + Math.min(0.35, hits * p.duelistDashRefund)
      );
    }
    ctx.damageCratesInRadius(originX, originY, range, hitDamage);
    ctx.playShoot(isEcho);
  },

  triggerSkill(ctx) {
    const p = ctx.player;
    const accent = HERO_CLASS_MAP[p.classId].accent;
    ctx.spawnFlare(
      p.x + Math.cos(p.angle) * 28,
      p.y + Math.sin(p.angle) * 28,
      p.angle,
      96,
      '#f0a69e',
      'slash'
    );
    ctx.spawnShockwave(p.x, p.y, 125, accent, 3);
    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= 155 + e.radius) {
        ctx.damageEnemy(e, Math.round(p.damage * 3.1), true, true, undefined, true);
      }
    }
    ctx.clearEnemyBullets(p.x, p.y, 150);
    ctx.playDash();
    ctx.addShake(7);
  },

  onDashTick(ctx) {
    const p = ctx.player;
    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e || p.dashHitIds.has(e.id)) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= p.radius + e.radius + 18) {
        p.dashHitIds.add(e.id);
        ctx.spawnFlare(e.x, e.y, p.angle, 44, '#f0a69e', 'slash');
        ctx.queueEnemyHit(
          e,
          Math.round(p.damage * p.duelistDashDamageMult),
          '#f0a69e',
          true
        );
        p.dashRechargeTimer = Math.min(
          p.dashMaxCooldown,
          p.dashRechargeTimer + p.duelistDashRefund + 0.02
        );
      }
    }
  },
};

const hammerStrategy: HeroCombatStrategy = {
  performAttack(ctx, originX, originY, baseAngle, damage, isEcho) {
    const p = ctx.player;
    const charged = !isEcho && p.hammerCharged;
    if (charged) {
      p.hammerCharged = false;
      p.shieldBlocks = 0;
    }
    const slamDist = charged ? 0 : 48;
    const sx = originX + Math.cos(baseAngle) * slamDist;
    const sy = originY + Math.sin(baseAngle) * slamDist;
    const radius = (charged ? 148 : 96) * p.wardenSlamRadiusMult + p.splashRadius * 0.4;
    const hitDamage = Math.round(damage * (charged ? 1.85 : 1.0));
    const color = charged ? '#ffe28a' : isEcho ? COLORS.echoBullet : '#e0b35a';

    ctx.spawnFlare(sx, sy + 6, baseAngle, radius * 0.9, color, 'stomp');
    ctx.spawnShockwave(sx, sy, radius, color, charged ? 5.5 : 3.2);
    if (p.wardenAftershock > 0 || charged) {
      ctx.spawnShockwave(sx, sy, radius * 1.28, '#fff0c2', 2.2);
    }
    ctx.spawnDust(sx, sy + 8, charged ? 12 : 6, '#c7b28a');
    if (!isEcho) ctx.addShake(charged ? 9.5 : 4.5);

    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e) continue;
      const dx = e.x - sx;
      const dy = e.y - sy;
      const d = Math.hypot(dx, dy) || 1;
      if (d <= radius + e.radius) {
        const rolled = rollPlayerDamage(p, hitDamage, isEcho, charged);
        const kb =
          (e.kind === 'boss' || e.kind === 'miniboss' ? 40 : charged ? 290 : 185) *
          p.wardenKnockbackMult;
        e.vx += (dx / d) * kb;
        e.vy += (dy / d) * kb;
        if (p.burnOnHit > 0) e.burnTimer = Math.max(e.burnTimer, p.burnOnHit);
        if (p.slowOnHit > 0) e.slowTimer = Math.max(e.slowTimer, p.slowOnHit);
        ctx.damageEnemy(
          e,
          rolled.damage,
          isEcho,
          rolled.isCrit,
          charged ? '#ffe28a' : undefined,
          true
        );
      } else if (p.wardenAftershock > 0 && d <= radius * 1.3 + e.radius) {
        ctx.damageEnemy(
          e,
          Math.round(hitDamage * p.wardenAftershock),
          isEcho,
          false,
          '#f0d08a',
          true
        );
      }
    }
    ctx.damageCratesInRadius(sx, sy, radius, hitDamage);
    if (charged) {
      ctx.clearEnemyBullets(sx, sy, radius * 1.05);
      ctx.spawnFloatingText(originX, originY - 38, 'BÙNG CHÙY!', '#ffe28a', 17);
      ctx.playEchoBlast();
    } else {
      ctx.playHit(true);
    }
  },

  triggerSkill(ctx) {
    const p = ctx.player;
    const accent = HERO_CLASS_MAP[p.classId].accent;
    p.invulnTimer = Math.max(p.invulnTimer, 1.8);
    ctx.spawnShockwave(p.x, p.y, 230, accent, 5.5);
    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d <= 230 + e.radius) {
        const force = e.kind === 'boss' || e.kind === 'miniboss' ? 80 : 340;
        e.vx += (dx / d) * force;
        e.vy += (dy / d) * force;
        ctx.damageEnemy(e, Math.round(p.damage * 1.8), true, false, undefined, true);
      }
    }
    ctx.clearEnemyBullets(p.x, p.y, 250);
    ctx.playOverdrive();
    ctx.addShake(10);
  },

  onEnemyBulletBlock(ctx, proj) {
    const p = ctx.player;
    if (p.dashTimer > 0) return false;
    const dx = proj.x - p.x;
    const dy = proj.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > p.radius + 32 + proj.radius || d <= 8) return false;
    const dot = (dx * Math.cos(p.angle) + dy * Math.sin(p.angle)) / d;
    if (dot < p.wardenShieldArcCos) return false;

    proj.fromEnemy = false;
    proj.vx = -proj.vx * 1.45;
    proj.vy = -proj.vy * 1.45;
    proj.damage = Math.max(24, Math.round(p.damage * p.wardenReflectMult));
    proj.color = '#ffe28a';
    proj.life = 1.6;
    proj.armorPiercing = true;
    proj.hitIds.clear();
    if (p.wardenAegisHeal) {
      p.hp = Math.min(p.maxHp, p.hp + 4);
    }
    ctx.spawnBurst(proj.x, proj.y, '#ffe28a', 7, 150);
    ctx.spawnShockwave(proj.x, proj.y, 40, '#e0b35a', 2.4);
    ctx.playPickup();
    if (!p.hammerCharged) {
      p.shieldBlocks += 1;
      if (p.shieldBlocks >= p.wardenBlocksNeeded) {
        p.hammerCharged = true;
        ctx.spawnFloatingText(p.x, p.y - 36, 'CHÙY ĐẦY LỰC!', '#ffe28a', 15);
        ctx.playOverdrive();
      } else {
        ctx.spawnFloatingText(
          p.x,
          p.y - 28,
          `CHẶN ${p.shieldBlocks}/${p.wardenBlocksNeeded}`,
          '#f0d08a',
          12
        );
      }
    }
    return true;
  },
};

const fireballStrategy: HeroCombatStrategy = {
  performAttack(ctx, originX, originY, baseAngle, damage, isEcho) {
    const p = ctx.player;
    const count = p.projectileCount;
    const spreadStep = count === 1 ? 0 : 0.2;
    const startOffset = -((count - 1) * spreadStep) / 2;
    for (let i = 0; i < count; i++) {
      const a = baseAngle + startOffset + i * spreadStep;
      ctx.spawnProjectile(originX, originY, a, damage, isEcho, 0, {
        speedMult: 0.72,
        radius: 8,
        life: 0.65,
        color: isEcho ? '#66c4b5' : '#e07a38',
        spawnFirePool: true,
      });
    }
    ctx.spawnFlare(
      originX + Math.cos(baseAngle) * 20,
      originY + Math.sin(baseAngle) * 20 - 10,
      baseAngle,
      26,
      '#ffaa55',
      'muzzle'
    );
    ctx.playShoot(isEcho);
  },

  triggerSkill(ctx) {
    const p = ctx.player;
    ctx.spawnShockwave(p.x, p.y, 210, '#e07a38', 6);
    ctx.spawnBurst(p.x, p.y, '#f5a962', 26, 290);
    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= 215 + e.radius) {
        e.burnTimer = Math.max(e.burnTimer, 3.8);
        ctx.damageEnemy(e, Math.round(p.damage * 2.4), true, false, undefined, true);
      }
    }
    ctx.playEchoBlast();
    ctx.addShake(10);
  },

  onDashTick(ctx, dt) {
    const p = ctx.player;
    p.dashTrailTimer -= dt;
    if (p.dashTrailTimer <= 0) {
      p.dashTrailTimer = 0.055;
      ctx.spawnFirePool(
        p.x,
        p.y + 8,
        44,
        Math.max(8, Math.round(p.damage * 0.44)),
        2.2
      );
    }
  },

  onEchoBurst(ctx, x, y, radius) {
    const p = ctx.player;
    if (p.casterEchoZone <= 0) return;
    ctx.spawnFirePool(
      x,
      y,
      Math.max(66, radius * 0.68),
      Math.round(p.damage * 0.52 * p.elementalDmgMult),
      3.4 + p.casterEchoZone * 0.8
    );
  },

  onEnemyKilled(ctx, e) {
    const p = ctx.player;
    if (e.burnTimer <= 0) return;
    const spreadR = 92 * p.pyroSpreadRadiusMult;
    ctx.spawnShockwave(e.x, e.y, spreadR, '#ff9a44', 2.4);
    const spreadDmg = Math.max(
      8,
      Math.round(p.damage * 0.55 * p.pyroBurnDamageMult * p.elementalDmgMult)
    );
    for (const other of ctx.enemies) {
      if (Math.hypot(other.x - e.x, other.y - e.y) <= spreadR + other.radius) {
        ctx.queueEnemyHit(other, spreadDmg, '#ffaa55', true, 2.4);
      }
    }
  },
};

const flaskStrategy: HeroCombatStrategy = {
  performAttack(ctx, originX, originY, baseAngle, damage, isEcho) {
    const p = ctx.player;
    const maxFlasks = Math.min(9, 3 + p.frostMaxFlasksBonus);
    const dist = isEcho ? 24 : 90 + Math.random() * 48;
    const tx = Math.max(48, Math.min(ARENA_WIDTH - 48, originX + Math.cos(baseAngle) * dist));
    const ty = Math.max(48, Math.min(ARENA_HEIGHT - 48, originY + Math.sin(baseAngle) * dist));
    ctx.spawnFrostFlask(tx, ty, damage, maxFlasks);
    ctx.playPickup();
  },

  triggerSkill(ctx) {
    const p = ctx.player;
    ctx.spawnFlare(p.x, p.y, 0, 240, '#9ce2ff', 'frost');
    ctx.spawnShockwave(p.x, p.y, 260, '#7cc4e8', 5);
    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= 265 + e.radius) {
        e.slowTimer = Math.max(e.slowTimer, 3.4);
        ctx.damageEnemy(e, Math.round(p.damage * 1.65), true, false, undefined, true);
      }
    }
    ctx.playPickup();
    ctx.addShake(7);
  },

  onEchoBurst(ctx, x, y, radius) {
    const p = ctx.player;
    if (p.casterEchoZone <= 0) return;
    for (const e of ctx.enemies) {
      if (Math.hypot(e.x - x, e.y - y) <= radius * 1.15 + e.radius) {
        e.slowTimer = Math.max(e.slowTimer, 2.8);
        if (e.kind !== 'boss' && e.kind !== 'miniboss') {
          e.freezeTimer = Math.max(e.freezeTimer, p.frostFreezeDuration);
        }
      }
    }
    ctx.spawnFlare(x, y, 0, radius * 1.1, '#9ce2ff', 'frost');
  },
};

const daggerStrategy: HeroCombatStrategy = {
  performAttack(ctx, originX, originY, baseAngle, damage, isEcho) {
    const p = ctx.player;
    const count = p.projectileCount;
    const spreadStep = count === 1 ? 0 : 0.14;
    const startOffset = -((count - 1) * spreadStep) / 2;
    for (let i = 0; i < count; i++) {
      const a = baseAngle + startOffset + i * spreadStep;
      ctx.spawnProjectile(originX, originY, a, damage, isEcho, p.pierce, {
        speedMult: 1.15,
        radius: 5.5,
        life: 0.95,
        appliesVoidMark: true,
        color: isEcho ? COLORS.echoBullet : '#b494e8',
      });
    }
    ctx.spawnFlare(
      originX + Math.cos(baseAngle) * 20,
      originY + Math.sin(baseAngle) * 20 - 10,
      baseAngle,
      20,
      isEcho ? COLORS.echoBullet : '#c4b5fd',
      'muzzle'
    );
    ctx.playShoot(isEcho);
  },

  triggerSkill(ctx) {
    const p = ctx.player;
    ctx.spawnShockwave(p.x, p.y, 250, '#b494e8', 5);
    ctx.spawnBurst(p.x, p.y, '#c4b5fd', 24, 240);
    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e) continue;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d <= 320) {
        const pull = e.kind === 'boss' || e.kind === 'miniboss' ? 40 : Math.min(d - 55, 160);
        e.x += (dx / d) * Math.max(0, pull);
        e.y += (dy / d) * Math.max(0, pull);
        ctx.damageEnemy(e, Math.round(p.damage * 2.5), true, true, undefined, true);
      }
    }
    ctx.playEchoBlast();
    ctx.addShake(11);
  },

  onDashTick(ctx) {
    const p = ctx.player;
    for (let i = ctx.enemies.length - 1; i >= 0; i--) {
      const e = ctx.enemies[i];
      if (!e || p.dashHitIds.has(e.id) || e.voidMarkTimer <= 0) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= p.radius + e.radius + 18) {
        p.dashHitIds.add(e.id);
        ctx.detonateVoidMark(e);
      }
    }
  },
};

export const COMBAT_STRATEGIES: Record<HeroAttackKind, HeroCombatStrategy> = {
  bow: bowStrategy,
  blades: bladesStrategy,
  hammer: hammerStrategy,
  fireball: fireballStrategy,
  flask: flaskStrategy,
  dagger: daggerStrategy,
};
