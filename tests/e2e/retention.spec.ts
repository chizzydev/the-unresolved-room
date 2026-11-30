import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('disposal leaves a lasting refusal without inventing an HTTP attempt', async ({page}) => {
  const responses: number[] = [];
  page.on('response', r => { if (r.request().isNavigationRequest()) responses.push(r.status()); });
  expect((await page.goto('/retention/real-missing-request'))?.status()).toBe(404);
  const id = await page.locator('#request-id').innerText();
  const release = page.getByRole('button', {name:'DISCARD', exact:true});
  await release.press('Enter');
  await expect(page.locator('#retention-serial')).toHaveText('DISPOSAL REQUEST 01 / REFUSED');
  await release.press('Space');
  await expect(page.locator('#retention-serial')).toHaveText('DISPOSAL REQUEST 02 / REFUSED');
  expect(responses).toEqual([404]);
  await expect(page.locator('#attempt-count')).toHaveText('01');
  await page.reload();
  await expect(page.locator('#retention-serial')).toHaveText('DISPOSAL REQUEST 02 / REFUSED');
  await expect(page.locator('#request-id')).toHaveText(id);
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.locator('#attempt-count')).toHaveText('02');
  await expect(page.locator('#retention-serial')).toHaveText('DISPOSAL REQUEST 02 / REFUSED');
  await expect(page.locator('#aftercare-title')).toHaveText('REFRESHMENT AUTHORIZED.');
  await page.getByLabel('HOME /').check();
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.locator('#resolution-request-id')).toHaveText(id);
});

for (const width of [1440,390,360]) {
  test(`pulling the release meets resistance and settles inside the bay at ${width}`, async ({page}) => {
    await page.setViewportSize({width,height:844});
    await page.goto(`/retention-pull-${width}`);
    await expect(page.locator('html')).toHaveAttribute('data-motion-ready','true');
    const release=page.getByRole('button',{name:'DISCARD',exact:true});
    const box=(await release.boundingBox())!;
    const drawer=page.locator('#retention-drawer');
    const before=(await drawer.boundingBox())!;
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width/2+90,box.y+box.height/2,{steps:8});
    const pulled=(await drawer.boundingBox())!;
    expect(pulled.x).toBeGreaterThan(before.x+15);
    await page.mouse.up();
    await expect(page.locator('#retention-serial')).toHaveText('DISPOSAL REQUEST 01 / REFUSED');
    await expect.poll(async()=>Math.abs((await drawer.boundingBox())!.x-before.x)).toBeLessThan(1);
    expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true);
    await expect(page.locator('#attempt-count')).toHaveText('01');
    await expect(page.getByRole('group', {name:'Unresolved request cradle', exact:true})).toBeVisible();
    const result=await new AxeBuilder({page}).analyze();
    expect(result.incomplete.filter(v=>v.id==='aria-prohibited-attr')).toEqual([]);
    expect(result.violations.filter(v=>v.impact==='serious'||v.impact==='critical')).toEqual([]);
  });
}

test('reduced motion preserves refusal and skips physical travel', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/retention-reduced');
  await page.getByRole('button',{name:'DISCARD',exact:true}).click();
  await expect(page.locator('#retention-serial')).toHaveText('DISPOSAL REQUEST 01 / REFUSED');
  expect(await page.locator('#retention-drawer').evaluate(e=>e.getAnimations().length)).toBe(0);
});

test('recovery interrupts the spring and uses real navigation', async({page})=>{
  await page.goto('/retention-interrupt');
  await page.getByRole('button',{name:'DISCARD',exact:true}).click();
  await page.getByLabel('HOME /').check();
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.getByRole('heading',{name:'REQUEST DELIVERED',exact:true})).toBeVisible();
});
