import type { User } from '@supabase/supabase-js';
import type { RunRecord } from './database';
import { createInitialMetaLevels } from './meta';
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

export function getActiveCloudUser(): User | null {
  return currentUser;
}

export function getActiveDisplayName(): string {
  return currentDisplayName;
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

/** Merge local IndexedDB save with cloud profile without losing progress. */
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
  return {
    ...local,
    highScore: Math.max(local.highScore, cloud.high_score ?? 0),
    bestTime: Math.max(local.bestTime, cloud.best_time ?? 0),
    wins: Math.max(local.wins, cloud.wins ?? 0),
    totalRuns: Math.max(local.totalRuns, cloud.total_runs ?? 0),
    soulShards: Math.max(local.soulShards, cloud.soul_shards ?? 0),
    unlockedClasses: [...unlocked],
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

/** Debounced background profile sync so sliders/upgrades never spam the API. */
export function queueProfileSync(save: SaveData): void {
  if (!supabase || !currentUser) return;
  if (profilePushTimer !== null) {
    window.clearTimeout(profilePushTimer);
  }
  profilePushTimer = window.setTimeout(() => {
    profilePushTimer = null;
    void pushProfileNow(save);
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

  // Refresh name on past leaderboard rows owned by this user
  await supabase
    .from('runs')
    .update({ player_name: clean })
    .eq('user_id', currentUser.id);
  return { ok: true, displayName: clean, error: null };
}

export async function pushRunToCloud(run: RunRecord): Promise<void> {
  if (!supabase || !currentUser) return;
  await supabase.from('runs').upsert(
    {
      user_id: currentUser.id,
      id: run.id,
      player_name: currentDisplayName,
      hero_id: run.heroId,
      map_id: run.mapId,
      won: run.won,
      score: Math.floor(run.score),
      time_sec: run.time,
      kills: Math.floor(run.kills),
      level: Math.max(1, Math.floor(run.level)),
      upgrades: run.upgrades,
    },
    { onConflict: 'user_id,id' }
  );
}

export async function syncLocalRunsToCloud(runs: RunRecord[]): Promise<void> {
  if (!supabase || !currentUser || runs.length === 0) return;
  const rows = runs.slice(-100).map((run) => ({
    user_id: currentUser!.id,
    id: run.id,
    player_name: currentDisplayName,
    hero_id: run.heroId,
    map_id: run.mapId,
    won: run.won,
    score: Math.floor(run.score),
    time_sec: run.time,
    kills: Math.floor(run.kills),
    level: Math.max(1, Math.floor(run.level)),
    upgrades: run.upgrades,
  }));
  await supabase.from('runs').upsert(rows, { onConflict: 'user_id,id' });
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
