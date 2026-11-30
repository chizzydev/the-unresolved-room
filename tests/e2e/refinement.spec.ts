import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [1440, 390, 360]) {
  test(`real lifecycle, persistent shelf and disposal discovery at ${width}`, async ({ page }) => {
    await page.setViewportSize({width,height:900});
    expect((await page.goto(`/refinement-${width}/missing`))?.status()).toBe(404);
    const id = await page.locator('#request-id').innerText();
    await page.getByRole('button',{name:'DISCARD',exact:true}).click();
    await expect(page.getByText('DISPOSAL DENIED.',{exact:true})).toBeVisible();
    await expect(page.locator('#attempt-count')).toHaveText('01');
    await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
    await expect(page.locator('#attempt-count')).toHaveText('02');
    await expect(page.locator('#aftercare-title')).toHaveText('REFRESHMENT AUTHORIZED.');
    await page.waitForTimeout(4500);
    await expect(page.locator('#aftercare-protocol')).toBeVisible();
    const send=await page.locator('#send-again').boundingBox();
    const shelf=await page.locator('#aftercare-protocol').boundingBox();
    expect(shelf!.y).toBeGreaterThan(send!.y+send!.height);
    await page.getByRole('button',{name:'File refreshment',exact:true}).click();
    await expect(page.getByRole('button',{name:'Inspect refreshment',exact:true})).toBeFocused();
    await page.getByRole('button',{name:'Inspect refreshment',exact:true}).press('Enter');
    await expect(page.getByRole('button',{name:'File refreshment',exact:true})).toBeFocused();
    await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
    await expect(page.locator('#attempt-count')).toHaveText('03');
    await expect(page.locator('#request-id')).toHaveText(id);
    await expect(page.locator('#aftercare-title')).toHaveText('UNFINISHED REFRESHMENT RETURNED.');
    await expect(page.locator('.aftercare-return-tag')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const axe=await new AxeBuilder({page}).analyze();
    expect(axe.violations.filter(v=>v.impact==='serious'||v.impact==='critical')).toEqual([]);
    await page.getByLabel('HOME /').check();
    await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
    await expect(page.getByRole('heading',{name:'REQUEST DELIVERED',exact:true})).toBeVisible();
  });
}
test('fresh-tab Back has a valid destination',async({page})=>{
  await page.goto('/fresh-back-refinement');
  await page.getByRole('button',{name:'Back',exact:true}).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByRole('heading',{name:'Home.',exact:true})).toBeVisible();
});
test('reduced motion retains readable aftercare without animation',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/reduced-refinement');
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.locator('#aftercare-title')).toHaveText('REFRESHMENT AUTHORIZED.');
  await expect(page.locator('html')).toHaveAttribute('data-motion','reduced');
  expect(await page.locator('.aftercare-cup').evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
  const audit=await new AxeBuilder({page}).analyze();
  expect(audit.violations.filter(v=>v.impact==='serious'||v.impact==='critical')).toEqual([]);
});
