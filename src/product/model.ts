import { recommend, sampleInteraction, solutionById, type Solution } from './catalogue';
import { economics } from '../lib/economics';

export type Mode = 'onboarding' | 'workspace' | 'demo';
export type Client = { id: string; name: string; website: string; evidence: string; source?: string };
export type Estimate = { volume: number; rate: number; hosting: number; modelRate: number; integration: number; fee: number; monthlyFee: number; support: number; assistanceCost: number };
export type Config = { enhanced: boolean; contact: string; authorized: boolean; unsupported?: boolean; assistance: 'none' | 'consultation' | 'implementation' };
export type Gate = { name: string; expected: string; actual: string; passed: boolean };
export type Release = { version: number; fingerprint: string; date: string; status: 'failed' | 'staged' | 'verified'; config: Config; estimate: Estimate };
export type Work = { id: string; clientId: string; templateId: string; config: Config; estimate: Estimate; stage: 'explore' | 'estimate' | 'build' | 'test' | 'deploy' | 'maintain'; tests?: { fingerprint: string; checks: Gate[] }; history: Release[]; sampleUsage?: number; incident?: boolean };
export type Draft = { stage: 'entry' | 'client' | 'context' | 'match' | 'preview' | 'estimate' | 'save'; agency: string; client: Client; templateId: string; estimate?: Estimate };
export type Workspace = { name: string; clients: Client[]; work: Work[]; draft?: Draft; ready?: boolean; signup?: { event: 'signup_demo'; method: 'google_simulated'; at: string } };
export const blankClient = (): Client => ({ id: '', name: '', website: '', evidence: '' });
export const blankDraft = (): Draft => ({ stage: 'entry', agency: '', client: blankClient(), templateId: '' });
export const empty = (): Workspace => ({ name: 'My agency', clients: [], work: [] });
export const defaults = (t: Solution): Estimate => ({ volume: t.volume, rate: 65, hosting: 30, modelRate: t.modelRate, integration: 0, fee: Math.round(t.hours * 115 / 100) * 100, monthlyFee: 250, support: 65, assistanceCost: 0 });
export const configDefaults = (): Config => ({ enhanced: true, contact: '', authorized: false, assistance: 'none' });
const nonnegative = (n: number) => Number.isFinite(n) ? Math.max(0, Math.min(n, 1e10)) : 0;
export const suggestedAssistance = { none: 0, consultation: 300, implementation: 1200 };
export function costs(t: Solution, c: Config, e: Estimate, volume = e.volume) {
  const hours = t.hours + (c.enhanced ? 4 : 0);
  const assistance = c.assistance === 'none' ? 0 : nonnegative(e.assistanceCost);
  const setup = economics({ hours, hourlyCost: nonnegative(e.rate), directCosts: nonnegative(e.integration) + assistance,
    price: nonnegative(e.fee), targetMargin: 40, presalesHours: 0, maintenanceHours: 0, maintenanceFee: 0, monthlyRunning: 0, value: {}, valueConfirmed: false });
  const hosting = nonnegative(e.hosting);
  const model = nonnegative(volume) / 1000 * nonnegative(e.modelRate) * (c.enhanced ? 1.15 : 1);
  const monthly = hosting + model + nonnegative(e.support);
  const monthlyFee = nonnegative(e.monthlyFee);
  return { ...setup, hours, hosting, model, monthly, assistance, monthlyProfit: monthlyFee - monthly, monthlyMargin: monthlyFee ? (monthlyFee - monthly) / monthlyFee * 100 : null };
}

export function websiteHost(raw: string) {
  try {
    const url = new URL(raw.includes('://') ? raw : 'https://' + raw);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && url.hostname.includes('.') ? url.hostname.toLowerCase() : '';
  } catch { return ''; }
}
export const matchClient = (c: Client) => recommend(c.evidence, websiteHost(c.website));
export const clientLink = (raw: string) => websiteHost(raw) ? new URL(raw.includes('://') ? raw : 'https://' + raw).href : undefined;

export function upsertClient(state: Workspace, input: Client) {
  const host = websiteHost(input.website);
  const existing = state.clients.find(c => c.id === input.id || (host && websiteHost(c.website) === host)
    || (!host && !c.website && c.name.toLowerCase() === input.name.trim().toLowerCase()));
  const client = { ...existing, ...input, id: existing?.id || input.id || crypto.randomUUID(), name: input.name.trim() };
  state.clients = existing ? state.clients.map(c => c.id === existing.id ? client : c) : [...state.clients, client];
  return client;
}
export function startWork(state: Workspace, clientId: string, template: Solution, estimate?: Estimate) {
  const existing = state.work.find(w => w.clientId === clientId && w.templateId === template.id);
  if (existing) return existing;
  const work: Work = { id: crypto.randomUUID(), clientId, templateId: template.id, config: configDefaults(), estimate: estimate ?? defaults(template), stage: 'explore', history: [] };
  state.work = [...state.work, work];
  return work;
}

export const fingerprint = (w: Work) => JSON.stringify([w.templateId, w.config.enhanced, w.config.contact, w.config.authorized, Boolean(w.config.unsupported)]);
export const latestVerified = (w: Work) => [...w.history].reverse().find(r => r.status === 'verified');
export function runChecks(w: Work, t: Solution, injectFailure: boolean): Gate[] {
  const result = [0, 1].every(index => {
    const scene = sampleInteraction(t, index, w.config.enhanced);
    return Boolean(scene?.result && scene.outcome);
  });
  const optional = sampleInteraction(t, t.optionScenario, w.config.enhanced);
  const contact = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(w.config.contact);
  return [
    { name: 'User journey', expected: t.scenarios[0].result, actual: injectFailure ? 'Sample response timed out.' : t.scenarios[0].result, passed: result && !injectFailure },
    { name: 'Integration access', expected: t.integrations.join(' and ') + ' permitted in the sandbox.', actual: w.config.unsupported ? 'A required connector has no confirmed support. Confirm a scoped implementation before testing it.' : w.config.authorized ? 'Agency recorded access approval for the sandbox.' : 'Access approval is missing.', passed: w.config.authorized && !w.config.unsupported },
    { name: 'Permissions and failure handling', expected: 'Unapproved actions are refused and errors have an owner.', actual: contact ? 'Unauthorized request rejected in simulation. Escalation owner: ' + w.config.contact : 'Enter a valid escalation email in Build.', passed: contact },
    { name: 'Configured behaviour', expected: t.option + (w.config.enhanced ? ' is available.' : ' is disabled.'), actual: optional?.actionAvailable ? 'Optional sample action is available.' : 'Optional sample action is disabled.', passed: Boolean(optional && optional.actionAvailable === w.config.enhanced) },
  ];
}
export const deployable = (w: Work) => Boolean(w.tests && w.tests.fingerprint === fingerprint(w) && w.tests.checks.every(g => g.passed));
export function deploy(w: Work, fail: boolean) {
  if (!deployable(w)) return;
  const current = w.history.at(-1);
  if (current && current.status !== 'failed' && current.fingerprint === fingerprint(w)) return;
  w.history.push({ version: (current?.version ?? 0) + 1, fingerprint: fingerprint(w), date: new Date().toISOString(), status: fail ? 'failed' : 'staged', config: { ...w.config }, estimate: { ...w.estimate } });
}
export function verify(w: Work, fail: boolean) {
  const current = w.history.at(-1);
  if (fail || !current || current.status !== 'staged' || current.fingerprint !== fingerprint(w) || !deployable(w)) return false;
  current.status = 'verified';
  return true;
}
export function demoWorkspace(): Workspace {
  const state = empty();
  state.name = 'Alder Studio';
  const rows = [
    ['fern', 'Fernwood Outdoor', 'fernwood.example', 'Shopify merchant; shoppers ask for product comparisons.', 'shopify', 'maintain', 7200],
    ['field', 'Fieldnote Studio', 'fieldnote.example', 'Inbound leads need qualification and booking.', 'leads', 'estimate', 0],
    ['lark', 'Lark & Co.', 'lark.example', 'Vendor onboarding requires document collection.', 'onboarding', 'test', 0],
    ['harbor', 'Harbor Works', 'harbor.example', 'Recurring approvals for access requests.', 'requests', 'maintain', 1300],
  ] as const;
  for (const [id, name, website, evidence, tid, stage, usage] of rows) {
    const client = { id, name, website, evidence, source: 'Fictional demo client' };
    state.clients.push(client);
    const t = solutionById(tid)!;
    const w = startWork(state, id, t);
    w.id = id;
    w.stage = stage;
    w.config = { ...w.config, contact: 'ops@example.com', authorized: true };
    if (usage) {
      w.tests = { fingerprint: fingerprint(w), checks: runChecks(w, t, false) };
      deploy(w, false);
      verify(w, false);
      w.sampleUsage = usage;
      w.incident = id === 'harbor';
    }
  }
  return state;
}
