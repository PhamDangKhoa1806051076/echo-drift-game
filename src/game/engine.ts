import { AltarSystem } from './altarSystem';
import type { GameImages } from './assets';
import { SoundEngine } from './audio';
import { BiomeHazardSystem } from './biomeHazards';
import { COMBAT_STRATEGIES } from './combatStrategies';
import type { HeroCombatContext, ProjectileExtras } from './combatStrategies';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BASE_REROLLS_PER_RUN,
  COLORS,
  COMBO_TIMEOUT_SECONDS,
  DUNGEON_MAP_BY_ID,
  ENEMY_ARCHETYPES,
  FINAL_BOSS_TIME_SECONDS,
  MAX_DT,
  MAX_PROJECTILES,
  MIN_FRAME_MS,
  MIN_FRAME_MS_30,
  OVERDRIVE_DURATION_SECONDS,
  PLAYER_BASE,
  TARGET_SURVIVAL_SECONDS,
} from './constants';
import { CrateSystem } from './crateSystem';
import { saveRun } from './database';
import { HazardSystem } from './hazardSystem';
import { InputHandler } from './input';
import { LootSystem } from './lootSystem';
import {
  HERO_CLASS_MAP,
  META_UPGRADES,
  createInitialMetaLevels,
  getMetaUpgradeCost,
  getTotalMetaSpent,
} from './meta';
import {
  calcXpToNext,
  clampToArena,
  createInitialPlayer,
  resolvePillarCollision,
  rollPlayerDamage,
} from './playerFactory';
import { RELIC_MAP, createDefaultRunModifiers, rollRelicChoices } from './relics';
import { GameRenderer } from './renderer';
import { createSeededRng, getDailySeed } from './rng';
import { SpatialGrid } from './spatialGrid';
import { persistSave } from './storage';
import type {
  AimMode,
  AltarEvent,
  AttackFlare,
  BannerAlert,
  BiomeHazard,
  BossHudInfo,
  Corpse,
  Crate,
  DungeonMapDefinition,
  DungeonMapId,
  EchoClone,
  Enemy,
  EnemyKind,
  FloatingText,
  GameCallbacks,
  GamePhase,
  GameRunMode,
  GameSettings,
  HazardZone,
  HeroClassId,
  MetaUpgradeId,
  Particle,
  Pickup,
  Player,
  Projectile,
  QualityLevel,
  RelicChoice,
  RelicId,
  RunModifiers,
  SaveData,
  Shockwave,
  UpgradeChoice,
  UpgradeId,
  XpOrb,
} from './types';
import {
  UPGRADE_MAP,
  createInitialUpgradeLevels,
  rollUpgradeChoices,
} from './upgrades';
import { VfxSystem } from './vfxSystem';
import { WaveDirector } from './waveDirector';

export interface RenderState {
  phase: GamePhase;
  time: number;
  menuTime: number;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  lowHpPulse: number;
  overdriveActive: boolean;
  map: DungeonMapDefinition;
  player: Player;
  echos: EchoClone[];
  hazards: HazardZone[];
  biomeHazards: BiomeHazard[];
  crates: Crate[];
  altar: AltarEvent | null;
  shockwaves: Shockwave[];
  projectiles: Projectile[];
  enemies: Enemy[];
  xpOrbs: XpOrb[];
  pickups: Pickup[];
  particles: Particle[];
  corpses: Corpse[];
  flares: AttackFlare[];
  floatingTexts: FloatingText[];
  aimMode: AimMode;
  mouseWorldX: number;
  mouseWorldY: number;
  mouseActive: boolean;
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: GameRenderer;
  private input: InputHandler;
  private sound: SoundEngine;
  private callbacks: GameCallbacks;
  private resizeObserver: ResizeObserver;

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private snapshotTimer = 0;
  private nextEntityId = 1;
  /** A still scene (pause, menus) is drawn once, then only when this is set. */
  private needsRender = true;

  private fps = 0;
  private fpsFrames = 0;
  private fpsTime = 0;
  private slowSeconds = 0;
  private autoQuality: QualityLevel = 'high';

  private viewWidth = 1280;
  private viewHeight = 720;

  private phase: GamePhase = 'menu';
  private runId = 0;
  private endless = false;
  private runMode: GameRunMode = 'standard';
  private dailySeed = getDailySeed();
  private runRng: () => number = Math.random;
  private time = 0;
  private menuTime = 0;
  private score = 0;
  private kills = 0;
  private bossesKilled = 0;
  private bonusShardsEarned = 0;
  private lastRunShards = 0;
  private isNewRecord = false;
  private hitstopTimer = 0;

  private combo = 0;
  private comboTimer = 0;
  private overdriveCharge = 0;
  private overdriveTimer = 0;
  private rerollsLeft = BASE_REROLLS_PER_RUN;

  private waveDirector: WaveDirector;
  private altars: AltarSystem;
  private vfx: VfxSystem;
  private readonly enemyGrid = new SpatialGrid<Enemy>(ARENA_WIDTH, ARENA_HEIGHT, 96);

  private cameraX = ARENA_WIDTH / 2;
  private cameraY = ARENA_HEIGHT / 2;
  private shakeIntensity = 0;
  private menuPulseTimer = 1.4;

  private player: Player;
  private echos: EchoClone[] = [];
  private hazards: HazardSystem;
  private biomeHazards: BiomeHazardSystem;
  private crates: CrateSystem;
  private loot: LootSystem;
  private combatContext: HeroCombatContext;
  private projectiles: Projectile[] = [];
  private enemies: Enemy[] = [];
  /** Queued AoE/thorns/spread hits flushed after entity loops exit to prevent splice re-entrancy. */
  private deferredHits: Array<{
    enemy: Enemy;
    damage: number;
    fromEcho: boolean;
    isCrit: boolean;
    color?: string;
    armorPiercing: boolean;
    burnDuration?: number;
  }> = [];
  private upgradeLevels: Record<UpgradeId, number> = createInitialUpgradeLevels();
  private upgradeChoices: UpgradeChoice[] = [];
  private relicChoices: RelicChoice[] = [];
  private ownedRelics: RelicId[] = [];
  private runMods: RunModifiers = createDefaultRunModifiers();
  private banner: BannerAlert | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    container: HTMLElement,
    images: GameImages,
    private save: SaveData,
    callbacks: GameCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;

    this.sound = new SoundEngine();
    this.renderer = new GameRenderer(canvas, images, () => {
      this.needsRender = true;
    });
    this.applySettings();
    this.vfx = new VfxSystem(() => this.renderer.particleDensity);
    this.waveDirector = new WaveDirector({
      getTime: () => this.time,
      getEnemyCount: () => this.enemies.length,
      hasActiveBoss: () =>
        this.enemies.some((e) => e.kind === 'boss' || e.kind === 'miniboss'),
      isEndless: () => this.endless,
      getMap: () => this.getCurrentMap(),
      getPlayerPos: () => this.player,
      rng: () => this.runRng(),
      spawnEnemy: (kind) => this.spawnEnemy(kind),
      spawnEnemyAt: (kind, x, y) => this.spawnEnemyAt(kind, x, y),
      spawnBoss: (kind, name) => this.spawnBoss(kind, name),
      showBanner: (alert) => {
        if (!this.banner) this.banner = alert;
      },
    });
    this.altars = new AltarSystem({
      nextId: () => this.nextEntityId++,
      getPlayer: () => this.player,
      getPillars: () => this.getCurrentMap().pillars,
      getTime: () => this.time,
      rng: () => this.runRng(),
      onClaimed: (altar) => this.claimAltar(altar),
      showBanner: (text, subtext, color) => {
        this.banner = { text, subtext, color, life: 3.0 };
      },
    });
    this.crates = new CrateSystem({
      nextId: () => this.nextEntityId++,
      spawnBurst: (x, y, color, count, speed) => this.spawnBurst(x, y, color, count, speed),
      spawnXpOrb: (x, y, vx, vy, value) => this.loot.spawnXpOrb(x, y, vx, vy, value),
      spawnPickup: (x, y, kind) => this.loot.spawnPickup(x, y, kind),
      playHit: (killed) => this.sound.playHit(killed),
    });
    this.loot = new LootSystem({
      nextId: () => this.nextEntityId++,
      getPlayer: () => this.player,
      canLevelUp: () => this.phase === 'playing',
      onScore: (points) => {
        this.score += points;
      },
      onBonusShards: (amount) => {
        this.bonusShardsEarned += amount;
      },
      onLevelUp: () => this.triggerLevelUp(),
      spawnShockwave: (x, y, r, color, lw) => this.spawnShockwave(x, y, r, color, lw),
      spawnFloatingText: (x, y, t, color, size) => this.spawnFloatingText(x, y, t, color, size),
      playXp: () => this.sound.playXp(),
      playPickup: () => this.sound.playPickup(),
    });
    this.biomeHazards = new BiomeHazardSystem({
      nextId: () => this.nextEntityId++,
      getPlayer: () => this.player,
      getEnemies: () => this.enemies,
      damageEnemy: (e, dmg, fromEcho, isCrit, color, pierce) =>
        this.damageEnemy(e, dmg, fromEcho, isCrit, color, pierce),
      damagePlayer: (amt, fx, fy) => this.damagePlayer(amt, fx, fy),
      spawnShockwave: (x, y, r, color, lw) => this.spawnShockwave(x, y, r, color, lw),
      spawnBurst: (x, y, color, count, speed) => this.spawnBurst(x, y, color, count, speed),
    });
    this.hazards = new HazardSystem({
      nextId: () => this.nextEntityId++,
      getPlayer: () => this.player,
      getEnemies: () => this.enemies,
      damageEnemy: (e, dmg, fromEcho, isCrit, color, pierce) =>
        this.damageEnemy(e, dmg, fromEcho, isCrit, color, pierce),
      damageCratesInRadius: (x, y, r, dmg) => this.crates.damageInRadius(x, y, r, dmg),
      spawnShockwave: (x, y, r, color, lw) => this.spawnShockwave(x, y, r, color, lw),
      spawnBurst: (x, y, color, count, speed) => this.spawnBurst(x, y, color, count, speed),
      spawnDust: (x, y, count, color) => this.spawnDust(x, y, count, color),
      spawnFlare: (x, y, a, r, color, kind) => this.spawnFlare(x, y, a, r, color, kind),
      spawnFloatingText: (x, y, t, color, size) => this.spawnFloatingText(x, y, t, color, size),
      playEchoBlast: () => this.sound.playEchoBlast(),
    });
    this.player = this.createPlayer();
    const engineSelf = this;
    this.combatContext = {
      get player() {
        return engineSelf.player;
      },
      get enemies() {
        return engineSelf.enemies;
      },
      spawnProjectile: (ox, oy, a, dmg, isEcho, pierce, extra) =>
        this.spawnPlayerProjectile(ox, oy, a, dmg, isEcho, pierce, extra),
      spawnFirePool: (x, y, r, dmg, dur) => this.hazards.spawnFirePool(x, y, r, dmg, dur),
      spawnFrostFlask: (x, y, dmg, max) => this.hazards.spawnFrostFlask(x, y, dmg, max),
      detonateVoidMark: (enemy) => this.detonateVoidMark(enemy),
      queueEnemyHit: (enemy, damage, color, armorPiercing, burnDuration) =>
        this.deferredHits.push({
          enemy,
          damage,
          fromEcho: false,
          isCrit: false,
          color,
          armorPiercing,
          burnDuration,
        }),
      damageEnemy: (e, dmg, fromEcho, isCrit, color, pierce) =>
        this.damageEnemy(e, dmg, fromEcho, isCrit, color, pierce),
      damageCratesInRadius: (x, y, r, dmg) => this.crates.damageInRadius(x, y, r, dmg),
      clearEnemyBullets: (x, y, r) => this.clearEnemyBullets(x, y, r),
      spawnShockwave: (x, y, r, color, lw) => this.spawnShockwave(x, y, r, color, lw),
      spawnBurst: (x, y, color, count, speed) => this.spawnBurst(x, y, color, count, speed),
      spawnDust: (x, y, count, color) => this.spawnDust(x, y, count, color),
      spawnFlare: (x, y, a, r, color, kind) => this.spawnFlare(x, y, a, r, color, kind),
      spawnFloatingText: (x, y, t, color, size) => this.spawnFloatingText(x, y, t, color, size),
      addShake: (amt) => this.addShake(amt),
      playShoot: (isEcho) => this.sound.playShoot(isEcho),
      playDash: () => this.sound.playDash(),
      playHit: (killed) => this.sound.playHit(killed),
      playPickup: () => this.sound.playPickup(),
      playEchoBlast: () => this.sound.playEchoBlast(),
      playOverdrive: () => this.sound.playOverdrive(),
    };

    this.input = new InputHandler(container, {
      onDashPressed: () => {
        if (this.phase === 'playing') {
          this.sound.unlock();
          this.triggerDash();
        }
      },
      onSkillPressed: () => {
        if (this.phase === 'playing') {
          this.sound.unlock();
          this.triggerSignatureSkill();
        }
      },
      onOverdrivePressed: () => {
        if (this.phase === 'playing') {
          this.sound.unlock();
          this.activateOverdrive();
        }
      },
      onRerollPressed: () => {
        if (this.phase === 'levelup') {
          this.rerollUpgrades();
        }
      },
      onPausePressed: () => {
        if (this.phase === 'playing') {
          this.setPaused(true);
        } else if (this.phase === 'paused') {
          this.setPaused(false);
        } else if (this.phase === 'relic') {
          this.skipRelic();
        } else if (
          this.phase === 'heroes' ||
          this.phase === 'maps' ||
          this.phase === 'shrine' ||
          this.phase === 'records' ||
          this.phase === 'settings'
        ) {
          this.returnToMenu();
        }
      },
      onConfirmPressed: () => {
        if (
          this.phase === 'menu' ||
          this.phase === 'maps' ||
          this.phase === 'shrine' ||
          this.phase === 'gameover' ||
          this.phase === 'victory'
        ) {
          this.startNewRun();
        } else if (this.phase === 'paused') {
          this.setPaused(false);
        }
      },
      onSelectUpgrade: (index: number) => {
        if (this.phase === 'levelup' && this.upgradeChoices[index]) {
          this.selectUpgrade(this.upgradeChoices[index].id);
        } else if (this.phase === 'relic' && this.relicChoices[index]) {
          this.selectRelic(this.relicChoices[index].id);
        }
      },
    });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.handleResize();

    this.emitSnapshot();
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private getCurrentMap(): DungeonMapDefinition {
    return DUNGEON_MAP_BY_ID[this.save.selectedMap];
  }

  private createPlayer(): Player {
    return createInitialPlayer(this.save, this.getCurrentMap());
  }

  private calcXpToNext(level: number): number {
    return calcXpToNext(level);
  }

  private handleResize(): void {
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(320, Math.floor(rect.width));
    const height = Math.max(240, Math.floor(rect.height));
    this.viewWidth = width;
    this.viewHeight = height;
    this.renderer.resize(width, height);
    this.needsRender = true;
  }

  // ── Public Controls & Navigation ─────────────────────────────────────────

  public setPhase(
    next: 'menu' | 'heroes' | 'maps' | 'shrine' | 'records' | 'settings'
  ): void {
    this.sound.unlock();
    this.phase = next;
    this.sound.setBgmIntensity(false);
    this.emitSnapshot();
  }

  public startNewRun(mode: GameRunMode = 'standard'): void {
    this.sound.unlock();
    this.sound.setBgmIntensity(true);
    const map = this.getCurrentMap();
    this.phase = 'playing';
    this.input.clearMouseState();
    this.runId = Date.now();
    this.runMode = mode;
    this.dailySeed = getDailySeed();
    this.runRng = mode === 'daily' ? createSeededRng(this.dailySeed) : Math.random;
    this.endless = false;
    this.time = 0;
    this.score = 0;
    this.kills = 0;
    this.bossesKilled = 0;
    this.bonusShardsEarned = 0;
    this.lastRunShards = 0;
    this.isNewRecord = false;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.overdriveCharge = 0;
    this.overdriveTimer = 0;
    this.rerollsLeft = BASE_REROLLS_PER_RUN;

    this.waveDirector.reset();
    this.altars.reset();

    this.player = this.createPlayer();
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;

    this.echos = [];
    this.hazards.reset();
    this.biomeHazards.reset();
    this.crates.reset();
    this.vfx.reset();
    this.loot.reset();
    this.projectiles = [];
    this.enemies = [];
    this.deferredHits = [];
    this.upgradeLevels = createInitialUpgradeLevels();
    this.upgradeChoices = [];
    this.relicChoices = [];
    this.ownedRelics = [];
    this.runMods = createDefaultRunModifiers();
    this.banner = {
      text: mode === 'daily' ? `THỬ THÁCH NGÀY · ${this.dailySeed}` : map.name.toUpperCase(),
      subtext: `Click trái Đánh · Chuột phải / F ${HERO_CLASS_MAP[this.player.classId].skill.name} · SPACE Dash`,
      color: mode === 'daily' ? '#f0cf88' : map.accent,
      life: 2.8,
    };

    for (let i = 0; i < 4; i++) {
      this.spawnEnemy('chaser', 380 + i * 28);
    }
    // Populate arena with breakable wooden loot crates & biome-specific floor hazards
    this.crates.populate(this.player, map.pillars, 12);
    this.biomeHazards.populate(map, map.pillars, () => this.runRng());

    this.save.totalRuns += 1;
    persistSave(this.save);
    this.emitSnapshot();
  }

  public continueEndless(): void {
    if (this.phase !== 'victory') return;
    this.sound.unlock();
    this.sound.setBgmIntensity(true);
    this.endless = true;
    this.phase = 'playing';
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
    this.waveDirector.scheduleNextEndlessBoss(this.time);
    this.banner = {
      text: 'ENDLESS MODE',
      subtext: 'Kẻ địch tăng sức mạnh không giới hạn',
      color: '#e8b954',
      life: 3.0,
    };
    this.emitSnapshot();
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.input.clearMouseState();
    this.sound.setBgmIntensity(false);
    this.echos = [];
    this.hazards.reset();
    this.biomeHazards.reset();
    this.crates.reset();
    this.vfx.reset();
    this.altars.reset();
    this.loot.reset();
    this.projectiles = [];
    this.enemies = [];
    this.deferredHits = [];
    this.relicChoices = [];
    this.ownedRelics = [];
    this.runMods = createDefaultRunModifiers();
    this.banner = null;
    this.combo = 0;
    this.comboTimer = 0;
    this.overdriveCharge = 0;
    this.overdriveTimer = 0;
    this.player = this.createPlayer();
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;
    this.emitSnapshot();
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') {
      this.phase = 'paused';
      this.input.clearMouseState();
      this.sound.setBgmIntensity(false);
      this.emitSnapshot();
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      this.input.clearMouseState();
      this.sound.setBgmIntensity(true);
      this.lastFrameTime = performance.now();
      this.emitSnapshot();
    }
  }

  public getSave(): SaveData {
    return {
      ...this.save,
      unlockedClasses: [...this.save.unlockedClasses],
      clearedMaps: [...this.save.clearedMaps],
      metaLevels: { ...this.save.metaLevels },
    };
  }

  public applyCloudSave(next: SaveData): void {
    this.save = next;
    this.applySettings();
    if (this.phase !== 'playing') {
      this.player = this.createPlayer();
    }
    this.emitSnapshot();
  }

  public updateSettings(patch: Partial<GameSettings>): void {
    this.sound.unlock();
    Object.assign(this.save, patch);
    if (patch.quality === 'auto') this.autoQuality = 'high';
    if (patch.screenShake === false) this.shakeIntensity = 0;
    this.applySettings();
    if (patch.masterVolume !== undefined || patch.sfxVolume !== undefined) {
      this.sound.playPickup(); // let the player hear the new level
    }
    persistSave(this.save);
    this.emitSnapshot();
  }

  private applySettings(): void {
    const s = this.save;
    this.sound.setVolumes(
      s.masterVolume,
      s.muted ? 0 : s.sfxVolume,
      s.bgmMuted ? 0 : s.bgmVolume
    );
    this.renderer.setQuality(s.quality === 'auto' ? this.autoQuality : s.quality);
  }

  public selectHeroClass(classId: HeroClassId): void {
    if (!this.save.unlockedClasses.includes(classId)) return;
    this.sound.unlock();
    this.save.selectedClass = classId;
    persistSave(this.save);
    if (this.phase !== 'playing') {
      this.player = this.createPlayer();
    }
    this.sound.playXp();
    this.emitSnapshot();
  }

  public unlockHeroClass(classId: HeroClassId): void {
    if (this.save.unlockedClasses.includes(classId)) {
      this.selectHeroClass(classId);
      return;
    }
    const def = HERO_CLASS_MAP[classId];
    if (!def || this.save.soulShards < def.unlockCost) return;
    this.sound.unlock();
    this.save.soulShards -= def.unlockCost;
    this.save.unlockedClasses.push(classId);
    this.save.selectedClass = classId;
    persistSave(this.save);
    if (this.phase !== 'playing') {
      this.player = this.createPlayer();
    }
    this.sound.playLevelUp();
    this.emitSnapshot();
  }

  public selectMap(mapId: DungeonMapId): void {
    this.sound.unlock();
    this.save.selectedMap = mapId;
    persistSave(this.save);
    if (this.phase !== 'playing') {
      this.player = this.createPlayer();
    }
    this.sound.playXp();
    this.emitSnapshot();
  }

  public buyMetaUpgrade(id: MetaUpgradeId): void {
    this.sound.unlock();
    const def = META_UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const current = this.save.metaLevels[id] ?? 0;
    if (current >= def.maxLevel) return;
    const cost = getMetaUpgradeCost(def, current);
    if (this.save.soulShards < cost) return;

    this.save.soulShards -= cost;
    this.save.metaLevels[id] = current + 1;
    persistSave(this.save);
    if (this.phase !== 'playing') {
      this.player = this.createPlayer();
    }
    this.sound.playLevelUp();
    this.emitSnapshot();
  }

  public resetMetaUpgrades(): void {
    const refund = getTotalMetaSpent(this.save.metaLevels);
    if (refund <= 0) return;
    this.save.soulShards += refund;
    this.save.metaLevels = createInitialMetaLevels();
    persistSave(this.save);
    if (this.phase !== 'playing') {
      this.player = this.createPlayer();
    }
    this.sound.playPickup();
    this.emitSnapshot();
  }

  public triggerSignatureSkill(): void {
    const p = this.player;
    if (this.phase !== 'playing' || p.skillTimer > 0) return;

    if (this.save.aimMode === 'mouse' && this.input.mouseActive) {
      const worldX = this.input.mouseX + this.cameraX - this.viewWidth / 2;
      const worldY = this.input.mouseY + this.cameraY - this.viewHeight / 2;
      p.angle = Math.atan2(worldY - p.y, worldX - p.x);
    }

    p.skillTimer = p.skillMaxCooldown;
    p.castTimer = 1;
    p.squashX = 1.26;
    p.squashY = 0.78;
    const hero = HERO_CLASS_MAP[p.classId];

    COMBAT_STRATEGIES[p.attack].triggerSkill(this.combatContext);
    this.spawnBurst(p.x, p.y, hero.accent, 14, 240);
    this.crates.damageInRadius(p.x, p.y, 195, p.damage * 2);
    this.spawnFloatingText(p.x, p.y - 38, `${hero.skill.name.toUpperCase()}!`, hero.accent, 15);
    this.emitSnapshot();
  }

  public activateOverdrive(): void {
    if (this.phase !== 'playing') return;
    if (this.overdriveTimer > 0 || this.overdriveCharge < 100) return;

    this.overdriveCharge = 0;
    this.overdriveTimer = OVERDRIVE_DURATION_SECONDS;
    this.player.dashCharges = this.player.dashMaxCharges;
    this.player.dashRechargeTimer = 0;
    this.player.skillTimer = 0; // Reset signature skill too!
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.7);
    this.spawnShockwave(this.player.x, this.player.y, 210, COLORS.overdrive, 5);
    this.spawnBurst(this.player.x, this.player.y, COLORS.overdrive, 20, 260);
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 36,
      'CHRONO OVERDRIVE!',
      '#f0cf88',
      18
    );
    this.addShake(10);
    this.sound.playOverdrive();
    this.emitSnapshot();
  }

  public rerollUpgrades(): void {
    if (this.phase !== 'levelup' || this.rerollsLeft <= 0) return;
    this.rerollsLeft -= 1;
    const next = rollUpgradeChoices(
      this.upgradeLevels,
      this.player.classId,
      3,
      () => this.runRng()
    );
    if (next.length > 0) {
      this.upgradeChoices = next;
    }
    this.sound.playDash();
    this.emitSnapshot();
  }

  public selectRelic(id: RelicId): void {
    if (this.phase !== 'relic') return;
    const def = RELIC_MAP[id];
    if (!def || this.ownedRelics.includes(id)) return;

    def.apply(this.player, this.runMods);
    this.ownedRelics.push(id);
    this.relicChoices = [];
    this.phase = 'playing';
    this.sound.setBgmIntensity(true);
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.5);
    this.spawnShockwave(this.player.x, this.player.y, 200, def.accent, 5);
    this.spawnBurst(this.player.x, this.player.y, def.accent, 18, 250);
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 36,
      `${def.title.toUpperCase()}!`,
      def.accent,
      17
    );
    this.sound.playOverdrive();
    this.emitSnapshot();
  }

  public skipRelic(): void {
    if (this.phase !== 'relic') return;
    this.bonusShardsEarned += 30;
    this.relicChoices = [];
    this.phase = 'playing';
    this.sound.setBgmIntensity(true);
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.4);
    this.spawnFloatingText(this.player.x, this.player.y - 32, '+30 ◈ BỎ QUA CỔ VẬT', '#f0cf88', 15);
    this.sound.playPickup();
    this.emitSnapshot();
  }

  public selectUpgrade(id: UpgradeId): void {
    if (this.phase !== 'levelup') return;
    const def = UPGRADE_MAP[id];
    if (!def) return;

    def.apply(this.player);
    this.upgradeLevels[id] += 1;
    this.upgradeChoices = [];
    this.phase = 'playing';
    this.sound.setBgmIntensity(true);
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.45);
    this.spawnShockwave(
      this.player.x,
      this.player.y,
      def.rarity === 'evolution' ? 190 : 130,
      def.accent,
      def.rarity === 'evolution' ? 6 : 4
    );
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 32,
      `${def.title.toUpperCase()}!`,
      def.accent,
      def.rarity === 'evolution' ? 18 : 16
    );
    this.sound.playXp();

    if (this.player.xp >= this.player.xpToNext) {
      this.triggerLevelUp();
    } else {
      this.emitSnapshot();
    }
  }

  // ── Game Loop ────────────────────────────────────────────────────────────

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const elapsed = now - this.lastFrameTime;
    // Every drawn frame costs the graphics card about the same, so skip the
    // refreshes nobody needs: fast screens, and the slow title backdrop
    const half = this.phase === 'menu' || this.save.fpsLimit === 30;
    if (elapsed < (half ? MIN_FRAME_MS_30 : MIN_FRAME_MS)) return;
    this.lastFrameTime = now;
    const dt = Math.min(elapsed / 1000, MAX_DT);

    if (this.phase === 'menu') {
      this.updateMenu(dt);
    } else if (this.phase === 'playing') {
      this.trackFps(elapsed);
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateVisualOnly(dt * 0.35);
      } else {
        this.updatePlaying(dt);
      }
      this.snapshotTimer += dt;
      if (this.snapshotTimer >= 0.08) {
        this.snapshotTimer = 0;
        this.emitSnapshot();
      }
    } else {
      if (this.shakeIntensity <= 0 && !this.needsRender) return;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 28);
    }

    this.needsRender = false;
    this.render();
  };

  /** Counts real FPS and, on "auto" quality, steps down after 3 slow seconds. */
  private trackFps(elapsedMs: number): void {
    if (elapsedMs > 1000) return; // the tab was in the background
    this.fpsFrames += 1;
    this.fpsTime += elapsedMs;
    if (this.fpsTime < 1000) return;
    this.fps = Math.round((this.fpsFrames * 1000) / this.fpsTime);
    this.fpsFrames = 0;
    this.fpsTime = 0;

    const slow = this.fps < this.save.fpsLimit * 0.8;
    this.slowSeconds = slow ? this.slowSeconds + 1 : 0;
    if (
      this.save.quality === 'auto' &&
      this.slowSeconds >= 3 &&
      this.autoQuality !== 'low'
    ) {
      this.autoQuality = this.autoQuality === 'high' ? 'medium' : 'low';
      this.slowSeconds = 0;
      this.renderer.setQuality(this.autoQuality);
    }
  }

  private updateMenu(dt: number): void {
    this.menuTime += dt;
    const centerX = ARENA_WIDTH / 2;
    const centerY = ARENA_HEIGHT / 2;
    this.player.x = centerX + Math.cos(this.menuTime * 0.55) * 180;
    this.player.y = centerY + Math.sin(this.menuTime * 0.55) * 105;
    this.player.angle = Math.atan2(
      Math.cos(this.menuTime * 0.55) * 105,
      -Math.sin(this.menuTime * 0.55) * 180
    );
    const targetFace = Math.cos(this.player.angle) < -0.12 ? -1 : 1;
    this.player.facingScale +=
      (targetFace - this.player.facingScale) * (1 - Math.exp(-12 * dt));
    this.cameraX = centerX;
    this.cameraY = centerY;

    this.player.trail.push({
      x: this.player.x,
      y: this.player.y,
      life: 0.3, // starts half faded: copies this close together add up
      maxLife: 0.8,
      angle: this.player.angle,
    });
    for (let i = this.player.trail.length - 1; i >= 0; i--) {
      this.player.trail[i].life -= dt;
      if (this.player.trail[i].life <= 0) {
        this.player.trail.splice(i, 1);
      }
    }

    this.menuPulseTimer -= dt;
    if (this.menuPulseTimer <= 0) {
      this.menuPulseTimer = 1.9;
      this.spawnShockwave(
        this.player.x,
        this.player.y,
        140,
        this.getCurrentMap().accent,
        2.5
      );
    }

    this.vfx.update(dt, false);
  }

  private updateVisualOnly(dt: number): void {
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 24);
    this.vfx.update(dt, true);
  }

  private updatePlaying(dt: number): void {
    this.time += dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 32);

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
      if (Math.random() < dt * 16) {
        this.spawnDust(
          this.player.x + (Math.random() - 0.5) * 20,
          this.player.y + 6,
          1,
          '#f0cf88'
        );
      }
    }

    if (this.banner) {
      this.banner.life -= dt;
      if (this.banner.life <= 0) this.banner = null;
    }

    this.updatePlayer(dt);
    this.waveDirector.update(dt);
    this.updateEchos(dt);
    this.hazards.update(dt);
    this.biomeHazards.update(dt);
    this.altars.update(dt);
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.flushDeferredHits();
    this.loot.updateXpOrbs(dt);
    this.loot.updatePickups(dt);
    this.crates.update(dt, this.player, this.getCurrentMap().pillars);
    this.vfx.update(dt, true);

    const smooth = 1 - Math.exp(-8.5 * dt);
    this.cameraX += (this.player.x - this.cameraX) * smooth;
    this.cameraY += (this.player.y - this.cameraY) * smooth;

    const halfW = this.viewWidth / 2;
    const halfH = this.viewHeight / 2;
    const margin = 80;
    if (ARENA_WIDTH + margin * 2 > this.viewWidth) {
      this.cameraX = Math.max(
        halfW - margin,
        Math.min(ARENA_WIDTH - halfW + margin, this.cameraX)
      );
    } else {
      this.cameraX = ARENA_WIDTH / 2;
    }
    if (ARENA_HEIGHT + margin * 2 > this.viewHeight) {
      this.cameraY = Math.max(
        halfH - margin,
        Math.min(ARENA_HEIGHT - halfH + margin, this.cameraY)
      );
    } else {
      this.cameraY = ARENA_HEIGHT / 2;
    }
  }

  private resolvePillarCollision(entity: { x: number; y: number; radius: number }): void {
    resolvePillarCollision(entity, this.getCurrentMap().pillars);
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const isOverdrive = this.overdriveTimer > 0;
    const speedMult =
      (isOverdrive ? 1.18 : 1) * this.biomeHazards.getPlayerSpeedFactor(p);
    const rateMult = isOverdrive ? 1.32 : 1;
    const dmgMult = isOverdrive ? 1.18 : 1;

    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt * 5);
    p.castTimer = Math.max(0, p.castTimer - dt * 6);
    p.levelUpGlow = Math.max(0, p.levelUpGlow - dt * 1.4);
    p.skillTimer = Math.max(0, p.skillTimer - dt * (isOverdrive ? 1.4 : 1));
    p.ambushTimer = Math.max(0, p.ambushTimer - dt);

    // Virtual shield regenerates smoothly after avoiding hits
    if (p.maxShieldHp > 0) {
      if (p.shieldRegenDelay > 0) {
        p.shieldRegenDelay = Math.max(0, p.shieldRegenDelay - dt);
      } else if (p.shieldHp < p.maxShieldHp) {
        p.shieldHp = Math.min(p.maxShieldHp, p.shieldHp + p.maxShieldHp * dt * 0.45);
      }
    }

    const sqEase = 1 - Math.exp(-14 * dt);
    p.squashX += (1 - p.squashX) * sqEase;
    p.squashY += (1 - p.squashY) * sqEase;

    const targetFace = Math.cos(p.angle) < -0.12 ? -1 : 1;
    p.facingScale += (targetFace - p.facingScale) * (1 - Math.exp(-18 * dt));

    if (p.dashCharges < p.dashMaxCharges) {
      p.dashRechargeTimer += dt * (isOverdrive ? 1.35 : 1);
      if (p.dashRechargeTimer >= p.dashMaxCooldown) {
        p.dashRechargeTimer -= p.dashMaxCooldown;
        p.dashCharges += 1;
      }
    } else {
      p.dashRechargeTimer = 0;
    }

    const move = this.input.getMoveVector();

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dashSpd = PLAYER_BASE.dashSpeed * p.dashDistanceMult;
      p.vx = p.dashDirX * dashSpd;
      p.vy = p.dashDirY * dashSpd;
      p.trail.push({
        x: p.x,
        y: p.y,
        life: 0.28,
        maxLife: 0.28,
        angle: p.angle,
      });

      COMBAT_STRATEGIES[p.attack].onDashTick?.(this.combatContext, dt);

      if (p.dashTimer <= 0) {
        p.dashHitIds.clear();
        p.squashX = 1.24;
        p.squashY = 0.8;
        this.spawnDust(p.x, p.y + 8, 5, '#b8ab92');
      }
    } else {
      p.vx = move.x * p.speed * speedMult;
      p.vy = move.y * p.speed * speedMult;
      if (Math.hypot(p.vx, p.vy) > 40) {
        p.stepTimer -= dt;
        if (p.stepTimer <= 0) {
          p.stepTimer = 0.23;
          this.spawnDust(p.x + (Math.random() - 0.5) * 10, p.y + 11, 2, '#9e927c');
        }
      } else {
        p.stepTimer = 0.05;
      }
    }

    // Chrono Ranger: standing still charges the bow for stronger piercing shots
    if (p.attack === 'bow') {
      const still = p.dashTimer <= 0 && move.x === 0 && move.y === 0;
      if (still) {
        p.bowCharge = Math.min(1, p.bowCharge + dt * 1.2 * p.bowDrawSpeed);
      } else {
        p.bowCharge = Math.max(0, p.bowCharge - dt * 2.8);
      }
    } else {
      p.bowCharge = 0;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    this.resolvePillarCollision(p);

    clampToArena(p);

    for (let i = p.trail.length - 1; i >= 0; i--) {
      p.trail[i].life -= dt;
      if (p.trail[i].life <= 0) {
        p.trail.splice(i, 1);
      }
    }

    const aimAngle = this.computeAimAngle(move);
    if (aimAngle !== null) {
      p.angle = aimAngle;
    }

    p.fireTimer -= dt;
    const isMeleeOrTrap =
      p.attack === 'blades' || p.attack === 'hammer' || p.attack === 'flask';
    const wantsAttack =
      this.save.aimMode === 'mouse'
        ? this.input.mouseDown || this.input.consumePendingAttack()
        : isMeleeOrTrap
          ? this.findNearestEnemy(
              p.x,
              p.y,
              p.attack === 'flask' ? 380 : 185 + p.projectileCount * 12
            ) !== null
          : this.enemies.length > 0;
    if (p.fireTimer <= 0 && wantsAttack) {
      p.fireTimer = 1 / (p.fireRate * rateMult);
      this.performHeroAttack(
        p.x,
        p.y,
        p.angle,
        Math.round(p.damage * dmgMult),
        false
      );
    } else if (this.save.aimMode === 'mouse' && p.fireTimer > 0) {
      // Drop queued tap when attack is still on cooldown so clicks don't fire late
      this.input.consumePendingAttack();
    }
  }

  private computeAimAngle(move: { x: number; y: number }): number | null {
    if (this.save.aimMode === 'mouse' && this.input.mouseActive) {
      const worldX = this.input.mouseX + this.cameraX - this.viewWidth / 2;
      const worldY = this.input.mouseY + this.cameraY - this.viewHeight / 2;
      return Math.atan2(worldY - this.player.y, worldX - this.player.x);
    }
    const nearest = this.findNearestEnemy(this.player.x, this.player.y, 760);
    if (nearest) {
      return Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x);
    }
    if (move.x !== 0 || move.y !== 0) {
      return Math.atan2(move.y, move.x);
    }
    return null;
  }

  private findNearestEnemy(x: number, y: number, maxRange: number): Enemy | null {
    let best: Enemy | null = null;
    let bestDistSq = maxRange * maxRange;
    for (const e of this.enemies) {
      const dx = e.x - x;
      const dy = e.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = e;
      }
    }
    return best;
  }

  private triggerDash(): void {
    const p = this.player;

    // Void Stalker twist: press Space while an Echo is active to swap places!
    if (p.attack === 'dagger' && p.dashTimer <= 0) {
      for (let i = this.echos.length - 1; i >= 0; i--) {
        const echo = this.echos[i];
        if (!echo.swapUsed && echo.spawnAge > 0.14) {
          echo.swapUsed = true;
          const oldX = p.x;
          const oldY = p.y;
          p.x = echo.x;
          p.y = echo.y;
          echo.x = oldX;
          echo.y = oldY;
          this.resolvePillarCollision(p);
          clampToArena(p);
          p.invulnTimer = Math.max(p.invulnTimer, 0.28);
          p.squashX = 1.24;
          p.squashY = 0.8;
          const swapR = 115 * p.voidSwapRadiusMult;
          this.spawnShockwave(oldX, oldY, 92 * p.voidSwapRadiusMult, '#b494e8', 3.5);
          this.spawnShockwave(p.x, p.y, swapR, '#c4b5fd', 4);
          this.spawnBurst(oldX, oldY, '#b494e8', 10, 180);
          this.spawnBurst(p.x, p.y, '#d6bcfa', 12, 200);
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const e = this.enemies[j];
            if (!e) continue;
            if (e.voidMarkTimer > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= swapR + e.radius) {
              this.detonateVoidMark(e);
            }
          }
          this.sound.playDash();
          return;
        }
      }
    }

    if (p.dashCharges <= 0 || p.dashTimer > 0) return;

    const move = this.input.getMoveVector();
    let dx = move.x;
    let dy = move.y;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(p.angle);
      dy = Math.sin(p.angle);
    }

    p.dashCharges -= 1;
    p.dashDirX = dx;
    p.dashDirY = dy;
    p.dashTimer = PLAYER_BASE.dashDuration;
    p.dashTrailTimer = 0;
    p.dashHitIds.clear();
    p.invulnTimer = Math.max(
      p.invulnTimer,
      PLAYER_BASE.dashDuration + 0.14 + p.dashInvulnBonus
    );
    if (p.ambushCritBonus > 0) {
      p.ambushTimer = 1.4;
    }
    p.squashX = 1.32;
    p.squashY = 0.74;

    this.echos.push({
      id: this.nextEntityId++,
      x: p.x,
      y: p.y,
      angle: Math.atan2(dy, dx),
      timer: PLAYER_BASE.echoDuration,
      duration: PLAYER_BASE.echoDuration,
      radius: PLAYER_BASE.echoBaseRadius * p.echoRadiusMultiplier,
      damage: Math.round(PLAYER_BASE.echoBaseDamage * p.echoDamageMultiplier),
      detonated: false,
      volleyFired: false,
      spawnAge: 0,
      castFlash: 0,
      bowCharge: p.attack === 'bow' ? Math.max(p.bowCharge, p.lastBowCharge) : 0,
      taunt: p.attack === 'hammer',
      icePillar: p.attack === 'flask',
      swapUsed: p.attack === 'dagger' ? false : undefined,
    });

    this.spawnDust(p.x, p.y + 8, 7, '#a8e3d8');
    this.spawnBurst(p.x, p.y, COLORS.echoRing, 10, 170);
    this.sound.playDash();
  }

  private detonateVoidMark(e: Enemy): void {
    const p = this.player;
    e.voidMarkTimer = 0;
    const bonus = Math.round(
      p.damage *
        p.critMultiplier *
        p.voidMarkDamageMult *
        (1.15 + (p.echoDamageMultiplier - 1) * 0.4)
    );
    this.spawnFlare(e.x, e.y, 0, 52, '#c4b5fd', 'mark');
    this.spawnShockwave(e.x, e.y, 78 * p.voidSwapRadiusMult, '#b494e8', 3.5);
    this.spawnBurst(e.x, e.y, '#d6bcfa', 12, 210);
    this.damageEnemy(e, bonus, true, true, '#d8b4fe', true);
    if (p.voidChainMark) {
      let nearest: Enemy | null = null;
      let bestSq = 210 * 210;
      for (const other of this.enemies) {
        if (other.id === e.id || other.voidMarkTimer > 0) continue;
        const dSq = (other.x - e.x) ** 2 + (other.y - e.y) ** 2;
        if (dSq < bestSq) {
          bestSq = dSq;
          nearest = other;
        }
      }
      if (nearest) nearest.voidMarkTimer = p.voidMarkDuration;
    }
    p.dashRechargeTimer = Math.min(p.dashMaxCooldown, p.dashRechargeTimer + p.voidMarkRefund);
    this.addShake(4.5);
  }

  private spawnPlayerProjectile(
    originX: number,
    originY: number,
    angle: number,
    damage: number,
    isEcho: boolean,
    pierceLeft: number,
    extra?: ProjectileExtras
  ): void {
    const p = this.player;
    const { damage: finalDamage, isCrit } = rollPlayerDamage(p, damage, isEcho);
    const speed =
      (isEcho ? p.projectileSpeed * 0.92 : p.projectileSpeed) *
      (extra?.speedMult ?? 1);
    const startX = originX + Math.cos(angle) * 14;
    const startY = originY + Math.sin(angle) * 14;
    const heroAccent = HERO_CLASS_MAP[p.classId].accent;
    if (this.projectiles.length >= MAX_PROJECTILES) {
      const oldest = this.projectiles.findIndex((item) => !item.fromEnemy);
      if (oldest !== -1) this.projectiles.splice(oldest, 1);
    }
    this.projectiles.push({
      id: this.nextEntityId++,
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: extra?.radius ?? (isEcho ? 6.5 : isCrit ? 6.8 : 5.5),
      damage: finalDamage,
      isCrit,
      life: extra?.life ?? 1.25,
      pierceLeft,
      splashRadius: p.splashRadius,
      slowOnHit: p.slowOnHit,
      burnOnHit: p.burnOnHit,
      hitIds: new Set<number>(),
      fromEnemy: false,
      color:
        extra?.color ??
        (isCrit
          ? '#f5d47a'
          : this.overdriveTimer > 0 && !isEcho
            ? COLORS.overdrive
            : isEcho
              ? COLORS.echoBullet
              : heroAccent),
      spawnFirePool: extra?.spawnFirePool,
      bowCharge: extra?.bowCharge,
      appliesVoidMark: extra?.appliesVoidMark,
      armorPiercing: extra?.armorPiercing,
    });
  }

  private performHeroAttack(
    originX: number,
    originY: number,
    baseAngle: number,
    damage: number,
    isEcho: boolean,
    echoBowCharge = 0
  ): void {
    if (!isEcho) {
      this.player.castTimer = 1;
      this.player.squashX = Math.max(this.player.squashX, 1.12);
      this.player.squashY = Math.min(this.player.squashY, 0.91);
    }
    COMBAT_STRATEGIES[this.player.attack].performAttack(
      this.combatContext,
      originX,
      originY,
      baseAngle,
      damage,
      isEcho,
      echoBowCharge
    );
  }

  private clearEnemyBullets(x: number, y: number, radius: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (!proj.fromEnemy) continue;
      if (Math.hypot(proj.x - x, proj.y - y) <= radius) {
        this.spawnBurst(proj.x, proj.y, COLORS.enemyBullet, 4, 110);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateEchos(dt: number): void {
    for (let i = this.echos.length - 1; i >= 0; i--) {
      const echo = this.echos[i];
      echo.timer -= dt;
      echo.spawnAge += dt;
      echo.castFlash = Math.max(0, echo.castFlash - dt * 5);

      if (echo.timer < 0.45 && Math.random() < dt * 28) {
        const a = Math.random() * Math.PI * 2;
        const r = echo.radius * (0.45 + Math.random() * 0.45);
        this.vfx.spawnParticle({
          x: echo.x + Math.cos(a) * r,
          y: echo.y + Math.sin(a) * r,
          vx: -Math.cos(a) * 190,
          vy: -Math.sin(a) * 190,
          size: 2.5,
          life: 0.25,
          maxLife: 0.25,
          color: Math.random() < 0.5 ? COLORS.echoRing : COLORS.echoCore,
          drag: 1.0,
          shape: 'circle',
        });
      }

      if (!echo.volleyFired && echo.timer <= echo.duration * 0.52) {
        echo.volleyFired = true;
        echo.castFlash = 1;
        const target = this.findNearestEnemy(echo.x, echo.y, 700);
        const angle = target
          ? Math.atan2(target.y - echo.y, target.x - echo.x)
          : echo.angle;
        echo.angle = angle;
        this.performHeroAttack(
          echo.x,
          echo.y,
          angle,
          Math.round(this.player.damage * 0.85 * this.player.echoDamageMultiplier),
          true,
          echo.bowCharge ?? 0
        );
        this.spawnShockwave(echo.x, echo.y, 48, COLORS.echoCore, 2);
      }

      // Frost Alchemist Echo acts as a solid ice pillar blocking & chilling enemies
      if (echo.icePillar) {
        for (const e of this.enemies) {
          const dx = e.x - echo.x;
          const dy = e.y - echo.y;
          const minDist = 26 + e.radius;
          const dSq = dx * dx + dy * dy;
          if (dSq < minDist * minDist) {
            const d = Math.sqrt(dSq) || 0.001;
            const push = minDist - d;
            e.x += (dx / d) * push;
            e.y += (dy / d) * push;
            e.slowTimer = Math.max(e.slowTimer, 1.2);
          }
        }
      }

      if (echo.timer <= 0 && !echo.detonated) {
        echo.detonated = true;
        this.echos.splice(i, 1);
        this.detonateEcho(echo, 1);
      }
    }
  }

  private detonateEcho(echo: EchoClone, chainCount: number): void {
    const isChain = chainCount > 1 || Boolean(echo.chainBonus);
    const blastRadius = isChain ? Math.round(echo.radius * 1.25) : echo.radius;
    const blastDamage = isChain ? Math.round(echo.damage * 1.5) : echo.damage;

    this.spawnShockwave(echo.x, echo.y, blastRadius, isChain ? '#f5d47a' : COLORS.echoRing, isChain ? 6 : 5);
    this.spawnShockwave(echo.x, echo.y, blastRadius * 0.72, COLORS.echoCore, 2.5);
    this.spawnBurst(echo.x, echo.y, isChain ? '#f5d47a' : COLORS.echoRing, isChain ? 24 : 18, 290);
    this.spawnBurst(echo.x, echo.y, COLORS.echoCore, 10, 210);
    this.addShake(isChain ? 12 : 9);
    this.sound.playEchoBlast();

    // Strategy hook for class-specific Echo resonance (Pyro pool / Frost freeze)
    COMBAT_STRATEGIES[this.player.attack].onEchoBurst?.(
      this.combatContext,
      echo.x,
      echo.y,
      blastRadius
    );

    // Evolution synergy: Echo detonation shoots an 8-bolt radial nova!
    if (this.player.echoNovaOnDetonate) {
      for (let k = 0; k < 8; k++) {
        const a = (Math.PI * 2 * k) / 8;
        this.spawnPlayerProjectile(
          echo.x,
          echo.y,
          a,
          Math.round(this.player.damage * 1.15),
          true,
          this.player.pierce + 1
        );
      }
    }

    let killsFromEcho = 0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      const dx = e.x - echo.x;
      const dy = e.y - echo.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= blastRadius + e.radius) {
        const knock = dist > 0.01 ? 1 / dist : 0;
        const knockForce = e.kind === 'boss' || e.kind === 'miniboss' ? 45 : 220;
        e.vx += dx * knock * knockForce;
        e.vy += dy * knock * knockForce;
        e.x += dx * knock * (e.kind === 'boss' || e.kind === 'miniboss' ? 4 : 18);
        e.y += dy * knock * (e.kind === 'boss' || e.kind === 'miniboss' ? 4 : 18);

        if (this.player.slowOnHit > 0) e.slowTimer = Math.max(e.slowTimer, this.player.slowOnHit);
        if (this.player.burnOnHit > 0) e.burnTimer = Math.max(e.burnTimer, this.player.burnOnHit);

        const killed = this.damageEnemy(e, blastDamage, true, isChain);
        if (killed) killsFromEcho += 1;
      }
    }

    this.crates.damageInRadius(echo.x, echo.y, blastRadius, blastDamage);
    this.clearEnemyBullets(echo.x, echo.y, blastRadius);

    // ECHO CHAIN REACTION: trigger any nearby living Echo with +50% damage & +25% radius!
    const triggered: EchoClone[] = [];
    for (let i = this.echos.length - 1; i >= 0; i--) {
      const other = this.echos[i];
      if (!other || other.detonated) continue;
      const linkDist = blastRadius + other.radius * 0.45;
      if (Math.hypot(other.x - echo.x, other.y - echo.y) <= linkDist) {
        other.detonated = true;
        other.chainBonus = true;
        this.echos.splice(i, 1);
        triggered.push(other);
      }
    }
    if (triggered.length > 0) {
      this.spawnFloatingText(
        echo.x,
        echo.y - 38,
        `COMBO ECHO ×${chainCount + triggered.length}!`,
        '#ffe28a',
        18
      );
      this.hitstopTimer = 0.04;
      for (const other of triggered) {
        this.detonateEcho(other, chainCount + 1);
      }
    } else if (killsFromEcho >= 4) {
      this.hitstopTimer = 0.035;
      this.spawnFloatingText(
        echo.x,
        echo.y - 24,
        `ECHO ×${killsFromEcho}!`,
        '#f0cf88',
        18
      );
    }
  }

  private claimAltar(altar: AltarEvent): void {
    const p = this.player;
    this.bonusShardsEarned += 20;
    p.hp = Math.min(p.maxHp, p.hp + 35);
    if (p.maxShieldHp > 0) p.shieldHp = p.maxShieldHp;
    this.overdriveCharge = Math.min(100, this.overdriveCharge + 40);
    this.spawnShockwave(altar.x, altar.y, 260, '#f0cf88', 5.5);
    this.spawnBurst(altar.x, altar.y, '#ffe28a', 26, 280);
    this.addShake(9);
    this.sound.playVictory();

    const relics = rollRelicChoices(this.ownedRelics, () => this.runRng(), 3);
    if (relics.length > 0) {
      this.spawnFloatingText(p.x, p.y - 44, '+20 ◈ · +35 HP · CỔ VẬT!', '#ffe28a', 17);
      this.relicChoices = relics;
      this.phase = 'relic';
      this.input.clearMouseState();
      this.sound.setBgmIntensity(false);
      this.emitSnapshot();
    } else {
      this.spawnFloatingText(p.x, p.y - 44, '+20 ◈ · +35 HP · CẤP MỚI!', '#ffe28a', 17);
      this.triggerLevelUp();
    }
  }

  private spawnEnemy(kind: EnemyKind, forceDist?: number): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = forceDist ?? Math.max(this.viewWidth, this.viewHeight) * 0.58 + 60;
    this.spawnEnemyAt(
      kind,
      this.player.x + Math.cos(angle) * dist,
      this.player.y + Math.sin(angle) * dist
    );
  }

  private spawnEnemyAt(kind: EnemyKind, rawX: number, rawY: number): void {
    const map = this.getCurrentMap();
    const arch = ENEMY_ARCHETYPES[kind];
    const hpScale =
      map.enemyHpMult *
      this.runMods.enemyHpMult *
      (1 + this.time * 0.0042 + (this.endless ? (this.time - 300) * 0.006 : 0));
    const speedScale =
      map.enemySpeedMult *
      this.runMods.enemySpeedMult *
      (1 + Math.min(0.45, this.time * 0.0012));
    const x = Math.max(arch.radius + 20, Math.min(ARENA_WIDTH - arch.radius - 20, rawX));
    const y = Math.max(arch.radius + 20, Math.min(ARENA_HEIGHT - arch.radius - 20, rawY));

    const enemy: Enemy = {
      id: this.nextEntityId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: arch.radius,
      hp: Math.round(arch.hp * hpScale),
      maxHp: Math.round(arch.hp * hpScale),
      speed: arch.speed * speedScale,
      damage: Math.round(arch.damage * this.runMods.enemyDmgMult),
      xpValue: arch.xpValue,
      scoreValue: arch.scoreValue,
      hitFlash: 0,
      slowTimer: 0,
      chillStacks: 0,
      freezeTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0.4,
      voidMarkTimer: 0,
      attackTimer: kind === 'shooter' ? 1.4 + Math.random() * 1.1 : 2.2,
      telegraphTimer: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      phase: 0,
      spawnAge: 0,
      castTimer: 0,
      stepTimer: Math.random() * 0.35,
      hitDirX: 0,
      hitDirY: 0,
      squashX: 1,
      squashY: 1,
      facingScale: 1,
    };
    this.resolvePillarCollision(enemy);
    this.enemies.push(enemy);
  }

  private spawnBoss(kind: 'miniboss' | 'boss', name: string): void {
    const map = this.getCurrentMap();
    const arch = ENEMY_ARCHETYPES[kind];
    const angle = Math.random() * Math.PI * 2;
    const x = Math.max(120, Math.min(ARENA_WIDTH - 120, this.player.x + Math.cos(angle) * 440));
    const y = Math.max(120, Math.min(ARENA_HEIGHT - 120, this.player.y + Math.sin(angle) * 440));
    const hpMult =
      map.enemyHpMult *
      this.runMods.enemyHpMult *
      (kind === 'boss' && this.endless
        ? 1 + (this.time - FINAL_BOSS_TIME_SECONDS) * 0.0045
        : 1);

    const boss: Enemy = {
      id: this.nextEntityId++,
      kind,
      name,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: arch.radius,
      hp: Math.round(arch.hp * hpMult),
      maxHp: Math.round(arch.hp * hpMult),
      speed: arch.speed * map.enemySpeedMult * this.runMods.enemySpeedMult,
      damage: Math.round(arch.damage * this.runMods.enemyDmgMult),
      xpValue: arch.xpValue,
      scoreValue: arch.scoreValue,
      hitFlash: 0,
      slowTimer: 0,
      chillStacks: 0,
      freezeTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0.4,
      voidMarkTimer: 0,
      attackTimer: 2.0,
      telegraphTimer: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      phase: 0,
      spawnAge: 0,
      castTimer: 0,
      stepTimer: 0.3,
      hitDirX: 0,
      hitDirY: 0,
      squashX: 1,
      squashY: 1,
      facingScale: 1,
    };
    this.resolvePillarCollision(boss);
    this.enemies.push(boss);

    this.spawnShockwave(boss.x, boss.y, 220, arch.color, 5);
    this.addShake(11);
    this.sound.playBossSpawn();
    this.banner = {
      text: name,
      subtext: kind === 'boss' ? 'FINAL BOSS XUẤT HIỆN!' : 'MINI-BOSS XUẤT HIỆN!',
      color: arch.color,
      life: 3.4,
    };
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    this.enemyGrid.rebuild(this.enemies);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
      e.castTimer = Math.max(0, e.castTimer - dt * 5);
      e.slowTimer = Math.max(0, e.slowTimer - dt);
      e.voidMarkTimer = Math.max(0, e.voidMarkTimer - dt);
      e.spawnAge += dt;

      // Burn DoT ticks
      if (e.burnTimer > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        e.burnTickTimer -= dt;
        if (e.burnTickTimer <= 0) {
          e.burnTickTimer = 0.45;
          const burnDmg = Math.max(
            6,
            Math.round(p.damage * 0.42 * p.pyroBurnDamageMult * p.elementalDmgMult)
          );
          const dead = this.damageEnemy(e, burnDmg, false, false, '#f59e58', true);
          if (dead) continue;
        }
      }

      const eq = 1 - Math.exp(-12 * dt);
      e.squashX += (1 - e.squashX) * eq;
      e.squashY += (1 - e.squashY) * eq;

      // Frozen enemies stop moving and act as solid roadblocks!
      if (e.freezeTimer > 0) {
        e.freezeTimer = Math.max(0, e.freezeTimer - dt);
        e.vx *= Math.exp(-10 * dt);
        e.vy *= Math.exp(-10 * dt);
        e.telegraphTimer = 0;
      } else {
        // Warden Echo taunt draws nearby enemies to chase the Echo
        let targetX = p.x;
        let targetY = p.y;
        if (e.kind !== 'boss') {
          let bestTauntSq = 280 * 280;
          for (const echo of this.echos) {
            if (!echo.taunt) continue;
            const tdx = echo.x - e.x;
            const tdy = echo.y - e.y;
            const tdSq = tdx * tdx + tdy * tdy;
            if (tdSq < bestTauntSq) {
              bestTauntSq = tdSq;
              targetX = echo.x;
              targetY = echo.y;
            }
          }
        }

        const dx = targetX - e.x;
        const dy = targetY - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        const slowMult = e.slowTimer > 0 ? 0.42 : 1;

        const tFace = Math.cos(e.angle) < -0.1 ? -1 : 1;
        e.facingScale += (tFace - e.facingScale) * (1 - Math.exp(-14 * dt));

        if (e.kind === 'shooter') {
          e.angle = Math.atan2(ny, nx);
          const preferred = 290;
          const spd = e.speed * slowMult;
          if (dist > preferred + 40) {
            e.vx += (nx * spd - e.vx) * 5 * dt;
            e.vy += (ny * spd - e.vy) * 5 * dt;
          } else if (dist < preferred - 50) {
            e.vx += (-nx * spd * 0.7 - e.vx) * 5 * dt;
            e.vy += (-ny * spd * 0.7 - e.vy) * 5 * dt;
          } else {
            e.vx += (-ny * spd * 0.65 - e.vx) * 4 * dt;
            e.vy += (nx * spd * 0.65 - e.vy) * 4 * dt;
          }

          e.attackTimer -= dt * slowMult;
          if (e.attackTimer <= 0.45 && e.attackTimer > 0) {
            e.telegraphTimer = 1;
            if (Math.random() < dt * 14) {
              const sa = Math.random() * Math.PI * 2;
              this.vfx.spawnParticle({
                x: e.x + Math.cos(sa) * 32,
                y: e.y - 16 + Math.sin(sa) * 32,
                vx: -Math.cos(sa) * 75,
                vy: -Math.sin(sa) * 75,
                size: 2.5,
                life: 0.25,
                maxLife: 0.25,
                color: '#f0b868',
                drag: 1.5,
                shape: 'circle',
              });
            }
          } else {
            e.telegraphTimer = 0;
          }
          if (e.attackTimer <= 0 && dist < 660) {
            e.attackTimer = 2.45 + Math.random() * 0.5;
            e.castTimer = 1;
            e.squashX = 0.86;
            e.squashY = 1.16;
            const fa = Math.atan2(ny, nx);
            this.fireEnemyBullet(e.x, e.y, fa, 240, 12, 7);
            this.spawnFlare(
              e.x + Math.cos(fa) * 18,
              e.y - 12 + Math.sin(fa) * 18,
              fa,
              22,
              '#e07a38',
              'muzzle'
            );
          }
        } else if (e.kind === 'miniboss' || e.kind === 'boss') {
          this.updateBossBehavior(e, dt * (e.slowTimer > 0 ? 0.62 : 1), nx, ny);
        } else {
          e.angle = Math.atan2(ny, nx);
          const spd = e.speed * slowMult;
          e.vx += (nx * spd - e.vx) * 6 * dt;
          e.vy += (ny * spd - e.vy) * 6 * dt;

          if (e.kind === 'bruiser' || e.kind === 'chaser') {
            e.stepTimer -= dt * slowMult;
            if (e.stepTimer <= 0) {
              e.stepTimer = e.kind === 'bruiser' ? 0.58 : 0.34;
              if (e.kind === 'bruiser') {
                e.squashX = 1.12;
                e.squashY = 0.9;
                this.spawnFlare(e.x, e.y + 10, 0, 26, '#8f7d64', 'stomp');
                this.spawnDust(e.x, e.y + 10, 4, '#8c7e68');
              } else {
                this.spawnDust(e.x, e.y + 8, 1, '#9c8f78');
              }
            }
          }
        }
      }

      this.enemyGrid.forEachNearby(e.x, e.y, e.radius + 54, (other) => {
        if (other.id <= e.id) return;
        const sdx = e.x - other.x;
        const sdy = e.y - other.y;
        const minDist = e.radius + other.radius;
        const dSq = sdx * sdx + sdy * sdy;
        if (dSq > 0 && dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          const eFrozen = e.freezeTimer > 0;
          const oFrozen = other.freezeTimer > 0;
          const push = (minDist - d) * (eFrozen || oFrozen ? 0.78 : 0.35);
          const px = (sdx / d) * push;
          const py = (sdy / d) * push;
          if (eFrozen && !oFrozen) {
            other.x -= px;
            other.y -= py;
          } else if (oFrozen && !eFrozen) {
            e.x += px;
            e.y += py;
          } else {
            e.x += px;
            e.y += py;
            other.x -= px;
            other.y -= py;
          }
        }
      });

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.kind !== 'swarm') {
        this.resolvePillarCollision(e);
      }

      clampToArena(e);

      const pdx = p.x - e.x;
      const pdy = p.y - e.y;
      const pDist = Math.hypot(pdx, pdy);
      if (pDist < p.radius + e.radius - 2) {
        if (e.kind === 'chaser' || e.kind === 'bruiser') {
          this.spawnFlare(
            (p.x + e.x) / 2,
            (p.y + e.y) / 2,
            Math.atan2(pdy, pdx),
            e.kind === 'bruiser' ? 38 : 26,
            '#e6b980',
            'slash'
          );
        }
        this.damagePlayer(e.damage, e.x, e.y);
      }
    }
  }

  private updateBossBehavior(e: Enemy, dt: number, nx: number, ny: number): void {
    const isFinal = e.kind === 'boss';
    e.angle = Math.atan2(ny, nx);

    // Phase 2 transition at 50% HP
    if (!e.enraged && e.hp <= e.maxHp * 0.5) {
      e.enraged = true;
      e.speed *= 1.18;
      this.spawnShockwave(e.x, e.y, 260, '#ff6b5e', 6);
      this.spawnBurst(e.x, e.y, '#ff9a66', 28, 320);
      this.addShake(12);
      this.sound.playBossSpawn();
      this.banner = {
        text: `${e.name ?? 'BOSS'} · PHA II!`,
        subtext: 'Boss nổi giận — tăng tốc & triệu hồi trợ thủ!',
        color: '#ff6b5e',
        life: 2.8,
      };
      const minionCount = isFinal ? 4 : 2;
      for (let m = 0; m < minionCount; m++) {
        const a = (Math.PI * 2 * m) / minionCount;
        this.spawnEnemyAt(
          isFinal ? 'swarm' : 'chaser',
          e.x + Math.cos(a) * 95,
          e.y + Math.sin(a) * 95
        );
      }
    }

    if (e.dashTimer > 0) {
      e.dashTimer -= dt;
      const lungeSpeed = isFinal ? 520 : 410;
      e.vx = e.dashDirX * lungeSpeed;
      e.vy = e.dashDirY * lungeSpeed;
      e.squashX = 1.2;
      e.squashY = 0.85;
      if (Math.random() < dt * 28) {
        this.spawnDust(e.x, e.y + e.radius * 0.35, 2, isFinal ? '#c9564e' : '#d98643');
      }
      return;
    }

    if (e.telegraphTimer > 0) {
      e.telegraphTimer -= dt;
      e.vx *= 0.85;
      e.vy *= 0.85;
      e.squashX = 0.94;
      e.squashY = 1.07;
      if (Math.random() < dt * 22) {
        const a = Math.random() * Math.PI * 2;
        const r = e.radius + 42;
        this.vfx.spawnParticle({
          x: e.x + Math.cos(a) * r,
          y: e.y + Math.sin(a) * r,
          vx: -Math.cos(a) * 140,
          vy: -Math.sin(a) * 140,
          size: 3,
          life: 0.28,
          maxLife: 0.28,
          color: e.phase % 2 === 0 ? '#f0c47a' : '#d9534f',
          drag: 1.5,
          shape: 'circle',
        });
      }
      if (e.telegraphTimer <= 0) {
        e.castTimer = 1;
        if (e.phase % 2 === 0) {
          const count = (isFinal ? 14 : 9) + (e.enraged ? 4 : 0);
          const base = Math.atan2(ny, nx) + (e.enraged ? e.phase * 0.28 : 0);
          for (let k = 0; k < count; k++) {
            const a = base + (Math.PI * 2 * k) / count;
            this.fireEnemyBullet(e.x, e.y, a, (isFinal ? 250 : 210) + (e.enraged ? 35 : 0), 15, 8.5);
          }
          e.squashX = 1.24;
          e.squashY = 0.82;
          this.spawnShockwave(e.x, e.y, e.enraged ? 155 : 120, e.enraged ? '#ff6b5e' : ENEMY_ARCHETYPES[e.kind].color, 3.5);
        } else {
          e.dashDirX = nx;
          e.dashDirY = ny;
          e.dashTimer = isFinal ? 0.42 : 0.34;
          this.spawnDust(e.x, e.y + 12, 8, '#a69274');
          this.addShake(5);
        }
        e.phase += 1;
        e.attackTimer = (isFinal ? 2.1 : 2.7) * (e.enraged ? 0.72 : 1);
      }
      return;
    }

    e.vx += (nx * e.speed - e.vx) * 3.5 * dt;
    e.vy += (ny * e.speed - e.vy) * 3.5 * dt;
    e.attackTimer -= dt;
    if (e.attackTimer <= 0) {
      e.telegraphTimer = isFinal ? 0.65 : 0.72;
      e.dashDirX = nx;
      e.dashDirY = ny;
    }
  }

  private fireEnemyBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    radius: number
  ): void {
    this.projectiles.push({
      id: this.nextEntityId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage,
      isCrit: false,
      life: 3.4,
      pierceLeft: 0,
      splashRadius: 0,
      slowOnHit: 0,
      burnOnHit: 0,
      hitIds: new Set<number>(),
      fromEnemy: true,
      color: COLORS.enemyBullet,
    });
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    const pillars = this.getCurrentMap().pillars;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (
        proj.life <= 0 ||
        proj.x < 12 ||
        proj.x > ARENA_WIDTH - 12 ||
        proj.y < 12 ||
        proj.y > ARENA_HEIGHT - 12
      ) {
        if (proj.spawnFirePool) {
          this.hazards.spawnFirePool(
            proj.x,
            proj.y,
            Math.max(54, proj.splashRadius * 0.95) * p.pyroPoolRadiusMult,
            Math.max(10, Math.round(proj.damage * 0.46)),
            3.2 + p.pyroPoolDurationBonus
          );
          this.spawnShockwave(proj.x, proj.y, Math.max(58, proj.splashRadius), '#e07a38', 2.5);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromEnemy) {
        let blocked = false;
        for (const pillar of pillars) {
          const dx = proj.x - pillar.x;
          const dy = proj.y - pillar.y;
          const r = pillar.radius + proj.radius * 0.5;
          if (dx * dx + dy * dy <= r * r) {
            this.spawnBurst(proj.x, proj.y, '#c9b492', 4, 110);
            this.projectiles.splice(i, 1);
            blocked = true;
            break;
          }
        }
        if (blocked) continue;

        if (COMBAT_STRATEGIES[p.attack].onEnemyBulletBlock?.(this.combatContext, proj)) {
          continue;
        }

        if (Math.hypot(proj.x - p.x, proj.y - p.y) < proj.radius + p.radius - 2) {
          this.damagePlayer(proj.damage, proj.x, proj.y);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      let removed = false;
      // Check breakable wooden crates first
      for (let cIdx = this.crates.items.length - 1; cIdx >= 0; cIdx--) {
        const c = this.crates.items[cIdx];
        const dx = proj.x - c.x;
        const dy = proj.y - c.y;
        const rSum = proj.radius + c.radius;
        if (dx * dx + dy * dy <= rSum * rSum) {
          this.crates.damage(c, proj.damage);
          if (proj.pierceLeft > 0) {
            proj.pierceLeft -= 1;
          } else {
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;

      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (!e || proj.hitIds.has(e.id)) continue;
        const rSum = proj.radius + e.radius;
        const dx = proj.x - e.x;
        const dy = proj.y - e.y;
        if (dx * dx + dy * dy <= rSum * rSum) {
          proj.hitIds.add(e.id);
          if (proj.slowOnHit > 0) e.slowTimer = Math.max(e.slowTimer, proj.slowOnHit);
          if (proj.burnOnHit > 0) e.burnTimer = Math.max(e.burnTimer, proj.burnOnHit);
          if (proj.appliesVoidMark) {
            e.voidMarkTimer = p.voidMarkDuration;
          }
          if (proj.isCrit && p.bowChargeExplode && p.attack === 'bow') {
            p.skillTimer = Math.max(0, p.skillTimer - p.skillMaxCooldown * 0.1);
          }
          if ((proj.bowCharge ?? 0) > 0.7 && p.bowChargeExplode) {
            this.spawnShockwave(proj.x, proj.y, 72, '#8ee0d1', 2.6);
            for (let k = this.enemies.length - 1; k >= 0; k--) {
              const other = this.enemies[k];
              if (!other || other.id === e.id) continue;
              if (Math.hypot(other.x - proj.x, other.y - proj.y) <= 72 + other.radius) {
                this.damageEnemy(other, Math.round(proj.damage * 0.45), true, false, '#8ee0d1', true);
              }
            }
          }
          this.damageEnemy(
            e,
            proj.damage,
            false,
            proj.isCrit,
            undefined,
            proj.armorPiercing
          );

          if (proj.spawnFirePool) {
            this.hazards.spawnFirePool(
              proj.x,
              proj.y,
              Math.max(54, proj.splashRadius * 0.95) * p.pyroPoolRadiusMult,
              Math.max(10, Math.round(proj.damage * 0.46)),
              3.2 + p.pyroPoolDurationBonus
            );
          }

          if (proj.splashRadius > 0) {
            this.spawnShockwave(proj.x, proj.y, proj.splashRadius, '#e07a38', 2);
            const splashDmg = Math.max(6, Math.round(proj.damage * 0.45));
            for (let k = this.enemies.length - 1; k >= 0; k--) {
              const other = this.enemies[k];
              if (other.id === e.id) continue;
              if (Math.hypot(other.x - proj.x, other.y - proj.y) <= proj.splashRadius + other.radius) {
                if (proj.burnOnHit > 0) other.burnTimer = Math.max(other.burnTimer, proj.burnOnHit * 0.7);
                this.damageEnemy(other, splashDmg, false, false, '#f59e58', true);
              }
            }
          }

          this.spawnBurst(proj.x, proj.y, proj.color, proj.isCrit ? 6 : 3, 110);

          if (proj.pierceLeft > 0) {
            proj.pierceLeft -= 1;
          } else {
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;
    }
  }

  private damageEnemy(
    enemy: Enemy,
    amount: number,
    fromEcho: boolean,
    isCrit: boolean,
    customColor?: string,
    armorPiercing = false
  ): boolean {
    const hdx = enemy.x - this.player.x;
    const hdy = enemy.y - this.player.y;
    const hd = Math.hypot(hdx, hdy) || 1;
    const dirX = hdx / hd;
    const dirY = hdy / hd;

    let finalAmount = amount;
    let displayColor = customColor;

    // Bruiser frontal armor reduces ranged frontal hits unless armor-piercing or frozen
    if (
      enemy.kind === 'bruiser' &&
      !armorPiercing &&
      !fromEcho &&
      enemy.freezeTimer <= 0 &&
      this.player.pierce < 2
    ) {
      const hitFromFront = -(dirX * Math.cos(enemy.angle) + dirY * Math.sin(enemy.angle));
      if (hitFromFront > 0.35) {
        finalAmount = Math.max(1, Math.round(finalAmount * 0.75));
        displayColor ??= '#9ca3af';
      }
    }

    // Execute finisher bonus on low-HP non-boss enemies
    if (
      this.player.executeThreshold > 0 &&
      enemy.kind !== 'boss' &&
      enemy.kind !== 'miniboss' &&
      enemy.hp / Math.max(1, enemy.maxHp) <= this.player.executeThreshold
    ) {
      finalAmount = Math.round(finalAmount * 1.4);
      displayColor ??= '#f5c26b';
    }

    // Frozen shatter bonus!
    if (enemy.freezeTimer > 0 && customColor !== '#f59e58' && customColor !== '#ffaa55') {
      enemy.freezeTimer = 0;
      enemy.chillStacks = 0;
      finalAmount = Math.round(finalAmount * (1 + this.player.frostShatterBonus));
      displayColor = '#bceaff';
      this.spawnBurst(enemy.x, enemy.y, '#bceaff', 8, 220);
      this.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 18, 'VỠ BĂNG!', '#c9f0ff', 13);
      if (this.player.frostPermafrost) {
        for (let s = 0; s < 6; s++) {
          const sa = (Math.PI * 2 * s) / 6;
          this.spawnPlayerProjectile(
            enemy.x,
            enemy.y,
            sa,
            Math.round(this.player.damage * 0.7),
            true,
            1,
            { color: '#bceaff', speedMult: 0.95, radius: 5 }
          );
        }
      }
    }

    enemy.hp -= finalAmount;
    enemy.hitFlash = 1;
    enemy.squashX = fromEcho || isCrit ? 1.28 : 1.18;
    enemy.squashY = fromEcho || isCrit ? 0.76 : 0.84;
    enemy.hitDirX = dirX;
    enemy.hitDirY = dirY;

    if (this.save.showDamageNumbers) {
      this.spawnFloatingText(
        enemy.x + (Math.random() - 0.5) * 18,
        enemy.y - enemy.radius - 6,
        isCrit ? `${finalAmount}!` : `${finalAmount}`,
        displayColor ?? (isCrit ? '#f5d47a' : fromEcho ? '#8ee0d1' : '#f4ecd8'),
        isCrit ? 17 : fromEcho ? 15 : 12
      );
    }

    if (enemy.hp <= 0) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) {
        this.enemies.splice(idx, 1);
      }
      this.onEnemyKilled(enemy);
      return true;
    }

    this.sound.playHit(false);
    return false;
  }

  private onEnemyKilled(e: Enemy): void {
    const color = ENEMY_ARCHETYPES[e.kind].color;
    this.kills += 1;

    // Lifesteal proc on melee kills
    if (
      this.player.lifesteal > 0 &&
      this.player.hp < this.player.maxHp &&
      Math.random() < 0.24
    ) {
      const heal = Math.min(this.player.maxHp - this.player.hp, this.player.lifesteal);
      this.player.hp += heal;
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 30,
        `+${Math.ceil(heal)} HP`,
        '#7cd49c',
        12
      );
    }

    this.combo += 1;
    this.comboTimer = COMBO_TIMEOUT_SECONDS;
    const comboMult = Math.min(2.5, 1 + Math.floor(this.combo / 5) * 0.1);
    this.score += Math.round(e.scoreValue * comboMult);

    const isBoss = e.kind === 'boss' || e.kind === 'miniboss';
    if (this.overdriveTimer <= 0) {
      const gain = isBoss ? 45 : e.kind === 'bruiser' ? 12 : e.kind === 'shooter' ? 9 : 4.5;
      const prev = this.overdriveCharge;
      this.overdriveCharge = Math.min(100, this.overdriveCharge + gain);
      if (prev < 100 && this.overdriveCharge >= 100) {
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 44,
          'OVERDRIVE SẴN SÀNG [E]',
          '#f0cf88',
          14
        );
      }
    }

    this.spawnBurst(e.x, e.y, color, isBoss ? 34 : 9, isBoss ? 320 : 180);

    COMBAT_STRATEGIES[this.player.attack].onEnemyKilled?.(this.combatContext, e);
    this.vfx.spawnCorpse({
      kind: e.kind,
      x: e.x,
      y: e.y,
      vx: e.hitDirX * (isBoss ? 65 : 135) + (Math.random() - 0.5) * 40,
      vy: e.hitDirY * (isBoss ? 45 : 95) - 35,
      angle: 0,
      facingScale: e.facingScale,
      radius: e.radius,
      life: isBoss ? 0.85 : 0.38,
      maxLife: isBoss ? 0.85 : 0.38,
      spinDir: e.hitDirX >= 0 ? 1 : -1,
    });
    if (isBoss) {
      this.bossesKilled += 1;
      this.spawnShockwave(e.x, e.y, 260, color, 6);
      this.addShake(16);
      this.hitstopTimer = 0.06;
    }

    this.loot.dropFromEnemy(e);

    this.sound.playHit(true);

    if (e.kind === 'boss' && !this.endless) {
      this.triggerVictory();
    }
  }

  private damagePlayer(amount: number, fromX: number, fromY: number): void {
    const p = this.player;
    if (p.invulnTimer > 0 || this.phase !== 'playing') return;

    // Apply armor mitigation & absorb with virtual shield first
    const mitigated = Math.max(1, Math.round(amount * (1 - p.armor)));
    let remaining = mitigated;
    p.shieldRegenDelay = 7.0 + this.runMods.shieldRegenExtraDelay;
    if (p.shieldHp > 0) {
      const absorbed = Math.min(p.shieldHp, remaining);
      p.shieldHp -= absorbed;
      remaining -= absorbed;
      if (remaining <= 0) {
        this.spawnFloatingText(p.x, p.y - 24, `CHẮN ${Math.ceil(absorbed)}`, '#8ec5e8', 13);
      }
    }

    // Thorns retaliation hurts & pushes back nearby attackers (deferred for safe loop mutation)
    if (p.thorns > 0) {
      this.spawnShockwave(p.x, p.y, 110, '#d98a66', 2.8);
      for (const e of this.enemies) {
        const edx = e.x - p.x;
        const edy = e.y - p.y;
        const ed = Math.hypot(edx, edy) || 1;
        if (ed <= 115 + e.radius) {
          e.vx += (edx / ed) * 190;
          e.vy += (edy / ed) * 190;
          this.deferredHits.push({
            enemy: e,
            damage: p.thorns,
            fromEcho: false,
            isCrit: false,
            color: '#f0a680',
            armorPiercing: true,
          });
        }
      }
    }

    p.hp = Math.max(0, p.hp - remaining);
    p.invulnTimer = PLAYER_BASE.invulnOnHit;
    p.hitFlash = 1;
    p.squashX = 1.28;
    p.squashY = 0.76;
    this.addShake(remaining > 0 ? 10 : 4);
    this.sound.playHurt();

    const dx = p.x - fromX;
    const dy = p.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    p.x += (dx / d) * 14;
    p.y += (dy / d) * 14;
    this.resolvePillarCollision(p);

    if (remaining > 0) {
      this.spawnFloatingText(p.x, p.y - 24, `-${Math.ceil(remaining)}`, COLORS.hpDamage, 17);
    }
    this.spawnBurst(p.x, p.y, remaining > 0 ? COLORS.hpDamage : '#8ec5e8', 12, 200);

    if (p.hp <= 0) {
      this.triggerGameOver();
    } else {
      this.emitSnapshot();
    }
  }

  private triggerLevelUp(): void {
    const p = this.player;
    p.xp -= p.xpToNext;
    p.level += 1;
    p.xpToNext = this.calcXpToNext(p.level);
    p.levelUpGlow = 1;
    this.spawnShockwave(p.x, p.y, 150, '#e8c984', 4);
    this.sound.playLevelUp();

    const choices = rollUpgradeChoices(
      this.upgradeLevels,
      this.player.classId,
      3,
      () => this.runRng()
    );
    if (choices.length === 0) {
      p.hp = Math.min(p.maxHp, p.hp + 30);
      this.score += 500;
      this.spawnFloatingText(p.x, p.y - 30, '+30 HP & +500', '#fde047', 16);
      this.emitSnapshot();
      return;
    }

    this.upgradeChoices = choices;
    this.phase = 'levelup';
    this.input.clearMouseState();
    this.sound.setBgmIntensity(false);
    this.emitSnapshot();
  }

  private computeRunShards(won: boolean): number {
    const base =
      Math.floor(this.kills * 0.45) +
      Math.floor(this.time * 0.25) +
      this.bossesKilled * 35 +
      (won ? 60 : 0) +
      this.bonusShardsEarned;
    const greedMult = 1 + (this.save.metaLevels.greed ?? 0) * 0.15;
    const mapMult = this.getCurrentMap().shardRewardMult;
    return Math.max(5, Math.round(base * greedMult * mapMult * this.runMods.shardMult));
  }

  private triggerVictory(): void {
    this.phase = 'victory';
    this.input.clearMouseState();
    this.sound.setBgmIntensity(false);
    this.score += 2000;
    this.save.wins += 1;
    if (!this.save.clearedMaps.includes(this.save.selectedMap)) {
      this.save.clearedMaps.push(this.save.selectedMap);
    }
    this.recordStats(true);
    this.sound.playVictory();
    this.emitSnapshot();
  }

  private triggerGameOver(): void {
    this.phase = 'gameover';
    this.input.clearMouseState();
    this.sound.setBgmIntensity(false);
    this.recordStats(false);
    this.sound.playGameOver();
    this.emitSnapshot();
  }

  private recordStats(won: boolean): void {
    this.isNewRecord = false;
    if (this.score > this.save.highScore) {
      this.save.highScore = this.score;
      this.isNewRecord = true;
    }
    if (this.time > this.save.bestTime) {
      this.save.bestTime = this.time;
    }
    const earned = this.computeRunShards(won || this.endless);
    const delta = Math.max(0, earned - this.lastRunShards);
    this.lastRunShards = Math.max(this.lastRunShards, earned);
    this.save.soulShards += delta;
    this.save.totalShardsEarned = (this.save.totalShardsEarned ?? 0) + delta;
    persistSave(this.save);

    // Same id after an endless continuation, so one run stays one record
    saveRun({
      id: this.runId,
      heroId: this.player.classId,
      mapId: this.save.selectedMap,
      won: won || this.endless,
      score: this.score,
      time: this.time,
      kills: this.kills,
      level: this.player.level,
      upgrades: { ...this.upgradeLevels },
      mode: this.runMode,
      seed: this.runMode === 'daily' ? this.dailySeed : undefined,
    });
  }

  private addShake(amount: number): void {
    if (!this.save.screenShake) return;
    this.shakeIntensity = Math.min(20, Math.max(this.shakeIntensity, amount));
  }

  private flushDeferredHits(): void {
    let guard = 0;
    while (this.deferredHits.length > 0 && guard < 256) {
      guard += 1;
      const batch = this.deferredHits.splice(0, this.deferredHits.length);
      for (const hit of batch) {
        if (hit.enemy.hp <= 0) continue;
        if (hit.burnDuration) {
          hit.enemy.burnTimer = Math.max(hit.enemy.burnTimer, hit.burnDuration);
        }
        this.damageEnemy(
          hit.enemy,
          hit.damage,
          hit.fromEcho,
          hit.isCrit,
          hit.color,
          hit.armorPiercing
        );
      }
    }
    this.deferredHits.length = 0;
  }

  private spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    lineWidth: number
  ): void {
    this.vfx.spawnShockwave(x, y, maxRadius, color, lineWidth);
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number
  ): void {
    this.vfx.spawnBurst(x, y, color, count, speed);
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    size: number
  ): void {
    this.vfx.spawnFloatingText(x, y, text, color, size);
  }

  private spawnDust(x: number, y: number, count: number, color: string): void {
    this.vfx.spawnDust(x, y, count, color);
  }

  private spawnFlare(
    x: number,
    y: number,
    angle: number,
    radius: number,
    color: string,
    kind: AttackFlare['kind']
  ): void {
    this.vfx.spawnFlare(x, y, angle, radius, color, kind);
  }

  private getActiveBoss(): BossHudInfo | null {
    const boss = this.enemies.find(
      (e) => e.kind === 'boss' || e.kind === 'miniboss'
    );
    if (!boss) return null;
    const map = this.getCurrentMap();
    return {
      name: boss.name ?? (boss.kind === 'boss' ? map.bossNames.final : map.bossNames.mini),
      hp: Math.max(0, Math.round(boss.hp)),
      maxHp: boss.maxHp,
      isFinal: boss.kind === 'boss',
      enraged: boss.enraged,
    };
  }

  private emitSnapshot(): void {
    this.needsRender = true;
    const p = this.player;
    const hero = HERO_CLASS_MAP[p.classId];
    const rechargeProgress =
      p.dashCharges >= p.dashMaxCharges
        ? 1
        : Math.min(1, p.dashRechargeTimer / p.dashMaxCooldown);

    this.callbacks.onSnapshot({
      phase: this.phase,
      fps: this.fps,
      hp: Math.ceil(p.hp),
      maxHp: p.maxHp,
      shieldHp: Math.ceil(p.shieldHp),
      maxShieldHp: p.maxShieldHp,
      armorPct: Math.round(p.armor * 100),
      xp: p.xp,
      xpToNext: p.xpToNext,
      level: p.level,
      time: this.time,
      targetTime: TARGET_SURVIVAL_SECONDS,
      endless: this.endless,
      runMode: this.runMode,
      dailySeed: this.dailySeed,
      score: this.score,
      kills: this.kills,
      wave: this.waveDirector.wave,
      dashCharges: p.dashCharges,
      dashMaxCharges: p.dashMaxCharges,
      dashRechargeProgress: rechargeProgress,
      skillName: hero.skill.name,
      skillIcon: hero.skill.icon,
      skillReadyProgress:
        p.skillMaxCooldown > 0
          ? Math.max(0, Math.min(1, 1 - p.skillTimer / p.skillMaxCooldown))
          : 1,
      skillCooldownLeft: Math.max(0, p.skillTimer),
      heroAttack: p.attack,
      bowCharge: p.bowCharge,
      shieldBlocks: p.shieldBlocks,
      hammerCharged: p.hammerCharged,
      activeFlasks: this.hazards.countFlasks(),
      canSwapEcho:
        p.attack === 'dagger' &&
        this.echos.some((e) => !e.swapUsed && e.spawnAge > 0.14),
      combo: this.combo,
      comboProgress:
        this.combo > 0 ? Math.max(0, this.comboTimer / COMBO_TIMEOUT_SECONDS) : 0,
      overdriveCharge: this.overdriveCharge,
      overdriveActive: this.overdriveTimer > 0,
      overdriveTimer: this.overdriveTimer,
      overdriveDuration: OVERDRIVE_DURATION_SECONDS,
      rerollsLeft: this.rerollsLeft,
      upgradeChoices: this.upgradeChoices,
      upgradeLevels: { ...this.upgradeLevels },
      relicChoices: this.relicChoices,
      ownedRelics: [...this.ownedRelics],
      boss: this.getActiveBoss(),
      banner: this.banner ? { ...this.banner } : null,
      selectedClass: this.save.selectedClass,
      unlockedClasses: [...this.save.unlockedClasses],
      selectedMap: this.save.selectedMap,
      clearedMaps: [...this.save.clearedMaps],
      soulShards: this.save.soulShards,
      lastRunShards: this.lastRunShards,
      metaLevels: { ...this.save.metaLevels },
      highScore: this.save.highScore,
      bestTime: this.save.bestTime,
      wins: this.save.wins,
      totalRuns: this.save.totalRuns,
      isNewRecord: this.isNewRecord,
      masterVolume: this.save.masterVolume,
      sfxVolume: this.save.sfxVolume,
      bgmVolume: this.save.bgmVolume,
      muted: this.save.muted,
      bgmMuted: this.save.bgmMuted,
      brightness: this.save.brightness,
      quality: this.save.quality,
      fpsLimit: this.save.fpsLimit,
      showFps: this.save.showFps,
      aimMode: this.save.aimMode,
      screenShake: this.save.screenShake,
      showDamageNumbers: this.save.showDamageNumbers,
    });
  }

  private render(): void {
    const shakeX =
      this.shakeIntensity > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity : 0;
    const shakeY =
      this.shakeIntensity > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity : 0;
    const hpRatio = this.player.hp / Math.max(1, this.player.maxHp);
    const lowHpPulse =
      this.phase === 'playing' && hpRatio < 0.3
        ? ((0.3 - hpRatio) / 0.3) * (0.65 + 0.35 * Math.sin(this.time * 7))
        : 0;

    const state: RenderState = {
      phase: this.phase,
      time: this.time,
      menuTime: this.menuTime,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX,
      shakeY,
      lowHpPulse,
      overdriveActive: this.overdriveTimer > 0,
      map: this.getCurrentMap(),
      player: this.player,
      echos: this.echos,
      hazards: this.hazards.items,
      biomeHazards: this.biomeHazards.items,
      crates: this.crates.items,
      altar: this.altars.active,
      shockwaves: this.vfx.shockwaves,
      projectiles: this.projectiles,
      enemies: this.enemies,
      xpOrbs: this.loot.xpOrbs,
      pickups: this.loot.pickups,
      particles: this.vfx.particles,
      corpses: this.vfx.corpses,
      flares: this.vfx.flares,
      floatingTexts: this.vfx.floatingTexts,
      aimMode: this.save.aimMode,
      mouseWorldX: this.input.mouseX + this.cameraX - this.viewWidth / 2,
      mouseWorldY: this.input.mouseY + this.cameraY - this.viewHeight / 2,
      mouseActive: this.input.mouseActive,
    };
    const still = this.phase !== 'playing' && this.phase !== 'menu';
    this.renderer.render(state, still);
  }

  public refreshSprites(): void {
    this.renderer.refreshSprites();
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver.disconnect();
    this.input.destroy();
    this.renderer.destroy();
    this.sound.dispose();
  }
}
