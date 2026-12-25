import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';
import type { CourtyardPillar, Crate, PickupKind } from './types';

export interface CrateSystemHooks {
  nextId: () => number;
  spawnBurst: (x: number, y: number, color: string, count: number, speed: number) => void;
  spawnXpOrb: (x: number, y: number, vx: number, vy: number, value: number) => void;
  spawnPickup: (x: number, y: number, kind: PickupKind) => void;
  playHit: (killed: boolean) => void;
}

const MAX_CRATES = 14;
const CRATE_RESPAWN_INTERVAL = 14;

/**
 * Owns breakable wooden supply crates: spawning, damage/wobble animation,
 * and randomized XP / HP / Armor drops (Single Responsibility Principle).
 */
export class CrateSystem {
  public readonly items: Crate[] = [];
  private respawnTimer = CRATE_RESPAWN_INTERVAL;

  constructor(private readonly hooks: CrateSystemHooks) {}

  public reset(): void {
    this.items.length = 0;
    this.respawnTimer = CRATE_RESPAWN_INTERVAL;
  }

  public populate(
    playerPos: { x: number; y: number },
    pillars: CourtyardPillar[],
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      this.spawn(playerPos, pillars);
    }
  }

  public spawn(
    playerPos: { x: number; y: number },
    pillars: CourtyardPillar[]
  ): void {
    if (this.items.length >= MAX_CRATES) return;
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = 140 + Math.random() * (ARENA_WIDTH - 280);
      const y = 140 + Math.random() * (ARENA_HEIGHT - 280);
      if (Math.hypot(x - playerPos.x, y - playerPos.y) < 170) continue;
      if (pillars.some((pl) => Math.hypot(x - pl.x, y - pl.y) < pl.radius + 54)) {
        continue;
      }
      if (this.items.some((c) => Math.hypot(x - c.x, y - c.y) < 90)) continue;
      this.items.push({
        id: this.hooks.nextId(),
        x,
        y,
        radius: 20,
        hp: 24,
        maxHp: 24,
        hitFlash: 0,
        shakeTimer: 0,
        variant: Math.random() < 0.5 ? 0 : 1,
      });
      return;
    }
  }

  public update(
    dt: number,
    playerPos: { x: number; y: number },
    pillars: CourtyardPillar[]
  ): void {
    this.respawnTimer -= dt;
    if (this.respawnTimer <= 0) {
      this.respawnTimer = CRATE_RESPAWN_INTERVAL;
      this.spawn(playerPos, pillars);
    }
    for (const c of this.items) {
      c.hitFlash = Math.max(0, c.hitFlash - dt * 6);
      c.shakeTimer = Math.max(0, c.shakeTimer - dt * 5);
    }
  }

  public damageInRadius(
    x: number,
    y: number,
    radius: number,
    damage: number
  ): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const c = this.items[i];
      if (!c) continue;
      if (Math.hypot(c.x - x, c.y - y) <= radius + c.radius) {
        this.damage(c, damage);
      }
    }
  }

  public damage(crate: Crate, amount: number): void {
    crate.hp -= amount;
    crate.hitFlash = 1;
    crate.shakeTimer = 1;
    this.hooks.spawnBurst(crate.x, crate.y, '#9e7346', 4, 120);
    if (crate.hp > 0) {
      this.hooks.playHit(false);
      return;
    }
    const idx = this.items.indexOf(crate);
    if (idx !== -1) this.items.splice(idx, 1);

    this.hooks.spawnBurst(crate.x, crate.y, '#7c5330', 10, 210);
    this.hooks.spawnBurst(crate.x, crate.y, '#c7a26a', 6, 170);
    this.hooks.playHit(true);
    this.dropLoot(crate.x, crate.y);
  }

  private dropLoot(x: number, y: number): void {
    // 42% XP orb burst, 28% HP potion, 30% Armor/Shield repair
    const roll = Math.random();
    if (roll < 0.42) {
      const count = 2 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 65 + Math.random() * 45;
        this.hooks.spawnXpOrb(
          x,
          y,
          Math.cos(a) * speed,
          Math.sin(a) * speed,
          18
        );
      }
    } else if (roll < 0.7) {
      this.hooks.spawnPickup(x, y, 'heal');
    } else {
      this.hooks.spawnPickup(x, y, 'armor');
    }
  }
}
