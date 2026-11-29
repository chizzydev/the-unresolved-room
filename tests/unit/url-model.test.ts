import { describe, expect, it } from 'vitest';
import { stableTargetKey } from '../../src/domain/url-model';

describe('target identity', () => {
  it('is deterministic and distinguishes unrelated failed targets', () => {
    expect(stableTargetKey('/one?x=1#frag')).toBe(stableTargetKey('/one?x=1#frag'));
    expect(stableTargetKey('/one?x=1#frag')).not.toBe(stableTargetKey('/two?x=1#frag'));
  });
});
