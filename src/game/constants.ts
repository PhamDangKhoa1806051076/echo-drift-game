import type { CourtyardPillar, EnemyKind } from './types';

export const ARENA_WIDTH = 2000;
export const ARENA_HEIGHT = 1400;
export const TARGET_SURVIVAL_SECONDS = 300; // 5:00
export const MINIBOSS_TIME_SECONDS = 180; // 3:00
export const FINAL_BOSS_TIME_SECONDS = 300; // 5:00

export const MAX_DT = 0.05;
export const MAX_PARTICLES = 280;
export const MAX_FLOATING_TEXTS = 65;
export const MAX_ENEMIES = 135;
export const MAX_CORPSES = 48;
export const MAX_FLARES = 48;

export const COMBO_TIMEOUT_SECONDS = 3.2;
export const OVERDRIVE_DURATION_SECONDS = 6.0;
export const BASE_REROLLS_PER_RUN = 2;

export const COURTYARD_PILLARS: CourtyardPillar[] = [
  { x: 640, y: 470, radius: 34, scale: 0.92, flip: false },
  { x: 1360, y: 470, radius: 35, scale: 0.95, flip: true },
  { x: 640, y: 940, radius: 33, scale: 0.9, flip: true },
  { x: 1360, y: 940, radius: 35, scale: 0.96, flip: false },
  { x: 300, y: 310, radius: 38, scale: 1.05, flip: false },
  { x: 1700, y: 310, radius: 37, scale: 1.02, flip: true },
  { x: 310, y: 1120, radius: 36, scale: 1.0, flip: true },
  { x: 1690, y: 1110, radius: 38, scale: 1.04, flip: false },
];

export const PLAYER_BASE = {
  radius: 17,
  maxHp: 100,
  speed: 285,
  damage: 20,
  fireRate: 3.1,
  projectileSpeed: 620,
  projectileCount: 1,
  pierce: 0,
  magnetRange: 140,
  dashDuration: 0.16,
  dashSpeed: 880,
  dashCooldown: 2.0,
  dashMaxCharges: 1,
  invulnOnHit: 0.65,
  echoDuration: 1.2,
  echoBaseRadius: 160,
  echoBaseDamage: 65,
};

export interface EnemyArchetype {
  radius: number;
  hp: number;
  speed: number;
  damage: number;
  xpValue: number;
  scoreValue: number;
  color: string;
}

export const ENEMY_ARCHETYPES: Record<EnemyKind, EnemyArchetype> = {
  chaser: {
    radius: 15,
    hp: 36,
    speed: 122,
    damage: 12,
    xpValue: 14,
    scoreValue: 25,
    color: '#c95e4f',
  },
  swarm: {
    radius: 12,
    hp: 18,
    speed: 168,
    damage: 8,
    xpValue: 8,
    scoreValue: 15,
    color: '#8f6aa6',
  },
  bruiser: {
    radius: 26,
    hp: 145,
    speed: 78,
    damage: 22,
    xpValue: 34,
    scoreValue: 75,
    color: '#c99342',
  },
  shooter: {
    radius: 17,
    hp: 58,
    speed: 100,
    damage: 14,
    xpValue: 26,
    scoreValue: 55,
    color: '#a35d8c',
  },
  miniboss: {
    radius: 42,
    hp: 1850,
    speed: 92,
    damage: 26,
    xpValue: 220,
    scoreValue: 1200,
    color: '#c96f32',
  },
  boss: {
    radius: 54,
    hp: 4200,
    speed: 98,
    damage: 32,
    xpValue: 500,
    scoreValue: 3500,
    color: '#b83d3d',
  },
};

// Grounded twilight-ruins palette (no harsh neon)
export const COLORS = {
  bg: '#1c2026',
  bgDeep: '#101318',
  borderGlow: '#c9a054',
  playerCore: '#f2ead8',
  playerFill: '#5ec7b7',
  playerDash: '#8ee0d1',
  echoRing: '#6cc9b9',
  echoCore: '#e8c984',
  playerBullet: '#8fe6d4',
  echoBullet: '#f0cf88',
  enemyBullet: '#e07a3c',
  xpSmall: '#6cc9b9',
  xpLarge: '#e8b954',
  hpDamage: '#d9534f',
  overdrive: '#f0c97a',
};
