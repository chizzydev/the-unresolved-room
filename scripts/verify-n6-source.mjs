import { readFile } from 'node:fs/promises';

const html = await readFile('404.html', 'utf8');
const source = await readFile('src/404.ts', 'utf8');
const motion = await readFile('src/motion/motion-system.ts', 'utf8');
const css = await readFile('src/styles/404.css', 'utf8');

for (const marker of [
  'request-carrier',
  'memory-shadow',
  'destination-carriage',
  'request-rack',
  'NOTHING UNRESOLVED DISAPPEARS.',
]) {
  if (!html.includes(marker)) throw new Error(`N6 surface gate: missing ${marker}`);
}

if (!source.includes("import('./motion/motion-system')")) {
  throw new Error('N6 surface gate: Anime.js motion is not dynamically isolated from product semantics');
}

if (!source.includes('window.location.reload()')) {
  throw new Error('N6 surface gate: real unchanged replay was lost');
}

for (const marker of ['animate', 'createTimeline', 'spring']) {
  if (!motion.includes(marker)) throw new Error(`N6 motion gate: missing Anime.js primitive ${marker}`);
}

if (!motion.includes("prefers-reduced-motion: reduce")) {
  throw new Error('N6 motion gate: reduced-motion exit missing');
}

if (/https?:\/\//i.test(css)) {
  throw new Error('N6 surface gate: remote asset/network reference found in CSS');
}

const domainFiles = [
  'src/domain/request-model.ts',
  'src/domain/request-store.ts',
  'src/domain/navigation-intent.ts',
  'src/domain/url-model.ts',
];
for (const file of domainFiles) {
  const domain = await readFile(file, 'utf8');
  if (/animejs/i.test(domain)) {
    throw new Error(`N6 architecture gate: Anime.js leaked into domain semantics (${file})`);
  }
}

console.log('N6 surface/motion source-shape verification: PASS');
