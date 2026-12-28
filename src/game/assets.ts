import type { EnemyKind, HeroClassId } from './types';

/*
 * Everything the renderer needs is painted once into small off-screen canvases
 * ("baked") at load time, so a frame is only made of cheap image copies.
 *
 * Two calls must stay out of the frame loop, both measured on Intel UHD 630:
 *  - ctx.filter: ~40 filtered sprites already drop Chrome to ~20 fps.
 *  - ctx.createPattern(<img>): makes Chrome move the whole canvas to CPU
 *    rendering for good. Tile with drawImage instead.
 */

const ENEMY_HEIGHT: Record<EnemyKind, number> = {
  swarm: 48,
  chaser: 68,
  shooter: 68,
  bruiser: 92,
  miniboss: 122,
  boss: 158,
};
const HERO_HEIGHT = 88;
const PILLAR_HEIGHT = 112;

/** Baked a little larger than drawn so squash & stretch stays sharp. */
const SUPERSAMPLE = 1.5;

const HERO_IDS: HeroClassId[] = ['ranger', 'duelist', 'warden', 'pyro', 'frost', 'void'];
const ENEMY_KINDS = Object.keys(ENEMY_HEIGHT) as EnemyKind[];

export interface Sprite {
  image: HTMLCanvasElement;
  /** Size in world units (CSS pixels). */
  w: number;
  h: number;
}

export interface EnemySprite extends Sprite {
  flash: HTMLCanvasElement;
  slow: HTMLCanvasElement;
  burn: HTMLCanvasElement;
}

export interface HeroSprite extends Sprite {
  flash: HTMLCanvasElement;
  echo: HTMLCanvasElement;
}

export interface GameSprites {
  enemies: Record<EnemyKind, EnemySprite>;
  heroes: Record<HeroClassId, HeroSprite>;
  pillar: Sprite;
  crate: Sprite;
  crateFlash: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
  xpSmall: Sprite;
  xpLarge: Sprite;
}

export interface GameImages {
  enemies: Record<EnemyKind, HTMLImageElement>;
  heroes: Record<HeroClassId, HTMLImageElement>;
  pillar: HTMLImageElement;
  ground: HTMLImageElement;
}

export function assetUrl(relativePath: string): string {
  return `./assets/${relativePath}`;
}

export function heroArtUrl(id: HeroClassId): string {
  return assetUrl(`heroes/${id}.webp`);
}

export function enemyArtUrl(kind: EnemyKind): string {
  return assetUrl(`enemy_${kind}.webp`);
}

let imagesPromise: Promise<GameImages> | null = null;

/**
 * Progressive asset loader: resolves as soon as the core assets needed for
 * the live Title Screen and first wave are ready (~120 KB), then finishes the
 * rest in the background and calls `onSpriteLoaded` so the renderer re-bakes.
 */
export function loadGameImages(
  priorityHero: HeroClassId = 'ranger',
  onSpriteLoaded?: () => void
): Promise<GameImages> {
  if (imagesPromise) return imagesPromise;

  const enemies = Object.fromEntries(
    ENEMY_KINDS.map((k) => [k, new Image()])
  ) as Record<EnemyKind, HTMLImageElement>;
  const heroes = Object.fromEntries(
    HERO_IDS.map((id) => [id, new Image()])
  ) as Record<HeroClassId, HTMLImageElement>;
  const pillar = new Image();
  const ground = new Image();
  const bundle: GameImages = { enemies, heroes, pillar, ground };

  const startLoad = (img: HTMLImageElement, url: string): Promise<HTMLImageElement> =>
    new Promise((resolve) => {
      img.onload = () => resolve(img);
      img.onerror = () => resolve(img);
      img.src = url;
    });

  imagesPromise = (async () => {
    // Critical path: ground + pillar + selected hero + first enemy
    await Promise.all([
      startLoad(ground, assetUrl('ground_tile.jpg')),
      startLoad(pillar, assetUrl('prop_pillar.webp')),
      startLoad(heroes[priorityHero], heroArtUrl(priorityHero)),
      startLoad(enemies.chaser, enemyArtUrl('chaser')),
    ]);

    // Deferred background loads so the Title Screen paints immediately
    const rest: Promise<HTMLImageElement>[] = [];
    for (const kind of ENEMY_KINDS) {
      if (kind !== 'chaser') rest.push(startLoad(enemies[kind], enemyArtUrl(kind)));
    }
    for (const id of HERO_IDS) {
      if (id !== priorityHero) rest.push(startLoad(heroes[id], heroArtUrl(id)));
    }
    void Promise.all(rest).then(() => {
      onSpriteLoaded?.();
    });

    return bundle;
  })();

  return imagesPromise;
}

export function createLayer(
  width: number,
  height: number,
  opaque = false
): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  const ctx = canvas.getContext('2d', { alpha: !opaque });
  if (!ctx) throw new Error('Could not acquire 2D canvas context');
  return ctx;
}

function bakeImage(img: HTMLImageElement, h: number, dpr: number): Sprite {
  const loaded = img.naturalWidth > 0;
  const w = loaded ? (img.naturalWidth / img.naturalHeight) * h : h;
  const scale = loaded
    ? Math.min(dpr * SUPERSAMPLE, img.naturalHeight / h)
    : 1;
  const ctx = createLayer(w * scale, h * scale);
  if (loaded) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  return { image: ctx.canvas, w, h };
}

/** Solid shape of a sprite, used for hit flashes. */
function silhouette(source: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const ctx = createLayer(source.width, source.height);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, source.width, source.height);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(source, 0, 0);
  return ctx.canvas;
}

/** Copy of a sprite in another colour that keeps its light and shade. */
function recolored(
  source: HTMLCanvasElement,
  color: string,
  strength: number,
  glow: number
): HTMLCanvasElement {
  const ctx = createLayer(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  ctx.fillStyle = color;
  ctx.globalCompositeOperation = 'color';
  ctx.globalAlpha = strength;
  ctx.fillRect(0, 0, source.width, source.height);
  ctx.globalCompositeOperation = 'color-dodge';
  ctx.globalAlpha = glow;
  ctx.fillRect(0, 0, source.width, source.height);
  // The fills also covered the empty background: cut the shape out again
  ctx.globalCompositeOperation = 'destination-in';
  ctx.globalAlpha = 1;
  ctx.drawImage(source, 0, 0);
  return ctx.canvas;
}

function bakeOrb(radius: number, color: string, dpr: number): Sprite {
  const size = radius * 4.6;
  const scale = dpr * SUPERSAMPLE;
  const ctx = createLayer(size * scale, size * scale);
  ctx.scale(scale, scale);
  ctx.translate(size / 2, size / 2);

  ctx.fillStyle = `${color}3a`;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.strokeStyle = '#1b2024';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 1.25);
  ctx.lineTo(radius * 0.9, 0);
  ctx.lineTo(0, radius * 1.25);
  ctx.lineTo(-radius * 0.9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8f2e4';
  ctx.beginPath();
  ctx.arc(-radius * 0.2, -radius * 0.25, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  return { image: ctx.canvas, w: size, h: size };
}

function bakeShadow(): HTMLCanvasElement {
  const ctx = createLayer(96, 48);
  ctx.fillStyle = 'rgb(5, 7, 10)';
  ctx.beginPath();
  ctx.ellipse(48, 24, 47, 23, 0, 0, Math.PI * 2);
  ctx.fill();
  return ctx.canvas;
}

/** Weathered dark-fantasy wooden supply crate with iron corner brackets. */
function bakeCrate(dpr: number): Sprite {
  const w = 44;
  const h = 44;
  const scale = dpr * SUPERSAMPLE;
  const ctx = createLayer(w * scale, h * scale);
  ctx.scale(scale, scale);

  // Side face (3D depth at bottom)
  ctx.fillStyle = '#3d2817';
  ctx.strokeStyle = '#18130f';
  ctx.lineWidth = 2;
  ctx.fillRect(5, 25, 34, 15);
  ctx.strokeRect(5, 25, 34, 15);

  // Top wooden lid
  ctx.fillStyle = '#7c5330';
  ctx.fillRect(5, 6, 34, 21);
  ctx.strokeRect(5, 6, 34, 21);

  // Horizontal planks on top
  ctx.strokeStyle = '#4e331c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(6, 13);
  ctx.lineTo(38, 13);
  ctx.moveTo(6, 20);
  ctx.lineTo(38, 20);
  ctx.stroke();

  // Warm plank highlight edge
  ctx.strokeStyle = '#a8784c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(7, 8);
  ctx.lineTo(37, 8);
  ctx.stroke();

  // Diagonal wooden brace
  ctx.strokeStyle = '#5c3c22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 9);
  ctx.lineTo(34, 24);
  ctx.stroke();
  ctx.strokeStyle = '#8f633c';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(10, 8);
  ctx.lineTo(34, 23);
  ctx.stroke();

  // Vertical planks on side face
  ctx.strokeStyle = '#291a0e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(16, 26);
  ctx.lineTo(16, 39);
  ctx.moveTo(28, 26);
  ctx.lineTo(28, 39);
  ctx.stroke();

  // Aged iron corner bands & brass rivets
  ctx.fillStyle = '#4b4e54';
  const corners = [
    [5, 6], [33, 6], [5, 22], [33, 22], [5, 34], [33, 34],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx, cy, 6, 5);
  }
  ctx.fillStyle = '#d4b06a';
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx + 2, cy + 1.5, 2, 2);
  }

  return { image: ctx.canvas, w, h };
}

export function bakeSprites(images: GameImages, dpr: number): GameSprites {
  const enemies = {} as Record<EnemyKind, EnemySprite>;
  for (const kind of ENEMY_KINDS) {
    const base = bakeImage(images.enemies[kind], ENEMY_HEIGHT[kind], dpr);
    enemies[kind] = {
      ...base,
      flash: silhouette(base.image, '#fff5e6'),
      slow: recolored(base.image, '#6fbcf5', 0.6, 0.14),
      burn: recolored(base.image, '#ff8a35', 0.6, 0.14),
    };
  }

  const heroes = {} as Record<HeroClassId, HeroSprite>;
  for (const id of HERO_IDS) {
    const base = bakeImage(images.heroes[id], HERO_HEIGHT, dpr);
    heroes[id] = {
      ...base,
      flash: silhouette(base.image, '#fff5e6'),
      echo: recolored(base.image, '#7fe3d2', 0.9, 0.3),
    };
  }

  const crate = bakeCrate(dpr);
  return {
    enemies,
    heroes,
    pillar: bakeImage(images.pillar, PILLAR_HEIGHT, dpr),
    crate,
    crateFlash: silhouette(crate.image, '#fff3dc'),
    shadow: bakeShadow(),
    xpSmall: bakeOrb(6.3, '#6cc9b9', dpr),
    xpLarge: bakeOrb(9, '#e8b954', dpr),
  };
}

/** Soft round light. Smooth gradients survive upscaling, so half size is enough. */
export function bakeGlow(
  radius: number,
  stops: Array<[number, string]>
): HTMLCanvasElement {
  const r = radius / 2;
  const ctx = createLayer(r * 2, r * 2);
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, r * 2, r * 2);
  return ctx.canvas;
}

/** Screen-edge vignette at quarter size, stretched over the view when drawn. */
export function bakeVignette(
  width: number,
  height: number,
  inner: number,
  outer: number,
  clear: string,
  edge: string
): HTMLCanvasElement {
  const w = width / 4;
  const h = height / 4;
  const ctx = createLayer(w, h);
  const g = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * inner,
    w / 2,
    h / 2,
    Math.max(w, h) * outer
  );
  g.addColorStop(0, clear);
  g.addColorStop(1, edge);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  return ctx.canvas;
}

/** Projectile look: one silhouette per hero, plus the enemy fireball. */
export type ShotShape = HeroClassId | 'enemy';

const SHOT_W = 72;
const SHOT_H = 34;
const SHOT_HEAD_X = 50;

export interface ShotSprite extends Sprite {
  /** Point of the image that sits on the projectile's position. */
  headX: number;
}

/** Shot flying towards +x, drawn for a projectile of radius 5.5. */
export function bakeShot(shape: ShotShape, color: string, dpr: number): ShotSprite {
  const scale = dpr * SUPERSAMPLE;
  const ctx = createLayer(SHOT_W * scale, SHOT_H * scale);
  ctx.scale(scale, scale);
  ctx.translate(SHOT_HEAD_X, SHOT_H / 2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const path = (points: number[][]) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  const disc = (x: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, 0, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Motion streak shared by every shape
  const tail = shape === 'enemy' ? -26 : -48;
  const streak = ctx.createLinearGradient(tail, 0, 2, 0);
  streak.addColorStop(0, `${color}00`);
  streak.addColorStop(1, `${color}99`);
  ctx.fillStyle = streak;
  ctx.beginPath();
  ctx.moveTo(tail, 0);
  ctx.quadraticCurveTo(tail * 0.3, -4.6, 2, -4);
  ctx.lineTo(2, 4);
  ctx.quadraticCurveTo(tail * 0.3, 4.6, tail, 0);
  ctx.fill();

  ctx.strokeStyle = '#14191d';
  ctx.lineWidth = 1.3;
  switch (shape) {
    case 'enemy':
      disc(0, 10.5, `${color}4d`);
      disc(0, 5.6, '#c95335');
      ctx.stroke();
      disc(0, 2.6, '#f8e1a6');
      break;
    case 'ranger': // Arrow
      ctx.strokeStyle = '#e9dcc0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.strokeStyle = '#14191d';
      ctx.lineWidth = 1.2;
      ctx.fillStyle = color;
      path([[14, 0], [3, -4.6], [6, 0], [3, 4.6]]);
      ctx.fill();
      ctx.stroke();
      path([[-10, 0], [-14, -4], [-19, -4], [-15, 0], [-19, 4], [-14, 4]]);
      ctx.fill();
      break;
    case 'duelist': // Crescent slash
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-5, -13);
      ctx.quadraticCurveTo(17, 0, -5, 13);
      ctx.quadraticCurveTo(6, 0, -5, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fff4ea';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, -9);
      ctx.quadraticCurveTo(12.5, 0, -2, 9);
      ctx.stroke();
      break;
    case 'warden': // Shield disc
      disc(0, 11, `${color}40`);
      disc(0, 7.2, color);
      ctx.stroke();
      ctx.strokeStyle = '#fff3d2';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
      ctx.moveTo(0, -4.4);
      ctx.lineTo(0, 4.4);
      ctx.moveTo(-4.4, 0);
      ctx.lineTo(4.4, 0);
      ctx.stroke();
      break;
    case 'pyro': // Fireball
      disc(0, 11.5, `${color}4d`);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-17, 0);
      ctx.quadraticCurveTo(-5, -8.5, 3, -6.6);
      ctx.arc(1, 0, 6.8, -1.3, 1.3);
      ctx.quadraticCurveTo(-5, 8.5, -17, 0);
      ctx.fill();
      disc(1.4, 4.4, '#ffc75e');
      disc(2.4, 2.2, '#fff6d8');
      break;
    case 'frost': // Ice shard
      ctx.fillStyle = color;
      path([[15, 0], [4, -5.4], [-9, -3.4], [-14, 0], [-9, 3.4], [4, 5.4]]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2fbff';
      path([[13, 0], [4, -3.8], [-8, -2], [-2, 0]]);
      ctx.fill();
      break;
    case 'void': // Four-point star blade
      disc(0, 10.5, `${color}47`);
      ctx.fillStyle = '#1d1430';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.7;
      path([[14, 0], [3, -3], [0, -10], [-3, -3], [-12, 0], [-3, 3], [0, 10], [3, 3]]);
      ctx.fill();
      ctx.stroke();
      disc(0, 2.2, '#f1e8ff');
      break;
  }
  return { image: ctx.canvas, w: SHOT_W, h: SHOT_H, headX: SHOT_HEAD_X };
}
