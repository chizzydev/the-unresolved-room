import { describe, expect, it } from 'vitest';
import { consumeReplayIntent, writeReplayIntent } from '../../src/domain/navigation-intent';
import { MemoryStorage } from './memory-storage';

describe('replay intent', () => {
  it('is one-shot and target-bound', () => {
    const storage = new MemoryStorage();
    expect(writeReplayIntent(storage, {
      requestId: 'request-12345678',
      targetKey: 'target-a',
      fromAttempt: 1,
      issuedAt: 1_000,
    })).toBe(true);

    expect(consumeReplayIntent(storage, 'target-b', 1_100)).toBeNull();
    expect(consumeReplayIntent(storage, 'target-a', 1_100)).toBeNull();
  });

  it('returns a valid intent exactly once', () => {
    const storage = new MemoryStorage();
    writeReplayIntent(storage, {
      requestId: 'request-12345678',
      targetKey: 'target-a',
      fromAttempt: 1,
      issuedAt: 1_000,
    });

    const first = consumeReplayIntent(storage, 'target-a', 1_100);
    expect(first?.requestId).toBe('request-12345678');
    expect(consumeReplayIntent(storage, 'target-a', 1_200)).toBeNull();
  });
});
