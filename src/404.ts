import './domain/document-lifecycle';
import { bindRoutingControl } from './motion/routing-control';
import { bindRetentionControl } from './motion/retention-control';
import {
  VISIBLE_REQUEST_CAPACITY,
  createRequestRecord,
  markReturned,
  refreshRequestTarget,
  shortRequestId,
  type RequestRecord,
} from './domain/request-model';
import { consumeReplayIntent, writeReplayIntent, writeResolutionIntent } from './domain/navigation-intent';
import { findById, findByTargetKey, loadUnresolved, safeStorage, upsertUnresolved } from './domain/request-store';
import { readCurrentRequestTarget } from './domain/url-model';
import { readRoomExposure } from './domain/room-exposure';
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
const roomSummary = document.querySelector<HTMLElement>('.failure-heading > p');

let syncRoutingWithoutMotion: (destination: DestinationValue) => void = () => undefined;
const noMotion: MotionController = {
  syncDestination: destination => syncRoutingWithoutMotion(destination),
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
if (destinationCarriage && detentTrack) {
  syncRoutingWithoutMotion = bindRoutingControl(destinationCarriage, detentTrack, commitDestinationFromCarriage);
}
void loadMotion(returnedFromReplay);

const retentionStage = document.querySelector<HTMLElement>('#retention-stage');
const retentionDrawer = document.querySelector<HTMLElement>('#retention-drawer');
const requestRelease = document.querySelector<HTMLButtonElement>('#request-release');
const retentionMessage = document.querySelector<HTMLElement>('#retention-message');
const retentionSerial = document.querySelector<HTMLElement>('#retention-serial');
if (retentionStage && retentionDrawer && requestRelease && retentionMessage && retentionSerial) {
  bindRetentionControl({ stage: retentionStage, drawer: retentionDrawer,
    release: requestRelease, message: retentionMessage, serial: retentionSerial },
  record.disposalRefusals ?? 0, () => {
    const persisted = findById(loadUnresolved(localStore), record.id);
    const count = Math.min(99, Math.max(record.disposalRefusals ?? 0, persisted?.disposalRefusals ?? 0) + 1);
    record = { ...record, disposalRefusals: count };
    unresolved = upsertUnresolved(localStore, record);
    announce(`Disposal denied. ${shortRequestId(record.id)} remains registered. Attempt ${record.attemptCount} unchanged.`);
    return count;
  });
}


renderRoomNotice();

routingForm?.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (requestObject?.dataset.navigationState === 'navigating') return;
  retentionStage?.dispatchEvent(new Event('retention:release'));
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
  const previous = document.referrer;
  // Only use Back when the previous document is a known same-origin destination.
  if (previous && new URL(previous).origin === location.origin && window.history.length > 1) {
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
      : `${previous.length} other failed request${previous.length === 1 ? ' remains' : 's remain'} registered.`;
  }

  const appendRecord = (item: RequestRecord, index: number): void => {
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

    historyList?.append(listItem);
  };
  previous.slice(0, VISIBLE_REQUEST_CAPACITY - 1).forEach(appendRecord);
  const more = document.querySelector<HTMLButtonElement>('#history-more');
  if (more) {
    let visible = VISIBLE_REQUEST_CAPACITY - 1;
    const update = (): void => {
      more.hidden = visible >= previous.length;
      more.textContent = `${Math.max(0, previous.length - visible)} older request${previous.length - visible === 1 ? '' : 's'} · show more`;
    };
    update();
    more.onclick = () => {
      const next = Math.min(previous.length, visible + VISIBLE_REQUEST_CAPACITY - 1);
      previous.slice(visible, next).forEach((item, index) => appendRecord(item, visible + index));
      const firstNew = historyList.children[visible] as HTMLElement | undefined;
      visible = next;
      update();
      const link = firstNew?.querySelector<HTMLAnchorElement>('a');
      if (link) link.focus();
      else if (firstNew) { firstNew.tabIndex = -1; firstNew.focus(); }
    };
  }
}

function renderAftercare(current: RequestRecord, returned: boolean): void {
  if (!aftercareProtocol || !requestObject) return;

  const room = readRoomExposure(current, unresolved);
  if (!room.aftercareAvailable) {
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
    const exploring = current.attemptCount < 2 && room.openRequestCount >= 2;
    if (aftercareKicker) aftercareKicker.textContent = exploring
      ? `ROOM EXPOSURE / ${String(room.openRequestCount).padStart(2, '0')} OPEN REQUESTS`
      : current.attemptCount >= 2 ? 'ATTEMPT 02 / EXPOSURE LIMIT' : 'PERSONAL EFFECTS / CUP IN CUSTODY';
    if (aftercareTitle) aftercareTitle.textContent = exploring && room.stage === 'extended'
      ? 'EXTENDED STAY RECORDED.'
      : exploring && room.stage === 'waiting' ? 'REFRESHMENT STILL WAITING.' : 'REFRESHMENT AUTHORIZED.';
    if (aftercareMessage) {
      aftercareMessage.textContent = exploring
        ? room.stage === 'extended' ? 'YOU HAVE NOT FOUND AN EXIT. THE ROOM HAS FOUND A GUEST.'
          : room.stage === 'waiting' ? 'THE ADDRESS CHANGED. THE OFFER DID NOT.'
          : 'DIFFERENT ADDRESSES. SAME VISITOR. HAVE A DRINK.'
        : 'HAVE A DRINK. THE REQUEST WILL STILL BE HERE.';
    }
    if (aftercareState) aftercareState.textContent = 'FACILITY AFTERCARE / ACTIVE';
  }

  // The artifact stays available until the visitor files it; restoring it never
  // creates a request or increments an attempt.
  aftercareProtocol.hidden = false;
  aftercareProtocol.dataset.phase = 'active';
  if (returned) announce(mode === 'returned'
    ? 'Unfinished refreshment returned. Available below the request controls.'
    : 'Refreshment authorized. Available below the request controls.');
  renderCupState();

}

function renderCupState(): void {
  if (!aftercareProtocol) return;
  const taken = record.refreshmentTakenAtAttempt === record.attemptCount;
  aftercareProtocol.dataset.cupState = taken ? 'taken' : 'waiting';
  const button = document.querySelector<HTMLButtonElement>('#aftercare-take');
  if (button) button.textContent = taken ? 'Return cup' : 'Take cup';
  if (taken && aftercareState) aftercareState.textContent = 'CUP TAKEN. REQUEST STILL HERE.';
  if (record.attemptCount < 2) {
    const room = readRoomExposure(record, unresolved);
    if (aftercareKicker) aftercareKicker.textContent = room.openRequestCount >= 2
      ? `ROOM EXPOSURE / ${String(room.openRequestCount).padStart(2, '0')} OPEN REQUESTS`
      : taken ? 'PERSONAL EFFECTS / CUP IN CUSTODY' : 'PERSONAL EFFECTS / RETURNED TO HOLDER';
    if (aftercareTitle) aftercareTitle.textContent = taken ? 'REFRESHMENT IN YOUR CUSTODY.'
      : room.stage === 'extended' ? 'EXTENDED STAY RECORDED.'
      : room.stage === 'waiting' ? 'REFRESHMENT STILL WAITING.'
      : room.stage === 'authorized' ? 'REFRESHMENT AUTHORIZED.' : 'REFRESHMENT RETURNED TO HOLDER.';
    if (taken && aftercareMessage) aftercareMessage.textContent = 'YOU MAY CARRY THE CUP. THE REQUEST STILL NEEDS A DESTINATION.';
    else if (aftercareMessage) aftercareMessage.textContent = room.stage === 'extended'
      ? 'YOU HAVE NOT FOUND AN EXIT. THE ROOM HAS FOUND A GUEST.'
      : room.stage === 'waiting' ? 'THE ADDRESS CHANGED. THE OFFER DID NOT.'
      : room.stage === 'authorized' ? 'DIFFERENT ADDRESSES. SAME VISITOR. HAVE A DRINK.'
      : 'THE CUP IS BACK. THE REQUEST IS STILL HERE.';
  }
  renderRoomNotice();
}

document.querySelector<HTMLButtonElement>('#aftercare-take')?.addEventListener('click', () => {
  if (requestObject?.dataset.navigationState === 'navigating') return;
  const taken = record.refreshmentTakenAtAttempt === record.attemptCount;
  record = { ...record, refreshmentTakenAtAttempt: taken ? undefined : record.attemptCount };
  unresolved = upsertUnresolved(localStore, record);
  if (aftercareState) aftercareState.textContent = record.attemptCount >= 3
    ? 'RETURNED TO HOLDER / STILL UNRESOLVED' : 'FACILITY AFTERCARE / ACTIVE';
  renderCupState();
  announce(taken ? 'Cup returned to holder. Request unchanged.' : 'Cup taken. The request is still here.');
});

const aftercareClose = document.querySelector<HTMLButtonElement>('#aftercare-close');
const aftercareReopen = document.querySelector<HTMLButtonElement>('#aftercare-reopen');
aftercareClose?.addEventListener('click', () => {
  if (!aftercareProtocol || !aftercareReopen) return;
  aftercareProtocol.hidden = true;
  aftercareReopen.hidden = false;
  aftercareReopen.focus();
});
aftercareReopen?.addEventListener('click', () => {
  if (!aftercareProtocol || !aftercareReopen) return;
  aftercareProtocol.hidden = false;
  aftercareReopen.hidden = true;
  aftercareClose?.focus();
});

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
    );

    // Input is already bound; this marks optional motion enhancement readiness.
    document.documentElement.dataset.motionReady = 'true';

    motion.syncDestination(selectedDestination(), true);
    motion.playEntry(returned);
  } catch {
    document.documentElement.dataset.motion = 'fallback';
    document.documentElement.dataset.motionReady = 'fallback';
    document.documentElement.removeAttribute('data-return-pending');
  }
}

function renderRoomNotice(): void {
  const room = readRoomExposure(record, unresolved);
  if (room.openRequestCount < 2) return;
  const response = room.stage === 'extended' ? 'The room has recorded your extended stay.'
    : room.stage === 'waiting' ? 'Changing the address did not release the others.'
    : 'Different address. Same room.';
  if (roomSummary) roomSummary.textContent = `${room.openRequestCount} unresolved requests. ${response}`;
  // A physical refusal receipt always takes precedence over the occupancy notice.
  if (!record.disposalRefusals) {
    const serial = document.querySelector<HTMLElement>('#retention-serial');
    const message = document.querySelector<HTMLElement>('#retention-message');
    if (serial) serial.textContent = `FACILITY REGISTER / ${String(room.openRequestCount).padStart(2, '0')} OPEN REQUESTS`;
    const custody = record.refreshmentTakenAtAttempt === record.attemptCount
      ? 'Cup custody is recorded below the controls.' : 'Refreshment is waiting below the controls.';
    if (message) message.textContent = `${response} ${custody}`;
  }
}

function announce(message: string): void {
  if (liveStatus) liveStatus.textContent = message;
}
