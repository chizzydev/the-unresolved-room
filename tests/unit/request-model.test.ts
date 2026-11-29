import { describe, expect, it } from 'vitest';
import { createRequestRecord, markReturned, refreshRequestTarget } from '../../src/domain/request-model';

describe('request lifecycle', () => {
  it('starts at attempt one and increments only through returned replay transition', () => {
    const first = createRequestRecord({
      targetKey: 'target-a',
      displayTarget: '/missing',
      navigationTarget: '/missing',
      now: 100,
    });
    expect(first.attemptCount).toBe(1);

    const returned = markReturned(first, 1, 200);
    expect(returned.id).toBe(first.id);
    expect(returned.attemptCount).toBe(2);
    expect(returned.lastFailedAt).toBe(200);
  });

  it('refreshes current routing data without changing identity or attempt state', () => {
    const first = createRequestRecord({
      id: 'request-12345678',
      targetKey: 'target-a',
      displayTarget: 'https://example.test/old',
      now: 100,
    });

    const refreshed = refreshRequestTarget(first, {
      displayTarget: 'https://example.test/new?x=1#frag',
      navigationTarget: '/new?x=1#frag',
    });

    expect(refreshed.id).toBe(first.id);
    expect(refreshed.attemptCount).toBe(1);
    expect(refreshed.navigationTarget).toBe('/new?x=1#frag');
  });

  it('refuses to persist unsafe or excessively long history navigation targets', () => {
    const external = createRequestRecord({
      targetKey: 'target-a',
      displayTarget: 'https://evil.test/path',
      navigationTarget: 'https://evil.test/path',
      now: 100,
    });
    expect(external.navigationTarget).toBeNull();

    const tooLong = createRequestRecord({
      targetKey: 'target-b',
      displayTarget: '/long',
      navigationTarget: `/${'x'.repeat(5000)}`,
      now: 100,
    });
    expect(tooLong.navigationTarget).toBeNull();
  });
});
