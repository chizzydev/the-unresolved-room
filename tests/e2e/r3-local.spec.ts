import { expect, test } from '@playwright/test';

test('R3 routing carriage still commits native destination locally', async ({ page }) => {
  await page.goto('/404.html?local-r3-drag');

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
  await expect(carriage).toHaveAttribute('data-dragging', 'true');

  await page.mouse.move(
    (trackBox?.x ?? 0) + (trackBox?.width ?? 0) * 0.84,
    (trackBox?.y ?? 0) + (trackBox?.height ?? 0) * 0.5,
    { steps: 8 },
  );
  await page.mouse.up();

  await expect(page.getByLabel('HOME /')).toBeChecked();
  await expect(page.locator('#request-object')).toHaveAttribute('data-selected-destination', 'home');
});

test('R3 delivery receipt is pre-staged before module confirmation', async ({ page }) => {
  await page.goto('/');

  const requestId = 'request-r3-local-12345678';
  await page.evaluate((id) => {
    sessionStorage.setItem(
      'unresolved-room:v1:resolution-intent',
      JSON.stringify({
        version: 1,
        requestId: id,
        issuedAt: Date.now(),
      }),
    );
  }, requestId);

  await page.goto('/', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: 'REQUEST DELIVERED' })).toBeVisible();
  await expect(page.locator('#resolution-request-id')).toContainText('UR-REQUESTR3L');
  await expect(page.locator('html')).toHaveAttribute('data-delivery', 'confirmed');
});

test('R3 contains no sound system or autoplay audio surface', async ({ page }) => {
  await page.goto('/404.html?local-r3-silent');

  const hasAudioSurface = await page.evaluate(() => {
    return (
      document.querySelector('audio, video[autoplay]') !== null ||
      'AudioContext' in window && document.documentElement.hasAttribute('data-audio-enabled')
    );
  });

  expect(hasAudioSurface).toBe(false);
});
