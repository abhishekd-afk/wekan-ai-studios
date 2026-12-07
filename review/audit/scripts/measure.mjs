// Audit-only measurements: small-text contrast below AA and ember usage per screen.
import { writeFile } from 'node:fs/promises';
import { chromium } from '/Users/admin/Downloads/Agency_Kit/node_modules/playwright-core/index.mjs';
const base = 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const p = await c.newPage();
const scan = () => p.evaluate(() => {
  const parse = s => { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if ((c[3] ?? 1) > 0.5 && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') return c; } return [255, 250, 246]; };
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && s.visibility !== 'hidden' && Number(s.opacity) > 0.3 && !el.closest('[inert],[aria-hidden=true]'); };
  const low = []; const sizes = {}; let ember = 0; const emberEls = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue;
    const s = getComputedStyle(el);
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (s.backgroundColor === 'rgb(207, 63, 20)' || (own && s.color === 'rgb(207, 63, 20)') || (el.tagName === 'svg' && s.color === 'rgb(207, 63, 20)')) { ember++; emberEls.push((el.className?.baseVal ?? el.className) + ' ' + (el.innerText || '').slice(0, 30)); }
    if (!own) continue;
    const fs = parseFloat(s.fontSize); sizes[fs] = (sizes[fs] || 0) + 1;
    const fg = parse(s.color), bg = bgOf(el);
    const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    const large = fs >= 24 || (fs >= 18.66 && Number(s.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) low.push({ t: el.innerText.trim().slice(0, 50), fs, ratio: +ratio.toFixed(2), color: s.color });
  }
  return { url: location.hash, lowCount: low.length, low: low.slice(0, 12), ember, emberEls: emberEls.slice(0, 12), sizes };
});
const out = [];
await p.goto(base); await p.waitForTimeout(600); out.push(await scan());
await p.getByRole('button', { name: 'Fill demo data' }).first().click(); await p.getByRole('button', { name: 'Find opportunities' }).click();
await p.locator('.st-know').waitFor({ timeout: 10000 }); await p.waitForTimeout(800); out.push(await scan());
await p.locator('.st-nudge .btn-primary').click(); await p.waitForTimeout(800); out.push(await scan());
await p.locator('.st-actions, .st-continue').getByRole('button', { name: 'Why this solution?' }).click(); await p.waitForTimeout(800); out.push({ ...(await scan()), url: 'why dialog' }); await p.keyboard.press('Escape');
await p.getByRole('button', { name: /Prototype/ }).click(); await p.getByRole('menuitem', { name: /Load populated demo/ }).click(); await p.waitForTimeout(700);
const go = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(700); };
await go('#/demo/projects');
const ids = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="/projects/"]')].map(a => a.getAttribute('href').match(/projects\/([^/?#]+)/)?.[1]).filter(x => x && x !== 'new'))]);
for (const r of ['', 'clients', 'projects', 'templates', 'billing', 'help', `projects/${ids[1]}/sell/economics`, `projects/${ids[2]}/sell/proposal`, `projects/${ids[3]}/discover/scope`, `projects/${ids[0]}/deliver/test`, `projects/${ids[4]}/live/overview`, `projects/${ids[4]}/live/history`]) { await go('#/demo/' + r); out.push(await scan()); }
await writeFile('/tmp/wekan-audit/measure.json', JSON.stringify(out, null, 1));
for (const o of out) console.log(o.url.padEnd(48), 'lowAA', String(o.lowCount).padStart(3), 'ember', String(o.ember).padStart(3), 'sizes', Object.keys(o.sizes).length);
await browser.close();
