import { readFile } from 'node:fs/promises';

const ts = await readFile('src/404.ts', 'utf8');
const css = await readFile('src/styles/404.css', 'utf8');

for (const marker of [
  "requestRack.dataset.count = String(previous.length)",
  "listItem.className = 'history-slot'",
  "targetLabel.textContent = 'FAILED REQUEST'",
  "restore.textContent = 'RESTORE →'",
  "history-target-value",
]) {
  if (!ts.includes(marker)) throw new Error(`N7 source gate missing: ${marker}`);
}

for (const marker of [
  '/* N7 / POPULATED HISTORY RACK */',
  '.request-rack[data-empty="false"]',
  '.history-slot-header',
  '.history-target-value',
  '-webkit-line-clamp: 2',
  '@media (max-width: 620px)',
]) {
  if (!css.includes(marker)) throw new Error(`N7 CSS gate missing: ${marker}`);
}

if (!css.includes('height: 54px;') || !css.includes('height: 48px;')) {
  throw new Error('N7 router geometry lock missing');
}

console.log('N7 populated-history source verification: PASS');
