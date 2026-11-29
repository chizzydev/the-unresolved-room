import { readFile, writeFile } from 'node:fs/promises';

function splitAtMarker(source, marker, label) {
  const index = source.lastIndexOf(marker);
  if (index < 0) throw new Error(`R5 ${label}: marker not found`);
  return [source.slice(0, index), source.slice(index)];
}

function replaceOne(source, pattern, replacement, label) {
  const next = source.replace(pattern, replacement);
  if (next === source) throw new Error(`R5 ${label}: expected source pattern not found`);
  return next;
}

let css = await readFile('src/styles/404.css', 'utf8');
let homeCss = await readFile('src/styles/home.css', 'utf8');

const [desktopCss, mobileOriginal] = splitAtMarker(css, '@media (max-width: 620px) {', '404 mobile');
let mobile = mobileOriginal;

// Reclaim space from room chrome rather than shrinking the request.
mobile = replaceOne(
  mobile,
  /\.room-law\s*\{[\s\S]*?\}/,
  `.room-law { display: none; }`,
  'hide nonessential room law',
);

mobile = replaceOne(
  mobile,
  /\.failure-heading > p\s*\{[\s\S]*?\}/,
  `.failure-heading > p {
    font-size: .78rem;
    line-height: 1.3;
  }`,
  'failure helper legibility',
);

mobile = replaceOne(
  mobile,
  /\.request-bay\s*\{[\s\S]*?\}/,
  `.request-bay {
    padding: 1.95rem .28rem 1.58rem;
  }`,
  'request bay breathing',
);

mobile = replaceOne(
  mobile,
  /\.request-carrier\s*\{[\s\S]*?\}/,
  `.request-carrier {
    grid-template-columns: 28px 1fr;
    border-radius: 5px;
  }`,
  'slim mobile spine',
);

mobile = replaceOne(
  mobile,
  /\.carrier-spine\s*\{[\s\S]*?\}/,
  `.carrier-spine {
    padding: .62rem .18rem;
  }`,
  'spine spacing',
);

mobile = replaceOne(
  mobile,
  /\.carrier-surface\s*\{[\s\S]*?\}/,
  `.carrier-surface {
    padding: .74rem .68rem .8rem;
    gap: .56rem;
  }`,
  'carrier breathing',
);

mobile = replaceOne(
  mobile,
  /\.carrier-header\s*\{[\s\S]*?\}/,
  `.carrier-header {
    padding-bottom: .42rem;
  }`,
  'header breathing',
);

mobile = replaceOne(
  mobile,
  /\.state-seal\s*\{[\s\S]*?\}/,
  `.state-seal {
    min-height: 24px;
    margin-bottom: 0;
    padding: .3rem .46rem;
    font-size: .62rem;
  }`,
  'state seal legibility',
);

mobile = replaceOne(
  mobile,
  /\.request-copy h2\s*\{[\s\S]*?\}/,
  `.request-copy h2 {
    font-size: 1.3rem;
  }`,
  'request noun prominence',
);

mobile = replaceOne(
  mobile,
  /\.request-instruction\s*\{[\s\S]*?\}/,
  `.request-instruction {
    font-size: .74rem;
    line-height: 1.32;
  }`,
  'request instruction legibility',
);

mobile = replaceOne(
  mobile,
  /\.target-window\s*\{[\s\S]*?\}/,
  `.target-window {
    max-height: 4.9rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: .58rem .62rem .62rem;
  }`,
  'target window breathing',
);

mobile = replaceOne(
  mobile,
  /\.equipment-label\s*\{[\s\S]*?\}/,
  `.equipment-label {
    margin-bottom: .3rem;
    font-size: .54rem;
  }`,
  'equipment label',
);

mobile = replaceOne(
  mobile,
  /#failed-request\s*\{[\s\S]*?\}/,
  `#failed-request {
    font-size: .82rem;
    line-height: 1.36;
  }`,
  'failed request legibility',
);

mobile = replaceOne(
  mobile,
  /\.request-meta div\s*\{[\s\S]*?\}/,
  `.request-meta div {
    min-width: 0;
    padding: .48rem 0;
  }`,
  'metadata breathing',
);

mobile = replaceOne(
  mobile,
  /\.request-meta dt\s*\{[\s\S]*?\}/,
  `.request-meta dt {
    margin-bottom: .16rem;
    font-size: .56rem;
  }`,
  'metadata label legibility',
);

mobile = replaceOne(
  mobile,
  /\.request-meta dd\s*\{[\s\S]*?\}/,
  `.request-meta dd {
    overflow-wrap: anywhere;
    font-size: .78rem;
  }`,
  'metadata value legibility',
);

mobile = replaceOne(
  mobile,
  /#routing-form\s*\{[\s\S]*?\}/,
  `#routing-form {
    grid-template-columns: 1fr;
    gap: .5rem;
  }`,
  'routing breathing',
);

mobile = replaceOne(
  mobile,
  /\.destination-module legend\s*\{[\s\S]*?\}/,
  `.destination-module legend {
    margin-bottom: .32rem;
    font-size: .6rem;
  }`,
  'destination legend',
);

// Preserve the locked R4B 54px / 48px router geometry.
if (!/\.detent-track\s*\{[\s\S]*?height:\s*54px/.test(mobile)) {
  throw new Error('R5 router lock: expected 54px mobile detent track not found');
}
if (!/\.destination-carriage\s*\{[\s\S]*?height:\s*48px/.test(mobile)) {
  throw new Error('R5 router lock: expected 48px mobile carriage not found');
}

mobile = replaceOne(
  mobile,
  /\.destination-carriage > span:last-child\s*\{[\s\S]*?\}/,
  `.destination-carriage > span:last-child {
    font-size: .6rem;
  }`,
  'carriage label legibility',
);

mobile = replaceOne(
  mobile,
  /\.destination-option\s*\{[\s\S]*?\}/,
  `.destination-option {
    min-width: 0;
    min-height: 52px;
    grid-template-columns: auto 1fr;
    gap: .42rem;
    padding: .42rem .46rem;
  }`,
  'destination option breathing',
);

mobile = replaceOne(
  mobile,
  /\.destination-option strong\s*\{[\s\S]*?\}/,
  `.destination-option strong {
    font-size: .76rem;
  }`,
  'destination name legibility',
);

mobile = replaceOne(
  mobile,
  /\.destination-option small\s*\{[\s\S]*?\}/,
  `.destination-option small {
    font-size: .68rem;
    line-height: 1.2;
  }`,
  'destination helper legibility',
);

mobile = replaceOne(
  mobile,
  /\.send-actuator\s*\{[\s\S]*?\}/,
  `.send-actuator {
    min-height: 56px;
    width: 100%;
    padding: .7rem .74rem;
  }`,
  'send actuator authority',
);

css = desktopCss + mobile;

// Home: strengthen the conclusion without changing the pre-paint theorem.
const [homeDesktop, homeMobileOriginal] = splitAtMarker(homeCss, '@media (max-width: 560px) {', 'home mobile');
let homeMobile = homeMobileOriginal;

homeMobile = replaceOne(
  homeMobile,
  /\.home-body\s*\{[\s\S]*?\}/,
  `.home-body {
    padding: .9rem;
  }`,
  'home body breathing',
);

homeMobile = replaceOne(
  homeMobile,
  /\.delivery-content\s*\{[\s\S]*?\}/,
  `.delivery-content {
    padding: 1rem;
  }`,
  'delivery receipt breathing',
);

homeMobile = replaceOne(
  homeMobile,
  /\.delivery-content h2\s*\{[\s\S]*?\}/,
  `.delivery-content h2 {
    margin-bottom: .78rem;
    font-size: 2.08rem;
  }`,
  'delivery title authority',
);

homeMobile = replaceOne(
  homeMobile,
  /\.delivery-grid dd\s*\{[\s\S]*?\}/,
  `.delivery-grid dd {
    overflow-wrap: anywhere;
    font-size: .82rem;
  }`,
  'delivery values',
);

homeMobile = replaceOne(
  homeMobile,
  /\.delivery-note\s*\{[\s\S]*?\}/,
  `.delivery-note {
    margin-top: .72rem;
    font-size: .78rem;
  }`,
  'delivery note legibility',
);

homeMobile = replaceOne(
  homeMobile,
  /\.home-intro > p\s*\{[\s\S]*?\}/,
  `.home-intro > p {
    font-size: .8rem;
    line-height: 1.4;
  }`,
  'home helper legibility',
);

homeMobile = replaceOne(
  homeMobile,
  /\.home-actions a\s*\{[\s\S]*?\}/,
  `.home-actions a {
    width: 100%;
    min-height: 50px;
    justify-content: center;
    font-size: .78rem;
  }`,
  'home action legibility',
);

homeCss = homeDesktop + homeMobile;

await writeFile('src/styles/404.css', css);
await writeFile('src/styles/home.css', homeCss);

console.log('N6 R5 mobile legibility patch: APPLIED');
