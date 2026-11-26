import type { Agency, Client, Commercial, ContractDefaults, FileNote, Sector, Stage, Store, Template } from './model.js';
import { requirement, requirementsFingerprint } from './model.js';
export { requirement, requirementsFingerprint } from './model.js';
import { economics } from './economics.js';
import { blankExecution, dispatchTemplate, initialStore, opportunities } from './seed.js';

export const stages: Stage[] = ['Requirements','Opportunities','Validation','Solution','Commercial','Feedback','Contract','Execution','Launch','Maintain'];
export const journey = [
  {name:'Discover',steps:['Requirements','Opportunities','Validation']},
  {name:'Prepare',steps:['Solution','Commercial']},
  {name:'Close',steps:['Feedback','Contract']},
  {name:'Build',steps:['Execution']},
  {name:'Launch',steps:['Launch']},
  {name:'Maintain & Upsell',steps:['Maintain']},
] satisfies {name:string;steps:Stage[]}[];
export const stepLabels: Record<Stage,string> = {Requirements:'Client context',Opportunities:'Recommendations',Validation:'Check the fit',Solution:'Solution',Commercial:'Economics',Feedback:'Client decision',Contract:'Agreement',Execution:'Build',Launch:'Launch',Maintain:'Maintain & Upsell'};

export const id = () => crypto.randomUUID();
export const date = (value: string) => new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'}).format(new Date(value));
export const usd = (value: number) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0}).format(value);
export const unique = <T,>(values: T[]) => [...new Set(values)];

export function validWebsite(value: string) {
  try {
    const url = new URL(value);
    return ['http:','https:'].includes(url.protocol) && url.hostname.includes('.') && !url.username && !url.password;
  } catch { return false; }
}

export function validRepo(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.host === 'github.com' && !url.username && !url.password && !url.search && !url.hash &&
      /^\/[a-z\d][a-z\d-]*\/[a-z\d_.-]+\/?$/i.test(url.pathname) && !/\/\.\.?\/?$/.test(url.pathname);
  } catch { return false; }
}

export const facts = (client: Client) => [client.description, client.websiteContext, client.industry && `Industry: ${client.industry}.`].filter(Boolean) as string[];

function requirementSignals(client: Client) {
  const clauses = requirement(client).toLowerCase().split(/[\n.!?;]+/).filter(Boolean);
  const exclusion = /\b(?:do not|don't|must not|never|exclude|avoid|without|no)\b|\bout of scope\b/;
  return {
    included: clauses.filter(clause => !exclusion.test(clause)),
    excluded: clauses.filter(clause => exclusion.test(clause)),
  };
}

export function conflictingRequirements(client: Client) {
  const { included, excluded } = requirementSignals(client);
  return unique(opportunities.flatMap(item => item.keywords)).filter(word =>
    included.some(clause => clause.includes(word)) && excluded.some(clause => clause.includes(word)));
}

export function discover(client: Client, templates: Template[]) {
  const { included, excluded } = requirementSignals(client);
  const background = facts(client).join(' ').toLowerCase();
  const known = client.intake.path === 'known';
  const commerceContext=[background,...included].join(' ');
  const woo=commerceContext.includes('woocommerce')&&!commerceContext.includes('shopify');
  const ranked = opportunities.map(opportunity => {
    const fromRequirements = opportunity.keywords.filter(word => included.some(clause => clause.includes(word)));
    const fromContext = opportunity.keywords.filter(word => background.includes(word));
    return { ...opportunity, fromRequirements, fromContext, rank: fromRequirements.length * (known ? 4 : 2) + fromContext.length,
      excluded: opportunity.keywords.some(word => excluded.some(clause => clause.includes(word))),
      templates: templates.filter(template => template.active && template.sector === opportunity.sector && (
        opportunity.sector!=='product' || (woo ? template.id!=='catalogue' : template.id!=='woo-catalogue')
      )) };
  }).filter(item => known || item.excluded ? item.fromRequirements.length > 0 : item.rank > 0)
    .sort((a,b) => b.rank - a.rank);
  return ranked.slice(0, 3);
}

export function createProposal(client:Client,templates:Template[],sector?:Sector) {
  const match=discover(client,templates).find(item=>!sector||item.sector===sector);
  const existingCustom=client.selection.mode==='custom'&&Boolean(client.selection.title&&client.selection.scope);
  if(existingCustom&&!sector)return {...client,selection:{...client.selection,requirementsSnapshot:requirementsFingerprint(client)}};
  const selected=match?.templates.slice(0,match.sector==='product'||match.sector==='shipment'?2:1)??[];
  const selection:Client['selection']={
    ids:selected.map(item=>item.id),opportunity:match?.sector??'',mode:selected.length?'template':'custom',
    title:match?.title??'Custom client solution',scope:selected.length?'':requirement(client)||client.description,
    problem:match?.problem??client.description,requirementsSnapshot:requirementsFingerprint(client),
  };
  return {...client,selection,discoveryDeferred:false};
}

export function solutionNeedsReview(client: Client) {
  const snapshot = client.selection.requirementsSnapshot;
  return snapshot !== undefined && snapshot !== requirementsFingerprint(client);
}

export function solution(client: Client, templates: Template[]) {
  const custom = client.selection.mode === 'custom';
  const selected = custom ? [] : templates.filter(item => client.selection.ids.includes(item.id));
  const route = custom ? 'Custom development' : selected.length === 1 && selected[0].mode === 'one-click' ? 'One-click' : 'Configurable';
  const capabilities = unique(selected.flatMap(item => item.capabilities));
  const integrations = unique(selected.flatMap(item => item.integrations));
  const setup = unique([...selected.flatMap(item => item.setup), ...(selected.length > 1 ? ['Verify data handoffs between selected templates'] : [])]);
  const opportunity = opportunities.find(item => item.sector === client.selection.opportunity) ?? opportunities.find(item => item.sector === selected[0]?.sector);
  const title = client.selection.title || (opportunity && selected.length ? opportunity.title : '') || selected.map(item => item.name).join(' + ') || (custom ? 'Custom solution' : 'Proposed solution');
  const problem = client.selection.problem || opportunity?.problem || client.description || 'Business problem to be validated with the client.';
  const scope = client.selection.scope || capabilities.join('; ');
  const implementation = custom ? ['Confirm delivery requirements and access boundaries','Implement and test the custom workspace','Prepare deployment configuration and validate the release'] : setup;
  const needsReview = solutionNeedsReview(client);
  const ready = !needsReview && !client.adequateExisting && (custom ? Boolean(client.selection.title.trim() && client.selection.scope.trim()) : selected.length > 0);
  return { selected, route, capabilities, integrations, setup: implementation, title, problem, scope, ready, needsReview };
}

export function assess(values: Commercial) {
  const {gross,margin,hours}=economics(values);
  return {gross,margin,hours};
}

export const currentFeedback = (client: Client) => client.feedback.at(-1);
export const isApproved = (client: Client) => currentFeedback(client)?.outcome === 'approved';
export const accepted = (client: Client) => isApproved(client) && !solutionNeedsReview(client) && Boolean(client.contract?.accepted);
export function status(client: Client) {
  if (currentFeedback(client)?.outcome === 'rejected') return 'Closed';
  if (solutionNeedsReview(client)) return 'Review required';
  if (client.execution.status === 'live') return 'Live';
  if (client.discoveryDeferred) return 'Deferred';
  if (accepted(client)) return 'In execution';
  if (isApproved(client)) return 'Approved';
  if (currentFeedback(client)?.outcome === 'discussion') return 'In discussion';
  if (client.selection.ids.length || client.selection.title) return 'Solution ready';
  return 'Discovery';
}
export function nextStage(client: Client, templates?: Template[]): Stage {
  if (client.pendingOpportunity) return 'Validation';
  if (solutionNeedsReview(client)) return 'Solution';
  if (client.execution.status === 'live') return 'Maintain';
  if (accepted(client)) return templates&&buildReady(client,templates) ? 'Launch' : 'Execution';
  if (isApproved(client)) return 'Contract';
  if (currentFeedback(client)?.outcome === 'rejected') return 'Feedback';
  if (client.selection.ids.length || client.selection.title) return 'Solution';
  return client.intake.analyzed ? 'Opportunities' : 'Requirements';
}

export function renderContract(client: Client, agency: Agency, templates: Template[], defaults: ContractDefaults) {
  const plan = solution(client, templates);
  const values: Record<string,string> = {
    agency: agency.name, agency_email: agency.email, client: client.company, client_contact: client.contact, client_email: client.email,
    solution: plan.title, scope: plan.scope, implementation: plan.setup.join('. '), price: usd(client.commercial.price),
    monthly: usd(economics(client.commercial).running), maintenance: usd(economics(client.commercial).maintenanceFee), payment: defaults.payment, terms: defaults.terms,
  };
  return defaults.body.replace(/\{\{\s*(\w+)\s*\}\}/g, (placeholder, name: string) => values[name] ?? placeholder);
}

export function contractFingerprint(client: Client, agency: Agency, templates: Template[]) {
  const plan = solution(client, templates);
  return JSON.stringify([client.company,client.contact,client.email,agency.name,agency.email,plan.title,plan.scope,plan.problem,
    plan.selected.map(asset=>asset.id),plan.capabilities,plan.integrations,plan.setup,plan.route,requirementsFingerprint(client),
    client.commercial.price,economics(client.commercial).running,economics(client.commercial).maintenanceFee]);
}

export function executionTasks(client: Client, templates: Template[]) {
  const plan = solution(client, templates);
  if (plan.route === 'One-click') return [];
  if (plan.route === 'Custom development') return plan.setup;
  return [...plan.selected.map(item => `Stage ${item.name} in NitroStack Cloud (simulation)`), ...plan.setup, 'Verify the assembled workflow in staging'];
}

export function technicalKey(client: Client, templates: Template[]) {
  const plan=solution(client,templates);
  return JSON.stringify([plan.title,plan.scope,plan.route,plan.selected.map(item=>item.id),plan.integrations,plan.setup,requirementsFingerprint(client)]);
}

export function feasibilityReady(client: Client, templates: Template[]) {
  return client.assessment?.key === technicalKey(client,templates);
}

export function buildReady(client: Client, templates: Template[]) {
  const exec = client.execution;
  return accepted(client) && feasibilityReady(client,templates) && solution(client,templates).ready && Boolean(exec.account && exec.config.trim()) &&
    (client.selection.mode !== 'custom' || validRepo(exec.repo)) &&
    executionTasks(client,templates).every(item => exec.checked.includes(item));
}

export function deploymentReady(client: Client, templates: Template[]) {
  const execution=client.execution;
  return buildReady(client,templates) && Boolean(execution.permissions && execution.ownership && execution.production && execution.test?.functional && execution.test.access);
}

export function recordRevision(client: Client, templates: Template[], reason: string) {
  const current=solution(client,templates);
  return [...(client.revisions ?? []), {date:new Date().toISOString(),scope:current.scope,price:client.commercial.price,cost:economics(client.commercial).cost,reason}];
}

export async function readUpload(file: File): Promise<FileNote> {
  if (!file.size) throw new Error('This file is empty. Choose a file with content or paste the requirements.');
  if (file.size > 750_000) throw new Error('This browser prototype accepts files up to 750 KB. Paste important sections from larger files.');
  const readable = /\.(txt|md|csv|tsv|json|log|text)$/i.test(file.name);
  const content = readable ? new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()).trim() : '';
  if (readable && (!content || content.includes('\u0000'))) throw new Error('The file could not be read as text. Save it as UTF-8 or paste its contents.');
  return {
    id:id(), name:file.name, type:file.type, text:content, note:readable ? 'Text extracted locally' : 'Attached only. Paste relevant excerpts into Manual requirements if needed.',
    data:await new Promise<string>((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('The file could not be opened.'));
      reader.readAsDataURL(file);
    }),
  };
}

type LegacyTemplate = Template & { kind?: 'solution' | 'component'; components?: string[]; demo?: boolean };
type LegacyClient = Client & { salesNotes?: unknown };

export function migrateStore(store: Omit<Store, 'version'> & { version?: number }): Store {
  if (store.version === 3) return { ...store, version: 3 };
  const source: LegacyTemplate[] = store.templates;
  const bundles = new Map(source.filter(item => item.kind === 'solution').map(item => [item.id, item]));
  const templates = source.filter(item => item.kind !== 'solution').map(({kind, components, demo, ...item}) => item);
  if (!templates.some(item => item.id === dispatchTemplate.id)) templates.push(dispatchTemplate);
  const available = new Set(templates.map(item => item.id));
  const clients = store.clients.map((record: LegacyClient) => {
    const { salesNotes, ...client } = record;
    const previous = client.selection;
    const first = previous.ids.length === 1 ? bundles.get(previous.ids[0]) : undefined;
    const selection = {
      ...previous,
      ids: unique(previous.ids.flatMap(id => bundles.get(id)?.components ?? [id]).filter(id => available.has(id))),
      title: previous.title || first?.name || '',
      scope: previous.scope || first?.capabilities.join('; ') || '',
    };
    if (selection.ids.length || selection.title) selection.requirementsSnapshot = requirementsFingerprint(client);
    const migrated={...client,selection};
    if(migrated.execution.status!=='live'||migrated.deployments?.length)return migrated;
    const plan=solution(migrated,templates);
    const totals=economics(migrated.commercial);
    return {...migrated,deployments:[{
      id:`legacy-${client.id}`,title:plan.title,scope:plan.scope,date:client.execution.deployedAt||client.updated,owner:client.contact||client.company,
      account:client.execution.account,config:client.execution.config,visits:0,credits:0,monthly:totals.running,fee:totals.maintenanceFee,budget:totals.running,issue:'',
    }]};

  });
  const seed=initialStore();
  return {...store,version:3,
    agencies:[...store.agencies,...seed.agencies.filter(item=>!store.agencies.some(agency=>agency.id===item.id))],
    clients:[...clients,...seed.clients.filter(item=>!clients.some(client=>client.id===item.id))],
    templates:[...templates,...seed.templates.filter(item=>!templates.some(asset=>asset.id===item.id))],
  };
}

export function archiveAgreement(next:Client,previous:Client=next) {
  const prior=previous.contract;
  if(!prior?.accepted||next.agreementHistory?.some(item=>item.accepted===prior.accepted&&item.fingerprint===prior.fingerprint))return next;
  return {...next,agreementHistory:[...(next.agreementHistory??[]),{...prior,title:previous.selection.title||previous.company}]};
}

export function reconcile(store: Store): Store {
  return {...store,clients:store.clients.map(client=>{
    if(!client.contract)return client;
    const agency=store.agencies.find(item=>item.id===client.agencyId);
    const stale=!agency || client.contract.fingerprint!==contractFingerprint(client,agency,store.templates);
    if((stale || !isApproved(client)) && (client.contract.accepted || client.execution.status!=='idle')) {
      return {...archiveAgreement(client),contract:{...client.contract,accepted:'',signer:''},execution:{...blankExecution(),account:client.execution.account,files:client.execution.files,repo:client.execution.repo}};
    }
    return client;
  })};
}
