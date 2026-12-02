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
    console.error('FAIL', name, '\n  ', error.message.split('\n').slice(0, 4).join('\n   '));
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
  await heading(p, /We’ve analyzed/);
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
  await text(p, 'WeKan');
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
  await heading(p, 'We’ve analyzed Maple & Main Salon');
  await text(p, 'Fictional example site');
  await text(p, 'Takes bookings or appointments');
  await p.reload();
  await heading(p, 'We’ve analyzed Maple & Main Salon');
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
  assert.equal(await p.locator('.emerging, .q-feedback').count(), 0, 'no side panel or repeated feedback');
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
  assert.equal(await p.getByRole('tablist', { name: 'Filter opportunities' }).count(), 1, 'one filter row');
  await p.locator('.opp-card.lead').waitFor();
  await text(p, 'Missed inquiries could mean missed bookings.');
  await text(p, 'Observed');
  await text(p, 'Our hypothesis');
  await click(p, 'Yes, sounds right');
  await p.locator('[aria-label="1 of 5 sections completed"]').waitFor();

  await scrollTo(p, 'sec-how');
  assert.ok(await p.locator('.journey .js').count() >= 3, 'business view is a customer journey');
  assert.equal(await p.locator('.flow').count(), 0);
  await p.getByRole('radio', { name: 'Technical view' }).first().click();
  await text(p, 'MCP server');
  await p.locator('.flow-row:not(:disabled)').nth(1).click();
  await p.locator('.flow-inspect').waitFor();
  assert.equal(await p.locator('.journey').count(), 0, 'the views are different, not relabelled');
  await p.getByRole('radio', { name: 'Business view' }).first().click();

  await scrollTo(p, 'sec-understand');
  await p.locator('.qa-item > summary').nth(0).click();
  await p.locator('.qa-item > summary').nth(6).click();
  assert.equal(await p.locator('.qa-item').count(), 7, 'seven questions');
  await p.locator('.qa-item').nth(6).locator('.more summary').click();
  await text(p, 'Industry pack');

  await scrollTo(p, 'sec-ask');
  const capsNow = async () => { const d = (await stored(p, 'onboarding')).draft; return d.caps[d.templateId]; };
  await p.locator('.suggestions .chip').first().click();
  await text(p, 'Scripted helper');
  await click(p, 'Preview impact');
  await text(p, 'Customer journey');
  const before = await capsNow();
  assert.ok(!before || before.includes('book'), 'previewing changes nothing');
  await click(p, 'Apply change');
  await text(p, 'Applied:');
  assert.ok(!(await capsNow()).includes('book'), 'apply removes the capability');
  await scrollTo(p, 'sec-how');
  await text(p, 'Leaves details for a call back');
  await scrollTo(p, 'sec-ask');
  await click(p, 'Undo');
  assert.ok((await capsNow()).includes('book'), 'undo restores it');
  assert.equal(await p.locator('.applied').count(), 0);

  await scrollTo(p, 'sec-try');
  await p.getByRole('switch', { name: /behind the scenes/ }).click();
  await p.locator('#sec-try .chips button').first().click();
  await p.locator('#sec-try .msg.user').first().waitFor();
  await p.locator('.exec-step').first().waitFor();
  await text(p, 'Simulated trace');
  await text(p, 'No recorded video yet');
  await p.locator('#sec-try .chips button').first().click().catch(() => {});
  await shot(p, 'onboarding-opportunity');

  const opp = await stored(p, 'onboarding');
  const tid = opp.draft.templateId;
  assert.ok(opp.draft.progress[tid].done.includes('problem'));

  await click(p, 'Explore the economics');
  await heading(p, /The numbers for Maple & Main Salon/);
  await text(p, 'It costs you');
  await text(p, 'You keep');
  assert.equal(await p.locator('.module-head').first().isVisible(), false, 'advanced economics starts closed');
  await p.locator('.advanced > summary').click();
  await text(p, 'Published rate');
  await text(p, 'Illustrative');
  const monthly = field(p, 'Monthly price');
  await monthly.fill('0');
  await text(p, 'At this price you lose');
  await monthly.fill('450');
  await click(p, 'Review what you’ve built');

  await heading(p, /Look what you’ve discovered in just|Here’s what you’ve put together/);
  await text(p, 'What remains');
  await text(p, 'Nothing is deployed yet');
  assert.equal(await p.getByRole('dialog').count(), 0, 'sign-in appears only from the CTA');
  await click(p, 'Ship it to your client');
  await heading(p, 'Choose an account');
  await text(p, 'Prototype sign-in: nothing is sent to Google');
  await p.keyboard.press('Escape');
  await text(p, 'Your work is kept in this browser');
  await click(p, 'Ship it to your client');
  await p.locator('.g-account').first().click();
  await heading(p, 'One last thing');
  assert.equal(await field(p, 'Agency name').inputValue(), 'Alder Studio', 'prefilled from the account');
  // interruption: reload keeps the registration
  await p.reload();
  await click(p, 'Ship it to your client');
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
  await p.locator('[aria-label="0 of 5 sections completed"]').waitFor();
  await cards.nth(0).click();
  await p.locator('[aria-label="1 of 5 sections completed"]').waitFor();
  const d = (await stored(p, 'onboarding')).draft;
  assert.equal(Object.values(d.progress).filter(x => x.done.length).length, 1);
});

await journey('local save without an account, and the session timer reflects measured time', async p => {
  await toOpportunities(p);
  await click(p, 'Explore the economics');
  await p.mouse.move(300, 300);
  await p.waitForTimeout(2300);
  await click(p, 'Review what you’ve built');
  await heading(p, /Look what you’ve discovered in just \d+ seconds/);
  await text(p, 'Measured active time in this browser');
  await click(p, 'Ship it to your client');
  await button(p, 'Save in this browser without an account').dblclick();
  await text(p, 'Saved to your workspace');
  const saved = await stored(p, 'onboarding');
  assert.equal(saved.work.length, 1);
  assert.equal(saved.account.method, 'local');
});

await journey('a homepage that cannot be read falls back to questions, then no match is reported honestly', async p => {
  await field(p, 'Client name').fill('Quiet Co');
  await field(p, 'Their website').fill('quiet.example');
  await click(p, 'Find opportunities');
  await heading(p, /We couldn’t read quiet.example/);
  await button(p, 'Try again').waitFor();
  await click(p, 'Continue');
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
  await field(p, 'Their website').fill('hollowbay.example');
  await click(p, 'Find opportunities');
  await click(p, 'Continue');
  await field(p, 'Your own answer').fill('Missed calls every evening and stale leads');
  await click(p, 'Continue');
  const c = (await stored(p, 'onboarding')).draft.client;
  assert.match(Object.values(c.answers)[0], /^custom:/);
});

await journey('restart keeps saved records; the three prototype states stay isolated', async p => {
  await click(p, 'Fill demo data');
  await click(p, 'Find opportunities');
  await heading(p, /We’ve analyzed/);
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

await journey('demo maintain: incident recovery stays simulated', async p => {
  await p.goto(base + '#/demo/solutions/harbor-requests/maintain');
  await text(p, 'Approvals delayed');
  await click(p, 'Reconnect (simulated)');
  await click(p, 'Run health check');
  await text(p, 'Incident resolved');
});

await journey('template-first build, blocked tests, recovery and idempotent deployment', async p => {
  await menu(p, /Open empty workspace/);
  await p.goto(base + '#/workspace/templates');
  assert.equal(await p.locator('.template-grid li').count(), 7);
  await p.getByRole('link', { name: /Lead Qualification & Booking Desk/ }).click();
  await heading(p, 'Lead Qualification & Booking Desk');
  await click(p, /Use for a client/).catch(() => p.getByRole('link', { name: /Use for a client/ }).click());
  await field(p, 'Client name').fill('Birch Dental');
  await field(p, 'Website').fill('birchdental.example');
  await click(p, /Add client and/);
  await p.waitForURL(/explore/);
  await p.goto(p.url().replace('/explore', '/deploy'));
  await text(p, 'Deployment stays locked');
  await p.getByRole('link', { name: /Build/ }).first().click();
  await heading(p, 'Build');
  await click(p, 'Fill demo data');
  await p.getByRole('switch', { name: /Update the CRM/ }).click();
  await text(p, /Removed Update the CRM/);
  await click(p, 'Run tests');
  await heading(p, 'Test');
  await click(p, 'Run tests');
  await text(p, /must be fixed before deployment/);
  await p.getByRole('link', { name: /Connect Booking calendar/ }).first().click();
  await heading(p, 'Build');
  for (let i = 0; i < 3 && await p.getByRole('button', { name: 'Connect sandbox' }).count(); i++) {
    await click(p, 'Connect sandbox');
    await text(p, 'Sandbox connected (simulated)');
  }
  await p.getByRole('switch', { name: /approved this access/ }).click();
  await click(p, 'Run tests');
  await click(p, 'Run tests');
  await text(p, 'Ready to deploy');
  await click(p, 'Review deployment');
  await p.getByText('Practice: what a failure looks like').click();
  await p.getByLabel('Fail at step').selectOption({ label: 'Provision hosting' });
  await button(p, 'Deploy solution').dblclick();
  await text(p, /Retry from “Provision hosting”/);
  await click(p, /Retry from/);
  await text(p, /is live in simulation/);
  const w = (await stored(p, 'workspace')).work[0];
  assert.equal(w.releases.length, 1, 'retry reused the same version');
  assert.equal(w.releases[0].status, 'live');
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
  await p.getByRole('tab', { name: /All/ }).click();
  assert.equal(await p.locator('.opp-card').count(), 7);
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
  await scrollTo(p, 'sec-try');
  await p.getByRole('switch', { name: /behind the scenes/ }).click();
  const before = await p.locator('#sec-try .msg.user').count();
  await p.getByRole('button', { name: 'Fill demo data: type a sample message' }).click();
  assert.ok((await field(p, 'Type a message').inputValue()).length > 5);
  assert.equal(await p.locator('#sec-try .msg.user').count(), before, 'not sent');
  await p.getByLabel('Make the next tool call fail').check();
  await click(p, 'Send message');
  await p.locator('#sec-try .msg.user').nth(before).waitFor();
  for (let i = 0; i < 5 && !(await p.locator('.exec-steps .st-failed').count()); i++) {
    await p.waitForTimeout(1200);
    if (await p.locator('.exec-steps .st-failed').count()) break;
    await p.locator('#sec-try .chips button:not([disabled])').last().click().catch(() => {});
  }
  await p.locator('.exec-steps .st-failed').first().waitFor({ timeout: 4000 });
  assert.equal(await p.getByLabel('Make the next tool call fail').isChecked(), false, 'the failure is used once');
});

await journey('keyboard: the entry form submits with Enter', async p => {
  await field(p, 'Client name').fill('Maple & Main Salon');
  await field(p, 'Their website').fill('mapleandmain.example');
  await p.keyboard.press('Enter');
  await heading(p, /We’ve analyzed/);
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
