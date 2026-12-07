import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const screenshots = process.env.SCREENSHOT_DIR;
if (screenshots) await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome') });
let failures = 0;
const only = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
const desktop = { width: 1440, height: 900 }, mobile = { width: 390, height: 844 };
async function journey(name, run, viewport = desktop) {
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
const menu = async (p, item) => { await click(p, /^Prototype/); await p.getByRole('menuitem', { name: item }).click(); };
const stored = (p, mode) => p.evaluate(m => JSON.parse(localStorage.getItem('agency-kit-v8:' + m) ?? 'null'), mode);
const shot = async (p, name) => {
  if (!screenshots) return;
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(screenshots, name + '.png'), fullPage: true });
};
const field = (p, label) => p.getByLabel(label, { exact: false }).first();
const overflowX = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const overflowY = p => p.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
const fits = (p, message) => p.waitForFunction(() => document.documentElement.scrollHeight - innerHeight <= 1, null, { timeout: 2000 }).catch(async () => assert.fail(message + ': ' + await overflowY(p) + ' px'));
const dock = p => p.locator('.step-dock .btn-primary').first();
/** Long required reviews (scope, revision review) confirm only once their end has been shown. */
async function readToEnd(p) {
  const end = p.locator('.rte34');
  if (!(await end.count())) return;
  await end.evaluate(e => e.scrollIntoView({ block: 'end' }));
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await p.locator('.step-dock .btn-primary[aria-disabled="true"]').waitFor({ state: 'detached', timeout: 3000 });
}

const xp = p => p.locator('dialog.xp-dialog[open]');
const actions = p => p.locator('.st-actions, .st-continue');
const action = (p, name) => actions(p).getByRole('button', { name });
const nudge = p => p.locator('.st-nudge .btn-primary');

/** Client entry through to the opportunities screen: Fill demo data (Star Health) or the sample client (Medline). */
async function toOpportunities(p, { sample = false } = {}) {
  if (sample) await click(p, /Try a sample client/);
  else { await click(p, 'Fill demo data'); await click(p, 'Find opportunities'); }
  await pastReading(p);
  await p.locator('.st-opp .st-preview').waitFor();
}
/** Opens the selected opportunity's full-screen experience. */
async function openExperience(p) {
  await action(p, /Experience the product/).click();
  await xp(p).locator('.xp').waitFor();
}
const closeExperience = async p => { await xp(p).locator('.xp-tools').getByRole('button', { name: 'Close', exact: true }).click(); await p.locator('dialog.xp-dialog[open]').waitFor({ state: 'detached' }).catch(() => {}); };
/** Past the analysis and the understanding screen, whether or not the homepage could be read. */
async function pastReading(p) {
  await p.locator('.st-know, .proc-card h1').first().waitFor({ timeout: 10_000 });
  if (!(await p.locator('.st-know').count())) await click(p, 'Continue');
  await p.locator('.st-know').waitFor();
  await nudge(p).click();
}
/** Starts the experience and reaches a result with the product's own controls. */
async function runExperience(p) {
  const x = xp(p);
  const start = x.getByRole('button', { name: /Let’s begin/ });
  if (await start.count()) await start.click();
  await x.locator('.xp.act-try').waitFor();
  const starters = x.locator('.xp-app-slot .cs-starters button');
  if (await starters.count()) await starters.first().click();
  else { await x.locator('.btn-run:not([disabled])').first().click(); return; }
  const form = x.locator('.xp-app-slot form.sw-enquiry');
  if (await form.waitFor({ timeout: 1500 }).then(() => true, () => false)) {
    await fillEnquiry(form);
    await form.getByRole('button', { name: /Send enquiry/ }).click();
    await x.locator('.sw-day button').first().click();
    await x.locator('.sw-confirm .app-btn').first().click();
  }
}
/** Answers every required question of a blank enquiry: the first choice in each group, the first city. */
async function fillEnquiry(form) {
  for (const g of await form.locator('[role=radiogroup]').all()) await g.getByRole('radio').first().click();
  for (const sel of await form.locator('select').all()) await sel.selectOption({ index: 1 });
}
/** Onboarding with the sample client (Medline), one run, then a local save into the project. */
async function toProject(p) {
  await toOpportunities(p, { sample: true });
  await openExperience(p);
  await runExperience(p);
  await xp(p).locator('.xp.act-try').waitFor({ timeout: 8000 });
  await closeExperience(p);
  await action(p, /Continue/).click();
  await heading(p, 'Your first AI solution preview is ready.');
  await click(p, 'Continue with this opportunity');
  await click(p, 'Save in this browser without an account');
  await p.locator('.project').waitFor();
  return p.url().match(/projects\/([^/?]+)/)[1];
}
const emphasis = async p => Object.fromEntries(await Promise.all([['experience', /Experience the product/], ['why', 'Why this solution?'], ['continue', /Continue/]].map(async ([k, name]) => [k, /btn-primary/.test(await action(p, name).getAttribute('class')) ? 'primary' : 'secondary'])));

/* ---------------- Onboarding ---------------- */

await journey('entry: WeKan AI Studios with the official logo, website only, the signature visual, the technology credit, prototype controls, invalid website', async p => {
  await heading(p, 'Sell AI solutions to your clients.');
  assert.equal(await p.title(), 'WeKan AI Studios');
  await p.locator('.st-hero .brand[aria-label="WeKan AI Studios"] svg.brand-logo').waitFor();
  assert.equal(await p.locator('.st-hero .brand-logo path').count(), 7, 'the official mark and lettering, without a generated logo');
  assert.equal(await p.locator('main input').count(), 1, 'website only');
  await text(p, 'Enter a client’s website. Discover what you can build and sell.');
  assert.equal(await field(p, 'Enter your client’s website').getAttribute('placeholder'), 'Enter your client’s website');
  await button(p, 'Find opportunities').waitFor();
  await text(p, 'No AI expertise or sign-up required to explore.');
  assert.equal(await p.locator('main').getByText(/No client in mind/).count(), 0, 'the sample-client line is gone from the hero');
  await p.locator('#topbar-fill').getByRole('button', { name: 'Try a sample client' }).waitFor();
  await p.locator('svg.eo[role="img"]').waitFor();
  const body = await p.locator('body').innerText();
  assert.doesNotMatch(body, /Weekend|80,000|deployments|Trusted by engineers|testimonial|AI Kit/i, 'old brand, statistics and badges are gone');
  await text(p, 'Trusted by');
  assert.match(await p.locator('.st-trusted').innerText(), /NitroStack customers/, 'the logos stay attributed to NitroStack');
  const logos = p.locator('.lc-track:not([aria-hidden]) img');
  assert.equal(await logos.count(), 8, 'the NitroStack customer logos');
  assert.equal(await p.locator('.lc-track[aria-hidden="true"]').count(), 1, 'the loop copy is hidden from assistive technology');
  assert.ok(await p.evaluate(() => [...document.querySelectorAll('.lc-track:not([aria-hidden]) img')].every(i => i.complete && i.naturalWidth > 0 && Math.abs(i.width / i.height - i.naturalWidth / i.naturalHeight) < 0.05)), 'logos load at their own proportions');
  assert.ok(await p.evaluate(() => getComputedStyle(document.querySelector('.lc-track img')).filter.includes('grayscale')), 'logos are monochrome');
  assert.equal(await p.locator('.lc-toggle').isVisible(), false, 'with reduced motion the logos stand still and need no pause control');
  const hidden = () => p.locator('.lc-toggle').evaluate(e => e.getBoundingClientRect().width <= 1);
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.lc-track')).animationName), 'none');
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.lc-track')).animationPlayState), 'running', 'the logos move slowly');
  assert.ok(await hidden(), 'no visible playback control');
  await p.locator('.lc-toggle').focus(); await p.keyboard.press('Enter');
  await button(p, 'Play logo carousel').waitFor();
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.lc-track')).animationPlayState), 'paused', 'and can be paused');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  assert.ok(await p.evaluate(() => { const r = document.querySelector('svg.eo').getBoundingClientRect(); return r.width >= 230 && r.width <= 320 && r.height >= 70 && r.height <= 96; }), 'the enquiry illustration carries the intro without crowding the form');
  await p.waitForFunction(() => { const strip = document.querySelector('.st-proof').getBoundingClientRect(); return strip.bottom <= innerHeight + 1 && document.documentElement.scrollHeight - innerHeight <= 1; }, null, { timeout: 2000 })
    .catch(async () => assert.fail('the logo strip is fully visible without scrolling: ' + await p.evaluate(() => `strip bottom ${document.querySelector('.st-proof').getBoundingClientRect().bottom}, page ${document.documentElement.scrollHeight}, viewport ${innerHeight}`)));
  assert.ok(await p.evaluate(() => { const r = document.querySelector('.st-form').getBoundingClientRect(); return r.width >= 440 && r.width <= 500; }), 'the input is 440–500px wide');
  assert.ok(await p.evaluate(() => { const b = document.querySelector('.st-cta').getBoundingClientRect(); return b.height >= 52 && b.height <= 58; }), 'the CTA is about 56px tall');
  await click(p, 'Prototype controls');
  const items = await p.getByRole('menuitem').allInnerTexts();
  assert.deepEqual(items.map(x => x.split('\n')[0]), ['Restart onboarding', 'Open empty workspace', 'Load populated demo workspace']);
  await p.keyboard.press('Escape');
  await click(p, 'Find opportunities');
  await text(p, 'Add your client’s website.');
  await field(p, 'Enter your client’s website').fill('not a website');
  await click(p, 'Find opportunities');
  await text(p, 'That website doesn’t look right');
  await fits(p, 'the introduction fits the viewport');
  await shot(p, 'desktop-00-intro');
});

await journey('Fill demo data is a small top-bar utility: it fills Star Health without submitting and stays editable', async p => {
  const fill = p.locator('.topbar #topbar-fill').getByRole('button', { name: 'Fill demo data' });
  await fill.click();
  assert.equal(await field(p, 'Enter your client’s website').inputValue(), 'starhealth.in');
  assert.doesNotMatch(p.url(), /start/, 'nothing was submitted');
  assert.equal((await stored(p, 'onboarding'))?.draft?.client?.site, undefined, 'no website was requested');
  await field(p, 'Enter your client’s website').fill('starhealth.in/health-insurance');
  assert.equal(await field(p, 'Enter your client’s website').inputValue(), 'starhealth.in/health-insurance');
});

await journey('the sample client is Medline', async p => {
  await click(p, /Try a sample client/);
  await heading(p, 'Here’s what we learned about Medline.');
  await text(p, 'Illustrative page summary prepared for this demo');
  assert.deepEqual(await p.locator('.st-findings strong').allInnerTexts(), ['What Medline does', 'A large catalogue with stock to check', 'Prices come from contracts']);
  await nudge(p).click();
  await heading(p, 'Here’s what you could offer Medline.');
});

await journey('full onboarding (Star Health): prepared analysis, findings, editor, opportunities, the freely explored product, why, the reveal and Google sign-in', async p => {
  await click(p, 'Fill demo data');
  await button(p, 'Find opportunities').dblclick();
  assert.equal(await p.locator('.rd-scan').count(), 0, 'prepared data is not delayed to show a scan');
  await heading(p, 'Here’s what we learned about Star Health.');
  assert.equal(await p.locator('.q-card, .q-option').count(), 0, 'no questionnaire');
  assert.deepEqual(await p.locator('.st-findings strong').allInnerTexts(), ['Health cover for every life stage', 'Buying starts with a conversation', 'Cashless care across India'], 'at most three findings, each with a title');
  assert.equal(await p.locator('.st-findings .st-f-ico svg').count(), 3, 'each finding has an icon');
  assert.equal(await p.locator('.st-findings .card, .st-findings article').count(), 0, 'no card per finding');
  await text(p, 'Summary of starhealth.in’s public homepage, prepared for this demo on 6 Dec 2026');
  await text(p, 'There’s an interesting opportunity here.');
  await nudge(p).filter({ hasText: 'See what you can sell' }).waitFor();
  assert.equal(await p.locator('dialog.ed2[open]').count(), 0, 'the editor is closed by default');
  await fits(p, 'the understanding step fits the viewport');
  await p.locator('.rs.rz').waitFor();
  assert.equal(await p.locator('.st-findings li.on').count(), 3, 'reduced motion shows every finding at once');
  assert.equal(await p.locator('.st-findings .ty34-caret').count(), 0, 'no caret once typed');
  await shot(p, 'desktop-01-understanding');

  await click(p, 'Edit or add information');
  const ed = p.locator('dialog.ed2[open]');
  for (const name of [/^Client$/, /What we found/, /Add information/]) await ed.getByRole('tab', { name }).waitFor();
  assert.equal(await ed.getByRole('tab', { name: /What we found/ }).getAttribute('aria-selected'), 'true');
  assert.equal(await ed.locator('.ed2-panel input, .ed2-panel textarea').count(), 0, 'findings are read-only until edited');
  assert.ok(await ed.locator('.ed2-found li').count() > 3, 'every finding is listed in the editor');
  assert.ok(await ed.locator('.ed2-found a[href="https://www.starhealth.in/"]').count() >= 3, 'each finding links to its source');
  await ed.getByRole('button', { name: 'Edit finding 3' }).click();
  await ed.getByRole('textbox', { name: 'Finding 3', exact: true }).fill('Cashless hospitalisation at network hospitals, with claims handled in-house.');
  await ed.getByRole('tab', { name: /Add information/ }).click();
  await ed.getByLabel(/Notes about/).fill('api key sk-abcdefgh12345');
  await ed.locator('.ed-warn.alert').waitFor();
  await ed.getByLabel(/Notes about/).fill('Ask how callback requests are handled today.');
  for (const name of ['Attach a document', 'Include a link']) await ed.getByRole('button', { name }).waitFor();
  for (const name of ['Cancel', 'Save changes']) await ed.locator('.ed2-foot').getByRole('button', { name }).waitFor();
  await ed.getByRole('button', { name: 'Save changes' }).click();
  await text(p, 'Cashless hospitalisation at network hospitals, with claims handled in-house.');
  await text(p, 'including what you added');
  let d = (await stored(p, 'onboarding')).draft;
  assert.ok(d.client.findings?.length, 'corrections are kept');
  await nudge(p).click();

  await heading(p, 'Here’s what you could offer Star Health.');
  const picker = p.locator('.st-opt');
  assert.deepEqual(await picker.allInnerTexts(), ['Lead Qualification & Consultation Desk', 'Policy Knowledge Assistant'], 'the strongest match comes first');
  assert.equal(await p.locator('.st-opt[aria-checked=true]').innerText(), 'Lead Qualification & Consultation Desk', 'selected by default');
  assert.equal(await p.locator('.st-opt svg').count(), 0, 'no checkmarks');
  const sel = await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.st-opt.on')); const o = getComputedStyle(document.querySelector('.st-opt:not(.on)')); return { bg: s.backgroundImage, shadow: s.boxShadow, color: s.color, lift: s.transform, plain: o.backgroundImage }; });
  assert.equal((sel.bg.match(/linear-gradient/g) || []).length >= 2, true, 'selection is a glass face over a layered ember edge');
  assert.doesNotMatch(sel.bg, /rgb\((\d|[1-5]\d), (\d|[1-5]\d), (\d|[1-5]\d)\)/, 'never a black fill');
  assert.match(sel.shadow, /inset/, 'with inner illumination');
  assert.notEqual(sel.bg, sel.plain, 'distinct from the unselected option');
  await text(p, 'For Star Health, ');
  await p.locator('.st-preview .app-preview[inert] .cs-starters').waitFor();
  assert.equal(await p.locator('.st-preview .app-preview .sw-enquiry').count(), 0, 'the preview starts clean: no prefilled widget');
  assert.deepEqual(await emphasis(p), { experience: 'primary', why: 'secondary', continue: 'secondary' }, 'experience it first');
  assert.doesNotMatch(await p.locator('main').innerText(), /margin|profit|setup price|\/mo\b|staff hours/i, 'no economics in onboarding');
  await fits(p, 'the opportunities step fits the viewport');
  await shot(p, 'desktop-02-opportunities');

  await openExperience(p);
  const x = xp(p);
  await x.locator('.xp.act-scene').waitFor();
  const intro = x.getByRole('dialog', { name: 'You’re exploring health insurance for your family.' });
  await intro.waitFor();
  await intro.getByText('Experience how an AI assistant could understand your requirements and help you reach the right advisor.').waitFor();
  assert.deepEqual((await intro.locator('button').allInnerTexts()).map(t => t.trim()).filter(Boolean), ['Let’s begin'], 'one action, plus a discreet close');
  await intro.getByRole('button', { name: 'Close' }).waitFor();
  assert.equal(await x.locator('.brand, .xp-acts').count(), 0, 'product shell has no marketing header or progress');
  assert.equal(await x.locator('.xi').count(), 0, 'the technical view is hidden by default');
  assert.equal(await x.locator('.xp-app-slot[inert]').count(), 1, 'the product waits for the context');
  await intro.getByRole('button', { name: /Let’s begin/ }).click();
  await x.locator('.xp.act-try').waitFor();
  assert.equal(await x.locator('.xp-app-slot .cs-user, .xp-app-slot .sw-enquiry, .xp-app-slot .sw-cal').count(), 0, 'a clean start: no prefilled conversation or widgets');
  await x.locator('.xp-app-slot .cs-starters').getByRole('button', { name: /Find cover for my family/ }).click();
  for (const name of ['Guided walkthrough', 'Technical view', 'Restart', 'Close']) await x.getByRole('button', { name, exact: true }).first().waitFor();
  assert.equal(await x.getByRole('button', { name: /See the business impact/ }).count(), 0, 'no way out before a meaningful completion');
  const form = x.getByRole('form', { name: 'Enquiry' });
  await form.getByRole('radio', { name: /My parents/ }).click();
  await form.getByRole('button', { name: 'More people' }).click();
  await form.getByRole('radio', { name: '₹25 lakh' }).click();
  await form.locator('select').selectOption({ index: 1 });
  assert.equal(await form.getByRole('button', { name: /Send enquiry/ }).isDisabled(), true, 'nothing is sent until every required answer is given');
  await form.getByRole('radio', { name: 'This week' }).click();
  await form.getByRole('button', { name: /Send enquiry/ }).click();
  await x.locator('.cs-user', { hasText: 'My parents' }).waitFor();
  await x.locator('.sw-cal', { hasText: 'Arjun Mehta' }).waitFor();
  await x.locator('.sw-cal').waitFor();
  await x.locator('.pp', { hasText: 'My parents' }).waitFor();
  // The finish line is a confirmed consultation, however few messages it takes: here enquiry → time → confirm.
  assert.equal(await x.locator('.xp-scenario').innerText(), 'Goal: Confirm a consultation');
  assert.equal(await x.getByRole('button', { name: /See the business impact/ }).count(), 0, 'the enquiry alone is not the finish line');
  await x.locator('.sw-cal').last().locator('.sw-day button').first().click();
  await x.getByRole('alertdialog', { name: 'Book this consultation?' }).waitFor();
  assert.equal(await x.getByRole('button', { name: /See the business impact/ }).count(), 0, 'choosing a time is not a completion');
  await x.locator('.sw-confirm .app-btn').first().click();
  await x.locator('.sw-ticket').waitFor();
  await x.getByRole('button', { name: /See the business impact/ }).waitFor();
  await p.waitForTimeout(1900);
  assert.equal(await x.locator('.xp.act-try').count(), 1, 'a completed action never terminates exploration');
  await x.getByRole('button', { name: 'Technical view', exact: true }).click();
  await x.locator('.xi').getByText('book_consultation').first().waitFor();
  assert.doesNotMatch(await x.locator('.xi').innerText(), /api[_-]?key|secret|bearer|password/i, 'no credentials in the technical view');
  await x.getByRole('button', { name: 'Technical view', exact: true }).click();
  await x.getByRole('button', {name:/See the business impact/}).click();
  await x.locator('.xp.act-outcome').waitFor();
  await x.getByRole('heading', { name: 'A customer enquiry became a qualified consultation.' }).waitFor();
  assert.equal(await x.locator('.imp31-value').count(), 1, 'one concise value statement');
  assert.match(await x.locator('.imp31-value').innerText(), /advisor receives a qualified customer/i);
  await x.locator('.af-wrap.ran', { hasText: 'Arjun Mehta' }).waitFor();
  assert.deepEqual(await x.locator('.xp-outcome button').allInnerTexts(), ['See the comparison'], 'the outcome scene has exactly one action');
  await x.getByRole('button', {name:/See the comparison/}).click();
  await x.locator('.xp.act-compare').waitFor({ timeout: 6000 });
  assert.equal(await x.locator('.tx34').count(), 1, 'comparison is only shown after requesting it');
  await x.getByText('Illustrative, not a measurement of Star Health’s current workflow.').waitFor();
  assert.deepEqual(await x.locator('.tx34-slips li b').allInnerTexts(), ['Enquiry', 'Collect information', 'Qualify', 'Route to an advisor']);
  assert.equal(await x.locator('.tx34-stats').first().innerText().then(t => t.replace(/\s+/g, ' ').trim()), '4 steps 3 hand-offs', 'steps and hand-offs follow the conventional process');
  assert.deepEqual(await x.locator('.tx34-node b').allInnerTexts(), ['Enquiry', 'Qualified consultation'], 'customer enquiry → qualified consultation');
  assert.deepEqual(await x.locator('.tx34-folded > span').allInnerTexts(), ['Collect information', 'Qualify', 'Route to an advisor'], 'the middle steps are folded into the assistant');
  assert.match(await x.locator('.tx34-person').innerText(), /advisors give the advice/i, 'the human responsibility is kept');
  assert.equal(await x.locator('.tx34-gain').count(), 1, 'one closing statement');
  assert.equal(await x.locator('.tx34-gain .hl34').count(), 1, 'one selective highlight');
  const words = (await x.locator('.tx34').innerText()).split(/\s+/).length;
  assert.ok(words < 80, 'a mostly visual comparison: ' + words + ' words');
  assert.doesNotMatch(await x.locator('.xp-outcome').innerText(), /\d+\s?%|saved|faster/i, 'no speculative savings');
  assert.deepEqual(await x.locator('.xp-foot button').allInnerTexts(), ['Back to product', 'Close'], 'exactly two ways on');
  assert.equal(await x.locator('.xp-foot .btn-primary').innerText(), 'Close', 'Close is the primary way on');
  await shot(p, 'desktop-03-experience');
  await x.locator('.xp-foot').getByRole('button', { name: 'Close', exact: true }).click();
  await p.locator('dialog.xp-dialog[open]').waitFor({ state: 'detached' }).catch(() => {});
  assert.deepEqual(await emphasis(p), { experience: 'secondary', why: 'primary', continue: 'secondary' }, 'then understand why');

  await action(p, 'Why this solution?').click();
  const why = p.locator('dialog.xo[open]');
  await why.locator('.why-hero h3').waitFor();
  for (const h of ['Why it may fit Star Health', 'What changes for the business', 'How the solution works', 'Requirements, integrations and limitations', 'Frequently asked questions']) await why.getByRole('heading', { name: h }).waitFor();
  assert.equal(await why.locator('.why-nav').count(), 0, 'no section navigation in the header');
  assert.deepEqual((await why.locator('.xo-head button').allInnerTexts()).map(x => x.trim()).filter(Boolean), ['Ask about this solution'], 'the header keeps only Ask (and Close)');
  await why.getByRole('button', { name: 'Back to opportunities' }).waitFor();
  assert.ok(await why.locator('.why-obs li').count() <= 2, 'the website findings are not repeated in full');
  await why.locator('.tx34').waitFor();
  assert.equal(await why.locator('.xo-assistant').count(), 0, 'the assistant is collapsed by default');
  await why.getByRole('button', { name: 'Ask about this solution' }).click();
  const share = await p.evaluate(() => document.querySelector('.xo-assistant').getBoundingClientRect().width / document.querySelector('.xo-body').getBoundingClientRect().width);
  assert.ok(share >= 0.18 && share <= 0.3, 'the assistant opens in a narrow panel: ' + share.toFixed(2));
  await shot(p, 'desktop-04-why');
  await p.keyboard.press('Escape');
  await p.locator('dialog.xo[open]').waitFor({ state: 'detached' }).catch(() => {});
  assert.deepEqual(await emphasis(p), { experience: 'secondary', why: 'secondary', continue: 'primary' }, 'then continue');

  await picker.filter({ hasText: 'Policy Knowledge Assistant' }).click();
  await picker.filter({ hasText: 'Lead Qualification' }).click();
  await openExperience(p);
  await xp(p).locator('.xp.act-try').waitFor({ timeout: 2000 });
  await closeExperience(p);
  d = (await stored(p, 'onboarding')).draft;
  assert.deepEqual(d.selected, ['leads'], 'the one selected opportunity is kept');
  await action(p, /Continue/).dblclick();

  await heading(p, 'Your first AI solution preview is ready.');
  await text(p, 'Now, make it client-ready.');
  await p.locator('.rv-object .pe.kind-consult.ran').waitFor();
  assert.ok(await p.locator('.rv-object svg text').count() <= 1, 'the emblem is wordless apart from the client initial');
  assert.equal(await p.locator('.portrait, .pt-nav, .project-nav').count(), 0, 'no portrait or project navigation');
  assert.equal(await p.locator('.rv-id').innerText(), 'Star Health · Lead Qualification & Consultation Desk');
  await text(p, 'Sign in to refine, prepare and sell it to your client.');
  assert.equal(await p.locator('main video').count(), 0, 'no final video');
  assert.doesNotMatch(await p.locator('main').innerText(), /margin|profit|price|In just \d|seconds\b/i, 'no pricing or elapsed-time headline');
  await fits(p, 'the reveal fits the viewport');
  await shot(p, 'desktop-05-reveal');
  await click(p, 'Continue with this opportunity');
  await text(p, 'Sign in to continue');
  await click(p, 'Continue with Google');
  await text(p, 'Simulated Google sign-in');
  await p.locator('.g-account').first().click();
  await click(p, 'Continue to the project');
  await p.locator('.project').waitFor();
  assert.match(p.url(), /#\/saved\/projects\/[^/]+\/discover\/client\?welcome/);
  await heading(p, 'Let’s get Star Health ready.');
  await text(p, 'Your preview came with you, so most of this is done.');
  assert.match(await p.locator('.p27-carried').innerText(), /what we read from starhealth\.in/, 'Path A says what carried over');
  assert.equal(await field(p, 'Website').inputValue(), 'starhealth.in', 'nothing already known is asked again');
  assert.equal(await field(p, 'Client name').inputValue(), 'Star Health');
  const saved = await stored(p, 'onboarding');
  assert.equal(saved.projects.length, 1);
  const client = saved.clients[0];
  assert.equal(client.name, 'Star Health');
  assert.ok(client.findings.some(x => x.text.startsWith('Cashless hospitalisation at network hospitals')), 'corrected findings carried over');
  assert.match(client.note, /callback requests/, 'added context carried over');
  assert.ok(saved.projects[0].playground.leads, 'the session carried over');
  assert.equal(saved.account.method, 'google-simulated', 'sign-in is labelled as simulated');
  await shot(p, 'desktop-06-project');
  await dock(p).click();
  await p.waitForURL(/discover\/(questions|understanding)/);
  assert.ok((await stored(p, 'onboarding')).projects[0].clientConfirmed, 'confirming the details is recorded');
});

await journey('a corrected client name is kept; back and refresh keep the work; repeated clicks advance once', async p => {
  await click(p, 'Fill demo data');
  await click(p, 'Find opportunities');
  await heading(p, 'Here’s what we learned about Star Health.');
  await click(p, 'Edit or add information');
  const ed = p.locator('dialog.ed2[open]');
  await ed.getByRole('tab', { name: /^Client$/ }).click();
  await ed.getByLabel('Client name').fill('Star Health Insurance');
  await ed.getByRole('button', { name: 'Save changes' }).click();
  await heading(p, 'Here’s what we learned about Star Health Insurance.');
  await nudge(p).click();
  await heading(p, 'Here’s what you could offer Star Health Insurance.');
  await p.goBack();
  await heading(p, 'Here’s what we learned about Star Health Insurance.');
  await p.goForward();
  await openExperience(p);
  await runExperience(p);
  await xp(p).locator('.xp.act-try').waitFor();
  await p.reload();
  await openExperience(p);
  await xp(p).locator('.xp.act-try').waitFor();
  assert.equal((await stored(p, 'onboarding')).draft.stage, 'opportunities');
});

await journey('the experience: guided walkthrough performs the real steps, pauses, resumes and restarts; closing keeps the session', async p => {
  await toOpportunities(p);
  await openExperience(p);
  const x = xp(p);
  await x.getByRole('button', { name: /Let’s begin/ }).click();
  await x.getByRole('button', { name: 'Guided walkthrough', exact: true }).click();
  await x.locator('.cs-user').first().waitFor({ timeout: 4000 });
  await x.getByRole('button', { name: 'Pause' }).click();
  const at = await x.locator('.cs-log > *').count();
  await p.waitForTimeout(1500);
  assert.equal(await x.locator('.cs-log > *').count(), at, 'nothing happens while paused');
  await x.getByRole('button', { name: 'Resume' }).click();
  await x.locator('.sw-ticket', { hasText: 'Consultation booked' }).waitFor({ timeout: 12_000 });
  assert.equal(await x.locator('.xp.act-try').count(), 1, 'walkthrough leaves the product open');
  await x.getByRole('button', {name:/See the business impact/}).click();
  await x.locator('.af-wrap.ran').waitFor();
  await x.getByRole('button', {name:/See the comparison/}).click();
  await x.getByRole('button', { name: 'Back to product' }).click();
  await x.locator('.xp.act-try').waitFor();
  assert.ok(await x.locator('.sw-ticket').count() > 0, 'back to product keeps the session');
  await p.keyboard.press('Escape');
  await p.locator('dialog.xp-dialog[open]').waitFor({ state: 'detached' });
  await openExperience(p);
  await x.locator('.xp.act-try').waitFor();
  assert.equal(await x.locator('.cs-user').count() > 0, true, 'reopening keeps the session');
  await x.getByRole('button', { name: 'Restart', exact: true }).first().click();
  await x.locator('.xp.act-try').waitFor();
  assert.equal(await x.locator('.cs-user').count(), 0, 'restart clears the session');
});

await journey('interrupted sign-in keeps everything and can be resumed or skipped', async p => {
  await toOpportunities(p);
  await action(p, /Continue/).click();
  await click(p, 'Continue with this opportunity');
  await click(p, 'Continue with Google');
  await p.locator('.g-account').first().click();
  await p.keyboard.press('Escape');
  await p.reload();
  await heading(p, 'Your first AI solution preview is ready.');
  await click(p, 'Continue with this opportunity');
  await text(p, 'One last thing');
  await field(p, 'Agency name').waitFor();
  await p.keyboard.press('Escape');
  const d = (await stored(p, 'onboarding')).draft;
  assert.equal(d.registration.step, 'details');
  assert.ok(d.selected.length >= 1, 'the kept opportunity survives');
});

await journey('no runs: the reveal shows a prepared preview and claims no execution', async p => {
  await toOpportunities(p);
  await action(p, /Continue/).click();
  await heading(p, 'Your first AI solution preview is ready.');
  await p.locator('.rv-object .pe.prepared').waitFor();
  await text(p, 'Prepared preview · not run');
  assert.ok(await p.locator('.rv-object svg text').count() <= 1);
  assert.doesNotMatch(await p.locator('.st-reveal').innerText(), /booked|confirmed|executed|success/i);
  assert.equal(await p.getByText('Result from your session').count(), 0);
});

await journey('a homepage that cannot be read: the name comes from the address, the editor adds context, closest fits are honest', async p => {
  await field(p, 'Enter your client’s website').fill('quiet.example');
  await click(p, 'Find opportunities');
  await heading(p, /We couldn’t read quiet.example/);
  await button(p, 'Try again').waitFor();
  await click(p, 'Continue');
  await heading(p, /What should we know about Quiet\?/);
  await nudge(p).click();
  await heading(p, 'The closest fits for Quiet.');
  await text(p, 'Nothing on the website points clearly to one solution');
  await click(p, 'Edit or add information');
  await heading(p, /What should we know about Quiet/);
  await click(p, 'Edit or add information');
  const ed = p.locator('dialog.ed2[open]');
  assert.equal(await ed.getByRole('tab', { name: /Add information/ }).getAttribute('aria-selected'), 'true', 'with nothing found, the editor opens on Add information');
  await ed.getByLabel(/Notes about/).fill('Approvals for purchase orders wait in email.');
  await ed.getByRole('button', { name: 'Save changes' }).click();
  await nudge(p).click();
  await heading(p, 'Here’s what you could offer Quiet.');
  assert.equal(await p.locator('.st-opt').first().innerText(), 'Request & Approval Desk', 'added context changes the match');
});

await journey('technical view: an injected failure is shown on a named system, used once, and does not move the story on', async p => {
  await toOpportunities(p, { sample: true });
  await openExperience(p);
  const x = xp(p);
  await x.getByRole('button', { name: /Let’s begin/ }).click();
  await x.getByRole('button', { name: 'Technical view', exact: true }).click();
  await x.getByLabel('Make the next external call fail').check();
  await x.locator('.cs-starters button').first().click();
  await x.locator('.xi-run.bad').first().waitFor({ timeout: 4000 });
  await x.locator('.xi').getByText('Failed').first().waitFor();
  assert.equal(await x.getByLabel('Make the next external call fail').isChecked(), false, 'the failure is used once');
  assert.equal(await x.locator('.xp.act-try').count(), 1, 'a failed run does not move the story on');
  assert.equal(await x.locator('.tx31').count(), 0, 'a failed run reveals no transformation');
});

await journey('keyboard: the entry form submits with Enter', async p => {
  await field(p, 'Enter your client’s website').fill('mapleandmain.example');
  await p.keyboard.press('Enter');
  await p.locator('.st-read, .st-know').first().waitFor();
});

await journey('offline state is announced', async (p, context) => {
  await context.setOffline(true);
  await text(p, 'You’re offline');
  await context.setOffline(false);
});

/* ---------------- Project lifecycle ---------------- */

const project = p => p.url().match(/projects\/([^/?]+)/)[1];
const stageNames = async p => (await p.locator('.p27-nav > ol > li > a, .p27-nav > ol > li > .pn-stage').allInnerTexts()).map(x => x.trim());
const oneH1 = async (p, where) => assert.equal(await p.locator('main h1').count(), 1, 'one page heading on ' + where);

await journey('Path B: the sample client stays behind; a real client goes Discover → Sell → Deliver → Live with a revision, a build fix and a refresh', async p => {
  await toOpportunities(p, { sample: true });
  await action(p, /Continue/).click();
  await heading(p, 'Your first AI solution preview is ready.');
  await click(p, 'Continue with this opportunity');
  await click(p, 'Save in this browser without an account');
  await p.waitForURL(/#\/saved\/projects\/new\?first$/);
  await heading(p, 'Let’s start with your client.');
  await text(p, 'Nothing from the sample carries over.');
  let saved = await stored(p, 'onboarding');
  assert.equal(saved.clients.length, 0, 'the sample client never becomes a real client record');
  assert.equal((saved.projects ?? []).length, 0);
  assert.equal(await p.getByRole('radiogroup', { name: 'Client' }).count(), 0, 'nothing to pick from: a fresh start');
  await field(p, 'Website').fill('mapleandmain.example');
  await field(p, 'Client name').fill('Maple & Main Salon');
  await p.locator('.new-project .btn-primary').click();
  await p.waitForURL(/discover\/(questions|understanding)/);
  const id = project(p);
  const at = (ph, st = '') => p.goto(base + `#/saved/projects/${id}/${ph}` + (st ? '/' + st : ''));
  assert.deepEqual(await stageNames(p), ['Discovery', 'Proposal', 'Implementation', 'Operations']);
  assert.ok(await p.locator('.p27-nav li.locked').count() >= 3, 'later stages wait until a solution is chosen');
  // Questions: one at a time, only while an answer would change something
  for (let i = 0; i < 12 && /discover\/questions/.test(p.url()); i++) {
    assert.equal(await p.locator('.dq').count(), 1, 'one question at a time');
    await p.locator('.p27-why').waitFor();
    const fill = p.locator('.q-actions').getByRole('button', { name: 'Fill demo data' });
    if (await fill.count()) await fill.click();
    await dock(p).click();
  }
  // Understanding
  await p.waitForURL(/discover\/understanding/);
  await heading(p, 'Here’s what we understand about Maple & Main Salon.');
  await p.locator('.p27-group').first().waitFor();
  await p.locator('.step-dock .btn-primary:not([disabled])').click();
  // Solutions: compare, include more than one, see how they combine
  await p.waitForURL(/discover\/solutions/);
  await heading(p, /what you could offer Maple & Main Salon|closest fits for Maple & Main Salon/);
  const opts = p.locator('.sol28-pick .st-opt:not(.more)');
  assert.ok(await opts.count() >= 2, 'more than one solution to compare');
  await opts.nth(1).click();
  assert.equal(await p.locator('.p27-include, .p27-combo').count(), 0, 'no “Included in this project” switch: one solution per project');
  const chosen = (await opts.nth(1).innerText()).trim();
  assert.equal((await dock(p).innerText()).trim(), 'Continue with ' + chosen);
  await shot(p, 'desktop-07-solutions');
  await dock(p).click();
  await p.waitForURL(/discover\/scope/);
  saved = await stored(p, 'onboarding');
  assert.equal(saved.work.length, 1, 'one solution in the project');
  assert.equal(saved.clients.length, 1);
  assert.ok(!JSON.stringify(saved.clients).match(/medline/i), 'no sample data in the real records');
  assert.equal(saved.projects.length, 1);
  // Another solution for the same client starts a separate project; nothing merges
  await at('discover', 'solutions');
  await p.locator('.sol28-pick .st-opt:not(.more):not(.sel)').first().click();
  assert.equal((await dock(p).innerText()).trim(), 'Start a separate project');
  await text(p, 'Each project holds one solution.');
  await at('discover', 'scope');
  await p.waitForURL(/discover\/scope/);
  // Scope: a change updates everything and can be undone
  await heading(p, /^Agree what .* will do$/);
  // Confirm scope waits until the whole scope has been shown, with a hint rather than a verification claim
  assert.ok(await p.evaluate(() => document.documentElement.scrollHeight - innerHeight > 200), 'this scope is longer than the screen');
  assert.equal(await dock(p).getAttribute('aria-disabled'), 'true', 'Confirm scope waits for the end of the scope');
  await p.locator('#scope-gate').getByText('Scroll to the end of the scope to confirm it').waitFor();
  await dock(p).click({ force: true });
  await p.locator('#scope-gate.nudge').waitFor();
  assert.match(p.url(), /discover\/scope/, 'a click before the end only nudges');
  await readToEnd(p);
  assert.equal(await p.locator('#scope-gate').count(), 0, 'the hint goes once the end is shown');
  await p.evaluate(() => scrollTo(0, 0));
  const sw = p.locator('.scope27 .toggle-row button[role=switch]').first();
  const was = await sw.getAttribute('aria-checked');
  await sw.click();
  await p.locator('.change-flash').getByText('Requirements, tests and estimate updated').waitFor();
  assert.equal(await dock(p).getAttribute('aria-disabled'), 'true', 'a scope change asks for another look to the end');
  await p.locator('.change-flash').getByRole('button', { name: 'Undo' }).click();
  assert.equal(await sw.getAttribute('aria-checked'), was, 'undo restores the scope');
  await p.getByText(/^Custom requirements/).click();
  const sampleReq = p.locator('.req-form').getByRole('button', { name: 'Fill demo data' });
  if (await sampleReq.count()) { await sampleReq.click(); await p.locator('.req-form').getByRole('button', { name: 'Add', exact: true }).click(); await p.locator('.req-list li').first().waitFor(); }
  await shot(p, 'desktop-08-scope');
  await readToEnd(p);
  await dock(p).click();
  // Economics: nothing paid is preselected
  await p.waitForURL(/sell\/economics/);
  await heading(p, /^Price .* so it pays$/);
  assert.equal(await p.locator('.p27-extras li.on').count(), 0, 'no optional addition is preselected');
  assert.equal(await p.locator('.assist [role=switch][aria-checked=true]').count(), 0, 'no paid assistance is preselected');
  await field(p, 'Setup price').fill('7000');
  await field(p, 'Setup price').press('Tab');
  await shot(p, 'desktop-09-economics');
  await dock(p).click();
  // Proposal: the commercial review, then four resources from one version
  await p.waitForURL(/sell\/proposal/);
  await heading(p, 'Proposal v1 for Maple & Main Salon');
  await p.getByRole('heading', { name: 'Resources you can share with your client' }).waitFor();
  assert.equal(await p.locator('.assets > li').count(), 4, 'exactly four resources');
  assert.match(await p.locator('.cr28').innerText(), /\$7,000/, 'the commercial review uses the Economics price');
  assert.match(await p.locator('.asset-estimate').innerText(), /\$7,000/, 'the estimate uses the Economics price');
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin });
  assert.equal(await p.locator('.assets > li', { hasText: 'Solution brief' }).getByRole('button', { name: 'Download Markdown' }).count(), 0, 'Download Markdown is gone');
  await p.locator('.assets > li', { hasText: 'Solution brief' }).getByRole('button', { name: 'Copy Markdown' }).click();
  await text(p, 'Markdown copied.');
  const brief = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(brief, /Maple & Main Salon/);
  assert.doesNotMatch(brief, /negotiat|contract terms|signature/i);
  await shot(p, 'desktop-10-proposal');
  assert.equal((await dock(p).innerText()).trim(), 'Continue');
  // Approval: Continue shares the version and asks for the client's answer; closing records nothing
  await dock(p).click();
  const ask = p.locator('dialog.dc28[open]');
  await ask.getByRole('heading', { name: 'Has Maple & Main Salon approved the proposal?' }).waitFor();
  await ask.getByText('Still awaiting a response? You can close this and come back later.').waitFor();
  await ask.getByRole('button', { name: 'Close', exact: true }).click();
  await ask.waitFor({ state: 'detached' }).catch(() => {});
  saved = await stored(p, 'onboarding');
  assert.equal(saved.projects.find(x => x.id === id).proposals[0].decision.status, 'awaiting', 'closing records nothing');
  // Requested changes: the revision page, never on to implementation
  await dock(p).click();
  await ask.getByRole('button', { name: /^Requested changes/ }).click();
  await p.waitForURL(/sell\/revision/);
  await heading(p, 'What would Maple & Main Salon like to change?');
  saved = await stored(p, 'onboarding');
  assert.equal(saved.projects.find(x => x.id === id).proposals[0].decision.status, 'changes');
  assert.equal(saved.projects.find(x => x.id === id).agreement, undefined, 'requested changes never progress to implementation');
  await field(p, /What did Maple & Main Salon ask for/).fill('Lower the setup fee to $6,500.');
  await dock(p).click();
  await click(p, 'Review changes');
  await text(p, '$6,500');
  await readToEnd(p);
  await click(p, 'Confirm changes');
  // A commercial-only change skips solution and scope: Economics, then the proposal.
  await p.waitForURL(/sell\/economics/);
  assert.deepEqual((await p.locator('.rv31-trail li').allInnerTexts()).map(t => t.trim()), ['Requested changes', 'Economics', 'Proposal v2']);
  await p.locator('.rv31-trail', { hasText: 'Commercial-only revision' }).waitFor();
  await dock(p).click();
  await p.waitForURL(/sell\/proposal/);
  await heading(p, 'Proposal v2 for Maple & Main Salon');
  await p.locator('.assets > li', { hasText: 'Commercial cost estimate' }).getByText('Changed in v2').waitFor();
  await p.locator('.assets > li', { hasText: 'Product walkthrough video' }).getByText('Same as v1').waitFor();
  await dock(p).click();
  await ask.getByRole('button', { name: /^Approved/ }).click();
  await p.waitForURL(/deliver\/setup/);
  saved = await stored(p, 'onboarding');
  const sp = saved.projects.find(x => x.id === id);
  assert.deepEqual(sp.proposals.map(x => [x.version, x.decision?.status]), [[1, 'changes'], [2, 'approved']], 'every version is kept with its decision');
  assert.equal(sp.agreement.proposal, 2);
  await at('sell', 'approval');
  await heading(p, 'Maple & Main Salon approved v2');
  await shot(p, 'desktop-11-approval');
  await click(p, /Start implementation/);
  // Setup & access: simulated authorization or a request, never credentials
  await p.waitForURL(/deliver\/setup/);
  await heading(p, 'Get the access it needs from Maple & Main Salon');
  assert.equal(await p.locator('input[type=password]').count(), 0, 'no credential fields');
  const request = p.locator('.conn27 li').first().getByRole('button', { name: /Request from/ });
  if (await request.count()) { await request.click(); await p.locator('.conn27 li').first().getByText('Requested from the client').waitFor(); }
  await dock(p).click();
  // Build: a specific failure with its fix
  await p.waitForURL(/deliver\/build/);
  await click(p, 'Build solution');
  await p.locator('.build-run').waitFor();
  if (await p.locator('.build-run.bad').count()) {
    await text(p, /Stopped at \d+ step/);
    await p.getByRole('link', { name: 'Fix in Setup & access' }).first().click();
    await p.waitForURL(/deliver\/setup/);
    await p.locator('.setup27 .q-actions').getByRole('button', { name: 'Fill demo data' }).click();
    await dock(p).click();
    await p.waitForURL(/deliver\/build/);
    await click(p, 'Build again');
  }
  await text(p, 'Built · every step passed');
  await dock(p).click();
  // Test, Review, Deploy, Verify
  await p.waitForURL(/deliver\/test/);
  await click(p, 'Run tests');
  await text(p, /All \d+ checks passed/);
  await click(p, /Review solution/);
  await p.waitForURL(/deliver\/review/);
  await text(p, 'Tested draft');
  await click(p, /Approve for deployment/);
  await p.waitForURL(/deliver\/deploy/);
  await button(p, /Deploy solution/).dblclick();
  await text(p, /is live on Production in simulation/);
  let w = (await stored(p, 'onboarding')).work.find(x => x.releases.length);
  assert.equal(w.releases.length, 1, 'a double click deploys once');
  await click(p, /Verify deployment/);
  await p.waitForURL(/deliver\/verify/);
  await click(p, /Run verification/);
  await text(p, 'All checks passed');
  await click(p, /Open live project/);
  // Live: survives a refresh; an update leaves Production alone
  await p.waitForURL(/live\/overview/);
  await heading(p, /is running$/);
  await p.reload();
  await heading(p, /is running$/);
  await shot(p, 'desktop-12-live');
  for (const s of ['analytics', 'versions', 'monitoring', 'configuration', 'access', 'usage', 'history']) { await at('live', s); await p.locator('.p27-hl h1').waitFor(); await oneH1(p, 'live/' + s); }
  await text(p, 'Proposal v2 marked as shared');
  await at('live', 'overview');
  await click(p, /Update solution/);
  await p.waitForURL(/discover\/scope/);
  w = (await stored(p, 'onboarding')).work.find(x => x.id === w.id);
  assert.equal(w.releases[0].status, 'live', 'live is untouched by the draft');
  await p.goto(base + '#/saved');
  await heading(p, 'What’s next');
  await p.locator('.next-card, .rows li').filter({ hasText: 'Maple & Main Salon' }).first().waitFor();
});

await journey('approval delay: a shared proposal waits on Home; closing the question records nothing; on hold is saved, shown on Home and reversible', async p => {
  await p.goto(base + '#/demo');
  await p.getByRole('heading', { name: 'Waiting on clients' }).waitFor();
  const row = () => p.locator('.rows li', { hasText: 'Juniper Dental' });
  await row().getByText(/Proposal v1 · shared .* · follow up/).waitFor();
  await row().locator('a').click();
  await p.waitForURL(/juniper-reactivation\/sell\/approval/);
  await heading(p, 'Waiting for Juniper Dental’s decision');
  await oneH1(p, 'approval');
  const before = JSON.stringify((await stored(p, 'demo')).projects.find(x => x.id === 'juniper-reactivation'));
  await dock(p).click();
  const ask = p.locator('dialog.dc28[open]');
  await ask.getByRole('heading', { name: 'Has Juniper Dental approved the proposal?' }).waitFor();
  await p.keyboard.press('Escape');
  await ask.waitFor({ state: 'detached' }).catch(() => {});
  assert.equal(JSON.stringify((await stored(p, 'demo')).projects.find(x => x.id === 'juniper-reactivation')), before, 'Escape records nothing');
  assert.equal(await p.evaluate(() => document.activeElement?.closest('.step-dock') !== null), true, 'focus returns to Continue');
  await dock(p).click();
  await ask.getByRole('button', { name: /^Rejected/ }).click();
  await ask.getByRole('heading', { name: 'What would you like to do with this opportunity?' }).waitFor();
  await ask.getByRole('button', { name: /^Put on hold/ }).click();
  await heading(p, 'The opportunity with Juniper Dental is on hold');
  await p.reload();
  await heading(p, 'The opportunity with Juniper Dental is on hold');
  const j = (await stored(p, 'demo')).projects.find(x => x.id === 'juniper-reactivation');
  assert.equal(j.proposals.at(-1).decision.status, 'declined');
  assert.ok(!j.archived, 'on hold stays among active projects');
  assert.equal(j.agreement, undefined);
  await p.goto(base + '#/demo');
  await p.getByRole('heading', { name: 'On hold' }).waitFor();
  await row().getByText(/On hold · proposal v1 declined/).waitFor();
  // Reversible: the client comes back and approves
  await p.goto(base + '#/demo/projects/juniper-reactivation/sell/approval');
  await dock(p).click();
  await ask.getByRole('button', { name: /^Approved/ }).click();
  await p.waitForURL(/juniper-reactivation\/deliver\/setup/);
});

await journey('approval rejected, delete project: an explicit confirmation, only that project goes', async p => {
  await p.goto(base + '#/demo/projects/juniper-reactivation/sell/proposal');
  const before = await stored(p, 'demo');
  const j = before.projects.find(x => x.id === 'juniper-reactivation');
  const others = before.projects.filter(x => x.id !== j.id).map(x => x.id);
  await dock(p).click();
  const ask = p.locator('dialog.dc28[open]');
  await ask.getByRole('button', { name: /^Rejected/ }).click();
  await ask.getByRole('heading', { name: 'What would you like to do with this opportunity?' }).waitFor();
  await ask.getByRole('button', { name: /^Delete project/ }).click();
  const confirm = p.getByRole('dialog', { name: 'Delete ' + j.name + '?' });
  await confirm.waitFor();
  await confirm.getByText(/can’t be undone/).waitFor();
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  assert.ok((await stored(p, 'demo')).projects.some(x => x.id === j.id), 'cancel deletes nothing');
  await ask.getByRole('button', { name: /^Delete project/ }).click();
  await confirm.getByRole('button', { name: 'Delete project' }).click();
  await p.waitForURL(new RegExp('#/demo/clients/' + j.clientId));
  const d = await stored(p, 'demo');
  assert.ok(!d.projects.some(x => x.id === j.id), 'the project is deleted');
  assert.deepEqual(d.projects.map(x => x.id).sort(), [...others].sort(), 'every other project stays');
  assert.ok(d.clients.some(c => c.id === j.clientId), 'the client stays');
  assert.ok(!d.work.some(w => j.componentIds.includes(w.id)), 'its work records go with it');
});

await journey('partial approval: the approved part becomes a new approved version and the baseline', async p => {
  await p.goto(base + '#/demo/projects/juniper-reactivation/sell/approval');
  await heading(p, 'Waiting for Juniper Dental’s decision');
  await dock(p).click();
  const ask = p.locator('dialog.dc28[open]');
  await ask.getByRole('button', { name: 'Only part of it?' }).click();
  const optional = ask.locator('.partial ul input[type=checkbox]:not([disabled])');
  assert.ok(await optional.count() > 0, 'optional capabilities can be left out');
  const left = (await optional.first().locator('xpath=..').innerText()).trim();
  await optional.first().uncheck();
  await ask.getByRole('button', { name: /Confirm what was approved/ }).click();
  await p.waitForURL(/juniper-reactivation\/deliver\/setup/);
  await p.goto(base + '#/demo/projects/juniper-reactivation/sell/approval');
  await heading(p, 'Juniper Dental approved v2');
  const d = await stored(p, 'demo');
  const j = d.projects.find(x => x.id === 'juniper-reactivation');
  assert.deepEqual(j.proposals.map(x => x.decision?.status), ['partial', 'approved']);
  assert.equal(j.agreement.proposal, 2);
  assert.ok(j.changes.some(c => c.text.includes(left)), 'what was left out is recorded and can be added back');
});

await journey('a price change after approval locks Production until the new version is approved; Staging stays open', async p => {
  const at = (ph, st) => p.goto(base + `#/demo/projects/p-lark-onboarding/${ph}/${st}`);
  await at('deliver', 'review');
  await click(p, /Approve for deployment/);
  await p.waitForURL(/deliver\/deploy/);
  assert.equal(await button(p, /Deploy solution/).isDisabled(), false, 'approved and reviewed: Production is open');
  await at('sell', 'economics');
  const setup = Number(await field(p, 'Setup price').inputValue());
  await field(p, 'Setup price').fill(String(setup + 1000));
  await field(p, 'Setup price').press('Tab');
  await at('sell', 'approval');
  await text(p, 'The scope or prices changed after Lark & Co. approved');
  await at('deliver', 'deploy');
  await text(p, /Production needs Lark & Co\.’s approval/);
  assert.ok(await button(p, /Deploy solution/).isDisabled());
  await p.getByRole('radio', { name: /Staging/ }).click();
  assert.equal(await button(p, 'Deploy to Staging').isDisabled(), false, 'staging stays available');
  await at('sell', 'economics');
  await button(p, 'Generate proposal v2').click();
  await heading(p, 'Proposal v2 for Lark & Co.');
  await dock(p).click();
  await p.locator('dialog.dc28[open]').getByRole('button', { name: /^Approved/ }).click();
  await p.waitForURL(/deliver\/setup/);
  await at('sell', 'approval');
  await heading(p, 'Lark & Co. approved v2');
  await at('deliver', 'deploy');
  assert.equal(await button(p, /Deploy solution/).isDisabled(), false, 'approving the new version reopens Production');
});

await journey('template-first: Production gated without approval, a failed test and recovery, a deploy failure and retry on Staging', async p => {
  await menu(p, /Open empty workspace/);
  await p.goto(base + '#/workspace/templates');
  assert.equal(await p.locator('.template-grid li').count(), 7);
  await p.locator('.video-grid li', { hasText: 'Lead Qualification & Booking Desk' }).getByRole('link', { name: 'Start building' }).click();
  await p.waitForURL(/projects\/new\?template=leads/);
  await heading(p, 'Who is the Lead Qualification & Booking Desk for?');
  await field(p, 'Website').fill('birchdental.example');
  await field(p, 'Client name').fill('Birch Dental');
  await p.locator('.new-project .btn-primary').click();
  await p.waitForURL(/projects\/[^/]+\/discover\//);
  const id = project(p);
  const at = (ph, st) => p.goto(base + `#/workspace/projects/${id}/${ph}/${st}`);
  await at('deliver', 'setup');
  await text(p, 'Birch Dental hasn’t approved the current proposal');
  await p.locator('.setup27 .q-actions').getByRole('button', { name: 'Fill demo data' }).click();
  await dock(p).click();
  await click(p, 'Build solution');
  await text(p, 'Built · every step passed');
  await dock(p).click();
  await p.waitForURL(/deliver\/test/);
  await p.getByText('Practice: what a failure looks like').click();
  await click(p, 'Simulate a timeout');
  await text(p, /must be fixed before deployment/);
  await p.locator('.case.fail').first().waitFor();
  await p.getByText('Expected').first().waitFor();
  await at('deliver', 'deploy');
  await text(p, 'Deployment stays locked until every blocking check passes');
  await at('deliver', 'test');
  await click(p, 'Run tests again');
  await text(p, /All \d+ checks passed/);
  await click(p, /Review solution/);
  await click(p, /Approve for deployment/);
  await p.waitForURL(/deliver\/deploy/);
  await text(p, /Production needs Birch Dental’s approval/);
  assert.ok(await button(p, /Deploy solution/).isDisabled());
  await p.getByRole('radio', { name: /Staging/ }).click();
  await p.getByText('Practice: what a failure looks like').click();
  await p.getByLabel('Fail at step').selectOption({ label: 'Provision hosting' });
  await button(p, 'Deploy to Staging').dblclick();
  await text(p, /Retry from “Provision hosting”/);
  await click(p, /Retry from/);
  await text(p, /is live on Staging in simulation/);
  const w = (await stored(p, 'workspace')).work[0];
  assert.equal(w.releases.length, 1, 'retry reused the same version');
  assert.equal(w.releases[0].env, 'staging');
});

/* ---------------- Workspace ---------------- */

await journey('workspace: adding a client runs the same journey without registration', async p => {
  await p.goto(base + '#/demo/clients/new');
  await heading(p, 'Who’s your next client?');
  await toOpportunities(p);
  await action(p, /Continue/).click();
  await heading(p, 'Your first AI solution preview is ready.');
  await click(p, 'Continue with this opportunity');
  await p.locator('.project').waitFor();
  assert.equal(await p.getByRole('dialog').count(), 0, 'no sign-in inside the workspace');
  const demo = await stored(p, 'demo');
  assert.ok(demo.clients.some(c => c.name === 'Star Health'));
  assert.equal(demo.intake, undefined, 'the intake draft is cleared once saved');
  assert.equal(await stored(p, 'onboarding'), null, 'onboarding is untouched');
});

await journey('restart keeps saved records; the three prototype states stay isolated', async p => {
  await click(p, 'Fill demo data');
  await click(p, 'Find opportunities');
  await p.locator('.st-read, .st-know').first().waitFor();
  await menu(p, /Restart onboarding/);
  await heading(p, 'Restart onboarding?');
  await click(p, 'Restart onboarding');
  await heading(p, 'Sell AI solutions to your clients.');
  assert.equal(await field(p, 'Enter your client’s website').inputValue(), '');
  await menu(p, /Open empty workspace/);
  await heading(p, 'Start your first project');
  await menu(p, /Load populated demo workspace/);
  await heading(p, 'What’s next');
  await p.goto(base + '#/workspace/clients');
  await text(p, 'No clients yet');
  assert.equal(await stored(p, 'demo'), null, 'loading the demo does not write until something changes');
});

await journey('navigation: five destinations plus Settings and Help, Home resumes the project, old links redirect', async p => {
  await p.goto(base + '#/demo');
  assert.deepEqual((await p.locator('.sidebar nav[aria-label="Workspace"] a').allInnerTexts()).map(x => x.trim()), ['Home', 'Clients', 'Projects', 'Templates', 'Billing']);
  assert.deepEqual((await p.locator('.sidebar nav[aria-label="Settings and help"] a').allInnerTexts()).map(x => x.trim()), ['Settings', 'Help & support']);
  await heading(p, 'What’s next');
  await shot(p, 'desktop-13-home');
  await p.locator('.next-card').click();
  await p.locator('.project').waitFor();
  assert.equal(await p.locator('.sidebar a[aria-current="page"]').innerText(), 'Projects');
  await p.goto(base + '#/demo/projects');
  await heading(p, 'Projects');
  const all = await p.locator('.page .rows li').count();
  await p.locator('.stage-filter a[href$="stage=live"]').click();
  await p.locator('.stage-filter a[aria-current=page][href$="stage=live"]').waitFor();
  assert.ok(await p.locator('.page .rows li').count() < all, 'the stage filter narrows the list');
  await p.locator('.stage-filter a').first().click();
  await p.waitForURL(/#\/demo\/projects$/);
  await p.getByLabel('Search projects').fill('juniper');
  await p.waitForFunction(() => document.querySelectorAll('.page .rows li').length === 1, null, { timeout: 3000 }).catch(() => assert.fail('search finds a project by client'));
  await p.locator('.page .rows li', { hasText: 'Juniper Dental' }).waitFor();
  await shot(p, 'desktop-14-projects');
  await p.goto(base + '#/demo/solutions/harbor-requests/maintain');
  await p.waitForURL(/projects\/p-harbor-requests\/live\/overview/);
  await p.goto(base + '#/demo/projects/p-harbor-requests/manage/logs');
  await p.waitForURL(/p-harbor-requests\/live\/monitoring/);
  await p.goto(base + '#/demo/projects/p-lark-onboarding/build');
  await p.waitForURL(/p-lark-onboarding\/deliver\/build/);
  await p.goto(base + '#/demo/projects/p-fieldnote-leads/sell/kit');
  await p.waitForURL(/p-fieldnote-leads\/sell\/proposal/);
  await p.goto(base + '#/demo/solutions');
  await heading(p, 'Projects');
  await p.goto(base + '#/demo/settings/commercial');
  await heading(p, 'Settings');
  await heading(p, 'Commercial defaults');
  await field(p, 'Proposals valid for').fill('45');
  await field(p, 'Proposals valid for').press('Tab');
  assert.equal((await stored(p, 'demo')).settings.validDays, 45);
  await p.goto(base + '#/demo/help');
  await heading(p, 'Help & support');
  assert.equal(await p.locator('.help-stages li').count(), 4, 'Help explains the four stages');
});

await journey('demo project: resumes where it was left; Manage incident practice stays simulated', async p => {
  await p.goto(base + '#/demo/projects/p-fieldnote-leads');
  await p.waitForURL(/sell\/economics/);
  await p.goto(base + '#/demo/projects/p-harbor-requests/live/overview');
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

await journey('staging first, then promote to production; billing counts verified production only', async p => {
  await p.goto(base + '#/demo/billing');
  const pipeline = await p.getByText(/Pipeline, not counted \(\d+\)/).first().innerText();
  await p.goto(base + '#/demo/projects/p-lark-onboarding/deliver/deploy');
  await p.waitForURL(/p-lark-onboarding\/deliver\/deploy/);
  await p.getByRole('radio', { name: /Staging/ }).click();
  await click(p, 'Deploy to Staging');
  await text(p, /is live on Staging in simulation/);
  await click(p, 'Verify deployment');
  await text(p, 'Deployed v1 · staging · simulated');
  await click(p, 'Run verification');
  await click(p, 'Promote to Production');
  await p.getByRole('radio', { name: /Production/, checked: true }).waitFor();
  const d = await stored(p, 'demo');
  assert.equal(d.work.find(w => w.id === 'lark-onboarding').releases[0].env, 'staging');
  await p.goto(base + '#/demo/billing');
  assert.equal(await p.getByText(/Pipeline, not counted \(\d+\)/).first().innerText(), pipeline, 'staging does not move anything out of the pipeline');
});

await journey('billing: agency, client and project levels with actual and projected apart', async p => {
  await p.goto(base + '#/demo/billing');
  await heading(p, 'Billing');
  await text(p, 'Recurring revenue');
  await text(p, 'By project');
  await text(p, 'Live figures count verified Production releases only');
  await shot(p, 'desktop-15-billing');
  await p.locator('.profit-rows a').first().click();
  await text(p, 'Usage and billing history');
  await click(p, 'Fill demo data');
  assert.equal(await stored(p, 'demo'), null, 'fill does not submit');
  await click(p, 'Add expense');
  await text(p, 'Recorded expenses');
  assert.equal((await stored(p, 'demo')).expenses.length, 1);
  await p.getByRole('button', { name: /^Remove / }).first().click();
  assert.equal((await stored(p, 'demo')).expenses.length, 0);
});

await journey('clients: projects, shared context and opportunities; import is staged for review', async p => {
  await p.goto(base + '#/demo/clients');
  await p.locator('.client-rows a', { hasText: 'Northwind' }).click();
  await p.locator('.client-facts-panel summary').click();
  await text(p, 'Shared context');
  await p.locator('.context-input .methods').waitFor();
  await shot(p, 'desktop-16-client');
  await menu(p, /Open empty workspace/);
  await p.goto(base + '#/workspace/clients');
  const csv = 'name,website\nMaple,maple.com\nMaple again,https://www.maple.com\nHarbor,harbor.com\n';
  await p.locator('input[type=file]').first().setInputFiles({ name: 'clients.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await heading(p, 'Review the import');
  assert.equal((await stored(p, 'workspace'))?.clients?.length ?? 0, 0, 'nothing added before confirming');
  await click(p, /Import \d+ clients/);
  await text(p, 'Imported 2 clients. 1 already in your list.');
});

await journey('template library: seven recorded walkthroughs, Explore template opens the playground', async p => {
  await p.goto(base + '#/demo/templates');
  assert.equal(await p.locator('.video video').count(), 7);
  assert.equal(await p.locator('.video-tag', { hasText: 'Recorded simulation · sample data' }).count(), 7);
  await p.getByRole('button', { name: 'Play walkthrough: Lead Qualification & Booking Desk' }).click();
  await p.waitForFunction(() => [...document.querySelectorAll('video')].some(v => !v.paused && v.currentTime > 0.5), null, { timeout: 15_000 });
  await shot(p, 'desktop-17-templates');
  await p.locator('.video-grid li', { hasText: 'Request & Approval Desk' }).getByRole('link', { name: 'Explore template' }).click();
  await p.locator('.pg').waitFor();
  await text(p, 'Template demo · sample data');
  await click(p, 'Submit request');
  await p.locator('.pg-result').first().waitFor();
  await p.goBack();
  await p.locator('.video-grid li', { hasText: 'Lead Qualification & Booking Desk' }).getByRole('link', { name: /Start building/ }).click();
  await p.waitForURL(/projects\/new\?template=leads/);
});

await journey('share link shows the demo without prices or agency costs', async p => {
  await p.goto(base + '#/share/shopify?n=Fernwood%20Outdoor&h=fernwood.example&k=retail&c=&a=1');
  await heading(p, 'Shopify ChatGPT Shopping App');
  await text(p, 'Interactive demo · sample data');
  await p.locator('.chips button').first().click();
  await p.locator('.msg.user').first().waitFor();
  assert.equal(await p.getByRole('button', { name: 'Prototype' }).count(), 0);
  assert.doesNotMatch(await p.locator('main').innerText(), /margin|profit|setup price/i);
});

await journey('v28 workspace: icon rail remembered, fluid work area, closable picker, real proposal resources, approval question, no build choice, existing or new client', async p => {
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin });
  await p.goto(base + '#/demo/projects/northwind-ops/discover/solutions');
  await p.locator('.p27').waitFor();
  const sizes = () => p.evaluate(() => { const body = document.querySelector('.p27 .project-body'); const main = [...body.children].find(c => !c.classList.contains('p27-nav')); return { side: document.querySelector('.sidebar').getBoundingClientRect().width, nav: document.querySelector('.p27-nav').getBoundingClientRect().width, main: main.getBoundingClientRect().width }; });
  let s = await sizes();
  assert.ok(s.side >= 64 && s.side <= 72, 'projects open with the icon rail: ' + s.side);
  assert.ok(s.nav >= 200 && s.nav <= 220, 'compact project navigation: ' + s.nav);
  assert.ok(s.main >= 1050, 'the work area gets the room at 1440: ' + s.main);
  await click(p, 'Expand navigation');
  await p.waitForFunction(() => document.querySelector('.sidebar').getBoundingClientRect().width > 200);
  await p.reload(); await p.locator('.p27').waitFor();
  assert.ok((await sizes()).side > 200, 'the expanded choice is remembered');
  await click(p, 'Collapse navigation');
  await p.waitForFunction(() => document.querySelector('.sidebar').getBoundingClientRect().width <= 72);

  const more = button(p, 'Another template');
  await more.click();
  const picker = p.getByRole('dialog', { name: 'Choose any template' });
  await picker.waitFor();
  assert.ok(await picker.getByRole('button', { name: 'Close' }).isVisible(), 'the picker has a visible close button');
  await p.keyboard.press('Escape');
  await picker.waitFor({ state: 'hidden' });
  assert.ok(await more.evaluate(el => el === document.activeElement), 'focus returns to the button that opened it');
  await more.click(); await picker.getByRole('button', { name: 'Close' }).click(); await picker.waitFor({ state: 'hidden' });

  await p.goto(base + '#/demo/projects/juniper-reactivation/sell/proposal');
  await heading(p, /Proposal v1 for Juniper Dental/);
  await text(p, 'Commercial review');
  assert.equal(await p.getByRole('button', { name: 'Download Markdown' }).count(), 0, 'Download Markdown is gone');
  for (const [name, ext] of [['Download PDF', '.pdf']]) {
    const [d] = await Promise.all([p.waitForEvent('download'), click(p, name)]);
    assert.ok(d.suggestedFilename().endsWith(ext), name + ' downloads a ' + ext + ' file');
  }
  const [csv] = await Promise.all([p.waitForEvent('download'), p.locator('.asset-estimate').getByRole('button', { name: 'Download' }).click()]);
  assert.ok(csv.suggestedFilename().endsWith('-estimate.csv'), 'the estimate downloads');
  await click(p, 'Copy link');
  await text(p, 'Link copied.');
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /#\/share\//, 'the copied link is the share link');
  await click(p, 'Copy Markdown');
  await text(p, 'Markdown copied.');
  const [tab] = await Promise.all([p.context().waitForEvent('page'), click(p, 'Read PDF')]);
  assert.match(tab.url(), /^blob:/, 'Read PDF opens the generated PDF');
  await tab.close();
  await click(p, 'Watch');
  const video = p.getByRole('dialog', { name: 'Product walkthrough video' });
  await video.locator('video').waitFor();
  await p.keyboard.press('Escape');
  await video.waitFor({ state: 'hidden' });
  await dock(p).click();
  const ask = p.getByRole('dialog', { name: 'Has Juniper Dental approved the proposal?' });
  await ask.waitFor();
  await text(p, 'Still awaiting a response? You can close this and come back later.');
  for (const name of [/^Approved/, /^Requested changes/, /^Rejected/]) assert.equal(await ask.getByRole('button', { name }).count(), 1);
  await ask.getByRole('button', { name: /^Rejected/ }).click();
  await ask.getByRole('button', { name: /Put (it )?on hold/ }).waitFor();
  await ask.getByRole('button', { name: /^Delete project/ }).waitFor();
  assert.equal(await ask.getByRole('button', { name: /Close (the )?opportunity/ }).count(), 0, 'closing is replaced by delete');
  await p.keyboard.press('Escape');
  await ask.waitFor({ state: 'hidden' });

  await p.goto(base + '#/demo/projects/p-lark-onboarding/deliver/build');
  await heading(p, /Build Onboarding & Documentation Desk/);
  assert.doesNotMatch(await p.locator('main').innerText(), /\bAutomated\b|How should this be built|Extension or custom/i, 'no build-method choice');

  await p.goto(base + '#/demo/projects/new');
  const before = (await stored(p, 'demo')).projects.length, clientsBefore = (await stored(p, 'demo')).clients.length;
  await p.getByRole('radio', { name: 'Existing client' }).waitFor();
  assert.equal(await p.getByRole('radio', { name: 'Existing client' }).getAttribute('aria-checked'), 'true');
  const search = p.getByRole('searchbox', { name: /Search clients/ });
  await search.fill('juniper');
  assert.ok(await p.getByText('Juniper Dental').first().isVisible(), 'search finds the client');
  await p.getByRole('radio', { name: 'New client' }).click();
  await field(p, /Client.?s website|Website/).fill('example.org');
  await p.getByRole('link', { name: /Projects/ }).first().click();
  await p.waitForURL(/#\/demo\/projects$/);
  const after = await stored(p, 'demo');
  assert.equal(after.projects.length, before, 'leaving the form creates no project');
  assert.equal(after.clients.length, clientsBefore, 'and no client');
});

/* ---------------- Mobile ---------------- */

await journey('mobile: onboarding and the project fit the screen', async p => {
  await heading(p, 'Sell AI solutions to your clients.');
  assert.ok(await overflowX(p) <= 1, 'no horizontal scroll on entry');
  await shot(p, 'mobile-01-entry');
  await toOpportunities(p);
  assert.ok(await overflowX(p) <= 1, 'no horizontal scroll on opportunities');
  await shot(p, 'mobile-02-opportunities');
  await openExperience(p);
  await runExperience(p);
  await xp(p).locator('.xp.act-try').waitFor({ timeout: 8000 });
  assert.ok(await p.evaluate(() => { const r = document.querySelector('dialog.xp-dialog .xp').getBoundingClientRect(); return r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }), 'the full-screen experience fits the phone');
  assert.ok(await p.evaluate(() => { const d = document.querySelector('dialog.xp-dialog'); return d.scrollWidth <= d.clientWidth + 1; }), 'no horizontal scroll in the experience');
  await shot(p, 'mobile-03-experience');
  await closeExperience(p);
  await action(p, /Continue/).click();
  await heading(p, 'Your first AI solution preview is ready.');
  assert.ok(await overflowX(p) <= 1, 'no horizontal scroll on the reveal');
  await shot(p, 'mobile-04-reveal');
  await click(p, 'Continue with this opportunity');
  await click(p, 'Save in this browser without an account');
  await p.locator('.project').waitFor();
  assert.ok(await overflowX(p) <= 1, 'no horizontal scroll on the project');
  await shot(p, 'mobile-05-project');
  const id = p.url().match(/projects\/([^/?]+)/)[1];
  const steps = { discover: ['client', 'questions', 'understanding', 'solutions', 'scope'], sell: ['economics', 'proposal', 'approval'],
    deliver: ['setup', 'build', 'test', 'review', 'deploy', 'verify'], live: ['overview', 'history'] };
  for (const [ph, list] of Object.entries(steps)) for (const st of list) {
    await p.goto(base + `#/saved/projects/${id}/${ph}/${st}`);
    await p.locator('.phase-main section').first().waitFor();
    await p.locator('main h1').first().waitFor({ state: 'attached' });
    assert.ok(await overflowX(p) <= 1, `no horizontal scroll on ${ph}/${st}: ${await overflowX(p)} px`);
    assert.equal(await p.locator('main h1').count(), 1, `one page heading on ${ph}/${st}`);
  }
  await p.goto(base + `#/saved/projects/${id}/discover/scope`);
  await shot(p, 'mobile-06-scope');
}, mobile);

await journey('mobile: the workspace and demo projects fit the screen', async p => {
  for (const path of ['', 'projects', 'projects/new', 'clients', 'billing', 'templates', 'settings/team', 'help',
    'projects/juniper-reactivation/sell/proposal', 'projects/juniper-reactivation/sell/approval', 'projects/p-fieldnote-leads/sell/economics',
    'projects/p-lark-onboarding/deliver/setup', 'projects/p-lark-onboarding/deliver/test', 'projects/p-harbor-requests/live/overview', 'projects/p-harbor-requests/live/history']) {
    await p.goto(base + '#/demo/' + path);
    await p.locator('main h1').first().waitFor({ state: 'attached' });
    assert.ok(await overflowX(p) <= 1, `no horizontal scroll on ${path || 'home'}: ${await overflowX(p)} px`);
  }
  await p.goto(base + '#/demo');
  await p.getByRole('link', { name: 'Projects' }).first().waitFor();
  assert.ok(await p.locator('.sidebar nav[aria-label="Workspace"] a').first().isVisible(), 'the primary navigation stays reachable on a phone');
  await shot(p, 'mobile-07-home');
}, mobile);


await journey('refinement: multi-turn insurance, editable widgets, a cancellation is its own finish line, and persistence', async p => {
  await toOpportunities(p); await openExperience(p); await runExperience(p);
  const x=xp(p);
  const ask=async message=>{ await x.getByLabel('Type a message',{exact:true}).fill(message); await x.getByRole('button',{name:'Send message',exact:true}).click(); };
  await ask('Change to my parents, 2 people, in Mumbai, 25 lakh');
  await x.locator('.w-table',{hasText:'Your enquiry'}).waitFor();
  await x.getByRole('button',{name:'Edit requirements',exact:true}).click();
  const edit=x.locator('form.sw-enquiry').last();
  await edit.getByRole('radio',{name:'Myself',exact:true}).click();
  await edit.getByRole('button',{name:'Update enquiry'}).click();
  await ask('Compare cover categories');
  await x.locator('.sw-options').last().waitFor();
  assert.ok(await x.locator('.sw-srcline a[href^="https://www.starhealth.in/"]').count()>=2);
  await ask('Is maternity covered?');
  await x.getByText(/can’t confirm maternity cover/).waitFor();
  await ask('Cancel my appointment');
  await x.locator('.sw-confirm .app-btn:not(.ghost)').last().click();
  await x.locator('.sw-done',{hasText:'Consultation cancelled'}).waitFor();
  assert.equal(await x.locator('.xp.act-try').count(),1);
  await x.locator('.xp-next-done',{hasText:'Appointment cancelled'}).waitFor();
  await x.getByRole('button',{name:/See the business impact/}).click();
  await x.getByRole('heading',{name:'The customer cancelled without a phone call.'}).waitFor();
  await x.locator('.af-wrap',{hasText:'Consultation cancelled'}).waitFor();
  await x.getByRole('button',{name:/See the comparison/}).click();
  await x.getByRole('button',{name:'Back to product'}).click();
  await closeExperience(p); await p.reload(); await openExperience(p);
  const state=(await stored(p,'onboarding')).draft.playground.leads.data.chat;
  assert.equal(state.memory.bookingStatus,'cancelled'); assert.match(state.memory.enquiry,/cover=self/); assert.match(state.memory.enquiry,/city=Mumbai/);
  await x.locator('.xp.act-try').waitFor();
});

await journey('refinement: illustration motion settles on form interaction and product uses shared bounds', async p => {
  await p.emulateMedia({reducedMotion:'no-preference'}); await p.reload();
  await p.locator('svg.eo').waitFor();
  await p.waitForTimeout(200);
  const animated=await p.locator('svg.eo').evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.playState==='running'));
  assert.ok(animated,'the enquiry illustration loops while nothing is typed');
  assert.ok(await p.locator('.ill .ill-toggle').first().evaluate(e => e.getBoundingClientRect().width <= 1), 'no visible pause button');
  await p.locator('.ill .ill-toggle').first().focus(); await p.keyboard.press('Enter');
  assert.ok(await p.locator('.ill.halted').count() >= 1, 'the illustration can still be paused from the keyboard');
  await p.keyboard.press('Enter');
  await p.evaluate(() => localStorage.removeItem('wk-illustrations-paused'));
  await field(p,'Enter your client’s website').focus();
  assert.equal(await p.locator('svg.eo').evaluate(el=>el.getAnimations({subtree:true}).length),0,'input interaction immediately settles the illustration');
  await p.emulateMedia({reducedMotion:'reduce'});
  await toOpportunities(p);
  const bounds=await p.evaluate(()=>{const r=s=>{const a=document.querySelector(s).getBoundingClientRect();return {x:a.x,width:a.width,right:a.right,y:a.y,bottom:a.bottom}};return {copy:r('.st-product-copy'),preview:r('.st-preview'),next:r('.st-continue'),actions:r('.st-actions')};});
  assert.ok(bounds.preview.x>bounds.copy.right && bounds.preview.width>bounds.copy.width,'larger product on right');
  assert.ok(bounds.next.y>=bounds.preview.bottom,'Continue is separate');
  const picker=await p.locator('.st-pick').evaluate(el=>getComputedStyle(el).backgroundColor);
  assert.equal(picker,'rgba(0, 0, 0, 0)');
  await p.locator('.st-opt[aria-checked=true]').focus(); await p.keyboard.press('ArrowRight');
  assert.match(await p.locator('.st-opt[aria-checked=true]').innerText(),/Knowledge/);
  await p.keyboard.press('ArrowLeft');
  await openExperience(p);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await xp(p).getByRole('button',{name:/Let’s begin/}).click();
  assert.ok(await xp(p).locator('.app-frame').evaluate(el=>el.getAnimations().some(a=>a.effect.getTiming().duration>=350 && a.effect.getTiming().duration<=500)), 'product expands with a measured shared-element transition');
  await p.waitForTimeout(520);
  assert.ok(await xp(p).locator('.app-frame').evaluate(el=>el.getBoundingClientRect().width/innerWidth>.9));
});

await journey('refinement: guided manual takeover, explanation progress and reduced motion', async p => {
  await toOpportunities(p); await openExperience(p);
  const x=xp(p);
  await x.getByRole('button',{name:/Let’s begin/}).click();
  await x.getByRole('button',{name:'Guided walkthrough',exact:true}).click();
  await x.getByLabel('Type a message',{exact:true}).fill('What is excluded?');
  await x.getByRole('button',{name:'Send message',exact:true}).click();
  const count=await x.locator('.cs-user').count();
  await p.waitForTimeout(2100);
  assert.equal(await x.locator('.cs-user').count(),count,'manual input cancels automatic actions');
  assert.equal(await x.getByRole('button',{name:'Pause',exact:true}).count(),0);
  await closeExperience(p);
  await action(p,'Why this solution?').click();
  await p.keyboard.press('Escape');
  assert.deepEqual(await emphasis(p),{experience:'secondary',why:'primary',continue:'secondary'},'opening and immediately closing does not count as explanation exploration');
  await action(p,'Why this solution?').click();
  await p.locator('.xo-article').evaluate(el=>{el.scrollTop=500});
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('agency-kit-v8:onboarding')).draft?.progress?.leads?.viewed?.includes('how'));
  await p.keyboard.press('Escape');
  assert.deepEqual(await emphasis(p),{experience:'secondary',why:'secondary',continue:'primary'});
  await action(p,/Continue/).click();
  assert.equal(await p.locator('.rv-object .pe').evaluate(el=>el.getAnimations({subtree:true}).length),0,'static final object under reduced motion');
});

await journey('v30 requested changes: describe, clarify, review, confirm; v2 waits for approval and implementation stays locked', async p => {
  const at = (ph, st) => p.goto(base + `#/demo/projects/juniper-reactivation/${ph}/${st}`);
  await at('sell', 'revision');
  await p.waitForURL(/sell\/approval/);
  await heading(p, 'Waiting for Juniper Dental’s decision');
  assert.equal(await p.locator('.rv30').count(), 0, 'no change request page before the client asked for changes');
  await dock(p).click();
  const ask = p.locator('dialog.dc28[open]');
  await ask.getByRole('button', { name: /^Requested changes/ }).click();
  await p.waitForURL(/sell\/revision/);
  await heading(p, 'What would Juniper Dental like to change?');
  await text(p, 'We’ll help refine the solution, update the scope and recalculate the proposal.');
  assert.ok(await dock(p).isDisabled(), 'Continue waits for a description');
  // Leaving and coming back resumes the draft; implementation is locked meanwhile
  await field(p, /What did Juniper Dental ask for/).fill('Remove automated outreach, staff will send the messages themselves. It must also translate sign language from webcam video.');
  await field(p, 'Link').fill('https://juniperdental.example/notes');
  await click(p, 'Add');
  await p.locator('.rv30-list', { hasText: 'juniperdental.example/notes' }).waitFor();
  const impl = p.locator('#project-stages li', { hasText: 'Implementation' }).locator('[aria-disabled="true"]');
  assert.equal(await impl.getAttribute('title'), 'Waiting for approval of the revised proposal');
  await at('deliver', 'setup');
  await p.waitForURL(/sell\/approval/);
  await click(p, 'Continue the revision');
  await p.waitForURL(/sell\/revision/);
  assert.match(await field(p, /What did Juniper Dental ask for/).inputValue(), /automated outreach/);
  await dock(p).click();
  // Clarify: what matched, honestly labelled, and what isn't supported
  await text(p, 'A word match, so check it.');
  await p.locator('.rv30-chips', { hasText: 'Remove Automated outreach' }).waitFor();
  await p.locator('.rv30-limits', { hasText: 'sign language' }).waitFor();
  assert.ok(!(await p.getByRole('checkbox', { name: /Automated outreach/ }).isChecked()), 'the matched removal is pre-ticked off');
  await shot(p, 'desktop-30-revision-clarify');
  await dock(p).click();
  // Review: before → after per area, then one primary action
  const diff = p.locator('.rv30-diff');
  for (const area of ['Solution', 'Implementation', 'Scope', 'Economics', 'Proposal']) await diff.getByText(area, { exact: true }).waitFor();
  await diff.getByText('Removes Automated outreach').waitFor();
  assert.equal((await dock(p).innerText()).trim(), 'Confirm changes');
  await shot(p, 'desktop-31-revision-review');
  await readToEnd(p);
  await dock(p).click();
  // After Confirm changes: the affected sections in order — solution, scope, economics, proposal — never straight to pricing.
  await p.waitForURL(/discover\/solutions/);
  const trail = p.locator('.rv31-trail');
  assert.deepEqual((await trail.locator('li').allInnerTexts()).map(t => t.trim()), ['Requested changes', 'Solution', 'Scope', 'Economics', 'Proposal v2']);
  await trail.getByText('Modified functionality').waitFor();
  let d = await stored(p, 'demo');
  let j = d.projects.find(x => x.id === 'juniper-reactivation');
  const w = d.work.find(x => x.id === j.componentIds[0]);
  assert.ok(!w.config.capabilities.includes('send'), 'the solution configuration (and so its preview) changed');
  assert.deepEqual(j.proposals.map(x => x.version), [1], 'v2 is generated only after the review');
  assert.ok(j.requirements.some(r => /sign language/.test(r.text)), 'the unsupported part is recorded, not built');
  assert.equal(j.revision, undefined); assert.equal(j.revisions.length, 1);
  assert.equal(d.projects.filter(x => x.clientId === j.clientId && x.name === j.name).length, 1, 'no duplicate project');
  await at('sell', 'economics');
  assert.equal((await dock(p).innerText()).trim(), 'Review the solution first', 'economics waits for the solution and scope');
  await dock(p).click();
  await p.waitForURL(/discover\/solutions/);
  await p.locator('.step-dock .btn-primary', { hasText: 'Confirm the revised solution' }).waitFor();
  await shot(p, 'desktop-32-revision-review-solution');
  await dock(p).click();
  await p.waitForURL(/discover\/scope/);
  await p.locator('.rv31-trail li.here', { hasText: 'Scope' }).waitFor();
  await readToEnd(p);
  await dock(p).click();
  await p.waitForURL(/sell\/economics/);
  await p.locator('.rv31-trail li.here', { hasText: 'Economics' }).waitFor();
  await dock(p).click();
  await p.waitForURL(/sell\/proposal/);
  await heading(p, 'Proposal v2 for Juniper Dental');
  await p.locator('.rv30-done').waitFor();
  d = await stored(p, 'demo');
  j = d.projects.find(x => x.id === 'juniper-reactivation');
  assert.deepEqual(j.proposals.map(x => [x.version, x.decision?.status, Boolean(x.sharedAt)]), [[1, 'changes', true], [2, undefined, false]], 'v1 kept with its decision; v2 waits to be shared');
  await at('deliver', 'build');
  await p.waitForURL(/sell\/approval/);
  // Approving v2 reopens implementation
  await at('sell', 'proposal');
  await dock(p).click();
  await ask.getByRole('button', { name: /^Approved/ }).click();
  await p.waitForURL(/deliver\/setup/);
  d = await stored(p, 'demo');
  j = d.projects.find(x => x.id === 'juniper-reactivation');
  assert.equal(j.agreement.proposal, 2);
});

await journey('v30 requested changes: cancelling discards the draft and changes nothing', async p => {
  await p.goto(base + '#/demo/projects/juniper-reactivation/sell/proposal');
  const before = (await stored(p, 'demo')).work;
  await dock(p).click();
  await p.locator('dialog.dc28[open]').getByRole('button', { name: /^Requested changes/ }).click();
  await p.waitForURL(/sell\/revision/);
  await field(p, /What did Juniper Dental ask for/).fill('Remove automated outreach.');
  await p.locator('.step-dock').getByRole('button', { name: 'Cancel' }).click();
  await p.waitForURL(/sell\/approval/);
  const d = await stored(p, 'demo');
  assert.equal(d.projects.find(x => x.id === 'juniper-reactivation').revision, undefined, 'the draft is discarded');
  assert.deepEqual(d.work, before, 'nothing in the solution changed');
  assert.equal(await p.locator('.step-dock .btn-primary').innerText().then(t => t.trim()), 'Describe the changes');
});

await browser.close();
if (failures) { console.error(failures + ' journey(s) failed'); process.exit(1); }
console.log('All browser journeys passed');
