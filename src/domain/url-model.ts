export interface CurrentRequestTarget {
  key: string;
  navigationTarget: string;
  displayTarget: string;
}

export function readCurrentRequestTarget(locationLike: Pick<Location, 'pathname' | 'search' | 'hash' | 'href'>): CurrentRequestTarget {
  const navigationTarget = `${locationLike.pathname}${locationLike.search}${locationLike.hash}`;
  return {
    key: stableTargetKey(navigationTarget),
    navigationTarget,
    displayTarget: locationLike.href,
  };
}

export function stableTargetKey(value: string): string {
  // Two independent 32-bit rolling hashes plus length. This is not a security
  // primitive; it is a bounded deterministic local key for potentially huge URLs.
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    h1 = Math.imul(h1 ^ code, 0x01000193);
    h2 = Math.imul(h2 ^ (code + index), 0x85ebca6b);
  }

  return `t-${(h1 >>> 0).toString(36)}-${(h2 >>> 0).toString(36)}-${value.length.toString(36)}`;
}
