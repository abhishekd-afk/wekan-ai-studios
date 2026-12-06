import test from 'node:test';
import assert from 'node:assert/strict';
import * as k from '../.test-build/lib.mjs';

/** A project whose proposal v1 was shared and the client asked for changes. */
const asked = (ids = ['leads'], name = 'Medline') => {
  const s = k.emptyWorkspace();
  const c = k.upsertClient(s, { ...k.blankClient(), name, website: name.toLowerCase() + '.com' });
  const p = k.createProject(s, c.id, ids);
  p.clientConfirmed = p.problemConfirmed = p.solutionsConfirmed = 'now';
  p.designed = { at: 'now', scope: k.scopeFingerprint(s, p) };
  k.generateProposal(s, p);
  k.shareProposal(p);
  k.recordDecision(s, p, 'changes');
  return { s, p, w: k.components(s, p)[0] };
};
const describe = (p, text, extra = {}) => Object.assign(k.startRevision(p), { request: text, ...extra });

test('revision analysis matches the request against real capabilities, systems, approval and prices, and says what it can’t do', () => {
  const { s, p } = asked();
  const d = describe(p, 'They want advisor consultations instead of plain bookings. Stop updating the CRM. Use Zoho Bookings for the booking calendar. Lower the setup fee to $3,000. Also make it speak Klingon poetry.');
  const a = k.analyseRevision(s, p, d);
  const text = a.found.map(f => f.text).join(' | ');
  assert.match(text, /Add Advisor consultations/);
  assert.match(text, /Remove Update the CRM/);
  assert.match(text, /Booking calendar: Zoho Bookings \(needs a custom connector\)/);
  assert.match(text, /Price: \$3,000/);
  assert.ok(a.unsupported.some(u => /Klingon/.test(u.clause)), 'something no template supports is called out, not invented');
  const caps = a.questions.find(q => q.id === 'caps');
  assert.ok(caps.value.some(v => v.endsWith(':consult')) && !caps.value.some(v => v.endsWith(':crm')), 'the matched changes are pre-ticked from the request');
  assert.equal(a.questions.find(q => q.kind === 'prices').value.setup, 3000);
  const help = a.questions.find(q => q.area === 'assistance');
  assert.ok(help, 'a grown scope asks about implementation help');
  assert.deepEqual(help.value, [], 'implementation help is never preselected');
  assert.ok(!a.questions.some(q => q.area === 'delivery' || q.area === 'volume'), 'nothing unrelated is asked');
});

test('questions already settled in the project are not asked', () => {
  const { s, p, w } = asked();
  assert.equal(w.config.approval, true);
  const a = k.analyseRevision(s, p, describe(p, 'A person must approve before anything is booked. Keep booking appointments.'));
  assert.ok(!a.questions.some(q => q.area === 'approval'), 'approval is already on');
  assert.ok(a.settled.some(x => /already/.test(x)));
});

test('the plan recomputes economics with the pricing logic and lists the proposal assets to regenerate', () => {
  const { s, p, w } = asked();
  const before = k.projectTotals(s, p);
  const d = describe(p, 'Add advisor consultations.');
  const plan = k.planRevision(s, p, d);
  assert.equal(JSON.stringify(k.projectTotals(s, p)), JSON.stringify(before), 'planning never touches the workspace');
  const nw = plan.next.work.find(x => x.id === w.id);
  const t = k.templateById('leads');
  const r = k.economics(t, nw.config.capabilities, nw.estimate);
  assert.equal(Math.round(plan.after.setup), Math.round(r.setupPrice), 'the review uses the same economics as Proposal · Economics');
  assert.ok(plan.after.setup > before.setup, 'more scope, higher suggested setup');
  const areas = plan.rows.map(x => x.area);
  for (const a of ['Solution', 'Scope', 'Implementation', 'Economics', 'Proposal']) assert.ok(areas.includes(a), a + ' is reviewed');
  assert.ok(plan.assets.includes('demo') && plan.assets.includes('estimate') && plan.assets.includes('brief'));
  assert.equal(plan.nextVersion, 2);
});

test('confirming applies everything at once: a new unshared version, approval pending, implementation locked until approved', () => {
  const { s, p, w } = asked();
  describe(p, 'Add advisor consultations. Lower the setup fee to $3,000.');
  const { next, version } = k.applyRevision(s, p.id);
  const np = next.projects.find(x => x.id === p.id);
  const nw = next.work.find(x => x.id === w.id);
  assert.equal(version, 2);
  assert.ok(nw.config.capabilities.includes('consult'), 'the solution configuration changed, so the preview reflects it');
  assert.equal(np.proposals.length, 2, 'v1 is kept');
  assert.equal(k.decisionOf(np.proposals[0]), 'changes', 'v1 keeps the request for changes');
  assert.equal(np.proposals[1].sharedAt, undefined, 'v2 waits to be shared');
  assert.equal(np.proposals[1].setup, 3000);
  assert.ok(k.proposalCurrent(next, np), 'scope, prices and proposal agree');
  assert.equal(np.designed.scope, k.scopeFingerprint(next, np));
  assert.equal(np.revision, undefined); assert.equal(np.revisions.length, 1);
  assert.equal(k.approved(next, np), false);
  assert.equal(k.implementationLocked(next, np), true, 'no implementation before the revised proposal is approved');
  assert.equal(next.projects.length, 1, 'no duplicate project');
  k.shareProposal(np);
  k.recordDecision(next, np, 'approved');
  assert.equal(np.agreement.proposal, 2);
  assert.equal(k.implementationLocked(next, np), false, 'approval of the revision reopens implementation');
});

test('a failed revision changes nothing, and an empty one cannot be confirmed', () => {
  const { s, p } = asked();
  describe(p, 'Add advisor consultations.');
  const before = JSON.stringify(s);
  assert.throws(() => k.applyRevision(s, p.id, { fail: true }), /couldn’t be generated/);
  assert.equal(JSON.stringify(s), before, 'the workspace is untouched on failure');
  const { s: s2, p: p2 } = asked();
  describe(p2, 'Please make it nicer');
  assert.throws(() => k.applyRevision(s2, p2.id), /Nothing in the revision/);
});

test('unsupported requests are recorded as custom requirements with the quote pending, never silently supported', () => {
  const { s, p } = asked();
  describe(p, 'Add advisor consultations. It must also translate sign language from webcam video.');
  const { next } = k.applyRevision(s, p.id);
  const np = next.projects.find(x => x.id === p.id);
  const req = np.requirements.find(r => /sign language/.test(r.text));
  assert.ok(req, 'recorded');
  assert.equal(k.assessRequirement(req.text, k.components(next, np)).status, 'custom', 'Economics shows it as custom with the quote pending');
});

test('rules and other areas: a business rule number is picked up and applied within its limits', () => {
  const { s, p, w } = asked(['requests']);
  const d = describe(p, 'Finance should also approve anything above $2,000.');
  const a = k.analyseRevision(s, p, d);
  const q = a.questions.find(x => x.id === 'rule:' + w.id + ':threshold');
  assert.equal(q.value, 2000);
  const { next } = k.applyRevision(s, p.id);
  assert.equal(next.work.find(x => x.id === w.id).config.rules.threshold, 2000);
});

test('deleting a rejected project removes only that project; the client and its other projects stay', () => {
  const { s, p } = asked();
  const other = k.createProject(s, p.clientId, ['knowledge']);
  const works = s.work.length;
  assert.equal(k.deleteProject(s, p.id), true);
  assert.ok(!s.projects.some(x => x.id === p.id));
  assert.ok(s.projects.some(x => x.id === other.id), 'the client’s other project is unaffected');
  assert.ok(s.clients.some(c => c.id === p.clientId), 'the client stays');
  assert.equal(s.work.length, works - 1);
});
