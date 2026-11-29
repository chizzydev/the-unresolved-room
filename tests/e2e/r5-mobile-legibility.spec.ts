import { expect, test } from '@playwright/test';

test.describe('R5 mobile legibility at 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('critical request information is readable without losing first-viewport fit', async ({ page }) => {
    await page.goto('/404.html?mobile-r5-legibility');

    const send = page.getByRole('button', { name: 'SEND AGAIN' });
    const sendBox = await send.boundingBox();
    expect(sendBox).not.toBeNull();
    expect((sendBox?.y ?? 9999) + (sendBox?.height ?? 9999)).toBeLessThanOrEqual(840);

    const fontPx = async (selector: string) => {
      return page.locator(selector).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    };

    expect(await fontPx('#failed-request')).toBeGreaterThanOrEqual(13);
    expect(await fontPx('#request-id')).toBeGreaterThanOrEqual(12);
    expect(await fontPx('#attempt-count')).toBeGreaterThanOrEqual(12);

    const destinationStrong = page.locator('.destination-option strong').first();
    const destinationSmall = page.locator('.destination-option small').first();
    expect(parseFloat(await destinationStrong.evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(12);
    expect(parseFloat(await destinationSmall.evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(10.5);

    await expect(page.locator('.room-law')).toBeHidden();
  });

  test('locked router geometry and touch interaction survive R5', async ({ page }) => {
    await page.goto('/404.html?mobile-r5-router');

    const track = page.locator('#destination-track');
    const carriage = page.locator('#destination-carriage');

    const trackBox = await track.boundingBox();
    const carriageBox = await carriage.boundingBox();

    expect(trackBox).not.toBeNull();
    expect(carriageBox).not.toBeNull();
    expect(trackBox?.height ?? 0).toBeGreaterThanOrEqual(50);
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

  test('mobile delivery payoff gains authority and remains within the viewport', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      sessionStorage.setItem(
        'unresolved-room:v1:resolution-intent',
        JSON.stringify({
          version: 1,
          requestId: 'request-r5-mobile-12345678',
          issuedAt: Date.now(),
        }),
      );
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const title = page.getByRole('heading', { name: 'REQUEST DELIVERED' });
    const action = page.getByRole('link', { name: 'Create another unresolved request' });

    expect(parseFloat(await title.evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(32);

    const actionBox = await action.boundingBox();
    expect(actionBox).not.toBeNull();
    expect((actionBox?.y ?? 9999) + (actionBox?.height ?? 9999)).toBeLessThanOrEqual(840);
    expect(actionBox?.height ?? 0).toBeGreaterThanOrEqual(48);
  });
});
