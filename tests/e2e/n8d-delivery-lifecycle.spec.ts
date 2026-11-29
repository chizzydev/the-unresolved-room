import { expect, test } from '@playwright/test';

test('confirmed delivery clears the transient pre-paint pending state', async ({ page }) => {
  await page.goto('/');

  await page.evaluate(() => {
    sessionStorage.setItem(
      'unresolved-room:v1:resolution-intent',
      JSON.stringify({
        version: 1,
        requestId: 'request-n8d-delivery-12345678',
        issuedAt: Date.now(),
      }),
    );
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-delivery', 'confirmed');
  await expect(html).not.toHaveAttribute('data-delivery-pending', /.+/);
  await expect(html).not.toHaveAttribute('data-delivery-pending-id', /.+/);
  await expect(page.getByRole('heading', { name: 'REQUEST DELIVERED' })).toBeVisible();

  const introOpacity = await page.locator('.home-intro').evaluate((el) =>
    parseFloat(getComputedStyle(el).opacity),
  );
  expect(introOpacity).toBe(1);

  const helperColor = await page.locator('.home-intro > p').evaluate((el) =>
    getComputedStyle(el).color,
  );
  expect(helperColor).toBe('rgb(140, 148, 141)');
});
