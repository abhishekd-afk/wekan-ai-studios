// Audit-only capture script. Lives outside the repo; drives the running dev server read-only.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '/Users/admin/Downloads/Agency_Kit/node_modules/playwright-core/index.mjs';

const base = 'http://127.0.0.1:5173/';
const out = process.env.OUT || '/Users/admin/Downloads/Agency_Kit/review/audit/baseline-viewport';
const only = process.env.ONLY || 'onboarding,workspace,mobile,compact';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const log = [];
const note = (k, v) => { log.push({ k, v }); console.log(k, typeof v === 'string' ? v : JSON.stringify(v)); };

async function ctx(viewport, reduced = false) {
  const c = await browser.newContext({ viewport, reducedMotion: reduced ? 'reduce' : 'no-preference', deviceScaleFactor: 1 });
  const p = await c.newPage();
  p.setDefaultTimeout(7000);
  p.on('pageerror', e => note('pageerror', e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') note('console.' + m.type(), m.text().slice(0, 300)); });
  return { c, p };
}
const shot = async (p, name) => { try { await p.screenshot({ path: join(out, name + '.png') }); } catch (e) { note('shotfail ' + name, e.message); } };
const step = async (name, fn) => { try { await fn(); } catch (e) { note('FAIL ' + name, e.message.split('\n')[0]); } };
const film = async (p, name, times) => { let t0 = Date.now(); for (const t of times) { const wait = t - (Date.now() - t0); if (wait > 0) await p.waitForTimeout(wait); await shot(p, `${name}-${String(t).padStart(4, '0')}ms`); } };
/** Scrolls whichever element scrolls the main content and captures successive viewports. */
async function scrollShots(p, name, max = 4) {
  await shot(p, name + '-a');
  for (let i = 1; i < max; i++) {
    const moved = await p.evaluate(() => {
      const els = [...document.querySelectorAll('dialog[open] *'), ...document.querySelectorAll('main, main *, .content'), document.scrollingElement].filter(Boolean);
      const el = els.find(e => e.scrollHeight - e.clientHeight > 20 && getComputedStyle(e).overflowY !== 'hidden' && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)));
      if (!el) return false;
      const before = el.scrollTop; el.scrollTop += el.clientHeight * 0.85; return el.scrollTop !== before;
    });
    if (!moved) break;
    await p.waitForTimeout(250);
    await shot(p, `${name}-${'abcdefgh'[i]}`);
  }
}
const metrics = (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].slice(0, 6).map(e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return { sel, text: (e.innerText || '').slice(0, 50), fs: s.fontSize, fw: s.fontWeight, lh: s.lineHeight, ls: s.letterSpacing, color: s.color, bg: s.backgroundColor, tt: s.textTransform, w: Math.round(r.width), h: Math.round(r.height), transition: s.transition.slice(0, 120) }; }), sel);

/* ---------------- Onboarding, Star Health, motion on ---------------- */
if (only.includes('onboarding')) {
  const { c, p } = await ctx({ width: 1440, height: 900 });
  await p.goto(base);
  await step('intro', async () => {
    await p.getByRole('heading', { name: 'Sell AI solutions to your clients.' }).waitFor();
    await film(p, 'ob-00-intro-film', [0, 500, 1000, 1600, 2400, 3400, 5000]);
    note('intro metrics', await metrics(p, 'h1, .st-hero p, .st-cta, .st-form input, .st-trusted, .st-sample, .st-note'));
    await p.locator('.st-cta').hover(); await p.waitForTimeout(300); await shot(p, 'ob-01-intro-cta-hover');
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(200); await shot(p, 'ob-02-intro-focus');
    await p.getByRole('button', { name: 'Find opportunities' }).click(); await p.waitForTimeout(300); await shot(p, 'ob-03-intro-empty-error');
    await p.getByRole('button', { name: 'Prototype controls' }).click(); await p.waitForTimeout(250); await shot(p, 'ob-04-prototype-menu'); await p.keyboard.press('Escape');
  });
  await step('reading', async () => {
    await p.getByRole('button', { name: 'Fill demo data' }).first().click();
    await p.waitForTimeout(200); await shot(p, 'ob-05-filled');
    await p.getByRole('button', { name: 'Find opportunities' }).click();
    await film(p, 'ob-06-reading-film', [0, 300, 700, 1200, 1800, 2600, 3600, 5000]);
    await p.locator('.st-know').waitFor({ timeout: 12000 });
    await film(p, 'ob-07-understanding-film', [0, 600, 1500, 3000, 6000]);
    note('understanding metrics', await metrics(p, 'h1, .st-findings strong, .st-findings p, .st-source, .st-nudge p, .st-nudge .btn-primary, .st-f-ico'));
  });
  await step('editor', async () => {
    await p.getByRole('button', { name: 'Edit or add information' }).click();
    await p.waitForTimeout(400); await shot(p, 'ob-08-editor-found');
    const ed = p.locator('dialog.ed2[open]');
    await ed.getByRole('tab', { name: /^Client$/ }).click(); await p.waitForTimeout(200); await shot(p, 'ob-09-editor-client');
    await ed.getByRole('tab', { name: /Add information/ }).click(); await p.waitForTimeout(200); await shot(p, 'ob-10-editor-add');
    await ed.getByLabel(/Notes about/).fill('api key sk-abcdefgh12345'); await p.waitForTimeout(300); await shot(p, 'ob-11-editor-credential-warning');
    await ed.getByLabel(/Notes about/).fill('');
    await ed.locator('.ed2-foot').getByRole('button', { name: 'Cancel' }).click();
  });
  await step('opportunities', async () => {
    await p.locator('.st-nudge .btn-primary').click();
    await film(p, 'ob-12-opps-film', [0, 250, 600, 1200]);
    note('opps metrics', await metrics(p, 'h1, h2, .st-opt, .st-actions button, .st-continue button, .st-preview p'));
    await p.locator('.st-opt', { hasText: 'Policy Knowledge' }).click(); await p.waitForTimeout(500); await shot(p, 'ob-13-opps-second');
    await p.locator('.st-opt', { hasText: 'Lead Qualification' }).click(); await p.waitForTimeout(400);
    await p.locator('.st-preview').hover(); await p.waitForTimeout(300); await shot(p, 'ob-14-opps-preview-hover');
  });
  await step('experience', async () => {
    await p.locator('.st-actions, .st-continue').getByRole('button', { name: /Experience the product/ }).click();
    await film(p, 'ob-15-xp-open-film', [0, 120, 250, 420, 700, 1200]);
    const x = p.locator('dialog.xp-dialog[open]');
    await x.getByRole('button', { name: /Let’s begin/ }).click();
    await film(p, 'ob-16-xp-begin-film', [0, 200, 500, 1000]);
    await x.locator('.xp-app-slot .cs-starters').getByRole('button', { name: /Find cover for my family/ }).click();
    await p.waitForTimeout(1800); await shot(p, 'ob-17-xp-enquiry-form');
    const form = x.getByRole('form', { name: 'Enquiry' });
    await form.getByRole('radio', { name: /My parents/ }).click();
    await form.getByRole('button', { name: 'More people' }).click();
    await form.getByRole('radio', { name: '₹25 lakh' }).click();
    await form.locator('select').selectOption({ index: 1 });
    await form.getByRole('radio', { name: 'This week' }).click();
    await shot(p, 'ob-18-xp-enquiry-filled');
    await form.getByRole('button', { name: /Send enquiry/ }).click();
    await film(p, 'ob-19-xp-after-send-film', [0, 400, 900, 1600, 2600, 4000]);
    await x.locator('.sw-cal').last().locator('.sw-day button').first().click();
    await p.waitForTimeout(400); await shot(p, 'ob-20-xp-confirm-dialog');
    await x.locator('.sw-confirm .app-btn').first().click();
    await film(p, 'ob-21-xp-booked-film', [0, 300, 700, 1200, 2000, 3200]);
    await x.getByRole('button', { name: 'Technical view', exact: true }).click(); await p.waitForTimeout(500); await shot(p, 'ob-22-xp-technical');
    await x.getByRole('button', { name: 'Technical view', exact: true }).click(); await p.waitForTimeout(300);
    await x.getByRole('button', { name: /See the business impact/ }).click();
    await film(p, 'ob-23-xp-outcome-film', [0, 200, 450, 800, 1400, 2200]);
    await x.getByRole('button', { name: /See the comparison/ }).click();
    await film(p, 'ob-24-xp-compare-film', [0, 250, 600, 1100, 1800, 2800]);
    await x.getByRole('button', { name: 'Back to product' }).click(); await p.waitForTimeout(600); await shot(p, 'ob-25-xp-back-to-product');
    await x.getByRole('button', { name: 'Guided walkthrough', exact: true }).click(); await p.waitForTimeout(1500); await shot(p, 'ob-26-xp-guided');
    await x.getByRole('button', { name: 'Pause' }).click().catch(() => {});
    await x.locator('.xp-tools').getByRole('button', { name: 'Close', exact: true }).click();
    await p.waitForTimeout(600); await shot(p, 'ob-27-opps-after-xp');
  });
  await step('why', async () => {
    await p.locator('.st-actions, .st-continue').getByRole('button', { name: 'Why this solution?' }).click();
    await p.waitForTimeout(600);
    await scrollShots(p, 'ob-28-why', 8);
    await p.getByRole('button', { name: 'Ask about this solution' }).click(); await p.waitForTimeout(500); await shot(p, 'ob-29-why-ask');
    await p.locator('.xo-assistant button', { hasText: /What could go wrong/ }).click().catch(() => {});
    await p.waitForTimeout(1500); await shot(p, 'ob-30-why-ask-answer');
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  });
  await step('reveal', async () => {
    await p.locator('.st-actions, .st-continue').getByRole('button', { name: /Continue/ }).click();
    await film(p, 'ob-31-reveal-film', [0, 300, 700, 1300, 2200, 3500]);
    note('reveal metrics', await metrics(p, 'h1, .rv-id, .rv-next, .btn-primary, .rv-fine, .fine'));
    await p.getByRole('button', { name: 'Continue with this opportunity' }).click(); await p.waitForTimeout(500); await shot(p, 'ob-32-signin');
    await p.getByRole('button', { name: 'Continue with Google' }).click(); await p.waitForTimeout(500); await shot(p, 'ob-33-google-sim');
    await p.locator('.g-account').first().click(); await p.waitForTimeout(300); await shot(p, 'ob-34-google-chosen');
    await p.getByRole('button', { name: 'Continue to the project' }).click();
    await p.locator('.project').waitFor(); await p.waitForTimeout(800); await scrollShots(p, 'ob-35-pathA-project', 3);
  });
  await c.close();
}

/* ---------------- Demo workspace: every destination and every project step ---------------- */
if (only.includes('workspace')) {
  const { c, p } = await ctx({ width: 1440, height: 900 });
  await p.goto(base);
  await p.getByRole('button', { name: /Prototype/ }).click();
  await p.getByRole('menuitem', { name: /Load populated demo/ }).click();
  await p.waitForTimeout(800);
  const go = async h => { await p.evaluate(h => { location.hash = h; }, h); };
  await go('#/demo/projects'); await p.waitForTimeout(600);
  const projects = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/projects/"]')].map(a => a.getAttribute('href').match(/projects\/([^/?#]+)/)?.[1]).filter(x => x && x !== 'new'))].map(id => ({ id, name: [...document.querySelectorAll(`a[href*="/projects/${id}"]`)].map(a => a.innerText.trim()).find(Boolean)?.slice(0, 60) })));
  note('demo projects', projects);
  await go('#/demo/clients'); await p.waitForTimeout(600);
  const clients = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/clients/"]')].map(a => a.getAttribute('href').match(/clients\/([^/?#]+)/)?.[1]).filter(x => x && x !== 'new'))]);
  note('demo clients', clients);
  p.goto = async url => { await go(url.replace(base, '')); };
  const routes = [['ws-01-home', ''], ['ws-02-clients', 'clients'], ['ws-03-client-detail', 'clients/' + clients[0]], ['ws-04-projects', 'projects'], ['ws-05-new-project', 'projects/new'],
    ['ws-06-templates', 'templates'], ['ws-07-template-detail', 'templates/leads'], ['ws-08-billing', 'billing'], ['ws-09-billing-client', 'billing/' + clients[0]], ['ws-10-help', 'help'],
    ...['profile', 'agency', 'branding', 'team', 'commercial', 'notifications', 'security'].map((t, i) => [`ws-11-settings-${i}-${t}`, 'settings/' + t])];
  for (const [name, r] of routes) await step(name, async () => { await p.goto(base + '#/demo/' + r); await p.waitForTimeout(700); await scrollShots(p, name, 4); });
  await step('home-metrics', async () => { await p.goto(base + '#/demo'); await p.waitForTimeout(500); note('home metrics', await metrics(p, 'h1, h2, .sidebar a, .btn-primary, .side-new, .sample-note')); });
  await step('rail-collapse', async () => { await p.goto(base + '#/demo'); await p.waitForTimeout(400); await p.locator('.rail-toggle').click(); await p.waitForTimeout(400); await shot(p, 'ws-12-rail'); await p.locator('.sidebar a').nth(2).hover(); await p.waitForTimeout(300); await shot(p, 'ws-13-rail-tooltip'); await p.locator('.rail-toggle').click(); });
  await step('template-explore', async () => { await p.goto(base + '#/demo/templates/leads'); await p.waitForTimeout(600); await p.getByRole('button', { name: /Explore template/ }).first().click(); await p.waitForTimeout(800); await scrollShots(p, 'ws-14-template-playground', 3); });
  const steps = { discover: ['client', 'questions', 'understanding', 'solutions', 'scope'], sell: ['economics', 'proposal', 'approval'], deliver: ['setup', 'build', 'test', 'review', 'deploy', 'verify'], live: ['overview', 'analytics', 'versions', 'monitoring', 'configuration', 'access', 'usage', 'history'] };
  for (const [i, pr] of projects.entries()) {
    await step('project ' + pr.name, async () => {
      await p.goto(base + '#/demo/projects/' + pr.id); await p.waitForTimeout(700);
      await shot(p, `pj-${i}-resume`);
      note(`project ${i} resume url`, p.url());
    });
  }
  // Every step of the two projects furthest along (live) and of the one in delivery and in sell.
  for (const [i, pr] of projects.entries()) {
    for (const [stage, list] of Object.entries(steps)) for (const s of list) await step(`pj-${i}-${stage}-${s}`, async () => {
      await p.goto(base + `#/demo/projects/${pr.id}/${stage}/${s}`); await p.waitForTimeout(600);
      const landed = p.url();
      if (!landed.includes(`/${stage}/${s}`)) { note(`pj-${i}-${stage}-${s} redirected`, landed); return; }
      await scrollShots(p, `pj-${i}-${stage}-${s}`, i < 2 ? 4 : 2);
    });
  }
  await c.close();
}

/* ---------------- Mobile 390 and compact 1280x720 ---------------- */
for (const [flag, vp] of [['mobile', { width: 390, height: 844 }], ['compact', { width: 1280, height: 720 }]]) {
  if (!only.includes(flag)) continue;
  const { c, p } = await ctx(vp);
  await p.goto(base);
  await step(flag + ' onboarding', async () => {
    await p.waitForTimeout(600); await shot(p, `${flag}-01-intro`);
    await p.getByRole('button', { name: 'Fill demo data' }).first().click();
    await p.getByRole('button', { name: 'Find opportunities' }).click();
    await p.locator('.st-know').waitFor({ timeout: 12000 }); await p.waitForTimeout(3000); await scrollShots(p, `${flag}-02-understanding`, 3);
    await p.locator('.st-nudge .btn-primary').click(); await p.waitForTimeout(900); await scrollShots(p, `${flag}-03-opps`, 4);
    await p.locator('.st-actions, .st-continue').getByRole('button', { name: /Experience the product/ }).click(); await p.waitForTimeout(900); await shot(p, `${flag}-04-xp-scene`);
    await p.locator('dialog.xp-dialog[open]').getByRole('button', { name: /Let’s begin/ }).click(); await p.waitForTimeout(800); await shot(p, `${flag}-05-xp-product`);
    await p.locator('dialog.xp-dialog[open] .xp-app-slot .cs-starters button').first().click(); await p.waitForTimeout(1800); await shot(p, `${flag}-06-xp-form`);
    await p.locator('dialog.xp-dialog[open] .xp-tools').getByRole('button', { name: 'Close', exact: true }).click(); await p.waitForTimeout(500);
    await p.locator('.st-actions, .st-continue').getByRole('button', { name: 'Why this solution?' }).click(); await p.waitForTimeout(700); await scrollShots(p, `${flag}-07-why`, 3);
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.locator('.st-actions, .st-continue').getByRole('button', { name: /Continue/ }).click(); await p.waitForTimeout(1500); await shot(p, `${flag}-08-reveal`);
  });
  await step(flag + ' workspace', async () => {
    await p.getByRole('button', { name: /Prototype/ }).click(); await p.getByRole('menuitem', { name: /Load populated demo/ }).click(); await p.waitForTimeout(700);
    const go = async h => { await p.evaluate(h => { location.hash = h; }, h); };
    await go('#/demo/projects'); await p.waitForTimeout(600);
    const ids = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/projects/"]')].map(a => a.getAttribute('href').match(/projects\/([^/?#]+)/)?.[1]).filter(x => x && x !== 'new'))]);
    for (const [n, r] of [['home', ''], ['projects', 'projects'], ['templates', 'templates'], ['billing', 'billing'], ['economics', `projects/${ids[1]}/sell/economics`], ['live', `projects/${ids[0]}/live/overview`], ['deploy', `projects/${ids[0]}/deliver/deploy`], ['scope', `projects/${ids.at(-1)}/discover/scope`]]) {
      await go('#/demo/' + r); await p.waitForTimeout(700); await scrollShots(p, `${flag}-ws-${n}`, 2);
      note(`${flag} overflowX ${n}`, await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
    }
  });
  await c.close();
}

await writeFile(join(out, '_log.json'), JSON.stringify(log, null, 1));
await browser.close();
