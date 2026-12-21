import { createInitialMetaLevels } from './meta';
import type { HeroClassId, MetaUpgradeId, SaveData } from './types';

const STORAGE_KEY = 'echo-drift-save-v1';

const DEFAULT_SAVE: SaveData = {
  highScore: 0,
  bestTime: 0,
  wins: 0,
  totalRuns: 0,
  muted: false,
  bgmMuted: false,
  aimMode: 'auto',
  screenShake: true,
  showDamageNumbers: true,
  selectedClass: 'ranger',
  soulShards: 0,
  metaLevels: createInitialMetaLevels(),
};

function sanitizeClass(val: unknown): HeroClassId {
  if (val === 'duelist' || val === 'warden') return val;
  return 'ranger';
}

function sanitizeMeta(raw: unknown): Record<MetaUpgradeId, number> {
  const base = createInitialMetaLevels();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(base) as MetaUpgradeId[]) {
    const v = obj[key];
    if (typeof v === 'number' && Number.isFinite(v)) {
      base[key] = Math.max(0, Math.min(5, Math.floor(v)));
    }
  }
  return base;
}

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        metaLevels: createInitialMetaLevels(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      highScore:
        typeof parsed.highScore === 'number' && Number.isFinite(parsed.highScore)
          ? Math.max(0, Math.floor(parsed.highScore))
          : 0,
      bestTime:
        typeof parsed.bestTime === 'number' && Number.isFinite(parsed.bestTime)
          ? Math.max(0, parsed.bestTime)
          : 0,
      wins:
        typeof parsed.wins === 'number' && Number.isFinite(parsed.wins)
          ? Math.max(0, Math.floor(parsed.wins))
          : 0,
      totalRuns:
        typeof parsed.totalRuns === 'number' && Number.isFinite(parsed.totalRuns)
          ? Math.max(0, Math.floor(parsed.totalRuns))
          : 0,
      muted: Boolean(parsed.muted),
      bgmMuted: Boolean(parsed.bgmMuted),
      aimMode: parsed.aimMode === 'mouse' ? 'mouse' : 'auto',
      screenShake: parsed.screenShake !== false,
      showDamageNumbers: parsed.showDamageNumbers !== false,
      selectedClass: sanitizeClass(parsed.selectedClass),
      soulShards:
        typeof parsed.soulShards === 'number' && Number.isFinite(parsed.soulShards)
          ? Math.max(0, Math.floor(parsed.soulShards))
          : 0,
      metaLevels: sanitizeMeta(parsed.metaLevels),
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      metaLevels: createInitialMetaLevels(),
    };
  }
}

export function persistSave(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
