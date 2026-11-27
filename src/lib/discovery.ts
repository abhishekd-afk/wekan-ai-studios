import { templates } from './templates';
import { domain } from './format';
import type { Client, Document, Template } from './types';

/** Prototype "website reading": only these seeded demo sites have observations. Every other site is reported as unread. */
export const websiteObservations: Record<string, string[]> = {
  'bloomandco.example': ['Shopify storefront with 420 sofas, tables and storage products.', 'Product pages list dimensions and fabric options.', 'FAQ page answers delivery, returns and order-status questions.', 'No chat or product-finder on the site.'],
  'swiftline.example': ['Regional freight carrier serving retailers in 6 states.', 'Tracking page asks customers to call dispatch for delivery updates.', 'Careers page advertises dispatch coordinator roles.'],
  'harborhome.example': ['Shopify home goods store.', 'Live chat assistant on product pages.'],
  'lumendental.example': ['Two-location dental practice.', 'Booking is by phone only during office hours.', 'Services page lists cleanings, whitening and implants.'],
  'cedarandfinch.example': ['Accounting and advisory firm for small businesses.', 'Client intake uses a downloadable PDF form.'],
  'oakandember.example': ['Shopify store selling rugs, lighting and home décor — about 900 products.', 'Product pages show many size and material variants.', 'Contact page lists an email for product questions; no chat.', 'Shipping FAQ covers delivery times and returns.'],
  'fernwoodoutdoor.example': ['Shopify store with about 650 products across boots, apparel and camping gear.', 'Product pages list many size and fit variants.', 'Help page answers shipping and returns; no chat or product finder.'],
  'peakphysio.example': ['Physiotherapy practice with three clinics.', 'Booking page says “call us to book”.', 'Opening hours 8–6 on weekdays.'],
  'ledgerline.example': ['Bookkeeping services for small businesses.', 'Clients upload receipts and invoices as PDFs.'],
  'awl.com.do': ['AWL Consultores offers comprehensive legal solutions through a network of independent lawyers in the Dominican Republic and Colombia, with reach across Latin America.', 'It describes itself as a technology platform that delivers legal consulting at a fair price, efficiently and with quality.', 'The site lists 25 practice areas, including corporate, contracts, immigration, employment, intellectual property, data protection and privacy, real estate and tax.', 'Its five-step service process: tell us what you need, receive a service proposal with fees, a lawyer is selected once the proposal is approved, the deliverable is prepared, the final legal document is delivered.', 'The Request service button introduces an assistant called AWLi (“Hi, I’m AWLi — tell me your legal requirement”) that opens a service-request page.', 'The site is in Spanish and also links to SmartDocs, a separate legal-document product.'],
  'northwindsupply.example': ['Industrial supplies distributor with a dealer network.', 'Dealers request price lists by email.'],
};

/** Real public websites read for the demo (snapshot date shown). Text is translated from Spanish; nothing beyond the public site is assumed. */
export const siteSnapshots: Record<string, { date: string; journey: string[]; capabilities: { name: string; detail: string }[]; facts: string[] }> = {
  'awl.com.do': {
    date: '27 Nov 2026',
    journey: ['Tells AWL what they need', 'Receives a service proposal with fees', 'Approves; a lawyer is selected', 'AWL prepares the deliverable', 'Receives the final legal document'],
    capabilities: [{ name: 'AWLi', detail: 'Service-request assistant behind “Request service”' }, { name: 'Service catalogue', detail: '25 practice areas published' }, { name: 'SmartDocs', detail: 'Separate legal-document product' }],
    facts: ['Network of independent lawyers', 'Dominican Republic and Colombia, reach across Latin America', 'Website in Spanish', 'Contact: contratacion@awl.com.do · 9:00–17:00'],
  },
};
export type Source = { label: string; text: string };
export type Candidate = {
  template: Template; score: number; confidence: 'Strong' | 'Moderate' | 'Early';
  problem: string; solution: string; fit: string[]; outcome: string; unconfirmed: string[];
};
export type DiscoveryResult =
  | { status: 'insufficient'; ask: string[]; unread: string[] }
  | { status: 'no-fit'; reason: string; unread: string[]; sources: Source[] }
  | { status: 'ok'; recommended: Candidate; alternatives: Candidate[]; facts: { text: string; source: string }[]; assumptions: string[]; unread: string[]; sources: Source[] };

export type DiscoveryInput = { website: string; description: string; notes: string; documents: Document[] };

const EXISTING = /(already (use|have)|currently use|we use|existing (chat|tool|system)|gorgias|intercom|tidio|zendesk ai|built-in ai)/i;

export function gatherSources(client: Client, input: DiscoveryInput) {
  const sources: Source[] = [];
  const unread: string[] = [];
  const site = domain(input.website || client.website);
  if (site) {
    const obs = websiteObservations[site];
    if (obs) sources.push({ label: siteSnapshots[site] ? `Website (${site}) — public site, read ${siteSnapshots[site].date}` : `Website (${site}) — demo observations`, text: obs.join(' ') });
    else unread.push(`${site} could not be read in this prototype. Describe what the business sells and how customers reach it.`);
  }
  if (input.description.trim()) sources.push({ label: 'Business description', text: input.description.trim() });
  if (client.description.trim() && client.description.trim() !== input.description.trim()) sources.push({ label: 'Client record', text: client.description.trim() });
  if (input.notes.trim()) sources.push({ label: 'Meeting notes', text: input.notes.trim() });
  for (const d of input.documents) {
    if (d.readable && d.text.trim()) sources.push({ label: `Document: ${d.name}`, text: d.text });
    else unread.push(`${d.name} couldn't be read (only text files are supported). Paste the relevant part instead.`);
  }
  return { sources, unread };
}

const words = (s: string) => s.toLowerCase();

function scoreTemplate(t: Template, corpus: string) {
  let score = 0; const hits: string[] = [];
  for (const k of t.keywords) {
    const re = new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
    if (re.test(corpus)) { score += k.includes(' ') ? 2 : 1; hits.push(k); }
  }
  return { score, hits };
}

function evidence(sources: Source[], hits: string[]) {
  const out: { text: string; source: string }[] = [];
  for (const s of sources) {
    for (const sentence of s.text.split(/(?<=[.!?])\s+|\n+/)) {
      const lower = words(sentence);
      if (sentence.trim().length > 8 && hits.some(h => lower.includes(h))) out.push({ text: sentence.trim(), source: s.label });
    }
  }
  return out.slice(0, 4);
}

function candidate(t: Template, score: number, hits: string[], client: Client, ev: { text: string; source: string }[], existing: boolean): Candidate {
  const confidence = score >= 6 ? 'Strong' : score >= 3 ? 'Moderate' : 'Early';
  const fit = ev.length ? ev.slice(0, 2).map(e => `“${e.text}” — ${e.source}`) : [`Mentions of ${hits.slice(0, 3).join(', ')}`];
  const unconfirmed = [
    `Volume: how often this happens at ${client.name} each month.`,
    `Access: ${t.integrations[0]?.authorization ?? 'what systems the solution needs'}.`,
  ];
  if (existing) unconfirmed.unshift('Whether their current tool already solves this adequately.');
  return {
    template: t, score, confidence, fit,
    problem: t.whenToSell,
    solution: t.pitch,
    outcome: outcomeLine(t),
    unconfirmed,
  };
}

const outcomeLine = (t: Template) => ({
  conversion: 'More shoppers find the right product and complete a purchase.',
  leads: 'More enquiries qualified and followed up quickly.',
  support: 'Fewer repeat questions reach staff; customers get answers immediately.',
  processing: 'Less manual re-typing and fewer processing errors.',
  time: 'Staff spend less time searching and compiling information.',
  access: 'Customers reach the product from the AI assistants they already use.',
})[t.valueModel];

export function discover(client: Client, input: DiscoveryInput, disabled: Record<string, boolean> = {}): DiscoveryResult {
  const { sources, unread } = gatherSources(client, input);
  const corpus = sources.map(s => s.text).join('\n') + ' ' + client.industry;
  const wordCount = sources.reduce((n, s) => n + s.text.split(/\s+/).length, 0);
  if (wordCount < 8) {
    return { status: 'insufficient', unread, ask: [
      'What does the client sell, and to whom?',
      'Where do their staff or customers lose the most time today?',
      'Which systems do they use (e.g. Shopify, HubSpot, a booking tool)?',
    ] };
  }
  const existing = EXISTING.test(corpus);
  const ranked = templates.filter(t => disabled[t.id] !== false)
    .map(t => ({ t, ...scoreTemplate(t, corpus) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!ranked.length || ranked[0].score < 2) {
    return { status: 'no-fit', unread, sources, reason: 'Nothing in the information suggests a repeated, costly task that one of the solution templates addresses. Recommending something now would be guesswork.' };
  }
  const top = ranked.slice(0, 3).filter((x, i) => i === 0 || x.score >= Math.max(2, ranked[0].score * 0.35));
  const cands = top.map(x => candidate(x.t, x.score, x.hits, client, evidence(sources, x.hits), existing));
  const facts = evidence(sources, top.flatMap(x => x.hits));
  const assumptions = [
    'Volumes and time savings are estimates until the client confirms them.',
    'The client is able to authorize access to the systems involved.',
    existing ? 'Their existing tool leaves a gap worth paying to close.' : 'No existing tool already covers this well.',
  ];
  return { status: 'ok', recommended: cands[0], alternatives: cands.slice(1), facts, assumptions, unread, sources };
}

/** At most three consequential questions for the chosen opportunity. */
export function validationQuestions(t: Template, client: Client) {
  return [
    { id: 'demand', q: `Does ${client.name} experience this regularly? ${t.whenToSell}` },
    { id: 'existing', q: `Do their current tools already handle it well? (${t.whenNotTo})` },
    { id: 'access', q: `Can they grant access? ${t.integrations[0]?.authorization ?? 'Access to the relevant systems'}.` },
  ];
}

/** Known requirement → matched templates (or none → custom). */
export function matchRequirement(text: string, disabled: Record<string, boolean> = {}) {
  return templates.filter(t => disabled[t.id] !== false)
    .map(t => ({ t, ...scoreTemplate(t, text) }))
    .filter(x => x.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
