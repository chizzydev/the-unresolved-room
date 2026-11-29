import { readFile } from 'node:fs/promises';

const html = await readFile('404.html', 'utf8');
const source = await readFile('src/404.ts', 'utf8');
const model = await readFile('src/domain/request-model.ts', 'utf8');

const htmlMarkers = [
  '<fieldset>',
  'type="radio"',
  'THIS ADDRESS',
  'HOME /',
  'SEND AGAIN',
  'unresolved-list',
  '404 recovery',
];
for (const marker of htmlMarkers) {
  if (!html.includes(marker)) throw new Error(`N4 source gate: missing semantic marker ${marker}`);
}

if (!source.includes('renderHistory')) {
  throw new Error('N4 source gate: unresolved history is not rendered');
}
if (!source.includes('data-history-request-id')) {
  throw new Error('N4 source gate: history request identity witness missing');
}
if (!source.includes('window.location.reload()')) {
  throw new Error('N4 source gate: unchanged replay lost its real document reload');
}
if (!model.includes('MAX_NAVIGATION_TARGET_LENGTH')) {
  throw new Error('N4 source gate: persisted history navigation target is not bounded');
}
if (/from ['"]animejs/.test(source)) {
  throw new Error('N4 source gate: Anime.js entered semantic interaction before N6');
}

console.log('N4 semantic source-shape verification: PASS');
