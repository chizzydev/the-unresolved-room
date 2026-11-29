import { describe, expect, it } from 'vitest';
import { createRequestRecord, markReturned } from '../../src/domain/request-model';

describe('request lifecycle', () => {
  it('starts at attempt one and increments only through returned replay transition', () => {
    const first = createRequestRecord({ targetKey: 'target-a', displayTarget: '/missing', now: 100 });
    expect(first.attemptCount).toBe(1);

    const returned = markReturned(first, 1, 200);
    expect(returned.id).toBe(first.id);
    expect(returned.attemptCount).toBe(2);
    expect(returned.lastFailedAt).toBe(200);
  });
});
