import { readProfile, writeProfile } from './database';
import { createInitialMetaLevels, getTotalShardsSpent } from './meta';
import type {
  DungeonMapId,
  HeroClassId,
  MetaUpgradeId,
  SaveData,
} from './types';

/** Where saves lived before the database; still the fallback without one. */
const STORAGE_KEY = 'echo-drift-save-v1';

const STARTER_CLASSES: HeroClassId[] = ['ranger', 'duelist', 'warden', 'pyro'];
const ALL_CLASSES: HeroClassId[] = [
  'ranger',
  'duelist',
  'warden',
  'pyro',
  'frost',
  'void',
];
const ALL_MAPS: DungeonMapId[] = ['ruins', 'crypt', 'forge'];

type SavePersistedListener = (data: SaveData) => void;
let savePersistedListener: SavePersistedListener | null = null;

/** Inject an optional cloud sync listener without coupling local storage to Supabase (DIP). */
export function setSavePersistedListener(listener: SavePersistedListener | null): void {
  savePersistedListener = listener;
}

function sanitizeClass(val: unknown): HeroClassId {
  if (typeof val === 'string' && ALL_CLASSES.includes(val as HeroClassId)) {
    return val as HeroClassId;
  }
  return 'ranger';
}

function sanitizeMap(val: unknown): DungeonMapId {
  if (typeof val === 'string' && ALL_MAPS.includes(val as DungeonMapId)) {
    return val as DungeonMapId;
  }
  return 'ruins';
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

function numberIn(val: unknown, min: number, max: number, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.max(min, Math.min(max, val))
    : fallback;
}

function countOf(val: unknown): number {
  return Math.floor(numberIn(val, 0, Number.MAX_SAFE_INTEGER, 0));
}

/** Turns anything that was stored into a complete, valid save. */
export function parseSave(raw: unknown): SaveData {
  const parsed = (raw && typeof raw === 'object' ? raw : {}) as Partial<SaveData>;

  const unlockedSet = new Set<HeroClassId>(STARTER_CLASSES);
  if (Array.isArray(parsed.unlockedClasses)) {
    for (const c of parsed.unlockedClasses) {
      if (ALL_CLASSES.includes(c)) unlockedSet.add(c);
    }
  }
  const clearedSet = new Set<DungeonMapId>();
  if (Array.isArray(parsed.clearedMaps)) {
    for (const m of parsed.clearedMaps) {
      if (ALL_MAPS.includes(m)) clearedSet.add(m);
    }
  }

  const unlockedClasses = [...unlockedSet];
  const metaLevels = sanitizeMeta(parsed.metaLevels);
  const rawShards = countOf(parsed.soulShards);
  const spent = getTotalShardsSpent(unlockedClasses, metaLevels);
  // Legacy saves didn't store lifetime earned shards — derive safely so nothing is lost
  const totalShardsEarned = Math.max(
    countOf(parsed.totalShardsEarned),
    rawShards + spent
  );
  const selectedClass = sanitizeClass(parsed.selectedClass);

  return {
    highScore: countOf(parsed.highScore),
    bestTime: numberIn(parsed.bestTime, 0, Number.MAX_SAFE_INTEGER, 0),
    wins: countOf(parsed.wins),
    totalRuns: countOf(parsed.totalRuns),
    masterVolume: numberIn(parsed.masterVolume, 0, 1, 0.7),
    sfxVolume: numberIn(parsed.sfxVolume, 0, 1, 0.7),
    bgmVolume: numberIn(parsed.bgmVolume, 0, 1, 0.7),
    muted: Boolean(parsed.muted),
    bgmMuted: Boolean(parsed.bgmMuted),
    brightness: numberIn(parsed.brightness, 0.6, 1.6, 1),
    quality:
      parsed.quality === 'high' ||
      parsed.quality === 'medium' ||
      parsed.quality === 'low'
        ? parsed.quality
        : 'auto',
    fpsLimit: parsed.fpsLimit === 30 ? 30 : 60,
    showFps: Boolean(parsed.showFps),
    aimMode: parsed.aimMode === 'mouse' ? 'mouse' : 'auto',
    screenShake: parsed.screenShake !== false,
    showDamageNumbers: parsed.showDamageNumbers !== false,
    selectedClass: unlockedSet.has(selectedClass) ? selectedClass : 'ranger',
    unlockedClasses,
    selectedMap: sanitizeMap(parsed.selectedMap),
    clearedMaps: [...clearedSet],
    soulShards: Math.max(0, totalShardsEarned - spent),
    totalShardsEarned,
    updatedAt: countOf(parsed.updatedAt),
    metaLevels,
  };
}

function readLocalStorage(): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export async function loadSave(): Promise<SaveData> {
  try {
    const stored = await readProfile();
    if (stored) return parseSave(stored);
    // First start with the database: bring the old save over
    const save = parseSave(readLocalStorage());
    await writeProfile(save);
    return save;
  } catch {
    return parseSave(readLocalStorage());
  }
}

export function persistSave(data: SaveData): void {
  data.updatedAt = Date.now();
  writeProfile(data).catch(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  });
  savePersistedListener?.(data);
}
