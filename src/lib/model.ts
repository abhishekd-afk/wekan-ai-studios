import { templateById } from './templates';
import { now, uid } from './format';
import { activeFeatures, commercialFingerprint } from './agreement';
import { deliveryTasks, recommendedPath } from './delivery';
import type { Client, Organization, Pricing, Project, Proposal, ProposalStatus, Store, Template, ValueModel } from './types';

export const defaultRates = { hourlyCost: 62.5, targetMargin: 50, maintenanceHourly: 62.5 };

export const valueDefaults: Record<ValueModel, Record<string, number>> = {
  support: { volume: 400, share: 40, minutes: 6, rate: 30 },
  leads: { volume: 120, lift: 15, close: 20, value: 900 },
  conversion: { volume: 1500, lift: 1, value: 85 },
  processing: { volume: 600, minutes: 8, rate: 35 },
  time: { volume: 25, minutes: 45, rate: 40 },
  access: { volume: 200, value: 5 },
};

export function pricingFor(t: Template | undefined, hours: number, org: Organization): Pricing {
  const cost = hours * org.rates.hourlyCost + (t?.directCosts ?? 0);
  const price = Math.ceil(cost / (1 - org.rates.targetMargin / 100) / 50) * 50;
  return {
    hours, hourlyCost: org.rates.hourlyCost, directCosts: t?.directCosts ?? 0, presalesHours: 4, price,
    targetMargin: org.rates.targetMargin, monthlyRunning: t?.monthlyRunning ?? 50, maintenanceFee: 300, maintenanceHours: 3,
    value: { ...valueDefaults[t?.valueModel ?? 'time'] }, valueConfirmed: false,
  };
}

export function newProposal(opts: { org: Organization; client: Client; template?: Template; source: Proposal['source']; title?: string; problem?: string; customNotes?: string; expandsProjectId?: string }): Proposal {
  const t = opts.template;
  const features = t ? t.features.map(f => ({ ...f })) : [
    { id: uid('f'), name: 'Discovery and specification', hours: 8 },
    { id: uid('f'), name: 'Core functionality (to be scoped)', hours: 40 },
    { id: uid('f'), name: 'Testing and launch', hours: 8 },
  ];
  const disabled = t?.delivery === 'one-click' ? features.filter(f => f.optional).map(f => f.id) : [];
  const hours = features.filter(f => !disabled.includes(f.id)).reduce((s, f) => s + f.hours, 0);
  return {
    id: uid('p_'), orgId: opts.org.id, clientId: opts.client.id,
    title: opts.title ?? (t ? `${(/legal|law/i.test(opts.client.industry) && t.alias?.legal) || t.name} for ${opts.client.name}` : `Custom solution for ${opts.client.name}`),
    problem: opts.problem ?? t?.whenToSell ?? '', outcome: t ? outcomeFor(t, opts.client) : 'Outcome to be agreed with the client.',
    templateId: t?.id ?? null, source: opts.source, features, disabled, integrations: t ? t.integrations.map(i => ({ ...i })) : [],
    customNotes: opts.customNotes ?? '', pricing: pricingFor(t, hours, opts.org), status: 'draft', created: now(), updated: now(),
    revisions: [], agreements: [], pendingAction: null, expandsProjectId: opts.expandsProjectId,
  };
}

const specific: Record<string, (n: string) => string> = {
  'enquiry-assistant': n => `Prospective clients of ${n} find the right service and submit a complete request at any time, so the team receives better-prepared enquiries.`,
  'enquiry-routing': n => `Every enquiry to ${n} reaches the right person with a summary, without anyone sorting the inbox by hand.`,
  'knowledge-mcp': n => `People using ChatGPT or Claude get ${poss(n)} approved service information and can start an enquiry from there.`,
  'appointment-booking': n => `${poss(n)} customers book any time, without waiting on the phone.`,
  'employee-knowledge': n => `${poss(n)} staff get answers from approved documents in seconds.`,
  reporting: n => `${poss(n)} weekly report builds itself, with a plain-language summary.`,
  approvals: n => `${poss(n)} approvals move in hours, with a record of every decision.`,
  'customer-onboarding': n => `${poss(n)} new customers finish onboarding without chasing.`,
  'dealer-portal': n => `${poss(n)} dealers check stock and orders themselves, any time.`,
  'status-portal': n => `${poss(n)} customers check status themselves instead of calling.`,
  'shopify-mcp': n => `${poss(n)} team gets store answers from ChatGPT or Claude in seconds.`,
  'crm-integration': n => `${poss(n)} sales team keeps the CRM up to date by just asking.`,
  'erp-integration': n => `${poss(n)} staff get ERP answers without waiting on a specialist.`,
};
export const poss = (n: string) => /s$/i.test(n) ? `${n}’` : `${n}'s`;
export const outcomeFor = (t: Template, c: Client) => specific[t.id]?.(c.name) ?? ({
  conversion: `${poss(c.name)} shoppers find the right product faster and buy with more confidence.`,
  leads: `${c.name} responds to every enquiry immediately and spends sales time only on good-fit leads.`,
  support: `${poss(c.name)} customers get instant answers to common questions while staff focus on real problems.`,
  processing: `${c.name} stops re-typing information and processes work faster with fewer errors.`,
  time: `${poss(c.name)} team finds information and completes routine work in a fraction of the time.`,
  access: `${poss(c.name)} customers can use the product directly from ChatGPT and Claude.`,
})[t.valueModel];

export function proposalDelivery(p: Proposal): Project['delivery'] {
  const t = templateById(p.templateId);
  if (!t || p.integrations.some(i => i.readiness === 'custom')) return 'custom';
  if (t.delivery !== 'one-click') return t.delivery;
  const supported = activeFeatures(p).every(f => t.features.some(item => item.name === f.name && !item.optional)) &&
    p.integrations.every(i => t.integrations.some(item => item.id === i.id && item.authorization === i.authorization && i.readiness === 'documented'));
  return supported && !p.customNotes.trim() ? 'one-click' : 'configurable';
}

export function newProject(p: Proposal, client: Client): Project {
  const delivery = proposalDelivery(p); const resources = recommendedPath(p);
  return {
    id: uid('j_'), orgId: p.orgId, clientId: p.clientId, proposalId: p.id, name: p.title.replace(/ for .*$/, ''),
    templateId: p.templateId, delivery: resources === 'custom' ? 'custom' : delivery, resources, stage: 'setup', created: now(), authorized: [], config: {}, repo: '', owner: '', ownerConfirmed: false,
    tasks: deliveryTasks(p, resources, client.name),
    issues: [], simulateFailure: { tests: false, deploy: false },
  };
}

export const configFields = (p: Project) => {
  const t = templateById(p.templateId);
  const base = [{ key: 'name', label: 'Assistant or app name', placeholder: 'e.g. Bloom Helper' }, { key: 'contact', label: 'Escalation email', placeholder: 'support@client.com' }];
  if (t?.category === 'assistant') base.push({ key: 'tone', label: 'Brand tone', placeholder: 'Warm, concise' });
  return base;
};

export const proposalStatus: Record<ProposalStatus, { label: string; tone: 'gray' | 'blue' | 'amber' | 'green' | 'red' | 'violet' }> = {
  draft: { label: 'Draft', tone: 'gray' },
  presented: { label: 'Presented', tone: 'blue' },
  revising: { label: 'Changes requested', tone: 'amber' },
  conditional: { label: 'Approved with conditions', tone: 'amber' },
  approved: { label: 'Approved', tone: 'violet' },
  agreement: { label: 'Agreement ready', tone: 'violet' },
  won: { label: 'Won', tone: 'green' },
  declined: { label: 'Declined', tone: 'red' },
};

export const projectStageLabel = { setup: 'Setup', build: 'Implementation', test: 'Testing', deploy: 'Deployment', live: 'Live' } as const;

export const openIssues = (p: Project) => p.issues.filter(i => !i.resolved);
export const agreementCurrent = (p: Proposal) => {
  const latest = p.agreements[p.agreements.length - 1];
  return latest && !latest.superseded && latest.fingerprint === commercialFingerprint(p) ? latest : undefined;
};
export const accepted = (p: Proposal) => Boolean(agreementCurrent(p)?.accepted);
/** Accepted earlier, then materially changed: delivery continues but go-live waits for renewed acceptance. */
export const awaitingReacceptance = (p: Proposal) => p.agreements.some(a => a.accepted) && !accepted(p);

/** One summary line + next action per client, derived — never stored. */
export function clientSummary(s: Store, c: Client) {
  const proposals = s.proposals.filter(p => p.clientId === c.id);
  const projects = s.projects.filter(p => p.clientId === c.id);
  const attention = projects.find(p => p.stage === 'live' && openIssues(p).length);
  if (attention) return { status: 'Needs attention', tone: 'red' as const, next: `Resolve: ${openIssues(attention)[0].title}`, link: `projects/${attention.id}` };
  const inDelivery = projects.find(p => p.stage !== 'live');
  if (inDelivery) return { status: 'In delivery', tone: 'blue' as const, next: `Continue ${inDelivery.name}`, link: `projects/${inDelivery.id}` };
  const open = proposals.filter(p => !['won', 'declined'].includes(p.status)).sort((a, b) => b.updated.localeCompare(a.updated))[0];
  if (open) {
    const next = { draft: 'Present proposal', presented: 'Record client response', revising: 'Revise and re-present', conditional: 'Review approval conditions', approved: 'Prepare agreement', agreement: 'Record acceptance', won: '', declined: '' }[open.status];
    return { status: `Proposal · ${proposalStatus[open.status].label}`, tone: proposalStatus[open.status].tone, next, link: `proposals/${open.id}` };
  }
  if (projects.some(p => p.stage === 'live')) return { status: 'Live', tone: 'green' as const, next: '', link: '' };
  return { status: 'No active work', tone: 'gray' as const, next: '', link: '' };
}
