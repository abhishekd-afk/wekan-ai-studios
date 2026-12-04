import type { Kind } from './discovery';

/**
 * Data used by every "Fill demo data" button. The first client is an illustrative scenario about a real company's kind of
 * business: its page text, notes, data and opportunities are synthetic and hypothetical, never Medline's actual requirements.
 * Every other sample is fictional and uses the reserved .example domain so it can never resolve to a real website.
 */
export const sampleClients = [
  { name: 'Medline', website: 'medline.com', illustrative: true },
  { name: 'Fernwood Outdoor', website: 'fernwood.example' },
  { name: 'Harbor Works', website: 'harbor.example' },
  { name: 'Juniper Dental', website: 'juniperdental.example' },
  { name: 'Lark & Co.', website: 'lark.example' },
  { name: 'Northwind Supply', website: 'northwind.example' },
];

const notes: Record<Kind, string> = {
  supplier: 'Account reps wait on the supply team to confirm stock across distribution centers before they can answer a customer. Quotes for health systems are built by hand from contract price lists, and discounts above a rep’s limit wait in email for approval.',
  beauty: 'The owner says the front desk misses calls on Saturdays, and about a third of last year’s clients haven’t rebooked.',
  health: 'Reception spends mornings returning voicemails. New patients often arrive without their forms completed.',
  home: 'Quote requests come in by phone while the team is on site, and many go unanswered until the evening.',
  retail: 'Shoppers email to ask which pack fits their trip. Repeat customers make up most of the profit.',
  organization: 'Purchase orders and access requests arrive by email and wait for approval. Depot managers ask HR the same questions every week.',
  professional: 'Most enquiries arrive through the website form and wait two days for a reply.',
  general: 'The team spends a lot of time answering the same questions by email.',
};

export function sampleExtra(kind: Kind, clientName: string) {
  const text = kind === 'supplier'
    ? `Discovery call notes: ${clientName} (illustrative sample, synthetic)\n\nSponsor: VP of sales operations.\nPilot idea: one regional sales team, read-only inventory first, then quoting.\nConcern: contract pricing must stay visible only to the right people.`
    : `Notes from a call with ${clientName} (fictional sample)\n\nDecision maker: the owner.\nThey want something they can try before committing, and a short pilot first.`;
  return { note: notes[kind], file: { name: 'discovery-call-notes-sample.txt', size: text.length, type: 'text/plain', text, sample: true }, link: 'https://drive.example/' + (clientName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'client') + '-pricing-process' };
}

/** Sample refinements for the problem statement, written the way an agency would after a call. */
export const sampleProblems: Record<string, string> = {
  knowledge: 'Reps can’t see stock across distribution centers or which substitutes are approved, so customers wait while they ask the supply team.',
  requests: 'Health-system quotes are rebuilt by hand from contract price lists, and discounts above a rep’s limit wait in email for a manager.',
};

export const sampleAccounts = [
  { name: 'Alex Morgan', email: 'alex@alderstudio.example', agency: 'Alder Studio' },
  { name: 'Priya Shah', email: 'priya@brightlane.example', agency: 'Brightlane Digital' },
  { name: 'Sam Okafor', email: 'sam@northpeak.example', agency: 'Northpeak Agency' },
];

export function agencyFromEmail(email: string) {
  const domain = email.split('@')[1]?.split('.')[0] ?? '';
  if (!domain || /^(gmail|googlemail|outlook|hotmail|yahoo|icloud|proton)$/i.test(domain)) return '';
  return domain.replace(/[-_]+/g, ' ').replace(/([a-z])(studio|digital|agency|labs|media|creative)$/i, '$1 $2').replace(/\b\w/g, c => c.toUpperCase());
}

/** Calculator scenarios: realistic, internally consistent starting points that stay editable. */
export const sampleEconomics = [
  { label: 'Small client', volumeFactor: 0.5, rate: 55, setupFactor: 0.8, monthlyFactor: 0.8, maintenanceHours: 1 },
  { label: 'Typical client', volumeFactor: 1, rate: 65, setupFactor: 1, monthlyFactor: 1, maintenanceHours: 2 },
  { label: 'Busy client', volumeFactor: 2.5, rate: 75, setupFactor: 1.3, monthlyFactor: 1.6, maintenanceHours: 4 },
];

export const sampleMessages: Record<string, string[]> = {
  leads: ['Can I book something for Saturday morning?', 'How much does it cost?', 'Can I speak to someone?'],
  shopify: ['Show me something light for a day hike', 'Compare the top two', 'Is anything sold out?'],
  knowledge: ['How much can I spend on meals when travelling?', 'I’m locked out of the VPN', 'How many days of leave do I get?'],
  reactivation: ['Who should we win back this month?', 'Draft the emails', 'How did the last batch do?'],
  onboarding: ['What do I still need to send?', 'Here is my document', 'I don’t have that document'],
  briefing: ['How did we do this week?', 'Anything unusual?', 'Why did it change?'],
  requests: ['I need a Figma licence', 'Raise a purchase order for $1,200', 'Where is my request?'],
};

export const sampleAdvisorQuestions = ['What can I change?', 'What if they don’t use a calendar?', 'What are the alternatives?', 'How long would it take to build?', 'What could go wrong?'];

/** Prompts for an extension, so the sample conversation shows the extension at work. */
const extensionMessages: Record<string, string[]> = {
  data: ['Do we have nitrile exam gloves in stock near Chicago?', 'What can we substitute if it’s backordered?', 'Show contract pricing for Lakeside Health'],
  quote: ['Quote 40 cases of nitrile gloves and 10 of isolation gowns for Lakeside Health', 'Apply the 15% contract discount', 'Create the quote'],
};
const extensionQuestions: Record<string, string[]> = {
  data: ['Remove ticket creation', 'What if they don’t share inventory data?', 'Who can see contract pricing?', 'What could go wrong?'],
  quote: ['Remove status tracking', 'What happens above a rep’s discount limit?', 'What if they don’t have a price book?', 'What could go wrong?'],
};
export const sampleMessagesFor = (templateId: string, caps: string[]) => extensionMessages[caps.find(c => extensionMessages[c]) ?? ''] ?? sampleMessages[templateId] ?? [];
export const sampleQuestionsFor = (caps: string[]) => extensionQuestions[caps.find(c => extensionQuestions[c]) ?? ''] ?? sampleAdvisorQuestions;

export const sampleImportCsv = `name,website,notes
Cedar Physio,cedarphysio.example,Patients call to rebook after every session
Oak & Ember Bakery,oakember.example,Wholesale orders arrive by email
Riverside Legal,riversidelegal.example,New client intake takes three emails
Maple & Main Salon,mapleandmain.example,Already a client`;

export const sampleExpenses = [
  { label: 'Domain and email for the assistant', amount: 24, kind: 'monthly' as const },
  { label: 'Client workshop travel', amount: 180, kind: 'one-time' as const },
  { label: 'Extra QA review', amount: 320, kind: 'one-time' as const },
];

export const sampleBuild = (host: string, clientName: string) => ({ assistantName: clientName + ' assistant', contact: 'ops@' + (host.endsWith('.example') ? host : (host.split('.')[0] || 'client') + '.example') });
