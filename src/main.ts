import { consumeResolutionIntent } from './domain/navigation-intent';
import { removeUnresolved, safeStorage } from './domain/request-store';
import { shortRequestId } from './domain/request-model';

const localStore = safeStorage(() => window.localStorage);
const sessionStore = safeStorage(() => window.sessionStorage);
const resolution = consumeResolutionIntent(sessionStore, Date.now());

if (resolution) {
  removeUnresolved(localStore, resolution.requestId);

  const receipt = document.querySelector<HTMLElement>('#resolution-receipt');
  const receiptId = document.querySelector<HTMLElement>('#resolution-request-id');
  if (receiptId) receiptId.textContent = shortRequestId(resolution.requestId);
  if (receipt) receipt.hidden = false;

  document.documentElement.dataset.resolvedRequestId = resolution.requestId;
}
