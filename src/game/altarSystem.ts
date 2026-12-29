import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';
import type { AltarEvent, CourtyardPillar, Player } from './types';

export interface AltarSystemHooks {
  nextId: () => number;
  getPlayer: () => Player;
  getPillars: () => CourtyardPillar[];
  getTime: () => number;
  rng: () => number;
  onClaimed: (altar: AltarEvent) => void;
  showBanner: (text: string, subtext: string, color: string) => void;
}

const FIRST_ALTAR_TIME = 75;
const ALTAR_INTERVAL = 90;
const ALTAR_RADIUS = 82;
const ALTAR_HOLD_SECONDS = 3.8;
const ALTAR_LIFETIME = 32;

/**
 * Dynamic mid-run arena objective (*Bệ Huyết Ấn*): spawns periodically so
 * players have a risk/reward spatial goal instead of only kiting in circles.
 */
export class AltarSystem {
  public active: AltarEvent | null = null;
  private nextSpawnTime = FIRST_ALTAR_TIME;

  constructor(private readonly hooks: AltarSystemHooks) {}

  public reset(): void {
    this.active = null;
    this.nextSpawnTime = FIRST_ALTAR_TIME;
  }

  public update(dt: number): void {
    const time = this.hooks.getTime();
    if (!this.active) {
      if (time >= this.nextSpawnTime) {
        this.spawn();
        this.nextSpawnTime = time + ALTAR_INTERVAL;
      }
      return;
    }

    const altar = this.active;
    altar.life -= dt;
    if (altar.life <= 0) {
      this.active = null;
      return;
    }

    const p = this.hooks.getPlayer();
    const inside = Math.hypot(p.x - altar.x, p.y - altar.y) <= altar.radius + p.radius * 0.4;
    if (inside) {
      altar.progress = Math.min(1, altar.progress + dt / altar.holdSeconds);
      if (altar.progress >= 1) {
        const claimed = altar;
        this.active = null;
        this.hooks.onClaimed(claimed);
      }
    } else if (altar.progress > 0) {
      altar.progress = Math.max(0, altar.progress - dt * 0.18);
    }
  }

  private spawn(): void {
    const p = this.hooks.getPlayer();
    const pillars = this.hooks.getPillars();
    const rng = this.hooks.rng;

    let chosenX = ARENA_WIDTH / 2;
    let chosenY = ARENA_HEIGHT / 2;

    for (let attempt = 0; attempt < 24; attempt++) {
      const x = 220 + rng() * (ARENA_WIDTH - 440);
      const y = 200 + rng() * (ARENA_HEIGHT - 400);
      if (Math.hypot(x - p.x, y - p.y) < 210) continue;
      if (pillars.some((pl) => Math.hypot(x - pl.x, y - pl.y) < pl.radius + 95)) {
        continue;
      }
      chosenX = x;
      chosenY = y;
      break;
    }

    this.active = {
      id: this.hooks.nextId(),
      x: chosenX,
      y: chosenY,
      radius: ALTAR_RADIUS,
      progress: 0,
      holdSeconds: ALTAR_HOLD_SECONDS,
      life: ALTAR_LIFETIME,
      maxLife: ALTAR_LIFETIME,
    };
    this.hooks.showBanner(
      'BỆ HUYẾT ẤN XUẤT HIỆN',
      'Giữ vòng cổ ngữ 4s để nhận Hồi phục, +20 ◈ & Cấp mới!',
      '#f0cf88'
    );
  }
}
