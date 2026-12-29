import { ARENA_HEIGHT, ARENA_WIDTH, COLORS, MAX_XP_ORBS } from './constants';
import type { Enemy, Pickup, PickupKind, Player, XpOrb } from './types';

export interface LootSystemHooks {
  nextId: () => number;
  getPlayer: () => Player;
  canLevelUp: () => boolean;
  onScore: (points: number) => void;
  onBonusShards: (amount: number) => void;
  onLevelUp: () => void;
  spawnShockwave: (x: number, y: number, radius: number, color: string, lw: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: string, size: number) => void;
  playXp: () => void;
  playPickup: () => void;
}

const MAX_PICKUPS = 10;

/**
 * Manages XP orbs (with merging overflow cap), collectible pickups, and enemy drop tables (SRP).
 */
export class LootSystem {
  public xpOrbs: XpOrb[] = [];
  public pickups: Pickup[] = [];

  constructor(private readonly hooks: LootSystemHooks) {}

  public reset(): void {
    this.xpOrbs = [];
    this.pickups = [];
  }

  public spawnXpOrb(
    x: number,
    y: number,
    vx: number,
    vy: number,
    value: number
  ): void {
    // Merge into an existing orb when capped so no XP is lost
    if (this.xpOrbs.length >= MAX_XP_ORBS) {
      const target = this.xpOrbs[0];
      if (target) {
        target.value += value;
        if (target.value >= 25) {
          target.radius = 7.5;
          target.color = COLORS.xpLarge;
        }
      }
      return;
    }
    this.xpOrbs.push({
      x,
      y,
      vx,
      vy,
      value,
      radius: value >= 25 ? 7.5 : 5.5,
      color: value >= 25 ? COLORS.xpLarge : COLORS.xpSmall,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  public spawnPickup(x: number, y: number, kind: PickupKind): void {
    if (this.pickups.length >= MAX_PICKUPS) return;
    this.pickups.push({
      id: this.hooks.nextId(),
      kind,
      x: Math.max(40, Math.min(ARENA_WIDTH - 40, x)),
      y: Math.max(40, Math.min(ARENA_HEIGHT - 40, y)),
      radius: 13,
      life: 24,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  public dropFromEnemy(enemy: Enemy): void {
    const isBoss = enemy.kind === 'boss' || enemy.kind === 'miniboss';
    const orbCount = isBoss ? 8 : 1;
    const perOrb = Math.ceil(enemy.xpValue / orbCount);
    for (let i = 0; i < orbCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const push = isBoss ? 130 + Math.random() * 90 : 45;
      this.spawnXpOrb(enemy.x, enemy.y, Math.cos(a) * push, Math.sin(a) * push, perOrb);
    }

    if (isBoss) {
      this.spawnPickup(enemy.x + 28, enemy.y, 'heal');
      this.spawnPickup(enemy.x - 28, enemy.y, 'magnet');
      this.spawnPickup(enemy.x, enemy.y + 24, 'shards');
    } else if (enemy.kind === 'bruiser' && Math.random() < 0.16) {
      const roll = Math.random();
      this.spawnPickup(
        enemy.x,
        enemy.y,
        roll < 0.45 ? 'heal' : roll < 0.78 ? 'magnet' : 'shards'
      );
    } else if (enemy.kind === 'shooter' && Math.random() < 0.08) {
      this.spawnPickup(enemy.x, enemy.y, Math.random() < 0.55 ? 'heal' : 'shards');
    } else if (Math.random() < 0.015) {
      this.spawnPickup(enemy.x, enemy.y, Math.random() < 0.6 ? 'heal' : 'magnet');
    }
  }

  public updateXpOrbs(dt: number): void {
    const p = this.hooks.getPlayer();
    const magnetSq = p.magnetRange * p.magnetRange;

    for (let i = this.xpOrbs.length - 1; i >= 0; i--) {
      const orb = this.xpOrbs[i];
      orb.bobOffset += dt * 4;
      const dx = p.x - orb.x;
      const dy = p.y - orb.y;
      const dSq = dx * dx + dy * dy;

      if (orb.magnetized || dSq < magnetSq) {
        const d = Math.sqrt(dSq) || 1;
        const pullSpeed = orb.magnetized
          ? 760
          : 480 + (1 - d / p.magnetRange) * 280;
        orb.vx += ((dx / d) * pullSpeed - orb.vx) * 10 * dt;
        orb.vy += ((dy / d) * pullSpeed - orb.vy) * 10 * dt;
      } else {
        orb.vx *= Math.exp(-5 * dt);
        orb.vy *= Math.exp(-5 * dt);
      }

      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;

      if (dSq < (p.radius + orb.radius + 8) * (p.radius + orb.radius + 8)) {
        const gain = Math.round(orb.value * p.xpMultiplier);
        p.xp += gain;
        this.hooks.onScore(Math.ceil(gain * 0.6));
        this.xpOrbs.splice(i, 1);
        this.hooks.playXp();

        if (p.xp >= p.xpToNext && this.hooks.canLevelUp()) {
          this.hooks.onLevelUp();
        }
      }
    }
  }

  public updatePickups(dt: number): void {
    const p = this.hooks.getPlayer();
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.bobOffset += dt * 4.5;
      if (pk.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }

      const d = Math.hypot(p.x - pk.x, p.y - pk.y);
      if (d < p.radius + pk.radius + 10) {
        this.hooks.playPickup();
        if (pk.kind === 'heal') {
          const healAmt = Math.min(p.maxHp - p.hp, 28);
          p.hp = Math.min(p.maxHp, p.hp + 28);
          this.hooks.spawnFloatingText(
            p.x,
            p.y - 28,
            healAmt > 0 ? `+${Math.ceil(healAmt)} HP` : 'ĐẦY MÁU',
            '#7cd49c',
            15
          );
          this.hooks.spawnShockwave(pk.x, pk.y, 70, '#d96f66', 3);
        } else if (pk.kind === 'magnet') {
          for (const orb of this.xpOrbs) orb.magnetized = true;
          this.hooks.spawnFloatingText(p.x, p.y - 28, 'HÚT TOÀN BỘ XP!', '#f0d08a', 15);
          this.hooks.spawnShockwave(pk.x, pk.y, 260, '#e8b954', 3.5);
        } else if (pk.kind === 'armor') {
          const cap = Math.max(p.maxShieldHp, 30);
          const gain = Math.min(cap - p.shieldHp, 30);
          p.shieldHp = Math.min(cap, Math.max(p.shieldHp, 0) + 30);
          p.shieldRegenDelay = 0;
          this.hooks.spawnFloatingText(
            p.x,
            p.y - 28,
            gain > 0 ? `+${Math.ceil(gain)} GIÁP` : 'ĐẦY GIÁP',
            '#8ec5e8',
            15
          );
          this.hooks.spawnShockwave(pk.x, pk.y, 75, '#8ec5e8', 3);
        } else {
          this.hooks.onBonusShards(15);
          this.hooks.spawnFloatingText(p.x, p.y - 28, '+15 MẢNH HỒN', '#9ce2d5', 15);
          this.hooks.spawnShockwave(pk.x, pk.y, 85, '#66c4b5', 3);
        }
        this.pickups.splice(i, 1);
      }
    }
  }
}
