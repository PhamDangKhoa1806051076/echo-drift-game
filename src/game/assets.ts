import type { EnemyKind } from './types';

export interface SpriteEntry {
  img: HTMLImageElement;
  flashCanvas: HTMLCanvasElement | null;
  loaded: boolean;
}

export interface GameAssets {
  player: SpriteEntry;
  playerEcho: SpriteEntry;
  pillar: SpriteEntry;
  ground: HTMLImageElement;
  groundLoaded: boolean;
  enemies: Record<EnemyKind, SpriteEntry>;
}

function createFlashSilhouette(img: HTMLImageElement): HTMLCanvasElement | null {
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#fff5e6';
    ctx.fillRect(0, 0, c.width, c.height);
    return c;
  } catch {
    return null;
  }
}

function loadSprite(url: string): SpriteEntry {
  const img = new Image();
  const entry: SpriteEntry = { img, flashCanvas: null, loaded: false };
  img.onload = () => {
    entry.loaded = true;
    entry.flashCanvas = createFlashSilhouette(img);
  };
  img.src = url;
  return entry;
}

export function loadGameAssets(): GameAssets {
  const ground = new Image();
  const assets: GameAssets = {
    player: loadSprite('/assets/player.png'),
    playerEcho: loadSprite('/assets/player_echo.png'),
    pillar: loadSprite('/assets/prop_pillar.png'),
    ground,
    groundLoaded: false,
    enemies: {
      chaser: loadSprite('/assets/enemy_chaser.png'),
      swarm: loadSprite('/assets/enemy_swarm.png'),
      bruiser: loadSprite('/assets/enemy_bruiser.png'),
      shooter: loadSprite('/assets/enemy_shooter.png'),
      miniboss: loadSprite('/assets/enemy_miniboss.png'),
      boss: loadSprite('/assets/enemy_boss.png'),
    },
  };
  ground.onload = () => {
    assets.groundLoaded = true;
  };
  ground.src = '/assets/ground_tile.jpg';
  return assets;
}
