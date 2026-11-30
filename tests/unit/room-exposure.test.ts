import { describe, it, expect } from 'vitest';
import { createRequestRecord } from '../../src/domain/request-model';
import { readRoomExposure } from '../../src/domain/room-exposure';

const record = (key: string, attemptCount = 1) => createRequestRecord({
  id: `exposure-${key}-0001`, targetKey: `t-${key}`, displayTarget: `/${key}`, now: 1, attemptCount,
});
describe('room exposure without fabricated request attempts', () => {
  it('keeps the first visit quiet and preserves the original retry path', () => {
    const first = record('first');
    expect(readRoomExposure(first, [first]).aftercareAvailable).toBe(false);
    expect(readRoomExposure(record('first', 2), [first]).aftercareAvailable).toBe(true);
  });
  it('reacts to two, three and five distinct retained addresses', () => {
    const records = ['a', 'b', 'c', 'd', 'e'].map(key => record(key));
    for (const [count, stage] of [[2, 'authorized'], [3, 'waiting'], [5, 'extended']] as const) {
      expect(readRoomExposure(records[count - 1], records.slice(0, count))).toEqual({
        openRequestCount: count, aftercareAvailable: true, stage,
      });
    }
    expect(records.every(item => item.attemptCount === 1)).toBe(true);
  });
  it('does not count duplicate records or a reload as new exposure', () => {
    const first = record('first');
    expect(readRoomExposure(first, [first, { ...first, id: 'duplicate-record' }])).toEqual({
      openRequestCount: 1, aftercareAvailable: false, stage: 'initial',
    });
  });
  it('keeps a held cup returnable after other requests have been resolved', () => {
    const current = { ...record('remaining'), refreshmentTakenAtAttempt: 1 };
    expect(readRoomExposure(current, [current]).aftercareAvailable).toBe(true);
    expect(readRoomExposure({ ...current, refreshmentTakenAtAttempt: undefined }, [current]).aftercareAvailable).toBe(false);
  });
});
