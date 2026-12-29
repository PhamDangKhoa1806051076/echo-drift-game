import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';
import type {
  BiomeHazard,
  CourtyardPillar,
  DungeonMapDefinition,
  Enemy,
  Player,
} from './types';

export interface BiomeHazardHooks {
  nextId: () => number;
  getPlayer: () => Player;
  getEnemies: () => Enemy[];
  damageEnemy: (
    enemy: Enemy,
    damage: number,
    fromEcho: boolean,
    isCrit: boolean,
    color?: string,
    armorPiercing?: boolean
  ) => boolean;
  damagePlayer: (amount: number, fromX: number, fromY: number) => void;
  spawnShockwave: (x: number, y: number, radius: number, color: string, lw: number) => void;
  spawnBurst: (x: number, y: number, color: string, count: number, speed: number) => void;
}

const ICE_PATCH_RADIUS = 112;
const FLAME_VENT_RADIUS = 88;
const VENT_CYCLE = 8.5;
const VENT_TELEGRAPH_START = 1.4;
const VENT_ACTIVE_DURATION = 1.6;

/**
 * Environmental hazards unique to each dungeon biome (SRP):
 * - Frost Crypt (`crypt`): persistent ice patches slow enemies 25% and boost hero glide speed.
 * - Sunken Forge (`forge`): periodic telegraphed flame vents scorch enemies heavily and hurt careless heroes.
 * - Ashen Ruins (`ruins`): clean baseline courtyard with no floor hazards.
 */
export class BiomeHazardSystem {
  public items: BiomeHazard[] = [];

  constructor(private readonly hooks: BiomeHazardHooks) {}

  public reset(): void {
    this.items = [];
  }

  public populate(map: DungeonMapDefinition, pillars: CourtyardPillar[], rng: () => number): void {
    this.items = [];
    if (map.id === 'ruins') return;

    const kind = map.id === 'crypt' ? 'icePatch' : 'flameVent';
    const radius = kind === 'icePatch' ? ICE_PATCH_RADIUS : FLAME_VENT_RADIUS;
    const count = 4;

    // Spread symmetrically around the arena quadrants with seeded jitter
    const anchors: Array<[number, number]> = [
      [ARENA_WIDTH * 0.28, ARENA_HEIGHT * 0.3],
      [ARENA_WIDTH * 0.72, ARENA_HEIGHT * 0.3],
      [ARENA_WIDTH * 0.28, ARENA_HEIGHT * 0.72],
      [ARENA_WIDTH * 0.72, ARENA_HEIGHT * 0.72],
    ];

    for (let i = 0; i < count; i++) {
      let x = anchors[i][0] + (rng() - 0.5) * 160;
      let y = anchors[i][1] + (rng() - 0.5) * 120;
      for (const pl of pillars) {
        const dx = x - pl.x;
        const dy = y - pl.y;
        const dist = Math.hypot(dx, dy) || 1;
        const minDist = pl.radius + radius + 24;
        if (dist < minDist) {
          x = pl.x + (dx / dist) * minDist;
          y = pl.y + (dy / dist) * minDist;
        }
      }
      x = Math.max(radius + 60, Math.min(ARENA_WIDTH - radius - 60, x));
      y = Math.max(radius + 60, Math.min(ARENA_HEIGHT - radius - 60, y));

      this.items.push({
        id: this.hooks.nextId(),
        kind,
        x,
        y,
        radius,
        timer: kind === 'flameVent' ? (i * 2.1 + rng() * 0.8) % VENT_CYCLE : 0,
        cycle: VENT_CYCLE,
        active: kind === 'icePatch',
        telegraph: false,
        tickTimer: 0,
      });
    }
  }

  /** Speed multiplier for the hero when gliding across Frost Crypt ice patches. */
  public getPlayerSpeedFactor(player: Player): number {
    for (const h of this.items) {
      if (h.kind !== 'icePatch') continue;
      if (Math.hypot(player.x - h.x, player.y - h.y) <= h.radius) {
        return 1.15;
      }
    }
    return 1;
  }

  public update(dt: number): void {
    if (this.items.length === 0) return;
    const player = this.hooks.getPlayer();
    const enemies = this.hooks.getEnemies();

    for (const h of this.items) {
      if (h.kind === 'icePatch') {
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.25;
          for (const e of enemies) {
            if (Math.hypot(e.x - h.x, e.y - h.y) <= h.radius + e.radius * 0.5) {
              e.slowTimer = Math.max(e.slowTimer, 0.45);
            }
          }
        }
        continue;
      }

      // Sunken Forge periodic flame vent
      const prevActive = h.active;
      h.timer = (h.timer + dt) % h.cycle;
      const telegraphEnd = h.cycle - VENT_ACTIVE_DURATION;
      h.telegraph = h.timer >= telegraphEnd - VENT_TELEGRAPH_START && h.timer < telegraphEnd;
      h.active = h.timer >= telegraphEnd;

      if (h.active && !prevActive) {
        this.hooks.spawnShockwave(h.x, h.y, h.radius * 1.18, '#ff9848', 4);
        this.hooks.spawnBurst(h.x, h.y, '#ffae5c', 16, 210);
      }

      if (!h.active) continue;
      h.tickTimer -= dt;
      if (h.tickTimer <= 0) {
        h.tickTimer = 0.35;
        const dmg = Math.max(14, Math.round(player.damage * 0.65));
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (!e || e.hp <= 0) continue;
          if (Math.hypot(e.x - h.x, e.y - h.y) <= h.radius + e.radius * 0.4) {
            e.burnTimer = Math.max(e.burnTimer, 2.2);
            this.hooks.damageEnemy(e, dmg, false, false, '#ff9848', true);
          }
        }
        if (Math.hypot(player.x - h.x, player.y - h.y) <= h.radius - 6) {
          this.hooks.damagePlayer(10, h.x, h.y);
        }
      }
    }
  }
}
