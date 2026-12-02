import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const out = process.env.SCREENSHOT_DIR || 'review/v9/screens';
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
await step('find', async () => { await btn('Find opportunities').click(); await p.getByRole('heading', { name: /Here’s what we found/ }).waitFor(); await shot('03-found'); });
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
await step('how', async () => { await p.evaluate(() => document.getElementById('sec-how').scrollIntoView()); await shot('10-diagram'); await p.locator('.d-node').nth(5).click(); await shot('11-diagram-inspect'); await p.getByRole('radio', { name: 'Technical view' }).first().click(); await shot('12-diagram-technical'); });
await step('understand', async () => { await p.evaluate(() => document.getElementById('sec-understand').scrollIntoView()); await p.locator('.qa-item summary').nth(2).click(); await p.locator('.qa-item summary').nth(5).click(); await shot('14-understand'); });
await step('ask', async () => { await p.evaluate(() => document.getElementById('sec-ask').scrollIntoView()); await p.locator('.suggestions .chip').first().click(); await p.locator('.suggestions .chip').nth(2).click(); await shot('15-ask'); });
await step('try', async () => {
  await btn(/^Try /).click(); await p.locator('.imm-hello').waitFor(); await shot('13a-demo-hello');
  await p.locator('.imm-starters button').first().click(); await p.waitForTimeout(1200);
  await p.locator('.try-stage .chips button').first().click().catch(() => {}); await p.waitForTimeout(1200);
  await p.locator('.try-stage .chips button').first().click().catch(() => {}); await p.waitForTimeout(1200);
  await shot('13b-demo-conversation');
  await btn('Technical details').click(); await shot('13c-demo-technical');
});
await step('econ', async () => { await btn('Explore the economics').click(); await p.getByRole('heading', { name: /economics of/ }).waitFor(); await shot('16-economics'); await p.locator('summary').filter({ hasText: 'Advanced economics' }).click(); await p.locator('.advanced .module-head').nth(1).click(); await shot('17-economics-open', true); });
await step('save', async () => { await btn(/Save .* opportunity/).click(); await p.getByRole('heading', { name: /discovered|put together/ }).waitFor(); await p.waitForTimeout(900); await shot('18-save'); });
await step('google', async () => { await btn('Continue with Google').click(); await shot('19-google'); await p.locator('.g-account').first().click(); await shot('20-details'); await btn('Create my workspace').click(); await p.waitForTimeout(500); await shot('21-workspace', false); });
await step('billing', async () => {
  await p.goto(base + '#/demo/billing'); await p.reload(); await p.getByRole('heading', { name: 'Billing' }).waitFor(); await shot('22-billing');
  await p.locator('.profit-rows a').first().click(); await p.waitForTimeout(300); await shot('23-client-billing', true);
});
await step('demo client', async () => { await p.goto(base + '#/demo/clients'); await p.locator('.client-rows a').nth(4).click(); await p.waitForTimeout(500); await shot('24-client-detail'); });
await step('delivery', async () => {
  await p.goto(base + '#/demo'); await p.evaluate(() => localStorage.removeItem('agency-kit-v8:demo')); await p.reload();
  await p.getByRole('heading', { name: 'What’s next' }).waitFor(); await shot('30-home');
  await p.goto(base + '#/demo/clients'); await shot('31-clients');
  await p.goto(base + '#/demo/templates'); await shot('32-templates');
  await p.locator('.video-play').nth(1).click(); await p.waitForTimeout(5000); await shot('33-template-walkthrough');
  await p.keyboard.press('Escape');
  const sol = base + '#/demo/solutions/lark-onboarding/';
  await p.goto(sol + 'earnings'); await shot('34-economics');
  await p.goto(sol + 'build'); await shot('35-build');
  for (const [tab, n] of [['Integrations', '36'], ['Tools & resources', '37'], ['Get help', '38']]) { await p.getByRole('tab', { name: tab }).click(); await shot(n + '-build-' + tab.split(' ')[0].toLowerCase()); }
  await p.goto(sol + 'test'); await shot('39-test');
  await p.locator('.case', { hasText: 'Complete customer journey' }).click(); await p.getByText('Execution details').click(); await shot('40-test-detail', true);
  await p.getByRole('tab', { name: 'Simulation chat' }).click(); await p.locator('.chips button').first().click(); await p.waitForTimeout(900); await shot('41-test-chat');
  await p.goto(sol + 'preview'); await shot('42-preview');
  await btn('Deploy solution').click(); await shot('43-deploy');
  await btn('Deploy to Production').click(); await p.getByText(/is live on Production/).waitFor(); await shot('44-deployed');
  await btn('Verify deployment').click(); await shot('45-verify');
  await btn('Run verification').click(); await shot('46-verified');
  await btn('Start monitoring').click(); await shot('47-maintain');
  await p.goto(base + '#/demo/solutions/fernwood-shopify/maintain'); await shot('48-maintain-fernwood', true);
});
await step('mobile', async () => {
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mp = await m.newPage();
  await mp.goto(base); await mp.evaluate(() => localStorage.clear()); await mp.goto(base);
  await mp.waitForTimeout(500); await mp.screenshot({ path: join(out, '25-mobile-entry.png') });
  await mp.getByRole('button', { name: 'Fill demo data' }).click(); await mp.getByRole('button', { name: 'Find opportunities' }).click();
  await mp.getByRole('button', { name: 'Continue' }).first().click(); await mp.waitForTimeout(400); await mp.screenshot({ path: join(out, '26-mobile-question.png') });
  console.log('overflow', await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await m.close();
});
console.log('errors', errors);
await browser.close();
