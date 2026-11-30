import { expect, test } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { stableTargetKey } from '../../src/domain/url-model';

const STORE_KEY = 'unresolved-room:v1:requests';
const REPLAY_KEY = 'unresolved-room:v1:replay-intent';

function record(target: string, attempt: number, id: string) {
  const now = Date.now() - 5000;
  return {
    version: 1,
    id,
    targetKey: stableTargetKey(target),
    displayTarget: `http://127.0.0.1:5173${target}`,
    navigationTarget: target,
    attemptCount: attempt,
    status: 'unresolved',
    createdAt: now - 10_000,
    lastFailedAt: now,
  };
}

async function seedReplay(
  page: import('@playwright/test').Page,
  target: string,
  attempt: number,
  id: string,
) {
  const persisted = record(target, attempt, id);
  await page.addInitScript(
    ({ storeKey, replayKey, persisted, targetKey, attempt }) => {
      localStorage.setItem(
        storeKey,
        JSON.stringify({ version: 1, unresolved: [persisted] }),
      );
      sessionStorage.setItem(
        replayKey,
        JSON.stringify({
          version: 1,
          requestId: persisted.id,
          targetKey,
          fromAttempt: attempt,
          issuedAt: Date.now(),
        }),
      );
    },
    {
      storeKey: STORE_KEY,
      replayKey: REPLAY_KEY,
      persisted,
      targetKey: stableTargetKey(target),
      attempt,
    },
  );
}

async function waitForAftercare(page: import('@playwright/test').Page) {
  await expect(page.locator('#aftercare-protocol')).toHaveAttribute('data-phase', 'active', {
    timeout: 2500,
  });
  await expect.poll(async () => {
    return page.locator('.aftercare-curtain').evaluate((element) => {
      const transform = getComputedStyle(element).transform;
      if (transform === 'none') return { x: 0, y: 0 };
      const matrix = new DOMMatrixReadOnly(transform);
      return { x: Math.abs(matrix.m41), y: Math.abs(matrix.m42) };
    });
  }, { timeout: 2500 }).toEqual({ x: 0, y: 0 });
}

test.describe('N10B physical aftercare theater', () => {
  test('desktop keeps the request recognizable while issuing an unmistakable cup', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const target = '/404.html?n10b=desktop';
    await seedReplay(page, target, 1, 'request-n10b-desktop-0001');
    await page.goto(target);
    await waitForAftercare(page);

    const carrier = await page.locator('#request-object').boundingBox();
    const stage = await page.locator('.aftercare-curtain').boundingBox();
    const cup = await page.locator('.aftercare-cup').boundingBox();

    expect(carrier).not.toBeNull();
    expect(stage).not.toBeNull();
    expect(cup).not.toBeNull();

    expect((stage?.width ?? 9999) / (carrier?.width ?? 1)).toBeLessThanOrEqual(0.57);
    expect((stage?.height ?? 9999) / (carrier?.height ?? 1)).toBeLessThanOrEqual(0.68);
    expect(cup?.width ?? 0).toBeGreaterThanOrEqual(60);
    expect(cup?.height ?? 0).toBeGreaterThanOrEqual(72);

    await expect(page.locator('#request-heading')).toBeVisible();
    await expect(page.locator('#failed-request')).toBeVisible();
    await expect(page.locator('#attempt-count')).toHaveText('02');
    await expect(page.locator('.aftercare-return-tag')).toBeHidden();
  });

  test('attempt 03 makes RETURNED / UNFINISHED physically visible on the cup', async ({ page }) => {
    const target = '/404.html?n10b=returned';
    await seedReplay(page, target, 2, 'request-n10b-returned-0001');
    await page.goto(target);
    await waitForAftercare(page);

    await expect(page.locator('#attempt-count')).toHaveText('03');
    await expect(page.locator('.aftercare-return-tag')).toBeVisible();
    await expect(page.locator('.aftercare-return-tag')).toContainText('RETURNED');
    await expect(page.locator('.aftercare-return-tag')).toContainText('UNFINISHED');
    await expect(page.locator('#aftercare-message')).toHaveText('YOU LEFT THIS. THE REQUEST DID NOT.');
  });

  test('mobile confines theater to the lower carrier and preserves request context above it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const target = '/404.html?n10b=mobile';
    await seedReplay(page, target, 2, 'request-n10b-mobile-0001');
    await page.goto(target);
    await waitForAftercare(page);

    const carrier = await page.locator('#request-object').boundingBox();
    const stage = await page.locator('.aftercare-curtain').boundingBox();
    const cup = await page.locator('.aftercare-cup').boundingBox();
    const heading = await page.locator('#request-heading').boundingBox();

    expect(carrier).not.toBeNull();
    expect(stage).not.toBeNull();
    expect(cup).not.toBeNull();
    expect(heading).not.toBeNull();

    expect((stage?.height ?? 9999) / (carrier?.height ?? 1)).toBeLessThanOrEqual(0.48);
    expect((stage?.y ?? 0)).toBeGreaterThan((carrier?.y ?? 0) + (carrier?.height ?? 0) * 0.48);
    expect(cup?.width ?? 0).toBeGreaterThanOrEqual(52);
    expect((heading?.y ?? 9999) + (heading?.height ?? 9999)).toBeLessThan(stage?.y ?? 0);

    const geometry = await page.evaluate(() => ({
      viewport: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
    }));

    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewport + 1);
    expect(geometry.bodyWidth).toBeLessThanOrEqual(geometry.viewport + 1);
  });

  test('writes N10B desktop/mobile theater screenshots to Downloads', async ({ browser }) => {
    const downloads = path.join(os.homedir(), 'Downloads');

    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const desktopTarget = '/404.html?n10b=shot-desktop';
    await seedReplay(desktop, desktopTarget, 1, 'request-n10b-shot-desktop');
    await desktop.goto(desktopTarget);
    await waitForAftercare(desktop);
    await desktop.screenshot({
      path: path.join(downloads, 'The-Unresolved-Room-N10B-Aftercare-Desktop.png'),
      fullPage: true,
    });
    await desktop.close();

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const mobileTarget = '/404.html?n10b=shot-mobile';
    await seedReplay(mobile, mobileTarget, 2, 'request-n10b-shot-mobile');
    await mobile.goto(mobileTarget);
    await waitForAftercare(mobile);
    await mobile.screenshot({
      path: path.join(downloads, 'The-Unresolved-Room-N10B-Aftercare-Mobile.png'),
      fullPage: true,
    });
    await mobile.close();
  });
});
