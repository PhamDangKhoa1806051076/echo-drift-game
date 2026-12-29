import { describe, expect, it, vi } from 'vitest';
import { AltarSystem } from '../src/game/altarSystem';
import {
  DUNGEON_MAP_BY_ID,
  MAX_PARTICLES,
  MAX_SHOCKWAVES,
} from '../src/game/constants';
import { createInitialPlayer } from '../src/game/playerFactory';
import { createSeededRng } from '../src/game/rng';
import { parseSave } from '../src/game/storage';
import { VfxSystem } from '../src/game/vfxSystem';
import { WaveDirector } from '../src/game/waveDirector';

describe('WaveDirector, VfxSystem & AltarSystem', () => {
  it('spawns identical enemy wave sequences for identical seeds', () => {
    const run = (seed: number) => {
      const spawns: string[] = [];
      let time = 100;
      const director = new WaveDirector({
        getTime: () => time,
        getEnemyCount: () => 0,
        hasActiveBoss: () => false,
        isEndless: () => false,
        getMap: () => DUNGEON_MAP_BY_ID.ruins,
        getPlayerPos: () => ({ x: 1000, y: 700 }),
        rng: createSeededRng(seed),
        spawnEnemy: (kind) => spawns.push(kind),
        spawnEnemyAt: (kind) => spawns.push(`at:${kind}`),
        spawnBoss: (kind) => spawns.push(`boss:${kind}`),
        showBanner: () => {},
      });
      for (let i = 0; i < 12; i++) {
        time += 1.5;
        director.update(1.5);
      }
      return spawns;
    };

    expect(run(20261229)).toEqual(run(20261229));
    expect(run(20261229).length).toBeGreaterThan(5);
  });

  it('spawns mini-boss at 03:00 and final boss at 05:00 once each', () => {
    const bosses: string[] = [];
    let time = 0;
    const director = new WaveDirector({
      getTime: () => time,
      getEnemyCount: () => 200, // suppress regular spawns
      hasActiveBoss: () => false,
      isEndless: () => false,
      getMap: () => DUNGEON_MAP_BY_ID.ruins,
      getPlayerPos: () => ({ x: 1000, y: 700 }),
      rng: () => 0.5,
      spawnEnemy: () => {},
      spawnEnemyAt: () => {},
      spawnBoss: (kind) => bosses.push(kind),
      showBanner: () => {},
    });

    time = 180;
    director.update(0.1);
    director.update(0.1);
    time = 300;
    director.update(0.1);
    director.update(0.1);

    expect(bosses).toEqual(['miniboss', 'boss']);
  });

  it('enforces hard upper bounds on particles and shockwaves', () => {
    const vfx = new VfxSystem(() => 1);
    for (let i = 0; i < MAX_SHOCKWAVES + 20; i++) {
      vfx.spawnShockwave(0, 0, 100, '#fff', 2);
    }
    expect(vfx.shockwaves.length).toBe(MAX_SHOCKWAVES);

    for (let i = 0; i < MAX_PARTICLES + 100; i++) {
      vfx.spawnParticle({
        x: 0,
        y: 0,
        vx: 1,
        vy: 1,
        size: 3,
        life: 1,
        maxLife: 1,
        color: '#fff',
        drag: 1,
        shape: 'circle',
      });
    }
    expect(vfx.particles.length).toBe(MAX_PARTICLES);
  });

  it('spawns and claims Bệ Huyết Ấn after holding inside for holdSeconds', () => {
    const player = createInitialPlayer(parseSave({}), DUNGEON_MAP_BY_ID.ruins);
    let time = 76;
    const onClaimed = vi.fn();
    let id = 1;
    const altars = new AltarSystem({
      nextId: () => id++,
      getPlayer: () => player,
      getPillars: () => [],
      getTime: () => time,
      rng: () => 0.5,
      onClaimed,
      showBanner: () => {},
    });

    altars.update(0.1);
    expect(altars.active).not.toBeNull();
    const altar = altars.active!;
    player.x = altar.x;
    player.y = altar.y;

    time += 2;
    altars.update(2.0);
    expect(onClaimed).not.toHaveBeenCalled();
    expect(altar.progress).toBeGreaterThan(0.5);

    time += 2.2;
    altars.update(2.2);
    expect(onClaimed).toHaveBeenCalledTimes(1);
    expect(altars.active).toBeNull();
  });
});
