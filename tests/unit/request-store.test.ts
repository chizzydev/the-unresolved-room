import { describe, expect, it } from 'vitest';
import { createRequestRecord } from '../../src/domain/request-model';
import { REQUEST_STORE_KEY, loadUnresolved, upsertUnresolved } from '../../src/domain/request-store';
import { MemoryStorage } from './memory-storage';

describe('request store', () => {
  it('recovers corrupted storage to empty safe state', () => {
    const storage = new MemoryStorage();
    storage.setItem(REQUEST_STORE_KEY, '{not-json');
    expect(loadUnresolved(storage)).toEqual([]);
    expect(storage.getItem(REQUEST_STORE_KEY)).toBeNull();
  });

  it('keeps every unresolved request while ordering newest first', () => {
    const storage = new MemoryStorage();
    for (let index = 0; index < 6; index += 1) {
      upsertUnresolved(storage, createRequestRecord({
        id: `request-${index}`,
        targetKey: `target-${index}`,
        displayTarget: `/missing-${index}`,
        now: 100 + index,
      }));
    }

    const records = loadUnresolved(storage);
    expect(records).toHaveLength(6);
    expect(records.map((item) => item.id)).toEqual(['request-5', 'request-4', 'request-3', 'request-2', 'request-1', 'request-0']);
  });
});
