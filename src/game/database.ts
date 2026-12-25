import { pushRunToCloud } from './cloud';
import type { DungeonMapId, HeroClassId, SaveData, UpgradeId } from './types';

/*
 * Game database: IndexedDB, built into every browser, so the game stays a set
 * of static files with nothing to install or host.
 *
 *   profile   key 'main'  -> SaveData (progress + settings)
 *   runs      key  id     -> RunRecord, one row per finished run
 */
const DB_NAME = 'echo-drift';
const DB_VERSION = 1;
const PROFILE = 'profile';
const RUNS = 'runs';

export interface RunRecord {
  /** Start time of the run in epoch milliseconds. */
  id: number;
  heroId: HeroClassId;
  mapId: DungeonMapId;
  won: boolean;
  score: number;
  time: number;
  kills: number;
  level: number;
  upgrades: Record<UpgradeId, number>;
}

let connection: Promise<IDBDatabase> | null = null;

function connect(): Promise<IDBDatabase> {
  connection ??= new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      open.result.createObjectStore(PROFILE);
      open.result.createObjectStore(RUNS, { keyPath: 'id' });
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  return connection;
}

async function query<T>(
  store: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await connect();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = run(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}

export function readProfile(): Promise<unknown> {
  return query(PROFILE, 'readonly', (s) => s.get('main'));
}

export function writeProfile(data: SaveData): Promise<unknown> {
  return query(PROFILE, 'readwrite', (s) => s.put(data, 'main'));
}

/** Saving a run that is already stored replaces it. */
export function saveRun(run: RunRecord): void {
  query(RUNS, 'readwrite', (s) => s.put(run)).catch((error) => {
    console.warn('Run history could not be saved', error);
  });
  void pushRunToCloud(run).catch(() => {
    // Offline or signed out — run stays safely in IndexedDB
  });
}

export function listRuns(): Promise<RunRecord[]> {
  return query<RunRecord[]>(RUNS, 'readonly', (s) => s.getAll());
}
