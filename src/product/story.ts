import { enabledCapabilities, requiredIntegrations, type Template } from './catalogue';
import type { Kind } from './discovery';

/** How each template is told to an agency founder: the business problem, the customer journey and how it is built. */

export type Role = 'Hook' | 'Revenue' | 'Expansion' | 'Validate first' | 'Distribution';

export type Preview =
  | { kind: 'say'; from: 'user' | 'bot'; text: string }
  | { kind: 'options'; items: string[]; pick?: number }
  | { kind: 'card'; title: string; lines?: string[] }
  | { kind: 'approve'; text: string };

export type JourneyStep = { cap?: string; who: 'customer' | 'assistant' | 'team'; title: string; ui: Preview; fallback?: { title: string; ui: Preview } };

export type Story = {
  headline: string;
  consequence: string;
  solution: string;
  role: Role;
  roleNote: string;
  focus: string;
  validation?: string;
  journey: JourneyStep[];
  outcome: string;
  orchestration?: string;
};

export const stories: Record<string, Story> = {
  knowledge: {
    headline: 'Staff lose hours hunting for answers that already exist.',
    consequence: 'Questions go to colleagues, tickets get raised by email and policies are applied inconsistently.',
    solution: 'An assistant that answers from the client’s own documents, with sources, and turns answers into actions.',
    role: 'Hook', roleNote: 'An easy first project that opens the door to larger work.',
    focus: 'Answer with sources, then move to an action.',
    journey: [
      { cap: 'search', who: 'customer', title: 'An employee asks a question', ui: { kind: 'say', from: 'user', text: 'What can I expense on a work trip?' } },
      { cap: 'cite', who: 'assistant', title: 'Gets an answer with its source', ui: { kind: 'card', title: 'Meals up to $60 a day', lines: ['Source: Travel policy, section 3'] } },
      { cap: 'search', who: 'assistant', title: 'Only sees what they’re allowed to', ui: { kind: 'card', title: 'Restricted files skipped', lines: ['HR files aren’t searched for this person'] } },
      { cap: 'tickets', who: 'customer', title: 'Turns the answer into an action', ui: { kind: 'approve', text: 'Raise an IT ticket for VPN access?' }, fallback: { title: 'Gets the link to raise it themselves', ui: { kind: 'card', title: 'How to request VPN access', lines: ['Link to the IT portal'] } } },
    ],
    outcome: 'Answers in seconds, and actions without switching tools.',
  },
  leads: {
    headline: 'Missed inquiries could mean missed bookings.',
    consequence: 'Enquiries that arrive after hours or while staff are busy wait for a reply, and some go elsewhere.',
    solution: 'An assistant on their website that replies instantly, qualifies the enquiry and books it into their calendar.',
    role: 'Revenue', roleNote: 'Easy to explain because it is tied directly to bookings.',
    focus: 'Turn an enquiry into a booked appointment.',
    journey: [
      { cap: 'respond', who: 'customer', title: 'A customer asks about availability', ui: { kind: 'say', from: 'user', text: 'Do you have anything Saturday morning?' } },
      { cap: 'respond', who: 'assistant', title: 'Gets an immediate answer, even after hours', ui: { kind: 'say', from: 'bot', text: 'Yes. Is this your first visit?' } },
      { cap: 'book', who: 'customer', title: 'Picks a time that suits them', ui: { kind: 'options', items: ['Sat 10:30', 'Sat 13:00', 'Sun 11:00'], pick: 0 }, fallback: { title: 'Leaves details for a call back', ui: { kind: 'card', title: 'Request passed to the front desk', lines: ['Name, phone and preferred time'] } } },
      { cap: 'book', who: 'assistant', title: 'The booking is confirmed', ui: { kind: 'card', title: 'Booked for Sat 10:30', lines: ['Added to the calendar', 'Confirmation sent'] } },
      { cap: 'crm', who: 'team', title: 'The team sees the full record', ui: { kind: 'card', title: 'New lead in the CRM', lines: ['Source: website chat', 'First visit'] } },
    ],
    outcome: 'A confirmed booking instead of an unanswered enquiry.',
  },
  reactivation: {
    headline: 'Past customers drift away without a reason to return.',
    consequence: 'Nobody has time to follow up personally, so dormant customers stay dormant.',
    solution: 'An engine that finds customers worth winning back, drafts personal follow-ups and sends them after approval.',
    role: 'Revenue', roleNote: 'Value is measurable in returning customers.',
    focus: 'Recover revenue from customers who already know the business.',
    orchestration: 'Scheduled batch with an approval step',
    journey: [
      { cap: 'segment', who: 'team', title: 'The owner asks who to win back', ui: { kind: 'say', from: 'user', text: 'Who should we win back this month?' } },
      { cap: 'consent', who: 'assistant', title: 'Only customers who agreed to hear from them', ui: { kind: 'card', title: 'Dormant customers found', lines: ['Anyone without consent is excluded'] } },
      { cap: 'draft', who: 'assistant', title: 'Personal follow-ups are drafted', ui: { kind: 'card', title: 'Hi Sam, it’s been a while', lines: ['Written from their last visit'] } },
      { cap: 'send', who: 'team', title: 'A person approves before anything is sent', ui: { kind: 'approve', text: 'Send the approved follow-ups?' }, fallback: { title: 'Drafts are exported to send manually', ui: { kind: 'card', title: 'Drafts ready to copy', lines: ['Nothing is sent automatically'] } } },
      { cap: 'track', who: 'team', title: 'Replies and bookings are tracked', ui: { kind: 'card', title: 'Results logged in the CRM', lines: ['Replies, bookings, opt-outs'] } },
    ],
    outcome: 'Past customers coming back, with every message approved.',
  },
  onboarding: {
    headline: 'New customers stall while waiting on paperwork.',
    consequence: 'Staff chase missing documents by email and new customers don’t know what’s left to do.',
    solution: 'A desk that guides each new customer, collects documents and flags what’s missing.',
    role: 'Expansion', roleNote: 'A natural second project once the first one is live.',
    focus: 'Collect documents and track completion without chasing.',
    orchestration: 'Reminder schedule',
    journey: [
      { cap: 'guide', who: 'customer', title: 'A new customer sees what’s left', ui: { kind: 'card', title: '3 of 5 steps done', lines: ['ID document', 'Signed agreement'] } },
      { cap: 'collect', who: 'customer', title: 'Uploads a document', ui: { kind: 'card', title: 'Document received', lines: ['Checked and stored'] } },
      { cap: 'missing', who: 'assistant', title: 'Anything missing is explained', ui: { kind: 'card', title: 'Proof of address still needed', lines: ['Reminder scheduled'] } },
      { cap: 'escalate', who: 'team', title: 'Exceptions go to a person', ui: { kind: 'approve', text: 'Open a case for the team?' } },
      { cap: 'track', who: 'team', title: 'Completion is tracked', ui: { kind: 'card', title: 'Onboarding complete', lines: ['Everything filed'] } },
    ],
    outcome: 'Onboarding finished without anyone chasing paperwork.',
  },
  briefing: {
    headline: 'Owners make decisions without a clear view of the week.',
    consequence: 'The numbers live in several systems, so reviewing them takes time and often doesn’t happen.',
    solution: 'A weekly briefing built from the client’s own systems, with sources, that they can question.',
    role: 'Expansion', roleNote: 'Builds on data access the agency already has.',
    focus: 'Turn scattered numbers into a briefing the owner trusts.',
    orchestration: 'Weekly schedule',
    journey: [
      { cap: 'summary', who: 'customer', title: 'The owner asks how the week went', ui: { kind: 'say', from: 'user', text: 'How did we do this week?' } },
      { cap: 'connect', who: 'assistant', title: 'Gets the numbers that moved, with sources', ui: { kind: 'card', title: 'Bookings up on last week', lines: ['Source: their booking system'] } },
      { cap: 'anomalies', who: 'assistant', title: 'Unusual changes are flagged', ui: { kind: 'card', title: 'Refunds higher than usual', lines: ['Worth a look'] } },
      { cap: 'qa', who: 'customer', title: 'Asks a follow-up question', ui: { kind: 'say', from: 'user', text: 'Which service drove it?' } },
      { cap: 'schedule', who: 'assistant', title: 'Arrives every Monday', ui: { kind: 'card', title: 'Monday 8:00', lines: ['Briefing delivered'] } },
    ],
    outcome: 'The week at a glance, from numbers they can check.',
  },
  requests: {
    headline: 'Internal requests get lost in email chains.',
    consequence: 'Requests arrive incomplete, approvers are chased manually and nobody knows the status.',
    solution: 'A desk that collects complete requests, routes them to the right approver and tracks status.',
    role: 'Validate first', roleNote: 'Demand for this template hasn’t been validated commercially.',
    focus: 'Show a complete request reaching the right approver.',
    validation: 'Treat this as a pilot conversation: demand for this template hasn’t been validated commercially.',
    orchestration: 'Approval workflow',
    journey: [
      { cap: 'intake', who: 'customer', title: 'An employee asks for what they need', ui: { kind: 'say', from: 'user', text: 'I need a design software licence.' } },
      { cap: 'validate', who: 'assistant', title: 'Missing or wrong details are caught', ui: { kind: 'card', title: 'Cost centre not recognised', lines: ['Asked to correct it'] } },
      { cap: 'route', who: 'assistant', title: 'Routed to the right approver', ui: { kind: 'card', title: 'Sent to the design lead', lines: ['Based on amount and department'] } },
      { cap: 'status', who: 'customer', title: 'Checks status without chasing', ui: { kind: 'card', title: 'Approved', lines: ['Licence being issued'] } },
      { cap: 'execute', who: 'team', title: 'The approved action is carried out', ui: { kind: 'card', title: 'Licence assigned', lines: ['Logged for audit'] }, fallback: { title: 'IT completes the approved request', ui: { kind: 'card', title: 'Handed to IT', lines: ['With the approval attached'] } } },
    ],
    outcome: 'Requests approved without email chains.',
  },
  shopify: {
    headline: 'Shoppers ask AI what to buy, and this store isn’t in the answer.',
    consequence: 'Without an app in ChatGPT, the store is absent when shoppers ask for recommendations there.',
    solution: 'A ChatGPT app where shoppers find, compare and add the store’s products to cart.',
    role: 'Distribution', roleNote: 'A new channel for Shopify merchants rather than a cost saving.',
    focus: 'Take a shopper from a question in ChatGPT to the store’s checkout.',
    journey: [
      { cap: 'discover', who: 'customer', title: 'A shopper describes what they need', ui: { kind: 'say', from: 'user', text: 'Something light for a day hike' } },
      { cap: 'widgets', who: 'assistant', title: 'Sees matching products as cards', ui: { kind: 'options', items: ['Trail daypack', 'Ridge pack'], pick: 0 } },
      { cap: 'recommend', who: 'assistant', title: 'Compares the top two', ui: { kind: 'card', title: 'Trail vs Ridge', lines: ['Lighter · lower price'] } },
      { cap: 'availability', who: 'assistant', title: 'Sees what’s in stock', ui: { kind: 'card', title: 'In stock', lines: ['Ships tomorrow'] } },
      { cap: 'cart', who: 'customer', title: 'Adds to cart and checks out on the store', ui: { kind: 'card', title: 'Cart ready', lines: ['Continues to the store’s checkout'] }, fallback: { title: 'Clicks through to the product page', ui: { kind: 'card', title: 'Opens on the store', lines: ['Shopper adds to cart there'] } } },
    ],
    outcome: 'An order that started as a question in ChatGPT.',
  },
};

export const storyFor = (t: Template): Story => stories[t.id];

/** Steps the customer actually experiences with these capabilities switched on. */
export function journeyFor(t: Template, caps: string[]) {
  const on = new Set(enabledCapabilities(t, caps).map(c => c.id));
  const out: { title: string; ui: Preview; who: JourneyStep['who']; changed: boolean }[] = [];
  for (const s of storyFor(t).journey) {
    if (!s.cap || on.has(s.cap)) out.push({ title: s.title, ui: s.ui, who: s.who, changed: false });
    else if (s.fallback && !out.some(o => o.title === s.fallback!.title)) out.push({ title: s.fallback.title, ui: s.fallback.ui, who: s.who, changed: true });
  }
  return out;
}

const packs: Record<Kind, string> = {
  beauty: 'Service menu, staff rota and booking rules for salons',
  health: 'Appointment types, intake questions and privacy rules for practices',
  home: 'Quote requests, service areas and job scheduling',
  professional: 'Consultation types and client intake',
  retail: 'Catalogue attributes, sizes and returns rules',
  organization: 'Departments, policies and approval chains',
  general: 'General business rules',
};

/** The three layers every template is built from. */
export function layersFor(t: Template, caps: string[], kind: Kind, client: string) {
  const integrations = requiredIntegrations(t, caps).map(i => /^[A-Z]{2,}/.test(i.name) ? i.name : i.name.toLowerCase());
  return [
    { name: 'Core engine', detail: `Reusable across clients: ${t.capabilities.filter(c => c.core).map(c => c.name.toLowerCase()).join(', ')}.` },
    { name: 'Industry pack', detail: packs[kind] + '.' },
    { name: 'Client configuration', detail: `${client}’s ${integrations.length ? integrations.join(' and ') : 'content'}, wording, branding and approval rules.` },
  ];
}

export function stackFor(t: Template, caps: string[]) {
  const story = storyFor(t);
  return [
    { slot: 'MCP server', detail: `${enabledCapabilities(t, caps).length} tools: ${enabledCapabilities(t, caps).map(c => c.tool).join(', ')}` },
    { slot: 'Application layer', detail: t.surfaceLabel },
    { slot: 'Orchestration', detail: story.orchestration ?? 'Request and response, with approval before consequential actions' },
    { slot: 'Integrations', detail: requiredIntegrations(t, caps).map(i => `${i.name} (${i.examples})`).join('; ') || 'None required' },
  ];
}

export const environments = ['Development', 'Staging', 'Production'] as const;
