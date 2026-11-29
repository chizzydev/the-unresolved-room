import { readFile } from 'node:fs/promises';

const html = await readFile('404.html', 'utf8');
const source = await readFile('src/404.ts', 'utf8');
const home = await readFile('src/main.ts', 'utf8');

const requiredHtml = ['request-object', 'routing-form', 'attempt-count', 'SEND AGAIN', 'HOME /', 'THIS ADDRESS'];
for (const marker of requiredHtml) {
  if (!html.includes(marker)) throw new Error(`N3 source gate: missing ${marker}`);
}

if (!source.includes('window.location.reload()')) {
  throw new Error('N3 source gate: unchanged replay is not wired to real document reload');
}
if (!source.includes('writeReplayIntent')) {
  throw new Error('N3 source gate: replay intent missing');
}
if (!home.includes('consumeResolutionIntent')) {
  throw new Error('N3 source gate: post-navigation resolution confirmation missing');
}

console.log('N3 source-shape verification: PASS');
