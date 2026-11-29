import { readFile } from 'node:fs/promises';

const home = await readFile('index.html', 'utf8');
const main = await readFile('src/main.ts', 'utf8');
const motion = await readFile('src/motion/motion-system.ts', 'utf8');
const css = await readFile('src/styles/404.css', 'utf8');
const homeCss = await readFile('src/styles/home.css', 'utf8');

for (const marker of [
  "dataset.deliveryPending = 'true'",
  "dataset.deliveryPendingId",
  'CONFIRMING…',
]) {
  if (!home.includes(marker)) throw new Error(`R3 delivery pre-paint gate: missing ${marker}`);
}

if (!homeCss.includes('html[data-delivery-pending="true"] #resolution-receipt[hidden]')) {
  throw new Error('R3 delivery pre-paint gate: hidden receipt is not revealed before module execution');
}

if (!main.includes("removeAttribute('data-delivery-pending')")) {
  throw new Error('R3 delivery state cleanup missing');
}

for (const marker of [
  'Final 2–3 px mechanical seating',
  'x: -3',
  'scaleX: 0.996',
  '515',
  '540',
]) {
  if (!motion.includes(marker)) throw new Error(`R3 seating gate: missing ${marker}`);
}

for (const marker of [
  'repeating-linear-gradient',
  '.destination-carriage[data-dragging="true"]',
  '.carriage-grip::after',
]) {
  if (!css.includes(marker)) throw new Error(`R3 carriage affordance gate: missing ${marker}`);
}

const allSource = [home, main, motion, css, homeCss].join('\n');
if (/AudioContext|createOscillator|<audio|autoplay/i.test(allSource)) {
  throw new Error('R3 scope gate: audio implementation found despite explicit silent-build direction');
}

console.log('N6 R3 local-refinement source verification: PASS');
