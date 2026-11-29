import { expect, test } from '@playwright/test';

test('keyboard alone completes the visible recovery loop', async ({ page }) => {
  const nonce = `keyboard-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const response = await page.goto(`/e2e-${nonce}/missing`, { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(404);

  // Home and Back are intentionally earlier keyboard stops. Traverse only
  // with Tab until the routing radio is reached instead of assuming it is the
  // first focusable control on the page.
  const currentDestination = page.getByLabel('THIS ADDRESS');
  let reachedCurrentDestination = false;

  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press('Tab');
    reachedCurrentDestination = await currentDestination.evaluate(
      (element) => document.activeElement === element,
    );
    if (reachedCurrentDestination) break;
  }

  expect(reachedCurrentDestination).toBe(true);
  await expect(currentDestination).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(page.getByLabel('HOME /')).toBeChecked();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'SEND AGAIN' })).toBeFocused();

  const navigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await page.keyboard.press('Enter');
  const homeResponse = await navigation;

  expect(homeResponse?.status()).toBe(200);
  await expect(page.getByText('REQUEST DELIVERED')).toBeVisible();
});

test('an older unresolved request can be restored without fabricating an attempt', async ({ page }) => {
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const firstPath = `/history-first-${nonce}/missing`;
  const secondPath = `/history-second-${nonce}/missing`;

  const firstResponse = await page.goto(firstPath, { waitUntil: 'domcontentloaded' });
  expect(firstResponse?.status()).toBe(404);

  const firstId = await page.locator('#request-object').getAttribute('data-request-id');
  expect(firstId).toBeTruthy();
  await expect(page.locator('#attempt-count')).toHaveText('01');

  const secondResponse = await page.goto(secondPath, { waitUntil: 'domcontentloaded' });
  expect(secondResponse?.status()).toBe(404);

  const restoreLink = page.locator(`a.history-target[data-history-request-id="${firstId}"]`);
  await expect(restoreLink).toBeVisible();

  const restoreNavigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await restoreLink.click();
  const restoredResponse = await restoreNavigation;

  expect(restoredResponse?.status()).toBe(404);
  await expect(page.locator('#request-object')).toHaveAttribute('data-request-id', firstId!);
  await expect(page.locator('#attempt-count')).toHaveText('01');
  await expect(page.getByRole('heading', { name: 'REQUEST NOT FOUND' })).toBeVisible();

  const replayNavigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'SEND AGAIN' }).click();
  const replayResponse = await replayNavigation;

  expect(replayResponse?.status()).toBe(404);
  await expect(page.locator('#request-object')).toHaveAttribute('data-request-id', firstId!);
  await expect(page.locator('#attempt-count')).toHaveText('02');
  await expect(page.getByRole('heading', { name: 'STILL NOT FOUND' })).toBeVisible();
});
