export type GamePhase =
  | 'menu'
  | 'heroes'
  | 'maps'
  | 'shrine'
  | 'records'
  | 'settings'
  | 'playing'
  | 'paused'
  | 'levelup'
  | 'relic'
  | 'victory'
  | 'gameover';

export type AimMode = 'auto' | 'mouse';

export type GameRunMode = 'standard' | 'daily';

export type QualityLevel = 'high' | 'medium' | 'low';

export interface GameSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  bgmVolume: number; // 0..1
  muted: boolean; // SFX
  bgmMuted: boolean;
  brightness: number; // 1 = original picture
  quality: 'auto' | QualityLevel;
  fpsLimit: 60 | 30; // 30 roughly halves the load on the graphics card
  showFps: boolean;
  aimMode: AimMode;
  screenShake: boolean;
  showDamageNumbers: boolean;
}

export type HeroClassId =
  | 'ranger'
  | 'duelist'
  | 'warden'
  | 'pyro'
  | 'frost'
  | 'void';

export type HeroAttackKind =
  | 'bow'
  | 'blades'
  | 'hammer'
  | 'fireball'
  | 'flask'
  | 'dagger';

export type RelicId =
  | 'bloodChalice'
  | 'crackedClock'
  | 'galeSigil'
  | 'avariceBadge'
  | 'stoneAegis'
  | 'reaperEdge';

export interface RunModifiers {
  enemyHpMult: number;
  enemySpeedMult: number;
  enemyDmgMult: number;
  shardMult: number;
  shieldRegenExtraDelay: number;
}

export interface RelicDefinition {
  id: RelicId;
  title: string;
  icon: string;
  accent: string;
  upsideLabel: string;
  curseLabel: string;
  description: string;
  apply: (player: Player, mods: RunModifiers) => void;
}

export interface RelicChoice {
  id: RelicId;
  title: string;
  icon: string;
  accent: string;
  upsideLabel: string;
  curseLabel: string;
  description: string;
}

export type BiomeHazardKind = 'icePatch' | 'flameVent';

export interface BiomeHazard {
  id: number;
  kind: BiomeHazardKind;
  x: number;
  y: number;
  radius: number;
  timer: number;
  cycle: number;
  active: boolean;
  telegraph: boolean;
  tickTimer: number;
}

export type HazardKind = 'fire' | 'flask';

export interface HazardZone {
  id: number;
  kind: HazardKind;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  tickTimer: number;
  armTimer: number;
  color: string;
}

export type DungeonMapId = 'ruins' | 'crypt' | 'forge';

export type MetaUpgradeId =
  | 'might'
  | 'vitality'
  | 'agility'
  | 'echoFlow'
  | 'wisdom'
  | 'greed';

export type PickupKind = 'heal' | 'magnet' | 'shards' | 'armor';

export interface Crate {
  id: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  shakeTimer: number;
  variant: 0 | 1;
}

export interface AltarEvent {
  id: number;
  x: number;
  y: number;
  radius: number;
  progress: number; // 0..1
  holdSeconds: number;
  life: number;
  maxLife: number;
}

export type EnemyKind =
  | 'chaser'
  | 'bruiser'
  | 'shooter'
  | 'swarm'
  | 'miniboss'
  | 'boss';

export type UpgradeId =
  // Universal core cards
  | 'damage'
  | 'fireRate'
  | 'echoPower'
  | 'echoCharges'
  | 'moveSpeed'
  | 'maxHp'
  | 'magnet'
  | 'critChance'
  | 'skillHaste'
  // Universal evolutions
  | 'evoChronoNova'
  | 'evoTempestStride'
  // Chrono Ranger (bow)
  | 'rangerVolley'
  | 'rangerPierce'
  | 'rangerDraw'
  | 'evoRangerStorm'
  // Ashen Duelist (blades)
  | 'duelistReach'
  | 'duelistWhirl'
  | 'duelistFlow'
  | 'evoDuelistTempest'
  // Gilded Warden (hammer)
  | 'wardenQuake'
  | 'wardenAegis'
  | 'wardenCrater'
  | 'evoWardenColossus'
  // Ember Pyromancer (fireball)
  | 'pyroSpread'
  | 'pyroCluster'
  | 'pyroInferno'
  | 'evoPyroCataclysm'
  // Frost Alchemist (flask)
  | 'frostSatchel'
  | 'frostBrittle'
  | 'frostDeep'
  | 'evoFrostPermafrost'
  // Void Stalker (dagger)
  | 'voidFan'
  | 'voidBrand'
  | 'voidShadow'
  | 'evoVoidRift'
  // Archetype pools (Melee / Agile / Caster / Ranged)
  | 'meleeArmor'
  | 'meleeThorns'
  | 'meleeDashSpeed'
  | 'meleeVamp'
  | 'meleeExecute'
  | 'meleeBulwark'
  | 'agileStride'
  | 'agileAmbush'
  | 'casterWard'
  | 'casterEchoZone'
  | 'casterSurge'
  | 'rangedFocus';

export type LegacyUpgradeId =
  | 'multiShot'
  | 'pierce'
  | 'splashFire'
  | 'evoSoulPiercer';

export type UpgradeRarity = 'common' | 'rare' | 'epic' | 'evolution';

export interface CourtyardPillar {
  x: number;
  y: number;
  radius: number;
  scale: number;
  flip: boolean;
}

export interface DungeonMapDefinition {
  id: DungeonMapId;
  name: string;
  subtitle: string;
  difficulty: string;
  description: string;
  accent: string;
  floorTint: string;
  vignetteColor: string;
  brazierColor: string;
  moteColorWarm: string;
  moteColorCool: string;
  borderColor: string;
  enemyHpMult: number;
  enemySpeedMult: number;
  xpRewardMult: number;
  shardRewardMult: number;
  pillars: CourtyardPillar[];
  bossNames: { mini: string; final: string };
}

export interface HeroClassDefinition {
  id: HeroClassId;
  name: string;
  title: string;
  role: string;
  attack: HeroAttackKind;
  attackName: string;
  attackDescription: string;
  echoNote: string;
  tagline: string;
  lore: string;
  accent: string;
  unlockCost: number; // 0 = starter unlocked
  skill: {
    name: string;
    icon: string;
    cooldown: number;
    description: string;
  };
  stats: Array<{ label: string; value: string; pct: number }>;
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
  attack: HeroAttackKind;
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
  fireRate: number; // attacks per second
  fireTimer: number;
  projectileSpeed: number;
  projectileCount: number;
  pierce: number;
  critChance: number; // 0..1
  critMultiplier: number;
  splashRadius: number;
  slowOnHit: number; // seconds
  burnOnHit: number; // seconds
  echoNovaOnDetonate: boolean;
  magnetRange: number;
  xpMultiplier: number;
  xp: number;
  xpToNext: number;
  level: number;
  invulnTimer: number;
  hitFlash: number;
  // Class-specific combat rhythm state
  attackComboStep: number;
  bowCharge: number; // 0..1 (Ranger)
  lastBowCharge: number;
  shieldBlocks: number; // 0..3 (Warden)
  hammerCharged: boolean;
  dashTrailTimer: number; // (Pyro)
  dashHitIds: Set<number>;
  // Hero-specific upgrade card modifiers
  armor: number; // 0..0.55 damage reduction ratio
  shieldHp: number;
  maxShieldHp: number;
  shieldRegenDelay: number; // time until recharge starts after hit
  thorns: number; // flat damage reflected when hit
  lifesteal: number; // HP restored on proc when killing enemies
  dashDistanceMult: number;
  dashInvulnBonus: number;
  ambushTimer: number; // seconds left after dash for guaranteed crit
  ambushCritBonus: number; // extra crit multiplier during ambush
  executeThreshold: number; // 0..0.5 HP ratio for bonus finisher dmg
  casterEchoZone: number; // level for Echo leaving fire/frost zone
  elementalDmgMult: number;
  bowDrawSpeed: number;
  bowMaxChargeBonus: number;
  bowChargeExplode: boolean;
  meleeRangeMult: number;
  duelistWhirlMult: number;
  duelistDashRefund: number;
  duelistDashDamageMult: number;
  duelistDoubleWhirl: boolean;
  wardenSlamRadiusMult: number;
  wardenKnockbackMult: number;
  wardenShieldArcCos: number;
  wardenReflectMult: number;
  wardenBlocksNeeded: number;
  wardenAftershock: number;
  wardenAegisHeal: boolean;
  pyroPoolRadiusMult: number;
  pyroPoolDurationBonus: number;
  pyroBurnDamageMult: number;
  pyroSpreadRadiusMult: number;
  pyroCataclysm: boolean;
  frostMaxFlasksBonus: number;
  frostFlaskRadiusMult: number;
  frostShatterBonus: number;
  frostFreezeDuration: number;
  frostPermafrost: boolean;
  voidMarkDamageMult: number;
  voidMarkDuration: number;
  voidSwapRadiusMult: number;
  voidMarkRefund: number;
  voidChainMark: boolean;
  // Signature active skill (F / Right Click)
  skillTimer: number;
  skillMaxCooldown: number;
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
  bowCharge?: number;
  taunt?: boolean;
  icePillar?: boolean;
  swapUsed?: boolean;
  chainBonus?: boolean;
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
  isCrit: boolean;
  life: number;
  pierceLeft: number;
  splashRadius: number;
  slowOnHit: number;
  burnOnHit: number;
  hitIds: Set<number>;
  fromEnemy: boolean;
  color: string;
  spawnFirePool?: boolean;
  bowCharge?: number;
  appliesVoidMark?: boolean;
  armorPiercing?: boolean;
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
  slowTimer: number;
  chillStacks: number;
  freezeTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  voidMarkTimer: number;
  attackTimer: number;
  telegraphTimer: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  phase: number;
  enraged?: boolean;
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
  kind: 'muzzle' | 'slash' | 'stomp' | 'frost' | 'slam' | 'mark';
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
  /** If set, this card only appears in the upgrade pool for these hero classes. */
  classes?: HeroClassId[];
  /** Explicit display tag shown beside rarity (e.g. 'Cận chiến', 'Nguyên tố'). */
  tag?: string;
  requires?: Partial<Record<UpgradeId, number>>;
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
  classTag?: string;
}

export interface SaveData extends GameSettings {
  highScore: number;
  bestTime: number;
  wins: number;
  totalRuns: number;
  selectedClass: HeroClassId;
  unlockedClasses: HeroClassId[];
  selectedMap: DungeonMapId;
  clearedMaps: DungeonMapId[];
  soulShards: number;
  /** Monotonic lifetime shards earned so multi-device cloud merges never duplicate currency. */
  totalShardsEarned: number;
  /** Epoch ms of the last local save mutation for conflict resolution. */
  updatedAt: number;
  metaLevels: Record<MetaUpgradeId, number>;
}

export interface BossHudInfo {
  name: string;
  hp: number;
  maxHp: number;
  isFinal: boolean;
  enraged?: boolean;
}

export interface BannerAlert {
  text: string;
  subtext: string;
  color: string;
  life: number;
}

export interface GameSnapshot extends GameSettings {
  phase: GamePhase;
  fps: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  armorPct: number;
  xp: number;
  xpToNext: number;
  level: number;
  time: number;
  targetTime: number;
  endless: boolean;
  runMode: GameRunMode;
  dailySeed: number;
  score: number;
  kills: number;
  wave: number;
  dashCharges: number;
  dashMaxCharges: number;
  dashRechargeProgress: number; // 0..1
  // Active Signature Skill (F) & class rhythm hint
  skillName: string;
  skillIcon: string;
  skillReadyProgress: number; // 0..1
  skillCooldownLeft: number;
  heroAttack: HeroAttackKind;
  bowCharge: number; // 0..1
  shieldBlocks: number; // 0..3
  hammerCharged: boolean;
  activeFlasks: number;
  canSwapEcho: boolean;
  // Combo & Chrono Overdrive
  combo: number;
  comboProgress: number; // 0..1
  overdriveCharge: number; // 0..100
  overdriveActive: boolean;
  overdriveTimer: number;
  overdriveDuration: number;
  // Level-up Reroll & Relics
  rerollsLeft: number;
  upgradeChoices: UpgradeChoice[];
  upgradeLevels: Record<UpgradeId, number>;
  relicChoices: RelicChoice[];
  ownedRelics: RelicId[];
  // Boss & Banner
  boss: BossHudInfo | null;
  banner: BannerAlert | null;
  // Roster, Maps, Meta & Records
  selectedClass: HeroClassId;
  unlockedClasses: HeroClassId[];
  selectedMap: DungeonMapId;
  clearedMaps: DungeonMapId[];
  soulShards: number;
  lastRunShards: number;
  metaLevels: Record<MetaUpgradeId, number>;
  highScore: number;
  bestTime: number;
  wins: number;
  totalRuns: number;
  isNewRecord: boolean;
}

export interface GameCallbacks {
  onSnapshot: (snapshot: GameSnapshot) => void;
}
