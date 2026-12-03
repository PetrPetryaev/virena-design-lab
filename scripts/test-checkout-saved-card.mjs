import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({channel:'chrome'});
try {
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto((process.env.VIRENA_QA_URL||'http://127.0.0.1:5187/')+'?tab=store&page=checkout&commerceScenario=payment-saved-card&checkoutStage=payment');
  const payment=page.locator('[data-checkout-stage="payment"]');
  const radios=payment.getByRole('radio');
  await radios.first().waitFor();
  assert.deepEqual(await radios.evaluateAll(nodes=>nodes.map(node=>node.value)),['saved-card','external','balance']);
  assert.equal(await radios.locator(':checked').count(),0);
  await radios.nth(1).check();
  assert.ok(await radios.nth(1).isChecked());
  await radios.first().check();
  assert.ok(await radios.first().isChecked());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.VIRENA_QA_SCREENSHOTS)await payment.screenshot({path:`${process.env.VIRENA_QA_SCREENSHOTS}/saved-card-${width}.png`,animations:'disabled'});
  await page.close();
 }
 console.log('PASS saved-card order and selection at 1440/390');
} finally { await browser.close(); }
