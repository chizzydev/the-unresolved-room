import { readFile, writeFile } from 'node:fs/promises';

const tsPath = 'src/404.ts';
const cssPath = 'src/styles/404.css';

let ts = await readFile(tsPath, 'utf8');
let css = await readFile(cssPath, 'utf8');

const start = ts.indexOf('function renderHistory(records: RequestRecord[], currentId: string): void {');
const end = ts.indexOf('\nfunction selectedDestination(): DestinationValue {', start);

if (start < 0 || end < 0) {
  throw new Error('N7 history patch: renderHistory boundary not found; refusing blind mutation');
}

const renderHistory = `function renderHistory(records: RequestRecord[], currentId: string): void {
  if (!historyList || !historyEmpty || !requestRack) return;

  const previous = records.filter((item) => item.id !== currentId);
  historyList.replaceChildren();
  historyEmpty.hidden = previous.length > 0;

  requestRack.dataset.empty = previous.length === 0 ? 'true' : 'false';
  requestRack.dataset.count = String(previous.length);

  const rackCopy = requestRack.querySelector<HTMLElement>('.rack-header p');
  if (rackCopy) {
    rackCopy.textContent = previous.length === 0
      ? 'No other failed requests remain registered.'
      : \`\${previous.length} other failed request\${previous.length === 1 ? '' : 's'} remain registered.\`;
  }

  for (const [index, item] of previous.entries()) {
    const listItem = document.createElement('li');
    listItem.className = 'history-slot';
    listItem.dataset.historyRequestId = item.id;
    listItem.dataset.historyAttempt = String(item.attemptCount);
    listItem.dataset.historyOrder = String(index + 1);

    const slotHeader = document.createElement('div');
    slotHeader.className = 'history-slot-header';

    const slotId = document.createElement('span');
    slotId.className = 'history-slot-id';
    slotId.textContent = shortRequestId(item.id);

    const slotAttempt = document.createElement('span');
    slotAttempt.className = 'history-slot-attempt';
    slotAttempt.textContent = \`ATTEMPT \${String(item.attemptCount).padStart(2, '0')}\`;

    slotHeader.append(slotId, slotAttempt);
    listItem.append(slotHeader);

    const destination = item.navigationTarget ?? null;

    if (destination) {
      const link = document.createElement('a');
      link.href = destination;
      link.className = 'history-target';
      link.setAttribute('data-history-request-id', item.id);
      link.setAttribute(
        'aria-label',
        \`Restore unresolved request \${shortRequestId(item.id)}, attempt \${item.attemptCount}: \${item.displayTarget}\`,
      );

      const targetLabel = document.createElement('span');
      targetLabel.className = 'history-target-label';
      targetLabel.textContent = 'FAILED REQUEST';

      const targetValue = document.createElement('span');
      targetValue.className = 'history-target-value';
      targetValue.textContent = item.displayTarget;
      targetValue.title = item.displayTarget;

      const restore = document.createElement('span');
      restore.className = 'history-restore';
      restore.textContent = 'RESTORE →';

      link.append(targetLabel, targetValue, restore);
      listItem.append(link);
    } else {
      const unavailable = document.createElement('span');
      unavailable.className = 'history-target history-target--unavailable';
      unavailable.setAttribute('aria-label', 'Stored request cannot be restored from history');

      const targetLabel = document.createElement('span');
      targetLabel.className = 'history-target-label';
      targetLabel.textContent = 'FAILED REQUEST';

      const targetValue = document.createElement('span');
      targetValue.className = 'history-target-value';
      targetValue.textContent = item.displayTarget;
      targetValue.title = item.displayTarget;

      const unavailableState = document.createElement('span');
      unavailableState.className = 'history-restore';
      unavailableState.textContent = 'ROUTE UNAVAILABLE';

      unavailable.append(targetLabel, targetValue, unavailableState);
      listItem.append(unavailable);
    }

    historyList.append(listItem);
  }
}
`;

ts = ts.slice(0, start) + renderHistory + ts.slice(end);

const marker = '/* N7 / POPULATED HISTORY RACK */';
const existing = css.indexOf(marker);
if (existing >= 0) css = css.slice(0, existing).trimEnd() + '\n';

css += `
${marker}
.request-rack[data-empty="false"] {
  width: 286px;
}

.request-rack[data-empty="false"] .rack-header {
  padding: .78rem .82rem .7rem;
}

.request-rack[data-empty="false"] .rack-header p {
  max-width: 27ch;
}

.request-rack[data-empty="false"] .rack-list {
  display: grid;
  gap: .4rem;
  padding: .42rem;
}

.history-slot {
  position: relative;
  min-width: 0;
  padding: .58rem .62rem .62rem .72rem !important;
  border: 1px solid #242b26 !important;
  background:
    linear-gradient(90deg, rgba(255,255,255,.018), transparent 34%),
    #0c100d;
  box-shadow:
    inset 0 1px rgba(255,255,255,.018),
    0 1px 0 rgba(0,0,0,.22);
}

.history-slot::before {
  top: .44rem !important;
  bottom: .44rem !important;
  width: 2px !important;
}

.history-slot-header {
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .45rem;
  margin-bottom: .42rem;
  color: #737c74;
  font: 700 .54rem/1.15 ui-monospace, SFMono-Regular, Consolas, monospace;
  letter-spacing: .06em;
}

.history-slot-id,
.history-slot-attempt {
  min-width: 0;
}

.history-slot-attempt {
  flex: 0 0 auto;
  color: #8b938a;
}

.rack-list .history-target {
  min-width: 0;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: .22rem .5rem;
  padding: .5rem .54rem;
  border: 1px solid #2a322c;
  border-radius: 2px;
  background: #111612;
  text-decoration: none;
}

.rack-list a.history-target:hover,
.rack-list a.history-target:focus-visible {
  border-color: #555f56;
  background: #151b16;
}

.history-target-label {
  grid-column: 1 / -1;
  color: #747e75;
  font: 700 .5rem/1 ui-monospace, SFMono-Regular, Consolas, monospace;
  letter-spacing: .1em;
}

.history-target-value {
  min-width: 0;
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  color: #d8d2c4;
  font: 650 .65rem/1.32 ui-monospace, SFMono-Regular, Consolas, monospace;
}

.history-restore {
  align-self: end;
  color: var(--amber-bright);
  font: 750 .52rem/1 ui-monospace, SFMono-Regular, Consolas, monospace;
  letter-spacing: .08em;
  white-space: nowrap;
}

.history-target--unavailable .history-restore {
  color: #687168;
}

@media (max-width: 900px) {
  .request-rack[data-empty="false"] {
    width: 100%;
  }

  .request-rack[data-empty="false"] .rack-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .request-rack[data-empty="false"] {
    margin-top: .15rem;
  }

  .request-rack[data-empty="false"] .rack-header {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: .16rem .6rem;
    align-items: baseline;
    padding: .62rem .68rem;
  }

  .request-rack[data-empty="false"] .rack-header h2 {
    margin: 0;
    font-size: .82rem;
  }

  .request-rack[data-empty="false"] .rack-header p {
    grid-column: 1 / -1;
    max-width: none;
    font-size: .68rem;
  }

  .request-rack[data-empty="false"] .rack-list {
    grid-template-columns: 1fr;
    gap: .34rem;
    padding: .34rem;
  }

  .history-slot {
    padding: .52rem .56rem .56rem .66rem !important;
  }

  .rack-list .history-target {
    grid-template-columns: minmax(0, 1fr) auto;
    min-height: 48px;
  }

  .history-target-value {
    font-size: .7rem;
    -webkit-line-clamp: 1;
  }

  .history-slot-header {
    font-size: .56rem;
  }

  .history-restore {
    font-size: .54rem;
  }
}
`;

await writeFile(tsPath, ts);
await writeFile(cssPath, css);

console.log('N7 populated-history product patch: APPLIED');
