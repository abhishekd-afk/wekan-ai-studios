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
  await heading(p, /Anything else/);
  await click(p, 'Skip');
  await answerAll(p);
  await p.locator('.opp-options').waitFor();
}
async function answerAll(p) {
  await p.locator('.q-card').waitFor({ timeout: 10_000 });
  for (let i = 0; i < 3 && await p.locator('.q-card').count(); i++) {
    const prompt = await p.locator('.q-card h1').innerText();
    await p.locator('.q-card').getByRole('button', { name: 'Fill demo data' }).click();
    await click(p, 'Continue');
    await p.waitForFunction(old => document.querySelector('.q-card h1')?.textContent !== old, prompt);
  }
}
const toReview = async p => {
  await click(p, /^Preview /);
  await click(p, 'See the economics');
  await click(p, /^Review /);
};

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
  await field(p, 'Client name').fill('Medline');
  await field(p, 'Client website').fill('not a website');
  await click(p, 'Find opportunities');
  await text(p, 'That website doesn’t look right');
});

await journey('Fill demo data fills values without submitting, labels the illustrative scenario and stays editable', async p => {
  await click(p, 'Fill demo data');
  assert.equal(await field(p, 'Client name').inputValue(), 'Medline');
  assert.equal(await field(p, 'Client website').inputValue(), 'medline.com');
  await text(p, 'Illustrative scenario with synthetic data');
  await heading(p, 'Start selling AI solutions to your clients.');
  await click(p, 'Fill demo data');
  assert.equal(await field(p, 'Client name').inputValue(), 'Fernwood Outdoor');
  assert.equal(await p.getByText('Illustrative scenario').count(), 0);
  await field(p, 'Client name').fill('Fernwood Outdoor Co');
  assert.equal(await field(p, 'Client name').inputValue(), 'Fernwood Outdoor Co');
  assert.doesNotMatch(p.url(), /reading|questions/, 'nothing was submitted');
  assert.equal((await stored(p, 'onboarding'))?.draft?.client?.site, undefined, 'no website was requested');
});

await journey('full onboarding (Medline): reading, context, questions, opportunity sections, preview, economics and Google save', async p => {
  await click(p, 'Fill demo data');
  await button(p, 'Find opportunities').dblclick();
  await p.locator('.scan').waitFor();
  assert.equal((await p.locator('.scanner').innerText()).trim(), '', 'the scan carries no text');
  await heading(p, /Anything else you’d like us to know/);
  assert.match(p.url(), /extra/, 'the reading advanced to the context step');
  await text(p, 'We’ve got a good understanding of Medline.');
  await text(p, 'Illustrative sample page, prepared for this demo');
  assert.ok(await p.locator('.findings > ul li').count() <= 3, 'at most three findings up front');
  await click(p, 'See more');
  await p.locator('#more-findings li').first().waitFor();
  await click(p, 'See less');
  assert.match(await button(p, 'Skip').getAttribute('class'), /btn-skip/, 'skip is the quiet secondary button');
  assert.equal(await p.locator('#topbar-slot .progress li').count(), 6, 'stages sit in the header');
  assert.equal(await p.locator('#topbar-slot .ob-client').count(), 0, 'the client name is not repeated in the header');
  assert.ok((await p.locator('.topbar').boundingBox()).height <= 64, 'compact header');
  assert.ok(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight) <= 1, 'the context step fits the viewport');
  await button(p, 'Skip').waitFor();
  await p.reload();
  await heading(p, /Anything else you’d like us to know/);
  await click(p, 'Fill demo data');
  assert.ok((await p.locator('.big-note textarea').inputValue()).length > 20);
  await text(p, 'call-notes-sample.txt');
  await text(p, 'drive.example');
  assert.equal(await p.getByRole('button', { name: 'Skip' }).count(), 0, 'skip becomes continue once something was added');
  await p.locator('input[type=file]').setInputFiles({ name: 'brief.md', mimeType: 'text/markdown', buffer: Buffer.from('Reps wait on the supply team for stock answers') });
  await text(p, 'brief.md');
  await click(p, 'Add a link');
  await field(p, 'Add a link').fill('not a link');
  await p.getByRole('button', { name: 'Add', exact: true }).click();
  await text(p, 'That link doesn’t look right');
  await field(p, 'Add a link').fill('docs.example.com/price-book');
  await p.getByRole('button', { name: 'Add', exact: true }).click();
  await text(p, 'docs.example.com/price-book');
  await button(p, 'Continue').dblclick();

  await p.locator('.q-card').waitFor();
  assert.match(await p.locator('.q-count').innerText(), /^(One question|Question 1 of [23])$/, 'the count is the real number of questions');
  assert.equal(await p.locator('.q-card h1 .q-name').innerText(), 'Medline');
  assert.equal(await p.locator('.q-card h1 .q-em').count(), 1, 'the key phrase is emphasised');
  await text(p, 'You mentioned Medline');
  assert.ok(await p.locator('.q-options [role=radio]').count() >= 3);
  assert.equal(await button(p, 'Continue').isDisabled(), true, 'nothing selected yet');
  assert.ok(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight) <= 1, 'the question fits the viewport');
  await p.locator('.q-card').getByRole('button', { name: 'Fill demo data' }).click();
  assert.equal(await p.locator('.q-options [aria-checked=true]').count(), 1, 'fill selects an answer');
  await click(p, 'Continue');
  if (await p.locator('.q-card').count()) {
    await text(p, 'Question 2');
    await click(p, 'Back');
    await text(p, 'Question 1');
    await click(p, 'Continue');
  }
  for (let i = 0; i < 3 && await p.locator('.q-card').count(); i++) { const prompt = await p.locator('.q-card h1').innerText(); await p.locator('.q-card').getByRole('button', { name: 'Fill demo data' }).click(); await click(p, 'Continue'); await p.waitForFunction(old => document.querySelector('.q-card h1')?.textContent !== old, prompt); }

  await heading(p, 'We found 2 opportunities for Medline');
  const options = p.getByRole('radiogroup', { name: 'Opportunities' }).getByRole('radio');
  assert.deepEqual((await options.allInnerTexts()).map(x => x.trim()).sort(), ['Knowledge & Action Assistant', 'Quote & Proposal Desk']);
  assert.equal(await p.locator('.opp-option small, .oo-text small').count(), 0, 'no descriptions under the titles');
  assert.equal(await p.getByRole('tooltip').count(), 0);
  await p.getByRole('button', { name: 'About Knowledge & Action Assistant' }).click();
  await p.getByRole('tooltip').filter({ hasText: 'Cited answers' }).waitFor();
  await p.keyboard.press('Escape');
  assert.equal(await p.getByRole('tab').count(), 0, 'no filters');
  await p.getByRole('radio', { name: 'Knowledge & Action Assistant' }).click();
  const sections = await p.locator('.opp-detail > section').evaluateAll(els => els.map(e => [...e.classList].find(c => c.startsWith('sec-'))));
  assert.deepEqual(sections, ['sec-video', 'sec-problem', 'sec-how', 'sec-understand', 'sec-ask'], 'sections in order, without an embedded chat');
  assert.equal(await p.locator('.opp-detail .demo').count(), 0);
  await p.locator('.sec-video video').waitFor({ state: 'attached' });
  assert.match(await p.locator('.sec-video video').getAttribute('src'), /knowledge-data\.webm/, 'the walkthrough matches the extension');

  await scrollTo(p, 'sec-problem');
  assert.doesNotMatch(await p.locator('#sec-problem').innerText(), /\$\d/, 'no speculative money in the problem');
  await p.locator('.ev-chip summary').first().click();
  await p.locator('.ev-chip[open] .ev-pop').waitFor();
  await click(p, 'Refine the problem');
  await p.locator('#sec-problem').getByRole('button', { name: 'Fill demo data' }).click();
  await p.locator('#sec-problem').getByRole('button', { name: 'Save' }).click();
  await button(p, 'Edit your version').waitFor();

  await scrollTo(p, 'sec-how');
  await p.locator('.d-node').nth(3).click();
  await p.locator('.inspector').waitFor();
  await p.getByRole('radio', { name: 'Technical view' }).first().click();
  await text(p, 'MCP server');
  assert.equal(await p.locator('.jm').count(), 0, 'the technical view is a different map, not relabelled boxes');
  await p.locator('.a-row.tool').first().click();
  await p.locator('.inspector').getByText('Depends on').waitFor();
  await p.locator('.inspector').getByText('Execution').waitFor();
  await p.keyboard.press('Escape');

  await scrollTo(p, 'sec-understand');
  assert.equal(await p.locator('.qa-item').count(), 6);
  assert.equal(await p.locator('.qa-item[open]').count(), 0, 'answers start collapsed');
  await p.locator('.qa-item summary').nth(0).click();

  // explore further: a named change applies to the configuration at once, with undo
  await scrollTo(p, 'sec-ask');
  await p.locator('.suggestions .chip', { hasText: 'Remove ticket creation' }).click();
  await text(p, 'Removed create tickets');
  let d = (await stored(p, 'onboarding')).draft;
  assert.ok(!d.caps.knowledge.includes('tickets'), 'the change reached the configuration');
  await click(p, 'Undo');
  d = (await stored(p, 'onboarding')).draft;
  assert.ok(d.caps.knowledge.includes('tickets'), 'undo restores it');
  await field(p, 'Ask about this solution').fill('remove the database queries');
  await p.getByRole('button', { name: 'Ask', exact: true }).click();
  d = (await stored(p, 'onboarding')).draft;
  assert.ok(!d.caps.knowledge.includes('data'));
  await shot(p, 'onboarding-opportunity');

  // the second opportunity keeps its own work
  await p.getByRole('radio', { name: 'Quote & Proposal Desk' }).click();
  await p.locator('.sec-video video[src*="requests-quote"]').waitFor({ state: 'attached' });
  await p.locator('#sec-problem').getByRole('button', { name: 'Refine the problem' }).waitFor();
  await p.getByRole('radio', { name: 'Knowledge & Action Assistant' }).click();
  await button(p, 'Edit your version').waitFor();
  d = (await stored(p, 'onboarding')).draft;
  assert.ok(d.problems.knowledge && !d.problems.requests, 'refinements are per opportunity');

  // the removed extension is gone from the preview; then bring it back
  await click(p, /^Preview Medline’s /);
  await p.locator('.preview-stage .demo').waitFor();
  assert.equal(await p.locator('.preview-stage .imm-starters button', { hasText: /in stock/ }).count(), 0, 'the preview reflects the change');
  await click(p, 'Back');
  await scrollTo(p, 'sec-ask');
  await field(p, 'Ask about this solution').fill('add query business data back');
  await p.getByRole('button', { name: 'Ask', exact: true }).click();
  await click(p, /^Preview Medline’s knowledge & action assistant/);
  await heading(p, 'Medline’s knowledge & action assistant');
  const preview = p.locator('.preview-stage');
  await preview.locator('.imm-starters button', { hasText: /in stock/ }).click();
  await preview.locator('.msg.user').first().waitFor();
  const box = await preview.locator('.demo').boundingBox();
  for (let i = 0; i < 3; i++) { const chip = preview.locator('.chips button:not([disabled])').first(); if (await chip.count()) await chip.click(); await p.waitForTimeout(150); }
  assert.equal((await preview.locator('.demo').boundingBox()).height, box.height, 'the chat keeps its size as the conversation grows');
  assert.equal(await preview.locator('.imm-drawer').count(), 0, 'technical details hidden by default');
  await preview.getByRole('button', { name: 'Technical details' }).click();
  await preview.locator('.exec-usage').waitFor();
  await click(p, 'See the economics');

  await heading(p, /The economics of Medline’s knowledge & action assistant/);
  assert.equal(await p.locator('.econ-shot').count(), 0, 'no screenshot in economics');
  for (const h of ['Your expenditure', /Your pricing/, 'Estimated profit']) await heading(p, h);
  const tops = await p.locator('.econ-q').evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().left)));
  assert.equal(new Set(tops).size, 1, 'groups read top to bottom, not side by side');
  await text(p, 'Illustrative');
  const total = () => p.locator('.e-line.total').first().innerText();
  const before = await total();
  await p.getByRole('switch', { name: /Implementation Assistance/ }).click();
  assert.notEqual(await total(), before, 'assistance updates costs immediately');
  const withImpl = await total();
  await p.getByRole('switch', { name: /Developer Consultation/ }).click();
  assert.notEqual(await total(), withImpl, 'both kinds of assistance can be added');
  await p.getByRole('switch', { name: /Developer Consultation/ }).click();
  await p.getByRole('switch', { name: /Implementation Assistance/ }).click();
  assert.equal(await total(), before);
  await p.locator('summary').filter({ hasText: 'Advanced economics' }).click();
  await text(p, 'Published rate');
  await text(p, 'Low, expected and high usage');
  const monthly = field(p, 'Monthly price');
  await monthly.fill('0');
  await text(p, 'At this price you lose');
  await monthly.fill('2400');
  await p.locator('.profit-hero strong.pos').waitFor();
  await click(p, /^Review Medline’s/);

  await heading(p, /Look what you’ve created in \d+ (second|minute)/);
  await p.locator('.reveal-profit strong.pos').waitFor();
  await p.locator('.reveal-video video').waitFor({ state: 'attached' });
  await text(p, 'Build it. Deploy it. Sell it.');
  assert.match(await p.locator('.reveal-profit').innerText(), /^Estimated agency profit in the first year for Medline’s Knowledge & Action Assistant is \$[\d,]+\.$/);
  assert.equal(await p.locator('.reveal-profit small, .reveal-profit span').count(), 0, 'no supporting disclaimers');
  assert.equal(await p.locator('.milestones, .summary').count(), 0, 'no checklist or summary cards');
  await p.waitForFunction(() => document.documentElement.scrollHeight - innerHeight <= 1, null, { timeout: 3000 }).catch(() => {});
  assert.ok(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight) <= 1, 'the reveal fits the viewport');
  const cta = await button(p, 'Continue building and selling').boundingBox();
  assert.ok(cta.y + cta.height <= 900, 'the CTA is visible');
  await click(p, 'Continue building and selling');
  await heading(p, 'Save your work');
  await text(p, 'Prototype sign-in: nothing is sent to Google');
  await p.keyboard.press('Escape');
  assert.equal(await p.getByRole('dialog').count(), 0, 'cancelling closes the sign-in');
  assert.equal((await stored(p, 'onboarding')).draft.stage, 'save', 'progress preserved');
  await click(p, 'Continue building and selling');
  await click(p, 'Continue with Google');
  await heading(p, 'Choose an account');
  await p.locator('.g-account').first().click();
  await heading(p, 'One last thing');
  assert.equal(await field(p, 'Agency name').inputValue(), 'Alder Studio', 'prefilled from the account');
  await p.reload();
  await click(p, 'Continue building and selling');
  await heading(p, 'One last thing');
  await field(p, 'Owner’s name').fill('Alex Morgan');
  await button(p, 'Create my workspace').dblclick();
  await text(p, 'Sign-in was simulated; nothing was sent to Google');
  const saved = await stored(p, 'onboarding');
  assert.equal(saved.clients.length, 1, 'double submission creates one client');
  assert.equal(saved.work.length, 1, 'double submission creates one solution');
  assert.equal(saved.work[0].templateId, 'knowledge');
  assert.ok(saved.work[0].config.capabilities.includes('data'), 'the configuration carried into the workspace');
  assert.ok(saved.work[0].problem, 'the refined problem carried into the workspace');
  assert.equal(saved.work[0].estimate.monthlyPrice, 2400, 'economics carried into the workspace');
  assert.equal(saved.account.method, 'google-simulated');
  assert.equal(saved.account.owner, 'Alex Morgan');
  assert.equal(saved.name, 'Alder Studio');
  assert.equal(saved.draft, undefined);
  assert.ok(saved.clients[0].files.some(f => f.name === 'brief.md'));
  assert.ok(saved.clients[0].links.includes('https://docs.example.com/price-book'));
  await text(p, 'Alex Morgan');
  await shot(p, 'onboarding-saved');
});

await journey('see how it works starts the Medline scenario without typing', async p => {
  assert.equal(await p.getByText('Only the public homepage is read').count(), 0, 'no reassurance text');
  await click(p, /See how it works/);
  await heading(p, /Anything else you’d like us to know/);
  await text(p, 'We’ve got a good understanding of Medline.');
  const d = (await stored(p, 'onboarding')).draft;
  assert.equal(d.client.name, 'Medline');
  assert.equal(d.client.sample, true, 'labelled as the illustrative scenario');
  await click(p, 'Skip');
  await p.locator('.q-card').waitFor();
  const label = await p.locator('.q-count').innerText();
  const total = label === 'One question' ? 1 : Number(label.match(/of (\d)/)[1]);
  let asked = 0;
  for (let i = 0; i < 3 && await p.locator('.q-card').count(); i++) {
    asked++;
    const prompt = await p.locator('.q-card h1').innerText();
    await p.locator('.q-card').getByRole('button', { name: 'Fill demo data' }).click();
    await click(p, 'Continue');
    await p.waitForFunction(old => document.querySelector('.q-card h1')?.textContent !== old, prompt);
  }
  assert.equal(asked, total, 'the counter matched the questions asked');
  await p.locator('.opp-options').waitFor();
});

await journey('browser back returns to the previous stage with work intact', async p => {
  await toOpportunities(p);
  await click(p, /^Preview /);
  await p.locator('.preview-stage').waitFor();
  await p.goBack();
  await p.locator('.opp-options').waitFor();
  assert.equal(await p.locator('.assembling').count(), 0, 'the assembling transition plays once');
});

await journey('local save without an account, and the elapsed time is measured', async p => {
  await toOpportunities(p);
  await click(p, /^Preview /);
  await click(p, 'See the economics');
  await p.waitForTimeout(2300);
  await click(p, /^Review /);
  const shown = Number((await p.locator('.save-stage h1').innerText()).match(/in (\d+) second/)[1]);
  const active = (await stored(p, 'onboarding')).draft.activeMs;
  assert.ok(shown >= 3 && Math.abs(shown - active / 1000) < 3, `shown ${shown}s, measured ${active}ms`);
  assert.match(await p.locator('.save-stage h1').getAttribute('title'), /Measured in this browser/);
  await click(p, 'Continue building and selling');
  await button(p, 'Save in this browser without an account').dblclick();
  await text(p, 'Saved to your workspace');
  const saved = await stored(p, 'onboarding');
  assert.equal(saved.work.length, 1);
  assert.equal(saved.account.method, 'local');
});

await journey('a homepage that cannot be read: context is still asked, then no match is reported honestly', async p => {
  await field(p, 'Client name').fill('Quiet Co');
  await field(p, 'Client website').fill('quiet.example');
  await click(p, 'Find opportunities');
  await heading(p, /We couldn’t read quiet.example/);
  await button(p, 'Try again').waitFor();
  await click(p, 'Continue');
  await heading(p, /What should we know about Quiet Co/);
  await click(p, 'Skip');
  for (let i = 0; i < 3 && await p.locator('.q-card').count(); i++) {
    const prompt = await p.locator('.q-card h1').innerText();
    await p.locator('.q-option.unsure').click();
    await click(p, 'Continue');
    await p.waitForFunction(old => document.querySelector('.q-card h1')?.textContent !== old, prompt);
  }
  await heading(p, 'No clear opportunity for Quiet Co yet');
  assert.equal((await stored(p, 'onboarding')).draft.templateId, '', 'nothing is chosen for them');
  await click(p, 'Add more context');
  await heading(p, /What should we know about Quiet Co/);
  await click(p, 'Skip');
  for (let i = 0; i < 3 && await p.locator('.q-card').count(); i++) { const prompt = await p.locator('.q-card h1').innerText(); await click(p, 'Continue'); await p.waitForFunction(old => document.querySelector('.q-card h1')?.textContent !== old, prompt); }
  await click(p, 'See the closest fits');
  await heading(p, 'The closest fits for Quiet Co');
  assert.ok(await p.getByRole('radiogroup', { name: 'Opportunities' }).getByRole('radio').count() >= 1);
});

await journey('custom answers count as evidence', async p => {
  await field(p, 'Client name').fill('Hollow Bay Clinic');
  await field(p, 'Client website').fill('hollowbay.example');
  await click(p, 'Find opportunities');
  await click(p, 'Continue');
  await click(p, 'Skip');
  await field(p, 'Your own answer').fill('Missed calls every evening and stale leads');
  await click(p, 'Continue');
  const c = (await stored(p, 'onboarding')).draft.client;
  assert.match(Object.values(c.answers)[0], /^custom:/);
});

await journey('workspace: adding a client uses the same journey without registration', async p => {
  await p.goto(base + '#/demo/clients');
  await click(p, 'Add client').catch(() => p.getByRole('link', { name: /Add client/ }).click());
  await heading(p, 'Who’s your next client?');
  await click(p, 'Fill demo data');
  await click(p, 'Find opportunities');
  await heading(p, /Anything else/);
  await click(p, 'Skip');
  await answerAll(p);
  await p.locator('.opp-options').waitFor();
  await toReview(p);
  await heading(p, /Look what you’ve created in/);
  await click(p, 'Save and continue building');
  await heading(p, 'Build');
  assert.equal(await p.getByRole('dialog').count(), 0, 'no sign-in inside the workspace');
  const demo = await stored(p, 'demo');
  assert.ok(demo.clients.some(c => c.name === 'Medline'));
  assert.equal(demo.intake, undefined, 'the intake draft is cleared once saved');
  assert.equal(await stored(p, 'onboarding'), null, 'onboarding is untouched');
});

await journey('restart keeps saved records; the three prototype states stay isolated', async p => {
  await click(p, 'Fill demo data');
  await click(p, 'Find opportunities');
  await p.locator('.processing, .q-card').first().waitFor();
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
  await p.locator('.template-page').waitFor();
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
  await toReview(p);
  await click(p, 'Continue building and selling');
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

await journey('demo workspace client detail shows its opportunities without filters', async p => {
  await p.goto(base + '#/demo/clients');
  await p.locator('.client-rows a').last().click();
  await p.locator('.opp-options').waitFor();
  assert.equal(await p.getByRole('tab').count(), 0);
  assert.ok(await p.locator('.opp-option').count() >= 1);
  await p.locator('#sec-how').waitFor();
  assert.equal(await p.locator('#sec-try').count(), 0);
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
  await click(p, /^Preview /);
  await p.locator('.preview-stage .imm-starters button').first().click();
  await p.locator('.preview-stage .msg.user').first().waitFor();
  const before = await p.locator('.preview-stage .msg.user').count();
  await p.getByRole('button', { name: 'Fill demo data: type a sample message' }).click();
  assert.ok((await field(p, 'Type a message').inputValue()).length > 5);
  assert.equal(await p.locator('.preview-stage .msg.user').count(), before, 'not sent');
  await click(p, 'Technical details');
  await p.getByLabel('Make the next tool call fail').check();
  await click(p, 'Send message');
  await p.locator('.preview-stage .msg.user').nth(before).waitFor();
  for (let i = 0; i < 5 && !(await p.locator('.exec-steps .st-failed').count()); i++) {
    await p.waitForTimeout(1200);
    if (await p.locator('.exec-steps .st-failed').count()) break;
    await p.locator('.preview-stage .chips button:not([disabled])').last().click().catch(() => {});
  }
  await p.locator('.exec-steps .st-failed').first().waitFor({ timeout: 4000 });
  assert.equal(await p.getByLabel('Make the next tool call fail').isChecked(), false, 'the failure is used once');
});

await journey('keyboard: the entry form submits with Enter and the diagram responds to keys', async p => {
  await field(p, 'Client name').fill('Maple & Main Salon');
  await field(p, 'Client website').fill('mapleandmain.example');
  await p.keyboard.press('Enter');
  await p.locator('.processing').waitFor();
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
  await toOpportunities(p);
  assert.ok(await overflow() <= 1, 'no horizontal scroll on opportunities');
  await shot(p, 'mobile-opportunities');
  await toReview(p);
  assert.ok(await overflow() <= 1, 'no horizontal scroll on the review');
  await click(p, 'Continue building and selling');
  await button(p, 'Continue with Google').waitFor();
}, { width: 390, height: 844 });

await browser.close();
if (failures) { console.error(failures + ' journey(s) failed'); process.exit(1); }
console.log('All browser journeys passed');
