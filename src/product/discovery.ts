import { templates, type Template } from './catalogue';

export type Product = { title: string; price: string; image?: string; url?: string; available?: boolean; detail?: string };
export type Tech = { name: string; kind: 'platform' | 'booking' | 'chat' | 'crm' | 'email'; evidence: string };
export type SiteRead = {
  status: 'read' | 'failed' | 'fictional' | 'unavailable';
  url?: string; title?: string; description?: string; siteName?: string; headings?: string[]; links?: string[]; excerpt?: string;
  tech?: Tech[]; products?: Product[]; productSource?: string; error?: string; at: string;
  /** Set when the page text was prepared for the demo instead of read live. Shown wherever the read is cited. */
  prepared?: string;
  /** Pages a prepared summary was written from, shown with its findings. */
  sources?: { label: string; url: string }[];
  /** Findings written from those pages for a prepared summary. */
  findings?: SiteFinding[];
};
export type FindingIcon = 'business' | 'service' | 'quote' | 'catalogue' | 'booking' | 'team' | 'note';
/** One thing learned about the client. `title` is the short bold line; `text` the supporting sentence. */
export type SiteFinding = { title?: string; text: string; source: string; url?: string; icon: FindingIcon };
export type Evidence = { templateId: string; label: string; quote: string; source: 'site' | 'told' | 'note' | 'answer' | 'file'; weight: number };
export type Kind = 'insurance' | 'supplier' | 'furnishing' | 'beauty' | 'health' | 'home' | 'professional' | 'retail' | 'organization' | 'general';

export type ClientFacts = { name: string; website: string; site?: SiteRead; told: string[]; note: string; files?: { name: string; text?: string }[]; extra?: Evidence[] };

type Signal = { template: string; label: string; pattern: RegExp; weight: number };

const signals: Signal[] = [
  { template: 'leads', label: 'Takes bookings or appointments', pattern: /\b(book (now|online|an? appointment|a (call|consultation|visit|table))|appointments?|reservations?|schedule (a|your) (call|visit|consultation))\b/i, weight: 3 },
  { template: 'leads', label: 'Asks visitors to enquire or request a quote', pattern: /\b(get a (free )?quote|request a (quote|call ?back|demo|consultation)|free consultation|enquire now|make an enquiry|contact (us|our team) (today|now)|talk to (sales|an expert))\b/i, weight: 3 },
  { template: 'leads', label: 'Mentions inbound leads or missed enquiries', pattern: /\b(inbound (leads?|enquir\w+|inquir\w+)|missed (calls?|enquir\w+|leads?)|lead qualification|qualif\w+ leads?)\b/i, weight: 3 },
  { template: 'shopify', label: 'Runs an online store', pattern: /\b(add to (cart|bag|basket)|shop (now|all|the collection)|free shipping|checkout)\b/i, weight: 1 },
  { template: 'shopify', label: 'Mentions Shopify', pattern: /\bshopify\b|\.myshopify\.com/i, weight: 4 },
  { template: 'reactivation', label: 'Has past customers, members or a mailing list', pattern: /\b(past customers?|previous customers?|returning customers?|loyalty|rewards? (club|program)|members?hip|newsletter|subscribe)\b/i, weight: 2 },
  { template: 'reactivation', label: 'Mentions dormant or stale leads', pattern: /\b(stale|dormant|inactive|old|cold) (leads?|customers?|contacts?|database|list)\b|\breactivat\w+|\bwin[- ]?back\b/i, weight: 3 },
  { template: 'onboarding', label: 'Onboards new customers, staff or vendors', pattern: /\b(onboard\w*|new (client|patient|customer|starter|hire|vendor|supplier) (forms?|onboarding|packs?)|apply now|application form|enrol\w*|enroll\w*|registration|client portal|upload (your )?documents?|kyc)\b/i, weight: 3 },
  { template: 'knowledge', label: 'Has a sizable team or several offices', pattern: /\b(\d{3,}\+? (employees|staff|people|team members|colleagues)|offices (in|across)|our (people|teams?) across|careers|join our team|we'?re hiring)\b/i, weight: 2 },
  { template: 'knowledge', label: 'Relies on internal knowledge or policies', pattern: /\b(knowledge base|internal (knowledge|wiki|documentation)|intranet|staff handbook|policies and procedures|help (center|centre)|documentation)\b/i, weight: 2 },
  { template: 'knowledge', label: 'Runs a large product catalogue with inventory', pattern: /\b(product catalog(ue)?s?|product range|inventory|stock levels?|distribution (centers?|centres?|network)|product (data|specifications|spec sheets))\b/i, weight: 3 },
  { template: 'leads', label: 'Offers consultations and helps people buy cover', pattern: /\b(free (health )?consultations?|buy policy|talk to an? (advisor|expert)|insurance advisors?)\b/i, weight: 3 },
  { template: 'knowledge', label: 'Sells many plans, each with its own policy terms', pattern: /\b(insurance (plans?|polic(y|ies))|featured plans|view all plans|coverage options|policy (wordings?|servicing))\b/i, weight: 4 },
  { template: 'requests', label: 'Prepares price estimates and quotes for business orders', pattern: /\b(price estimates?|large orders?|bulk orders?|business quot(es?|ations?)|request a quotation)\b/i, weight: 4 },
  { template: 'requests', label: 'Prices through quotes, contracts or price lists', pattern: /\b(contract pricing|price (books?|lists?)|quot(es|ations?) for (customers|accounts|health systems)|volume pricing|tiered pricing|bulk pricing)\b/i, weight: 3 },
  { template: 'briefing', label: 'Runs several locations or reports on performance', pattern: /\b(\d+ (locations|stores|branches|sites|clinics)|multi[- ]location|franchis\w+|kpis?|weekly reports?|management reports?|dashboards?|reporting)\b/i, weight: 2 },
  { template: 'requests', label: 'Handles internal requests and approvals', pattern: /\b(approvals?|purchase (orders?|requests?)|procurement|access requests?|service desk|it requests?|leave requests?|expense (claims?|approvals?)|facilities requests?)\b/i, weight: 2 },
  { template: 'requests', label: 'Operates logistics, field or facilities teams', pattern: /\b(logistics|warehous\w+|fleet|field (teams?|service)|facilities management|depots?)\b/i, weight: 1 },
];

export const needs = [
  { id: 'bookings', template: 'leads', label: 'Takes bookings or enquiries' },
  { id: 'store', template: 'shopify', label: 'Sells on Shopify' },
  { id: 'past', template: 'reactivation', label: 'Has lots of past customers or old leads' },
  { id: 'onboard', template: 'onboarding', label: 'Onboards customers, staff or vendors' },
  { id: 'team', template: 'knowledge', label: 'Has 100+ staff and internal documents' },
  { id: 'reports', template: 'briefing', label: 'Leaders want regular performance reports' },
  { id: 'approvals', template: 'requests', label: 'Processes internal requests and approvals' },
] as const;

const bookingTech = /calendly|acuity|fresha|vagaro|booksy|setmore|simplybook|square appointments|mindbody|zocdoc|opentable|resy|cal\.com|hubspot meetings/i;

const quoteMax = 140;
const sep = ' · ';

/** Pieces of `s` split after the boundary pattern, with their offsets. */
function pieces(s: string, boundary: RegExp) {
  const out: { at: number; text: string }[] = [];
  let at = 0;
  for (const m of s.matchAll(boundary)) { const end = (m.index ?? 0) + m[0].length; out.push({ at, text: s.slice(at, end) }); at = end; }
  out.push({ at, text: s.slice(at) });
  return out.filter(p => p.text.trim());
}

/**
 * The evidence around a match: the whole sentence it sits in, taken from the one page segment that contains it (a heading,
 * a link or a sentence of copy), never a run of navigation labels. A long sentence is cut at clause boundaries, and only a
 * single overlong clause is cut at word boundaries. Every cut is marked with an ellipsis.
 */
function quoteAround(text: string, match: RegExpExecArray) {
  const at = match.index, end = at + match[0].length;
  const before = text.lastIndexOf(sep, at);
  const s0 = before < 0 ? 0 : before + sep.length;
  const after = text.indexOf(sep, end);
  const seg = text.slice(s0, after < 0 ? text.length : after);
  const m0 = at - s0, m1 = end - s0;
  const sentence = pieces(seg, /[.!?]+(?=\s|$)/g).find(p => m0 < p.at + p.text.length) ?? { at: 0, text: seg };
  const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();
  if (tidy(sentence.text).length <= quoteMax) return tidy(sentence.text);
  const clauses = pieces(sentence.text, /[,;:–—](?=\s)/g);
  const local0 = m0 - sentence.at, local1 = m1 - sentence.at;
  let lo = clauses.findIndex(c => local0 < c.at + c.text.length);
  let hi = clauses.findIndex(c => local1 <= c.at + c.text.length);
  if (lo < 0) lo = 0; if (hi < lo) hi = lo;
  const span = (a: number, b: number) => tidy(clauses.slice(a, b + 1).map(c => c.text).join(''));
  if (span(lo, hi).length > quoteMax) {
    const s = sentence.text, from = Math.max(0, local0 - 50), to = Math.min(s.length, local1 + 50);
    let raw = s.slice(from, to);
    if (from > 0) raw = raw.replace(/^\S*\s+/, '');
    if (to < s.length) raw = raw.replace(/\s+\S*$/, '');
    return (from > 0 ? '…' : '') + tidy(raw).replace(/[,;:–—]$/, '') + (to < s.length ? '…' : '');
  }
  while (true) {
    if (hi + 1 < clauses.length && span(lo, hi + 1).length <= quoteMax) hi++;
    else if (lo > 0 && span(lo - 1, hi).length <= quoteMax) lo--;
    else break;
  }
  return (lo > 0 ? '…' : '') + span(lo, hi).replace(/[,;:–—]$/, '') + (hi < clauses.length - 1 ? '…' : '');
}

const negated = /\b(no|not|never|don'?t|doesn'?t|do not|does not|without|already (have|handled))\b/i;

export function siteText(site?: SiteRead) {
  if (!site || (site.status !== 'read' && site.status !== 'fictional')) return '';
  return [site.title, site.description, ...(site.headings ?? []), ...(site.links ?? []), site.excerpt].filter(Boolean).join(' · ');
}

export function evidenceFor(facts: ClientFacts): Evidence[] {
  const found: Evidence[] = [];
  const text = siteText(facts.site);
  for (const s of signals) {
    const match = s.pattern.exec(text);
    if (match) found.push({ templateId: s.template, label: s.label, quote: quoteAround(text, match), source: 'site', weight: s.weight });
  }
  for (const tech of facts.site?.tech ?? []) {
    if (tech.name === 'Shopify') found.push({ templateId: 'shopify', label: 'Store runs on Shopify', quote: tech.evidence, source: 'site', weight: 6 });
    if (tech.kind === 'booking' || bookingTech.test(tech.name)) found.push({ templateId: 'leads', label: 'Uses an online booking tool', quote: tech.evidence, source: 'site', weight: 3 });
    if (tech.kind === 'email') found.push({ templateId: 'reactivation', label: 'Collects emails for marketing', quote: tech.evidence, source: 'site', weight: 2 });
    if (tech.kind === 'crm') found.push({ templateId: 'leads', label: 'Captures leads into a CRM', quote: tech.evidence, source: 'site', weight: 2 });
  }
  if (facts.website.trim().toLowerCase().endsWith('.myshopify.com')) {
    found.push({ templateId: 'shopify', label: 'Store runs on Shopify', quote: 'Website address ends in myshopify.com', source: 'site', weight: 6 });
  }
  for (const id of facts.told) {
    const need = needs.find(n => n.id === id);
    if (need) found.push({ templateId: need.template, label: need.label, quote: 'You told us', source: 'told', weight: 5 });
  }
  found.push(...textEvidence(facts.note, 'note'));
  for (const f of facts.files ?? []) if (f.text) found.push(...textEvidence(f.text, 'file').map(e => ({ ...e, quote: e.quote + ' · ' + f.name })));
  found.push(...(facts.extra ?? []));
  return found;
}

/** Signals in text the agency wrote or uploaded. Negated clauses are ignored. */
export function textEvidence(text: string, source: 'note' | 'answer' | 'file'): Evidence[] {
  const clauses = text.split(/[.?!;\n]+/).filter(c => c.trim() && !negated.test(c));
  const clean = clauses.join('. ');
  const out: Evidence[] = [];
  for (const s of signals) {
    const match = s.pattern.exec(clean);
    if (match) out.push({ templateId: s.template, label: s.label, quote: '“' + quoteAround(clean, match) + '”', source, weight: s.weight + 2 });
  }
  return out;
}

export type Match = { template: Template; score: number; reasons: Evidence[]; confidence: 'strong' | 'possible' };

/** Every template with its score, strongest first. Negative evidence lowers a score but is never shown as a reason. */
export function rank(facts: ClientFacts): Match[] {
  const evidence = evidenceFor(facts);
  const shopifyConfirmed = evidence.some(e => e.templateId === 'shopify' && e.weight >= 4);
  return templates.map(template => {
    const mine = evidence.filter(e => e.templateId === template.id)
      .filter((e, i, all) => all.findIndex(x => x.label === e.label && x.source === e.source) === i);
    let score = mine.reduce((sum, e) => sum + e.weight, 0);
    if (template.id === 'shopify' && !shopifyConfirmed) score = Math.min(score, 1);
    return { template, score, reasons: mine.filter(e => e.weight > 0), confidence: score >= 5 ? 'strong' as const : 'possible' as const };
  }).sort((a, b) => b.score - a.score || templates.indexOf(a.template) - templates.indexOf(b.template));
}

export const discover = (facts: ClientFacts): Match[] => rank(facts).filter(m => m.score >= 3);

const kinds: [Kind, RegExp][] = [
  ['insurance', /\b(health insurance|insurance (polic(y|ies)|plans?|company|provider)|insurers?|policyholders?)\b/i],
  ['supplier', /\b(medical[- ]surgical|medical (supplies|products)|wholesale|distributors?|manufactur\w+ and distribut\w+|supply chain solutions)\b/i],
  ['furnishing', /\b(furniture|furnishings?|interior design|space planning)\b/i],
  ['beauty', /\b(salon|hair|barber|beauty|spa|nails?|lash|brow|stylist|massage)\b/i],
  ['health', /\b(dental|dentist|clinic|physio\w*|chiropract\w*|medical|health|therapy|patients?|vet(erinary)?|optometr\w+)\b/i],
  ['home', /\b(plumb\w+|electric\w+|roof\w*|hvac|landscap\w+|cleaning|renovat\w+|builder|repairs?|install\w*)\b/i],
  ['retail', /\b(shop|store|products?|collection|apparel|outdoor|gear|cart)\b/i],
  ['organization', /\b(\d{3,} (employees|staff|people)|logistics|enterprise|offices|headquarters|group)\b/i],
  ['professional', /\b(law|legal|accounting|accountants?|architect\w*|consult\w*|agency|studio|advisors?|firm|software|b2b|recruit\w*|staffing)\b/i],
];

export function kindOf(facts: ClientFacts): Kind {
  const text = [facts.name, siteText(facts.site), facts.note].join(' ');
  return kinds.find(([, pattern]) => pattern.test(text))?.[0] ?? 'general';
}

export const kindLabel: Record<Kind, string> = {
  insurance: 'Insurance provider',
  supplier: 'Supplier or distributor', furnishing: 'Furniture and furnishings retailer', beauty: 'Salon or beauty business', health: 'Health practice', home: 'Home services', professional: 'Professional services',
  retail: 'Retail or e-commerce', organization: 'Mid-sized organization', general: 'Business',
};

export function hostOf(raw: string) {
  try {
    const url = new URL(raw.includes('://') ? raw.trim() : 'https://' + raw.trim());
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return '';
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ? host : '';
  } catch { return ''; }
}

export const isFictionalHost = (host: string) => /\.(example|test|invalid)$/.test(host);

/** Fictional example businesses with clearly fictional page content. */
export const fictionalSites: Record<string, Omit<SiteRead, 'status' | 'at'> & { name: string }> = {
  'mapleandmain.example': {
    name: 'Maple & Main Salon', title: 'Maple & Main Salon — Haircuts, colour and styling',
    description: 'A neighbourhood hair salon with five stylists. Book an appointment online or call the front desk.',
    headings: ['Cuts, colour and blow-drys', 'Meet our stylists', 'Book an appointment'],
    excerpt: 'Walk-ins welcome when chairs are free. Calls go to voicemail while stylists are with clients. Join our loyalty club for 10% off your fifth visit.',
  },
  'fernwood.example': {
    name: 'Fernwood Outdoor', title: 'Fernwood Outdoor — Packs and gear for day hikes',
    description: 'Lightweight packs, bottles and layers for day hikes. Free shipping over $75.',
    headings: ['Shop packs', 'Shop the collection', 'Free shipping over $75'],
    excerpt: 'Add to cart and check out in seconds. Not sure which pack fits? Compare capacity, weight and pockets.',
    tech: [{ name: 'Shopify', kind: 'platform', evidence: 'Fictional storefront marked as a Shopify store' }],
    products: [
      { title: 'Trail 16 Daypack', price: '$69.00', available: true, detail: '16 L · 540 g · hip belt' },
      { title: 'Ridge 22 Daypack', price: '$95.00', available: true, detail: '22 L · 780 g · rain cover' },
      { title: 'Summit 30 Pack', price: '$139.00', available: false, detail: '30 L · 1.1 kg · frame sheet' },
      { title: 'Insulated Bottle 750 ml', price: '$32.00', available: true, detail: 'Keeps cold 24 h' },
    ],
    productSource: 'Fictional sample catalogue',
  },
  'harbor.example': {
    name: 'Harbor Works', title: 'Harbor Works — Regional logistics and warehousing',
    description: 'Warehousing, fleet and last-mile logistics with 240 employees across four depots.',
    headings: ['Warehousing', 'Fleet services', 'Careers'],
    excerpt: 'Our people across four depots handle purchase orders, access requests and safety approvals every day. Join our team.',
  },
  'fieldnote.example': {
    name: 'Fieldnote Studio', title: 'Fieldnote Studio — Residential architecture',
    description: 'Architects for homes and extensions. Request a consultation to discuss your project.',
    headings: ['Projects', 'Our process', 'Request a consultation'],
    excerpt: 'Most enquiries arrive through the website form. We reply within two working days.',
  },
  'lark.example': {
    name: 'Lark & Co.', title: 'Lark & Co. — Contract staffing',
    description: 'We place contract staff with logistics and hospitality employers.',
    headings: ['For employers', 'For contractors', 'Apply now'],
    excerpt: 'New contractors complete onboarding: right-to-work documents, bank details and a signed agreement before their first shift.',
  },
  'juniperdental.example': {
    name: 'Juniper Dental', title: 'Juniper Dental — Family dentistry',
    description: 'Check-ups, hygiene and cosmetic dentistry. New patients welcome — book online.',
    headings: ['New patients', 'Book an appointment', 'Treatments'],
    excerpt: 'Our front desk answers calls 8am–5pm. Download new patient forms before your visit.',
  },
  'northwind.example': {
    name: 'Northwind Supply', title: 'Northwind Supply — Wholesale food service supplies',
    description: 'Supplying restaurants across 6 locations with next-day delivery.',
    headings: ['Wholesale catalogue', 'Locations', 'Weekly reports for account holders'],
    excerpt: 'Owners review weekly reports from our ordering, inventory and accounting systems.',
  },
};

export const examples = [
  { host: 'mapleandmain.example', label: 'Maple & Main Salon', hint: 'Hair salon' },
  { host: 'fernwood.example', label: 'Fernwood Outdoor', hint: 'Shopify store' },
  { host: 'harbor.example', label: 'Harbor Works', hint: '240-person logistics firm' },
];

export function fictionalRead(host: string): SiteRead | undefined {
  const site = fictionalSites[host];
  if (!site) return undefined;
  const { name: _name, ...rest } = site;
  return { ...rest, status: 'fictional', url: 'https://' + host + '/', at: new Date().toISOString() };
}

/**
 * Synthetic page text for the illustrative Fill demo data scenario. It describes a real company's kind of business in general terms
 * and is never presented as a live read; typing the same website by hand reads the real homepage instead.
 */
const preparedSites: Record<string, Omit<SiteRead, 'status' | 'at' | 'prepared'>> = {
  'medline.com': {
    siteName: 'Medline', title: 'Medline — Medical-surgical products and supply chain solutions',
    description: 'Medical supplies, clinical programs and supply chain solutions for hospitals, health systems, physician offices and post-acute care.',
    headings: ['Shop medical-surgical products', 'Supply chain solutions', 'Contract pricing for health systems', 'Product catalogue and spec sheets', 'Careers'],
    excerpt: 'Browse the product catalogue by category, check stock levels and download product specifications. Account teams build quotes for health systems from their contract price lists. Purchase orders and approvals are managed through each customer account.',
    findings: [
      { icon: 'business', title: 'What Medline does', text: 'Medical supplies, clinical programs and supply chain solutions for hospitals, health systems, physician offices and post-acute care.', source: 'Illustrative summary' },
      { icon: 'catalogue', title: 'A large catalogue with stock to check', text: 'Customers browse products by category, check stock levels and download product specifications.', source: 'Illustrative summary' },
      { icon: 'quote', title: 'Prices come from contracts', text: 'Account teams build quotes for health systems from their contract price lists.', source: 'Illustrative summary' },
      { icon: 'team', title: 'Orders go through approvals', text: 'Purchase orders and approvals are managed through each customer account.', source: 'Illustrative summary' },
    ],
  },
};

/**
 * Star Health, the Fill demo data client: a summary of the public homepage at starhealth.in, read on 6 December 2026 and
 * written for this demo. It states only what the page says. Nothing here implies Star Health asked for, confirmed or
 * connected anything; the opportunities built on it are hypothetical.
 */
const starUrl = 'https://www.starhealth.in/';
const publicSites: Record<string, Omit<SiteRead, 'status' | 'at' | 'prepared'>> = {
  'starhealth.in': {
    siteName: 'Star Health', url: starUrl, title: 'Star Health Insurance - Buy Medical, Accident and Travel Insurance Policies',
    description: 'Star Health Insurance offers flexible insurance policies for securing you and your loved ones, with cashless hospitalisation in 16000+ network hospitals across India, 24/7 customer services and wellness benefits.',
    headings: ['Hospitalisation Made Simpler', 'In-house Claims', '24x7 Support', 'Cashless Claims', '16,000+ Network hospitals to choose from', 'Featured plans', 'Insurance by profile', 'Coverage options'],
    links: ['Health Insurance Plans for Family', 'Health Insurance for Parents', 'Health Insurance for Senior Citizens', 'Health Insurance for Women', 'Health Insurance for NRI', '5 Lakh Health Insurance', '1 Crore Health Insurance', 'View all plans', 'Buy Policy', 'Renew Policy', 'Request a Callback', 'Locate Our Branch'],
    excerpt: 'Health insurance plans by profile: family, parents, senior citizens, women, maternity, newborn, group, NRI and individual, with coverage options from 5 lakh to 2 crore. Travel and accident insurance. Policy support: Buy Policy and Renew Policy helplines, Request a Callback, Locate Our Branch. Arogya Seva Kendra: free health consultation. Instant policy access with the STAR Health App.',
    sources: [{ label: 'Star Health homepage', url: starUrl }],
    findings: [
      { icon: 'catalogue', title: 'Health cover for every life stage', text: 'Plans for families, parents, senior citizens, women and NRIs, with cover from ₹5 lakh to ₹2 crore.', source: 'Star Health homepage', url: starUrl },
      { icon: 'booking', title: 'Buying starts with a conversation', text: 'Visitors can request a callback, and separate helplines handle buying and renewing a policy.', source: 'Star Health homepage', url: starUrl },
      { icon: 'service', title: 'Cashless care across India', text: 'Cashless hospitalisation at 16,000+ network hospitals, with in-house claims and 24x7 support.', source: 'Star Health homepage', url: starUrl },
      { icon: 'service', title: 'Free health consultations', text: 'Arogya Seva Kendra offers free health consultations.', source: 'Star Health homepage', url: starUrl },
      { icon: 'business', title: 'Travel and accident cover too', text: 'Alongside health plans, the site sells travel and personal accident insurance.', source: 'Star Health homepage', url: starUrl },
      { icon: 'team', title: 'Policies in an app', text: 'Customers can access their policies in the STAR Health app.', source: 'Star Health homepage', url: starUrl },
    ],
  },
};

export function preparedRead(host: string): SiteRead | undefined {
  const pub = publicSites[host];
  if (pub) return { ...pub, status: 'read', url: pub.url ?? 'https://www.' + host + '/', at: new Date().toISOString(), prepared: 'Summary of ' + host + '’s public homepage, prepared for this demo on 6 Dec 2026' };
  const site = preparedSites[host];
  return site && { ...site, status: 'fictional', url: 'https://' + host + '/', at: new Date().toISOString(), prepared: 'Illustrative page summary prepared for this demo, not a live read of ' + host };
}

export async function readSite(website: string, signal?: AbortSignal, sample = false): Promise<SiteRead> {
  const host = hostOf(website);
  const at = new Date().toISOString();
  if (!host) return { status: 'failed', error: 'That doesn’t look like a website address.', at };
  const prepared = sample ? preparedRead(host) : undefined;
  if (prepared) return prepared;
  const fictional = fictionalRead(host);
  if (fictional) return fictional;
  if (isFictionalHost(host)) return { status: 'unavailable', error: 'This is a placeholder address, so there is no page to read.', at };
  try {
    const response = await fetch('/api/site?url=' + encodeURIComponent(host), { signal });
    if (response.status === 404) return { status: 'unavailable', error: 'Website reading isn’t available in this environment.', at };
    const body = await response.json() as SiteRead;
    return { ...body, at };
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    return { status: 'failed', error: navigator.onLine === false ? 'You appear to be offline.' : 'The website could not be reached.', at };
  }
}

export const sourceLabel = (e: Evidence, site?: SiteRead) =>
  e.source === 'told' ? 'You told us' : e.source === 'answer' ? 'Your answer' : e.source === 'note' ? 'From your note' : e.source === 'file' ? 'From your file'
  : siteSource(site);

/** Where a site read came from, in plain words. */
export const siteSource = (site?: SiteRead) => site?.prepared ? (site.status === 'read' ? 'Public pages, summarized for this demo' : 'Illustrative sample, prepared for this demo') : site?.status === 'fictional' ? 'Fictional example site' : 'Read from their homepage';

export const isObserved = (e: Evidence) => e.source === 'site';

/** What the homepage read says about the business: its own description first, then the strongest signals. */
export function siteFindings(facts: ClientFacts): string[] {
  const s = facts.site;
  if (!s || (s.status !== 'read' && s.status !== 'fictional')) return [];
  const about = s.description?.split(/(?<=\.)\s/)[0]?.trim() || s.title?.split(/\s[—–|-]\s/)[1]?.trim();
  const signals = new Map<string, number>();
  for (const m of rank(facts)) for (const r of m.reasons) if (r.source === 'site') signals.set(r.label, Math.max(r.weight, signals.get(r.label) ?? 0));
  return [...(about ? [about] : []), ...[...signals].sort((a, b) => b[1] - a[1]).map(([label]) => label)];
}

/** The client's name from what the read found: the site name, then the title segment that matches the domain, then the domain itself. */
export function inferName(site: SiteRead | undefined, website: string) {
  const host = hostOf(website);
  const labels = host.split('.');
  const suffix = labels.length > 2 && /^[a-z]{2}$/.test(labels.at(-1)!) && /^(co|com|org|net|ac|gov|edu|ltd|plc|nic|gen|firm|ind)$/.test(labels.at(-2)!) ? 2 : 1;
  const stem = labels.slice(0, -suffix).pop() ?? host;
  const squash = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  const ok = (x?: string) => x && x.trim().length > 1 && x.trim().length <= 60 ? x.trim() : '';
  if (ok(site?.siteName)) return ok(site?.siteName);
  const parts = (site?.title ?? '').split(/\s+[|–—-]\s+|\s*[|–—]\s*/).map(p => p.trim()).filter(Boolean);
  const match = parts.find(p => squash(p) === squash(stem)) ?? parts.find(p => squash(p).startsWith(squash(stem)) && p.length <= 40);
  if (match) return match;
  return stem ? stem.split(/[-_]/).map(w => w.length <= 3 && /^[a-z]+$/.test(w) && stem.length <= 4 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : '';
}

const iconFor: Record<string, FindingIcon> = { requests: 'quote', knowledge: 'catalogue', leads: 'booking', onboarding: 'team', briefing: 'business', reactivation: 'business', shopify: 'catalogue' };

/** Findings for the understanding screen, with where each came from. A prepared summary brings its own; a live read uses what the homepage says. */
export function findingsFor(facts: ClientFacts): SiteFinding[] {
  const s = facts.site;
  if (!s || (s.status !== 'read' && s.status !== 'fictional')) return [];
  if (s.findings?.length) return s.findings;
  const source = s.prepared ? 'Prepared summary' : s.status === 'fictional' ? 'Fictional example site' : 'Homepage';
  const url = s.status === 'read' ? s.url : undefined;
  const about = s.description?.split(/(?<=\.)\s/)[0]?.trim() || s.title?.split(/\s[—–|-]\s/)[1]?.trim();
  const seen = new Map<string, { weight: number; template: string; quote: string }>();
  for (const m of rank(facts)) for (const r of m.reasons) if (r.source === 'site' && (seen.get(r.label)?.weight ?? -1) < r.weight) seen.set(r.label, { weight: r.weight, template: r.templateId, quote: r.quote });
  return [
    ...(about ? [{ title: 'What ' + (facts.name.trim() || 'they') + ' does', text: about, source, url, icon: 'business' as const }] : []),
    ...[...seen].sort((a, b) => b[1].weight - a[1].weight).map(([label, v]) => ({ title: label, text: '“' + v.quote.replace(/^[\s·|]+|[\s·|]+$/g, '') + '”', source, url, icon: iconFor[v.template] ?? 'note' })),
  ];
}
