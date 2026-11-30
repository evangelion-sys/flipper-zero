import { z } from 'zod';

const memoryFallback = new Map<string, string>();
let corruptionRecoveryCount = 0;
let quotaExceededCount = 0;

const SENSITIVE_KEY_PATTERN =
  /token|secret|password|passwd|api_?key|private_?key|credential|auth|cookie|session_?secret|bearer/i;

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

function hasLocalStorage(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = '__flipper_lab_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function readPersistedJson<T>(
  key: string,
  schema: z.ZodType<T>,
  fallback: T,
): T {
  const result = readVersionedPersistedJson(key, schema, fallback);
  return result.data;
}

export interface VersionedReadResult<T> {
  data: T;
  found: boolean;
  recoveredFromCorruption: boolean;
  migrated: boolean;
  storageMode: 'localStorage' | 'memoryFallback';
}

export function readVersionedPersistedJson<T>(
  key: string,
  schema: z.ZodType<T>,
  fallback: T,
  options?: {
    migrate?: (raw: unknown) => T | null;
    resetOnCorruption?: boolean;
  },
): VersionedReadResult<T> {
  const lsAvailable = hasLocalStorage();
  const storageMode: 'localStorage' | 'memoryFallback' = lsAvailable
    ? 'localStorage'
    : 'memoryFallback';

  try {
    const raw = lsAvailable
      ? window.localStorage.getItem(key)
      : (memoryFallback.get(key) ?? null);

    if (!raw) {
      return {
        data: fallback,
        found: false,
        recoveredFromCorruption: false,
        migrated: false,
        storageMode,
      };
    }

    const parsed: unknown = JSON.parse(raw);
    const direct = schema.safeParse(parsed);
    if (direct.success) {
      return {
        data: direct.data,
        found: true,
        recoveredFromCorruption: false,
        migrated: false,
        storageMode,
      };
    }

    if (options?.migrate) {
      const migrated = options.migrate(parsed);
      if (migrated !== null) {
        const revalidated = schema.safeParse(migrated);
        if (revalidated.success) {
          writePersistedJson(key, schema, revalidated.data);
          return {
            data: revalidated.data,
            found: true,
            recoveredFromCorruption: false,
            migrated: true,
            storageMode,
          };
        }
      }
    }

    corruptionRecoveryCount += 1;
    if (options?.resetOnCorruption) {
      removePersistedKey(key);
    }

    return {
      data: fallback,
      found: true,
      recoveredFromCorruption: true,
      migrated: false,
      storageMode,
    };
  } catch {
    corruptionRecoveryCount += 1;
    if (options?.resetOnCorruption) {
      removePersistedKey(key);
    }
    return {
      data: fallback,
      found: false,
      recoveredFromCorruption: true,
      migrated: false,
      storageMode,
    };
  }
}

export function writePersistedJson<T>(
  key: string,
  schema: z.ZodType<T>,
  value: T,
): boolean {
  try {
    const validated = schema.parse(value);
    const serialized = JSON.stringify(validated);
    if (hasLocalStorage()) {
      window.localStorage.setItem(key, serialized);
    } else {
      memoryFallback.set(key, serialized);
    }
    return true;
  } catch (err) {
    if (isQuotaError(err)) {
      quotaExceededCount += 1;
      try {
        const validated = schema.parse(value);
        memoryFallback.set(key, JSON.stringify(validated));
      } catch {
        // Ignore invalid payload
      }
    }
    return false;
  }
}

export function removePersistedKey(key: string): void {
  try {
    if (hasLocalStorage()) {
      window.localStorage.removeItem(key);
    }
    memoryFallback.delete(key);
  } catch {
    memoryFallback.delete(key);
  }
}

export function sanitizeDiagnosticsPayload<T>(input: T, depth = 0): T {
  if (depth > 8 || input === null || input === undefined) {
    return input;
  }
  if (typeof input === 'string') {
    if (input.length > 4000) {
      return `${input.slice(0, 4000)}…[truncated]` as unknown as T;
    }
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeDiagnosticsPayload(item, depth + 1)) as unknown as T;
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else if (typeof v !== 'function' && typeof v !== 'symbol') {
        out[k] = sanitizeDiagnosticsPayload(v, depth + 1);
      }
    }
    return out as T;
  }
  return input;
}

export interface PersistenceHealthStatus {
  localStorageAvailable: boolean;
  indexedDbAvailable: boolean;
  activeStorageMode: 'indexeddb+localStorage' | 'localStorage' | 'memoryFallback';
  recoveredCorruptionsCount: number;
  quotaExceededCount: number;
  knownLocalKeysPresent: string[];
}

export function getPersistenceHealth(): PersistenceHealthStatus {
  const ls = hasLocalStorage();
  const idb = typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  const knownKeys = [
    'flipper_lab_academy_v1',
    'flipper_lab_protocol_progress_v1',
    'flipper_lab_vfs_v1',
    'flipper_lab_device_settings_v1',
    'flipper_lab_workspace_prefs_v1',
  ];
  const present = ls
    ? knownKeys.filter((k) => {
        try {
          return window.localStorage.getItem(k) !== null;
        } catch {
          return false;
        }
      })
    : knownKeys.filter((k) => memoryFallback.has(k));

  return {
    localStorageAvailable: ls,
    indexedDbAvailable: idb,
    activeStorageMode: idb && ls ? 'indexeddb+localStorage' : ls ? 'localStorage' : 'memoryFallback',
    recoveredCorruptionsCount: corruptionRecoveryCount,
    quotaExceededCount,
    knownLocalKeysPresent: present,
  };
}
