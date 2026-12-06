import type { Kind } from './discovery';

/**
 * Data used by every "Fill demo data" button. Onboarding has exactly two prepared scenarios: Star Health (Fill demo data),
 * whose findings summarize its public homepage, and Medline (Try a sample client), an illustrative scenario whose page text,
 * notes, data and opportunities are synthetic. Everything the playground produces for either is sample data, never the
 * company's own prices, policies, systems or requirements. The rest are fictional, on the reserved .example domain, and are
 * used only by the workspace's Add client.
 */
export const sampleClients = [
  { name: 'Star Health', website: 'starhealth.in', illustrative: true },
  { name: 'Medline', website: 'medline.com', illustrative: true },
  { name: 'Fernwood Outdoor', website: 'fernwood.example' },
  { name: 'Harbor Works', website: 'harbor.example' },
  { name: 'Juniper Dental', website: 'juniperdental.example' },
  { name: 'Lark & Co.', website: 'lark.example' },
  { name: 'Northwind Supply', website: 'northwind.example' },
];

/** The client behind onboarding’s Fill demo data. */
export const demoClient = sampleClients[0];
/** The sample client behind “Try a sample client”. */
export const sampleClient = { name: 'Medline', website: 'medline.com' };

const notes: Record<Kind, string> = {
  insurance: 'Enquiries arrive through callbacks and the buy-policy helpline. Advisors ask the same qualifying questions on every call, and service teams look up cover in long policy wordings.',
  furnishing: 'Business customers send floor plans, headcounts and product wish lists. A coordinator matches them to products and prepares the quotation by hand.',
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
  const text = kind === 'insurance'
    ? `Notes for ${clientName} (sample, written for this demo)\n\nIdeas to explore: qualify enquiries before the advisor calls, and give advisors cited answers from policy wordings.\nTo confirm: how callbacks are routed today and which policy documents are approved for use.`
    : kind === 'furnishing'
    ? `Notes for ${clientName} (sample, written for this demo)\n\nIdea to explore: business quotations prepared from customer requirements.\nTo confirm: who prepares quotes today and which price rules apply.`
    : kind === 'supplier'
    ? `Discovery call notes: ${clientName} (illustrative sample, synthetic)\n\nSponsor: VP of sales operations.\nPilot idea: one regional sales team, read-only inventory first, then quoting.\nConcern: contract pricing must stay visible only to the right people.`
    : `Notes from a call with ${clientName} (fictional sample)\n\nDecision maker: the owner.\nThey want something they can try before committing, and a short pilot first.`;
  return { note: notes[kind], file: { name: 'discovery-call-notes-sample.txt', size: text.length, type: 'text/plain', text, sample: true }, link: 'https://drive.example/' + (clientName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'client') + '-pricing-process' };
}

/** Sample refinements for the problem statement, written the way an agency would after a call. */
export const sampleProblems: Record<string, string> = {
  knowledge: 'Reps can’t see stock across distribution centers or which substitutes are approved, so customers wait while they ask the supply team.',
  requests: 'Health-system quotes are rebuilt by hand from contract price lists, and discounts above a rep’s limit wait in email for a manager.',
};

/** How the client handles the work today, as an agency would write it after a call. Fictional. */
export const sampleProcess: Record<string, (name: string) => string> = {
  knowledge: n => `${n}’s team answers questions from shared drives and a pinned chat thread. Stock and substitutes are checked by asking the supply team, which takes up to a day.`,
  leads: n => `Enquiries to ${n} arrive by web form and phone. Whoever is free replies, usually the next morning; nothing is logged centrally.`,
  reactivation: n => `${n} exports past customers to a spreadsheet twice a year and sends one email to everyone.`,
  shopify: n => `${n}’s support inbox answers order-status and sizing questions by hand, mostly the same ten questions.`,
  requests: n => `Requests and quotes at ${n} go by email. Approvers reply when they can; nobody can see where a request is.`,
  onboarding: n => `New people email their documents to ${n}’s office manager, who checks them against a paper checklist.`,
  briefing: n => `On Monday someone at ${n} pulls numbers from three systems into a slide. It takes about two hours.`,
};

/** Requirements and constraints an agency typically hears. Fictional. */
export const sampleRequirements: Record<string, { text: string; kind: 'requirement' | 'constraint' }[]> = {
  knowledge: [{ text: 'Answers must cite the source document', kind: 'requirement' }, { text: 'Contract prices visible only to account owners', kind: 'constraint' }],
  leads: [{ text: 'Reply to every enquiry within 5 minutes', kind: 'requirement' }, { text: 'Bookings only in open calendar slots', kind: 'constraint' }],
  reactivation: [{ text: 'Only contacts with marketing consent', kind: 'constraint' }, { text: 'A person approves every batch before sending', kind: 'requirement' }],
  shopify: [{ text: 'Order details only after the customer verifies their email', kind: 'constraint' }, { text: 'Hand off refunds to a person', kind: 'requirement' }],
  requests: [{ text: 'Finance approves anything above the threshold', kind: 'requirement' }, { text: 'Price-book prices cannot be edited by reps', kind: 'constraint' }],
  onboarding: [{ text: 'Documents stay in the client’s own storage', kind: 'constraint' }, { text: 'Flag anything expiring within 30 days', kind: 'requirement' }],
  briefing: [{ text: 'Read-only access to every source', kind: 'constraint' }, { text: 'Briefing arrives before 9am on Monday', kind: 'requirement' }],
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
const insuranceMessages: Record<string, string[]> = {
  leads: ['I want health cover for my family of four', 'Can someone call me this week?', 'What does it cost?'],
  knowledge: ['Is maternity covered on a family floater plan?', 'What’s the waiting period for an existing condition?', 'Compare two plans for a family of four'],
};
const furnishingMessages: Record<string, string[]> = {
  data: ['Do we have sit/stand desks available near Brooklyn?', 'What can we offer instead?', 'Show business pricing for Lumen Analytics'],
  quote: ['Quote 24 workstations with chairs and drawer units', 'Apply a 15% discount', 'Create the quote'],
};
const extensionMessages: Record<string, string[]> = {
  data: ['Do we have nitrile exam gloves in stock near Chicago?', 'What can we substitute if it’s backordered?', 'Show contract pricing for Lakeside Health'],
  quote: ['Quote 40 cases of nitrile gloves and 10 of isolation gowns for Lakeside Health', 'Apply the 15% contract discount', 'Create the quote'],
};
const extensionQuestions: Record<string, string[]> = {
  data: ['Remove ticket creation', 'What if they don’t share inventory data?', 'Who can see contract pricing?', 'What could go wrong?'],
  quote: ['Remove status tracking', 'What happens above a rep’s discount limit?', 'What if they don’t have a price book?', 'What could go wrong?'],
};
export const sampleMessagesFor = (templateId: string, caps: string[], kind?: Kind) => (kind === 'insurance' ? insuranceMessages[templateId] : undefined) ?? (kind === 'furnishing' ? furnishingMessages : extensionMessages)[caps.find(c => extensionMessages[c]) ?? ''] ?? sampleMessages[templateId] ?? [];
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
