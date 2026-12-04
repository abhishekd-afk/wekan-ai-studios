import { defaultCapabilities, enabledCapabilities, suggestedCapabilities, requiredIntegrations, templateById, type Template } from './catalogue';
import { discover, rank, fictionalRead, fictionalSites, hostOf, kindOf, type SiteRead } from './discovery';
import { defaultEstimate, type Builder, type Estimate, type ModelId } from './pricing';
import type { DemoClient } from './conversation';
import { answerEvidence, valueOverrides, type Answers } from './intake';
import { sampleBuild } from './samples';
import type { Trace } from './conversation';
import { exercised, runScenarios, suiteContext } from './suite';

export type Mode = 'onboarding' | 'workspace' | 'demo';
export type AgencyFocus = 'web' | 'marketing' | 'ecommerce' | 'software' | 'automation';
export type Developers = 'yes' | 'some' | 'no';
export type Agency = { focus?: AgencyFocus; developers?: Developers };

export type ClientFile = { name: string; size: number; type: string; text?: string; sample?: boolean };
export type Client = { id: string; name: string; website: string; told: string[]; note: string; site?: SiteRead; createdAt: string; origin?: 'fictional' | 'imported' | 'earlier'; answers?: Answers; files?: ClientFile[];
  /** Filled from illustrative Fill demo data rather than typed. */
  sample?: boolean;
  /** Extra context links the agency added. Stored as given; never fetched. */
  links?: string[] };

export type Connection = 'none' | 'sandbox' | 'unavailable';
export type Config = {
  capabilities: string[];
  assistantName: string;
  contact: string;
  approval: boolean;
  dataAccess: boolean;
  connections: Record<string, Connection>;
};
export type Stage = 'earnings' | 'build' | 'test' | 'preview' | 'deploy' | 'verify' | 'maintain';
export type Env = 'development' | 'staging' | 'production';
export type TestResult = { id: string; group: string; name: string; expected: string; actual: string; passed: boolean; critical: boolean; why: string; fix?: string; trace?: Trace };
export type Check = { name: string; passed: boolean; actual: string };
export type TestRun = { fingerprint: string; at: string; results: TestResult[] };
export type ReleaseStatus = 'deploying' | 'failed' | 'live' | 'superseded';
export type Release = { version: number; fingerprint: string; config: Config; model: ModelId; status: ReleaseStatus; step: number; failedStep?: number; startedAt: string; finishedAt?: string; env?: Env; verification?: { at: string; results: Check[] } };
export type UsageRecord = { period: string; units: number; errors: number; availability: number };
export type Incident = { id: string; title: string; detail: string; integration?: string; opened: string; reconnected?: boolean; resolved?: string };
export type LogEntry = { at: string; text: string };
export type Work = {
  id: string; clientId: string; templateId: string; createdAt: string; updatedAt: string; stage: Stage;
  config: Config; estimate: Estimate; tests?: TestRun; releases: Release[];
  usage?: UsageRecord[]; usageIsSample?: boolean; incidents?: Incident[]; log?: LogEntry[]; progress?: Progress;
  /** Fingerprint of the configuration last experienced in the pre-deployment preview. */
  previewed?: string;
  /** Sandbox connections, an escalation address and a sample approval were pre-filled for the demo. */
  sampleSetup?: boolean;
  /** The agency’s own wording of the problem, when they refined it. */
  problem?: string;
};
export type DraftStage = 'client' | 'reading' | 'questions' | 'extra' | 'opportunities' | 'preview' | 'economics' | 'save';
export type Section = 'problem' | 'how' | 'try' | 'understand' | 'ask';
export type Progress = { viewed: Section[]; done: Section[]; opened?: string[]; interactions?: number };
export type Registration = { step: 'account' | 'details'; name: string; email: string; agency: string; owner: string };
export type Draft = {
  stage: DraftStage; client: Client; templateId: string; startedAt: string; updatedAt: string;
  /** Index of the intake question on screen. */
  qStep: number;
  estimates: Record<string, Estimate>; caps: Record<string, string[]>; progress: Record<string, Progress>;
  /** Time measured while the tab was visible and in use. */
  activeMs: number; firstValueMs?: number; economicsSeen?: boolean;
  registration?: Registration;
  /** The agency’s refined problem statement per template. */
  problems?: Record<string, string>;
  /** The opportunities assembling transition has played. */
  assembled?: boolean;
};
export type Account = { method: 'google-simulated' | 'local'; name: string; email?: string; owner?: string; at: string };
export type Expense = { id: string; clientId: string; workId?: string; label: string; amount: number; kind: 'one-time' | 'monthly'; at: string };
export type Workspace = { version: 8; name: string; agency: Agency; clients: Client[]; work: Work[]; draft?: Draft;
  /** A client being added from the workspace, using the onboarding journey without registration. */
  intake?: Draft; ready?: boolean; account?: Account; expenses?: Expense[] };

export const stages: Stage[] = ['earnings', 'build', 'test', 'preview', 'deploy', 'verify', 'maintain'];
export const stageLabel: Record<Stage, string> = { earnings: 'Economics', build: 'Build', test: 'Test', preview: 'Preview', deploy: 'Deploy', verify: 'Verify', maintain: 'Maintain' };
export const envs: Env[] = ['development', 'staging', 'production'];
export const envLabel: Record<Env, string> = { development: 'Development', staging: 'Staging', production: 'Production' };
export const envOf = (r: Release): Env => r.env ?? 'production';
/** Earlier builds stored an “explore” stage; it now opens Economics. */
export const stageOf = (w: Work): Stage => stages.includes(w.stage) ? w.stage : 'earnings';
export const deploySteps = ['Package the configuration', 'Provision hosting', 'Apply connections and secrets', 'Post-deployment health check'];

const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();

export const blankClient = (): Client => ({ id: '', name: '', website: '', told: [], note: '', createdAt: now() });
export const blankDraft = (): Draft => ({ stage: 'client', client: blankClient(), templateId: '', startedAt: now(), updatedAt: now(), qStep: 0, estimates: {}, caps: {}, progress: {}, activeMs: 0 });

export const draftStages: DraftStage[] = ['client', 'reading', 'questions', 'extra', 'opportunities', 'preview', 'economics', 'save'];
/** Stage names used by earlier builds, in links and saved drafts. */
export const legacyStages: Record<string, DraftStage> = { opportunity: 'opportunities', demo: 'opportunities', earnings: 'economics', try: 'preview' };
const oldStages = legacyStages;
/** Brings a draft saved by an earlier build up to the current shape without losing the client or estimate. */
export function normalizeDraft(d: Draft & { estimate?: Estimate }): Draft {
  const out: Draft = { ...blankDraft(), ...d, client: { ...blankClient(), ...d.client } };
  out.stage = oldStages[d.stage] ?? d.stage;
  if (d.estimate && d.templateId && !out.estimates[d.templateId]) out.estimates = { ...out.estimates, [d.templateId]: d.estimate };
  delete (out as { estimate?: Estimate }).estimate;
  return out;
}
export const emptyWorkspace = (): Workspace => ({ version: 8, name: 'My agency', agency: {}, clients: [], work: [] });

export const builderFor = (agency: Agency): Builder => agency.developers === 'no' ? 'implementation' : agency.developers === 'some' ? 'consultation' : 'team';

export function defaultConfig(t: Template, client?: Client): Config {
  return {
    capabilities: client ? capabilitiesFor(t, client) : defaultCapabilities(t), assistantName: client?.name ? client.name + ' assistant' : 'Assistant',
    contact: '', approval: true, dataAccess: false, connections: {},
  };
}

export function clientFacts(c: Client) {
  return { name: c.name, website: c.website, site: c.site, told: c.told, note: c.note, files: c.files, extra: answerEvidence(c, c.answers) };
}
export const baseFacts = (c: Client) => ({ ...clientFacts(c), extra: [] });

/** Starting estimate for a client, using value assumptions their answers imply. */
export function estimateFor(t: Template, c: Client, agency: Agency): Estimate {
  const e = defaultEstimate(t, builderFor(agency));
  return { ...e, value: { ...e.value, ...valueOverrides(c.answers, t.id) } };
}
export const matchesFor = (c: Client) => discover(clientFacts(c));
export const clientKind = (c: Client) => kindOf(clientFacts(c));
/** Starting capabilities for a client: the defaults plus extensions suggested for their kind of business. */
export const capabilitiesFor = (t: Template, c: Client) => suggestedCapabilities(t, clientKind(c));

export function findClient(state: Workspace, input: { name: string; website: string }) {
  const host = hostOf(input.website);
  return state.clients.find(c => host ? hostOf(c.website) === host : !hostOf(c.website) && c.name.trim().toLowerCase() === input.name.trim().toLowerCase());
}

/** Adds a client or updates the one with the same website. Never creates a duplicate. */
export function upsertClient(state: Workspace, input: Client) {
  const existing = state.clients.find(c => c.id && c.id === input.id) ?? findClient(state, input);
  const client: Client = { ...existing, ...input, id: existing?.id || input.id || id(), name: input.name.trim(), website: input.website.trim(), createdAt: existing?.createdAt ?? input.createdAt ?? now() };
  state.clients = existing ? state.clients.map(c => c.id === existing.id ? client : c) : [...state.clients, client];
  return client;
}

/** One solution per client and template. Repeating the action reopens the existing one. */
export function startWork(state: Workspace, clientId: string, t: Template, estimate?: Estimate) {
  const existing = state.work.find(w => w.clientId === clientId && w.templateId === t.id);
  if (existing) return existing;
  const client = state.clients.find(c => c.id === clientId);
  const work: Work = {
    id: id(), clientId, templateId: t.id, createdAt: now(), updatedAt: now(), stage: 'earnings',
    config: defaultConfig(t, client), estimate: estimate ?? defaultEstimate(t, builderFor(state.agency)), releases: [],
  };
  state.work = [...state.work, work];
  return work;
}

/** Saves a finished draft: the client, and the chosen solution with everything configured on the way. Returns the path to open next. */
export function saveDraft(state: Workspace, d: Draft) {
  const client = upsertClient(state, { ...d.client, id: '' });
  const t = templateById(d.templateId);
  if (!t) return 'clients/' + client.id;
  const work = startWork(state, client.id, t, d.estimates[t.id] ?? estimateFor(t, d.client, state.agency));
  work.config.capabilities = d.caps[t.id] ?? capabilitiesFor(t, d.client);
  if (d.progress[t.id]) work.progress = d.progress[t.id];
  if (d.problems?.[t.id]) work.problem = d.problems[t.id];
  applySampleSetup(work, t, client);
  work.stage = 'build';
  return 'solutions/' + work.id + '/build?welcome';
}

export function removeWork(state: Workspace, workId: string) {
  const w = state.work.find(item => item.id === workId);
  if (!w || liveRelease(w)) return false;
  state.work = state.work.filter(item => item.id !== workId);
  return true;
}

export function fingerprint(w: Work) {
  const c = w.config;
  const t = templateById(w.templateId);
  const caps = t ? enabledCapabilities(t, c.capabilities).map(x => x.id).sort() : [...c.capabilities].sort();
  const needed = t ? requiredIntegrations(t, c.capabilities).map(i => [i.id, c.connections[i.id] ?? 'none']) : [];
  return JSON.stringify([w.templateId, caps, c.assistantName.trim(), c.contact.trim().toLowerCase(), c.approval, c.dataAccess, needed, w.estimate.model]);
}

const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

export function runTests(w: Work, t: Template, inject?: 'timeout'): TestResult[] {
  const c = w.config;
  const caps = enabledCapabilities(t, c.capabilities);
  const conn = (needs?: string) => needs ? c.connections[needs] ?? 'none' : 'sandbox';
  const integrationName = (needs?: string) => t.integrations.find(i => i.id === needs)?.name ?? '';
  const results: TestResult[] = [];
  const ctx = suiteContext(t, c.capabilities, c.assistantName, c.approval);
  const seen = exercised(ctx);
  const scenarios = runScenarios(ctx);
  const journey = scenarios.find(x => x.id === 'scenario-journey')!;
  results.push({ id: journey.id, group: 'Functional', name: journey.name, expected: journey.expected, actual: journey.actual, passed: journey.passed, critical: true, trace: journey.trace, why: 'This is the conversation the client’s customers will have.', fix: journey.passed ? undefined : 'Run tests again' });
  caps.forEach((cap, index) => {
    const state = conn(cap.needs);
    const timeout = inject === 'timeout' && index === 0;
    results.push({
      id: 'journey-' + cap.id, group: 'Functional', name: cap.name, expected: cap.test, critical: true, trace: timeout ? undefined : seen.get(cap.id),
      passed: state === 'sandbox' && !timeout,
      actual: timeout ? 'The sample conversation timed out after 10 seconds.'
        : state === 'sandbox' ? (seen.has(cap.id) ? 'Ran in the sample conversation and behaved as expected.' : 'Configured; not reached by the guided conversation.')
        : state === 'unavailable' ? integrationName(cap.needs) + ' isn’t available for this client, so this step can’t run.'
        : 'Waiting for a sandbox connection to ' + integrationName(cap.needs) + '.',
      why: timeout ? 'Slow responses lose customers. Re-run the test; if it repeats, reduce the tools called per conversation.' : 'Customers will hit this step in normal use.',
      fix: timeout ? 'Run tests again' : state === 'none' ? 'Connect ' + integrationName(cap.needs) : state === 'unavailable' ? 'Remove ' + cap.name + ' or pick another system' : undefined,
    });
  });
  for (const x of scenarios.filter(x => x.id !== 'scenario-journey')) results.push({ id: x.id, group: 'Edge cases', name: x.name, expected: x.expected, actual: x.actual, passed: x.passed, critical: true, trace: x.trace, why: 'Real customers send unclear messages, change their minds and hit outages.' });
  for (const i of requiredIntegrations(t, c.capabilities)) {
    const state = conn(i.id);
    results.push({
      id: 'integration-' + i.id, group: 'Integrations', name: i.name, expected: 'Connected in the sandbox with only this access: ' + i.scope.toLowerCase() + '.', critical: true,
      passed: state === 'sandbox',
      actual: state === 'sandbox' ? 'Sandbox connection responded with the expected scope.' : state === 'unavailable' ? 'Marked as not available for this client.' : 'Not connected yet.',
      why: 'Every capability that depends on this system will fail without it.',
      fix: state === 'sandbox' ? undefined : 'Connect ' + i.name,
    });
  }
  results.push({
    id: 'permissions', group: 'Permissions', name: 'Client approved data access', critical: true,
    expected: 'The client has approved the access listed for each connection.', passed: c.dataAccess,
    actual: c.dataAccess ? 'Approval recorded by your agency.' : 'No approval recorded.',
    why: 'Connecting client systems without written approval puts the relationship and their data at risk.', fix: c.dataAccess ? undefined : 'Record client approval',
  });
  results.push({
    id: 'failure', group: 'Permissions', name: 'Escalation when something goes wrong', critical: true,
    expected: 'Errors and requests the assistant can’t handle reach a named person.', passed: validEmail(c.contact),
    actual: validEmail(c.contact) ? 'A simulated failure was routed to ' + c.contact.trim() + '.' : 'No valid escalation email.',
    why: 'Without an owner, failures go unnoticed until the client complains.', fix: validEmail(c.contact) ? undefined : 'Add an escalation email',
  });
  if (caps.some(x => x.consequential)) {
    results.push({
      id: 'approval', group: 'Permissions', name: 'Approval before consequential actions', critical: true,
      expected: 'Bookings, sends, record changes and executed actions wait for a person to confirm.', passed: c.approval,
      actual: c.approval ? 'An unconfirmed action was held until approved.' : 'Actions run without confirmation.',
      why: 'An unconfirmed action can book, send or change something the client can’t undo.', fix: c.approval ? undefined : 'Turn approval back on',
    });
  }
  return results;
}

/** ChatGPT apps are reviewed by OpenAI after deployment; that can't be tested locally. */
export const needsAppReview = (t: Template, caps: string[]) => t.id === 'shopify' || caps.includes('chatgpt');

/** Pre-fills a new solution with sandbox connections and sample details so the demo journey passes its tests. Labelled in Build. */
export function applySampleSetup(w: Work, t: Template, client: Client) {
  const s = sampleBuild(hostOf(client.website), client.name);
  for (const i of t.integrations) w.config.connections[i.id] = 'sandbox';
  w.config.assistantName = s.assistantName;
  if (!w.config.contact.trim()) w.config.contact = s.contact;
  w.config.dataAccess = true;
  w.sampleSetup = true;
  log(w, 'Pre-filled sandbox connections and sample details for the demo.');
}

export const blocking = (results: TestResult[]) => results.filter(r => r.critical && !r.passed);
export const currentTests = (w: Work) => w.tests && w.tests.fingerprint === fingerprint(w) ? w.tests : undefined;
export const deployable = (w: Work) => { const tests = currentTests(w); return Boolean(tests && blocking(tests.results).length === 0); };
/** The release running in an environment. Billing, health and maintenance use Production only. */
export const liveRelease = (w: Work, env: Env = 'production') => [...w.releases].reverse().find(r => r.status === 'live' && envOf(r) === env);
export const latestRelease = (w: Work, env?: Env) => [...w.releases].reverse().find(r => !env || envOf(r) === env);
export const verified = (r?: Release) => Boolean(r?.verification && r.verification.results.every(x => x.passed));
export const previewed = (w: Work) => w.previewed === fingerprint(w);

export function recordTests(w: Work, t: Template, inject?: 'timeout') {
  w.tests = { fingerprint: fingerprint(w), at: now(), results: runTests(w, t, inject) };
  log(w, inject ? 'Ran tests with a simulated timeout.' : 'Ran tests: ' + (blocking(w.tests.results).length ? blocking(w.tests.results).length + ' blocking issue(s).' : 'ready to deploy.'));
}

export function log(w: Work, text: string) {
  w.log = [...(w.log ?? []), { at: now(), text }].slice(-40);
  w.updatedAt = now();
}

/** Starts a deployment, or resumes the failed or interrupted one for the same configuration. Returns undefined when nothing should start. */
export function beginDeploy(w: Work, env: Env = 'production') {
  if (!deployable(w)) return undefined;
  const fp = fingerprint(w);
  const latest = latestRelease(w, env);
  if (latest && latest.fingerprint === fp && latest.status === 'live') return undefined;
  if (latest && latest.fingerprint === fp && (latest.status === 'failed' || latest.status === 'deploying')) {
    latest.status = 'deploying';
    latest.step = latest.failedStep ?? latest.step;
    delete latest.failedStep;
    log(w, 'Resumed deployment of version ' + latest.version + ' at “' + deploySteps[latest.step] + '”.');
    return latest;
  }
  if (latest && (latest.status === 'deploying' || latest.status === 'failed')) latest.status = 'superseded';
  const version = Math.max(0, ...w.releases.map(r => r.version)) + 1;
  const release: Release = { version, fingerprint: fp, config: structuredClone(w.config), model: w.estimate.model, status: 'deploying', step: 0, startedAt: now(), env };
  w.releases = [...w.releases, release];
  log(w, 'Started deploying version ' + version + ' to ' + envLabel[env] + '.');
  return release;
}

export function advanceDeploy(w: Work, version: number, fail: boolean) {
  const release = w.releases.find(r => r.version === version);
  if (!release || release.status !== 'deploying') return;
  if (fail) {
    release.status = 'failed';
    release.failedStep = release.step;
    log(w, 'Version ' + version + ' failed at “' + deploySteps[release.step] + '”. Configuration kept.');
    return;
  }
  release.step += 1;
  if (release.step >= deploySteps.length) {
    for (const r of w.releases) if (r.status === 'live' && r.version !== version && envOf(r) === envOf(release)) r.status = 'superseded';
    release.status = 'live';
    release.finishedAt = now();
    w.stage = 'verify';
    log(w, 'Version ' + version + ' passed its health check and is live on ' + envLabel[envOf(release)] + ' in simulation.');
  }
}

/** Checks the deployed configuration itself, not the draft. */
export function verifyRelease(w: Work, t: Template, release: Release) {
  const c = release.config;
  const journey = runScenarios(suiteContext(t, c.capabilities, c.assistantName, c.approval)).find(x => x.id === 'scenario-journey')!;
  const needed = requiredIntegrations(t, c.capabilities);
  const results: Check[] = [
    { name: 'Health check', passed: release.status === 'live', actual: release.status === 'live' ? 'Passed as the last deployment step.' : 'The release isn’t live.' },
    { name: 'Matches the tested configuration', passed: w.tests?.fingerprint === release.fingerprint, actual: w.tests?.fingerprint === release.fingerprint ? 'The deployed configuration is the one that passed its tests.' : 'The deployed configuration differs from the last test run.' },
    { name: 'Customer journey on the deployed version', passed: journey.passed, actual: journey.actual },
    { name: 'Connections', passed: needed.every(i => c.connections[i.id] === 'sandbox'), actual: needed.length ? needed.map(i => i.name + ': ' + (c.connections[i.id] === 'sandbox' ? 'sandbox responding' : 'not connected')).join(' · ') : 'No external connections needed.' },
    { name: 'Escalation route', passed: validEmail(c.contact), actual: validEmail(c.contact) ? 'Failures reach ' + c.contact.trim() + '.' : 'No valid escalation email.' },
  ];
  release.verification = { at: now(), results };
  log(w, 'Verified version ' + release.version + ' on ' + envLabel[envOf(release)] + ': ' + (verified(release) ? 'all checks passed.' : results.filter(x => !x.passed).length + ' check(s) failed.'));
  return release.verification;
}

export function simulateIncident(w: Work, t: Template) {
  const integration = requiredIntegrations(t, liveRelease(w)?.config.capabilities ?? w.config.capabilities)[0];
  w.incidents = [...(w.incidents ?? []), { id: 'practice-' + Date.now(), title: (integration?.name ?? 'A connection') + ' stopped responding', detail: 'Practice incident: requests that need ' + (integration?.name ?? 'this connection') + ' are queued, not lost, until it reconnects.', integration: integration?.id, opened: now() }];
  log(w, 'Started a practice incident.');
}

export function health(w: Work) {
  const live = liveRelease(w);
  if (!live) return { state: 'none' as const, label: 'Not deployed' };
  if ((w.incidents ?? []).some(i => !i.resolved)) return { state: 'attention' as const, label: 'Needs attention' };
  const current = w.usage?.at(-1);
  if (current && current.units > w.estimate.volume * 1.25) return { state: 'usage' as const, label: 'Usage above estimate' };
  return { state: 'ok' as const, label: 'Operational' };
}

export function nextStep(w: Work) {
  const h = health(w);
  if (h.state === 'attention') return 'Resolve the open incident';
  if (h.state === 'usage') return 'Review pricing for higher usage';
  const live = liveRelease(w);
  if (h.state === 'ok' && !verified(live)) return 'Verify the deployment';
  if (h.state === 'ok') return fingerprint(w) !== live?.fingerprint ? 'Deploy your draft changes' : 'Running smoothly';
  const latest = latestRelease(w);
  if (latest?.status === 'failed' || latest?.status === 'deploying') return 'Resume the deployment';
  if (deployable(w)) return previewed(w) ? 'Deploy the solution' : 'Preview the solution';
  if (w.tests) return 'Fix failing tests';
  if (stageOf(w) === 'build' || stageOf(w) === 'test') return 'Finish configuration and run tests';
  return 'Confirm pricing and start building';
}

export function simulateTraffic(w: Work) {
  const period = new Date().toISOString().slice(0, 7);
  const units = Math.round(w.estimate.volume * (0.2 + Math.random() * 0.1));
  const record = w.usage?.find(u => u.period === period);
  if (record) record.units += units; else w.usage = [...(w.usage ?? []), { period, units, errors: Math.round(units * 0.004), availability: 99.9 }];
  w.usageIsSample = true;
  log(w, 'Added a week of simulated sample traffic (' + units.toLocaleString() + ' ' + (templateById(w.templateId)?.usage.unit ?? 'units') + ').');
}

/** Fictional, internally consistent demo agency. */
export function demoWorkspace(): Workspace {
  const state = emptyWorkspace();
  state.name = 'Alder Studio';
  state.agency = { focus: 'web', developers: 'some' };
  state.account = { method: 'google-simulated', name: 'Alder Studio', email: 'founder@alder.example', at: '2026-09-01T09:00:00.000Z' };
  state.ready = true;
  const add = (host: string, told: string[] = []) => {
    const site = fictionalRead(host)!;
    const client: Client = { id: host.split('.')[0], name: fictionalSitesName(host), website: host, told, note: '', site, createdAt: '2026-09-02T09:00:00.000Z', origin: 'fictional' };
    state.clients.push(client);
    return client;
  };
  const months = (base: number, n: number) => Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(2026, 11 - (n - 1 - i), 1));
    return { period: d.toISOString().slice(0, 7), units: Math.round(base * (0.8 + i * 0.25)), errors: Math.round(base * 0.003), availability: 99.95 - i * 0.02 };
  });
  const ready = (w: Work, t: Template) => {
    w.config.contact = 'ops@alder.example';
    w.config.dataAccess = true;
    for (const i of t.integrations) w.config.connections[i.id] = 'sandbox';
  };
  const ship = (w: Work, t: Template, date: string) => {
    ready(w, t);
    recordTests(w, t);
    const release = beginDeploy(w)!;
    for (let i = 0; i < deploySteps.length; i++) advanceDeploy(w, release.version, false);
    release.startedAt = date; release.finishedAt = date;
    verifyRelease(w, t, release);
    release.verification!.at = date;
    w.stage = 'maintain';
    w.previewed = fingerprint(w);
    w.log = [{ at: date, text: 'Version 1 passed its health check and is live on Production in simulation.' }, { at: date, text: 'Verified version 1 on Production: all checks passed.' }];
  };

  const fern = add('fernwood.example');
  const shop = templateById('shopify')!;
  const fw = startWork(state, fern.id, shop);
  fw.id = 'fernwood-shopify';
  fw.estimate.setupPrice = 4800; fw.estimate.monthlyPrice = 450;
  ship(fw, shop, '2026-09-20T10:00:00.000Z');
  fw.usage = months(Math.round(fw.estimate.volume * 0.62), 3);
  fw.usageIsSample = true;

  const harbor = add('harbor.example');
  const req = templateById('requests')!;
  const hw = startWork(state, harbor.id, req);
  hw.id = 'harbor-requests';
  hw.estimate.setupPrice = 5200; hw.estimate.monthlyPrice = 600;
  ship(hw, req, '2026-10-12T10:00:00.000Z');
  hw.usage = months(Math.round(hw.estimate.volume * 0.7), 2);
  hw.usageIsSample = true;

  const field = add('fieldnote.example');
  const leads = templateById('leads')!;
  const fl = startWork(state, field.id, leads);
  fl.id = 'fieldnote-leads';
  applySampleSetup(fl, leads, field);
  fl.log = [];
  fl.stage = 'earnings';

  const lark = add('lark.example');
  const onboard = templateById('onboarding')!;
  const lw = startWork(state, lark.id, onboard);
  lw.id = 'lark-onboarding';
  ready(lw, onboard);
  recordTests(lw, onboard);
  lw.stage = 'preview';

  add('juniperdental.example');
  add('northwind.example');
  return state;
}

const fictionalSitesName = (host: string) => fictionalSites[host]?.name ?? host;

type V7Work = { id: string; clientId: string; templateId: string; stage: string; config?: { contact?: string; authorized?: boolean; assistance?: string }; estimate?: { volume?: number; rate?: number; fee?: number; monthlyFee?: number }; history?: { version: number; status: string; date: string }[] };
type V7Workspace = { name?: string; clients?: { id: string; name: string; website: string; evidence?: string; source?: string }[]; work?: V7Work[]; ready?: boolean; signup?: { at: string }; draft?: { client?: { name?: string; website?: string; evidence?: string } } };

/** Carries a v7 record forward. Tests must be re-run; verified releases stay live. */
export function migrateV7(old: V7Workspace): Workspace {
  const state = emptyWorkspace();
  state.name = old.name || state.name;
  state.ready = old.ready;
  if (old.signup) state.account = { method: 'google-simulated', name: state.name, at: old.signup.at };
  state.clients = (old.clients ?? []).map(c => ({ id: c.id, name: c.name, website: c.website, told: [], note: c.evidence ?? '', createdAt: now(), origin: c.source === 'Fictional demo client' ? 'fictional' : undefined }));
  for (const w of old.work ?? []) {
    const t = templateById(w.templateId);
    if (!t) continue;
    const client = state.clients.find(c => c.id === w.clientId);
    const builder: Builder = w.config?.assistance === 'implementation' ? 'implementation' : w.config?.assistance === 'consultation' ? 'consultation' : 'team';
    const estimate = { ...defaultEstimate(t, builder), volume: w.estimate?.volume ?? t.usage.volume, rate: w.estimate?.rate ?? 60, setupPrice: w.estimate?.fee, monthlyPrice: w.estimate?.monthlyFee };
    const work: Work = { id: w.id, clientId: w.clientId, templateId: t.id, createdAt: now(), updatedAt: now(), stage: stages.includes(w.stage as Stage) ? w.stage as Stage : 'earnings', config: { ...defaultConfig(t, client), contact: w.config?.contact ?? '', dataAccess: Boolean(w.config?.authorized) }, estimate, releases: [] };
    const verified = (w.history ?? []).filter(h => h.status === 'verified').at(-1);
    if (verified) {
      for (const i of requiredIntegrations(t, work.config.capabilities)) work.config.connections[i.id] = 'sandbox';
      work.releases = [{ version: verified.version, fingerprint: fingerprint(work), config: structuredClone(work.config), model: estimate.model, status: 'live', step: deploySteps.length, startedAt: verified.date, finishedAt: verified.date }];
    }
    log(work, 'Carried forward from the previous version of Agency Kit. Run tests again before the next deployment.');
    state.work.push(work);
  }
  if (old.draft?.client?.name || old.draft?.client?.website) {
    state.draft = { ...blankDraft(), client: { ...blankClient(), name: old.draft.client.name ?? '', website: old.draft.client.website ?? '', note: old.draft.client.evidence ?? '' } };
  }
  return state;
}

export const clientName = (state: Workspace, clientId: string) => state.clients.find(c => c.id === clientId)?.name ?? 'Client';
export const isDraftEmpty = (d?: Draft) => !d || (d.stage === 'client' && !d.client.name.trim() && !d.client.website.trim());
export const capabilityList = (t: Template, ids: string[]) => enabledCapabilities(t, ids);

export function demoClientFor(c: Client): DemoClient {
  return { name: c.name || 'Your client', host: hostOf(c.website), kind: clientKind(c), products: c.site?.products, productSource: c.site?.productSource };
}

/** All seven templates ranked for a client; only those with enough evidence count as recommended. */
export function rankedFor(c: Client) {
  const all = rank(clientFacts(c));
  return { all, recommended: all.filter(m => m.score >= 3 || (m.score >= 2 && m.reasons.length > 0)) };
}

/** The options shown for a client: the recommended ones, or the three closest fits when nothing is recommended. */
export function optionsFor(c: Client) {
  const { all, recommended } = rankedFor(c);
  return { options: recommended.length ? recommended : all.slice(0, 3), strong: recommended.length > 0 };
}

/** A measured duration in words, e.g. “2 minutes 14 seconds”. */
export function formatDuration(ms: number) {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return s + ' second' + (s === 1 ? '' : 's');
  const m = Math.floor(s / 60), r = s % 60;
  if (m >= 60) { const h = Math.floor(m / 60), mm = m % 60; return h + ' hour' + (h === 1 ? '' : 's') + (mm ? ' ' + mm + ' minute' + (mm === 1 ? '' : 's') : ''); }
  return m + ' minute' + (m === 1 ? '' : 's') + (r ? ' ' + r + ' second' + (r === 1 ? '' : 's') : '');
}
