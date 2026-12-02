export type Scenario = { prompt: string; result: string; next: string; outcome: string };
export type Solution = {
  id: string; name: string; audience: string; promise: string; problem: string; value: string;
  signal: RegExp; integrations: string[]; option: string; optionScenario: 0 | 1; prerequisite: string; limitation: string;
  scenarios: [Scenario, Scenario]; hours: number; volume: number; modelRate: number; surface: string;
};

export const solutions: Solution[] = [
  {
    id: 'knowledge', name: 'Knowledge & Action Assistant', audience: 'Teams with internal knowledge and tools',
    promise: 'Find the right answer, then take the next step.', problem: 'Staff lose time searching across documents and asking colleagues for routine answers.',
    value: 'Measure time to a cited answer and successful handoffs.',
    signal: /internal knowledge|knowledge base|employee polic|staff handbook|intranet|search.*(docs|documents)/i,
    integrations: ['Knowledge source', 'Ticketing or calendar'], option: 'Approval for ticket or calendar actions', optionScenario: 1,
    prerequisite: 'Approved documents, an identity provider and source-level permissions.',
    limitation: 'Only authorized sources are searchable. Calendar updates and record changes require a separate authorized connector.',
    scenarios: [
      { prompt: 'What can I expense on a work trip?', result: 'Meals and ground transport are covered with receipts. See Sample Travel Policy §2.', next: 'Open source excerpt', outcome: 'Sample Travel Policy §2 · Keep itemized receipts for meals and approved ground transport.' },
      { prompt: 'I need help with account access', result: 'I can prepare an access ticket for the IT queue.', next: 'Approve sample ticket', outcome: 'Sample ticket IT-104 added to the preview. No external record was created.' },
    ], hours: 30, volume: 4000, modelRate: 3, surface: 'Internal assistant with cited answers and scoped MCP tools',
  },
  {
    id: 'leads', name: 'Lead Qualification & Booking Desk', audience: 'Businesses receiving inbound enquiries',
    promise: 'Turn an enquiry into a qualified conversation.', problem: 'Incomplete enquiries and slow follow-up make it harder to book the right conversations.',
    value: 'Measure time to first response and completed bookings.',
    signal: /lead qualif|inbound (lead|enquir)|book(ing)? (a |an )?(call|appointment)|sales enquir|consultation request/i,
    integrations: ['CRM', 'Scheduling calendar'], option: 'Calendar booking', optionScenario: 0,
    prerequisite: 'Client-approved qualification questions, routing rules and calendar access.',
    limitation: 'A real booking requires current availability and calendar authorization.',
    scenarios: [
      { prompt: 'I’d like to discuss a new project', result: 'I can route this to a specialist. Your sample intake lists a team of 15 and a start date next month.', next: 'Reserve a sample slot', outcome: 'Tuesday at 10:30 is reserved in this preview. No invitation was sent.' },
      { prompt: 'Where should an existing customer go?', result: 'Support can help existing customers. This enquiry belongs outside the new-business queue.', next: 'Preview the handoff', outcome: 'The sample enquiry is assigned to Customer Support.' },
    ], hours: 24, volume: 1200, modelRate: 2.4, surface: 'Customer-facing intake with calendar and CRM tools',
  },
  {
    id: 'reactivation', name: 'Follow-up & Reactivation Engine', audience: 'Teams with opted-in contacts and dormant leads',
    promise: 'Find eligible contacts and draft relevant follow-ups.', problem: 'Teams miss follow-ups when there is no reliable way to prioritize dormant contacts.',
    value: 'Measure eligible responses and conversions alongside opt-outs.',
    signal: /reactivat|stale leads?|dormant (leads?|customers?|contacts?)|inactive (leads?|customers?)|follow.up (campaign|sequence)/i,
    integrations: ['CRM', 'Consent and email provider'], option: 'Draft outreach batch', optionScenario: 0,
    prerequisite: 'Consent records, suppression rules, approved copy and a human owner.',
    limitation: 'The preview drafts messages. Sending requires an authorized provider, explicit rules and consent.',
    scenarios: [
      { prompt: 'Find customers eligible for a follow-up', result: 'Four sample contacts have consent. Two unsubscribed contacts were excluded.', next: 'Draft for eligible contacts', outcome: 'Draft prepared for four sample contacts. No messages sent.' },
      { prompt: 'Include a contact who unsubscribed', result: 'The contact is suppressed because their sample preferences opt out of outreach.', next: 'View eligibility reason', outcome: 'Suppression retained. Only opted-in contacts can enter the queue.' },
    ], hours: 34, volume: 2200, modelRate: 2.8, surface: 'Consent-aware queue with CRM and messaging controls',
  },
  {
    id: 'onboarding', name: 'Onboarding & Documentation Desk', audience: 'Teams onboarding customers, staff or vendors',
    promise: 'Know which documents are missing and who needs to act.', problem: 'New participants stall when requirements, documents and ownership are spread across messages.',
    value: 'Measure time to completion and missing-document follow-ups.',
    signal: /onboard|collect.*(document|paperwork)|missing documents|supplier documentation/i,
    integrations: ['Document storage', 'Case tracker'], option: 'Escalate incomplete submissions', optionScenario: 1,
    prerequisite: 'An approved checklist, narrow document access and retention rules.',
    limitation: 'Sample documents are fictional. Sensitive uploads require an approved storage and retention policy.',
    scenarios: [
      { prompt: 'What is missing from my onboarding?', result: 'Your sample file contains the signed welcome form. The proof of address is missing.', next: 'Attach sample document', outcome: 'Checklist updated to 2 of 2 sample documents. Human review remains open.' },
      { prompt: 'I don’t have the requested document', result: 'The checklist offers a staff review for alternate documentation.', next: 'Escalate sample case', outcome: 'Sample case queued for the onboarding team.' },
    ], hours: 28, volume: 1600, modelRate: 3.1, surface: 'Guided checklist with document and case tools',
  },
  {
    id: 'briefing', name: 'Business Briefing Assistant', audience: 'Owners and operations teams with recurring reporting',
    promise: 'Get a useful briefing with the evidence attached.', problem: 'Leads manually assemble reports from different systems and miss changes that need action.',
    value: 'Measure reporting time and investigated signals.',
    signal: /reporting|business brief|weekly brief|performance summary|combine dashboards|business metrics/i,
    integrations: ['Reporting data source'], option: 'Scheduled briefing', optionScenario: 1,
    prerequisite: 'Agreed metric definitions, timestamps and read-only access.',
    limitation: 'Changes are signals for review. Underlying data must support any conclusion.',
    scenarios: [
      { prompt: 'Summarize this week’s operations', result: 'The sample order queue rose from 20 to 28. Two records are overdue.', next: 'Inspect the evidence', outcome: 'Sample Operations Export · 7-day snapshot · 28 open, 2 past their target.' },
      { prompt: 'What needs attention first?', result: 'Review the two overdue records. The sample data does not establish the cause.', next: 'Schedule a sample briefing', outcome: 'Weekly schedule saved for this preview. No briefing will be delivered.' },
    ], hours: 26, volume: 1000, modelRate: 4.2, surface: 'Evidence-backed summaries over authorized reporting data',
  },
  {
    id: 'requests', name: 'Request & Approval Desk', audience: 'Operations teams with recurring requests',
    promise: 'Route complete requests to the right approver.', problem: 'Requests arrive with missing fields or bypass the person responsible for approval.',
    value: 'Measure request turnaround and returns for missing information.',
    signal: /approv|purchase request|access request|structured requests?|request rout/i,
    integrations: ['Request system', 'Identity directory'], option: 'Route complete requests to an approver', optionScenario: 0,
    prerequisite: 'An approval matrix, request schema and scoped write permissions.',
    limitation: 'The real workflow must enforce roles and block actions that lack approval.',
    scenarios: [
      { prompt: 'Request a new software licence', result: 'The sample request is complete. Requests above $100 route to Operations for approval.', next: 'Route to sample approver', outcome: 'Sample request R-041 is awaiting Operations approval.' },
      { prompt: 'Process a request without an approver', result: 'The routing rule blocks the request because no approver is assigned.', next: 'View suggested correction', outcome: 'Assign an approver in the client’s approved access matrix before retrying.' },
    ], hours: 32, volume: 1800, modelRate: 2.6, surface: 'Intake, approval and scoped downstream tools',
  },
  {
    id: 'shopify', name: 'Shopify ChatGPT Shopping App', audience: 'Shopify merchants with a usable catalogue',
    promise: 'Help shoppers go from a question to a product.', problem: 'Shoppers struggle to narrow a catalogue to products that meet their needs.',
    value: 'Measure assisted product discovery, product clicks and completed handoffs.',
    signal: /\bshopify\b|\.myshopify\.com/i,
    integrations: ['Shopify catalogue', 'ChatGPT app surface'], option: 'Sample cart handoff', optionScenario: 0,
    prerequisite: 'Permission to query the shop catalogue and review the app and checkout surface.',
    limitation: 'The preview uses a fictional catalogue. Live availability, cart and purchase depend on authorized APIs and surface approval.',
    scenarios: [
      { prompt: 'Find a lightweight bag for day trips', result: 'The sample catalogue has two options. The Trail 16 is lighter and the Ridge 22 has more room.', next: 'Add Trail 16 to sample cart', outcome: 'Trail 16 × 1 added to the preview cart. No order was placed.' },
      { prompt: 'Which bag has more room?', result: 'The Ridge 22 holds 22 L. The Trail 16 holds 16 L and weighs less.', next: 'Compare sample products', outcome: 'Trail 16 · 16 L · $69. Ridge 22 · 22 L · $95. Illustrative products and prices.' },
    ], hours: 36, volume: 5000, modelRate: 3.4, surface: 'Catalogue search tools and ChatGPT product widgets',
  },
];

export function sampleInteraction(t: Solution, index: number, enhanced: boolean) {
  const scene = t.scenarios[index];
  if (!scene) return undefined;
  return { ...scene, actionAvailable: index !== t.optionScenario || enhanced };
}

export const solutionById = (id: string) => solutions.find(solution => solution.id === id);

export function recommend(evidence: string, website: string) {
  // A Shopify-owned hostname is a signal supplied by the user. Arbitrary domains are not evidence.
  const provider = website.endsWith('.myshopify.com') ? ' Shopify ' : '';
  const context = evidence.split(/[.?!;]+/).filter(clause => !/\b(?:no|not|never|already handled|doesn.t need|do not need)\b/i.test(clause)).join('. ');
  return solutions.filter(solution => solution.signal.test(context + provider))
    .sort((a, b) => Number(b.signal.test(context)) - Number(a.signal.test(context))
      || context.search(a.signal) - context.search(b.signal));
}
