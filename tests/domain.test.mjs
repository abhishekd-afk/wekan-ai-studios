// Domain tests: economics, discovery honesty, proposal state machine and regression cases.
import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal browser shims so the store runs under Node.
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location = { hash: '#/agency/clients' };
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};

const L = await import('../.test-build/lib.mjs');
const use = (scenario) => { globalThis.location.hash = `#/${scenario}/clients`; L.resetScenario(scenario); return L.getStore(); };
const clearReview = id => L.editProposal(id, d => { d.review = undefined; }, 'test setup');
const pricing = (o = {}) => ({ hours: 24, hourlyCost: 62.5, directCosts: 0, presalesHours: 4, price: 4000, targetMargin: 50, monthlyRunning: 60, maintenanceFee: 300, maintenanceHours: 3, value: {}, valueConfirmed: false, ...o });

test('financial reference case: $1,500 cost, $4,000 price → $2,500 profit, 62.5% margin', () => {
  const e = L.economics(pricing());
  assert.equal(e.cost, 1500); assert.equal(e.profit, 2500); assert.equal(e.margin, 62.5);
  assert.equal(e.targetPrice, 3000); // 1500 / (1 − 0.5)
  assert.equal(e.contribution, 2250); // after 4 h presales
});

test('negative margin exposes break-even and target price; invalid inputs are reported', () => {
  const e = L.economics(pricing({ price: 1200 }));
  assert.ok(e.profit < 0); assert.equal(e.breakEven, 1500); assert.equal(e.targetPrice, 3000);
  assert.deepEqual(L.pricingErrors(pricing({ price: 0, hours: -1, targetMargin: 100 })).length, 3);
});

test('seeded Bloom proposal matches the reference case', () => {
  const s = use('agency');
  const p = s.proposals.find(x => x.clientId === 'c_bloom');
  const e = L.economics(p.pricing);
  assert.equal(e.cost, 1500); assert.equal(p.pricing.price, 4000); assert.equal(e.margin, 62.5);
});

test('adding a client does not create a proposal; duplicates are blocked by name or domain', () => {
  const s = use('empty');
  const r = L.addClient({ name: 'Oak & Ember Home', website: 'https://oakandember.example', industry: '', size: '', description: '' });
  assert.ok(r.ok);
  assert.equal(L.getStore().proposals.length, 0);
  assert.equal(L.addClient({ name: 'Oak and Ember Home Inc.', website: '', industry: '', size: '', description: '' }).ok, false);
  assert.equal(L.addClient({ name: 'Different', website: 'www.oakandember.example/shop', industry: '', size: '', description: '' }).ok, false);
  void s;
});

test('discovery never claims to read an unknown website and asks for more when information is thin', () => {
  const s = use('agency');
  const c = { ...s.clients[0], website: 'https://unknown-site.example', description: '', industry: '' };
  const r = L.discover(c, { website: c.website, description: '', notes: '', documents: [] });
  assert.equal(r.status, 'insufficient');
  assert.match(r.unread[0], /could not be read/);
  const ok = L.discover(c, { website: '', description: 'Shopify store; shoppers ask product sizing questions and abandon carts.', notes: '', documents: [] });
  assert.equal(ok.status, 'ok'); assert.equal(ok.recommended.template.id, 'shopify-shopping'); assert.ok(ok.alternatives.length <= 2);
  const none = L.discover(c, { website: '', description: 'We are a small family bakery that is happy with how everything works today and has no plans to change.', notes: '', documents: [] });
  assert.equal(none.status, 'no-fit');
  const unreadable = L.discover(c, { website: '', description: 'Shopify store with sizing questions from shoppers.', notes: '', documents: [{ id: 'd', clientId: c.id, name: 'scan.pdf', size: 1, kind: 'reference', text: '', readable: false, added: '' }] });
  assert.ok(unreadable.unread.some(u => u.includes('scan.pdf')));
});

test('feasibility gate parks the agreement and resumes it automatically after review', () => {
  use('agency');
  const id = L.getStore().proposals.find(x => x.clientId === 'c_bloom').id; clearReview(id);
  L.recordResponse(id, 'approved', '');
  const r = L.prepareAgreement(id);
  assert.equal(r.value, 'review');
  assert.equal(L.getStore().proposals.find(x => x.id === id).pendingAction, 'agreement');
  const rv = L.recordReview(id, 'feasible', 'Documented API', '');
  assert.equal(rv.value, 'resumed');
  const p = L.getStore().proposals.find(x => x.id === id);
  assert.equal(p.status, 'agreement'); assert.equal(p.agreements.length, 1); assert.equal(p.pendingAction, null);
  assert.ok(!/1,500|62\.5|profit|margin/i.test(p.agreements[0].text), 'agreement must not expose agency economics');
});

test('price change does not invalidate review; scope change does', () => {
  use('agency');
  const id = L.getStore().proposals.find(x => x.clientId === 'c_bloom').id;
  L.recordReview(id, 'feasible', '', '');
  L.editProposal(id, d => { d.pricing.price = 4200; }, 'Price changed');
  assert.ok(L.reviewCurrent(L.getStore().proposals.find(x => x.id === id)));
  const r = L.editProposal(id, d => { d.disabled = []; }, 'Scope changed');
  assert.equal(r.value.reviewStale, true);
  assert.ok(!L.reviewCurrent(L.getStore().proposals.find(x => x.id === id)));
});

test('consultation pending keeps the action; simulated answer resumes it', () => {
  use('agency');
  const id = L.getStore().proposals.find(x => x.clientId === 'c_bloom').id; clearReview(id);
  L.recordResponse(id, 'approved', '');
  L.prepareAgreement(id);
  const req = L.requestAssistance('consultation', { clientId: 'c_bloom', proposalId: id, topic: 't', question: 'Can we?', context: '' });
  const dup = L.requestAssistance('consultation', { clientId: 'c_bloom', proposalId: id, topic: 't', question: 'Again?', context: '' });
  assert.equal(req.value, dup.value, 'duplicate clicks reuse the open request');
  assert.equal(L.getStore().proposals.find(x => x.id === id).status, 'approved');
  L.simulateResponse(req.value);
  assert.equal(L.getStore().proposals.find(x => x.id === id).status, 'agreement');
});

test('acceptance creates one project; changed price after acceptance blocks deploy until re-accepted', () => {
  use('agency');
  const id = L.getStore().proposals.find(x => x.clientId === 'c_bloom').id; clearReview(id);
  L.recordResponse(id, 'approved', ''); L.recordReview(id, 'feasible', '', ''); L.prepareAgreement(id);
  const a = L.recordAcceptance(id, 'Elena Park', 'Head of E-commerce', new Date().toISOString(), 'E-signature');
  assert.ok(a.ok);
  assert.equal(L.getStore().projects.filter(j => j.proposalId === id).length, 1);
  const r = L.editProposal(id, d => { d.pricing.price = 4600; }, 'Price changed');
  assert.equal(r.value.reacceptance, true);
  const p = L.getStore().proposals.find(x => x.id === id);
  assert.ok(L.awaitingReacceptance(p)); assert.equal(p.status, 'approved');
  const j = L.getStore().projects.find(x => x.proposalId === id);
  assert.match(L.deployBlocker(j), /accept the updated agreement/);
  assert.equal(L.recordAcceptance(id, 'Elena', '', '', 'Email').ok, false, 'cannot accept an outdated agreement version');
  L.prepareAgreement(id); L.recordAcceptance(id, 'Elena Park', '', new Date().toISOString(), 'Email confirmation');
  assert.equal(L.getStore().projects.filter(x => x.proposalId === id).length, 1, 'no duplicate project');
});

test('declined proposal leaves the client intact and can be reopened', () => {
  use('agency');
  const before = L.getStore().clients.length;
  const id = L.getStore().proposals.find(x => x.clientId === 'c_bloom').id;
  L.recordResponse(id, 'declined', 'Budget frozen');
  assert.equal(L.getStore().clients.length, before);
  assert.equal(L.getStore().clients.find(c => c.id === 'c_bloom').status, 'active');
  L.reopenProposal(id); assert.equal(L.getStore().proposals.find(x => x.id === id).status, 'revising');
});

test('project cannot deploy before acceptance, tests fail without authorization, deploy failure retries', () => {
  use('approved');
  const j0 = L.getStore().projects.find(x => x.stage === 'setup');
  const cur = () => L.getStore().projects.find(x => x.id === j0.id);
  assert.equal(L.completeSetup(j0.id).ok, false);
  L.patchProject(j0.id, x => { x.config = { name: 'Bloom Helper', contact: 'help@bloomandco.example', tone: 'Warm' }; x.owner = 'Elena Park'; x.repo = 'https://github.com/northstar/bloom'; });
  L.confirmResources(j0.id, 'reuse');
  L.completeSetup(j0.id);
  L.patchProject(j0.id, x => { x.tasks.forEach(t => { t.done = true; }); }); L.completeBuild(j0.id);
  const t1 = L.runTests(j0.id); assert.equal(t1.value, false, 'Shopify not authorized yet');
  L.patchProject(j0.id, x => { x.authorized.push('shopify'); });
  assert.equal(L.runTests(j0.id).value, true);
  assert.match(L.startDeploy(j0.id).error, /acceptance of the test results/);
  L.setJourney(j0.proposalId, j=>{ j.signoff={by:'Test client',date:new Date().toISOString(),note:''}; });
  assert.equal(L.startDeploy(j0.id).ok, false, 'ownership not confirmed');
  L.patchProject(j0.id, x => { x.ownerConfirmed = true; x.simulateFailure.deploy = true; });
  L.startDeploy(j0.id); L.finishDeploy(j0.id);
  assert.equal(cur().deploy.status, 'failed');
  L.startDeploy(j0.id); L.finishDeploy(j0.id);
  assert.equal(cur().deploy.status, 'done');
  assert.equal(L.goLive(j0.id).ok, false);
  L.patchProject(j0.id, x=>{x.simulateFailure.verify=true;});
  assert.equal(L.verifyRelease(j0.id).value,false); assert.equal(L.goLive(j0.id).ok,false);
  assert.equal(L.verifyRelease(j0.id).value,true);
  assert.ok(L.goLive(j0.id).ok); assert.equal(cur().stage, 'live');
});

test('maintenance issue resolves only after its steps; expansion keeps the live solution', () => {
  use('live');
  const j = L.getStore().projects.find(x => x.stage === 'live');
  assert.equal(L.resolveIssue(j.id, 'iss_1').ok, false);
  assert.equal(L.healthCheck(j.id).value, false);
  L.patchProject(j.id, x => { x.config.contact = 'support@harborhome.example'; x.issues[0].done.push(x.issues[0].steps[0]); });
  assert.equal(L.healthCheck(j.id).value, true);
  assert.ok(L.resolveIssue(j.id, 'iss_1').ok);
  const r = L.proposeExpansion(j.id, null, 'Order-status answers', '64 unanswered');
  assert.ok(r.ok);
  const after = L.getStore().projects.find(x => x.id === j.id);
  assert.equal(after.stage, 'live'); assert.equal(L.getStore().proposals.find(p => p.id === r.value).expandsProjectId, j.id);
});

test('implementation quote revises economics once', () => {
  use('agency');
  const id = L.getStore().proposals.find(x => x.clientId === 'c_bloom').id;
  const before = L.economics(L.getStore().proposals.find(x => x.id === id).pricing);
  const req = L.requestAssistance('implementation', { clientId: 'c_bloom', proposalId: id, topic: 'Build', question: 'Quote please', context: '' });
  L.simulateResponse(req.value);
  assert.ok(L.applyQuote(req.value).ok);
  assert.equal(L.applyQuote(req.value).ok, false, 'second apply is refused');
  const p = L.getStore().proposals.find(x => x.id === id); const after = L.economics(p.pricing);
  assert.ok(p.pricing.directCosts > 0 && p.pricing.hours < 24);
  assert.notEqual(after.cost, before.cost);
});

test('scenario reset is isolated', () => {
  use('agency'); L.addClient({ name: 'Temp Co', website: '', industry: '', size: '', description: '' });
  globalThis.location.hash = '#/empty/clients'; L.resetScenario('empty'); L.getStore();
  globalThis.location.hash = '#/agency/clients';
  assert.ok(L.getStore().clients.some(c => c.name === 'Temp Co'), 'other scenario untouched');
});

test('consultation unavailable keeps the agreement pending; unknown integration becomes custom work and stales the review', () => {
  use('agency');
  const id = L.getStore().proposals.find(x => x.clientId === 'c_bloom').id; clearReview(id);
  L.recordResponse(id, 'approved', ''); L.prepareAgreement(id);
  const req = L.requestAssistance('consultation', { clientId: 'c_bloom', proposalId: id, topic: 't', question: 'Can we?', context: '' });
  L.simulateUnavailable(req.value);
  let p = L.getStore().proposals.find(x => x.id === id);
  assert.equal(p.pendingAction, 'agreement'); assert.equal(p.status, 'approved');
  assert.equal(L.recordReview(id, 'conditions', 'Self-review', 'Client supplies API key').value, 'resumed');
  const r = L.editProposal(id, d => { d.integrations.push({ id: 'x', name: 'Legacy ERP', readiness: 'custom', authorization: 'tbd' }); }, 'Integration added');
  assert.equal(r.value.reviewStale, true);
  p = L.getStore().proposals.find(x => x.id === id);
  assert.equal(p.status, 'approved', 'sent agreement must be regenerated after a material change');
});

test('a changed integration resets deployment evidence and obsolete consultation cannot approve it', () => {
  use('approved');
  const project = L.getStore().projects.find(x => x.stage === 'setup');
  const id = project.proposalId;
  const req = L.requestAssistance('consultation', { clientId: project.clientId, proposalId: id, topic: 'Scope check', question: 'Can we build it?', context: '' });
  L.patchProject(project.id, x => {
    x.stage = 'deploy'; x.authorized = ['shopify']; x.ownerConfirmed = true;
    x.tests = { date: '2026-11-26', results: [{ name: 'Access', ok: true, detail: 'Passed' }] };
    x.deploy = { status: 'done', step: 4, started: '2026-11-26', attempts: 1, url: 'https://example.test' };
  });
  const change = L.editProposal(id, p => { p.integrations[0].authorization = 'Client supplies access to the approved new scope'; });
  assert.deepEqual(change.value, { reacceptance: true, reviewStale: true });
  const updated = L.getStore().projects.find(x => x.id === project.id);
  assert.equal(updated.stage, 'setup');
  assert.deepEqual(updated.authorized, []);
  assert.equal(updated.tests, undefined);
  assert.equal(updated.deploy, undefined);
  assert.equal(L.simulateResponse(req.value).ok, false);
  assert.equal(L.reviewCurrent(L.getStore().proposals.find(p => p.id === id)), false);
});

test('requesting revisions cancels the pending agreement', () => {
  use('agency');
  const id = L.getStore().proposals.find(p => p.clientId === 'c_bloom').id; clearReview(id);
  L.recordResponse(id, 'approved', ''); L.prepareAgreement(id);
  L.recordResponse(id, 'changes', 'Updated scope', 'other');
  L.recordReview(id, 'feasible', 'Reviewed', '');
  const proposal = L.getStore().proposals.find(p => p.id === id);
  assert.equal(proposal.pendingAction, null);
  assert.equal(proposal.status, 'revising');
  assert.equal(proposal.agreements.length, 0);
  assert.equal(L.prepareAgreement(id).ok, false);
});

test('financial edge cases: loss at $1,000, zero price, target-margin price, recurring contribution', () => {
  const loss = L.economics(pricing({ price: 1000 }));
  assert.equal(loss.profit, -500); assert.equal(loss.margin, -50);
  assert.equal(L.economics(pricing({ price: 0 })).margin, null);
  assert.ok(L.pricingErrors(pricing({ price: 0 })).length > 0);
  assert.equal(L.economics(pricing({ targetMargin: 40 })).targetPrice, 2500);
  const m = L.economics(pricing({ maintenanceFee: 300, maintenanceHours: 3 }));
  assert.equal(m.maintenanceProfit, 300 - 3 * 62.5);
});

test('journey: discovery is not final until confirmed; edits after confirming need reconfirmation', () => {
  use('agency');
  const pid = L.startOpportunity('c_lumen');
  const p = () => L.getStore().proposals.find(x => x.id === pid);
  assert.equal(L.stageState(L.getStore(), p(), 'discovery'), 'current');
  assert.ok(p().journey.discovery.profile.does.text.length > 5, 'profile is prepared from existing data');
  L.setDiscovery(pid, d => { d.chosen = 'appointment-booking'; });
  assert.equal(L.stageState(L.getStore(), p(), 'discovery'), 'current', 'choosing is not confirming');
  L.confirmStage(pid, 'discovery');
  assert.equal(L.stageState(L.getStore(), p(), 'discovery'), 'done');
  L.setDiscovery(pid, d => { d.answers.booking = 'Online booking software'; });
  assert.equal(L.stageState(L.getStore(), p(), 'discovery'), 'attention');
});

test('adaptive discovery: different businesses get different questions and recommendations; inaccessible site is reported', () => {
  const s = use('agency');
  const q = id => L.questionsFor(s, s.clients.find(c => c.id === id), L.freshDiscovery(s, s.clients.find(c => c.id === id))).map(x => x.id).join(',');
  assert.notEqual(q('c_lumen'), q('c_fern'));
  const fern = s.clients.find(c => c.id === 'c_fern'); const d = L.freshDiscovery(s, fern);
  d.answers = { help: 'Choosing products', orders: '1,000 – 5,000', tools: 'No', catalogue: 'Over 500' };
  assert.equal(L.recommend(s, fern, d).recs[0].t.id, 'shopify-shopping');
  d.answers = { help: 'Understanding policies', tools: 'A helpdesk with built-in AI' };
  assert.notEqual(L.recommend(s, fern, d).recs[0]?.t.id, 'customer-support', 'existing AI helpdesk demotes support automation');
  const unknown = { ...fern, website: 'https://nowhere.example', description: '' };
  assert.ok(L.freshDiscovery(s, unknown).unread.some(u => /could not be read/.test(u)));
});

test('journey: scope change after finalizing reopens the proposal; template is linked once', () => {
  use('agency');
  const pid = L.startOpportunity('c_lumen');
  const p = () => L.getStore().proposals.find(x => x.id === pid);
  L.setDiscovery(pid, d => { d.chosen = 'appointment-booking'; }); L.confirmStage(pid, 'discovery');
  L.applyTemplate(pid, 'appointment-booking');
  const tpl = p().templateId; L.applyTemplate(pid, 'appointment-booking'); assert.equal(p().templateId, tpl);
  for (const st of ['overview', 'evidence', 'economics', 'scope', 'demo']) L.markStep(pid, 'proposal', st);
  L.recordReview(pid, 'feasible', '', '');
  assert.deepEqual(L.presentationMissing(p()), []);
  L.setJourney(pid, (j, x) => { j.slides = L.defaultSlides(L.getStore(), x); }); L.confirmStage(pid, 'proposal');
  assert.equal(L.stageState(L.getStore(), p(), 'agreement'), 'current');
  L.editProposal(pid, x => { x.features.push({ id: 'fx', name: 'SMS reminders', hours: 6 }); }, 'Scope changed');
  assert.equal(L.stageState(L.getStore(), p(), 'proposal'), 'attention');
  assert.ok(L.presentationMissing(p()).includes('Technical scope & feasibility'), 'feasibility must be redone');
  assert.notEqual(L.stageState(L.getStore(), p(), 'agreement'), 'current');
});

test('journey: opportunities for the same client progress independently; dependencies name who acts', () => {
  const s0 = use('agency');
  const a = L.startOpportunity('c_lumen'); const b = L.startOpportunity('c_lumen');
  L.setDiscovery(a, d => { d.chosen = d.candidates[0]; }); L.confirmStage(a, 'discovery');
  const s = L.getStore();
  assert.equal(L.stageState(s, s.proposals.find(x => x.id === a), 'discovery'), 'done');
  assert.equal(L.stageState(s, s.proposals.find(x => x.id === b), 'discovery'), 'current');
  const bloom = s.proposals.find(x => x.id === 'p_bloom');
  assert.ok(L.dependencies(s, bloom).some(d => d.who === 'Client' && /decision/i.test(d.what)));
  void s0;
});

test('journey: client slides and evidence never contain agency economics; evidence sources are real links', () => {
  const s = use('agency'); const p = s.proposals.find(x => x.id === 'p_bloom');
  assert.ok(!/1,500|62\.5|margin|profit|hourly|\$62/i.test(JSON.stringify(L.defaultSlides(s, p))));
  const ev = L.evidenceDefaults(s, p);
  assert.ok(ev.filter(e => e.id.startsWith('market')).every(e => /^https:\/\//.test(e.url)));
});

test('import: CSV rows are classified; existing clients are never overwritten', () => {
  use('agency');
  const r = L.classify(L.csvParse('Company name,Website,Contact email\nBloom & Co.,bloomandco.example,\nNew Co,newco.example,a@newco.example\n,x.example,\nBad Co,not a site,\nNew Co,,'));
  assert.deepEqual(r.rows.map(x => x.status), ['duplicate', 'valid', 'invalid', 'invalid', 'duplicate']);
  assert.deepEqual(L.classify(L.csvParse('Foo,Bar\n1,2')).missing, ['Company name']);
});

test('reviewer regressions: carrier is not a shop; typo fails the health check; client deck excludes internal evidence; delivery quote applies', () => {
  const s = use('agency');
  assert.equal(L.kindOf('Regional freight carrier serving retailers in 6 states', 'Logistics'), 'logistics');
  assert.equal(L.kindOf('Regional freight carrier serving retailers; dispatch handles shipments', ''), 'logistics');
  use('live');
  const j = L.getStore().projects.find(x => x.stage === 'live');
  L.patchProject(j.id, x => { x.config.contact = 'support@harbourhome.example'; x.issues[0].done.push(x.issues[0].steps[0]); });
  assert.equal(L.healthCheck(j.id).value, false, 'wrong address must not pass');
  L.patchProject(j.id, x => { x.config.contact = 'support@harborhome.example'; });
  assert.equal(L.healthCheck(j.id).value, true);
  const s2 = use('agency'); const p = s2.proposals.find(x => x.id === 'p_bloom');
  const ev = L.evidenceFor(s2, s2.clients.find(c => c.id === 'c_bloom'), 'status-portal', undefined);
  assert.ok(ev.find(e => /ship24/.test(e.url))?.internal, 'agency-only guidance is marked internal');
  use('approved');
  const pj = L.getStore().projects.find(x => x.stage === 'setup'); const before = L.economics(L.getStore().proposals.find(x => x.id === pj.proposalId).pricing);
  const r = L.requestAssistance('implementation', { clientId: pj.clientId, projectId: pj.id, topic: 'Build', question: 'Quote please', context: '' });
  L.simulateResponse(r.value); assert.ok(L.applyQuote(r.value).ok, 'quote can be accepted during delivery');
  const after = L.economics(L.getStore().proposals.find(x => x.id === pj.proposalId).pricing);
  assert.equal(after.cost !== before.cost, true); void p; void s;
});

test('Product catalogue is limited to seven and gives an honest website fallback', async () => {
  const { productModel: model, productTemplates: templates } = await import('../.test-build/lib.mjs');
  assert.equal(templates.length, 7);
  assert.deepEqual(model.matchClient({ website: 'unknown.example', evidence: '' }), []);
  assert.equal(model.matchClient({ website: 'store.myshopify.com', evidence: '' })[0].id, 'shopify');
  assert.equal(model.matchClient({ website: 'store.myshopify.com', evidence: 'Vendor onboarding requires documents' })[0].id, 'onboarding');
  assert.deepEqual(model.matchClient({ website: 'myshopify.com.other.example', evidence: '' }), []);
  assert.equal(model.websiteHost('javascript://fake.example'), '');
});

test('Product estimates tie configuration, consumption and assistance to profit without double counting', async () => {
  const { productModel: model, productTemplates: [t] } = await import('../.test-build/lib.mjs');
  const config = model.configDefaults();
  const estimate = { ...model.defaults(t), volume: 2000, rate: 50, hosting: 30, modelRate: 4, support: 10, fee: 2000, monthlyFee: 100, assistanceCost: 300 };
  let cost = model.costs(t, config, estimate);
  assert.equal(cost.cost, 1700);
  assert.equal(cost.profit, 300);
  assert.equal(cost.margin, 15);
  assert.equal(cost.monthly, 49.2);
  config.enhanced = false;
  config.assistance = 'consultation';
  cost = model.costs(t, config, { ...estimate, fee: 1000, monthlyFee: 0 }, 4000);
  assert.equal(cost.cost, 1800);
  assert.equal(cost.margin, -80);
  assert.equal(cost.monthly, 56);
  assert.equal(cost.monthlyProfit, -56);
  assert.equal(cost.monthlyMargin, null);
  assert.equal(model.costs(t, config, { ...estimate, fee: 0 }).margin, null);
  assert.ok(Number.isFinite(model.costs(t, config, estimate, 10 ** 10).monthly));
});

test('Product releases require current tests and keep a frozen configuration for maintenance', async () => {
  const { productModel: model, productTemplates: [t] } = await import('../.test-build/lib.mjs');
  const state = model.empty();
  const input = { id: '', name: 'Example', website: 'example.com', evidence: 'Internal knowledge base' };
  const client = model.upsertClient(state, input);
  assert.equal(model.upsertClient(state, input).id, client.id);
  const work = model.startWork(state, client.id, t);
  assert.equal(model.startWork(state, client.id, t).id, work.id);
  model.deploy(work, false);
  assert.equal(work.history.length, 0);
  work.config.authorized = true;
  work.config.contact = 'ops@example.com';
  work.tests = { fingerprint: model.fingerprint(work), checks: model.runChecks(work, t, true) };
  assert.equal(model.deployable(work), false);
  work.tests.checks = model.runChecks(work, t, false);
  model.deploy(work, true);
  model.deploy(work, false);
  model.deploy(work, false);
  assert.deepEqual(work.history.map(r => r.status), ['failed', 'staged']);
  assert.equal(model.verify(work, true), false);
  assert.equal(model.verify(work, false), true);
  work.config.enhanced = false;
  assert.equal(model.deployable(work), false);
  assert.equal(model.latestVerified(work).config.enhanced, true);
  work.estimate.volume = 100;
  assert.equal(model.latestVerified(work).estimate.volume, t.volume);
});
