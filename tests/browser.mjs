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
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(base);
    await run(page);
    assert.deepEqual(errors, []);
    console.log('PASS', name);
  } catch (error) {
    failures++;
    console.error('FAIL', name, error.message);
  } finally {
    await context.close();
  }
}
const click = (p, name) => p.getByRole('button', { name, exact: true }).click();
const link = (p, name) => p.getByRole('link', { name, exact: true }).click();
const heading = (p, name) => p.getByRole('heading', { name, exact: true }).first().waitFor();
const text = (p, value) => p.getByText(value, { exact: false }).first().waitFor();
const mode = async (p, value) => { await click(p, 'Prototype states'); await click(p, value); };
const shot = async (p, name) => {
  if (screenshots) {
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: join(screenshots, name + '.png'), fullPage: true });
  }
};

try {
  const fillDemo = (page, field) => click(page, 'Fill demo data for ' + field);
  async function bookingExample(p) {
    await click(p, 'Find a client opportunity');
    await fillDemo(p, 'Client name');
    assert.equal(await p.getByLabel('Client name', { exact: true }).inputValue(), 'Maple & Main Salon');
    assert.equal(await p.getByLabel('Client website', { exact: true }).inputValue(), '');
    await fillDemo(p, 'Client website');
    assert.equal(await p.getByLabel('Client website', { exact: true }).inputValue(), 'mapleandmain.example');
    assert.equal(await p.getByLabel('Client name', { exact: true }).inputValue(), 'Maple & Main Salon');
    await shot(p, p.viewportSize()?.width === 390 ? 'after-mobile-fields' : 'after-fields');
    await click(p, 'Find opportunities');
    await heading(p, 'Book a haircut online');
  }

  await journey('Salon example and per-field demo fill lead to a locally recorded sign-up', async p => {
    await shot(p, 'after-entry');
    await bookingExample(p);
    await click(p, 'Can I book a haircut on Saturday?');
    await click(p, 'Book Saturday at 10:30');
    await text(p, 'Sample booking confirmed');
    await shot(p, 'after-preview');
    await click(p, 'See the estimate');
    await p.getByText('Cost breakdown and usage scenarios', { exact: true }).click();
    await p.getByLabel('Monthly requests', { exact: true }).fill('500');
    await p.getByLabel('Client setup fee ($)', { exact: true }).fill('4000');
    await fillDemo(p, 'Client setup fee ($)');
    assert.equal(await p.getByLabel('Client setup fee ($)', { exact: true }).inputValue(), '2800');
    assert.equal(await p.getByLabel('Monthly requests', { exact: true }).inputValue(), '500');
    await p.getByLabel('Client setup fee ($)', { exact: true }).fill('4000');
    await shot(p, 'after-economics');
    await p.reload();
    await p.getByText('Cost breakdown and usage scenarios', { exact: true }).click();
    assert.equal(await p.getByLabel('Monthly requests', { exact: true }).inputValue(), '500');
    await click(p, 'Save and set up your workspace');
    await heading(p, 'Create your workspace');
    await fillDemo(p, 'Agency name (optional)');
    assert.equal(await p.getByLabel('Agency name (optional)', { exact: true }).inputValue(), 'Juniper Studio');
    await shot(p, 'after-signup');
    await click(p, 'Sign up with Google Demo');
    await text(p, 'Demo account created');
    await link(p, 'View local sign-up activity');
    await heading(p, 'Local sign-up activity');
    await text(p, 'signup_demo');
    await p.reload();
    await text(p, 'Google (simulated)');
    await link(p, 'Back to workspace');
    await p.locator('.row-list a').first().click();
    await click(p, 'Economics');
    assert.equal(await p.getByLabel('Client setup fee ($)', { exact: true }).inputValue(), '4000');
    await p.reload();
    await heading(p, 'Check the economics');
    await text(p, 'Juniper Studio');
  });

  await journey('Unknown website, no reliable match, back and saved client', async p => {
    await click(p, 'Find a client opportunity');
    await p.getByLabel('Client name', { exact: true }).fill('Orchid');
    await p.getByLabel('Client website', { exact: true }).fill('invalid');
    await click(p, 'Find opportunities');
    await p.getByRole('alert').waitFor();
    await p.getByLabel('Client website', { exact: true }).fill('orchid.example');
    await click(p, 'Find opportunities');
    await text(p, 'no verified reading');
    await fillDemo(p, 'Business context');
    assert.equal(await p.getByLabel('Business context', { exact: true }).inputValue(), 'They miss requests while serving customers and want visitors to book an appointment online.');
    await p.getByLabel('Business context', { exact: true }).fill('They sell lamps from a physical store.');
    await click(p, 'Find the best fit');
    await heading(p, 'No supported match yet');
    await click(p, 'Save client for later');
    await click(p, 'Save locally as a guest');
    await heading(p, 'Orchid');
    await p.goto(base + '#/saved/activity');
    await text(p, 'No demo sign-up recorded');
  });

  await journey('Exactly three entries, isolated draft, clean workspace and populated demo', async p => {
    await click(p, 'Find a client opportunity');
    await click(p, 'Prototype states');
    assert.deepEqual(await p.locator('.state-menu button').allTextContents(), ['Restart onboarding', 'Open workspace', 'Load demo workspace']);
    await click(p, 'Open workspace');
    await heading(p, 'What could you sell next?');
    await link(p, 'Clients');
    await heading(p, 'Clients');
    assert.equal(await p.locator('.row-list a').count(), 0);
    await mode(p, 'Load demo workspace');
    await link(p, 'Clients');
    await heading(p, 'Clients');
    assert.equal(await p.locator('.row-list a').count(), 4);
    await link(p, 'Billing');
    await text(p, '7,200 sample requests');
    await shot(p, 'after-billing');
    await mode(p, 'Open workspace');
    await link(p, 'Clients');
    await heading(p, 'Clients');
    assert.equal(await p.locator('.row-list a').count(), 0);
    await p.goto(base);
    await heading(p, 'Add a client');
    await mode(p, 'Restart onboarding');
    await p.getByRole('alertdialog').getByRole('button', { name: 'Restart onboarding' }).click();
    await click(p, 'Find a client opportunity');
    assert.equal(await p.getByLabel('Client name', { exact: true }).inputValue(), '');
    await mode(p, 'Load demo workspace');
    await link(p, 'Clients');
    await heading(p, 'Clients');
    assert.equal(await p.locator('.row-list a').count(), 4);
  });

  await journey('All seven interactive demos, guided playback and client-free preview links', async p => {
    await mode(p, 'Open workspace');
    await link(p, 'Templates');
    await heading(p, 'Solutions you can sell');
    const urls = await p.locator('.template').evaluateAll(links => links.map(a => a.href));
    assert.equal(urls.length, 7);
    await shot(p, 'after-templates');
    for (const url of urls) {
      await p.goto(url);
      await p.getByRole('region', { name: 'Interactive solution preview' }).waitFor();
      await click(p, 'Guided walkthrough');
      await text(p, '1 of 3');
      await p.locator('.example-actions button').first().click();
      await text(p, '2 of 3');
      await p.locator('.sample .small').click();
      await text(p, '3 of 3');
      assert.equal(await p.locator('.conversation .result').count(), 1);
      await click(p, 'Try another request');
      await p.locator('.example-actions button').last().click();
      await p.locator('.sample .small').click();
      assert.equal(await p.locator('.conversation .result').count(), 1);
      await text(p, 'Share local sample');
      await p.getByText('Share local sample', { exact: true }).click();
      assert.match(await p.getByRole('link', { name: 'Open sample' }).getAttribute('href'), /^#\/preview\/[a-z]+$/);
    }
  });

  await journey('Template-first, reactive path, scoped costs, guarded test and deployment recovery', async p => {
    await mode(p, 'Open workspace');
    await link(p, 'Templates');
    await p.locator('.template').filter({ hasText: 'Knowledge & Action Assistant' }).click();
    await link(p, 'Add a client');
    await p.getByLabel('Client name', { exact: true }).fill('North Labs');
    await p.getByLabel('Client website', { exact: true }).fill('north.example');
    await click(p, 'Find opportunities');
    await heading(p, 'Explore the solution');
    await click(p, 'Deploy');
    await text(p, 'Current configuration needs passing tests');
    assert.equal(await p.getByRole('button', { name: 'Deploy sample release' }).count(), 0);
    await click(p, 'Build');
    await fillDemo(p, 'Escalation email');
    assert.equal(await p.getByLabel('Escalation email', { exact: true }).inputValue(), 'frontdesk@example.com');
    await p.getByLabel('Record access approval for the sandbox', { exact: true }).check();
    await p.getByLabel('A required connection is unsupported', { exact: true }).check();
    await click(p, 'Test');
    await click(p, 'Run local tests');
    await text(p, 'A required connector has no confirmed support');
    await click(p, 'Build');
    await p.getByLabel('A required connection is unsupported', { exact: true }).uncheck();
    await p.getByLabel('Optional assistance').selectOption('implementation');
    await text(p, '$3,410.00');
    await p.getByLabel('Optional assistance').selectOption('consultation');
    await text(p, '$2,510.00');
    await p.getByLabel('Optional assistance').selectOption('none');
    await text(p, '$2,210.00');
    await p.getByLabel('Approval for ticket or calendar actions', { exact: true }).uncheck();
    await text(p, '$1,950.00');
    await click(p, 'Review test requirements');
    await p.getByText('Practice test recovery', { exact: true }).click();
    await click(p, 'Simulate a failed test');
    await text(p, 'Sample response timed out');
    await click(p, 'Run local tests');
    await click(p, 'Review deployment');
    await p.getByText('Practice deployment recovery', { exact: true }).click();
    await click(p, 'Simulate a failed deployment');
    await text(p, 'sample deployment failed');
    await click(p, 'Retry sample deployment');
    await p.getByText('Practice verification recovery', { exact: true }).click();
    await click(p, 'Simulate failed verification');
    await text(p, 'sample availability check failed');
    await click(p, 'Verify sample release');
    await heading(p, 'Operational status');
    await text(p, 'Version 2');
    await click(p, 'Build');
    await p.getByLabel('Approval for ticket or calendar actions', { exact: true }).check();
    await click(p, 'Deploy');
    await text(p, 'Current configuration needs passing tests');
    await click(p, 'Maintain');
    await text(p, 'draft has changes');
    await link(p, 'Review client operating costs');
    await heading(p, 'Client billing');
    await text(p, 'North Labs');
    await link(p, 'Open client');
    await click(p, 'I have a client requirement');
    await p.getByLabel('Which solution fits the brief?').selectOption('knowledge');
    await click(p, 'Explore the chosen solution');
    await link(p, 'Active solutions');
    await heading(p, 'Active solutions');
    assert.equal(await p.locator('.row-list a').count(), 1);
  });

  await journey('Opt-in homepage reading uses only returned content and recovers when blocked', async p => {
    await p.route('https://studio.example.org/', route => route.fulfill({
      status: 200, contentType: 'text/html', headers: { 'Access-Control-Allow-Origin': '*' },
      body: '<main>Our team qualifies inbound leads and books appointments. <script>Shopify marketing</script></main>',
    }));
    await click(p, 'Find a client opportunity');
    await p.getByLabel('Client name', { exact: true }).fill('Hawthorn');
    await p.getByLabel('Client website', { exact: true }).fill('studio.example.org');
    await p.reload();
    assert.equal(await p.getByLabel('Client name', { exact: true }).inputValue(), 'Hawthorn');
    await click(p, 'Find opportunities');
    await click(p, 'Try reading the public homepage');
    await text(p, 'Homepage excerpt added');
    await click(p, 'Find the best fit');
    await heading(p, 'Appointment booking');
    await p.getByText('Why this fits', { exact: true }).click();
    await text(p, 'qualifies inbound leads and books appointments');
    await click(p, 'Back');
    await p.unroute('https://studio.example.org/');
    await p.route('https://studio.example.org/', route => route.abort());
    await click(p, 'Try reading the public homepage');
    await text(p, 'could not read the public homepage');
  });

  await journey('CSV import avoids duplicates and exports client list', async p => {
    await mode(p, 'Open workspace');
    await link(p, 'Clients');
    await heading(p, 'Clients');
    await p.getByText('Import or export clients', { exact: true }).click();
    await fillDemo(p, 'CSV or XLSX file');
    await text(p, 'sample-clients.csv · 1 valid rows');
    assert.equal(await p.locator('.row-list a').count(), 0);
    await p.getByLabel('CSV or XLSX file', { exact: true }).setInputFiles({ name: 'clients.csv', mimeType: 'text/csv', buffer: Buffer.from('Client name,Website,Business context\nDelta,delta.example,Inbound leads\nDelta duplicate,delta.example,') });
    await click(p, 'Import valid clients');
    await text(p, '1 duplicate rows skipped');
    const download = p.waitForEvent('download');
    await click(p, 'Export client list');
    assert.equal((await download).suggestedFilename(), 'clients.csv');
  });

  await journey('Earlier records can be copied and exported without changing the original', async p => {
    const key = 'agency-kit-v6:agency';
    const original = { orgs: [{ id: 'old', name: 'Earlier agency' }], session: { orgId: 'old' },
      clients: [{ id: 'c1', orgId: 'old', status: 'active', name: 'Earlier client', website: 'earlier.example', description: 'Vendor onboarding' }],
      projects: [{ clientId: 'c1', id: 'earlier-release' }] };
    await p.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [key, original]);
    await mode(p, 'Open workspace');
    await link(p, 'Clients');
    await p.getByText('Earlier workspace records', { exact: true }).click();
    await p.getByRole('combobox').selectOption('agency');
    await click(p, 'Copy clients');
    await text(p, '1 client copied');
    await click(p, 'Copy clients');
    await text(p, '0 clients copied');
    const download = p.waitForEvent('download');
    await click(p, 'Download earlier records');
    assert.equal((await download).suggestedFilename(), 'earlier-workspace.json');
    assert.deepEqual(await p.evaluate(key => JSON.parse(localStorage.getItem(key)), key), original);
    await link(p, 'Active solutions');
    await heading(p, 'Active solutions');
    assert.equal(await p.locator('.row-list a').count(), 0);
  });

  await journey('Mobile layout, keyboard entry and appointment preview', async p => {
    await p.keyboard.press('Tab');
    assert.equal(await p.evaluate(() => document.activeElement?.textContent?.trim()), 'Agency Kit');
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(await fits());
    await bookingExample(p);
    assert.ok(await fits());
    await shot(p, 'after-mobile');
  }, { width: 390, height: 844 });
} finally {
  await browser.close();
}
if (failures) process.exitCode = 1;
