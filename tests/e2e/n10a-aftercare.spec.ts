import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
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

async function seriousAxeViolations(page: import('@playwright/test').Page) {
  const result = await new AxeBuilder({ page }).analyze();
  return result.violations.filter(
    (item) => item.impact === 'serious' || item.impact === 'critical',
  );
}

test.describe('N10A Aftercare Protocol', () => {
  test('attempt 01 has no aftercare event or state trace', async ({ page }) => {
    await page.goto('/404.html?n10a=first');

    await expect(page.locator('#attempt-count')).toHaveText('01');
    await expect(page.locator('#request-object')).not.toHaveAttribute('data-aftercare', /.+/);
    await expect(page.locator('#aftercare-protocol')).toBeHidden();
  });

  test('attempt 02 authorizes refreshment after the genuine returned-request state', async ({ page }) => {
    const target = '/404.html?n10a=attempt-02';
    await seedReplay(page, target, 1, 'request-n10a-authorized-0001');

    await page.goto(target);

    await expect(page.locator('#attempt-count')).toHaveText('02');
    await expect(page.locator('#state-label')).toHaveText('RETURNED');
    await expect(page.locator('#request-object')).toHaveAttribute('data-aftercare', 'authorized');

    const protocol = page.locator('#aftercare-protocol');
    await expect(protocol).toHaveAttribute('data-aftercare-mode', 'authorized');
    await expect(protocol).toHaveAttribute('data-phase', 'active', { timeout: 2500 });
    await expect(page.getByRole('heading', { name: 'REFRESHMENT AUTHORIZED.' })).toBeVisible();
    await expect(page.locator('#aftercare-message')).toHaveText('HAVE A DRINK. THE REQUEST WILL STILL BE HERE.');
  });

  test('attempt 03 returns the unfinished refreshment as another unresolved object', async ({ page }) => {
    const target = '/404.html?n10a=attempt-03';
    await seedReplay(page, target, 2, 'request-n10a-returned-0001');

    await page.goto(target);

    await expect(page.locator('#attempt-count')).toHaveText('03');
    await expect(page.locator('#state-label')).toHaveText('RETURNED');
    await expect(page.locator('#request-object')).toHaveAttribute('data-aftercare', 'returned');

    const protocol = page.locator('#aftercare-protocol');
    await expect(protocol).toHaveAttribute('data-aftercare-mode', 'returned');
    await expect(protocol).toHaveAttribute('data-phase', 'active', { timeout: 2500 });
    await expect(
      page.getByRole('heading', { name: 'UNFINISHED REFRESHMENT RETURNED.' }),
    ).toBeVisible();
    await expect(page.getByText('YOU LEFT THIS. THE REQUEST DID NOT.')).toBeVisible();
    await expect(page.getByText('RETURNED TO HOLDER / STILL UNRESOLVED')).toBeVisible();
  });

  test('reduced motion preserves the aftercare information without animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const target = '/404.html?n10a=reduced';
    await seedReplay(page, target, 1, 'request-n10a-reduced-0001');
    await page.goto(target);

    const protocol = page.locator('#aftercare-protocol');
    await expect(protocol).toHaveAttribute('data-phase', 'active', { timeout: 1000 });
    await expect(page.getByRole('heading', { name: 'REFRESHMENT AUTHORIZED.' })).toBeVisible();

    const animation = await page.locator('.aftercare-cup').evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        animationName: style.animationName,
        transitionDuration: style.transitionDuration,
      };
    });

    expect(animation.animationName).toBe('none');
    expect(animation.transitionDuration).toBe('0s');
  });

  test('aftercare remains contained at canonical 390x844 mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const target = '/404.html?n10a=mobile';
    await seedReplay(page, target, 1, 'request-n10a-mobile-0001');
    await page.goto(target);

    await expect(page.locator('#aftercare-protocol')).toHaveAttribute('data-phase', 'active', {
      timeout: 2500,
    });

    await expect.poll(() => page.locator('#request-object').evaluate(e => Math.abs(new DOMMatrixReadOnly(getComputedStyle(e).transform).m41))).toBeLessThan(0.5);

    const geometry = await page.evaluate(() => ({
      viewport: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
    }));

    expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewport + 1);
    expect(geometry.bodyWidth).toBeLessThanOrEqual(geometry.viewport + 1);

    const carrierLocator = page.locator('#request-object');
    const protocol = page.locator('#aftercare-protocol');
    const curtainLocator = page.locator('.aftercare-curtain');

    const carrier = await carrierLocator.boundingBox();
    const protocolBox = await protocol.boundingBox();
    expect(carrier).not.toBeNull();
    expect(protocolBox).not.toBeNull();

    // The protocol is the clipping frame. The curtain intentionally begins at
    // translateX(104%) and may still be crossing that clipped boundary when
    // data-phase becomes active. Prove the frame itself is contained first.
    expect(protocolBox?.x ?? -1).toBeGreaterThanOrEqual((carrier?.x ?? 0) - 1);
    expect((protocolBox?.x ?? 9999) + (protocolBox?.width ?? 9999))
      .toBeLessThanOrEqual((carrier?.x ?? 0) + (carrier?.width ?? 0) + 1);

    expect(await protocol.evaluate((element) => getComputedStyle(element).overflow)).toBe('hidden');

    // Then wait on the actual transform rather than a fixed sleep and prove the
    // finished physical curtain also settles inside the carrier.
    await expect.poll(async () => {
      return curtainLocator.evaluate((element) => {
        const transform = getComputedStyle(element).transform;
        if (transform === 'none') return 0;
        return new DOMMatrixReadOnly(transform).m41;
      });
    }, { timeout: 2500 }).toBeLessThanOrEqual(0.5);

    const curtain = await curtainLocator.boundingBox();
    expect(curtain).not.toBeNull();
    expect(curtain?.x ?? -1).toBeGreaterThanOrEqual((carrier?.x ?? 0) - 1);
    expect((curtain?.x ?? 9999) + (curtain?.width ?? 9999))
      .toBeLessThanOrEqual((carrier?.x ?? 0) + (carrier?.width ?? 0) + 1);
  });

  test('aftercare active state has no serious/critical axe violations', async ({ page }) => {
    const target = '/404.html?n10a=axe';
    await seedReplay(page, target, 1, 'request-n10a-axe-0001');
    await page.goto(target);

    await expect(page.locator('#aftercare-protocol')).toHaveAttribute('data-phase', 'active', {
      timeout: 2500,
    });
    expect(await seriousAxeViolations(page)).toEqual([]);
  });

  test('writes desktop and mobile aftercare evidence screenshots to Downloads', async ({ browser }) => {
    const downloads = path.join(os.homedir(), 'Downloads');

    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const desktopTarget = '/404.html?n10a=screenshot-desktop';
    await seedReplay(desktop, desktopTarget, 1, 'request-n10a-shot-desktop');
    await desktop.goto(desktopTarget);
    await expect(desktop.locator('#aftercare-protocol')).toHaveAttribute('data-phase', 'active', {
      timeout: 2500,
    });
    await desktop.screenshot({
      path: path.join(downloads, 'The-Unresolved-Room-N10A-Aftercare-Desktop.png'),
      fullPage: true,
    });
    await desktop.close();

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const mobileTarget = '/404.html?n10a=screenshot-mobile';
    await seedReplay(mobile, mobileTarget, 2, 'request-n10a-shot-mobile');
    await mobile.goto(mobileTarget);
    await expect(mobile.locator('#aftercare-protocol')).toHaveAttribute('data-phase', 'active', {
      timeout: 2500,
    });
    await mobile.screenshot({
      path: path.join(downloads, 'The-Unresolved-Room-N10A-Aftercare-Mobile.png'),
      fullPage: true,
    });
    await mobile.close();
  });
});
