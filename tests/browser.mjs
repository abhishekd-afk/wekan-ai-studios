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
const KEY = s => `agency-kit-v6:${s}`;

const primary = () => page.locator('.actionbar .btn-primary');
const where = () => page.evaluate(() => location.hash.split('/o/')[1]?.split('/').slice(1).join('/') ?? location.hash);
async function onePrimary() { const n = await page.locator('.btn-primary:visible').count(); assert.ok(n <= 1, `${await where()} has ${n} primary buttons`); }
async function next(expect) { await onePrimary(); await primary().click(); if (expect) await page.waitForFunction(s => location.hash.includes(s), expect); }
const fill = () => page.getByRole('button', { name: 'Fill demo data' }).first().click();
const click = name => page.getByRole('button', { name, exact: false }).first().click();
const celebrate = () => page.locator('.celebrate .btn-primary').click();
async function shot(name) { if (!SHOTS) return; await page.waitForTimeout(400); await page.screenshot({ path: join(SHOTS, name + '.png') }); }
async function journey(name, fn, viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce' }); page = await ctx.newPage(); page.setDefaultTimeout(9000); errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  try { await page.goto(BASE + '#/'); await fn(); assert.deepEqual(errors, [], 'page errors: ' + errors.join('; ')); results.push(['PASS', name]); }
  catch (e) { results.push(['FAIL', name, e.message.split('\n').slice(0, 3).join(' | ')]); if (SHOTS) await page.screenshot({ path: join(SHOTS, 'failure-' + name.replace(/\W+/g, '-').slice(0, 60) + '.png') }).catch(() => {}); }
  await ctx.close();
}
const go = path => page.goto(BASE + '#/' + path);

await journey('Launcher: storyline entry points', async () => {
  await page.getByText('Demo scenarios').waitFor(); assert.ok(await page.locator('.scenario').count() >= 8); await shot('01-launcher');
});

await journey('Credentials: invalid sign-in, first-time setup, returning user skips setup', async () => {
  await go('signup/signin'); await page.getByLabel('Work email').fill('jordan@northstar.example'); await page.getByLabel('Password').fill('wrong-password'); await click('Sign in');
  await page.getByRole('alert').first().waitFor(); await shot('02-sign-in-error');
  await fill(); await click('Sign in'); await page.waitForFunction(() => location.hash.includes('onboarding'));
  for (let i = 0; i < 5; i++) { if (!(await page.evaluate(() => location.hash.includes('onboarding')))) break; if (i === 0) await shot('03-onboarding'); await fill(); await page.locator('.auth-box .btn-primary').click(); await page.waitForTimeout(250); }
  await page.waitForFunction(() => location.hash.includes('overview'));
  await page.locator('.account-btn').click(); await page.getByRole('menuitem', { name: /Sign out/ }).click();
  await page.getByLabel('Work email').fill('jordan@wekan.demo'); await page.getByLabel('Password').fill('northstar-2026'); await click('Sign in');
  await page.waitForFunction(() => location.hash.includes('overview'));
});

await journey('Add client: one question per screen, distinct demo data, duplicate blocked, no forced opportunity', async () => {
  await go('empty/clients/new'); await fill(); const first = await page.getByLabel('Company name').inputValue(); await shot('04-add-client');
  await next(); await next(); await next(); await page.waitForFunction(() => /clients\/c_/.test(location.hash));
  await page.getByText('What would you like to do for this client?').waitFor(); await shot('05-client-workspace'); await onePrimary();
  await go('empty/clients/new'); await fill(); assert.notEqual(await page.getByLabel('Company name').inputValue(), first, 'second demo client differs');
  await page.getByLabel('Company name').fill(first); await page.getByText(/is already a client/).waitFor();
  const s = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY('empty')); assert.equal(s.proposals.length, 0);
});

await journey('Bulk import: preview statuses, never overwrite, results', async () => {
  await go('agency/clients/import'); await fill(); await page.getByText('ready').first().waitFor(); await shot('06-import-preview');
  const before = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).clients.find(c => c.id === 'c_bloom'), KEY('agency'));
  await page.getByRole('button', { name: /^Import \d+ client/ }).click(); await page.getByText(/clients? imported/).first().waitFor();
  const s = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY('agency'));
  assert.ok(s.clients.some(c => c.name === 'Peak Physio')); assert.deepEqual(s.clients.find(c => c.id === 'c_bloom'), before, 'existing client unchanged');
  assert.ok(!s.clients.some(c => c.name === 'Brightwave Solar'), 'invalid row not imported');
});

await journey('Persona A path: Shopify discovery → proposal → presentation (single primary on every screen, resumable)', async () => {
  await go('agency/clients/c_fern'); await click('Find an AI opportunity'); await page.waitForFunction(() => location.hash.endsWith('discovery/context'));
  await fill(); await shot('07-discovery-context'); await next('discovery/profile'); await shot('08-business-profile');
  await next('questions/1'); await shot('09-adaptive-question');
  for (let i = 0; i < 4 && (await where()).includes('questions'); i++) { await fill(); await next(); await page.waitForTimeout(200); }
  await page.waitForFunction(() => location.hash.endsWith('discovery/options')); await shot('10-options');
  assert.match(await page.getByRole('heading',{name:'Shopify Shopping Assistant',exact:true}).first().innerText(), /Shopify Shopping Assistant/);
  await page.reload(); await page.getByRole('heading',{name:'Shopify Shopping Assistant',exact:true}).first().waitFor(); assert.ok((await where()).endsWith('options'), 'refresh keeps the step');
  await next('discovery/blueprint'); await shot('11-blueprint'); await next('discovery/done'); await celebrate();
  await page.waitForFunction(() => location.hash.endsWith('proposal/overview')); await shot('12-solution-overview');
  await next('proposal/evidence'); await click('Customer needs'); await shot('13-evidence'); assert.ok(await page.locator('a[href^="https://baymard.com"]').count() >= 1, 'sourced market evidence');
  await next('proposal/economics'); await shot('14-economics');
  await page.getByLabel('Client price').fill('1000'); await page.getByLabel('Client price').press('Enter'); await page.getByText(/This price loses/).waitFor(); await shot('15-negative-margin');
  await click('Price at 50% margin'); await page.getByText(/This price loses/).waitFor({ state: 'detached' });
  await next('proposal/scope'); await shot('16-technical-scope'); await fill(); await next(); await next('proposal/demo');
  await page.locator('.demo-input button').first().click(); await page.locator('.demo-msg.a').first().waitFor(); await shot('17-demo');
  await next('proposal/presentation'); await shot('18-presentation');
  await click('Edit'); await page.getByLabel(/^Title/).fill('Help every shopper find the right fit'); await click('Done editing');
  await click('Present'); await page.locator('.presenting').waitFor(); await page.keyboard.press('ArrowRight'); await shot('19-present-mode'); await page.keyboard.press('Escape');
  await next('proposal/done'); await celebrate(); await page.waitForFunction(() => location.hash.endsWith('agreement/present')); await shot('20-ready-to-present');
  await page.goto(BASE + '#/agency/present/' + (await page.evaluate(() => location.hash.split('/o/')[1].split('/')[0])));
  const text = await page.locator('.present-slides').innerText(); assert.ok(!/profit|margin|\$1,\d{3} cost|hourly/i.test(text), 'client view leaks economics'); await shot('21-client-view');
});

await journey('Persona B path: existing requirement skips discovery; agreement → build → test failure → deploy failure → verification → live', async () => {
  await go('requirement/clients/c_swift'); await click('Work on an existing requirement'); await page.getByText('Closest template').waitFor(); await shot('22-requirement');
  await next('proposal/overview'); assert.ok(await page.locator('.jstate.skipped').count() === 1, 'discovery shown as skipped');
  await next('proposal/evidence'); await next('proposal/economics'); await next('proposal/scope');
  await click('Ask a NitroStack developer'); await page.locator('.sheet').waitFor(); await click('Request consultation');
  await page.locator('.sheet .icon-btn').click(); await click('Simulate reply'); await page.getByText(/Feasible with conditions|Feasible/).first().waitFor();
  await next('proposal/demo'); await next('proposal/presentation'); await next('proposal/done'); await celebrate();
  await next('agreement/response'); await page.getByRole('radio', { name: 'Approved', exact: true }).click(); await next('agreement/agreement');
  await next(); await page.getByText(/Agreement v1/).first().waitFor(); await shot('23-agreement'); await next('agreement/acceptance');
  await fill(); await next('agreement/done'); await celebrate(); await page.waitForFunction(() => location.hash.endsWith('build/setup'));
  await fill(); await page.getByRole('radio', { name: /Use existing templates/ }).click();
  while (await page.getByRole('button', { name: 'Record access' }).count()) { await page.getByRole('button', { name: 'Record access' }).first().click(); await page.waitForTimeout(120); }
  await shot('24-build-setup'); await next('build/tasks'); await fill(); await next('launch/test');
  await page.getByRole('switch', { name: /next test run fail/ }).click(); await next(); await page.getByRole('heading', { name: 'Some tests failed' }).waitFor(); await shot('25-tests-failed');
  await next(); await page.getByRole('heading', { name: 'All tests passed' }).waitFor(); await fill(); await next('launch/deploy');
  await fill(); await page.getByRole('switch', { name: /next deployment fail/ }).click(); await next(); await page.getByRole('heading', { name: 'Deployment failed' }).waitFor({ timeout: 12000 }); await shot('26-deploy-failed');
  await next(); await page.getByRole('heading', { name: 'Deployed' }).waitFor({ timeout: 12000 }); await next('launch/verify');
  await page.getByRole('switch', { name: /next verification fail/ }).click(); await next(); await page.getByRole('heading', { name: 'Verification failed' }).waitFor(); await shot('27-verify-failed');
  await next(); await page.getByRole('heading', { name: /Verified/ }).waitFor(); await next('launch/done'); await shot('28-live');
});

await journey('Persona D path: price objection → phase 2 → re-finalize → conditional approval → agreement', async () => {
  await go('feedback/clients/c_bloom/o/p_bloom/agreement/response'); await page.getByText('Decision on the proposal', { exact: true }).waitFor(); await shot('29-waiting-for-client');
  await page.getByRole('radio', { name: 'Asked for changes' }).click(); await click('Price is too high'); await next('agreement/changes'); await shot('30-objection');
  await next('proposal/scope'); await page.locator('.item', { hasText: 'Store theme widget' }).getByRole('button', { name: 'Leave out' }).click();
  await page.getByText('Outdated').waitFor(); await fill(); await next(); await next('proposal/economics');
  await fill(); await next('proposal/scope'); await next('proposal/demo');
  await page.goto(BASE + '#/feedback/clients/c_bloom/o/p_bloom/proposal/presentation'); await next('proposal/done');
  await page.goto(BASE + '#/feedback/clients/c_bloom/o/p_bloom/agreement/changes'); await shot('31-revised');
  await next('agreement/present'); await next('agreement/response');
  await page.getByRole('radio', { name: 'Approved with a condition' }).click(); await fill(); await next('agreement/conditions'); await shot('32-conditions');
  assert.ok(await primary().isDisabled(), 'agreement waits for open condition');
  await page.locator('.item input[type=checkbox]').first().check(); await next('agreement/agreement');
  const s = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY('feedback'));
  assert.ok(s.proposals.find(p => p.id === 'p_bloom').revisions.length >= 1, 'revisions preserved');
});

await journey('Persona E path: restore live service, then a justified expansion that keeps the live solution', async () => {
  await go('live/clients/c_harbor'); await page.locator('.nextup .btn-primary').click(); await page.waitForFunction(() => location.hash.includes('maintain/'));
  if ((await where()).endsWith('health')) { await shot('32-health'); await next('maintain/issues'); }
  await shot('33-issue'); await fill(); await next(); await next(); await fill(); await next(); await page.getByText('No open issues').waitFor();
  await page.locator('.jsteps a', { hasText: 'Growth' }).click(); await page.getByText('Grow the account').waitFor(); await shot('34-grow');
  await next('discovery/context');
  const s = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY('live'));
  assert.ok(s.projects.some(p => p.stage === 'live')); assert.equal(s.proposals.filter(p => p.clientId === 'c_harbor').length, 2);
});

await journey('Inbox shows waiting states with who acts', async () => {
  await go('feedback/inbox'); await page.getByText(/Waiting for Bloom/).first().waitFor(); await shot('35-inbox');
});

await journey('Templates: four classifications, platform filter, use for a client', async () => {
  await go('agency/templates'); await page.getByRole('heading', { name: 'Conversational AI Assistants' }).waitFor(); await shot('36-templates');
  assert.equal(await page.getByRole('tab').count(), 5);
  await page.getByLabel('Works with').selectOption('Shopify'); assert.ok(await page.locator('.tpl').count() >= 3);
});

await journey('WeKan × AWL discovery branches and recommends a scoped pilot', async () => {
  await page.getByRole('link', { name: 'Open AWL workspace' }).click();
  await page.getByRole('heading', { name: /AWL Consultores/ }).first().waitFor();
  await shot('awl-01-client');
  await click('Find an AI opportunity');
  await fill(); await next('discovery/profile'); await page.getByText('AWLi', { exact: false }).first().waitFor(); await shot('awl-02-profile');
  await next('questions/1');
  await fill(); await next('questions/2'); await fill(); await next('questions/3');
  await page.getByRole('radio', { name: 'It handles them effectively' }).click(); await next('discovery/options');
  await page.getByRole('heading', { name: 'No opportunity worth selling yet' }).waitFor();
  const base = (await page.url()).split('/discovery/')[0];
  await page.goto(base + '/discovery/questions/3');
  await page.getByRole('radio', { name: 'We need to investigate' }).click(); await next('discovery/options');
  await page.goto(base + '/discovery/questions/3');
  await fill(); await next('questions/4'); await fill(); await next('discovery/options');
  await page.getByText('Customer Care & Legal Enquiry Assistant', { exact: true }).first().waitFor(); await shot('awl-03-opportunities');
  await next('discovery/blueprint'); await next('discovery/done'); await celebrate();
  await page.waitForFunction(() => location.hash.endsWith('proposal/overview'));
});

await journey('WeKan × AWL cost modes, evidence, resources and client-safe pitch', async () => {
  const route = 'awl-proposal/clients/c_awl/o/p_awl/proposal/';
  await go(route + 'evidence');
  await page.getByRole('link', {name:'AWL Consultores website'}).waitFor();
  await click('Customer needs'); await page.getByText(/Clio Legal Trends/).first().waitFor();
  await click('Client-specific value'); await click('Add evidence'); await page.getByLabel('Finding').fill('Demo note about an unconfirmed handoff gap');
  await page.getByLabel('Source', {exact:true}).fill('Test source');
  await page.getByLabel('Keep this evidence private').check(); await click('Save evidence');
  await page.reload(); await click('Client-specific value'); await page.locator('.item-list').getByText('Demo note about an unconfirmed handoff gap',{exact:true}).waitFor();
  await shot('awl-04-evidence');
  await go(route + 'economics');
  const figures = page.locator('.figures');
  for(const text of ['$1,500','$4,000','$2,500','62.5%']) await figures.getByText(text,{exact:true}).waitFor();
  await shot('awl-05-economics');
  await page.getByText('Cost assumptions',{exact:true}).click();
  await page.getByLabel('Delivery cost method').selectOption('direct');
  await page.getByLabel('Direct delivery estimate').fill('1600'); await page.getByLabel('Direct delivery estimate').press('Enter');
  await figures.getByText('$1,600',{exact:true}).waitFor();
  await page.getByLabel('Delivery cost method').selectOption('detailed');
  await page.getByLabel('Integration expenses').fill('100'); await page.getByLabel('Integration expenses').press('Enter');
  await figures.getByText('$1,600',{exact:true}).waitFor();
  await page.getByLabel('Integration expenses').fill('0'); await page.getByLabel('Integration expenses').press('Enter');
  await page.getByLabel('Client price').fill('1000'); await page.getByLabel('Client price').press('Enter');
  await page.getByText(/This price loses \$500/).waitFor(); await figures.getByText(/-50%|−50%/).waitFor();
  await page.getByLabel('Target margin').fill('40'); await page.getByLabel('Target margin').press('Enter');
  await page.getByText(/Price at 40% margin/).waitFor();
  await page.getByLabel('Client price').fill('0'); await page.getByLabel('Client price').press('Enter'); assert.ok(await primary().isDisabled());
  await page.getByLabel('Client price').fill('4000'); await page.getByLabel('Client price').press('Enter');
  await go(route+'demo/interactive'); await page.getByRole('button',{name:/immigration assistance/}).click();
  await page.getByText(/lists immigration services/).waitFor(); await shot('awl-06-interactive');
  await page.getByRole('link',{name:'Playable walkthrough'}).click(); await click('Play');
  await page.getByText(/Walkthrough · 2 of/).waitFor();
  await page.getByRole('link',{name:'Demo access'}).click(); const demo=await page.getByRole('link',{name:'Open demo'}).getAttribute('href');
  assert.match(demo,/demo\/p_awl$/);
  await page.getByRole('link',{name:'Commercial summary'}).click(); await page.locator('.summary').getByText('$4,000').waitFor();
  await go('awl-proposal/present/p_awl');
  await page.getByText(/AWL has not approved/).first().waitFor();
  assert.doesNotMatch(await page.locator('.present').innerText(), /gross margin|agency profit|hourly cost|unconfirmed handoff gap/i);
  for (const brand of ['WeKan Enterprise Solutions','AWL Consultores']) assert.ok(await page.getByRole('img',{name:brand,exact:true}).first().evaluate(img=>img.naturalWidth>0));
  await shot('awl-07-pitch');
  await go('awl-delivery/clients/c_awl/o/p_awl/agreement/agreement');
  await page.getByText(/AWL has not approved or signed/).first().waitFor(); await shot('awl-08-agreement');
});

await journey('WeKan × AWL custom tasks and direct deployment gate', async () => {
  const base='awl-delivery/clients/c_awl/o/p_awl/';
  await go(base+'build/setup'); await page.getByRole('radio',{name:/Custom implementation/}).click(); await fill();
  while(await page.getByRole('button',{name:'Record access',exact:true}).count())await page.getByRole('button',{name:'Record access',exact:true}).first().click();
  await next('build/tasks'); assert.ok(await primary().isDisabled());
  await fill(); await next('launch/test');
  await next(); await page.getByRole('heading',{name:'All tests passed'}).waitFor();
  await go(base+'launch/deploy'); await page.getByText(/Record client acceptance of the test results/).waitFor();
  assert.ok(await primary().isDisabled());
  await click('Return to testing'); await fill(); await next('launch/deploy');
  await go('awl-live/clients/c_awl/o/p_awl/maintain/health');
  await page.getByRole('heading',{name:/How is .* doing|Service health|AWL Care Assistant|Live and healthy|Health and usage|How’s it running|Running smoothly/i}).first().waitFor();
  await shot('awl-09-maintenance');
});

await journey('Mobile: no horizontal scroll on key screens', async () => {
  for (const p of ['agency/overview', 'agency/clients/c_fern', 'agency/clients/c_bloom/o/p_bloom/proposal/economics', 'agency/templates', 'empty/clients/new']) {
    await go(p); await page.waitForTimeout(350); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${p} overflows`);
  }
  await go('agency/clients/c_bloom/o/p_bloom/proposal/economics'); await shot('37-mobile-economics');
}, { width: 390, height: 844 });

await browser.close();
for (const r of results) console.log(r.join(' · '));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} journeys passed`);
process.exit(failed ? 1 : 0);
