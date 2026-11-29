import { readFile } from 'node:fs/promises';

const css = await readFile('src/styles/404.css', 'utf8');
const homeCss = await readFile('src/styles/home.css', 'utf8');

for (const marker of [
  'white-space: nowrap',
  'height: 44px',
  '.request-meta {',
  'grid-template-columns: minmax(0, 1.4fr) minmax(72px, .6fr)',
  '.destination-options {',
  'grid-template-columns: 1fr 1fr',
  '.request-rack[data-empty="true"]',
  'display: none',
]) {
  if (!css.includes(marker)) throw new Error(`R4 mobile source gate: missing ${marker}`);
}

if (css.includes('.detent-track { display: none; }')) {
  throw new Error('R4 mobile gate: physical routing detent is still disabled on mobile');
}

for (const marker of [
  'place-items: start center',
  'grid-template-columns: minmax(0, 1.35fr) minmax(86px, .65fr)',
  'min-height: 48px',
]) {
  if (!homeCss.includes(marker)) throw new Error(`R4 mobile Home gate: missing ${marker}`);
}

console.log('N6 R4 mobile-composition source verification: PASS');
