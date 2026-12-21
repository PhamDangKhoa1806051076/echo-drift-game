import { loadGameAssets } from './assets';
import type { GameAssets, SpriteEntry } from './assets';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  COLORS,
  ENEMY_ARCHETYPES,
} from './constants';
import type { RenderState } from './engine';
import type { EchoClone, Enemy } from './types';

interface RuinProp {
  x: number;
  y: number;
  scale: number;
  flip: boolean;
}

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

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private assets: GameAssets;
  private groundPattern: CanvasPattern | null = null;
  private props: RuinProp[];
  private braziers: Brazier[];
  private motes: AmbientMote[];
  private animTime = 0;
  private dpr = 1;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.assets = loadGameAssets();

    // Hand-placed atmospheric courtyard pillars (visual framing, non-blocking)
    this.props = [
      { x: 640, y: 470, scale: 0.92, flip: false },
      { x: 1360, y: 470, scale: 0.95, flip: true },
      { x: 640, y: 940, scale: 0.9, flip: true },
      { x: 1360, y: 940, scale: 0.96, flip: false },
      { x: 300, y: 310, scale: 1.05, flip: false },
      { x: 1700, y: 310, scale: 1.02, flip: true },
      { x: 310, y: 1120, scale: 1.0, flip: true },
      { x: 1690, y: 1110, scale: 1.04, flip: false },
    ];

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
      phase: Math.random() * Math.PI * 2,
    }));
  }

  public resize(width: number, height: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public render(state: RenderState): void {
    const ctx = this.ctx;
    this.animTime = state.phase === 'menu' ? state.menuTime : state.time;
    const { width, height, cameraX, cameraY, shakeX, shakeY } = state;

    ctx.fillStyle = COLORS.bgDeep;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    const offsetX = width / 2 - cameraX + shakeX;
    const offsetY = height / 2 - cameraY + shakeY;
    ctx.translate(offsetX, offsetY);

    this.drawCourtyardFloor(ctx, state);
    this.drawBraziersBase(ctx);
    this.drawShockwaves(ctx, state);
    this.drawXpOrbs(ctx, state);

    // Draw Echo floor rings before characters so characters stand on top
    for (const echo of state.echos) {
      this.drawEchoGroundRing(ctx, echo);
    }

    // Y-sorted 2.5D entities (pillars, player, echoes, enemies) for crisp depth!
    const drawables: Array<{ y: number; draw: () => void }> = [];

    for (const prop of this.props) {
      drawables.push({
        y: prop.y,
        draw: () => this.drawPillar(ctx, prop),
      });
    }

    for (const echo of state.echos) {
      drawables.push({
        y: echo.y + 8,
        draw: () => this.drawEchoSprite(ctx, echo),
      });
    }

    for (const e of state.enemies) {
      drawables.push({
        y: e.y + e.radius * 0.55,
        draw: () => this.drawEnemy(ctx, e),
      });
    }

    drawables.push({
      y: state.player.y + state.player.radius * 0.55,
      draw: () => this.drawPlayer(ctx, state),
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    this.drawProjectiles(ctx, state);
    this.drawParticles(ctx, state);
    this.drawAmbientMotes(ctx);
    this.drawFloatingTexts(ctx, state);

    if (
      state.phase === 'playing' &&
      state.aimMode === 'mouse' &&
      state.mouseActive
    ) {
      this.drawReticle(ctx, state.mouseWorldX, state.mouseWorldY);
    }

    ctx.restore();

    // Warm-dark atmospheric edge vignette
    const vignette = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.34,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.74
    );
    vignette.addColorStop(0, 'rgba(12, 14, 18, 0)');
    vignette.addColorStop(1, 'rgba(8, 9, 12, 0.68)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // Subtle crimson hurt vignette when HP < 30%
    if (state.lowHpPulse > 0.01) {
      const danger = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.25,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.66
      );
      danger.addColorStop(0, 'rgba(180, 48, 48, 0)');
      danger.addColorStop(
        1,
        `rgba(165, 38, 38, ${(state.lowHpPulse * 0.45).toFixed(3)})`
      );
      ctx.fillStyle = danger;
      ctx.fillRect(0, 0, width, height);
    }
  }

  private drawCourtyardFloor(
    ctx: CanvasRenderingContext2D,
    state: RenderState
  ): void {
    // Seamless hand-painted stone courtyard texture
    if (this.assets.groundLoaded) {
      if (!this.groundPattern) {
        this.groundPattern = ctx.createPattern(this.assets.ground, 'repeat');
      }
      if (this.groundPattern) {
        ctx.fillStyle = this.groundPattern;
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      }
    } else {
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    }

    // Center antique carved brass-stone medallion (storytelling landmark!)
    const cx = ARENA_WIDTH / 2;
    const cy = ARENA_HEIGHT / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(201, 160, 84, 0.26)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(108, 201, 185, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 124, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 8 compass tick marks around the ancient hourglass seal
    ctx.strokeStyle = 'rgba(201, 160, 84, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 136, Math.sin(a) * 136);
      ctx.lineTo(Math.cos(a) * 164, Math.sin(a) * 164);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle soft jade lantern glow around hero
    const playerGlow = ctx.createRadialGradient(
      state.player.x,
      state.player.y,
      12,
      state.player.x,
      state.player.y,
      195
    );
    playerGlow.addColorStop(0, 'rgba(110, 210, 194, 0.14)');
    playerGlow.addColorStop(0.55, 'rgba(94, 185, 170, 0.05)');
    playerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = playerGlow;
    ctx.fillRect(state.player.x - 210, state.player.y - 210, 420, 420);

    // Carved weathered stone outer border wall (tactile, no neon laser!)
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 20, 24, 0.9)';
    ctx.lineWidth = 18;
    ctx.strokeRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    ctx.strokeStyle = 'rgba(184, 146, 77, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, ARENA_WIDTH - 16, ARENA_HEIGHT - 16);

    ctx.strokeStyle = 'rgba(120, 102, 74, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, ARENA_WIDTH - 36, ARENA_HEIGHT - 36);
    ctx.restore();
  }

  private drawBraziersBase(ctx: CanvasRenderingContext2D): void {
    const t = this.animTime;
    for (const b of this.braziers) {
      const flicker = 0.88 + 0.12 * Math.sin(t * 7.2 + b.phase);
      const glowR = 165 * flicker;

      // Warm amber firelight pool on stone
      const pool = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, glowR);
      pool.addColorStop(0, 'rgba(232, 134, 52, 0.28)');
      pool.addColorStop(0.45, 'rgba(196, 102, 42, 0.11)');
      pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = pool;
      ctx.fillRect(b.x - glowR, b.y - glowR, glowR * 2, glowR * 2);

      // Antique brass brazier dish
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 15, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#332d28';
      ctx.strokeStyle = '#9c7d46';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Flickering flame core
      const fH = 9 + Math.sin(t * 11 + b.phase) * 2.5;
      ctx.fillStyle = '#e07a38';
      ctx.beginPath();
      ctx.moveTo(-6, -1);
      ctx.quadraticCurveTo(0, -fH - 5, 6, -1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f5d287';
      ctx.beginPath();
      ctx.arc(0, -3, 3.6 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPillar(ctx: CanvasRenderingContext2D, prop: RuinProp): void {
    const entry = this.assets.pillar;
    const h = 112 * prop.scale;
    const w = entry.loaded
      ? (entry.img.naturalWidth / Math.max(1, entry.img.naturalHeight)) * h
      : 72 * prop.scale;

    // Grounded contact shadow
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 10, 0.42)';
    ctx.beginPath();
    ctx.ellipse(prop.x, prop.y + 6, w * 0.46, 16 * prop.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!entry.loaded) return;

    ctx.save();
    ctx.translate(prop.x, prop.y + 12);
    if (prop.flip) ctx.scale(-1, 1);
    ctx.drawImage(entry.img, -w / 2, -h, w, h);
    ctx.restore();
  }

  private drawXpOrbs(ctx: CanvasRenderingContext2D, state: RenderState): void {
    for (const orb of state.xpOrbs) {
      const bob = Math.sin(orb.bobOffset) * 2.2;
      const isLarge = orb.value >= 25;
      const r = orb.radius + (isLarge ? 1.5 : 0.8);

      // Soft ground glow
      ctx.save();
      ctx.fillStyle = isLarge
        ? 'rgba(232, 185, 84, 0.24)'
        : 'rgba(108, 201, 185, 0.22)';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y + bob, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Faceted crystal shard
      ctx.translate(orb.x, orb.y + bob);
      ctx.fillStyle = isLarge ? '#e8b954' : '#6cc9b9';
      ctx.strokeStyle = '#1b2024';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(r * 0.9, 0);
      ctx.lineTo(0, r * 1.25);
      ctx.lineTo(-r * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8f2e4';
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 0.25, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, state: RenderState): void {
    for (const s of state.shockwaves) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth * (0.45 + alpha * 0.55);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle inner brass ring
      ctx.globalAlpha = alpha * 0.35;
      ctx.strokeStyle = '#f0d8a8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(4, s.radius * 0.92), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawEchoGroundRing(ctx: CanvasRenderingContext2D, echo: EchoClone): void {
    const progress = 1 - Math.max(0, echo.timer / echo.duration);
    ctx.save();
    ctx.translate(echo.x, echo.y);

    // Expanding muted jade-parchment blast fill
    const fillRadius = echo.radius * (0.16 + 0.84 * Math.pow(progress, 1.35));
    ctx.fillStyle = `rgba(94, 199, 183, ${(0.07 + progress * 0.14).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, fillRadius, 0, Math.PI * 2);
    ctx.fill();

    // Dashed antique-brass outer rune boundary
    ctx.strokeStyle = `rgba(216, 178, 108, ${(0.35 + progress * 0.48).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, echo.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating arcane tick arc
    ctx.strokeStyle = '#8ee0d1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      30,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * progress
    );
    ctx.stroke();
    ctx.restore();
  }

  private drawEchoSprite(ctx: CanvasRenderingContext2D, echo: EchoClone): void {
    const progress = 1 - Math.max(0, echo.timer / echo.duration);
    const entry = this.assets.playerEcho;
    const h = 68;
    const w = entry.loaded
      ? (entry.img.naturalWidth / Math.max(1, entry.img.naturalHeight)) * h
      : 54;
    const facing = Math.cos(echo.angle) < -0.15 ? -1 : 1;
    const pulse = 1 + Math.sin(progress * Math.PI * 6) * 0.05;

    ctx.save();
    ctx.translate(echo.x, echo.y + 8);
    ctx.globalAlpha = 0.72 + Math.sin(progress * Math.PI * 10) * 0.16;
    ctx.scale(facing * pulse, pulse);
    if (entry.loaded) {
      ctx.drawImage(entry.img, -w / 2, -h + 6, w, h);
    }
    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const p = state.player;
    const moving = Math.hypot(p.vx, p.vy) > 15;
    const bob = moving ? Math.abs(Math.sin(this.animTime * 12)) * 4.5 : Math.sin(this.animTime * 3.4) * 2;
    const tilt = moving ? Math.sin(this.animTime * 12) * 0.055 : 0;
    const facing = Math.cos(p.angle) < -0.12 ? -1 : 1;

    const entry = this.assets.player;
    const h = 72;
    const w = entry.loaded
      ? (entry.img.naturalWidth / Math.max(1, entry.img.naturalHeight)) * h
      : 56;

    // Dash afterimage silhouettes
    for (const t of p.trail) {
      const a = Math.max(0, t.life / t.maxLife);
      const tFacing = Math.cos(t.angle) < -0.12 ? -1 : 1;
      ctx.save();
      ctx.translate(t.x, t.y + 8);
      ctx.scale(tFacing, 1);
      ctx.globalAlpha = a * 0.42;
      if (this.assets.playerEcho.loaded) {
        ctx.drawImage(this.assets.playerEcho.img, -w / 2, -h + 6, w, h);
      }
      ctx.restore();
    }

    // Contact shadow on cobblestones
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 10, 0.48)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle brass dash-ready ring beneath feet
    if (state.phase === 'playing') {
      const readyRatio =
        p.dashCharges >= p.dashMaxCharges
          ? 1
          : Math.min(1, p.dashRechargeTimer / p.dashMaxCooldown);
      ctx.save();
      ctx.translate(p.x, p.y + 10);
      ctx.scale(1, 0.52);
      ctx.strokeStyle =
        p.dashCharges > 0
          ? 'rgba(110, 210, 194, 0.65)'
          : 'rgba(196, 174, 130, 0.28)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * readyRatio);
      ctx.stroke();
      ctx.restore();
    }

    // Draw upright humanoid Chrono Ranger sprite
    ctx.save();
    ctx.translate(p.x, p.y + 10 - bob);
    if (p.invulnTimer > 0 && p.dashTimer <= 0 && Math.floor(state.time * 18) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }
    ctx.rotate(tilt);
    ctx.scale(facing, 1);

    this.drawSpriteWithFlash(ctx, entry, -w / 2, -h + 8, w, h, p.hitFlash);
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy): void {
    const entry = this.assets.enemies[e.kind];
    const isBoss = e.kind === 'boss';
    const isMini = e.kind === 'miniboss';

    // Tuned display heights for clear silhouette hierarchy
    const baseHeightMap: Record<Enemy['kind'], number> = {
      swarm: 48,
      chaser: 68,
      shooter: 68,
      bruiser: 92,
      miniboss: 122,
      boss: 158,
    };
    const h = baseHeightMap[e.kind];
    const w = entry.loaded
      ? (entry.img.naturalWidth / Math.max(1, entry.img.naturalHeight)) * h
      : h * 0.85;

    // Distinct motion feel per creature archetype
    let bob = 0;
    let tilt = 0;
    const speedFactor = Math.min(1, Math.hypot(e.vx, e.vy) / 80);
    if (e.kind === 'swarm') {
      bob = 8 + Math.sin(this.animTime * 11 + e.id) * 4;
    } else if (e.kind === 'boss') {
      bob = 10 + Math.sin(this.animTime * 2.8 + e.id) * 6;
    } else if (e.kind === 'bruiser' || isMini) {
      bob = Math.abs(Math.sin(this.animTime * 5.2 + e.id)) * 3.5 * speedFactor;
      tilt = Math.sin(this.animTime * 5.2 + e.id) * 0.04 * speedFactor;
    } else {
      bob = Math.abs(Math.sin(this.animTime * 9 + e.id)) * 4 * speedFactor;
      tilt = Math.sin(this.animTime * 9 + e.id) * 0.05 * speedFactor;
    }

    const facing = Math.cos(e.angle) < -0.1 ? -1 : 1;

    // Telegraph warning before attack
    if (e.telegraphTimer > 0) {
      ctx.save();
      ctx.translate(e.x, e.y + 6);
      if (isBoss || isMini) {
        if (e.phase % 2 === 1) {
          ctx.strokeStyle = 'rgba(217, 83, 79, 0.78)';
          ctx.lineWidth = 4;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(e.dashDirX * 260, e.dashDirY * 260);
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(232, 185, 84, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, e.radius + 20 + Math.sin(e.telegraphTimer * 24) * 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = 'rgba(224, 122, 56, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Contact shadow
    ctx.save();
    ctx.fillStyle = isBoss || isMini ? 'rgba(5, 6, 9, 0.54)' : 'rgba(5, 7, 10, 0.42)';
    ctx.beginPath();
    ctx.ellipse(
      e.x,
      e.y + e.radius * 0.35 + 4,
      Math.max(14, e.radius * 0.92),
      Math.max(6, e.radius * 0.4),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // Boss subtle antique-gold ground aura ring
    if (isBoss || isMini) {
      ctx.save();
      ctx.translate(e.x, e.y + 8);
      ctx.scale(1, 0.52);
      ctx.strokeStyle = isBoss
        ? 'rgba(201, 68, 68, 0.55)'
        : 'rgba(217, 146, 66, 0.52)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 1.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw upright creature sprite (flip horizontally based on target direction)
    ctx.save();
    ctx.translate(e.x, e.y + e.radius * 0.42 - bob);
    ctx.rotate(tilt);
    // Note: Skeleton & Bat-Imp & Golem face slightly right by default; Shooter faces slightly left-ish? Actually let's check:
    // Skeleton/Bat/Golem/Miniboss/Boss face RIGHT, Shooter/Player face slightly right too (lantern on left, facing viewer-right)!
    ctx.scale(facing, 1);
    this.drawSpriteWithFlash(ctx, entry, -w / 2, -h + 8, w, h, e.hitFlash);
    ctx.restore();

    // Minimalist HP bar for damaged bruisers
    if (e.kind === 'bruiser' && e.hp < e.maxHp) {
      const bw = 42;
      const ratio = Math.max(0, e.hp / e.maxHp);
      const by = e.y - h * 0.85;
      ctx.fillStyle = 'rgba(14, 15, 18, 0.82)';
      ctx.fillRect(e.x - bw / 2 - 1, by - 1, bw + 2, 6);
      ctx.fillStyle = ENEMY_ARCHETYPES.bruiser.color;
      ctx.fillRect(e.x - bw / 2, by, bw * ratio, 4);
    }
  }

  private drawSpriteWithFlash(
    ctx: CanvasRenderingContext2D,
    entry: SpriteEntry,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    hitFlash: number
  ): void {
    if (!entry.loaded) return;
    ctx.drawImage(entry.img, dx, dy, dw, dh);
    if (hitFlash > 0.12 && entry.flashCanvas) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.88, hitFlash);
      ctx.drawImage(entry.flashCanvas, dx, dy, dw, dh);
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, state: RenderState): void {
    for (const proj of state.projectiles) {
      ctx.save();
      ctx.translate(proj.x, proj.y);

      if (proj.fromEnemy) {
        // Warm amber-ember enemy fireball
        ctx.fillStyle = 'rgba(224, 122, 56, 0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#c95335';
        ctx.strokeStyle = '#241815';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8e1a6';
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Arcane jade / brass dagger bolt with soft tail
        const a = Math.atan2(proj.vy, proj.vx);
        ctx.rotate(a);
        ctx.fillStyle = proj.color;
        ctx.strokeStyle = '#142423';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(proj.radius * 2.2, 0);
        ctx.lineTo(-proj.radius * 0.8, -proj.radius * 0.72);
        ctx.lineTo(-proj.radius * 1.9, 0);
        ctx.lineTo(-proj.radius * 0.8, proj.radius * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, state: RenderState): void {
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = pt.color;
      ctx.translate(pt.x, pt.y);
      if (pt.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === 'square') {
        const s = pt.size * (0.4 + alpha * 0.6);
        ctx.fillRect(-s / 2, -s / 2, s, s);
      } else {
        const s = pt.size * 1.2;
        ctx.rotate(Math.atan2(pt.vy, pt.vx));
        ctx.fillRect(-s, -s * 0.25, s * 2, s * 0.5);
      }
      ctx.restore();
    }
  }

  private drawAmbientMotes(ctx: CanvasRenderingContext2D): void {
    const t = this.animTime;
    for (const m of this.motes) {
      const x = ((m.x + m.vx * t) % ARENA_WIDTH + ARENA_WIDTH) % ARENA_WIDTH;
      const y = ((m.y + m.vy * t) % ARENA_HEIGHT + ARENA_HEIGHT) % ARENA_HEIGHT;
      const alpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2.2 + m.phase));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.warm ? '#f0c47a' : '#8ee0d1';
      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, state: RenderState): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of state.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${ft.size}px "JetBrains Mono", monospace`;
      ctx.strokeStyle = 'rgba(12, 14, 18, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private drawReticle(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(232, 201, 132, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(-6, 0);
    ctx.moveTo(6, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, -6);
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 15);
    ctx.stroke();
    ctx.restore();
  }
}
