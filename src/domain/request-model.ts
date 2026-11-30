export const REQUEST_SCHEMA_VERSION = 1 as const;
export const VISIBLE_REQUEST_CAPACITY = 4;
export const MAX_DISPLAY_TARGET_LENGTH = 1200;
export const MAX_NAVIGATION_TARGET_LENGTH = 4096;

export type RequestStatus = 'unresolved';

export interface RequestRecord {
  version: typeof REQUEST_SCHEMA_VERSION;
  id: string;
  targetKey: string;
  displayTarget: string;
  navigationTarget?: string | null;
  attemptCount: number;
  disposalRefusals?: number;
  refreshmentTakenAtAttempt?: number;
  status: RequestStatus;
  createdAt: number;
  lastFailedAt: number;
}

export function createRequestRecord(input: {
  id?: string;
  targetKey: string;
  displayTarget: string;
  navigationTarget?: string;
  now: number;
  attemptCount?: number;
}): RequestRecord {
  return {
    version: REQUEST_SCHEMA_VERSION,
    id: input.id ?? createRequestId(),
    targetKey: input.targetKey,
    displayTarget: boundDisplayTarget(input.displayTarget),
    navigationTarget: normalizeNavigationTarget(input.navigationTarget),
    attemptCount: normalizeAttempt(input.attemptCount ?? 1),
    status: 'unresolved',
    createdAt: input.now,
    lastFailedAt: input.now,
  };
}

export function refreshRequestTarget(
  record: RequestRecord,
  input: { displayTarget: string; navigationTarget: string },
): RequestRecord {
  return {
    ...record,
    displayTarget: boundDisplayTarget(input.displayTarget),
    navigationTarget: normalizeNavigationTarget(input.navigationTarget),
  };
}

export function markReturned(record: RequestRecord, fromAttempt: number, now: number): RequestRecord {
  return {
    ...record,
    attemptCount: Math.min(1_000_000, Math.max(record.attemptCount, normalizeAttempt(fromAttempt)) + 1),
    lastFailedAt: now,
    status: 'unresolved',
  };
}

export function isRequestRecord(value: unknown): value is RequestRecord {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<RequestRecord>;

  const navigationTargetValid =
    candidate.navigationTarget === undefined ||
    candidate.navigationTarget === null ||
    isSafeNavigationTarget(candidate.navigationTarget);

  return (
    candidate.version === REQUEST_SCHEMA_VERSION &&
    typeof candidate.id === 'string' && candidate.id.length >= 8 && candidate.id.length <= 128 &&
    typeof candidate.targetKey === 'string' && candidate.targetKey.length >= 3 && candidate.targetKey.length <= 160 &&
    typeof candidate.displayTarget === 'string' && candidate.displayTarget.length <= MAX_DISPLAY_TARGET_LENGTH + 1 &&
    navigationTargetValid &&
    (candidate.disposalRefusals === undefined ||
      (Number.isInteger(candidate.disposalRefusals) && candidate.disposalRefusals >= 0 && candidate.disposalRefusals <= 99)) &&
    Number.isInteger(candidate.attemptCount) && (candidate.attemptCount ?? 0) >= 1 && (candidate.attemptCount ?? 0) <= 1_000_000 &&
    (candidate.refreshmentTakenAtAttempt === undefined ||
      (Number.isInteger(candidate.refreshmentTakenAtAttempt) && candidate.refreshmentTakenAtAttempt >= 1 && candidate.refreshmentTakenAtAttempt <= (candidate.attemptCount ?? 0))) &&
    candidate.status === 'unresolved' &&
    typeof candidate.createdAt === 'number' && Number.isFinite(candidate.createdAt) &&
    typeof candidate.lastFailedAt === 'number' && Number.isFinite(candidate.lastFailedAt)
  );
}

export function shortRequestId(id: string): string {
  const compact = id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toUpperCase();
  return `UR-${compact || 'UNKNOWN'}`;
}

function createRequestId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Fall through to a non-cryptographic uniqueness fallback. Identity is local,
    // not a security credential.
  }

  const random = Math.random().toString(36).slice(2);
  return `ur-${Date.now().toString(36)}-${random}`;
}

function boundDisplayTarget(value: string): string {
  if (value.length <= MAX_DISPLAY_TARGET_LENGTH) return value;

  const headLength = Math.floor(MAX_DISPLAY_TARGET_LENGTH * 0.72);
  const tailLength = MAX_DISPLAY_TARGET_LENGTH - headLength - 1;
  return `${value.slice(0, headLength)}…${value.slice(-tailLength)}`;
}

function normalizeNavigationTarget(value: string | undefined): string | null {
  if (!value || !isSafeNavigationTarget(value)) return null;
  return value;
}

function isSafeNavigationTarget(value: string): boolean {
  if (!value.startsWith('/') || value.length > MAX_NAVIGATION_TARGET_LENGTH) return false;

  // A restore target is always a same-origin document path produced from
  // location.pathname + search + hash. Reject protocol-relative and
  // backslash-network forms that a tampered localStorage record could use to
  // escape the product origin when assigned to an anchor.
  if (value.startsWith('//') || value.startsWith('/\\')) return false;

  // Raw control characters are never valid product-generated navigation
  // targets. Legitimate URL controls arrive percent-encoded by the browser.
  return !/[\u0000-\u001F\u007F]/.test(value);
}

function normalizeAttempt(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(1_000_000, Math.max(1, Math.trunc(value)));
}
