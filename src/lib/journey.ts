import { commercialFingerprint, technicalFingerprint } from './agreement';
import { hash, now, uid } from './format';
import { accepted, awaitingReacceptance, newProposal, openIssues, pricingFor, valueDefaults } from './model';
import { buildProfile, evidenceFor } from './insight';
import { getStore, update } from './store';
import { templateById } from './templates';
import type { Client, DiscoveryDraft, Journey, Project, Proposal, Slide, StageId, Store } from './types';

/** Stages are milestones; steps are single-purpose activities. Optional steps appear only when relevant. */
export const STAGES: { id: StageId; n: number; title: string; goal: string; steps: { id: string; title: string }[] }[] = [
  { id: 'discovery', n: 1, title: 'Discovery', goal: 'Find something worth selling', steps: [
    { id: 'context', title: 'What we know' }, { id: 'profile', title: 'Business profile' }, { id: 'questions', title: 'Key questions' },
    { id: 'options', title: 'Opportunities' }, { id: 'blueprint', title: 'Opportunity blueprint' }] },
  { id: 'proposal', n: 2, title: 'Proposal preparation', goal: 'Prepare a credible, profitable offer', steps: [
    { id: 'overview', title: 'Solution overview' }, { id: 'evidence', title: 'Commercial evidence' }, { id: 'economics', title: 'Economics & pricing' },
    { id: 'scope', title: 'Technical scope' }, { id: 'demo', title: 'Demo resources' }, { id: 'presentation', title: 'Final presentation' }] },
  { id: 'agreement', n: 3, title: 'Client decision', goal: 'Present, negotiate and agree', steps: [
    { id: 'present', title: 'Present' }, { id: 'response', title: 'Their decision' }, { id: 'changes', title: 'Requested changes' },
    { id: 'conditions', title: 'Conditions' }, { id: 'agreement', title: 'Agreement' }, { id: 'acceptance', title: 'Acceptance' }] },
  { id: 'build', n: 4, title: 'Implementation', goal: 'Configure and build what was agreed', steps: [{ id: 'setup', title: 'Setup & access' }, { id: 'tasks', title: 'Build tasks' }] },
  { id: 'launch', n: 5, title: 'Testing & go-live', goal: 'Prove it works, deploy and verify', steps: [{ id: 'test', title: 'Testing' }, { id: 'deploy', title: 'Deployment' }, { id: 'verify', title: 'Live verification' }] },
  { id: 'maintain', n: 6, title: 'Maintenance', goal: 'Keep it healthy and grow', steps: [{ id: 'health', title: 'Health & usage' }, { id: 'issues', title: 'Issues' }, { id: 'grow', title: 'Growth' }] },
];
export const stageDef = (id: StageId) => STAGES.find(s => s.id === id)!;
export type StageState = 'done' | 'current' | 'attention' | 'waiting' | 'upcoming' | 'skipped' | 'closed';
export const stateLabel: Record<StageState, string> = { done: 'Complete', current: 'In progress', attention: 'Needs attention', waiting: 'Waiting', upcoming: 'Not started', skipped: 'Skipped', closed: 'Closed' };

const J = (p: Proposal): Journey => p.journey ?? { steps: {}, confirmed: {} };
export const projectOf = (s: Store, p: Proposal) => s.projects.find(j => j.proposalId === p.id);
const reviewOk = (p: Proposal) => Boolean(p.review && p.review.fingerprint === technicalFingerprint(p) && ['feasible', 'conditions'].includes(p.review.outcome));
const reviewNeeded = (p: Proposal) => { const t = templateById(p.templateId); return !(t?.delivery === 'one-click' && p.integrations.every(i => i.readiness === 'documented') && !p.customNotes.trim()) || p.review?.outcome === 'not-feasible'; };
export const feasibilityOk = (p: Proposal) => !reviewNeeded(p) || reviewOk(p);

export const stageFingerprint = (p: Proposal, stage: StageId) => {
  const j = J(p);
  if (stage === 'discovery') { const d = j.discovery; return hash(JSON.stringify(d ? [d.profile, d.problems.filter(x => x.on).map(x => x.text), d.chosen, d.answers] : [])); }
  if (stage === 'proposal') return hash(JSON.stringify([commercialFingerprint(p), p.templateId, p.pricing.value, j.slides?.map(s => [s.title, s.body, s.hidden]), j.brand, j.evidence?.map(e => [e.claim, e.use]), technicalFingerprint(p), feasibilityOk(p)]));
  return '';
};
const fresh = (p: Proposal, stage: StageId) => { const c = J(p).confirmed[stage]; return c ? c.fp === stageFingerprint(p, stage) : undefined; };
const discoverySkipped = (p: Proposal) => { const j = J(p); return !j.discovery && (p.source !== 'discovery' || p.status !== 'draft' || Boolean(j.confirmed.proposal)); };

export function stageState(s: Store, p: Proposal, stage: StageId): StageState {
  const project = projectOf(s, p); const j = J(p);
  switch (stage) {
    case 'discovery': return discoverySkipped(p) ? 'skipped' : fresh(p, 'discovery') === true ? 'done' : fresh(p, 'discovery') === false ? 'attention' : 'current';
    case 'proposal':
      if (fresh(p, 'proposal') === true) return 'done';
      if (fresh(p, 'proposal') === false) return 'attention';
      return discoverySkipped(p) || fresh(p, 'discovery') === true ? 'current' : 'upcoming';
    case 'agreement':
      if (p.status === 'declined') return 'closed';
      if (awaitingReacceptance(p)) return 'attention';
      if (p.status === 'won' && accepted(p)) return 'done';
      if (fresh(p, 'proposal') !== true) return p.status === 'draft' ? 'upcoming' : 'attention';
      if (p.status === 'presented' || (p.status === 'agreement' && j.agreementSent)) return 'waiting';
      if (p.status === 'revising' || (p.status === 'conditional' && j.conditions?.some(c => !c.met && (c.when ?? 'before') === 'before'))) return 'attention';
      return 'current';
    case 'build': return !project ? 'upcoming' : project.stage === 'setup' || project.stage === 'build' ? 'current' : 'done';
    case 'launch':
      if (!project || project.stage === 'setup' || project.stage === 'build') return 'upcoming';
      if (project.stage === 'live') return 'done';
      return awaitingReacceptance(p) || project.deploy?.status === 'failed' || project.tests?.results.some(r => !r.ok) ? 'attention' : 'current';
    case 'maintain': return project?.stage !== 'live' ? 'upcoming' : openIssues(project).length ? 'attention' : 'current';
  }
}

export function stageSteps(p: Proposal, stage: StageId) {
  const steps = stageDef(stage).steps;
  if (stage !== 'agreement') return steps;
  return steps.filter(x => (x.id !== 'changes' || p.status === 'revising' || Boolean(p.objection)) && (x.id !== 'conditions' || p.status === 'conditional' || Boolean(J(p).conditions?.length)));
}
export const stepDone = (p: Proposal, stage: StageId, step: string) => Boolean(J(p).steps[`${stage}.${step}`]);

/** Economics was reviewed for the current scope and price (scope changes after review need a new price check). */
/** Only what changes cost or price: effort, money and fees. */
export const ecoFingerprint = (p: Proposal) => hash(JSON.stringify([p.features.filter(f => !p.disabled.includes(f.id)).map(f => [f.name, f.hours]), p.pricing.price, p.pricing.hourlyCost, p.pricing.directCosts, p.pricing.maintenanceFee, p.pricing.monthlyRunning, p.pricing.delegatedHours, p.pricing.costMode, p.pricing.directEstimate, p.pricing.costs, p.pricing.maintenanceExpenses, p.pricing.maintenanceHours]));
export const economicsFresh = (p: Proposal) => !J(p).ecoFp || J(p).ecoFp === ecoFingerprint(p);

/** What the final presentation still needs before it can be called client-ready. */
export function presentationMissing(p: Proposal) {
  const m: string[] = [];
  for (const [id, label] of [['overview', 'Solution overview'], ['evidence', 'Commercial evidence'], ['economics', 'Economics & pricing'], ['demo', 'Demo resources']] as const) if (!stepDone(p, 'proposal', id) || (id === 'economics' && !economicsFresh(p))) m.push(label);
  if (!stepDone(p, 'proposal', 'scope') || !feasibilityOk(p)) m.push('Technical scope & feasibility');
  return m;
}

export function resumePoint(s: Store, p: Proposal): { stage: StageId; step: string } {
  const order: StageId[] = ['discovery', 'proposal', 'agreement', 'build', 'launch', 'maintain'];
  const pj = projectOf(s, p);
  if (pj?.stage==='live')return {stage:'maintain',step:openIssues(pj).length?'issues':'health'};
  const target = order.find(st => ['attention', 'current', 'waiting'].includes(stageState(s, p, st))) ?? 'agreement';
  if (target === 'discovery') return { stage: target, step: (stageDef('discovery').steps.find(x => !stepDone(p, 'discovery', x.id)) ?? { id: 'blueprint' }).id };
  if (target === 'proposal') return { stage: target, step: stageState(s, p, 'proposal') === 'attention' ? 'presentation' : (stageDef('proposal').steps.find(x => !stepDone(p, 'proposal', x.id)) ?? { id: 'presentation' }).id };
  if (target === 'agreement') return { stage: target, step: p.status === 'draft' ? 'present' : p.status === 'presented' ? 'response' : p.status === 'revising' ? 'changes' : p.status === 'conditional' ? 'conditions' : p.status === 'approved' ? 'agreement' : J(p).agreementSent ? 'acceptance' : 'agreement' };
  if (target === 'build') return { stage: target, step: pj?.stage === 'build' ? 'tasks' : 'setup' };
  if (target === 'launch') return { stage: target, step: pj?.stage === 'test' ? 'test' : pj?.deploy?.status === 'done' ? 'verify' : 'deploy' };
  return { stage: 'maintain', step: pj && openIssues(pj).length ? 'issues' : 'health' };
}
export const journeyLink = (p: Pick<Proposal, 'clientId' | 'id'>, stage?: StageId, step?: string) => `clients/${p.clientId}/o/${p.id}${stage ? `/${stage}${step ? `/${step}` : ''}` : ''}`;
export const progressOf = (s: Store, p: Proposal) => STAGES.filter(st => ['done', 'skipped'].includes(stageState(s, p, st.id))).length;

/* ---------- Dependencies: what is needed, who acts, and what it unlocks ---------- */
export type Dep = { what: string; who: 'You' | 'Client' | 'NitroStack' | 'Technical'; status: 'waiting' | 'todo'; unlocks: string; since?: string; to?: string };
export function dependencies(s: Store, p: Proposal): Dep[] {
  const j = J(p); const pj = projectOf(s, p); const deps: Dep[] = [];
  const req = (kind: string) => s.requests.find(r => r.kind === kind && r.status === 'requested' && (r.proposalId === p.id || (pj && r.projectId === pj.id)));
  const consult = req('consultation'); const impl = req('implementation');
  if (consult) deps.push({ what: 'Developer consultation reply', who: 'NitroStack', status: 'waiting', unlocks: 'Feasibility outcome', since: consult.created, to: journeyLink(p, 'proposal', 'scope') });
  if (impl) deps.push({ what: 'Implementation assistance quote', who: 'NitroStack', status: 'waiting', unlocks: 'Revised delivery cost', since: impl.created });
  if (p.status === 'draft' && p.templateId && !feasibilityOk(p) && !consult) deps.push({ what: 'Feasibility review', who: 'Technical', status: 'todo', unlocks: 'Final presentation', to: journeyLink(p, 'proposal', 'scope') });
  if (p.status === 'presented') deps.push({ what: 'Client decision on the proposal', who: 'Client', status: 'waiting', unlocks: 'Agreement', since: p.presentedAt, to: journeyLink(p, 'agreement', 'response') });
  for (const c of j.conditions ?? []) if (!c.met && (c.when ?? 'before') === 'before') deps.push({ what: c.text, who: c.owner === 'Agency' ? 'You' : c.owner, status: c.owner === 'Agency' ? 'todo' : 'waiting', unlocks: 'Agreement', to: journeyLink(p, 'agreement', 'conditions') });
  if (p.status === 'agreement' && j.agreementSent) deps.push({ what: 'Signed agreement', who: 'Client', status: 'waiting', unlocks: 'Implementation', since: j.agreementSent, to: journeyLink(p, 'agreement', 'acceptance') });
  if (awaitingReacceptance(p)) deps.push({ what: 'Acceptance of the updated agreement', who: 'Client', status: 'waiting', unlocks: 'Deployment', to: journeyLink(p, 'agreement', 'agreement') });
  if (pj && pj.stage !== 'live') for (const i of p.integrations) if (!pj.authorized.includes(i.id)) deps.push({ what: `Access to ${i.name}`, who: 'Client', status: 'todo', unlocks: 'Testing', to: journeyLink(p, 'build', 'setup') });
  if (pj?.stage === 'live') for (const i of openIssues(pj)) deps.push({ what: i.title, who: 'You', status: 'todo', unlocks: 'Healthy service', to: journeyLink(p, 'maintain', 'issues') });
  return deps;
}

/* ---------- Actions ---------- */
const patch = (pid: string, fn: (p: Proposal, j: Journey, s: Store) => void) => update(s => {
  const p = s.proposals.find(x => x.id === pid)!; p.journey ??= { steps: {}, confirmed: {} }; fn(p, p.journey, s); p.updated = now();
});
export const markStep = (pid: string, stage: StageId, step: string) => patch(pid, (_, j) => { j.steps[`${stage}.${step}`] = now(); });
export function confirmStage(pid: string, stage: StageId) {
  patch(pid, (p, j, s) => {
    j.confirmed[stage] = { date: now(), fp: stageFingerprint(p, stage) };
    s.activities.push({ id: uid('a'), clientId: p.clientId, kind: 'system', title: `${stageDef(stage).title} complete`, body: p.title, date: now(), by: s.accounts.find(a => a.id === s.session.accountId)?.name ?? 'You', proposalId: p.id });
  });
}
export const setDiscovery = (pid: string, fn: (d: DiscoveryDraft) => void) => patch(pid, (_, j) => { if (j.discovery) fn(j.discovery); });
export const setJourney = (pid: string, fn: (j: Journey, p: Proposal) => void) => patch(pid, (p, j) => fn(j, p));

export function freshDiscovery(s: Store, c: Client, ctx: DiscoveryDraft['context'] = { notes: '', useSite: true, useNotes: true, useDocs: true }): DiscoveryDraft {
  const b = buildProfile(s, c, ctx);
  return { context: ctx, profile: b.profile, business: b.business, businessSources: b.businessSources, systems: b.systems, problems: b.problems, answers: {}, openQuestions: [], candidates: b.seed, unread: b.unread };
}
export const prepareDiscovery = (s: Store, c: Client) => freshDiscovery(s, c);

export function startOpportunity(clientId: string, expandsProjectId?: string) {
  const s = getStore(); const client = s.clients.find(c => c.id === clientId)!; const org = s.orgs.find(o => o.id === s.session.orgId)!;
  const p = newProposal({ org, client, source: 'discovery', title: `New opportunity for ${client.name}`, expandsProjectId });
  p.features = []; p.journey = { steps: {}, confirmed: {}, discovery: freshDiscovery(s, client) };
  update(d => { d.proposals.push(p); d.activities.push({ id: uid('a'), clientId, kind: 'system', title: 'Discovery started', body: '', date: now(), by: d.accounts.find(a => a.id === d.session.accountId)?.name ?? 'You', proposalId: p.id }); });
  return p.id;
}

/** Associates the technical template with the opportunity (once). Scope and pricing start from its defaults. */
export function applyTemplate(pid: string, templateId: string | null, volume?: number) {
  const s = getStore(); const before = s.proposals.find(p => p.id === pid)!;
  if (before.templateId === templateId && before.features.length) return;
  const client = s.clients.find(c => c.id === before.clientId)!; const org = s.orgs.find(o => o.id === before.orgId)!; const t = templateById(templateId) ?? undefined;
  const fresh = newProposal({ org, client, template: t, source: before.source });
  update(d => {
    const p = d.proposals.find(x => x.id === pid)!;
    if(client.id==='c_awl'&&templateId==='enquiry-assistant'){
      fresh.disabled=fresh.features.filter(f=>f.optional).map(f=>f.id);
      fresh.pricing.hours=fresh.features.filter(f=>!fresh.disabled.includes(f.id)).reduce((hours,f)=>hours+f.hours,0);
    }
    const pricing = { ...pricingFor(t, fresh.pricing.hours, org), presalesHours: p.pricing.presalesHours };
    if(client.id==='c_awl'&&templateId==='enquiry-assistant'){
      pricing.price=4000;pricing.value={volume:300,share:40,minutes:15,rate:20};
    }
    if (volume && t) pricing.value = { ...valueDefaults[t.valueModel], volume };
    else if (t?.valueModel === 'time') { const n = Number((client.size.match(/\d+/) ?? ['12'])[0]); pricing.value = { ...valueDefaults.time, volume: Math.max(2, Math.round(n / 4)) }; }
    Object.assign(p, { templateId, features: fresh.features, disabled: fresh.disabled, integrations: fresh.integrations, pricing, title: fresh.title, outcome: fresh.outcome, problem: p.problem || fresh.problem, updated: now() });
    if (p.journey) { p.journey.slides = undefined; p.journey.evidence = undefined; }
  });
}

/** Client-specific deck, structured as a consultative pitch. Investment and demo are rendered from live data. */
export function defaultSlides(s: Store, p: Proposal): Slide[] {
  const c = s.clients.find(x => x.id === p.clientId)!; const t = templateById(p.templateId); const d = J(p).discovery;
  const problems = d?.problems.filter(x => x.on).map(x => x.text) ?? [p.problem].filter(Boolean);
  const S = (kind: string, title: string, body: string): Slide => ({ id: kind, kind, title, body });
  return [
    S('cover', c.id==='c_awl'?'A clearer path from enquiry to legal service':p.outcome, c.id==='c_awl'?'Assess whether a focused pilot would improve AWL’s existing service-request experience.':`A proposal for ${c.name}`),
    S('problem', 'What we heard', (problems.join('\n') || p.problem || 'To confirm together.')),
    S('why', 'Why it matters now', c.id==='c_awl'?'AWL already routes service requests through AWLi. Evaluate its current service and pilot only a gap AWL confirms.':(() => { const tools = (d?.systems ?? []).filter(x => !['Phone', 'Email', 'PDF forms'].includes(x)); return tools.length ? `${c.name} already uses ${tools.join(', ')}. ${t?.whenToSell ?? ''} Today these tools don’t do this on their own.` : (t?.whenToSell ?? ''); })()),
    S('solution', 'What we propose', t?.pitch ?? p.outcome),
    ...(t ? [S('demo', 'See it in action', 'An interactive demo of the experience (simulated).')] : []),
    S('evidence', 'What the evidence says', 'Selected in Commercial evidence.'),
    S('value', 'What it could mean for you', 'Estimated from figures we’ll confirm together.'),
    S('scope', 'Scope of the pilot', ''),
    S('plan', 'How we’ll deliver it', `Set up access${p.integrations.length ? ` to ${p.integrations.map(i => i.readiness === 'custom' ? `${c.name}’s own system` : i.name.replace(/ \(.*\)/, '')).join(', ')}` : ''}\nConfigure and build, then test with your team\nLaunch, support and improve`),
    S('investment', 'Investment and next steps', 'Taken from the agreed pricing.'),
  ];
}
export const evidenceDefaults = (s: Store, p: Proposal) => evidenceFor(s, s.clients.find(c => c.id === p.clientId)!, p.templateId, J(p).discovery);

export function migrateJourney(store: Store) {
  for (const p of store.proposals) {
    if (p.journey) continue;
    p.journey = { steps: {}, confirmed: {} };
    if (p.status !== 'draft') { for (const st of ['overview', 'evidence', 'economics', 'scope', 'demo', 'presentation']) p.journey.steps[`proposal.${st}`] = p.created; p.journey.steps['agreement.present'] = p.presentedAt ?? p.created; p.journey.ecoFp = ecoFingerprint(p); p.journey.confirmed.proposal = { date: p.created, fp: stageFingerprint(p, 'proposal') }; }
  }
  return store;
}
export const isProjectStage = (st: StageId) => st === 'build' || st === 'launch' || st === 'maintain';
export type { Project };
