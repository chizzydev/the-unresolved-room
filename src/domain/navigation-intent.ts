export const REPLAY_INTENT_KEY = 'unresolved-room:v1:replay-intent';
export const RESOLUTION_INTENT_KEY = 'unresolved-room:v1:resolution-intent';
const INTENT_VERSION = 1 as const;
const MAX_INTENT_AGE_MS = 10 * 60 * 1000;

export interface ReplayIntent {
  version: typeof INTENT_VERSION;
  requestId: string;
  targetKey: string;
  fromAttempt: number;
  issuedAt: number;
}

export interface ResolutionIntent {
  version: typeof INTENT_VERSION;
  requestId: string;
  issuedAt: number;
}

export function writeReplayIntent(storage: Storage | null, intent: Omit<ReplayIntent, 'version'>): boolean {
  return writeIntent(storage, REPLAY_INTENT_KEY, { version: INTENT_VERSION, ...intent });
}

export function consumeReplayIntent(storage: Storage | null, targetKey: string, now: number): ReplayIntent | null {
  const value = consumeIntent(storage, REPLAY_INTENT_KEY);
  if (!isReplayIntent(value)) return null;
  if (value.targetKey !== targetKey) return null;
  if (!isFresh(value.issuedAt, now)) return null;
  return value;
}

export function writeResolutionIntent(storage: Storage | null, requestId: string, issuedAt: number): boolean {
  return writeIntent(storage, RESOLUTION_INTENT_KEY, {
    version: INTENT_VERSION,
    requestId,
    issuedAt,
  } satisfies ResolutionIntent);
}

export function consumeResolutionIntent(storage: Storage | null, now: number): ResolutionIntent | null {
  const value = consumeIntent(storage, RESOLUTION_INTENT_KEY);
  if (!isResolutionIntent(value)) return null;
  if (!isFresh(value.issuedAt, now)) return null;
  return value;
}

function writeIntent(storage: Storage | null, key: string, value: unknown): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function consumeIntent(storage: Storage | null, key: string): unknown {
  if (!storage) return null;

  try {
    const raw = storage.getItem(key);
    // One-shot semantics: clear before parsing/validation so refresh cannot replay
    // the same intent twice, even if the stored value is malformed.
    storage.removeItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore secondary storage failure.
    }
    return null;
  }
}

function isReplayIntent(value: unknown): value is ReplayIntent {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ReplayIntent>;
  return (
    candidate.version === INTENT_VERSION &&
    typeof candidate.requestId === 'string' && candidate.requestId.length >= 8 && candidate.requestId.length <= 128 &&
    typeof candidate.targetKey === 'string' && candidate.targetKey.length >= 3 && candidate.targetKey.length <= 160 &&
    Number.isInteger(candidate.fromAttempt) && (candidate.fromAttempt ?? 0) >= 1 && (candidate.fromAttempt ?? 0) <= 1_000_000 &&
    typeof candidate.issuedAt === 'number' && Number.isFinite(candidate.issuedAt)
  );
}

function isResolutionIntent(value: unknown): value is ResolutionIntent {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ResolutionIntent>;
  return (
    candidate.version === INTENT_VERSION &&
    typeof candidate.requestId === 'string' && candidate.requestId.length >= 8 && candidate.requestId.length <= 128 &&
    typeof candidate.issuedAt === 'number' && Number.isFinite(candidate.issuedAt)
  );
}

function isFresh(issuedAt: number, now: number): boolean {
  const age = now - issuedAt;
  return age >= -5_000 && age <= MAX_INTENT_AGE_MS;
}
