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
  document.documentElement.dataset.delivery = 'confirmed';

  // The pre-paint gate exists only to prevent a generic Home flash before the
  // resolution intent is confirmed. Once confirmed, remove the pending state
  // so secondary Home copy is no longer artificially dimmed.
  document.documentElement.removeAttribute('data-delivery-pending');
  document.documentElement.removeAttribute('data-delivery-pending-id');

  document.title = 'Request Delivered — The Unresolved Room';
} else {
  document.documentElement.removeAttribute('data-delivery-pending');
  document.documentElement.removeAttribute('data-delivery-pending-id');
}
