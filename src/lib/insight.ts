import { discover, gatherSources } from './discovery';
import { templateById, templates } from './templates';
import { outcomeFor } from './model';
import type { Client, DiscoveryDraft, Evidence, Organization, ProfileField, Store, Template } from './types';

/* Simulated analysis: deterministic, context-dependent logic over the client's own data and seeded demo observations.
   No live LLM or crawler is called; screens label this as "Prepared from your data (simulated analysis)". */

export type Kind = 'retail' | 'health' | 'docs' | 'logistics' | 'distribution' | 'general';
const KINDS: [Kind, RegExp][] = [
  ['retail', /shopify|e-?commerce|online store|shoppers|catalogue|products/gi], ['health', /dental|clinic|physio|patients|health|appointment/gi],
  ['logistics', /logistic|freight|carrier|shipments?|dispatch|deliver/gi], ['distribution', /dealer|distribut|wholesale|manufactur|industrial/gi],
  ['docs', /accounting|bookkeep|intake|invoice|paperwork|professional services|legal|forms?\b/gi],
];
/** Business type: the industry field decides first; otherwise the most frequent signal wins (so "serving retailers" doesn't make a carrier a shop). */
export function kindOf(text: string, industry = ''): Kind {
  for (const [k, re] of KINDS) if (new RegExp(re.source, 'i').test(industry)) return k;
  const scored = KINDS.map(([k, re]) => [k, (text.match(re) ?? []).length] as const).sort((a, b) => b[1] - a[1]);
  return scored[0][1] > 0 ? scored[0][0] : 'general';
}
const customers: Record<Kind, string> = { retail: 'Online shoppers', health: 'Patients booking treatments', docs: 'Small-business clients', logistics: 'Retailers and their customers awaiting deliveries', distribution: 'Dealers and trade buyers', general: 'Customers and staff' };
const revenue: Record<Kind, string> = { retail: 'Product sales through the online store', health: 'Appointments and treatments', docs: 'Fees per client engagement', logistics: 'Delivery fees per shipment', distribution: 'Wholesale orders through dealers', general: 'Services or product sales' };

type Opt = { label: string; boost?: Record<string, number>; reason?: string; unsure?: boolean; volume?: number };
export type Question = { id: string; text: string; why: string; example?: string; options: Opt[]; when?: (a: Record<string, string>) => boolean };
const unsure: Opt = { label: 'Not sure yet', unsure: true };
export const OTHER = 'Something else';
const bank: Record<Kind, Question[]> = {
  retail: [
    { id: 'help', text: 'Where do customers usually need the most help?', why: 'This decides whether the best first project helps shoppers buy, or takes repeat support questions off the team.', example: 'A furniture store might say “choosing the right size”.', options: [
      { label: 'Choosing products', boost: { 'shopify-shopping': 5, 'product-advisory': 2 }, reason: 'Shoppers need help choosing products' },
      { label: 'Checking order status', boost: { 'customer-support': 3, 'shopify-order-ops': 3, 'status-portal': 1 }, reason: 'Order-status questions are a top request' },
      { label: 'Understanding policies', boost: { 'customer-support': 5 }, reason: 'Customers ask about delivery and returns' },
      { label: 'Something else', reason: '' }, unsure] },
    { id: 'orders', text: 'Roughly how many orders do they get each month?', why: 'Volume decides whether the benefit is worth the investment, and sizes the value estimate.', options: [
      { label: 'Under 200', boost: { 'shopify-shopping': -1, 'shopify-order-ops': -3 }, reason: 'Low order volume — keep the first project small', volume: 400 },
      { label: '200 – 1,000', volume: 1500 }, { label: '1,000 – 5,000', boost: { 'shopify-order-ops': 1 }, volume: 6000 }, { label: 'Over 5,000', boost: { 'shopify-order-ops': 2 }, volume: 15000 }, unsure] },
    { id: 'tools', text: 'Do they already use a chat or helpdesk tool?', why: 'If their current tool already answers questions well, a new assistant may not be worth buying.', options: [
      { label: 'No', boost: { 'customer-support': 1, 'shopify-shopping': 1 }, reason: 'No chat or helpdesk today' },
      { label: 'A basic chat widget', reason: 'Has a basic chat widget (staff answer)' },
      { label: 'A helpdesk with built-in AI', boost: { 'customer-support': -6, 'support-tickets': -4 }, reason: 'Already uses an AI helpdesk — support automation is covered' }, unsure] },
    { id: 'catalogue', text: 'How big is the product catalogue?', why: 'With a small catalogue, simple filters may be enough and a shopping assistant adds little.', when: a => a.help === 'Choosing products', options: [
      { label: 'Under 50 products', boost: { 'shopify-shopping': -4 }, reason: 'Small catalogue — filters may be enough' }, { label: '50 – 500', boost: { 'shopify-shopping': 1 }, reason: 'Mid-size catalogue with real choices' }, { label: 'Over 500', boost: { 'shopify-shopping': 2 }, reason: 'Large catalogue — hard to browse' }, unsure] },
  ],
  health: [
    { id: 'booking', text: 'How do patients book today?', why: 'If they already have online booking, an assistant has to do something more to be worth it.', options: [
      { label: 'Phone only', boost: { 'appointment-booking': 5 }, reason: 'Booking is by phone only' },
      { label: 'An online form staff confirm', boost: { 'appointment-booking': 3 }, reason: 'Online requests still need staff to confirm' },
      { label: 'Online booking software', boost: { 'appointment-booking': -5, 'customer-support': 2 }, reason: 'Already has online booking' }, unsure] },
    { id: 'calls', text: 'Apart from booking, what do patients call about most?', why: 'A second common question type can be answered by the same assistant.', options: [
      { label: 'Prices and treatments', boost: { 'customer-support': 2 }, reason: 'Patients ask about prices and treatments' }, { label: 'Opening hours and directions', boost: { 'customer-support': 2 }, reason: 'Patients ask about hours and directions' },
      { label: 'Mostly booking', boost: { 'appointment-booking': 1 }, reason: 'Calls are mostly about booking' }, unsure] },
    { id: 'calendar', text: 'Which calendar holds their appointments?', why: 'Booking needs live availability; some practice systems need a custom connector.', options: [
      { label: 'Google Calendar or Calendly', boost: { 'appointment-booking': 1 }, reason: 'Calendar has a documented API' },
      { label: 'Practice-management software', reason: 'Practice software may need a custom connector' }, { label: 'Paper diary', boost: { 'appointment-booking': -2 }, reason: 'No digital calendar yet' }, unsure] },
  ],
  docs: [
    { id: 'paper', text: 'Which paperwork takes the most time?', why: 'Different paperwork leads to different automation.', options: [
      { label: 'Client intake forms', boost: { 'document-processing': 5 }, reason: 'Intake forms are re-typed by hand' }, { label: 'Invoices and receipts', boost: { 'document-processing': 4 }, reason: 'Invoices and receipts are re-typed' },
      { label: 'Approvals and sign-offs', boost: { approvals: 5 }, reason: 'Approvals get stuck in email' }, { label: 'Building reports', boost: { reporting: 5 }, reason: 'Reports are compiled by hand' }, unsure] },
    { id: 'volume', text: 'Roughly how many documents a month?', why: 'Low volumes rarely justify automation.', options: [
      { label: 'Under 50', boost: { 'document-processing': -3 }, reason: 'Low volume', volume: 40 }, { label: '50 – 300', boost: { 'document-processing': 1 }, volume: 200 }, { label: 'Over 300', boost: { 'document-processing': 2 }, reason: 'High document volume', volume: 500 }, unsure] },
    { id: 'dest', text: 'Where does the data need to end up?', why: 'Decides whether the integration is documented or custom.', options: [
      { label: 'Accounting software', reason: 'Data goes into accounting software' }, { label: 'A practice-management system', reason: 'Destination may need a custom connector' }, { label: 'A spreadsheet', reason: 'Data goes into a spreadsheet' }, unsure] },
  ],
  logistics: [
    { id: 'contact', text: 'What do customers contact them about most?', why: 'The most frequent contact reason is usually the best first project.', options: [
      { label: 'Delivery status', boost: { 'status-portal': 5 }, reason: 'Customers call for delivery status' }, { label: 'Price quotes', boost: { 'quote-builder': 5 }, reason: 'Customers ask for quotes' },
      { label: 'Claims and exceptions', boost: { 'support-tickets': 3, 'ops-interface': 2 }, reason: 'Claims and exceptions take time' }, unsure] },
    { id: 'api', text: 'Does their dispatch or tracking system have an API?', why: 'Without an API, a status portal needs a data export or custom work.', options: [
      { label: 'Yes', boost: { 'status-portal': 1, 'custom-api-mcp': 2 }, reason: 'Their system has an API' }, { label: 'No', boost: { 'status-portal': -2 }, reason: 'No API — needs exports or custom work' }, unsure] },
  ],
  distribution: [
    { id: 'who', text: 'Who asks the most repetitive questions?', why: 'Decides who the solution is built for.', options: [
      { label: 'Dealers and resellers', boost: { 'dealer-portal': 4 }, reason: 'Dealers ask repetitive questions' }, { label: 'End customers', boost: { 'customer-support': 2, 'product-advisory': 2 }, reason: 'End customers ask repetitive questions' },
      { label: 'Internal staff', boost: { 'erp-integration': 3, 'employee-knowledge': 2 }, reason: 'Staff spend time looking things up' }, unsure] },
    { id: 'topic', text: 'What do they ask about?', why: 'Stock questions need ERP data; technical questions need specification data.', options: [
      { label: 'Stock and prices', boost: { 'dealer-portal': 2, 'erp-integration': 1 }, reason: 'Questions are about stock and prices' }, { label: 'Order status', boost: { 'status-portal': 2 }, reason: 'Questions are about order status' },
      { label: 'Technical specifications', boost: { 'product-advisory': 3 }, reason: 'Questions are technical' }, unsure] },
    { id: 'data', text: 'Where do stock and price data live?', why: 'ERP connectors are custom work and change the effort.', options: [
      { label: 'An ERP system', boost: { 'erp-integration': 1 }, reason: 'Data lives in an ERP (custom connector)' }, { label: 'Spreadsheets', reason: 'Data lives in spreadsheets' }, unsure] },
  ],
  general: [
    { id: 'time', text: 'Where does their team lose the most time?', why: 'The most time-consuming repeated task is usually the best first project.', options: [
      { label: 'Answering customer questions', boost: { 'customer-support': 4 }, reason: 'Staff answer repeat customer questions' }, { label: 'Following up enquiries', boost: { 'lead-qualification': 4, 'lead-routing': 2 }, reason: 'Enquiries wait for follow-up' },
      { label: 'Re-typing data', boost: { 'document-processing': 4 }, reason: 'Data is re-typed by hand' }, { label: 'Finding internal information', boost: { 'employee-knowledge': 4 }, reason: 'Staff search for information' }, unsure] },
    { id: 'often', text: 'How often does it happen?', why: 'Occasional tasks rarely justify the investment.', options: [{ label: 'Every day', reason: 'Happens every day' }, { label: 'Every week' }, { label: 'Occasionally', reason: 'Happens only occasionally — low value' }, unsure] },
    { id: 'existing', text: 'Do they already have software for this?', why: 'If existing software works well, the honest answer may be “no sale”.', options: [{ label: 'No' }, { label: 'Yes, but it isn’t working well', reason: 'Current software isn’t working well' }, { label: 'Yes, and it works well', reason: 'Existing software works well' }, unsure] },
  ],
};

const corpusOf = (s: Store, c: Client, d?: DiscoveryDraft) => {
  const notes = s.activities.filter(a => a.clientId === c.id && a.kind !== 'system').map(a => a.body).join(' ');
  const docs = s.documents.filter(x => x.clientId === c.id && x.readable).map(x => x.text).join(' ');
  return `${c.industry} ${c.description} ${notes} ${docs} ${d?.context.notes ?? ''}`;
};
export const kindFor = (s: Store, c: Client, d?: DiscoveryDraft) => kindOf(corpusOf(s, c, d) + ' ' + (d?.profile.does.text ?? '') + ' ' + (d?.business ?? ''), c.industry);

/** The adaptive questions for this client: 2–4, filtered by earlier answers. */
const known = (q: Question, corpus: string) => q.id === 'catalogue' && /\b\d{2,}[,\d]*\s+products\b/i.test(corpus);
export const questionsFor = (s: Store, c: Client, d: DiscoveryDraft) => { const corpus = corpusOf(s, c, d) + ' ' + d.business; return bank[kindFor(s, c, d)].filter(q => !known(q, corpus) && (!q.when || q.when(d.answers))).slice(0, 4); };
/** Stable total for progress (conditional questions counted if they could still apply). */
export const questionTotal = (s: Store, c: Client, d: DiscoveryDraft) => { const corpus = corpusOf(s, c, d) + ' ' + d.business; return bank[kindFor(s, c, d)].filter(q => !known(q, corpus) && (!q.when || !Object.keys(d.answers).length || q.when(d.answers) || !d.answers[q.id.replace('catalogue', 'help')])).slice(0, 4).length; };

const SYSTEMS: [RegExp, string][] = [[/shopify/i, 'Shopify'], [/hubspot/i, 'HubSpot'], [/salesforce/i, 'Salesforce'], [/zendesk|freshdesk|gorgias/i, 'Helpdesk'], [/google (drive|workspace|calendar)|gmail|calendly/i, 'Google Workspace'],
  [/netsuite|sap|odoo|\berp\b/i, 'ERP'], [/quickbooks|xero/i, 'Accounting software'], [/practice system|practice software|practice-management/i, 'Practice system'], [/\bapi\b/i, 'Own system with an API'], [/pdf/i, 'PDF forms'], [/phone|calls?\b/i, 'Phone'], [/email/i, 'Email']];
const PROBLEM = /(ask|asking|calls?|re-?typ|manual|by hand|overwhelm|abandon|errors?|slow|wait|repeat|same questions|spend|hours|delay)/i;

/** Builds the business profile from what the agency already has. Each field says where it came from. */
export function buildProfile(s: Store, c: Client, ctx: DiscoveryDraft['context']) {
  const docs = ctx.useDocs ? s.documents.filter(d => d.clientId === c.id) : [];
  const notes = ctx.useNotes ? [s.activities.filter(a => a.clientId === c.id && a.kind !== 'system' && a.body.trim()).map(a => a.body).join('\n'), ctx.notes].filter(Boolean).join('\n') : ctx.notes;
  const input = { website: ctx.useSite ? c.website : '', description: c.description, notes, documents: docs };
  const { sources, unread } = gatherSources(c, input);
  const site = sources.find(x => x.label.startsWith('Website'));
  const corpus = sources.map(x => x.text).join(' ') + ' ' + c.industry;
  const kind = kindOf(corpus, c.industry);
  const first = (t: string) => t.split(/(?<=[.!?])\s+/)[0] ?? t;
  const F = (text: string, source: ProfileField['source']): ProfileField => ({ text, source });
  let problems = sources.flatMap(src => src.text.split(/(?<=[.!?])\s+|\n+/).filter(t => t.trim().length > 12 && PROBLEM.test(t)).map(t => ({ id: Math.random().toString(36).slice(2, 8), text: t.trim(), source: src.label, on: true }))).slice(0, 4);
  // The agency's own words always count, even without tell-tale problem words.
  const own = (ctx.notes || '').split(/(?<=[.!?])\s+|\n+/).map(t => t.trim()).filter(t => t.length > 12);
  if (!problems.length && own.length) problems = own.slice(0, 2).map(t => ({ id: Math.random().toString(36).slice(2, 8), text: t, source: 'Meeting notes', on: true }));
  const systems = SYSTEMS.filter(([re]) => re.test(corpus)).map(([, n]) => n);
  const result = discover(c, input, s.templateOverrides);
  return {
    profile: {
      does: site ? F(first(site.text), 'observed') : c.description ? F(first(c.description), 'agency') : F(`${c.industry || 'Business'} — details unknown`, 'inferred'),
      customers: /dealer/i.test(corpus) ? F('Dealers and trade buyers', 'agency') : /patient/i.test(corpus) ? F('Patients', 'agency') : F(customers[kind], 'inferred'),
      revenue: F(revenue[kind], 'inferred'),
      processes: problems[0] ? F(problems[0].text, problems[0].source.startsWith('Website') ? 'observed' : 'agency') : F('Not known yet', 'inferred'),
      systems,
      uncertainties: [...unread, ...(problems.length ? [] : ['No specific problem has been recorded yet.']), 'Monthly volumes are not confirmed.'],
    },
    business: [c.description, site?.text ?? ''].filter(Boolean).join(' '), businessSources: sources.map(x => x.label), systems, problems,
    unread, seed: result.status === 'ok' ? [result.recommended.template.id, ...result.alternatives.map(a => a.template.id)] : [],
  };
}

/* ---------- Recommendations ---------- */
export type Rec = { t: Template; score: number; label: string; reasons: string[]; uncertain: string[]; delivery: string; capability?: string };
export function recommend(s: Store, c: Client, d: DiscoveryDraft, org?: Organization): { recs: Rec[]; noFit?: string } {
  const qs = questionsFor(s, c, d); const corpus = corpusOf(s, c, d) + ' ' + d.profile.does.text + ' ' + d.problems.filter(p => p.on).map(p => p.text).join(' ') + ' ' + Object.entries(d.answers).filter(([k]) => k.endsWith('_other')).map(([, v]) => v).join(' ');
  const avail = templates.filter(t => s.templateOverrides[t.id] !== false);
  const score: Record<string, number> = {}; const why: Record<string, string[]> = {};
  for (const t of avail) {
    const hits = t.keywords.filter(k => new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(corpus));
    score[t.id] = Math.min(6, hits.length) + (d.candidates.includes(t.id) ? 2 : 0); why[t.id] = [];
  }
  for (const q of qs) {
    const o = q.options.find(x => x.label === d.answers[q.id]); if (!o || o.unsure) continue;
    for (const [id, b] of Object.entries(o.boost ?? {})) { if (score[id] === undefined) continue; score[id] += b; if (b > 0 && o.reason) why[id].push(o.reason); if (b < 0 && o.reason) why[id].push(`⚠ ${o.reason}`); }
  }
  const adequate = /works well|built-in AI|online booking software/i.test(Object.values(d.answers).join(' '));
  const ranked = avail.filter(t => score[t.id] >= 3 || (score[t.id] >= 2 && why[t.id].some(x => !x.startsWith('⚠')))).sort((a, b) => score[b.id] - score[a.id]).slice(0, 4);
  if (!ranked.length) return { recs: [], noFit: adequate ? 'Their existing software already covers the main need. Recommending a new solution now would risk the relationship.' : 'Nothing points to a repeated, costly task we can solve yet. Guessing would hurt your credibility.' };
  const top = ranked[0]; const hours = (t: Template) => t.features.reduce((n, f) => n + f.hours, 0);
  const open = qs.filter(q => !d.answers[q.id] || q.options.find(o => o.label === d.answers[q.id])?.unsure).map(q => q.text);
  const used = new Set<string>();
  const recs = ranked.map((t, i) => {
    let label = i === 0 ? 'Recommended' : hours(t) < hours(top) * 0.8 ? 'Smaller first step' : t.integrations.some(x => x.readiness === 'custom') || hours(t) > hours(top) * 1.25 ? 'More value, more integration' : t.delivery === 'one-click' && top.delivery !== 'one-click' ? 'Least technical' : 'Solves a different problem';
    if (used.has(label)) label = 'Solves a different problem'; used.add(label);
    const evidence = d.problems.filter(p => p.on && t.keywords.some(k => p.text.toLowerCase().includes(k))).map(p => p.text);
    const reasons = [...why[t.id].filter(x => !x.startsWith('⚠')), ...evidence].slice(0, 2);
    return { t, score: score[t.id], label, reasons: reasons.length ? reasons : [`Typical fit: ${t.whenToSell.charAt(0).toLowerCase()}${t.whenToSell.slice(1)}`], uncertain: [...why[t.id].filter(x => x.startsWith('⚠')).map(x => x.slice(2)), ...(open.length ? ['Some answers still to confirm with the client'] : []), 'Volumes and access not yet confirmed'].slice(0, 2),
      delivery: `${t.delivery === 'one-click' ? 'Ready-made' : t.delivery === 'configurable' ? 'Configurable template' : 'Custom build'} · ~${hours(t)} h${t.integrations.length ? ` · ${t.integrations.map(x => x.name.replace(/ \(.*\)/, '')).join(', ')}` : ''}`,
      capability: org && !org.hasDevelopers && t.delivery !== 'one-click' ? 'Needs developer help or implementation assistance' : undefined };
  });
  return { recs };
}

/** Opportunity blueprint: the single source for everything that follows. */
export function blueprint(s: Store, c: Client, d: DiscoveryDraft) {
  const t = templateById(d.chosen);
  const problem = Object.entries(d.answers).map(([qid, a]) => questionsFor(s, c, d).find(q => q.id === qid)?.options.find(o => o.label === a)?.reason).filter(Boolean)[0] ?? d.problems.find(p => p.on)?.text ?? t?.whenToSell ?? '';
  return t ? [
    { k: 'Business', v: d.profile.does.text }, { k: 'Problem', v: problem }, { k: 'Solution', v: t.name },
    { k: 'Experience', v: (t.walkthrough.steps[0].user ?? t.walkthrough.steps[0].reply).replace('{client}', c.name) }, { k: 'Benefit', v: outcomeFor(t, c) },
    { k: 'Delivery needs', v: [t.integrations.map(i => i.name).join(', ') || 'No integrations', ...t.clientInputs.slice(0, 1)].join(' · ') },
  ] : [];
}
export const volumeFromAnswers = (s: Store, c: Client, d: DiscoveryDraft) => questionsFor(s, c, d).map(q => q.options.find(o => o.label === d.answers[q.id])?.volume).find(v => v !== undefined);

/* ---------- Commercial evidence: verified sources only, with honest qualifiers ---------- */
const GARTNER: Omit<Evidence, 'id' | 'use'> = { claim: 'Only 14% of customer service issues are fully resolved in self-service, and 45% of customers who started in self-service said the company didn’t understand what they were trying to do (Gartner survey of 5,728 customers, 2024). Generic self-service often fails; a tightly scoped assistant connected to real data addresses that gap.', source: 'Gartner, Aug 2024', url: 'https://www.gartner.com/en/newsroom/press-releases/2024-08-19-gartner-survey-finds-only-14-percent-of-customer-service-issues-are-fully-resolved-in-self-service', stance: 'supports', client: 'Generic self-service often fails: only 14% of customer service issues are fully resolved in self-service (Gartner, 2024). This solution is scoped to your own information and hands everything else to a person.' };
const BAYMARD: Omit<Evidence, 'id' | 'use'> = { claim: 'Baymard Institute’s large-scale usability testing finds search is a primary way shoppers find products, and that many e-commerce sites fail to support common product-finding queries.', source: 'Baymard Institute — E-commerce search research', url: 'https://baymard.com/research/ecommerce-search', stance: 'supports', client: 'Shoppers rely on search and guidance to find the right product, and research by the Baymard Institute finds many online stores don’t support common product-finding questions.' };
const BOOKING: Omit<Evidence, 'id' | 'use'> = { claim: 'Surveys disagree on online booking: Kyruus reports most consumers want online self-scheduling, while a Phreesia survey found most patients still prefer the phone. Offer online booking alongside the phone, not instead of it.', source: 'Patient Engagement HIT / Becker’s', url: 'https://www.beckershospitalreview.com/innovation/why-patients-dont-use-online-scheduling', stance: 'mixed', client: 'Patients differ: many want to book online, many still prefer the phone. Online booking works alongside your phone line, not instead of it.' };
const WISMO: Omit<Evidence, 'id' | 'use'> = { claim: 'Widely quoted “where is my order” statistics can’t be traced to documented studies. Use the client’s own ticket counts to size the problem.', source: 'Ship24 analysis', url: 'https://www.ship24.com/blog/why-common-wismo-statistics-are-hard-to-verify', stance: 'caution', internal: true };
const library: Record<string, Omit<Evidence, 'id' | 'use'>[]> = {
  'shopify-shopping': [BAYMARD], 'product-advisory': [BAYMARD], configurator: [BAYMARD],
  'customer-support': [GARTNER], 'support-tickets': [GARTNER], 'account-portal': [GARTNER],
  'appointment-booking': [BOOKING, GARTNER], 'status-portal': [WISMO, GARTNER], 'shopify-order-ops': [WISMO],
};
export function evidenceFor(s: Store, c: Client, templateId: string | null, d?: DiscoveryDraft): Evidence[] {
  const client: Evidence[] = (d?.problems.filter(p => p.on) ?? []).slice(0, 2).map((p, i) => ({ id: `client-${i}`, claim: p.text, source: p.source.startsWith('Website') ? `${c.name} website (demo observation)` : `${c.name} — your notes`, url: '', stance: 'supports', use: true, client: `${p.text} (from our conversations)` }));
  const answers = d ? Object.entries(d.answers).filter(([k, a]) => !/Not sure|Something else/.test(a) && !k.endsWith('_other')).slice(0, 1).map(([qid, a], i) => ({ id: `answer-${i}`, claim: `${questionsFor(s, c, d).find(q => q.id === qid)?.text} — “${a}”`, source: 'Your discovery answers', url: '', stance: 'supports' as const, use: true, internal: true })) : [];
  const market = (library[templateId ?? ''] ?? []).map((e, i) => ({ ...e, id: `market-${i}`, use: true }));
  return [...client, ...answers, ...market];
}
