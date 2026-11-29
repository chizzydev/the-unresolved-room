import { expect, test } from '@playwright/test';
import path from 'node:path';
import os from 'node:os';
import { stableTargetKey } from '../../src/domain/url-model';

const storeKey = 'unresolved-room:v1:requests';

function record(input: {
  id: string;
  navigationTarget: string;
  displayTarget: string;
  attempt: number;
  failedAt: number;
}) {
  return {
    version: 1,
    id: input.id,
    targetKey: stableTargetKey(input.navigationTarget),
    displayTarget: input.displayTarget,
    navigationTarget: input.navigationTarget,
    attemptCount: input.attempt,
    status: 'unresolved',
    createdAt: input.failedAt - 10_000,
    lastFailedAt: input.failedAt,
  };
}

function seededRecords() {
  // Seed prior failures safely behind the current wall clock. The original fixed
  // original fixed epoch was in the future during the Nov 2026 test run,
  // so the bounded newest-first store correctly evicted the newly created
  // current request instead of the oldest fixture.
  const base = Date.now() - 60_000;
  return [
    record({
      id: 'history-alpha-00000001',
      navigationTarget: '/404.html?restore=alpha',
      displayTarget: 'http://localhost:5173/archive/door/alpha?missing=invoice-2049',
      attempt: 3,
      failedAt: base + 400,
    }),
    record({
      id: 'history-beta-00000002',
      navigationTarget: '/404.html?restore=beta',
      displayTarget: 'http://localhost:5173/operations/long/missing/request/with/several/segments/beta?probe=retained',
      attempt: 2,
      failedAt: base + 300,
    }),
    record({
      id: 'history-gamma-00000003',
      navigationTarget: '/404.html?restore=gamma',
      displayTarget: 'http://localhost:5173/recovery/gamma',
      attempt: 7,
      failedAt: base + 200,
    }),
    record({
      id: 'history-delta-00000004',
      navigationTarget: '/404.html?restore=delta',
      displayTarget: 'http://localhost:5173/oldest/delta',
      attempt: 1,
      failedAt: base + 100,
    }),
  ];
}

async function seed(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.evaluate(({ key, records }) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem(key, JSON.stringify({ version: 1, unresolved: records }));
  }, { key: storeKey, records: seededRecords() });
}

test.describe('N7 populated unresolved rack', () => {
  test('bounded rack shows three prior requests after current request enters slot four', async ({ page }) => {
    await seed(page);
    await page.goto('/404.html?history=current');

    const persisted = await page.evaluate((key) => {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    }, storeKey);

    expect(persisted?.unresolved).toHaveLength(4);
    expect(persisted?.unresolved?.[0]?.navigationTarget).toBe('/404.html?history=current');
    expect(persisted?.unresolved?.map((item: { id: string }) => item.id)).not.toContain('history-delta-00000004');

    const rack = page.locator('#unresolved-history');
    await expect(rack).toHaveAttribute('data-empty', 'false');
    await expect(rack).toHaveAttribute('data-count', '3');

    const slots = page.locator('.history-slot');
    await expect(slots).toHaveCount(3);

    await expect(slots.nth(0)).toHaveAttribute('data-history-request-id', 'history-alpha-00000001');
    await expect(slots.nth(1)).toHaveAttribute('data-history-request-id', 'history-beta-00000002');
    await expect(slots.nth(2)).toHaveAttribute('data-history-request-id', 'history-gamma-00000003');

    await expect(page.locator('.rack-header p')).toHaveText('3 other failed requests remain registered.');
  });

  test('restore preserves request identity and attempt count without inventing a replay', async ({ page }) => {
    await seed(page);
    await page.goto('/404.html?history=current');

    const alpha = page.locator('[data-history-request-id="history-alpha-00000001"].history-target');
    await expect(alpha).toBeVisible();
    await alpha.click();

    await expect(page).toHaveURL(/\/404\.html\?restore=alpha$/);
    await expect(page.locator('#request-object')).toHaveAttribute('data-request-id', 'history-alpha-00000001');
    await expect(page.locator('#request-object')).toHaveAttribute('data-attempt', '3');
    await expect(page.locator('#attempt-count')).toHaveText('03');
    await expect(page.locator('#state-label')).toHaveText('UNRESOLVED');

    const replayIntent = await page.evaluate(() => sessionStorage.getItem('unresolved-room:v1:replay-intent'));
    expect(replayIntent).toBeNull();
  });

  test('populated rack remains contained on desktop and canonical mobile', async ({ page }) => {
    await seed(page);

    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/404.html?history=containment');

      const geometry = await page.evaluate(() => ({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.innerWidth + 1);

      const rack = await page.locator('#unresolved-history').boundingBox();
      expect(rack).not.toBeNull();
      expect(rack?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((rack?.x ?? 99999) + (rack?.width ?? 99999)).toBeLessThanOrEqual(viewport.width + 1);

      await expect(page.locator('.history-slot')).toHaveCount(3);
    }
  });

  test('writes desktop and mobile populated-rack screenshots to Downloads', async ({ page }) => {
    const downloads = path.join(process.env.USERPROFILE || os.homedir(), 'Downloads');

    await seed(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/404.html?history=visual');
    await page.screenshot({
      path: path.join(downloads, 'The-Unresolved-Room-N7-History-Desktop.png'),
      fullPage: true,
    });

    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/404.html?history=visual');
    await page.screenshot({
      path: path.join(downloads, 'The-Unresolved-Room-N7-History-Mobile.png'),
      fullPage: true,
    });

    await expect(page.locator('.history-slot')).toHaveCount(3);
  });
});
