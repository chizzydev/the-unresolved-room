import {test,expect} from '@playwright/test';

test('six failed addresses remain restorable with identity and attempts intact',async({page})=>{
  const ids: string[]=[];
  for(let i=0;i<6;i++){
    expect((await page.goto(`/never-discard-${i}`))?.status()).toBe(404);
    ids.push(await page.locator('#request-id').innerText());
  }
  await expect(page.locator('.history-slot')).toHaveCount(3);
  await page.getByRole('button',{name:'2 older requests · show more',exact:true}).click();
  await expect(page.locator('.history-slot')).toHaveCount(5);
  await expect(page.getByRole('button',{name:/older requests/})).toBeHidden();
  await page.locator('a.history-target[href="/never-discard-0"]').click();
  await expect(page.locator('#request-id')).toHaveText(ids[0]);
  await expect(page.locator('#attempt-count')).toHaveText('01');
  await page.getByLabel('HOME /').check();
  await page.getByRole('button',{name:'SEND AGAIN',exact:true}).click();
  await expect(page.locator('#resolution-request-id')).toHaveText(ids[0]);
  const remaining=await page.evaluate(()=>JSON.parse(localStorage.getItem('unresolved-room:v1:requests')!).unresolved.length);
  expect(remaining).toBe(5);
});
