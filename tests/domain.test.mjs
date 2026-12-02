import test from 'node:test';
import assert from 'node:assert/strict';
import * as k from '../.test-build/lib.mjs';
import { isPrivateAddress, normalizeHost, parseHomepage, parseProducts } from '../server/site-reader.mjs';

const t = id => k.templateById(id);
const allCaps = tpl => tpl.capabilities.map(c => c.id);
const facts = (over = {}) => ({ name: 'Client', website: '', told: [], note: '', ...over });

/* Catalogue */

test('catalogue has exactly the seven named templates with complete definitions', () => {
  assert.deepEqual(k.templates.map(x => x.name), [
    'Knowledge & Action Assistant', 'Lead Qualification & Booking Desk', 'Follow-up & Reactivation Engine', 'Onboarding & Documentation Desk',
    'Business Briefing Assistant', 'Request & Approval Desk', 'Shopify ChatGPT Shopping App',
  ]);
  for (const tpl of k.templates) {
    assert.ok(tpl.buyer && tpl.problem && tpl.outcome && tpl.howItRuns, tpl.id);
    assert.ok(tpl.capabilities.some(c => c.core), tpl.id + ' has a core capability');
    assert.ok(tpl.prerequisites.length && tpl.limitations.length && tpl.build.length && tpl.maintenance.length, tpl.id);
    for (const c of tpl.capabilities) {
      assert.ok(c.test, `${tpl.id}.${c.id} has a test expectation`);
      if (c.needs) assert.ok(tpl.integrations.some(i => i.id === c.needs), `${tpl.id}.${c.id} needs a defined integration`);
    }
    assert.ok(tpl.value.monthly(k.defaultValue(tpl)) > 0, tpl.id + ' value model');
    assert.ok(k.hasScript(tpl.id), tpl.id + ' has a demo script');
  }
});

test('no user-facing catalogue text carries platform branding', () => {
  const text = JSON.stringify(k.templates, (key, v) => typeof v === 'function' ? undefined : v);
  assert.doesNotMatch(text, /nitro/i);
});

/* Economics */

test('suggested prices meet the target margins and margin is profit over price', () => {
  for (const tpl of k.templates) {
    const r = k.economics(tpl, k.defaultCapabilities(tpl), k.defaultEstimate(tpl));
    assert.ok(r.setupMargin >= 50 - 1e-9, tpl.id + ' setup margin');
    assert.ok(r.monthlyMargin >= 60 - 1e-9, tpl.id + ' monthly margin');
    assert.equal(Math.round(r.monthlyMargin * 1e6), Math.round((r.monthlyPrice - r.monthlyCost) / r.monthlyPrice * 100 * 1e6));
    assert.equal(r.yearOne, r.setupProfit + 12 * r.monthlyProfit);
  }
});

test('zero price has no margin and shows the full cost as a loss', () => {
  const tpl = t('leads');
  const r = k.economics(tpl, k.defaultCapabilities(tpl), { ...k.defaultEstimate(tpl), setupPrice: 0, monthlyPrice: 0 });
  assert.equal(r.setupMargin, null);
  assert.equal(r.monthlyMargin, null);
  assert.equal(r.monthlyProfit, -r.monthlyCost);
  assert.equal(r.clientPayback, null);
});

test('a price below cost produces a negative margin', () => {
  const tpl = t('briefing');
  const e = k.defaultEstimate(tpl);
  const base = k.economics(tpl, k.defaultCapabilities(tpl), e);
  const r = k.economics(tpl, k.defaultCapabilities(tpl), { ...e, monthlyPrice: Math.floor(base.monthlyCost / 2) });
  assert.ok(r.monthlyProfit < 0 && r.monthlyMargin < 0);
});

test('assistance changes one-time cost without double counting hours', () => {
  const tpl = t('knowledge');
  const caps = k.defaultCapabilities(tpl);
  const team = k.economics(tpl, caps, k.defaultEstimate(tpl, 'team'));
  const consult = k.economics(tpl, caps, k.defaultEstimate(tpl, 'consultation'));
  const impl = k.economics(tpl, caps, k.defaultEstimate(tpl, 'implementation'));
  assert.equal(team.assistanceFee, 0);
  assert.equal(consult.agencyHours, team.agencyHours, 'consultation leaves the build with your team');
  assert.equal(consult.assistanceFee, k.illustrative.consultHours * k.illustrative.consultRate);
  const delivered = impl.hours * k.illustrative.implShare / 100;
  assert.equal(impl.agencyHours + delivered, impl.hours, 'hours are split, never counted twice');
  assert.equal(impl.assistanceFee, delivered * k.illustrative.implRate);
  assert.equal(impl.monthlyCost, team.monthlyCost, 'assistance is one-time only');
});

test('capabilities change build hours, calls and price', () => {
  const tpl = t('leads');
  const fewer = k.economics(tpl, [], k.defaultEstimate(tpl));
  const more = k.economics(tpl, allCaps(tpl), k.defaultEstimate(tpl));
  assert.ok(more.hours > fewer.hours && more.calls >= fewer.calls && more.setupPrice >= fewer.setupPrice);
});

test('hosting follows the published per-app plans', () => {
  assert.deepEqual(k.hosting('free', 400_000), { base: 0, overage: 0, cost: 0, refused: 0, exceedsPublished: false });
  assert.equal(k.hosting('free', 600_000).refused, 100_000);
  assert.equal(k.hosting('pro', 5_000_000).cost, 30);
  assert.equal(k.hosting('pro', 5_100_000).cost, 30 + 10 * 0.05);
  const huge = k.hosting('pro', 16_000_000);
  assert.equal(huge.exceedsPublished, true);
  assert.equal(huge.overage, 1000 * 0.05);
});

test('usage scenarios scale cost with volume and handle very high usage', () => {
  const tpl = t('shopify');
  const rows = k.scenarioTable(tpl, k.defaultCapabilities(tpl), k.defaultEstimate(tpl));
  assert.deepEqual(rows.map(r => r.id), ['low', 'expected', 'high']);
  assert.ok(rows[0].result.monthlyCost < rows[1].result.monthlyCost && rows[1].result.monthlyCost < rows[2].result.monthlyCost);
  const extreme = k.economics(tpl, k.defaultCapabilities(tpl), { ...k.defaultEstimate(tpl), volume: 5_000_000 });
  assert.ok(Number.isFinite(extreme.monthlyCost) && extreme.hosting.exceedsPublished);
});

test('invalid inputs are clamped rather than producing NaN', () => {
  const tpl = t('requests');
  const r = k.economics(tpl, k.defaultCapabilities(tpl), { ...k.defaultEstimate(tpl), volume: -5, rate: Number.NaN, setupPrice: -100 });
  for (const v of [r.volume, r.labour, r.monthlyCost, r.setupPrice, r.yearOne]) assert.ok(Number.isFinite(v));
  assert.equal(r.volume, 0);
  assert.equal(r.setupPrice, 0);
});

/* Discovery */

test('fictional examples lead to the expected opportunity with quoted evidence', () => {
  const read = host => facts({ name: k.fictionalSites[host].name, website: host, site: k.fictionalRead(host) });
  assert.equal(k.discover(read('mapleandmain.example'))[0].template.id, 'leads');
  assert.equal(k.discover(read('fernwood.example'))[0].template.id, 'shopify');
  const harbor = k.discover(read('harbor.example'));
  assert.ok(harbor.length && ['requests', 'knowledge'].includes(harbor[0].template.id));
  for (const m of k.discover(read('mapleandmain.example'))) for (const r of m.reasons) assert.ok(r.quote.length > 0);
});

test('no evidence means no recommendation', () => {
  assert.deepEqual(k.discover(facts({ name: 'Quiet Co', website: 'quiet.example' })), []);
});

test('Shopify is never recommended without Shopify evidence', () => {
  const store = { status: 'read', url: 'https://shoes.com/', title: 'Shoes', headings: [], links: ['Add to cart', 'Checkout'], excerpt: 'Free shipping on all orders. Add to cart.', tech: [], at: '' };
  assert.ok(!k.discover(facts({ website: 'shoes.com', site: store, note: 'They run an online store selling shoes' })).some(m => m.template.id === 'shopify'));
  assert.ok(k.discover(facts({ website: 'shoes.com', site: store, told: ['store'] })).some(m => m.template.id === 'shopify'), 'the agency confirming Shopify counts');
});

test('negated notes do not create evidence', () => {
  const ms = k.discover(facts({ note: "They don't take bookings or appointments." }));
  assert.ok(!ms.some(m => m.template.id === 'leads'));
});

test('hostOf normalises websites', () => {
  assert.equal(k.hostOf('https://www.Example.com/path?q=1'), 'example.com');
  assert.equal(k.hostOf('example.com'), 'example.com');
  assert.equal(k.hostOf('not a site'), '');
});

/* Records, tests and deployment */

const shopifyWork = () => {
  const s = k.emptyWorkspace();
  const c = k.upsertClient(s, { ...k.blankClient(), name: 'Fernwood', website: 'fernwood.example' });
  return { s, c, w: k.startWork(s, c.id, t('shopify')) };
};

test('clients are deduplicated by website and solutions by client and template', () => {
  const { s, c, w } = shopifyWork();
  const again = k.upsertClient(s, { ...k.blankClient(), name: 'Fernwood Outdoor', website: 'https://www.fernwood.example/' });
  assert.equal(again.id, c.id);
  assert.equal(s.clients.length, 1);
  assert.equal(k.startWork(s, c.id, t('shopify')).id, w.id);
  assert.equal(s.work.length, 1);
});

test('tests block deployment until every critical check passes', () => {
  const { w } = shopifyWork();
  const tpl = t('shopify');
  k.recordTests(w, tpl);
  assert.equal(k.deployable(w), false);
  assert.equal(k.beginDeploy(w), undefined);
  for (const i of k.requiredIntegrations(tpl, w.config.capabilities)) w.config.connections[i.id] = 'sandbox';
  w.config.contact = 'ops@fernwood.example';
  w.config.dataAccess = true;
  assert.equal(k.currentTests(w), undefined, 'configuration change invalidates earlier results');
  k.recordTests(w, tpl);
  assert.equal(k.deployable(w), true);
  const review = w.tests.results.find(r => r.id === 'review');
  assert.ok(review && !review.passed && !review.critical, 'ChatGPT review is reported but not blocking');
});

test('turning approval off fails the human approval check', () => {
  const s = k.emptyWorkspace();
  const c = k.upsertClient(s, { ...k.blankClient(), name: 'Maple', website: 'maple.example' });
  const tpl = t('leads');
  const w = k.startWork(s, c.id, tpl);
  w.config.approval = false;
  const approval = k.runTests(w, tpl).find(r => r.id === 'approval');
  assert.ok(approval && !approval.passed && approval.critical);
});

test('price edits do not invalidate tests; capability changes do', () => {
  const { w } = shopifyWork();
  k.recordTests(w, t('shopify'));
  w.estimate.monthlyPrice = 999;
  assert.ok(k.currentTests(w));
  w.config.capabilities = w.config.capabilities.slice(0, -1);
  assert.equal(k.currentTests(w), undefined);
});

const readyToDeploy = () => {
  const ctx = shopifyWork();
  const tpl = t('shopify');
  for (const i of tpl.integrations) ctx.w.config.connections[i.id] = 'sandbox';
  ctx.w.config.contact = 'ops@fernwood.example';
  ctx.w.config.dataAccess = true;
  k.recordTests(ctx.w, tpl);
  return ctx;
};

test('a failed deployment resumes the same version and never duplicates', () => {
  const { w } = readyToDeploy();
  const r = k.beginDeploy(w);
  k.advanceDeploy(w, r.version, false);
  k.advanceDeploy(w, r.version, true);
  assert.equal(w.releases[0].status, 'failed');
  assert.equal(w.releases[0].failedStep, 1);
  const again = k.beginDeploy(w);
  assert.equal(again.version, r.version);
  assert.equal(again.step, 1);
  assert.equal(w.releases.length, 1);
  while (w.releases[0].status === 'deploying') k.advanceDeploy(w, r.version, false);
  assert.equal(w.releases[0].status, 'live');
  assert.equal(w.stage, 'maintain');
  assert.equal(k.beginDeploy(w), undefined, 'deploying the same live configuration is a no-op');
  assert.equal(w.releases.length, 1);
});

test('an interrupted deployment resumes where it stopped', () => {
  const { w } = readyToDeploy();
  const r = k.beginDeploy(w);
  k.advanceDeploy(w, r.version, false);
  k.advanceDeploy(w, r.version, false);
  const resumed = k.beginDeploy(w);
  assert.equal(resumed.version, 1);
  assert.equal(resumed.step, 2);
});

test('a new configuration deploys as a new version and supersedes the old one', () => {
  const { w } = readyToDeploy();
  const tpl = t('shopify');
  const first = k.beginDeploy(w);
  while (w.releases[0].status === 'deploying') k.advanceDeploy(w, first.version, false);
  w.config.assistantName = 'Fernwood guide';
  assert.equal(k.deployable(w), false);
  k.recordTests(w, tpl);
  const second = k.beginDeploy(w);
  assert.equal(second.version, 2);
  assert.equal(k.liveRelease(w).version, 1, 'version 1 stays live until version 2 passes');
  while (second.status === 'deploying') k.advanceDeploy(w, second.version, false);
  assert.deepEqual(w.releases.map(x => x.status), ['superseded', 'live']);
});

test('live solutions cannot be removed', () => {
  const { s, w } = readyToDeploy();
  const r = k.beginDeploy(w);
  while (w.releases[0].status === 'deploying') k.advanceDeploy(w, r.version, false);
  assert.equal(k.removeWork(s, w.id), false);
});

test('demo workspace is internally consistent and labels sample data', () => {
  const s = k.demoWorkspace();
  const live = s.work.filter(w => k.liveRelease(w));
  assert.deepEqual(live.map(w => w.id).sort(), ['fernwood-shopify', 'harbor-requests']);
  assert.ok(live.every(w => w.usageIsSample));
  for (const w of live) assert.equal(k.fingerprint(w), k.liveRelease(w).fingerprint, 'live releases match their tested configuration');
  assert.equal(k.health(s.work.find(w => w.id === 'harbor-requests')).state, 'attention');
  assert.equal(k.health(s.work.find(w => w.id === 'fernwood-shopify')).state, 'usage');
  assert.equal(k.deployable(s.work.find(w => w.id === 'lark-onboarding')), false);
  assert.ok(s.clients.every(c => c.website.endsWith('.example') && c.origin === 'fictional'));
  assert.equal(k.demoWorkspace().work.length, s.work.length, 'reproducible');
});

test('v7 records migrate without carrying over unverified results', () => {
  const s = k.migrateV7({ name: 'Old', ready: true, clients: [{ id: 'a', name: 'Maple', website: 'maple.example' }], work: [{ id: 'w', clientId: 'a', templateId: 'leads', stage: 'test' }] });
  assert.equal(s.version, 8);
  assert.equal(s.clients.length, 1);
  assert.equal(s.work.length, 1);
  assert.equal(s.work[0].tests, undefined);
});

/* Conversation engine */

const ctxFor = (tpl, over = {}) => ({ t: tpl, client: { name: 'Sample', host: 'sample.example', kind: 'general' }, caps: k.defaultCapabilities(tpl), assistantName: 'Assistant', approval: true, ...over });

test('every template demo runs its full guided walkthrough', () => {
  for (const tpl of k.templates) {
    const ctx = ctxFor(tpl);
    let s = k.startDemo(ctx);
    assert.ok(s.messages[0].text.length > 10, tpl.id + ' greeting');
    const tour = k.tourFor(tpl.id);
    assert.ok(tour.length >= 3, tpl.id + ' tour length');
    for (const step of tour) {
      const before = s.messages.length;
      s = k.act(ctx, s, { action: step.action, label: step.label });
      assert.ok(s.messages.length > before + 1, `${tpl.id} ${step.action} replied`);
      assert.ok(step.caption, `${tpl.id} ${step.action} caption`);
    }
    const lastUser = s.messages.map(m => m.from).lastIndexOf('user');
    assert.ok(s.messages.slice(0, lastUser).every(m => m.spent), 'earlier messages are spent');
  }
});

test('consequential actions wait for confirmation, which replays once', () => {
  const tpl = t('leads');
  const ctx = ctxFor(tpl);
  let s = k.startDemo(ctx);
  let confirm;
  for (const step of k.tourFor(tpl.id)) {
    if (step.action.startsWith('confirm:')) break;
    s = k.act(ctx, s, { action: step.action, label: step.label });
    confirm = s.messages.at(-1).widget?.type === 'confirm' ? s.messages.at(-1).widget : confirm;
  }
  assert.ok(confirm, 'a confirmation was requested');
  s = k.act(ctx, s, { action: confirm.confirm.action, label: confirm.confirm.label });
  const done = s.messages.at(-1);
  s = k.act(ctx, s, { action: confirm.confirm.action, label: confirm.confirm.label });
  assert.match(s.messages.at(-1).text, /already been handled/);
  assert.notEqual(done.text, s.messages.at(-1).text);
});

test('with approval off, the walkthrough never asks for confirmation', () => {
  for (const tpl of k.templates) {
    const ctx = ctxFor(tpl, { approval: false });
    let s = k.startDemo(ctx);
    for (const step of k.tourFor(tpl.id).filter(x => !x.action.startsWith('confirm:'))) s = k.act(ctx, s, { action: step.action, label: step.label });
    assert.ok(!s.messages.some(m => m.widget?.type === 'confirm'), tpl.id);
  }
});

test('disabled capabilities are explained rather than performed', () => {
  const tpl = t('leads');
  const ctx = ctxFor(tpl, { caps: [] });
  let s = k.startDemo(ctx);
  for (const step of k.tourFor(tpl.id)) s = k.act(ctx, s, { action: step.action, label: step.label });
  assert.ok(s.messages.some(m => m.widget?.type === 'notice'));
});

test('free text is understood or answered with what the demo can do', () => {
  for (const tpl of k.templates) {
    const ctx = ctxFor(tpl);
    const s = k.act(ctx, k.startDemo(ctx), { text: 'qwerty zxcvb' });
    assert.ok(s.messages.at(-1).text.length > 0 && s.messages.at(-1).from === 'bot', tpl.id);
  }
  assert.equal(k.intentFor('leads', 'Can I book a haircut on Saturday?') !== undefined, true);
});

test('Shopify demo uses real catalogue products when available', () => {
  const tpl = t('shopify');
  const products = [{ title: 'Trail Runner', price: 'USD 120.00', available: true }];
  const ctx = ctxFor(tpl, { client: { name: 'Store', host: 'store.com', kind: 'retail', products, productSource: 'Public catalogue, store.com' } });
  const s = k.act(ctx, k.startDemo(ctx), { action: k.tourFor('shopify')[0].action, label: 'Show me popular products' });
  const widget = s.messages.find(m => m.widget?.type === 'products')?.widget;
  assert.ok(widget && widget.products.some(p => p.title === 'Trail Runner'));
});

/* Import */

test('client import maps headers, skips blanks and falls back to first column', () => {
  const a = k.importRows(k.csvParse('Company,Website,Notes\nMaple,maple.com,Salon\n,,\nHarbor,not a site,Logistics\n'));
  assert.equal(a.clients.length, 2);
  assert.equal(a.clients[0].website, 'maple.com');
  assert.equal(a.clients[1].website, '');
  const b = k.importRows([['Maple', 'maple.com'], ['Harbor', 'harbor.com']]);
  assert.equal(b.clients.length, 2);
  assert.equal(b.clients[1].website, 'harbor.com');
  assert.ok(k.importRows([]).error);
});

/* Homepage reader */

test('reader refuses private, loopback and non-public targets', () => {
  for (const ip of ['10.0.0.1', '127.0.0.1', '192.168.1.5', '169.254.169.254', '172.16.0.1', '::1', 'fd00::1', '::ffff:127.0.0.1']) assert.equal(isPrivateAddress(ip), true, ip);
  for (const ip of ['8.8.8.8', '1.1.1.1']) assert.equal(isPrivateAddress(ip), false, ip);
  assert.equal(normalizeHost('localhost'), '');
  assert.equal(normalizeHost('http://127.0.0.1'), '');
  assert.equal(normalizeHost('example.com:8080'), '');
  assert.equal(normalizeHost('https://user:pw@example.com'), '');
  assert.equal(normalizeHost('ftp://example.com'), '');
  assert.equal(normalizeHost('maple.example'), '');
  assert.equal(normalizeHost('https://WWW.Example.com/x'), 'www.example.com');
});

test('reader extracts only what the page says', () => {
  const html = `<html><head><title>Fernwood Outdoor</title><meta name="description" content="Gear for long walks"><script src="https://cdn.shopify.com/s/x.js"></script></head>
    <body><h1>Walk further</h1><a href="https://calendly.com/fernwood">Book a fitting</a><script>var secret = 1</script></body></html>`;
  const r = parseHomepage(html);
  assert.equal(r.title, 'Fernwood Outdoor');
  assert.equal(r.description, 'Gear for long walks');
  assert.deepEqual(r.headings, ['Walk further']);
  assert.ok(r.tech.some(x => x.name === 'Shopify'));
  assert.ok(r.tech.some(x => x.kind === 'booking'));
  assert.doesNotMatch(r.excerpt, /secret/);
  const products = parseProducts({ products: [{ title: 'Pack', variants: [{ price: '80.00', available: false }], images: [{ src: 'https://cdn.example/p.jpg' }] }] }, 'USD');
  assert.deepEqual(products[0], { title: 'Pack', price: 'USD 80.00', image: 'https://cdn.example/p.jpg', available: false, detail: undefined });
});
