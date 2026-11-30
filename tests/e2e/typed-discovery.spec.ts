import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [1440, 390, 360]) {
  for (const reduced of [false, true]) {
    test(`typing five distinct missing URLs discovers the room at ${width}, reduced=${reduced}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
      const ids = new Set<string>();
      for (let count = 1; count <= 5; count++) {
        const response = await page.goto(`/typed-discovery/${width}/${reduced}/${count}`);
        expect(response?.status()).toBe(404);
        await expect(page.locator('#attempt-count')).toHaveText('01');
        await expect(page.locator('#state-label')).toHaveText('UNRESOLVED');
        ids.add((await page.locator('#request-id').textContent())!);
        expect(ids.size).toBe(count);
        if (count === 1) await expect(page.locator('#aftercare-protocol')).toBeHidden();
        else {
          await expect(page.locator('.failure-heading > p')).toContainText(`${count} unresolved requests.`);
          await expect(page.locator('#retention-serial')).toHaveText(`FACILITY REGISTER / 0${count} OPEN REQUESTS`);
          await expect(page.locator('#retention-message')).toContainText('Refreshment is waiting below the controls.');
          // The response is visible before scrolling down to the aftercare shelf.
          expect((await page.locator('#retention-message').boundingBox())!.y).toBeLessThan(900);
          await expect(page.locator('#aftercare-kicker')).toHaveText(`ROOM EXPOSURE / 0${count} OPEN REQUESTS`);
          await expect(page.locator('#aftercare-title')).toHaveText(count >= 5
            ? 'EXTENDED STAY RECORDED.' : count >= 3 ? 'REFRESHMENT STILL WAITING.' : 'REFRESHMENT AUTHORIZED.');
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
      const id = await page.locator('#request-id').innerText();
      await page.getByRole('button', { name: 'Take cup', exact: true }).click();
      await expect(page.locator('#aftercare-title')).toHaveText('REFRESHMENT IN YOUR CUSTODY.');
      await expect(page.locator('#retention-message')).toContainText('Cup custody is recorded below the controls.');
      expect((await page.reload())?.status()).toBe(404);
      await expect(page.locator('#attempt-count')).toHaveText('01');
      await expect(page.locator('#request-id')).toHaveText(id);
      await expect(page.getByRole('button', { name: 'Return cup', exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Return cup', exact: true }).click();
      await expect(page.locator('#aftercare-title')).toHaveText('EXTENDED STAY RECORDED.');
      await page.getByRole('button', { name: 'Take cup', exact: true }).click();
      await page.getByLabel('HOME /').check();
      const [home] = await Promise.all([
        page.waitForNavigation(), page.getByRole('button', { name: 'SEND AGAIN', exact: true }).click(),
      ]);
      expect(home?.status()).toBe(200);
      await expect(page.locator('#resolution-request-id')).toHaveText(id);
      await expect(page.locator('#delivery-effects')).toBeVisible();
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('unresolved-room:v1:requests')!).unresolved.length)).toBe(4);
    });
  }
}

test('reload and restore preserve room exposure and request identity; explicit retry still advances only its request', async ({ page }) => {
  await page.goto('/typed-first');
  const firstId = await page.locator('#request-id').innerText();
  await page.goto('/typed-second');
  await page.reload();
  await expect(page.locator('#aftercare-kicker')).toHaveText('ROOM EXPOSURE / 02 OPEN REQUESTS');
  await page.locator('a.history-target[href="/typed-first"]').click();
  await expect(page.locator('#request-id')).toHaveText(firstId);
  await expect(page.locator('#attempt-count')).toHaveText('01');
  await expect(page.locator('#aftercare-kicker')).toHaveText('ROOM EXPOSURE / 02 OPEN REQUESTS');
  await page.getByRole('button', { name: 'DISCARD', exact: true }).press('Enter');
  await expect(page.locator('#retention-serial')).toHaveText('DISPOSAL REQUEST 01 / REFUSED');
  await expect(page.locator('#attempt-count')).toHaveText('01');
  await page.getByRole('button', { name: 'SEND AGAIN', exact: true }).click();
  await expect(page.locator('#attempt-count')).toHaveText('02');
  await expect(page.locator('#aftercare-kicker')).toHaveText('ATTEMPT 02 / EXPOSURE LIMIT');
  await page.getByRole('button', { name: 'SEND AGAIN', exact: true }).click();
  await expect(page.locator('#attempt-count')).toHaveText('03');
  await expect(page.locator('#aftercare-title')).toHaveText('UNFINISHED REFRESHMENT RETURNED.');
});
