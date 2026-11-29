import { expect, test } from '@playwright/test';

test.describe('R4 mobile composition at 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('hero request and operative controls fit the first viewport without scrolling', async ({ page }) => {
    await page.goto('/404.html?mobile-r4-fit');

    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    const send = await page.getByRole('button', { name: 'SEND AGAIN' }).boundingBox();
    const carrier = await page.locator('#request-object').boundingBox();
    const title = await page.getByRole('heading', { name: 'REQUEST NOT FOUND' }).boundingBox();

    expect(send).not.toBeNull();
    expect(carrier).not.toBeNull();
    expect(title).not.toBeNull();

    expect((send?.y ?? 9999) + (send?.height ?? 9999)).toBeLessThanOrEqual(830);
    expect((carrier?.y ?? 9999)).toBeGreaterThan(title?.y ?? -1);
    expect((title?.height ?? 9999)).toBeLessThan(48);

    await expect(page.locator('#destination-track')).toBeVisible();
    const track = await page.locator('#destination-track').boundingBox();
    expect(track?.height ?? 0).toBeGreaterThanOrEqual(44);

    await expect(page.locator('#unresolved-history')).toBeHidden();
  });

  test('mobile metadata and destinations remain compact while preserving touch targets', async ({ page }) => {
    await page.goto('/404.html?mobile-r4-controls');

    const idBox = await page.locator('#request-id').boundingBox();
    const attemptBox = await page.locator('#attempt-count').boundingBox();
    expect(idBox).not.toBeNull();
    expect(attemptBox).not.toBeNull();
    expect(Math.abs((idBox?.y ?? 0) - (attemptBox?.y ?? 999))).toBeLessThan(12);

    const currentLabel = page.getByLabel('THIS ADDRESS');
    const homeLabel = page.getByLabel('HOME /');
    const currentOption = currentLabel.locator('xpath=..');
    const homeOption = homeLabel.locator('xpath=..');

    const currentBox = await currentOption.boundingBox();
    const homeBox = await homeOption.boundingBox();
    expect(currentBox).not.toBeNull();
    expect(homeBox).not.toBeNull();
    expect(Math.abs((currentBox?.y ?? 0) - (homeBox?.y ?? 999))).toBeLessThan(8);
    expect(currentBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(homeBox?.height ?? 0).toBeGreaterThanOrEqual(44);
  });

  test('touch-sized routing carriage remains operable and commits Home', async ({ page }) => {
    await page.goto('/404.html?mobile-r4-drag');

    const carriage = page.locator('#destination-carriage');
    const track = page.locator('#destination-track');
    const carriageBox = await carriage.boundingBox();
    const trackBox = await track.boundingBox();

    expect(carriageBox).not.toBeNull();
    expect(trackBox).not.toBeNull();
    expect(carriageBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    await page.mouse.move(
      (carriageBox?.x ?? 0) + (carriageBox?.width ?? 0) * .5,
      (carriageBox?.y ?? 0) + (carriageBox?.height ?? 0) * .5,
    );
    await page.mouse.down();
    await page.mouse.move(
      (trackBox?.x ?? 0) + (trackBox?.width ?? 0) * .84,
      (trackBox?.y ?? 0) + (trackBox?.height ?? 0) * .5,
      { steps: 8 },
    );
    await page.mouse.up();

    await expect(page.getByLabel('HOME /')).toBeChecked();
  });

  test('mobile delivery payoff is top-weighted and fully usable', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      sessionStorage.setItem(
        'unresolved-room:v1:resolution-intent',
        JSON.stringify({
          version: 1,
          requestId: 'request-r4-mobile-12345678',
          issuedAt: Date.now(),
        }),
      );
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const receipt = await page.locator('#resolution-receipt').boundingBox();
    const action = await page.getByRole('link', { name: 'Create another unresolved request' }).boundingBox();

    expect(receipt).not.toBeNull();
    expect(action).not.toBeNull();
    expect(receipt?.y ?? 9999).toBeLessThan(130);
    expect((action?.y ?? 9999) + (action?.height ?? 9999)).toBeLessThanOrEqual(830);
    expect(action?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});
