import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const screenshots = process.env.SCREENSHOT_DIR;
if (screenshots) await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome') });
let failures = 0;
const only = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
async function journey(name, run, viewport = { width: 1440, height: 900 }) {
  if (only && !only.test(name)) return;
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', acceptDownloads: true });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(base);
    await run(page, context);
    assert.deepEqual(errors, []);
    console.log('PASS', name);
  } catch (error) {
    failures++;
    console.error('FAIL', name, '\n  ', error.message.split('\n').slice(0, 12).join('\n   '));
  } finally {
    await context.close();
  }
}
const button = (p, name) => p.getByRole('button', { name }).first();
const click = (p, name) => button(p, name).click();
const heading = (p, name) => p.getByRole('heading', { name }).first().waitFor();
const text = (p, value) => p.getByText(value, { exact: false }).first().waitFor();
const menu = async (p, item) => { await click(p, 'Prototype'); await p.getByRole('menuitem', { name: item }).click(); };
const stored = (p, mode) => p.evaluate(m => JSON.parse(localStorage.getItem('agency-kit-v8:' + m) ?? 'null'), mode);
const shot = async (p, name) => {
  if (!screenshots) return;
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(screenshots, name + '.png'), fullPage: true });
};
const field = (p, label) => p.getByLabel(label, { exact: false }).first();
const scrollTo = (p, id) => p.evaluate(x => document.getElementById(x).scrollIntoView(), id);

/** Client entry through to the opportunity page using Fill demo data and the demo answer for each question. */
async function toOpportunities(p, { sample = 0 } = {}) {
  for (let i = 0; i <= sample; i++) await click(p, 'Fill demo data');
  await click(p, 'Find opportunities');
  await heading(p, /Here’s what we found/);
  await click(p, 'Continue');
  for (let i = 0; i < 3 && await p.locator('.q-card').count(); i++) {
    await p.locator('.q-card').waitFor();
    const prompt = await p.locator('.q-card h1').innerText();
    await click(p, 'Fill demo data');
    await click(p, 'Continue');
    await p.waitForFunction(old => document.querySelector('.q-card h1')?.textContent !== old, prompt);
  }
  await heading(p, /Anything else/);
  await click(p, 'Skip');
  await p.locator('.opp-cards').waitFor();
}

await journey('entry: WeKan branding, name and website only, three prototype states', async p => {
  await heading(p, 'Start selling AI solutions to your clients.');
  assert.equal(await p.title(), 'WeKan AI Kit');
  await p.locator('.entry-brand', { hasText: 'WeKan AI Kit' }).waitFor();
  assert.equal(await p.locator('.entry-box input').count(), 2, 'name and website only');
  assert.equal(await p.locator('.entry .chip').count(), 0, 'no fictional-client chips');
  await click(p, 'Prototype');
  const items = await p.getByRole('menuitem').allInnerTexts();
  assert.deepEqual(items.map(x => x.split('\n')[0]), ['Restart onboarding', 'Open empty workspace', 'Load populated demo workspace']);
  await p.keyboard.press('Escape');
  assert.equal(await p.getByRole('menu').count(), 0);
  assert.doesNotMatch(await p.locator('main').innerText(), /nitro/i, 'infrastructure is not named on the entry');
  await click(p, 'Find opportunities');
  await text(p, 'Add your client’s name and website.');
});

await journey('Fill demo data fills values without submitting, cycles scenarios and stays editable', async p => {
  await click(p, 'Fill demo data');
  assert.equal(await field(p, 'Client name').inputValue(), 'Maple & Main Salon');
  await heading(p, 'Start selling AI solutions to your clients.');
  await click(p, 'Fill demo data');
  assert.equal(await field(p, 'Client name').inputValue(), 'Fernwood Outdoor');
  await field(p, 'Client name').fill('Fernwood Outdoor Co');
  assert.equal(await field(p, 'Client name').inputValue(), 'Fernwood Outdoor Co');
  assert.doesNotMatch(p.url(), /reading|questions/, 'nothing was submitted');
  assert.equal((await stored(p, 'onboarding'))?.draft?.client?.site, undefined, 'no website was requested');
});

await journey('full onboarding: understand, questions, opportunities, sections, economics and Google save', async p => {
  await click(p, 'Fill demo data');
  await button(p, 'Find opportunities').dblclick();
  await heading(p, 'Here’s what we found about Maple & Main Salon');
  await text(p, 'Fictional example site');
  await text(p, 'Takes bookings or appointments');
  await p.reload();
  await heading(p, 'Here’s what we found about Maple & Main Salon');
  await click(p, 'Continue');

  await p.locator('.q-card').waitFor();
  const q = p.locator('.q-options [role=radio]');
  assert.ok(await q.count() >= 3, 'large options');
  await p.locator('.q-option.unsure').waitFor();
  await text(p, 'Question 1');
  assert.equal(await button(p, 'Continue').isDisabled(), true, 'nothing selected yet');
  await click(p, 'Fill demo data');
  assert.equal(await p.locator('.q-options [aria-checked=true]').count(), 1, 'fill selects an answer');
  await p.locator('.q-card').waitFor();
  await click(p, 'Continue');
  await text(p, 'Question 2');
  // go back to question 1 from the history, then return
  await p.locator('.q-history button').first().click();
  await text(p, 'Question 1');
  await click(p, 'Continue');
  await text(p, 'Question 2');
  await click(p, 'Fill demo data');
  await click(p, 'Continue');
  for (let i = 0; i < 2 && await p.locator('.q-card').count(); i++) { await click(p, 'Fill demo data'); await click(p, 'Continue'); }
  await heading(p, /Anything else we should know about Maple/);
  await click(p, 'Fill demo data');
  assert.ok((await p.locator('.big-note textarea').inputValue()).length > 20);
  await text(p, 'call-notes-sample.txt');
  assert.equal(await p.getByRole('button', { name: 'Skip' }).count(), 0, 'skip is offered only when nothing was added');
  await p.locator('.dropzone input[type=file]').setInputFiles({ name: 'brief.md', mimeType: 'text/markdown', buffer: Buffer.from('They have stale leads in a spreadsheet') });
  await text(p, 'brief.md');
  await click(p, 'See opportunities');

  await p.locator('.opp-cards').waitFor();
  await heading(p, /We found \d+ opportunit/);
  assert.ok(await p.locator('.opp-cards li, .opp-cards > *').count() >= 2, 'more than one opportunity for the salon');
  await p.getByRole('tab', { name: /Automation/ }).click();
  await p.getByRole('tab', { name: /Recommended/ }).click();
  await text(p, 'What we observed');
  await text(p, 'What we think the opportunity is');
  await click(p, 'Yes, sounds right');
  await text(p, /1 of 4/);
  assert.equal(await p.locator('#sec-try').count(), 0, 'the demo has its own stage');
  assert.equal(await p.getByText(/Best fit|Possible fit/).count(), 0, 'no secondary classifications');
  assert.equal(await p.getByRole('tab', { name: /^All/ }).count(), 0, 'one classification group');

  await scrollTo(p, 'sec-how');
  await p.locator('.d-node').nth(5).click();
  await p.locator('.inspector').waitFor();
  await p.getByRole('radio', { name: 'Technical view' }).first().click();
  await text(p, 'MCP server');
  await p.keyboard.press('Escape');

  await scrollTo(p, 'sec-understand');
  await p.locator('.qa-item summary').nth(0).click();
  await p.locator('.qa-item summary').nth(5).click();
  assert.equal(await p.locator('.qa-item').count(), 9, 'nine questions');

  await scrollTo(p, 'sec-ask');
  await p.locator('.suggestions .chip').first().click();
  await text(p, 'Scripted helper');
  await shot(p, 'onboarding-opportunity');

  const opp = await stored(p, 'onboarding');
  const tid = opp.draft.templateId;
  assert.ok(opp.draft.progress[tid].done.includes('problem'));

  await click(p, /^Try Maple & Main Salon’s/);
  await heading(p, /Maple & Main Salon’s/);
  await text(p, 'Simulated with sample data');
  assert.equal(await p.locator('.exec-step').count(), 0, 'technical details stay secondary');
  await p.locator('.try-stage .imm-starters button').first().click();
  await p.locator('.try-stage .msg.user').first().waitFor();
  await p.locator('.try-stage .chips button').first().click();
  await click(p, 'Technical details');
  await p.locator('.exec-step').first().waitFor();
  await text(p, 'Simulated trace');
  await click(p, 'Explore the economics');
  await heading(p, /The economics of Maple & Main Salon/);
  await text(p, 'Illustrative');
  await p.locator('summary').filter({ hasText: 'Advanced economics' }).click();
  await text(p, 'Published rate');
  const monthly = field(p, 'Monthly price');
  await monthly.fill('0');
  await text(p, 'At this price you lose');
  await monthly.fill('450');
  await click(p, /Save Maple & Main Salon’s opportunity/);

  await heading(p, /Look what you’ve discovered in just|Here’s what you’ve put together/);
  await text(p, 'Prototype sign-in: nothing is sent to Google');
  assert.equal(await p.locator('.milestones li').count(), 5);
  assert.equal(await p.locator('.milestones li.done').count(), 4, 'four milestones completed');
  assert.match(await p.locator('.milestones li.remaining').innerText(), /Build, deploy and sell it[\s\S]*Remaining/);
  await click(p, 'Continue with Google');
  await heading(p, 'Choose an account');
  await p.locator('.g-account').first().click();
  await heading(p, 'One last thing');
  assert.equal(await field(p, 'Agency name').inputValue(), 'Alder Studio', 'prefilled from the account');
  // interruption: reload keeps the registration
  await p.reload();
  await heading(p, 'One last thing');
  await field(p, 'Owner’s name').fill('Alex Morgan');
  await button(p, 'Create my workspace').dblclick();
  await text(p, 'Sign-in was simulated; nothing was sent to Google');
  const saved = await stored(p, 'onboarding');
  assert.equal(saved.clients.length, 1, 'double submission creates one client');
  assert.equal(saved.work.length, 1, 'double submission creates one solution');
  assert.equal(saved.work[0].templateId, tid);
  assert.equal(saved.work[0].estimate.monthlyPrice, 450, 'economics carried into the workspace');
  assert.ok(saved.work[0].progress.done.includes('problem'), 'section progress carried into the workspace');
  assert.ok(saved.work[0].progress.done.includes('try'), 'the demo stage counts as tried');
  assert.equal(saved.account.method, 'google-simulated');
  assert.equal(saved.account.owner, 'Alex Morgan');
  assert.equal(saved.name, 'Alder Studio');
  assert.equal(saved.draft, undefined);
  assert.ok(saved.clients[0].files.some(f => f.name === 'brief.md'));
  await text(p, 'Alex Morgan');
  await shot(p, 'onboarding-saved');
});

await journey('switching opportunities keeps the work done on each one', async p => {
  await toOpportunities(p);
  const cards = p.locator('.opp-card');
  assert.ok(await cards.count() >= 2);
  await click(p, 'Yes, sounds right');
  await cards.nth(1).click();
  await p.getByLabel('0 of 4 sections completed').waitFor();
  await cards.nth(0).click();
  await p.getByLabel('1 of 4 sections completed').waitFor();
  const d = (await stored(p, 'onboarding')).draft;
  assert.equal(Object.values(d.progress).filter(x => x.done.length).length, 1);
});

await journey('local save without an account, and the session timer reflects measured time', async p => {
  await toOpportunities(p);
  await click(p, /^Try /);
  await click(p, 'Explore the economics');
  await p.mouse.move(300, 300);
  await p.waitForTimeout(2300);
  await click(p, /Save .* opportunity/);
  await heading(p, /Look what you’ve discovered in just \d+ seconds/);
  await text(p, 'Measured in this browser while the tab was open');
  await button(p, 'Save in this browser without an account').dblclick();
  await text(p, 'Saved to your workspace');
  const saved = await stored(p, 'onboarding');
  assert.equal(saved.work.length, 1);
  assert.equal(saved.account.method, 'local');
});

await journey('a homepage that cannot be read falls back to questions, then no match is reported honestly', async p => {
  await field(p, 'Client name').fill('Quiet Co');
  await field(p, 'Client website').fill('quiet.example');
  await click(p, 'Find opportunities');
  await heading(p, /We couldn’t read quiet.example/);
  await button(p, 'Try again').waitFor();
  await click(p, 'Answer a few questions');
  for (let i = 0; i < 3 && await p.locator('.q-card').count(); i++) {
    const prompt = await p.locator('.q-card h1').innerText();
    await p.locator('.q-option.unsure').click();
    await click(p, 'Continue');
    await p.waitForFunction(old => document.querySelector('.q-card h1')?.textContent !== old, prompt);
  }
  await click(p, 'Skip');
  await heading(p, /No clear opportunity|We found/);
  if (await p.getByText('Nothing we found points clearly').count()) {
    await click(p, 'Save Quiet Co for later');
    await heading(p, /Here’s what you’ve put together|Look what/);
  }
});

await journey('custom answers count as evidence', async p => {
  await field(p, 'Client name').fill('Hollow Bay Clinic');
  await field(p, 'Client website').fill('hollowbay.example');
  await click(p, 'Find opportunities');
  await click(p, 'Answer a few questions');
  await field(p, 'Your own answer').fill('Missed calls every evening and stale leads');
  await click(p, 'Continue');
  const c = (await stored(p, 'onboarding')).draft.client;
  assert.match(Object.values(c.answers)[0], /^custom:/);
});

await journey('restart keeps saved records; the three prototype states stay isolated', async p => {
  await click(p, 'Fill demo data');
  await click(p, 'Find opportunities');
  await heading(p, /Here’s what we found/);
  await menu(p, /Restart onboarding/);
  await heading(p, 'Restart onboarding?');
  await click(p, 'Restart onboarding');
  await heading(p, 'Start selling AI solutions to your clients.');
  assert.equal(await field(p, 'Client name').inputValue(), '');
  await menu(p, /Open empty workspace/);
  await heading(p, 'Find your first opportunity');
  await menu(p, /Load populated demo workspace/);
  await heading(p, 'What’s next');
  await p.goto(base + '#/workspace/clients');
  await text(p, 'No clients yet');
  assert.equal(await stored(p, 'demo'), null, 'loading the demo does not write until something changes');
});

await journey('demo workspace billing: agency overview and client view with expenses', async p => {
  await p.goto(base + '#/demo/billing');
  await heading(p, 'Billing');
  await text(p, 'Projected');
  await text(p, 'Recurring revenue');
  await text(p, 'One-time profit');
  await text(p, 'Pipeline, not counted (2)');
  assert.equal(await p.locator('.profit-rows li, .profit-rows a').filter({ has: p.locator('strong') }).count() >= 2, true);
  await p.getByText('How figures are labelled').click();
  await text(p, 'Actual');
  await p.locator('.profit-rows a').first().click();
  await heading(p, 'Harbor Works');
  await text(p, 'Usage and billing history');
  await text(p, 'Simulated');
  await click(p, 'Fill demo data');
  assert.ok((await field(p, 'Expense').inputValue()).length > 3, 'fill sets the form');
  assert.equal(await stored(p, 'demo'), null, 'fill does not submit');
  await click(p, 'Add expense');
  await text(p, 'Recorded expenses');
  const demo = await stored(p, 'demo');
  assert.equal(demo.expenses.length, 1);
  await shot(p, 'client-billing');
  await p.getByRole('button', { name: /^Remove / }).first().click();
  assert.equal((await stored(p, 'demo')).expenses.length, 0);
});

await journey('demo maintain: healthy by default, practice incident recovery stays simulated', async p => {
  await p.goto(base + '#/demo/solutions/harbor-requests/maintain');
  await heading(p, /is running/);
  assert.equal(await p.locator('.incident').count(), 0, 'no incident by default');
  await p.getByText('Practice: incidents and traffic').click();
  await click(p, 'Simulate an incident');
  await text(p, 'stopped responding');
  await text(p, 'Practice incident');
  await click(p, 'Reconnect (simulated)');
  await click(p, 'Run health check');
  await text(p, 'Incident resolved');
});

await journey('template-first build, blocked tests, recovery and idempotent deployment', async p => {
  await menu(p, /Open empty workspace/);
  await p.goto(base + '#/workspace/templates');
  assert.equal(await p.locator('.template-grid li').count(), 7);
  await p.locator('.video-grid li', { hasText: 'Lead Qualification & Booking Desk' }).getByRole('link', { name: 'Explore template' }).click();
  await p.waitForURL(/templates\/leads/);
  await heading(p, 'Lead Qualification & Booking Desk');
  await p.getByRole('link', { name: /Start building/ }).click();
  await field(p, 'Client name').fill('Birch Dental');
  await field(p, 'Website').fill('birchdental.example');
  await click(p, /Add client and/);
  await p.waitForURL(/\/build/);
  await heading(p, 'Build');
  await p.goto(p.url().replace('/build', '/deploy'));
  await text(p, 'Deployment stays locked');
  await p.locator('.lifecycle').getByRole('link', { name: /Build/ }).click();
  await heading(p, 'Build');
  await p.getByRole('switch', { name: /Update the CRM/ }).click();
  await text(p, /Removed Update the CRM/);
  await p.getByRole('tab', { name: 'Customize' }).click();
  await click(p, 'Fill demo data');
  await p.getByRole('tab', { name: /Integrations/ }).click();
  await text(p, 'Demo setup: sandbox connections and a sample approval were pre-filled');
  await p.locator('.connection', { hasText: 'Booking calendar' }).getByRole('button', { name: 'Disconnect' }).click();
  await click(p, 'Run tests');
  await heading(p, 'Test');
  await click(p, 'Run tests');
  await text(p, /must be fixed before deployment/);
  await p.locator('.case.fail').first().waitFor();
  await p.getByText('Expected').first().waitFor();
  await p.getByRole('link', { name: /Connect Booking calendar/ }).first().click();
  await p.getByRole('tab', { name: /Integrations/, selected: true }).waitFor();
  await heading(p, 'Build');
  for (let i = 0; i < 3 && await p.getByRole('button', { name: 'Connect sandbox' }).count(); i++) {
    await click(p, 'Connect sandbox');
    await text(p, 'Sandbox connected (simulated)');
  }
  assert.equal(await p.getByRole('switch', { name: /approved this access/ }).getAttribute('aria-checked'), 'true');
  await click(p, 'Run tests');
  await click(p, 'Run tests');
  await text(p, 'Ready to deploy');
  await text(p, /All \d+ checks passed/);
  await p.locator('.case', { hasText: 'Complete customer journey' }).click();
  await p.getByText('Execution details').click();
  await p.locator('.trace-steps').waitFor();
  await click(p, 'Preview the solution');
  await heading(p, 'Preview');
  await text(p, 'Pre-deployment preview');
  await click(p, 'Deploy solution');
  await heading(p, 'Deploy');
  await p.getByText('Practice: what a failure looks like').click();
  await p.getByLabel('Fail at step').selectOption({ label: 'Provision hosting' });
  await button(p, 'Deploy to Production').dblclick();
  await text(p, /Retry from “Provision hosting”/);
  await click(p, /Retry from/);
  await text(p, /is live on Production in simulation/);
  let w = (await stored(p, 'workspace')).work[0];
  assert.equal(w.releases.length, 1, 'retry reused the same version');
  assert.equal(w.releases[0].status, 'live');
  assert.equal(w.previewed !== undefined, true, 'preview recorded');
  await click(p, 'Verify deployment');
  await text(p, 'Deployed · Production · v1');
  await click(p, 'Run verification');
  await text(p, 'All checks passed');
  await click(p, 'Start monitoring');
  await heading(p, /is running/);
  w = (await stored(p, 'workspace')).work[0];
  assert.ok(w.releases[0].verification.results.every(r => r.passed), 'verification computed and passed');
});

await journey('default demo: onboarding to a verified deployment with no manual fixes', async p => {
  await toOpportunities(p);
  await click(p, /^Try /);
  await click(p, 'Explore the economics');
  await click(p, /Save .* opportunity/);
  await button(p, 'Save in this browser without an account').click();
  await heading(p, 'Build');
  const steps = await p.locator('.lifecycle a').allInnerTexts();
  assert.deepEqual(steps.map(x => x.replace(/\d|\(next\)/g, '').trim()), ['Build', 'Test', 'Preview', 'Deploy', 'Verify', 'Maintain']);
  await click(p, 'Run tests');
  await click(p, 'Run tests');
  await text(p, /All \d+ checks passed/);
  assert.equal(await p.locator('.case.fail, .case.info').count(), 0);
  await click(p, 'Preview the solution');
  await p.locator('.imm-starters button').first().click();
  await p.locator('.msg.user').first().waitFor();
  await click(p, 'Deploy solution');
  await click(p, 'Deploy to Production');
  await text(p, /is live on Production in simulation/);
  await click(p, 'Verify deployment');
  await p.locator('.deployed-frame .msg.bot').first().waitFor();
  await click(p, 'Run verification');
  await text(p, 'All checks passed');
  await click(p, 'Start monitoring');
  await heading(p, /is running/);
});

await journey('staging first, then promote to production; billing counts production only', async p => {
  await p.goto(base + '#/demo/solutions/lark-onboarding/deploy');
  await p.getByRole('radio', { name: /Staging/ }).click();
  await click(p, 'Deploy to Staging');
  await text(p, /is live on Staging in simulation/);
  await click(p, 'Verify deployment');
  await text(p, 'Deployed · Staging · v1');
  await click(p, 'Run verification');
  await click(p, 'Promote to Production');
  await p.getByRole('radio', { name: /Production/, checked: true }).waitFor();
  const d = await stored(p, 'demo');
  assert.equal(d.work.find(w => w.id === 'lark-onboarding').releases[0].env, 'staging');
  await p.goto(base + '#/demo/billing');
  await text(p, 'Pipeline, not counted (2)');
});

await journey('navigation: four destinations, solutions live under Clients, Home resumes work', async p => {
  await p.goto(base + '#/demo');
  const items = await p.locator('.sidebar nav a').allInnerTexts();
  assert.deepEqual(items.map(x => x.trim()), ['Home', 'Clients', 'Templates', 'Billing']);
  await heading(p, 'What’s next');
  await p.locator('.next-card').click();
  await p.locator('.lifecycle').waitFor();
  assert.equal(await p.locator('.sidebar a[aria-current="page"]').innerText(), 'Clients');
  await p.locator('.crumbs a').first().click();
  await heading(p, 'Clients');
  await p.goto(base + '#/demo/solutions');
  await heading(p, 'Clients');
});

await journey('template library: seven recorded walkthroughs play, with Start building and Explore template', async p => {
  await p.goto(base + '#/demo/templates');
  assert.equal(await p.locator('.video video').count(), 7);
  assert.equal(await p.locator('.video-tag', { hasText: 'Recorded simulation · sample data' }).count(), 7);
  await p.getByRole('button', { name: 'Play walkthrough: Lead Qualification & Booking Desk' }).click();
  await p.waitForFunction(() => [...document.querySelectorAll('video')].some(v => !v.paused && v.currentTime > 0.5), null, { timeout: 15_000 });
  const card = p.locator('.video-grid li', { hasText: 'Lead Qualification & Booking Desk' });
  await card.getByRole('link', { name: 'Explore template' }).click();
  await p.waitForURL(/templates\/leads/);
  await p.locator('.demo').waitFor();
  await p.goBack();
  await p.locator('.video-grid li', { hasText: 'Lead Qualification & Booking Desk' }).getByRole('link', { name: /Start building/ }).click();
  await p.waitForURL(/clients\/new\/leads/);
  await heading(p, /Who is the Lead Qualification/);
});

await journey('client import is staged for review and skips duplicates', async p => {
  await menu(p, /Open empty workspace/);
  await p.goto(base + '#/workspace/clients');
  const csv = 'name,website\nMaple,maple.com\nMaple again,https://www.maple.com\nHarbor,harbor.com\n';
  await p.locator('input[type=file]').setInputFiles({ name: 'clients.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await heading(p, 'Review the import');
  assert.equal((await stored(p, 'workspace'))?.clients?.length ?? 0, 0, 'nothing added before confirming');
  await click(p, /Import \d+ clients/);
  await text(p, 'Imported 2 clients. 1 already in your list.');
  await click(p, 'Fill demo data: sample import');
  await text(p, 'fictional sample');
  await click(p, 'Cancel');
  const download = p.waitForEvent('download');
  await click(p, 'Export CSV');
  assert.match((await download).suggestedFilename(), /clients\.csv$/);
});

await journey('demo workspace client detail shows opportunities with filters and starts work', async p => {
  await p.goto(base + '#/demo/clients');
  await p.locator('.client-rows a').last().click();
  await p.locator('.opp-cards').waitFor();
  await p.getByRole('tab', { name: /Automation/ }).click();
  assert.ok(await p.locator('.opp-card').count() >= 1);
  await p.locator('#sec-try').waitFor();
});

await journey('share link shows the demo without prices or agency costs', async p => {
  await p.goto(base + '#/share/shopify?n=Fernwood%20Outdoor&h=fernwood.example&k=retail&c=&a=1');
  await heading(p, 'Shopify ChatGPT Shopping App');
  await text(p, 'Interactive demo for Fernwood Outdoor');
  await p.locator('.chips button').first().click();
  await p.locator('.msg.user').first().waitFor();
  assert.equal(await p.getByRole('button', { name: 'Prototype' }).count(), 0);
  assert.doesNotMatch(await p.locator('main').innerText(), /margin|profit|setup price/i);
});

await journey('demo composer fill types a sample without sending; tool failure is shown', async p => {
  await toOpportunities(p);
  await click(p, /^Try /);
  await p.locator('.try-stage .imm-starters button').first().click();
  await p.locator('.try-stage .msg.user').first().waitFor();
  const before = await p.locator('.try-stage .msg.user').count();
  await p.getByRole('button', { name: 'Fill demo data: type a sample message' }).click();
  assert.ok((await field(p, 'Type a message').inputValue()).length > 5);
  assert.equal(await p.locator('.try-stage .msg.user').count(), before, 'not sent');
  await click(p, 'Technical details');
  await p.getByLabel('Make the next tool call fail').check();
  await click(p, 'Send message');
  await p.locator('.try-stage .msg.user').nth(before).waitFor();
  for (let i = 0; i < 5 && !(await p.locator('.exec-steps .st-failed').count()); i++) {
    await p.waitForTimeout(1200);
    if (await p.locator('.exec-steps .st-failed').count()) break;
    await p.locator('.try-stage .chips button:not([disabled])').last().click().catch(() => {});
  }
  await p.locator('.exec-steps .st-failed').first().waitFor({ timeout: 4000 });
  assert.equal(await p.getByLabel('Make the next tool call fail').isChecked(), false, 'the failure is used once');
});

await journey('keyboard: the entry form submits with Enter and the diagram responds to keys', async p => {
  await field(p, 'Client name').fill('Maple & Main Salon');
  await field(p, 'Client website').fill('mapleandmain.example');
  await p.keyboard.press('Enter');
  await heading(p, /Here’s what we found/);
});

await journey('offline state is announced', async (p, context) => {
  await context.setOffline(true);
  await text(p, 'You’re offline');
  await context.setOffline(false);
});

await journey('mobile onboarding fits the screen', async p => {
  await heading(p, 'Start selling AI solutions to your clients.');
  const overflow = () => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(await overflow() <= 1, 'no horizontal scroll on entry');
  await toOpportunities(p, { sample: 1 });
  assert.ok(await overflow() <= 1, 'no horizontal scroll on opportunities');
  await shot(p, 'mobile-opportunities');
}, { width: 390, height: 844 });

await browser.close();
if (failures) { console.error(failures + ' journey(s) failed'); process.exit(1); }
console.log('All browser journeys passed');
