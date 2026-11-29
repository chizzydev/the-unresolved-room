import { expect, test } from '@playwright/test';

test('1080-class viewport exposes the entire hero action without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  const nonce = `fold-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const response = await page.goto(`/e2e-${nonce}/missing`, { waitUntil: 'domcontentloaded' });

  expect(response?.status()).toBe(404);
  const box = await page.getByRole('button', { name: 'SEND AGAIN' }).boundingBox();
  expect(box).not.toBeNull();
  expect((box?.y ?? 9999) + (box?.height ?? 9999)).toBeLessThan(880);

  const rackBox = await page.locator('#unresolved-history').boundingBox();
  expect(rackBox).not.toBeNull();
  expect(rackBox?.width ?? 9999).toBeLessThan(100);
});

test('pointer-dragging the physical routing carriage commits the native HOME radio', async ({ page }) => {
  const nonce = `drag-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const response = await page.goto(`/e2e-${nonce}/missing`, { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(404);

  // Production loads the motion module dynamically. Wait until the product
  // explicitly confirms that pointer listeners are bound before dragging.
  await expect(page.locator('html')).toHaveAttribute('data-motion-ready', 'true');

  const carriage = page.locator('#destination-carriage');
  const track = page.locator('#destination-track');
  const carriageBox = await carriage.boundingBox();
  const trackBox = await track.boundingBox();
  expect(carriageBox).not.toBeNull();
  expect(trackBox).not.toBeNull();

  await page.mouse.move(
    (carriageBox?.x ?? 0) + (carriageBox?.width ?? 0) * 0.5,
    (carriageBox?.y ?? 0) + (carriageBox?.height ?? 0) * 0.5,
  );
  await page.mouse.down();
  await page.mouse.move(
    (trackBox?.x ?? 0) + (trackBox?.width ?? 0) * 0.82,
    (trackBox?.y ?? 0) + (trackBox?.height ?? 0) * 0.5,
    { steps: 8 },
  );
  await page.mouse.up();

  await expect(page.getByLabel('HOME /')).toBeChecked();
  await expect(page.locator('#request-object')).toHaveAttribute('data-selected-destination', 'home');
});

test('successful resolution produces the finished delivery payoff', async ({ page }) => {
  const nonce = `delivery-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const response = await page.goto(`/e2e-${nonce}/missing`, { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(404);

  await page.getByLabel('HOME /').check();
  const navigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'SEND AGAIN' }).click();
  const home = await navigation;

  expect(home?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'REQUEST DELIVERED' })).toBeVisible();
  await expect(page.getByText('Unresolved register cleared.')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-delivery', 'confirmed');
});
