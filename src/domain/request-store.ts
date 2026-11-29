import {
  MAX_UNRESOLVED_REQUESTS,
  REQUEST_SCHEMA_VERSION,
  type RequestRecord,
  isRequestRecord,
} from './request-model';

export const REQUEST_STORE_KEY = 'unresolved-room:v1:requests';

interface RequestEnvelope {
  version: typeof REQUEST_SCHEMA_VERSION;
  unresolved: RequestRecord[];
}

export function safeStorage(factory: () => Storage): Storage | null {
  try {
    return factory();
  } catch {
    return null;
  }
}

export function loadUnresolved(storage: Storage | null): RequestRecord[] {
  if (!storage) return [];

  try {
    const raw = storage.getItem(REQUEST_STORE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as Partial<RequestEnvelope>;
    if (parsed.version !== REQUEST_SCHEMA_VERSION || !Array.isArray(parsed.unresolved)) {
      storage.removeItem(REQUEST_STORE_KEY);
      return [];
    }

    const valid = parsed.unresolved
      .filter(isRequestRecord)
      .sort((a, b) => b.lastFailedAt - a.lastFailedAt)
      .slice(0, MAX_UNRESOLVED_REQUESTS);

    // Rewrite a sanitized envelope when malformed records were discarded or the
    // list exceeded the bounded rack size.
    if (valid.length !== parsed.unresolved.length) {
      saveUnresolved(storage, valid);
    }

    return valid;
  } catch {
    try {
      storage.removeItem(REQUEST_STORE_KEY);
    } catch {
      // Storage may itself be unavailable. The caller still gets safe empty state.
    }
    return [];
  }
}

export function saveUnresolved(storage: Storage | null, records: RequestRecord[]): RequestRecord[] {
  const bounded = [...records]
    .filter(isRequestRecord)
    .sort((a, b) => b.lastFailedAt - a.lastFailedAt)
    .slice(0, MAX_UNRESOLVED_REQUESTS);

  if (!storage) return bounded;

  const envelope: RequestEnvelope = {
    version: REQUEST_SCHEMA_VERSION,
    unresolved: bounded,
  };

  try {
    storage.setItem(REQUEST_STORE_KEY, JSON.stringify(envelope));
  } catch {
    // The in-memory result remains usable for this document even if persistence
    // is blocked or quota is exhausted.
  }

  return bounded;
}

export function upsertUnresolved(storage: Storage | null, record: RequestRecord): RequestRecord[] {
  const existing = loadUnresolved(storage).filter((item) => item.id !== record.id && item.targetKey !== record.targetKey);
  return saveUnresolved(storage, [record, ...existing]);
}

export function removeUnresolved(storage: Storage | null, requestId: string): RequestRecord[] {
  return saveUnresolved(storage, loadUnresolved(storage).filter((item) => item.id !== requestId));
}

export function findByTargetKey(records: RequestRecord[], targetKey: string): RequestRecord | undefined {
  return records.find((item) => item.targetKey === targetKey);
}

export function findById(records: RequestRecord[], requestId: string): RequestRecord | undefined {
  return records.find((item) => item.id === requestId);
}
