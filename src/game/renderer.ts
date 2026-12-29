import {
  bakeGlow,
  bakeShot,
  bakeSprites,
  bakeVignette,
  createLayer,
} from './assets';
import type {
  GameImages,
  GameSprites,
  ShotShape,
  ShotSprite,
  Sprite,
} from './assets';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  COLORS,
  ENEMY_ARCHETYPES,
} from './constants';
import type { RenderState } from './engine';
import { HERO_CLASS_MAP } from './meta';
import type {
  AltarEvent,
  AttackFlare,
  BiomeHazard,
  Corpse,
  CourtyardPillar,
  Crate,
  DungeonMapDefinition,
  EchoClone,
  Enemy,
  HeroClassId,
  Pickup,
  QualityLevel,
} from './types';

interface Brazier {
  x: number;
  y: number;
  phase: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  warm: boolean;
  phase: number;
}

type DrawItem =
  | { y: number; kind: 'pillar'; ref: CourtyardPillar }
  | { y: number; kind: 'crate'; ref: Crate }
  | { y: number; kind: 'corpse'; ref: Corpse }
  | { y: number; kind: 'echo'; ref: EchoClone }
  | { y: number; kind: 'enemy'; ref: Enemy }
  | { y: number; kind: 'player' };

/** `scale` multiplies the screen's native pixel density. */
const QUALITY: Record<
  QualityLevel,
  { scale: number; ambient: boolean; particles: number }
> = {
  high: { scale: 1, ambient: true, particles: 1 },
  medium: { scale: 0.8, ambient: true, particles: 0.7 },
  low: { scale: 0.6, ambient: false, particles: 0.45 },
};

const TAU = Math.PI * 2;
/** The camera may look 80px past the arena wall, plus up to 20px of shake. */
const FLOOR_MARGIN = 100;
const BRAZIER_GLOW_RADIUS = 165;
const HERO_GLOW_RADIUS = 195;
const MAX_CACHED_TEXTS = 240;

/** Weapon tip that lights up on each shot, relative to the sprite size. */
const CAST_POINT: Record<HeroClassId, [number, number]> = {
  ranger: [0.42, -0.46],
  duelist: [0.43, -0.69],
  warden: [0.26, -0.23],
  pyro: [0.34, -0.54],
  frost: [0.37, -0.47],
  void: [0.42, -0.61],
};

/** Keeps a turning sprite from collapsing into a line mid-flip. */
function flipScale(facing: number): number {
  return Math.abs(facing) < 0.18 ? (facing >= 0 ? 0.18 : -0.18) : facing;
}

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private braziers: Brazier[];
  private motes: AmbientMote[];
  private animTime = 0;

  private width = 1;
  private height = 1;
  private dpr = 0;
  private quality = QUALITY.high;
  /** Canvas pixels per world unit. */
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  // Pre-painted pictures, rebuilt only when their input changes
  private sprites!: GameSprites;
  private shots = new Map<string, ShotSprite>();
  private texts = new Map<string, Sprite>();
  private floor: CanvasRenderingContext2D | null = null;
  private brazierGlow!: HTMLCanvasElement;
  private fireGlow!: HTMLCanvasElement;
  private frostGlow!: HTMLCanvasElement;
  private sceneryMap: DungeonMapDefinition | null = null;
  private vignette: HTMLCanvasElement | null = null;
  private dangerVignette!: HTMLCanvasElement;
  private overdriveVignette!: HTMLCanvasElement;
  private heroGlow!: HTMLCanvasElement;
  private castGlow!: HTMLCanvasElement;
  private glowHero: HeroClassId | null = null;
  private softLayer: CanvasRenderingContext2D | null = null;

  /** `onRestored` runs after the graphics driver dropped every canvas. */
  constructor(
    private canvas: HTMLCanvasElement,
    private images: GameImages,
    private onRestored: () => void
  ) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    canvas.addEventListener('contextrestored', this.restore);

    // Warm antique braziers casting amber light pools on the courtyard flagstones
    this.braziers = [
      { x: ARENA_WIDTH / 2 - 220, y: ARENA_HEIGHT / 2 - 150, phase: 0 },
      { x: ARENA_WIDTH / 2 + 220, y: ARENA_HEIGHT / 2 - 150, phase: 1.7 },
      { x: ARENA_WIDTH / 2 - 220, y: ARENA_HEIGHT / 2 + 150, phase: 3.1 },
      { x: ARENA_WIDTH / 2 + 220, y: ARENA_HEIGHT / 2 + 150, phase: 4.6 },
      { x: 460, y: 700, phase: 2.2 },
      { x: 1540, y: 700, phase: 5.0 },
    ];

    // Gentle drifting courtyard embers & pale time-motes
    this.motes = Array.from({ length: 46 }, (_, i) => ({
      x: Math.random() * ARENA_WIDTH,
      y: Math.random() * ARENA_HEIGHT,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 14,
      size: 1.4 + Math.random() * 2.1,
      warm: i % 3 !== 0,
      phase: Math.random() * TAU,
    }));
  }

  public get particleDensity(): number {
    return this.quality.particles;
  }

  public setQuality(level: QualityLevel): void {
    if (this.quality === QUALITY[level]) return;
    this.quality = QUALITY[level];
    this.resize(this.width, this.height);
  }

  public resize(width: number, height: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.scale = dpr * this.quality.scale;
    this.canvas.width = Math.round(width * this.scale);
    this.canvas.height = Math.round(height * this.scale);
    this.vignette = null;
    if (dpr !== this.dpr) {
      this.dpr = dpr;
      this.bake();
    }
  }

  public destroy(): void {
    this.canvas.removeEventListener('contextrestored', this.restore);
  }

  /** Re-bake sprites after progressive background image loads finish. */
  public refreshSprites(): void {
    if (this.dpr <= 0) return;
    this.sprites = bakeSprites(this.images, this.dpr);
    this.sceneryMap = null;
    this.onRestored();
  }

  /** Sleep or a driver reset empties the pictures too, so paint them again. */
  private restore = (): void => {
    this.bake();
    this.onRestored();
  };

  // ── Pre-painted pictures ─────────────────────────────────────────────────

  private bake(): void {
    this.sprites = bakeSprites(this.images, this.dpr);
    this.shots.clear();
    this.texts.clear();
    this.floor = null;
    this.softLayer = null;
    this.sceneryMap = null;
    this.glowHero = null;
    this.vignette = null;
  }

  private prepareScene(state: RenderState): void {
    const { map } = state;
    if (this.sceneryMap !== map) {
      this.sceneryMap = map;
      this.vignette = null;
      this.bakeFloor(map);
      this.brazierGlow = bakeGlow(BRAZIER_GLOW_RADIUS, [
        [0, map.brazierColor],
        [
          0.45,
          map.id === 'crypt'
            ? 'rgba(62, 130, 178, 0.11)'
            : 'rgba(196, 102, 42, 0.11)',
        ],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
      this.fireGlow = bakeGlow(72, [
        [0, 'rgba(255, 168, 66, 0.58)'],
        [0.48, 'rgba(224, 96, 36, 0.36)'],
        [0.82, 'rgba(165, 42, 24, 0.16)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
      this.frostGlow = bakeGlow(72, [
        [0, 'rgba(156, 226, 255, 0.34)'],
        [0.55, 'rgba(100, 185, 232, 0.18)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
    }

    if (!this.vignette) {
      const { width: w, height: h } = this;
      this.vignette = bakeVignette(
        w, h, 0.34, 0.74, 'rgba(12, 14, 18, 0)', map.vignetteColor
      );
      this.dangerVignette = bakeVignette(
        w, h, 0.25, 0.66, 'rgba(180, 48, 48, 0)', 'rgb(165, 38, 38)'
      );
      this.overdriveVignette = bakeVignette(
        w, h, 0.34, 0.7, 'rgba(240, 201, 122, 0)', 'rgba(216, 169, 85, 0.2)'
      );
    }

    const heroId = state.player.classId;
    if (this.glowHero !== heroId) {
      this.glowHero = heroId;
      const { accent } = HERO_CLASS_MAP[heroId];
      this.heroGlow = bakeGlow(HERO_GLOW_RADIUS, [
        [0, `${accent}2b`],
        [0.55, `${accent}10`],
        [1, `${accent}00`],
      ]);
      this.castGlow = bakeGlow(48, [
        [0, `${accent}d0`],
        [0.4, `${accent}66`],
        [1, `${accent}00`],
      ]);
    }
  }

  /** Everything on the ground that never moves, flattened into one picture. */
  private bakeFloor(map: DungeonMapDefinition): void {
    this.floor ??= createLayer(
      ARENA_WIDTH + FLOOR_MARGIN * 2,
      ARENA_HEIGHT + FLOOR_MARGIN * 2,
      true
    );
    const ctx = this.floor;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.bgDeep;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.translate(FLOOR_MARGIN, FLOOR_MARGIN);

    // Seamless hand-painted stone courtyard texture
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.clip();
    const { ground } = this.images;
    if (ground.naturalWidth > 0) {
      for (let y = 0; y < ARENA_HEIGHT; y += ground.naturalHeight) {
        for (let x = 0; x < ARENA_WIDTH; x += ground.naturalWidth) {
          ctx.drawImage(ground, x, y);
        }
      }
    } else {
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    }

    // Biome atmospheric tint (Frost Crypt blue / Sunken Forge ember / Ashen Ruins slate)
    ctx.fillStyle = map.floorTint;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.restore();

    // Center antique carved brass-stone medallion (storytelling landmark!)
    ctx.save();
    ctx.translate(ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
    ctx.strokeStyle = 'rgba(201, 160, 84, 0.26)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(108, 201, 185, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 124, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // 8 compass tick marks around the ancient hourglass seal
    ctx.strokeStyle = 'rgba(201, 160, 84, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 136, Math.sin(a) * 136);
      ctx.lineTo(Math.cos(a) * 164, Math.sin(a) * 164);
      ctx.stroke();
    }
    ctx.restore();

    // Carved weathered stone outer border wall (tactile, no neon laser!)
    ctx.strokeStyle = 'rgba(18, 20, 24, 0.9)';
    ctx.lineWidth = 18;
    ctx.strokeRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.strokeStyle = map.borderColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, ARENA_WIDTH - 16, ARENA_HEIGHT - 16);
    ctx.strokeStyle = 'rgba(120, 102, 74, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, ARENA_WIDTH - 36, ARENA_HEIGHT - 36);

    // Brazier bowls (their flames are animated on top)
    for (const b of this.braziers) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 8, 15, 8, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#332d28';
      ctx.strokeStyle = map.id === 'crypt' ? '#6ba3c4' : '#9c7d46';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 12, 8, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Pillar contact shadows
    const { pillar } = this.sprites;
    ctx.fillStyle = 'rgba(5, 7, 10, 0.42)';
    for (const p of map.pillars) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 6, pillar.w * p.scale * 0.46, 16 * p.scale, 0, 0, TAU);
      ctx.fill();
    }
  }

  private shot(shape: ShotShape, color: string): ShotSprite {
    const key = shape + color;
    let sprite = this.shots.get(key);
    if (!sprite) {
      sprite = bakeShot(shape, color, this.dpr);
      this.shots.set(key, sprite);
    }
    return sprite;
  }

  private text(text: string, color: string, size: number): Sprite {
    const key = `${size}${color}${text}`;
    let sprite = this.texts.get(key);
    if (!sprite) {
      const font = `700 ${size}px "JetBrains Mono", monospace`;
      this.ctx.font = font;
      const w = this.ctx.measureText(text).width + 8;
      const h = size * 1.4 + 6;
      const layer = createLayer(w * this.dpr, h * this.dpr);
      layer.scale(this.dpr, this.dpr);
      layer.font = font;
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.lineJoin = 'round';
      layer.strokeStyle = 'rgba(12, 14, 18, 0.9)';
      layer.lineWidth = 3;
      layer.strokeText(text, w / 2, h / 2);
      layer.fillStyle = color;
      layer.fillText(text, w / 2, h / 2);
      sprite = { image: layer.canvas, w, h };
      if (this.texts.size >= MAX_CACHED_TEXTS) {
        this.texts.delete(this.texts.keys().next().value!);
      }
      this.texts.set(key, sprite);
    }
    return sprite;
  }

  // ── Coordinate helpers ───────────────────────────────────────────────────

  private toScreen(): void {
    this.ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
  }

  private toWorld(): void {
    const s = this.scale;
    this.ctx.setTransform(s, 0, 0, s, this.offsetX * s, this.offsetY * s);
  }

  /** Origin at a world position, optionally rotated and scaled. */
  private place(
    x: number,
    y: number,
    rotation = 0,
    scaleX = 1,
    scaleY = 1
  ): void {
    const s = this.scale;
    const cos = Math.cos(rotation) * s;
    const sin = Math.sin(rotation) * s;
    this.ctx.setTransform(
      cos * scaleX,
      sin * scaleX,
      -sin * scaleY,
      cos * scaleY,
      (x + this.offsetX) * s,
      (y + this.offsetY) * s
    );
  }

  private inView(x: number, y: number, radius: number): boolean {
    const sx = x + this.offsetX;
    const sy = y + this.offsetY;
    return (
      sx > -radius &&
      sy > -radius &&
      sx < this.width + radius &&
      sy < this.height + radius
    );
  }

  // ── Frame ────────────────────────────────────────────────────────────────

  /** `soften` blurs the finished picture, for a still scene behind a menu. */
  public render(state: RenderState, soften = false): void {
    const { ctx, width, height } = this;
    this.animTime = state.phase === 'menu' ? state.menuTime : state.time;
    this.offsetX = width / 2 - state.cameraX + state.shakeX;
    this.offsetY = height / 2 - state.cameraY + state.shakeY;
    this.prepareScene(state);

    const floorSpanX = ARENA_WIDTH + FLOOR_MARGIN * 2 - 40;
    const floorSpanY = ARENA_HEIGHT + FLOOR_MARGIN * 2 - 40;
    if (width > floorSpanX || height > floorSpanY) {
      this.toScreen();
      ctx.fillStyle = COLORS.bgDeep;
      ctx.fillRect(0, 0, width, height);
    }

    this.toWorld();
    ctx.drawImage(this.floor!.canvas, -FLOOR_MARGIN, -FLOOR_MARGIN);
    this.drawBraziers(state);
    if (this.quality.ambient) {
      ctx.drawImage(
        this.heroGlow,
        state.player.x - HERO_GLOW_RADIUS,
        state.player.y - HERO_GLOW_RADIUS,
        HERO_GLOW_RADIUS * 2,
        HERO_GLOW_RADIUS * 2
      );
    }
    this.drawShockwaves(state);
    this.drawXpOrbs(state);
    for (const pk of state.pickups) this.drawPickup(pk);

    // Rings, hazards and shadows lie flat on the floor, underneath every character
    this.drawBiomeHazards(state.biomeHazards);
    this.drawHazards(state);
    if (state.altar) this.drawAltar(state.altar);
    this.drawEchoLinks(state.echos);
    for (const echo of state.echos) this.drawEchoGroundRing(echo);
    for (const fl of state.flares) {
      if (fl.kind === 'stomp' || fl.kind === 'frost') this.drawFlare(fl);
    }
    for (const e of state.enemies) this.drawEnemyGround(e);
    this.drawPlayerGround(state);

    this.drawCharacters(state);

    this.drawProjectiles(state);
    for (const fl of state.flares) {
      if (fl.kind !== 'stomp' && fl.kind !== 'frost') this.drawFlare(fl);
    }
    this.drawParticles(state);
    if (this.quality.ambient) this.drawAmbientMotes(state);
    this.drawFloatingTexts(state);
    if (
      state.phase === 'playing' &&
      state.aimMode === 'mouse' &&
      state.mouseActive
    ) {
      this.drawReticle(state.mouseWorldX, state.mouseWorldY);
    }

    this.toScreen();
    // Warm/cool atmospheric edge vignette per biome
    ctx.drawImage(this.vignette!, 0, 0, width, height);
    // Subtle crimson hurt vignette when HP < 30%
    if (state.lowHpPulse > 0.01) {
      ctx.globalAlpha = state.lowHpPulse * 0.45;
      ctx.drawImage(this.dangerVignette, 0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    // Warm golden edge aura during Chrono Overdrive
    if (state.overdriveActive) {
      ctx.drawImage(this.overdriveVignette, 0, 0, width, height);
    }
    if (state.phase === 'playing') this.drawOffscreenBossIndicator(state);
    if (soften) this.soften();
  }

  /** Shrinks the frame and stretches it back: a blur that costs one frame. */
  private soften(): void {
    const { ctx, width, height } = this;
    const w = Math.ceil(width / 8);
    const h = Math.ceil(height / 8);
    if (this.softLayer?.canvas.width !== w || this.softLayer.canvas.height !== h) {
      this.softLayer = createLayer(w, h, true);
      this.softLayer.imageSmoothingQuality = 'medium';
    }
    this.softLayer.drawImage(this.canvas, 0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.softLayer.canvas, 0, 0, width, height);
    ctx.imageSmoothingQuality = 'low';
  }

  /** Y-sorted 2.5D pillars, corpses, player, echoes and enemies for crisp depth. */
  private drawCharacters(state: RenderState): void {
    const items: DrawItem[] = [
      { y: state.player.y + state.player.radius * 0.55, kind: 'player' },
    ];
    for (const ref of state.map.pillars) {
      if (this.inView(ref.x, ref.y - 50, 90)) items.push({ y: ref.y, kind: 'pillar', ref });
    }
    for (const ref of state.crates) {
      if (this.inView(ref.x, ref.y, 48)) items.push({ y: ref.y + 8, kind: 'crate', ref });
    }
    for (const ref of state.corpses) {
      if (this.inView(ref.x, ref.y, 130)) {
        items.push({ y: ref.y + ref.radius * 0.4, kind: 'corpse', ref });
      }
    }
    for (const ref of state.echos) items.push({ y: ref.y + 8, kind: 'echo', ref });
    for (const ref of state.enemies) {
      if (this.inView(ref.x, ref.y, 130)) {
        items.push({ y: ref.y + ref.radius * 0.55, kind: 'enemy', ref });
      }
    }

    items.sort((a, b) => a.y - b.y);
    for (const item of items) {
      if (item.kind === 'enemy') this.drawEnemy(item.ref);
      else if (item.kind === 'corpse') this.drawCorpse(item.ref);
      else if (item.kind === 'pillar') this.drawPillar(item.ref);
      else if (item.kind === 'crate') this.drawCrate(item.ref);
      else if (item.kind === 'echo') this.drawEcho(item.ref, state.player.classId);
      else this.drawPlayer(state);
    }
    this.ctx.globalAlpha = 1;
    this.toWorld();
  }

  private drawBraziers(state: RenderState): void {
    const { ctx } = this;
    const t = this.animTime;
    const isCrypt = state.map.id === 'crypt';
    for (const b of this.braziers) {
      if (!this.inView(b.x, b.y, BRAZIER_GLOW_RADIUS)) continue;
      const flicker = 0.88 + 0.12 * Math.sin(t * 7.2 + b.phase);
      const glowR = BRAZIER_GLOW_RADIUS * flicker;
      ctx.drawImage(this.brazierGlow, b.x - glowR, b.y - glowR, glowR * 2, glowR * 2);

      const flame = 9 + Math.sin(t * 11 + b.phase) * 2.5;
      ctx.fillStyle = isCrypt ? '#69b8e6' : '#e07a38';
      ctx.beginPath();
      ctx.moveTo(b.x - 6, b.y - 1);
      ctx.quadraticCurveTo(b.x, b.y - flame - 5, b.x + 6, b.y - 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isCrypt ? '#e3f5ff' : '#f5d287';
      ctx.beginPath();
      ctx.arc(b.x, b.y - 3, 3.6 * flicker, 0, TAU);
      ctx.fill();
    }
  }

  private drawPillar(prop: CourtyardPillar): void {
    const { image, w, h } = this.sprites.pillar;
    this.place(prop.x, prop.y + 12, 0, prop.flip ? -prop.scale : prop.scale, prop.scale);
    this.ctx.globalAlpha = 1;
    this.ctx.drawImage(image, -w / 2, -h, w, h);
  }

  private drawCrate(c: Crate): void {
    const { ctx } = this;
    const { image, w, h } = this.sprites.crate;
    this.drawShadow(c.x, c.y + 13, 19, 8, 0.42);
    const wobble = c.shakeTimer > 0 ? Math.sin(c.shakeTimer * 36) * 0.12 : 0;
    const sx = c.variant === 1 ? -1 : 1;
    this.place(c.x, c.y + 14, wobble, sx, 1);
    ctx.globalAlpha = 1;
    ctx.drawImage(image, -w / 2, -h + 4, w, h);
    if (c.hitFlash > 0.12) {
      ctx.globalAlpha = Math.min(0.82, c.hitFlash);
      ctx.drawImage(this.sprites.crateFlash, -w / 2, -h + 4, w, h);
    }
    this.toWorld();
  }

  private drawXpOrbs(state: RenderState): void {
    const { xpSmall, xpLarge } = this.sprites;
    for (const orb of state.xpOrbs) {
      if (!this.inView(orb.x, orb.y, 24)) continue;
      const { image, w, h } = orb.value >= 25 ? xpLarge : xpSmall;
      const bob = Math.sin(orb.bobOffset) * 2.2;
      this.ctx.drawImage(image, orb.x - w / 2, orb.y + bob - h / 2, w, h);
    }
  }

  private drawPickup(pk: Pickup): void {
    const blink = pk.life < 4 && Math.floor(this.animTime * 10) % 2 === 0;
    if (blink || !this.inView(pk.x, pk.y, 40)) return;
    const { ctx } = this;
    const x = pk.x;
    const y = pk.y + Math.sin(pk.bobOffset) * 3.5;

    const palette =
      pk.kind === 'heal'
        ? { main: '#d96f66', glow: 'rgba(217, 111, 102, 0.34)', glyph: '✚' }
        : pk.kind === 'armor'
          ? { main: '#8ec5e8', glow: 'rgba(142, 197, 232, 0.38)', glyph: '⛨' }
          : pk.kind === 'magnet'
            ? { main: '#e8b954', glow: 'rgba(232, 185, 84, 0.34)', glyph: '◎' }
            : { main: '#66c4b5', glow: 'rgba(102, 196, 181, 0.34)', glyph: '◈' };

    // Warm halo pulse
    ctx.fillStyle = palette.glow;
    ctx.beginPath();
    ctx.arc(x, y, pk.radius + 9 + Math.sin(pk.bobOffset * 1.4) * 2.5, 0, TAU);
    ctx.fill();

    // Ornate medallion
    ctx.fillStyle = '#1b1c1f';
    ctx.strokeStyle = palette.main;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, y, pk.radius, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.main;
    ctx.font = '700 13px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(palette.glyph, x, y + 1);
  }

  private drawOffscreenBossIndicator(state: RenderState): void {
    const boss = state.enemies.find(
      (e) => e.kind === 'boss' || e.kind === 'miniboss'
    );
    if (!boss) return;
    const { ctx, width, height } = this;

    const sx = boss.x - state.cameraX + width / 2;
    const sy = boss.y - state.cameraY + height / 2;
    const pad = 42;
    if (sx >= pad && sx <= width - pad && sy >= pad && sy <= height - pad) {
      return;
    }

    const cx = width / 2;
    const cy = height / 2;
    const angle = Math.atan2(sy - cy, sx - cx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tx = Math.abs(cos) > 0.001 ? (cx - pad) / Math.abs(cos) : 9999;
    const ty = Math.abs(sin) > 0.001 ? (cy - pad) / Math.abs(sin) : 9999;
    const t = Math.min(tx, ty);
    const ix = cx + cos * t;
    const iy = cy + sin * t;
    const distMeters = Math.round(
      Math.hypot(boss.x - state.player.x, boss.y - state.player.y) / 18
    );

    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(angle);
    ctx.fillStyle = boss.kind === 'boss' ? '#c9564e' : '#d98643';
    ctx.strokeStyle = '#f2ead8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const label = this.text(`${distMeters}m`, '#f0d08a', 10.5);
    ctx.drawImage(label.image, ix - label.w / 2, iy + 16, label.w, label.h);
  }

  private drawShockwaves(state: RenderState): void {
    const { ctx } = this;
    for (const s of state.shockwaves) {
      if (!this.inView(s.x, s.y, s.radius + 8)) continue;
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth * (0.45 + alpha * 0.55);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, TAU);
      ctx.stroke();

      // Subtle inner brass ring
      ctx.globalAlpha = alpha * 0.35;
      ctx.strokeStyle = '#f0d8a8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(4, s.radius * 0.92), 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private drawHazards(state: RenderState): void {
    const { ctx } = this;
    const t = this.animTime;
    for (const h of state.hazards) {
      if (!this.inView(h.x, h.y, h.radius + 16)) continue;
      if (h.kind === 'fire') {
        const fade = Math.min(1, h.life / 0.65);
        const pulse = 0.92 + Math.sin(t * 10 + h.id) * 0.08;
        const r = h.radius * pulse;
        ctx.globalAlpha = fade * 0.9;
        ctx.drawImage(this.fireGlow, h.x - r, h.y - r * 0.72, r * 2, r * 1.44);

        this.place(h.x, h.y, 0, 1, 0.66);
        ctx.strokeStyle = 'rgba(255, 198, 108, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.74, 0, TAU);
        ctx.stroke();
        this.toWorld();
      } else {
        // Frost flask trap on ground
        const armed = h.armTimer <= 0;
        const blink = h.life < 2.5 && Math.floor(t * 10) % 2 === 0;
        if (blink) continue;
        const r = h.radius;
        ctx.globalAlpha = armed ? 0.65 : 0.35;
        ctx.drawImage(this.frostGlow, h.x - r * 0.62, h.y - r * 0.42, r * 1.24, r * 0.84);

        this.place(h.x, h.y, 0, 1, 0.56);
        ctx.strokeStyle = armed ? 'rgba(156, 226, 255, 0.68)' : 'rgba(156, 226, 255, 0.3)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        this.toWorld();

        // Crisp crystalline flask icon sitting on the floor
        const bob = Math.sin(t * 4.5 + h.id) * 2;
        ctx.globalAlpha = 0.96;
        ctx.fillStyle = '#0e2233';
        ctx.strokeStyle = '#bceaff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(h.x, h.y + bob, 9.5, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7cc4e8';
        ctx.beginPath();
        ctx.arc(h.x, h.y + bob + 1.5, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f0faff';
        ctx.fillRect(h.x - 3, h.y + bob - 13, 6, 4);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawBiomeHazards(hazards: BiomeHazard[]): void {
    if (hazards.length === 0) return;
    const { ctx } = this;
    const t = this.animTime;

    for (const h of hazards) {
      if (!this.inView(h.x, h.y, h.radius + 32)) continue;
      if (h.kind === 'icePatch') {
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(
          this.frostGlow,
          h.x - h.radius * 1.15,
          h.y - h.radius * 0.95,
          h.radius * 2.3,
          h.radius * 1.9
        );
        ctx.strokeStyle = 'rgba(182, 232, 255, 0.34)';
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, h.radius, h.radius * 0.84, 0, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }

      // Sunken Forge periodic flame vent
      ctx.save();
      if (h.active) {
        const pulse = 0.92 + Math.sin(t * 22 + h.id) * 0.08;
        ctx.globalAlpha = 0.88;
        ctx.drawImage(
          this.fireGlow,
          h.x - h.radius * 1.2 * pulse,
          h.y - h.radius * 1.05 * pulse,
          h.radius * 2.4 * pulse,
          h.radius * 2.1 * pulse
        );
        ctx.strokeStyle = 'rgba(255, 198, 118, 0.72)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * 0.92 * pulse, 0, TAU);
        ctx.stroke();
      } else if (h.telegraph) {
        const blink = 0.45 + Math.abs(Math.sin(t * 14 + h.id)) * 0.45;
        ctx.globalAlpha = blink;
        ctx.fillStyle = 'rgba(224, 92, 46, 0.16)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#ff9852';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Dormant stone vent grate
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = 'rgba(130, 82, 56, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * 0.52, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = 'rgba(38, 22, 18, 0.55)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * 0.42, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawAltar(altar: AltarEvent): void {
    if (!this.inView(altar.x, altar.y, altar.radius + 48)) return;
    const { ctx } = this;
    const t = this.animTime;
    const pulse = 0.9 + Math.sin(t * 4.5) * 0.1;

    // Warm golden ambient glow on floor
    ctx.globalAlpha = 0.55 + altar.progress * 0.35;
    ctx.drawImage(
      this.brazierGlow,
      altar.x - altar.radius * 1.45,
      altar.y - altar.radius * 1.05,
      altar.radius * 2.9,
      altar.radius * 2.1
    );

    // Outer dashed rune boundary
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = altar.progress > 0 ? '#ffe28a' : '#d8a955';
    ctx.lineWidth = altar.progress > 0 ? 3 : 2.2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(altar.x, altar.y, altar.radius * pulse, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // Claim progress fill arc
    if (altar.progress > 0) {
      ctx.fillStyle = 'rgba(240, 207, 136, 0.14)';
      ctx.beginPath();
      ctx.arc(altar.x, altar.y, altar.radius * altar.progress, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = '#fff0b8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(
        altar.x,
        altar.y,
        altar.radius + 6,
        -Math.PI / 2,
        -Math.PI / 2 + TAU * altar.progress
      );
      ctx.stroke();
    }

    const label = this.text(
      altar.progress > 0
        ? `BỆ HUYẾT ẤN ${Math.round(altar.progress * 100)}%`
        : 'BỆ HUYẾT ẤN',
      '#f5d47a',
      11.5
    );
    ctx.drawImage(label.image, altar.x - label.w / 2, altar.y - altar.radius - 26, label.w, label.h);
    ctx.globalAlpha = 1;
  }

  private drawEchoLinks(echos: EchoClone[]): void {
    if (echos.length < 2) return;
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(245, 212, 122, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 6]);
    for (let i = 0; i < echos.length; i++) {
      const a = echos[i];
      for (let j = i + 1; j < echos.length; j++) {
        const b = echos[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) <= a.radius + b.radius * 0.45) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.setLineDash([]);
  }

  private drawEchoGroundRing(echo: EchoClone): void {
    if (!this.inView(echo.x, echo.y, echo.radius + 4)) return;
    const { ctx } = this;
    const progress = 1 - Math.max(0, echo.timer / echo.duration);

    // Expanding muted jade-parchment blast fill
    const fillRadius = echo.radius * (0.16 + 0.84 * Math.pow(progress, 1.35));
    ctx.fillStyle = echo.icePillar
      ? '#7cc4e8'
      : echo.taunt
        ? '#e0b35a'
        : '#5ec7b7';
    ctx.globalAlpha = 0.07 + progress * 0.14;
    ctx.beginPath();
    ctx.arc(echo.x, echo.y, fillRadius, 0, TAU);
    ctx.fill();

    // Dashed antique-brass outer rune boundary
    ctx.strokeStyle = echo.icePillar
      ? '#bceaff'
      : echo.taunt
        ? '#f5d47a'
        : '#d8b26c';
    ctx.globalAlpha = 0.35 + progress * 0.48;
    ctx.lineWidth = echo.taunt ? 2.4 : 1.8;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(echo.x, echo.y, echo.radius, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating arcane tick arc
    ctx.globalAlpha = 1;
    ctx.strokeStyle = echo.icePillar
      ? '#9ce2ff'
      : echo.swapUsed === false
        ? '#c4b5fd'
        : '#8ee0d1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(echo.x, echo.y, 30, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
    ctx.stroke();

    // Frost Alchemist solid ice pillar core ring
    if (echo.icePillar) {
      ctx.strokeStyle = 'rgba(210, 245, 255, 0.82)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(echo.x, echo.y + 4, 24, 0, TAU);
      ctx.stroke();
    }
  }

  private drawEcho(echo: EchoClone, heroId: HeroClassId): void {
    const { ctx } = this;
    const { echo: image, w, h } = this.sprites.heroes[heroId];
    const progress = 1 - Math.max(0, echo.timer / echo.duration);
    const facing = Math.cos(echo.angle) < -0.15 ? -1 : 1;
    // Materialize pop-in on spawn + escalating tremble before detonation
    const spawnPop =
      echo.spawnAge < 0.18
        ? 0.45 + 0.65 * Math.sin((echo.spawnAge / 0.18) * (Math.PI / 2))
        : 1;
    const tremble =
      echo.timer < 0.4
        ? Math.sin(this.animTime * 48) * (0.4 - echo.timer) * 8
        : 0;
    const castBoost = 1 + echo.castFlash * 0.16;
    const pulse =
      spawnPop * castBoost * (1 + Math.sin(progress * Math.PI * 6) * 0.045);

    this.place(
      echo.x + tremble,
      echo.y + 8 - Math.sin(progress * Math.PI * 5) * 3,
      0,
      facing * pulse,
      pulse
    );
    ctx.globalAlpha = Math.min(
      1,
      (0.68 + Math.sin(progress * Math.PI * 10) * 0.18 + echo.castFlash * 0.25) *
        spawnPop
    );
    ctx.drawImage(image, -w / 2, -h + 6, w, h);
  }

  private drawShadow(x: number, y: number, rx: number, ry: number, alpha: number): void {
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(this.sprites.shadow, x - rx, y - ry, rx * 2, ry * 2);
  }

  /** Flat ring on the floor, squashed to match the camera angle. */
  private drawGroundRing(
    x: number,
    y: number,
    radius: number,
    color: string,
    lineWidth: number,
    progress = 1
  ): void {
    const { ctx } = this;
    this.place(x, y, 0, 1, 0.52);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
    ctx.stroke();
    this.toWorld();
  }

  private playerBob(state: RenderState): number {
    const p = state.player;
    return Math.hypot(p.vx, p.vy) > 15
      ? Math.abs(Math.sin(this.animTime * 13)) * 5.2
      : Math.sin(this.animTime * 3.2) * 2.2;
  }

  private drawPlayerGround(state: RenderState): void {
    const { ctx } = this;
    const p = state.player;

    // Contact shadow shrinks subtly during hops
    const shadowScale = Math.max(0.75, 1 - this.playerBob(state) * 0.032);
    this.drawShadow(p.x, p.y + 10, 20 * shadowScale, 9 * shadowScale, 0.48);

    // Golden-jade level-up halo
    if (p.levelUpGlow > 0.02) {
      ctx.globalAlpha = p.levelUpGlow * 0.85;
      this.drawGroundRing(p.x, p.y + 8, 32 + (1 - p.levelUpGlow) * 34, '#f0d08a', 4);
    }
    ctx.globalAlpha = 1;

    // Subtle brass dash-ready ring beneath feet
    if (state.phase === 'playing') {
      const readyRatio =
        p.dashCharges >= p.dashMaxCharges
          ? 1
          : Math.min(1, p.dashRechargeTimer / p.dashMaxCooldown);
      this.drawGroundRing(
        p.x,
        p.y + 10,
        28,
        p.dashCharges > 0
          ? 'rgba(110, 210, 194, 0.65)'
          : 'rgba(196, 174, 130, 0.28)',
        3.5,
        readyRatio
      );
    }

    // Golden-jade Overdrive aura
    if (state.overdriveActive) {
      this.drawGroundRing(
        p.x,
        p.y + 8,
        36 + Math.sin(this.animTime * 14) * 4,
        'rgba(240, 208, 138, 0.85)',
        4
      );
    }

    // Virtual shield ring (from Khiên Hộ Mệnh / Áo Choàng Nguyên Tố)
    if (p.shieldHp > 0) {
      this.drawGroundRing(
        p.x,
        p.y + 9,
        32,
        'rgba(142, 197, 232, 0.72)',
        2.8,
        p.shieldHp / Math.max(1, p.maxShieldHp)
      );
    }

    // Class-specific readable floor tells
    if (state.phase === 'playing') {
      if (p.attack === 'bow' && p.bowCharge > 0.08) {
        this.drawGroundRing(
          p.x,
          p.y + 10,
          35,
          p.bowCharge > 0.85 ? '#ffe28a' : '#8ee0d1',
          p.bowCharge > 0.85 ? 4.5 : 3,
          p.bowCharge
        );
      } else if (p.attack === 'hammer') {
        // Gilded Warden frontal shield arc that blocks & reflects bullets!
        ctx.strokeStyle = p.hammerCharged
          ? '#ffe28a'
          : 'rgba(224, 179, 90, 0.78)';
        ctx.lineWidth = p.hammerCharged ? 5.5 : 3.5;
        ctx.beginPath();
        ctx.arc(
          p.x,
          p.y,
          p.radius + 26,
          p.angle - 1.12,
          p.angle + 1.12
        );
        ctx.stroke();
        if (p.shieldBlocks > 0 || p.hammerCharged) {
          ctx.strokeStyle = 'rgba(255, 240, 194, 0.55)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius + 31, p.angle - 0.8, p.angle + 0.8);
          ctx.stroke();
        }
      }
    }
  }

  private drawPlayer(state: RenderState): void {
    const { ctx } = this;
    const p = state.player;
    const { image, flash, echo, w, h } = this.sprites.heroes[p.classId];
    const moving = Math.hypot(p.vx, p.vy) > 15;
    const bob = this.playerBob(state);
    const idleBreathe = moving ? 1 : 1 + Math.sin(this.animTime * 3.2) * 0.025;
    const velLean = Math.max(-0.14, Math.min(0.14, p.vx * 0.00042));
    const walkTilt = moving
      ? Math.sin(this.animTime * 13) * 0.055
      : Math.sin(this.animTime * 2.1) * 0.015;
    const castTilt = p.castTimer * (p.facingScale >= 0 ? 0.06 : -0.06);

    // Dash afterimage silhouettes
    for (const t of p.trail) {
      const a = Math.max(0, t.life / t.maxLife);
      const facing = Math.cos(t.angle) < -0.12 ? -1 : 1;
      this.place(t.x, t.y + 8, 0, facing * (1 + (1 - a) * 0.08), 1);
      ctx.globalAlpha = a * 0.44;
      ctx.drawImage(echo, -w / 2, -h + 6, w, h);
    }

    // Upright hero sprite with squash/stretch & velocity lean
    const blinking =
      p.invulnTimer > 0 &&
      p.dashTimer <= 0 &&
      Math.floor(state.time * 18) % 2 === 0;
    const alpha = blinking ? 0.55 : 1;
    this.place(
      p.x,
      p.y + 10 - bob,
      velLean + walkTilt + castTilt,
      flipScale(p.facingScale) * p.squashX,
      idleBreathe * p.squashY
    );
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, -w / 2, -h + 8, w, h);
    if (p.hitFlash > 0.12) {
      ctx.globalAlpha = Math.min(0.88, p.hitFlash);
      ctx.drawImage(flash, -w / 2, -h + 8, w, h);
    }

    // Weapon light while casting
    if (p.castTimer > 0.08) {
      const [cx, cy] = CAST_POINT[p.classId];
      const r = 20 + p.castTimer * 16;
      ctx.globalAlpha = alpha * p.castTimer * 0.8;
      ctx.drawImage(this.castGlow, cx * w - r, cy * h - r, r * 2, r * 2);
    }
  }

  /** How high the creature currently floats or hops above its shadow. */
  private enemyBob(e: Enemy): number {
    const t = this.animTime;
    switch (e.kind) {
      case 'swarm':
        return 10 + Math.sin(t * 15 + e.id * 1.3) * 6.5;
      case 'boss':
        return 12 + Math.sin(t * 2.8 + e.id) * 7.5;
      case 'shooter':
        return 4 + Math.sin(t * 4.2 + e.id) * 3.5;
      default: {
        const speedFactor = Math.min(1, Math.hypot(e.vx, e.vy) / 80);
        const heavy = e.kind === 'bruiser' || e.kind === 'miniboss';
        return (
          Math.abs(Math.sin(t * (heavy ? 5.2 : 10.5) + e.id)) *
          (heavy ? 4.5 : 5.2) *
          speedFactor
        );
      }
    }
  }

  private drawEnemyGround(e: Enemy): void {
    const isBoss = e.kind === 'boss';
    const isMini = e.kind === 'miniboss';
    if (!this.inView(e.x, e.y, isBoss || isMini ? 330 : 80)) return;
    const { ctx } = this;

    // Contact shadow shrinks as flying creatures rise higher
    const spawnT = Math.min(1, e.spawnAge / 0.26);
    const spawnScale = 0.55 + 0.45 * Math.sin(spawnT * (Math.PI / 2));
    const shadowScale =
      Math.max(0.55, 1 - this.enemyBob(e) * 0.025) * spawnScale;
    this.drawShadow(
      e.x,
      e.y + e.radius * 0.35 + 4,
      Math.max(12, e.radius * 0.92 * shadowScale),
      Math.max(5, e.radius * 0.4 * shadowScale),
      isBoss || isMini ? 0.56 : 0.42
    );
    ctx.globalAlpha = 1;

    // Boss antique-gold / enraged crimson ground aura ring
    if (isBoss || isMini) {
      this.drawGroundRing(
        e.x,
        e.y + 8,
        e.radius *
          ((e.enraged ? 1.32 : 1.14) +
            Math.sin(this.animTime * (e.enraged ? 8.5 : 3.5)) * 0.05),
        e.enraged
          ? 'rgba(255, 88, 72, 0.85)'
          : isBoss
            ? 'rgba(201, 68, 68, 0.58)'
            : 'rgba(217, 146, 66, 0.55)',
        e.enraged ? 5 : 3.5
      );
    }

    // Telegraph warning before attack
    if (e.telegraphTimer <= 0) return;
    const x = e.x;
    const y = e.y + 6;
    ctx.beginPath();
    if ((isBoss || isMini) && e.phase % 2 === 1) {
      ctx.strokeStyle = 'rgba(217, 83, 79, 0.82)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.moveTo(x, y);
      ctx.lineTo(x + e.dashDirX * 260, y + e.dashDirY * 260);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (isBoss || isMini) {
      ctx.strokeStyle = 'rgba(232, 185, 84, 0.88)';
      ctx.lineWidth = 3;
      ctx.arc(x, y, e.radius + 20 + Math.sin(e.telegraphTimer * 24) * 5, 0, TAU);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(224, 122, 56, 0.85)';
      ctx.lineWidth = 2;
      ctx.arc(x, y, e.radius + 8 + Math.sin(this.animTime * 28) * 2.5, 0, TAU);
      ctx.stroke();
    }
  }

  private drawEnemy(e: Enemy): void {
    const { ctx } = this;
    const sprite = this.sprites.enemies[e.kind];
    const { w, h } = sprite;
    const t = this.animTime;

    // Smooth spawn emerge
    const spawnT = Math.min(1, e.spawnAge / 0.26);
    const spawnScale = 0.55 + 0.45 * Math.sin(spawnT * (Math.PI / 2));

    // Distinct living motion per creature archetype
    let tilt = Math.max(-0.14, Math.min(0.14, e.vx * 0.00045));
    let flapX = 1;
    let flapY = 1;
    if (e.kind === 'swarm') {
      const wing = Math.sin(t * 15 + e.id * 1.3);
      flapX = 1 + wing * 0.09;
      flapY = 1 - wing * 0.08;
      tilt += Math.cos(t * 7 + e.id) * 0.1;
    } else if (e.kind === 'boss') {
      tilt += Math.sin(t * 2.1 + e.id) * 0.035;
    } else if (e.kind === 'shooter') {
      tilt += Math.sin(t * 2.6 + e.id) * 0.04;
      if (e.castTimer > 0.1) {
        tilt += (e.facingScale >= 0 ? -0.1 : 0.1) * e.castTimer;
      }
    } else {
      const heavy = e.kind === 'bruiser' || e.kind === 'miniboss';
      const speedFactor = Math.min(1, Math.hypot(e.vx, e.vy) / 80);
      tilt +=
        Math.sin(t * (heavy ? 5.2 : 10.5) + e.id) *
        (heavy ? 0.055 : 0.075) *
        speedFactor;
    }
    // Brief directional knock-tilt when struck
    if (e.hitFlash > 0.1) tilt += e.hitDirX * e.hitFlash * 0.14;

    this.place(
      e.x,
      e.y + e.radius * 0.42 - this.enemyBob(e),
      tilt,
      flipScale(e.facingScale) * e.squashX * flapX * spawnScale,
      e.squashY * flapY * spawnScale
    );
    ctx.globalAlpha = spawnT;
    const image =
      e.slowTimer > 0 ? sprite.slow : e.burnTimer > 0 ? sprite.burn : sprite.image;
    ctx.drawImage(image, -w / 2, -h + 8, w, h);
    if (e.hitFlash > 0.12) {
      ctx.globalAlpha = Math.min(0.88, e.hitFlash);
      ctx.drawImage(sprite.flash, -w / 2, -h + 8, w, h);
    }

    // Lantern charge-up glow for shooter right before firing
    if (e.kind === 'shooter' && e.telegraphTimer > 0) {
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 32);
      ctx.fillStyle = '#f0b868';
      ctx.beginPath();
      ctx.arc(-w * 0.25, -h * 0.58, 13 + Math.sin(t * 26) * 4, 0, TAU);
      ctx.fill();
    }

    // Frozen crystalline ice block around enemy
    if (e.freezeTimer > 0) {
      this.toWorld();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = '#9ce2ff';
      ctx.strokeStyle = '#e6f8ff';
      ctx.lineWidth = 2;
      const r = e.radius + 8;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - r * 1.35);
      ctx.lineTo(e.x + r, e.y - r * 0.25);
      ctx.lineTo(e.x + r * 0.75, e.y + r * 0.55);
      ctx.lineTo(e.x - r * 0.75, e.y + r * 0.55);
      ctx.lineTo(e.x - r, e.y - r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.chillStacks > 0) {
      // Single chill stack indicator above enemy head
      this.toWorld();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#9ce2ff';
      ctx.beginPath();
      ctx.arc(e.x, e.y - h * 0.86, 4, 0, TAU);
      ctx.fill();
    }

    // Void Stalker Mark sigil above enemy
    if (e.voidMarkTimer > 0) {
      this.toWorld();
      const my = e.y - h * 0.92 + Math.sin(t * 9 + e.id) * 2.5;
      ctx.globalAlpha = Math.min(1, e.voidMarkTimer);
      ctx.fillStyle = '#1b1030';
      ctx.strokeStyle = '#d8b4fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.x, my - 9);
      ctx.lineTo(e.x + 7, my);
      ctx.lineTo(e.x, my + 9);
      ctx.lineTo(e.x - 7, my);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Minimalist HP bar for damaged bruisers
    if (e.kind === 'bruiser' && e.hp < e.maxHp) {
      const bw = 42;
      const by = e.y - h * 0.85;
      this.toWorld();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(14, 15, 18, 0.82)';
      ctx.fillRect(e.x - bw / 2 - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = ENEMY_ARCHETYPES.bruiser.color;
      ctx.fillRect(e.x - bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), 4);
    }
  }

  private drawCorpse(c: Corpse): void {
    const { ctx } = this;
    const { image, flash, w, h } = this.sprites.enemies[c.kind];
    const alpha = Math.max(0, c.life / c.maxLife);
    const shrink = 0.65 + alpha * 0.35;
    this.place(
      c.x,
      c.y + c.radius * 0.25,
      c.angle * 0.32,
      c.facingScale * shrink,
      shrink * (0.55 + alpha * 0.45)
    );
    ctx.globalAlpha = alpha * 0.85;
    ctx.drawImage(image, -w / 2, -h + 8, w, h);
    if (alpha > 0.68) {
      ctx.globalAlpha = (alpha - 0.68) * 2.2;
      ctx.drawImage(flash, -w / 2, -h + 8, w, h);
    }
  }

  private drawFlare(fl: AttackFlare): void {
    if (!this.inView(fl.x, fl.y, fl.radius * 1.4)) return;
    const { ctx } = this;
    const t = Math.max(0, fl.life / fl.maxLife);
    ctx.globalAlpha = t * 0.9;

    if (fl.kind === 'stomp' || fl.kind === 'frost') {
      this.place(fl.x, fl.y, 0, 1, 0.52);
      ctx.strokeStyle = fl.color;
      ctx.lineWidth = (fl.kind === 'frost' ? 6 : 3.5) * t;
      ctx.beginPath();
      ctx.arc(0, 0, fl.radius * (0.45 + (1 - t) * 0.85), 0, TAU);
      ctx.stroke();
      if (fl.kind === 'frost') {
        ctx.globalAlpha = t * t * 0.18;
        ctx.fillStyle = '#7cc4e8';
        ctx.fill();
      }
    } else if (fl.kind === 'slash') {
      this.place(fl.x, fl.y, fl.angle);
      ctx.strokeStyle = fl.color;
      ctx.lineWidth = 5 * t;
      ctx.beginPath();
      ctx.arc(0, 0, fl.radius * (0.85 + (1 - t) * 0.35), -1.05, 1.05);
      ctx.stroke();
    } else if (fl.kind === 'slam') {
      // 360° spinning twin-blade whirl slash
      this.place(fl.x, fl.y, fl.angle + (1 - t) * 2.8);
      ctx.strokeStyle = fl.color;
      ctx.lineWidth = 6 * t;
      ctx.beginPath();
      ctx.arc(0, 0, fl.radius * (0.88 + (1 - t) * 0.25), 0, TAU * 0.82);
      ctx.stroke();
      ctx.strokeStyle = '#fff5ee';
      ctx.lineWidth = 2.5 * t;
      ctx.beginPath();
      ctx.arc(0, 0, fl.radius * 0.72, Math.PI * 0.3, Math.PI * 1.45);
      ctx.stroke();
    } else if (fl.kind === 'mark') {
      // Void mark star burst
      this.place(fl.x, fl.y, (1 - t) * 0.8);
      const r = fl.radius * (0.55 + (1 - t) * 0.75);
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(r * 0.22, -r * 0.22);
      ctx.lineTo(0, -r);
      ctx.lineTo(-r * 0.22, -r * 0.22);
      ctx.lineTo(-r, 0);
      ctx.lineTo(-r * 0.22, r * 0.22);
      ctx.lineTo(0, r);
      ctx.lineTo(r * 0.22, r * 0.22);
      ctx.closePath();
      ctx.fill();
    } else {
      this.place(fl.x, fl.y, fl.angle);
      const r = fl.radius * (0.6 + (1 - t) * 0.5);
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.9, r * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff9eb';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.25, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.toWorld();
  }

  private drawProjectiles(state: RenderState): void {
    const { ctx } = this;
    for (const proj of state.projectiles) {
      if (!this.inView(proj.x, proj.y, 60)) continue;
      const shot = this.shot(
        proj.fromEnemy ? 'enemy' : state.player.classId,
        proj.color
      );
      const size = proj.radius / 5.5;
      this.place(proj.x, proj.y, Math.atan2(proj.vy, proj.vx), size, size);
      ctx.drawImage(shot.image, -shot.headX, -shot.h / 2, shot.w, shot.h);
    }
    this.toWorld();
  }

  private drawParticles(state: RenderState): void {
    const { ctx } = this;
    for (const pt of state.particles) {
      if (!this.inView(pt.x, pt.y, 10)) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.4 + alpha * 0.6), 0, TAU);
        ctx.fill();
      } else if (pt.shape === 'square') {
        const s = pt.size * (0.4 + alpha * 0.6);
        ctx.fillRect(pt.x - s / 2, pt.y - s / 2, s, s);
      } else {
        const s = pt.size * 1.2;
        this.place(pt.x, pt.y, Math.atan2(pt.vy, pt.vx));
        ctx.fillRect(-s, -s * 0.25, s * 2, s * 0.5);
        this.toWorld();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawAmbientMotes(state: RenderState): void {
    const { ctx } = this;
    const t = this.animTime;
    for (const m of this.motes) {
      const x = (((m.x + m.vx * t) % ARENA_WIDTH) + ARENA_WIDTH) % ARENA_WIDTH;
      const y = (((m.y + m.vy * t) % ARENA_HEIGHT) + ARENA_HEIGHT) % ARENA_HEIGHT;
      if (!this.inView(x, y, 5)) continue;
      ctx.globalAlpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2.2 + m.phase));
      ctx.fillStyle = m.warm ? state.map.moteColorWarm : state.map.moteColorCool;
      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawFloatingTexts(state: RenderState): void {
    const { ctx } = this;
    for (const ft of state.floatingTexts) {
      if (!this.inView(ft.x, ft.y, 140)) continue;
      const { image, w, h } = this.text(ft.text, ft.color, ft.size);
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.drawImage(image, ft.x - w / 2, ft.y - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
  }

  private drawReticle(x: number, y: number): void {
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(232, 201, 132, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 15, y);
    ctx.lineTo(x - 6, y);
    ctx.moveTo(x + 6, y);
    ctx.lineTo(x + 15, y);
    ctx.moveTo(x, y - 15);
    ctx.lineTo(x, y - 6);
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x, y + 15);
    ctx.stroke();
  }
}
