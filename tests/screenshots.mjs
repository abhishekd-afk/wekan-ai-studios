import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const out = process.env.SCREENSHOT_DIR || 'review/v11/after';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome') });
const width = Number(process.env.WIDTH || 1440);
const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
const p = await context.newPage();
p.setDefaultTimeout(8000);
const errors = [];
p.on('pageerror', e => errors.push(e.message));
const btn = name => p.getByRole('button', { name }).first();
const shot = async (name, full = false) => { await p.waitForTimeout(450); await p.screenshot({ path: join(out, name + '.png'), fullPage: full }); console.log('shot', name); };
const step = async (name, fn) => { try { await fn(); } catch (e) { console.error('STEP FAILED', name, e.message.split('\n')[0]); } };

await p.goto(base);
await p.evaluate(() => localStorage.clear());
await p.goto(base);
await step('entry', async () => { await p.getByRole('heading', { name: /Start selling AI/ }).waitFor(); await shot('01-entry'); });
await step('fill', async () => { await btn('Fill demo data').click(); await shot('02-entry-filled'); });
await step('find', async () => { await btn('Find opportunities').click(); await p.getByRole('heading', { name: /We’ve analyzed/ }).waitFor(); await shot('03-found'); });
await step('q1', async () => { await btn('Continue').click(); await p.locator('.q-card').waitFor(); await shot('04-question-1'); });
for (let i = 0; i < 3; i++) {
  await step('answer ' + i, async () => {
    if (!(await p.locator('.q-card').count())) return;
    await btn('Fill demo data').click();
    if (i === 0) await shot('05-question-selected');
    await btn('Continue').click();
    await p.waitForTimeout(250);
    if (await p.locator('.q-card').count()) await shot('06-question-' + (i + 2));
  });
}
await step('extra', async () => { await p.getByRole('heading', { name: /Anything else/ }).waitFor(); await btn('Fill demo data').click(); await shot('07-extra'); await btn('See opportunities').click(); });
await step('opps', async () => { await p.locator('.opp-cards').waitFor(); await p.evaluate(() => window.scrollTo(0, 0)); await shot('08-opportunities'); });
await step('problem', async () => { await p.locator('#sec-problem').scrollIntoViewIfNeeded(); await p.evaluate(() => document.getElementById('sec-problem').scrollIntoView()); await shot('09-problem'); await btn('Yes, sounds right').click(); });
await step('how', async () => { await p.evaluate(() => document.getElementById('sec-how').scrollIntoView()); await p.waitForTimeout(1300); await shot('10-business-view'); await p.getByRole('radio', { name: 'Technical view' }).first().click(); await p.waitForTimeout(800); await shot('11-technical-view'); await p.locator('.flow-row:not(:disabled)').nth(1).click(); await shot('12-technical-inspect'); });
await step('understand', async () => { await p.evaluate(() => document.getElementById('sec-understand').scrollIntoView()); await p.locator('.qa-item > summary').nth(0).click(); await p.locator('.qa-item > summary').nth(6).click(); await p.locator('.qa-item').nth(6).locator('.more summary').click(); await shot('13-understand'); });
await step('ask', async () => { await p.evaluate(() => document.getElementById('sec-ask').scrollIntoView()); await p.locator('.suggestions .chip').first().click(); await p.getByRole('button', { name: 'Preview impact' }).first().click(); await p.locator('.proposal.open').scrollIntoViewIfNeeded(); await shot('14-ask-preview'); await btn('Apply change').click(); await shot('15-ask-applied'); });
await step('try', async () => {
  await p.evaluate(() => document.getElementById('sec-try').scrollIntoView());
  await shot('16-showdown');
  await p.locator('#sec-try .chips button').first().click();
  await p.waitForTimeout(1600);
  await p.getByRole('switch', { name: /behind the scenes/ }).click();
  await p.locator('#sec-try .chips button').first().click().catch(() => {});
  await p.waitForTimeout(1600);
  await p.evaluate(() => document.querySelector('#sec-try .demo').scrollIntoView());
  await shot('17-demo-canvas');
});
await step('econ', async () => { await btn('Explore the economics').click(); await p.getByRole('heading', { name: /numbers for/ }).waitFor(); await shot('18-economics'); await p.locator('.advanced > summary').click(); await shot('19-economics-advanced', true); });
await step('save', async () => { await btn('Review what you’ve built').click(); await p.getByRole('heading', { name: /discovered|put together/ }).waitFor(); await p.waitForTimeout(900); await shot('20-review', true); });
await step('google', async () => { await btn('Ship it to your client').click(); await shot('21-google'); await p.locator('.g-account').first().click(); await shot('22-details'); await btn('Create my workspace').click(); await p.waitForTimeout(500); await shot('23-workspace', false); });
await step('billing', async () => {
  await p.goto(base + '#/demo/billing'); await p.reload(); await p.getByRole('heading', { name: 'Billing' }).waitFor(); await shot('24-billing');
  await p.locator('.profit-rows a').first().click(); await p.waitForTimeout(300); await shot('25-client-billing', true);
});
await step('demo client', async () => { await p.goto(base + '#/demo/clients'); await p.locator('.client-rows a').nth(4).click(); await p.waitForTimeout(500); await shot('26-client-detail'); });
await step('mobile', async () => {
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mp = await m.newPage();
  await mp.goto(base); await mp.evaluate(() => localStorage.clear()); await mp.goto(base);
  await mp.waitForTimeout(500); await mp.screenshot({ path: join(out, '27-mobile-entry.png') });
  await mp.getByRole('button', { name: 'Fill demo data' }).click(); await mp.getByRole('button', { name: 'Find opportunities' }).click();
  await mp.getByRole('button', { name: 'Continue' }).first().click(); await mp.waitForTimeout(400); await mp.screenshot({ path: join(out, '28-mobile-question.png') });
  console.log('overflow', await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  for (let i = 0; i < 3 && await mp.locator('.q-card').count(); i++) { await mp.getByRole('button', { name: 'Fill demo data' }).first().click(); await mp.getByRole('button', { name: 'Continue' }).first().click(); await mp.waitForTimeout(250); }
  await mp.getByRole('button', { name: 'Skip' }).click(); await mp.locator('.opp-cards').waitFor(); await mp.waitForTimeout(400);
  await mp.screenshot({ path: join(out, '29-mobile-opportunities.png') });
  await mp.evaluate(() => document.getElementById('sec-how').scrollIntoView()); await mp.waitForTimeout(1500); await mp.screenshot({ path: join(out, '30-mobile-journey.png') });
  await mp.getByRole('radio', { name: 'Technical view' }).first().click(); await mp.waitForTimeout(600); await mp.screenshot({ path: join(out, '31-mobile-technical.png') });
  console.log('overflow opp', await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await m.close();
});
await step('shopify persona', async () => {
  await p.goto(base); await p.evaluate(() => localStorage.clear()); await p.goto(base);
  await btn('Fill demo data').click(); await btn('Fill demo data').click(); await btn('Find opportunities').click();
  await p.getByRole('heading', { name: /We’ve analyzed/ }).waitFor(); await shot('32-shopify-analyzed');
  await btn('Continue').click();
  for (let i = 0; i < 3 && await p.locator('.q-card').count(); i++) { await btn('Fill demo data').click(); await btn('Continue').click(); await p.waitForTimeout(250); }
  await btn('Skip').click(); await p.locator('.opp-cards').waitFor(); await p.evaluate(() => window.scrollTo(0, 0)); await shot('33-shopify-opportunities');
  await p.evaluate(() => document.getElementById('sec-how').scrollIntoView()); await p.waitForTimeout(1500); await shot('34-shopify-journey');
  await p.getByRole('radio', { name: 'Technical view' }).first().click(); await p.waitForTimeout(600); await shot('35-shopify-technical');
});
await step('workspace solution', async () => { await p.goto(base + '#/demo/solutions'); await p.locator('main a[href*="solutions/"]').first().click(); await p.waitForTimeout(800); await shot('36-workspace-solution', true); });
console.log('errors', errors);
await browser.close();
