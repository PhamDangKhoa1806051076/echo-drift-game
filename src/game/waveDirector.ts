import {
  FINAL_BOSS_TIME_SECONDS,
  MAX_ENEMIES,
  MINIBOSS_TIME_SECONDS,
} from './constants';
import type { BannerAlert, DungeonMapDefinition, EnemyKind } from './types';

export interface WaveDirectorHooks {
  getTime: () => number;
  getEnemyCount: () => number;
  hasActiveBoss: () => boolean;
  isEndless: () => boolean;
  getMap: () => DungeonMapDefinition;
  getPlayerPos: () => { x: number; y: number };
  rng: () => number;
  spawnEnemy: (kind: EnemyKind) => void;
  spawnEnemyAt: (kind: EnemyKind, x: number, y: number) => void;
  spawnBoss: (kind: 'miniboss' | 'boss', name: string) => void;
  showBanner: (alert: BannerAlert) => void;
}

/**
 * Encapsulates wave progression, enemy pack pacing, swarm ambushes, and
 * mini-boss / final-boss / endless-boss scheduling (SRP).
 */
export class WaveDirector {
  public wave = 1;
  private spawnTimer = 0.65;
  private swarmTimer = 14;
  private miniBossSpawned = false;
  private finalBossSpawned = false;
  private nextEndlessBossTime = FINAL_BOSS_TIME_SECONDS + 120;

  constructor(private readonly hooks: WaveDirectorHooks) {}

  public reset(): void {
    this.wave = 1;
    this.spawnTimer = 0.65;
    this.swarmTimer = 14;
    this.miniBossSpawned = false;
    this.finalBossSpawned = false;
    this.nextEndlessBossTime = FINAL_BOSS_TIME_SECONDS + 120;
  }

  public scheduleNextEndlessBoss(currentTime: number): void {
    this.nextEndlessBossTime = currentTime + 110;
  }

  public update(dt: number): void {
    const time = this.hooks.getTime();
    const map = this.hooks.getMap();
    const newWave = Math.min(99, 1 + Math.floor(time / 45));

    if (newWave > this.wave) {
      this.wave = newWave;
      if (newWave < 7) {
        this.hooks.showBanner({
          text: `WAVE ${newWave}`,
          subtext: this.getWaveSubtitle(newWave),
          color: newWave >= 5 ? '#d96f66' : map.accent,
          life: 2.3,
        });
      }
    }

    if (!this.miniBossSpawned && time >= MINIBOSS_TIME_SECONDS) {
      this.miniBossSpawned = true;
      this.hooks.spawnBoss('miniboss', map.bossNames.mini);
    }

    if (!this.finalBossSpawned && time >= FINAL_BOSS_TIME_SECONDS) {
      this.finalBossSpawned = true;
      this.hooks.spawnBoss('boss', map.bossNames.final);
    }

    if (this.hooks.isEndless() && time >= this.nextEndlessBossTime) {
      this.nextEndlessBossTime += 110;
      if (!this.hooks.hasActiveBoss()) {
        this.hooks.spawnBoss(
          'boss',
          `${map.bossNames.final} MK-${Math.floor(this.wave - 4)}`
        );
      }
    }

    const interval = Math.max(0.28, 1.38 - time * 0.0033);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.hooks.getEnemyCount() < MAX_ENEMIES) {
      this.spawnTimer = interval;
      const packSize = time < 60 ? 1 : time < 180 ? 2 : 3;
      for (let i = 0; i < packSize; i++) {
        if (this.hooks.getEnemyCount() >= MAX_ENEMIES) break;
        this.hooks.spawnEnemy(this.pickEnemyKind(time));
      }
    }

    if (time >= 40) {
      this.swarmTimer -= dt;
      if (this.swarmTimer <= 0 && this.hooks.getEnemyCount() < MAX_ENEMIES - 6) {
        this.swarmTimer = Math.max(11, 20 - this.wave * 1.2);
        const count = Math.min(9, 4 + Math.floor(time / 70));
        const rng = this.hooks.rng;
        const angle = rng() * Math.PI * 2;
        const player = this.hooks.getPlayerPos();
        for (let i = 0; i < count; i++) {
          const offsetAngle = angle + (rng() - 0.5) * 0.3;
          const r = 540 + rng() * 80;
          this.hooks.spawnEnemyAt(
            'swarm',
            player.x + Math.cos(offsetAngle) * r,
            player.y + Math.sin(offsetAngle) * r
          );
        }
      }
    }
  }

  private pickEnemyKind(time: number): EnemyKind {
    const r = this.hooks.rng();
    if (time < 40) return 'chaser';
    if (time < 90) return r < 0.65 ? 'chaser' : 'swarm';
    if (time < 135) {
      if (r < 0.5) return 'chaser';
      if (r < 0.78) return 'swarm';
      return 'bruiser';
    }
    if (r < 0.38) return 'chaser';
    if (r < 0.62) return 'swarm';
    if (r < 0.8) return 'bruiser';
    return 'shooter';
  }

  private getWaveSubtitle(wave: number): string {
    switch (wave) {
      case 2:
        return 'Bầy Swarm đang kéo tới';
      case 3:
        return 'Cẩn thận Bruiser giáp dày';
      case 4:
        return 'Shooter bắn đạn tầm xa — nấp sau cột đá!';
      case 5:
        return 'Áp lực tăng cao — tận dụng Echo & Kỹ năng [F]!';
      case 6:
        return 'Boss cuối sắp thức tỉnh...';
      default:
        return 'Sinh tồn hết mức có thể!';
    }
  }
}
