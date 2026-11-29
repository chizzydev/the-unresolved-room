import { expect, test } from '@playwright/test';

for (const witness of ['alpha', 'omega']) {
  test(`real 404 round trip preserves identity and resolves (${witness})`, async ({ page }) => {
    const nonce = `${witness}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const badPath = `/e2e-${nonce}/missing?source=${witness}#retained-fragment`;

    const firstResponse = await page.goto(badPath, { waitUntil: 'domcontentloaded' });
    expect(firstResponse?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'REQUEST NOT FOUND' })).toBeVisible();

    const requestObject = page.locator('#request-object');
    const originalId = await requestObject.getAttribute('data-request-id');
    expect(originalId).toBeTruthy();
    await expect(page.locator('#attempt-count')).toHaveText('01');

    const replayNavigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'SEND AGAIN' }).click();
    const replayResponse = await replayNavigation;

    expect(replayResponse?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'STILL NOT FOUND' })).toBeVisible();
    await expect(page.locator('#request-object')).toHaveAttribute('data-request-id', originalId!);
    await expect(page.locator('#attempt-count')).toHaveText('02');

    await page.getByLabel('HOME /').check();
    const homeNavigation = page.waitForNavigation({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'SEND AGAIN' }).click();
    const homeResponse = await homeNavigation;

    expect(homeResponse?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/');
    await expect(page.getByText('REQUEST DELIVERED')).toBeVisible();

    const remainsUnresolved = await page.evaluate((requestId) => {
      const raw = localStorage.getItem('unresolved-room:v1:requests');
      if (!raw) return false;
      try {
        const parsed = JSON.parse(raw) as { unresolved?: Array<{ id?: string }> };
        return parsed.unresolved?.some((item) => item.id === requestId) ?? false;
      } catch {
        return true;
      }
    }, originalId);

    expect(remainsUnresolved).toBe(false);
  });
}
