import { readFile } from 'node:fs/promises';

const css = await readFile('src/styles/404.css', 'utf8');
const home = await readFile('src/styles/home.css', 'utf8');

const checks = [
  ['room law hidden', /\.room-law\s*\{\s*display:\s*none/],
  ['failed request 0.82rem', /#failed-request\s*\{[\s\S]*?font-size:\s*\.82rem/],
  ['request id 0.78rem', /\.request-meta dd\s*\{[\s\S]*?font-size:\s*\.78rem/],
  ['destination name 0.76rem', /\.destination-option strong\s*\{[\s\S]*?font-size:\s*\.76rem/],
  ['destination helper 0.68rem', /\.destination-option small\s*\{[\s\S]*?font-size:\s*\.68rem/],
  ['router track locked 54px', /\.detent-track\s*\{[\s\S]*?height:\s*54px/],
  ['router carriage locked 48px', /\.destination-carriage\s*\{[\s\S]*?height:\s*48px/],
  ['send actuator 56px', /\.send-actuator\s*\{[\s\S]*?min-height:\s*56px/],
];

for (const [label, pattern] of checks) {
  if (!pattern.test(css)) throw new Error(`R5 source gate failed: ${label}`);
}

if (!/\.delivery-content h2\s*\{[\s\S]*?font-size:\s*2\.08rem/.test(home)) {
  throw new Error('R5 Home source gate failed: delivery title authority');
}

console.log('N6 R5 mobile-legibility source verification: PASS');
