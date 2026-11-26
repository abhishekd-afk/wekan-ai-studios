// End-to-end journeys in a real browser. Run with the dev server on :5173 (npm run dev).
// SCREENSHOT_DIR=review/after npm run test:browser  — also captures review screenshots.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const SHOTS = process.env.SCREENSHOT_DIR ? resolve(process.env.SCREENSHOT_DIR) : null;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome') });
const results = []; let page, errors;

async function fresh(path = '') {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await ctx.newPage(); page.setDefaultTimeout(8000); errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.goto(BASE + path);
  return ctx;
}
const btn = (name, exact = true) => page.getByRole('button', { name, exact }).first();
const click = async (name, exact = true) => { await btn(name, exact).click(); };
const see = (text) => page.getByText(text, { exact: false }).first().waitFor();
const tab = (name) => page.locator('.tabs').getByRole('link', { name: new RegExp('^' + name) });
const hash = () => page.evaluate(() => location.hash);
async function shot(name) {
  if (!SHOTS) return;
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(SHOTS, name + '.png') });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${name} overflows horizontally`);
}
async function journey(name, fn) {
  const ctx = await fresh();
  try { await fn(); assert.deepEqual(errors, [], 'page errors: ' + errors.join('; ')); results.push(['PASS', name]); }
  catch (e) { results.push(['FAIL', name, e.message.split('\n').slice(0, 4).join(' | ')]); if (SHOTS) await page.screenshot({ path: join(SHOTS, 'failure-' + name.replace(/\W+/g, '-') + '.png') }).catch(() => {}); }
  await ctx.close();
}
const reset = async (scenario) => { await page.goto(BASE + '#/'); await page.evaluate(s => { localStorage.removeItem('agency-kit-v4:' + s); sessionStorage.clear(); }, scenario); await page.reload(); };

await journey('Launcher lists seven scenarios', async () => {
  await see('Demo scenarios'); assert.equal(await page.locator('.scenario').count(), 7); await shot('01-launcher');
});

await journey('Signup → verify → create agency → empty workspace', async () => {
  await reset('signup'); await page.goto(BASE + '#/signup/signup'); await shot('02-signup');
  await click('Fill demo data'); await click('Continue');
  const code = await page.locator('.inbox .code').innerText();
  await page.getByLabel('Verification code').fill(code); await shot('03-verify'); await click('Verify email');
  await see('Set up your agency'); await click('Fill demo data'); await shot('04-onboarding'); await click('Create agency');
  await see('Add your first client'); assert.match(await hash(), /clients$/); await shot('05-empty-workspace');
  // sign out and back in
  await page.locator('.account-btn').click(); await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await see('Sign in to Agency Kit');
  await page.getByLabel('Work email').fill('alex@brightpath.example'); await page.getByLabel('Password').fill('demo-password'); await click('Sign in');
  await see('Add your first client');
});

await journey('Invitation: create account and join Northstar Digital', async () => {
  await reset('signup'); await page.goto(BASE + '#/signup/invite/inv-northstar-sam');
  await see('Join Northstar Digital'); await shot('06-invitation'); await click('Create account and join');
  assert.equal(await page.getByLabel('Work email').inputValue(), 'sam@northstar.example');
  await page.getByLabel('Full name').fill('Sam Ortiz'); await page.getByLabel('Password').fill('demo-password'); await click('Continue');
  await page.getByLabel('Verification code').fill(await page.locator('.inbox .code').innerText()); await click('Verify email');
  await click('Join Northstar Digital'); await see('Clients'); await see('Northstar Digital');
});

await journey('Empty workspace: add a client without an opportunity; duplicate blocked', async () => {
  await reset('empty'); await page.goto(BASE + '#/empty/clients');
  await click('Add client'); await click('Fill demo data'); await shot('07-add-client');
  await page.locator('.modal-foot').getByRole('button', { name: 'Add client' }).dblclick();
  await see('What could you sell to Oak & Ember Home?'); await shot('08-client-overview');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('agency-kit-v4:empty')));
  assert.equal(s.clients.length, 1, 'double click created one client'); assert.equal(s.proposals.length, 0, 'no forced proposal');
  await page.goto(BASE + '#/empty/clients'); await click('Add client'); await page.getByLabel('Company name').fill('Oak and Ember Home');
  await see('is already a client'); assert.ok(await page.locator('.modal-foot').getByRole('button', { name: 'Add client' }).isDisabled());
});

await journey('Persona C: contacts, conversation log, persistence after refresh', async () => {
  await reset('agency'); await page.goto(BASE + '#/agency/clients/c_lumen/contacts');
  await click('Add contact'); await click('Fill demo data'); await click('Save contact'); await see('Priya Desai');
  await page.goto(BASE + '#/agency/clients/c_lumen/activity'); await click('Fill demo data');
  await page.getByLabel('With contact').selectOption({ label: 'Priya Desai' }); await click('Log call');
  await page.reload(); await see('Pricing follow-up'); await see('smaller first phase'); await shot('09-activity');
  await page.goBack(); await see('Priya Desai');
  await click('Actions for Priya Desai'); await page.getByRole('menuitem', { name: 'Remove' }).click();
  await tab('Activity').click(); await see('Call with Priya Desai');
});

await journey('Persona A: discover → price → present → objection → phase → approve → review resumes agreement → accept', async () => {
  await reset('agency'); await page.goto(BASE + '#/agency/clients');
  await click('Add client'); await click('Fill demo data'); await page.locator('.modal-foot').getByRole('button', { name: 'Add client' }).click();
  await click('Help me find something to sell', false); await click('Find opportunities');
  await see('Recommended'); await see('Shopify Shopping Assistant'); await shot('10-discovery');
  await page.reload(); await see('Recommended'); // refresh keeps the result
  await page.getByRole('button', { name: 'Yes' }).first().click();
  await click('Create proposal'); await see('Present to client'); await shot('11-proposal-overview');
  await tab('Pricing').click(); await see('Cost to deliver'); await shot('12-pricing');
  await page.getByLabel('Implementation fee').fill('900'); await page.getByLabel('Implementation fee').press('Enter');
  await see('This price loses'); await shot('13-negative-margin');
  await page.getByRole('button', { name: /Price at 50% margin/ }).click(); await see('Pricing updated');
  await click('Present to client'); await see('Client view'); await shot('14-client-presentation');
  const text = await page.locator('.present-doc').innerText();
  assert.ok(!/profit|margin|cost to deliver|\$62/i.test(text), 'client view leaks agency economics');
  await click('Done presenting'); await click('Record client response');
  await page.getByRole('radio', { name: /Wants changes/ }).click(); await page.getByLabel('Main concern').selectOption('price');
  await click('Save response'); await see('Client said: too expensive'); await shot('15-objection');
  await click('Propose a smaller phase 1'); await click('Apply phase 1'); await see('Phase 1');
  await click('Present revised proposal'); await click('Done presenting');
  await click('Record client response'); await page.getByRole('radio', { name: /Approved/ }).click(); await click('Save response');
  await click('Prepare agreement'); await see('Developer consultation'); await page.locator('.modal-foot').getByRole('button', { name: 'Cancel' }).click();
  await see('No developers on your team?'); await click('Review it myself'); await see('Technical review'); await shot('16-feasibility-review');
  await page.getByRole('radio', { name: /^Feasible Can be/ }).click(); await click('Save and prepare agreement'); await see('Tick every check');
  for (const box of await page.locator('.modal input[type=checkbox]').all()) await box.check();
  await click('Save and prepare agreement');
  await see('Version 1'); assert.match(await hash(), /agreement$/); await shot('17-agreement');
  await page.locator('.aside').getByRole('button', { name: 'Record acceptance' }).click();
  await page.getByLabel('Accepted by').fill('Jamie Cole'); await page.locator('.modal-foot').getByRole('button', { name: 'Record acceptance' }).click();
  await see('Complete setup'); assert.match(await hash(), /projects\//);
});

await journey('Persona D: consultation pending, implementation quote revises economics', async () => {
  await reset('agency'); await page.goto(BASE + '#/agency/clients'); await see('Bloom & Co.');
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('agency-kit-v4:agency')); s.session.orgId = 'org_meridian'; localStorage.setItem('agency-kit-v4:agency', JSON.stringify(s)); });
  await page.goto(BASE + '#/agency/clients/c_cedar'); await page.reload();
  await click('Help me find something to sell', false); await click('Find opportunities'); await see('Document Processing'); await click('Create proposal');
  await tab('Technical').click(); await click('Ask a NitroStack developer'); await click('Send request');
  await see('Waiting for response'); await shot('18-consultation-pending');
  await page.reload(); await see('Waiting for response');
  await click('Request implementation help'); await click('Send request'); await page.getByRole('button', { name: 'Simulate response' }).last().click();
  await see('Quote:'); await click('Apply to pricing'); await see('Pricing updated with the partner quote');
  await tab('Pricing').click(); await see('direct');
  await tab('Technical').click(); await page.getByRole('button', { name: 'Simulate response' }).first().click(); await see('Feasible');
});

await journey('Persona B: logistics requirement → custom connector → consultation resumes agreement → deliver with retry', async () => {
  await reset('requirement'); await page.goto(BASE + '#/requirement/clients/c_swift');
  await click('I already know what they need', false); await see('Prefilled from'); await see('Order and Service Status Portal'); await shot('19-requirement');
  await click('Create proposal');
  await click('Present to client'); await click('Done presenting'); await click('Record client response');
  await page.getByRole('radio', { name: /Approved/ }).click(); await click('Save response'); await click('Prepare agreement');
  await click('Ask a NitroStack developer instead'); await click('Send request');
  await see('Agreement waiting on technical review'); await click('Simulate response');
  await see('agreement prepared'); await tab('Agreement').click(); await see('Version 1');
  await page.locator('.aside').getByRole('button', { name: 'Record acceptance' }).click(); await page.locator('.modal-foot').getByRole('button', { name: 'Record acceptance' }).click();
  await see('Complete setup'); await shot('20-project-setup');
  await click('Complete setup'); await see('Still needed');
  await click('Fill demo data'); await click('Request access'); await page.getByRole('checkbox', { name: /approved access/ }).check(); await click('Record authorization');
  await page.getByLabel('Client-side owner').fill('Dana Whitfield'); await page.getByLabel('Client-side owner').blur();
  await click('Complete setup'); await see('Build tasks'); await click('Mark all done (demo)'); await click('Mark build complete');
  await page.getByRole('switch', { name: /next test run fail/ }).click(); await click('Run tests'); await see('failed'); await shot('21-tests-failed');
  await click('Run tests'); await see('Before deploying');
  await page.getByRole('switch', { name: /next deployment fail/ }).click();
  await page.locator('.check input').first().check(); await click('Deploy to NitroCloud');
  await see('Deployment failed', ); await page.waitForTimeout(100); await shot('22-deploy-failed');
  await page.locator('.callout-error').waitFor(); await page.getByRole('button', { name: 'Retry deployment' }).first().click();
  await page.getByRole('button', { name: /Go live/ }).waitFor({ timeout: 12000 }); await click('Go live', false);
  await see('Health'); await shot('23-live');
});

await journey('Persona E: resolve maintenance issue and draft a justified expansion', async () => {
  await reset('live'); await page.goto(BASE + '#/live/clients/c_harbor'); await see('Needs attention');
  await click('Continue', false); await see('Order-status questions are failing'); await shot('24-maintenance');
  assert.equal(await btn('Draft expansion proposal').count(), 0);
  await page.locator('#issues').getByRole('button', { name: 'Fill demo data' }).click(); await click('Save'); await see('Escalation email updated');
  await click('Run health check'); await see('Health check passed'); await click('Mark resolved'); await see('No open issues');
  await click('Draft expansion proposal'); await see('Expansion of a live solution'); await shot('25-expansion');
  await page.goto(BASE + '#/live/projects'); await see('Live');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('agency-kit-v4:live')));
  assert.ok(s.projects.some(p => p.stage === 'live'), 'live solution preserved');
});

await journey('Templates browse → use for a client', async () => {
  await reset('agency'); await page.goto(BASE + '#/agency/templates'); await see('Conversational AI Assistants'); await shot('26-templates');
  await page.getByRole('tab', { name: 'Shopify' }).click(); assert.equal(await page.locator('.tpl').count(), 4);
  await page.getByRole('link', { name: /Shopify Order Operations/ }).click(); await see('What the experience looks like'); await shot('27-template-detail');
  await click('Use for a client'); await page.getByLabel('Client', { exact: true }).selectOption('c_lumen'); await click('Create proposal'); await see('Present to client');
});

await journey('One-click simulation skips implementation; revised price blocks go-live', async () => {
  await page.goto(BASE + '#/agency/templates/customer-support');
  await click('Use for a client'); await page.getByLabel('Client', { exact: true }).selectOption('c_lumen'); await click('Create proposal');
  await click('Present to client'); await click('Done presenting'); await click('Record client response');
  await page.getByRole('radio', { name: /Approved/ }).click(); await click('Save response'); await click('Prepare agreement');
  await page.locator('.aside').getByRole('button', { name: 'Record acceptance' }).click();
  await page.locator('.modal-foot').getByRole('button', { name: 'Record acceptance' }).click();
  await see('One-click simulation');
  await click('Fill demo data'); await click('Request access'); await page.getByRole('checkbox', { name: /approved access/ }).check(); await click('Record authorization');
  await click('Complete setup'); await see('Ready to test');
  assert.equal(await page.getByRole('listitem').filter({ hasText: 'Implementation' }).count(), 0);
  await click('Run tests'); await page.locator('.check input').first().check(); await click('Deploy to NitroCloud');
  await btn('Go live', false).waitFor({ timeout: 12000 });
  const projectUrl = page.url();
  await page.getByRole('link', { name: /Proposal · agreement/ }).click(); await tab('Pricing').click();
  const fee = page.getByLabel('Implementation fee'); await fee.fill('4550'); await fee.press('Enter');
  await see('Accepted terms changed'); await page.goto(projectUrl);
  await see('Waiting for the client to accept updated terms'); assert.ok(await btn('Go live', false).isDisabled());
  await shot('30-release-acceptance-gate');
  await click('Open agreement'); await click('Prepare v2'); await see('Version 2');
  await page.locator('.aside').getByRole('button', { name: 'Record acceptance' }).click();
  await page.locator('.modal-foot').getByRole('button', { name: 'Record acceptance' }).click();
  await click('Go live', false); await see('Healthy'); await shot('31-one-click-live');
});

await journey('Change after acceptance blocks deploy until re-accepted', async () => {
  await reset('approved'); await page.goto(BASE + '#/approved/proposals'); await page.getByRole('tab', { name: /Won/ }).click();
  await page.getByRole('link', { name: /Shopify Shopping Assistant/ }).first().click();
  await tab('Pricing').click(); await page.getByLabel('Implementation fee').fill('4400'); await page.getByLabel('Implementation fee').press('Enter');
  await see('the client must accept a new agreement'); await see('Accepted terms changed'); await shot('28-terms-changed');
  await page.goto(BASE + '#/approved/projects'); await page.locator('a.table-row').first().click(); await see('Waiting for the client to accept updated terms');
});

await journey('Admin portal and direct routes', async () => {
  await reset('admin-demo'); await page.goto(BASE + '#/admin-demo/admin'); await see('NitroStack administration'); await see('Northstar Digital'); await shot('29-admin');
  await tab('Templates').click(); await see('Shopify Shopping Assistant');
  await page.goto(BASE + '#/agency/proposals/does-not-exist'); await see('This proposal doesn’t exist');
  await page.goto(BASE + '#/agency/clients/c_bloom/documents'); await see('No documents'); await page.goBack(); await see('This proposal doesn’t exist');
  await page.goto(BASE + '#clients'); await see('Bloom & Co.');
});

await journey('Narrow viewport has no horizontal scroll', async () => {
  await page.setViewportSize({ width: 390, height: 844 }); await reset('agency');
  for (const p of ['#/agency/clients', '#/agency/clients/c_bloom', '#/agency/templates', '#/agency/proposals']) {
    await page.goto(BASE + p); await page.waitForTimeout(250);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${p} overflows at 390px`);
  }
});

await browser.close();
for (const r of results) console.log(r.join(' · '));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} journeys passed`);
process.exit(failed ? 1 : 0);
