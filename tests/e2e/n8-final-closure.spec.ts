import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { stableTargetKey } from '../../src/domain/url-model';

const STORE_KEY = 'unresolved-room:v1:requests';
const REPLAY_KEY = 'unresolved-room:v1:replay-intent';
const RESOLUTION_KEY = 'unresolved-room:v1:resolution-intent';

function persistedRecord(input: {
  id: string;
  target: string;
  attempt: number;
  now: number;
  navigationTarget?: string | null;
}) {
  return {
    version: 1,
    id: input.id,
    targetKey: stableTargetKey(input.target),
    displayTarget: `http://127.0.0.1:5173${input.target}`,
    navigationTarget: input.navigationTarget === undefined ? input.target : input.navigationTarget,
    attemptCount: input.attempt,
    status: 'unresolved',
    createdAt: input.now - 10_000,
    lastFailedAt: input.now,
  };
}

async function seriousAxeViolations(page: import('@playwright/test').Page) {
  const result = await new AxeBuilder({ page }).analyze();
  return result.violations.filter((item) => item.impact === 'serious' || item.impact === 'critical');
}

test.describe('N8 final local adversarial closure', () => {
  test('corrupted local/session state fails safe and the current request still becomes operable', async ({ page }) => {
    await page.addInitScript(({ storeKey, replayKey, resolutionKey }) => {
      localStorage.setItem(storeKey, '{not-json');
      sessionStorage.setItem(replayKey, '{also-not-json');
      sessionStorage.setItem(resolutionKey, 'not-json-either');
    }, { storeKey: STORE_KEY, replayKey: REPLAY_KEY, resolutionKey: RESOLUTION_KEY });

    await page.goto('/404.html?closure=corrupt');

    await expect(page.getByRole('heading', { name: 'REQUEST NOT FOUND' })).toBeVisible();
    await expect(page.locator('#attempt-count')).toHaveText('01');
    await expect(page.getByRole('button', { name: 'SEND AGAIN' })).toBeEnabled();

    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), STORE_KEY);
    expect(stored?.version).toBe(1);
    expect(stored?.unresolved).toHaveLength(1);
    expect(await page.evaluate((key) => sessionStorage.getItem(key), REPLAY_KEY)).toBeNull();
  });

  test('stale replay intent is consumed without incrementing or fabricating RETURNED', async ({ page }) => {
    const target = '/404.html?closure=stale';
    const now = Date.now();
    const record = persistedRecord({
      id: 'request-stale-0001',
      target,
      attempt: 4,
      now: now - 30_000,
    });

    await page.addInitScript(({ storeKey, replayKey, record, targetKey, issuedAt }) => {
      localStorage.setItem(storeKey, JSON.stringify({ version: 1, unresolved: [record] }));
      sessionStorage.setItem(replayKey, JSON.stringify({
        version: 1,
        requestId: record.id,
        targetKey,
        fromAttempt: 4,
        issuedAt,
      }));
    }, {
      storeKey: STORE_KEY,
      replayKey: REPLAY_KEY,
      record,
      targetKey: stableTargetKey(target),
      issuedAt: now - 11 * 60 * 1000,
    });

    await page.goto(target);

    await expect(page.locator('#request-object')).toHaveAttribute('data-request-id', record.id);
    await expect(page.locator('#attempt-count')).toHaveText('04');
    await expect(page.locator('#state-label')).toHaveText('UNRESOLVED');
    await expect(page.getByRole('heading', { name: 'REQUEST NOT FOUND' })).toBeVisible();
    expect(await page.evaluate((key) => sessionStorage.getItem(key), REPLAY_KEY)).toBeNull();
  });

  test('valid replay under reduced motion preserves identity and removes pre-paint hold cleanly', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const target = '/404.html?closure=reduced';
    const now = Date.now();
    const record = persistedRecord({
      id: 'request-reduced-0001',
      target,
      attempt: 1,
      now: now - 10_000,
    });

    await page.addInitScript(({ storeKey, replayKey, record, targetKey }) => {
      localStorage.setItem(storeKey, JSON.stringify({ version: 1, unresolved: [record] }));
      sessionStorage.setItem(replayKey, JSON.stringify({
        version: 1,
        requestId: record.id,
        targetKey,
        fromAttempt: 1,
        issuedAt: Date.now(),
      }));
    }, {
      storeKey: STORE_KEY,
      replayKey: REPLAY_KEY,
      record,
      targetKey: stableTargetKey(target),
    });

    await page.goto(target);

    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    await expect(page.locator('html')).not.toHaveAttribute('data-return-pending', /.+/);
    await expect(page.locator('#request-object')).toHaveAttribute('data-request-id', record.id);
    await expect(page.locator('#attempt-count')).toHaveText('02');
    await expect(page.locator('#state-label')).toHaveText('RETURNED');
    await expect(page.getByRole('heading', { name: 'STILL NOT FOUND' })).toBeVisible();
  });

  test('keyboard-only destination change reaches Home and clears the resolved request', async ({ page }) => {
    await page.goto('/404.html?closure=keyboard');

    const requestId = await page.locator('#request-object').getAttribute('data-request-id');
    expect(requestId).toBeTruthy();

    const current = page.getByLabel('THIS ADDRESS');
    await current.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByLabel('HOME /')).toBeChecked();
    await expect(page.locator('#request-object')).toHaveAttribute('data-selected-destination', 'home');

    const submit = page.getByRole('button', { name: 'SEND AGAIN' });
    await submit.focus();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL('http://127.0.0.1:5173/');
    await expect(page.getByRole('heading', { name: 'REQUEST DELIVERED' })).toBeVisible();

    const remainingIds = await page.evaluate((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      return JSON.parse(raw).unresolved.map((item: { id: string }) => item.id);
    }, STORE_KEY);

    expect(remainingIds).not.toContain(requestId);
  });

  test('null/unsafe historical routes never become an external restore link', async ({ page }) => {
    const now = Date.now();
    const unavailable = persistedRecord({
      id: 'request-unavailable-0001',
      target: '/404.html?closure=old',
      attempt: 3,
      now: now - 30_000,
      navigationTarget: null,
    });

    await page.addInitScript(({ storeKey, unavailable }) => {
      localStorage.setItem(storeKey, JSON.stringify({ version: 1, unresolved: [unavailable] }));
    }, { storeKey: STORE_KEY, unavailable });

    await page.goto('/404.html?closure=current');

    const slot = page.locator('[data-history-request-id="request-unavailable-0001"]');
    await expect(slot).toHaveCount(1);
    await expect(slot).toContainText('ROUTE UNAVAILABLE');
    expect(await slot.evaluate((el) => el.tagName)).toBe('LI');
    await expect(slot.locator('a')).toHaveCount(0);
  });

  test('huge request targets remain bounded and cannot widen the canonical mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const huge = 'x'.repeat(2600);

    await page.goto(`/404.html?probe=${huge}`);

    const geometry = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));

    expect(geometry.document).toBeLessThanOrEqual(geometry.viewport + 1);
    expect(geometry.body).toBeLessThanOrEqual(geometry.viewport + 1);

    const displayed = await page.locator('#failed-request').textContent();
    expect(displayed?.length ?? 99999).toBeLessThanOrEqual(1200);

    const send = await page.getByRole('button', { name: 'SEND AGAIN' }).boundingBox();
    expect(send).not.toBeNull();
    expect((send?.y ?? 99999) + (send?.height ?? 99999)).toBeLessThanOrEqual(844);
  });

  test('empty 404, populated history, and delivery surfaces have no serious/critical axe violations', async ({ page }) => {
    await page.goto('/404.html?closure=axe-empty');
    expect(await seriousAxeViolations(page)).toEqual([]);

    const now = Date.now();
    const prior = [
      persistedRecord({ id: 'request-axe-0001', target: '/404.html?axe=1', attempt: 1, now: now - 1000 }),
      persistedRecord({ id: 'request-axe-0002', target: '/404.html?axe=2', attempt: 2, now: now - 2000 }),
    ];

    await page.evaluate(({ key, records }) => {
      localStorage.setItem(key, JSON.stringify({ version: 1, unresolved: records }));
    }, { key: STORE_KEY, records: prior });

    await page.goto('/404.html?closure=axe-populated');
    expect(await seriousAxeViolations(page)).toEqual([]);

    const currentId = await page.locator('#request-object').getAttribute('data-request-id');
    await page.evaluate(({ resolutionKey, currentId }) => {
      sessionStorage.setItem(resolutionKey, JSON.stringify({
        version: 1,
        requestId: currentId,
        issuedAt: Date.now(),
      }));
    }, { resolutionKey: RESOLUTION_KEY, currentId });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'REQUEST DELIVERED' })).toBeVisible();
    expect(await seriousAxeViolations(page)).toEqual([]);
  });

  test('the local product makes no unexpected cross-origin requests', async ({ page }) => {
    const unexpected: string[] = [];

    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
        unexpected.push(request.url());
      }
    });

    await page.goto('/404.html?closure=network');
    await page.waitForLoadState('networkidle');

    expect(unexpected).toEqual([]);
  });
});
