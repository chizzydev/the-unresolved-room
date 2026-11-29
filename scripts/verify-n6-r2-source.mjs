import { readFile } from 'node:fs/promises';

const html = await readFile('404.html', 'utf8');
const home = await readFile('index.html', 'utf8');
const source = await readFile('src/404.ts', 'utf8');
const motion = await readFile('src/motion/motion-system.ts', 'utf8');
const css = await readFile('src/styles/404.css', 'utf8');

for (const marker of [
  "dataset.returnPending = 'true'",
  'destination-track',
  'destination-carriage',
  'data-empty="true"',
  'NOTHING UNRESOLVED DISAPPEARS.',
]) {
  if (!html.includes(marker)) throw new Error(`R2 judge gate: missing ${marker}`);
}

for (const marker of [
  'REQUEST DELIVERED',
  'Unresolved register cleared',
  'resolution-request-id',
]) {
  if (!home.includes(marker)) throw new Error(`R2 success gate: missing ${marker}`);
}

if (!source.includes('commitDestinationFromCarriage')) {
  throw new Error('R2 interaction gate: carriage does not commit native semantic destination');
}
if (!source.includes('window.location.reload()')) {
  throw new Error('R2 theorem gate: real replay lost');
}
if (!source.includes("requestRack.dataset.empty")) {
  throw new Error('R2 surface gate: rack does not collapse from real history state');
}

for (const marker of [
  "addEventListener('pointerdown'",
  "addEventListener('pointermove'",
  'spring({ stiffness: 240',
  "removeAttribute('data-return-pending')",
]) {
  if (!motion.includes(marker)) throw new Error(`R2 motion gate: missing ${marker}`);
}

if (!css.includes('.request-rack[data-empty="true"]')) {
  throw new Error('R2 surface gate: empty rack collapse CSS missing');
}

console.log('N6 R2 judge-surgical source verification: PASS');
