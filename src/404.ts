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
import type { DestinationValue, MotionController } from './motion/motion-system';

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
const requestRack = document.querySelector<HTMLElement>('#unresolved-history');
const memoryShadow = document.querySelector<HTMLElement>('#memory-shadow');
const destinationCarriage = document.querySelector<HTMLElement>('#destination-carriage');
const detentTrack = document.querySelector<HTMLElement>('#destination-track');
const sendButton = document.querySelector<HTMLButtonElement>('#send-again');
const aftercareProtocol = document.querySelector<HTMLElement>('#aftercare-protocol');
const aftercareKicker = document.querySelector<HTMLElement>('#aftercare-kicker');
const aftercareTitle = document.querySelector<HTMLElement>('#aftercare-title');
const aftercareMessage = document.querySelector<HTMLElement>('#aftercare-message');
const aftercareState = document.querySelector<HTMLElement>('#aftercare-state');

const noMotion: MotionController = {
  syncDestination: () => undefined,
  playEntry: () => undefined,
  depart: async () => undefined,
};

let motion: MotionController = noMotion;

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
renderAftercare(record, returnedFromReplay);
void loadMotion(returnedFromReplay);

routingForm?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const destination = selectedDestination();

  if (destination === 'home') {
    writeResolutionIntent(sessionStore, record.id, Date.now());
    announce('Sending request to Home.');
    requestObject?.setAttribute('data-navigation-state', 'navigating');

    try {
      await motion.depart('home');
    } finally {
      window.location.assign('/');
    }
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

  try {
    await motion.depart('replay');
  } finally {
    window.location.reload();
  }
});

routingForm?.addEventListener('change', () => {
  const selected = selectedDestination();
  motion.syncDestination(selected);
  requestObject?.setAttribute('data-selected-destination', selected);
  announce(selected === 'home' ? 'Destination Home selected.' : 'Destination This Address selected.');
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
  requestObject?.setAttribute('data-selected-destination', selectedDestination());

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
      : `${previous.length} other failed request${previous.length === 1 ? '' : 's'} remain registered.`;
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
    slotAttempt.textContent = `ATTEMPT ${String(item.attemptCount).padStart(2, '0')}`;

    slotHeader.append(slotId, slotAttempt);
    listItem.append(slotHeader);

    const destination = item.navigationTarget ?? null;

    if (destination) {
      const link = document.createElement('a');
      link.href = destination;
      link.className = 'history-target';
      link.setAttribute('data-history-request-id', item.id);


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

function renderAftercare(current: RequestRecord, returned: boolean): void {
  if (!aftercareProtocol || !requestObject) return;

  if (current.attemptCount < 2) {
    aftercareProtocol.hidden = true;
    aftercareProtocol.removeAttribute('data-phase');
    aftercareProtocol.removeAttribute('data-aftercare-mode');
    requestObject.removeAttribute('data-aftercare');
    return;
  }

  const mode = current.attemptCount >= 3 ? 'returned' : 'authorized';
  requestObject.dataset.aftercare = mode;
  aftercareProtocol.dataset.aftercareMode = mode;

  if (mode === 'returned') {
    if (aftercareKicker) {
      aftercareKicker.textContent = `ATTEMPT ${String(current.attemptCount).padStart(2, '0')} / AFTERCARE RETURN`;
    }
    if (aftercareTitle) aftercareTitle.textContent = 'UNFINISHED REFRESHMENT RETURNED.';
    if (aftercareMessage) aftercareMessage.textContent = 'YOU LEFT THIS. THE REQUEST DID NOT.';
    if (aftercareState) aftercareState.textContent = 'RETURNED TO HOLDER / STILL UNRESOLVED';
  } else {
    if (aftercareKicker) aftercareKicker.textContent = 'ATTEMPT 02 / EXPOSURE LIMIT';
    if (aftercareTitle) aftercareTitle.textContent = 'REFRESHMENT AUTHORIZED.';
    if (aftercareMessage) {
      aftercareMessage.textContent = 'HAVE A DRINK. THE REQUEST WILL STILL BE HERE.';
    }
    if (aftercareState) aftercareState.textContent = 'FACILITY AFTERCARE / ACTIVE';
  }

  // Restoring or refreshing an already-returned request should preserve the
  // aftercare state without replaying the theatrical issuance event.
  if (!returned) {
    aftercareProtocol.hidden = true;
    return;
  }

  aftercareProtocol.hidden = false;
  aftercareProtocol.dataset.phase = 'armed';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealDelay = reducedMotion ? 0 : 640;
  const visibleDuration = reducedMotion ? 2600 : 3200;

  window.setTimeout(() => {
    if (!aftercareProtocol) return;
    aftercareProtocol.dataset.phase = 'active';
    announce(
      mode === 'returned'
        ? 'Aftercare return. Unfinished refreshment returned to holder.'
        : 'Aftercare protocol. Refreshment authorized. Have a drink. The request will still be here.',
    );
  }, revealDelay);

  window.setTimeout(() => {
    if (!aftercareProtocol) return;
    aftercareProtocol.dataset.phase = 'departing';

    window.setTimeout(() => {
      if (!aftercareProtocol) return;
      aftercareProtocol.hidden = true;
      aftercareProtocol.removeAttribute('data-phase');
    }, reducedMotion ? 0 : 240);
  }, revealDelay + visibleDuration);
}

function selectedDestination(): DestinationValue {
  const selected = routingForm?.querySelector<HTMLInputElement>('input[name="destination"]:checked');
  return selected?.value === 'home' ? 'home' : 'current';
}

function commitDestinationFromCarriage(destination: DestinationValue): void {
  const input = routingForm?.querySelector<HTMLInputElement>(
    `input[name="destination"][value="${destination}"]`,
  );
  if (!input) return;

  if (!input.checked) {
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }

  motion.syncDestination(destination);
}

async function loadMotion(returned: boolean): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.dataset.motion = 'reduced';
    document.documentElement.dataset.motionReady = 'true';
    document.documentElement.removeAttribute('data-return-pending');
    return;
  }

  try {
    const { createMotionSystem } = await import('./motion/motion-system');
    motion = createMotionSystem(
      {
        requestObject,
        memoryShadow,
        destinationCarriage,
        detentTrack,
        sendButton,
        stateLabel,
        attemptCount,
      },
      commitDestinationFromCarriage,
    );

    // createMotionSystem binds the physical carriage listeners synchronously.
    // Publish an explicit readiness boundary so production interaction proofs
    // never race the dynamically imported motion module.
    document.documentElement.dataset.motionReady = 'true';

    motion.syncDestination(selectedDestination(), true);
    motion.playEntry(returned);
  } catch {
    document.documentElement.dataset.motion = 'fallback';
    document.documentElement.dataset.motionReady = 'fallback';
    document.documentElement.removeAttribute('data-return-pending');
  }
}

function announce(message: string): void {
  if (liveStatus) liveStatus.textContent = message;
}
