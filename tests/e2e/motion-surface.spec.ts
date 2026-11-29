import { expect, test } from '@playwright/test';

test('full-motion surface loads as progressive enhancement without changing 404 truth', async ({ page }) => {
  const nonce = `motion-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const response = await page.goto(`/e2e-${nonce}/missing`, { waitUntil: 'domcontentloaded' });

  expect(response?.status()).toBe(404);
  await expect(page.locator('#request-object')).toBeVisible();
  await expect(page.locator('#memory-shadow')).toBeVisible();
  await expect(page.locator('#destination-carriage')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-motion', /full|fallback/);

  const originalId = await page.locator('#request-object').getAttribute('data-request-id');
  expect(originalId).toBeTruthy();

  const navigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'SEND AGAIN' }).click();
  const replay = await navigation;

  expect(replay?.status()).toBe(404);
  await expect(page.locator('#request-object')).toHaveAttribute('data-request-id', originalId!);
  await expect(page.locator('#attempt-count')).toHaveText('02');
});

test('reduced motion preserves the complete recovery consequence', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  const nonce = `reduced-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const response = await page.goto(`/e2e-${nonce}/missing`, { waitUntil: 'domcontentloaded' });

  expect(response?.status()).toBe(404);
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');

  await page.getByLabel('HOME /').check();

  const navigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'SEND AGAIN' }).click();
  const home = await navigation;

  expect(home?.status()).toBe(200);
  await expect(page.getByText('REQUEST DELIVERED')).toBeVisible();
});
