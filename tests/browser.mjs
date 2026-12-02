import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173/';
const screenshots = process.env.SCREENSHOT_DIR;
if (screenshots) await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome') });
let failures = 0;
async function journey(name, run, viewport = { width: 1440, height: 900 }) {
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
const fill = async (p, label, value) => { const field = p.getByLabel(label, { exact: false }).first(); await field.fill(value); };

await journey('opens straight into onboarding with a three-option prototype menu and no branding', async p => {
  await heading(p, /What could you sell/);
  assert.equal(await p.getByText(/scenario|launcher/i).count(), 0);
  await click(p, 'Prototype');
  const items = await p.getByRole('menuitem').allInnerTexts();
  assert.equal(items.length, 3);
  assert.deepEqual(items.map(x => x.split('\n')[0]), ['Restart onboarding', 'Open workspace', 'Load demo workspace']);
  await p.keyboard.press('Escape');
  assert.equal(await p.getByRole('menu').count(), 0);
  assert.doesNotMatch(await p.content(), /nitro/i);
  await shot(p, '01-entry');
});

await journey('onboarding: client, reading, opportunity, demo, earnings and save carry everything forward', async p => {
  await fill(p, 'Client name', 'Maple & Main Salon');
  await fill(p, 'Client website', 'mapleandmain.example');
  await button(p, 'Find opportunities').dblclick();
  await heading(p, 'Here’s what we found');
  await text(p, 'Fictional example site');
  await p.reload();
  await heading(p, 'Here’s what we found');
  await click(p, 'Yes, a team');
  await click(p, 'See the opportunity');
  await heading(p, 'Lead Qualification & Booking Desk');
  await text(p, 'Takes bookings or appointments');
  await shot(p, '02-opportunity');
  await click(p, /Preview Maple & Main Salon’s booking assistant/);
  await heading(p, /Try Maple & Main Salon’s booking assistant/);
  await p.locator('.chips button').first().click();
  await p.locator('.msg.user').first().waitFor();
  await click(p, 'Play guided walkthrough');
  await text(p, /Step \d of \d/);
  await click(p, 'Pause');
  await shot(p, '03-demo');
  await click(p, 'See what you could earn');
  await heading(p, /What you could earn from Maple & Main Salon/);
  const monthly = p.getByLabel('Monthly price');
  await monthly.fill('0');
  await text(p, 'At this price you lose');
  await monthly.fill('400');
  await shot(p, '04-earnings');
  await click(p, 'Save this opportunity');
  await heading(p, 'Keep what you’ve built');
  await button(p, 'Save in this browser without an account').dblclick();
  await heading(p, 'Lead Qualification & Booking Desk');
  await text(p, 'Saved to your workspace');
  const saved = await stored(p, 'onboarding');
  assert.equal(saved.clients.length, 1, 'double submission creates one client');
  assert.equal(saved.work.length, 1, 'double submission creates one solution');
  assert.equal(saved.work[0].estimate.monthlyPrice, 400, 'earnings carried into the workspace');
  assert.equal(saved.agency.developers, 'yes');
  assert.equal(saved.draft, undefined);
  await shot(p, '05-saved');
});

await journey('simulated Google sign-in is labelled and records only a local event', async p => {
  await click(p, /Maple & Main Salon/);
  await click(p, 'See the opportunity');
  await click(p, /Preview Maple/);
  await click(p, 'See what you could earn');
  await click(p, 'Save this opportunity');
  await text(p, 'Sign-in is simulated');
  await click(p, /Continue with Google/);
  await heading(p, 'Simulated Google sign-in');
  await fill(p, 'Agency name', 'Juniper Studio');
  await click(p, 'Create my workspace');
  await text(p, 'nothing was sent to Google');
  const saved = await stored(p, 'onboarding');
  assert.equal(saved.account.method, 'google-simulated');
  assert.equal(saved.name, 'Juniper Studio');
  await p.goto(base + '#/saved/account');
  await text(p, 'Google (simulated');
});

await journey('no clear match is reported honestly and offers a manual choice', async p => {
  await fill(p, 'Client name', 'Quiet Co');
  await fill(p, 'Client website', 'quiet.example');
  await click(p, 'Find opportunities');
  await heading(p, /We couldn’t read quiet.example/);
  await click(p, 'See what fits');
  await heading(p, /No clear opportunity for Quiet Co/);
  await click(p, 'I already know what they need');
  await p.getByRole('radio', { name: /Request & Approval Desk/ }).check();
  await click(p, 'Use this solution');
  await heading(p, /Try Quiet Co’s request desk/);
});

await journey('restart onboarding keeps saved records; the three states stay isolated', async p => {
  await click(p, /Maple & Main Salon/);
  await click(p, 'See the opportunity');
  await menu(p, /Restart onboarding/);
  await heading(p, 'Restart onboarding?');
  await click(p, 'Restart onboarding');
  await heading(p, /What could you sell/);
  assert.equal(await p.getByLabel('Client name').inputValue(), '');
  await menu(p, /Open workspace/);
  await heading(p, 'Find your first opportunity');
  await menu(p, /Load demo workspace/);
  await heading(p, 'What’s next');
  await text(p, 'Resolve the open incident');
  await p.goto(base + '#/workspace/clients');
  await text(p, 'No clients yet');
  const demo = await stored(p, 'demo');
  assert.equal(demo, null, 'loading the demo does not write until something changes');
});

await journey('demo workspace: billing separates projected, estimated, sample and invoiced figures', async p => {
  await p.goto(base + '#/demo/billing');
  await heading(p, 'Billing');
  await text(p, 'Projected');
  await text(p, 'This prototype doesn’t issue invoices or take payments');
  await text(p, 'Sample data');
  await text(p, 'Pipeline, not counted (2)');
  assert.equal(await p.locator('.bill-client').count(), 2, 'only verified live releases are billed');
  await shot(p, '06-billing');
  await p.goto(base + '#/demo/solutions/harbor-requests/maintain');
  await text(p, 'Approvals delayed');
  await click(p, 'Reconnect (simulated)');
  await click(p, 'Run health check');
  await text(p, 'Incident resolved');
  await shot(p, '07-maintain');
});

await journey('template-first build, blocked tests, recovery and idempotent deployment', async p => {
  await menu(p, /Open workspace/);
  await p.goto(base + '#/workspace/templates');
  assert.equal(await p.locator('.template-grid li').count(), 7);
  await p.getByRole('link', { name: /Lead Qualification & Booking Desk/ }).click();
  await heading(p, 'Lead Qualification & Booking Desk');
  await p.locator('.chips button').first().click();
  await click(p, /Use for a client/).catch(() => p.getByRole('link', { name: /Use for a client/ }).click());
  await fill(p, 'Client name', 'Birch Dental');
  await fill(p, 'Website', 'birchdental.example');
  await click(p, /Add client and open the demo/);
  await heading(p, /Show Birch Dental what they’d get/);
  await p.goto(p.url().replace('/explore', '/deploy'));
  await text(p, 'Deployment stays locked');
  await p.getByRole('link', { name: /Build/ }).first().click();
  await heading(p, 'Build');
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
  await fill(p, 'Escalation email', 'ops@birchdental.example');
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
  await click(p, 'Open operations');
  await text(p, 'Simulated deployments receive no real traffic');
  await p.goBack();
  await heading(p, 'Deploy');
  await shot(p, '08-deployed');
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

await journey('clients can be imported without duplicates and exported', async p => {
  await menu(p, /Open workspace/);
  await p.goto(base + '#/workspace/clients');
  const csv = 'name,website\nMaple,maple.com\nMaple again,https://www.maple.com\nHarbor,harbor.com\n';
  await p.locator('input[type=file]').setInputFiles({ name: 'clients.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await text(p, 'Imported 2 clients. 1 already in your list.');
  const download = p.waitForEvent('download');
  await click(p, 'Export CSV');
  assert.match((await download).suggestedFilename(), /clients\.csv$/);
});

await journey('offline state is announced', async (p, context) => {
  await context.setOffline(true);
  await text(p, 'You’re offline');
  await context.setOffline(false);
});

await journey('mobile onboarding fits the screen', async p => {
  await heading(p, /What could you sell/);
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 1, 'no horizontal scroll');
  await click(p, /Fernwood Outdoor/);
  await heading(p, 'Here’s what we found');
  await shot(p, '09-mobile');
}, { width: 390, height: 844 });

await browser.close();
if (failures) { console.error(failures + ' journey(s) failed'); process.exit(1); }
console.log('All browser journeys passed');
