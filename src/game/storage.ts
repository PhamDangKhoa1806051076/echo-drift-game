import { createInitialMetaLevels } from './meta';
import type {
  DungeonMapId,
  HeroClassId,
  MetaUpgradeId,
  SaveData,
} from './types';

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
  unlockedClasses: [...STARTER_CLASSES],
  selectedMap: 'ruins',
  clearedMaps: [],
  soulShards: 0,
  metaLevels: createInitialMetaLevels(),
};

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

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        unlockedClasses: [...STARTER_CLASSES],
        clearedMaps: [],
        metaLevels: createInitialMetaLevels(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const unlockedSet = new Set<HeroClassId>(STARTER_CLASSES);
    if (Array.isArray(parsed.unlockedClasses)) {
      for (const c of parsed.unlockedClasses) {
        if (typeof c === 'string' && ALL_CLASSES.includes(c as HeroClassId)) {
          unlockedSet.add(c as HeroClassId);
        }
      }
    }
    const clearedSet = new Set<DungeonMapId>();
    if (Array.isArray(parsed.clearedMaps)) {
      for (const m of parsed.clearedMaps) {
        if (typeof m === 'string' && ALL_MAPS.includes(m as DungeonMapId)) {
          clearedSet.add(m as DungeonMapId);
        }
      }
    }

    const selectedClass = sanitizeClass(parsed.selectedClass);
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
      selectedClass: unlockedSet.has(selectedClass) ? selectedClass : 'ranger',
      unlockedClasses: [...unlockedSet],
      selectedMap: sanitizeMap(parsed.selectedMap),
      clearedMaps: [...clearedSet],
      soulShards:
        typeof parsed.soulShards === 'number' && Number.isFinite(parsed.soulShards)
          ? Math.max(0, Math.floor(parsed.soulShards))
          : 0,
      metaLevels: sanitizeMeta(parsed.metaLevels),
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      unlockedClasses: [...STARTER_CLASSES],
      clearedMaps: [],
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
