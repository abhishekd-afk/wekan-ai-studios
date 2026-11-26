// End-to-end journeys in a real browser against the dev server.
// BASE_URL=http://127.0.0.1:5173/ SCREENSHOT_DIR=review/after node tests/browser.mjs
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const SHOTS = process.env.SCREENSHOT_DIR ? resolve(process.env.SCREENSHOT_DIR) : null;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome') });
const results = []; let page, errors;

const primary = () => page.locator('.actionbar .btn-primary');
const heading = () => page.locator('.step h1, .celebrate h1').first();
const step = () => page.evaluate(() => location.hash.split('/').slice(-2).join('/'));
async function onePrimary() {
  const n = await page.locator('.btn-primary:visible').count();
  assert.ok(n <= 1, `${await step()} has ${n} primary buttons`);
}
async function next(expectStep) {
  await onePrimary(); await primary().click();
  if (expectStep) await page.waitForFunction(s => location.hash.endsWith(s), expectStep);
}
async function shot(name) { if (!SHOTS) return; await page.waitForTimeout(450); await page.screenshot({ path: join(SHOTS, name + '.png') }); }
async function journey(name, fn, viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce' }); page = await ctx.newPage(); page.setDefaultTimeout(9000); errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  try { await page.goto(BASE + '#/'); await fn(); assert.deepEqual(errors, [], 'page errors: ' + errors.join('; ')); results.push(['PASS', name]); }
  catch (e) { results.push(['FAIL', name, e.message.split('\n').slice(0, 3).join(' | ')]); if (SHOTS) await page.screenshot({ path: join(SHOTS, 'failure-' + name.replace(/\W+/g, '-') + '.png') }).catch(() => {}); }
  await ctx.close();
}
const go = (path) => page.goto(BASE + '#/' + path);
const click = (name) => page.getByRole('button', { name, exact: false }).first().click();

await journey('Launcher lists the demo scenarios', async () => {
  await page.getByText('Demo scenarios').waitFor(); assert.ok(await page.locator('.scenario').count() >= 7); await shot('01-launcher');
});

await journey('Overview: greeting, one next step, pipeline', async () => {
  await go('agency/overview'); await page.locator('.hello').waitFor(); await onePrimary(); await shot('02-overview');
  await page.locator('.nextup .btn-primary').click(); await page.waitForFunction(() => location.hash.includes('/o/'));
});

await journey('Account menu (Jordan Lee) opens and signs out; sign back in', async () => {
  await go('agency/overview'); await page.locator('.account-btn').click();
  await page.getByRole('menuitem', { name: /Sign out/ }).click(); await page.waitForFunction(() => location.hash.includes('signin'));
  await click('Fill demo data'); await page.getByRole('button', { name: /^Sign in|Continue/ }).first().click();
  await page.waitForFunction(() => !location.hash.includes('signin'));
});

await journey('Adding clients: distinct demo profiles, no forced opportunity, duplicates blocked', async () => {
  await go('empty/clients'); await click('Add client'); await click('Fill demo data');
  const first = await page.getByLabel('Company name').inputValue();
  await page.locator('.modal-foot').getByRole('button', { name: 'Add client' }).click();
  await page.locator('.nextup').waitFor(); await shot('03-new-client-hub'); await onePrimary();
  await go('empty/clients'); await click('Add client'); await click('Fill demo data');
  const second = await page.getByLabel('Company name').inputValue();
  assert.notEqual(first, second, 'second demo client must be different');
  await page.getByLabel('Company name').fill(first); await page.getByText(/already a client/).waitFor();
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('agency-kit-v4:empty')));
  assert.equal(s.proposals.length, 0);
});

await journey('Full journey: discovery → solution → scope → agreement → build → launch → live', async () => {
  await go('agency/clients/c_lumen'); await click('Start discovery');
  await page.waitForFunction(() => location.hash.endsWith('discovery/business')); await shot('04-discovery-business');
  await next('discovery/systems'); await next('discovery/problems'); await shot('05-discovery-problems');
  await next('discovery/opportunities'); await shot('06-opportunities');
  await page.reload(); await heading().waitFor(); assert.equal(await step(), 'discovery/opportunities', 'refresh keeps the step');
  await next('discovery/validate'); await page.locator('.ans button').first().click(); await next('discovery/review'); await shot('07-discovery-review');
  await next('discovery/done'); await page.getByText('Discovery complete!').waitFor(); await shot('08-discovery-complete');
  await page.locator('.celebrate .btn-primary').click(); await page.waitForFunction(() => location.hash.endsWith('solution/recommendation')); await shot('09-recommendation');
  await next('solution/template'); await shot('10-template'); await next('solution/preview'); await shot('11-preview');
  await next('solution/value'); await shot('12-value'); await next('solution/presentation'); await shot('13-presentation');
  await click('Present'); await page.locator('.presenting').waitFor(); await page.keyboard.press('ArrowRight'); await shot('14-present-mode'); await page.keyboard.press('Escape');
  await click('Edit slide'); await page.getByLabel(/Slide title/).fill('Never miss a booking again'); await page.keyboard.press('Tab'); await click('Done editing');
  await next('solution/economics'); await shot('15-economics'); await next('solution/pricing'); await shot('16-pricing');
  await next('solution/review'); await shot('17-solution-review'); await next('solution/done');
  await page.locator('.celebrate .btn-primary').click();
  for (const s of ['scope/integrations', 'scope/architecture', 'scope/data', 'scope/delivery', 'scope/review']) { if (s === 'scope/architecture') await shot('18-integrations'); if (s === 'scope/data') await shot('19-architecture'); await next(s); }
  await page.locator('.optcard', { hasText: 'myself' }).click();
  for (const box of await page.locator('.hero-card input[type=checkbox]').all()) await box.check();
  await page.getByRole('button', { name: 'Feasible', exact: true }).click(); await click('Save outcome'); await shot('20-feasibility');
  await next('scope/done'); await page.locator('.celebrate .btn-primary').click();
  await page.waitForFunction(() => location.hash.endsWith('agreement/share')); await shot('21-share');
  await next('agreement/feedback'); await shot('22-feedback'); await page.locator('.optcard', { hasText: 'let’s do it' }).click(); await next('agreement/prepare');
  await next(); await page.getByText(/Agreement v1 is ready/).waitFor(); await shot('23-agreement'); await next('agreement/approval');
  await shot('24-awaiting-signature'); await next('agreement/done'); await page.getByText('Deal won!').waitFor(); await shot('25-deal-won');
  await page.locator('.celebrate .btn-primary').click(); await page.waitForFunction(() => location.hash.endsWith('build/setup'));
  await click('Fill demo data'); await click('From the'); while (await page.getByRole('button', { name: 'Record access' }).count()) { await page.getByRole('button', { name: 'Record access' }).first().click(); await page.waitForTimeout(150); }
  await shot('26-build-setup'); await next('build/tasks'); await click('Mark all done'); await next('build/done');
  await page.locator('.celebrate .btn-primary').click(); await page.waitForFunction(() => location.hash.endsWith('launch/test'));
  await page.getByRole('switch', { name: /next test run fail/ }).click(); await next(); await page.getByText('Some tests need fixing').waitFor(); await shot('27-test-failed');
  await next(); await page.getByRole('heading', { name: 'All tests passed' }).waitFor(); await next('launch/signoff');
  await click('Fill demo data'); await next('launch/deploy');
  await page.locator('.item input[type=checkbox]').check(); await page.getByRole('switch', { name: /next deployment fail/ }).click();
  await next(); await page.getByRole('button', { name: /Retry deployment/ }).waitFor({ timeout: 12000 }); await shot('28-deploy-failed');
  await next(); await page.getByRole('button', { name: /Check it works/ }).waitFor({ timeout: 12000 }); await next(); await page.getByRole('button', { name: /Go live/ }).waitFor();
  await next('launch/done'); await page.getByText('You’re live!').waitFor(); await shot('29-live');
  await page.locator('.celebrate .btn-primary').click(); await page.waitForFunction(() => location.hash.endsWith('maintain/health'));
  assert.equal(await page.locator('.jdot.done, .jdot.skipped').count(), 6, 'six stages complete in the sidebar');
});

await journey('Changing scope after confirming reopens pricing (needs attention)', async () => {
  await go('approved/clients/c_bloom'); await page.locator('.nextup').waitFor();
  const pid = await page.evaluate(() => JSON.parse(localStorage.getItem('agency-kit-v4:approved')).proposals.find(p => p.clientId === 'c_bloom' && p.status === 'won').id);
  await go(`approved/clients/c_bloom/o/${pid}/scope/functionality`);
  await page.getByRole('button', { name: 'Include' }).first().click();
  await page.getByText('This changes your pricing').waitFor(); await shot('30-scope-change-reopens-pricing');
  assert.ok(await page.locator('.jstate.attention').count() >= 1, 'sidebar flags a stage that needs attention');
});

await journey('Client asks for changes → guidance, stage needs attention', async () => {
  await go('agency/clients/c_bloom'); await page.locator('.nextup .btn-primary').click(); await page.waitForFunction(() => location.hash.endsWith('agreement/feedback'));
  await page.locator('.optcard', { hasText: 'Wants changes' }).click(); await page.getByRole('button', { name: 'Too expensive' }).click(); await next('agreement/changes');
  await shot('31-changes-requested'); await onePrimary();
  await page.locator('.jstate.attention').first().waitFor();
});

await journey('Help: context-aware questions, suggested change needs confirmation, consultation request', async () => {
  await go('agency/clients/c_bloom/o/p_bloom/solution/pricing'); await page.locator('.helpbtn').click();
  await click('Ask a quick question'); await click('Is my margin healthy?'); await page.locator('.msg.ai').waitFor(); await shot('32-assistant');
  await page.locator('.sheet .icon-btn').click();
  await page.locator('.helpbtn').click(); await click('Talk to a developer'); await page.getByLabel('Your request').fill('Is the Shopify catalogue sync reliable for 400 products?');
  await click('Request consultation');
  await page.getByText('Waiting for a reply').waitFor(); await click('Simulate reply'); await page.getByText(/Feasible/).first().waitFor();
});

await journey('Live client: resolve the issue, then explore a justified expansion without touching the live solution', async () => {
  await go('live/clients/c_harbor'); await page.locator('.nextup .btn-primary').click(); await page.waitForFunction(() => location.hash.endsWith('maintain/issues'));
  await shot('33-maintenance'); await click('Fill demo data'); await next(); await next(); await next();
  await page.getByText('No open issues').waitFor();
  await page.locator('.jsteps a', { hasText: 'Feedback & growth' }).click(); await page.getByText('Grow the account').waitFor(); await shot('34-grow');
  await next(); await page.waitForFunction(() => location.hash.endsWith('discovery/business'));
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('agency-kit-v4:live')));
  assert.ok(s.projects.some(p => p.stage === 'live'), 'live solution preserved');
  assert.equal(s.proposals.filter(p => p.clientId === 'c_harbor').length, 2, 'expansion is a separate opportunity');
});

await journey('Templates: four types, ecosystem filter, use for a client', async () => {
  await go('agency/templates'); await page.getByRole('heading', { name: 'AI Assistants' }).waitFor(); await shot('35-templates');
  assert.equal(await page.getByRole('tab').count(), 5, 'All + four solution types');
  await page.getByLabel('Works with').selectOption('Shopify'); assert.ok(await page.locator('.tpl').count() >= 3);
  await page.locator('.tpl').first().click(); await click('Use for a client'); await page.getByLabel('Client', { exact: true }).selectOption('c_lumen');
  await page.locator('.modal-foot').getByRole('button', { name: /Create/ }).click(); await page.waitForFunction(() => location.hash.includes('/solution/'));
});

await journey('Mobile: no horizontal scroll on key screens', async () => {
  for (const p of ['agency/overview', 'agency/clients/c_bloom', 'agency/clients/c_bloom/o/p_bloom/solution/pricing', 'agency/templates']) {
    await go(p); await page.waitForTimeout(400);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${p} overflows`);
  }
  await go('agency/clients/c_bloom/o/p_bloom/solution/pricing'); await shot('36-mobile-pricing');
}, { width: 390, height: 844 });

await journey('Client view never shows agency economics', async () => {
  await go('agency/present/p_bloom'); await page.locator('.deck-stage').first().waitFor(); await shot('37-client-view');
  const text = await page.locator('.present-slides').innerText();
  assert.ok(!/profit|margin|\$1,500|62\.5|hourly/i.test(text), 'client view leaks agency economics');
});

await browser.close();
for (const r of results) console.log(r.join(' · '));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} journeys passed`);
process.exit(failed ? 1 : 0);
