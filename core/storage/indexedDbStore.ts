import { openDB, type IDBPDatabase } from 'idb';
import { z } from 'zod';

const DB_NAME = 'flipper-lab-db';
const DB_VERSION = 1;

export const STORE_NAMES = {
  snapshots: 'snapshots',
  reports: 'reports',
  sandboxRecords: 'sandbox_records',
} as const;

export type ArtifactStoreName = (typeof STORE_NAMES)[keyof typeof STORE_NAMES];

const memoryStores: Record<ArtifactStoreName, Map<string, unknown>> = {
  snapshots: new Map(),
  reports: new Map(),
  sandbox_records: new Map(),
};

let dbPromise: Promise<IDBPDatabase> | null = null;

function isIndexedDbSupported(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

async function getDb(): Promise<IDBPDatabase | null> {
  if (!isIndexedDbSupported()) return null;
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAMES.snapshots)) {
          db.createObjectStore(STORE_NAMES.snapshots, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.reports)) {
          db.createObjectStore(STORE_NAMES.reports, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_NAMES.sandboxRecords)) {
          db.createObjectStore(STORE_NAMES.sandboxRecords, { keyPath: 'id' });
        }
      },
    }).catch(() => {
      dbPromise = null;
      return null as unknown as IDBPDatabase;
    });
  }
  const resolved = await dbPromise;
  return resolved ?? null;
}

export async function putArtifactRecord<T extends { id: string }>(
  storeName: ArtifactStoreName,
  schema: z.ZodType<T>,
  record: T,
  maxRecords = 50,
): Promise<{ ok: boolean; backend: 'indexeddb' | 'memory'; error?: string }> {
  const parsed = schema.safeParse(record);
  if (!parsed.success) {
    return {
      ok: false,
      backend: isIndexedDbSupported() ? 'indexeddb' : 'memory',
      error: `Artifact validation failed: ${parsed.error.issues[0]?.message ?? 'Invalid shape'}`,
    };
  }

  const db = await getDb();
  if (!db) {
    const map = memoryStores[storeName];
    map.set(parsed.data.id, parsed.data);
    if (map.size > maxRecords) {
      const oldestKey = map.keys().next().value;
      if (oldestKey) map.delete(oldestKey);
    }
    return { ok: true, backend: 'memory' };
  }

  try {
    await db.put(storeName, parsed.data);
    const keys = await db.getAllKeys(storeName);
    if (keys.length > maxRecords) {
      const overflow = keys.slice(0, keys.length - maxRecords);
      for (const k of overflow) {
        await db.delete(storeName, k);
      }
    }
    return { ok: true, backend: 'indexeddb' };
  } catch (err) {
    memoryStores[storeName].set(parsed.data.id, parsed.data);
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      backend: 'memory',
      error: isQuota
        ? 'Browser storage quota exceeded. Export snapshots or delete older captures to free IndexedDB space.'
        : err instanceof Error
          ? err.message
          : 'IndexedDB write failed; cached in memory',
    };
  }
}

export async function listArtifactRecords<T>(
  storeName: ArtifactStoreName,
  schema: z.ZodType<T>,
): Promise<T[]> {
  const db = await getDb();
  const rawList: unknown[] = db
    ? await db.getAll(storeName).catch(() => Array.from(memoryStores[storeName].values()))
    : Array.from(memoryStores[storeName].values());

  const valid: T[] = [];
  for (const item of rawList) {
    const res = schema.safeParse(item);
    if (res.success) {
      valid.push(res.data);
    }
  }
  return valid;
}

export async function deleteArtifactRecord(
  storeName: ArtifactStoreName,
  id: string,
): Promise<void> {
  memoryStores[storeName].delete(id);
  const db = await getDb();
  if (db) {
    await db.delete(storeName, id).catch(() => undefined);
  }
}

export async function clearArtifactStore(storeName: ArtifactStoreName): Promise<void> {
  memoryStores[storeName].clear();
  const db = await getDb();
  if (db) {
    await db.clear(storeName).catch(() => undefined);
  }
}
