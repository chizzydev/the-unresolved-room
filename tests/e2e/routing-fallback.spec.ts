import {test,expect} from '@playwright/test';

for (const reduced of [false,true]) {
  test(`routing input works with optional motion unavailable, reduced=${reduced}`,async({page})=>{
    if(reduced) await page.emulateMedia({reducedMotion:'reduce'});
    await page.route('**/assets/motion-system-*.js',route=>route.abort());
    await page.goto(`/routing-fallback-${reduced}`);
    if(!reduced) await expect(page.locator('html')).toHaveAttribute('data-motion-ready','fallback');
    const carriage=page.locator('#destination-carriage');
    await page.getByLabel('HOME /').check();
    expect(await carriage.evaluate(e=>new DOMMatrixReadOnly(getComputedStyle(e).transform).m41)).toBeGreaterThan(20);
    await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
    await expect(page.getByRole('heading',{name:'REQUEST DELIVERED',exact:true})).toBeVisible();
  });
}

test('returning through browser history leaves the 404 operable',async({page})=>{
  await page.goto('/history-after-delivery');
  await page.getByLabel('HOME /').check();
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.getByRole('heading',{name:'REQUEST DELIVERED',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page.locator('#request-object')).toHaveAttribute('data-navigation-state','idle');
  await expect(page.getByRole('button',{name:'SEND AGAIN',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'DISCARD',exact:true}).click();
  await expect(page.locator('.retention-seal')).toBeVisible();
});
