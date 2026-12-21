export type GamePhase =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'levelup'
  | 'victory'
  | 'gameover';

export type AimMode = 'auto' | 'mouse';

export type HeroClassId = 'ranger' | 'duelist' | 'warden';

export type MetaUpgradeId =
  | 'might'
  | 'vitality'
  | 'agility'
  | 'echoFlow'
  | 'wisdom'
  | 'greed';

export type PickupKind = 'heal' | 'magnet' | 'shards';

export type EnemyKind =
  | 'chaser'
  | 'bruiser'
  | 'shooter'
  | 'swarm'
  | 'miniboss'
  | 'boss';

export type UpgradeId =
  | 'damage'
  | 'fireRate'
  | 'multiShot'
  | 'pierce'
  | 'echoPower'
  | 'echoCharges'
  | 'moveSpeed'
  | 'maxHp'
  | 'magnet';

export type UpgradeRarity = 'common' | 'rare' | 'epic';

export interface Vec2 {
  x: number;
  y: number;
}

export interface CourtyardPillar {
  x: number;
  y: number;
  radius: number;
  scale: number;
  flip: boolean;
}

export interface HeroClassDefinition {
  id: HeroClassId;
  name: string;
  role: string;
  tagline: string;
  accent: string;
  hueFilter: string;
  stats: Array<{ label: string; value: string }>;
  apply: (player: Player) => void;
}

export interface MetaUpgradeDefinition {
  id: MetaUpgradeId;
  title: string;
  description: string;
  perLevelLabel: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  icon: string;
  accent: string;
}

export interface Player {
  classId: HeroClassId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  fireRate: number; // shots per second
  fireTimer: number;
  projectileSpeed: number;
  projectileCount: number;
  pierce: number;
  magnetRange: number;
  xpMultiplier: number;
  xp: number;
  xpToNext: number;
  level: number;
  invulnTimer: number;
  hitFlash: number;
  // Animation polish
  castTimer: number;
  stepTimer: number;
  squashX: number;
  squashY: number;
  facingScale: number;
  levelUpGlow: number;
  // Echo Dash
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashCharges: number;
  dashMaxCharges: number;
  dashRechargeTimer: number;
  echoDamageMultiplier: number;
  echoRadiusMultiplier: number;
  trail: Array<{ x: number; y: number; life: number; maxLife: number; angle: number }>;
}

export interface EchoClone {
  id: number;
  x: number;
  y: number;
  angle: number;
  timer: number;
  duration: number;
  radius: number;
  damage: number;
  detonated: boolean;
  volleyFired: boolean;
  spawnAge: number;
  castFlash: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  pierceLeft: number;
  hitIds: Set<number>;
  fromEnemy: boolean;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xpValue: number;
  scoreValue: number;
  hitFlash: number;
  attackTimer: number;
  telegraphTimer: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  phase: number;
  name?: string;
  // Animation polish
  spawnAge: number;
  castTimer: number;
  stepTimer: number;
  hitDirX: number;
  hitDirY: number;
  squashX: number;
  squashY: number;
  facingScale: number;
}

export interface Corpse {
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  facingScale: number;
  radius: number;
  life: number;
  maxLife: number;
  spinDir: number;
}

export interface AttackFlare {
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'muzzle' | 'slash' | 'stomp';
}

export interface XpOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  radius: number;
  color: string;
  bobOffset: number;
  magnetized?: boolean;
}

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  radius: number;
  life: number;
  bobOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  drag: number;
  shape: 'circle' | 'square' | 'shard';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface UpgradeDefinition {
  id: UpgradeId;
  title: string;
  description: string;
  statLabel: string;
  rarity: UpgradeRarity;
  maxLevel: number;
  accent: string;
  icon: string;
  apply: (player: Player) => void;
}

export interface UpgradeChoice {
  id: UpgradeId;
  title: string;
  description: string;
  statLabel: string;
  rarity: UpgradeRarity;
  currentLevel: number;
  maxLevel: number;
  accent: string;
  icon: string;
}

export interface SaveData {
  highScore: number;
  bestTime: number;
  wins: number;
  totalRuns: number;
  muted: boolean;
  bgmMuted: boolean;
  aimMode: AimMode;
  screenShake: boolean;
  showDamageNumbers: boolean;
  selectedClass: HeroClassId;
  soulShards: number;
  metaLevels: Record<MetaUpgradeId, number>;
}

export interface BossHudInfo {
  name: string;
  hp: number;
  maxHp: number;
  isFinal: boolean;
}

export interface BannerAlert {
  text: string;
  subtext: string;
  color: string;
  life: number;
}

export interface GameSnapshot {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
  time: number;
  targetTime: number;
  endless: boolean;
  score: number;
  kills: number;
  wave: number;
  dashCharges: number;
  dashMaxCharges: number;
  dashRechargeProgress: number; // 0..1
  // Combo & Chrono Overdrive
  combo: number;
  comboProgress: number; // 0..1
  overdriveCharge: number; // 0..100
  overdriveActive: boolean;
  overdriveTimer: number;
  overdriveDuration: number;
  // Level-up Reroll
  rerollsLeft: number;
  upgradeChoices: UpgradeChoice[];
  upgradeLevels: Record<UpgradeId, number>;
  // Boss & Banner
  boss: BossHudInfo | null;
  banner: BannerAlert | null;
  // Meta & Records
  selectedClass: HeroClassId;
  soulShards: number;
  lastRunShards: number;
  metaLevels: Record<MetaUpgradeId, number>;
  highScore: number;
  bestTime: number;
  wins: number;
  isNewRecord: boolean;
  // Settings
  muted: boolean;
  bgmMuted: boolean;
  aimMode: AimMode;
  screenShake: boolean;
  showDamageNumbers: boolean;
}

export interface GameCallbacks {
  onSnapshot: (snapshot: GameSnapshot) => void;
}
