import { expect, test } from '@playwright/test';

test('motion readiness is explicit before physical carriage interaction', async ({ page }) => {
  await page.goto('/404.html', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('html')).toHaveAttribute('data-motion-ready', 'true');

  const carriage = page.locator('#destination-carriage');
  const track = page.locator('#destination-track');
  const carriageBox = await carriage.boundingBox();
  const trackBox = await track.boundingBox();

  expect(carriageBox).not.toBeNull();
  expect(trackBox).not.toBeNull();

  await page.mouse.move(
    (carriageBox?.x ?? 0) + (carriageBox?.width ?? 0) / 2,
    (carriageBox?.y ?? 0) + (carriageBox?.height ?? 0) / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    (trackBox?.x ?? 0) + (trackBox?.width ?? 0) * 0.82,
    (trackBox?.y ?? 0) + (trackBox?.height ?? 0) / 2,
    { steps: 8 },
  );
  await page.mouse.up();

  await expect(page.getByLabel('HOME /')).toBeChecked();
});

test('keyboard traversal reaches routing without assuming it is the first focus stop', async ({ page }) => {
  await page.goto('/404.html', { waitUntil: 'domcontentloaded' });

  const currentDestination = page.getByLabel('THIS ADDRESS');
  let reached = false;

  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press('Tab');
    reached = await currentDestination.evaluate(
      (element) => document.activeElement === element,
    );
    if (reached) break;
  }

  expect(reached).toBe(true);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByLabel('HOME /')).toBeChecked();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'SEND AGAIN' })).toBeFocused();
});
