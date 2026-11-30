import {test, expect} from '@playwright/test';

test('taking the cup persists, real failure returns it, and Home releases personal effects',async({page})=>{
  await page.goto('/refreshment-choice');
  const id=await page.locator('#request-id').innerText();
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.locator('#attempt-count')).toHaveText('02');
  await page.getByRole('button',{name:'Take cup',exact:true}).click();
  await expect(page.locator('#aftercare-state')).toHaveText('CUP TAKEN. REQUEST STILL HERE.');
  await expect(page.locator('.aftercare-cup')).toBeHidden();
  await page.reload();
  await expect(page.getByRole('button',{name:'Return cup',exact:true})).toBeVisible();
  await expect(page.locator('#attempt-count')).toHaveText('02');
  await page.getByRole('button',{name:'Return cup',exact:true}).click();
  await expect(page.locator('.aftercare-cup')).toBeVisible();
  await page.getByRole('button',{name:'Take cup',exact:true}).click();
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.locator('#attempt-count')).toHaveText('03');
  await expect(page.locator('#request-id')).toHaveText(id);
  await expect(page.locator('#aftercare-title')).toHaveText('UNFINISHED REFRESHMENT RETURNED.');
  await expect(page.getByRole('button',{name:'Take cup',exact:true})).toBeVisible();
  await expect(page.locator('.aftercare-return-tag')).toBeVisible();
  await page.getByRole('button',{name:'Take cup',exact:true}).click();
  await page.getByLabel('HOME /').check();
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.locator('#resolution-request-id')).toHaveText(id);
  await expect(page.locator('#delivery-effects')).toBeVisible();
  await page.reload();
  await expect(page.locator('#delivery-effects')).toBeHidden();
});

test('Home never fabricates an untaken cup',async({page})=>{
  await page.goto('/refreshment-not-taken');
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.locator('#attempt-count')).toHaveText('02');
  await page.getByLabel('HOME /').check();
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.getByRole('heading',{name:'REQUEST DELIVERED',exact:true})).toBeVisible();
  await expect(page.locator('#delivery-effects')).toBeHidden();
});
