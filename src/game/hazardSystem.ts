import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';
import type { AttackFlare, Enemy, HazardZone, Player } from './types';

export interface HazardSystemHooks {
  nextId: () => number;
  getPlayer: () => Player;
  getEnemies: () => Enemy[];
  damageEnemy: (
    enemy: Enemy,
    amount: number,
    fromEcho: boolean,
    isCrit: boolean,
    customColor?: string,
    armorPiercing?: boolean
  ) => boolean;
  damageCratesInRadius: (x: number, y: number, radius: number, damage: number) => void;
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
  playEchoBlast: () => void;
}

const MAX_FIRE_POOLS = 14;

/**
 * Owns persistent ground hazards: Pyromancer burning pools and Frost Alchemist
 * flask traps (Single Responsibility Principle + Dependency Inversion via hooks).
 */
export class HazardSystem {
  public readonly items: HazardZone[] = [];

  constructor(private readonly hooks: HazardSystemHooks) {}

  public reset(): void {
    this.items.length = 0;
  }

  public countFlasks(): number {
    let count = 0;
    for (const h of this.items) {
      if (h.kind === 'flask') count += 1;
    }
    return count;
  }

  public spawnFirePool(
    x: number,
    y: number,
    radius: number,
    damage: number,
    duration: number
  ): void {
    let fireCount = 0;
    let oldestIdx = -1;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].kind === 'fire') {
        fireCount += 1;
        if (oldestIdx === -1) oldestIdx = i;
      }
    }
    if (fireCount >= MAX_FIRE_POOLS && oldestIdx !== -1) {
      this.items.splice(oldestIdx, 1);
    }
    this.items.push({
      id: this.hooks.nextId(),
      kind: 'fire',
      x: Math.max(40, Math.min(ARENA_WIDTH - 40, x)),
      y: Math.max(40, Math.min(ARENA_HEIGHT - 40, y)),
      radius,
      life: duration,
      maxLife: duration,
      damage,
      tickTimer: 0.1,
      armTimer: 0,
      color: '#e07a38',
    });
  }

  public spawnFrostFlask(
    x: number,
    y: number,
    damage: number,
    maxFlasks: number
  ): void {
    const flasks = this.items.filter((h) => h.kind === 'flask');
    if (flasks.length >= maxFlasks) {
      this.shatterFlask(flasks[0]);
      const idx = this.items.indexOf(flasks[0]);
      if (idx !== -1) this.items.splice(idx, 1);
    }
    const p = this.hooks.getPlayer();
    const radius = (84 + p.splashRadius * 0.25) * p.frostFlaskRadiusMult;
    this.items.push({
      id: this.hooks.nextId(),
      kind: 'flask',
      x,
      y,
      radius,
      life: 14,
      maxLife: 14,
      damage,
      tickTimer: 0,
      armTimer: 0.25,
      color: '#7cc4e8',
    });
    this.hooks.spawnDust(x, y + 6, 4, '#bceaff');
  }

  public shatterFlask(flask: HazardZone): void {
    const p = this.hooks.getPlayer();
    const enemies = this.hooks.getEnemies();
    this.hooks.spawnFlare(flask.x, flask.y, 0, flask.radius * 1.1, '#9ce2ff', 'frost');
    this.hooks.spawnShockwave(flask.x, flask.y, flask.radius, '#7cc4e8', 3.5);
    this.hooks.spawnBurst(flask.x, flask.y, '#bceaff', 10, 210);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (!e) continue;
      if (Math.hypot(e.x - flask.x, e.y - flask.y) <= flask.radius + e.radius) {
        e.slowTimer = Math.max(e.slowTimer, Math.max(2.4, p.slowOnHit));
        e.chillStacks += 1;
        if (p.burnOnHit > 0) e.burnTimer = Math.max(e.burnTimer, p.burnOnHit * 0.8);
        if (e.chillStacks >= 2 && e.kind !== 'boss' && e.kind !== 'miniboss') {
          e.freezeTimer = Math.max(e.freezeTimer, p.frostFreezeDuration);
          e.chillStacks = 0;
          this.hooks.spawnFloatingText(
            e.x,
            e.y - e.radius - 14,
            'ĐÓNG BĂNG!',
            '#c9f0ff',
            13
          );
        }
        this.hooks.damageEnemy(
          e,
          Math.round(flask.damage * p.elementalDmgMult),
          false,
          false,
          '#9ce2ff',
          true
        );
      }
    }
    this.hooks.damageCratesInRadius(flask.x, flask.y, flask.radius, flask.damage);
    this.hooks.playEchoBlast();
  }

  public update(dt: number): void {
    const p = this.hooks.getPlayer();
    const enemies = this.hooks.getEnemies();

    for (let i = this.items.length - 1; i >= 0; i--) {
      const h = this.items[i];
      h.life -= dt;
      if (h.life <= 0) {
        if (h.kind === 'flask') this.shatterFlask(h);
        this.items.splice(i, 1);
        continue;
      }

      if (h.kind === 'fire') {
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.35;
          for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (!e) continue;
            if (Math.hypot(e.x - h.x, e.y - h.y) <= h.radius + e.radius) {
              e.burnTimer = Math.max(e.burnTimer, 2.2);
              const mult = e.kind === 'swarm' ? 1.55 : 1; // Swarm melts in fire
              if (p.pyroCataclysm && e.kind === 'swarm') {
                const dx = h.x - e.x;
                const dy = h.y - e.y;
                const d = Math.hypot(dx, dy) || 1;
                e.x += (dx / d) * 14;
                e.y += (dy / d) * 14;
              }
              this.hooks.damageEnemy(
                e,
                Math.round(h.damage * mult * p.pyroBurnDamageMult * p.elementalDmgMult),
                false,
                false,
                '#ffaa55',
                true
              );
            }
          }
        }
      } else {
        h.armTimer = Math.max(0, h.armTimer - dt);
        if (h.armTimer <= 0) {
          const triggered = enemies.some(
            (e) => Math.hypot(e.x - h.x, e.y - h.y) <= 38 + e.radius
          );
          if (triggered) {
            this.shatterFlask(h);
            this.items.splice(i, 1);
          }
        }
      }
    }
  }
}
