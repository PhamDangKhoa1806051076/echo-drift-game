import type { SaveData } from './types';

const STORAGE_KEY = 'echo-drift-save-v1';

const DEFAULT_SAVE: SaveData = {
  highScore: 0,
  bestTime: 0,
  wins: 0,
  totalRuns: 0,
  muted: false,
  aimMode: 'auto',
};

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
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
      aimMode: parsed.aimMode === 'mouse' ? 'mouse' : 'auto',
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function persistSave(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
