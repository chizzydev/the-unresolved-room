import { readFile } from 'node:fs/promises';

const model = await readFile('src/domain/request-model.ts', 'utf8');
const html404 = await readFile('404.html', 'utf8');
const home = await readFile('index.html', 'utf8');
const css = await readFile('src/styles/404.css', 'utf8');

for (const marker of [
  "value.startsWith('//')",
  "value.startsWith('/\\\\')",
  "/[\\u0000-\\u001F\\u007F]/",
]) {
  if (!model.includes(marker)) throw new Error(`N8 source gate missing navigation hardening: ${marker}`);
}

if (!model.includes('MAX_UNRESOLVED_REQUESTS = 4')) {
  throw new Error('N8 source gate: bounded unresolved capacity changed');
}

if (!css.includes('height: 54px;') || !css.includes('height: 48px;')) {
  throw new Error('N8 source gate: locked mobile router geometry changed');
}

for (const [name, source] of [['404.html', html404], ['index.html', home], ['404.css', css]]) {
  if (/https?:\/\/(?:fonts|cdn|unpkg|jsdelivr|cdnjs)\./i.test(source)) {
    throw new Error(`N8 external-dependency gate: remote asset reference found in ${name}`);
  }
}

if (!html404.includes('Your failed request')) {
  throw new Error('N8 concept gate: first product noun drifted');
}

console.log('N8 final-closure source verification: PASS');
