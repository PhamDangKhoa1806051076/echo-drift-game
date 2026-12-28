import type { DungeonMapDefinition, DungeonMapId, EnemyKind } from './types';

export const ARENA_WIDTH = 2000;
export const ARENA_HEIGHT = 1400;
export const TARGET_SURVIVAL_SECONDS = 300; // 5:00
export const MINIBOSS_TIME_SECONDS = 180; // 3:00
export const FINAL_BOSS_TIME_SECONDS = 300; // 5:00

export const MAX_DT = 0.05;
/** Lets 60-100 Hz screens run at full rate and halves (or thirds) faster ones. */
export const MIN_FRAME_MS = 9.5;
/** Same for 30 FPS: the title screen, and play when the player asks for it. */
export const MIN_FRAME_MS_30 = 28;
export const MAX_PARTICLES = 280;
export const MAX_FLOATING_TEXTS = 65;
export const MAX_ENEMIES = 135;
export const MAX_CORPSES = 48;
export const MAX_FLARES = 48;
export const MAX_SHOCKWAVES = 28;
export const MAX_XP_ORBS = 180;
export const MAX_PROJECTILES = 220;

export const COMBO_TIMEOUT_SECONDS = 3.2;
export const OVERDRIVE_DURATION_SECONDS = 6.0;
export const BASE_REROLLS_PER_RUN = 2;

export const DUNGEON_MAPS: DungeonMapDefinition[] = [
  {
    id: 'ruins',
    name: 'Tàn Tích Tro Tàn',
    subtitle: 'ASHEN RUINS · TẦNG I',
    difficulty: 'TIÊU CHUẨN',
    description:
      'Sân đá rêu phong mở rộng với 8 cột cổ che chắn đạn. Cân bằng cho mọi lớp nhân vật.',
    accent: '#d8a955',
    floorTint: 'rgba(26, 28, 32, 0.08)',
    vignetteColor: 'rgba(8, 9, 12, 0.68)',
    brazierColor: 'rgba(232, 134, 52, 0.28)',
    moteColorWarm: '#f0c47a',
    moteColorCool: '#8ee0d1',
    borderColor: 'rgba(184, 146, 77, 0.55)',
    enemyHpMult: 1.0,
    enemySpeedMult: 1.0,
    xpRewardMult: 1.0,
    shardRewardMult: 1.0,
    bossNames: { mini: 'WARDEN ALPHA', final: 'CHRONO SOVEREIGN' },
    pillars: [
      { x: 640, y: 470, radius: 34, scale: 0.92, flip: false },
      { x: 1360, y: 470, radius: 35, scale: 0.95, flip: true },
      { x: 640, y: 940, radius: 33, scale: 0.9, flip: true },
      { x: 1360, y: 940, radius: 35, scale: 0.96, flip: false },
      { x: 300, y: 310, radius: 38, scale: 1.05, flip: false },
      { x: 1700, y: 310, radius: 37, scale: 1.02, flip: true },
      { x: 310, y: 1120, radius: 36, scale: 1.0, flip: true },
      { x: 1690, y: 1110, radius: 38, scale: 1.04, flip: false },
    ],
  },
  {
    id: 'crypt',
    name: 'Hầm Mộ Băng Giá',
    subtitle: 'FROST CRYPT · TẦNG II',
    difficulty: 'KHÓ',
    description:
      'Mộ thất ánh trăng lạnh lẽo. Quái di chuyển nhanh hơn nhưng rơi nhiều kinh nghiệm (+20% XP).',
    accent: '#7cc4e8',
    floorTint: 'rgba(28, 62, 92, 0.34)',
    vignetteColor: 'rgba(6, 12, 22, 0.72)',
    brazierColor: 'rgba(110, 190, 232, 0.28)',
    moteColorWarm: '#b8e5fa',
    moteColorCool: '#7cc4e8',
    borderColor: 'rgba(124, 196, 232, 0.55)',
    enemyHpMult: 1.12,
    enemySpeedMult: 1.14,
    xpRewardMult: 1.2,
    shardRewardMult: 1.15,
    bossNames: { mini: 'FROST SENTINEL', final: 'GLACIAL SOVEREIGN' },
    pillars: [
      { x: 760, y: 520, radius: 35, scale: 0.96, flip: false },
      { x: 1240, y: 520, radius: 35, scale: 0.96, flip: true },
      { x: 760, y: 880, radius: 35, scale: 0.96, flip: true },
      { x: 1240, y: 880, radius: 35, scale: 0.96, flip: false },
      { x: 420, y: 700, radius: 38, scale: 1.06, flip: false },
      { x: 1580, y: 700, radius: 38, scale: 1.06, flip: true },
    ],
  },
  {
    id: 'forge',
    name: 'Lò Rèn Cổ Đại',
    subtitle: 'SUNKEN FORGE · TẦNG III',
    difficulty: 'Ác Mộng',
    description:
      'Hầm lò rực lửa chật hẹp, quái trâu máu hơn nhưng thưởng đậm Mảnh Linh Hồn (+35% ◈).',
    accent: '#e07a38',
    floorTint: 'rgba(92, 32, 18, 0.34)',
    vignetteColor: 'rgba(18, 6, 4, 0.74)',
    brazierColor: 'rgba(240, 108, 42, 0.36)',
    moteColorWarm: '#f5a962',
    moteColorCool: '#e06b3f',
    borderColor: 'rgba(224, 122, 56, 0.62)',
    enemyHpMult: 1.32,
    enemySpeedMult: 1.08,
    xpRewardMult: 1.25,
    shardRewardMult: 1.35,
    bossNames: { mini: 'FORGE EXECUTIONER', final: 'ASHEN EMPEROR' },
    pillars: [
      { x: 820, y: 460, radius: 36, scale: 1.0, flip: false },
      { x: 1180, y: 460, radius: 36, scale: 1.0, flip: true },
      { x: 560, y: 700, radius: 38, scale: 1.06, flip: true },
      { x: 1440, y: 700, radius: 38, scale: 1.06, flip: false },
      { x: 820, y: 940, radius: 36, scale: 1.0, flip: true },
      { x: 1180, y: 940, radius: 36, scale: 1.0, flip: false },
      { x: 290, y: 340, radius: 36, scale: 1.02, flip: false },
      { x: 1710, y: 340, radius: 36, scale: 1.02, flip: true },
      { x: 290, y: 1060, radius: 36, scale: 1.02, flip: true },
      { x: 1710, y: 1060, radius: 36, scale: 1.02, flip: false },
    ],
  },
];

export const DUNGEON_MAP_BY_ID: Record<DungeonMapId, DungeonMapDefinition> =
  Object.fromEntries(DUNGEON_MAPS.map((m) => [m.id, m])) as Record<
    DungeonMapId,
    DungeonMapDefinition
  >;

export const PLAYER_BASE = {
  radius: 17,
  maxHp: 100,
  speed: 285,
  damage: 20,
  fireRate: 3.1,
  projectileSpeed: 620,
  projectileCount: 1,
  pierce: 0,
  critChance: 0.08,
  critMultiplier: 1.8,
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
