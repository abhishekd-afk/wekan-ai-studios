import { commercialFingerprint, technicalFingerprint } from './agreement';
import { discover, gatherSources } from './discovery';
import { hash, now, uid } from './format';
import { accepted, awaitingReacceptance, newProposal, openIssues, outcomeFor, pricingFor } from './model';
import { getStore, update } from './store';
import { templateById } from './templates';
import type { Client, DiscoveryDraft, Journey, Project, Proposal, Slide, StageId, Store } from './types';

/** The client journey. Stages are milestones; steps are single-purpose screens. */
export const STAGES: { id: StageId; n: number; title: string; goal: string; steps: { id: string; title: string }[] }[] = [
  { id: 'discovery', n: 1, title: 'Discovery', goal: 'Understand the business and find a real opportunity', steps: [
    { id: 'business', title: 'Their business' }, { id: 'systems', title: 'Current systems' }, { id: 'problems', title: 'Business problems' },
    { id: 'opportunities', title: 'Opportunities' }, { id: 'validate', title: 'Validate with client' }, { id: 'review', title: 'Review discovery' }] },
  { id: 'solution', n: 2, title: 'Solution & presentation', goal: 'Decide what to sell, why, and for how much', steps: [
    { id: 'recommendation', title: 'Recommended solution' }, { id: 'template', title: 'Template' }, { id: 'preview', title: 'Solution preview' },
    { id: 'value', title: 'Business value' }, { id: 'presentation', title: 'Client presentation' }, { id: 'economics', title: 'Project economics' },
    { id: 'pricing', title: 'Client pricing' }, { id: 'review', title: 'Final review' }] },
  { id: 'scope', n: 3, title: 'Technical scope', goal: 'Agree exactly what will be delivered', steps: [
    { id: 'functionality', title: 'Functionality' }, { id: 'integrations', title: 'Integrations' }, { id: 'architecture', title: 'Architecture' },
    { id: 'data', title: 'Data & security' }, { id: 'delivery', title: 'Effort & deliverables' }, { id: 'review', title: 'Feasibility & sign-off' }] },
  { id: 'agreement', n: 4, title: 'Agreement & approval', goal: 'Win a real commitment from the client', steps: [
    { id: 'share', title: 'Share proposal' }, { id: 'feedback', title: 'Client feedback' }, { id: 'changes', title: 'Requested changes' },
    { id: 'prepare', title: 'Prepare agreement' }, { id: 'approval', title: 'Client approval' }] },
  { id: 'build', n: 5, title: 'Build', goal: 'Set up and build what was agreed', steps: [{ id: 'setup', title: 'Setup & access' }, { id: 'tasks', title: 'Build tasks' }] },
  { id: 'launch', n: 6, title: 'Launch', goal: 'Test, get sign-off and go live', steps: [{ id: 'test', title: 'Test' }, { id: 'signoff', title: 'Client sign-off' }, { id: 'deploy', title: 'Deploy & go live' }] },
  { id: 'maintain', n: 7, title: 'Maintain & grow', goal: 'Keep it healthy and grow the account', steps: [{ id: 'health', title: 'Health & usage' }, { id: 'issues', title: 'Issues' }, { id: 'grow', title: 'Feedback & growth' }] },
];
export const stageDef = (id: StageId) => STAGES.find(s => s.id === id)!;

export type StageState = 'done' | 'current' | 'attention' | 'waiting' | 'upcoming' | 'skipped' | 'closed';
export const stateLabel: Record<StageState, string> = { done: 'Completed', current: 'In progress', attention: 'Needs attention', waiting: 'Waiting for client', upcoming: 'Upcoming', skipped: 'Skipped', closed: 'Closed' };

const J = (p: Proposal): Journey => p.journey ?? { steps: {}, confirmed: {} };
export const projectOf = (s: Store, p: Proposal) => s.projects.find(j => j.proposalId === p.id);

/* ---------- Fingerprints: a confirmed stage becomes "needs attention" when what it confirmed changes ---------- */
export const stageFingerprint = (p: Proposal, stage: StageId) => {
  const j = J(p);
  if (stage === 'discovery') { const d = j.discovery; return hash(JSON.stringify(d ? [d.business, d.systems, d.problems.filter(x => x.on).map(x => x.text), d.chosen, d.answers] : [])); }
  if (stage === 'solution') return hash(JSON.stringify([commercialFingerprint(p), p.templateId, p.pricing.value, j.slides?.map(s => [s.title, s.body, s.hidden])]));
  if (stage === 'scope') return hash(JSON.stringify([technicalFingerprint(p), p.review?.outcome, p.review?.fingerprint]));
  return '';
};
const confirmedFresh = (p: Proposal, stage: StageId) => { const c = J(p).confirmed[stage]; return c ? c.fp === stageFingerprint(p, stage) : undefined; };

export function stageState(s: Store, p: Proposal, stage: StageId): StageState {
  const project = projectOf(s, p); const j = J(p);
  const fresh = (id: StageId) => confirmedFresh(p, id);
  // Opportunities started without guided discovery (a known requirement, a template, or older records) skip it.
  const skipped = !j.discovery && (p.source !== 'discovery' || p.status !== 'draft' || Boolean(j.confirmed.solution));
  const discoveryOk = fresh('discovery') === true || skipped;
  switch (stage) {
    case 'discovery':
      if (skipped) return 'skipped';
      return fresh('discovery') === true ? 'done' : fresh('discovery') === false ? 'attention' : 'current';
    case 'solution':
      if (fresh('solution') === true) return 'done';
      if (fresh('solution') === false) return 'attention';
      return discoveryOk ? 'current' : 'upcoming';
    case 'scope':
      if (fresh('scope') === true) return 'done';
      if (fresh('scope') === false) return 'attention';
      return fresh('solution') !== undefined ? 'current' : 'upcoming';
    case 'agreement':
      if (p.status === 'declined') return 'closed';
      if (awaitingReacceptance(p)) return 'attention';
      if (p.status === 'won' && accepted(p)) return 'done';
      if (fresh('solution') !== true || fresh('scope') !== true) return p.status === 'draft' ? 'upcoming' : 'attention';
      if (p.status === 'presented' || (p.status === 'agreement' && j.agreementSent)) return 'waiting';
      if (p.status === 'revising' || p.status === 'conditional') return 'attention';
      return 'current';
    case 'build':
      if (!project) return 'upcoming';
      return project.stage === 'setup' || project.stage === 'build' ? 'current' : 'done';
    case 'launch':
      if (!project || project.stage === 'setup' || project.stage === 'build') return 'upcoming';
      if (project.stage === 'live') return 'done';
      return awaitingReacceptance(p) ? 'attention' : 'current';
    case 'maintain':
      if (project?.stage !== 'live') return 'upcoming';
      return openIssues(project).length ? 'attention' : 'current';
  }
}

/** Steps to show for a stage (the "requested changes" step only matters when changes were requested). */
export function stageSteps(p: Proposal, stage: StageId) {
  const steps = stageDef(stage).steps;
  if (stage === 'agreement' && p.status !== 'revising' && !p.objection) return steps.filter(x => x.id !== 'changes');
  if (stage === 'build') return steps;
  return steps;
}
export const stepDone = (p: Proposal, stage: StageId, step: string) => Boolean(J(p).steps[`${stage}.${step}`]);

/** Where the user should resume: first actionable stage, first unreviewed step. */
export function resumePoint(s: Store, p: Proposal): { stage: StageId; step: string } {
  const order: StageId[] = ['discovery', 'solution', 'scope', 'agreement', 'build', 'launch', 'maintain'];
  const target = order.find(st => ['attention', 'current', 'waiting'].includes(stageState(s, p, st))) ?? (projectOf(s, p)?.stage === 'live' ? 'maintain' : 'agreement');
  if (target === 'agreement') {
    const step = p.status === 'draft' ? 'share' : p.status === 'presented' ? 'feedback' : p.status === 'revising' ? 'changes' : p.status === 'conditional' ? 'feedback' : p.status === 'approved' ? 'prepare' : 'approval';
    return { stage: target, step };
  }
  if (target === 'build') return { stage: target, step: projectOf(s, p)?.stage === 'build' ? 'tasks' : 'setup' };
  if (target === 'launch') { const pj = projectOf(s, p)!; return { stage: target, step: pj.stage === 'test' ? (pj.tests?.results.every(r => r.ok) && !J(p).signoff ? 'signoff' : 'test') : 'deploy' }; }
  if (target === 'maintain') { const pj = projectOf(s, p); return { stage: target, step: pj && openIssues(pj).length ? 'issues' : 'health' }; }
  const steps = stageSteps(p, target);
  if (stageState(s, p, target) === 'attention') return { stage: target, step: 'review' };
  return { stage: target, step: (steps.find(x => !stepDone(p, target, x.id)) ?? steps[steps.length - 1]).id };
}
export const journeyLink = (p: Proposal, stage?: StageId, step?: string) => `clients/${p.clientId}/o/${p.id}${stage ? `/${stage}${step ? `/${step}` : ''}` : ''}`;
export const progressOf = (s: Store, p: Proposal) => STAGES.filter(st => ['done', 'skipped'].includes(stageState(s, p, st.id))).length;

/* ---------- Actions ---------- */
const patch = (pid: string, fn: (p: Proposal, j: Journey, s: Store) => void) => update(s => {
  const p = s.proposals.find(x => x.id === pid)!; p.journey ??= { steps: {}, confirmed: {} }; fn(p, p.journey, s); p.updated = now();
});
export const markStep = (pid: string, stage: StageId, step: string) => patch(pid, (_, j) => { j.steps[`${stage}.${step}`] ??= now(); });
export function confirmStage(pid: string, stage: StageId) {
  patch(pid, (p, j, s) => {
    j.confirmed[stage] = { date: now(), fp: stageFingerprint(p, stage) };
    s.activities.push({ id: uid('a'), clientId: p.clientId, kind: 'system', title: `${stageDef(stage).title} confirmed`, body: p.title, date: now(), by: s.accounts.find(a => a.id === s.session.accountId)?.name ?? 'You', proposalId: p.id });
  });
}
export const setDiscovery = (pid: string, fn: (d: DiscoveryDraft) => void) => patch(pid, (_, j) => { if (j.discovery) fn(j.discovery); });
export const setJourney = (pid: string, fn: (j: Journey, p: Proposal) => void) => patch(pid, (p, j) => fn(j, p));

const SYSTEMS: [RegExp, string][] = [[/shopify/i, 'Shopify'], [/hubspot/i, 'HubSpot'], [/salesforce/i, 'Salesforce'], [/zendesk|freshdesk/i, 'Helpdesk (Zendesk/Freshdesk)'], [/google (drive|workspace)|gmail/i, 'Google Workspace'],
  [/netsuite|sap|odoo|\berp\b/i, 'ERP'], [/calendly|booking (tool|system)|calendar/i, 'Booking calendar'], [/quickbooks|xero/i, 'Accounting software'], [/wordpress/i, 'WordPress'], [/\bapi\b/i, 'Own system with an API'], [/pdf/i, 'PDF forms'], [/phone|calls?\b/i, 'Phone'], [/email/i, 'Email']];
const PROBLEM = /(ask|asking|calls?|re-?typ|manual|by hand|overwhelm|abandon|errors?|slow|wait|lost|repeat|same questions|bounced|spend|hours|delay)/i;

/** Prepares discovery from everything the agency already has. Nothing here is treated as confirmed. */
export function prepareDiscovery(s: Store, client: Client): DiscoveryDraft {
  const docs = s.documents.filter(d => d.clientId === client.id);
  const notes = s.activities.filter(a => a.clientId === client.id && a.kind !== 'system' && a.body.trim()).map(a => a.body).join('\n');
  const input = { website: client.website, description: client.description, notes, documents: docs };
  const { sources, unread } = gatherSources(client, input);
  const corpus = sources.map(x => x.text).join(' ') + ' ' + client.industry;
  const result = discover(client, input, s.templateOverrides);
  const problems = sources.flatMap(src => src.text.split(/(?<=[.!?])\s+|\n+/).filter(t => t.trim().length > 12 && PROBLEM.test(t)).map(t => ({ id: uid('pb'), text: t.trim(), source: src.label, on: true }))).slice(0, 5);
  return {
    business: [...new Set([client.description, sources.find(x => x.label.startsWith('Website'))?.text ?? ''].join(' ').split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean))].filter((x, i, a) => !a.slice(0, i).some(y => y.toLowerCase().includes(x.toLowerCase().replace(/\.$/, '')))).join(' '),
    businessSources: sources.map(x => x.label),
    systems: SYSTEMS.filter(([re]) => re.test(corpus)).map(([, n]) => n),
    problems,
    candidates: result.status === 'ok' ? [result.recommended.template.id, ...result.alternatives.map(a => a.template.id)] : [],
    answers: {}, unread,
  };
}

/** Starts a new opportunity for a client. The template is chosen later, explicitly. */
export function startOpportunity(clientId: string, expandsProjectId?: string) {
  const s = getStore(); const client = s.clients.find(c => c.id === clientId)!; const org = s.orgs.find(o => o.id === s.session.orgId)!;
  const p = newProposal({ org, client, source: 'discovery', title: `New opportunity for ${client.name}`, expandsProjectId });
  p.journey = { steps: {}, confirmed: {}, discovery: prepareDiscovery(s, client) };
  update(d => { d.proposals.push(p); d.activities.push({ id: uid('a'), clientId, kind: 'system', title: 'Discovery started', body: '', date: now(), by: d.accounts.find(a => a.id === d.session.accountId)?.name ?? 'You', proposalId: p.id }); });
  return p.id;
}

/** Applies (or changes) the template. Resets scope and pricing to the template's defaults — dependent stages will ask for reconfirmation. */
export function applyTemplate(pid: string, templateId: string | null) {
  const s = getStore(); const before = s.proposals.find(p => p.id === pid)!;
  if (before.templateId === templateId && before.features.length) return;
  const client = s.clients.find(c => c.id === before.clientId)!; const org = s.orgs.find(o => o.id === before.orgId)!;
  const fresh = newProposal({ org, client, template: templateById(templateId) ?? undefined, source: before.source });
  update(d => {
    const p = d.proposals.find(x => x.id === pid)!;
    Object.assign(p, { templateId, features: fresh.features, disabled: fresh.disabled, integrations: fresh.integrations, pricing: { ...pricingFor(templateById(templateId), fresh.pricing.hours, org), presalesHours: p.pricing.presalesHours },
      title: fresh.title, outcome: fresh.outcome, problem: p.problem || fresh.problem, updated: now() });
    if (p.journey) p.journey.slides = undefined;
  });
}
export const outcomeText = (pid: string) => { const s = getStore(); const p = s.proposals.find(x => x.id === pid)!; const t = templateById(p.templateId); const c = s.clients.find(x => x.id === p.clientId)!; return t ? outcomeFor(t, c) : p.outcome; };

/** Default, client-specific presentation narrative. Investment and demo are always rendered from live data. */
export function defaultSlides(s: Store, p: Proposal): Slide[] {
  const c = s.clients.find(x => x.id === p.clientId)!; const t = templateById(p.templateId); const d = J(p).discovery;
  const problems = d?.problems.filter(x => x.on).map(x => x.text) ?? [p.problem].filter(Boolean);
  const S = (kind: string, title: string, body: string): Slide => ({ id: kind, kind, title, body });
  return [
    S('cover', p.outcome, `A proposal for ${c.name}`),
    S('today', `Where ${c.name} is today`, d?.business || c.description || `${c.name} — ${c.industry}`),
    S('problem', 'What we noticed', problems.join('\n') || 'To confirm together.'),
    ...(d?.systems.length ? [S('gap', 'Why the current setup isn’t enough', `${c.name} already uses ${d.systems.join(', ')}. ${t?.whenToSell ?? ''} These tools don’t do this on their own today.`)] : []),
    S('solution', 'What we propose', t?.pitch ?? p.outcome),
    ...(t ? [S('demo', 'See it in action', 'An illustrative walkthrough of the experience.')] : []),
    S('value', 'What it could mean for you', 'Estimated from figures we’ll confirm together.'),
    ...(p.integrations.length ? [S('fit', 'Works with what you have', p.integrations.map(i => i.name).join('\n'))] : []),
    S('plan', 'How we’ll deliver it', 'Set up access and configuration\nBuild and test with your team\nLaunch, then support and improve'),
    S('investment', 'Investment', 'Taken from the agreed pricing.'),
    S('next', 'Next steps', 'Confirm the scope and assumptions\nWe send a short agreement\nKick-off within a week of signature'),
  ];
}

/** Older records (created before the guided journey) keep their progress. */
export function migrateJourney(store: Store) {
  for (const p of store.proposals) {
    if (p.journey) continue;
    p.journey = { steps: {}, confirmed: {} };
    if (p.status !== 'draft') for (const st of ['solution', 'scope'] as StageId[]) p.journey.confirmed[st] = { date: p.created, fp: stageFingerprint(p, st) };
  }
  return store;
}
export const isProjectStage = (st: StageId) => st === 'build' || st === 'launch' || st === 'maintain';
export type { Project };
