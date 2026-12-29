import type { User } from '@supabase/supabase-js';
import type { RunRecord } from './database';
import { createInitialMetaLevels, getTotalShardsSpent } from './meta';
import { supabase } from './supabase';
import type {
  DungeonMapId,
  GameSettings,
  HeroClassId,
  MetaUpgradeId,
  SaveData,
} from './types';

export interface CloudProfileRow {
  id: string;
  display_name: string;
  high_score: number;
  best_time: number;
  wins: number;
  total_runs: number;
  soul_shards: number;
  selected_class: HeroClassId;
  unlocked_classes: HeroClassId[];
  selected_map: DungeonMapId;
  cleared_maps: DungeonMapId[];
  meta_levels: Record<MetaUpgradeId, number>;
  settings: Partial<GameSettings>;
  updated_at: string;
}

export interface LeaderboardEntry {
  user_id: string;
  run_id: number;
  player_name: string;
  hero_id: HeroClassId;
  map_id: DungeonMapId;
  won: boolean;
  score: number;
  time_sec: number;
  kills: number;
  level: number;
  seed?: number | null;
  created_at: string;
}

export interface CloudAuthState {
  configured: boolean;
  user: User | null;
  displayName: string;
  syncing: boolean;
  lastSyncedAt: number | null;
  lastError: string | null;
}

const DEFAULT_NAME = 'Lữ Khách';
let currentUser: User | null = null;
let currentDisplayName = DEFAULT_NAME;
let profilePushTimer: number | null = null;
let pendingSave: SaveData | null = null;
let flushListenerAttached = false;

function sanitizeName(name: string): string {
  const trimmed = name.trim().slice(0, 24);
  return trimmed.length > 0 ? trimmed : DEFAULT_NAME;
}

function extractSettings(save: SaveData): GameSettings {
  return {
    masterVolume: save.masterVolume,
    sfxVolume: save.sfxVolume,
    bgmVolume: save.bgmVolume,
    muted: save.muted,
    bgmMuted: save.bgmMuted,
    brightness: save.brightness,
    quality: save.quality,
    fpsLimit: save.fpsLimit,
    showFps: save.showFps,
    aimMode: save.aimMode,
    screenShake: save.screenShake,
    showDamageNumbers: save.showDamageNumbers,
  };
}

function clearPendingSync(): void {
  if (profilePushTimer !== null) {
    window.clearTimeout(profilePushTimer);
    profilePushTimer = null;
  }
  pendingSave = null;
}

function flushPendingSync(): void {
  if (!pendingSave || !supabase || !currentUser) return;
  const toPush = pendingSave;
  clearPendingSync();
  void pushProfileNow(toPush);
}

function ensureFlushListeners(): void {
  if (flushListenerAttached || typeof window === 'undefined') return;
  flushListenerAttached = true;
  window.addEventListener('pagehide', flushPendingSync);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPendingSync();
  });
}

export function getActiveCloudUser(): User | null {
  return currentUser;
}

export function setActiveCloudIdentity(
  user: User | null,
  displayName?: string
): void {
  currentUser = user;
  if (displayName) currentDisplayName = sanitizeName(displayName);
  else if (!user) currentDisplayName = DEFAULT_NAME;
}

export function onCloudAuthChange(
  handler: (user: User | null) => void
): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    currentUser = user;
    if (!user) clearPendingSync();
    handler(user);
  });
  return () => data.subscription.unsubscribe();
}

export async function restoreCloudUser(): Promise<User | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    currentUser = null;
    return null;
  }
  currentUser = data.user;
  return data.user;
}

export async function signUpCloud(
  email: string,
  password: string,
  displayName: string
): Promise<{ user: User | null; needsEmailConfirm: boolean; error: string | null }> {
  if (!supabase) {
    return { user: null, needsEmailConfirm: false, error: 'Chưa cấu hình Supabase.' };
  }
  const cleanName = sanitizeName(displayName);
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { display_name: cleanName } },
  });
  if (error) return { user: null, needsEmailConfirm: false, error: error.message };
  if (data.session && data.user) {
    currentUser = data.user;
    currentDisplayName = cleanName;
    return { user: data.user, needsEmailConfirm: false, error: null };
  }
  return { user: data.user, needsEmailConfirm: true, error: null };
}

export async function signInCloud(
  email: string,
  password: string
): Promise<{ user: User | null; error: string | null }> {
  if (!supabase) return { user: null, error: 'Chưa cấu hình Supabase.' };
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) return { user: null, error: error.message };
  currentUser = data.user;
  return { user: data.user, error: null };
}

export async function signOutCloud(): Promise<void> {
  clearPendingSync();
  if (!supabase) return;
  await supabase.auth.signOut();
  currentUser = null;
  currentDisplayName = DEFAULT_NAME;
}

export async function fetchCloudProfile(
  userId: string
): Promise<CloudProfileRow | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, display_name, high_score, best_time, wins, total_runs, soul_shards, selected_class, unlocked_classes, selected_map, cleared_maps, meta_levels, settings, updated_at'
    )
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as CloudProfileRow;
}

/**
 * Merge local IndexedDB save with cloud profile safely:
 * - Unlocks & meta levels union/max so no unlock is lost.
 * - Lifetime earned shards are computed monotonically (`totalEarned - totalSpent`)
 *   so spending shards on Device A can never duplicate shards when syncing Device B!
 * - Settings, selected hero, and selected map follow whichever save is newer.
 */
export function mergeSaveWithCloud(
  local: SaveData,
  cloud: CloudProfileRow
): SaveData {
  const unlocked = new Set<HeroClassId>([
    ...local.unlockedClasses,
    ...(cloud.unlocked_classes ?? []),
  ]);
  const cleared = new Set<DungeonMapId>([
    ...local.clearedMaps,
    ...(cloud.cleared_maps ?? []),
  ]);
  const metaLevels = createInitialMetaLevels();
  for (const key of Object.keys(metaLevels) as MetaUpgradeId[]) {
    metaLevels[key] = Math.min(
      5,
      Math.max(local.metaLevels[key] ?? 0, cloud.meta_levels?.[key] ?? 0)
    );
  }

  const unlockedClasses = [...unlocked];
  const localSpent = getTotalShardsSpent(local.unlockedClasses, local.metaLevels);
  const cloudUnlocked = cloud.unlocked_classes ?? [];
  const cloudMeta = cloud.meta_levels ?? createInitialMetaLevels();
  const cloudSpent = getTotalShardsSpent(cloudUnlocked, cloudMeta);
  const localEarned = Math.max(local.totalShardsEarned ?? 0, local.soulShards + localSpent);
  const cloudEarned = (cloud.soul_shards ?? 0) + cloudSpent;
  const totalShardsEarned = Math.max(localEarned, cloudEarned);
  const mergedSpent = getTotalShardsSpent(unlockedClasses, metaLevels);
  const soulShards = Math.max(0, totalShardsEarned - mergedSpent);

  const cloudUpdatedMs = Date.parse(cloud.updated_at || '') || 0;
  const preferCloudPrefs = cloudUpdatedMs > (local.updatedAt || 0);
  const cloudSettings = cloud.settings ?? {};
  const prefs: Partial<SaveData> = preferCloudPrefs
    ? {
        masterVolume:
          typeof cloudSettings.masterVolume === 'number'
            ? cloudSettings.masterVolume
            : local.masterVolume,
        sfxVolume:
          typeof cloudSettings.sfxVolume === 'number'
            ? cloudSettings.sfxVolume
            : local.sfxVolume,
        bgmVolume:
          typeof cloudSettings.bgmVolume === 'number'
            ? cloudSettings.bgmVolume
            : local.bgmVolume,
        muted:
          typeof cloudSettings.muted === 'boolean' ? cloudSettings.muted : local.muted,
        bgmMuted:
          typeof cloudSettings.bgmMuted === 'boolean'
            ? cloudSettings.bgmMuted
            : local.bgmMuted,
        brightness:
          typeof cloudSettings.brightness === 'number'
            ? cloudSettings.brightness
            : local.brightness,
        quality: cloudSettings.quality ?? local.quality,
        fpsLimit: cloudSettings.fpsLimit ?? local.fpsLimit,
        showFps:
          typeof cloudSettings.showFps === 'boolean'
            ? cloudSettings.showFps
            : local.showFps,
        aimMode: cloudSettings.aimMode ?? local.aimMode,
        screenShake:
          typeof cloudSettings.screenShake === 'boolean'
            ? cloudSettings.screenShake
            : local.screenShake,
        showDamageNumbers:
          typeof cloudSettings.showDamageNumbers === 'boolean'
            ? cloudSettings.showDamageNumbers
            : local.showDamageNumbers,
        selectedClass: unlocked.has(cloud.selected_class)
          ? cloud.selected_class
          : local.selectedClass,
        selectedMap: cloud.selected_map ?? local.selectedMap,
      }
    : {};

  return {
    ...local,
    ...prefs,
    highScore: Math.max(local.highScore, cloud.high_score ?? 0),
    bestTime: Math.max(local.bestTime, cloud.best_time ?? 0),
    wins: Math.max(local.wins, cloud.wins ?? 0),
    totalRuns: Math.max(local.totalRuns, cloud.total_runs ?? 0),
    soulShards,
    totalShardsEarned,
    updatedAt: Math.max(local.updatedAt || 0, cloudUpdatedMs),
    unlockedClasses,
    clearedMaps: [...cleared],
    metaLevels,
  };
}

export async function pushProfileNow(
  save: SaveData,
  displayName?: string
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !currentUser) return { ok: false, error: null };
  const name = sanitizeName(displayName ?? currentDisplayName);
  currentDisplayName = name;

  const payload = {
    id: currentUser.id,
    display_name: name,
    high_score: Math.floor(save.highScore),
    best_time: save.bestTime,
    wins: Math.floor(save.wins),
    total_runs: Math.floor(save.totalRuns),
    soul_shards: Math.floor(save.soulShards),
    selected_class: save.selectedClass,
    unlocked_classes: save.unlockedClasses,
    selected_map: save.selectedMap,
    cleared_maps: save.clearedMaps,
    meta_levels: save.metaLevels,
    settings: extractSettings(save),
  };

  const { error } = await supabase
    .from('profiles')
    .upsert(payload, { onConflict: 'id' });
  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}

/** Debounced background profile sync; auto-flushes on tab hide/close. */
export function queueProfileSync(save: SaveData): void {
  if (!supabase || !currentUser) return;
  ensureFlushListeners();
  pendingSave = save;
  if (profilePushTimer !== null) {
    window.clearTimeout(profilePushTimer);
  }
  profilePushTimer = window.setTimeout(() => {
    const toPush = pendingSave;
    clearPendingSync();
    if (toPush) void pushProfileNow(toPush);
  }, 850);
}

export async function renameCloudPlayer(
  newName: string,
  save: SaveData
): Promise<{ ok: boolean; displayName: string; error: string | null }> {
  const clean = sanitizeName(newName);
  if (!supabase || !currentUser) {
    return { ok: false, displayName: clean, error: 'Bạn chưa đăng nhập.' };
  }
  const res = await pushProfileNow(save, clean);
  if (!res.ok) return { ok: false, displayName: currentDisplayName, error: res.error };

  const { error: runsError } = await supabase
    .from('runs')
    .update({ player_name: clean })
    .eq('user_id', currentUser.id);
  if (runsError) {
    return { ok: false, displayName: clean, error: runsError.message };
  }
  return { ok: true, displayName: clean, error: null };
}

function isMissingSchemaError(message?: string): boolean {
  if (!message) return false;
  return /column .* does not exist|relation .* does not exist|schema cache/i.test(message);
}

function toBaseRunRow(run: RunRecord, userId: string, playerName: string) {
  return {
    user_id: userId,
    id: run.id,
    player_name: playerName,
    hero_id: run.heroId,
    map_id: run.mapId,
    won: run.won,
    score: Math.floor(run.score),
    time_sec: run.time,
    kills: Math.floor(run.kills),
    level: Math.max(1, Math.floor(run.level)),
    upgrades: run.upgrades,
  };
}

export async function pushRunToCloud(run: RunRecord): Promise<void> {
  if (!supabase || !currentUser) return;
  const base = toBaseRunRow(run, currentUser.id, currentDisplayName);
  const full = {
    ...base,
    mode: run.mode ?? 'standard',
    seed: run.mode === 'daily' ? run.seed ?? null : null,
  };
  const { error } = await supabase
    .from('runs')
    .upsert(full, { onConflict: 'user_id,id' });
  if (error && isMissingSchemaError(error.message)) {
    await supabase.from('runs').upsert(base, { onConflict: 'user_id,id' });
  }
}

export async function syncLocalRunsToCloud(runs: RunRecord[]): Promise<void> {
  if (!supabase || !currentUser || runs.length === 0) return;
  const slice = runs.slice(-100);
  const fullRows = slice.map((run) => ({
    ...toBaseRunRow(run, currentUser!.id, currentDisplayName),
    mode: run.mode ?? 'standard',
    seed: run.mode === 'daily' ? run.seed ?? null : null,
  }));
  const { error } = await supabase
    .from('runs')
    .upsert(fullRows, { onConflict: 'user_id,id' });
  if (error && isMissingSchemaError(error.message)) {
    const baseRows = slice.map((run) =>
      toBaseRunRow(run, currentUser!.id, currentDisplayName)
    );
    await supabase.from('runs').upsert(baseRows, { onConflict: 'user_id,id' });
  }
}

export async function fetchLeaderboard(opts: {
  mapId?: DungeonMapId | 'all';
  heroId?: HeroClassId | 'all';
  limit?: number;
}): Promise<{ entries: LeaderboardEntry[]; error: string | null }> {
  if (!supabase) {
    return { entries: [], error: 'Chưa kết nối Supabase.' };
  }
  let q = supabase
    .from('leaderboard')
    .select(
      'user_id, run_id, player_name, hero_id, map_id, won, score, time_sec, kills, level, created_at'
    )
    .order('score', { ascending: false })
    .order('time_sec', { ascending: false })
    .limit(opts.limit ?? 30);

  if (opts.mapId && opts.mapId !== 'all') q = q.eq('map_id', opts.mapId);
  if (opts.heroId && opts.heroId !== 'all') q = q.eq('hero_id', opts.heroId);

  const { data, error } = await q;
  if (error) return { entries: [], error: error.message };
  return { entries: (data ?? []) as LeaderboardEntry[], error: null };
}

export async function fetchDailyLeaderboard(opts: {
  seed: number;
  mapId?: DungeonMapId | 'all';
  heroId?: HeroClassId | 'all';
  limit?: number;
}): Promise<{
  entries: LeaderboardEntry[];
  migrationPending: boolean;
  error: string | null;
}> {
  if (!supabase) {
    return { entries: [], migrationPending: false, error: 'Chưa kết nối Supabase.' };
  }
  let q = supabase
    .from('daily_leaderboard')
    .select(
      'user_id, run_id, player_name, hero_id, map_id, won, score, time_sec, kills, level, seed, created_at'
    )
    .eq('seed', opts.seed)
    .order('score', { ascending: false })
    .order('time_sec', { ascending: false })
    .limit(opts.limit ?? 30);

  if (opts.mapId && opts.mapId !== 'all') q = q.eq('map_id', opts.mapId);
  if (opts.heroId && opts.heroId !== 'all') q = q.eq('hero_id', opts.heroId);

  const { data, error } = await q;
  if (error) {
    if (isMissingSchemaError(error.message)) {
      return {
        entries: [],
        migrationPending: true,
        error: null,
      };
    }
    return { entries: [], migrationPending: false, error: error.message };
  }
  return {
    entries: (data ?? []) as LeaderboardEntry[],
    migrationPending: false,
    error: null,
  };
}
