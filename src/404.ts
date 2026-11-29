import {
  createRequestRecord,
  markReturned,
  refreshRequestTarget,
  shortRequestId,
  type RequestRecord,
} from './domain/request-model';
import { consumeReplayIntent, writeReplayIntent, writeResolutionIntent } from './domain/navigation-intent';
import { findById, findByTargetKey, loadUnresolved, safeStorage, upsertUnresolved } from './domain/request-store';
import { readCurrentRequestTarget } from './domain/url-model';

const requestObject = document.querySelector<HTMLElement>('#request-object');
const failedRequest = document.querySelector<HTMLElement>('#failed-request');
const requestId = document.querySelector<HTMLElement>('#request-id');
const attemptCount = document.querySelector<HTMLElement>('#attempt-count');
const stateLabel = document.querySelector<HTMLElement>('#state-label');
const statusHeading = document.querySelector<HTMLElement>('#missing-title');
const liveStatus = document.querySelector<HTMLElement>('#live-status');
const routingForm = document.querySelector<HTMLFormElement>('#routing-form');
const backButton = document.querySelector<HTMLButtonElement>('#back-button');
const historyList = document.querySelector<HTMLUListElement>('#unresolved-list');
const historyEmpty = document.querySelector<HTMLElement>('#history-empty');

const localStore = safeStorage(() => window.localStorage);
const sessionStore = safeStorage(() => window.sessionStorage);
const target = readCurrentRequestTarget(window.location);
const now = Date.now();

let unresolved = loadUnresolved(localStore);
const replayIntent = consumeReplayIntent(sessionStore, target.key, now);
let record: RequestRecord;
let returnedFromReplay = false;

if (replayIntent) {
  const existing = findById(unresolved, replayIntent.requestId);
  const base = existing && existing.targetKey === target.key
    ? refreshRequestTarget(existing, {
        displayTarget: target.displayTarget,
        navigationTarget: target.navigationTarget,
      })
    : createRequestRecord({
        id: replayIntent.requestId,
        targetKey: target.key,
        displayTarget: target.displayTarget,
        navigationTarget: target.navigationTarget,
        now,
        attemptCount: replayIntent.fromAttempt,
      });

  record = markReturned(base, replayIntent.fromAttempt, now);
  returnedFromReplay = true;
} else {
  const existing = findByTargetKey(unresolved, target.key);
  record = existing
    ? refreshRequestTarget(existing, {
        displayTarget: target.displayTarget,
        navigationTarget: target.navigationTarget,
      })
    : createRequestRecord({
        targetKey: target.key,
        displayTarget: target.displayTarget,
        navigationTarget: target.navigationTarget,
        now,
      });
}

unresolved = upsertUnresolved(localStore, record);
render(record, returnedFromReplay);
renderHistory(unresolved, record.id);

routingForm?.addEventListener('submit', (event) => {
  event.preventDefault();

  const form = new FormData(routingForm);
  const destination = form.get('destination');

  if (destination === 'home') {
    writeResolutionIntent(sessionStore, record.id, Date.now());
    announce('Sending request to Home.');
    requestObject?.setAttribute('data-navigation-state', 'navigating');
    window.location.assign('/');
    return;
  }

  writeReplayIntent(sessionStore, {
    requestId: record.id,
    targetKey: record.targetKey,
    fromAttempt: record.attemptCount,
    issuedAt: Date.now(),
  });
  announce('Sending request again to this address.');
  requestObject?.setAttribute('data-navigation-state', 'navigating');

  // A reload is an actual document navigation to the unchanged request target.
  // Netlify must answer it with another genuine HTTP 404.
  window.location.reload();
});

routingForm?.addEventListener('change', () => {
  const selected = routingForm.querySelector<HTMLInputElement>('input[name="destination"]:checked');
  announce(selected?.value === 'home' ? 'Destination Home selected.' : 'Destination This Address selected.');
});

backButton?.addEventListener('click', () => {
  if (window.history.length > 1) {
    window.history.back();
    return;
  }

  window.location.assign('/');
});

function render(current: RequestRecord, returned: boolean): void {
  if (failedRequest) failedRequest.textContent = current.displayTarget;
  if (requestId) requestId.textContent = shortRequestId(current.id);
  if (attemptCount) attemptCount.textContent = String(current.attemptCount).padStart(2, '0');

  requestObject?.setAttribute('data-request-id', current.id);
  requestObject?.setAttribute('data-attempt', String(current.attemptCount));
  requestObject?.setAttribute('data-state', 'unresolved');

  if (returned) {
    if (stateLabel) stateLabel.textContent = 'RETURNED';
    if (statusHeading) statusHeading.textContent = 'STILL NOT FOUND';
    announce(`Still not found. Attempt ${current.attemptCount}.`);
    return;
  }

  if (stateLabel) stateLabel.textContent = 'UNRESOLVED';
  if (statusHeading) statusHeading.textContent = 'REQUEST NOT FOUND';
}

function renderHistory(records: RequestRecord[], currentId: string): void {
  if (!historyList || !historyEmpty) return;

  const previous = records.filter((item) => item.id !== currentId);
  historyList.replaceChildren();
  historyEmpty.hidden = previous.length > 0;

  for (const item of previous) {
    const listItem = document.createElement('li');
    const destination = item.navigationTarget ?? null;

    if (destination) {
      const link = document.createElement('a');
      link.href = destination;
      link.setAttribute('data-history-request-id', item.id);
      link.textContent = item.displayTarget;
      link.setAttribute(
        'aria-label',
        `Restore unresolved request ${shortRequestId(item.id)}, attempt ${item.attemptCount}`,
      );
      listItem.append(link);
    } else {
      const unavailable = document.createElement('span');
      unavailable.textContent = item.displayTarget;
      unavailable.setAttribute('aria-label', 'Stored request cannot be restored from history');
      listItem.append(unavailable);
    }

    const meta = document.createElement('small');
    meta.className = 'history-meta';
    meta.textContent = `${shortRequestId(item.id)} · Attempt ${String(item.attemptCount).padStart(2, '0')}`;
    listItem.append(meta);

    historyList.append(listItem);
  }
}

function announce(message: string): void {
  if (liveStatus) liveStatus.textContent = message;
}

