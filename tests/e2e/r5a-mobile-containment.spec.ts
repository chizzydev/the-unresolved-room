import { expect, test } from '@playwright/test';

test.describe('R5A mobile containment at 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('document and physical carrier never overflow horizontally', async ({ page }) => {
    await page.goto('/404.html?mobile-r5a-containment');

    const geometry = await page.evaluate(() => ({
      viewport: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
    }));

    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewport + 1);
    expect(geometry.bodyWidth).toBeLessThanOrEqual(geometry.viewport + 1);

    const carrier = await page.locator('#request-object').boundingBox();
    expect(carrier).not.toBeNull();
    expect(carrier?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((carrier?.x ?? 9999) + (carrier?.width ?? 9999)).toBeLessThanOrEqual(390);
  });

  test('heading, request target, and both destinations are fully visible', async ({ page }) => {
    await page.goto('/404.html?mobile-r5a-visible');

    const insideViewport = async (selector: string) => {
      const box = await page.locator(selector).boundingBox();
      expect(box).not.toBeNull();
      expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 9999) + (box?.width ?? 9999)).toBeLessThanOrEqual(390);
    };

    await insideViewport('.failure-heading h1');
    await insideViewport('.target-window');
    await insideViewport('#failed-request');

    const options = page.locator('.destination-option');
    await expect(options).toHaveCount(2);

    for (let i = 0; i < 2; i++) {
      const box = await options.nth(i).boundingBox();
      expect(box).not.toBeNull();
      expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 9999) + (box?.width ?? 9999)).toBeLessThanOrEqual(390);
    }

    await expect(page.getByText('THIS ADDRESS', { exact: true })).toBeVisible();
    await expect(page.getByText('HOME /', { exact: true })).toBeVisible();
  });

  test('adversarially long request target wraps instead of widening the carrier', async ({ page }) => {
    // Vite local dev does not reproduce the deployed host's true nested 404 routing.
    // Load the real local 404 document, then stress the actual request-target element
    // with a path longer than ordinary production input. This tests the CSS theorem
    // without pretending local Vite routing is equivalent to the deployed 404 host.
    await page.goto('/404.html?mobile-r5b-long-target');

    const failed = page.locator('#failed-request');
    await expect(failed).toBeVisible();

    await failed.evaluate((el) => {
      el.textContent =
        'http://localhost:5173/this/is/an/adversarially/long/missing/request/' +
        'with-several-segments-and-a-superlongtoken-' +
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' +
        '?probe=containment&another=very-long-value';
    });

    const widths = await page.evaluate(() => ({
      viewport: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
    }));

    expect(widths.documentWidth).toBeLessThanOrEqual(widths.viewport + 1);
    expect(widths.bodyWidth).toBeLessThanOrEqual(widths.viewport + 1);

    const carrier = await page.locator('#request-object').boundingBox();
    expect(carrier).not.toBeNull();
    expect((carrier?.x ?? 9999) + (carrier?.width ?? 9999)).toBeLessThanOrEqual(390);

    const whiteSpace = await failed.evaluate((el) => getComputedStyle(el).whiteSpace);
    const overflowWrap = await failed.evaluate((el) => getComputedStyle(el).overflowWrap);

    expect(whiteSpace).toBe('normal');
    expect(['anywhere', 'break-word']).toContain(overflowWrap);
  });
});
