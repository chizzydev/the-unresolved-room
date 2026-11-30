import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';

const mustExist = ['dist/index.html', 'dist/404.html'];
for (const path of mustExist) {
  await access(path, constants.R_OK);
}

const missingDocument = await readFile('dist/404.html', 'utf8');
for (const required of ['id="request-object"', 'id="routing-form"', 'id="failed-request"', 'href="/"']) {
  if (!missingDocument.includes(required)) throw new Error(`Incomplete 404 document: missing ${required}`);
}
const builtAssets = [...missingDocument.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)];
if (builtAssets.length === 0) throw new Error('404 document has no compiled assets');
for (const [, asset] of builtAssets) await access(`dist${asset}`, constants.R_OK);

const netlify = await readFile('netlify.toml', 'utf8');
if (/\/\*\s+\/index\.html\s+200/.test(netlify)) {
  throw new Error('Fatal: SPA 200 catch-all detected in netlify.toml');
}

console.log('N1/N2 build-shape verification: PASS');
console.log('dist/index.html present');
console.log('dist/404.html present');
console.log('No SPA 200 catch-all detected');
console.log('NOTE: real HTTP 404 status must still be proved on the deployed host.');
