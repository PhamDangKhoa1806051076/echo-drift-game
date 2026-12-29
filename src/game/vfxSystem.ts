import {
  MAX_CORPSES,
  MAX_FLARES,
  MAX_FLOATING_TEXTS,
  MAX_PARTICLES,
  MAX_SHOCKWAVES,
} from './constants';
import type {
  AttackFlare,
  Corpse,
  FloatingText,
  Particle,
  Shockwave,
} from './types';

/**
 * Owns transient visual effects (particles, shockwaves, corpses, flares,
 * floating combat texts) with strict upper bounds to keep GC flat at 60 FPS (SRP).
 */
export class VfxSystem {
  public readonly shockwaves: Shockwave[] = [];
  public readonly particles: Particle[] = [];
  public readonly corpses: Corpse[] = [];
  public readonly flares: AttackFlare[] = [];
  public readonly floatingTexts: FloatingText[] = [];

  constructor(private readonly getParticleDensity: () => number) {}

  public reset(): void {
    this.shockwaves.length = 0;
    this.particles.length = 0;
    this.corpses.length = 0;
    this.flares.length = 0;
    this.floatingTexts.length = 0;
  }

  public spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    lineWidth: number
  ): void {
    if (this.shockwaves.length >= MAX_SHOCKWAVES) this.shockwaves.shift();
    this.shockwaves.push({
      x,
      y,
      radius: 10,
      maxRadius,
      life: 0.42,
      maxLife: 0.42,
      color,
      lineWidth,
    });
  }

  public spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number
  ): void {
    const shapes: Array<'circle' | 'square' | 'shard'> = ['circle', 'square', 'shard'];
    const total = Math.ceil(count * this.getParticleDensity());
    for (let i = 0; i < total; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      const maxLife = 0.28 + Math.random() * 0.34;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 4,
        life: maxLife,
        maxLife,
        color,
        drag: 4.5,
        shape: shapes[i % shapes.length],
      });
    }
  }

  public spawnDust(x: number, y: number, count: number, color: string): void {
    const total = Math.ceil(count * this.getParticleDensity());
    for (let i = 0; i < total; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const maxLife = 0.32 + Math.random() * 0.24;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 32,
        vy: -10 - Math.random() * 20,
        size: 3.5 + Math.random() * 4.5,
        life: maxLife,
        maxLife,
        color,
        drag: 3.2,
        shape: 'circle',
      });
    }
  }

  public spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    size: number
  ): void {
    if (this.floatingTexts.length >= MAX_FLOATING_TEXTS) this.floatingTexts.shift();
    this.floatingTexts.push({
      x,
      y,
      vy: -52,
      text,
      life: 0.65,
      maxLife: 0.65,
      color,
      size,
    });
  }

  public spawnFlare(
    x: number,
    y: number,
    angle: number,
    radius: number,
    color: string,
    kind: AttackFlare['kind']
  ): void {
    if (this.flares.length >= MAX_FLARES) this.flares.shift();
    const maxLife =
      kind === 'frost'
        ? 0.45
        : kind === 'slam' || kind === 'mark'
          ? 0.28
          : kind === 'slash'
            ? 0.22
            : kind === 'stomp'
              ? 0.28
              : 0.12;
    this.flares.push({ x, y, angle, radius, life: maxLife, maxLife, color, kind });
  }

  public spawnCorpse(corpse: Corpse): void {
    if (this.corpses.length >= MAX_CORPSES) this.corpses.shift();
    this.corpses.push(corpse);
  }

  public spawnParticle(pt: Particle): void {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push(pt);
  }

  public update(dt: number, includeAll = true): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const t = 1 - Math.max(0, s.life / s.maxLife);
      const eased = 1 - Math.pow(1 - t, 3);
      s.radius = 10 + (s.maxRadius - 10) * eased;
      if (s.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      const damp = Math.exp(-pt.drag * dt);
      pt.vx *= damp;
      pt.vy *= damp;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    if (!includeAll) return;

    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const damp = Math.exp(-5.5 * dt);
      c.vx *= damp;
      c.vy *= damp;
      c.angle += c.spinDir * dt * 2.8;
      if (c.life <= 0) this.corpses.splice(i, 1);
    }
    for (let i = this.flares.length - 1; i >= 0; i--) {
      this.flares[i].life -= dt;
      if (this.flares[i].life <= 0) this.flares.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= Math.exp(-3.2 * dt);
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }
}
