/* Delivery planning: the two delivery paths, implementation tasks and test suites — all derived from the accepted proposal. */
import { activeFeatures } from './agreement';
import { templateById } from './templates';
import type { Category, Integration, Project, Proposal, Task, Template } from './types';

export type DeliveryPath = 'reuse' | 'custom';

/** Only documentation pages listed as evidence in docs/DECISIONS.md. */
export const DOCS = {
  sdk: { label: 'NitroStack SDK overview', url: 'https://docs.nitrostack.ai/docs/getting-started/overview' },
  studio: { label: 'NitroStack Studio', url: 'https://docs.nitrostack.ai/docs/studio/overview' },
  cloud: { label: 'NitroCloud', url: 'https://docs.nitrostack.ai/docs/cloud/overview' },
  widgets: { label: 'Widgets', url: 'https://docs.nitrostack.ai/docs/getting-started/core-concepts/widgets' },
} as const;
export const docFor = (url?: string) => Object.values(DOCS).find(d => d.url === url);

const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const list = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

/** What each path reuses or builds, and why the template path may not apply. Never decided silently. */
export function pathOptions(p: Proposal) {
  const t = templateById(p.templateId);
  const features = activeFeatures(p);
  const covered = t ? features.filter(f => t.features.some(x => x.name === f.name)) : [];
  const extra = features.filter(f => !covered.includes(f));
  const connectors = p.integrations.filter(i => i.readiness === 'custom');
  return {
    template: t, features, covered, extra, connectors,
    supported: p.integrations.filter(i => i.readiness === 'documented'),
    notes: p.customNotes.trim(),
    reuseAvailable: Boolean(t),
    reuseReason: t ? '' : 'No implementation template was linked when this opportunity was confirmed, so there is nothing to reuse. Custom implementation is the path for this scope.',
    recommended: (t ? 'reuse' : 'custom') as DeliveryPath,
  };
}
export const recommendedPath = (p: Proposal): DeliveryPath => pathOptions(p).recommended;

type CoreDef = Omit<Task, 'done' | 'required'> & { required?: boolean };
const T = (id: string, name: string, detail: string, criteria: string, help: Task['help'], doc?: string, owner: Task['owner'] = 'Agency'): CoreDef => ({ id, name, detail, criteria, help, doc, owner });

function categoryTasks(cat: Category, t: Template | undefined, p: Proposal, client: string): { first: CoreDef[]; last: CoreDef[] } {
  const inputs = t?.clientInputs.length ? list(t.clientInputs.map(lc)) : 'the content they approve';
  switch (cat) {
    case 'automation': return {
      first: [
        T('trigger', 'Configure the workflow trigger and inputs', `Point the workflow at the place work arrives. Needs from ${client}: ${inputs}.`, 'A sample item starts a run and its fields are read.', 'docs', DOCS.sdk.url),
        T('rules', 'Configure processing and routing rules', 'Set the extraction, classification and routing rules agreed in the proposal. Keep rules in configuration, not code.', 'Sample items are processed and routed exactly as agreed.', 'consultation'),
      ],
      last: [
        T('auth', 'Configure authentication and permissions', 'Give each step the minimum access it needs. Store credentials as NitroCloud environment variables, never in the repository.', 'Unauthorised requests are refused and no credential is in the code.', 'docs', DOCS.cloud.url),
        T('review', 'Configure the human review step', `Decide which exceptions go to a person at ${client}, and who that person is.`, 'An exception reaches the named reviewer with the context they need.', 'docs', DOCS.widgets.url),
      ],
    };
    case 'app': return {
      first: [
        T('data', 'Configure the data sources', `Connect the app to the records it shows. Needs from ${client}: ${inputs}.`, `The app shows ${client}’s sample data correctly.`, 'docs', DOCS.sdk.url),
        T('screens', 'Configure the app screens and widgets', 'Adapt the template’s screens and result widgets to the agreed flow.', 'Every agreed screen renders with real sample data.', 'docs', DOCS.widgets.url),
      ],
      last: [
        T('auth', 'Configure authentication and permissions', 'Decide who can sign in and what each user can see. Store credentials as NitroCloud environment variables.', 'Each user sees only their own records; unauthorised requests are refused.', 'docs', DOCS.cloud.url),
        T('experience', 'Customise the customer-facing experience', `Apply ${client}’s name, branding and wording to every screen.`, `${client}’s owner has reviewed the app on a test link.`, 'consultation'),
      ],
    };
    case 'integration': return {
      first: [
        T('tools', 'Select the MCP tools and resources to expose', `Expose only what the agreed scope needs: ${list(activeFeatures(p).map(f => lc(f.name)))}.`, 'The tool list matches the agreed scope; nothing writes data without approval.', 'docs', DOCS.sdk.url),
      ],
      last: [
        T('auth', 'Configure authentication and permissions', 'Give each tool the minimum permissions it needs. Store credentials as NitroCloud environment variables.', 'Unauthorised calls are refused and no credential is in the code.', 'docs', DOCS.cloud.url),
        T('clients', 'Connect the client’s AI assistants', `Add the MCP server to the AI assistants ${client}’s team uses and check the tools are listed.`, `The tools appear and respond in ${client}’s assistant.`, 'consultation'),
      ],
    };
    default: return {
      first: [
        T('knowledge', 'Configure approved knowledge sources', `Load only content ${client} has approved. Needs from ${client}: ${inputs}. Remove anything outdated before customers see it.`, 'Sample questions are answered only from approved sources, with a link to the source.', 'docs', DOCS.sdk.url),
        T('enquiry', 'Configure customer enquiry handling', 'Decide which questions the assistant answers, how it classifies a request, and when it hands off to a person.', 'Sample enquiries are answered, classified or handed off as agreed.', 'consultation'),
      ],
      last: [
        T('auth', 'Configure authentication and permissions', 'Give each MCP tool the minimum permissions it needs. Store credentials as NitroCloud environment variables, never in the repository.', 'Unauthorised requests are refused and no credential is in the code.', 'docs', DOCS.cloud.url),
        T('experience', 'Customise the customer-facing experience', `Apply ${client}’s assistant name, tone and branding to the NitroChat widget and its result cards.`, `${client}’s owner has seen the experience on a test page.`, 'docs', DOCS.widgets.url),
      ],
    };
  }
}

const integrationTask = (i: Integration, client: string): CoreDef => i.readiness === 'custom'
  ? T(`conn-${i.id}`, `Build the ${i.name} connector`, `No existing connector covers this system. Build MCP tools for the endpoints in scope with the NitroStack SDK. Access: ${lc(i.authorization)}.`, 'Connector tools return the expected data for documented sample requests.', 'implementation')
  : T(`int-${i.id}`, `Set up ${i.name}`, `Supported integration — connect it with the access ${client} grants: ${lc(i.authorization)}.`, `A read call to ${i.name} succeeds from Studio with the client’s credentials.`, 'docs', DOCS.studio.url);

/** Implementation tasks for a path, generated from the linked template and the accepted scope. */
export function deliveryTasks(p: Proposal, path: DeliveryPath, client = 'the client'): Task[] {
  const o = pathOptions(p); const t = o.template; const cat = t?.category ?? 'assistant';
  const { first, last } = categoryTasks(cat, t, p, client);
  const build = (f: { id: string; name: string; hours: number }) => T(f.id, `Build ${lc(f.name)}`, `Custom work agreed in the proposal (${f.hours} h). Implement it as MCP tools or resources with the NitroStack SDK.`, 'Works on the agreed sample cases and has a Studio test case.', 'implementation');
  const head = path === 'reuse' && t
    ? [T('template', 'Review the selected implementation template', `Open ${t.name} in NitroStack Studio and map its components to the ${o.features.length} agreed features. ${o.extra.length ? `${o.extra.length} feature${o.extra.length > 1 ? 's are' : ' is'} not in the template and ${o.extra.length > 1 ? 'are' : 'is'} listed below as custom work.` : 'The template covers every agreed feature.'}`, 'Every agreed feature is mapped to a template component or listed as custom work.', 'docs', DOCS.studio.url)]
    : [T('sdk', 'Set up the NitroStack SDK project', 'Create the project and connect the code repository. This replaces the template foundation.', 'The project builds and runs locally in Studio.', 'docs', DOCS.studio.url)];
  const custom = path === 'reuse' && t?.delivery !== 'custom' ? o.extra.map(build) : o.features.map(build);
  const notes = o.notes ? [T('notes', 'Deliver the agreed custom requirements', o.notes, 'Each written requirement is demonstrably met.', 'implementation')] : [];
  return [...head, ...first, ...custom, ...notes, ...p.integrations.map(i => integrationTask(i, client)), ...last].map(x => ({ ...x, required: x.required ?? true, done: false }));
}

/** Tasks for a project, always derived from the current scope and path; only `done` is read from storage (handles legacy seeds). */
export function projectTasks(j: Project, p: Proposal, client = 'the client'): Task[] {
  const past = ['test', 'deploy', 'live'].includes(j.stage);
  return deliveryTasks(p, j.resources ?? recommendedPath(p), client).map(t => ({ ...t, done: past || Boolean(j.tasks.find(x => x.id === t.id)?.done) }));
}
export const isCustomTask = (t: Task) => t.help === 'implementation';
export const requiredOpen = (tasks: Task[]) => tasks.filter(t => t.required !== false && !t.done);

/* ---------- Test suites by template category ---------- */
export type SuiteKind = 'functional' | 'access' | 'handoff' | 'acceptance';
export type Suite = { name: string; kind: SuiteKind; input: string; pass: string; fail: string; fix: string; demoFail?: boolean };

const toolFor = (t?: Template) => t?.id.includes('shopify') ? 'search_products' : t?.id.includes('booking') ? 'find_slots' : t?.id.includes('status') ? 'get_status' : t?.id.includes('document') ? 'extract_fields' : t?.category === 'automation' ? 'run_workflow' : 'answer_question';

export function testSuites(p: Proposal, j: Project, client = 'the client'): Suite[] {
  const t = templateById(p.templateId); const cat = t?.category ?? 'assistant';
  const said = (t?.walkthrough.steps.filter(s => s.user).map(s => s.user!) ?? []).map(s => s.replace('{client}', client));
  const contact = j.config.contact || 'the escalation email';
  const names = p.integrations.map(i => i.name);
  const access: Suite = { name: 'Authentication & permissions', kind: 'access', input: names.length ? `Scoped credentials for ${list(names)}` : 'An unauthenticated request', pass: names.length ? 'All connected systems accepted the scoped credentials; an unauthenticated call was refused.' : 'Unauthenticated request refused as expected.', fail: '401 Unauthorized', fix: `Record ${client}’s access for each system below, then retest.` };
  const handoff = (name: string, input: string): Suite => ({ name, kind: 'handoff', input, pass: `Hand-off delivered to ${contact} with the conversation attached.`, fail: 'No valid escalation email — the hand-off has nowhere to go.', fix: 'Enter a valid escalation email below, then retest.' });
  const acceptance: Suite = { name: 'Client acceptance', kind: 'acceptance', input: `${client} tries the test version`, pass: 'Accepted', fail: 'Waiting for acceptance', fix: '' };
  const tool = `${toolFor(t)}({ sample input })`;
  const fn = (name: string, input: string, pass: string, fail: string, demoFail = false): Suite => ({ name, kind: 'functional', input, pass, fail, demoFail, fix: 'Usually a configuration value or rule. Check the configuration below and the related implementation task, then retest.' });
  switch (cat) {
    case 'automation': return [
      fn('Trigger & intake', 'A sample item arrives', 'Run started; all fields read.', 'Run did not start.'),
      fn('Extraction & classification', '12 sample items', '12 of 12 items extracted and classified correctly.', '10 of 12 correct — 2 items were given the wrong category.', true),
      fn('Routing rules', 'Classified sample items', 'Each item reached its agreed owner.', 'Items reached the wrong owner.'),
      handoff('Exception hand-off', 'An item with a missing field'),
      fn('End-to-end workflow run', tool, 'Completed in 4 steps; result written to the destination.', 'Stopped before the destination.'),
      access, acceptance];
    case 'app': return [
      fn('Data retrieval', tool, '200 OK · sample records returned.', 'Error: incomplete result.'),
      fn('Widget rendering', 'Render the result card', 'Rendered in the Studio preview.', 'Not rendered.'),
      fn('User flow', said[0] ?? 'Complete the main task', 'Main task completed end to end.', 'Flow stops at step 2 — a required value is missing.', true),
      handoff('Support hand-off', 'User asks for help'),
      access, acceptance];
    case 'integration': return [
      fn('Tool discovery', 'List MCP tools from an AI assistant', 'All agreed tools listed with descriptions.', 'Tools missing from the list.'),
      fn('Tool calls', said[0] ?? tool, '200 OK · expected answer in 410 ms.', '2 of 12 sample calls returned an incomplete result.', true),
      fn('Resource access', 'Read an approved resource', 'Approved resource returned; others refused.', 'Resource not found.'),
      handoff('Error handling & escalation', 'A request the tools cannot answer'),
      access, acceptance];
    default: return [
      fn('Knowledge retrieval', said[0] ?? 'A common customer question', 'Answered from an approved source, with a link.', 'Answer had no approved source.'),
      fn('Customer enquiry interaction', said[1] ?? 'A follow-up question', 'Conversation completed; result card shown.', 'Conversation stopped at step 2.'),
      fn('Service classification', '12 sample enquiries', '12 of 12 enquiries classified into the right service.', '10 of 12 correct — 2 returns questions were classified as sales.', true),
      handoff('Human handoff', '“Can I speak to a person?”'),
      fn('MCP tools', tool, '200 OK · 3 results in 410 ms.', 'Error: incomplete result.'),
      access, acceptance];
  }
}
