import { describe, expect, it } from 'vitest';
import {
  MAX_DISPLAY_TARGET_LENGTH,
  createRequestRecord,
  isRequestRecord,
  markReturned,
} from '../../src/domain/request-model';
import {
  REQUEST_STORE_KEY,
  loadUnresolved,
  saveUnresolved,
  upsertUnresolved,
} from '../../src/domain/request-store';
import {
  REPLAY_INTENT_KEY,
  RESOLUTION_INTENT_KEY,
  consumeReplayIntent,
  consumeResolutionIntent,
  writeReplayIntent,
  writeResolutionIntent,
} from '../../src/domain/navigation-intent';
import { stableTargetKey } from '../../src/domain/url-model';
import { MemoryStorage } from './memory-storage';

describe('N8 adversarial domain closure', () => {
  it('bounds display data, clamps attempts, and rejects navigation that can escape origin', () => {
    const huge = `https://example.invalid/${'x'.repeat(5000)}`;

    const record = createRequestRecord({
      id: 'request-adversarial-0001',
      targetKey: 'target-adversarial',
      displayTarget: huge,
      navigationTarget: '//evil.example/escape',
      attemptCount: 99_999_999,
      now: 100,
    });

    expect(record.displayTarget.length).toBeLessThanOrEqual(MAX_DISPLAY_TARGET_LENGTH);
    expect(record.attemptCount).toBe(1_000_000);
    expect(record.navigationTarget).toBeNull();

    for (const unsafe of [
      'https://evil.example/path',
      '//evil.example/path',
      '/\\evil.example/path',
      '/safe\u0000unsafe',
    ]) {
      const candidate = { ...record, navigationTarget: unsafe };
      expect(isRequestRecord(candidate)).toBe(false);
    }

    const safe = createRequestRecord({
      id: 'request-adversarial-0002',
      targetKey: 'target-safe',
      displayTarget: '/deep/missing',
      navigationTarget: '/deep/missing?x=1#section',
      now: 101,
    });
    expect(safe.navigationTarget).toBe('/deep/missing?x=1#section');
    expect(isRequestRecord(safe)).toBe(true);
  });

  it('keeps returned attempts monotonic even when replay metadata is stale or exaggerated', () => {
    const record = createRequestRecord({
      id: 'request-monotonic-0001',
      targetKey: 'target-monotonic',
      displayTarget: '/missing',
      attemptCount: 8,
      now: 100,
    });

    expect(markReturned(record, 2, 200).attemptCount).toBe(9);
    expect(markReturned(record, 40, 300).attemptCount).toBe(41);
  });

  it('survives inaccessible storage and still returns a bounded in-memory result', () => {
    const throwing = {
      length: 0,
      clear() { throw new Error('blocked'); },
      getItem() { throw new Error('blocked'); },
      key() { return null; },
      removeItem() { throw new Error('blocked'); },
      setItem() { throw new Error('blocked'); },
    } as Storage;

    expect(loadUnresolved(throwing)).toEqual([]);

    const records = Array.from({ length: 7 }, (_, index) =>
      createRequestRecord({
        id: `request-blocked-${index}`,
        targetKey: `target-blocked-${index}`,
        displayTarget: `/missing-${index}`,
        now: 100 + index,
      }),
    );

    expect(saveUnresolved(throwing, records)).toHaveLength(4);
  });

  it('sanitizes malformed persisted records and preserves the four-record bound', () => {
    const storage = new MemoryStorage();
    const valid = createRequestRecord({
      id: 'request-valid-0001',
      targetKey: 'target-valid',
      displayTarget: '/valid',
      navigationTarget: '/valid',
      now: 500,
    });

    storage.setItem(REQUEST_STORE_KEY, JSON.stringify({
      version: 1,
      unresolved: [
        valid,
        { ...valid, id: 'request-unsafe-0002', targetKey: 'unsafe-key', navigationTarget: '//evil.example' },
        { nonsense: true },
      ],
    }));

    expect(loadUnresolved(storage).map((item) => item.id)).toEqual(['request-valid-0001']);

    for (let index = 0; index < 8; index += 1) {
      upsertUnresolved(storage, createRequestRecord({
        id: `request-bound-${index}`,
        targetKey: `target-bound-${index}`,
        displayTarget: `/bound-${index}`,
        now: 1000 + index,
      }));
    }

    expect(loadUnresolved(storage)).toHaveLength(4);
  });

  it('treats replay and resolution intents as fresh, target-bound, one-shot state only', () => {
    const storage = new MemoryStorage();

    writeReplayIntent(storage, {
      requestId: 'request-replay-0001',
      targetKey: 'target-replay',
      fromAttempt: 3,
      issuedAt: 10_000,
    });

    expect(consumeReplayIntent(storage, 'wrong-target', 10_100)).toBeNull();
    expect(storage.getItem(REPLAY_INTENT_KEY)).toBeNull();

    writeReplayIntent(storage, {
      requestId: 'request-replay-0001',
      targetKey: 'target-replay',
      fromAttempt: 3,
      issuedAt: 10_000,
    });
    expect(consumeReplayIntent(storage, 'target-replay', 10_000 + 10 * 60 * 1000 + 1)).toBeNull();
    expect(storage.getItem(REPLAY_INTENT_KEY)).toBeNull();

    writeResolutionIntent(storage, 'request-resolution-0001', 20_000);
    expect(consumeResolutionIntent(storage, 20_100)?.requestId).toBe('request-resolution-0001');
    expect(consumeResolutionIntent(storage, 20_200)).toBeNull();
    expect(storage.getItem(RESOLUTION_INTENT_KEY)).toBeNull();
  });

  it('produces deterministic bounded target keys for very large URLs', () => {
    const huge = `/missing/${'segment/'.repeat(800)}?q=${'z'.repeat(2000)}#tail`;
    const first = stableTargetKey(huge);
    const second = stableTargetKey(huge);
    const changed = stableTargetKey(`${huge}x`);

    expect(first).toBe(second);
    expect(changed).not.toBe(first);
    expect(first.length).toBeLessThan(160);
  });
});
