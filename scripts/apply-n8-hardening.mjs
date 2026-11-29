import { readFile, writeFile } from 'node:fs/promises';

const path = 'src/domain/request-model.ts';
let source = await readFile(path, 'utf8');

const oldBlock = `function isSafeNavigationTarget(value: string): boolean {
  return value.startsWith('/') && value.length <= MAX_NAVIGATION_TARGET_LENGTH;
}`;

const newBlock = `function isSafeNavigationTarget(value: string): boolean {
  if (!value.startsWith('/') || value.length > MAX_NAVIGATION_TARGET_LENGTH) return false;

  // A restore target is always a same-origin document path produced from
  // location.pathname + search + hash. Reject protocol-relative and
  // backslash-network forms that a tampered localStorage record could use to
  // escape the product origin when assigned to an anchor.
  if (value.startsWith('//') || value.startsWith('/\\\\')) return false;

  // Raw control characters are never valid product-generated navigation
  // targets. Legitimate URL controls arrive percent-encoded by the browser.
  return !/[\\u0000-\\u001F\\u007F]/.test(value);
}`;

if (!source.includes(oldBlock)) {
  if (source.includes('value.startsWith(\'//\')') && source.includes("value.startsWith('/\\\\')")) {
    console.log('N8 navigation hardening already applied.');
  } else {
    throw new Error('N8 request-model patch: expected isSafeNavigationTarget block not found');
  }
} else {
  source = source.replace(oldBlock, newBlock);
  await writeFile(path, source);
  console.log('N8 same-origin restore hardening: APPLIED');
}
