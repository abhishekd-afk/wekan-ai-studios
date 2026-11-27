import type { Category, Delivery, Feature, Integration, Template, ValueModel } from './types';

export const categories: { id: Category; name: string; short: string; description: string }[] = [
  { id: 'assistant', name: 'Conversational AI Assistants', short: 'Assistants', description: 'Answers questions and guides people — on the client’s website or inside their team’s tools.' },
  { id: 'automation', name: 'Workflow Automation', short: 'Automation', description: 'Quietly does repetitive work in the background: reads, checks, routes and reports.' },
  { id: 'app', name: 'Interactive AI Applications', short: 'Applications', description: 'Interactive apps — portals, builders and dashboards — that customers or staff use directly.' },
  { id: 'integration', name: 'AI Enablement & MCP Integrations', short: 'MCP Integrations', description: 'Makes a client’s software usable from ChatGPT, Claude and other AI assistants.' },
];

const I = (id: string, name: string, authorization: string, readiness: Integration['readiness'] = 'documented'): Integration => ({ id, name, readiness, authorization });
const SHOPIFY = I('shopify', 'Shopify Admin API', 'Store owner installs a custom app with read access to products and orders');
const HUBSPOT = I('hubspot', 'HubSpot CRM', 'CRM admin grants a private app token for contacts and deals');
const SALESFORCE = I('salesforce', 'Salesforce', 'Salesforce admin approves a connected app');
const GDRIVE = I('gdrive', 'Google Drive', 'Workspace admin shares approved folders');
const CALENDAR = I('calendar', 'Google Calendar / Calendly', 'Practice owner connects the booking calendar');
const HELPDESK = I('helpdesk', 'Zendesk / Freshdesk', 'Support admin creates an API key');
const EMAIL = I('email', 'Email (SMTP)', 'Client provides a sending address');
const ERP = I('erp', 'ERP (NetSuite, SAP B1, Odoo)', 'ERP admin provides an API user — connector built per system', 'custom');
const DB = I('db', 'Postgres / MySQL', 'Read-only database user on an approved schema');
const CUSTOM_API = I('api', "Client's REST API", 'Client provides API documentation and a scoped key', 'custom');
const SHEETS = I('sheets', 'Google Sheets', 'Owner shares the source sheet');

let n = 0;
const F = (name: string, hours: number, optional = false): Feature => ({ id: `f${++n}`, name, hours, optional });

type Def = Omit<Template, 'active' | 'walkthrough'> & { steps: Template['walkthrough']['steps']; persona: string };
const T = (d: Def): Template => {
  const { steps, persona, ...rest } = d;
  return { ...rest, active: true, walkthrough: { kind: d.category, persona, steps } };
};

const base = (category: Category, delivery: Delivery, valueModel: ValueModel) => ({ category, delivery, valueModel });

export const templates: Template[] = [
  // 1. Conversational assistants
  T({ id: 'shopify-shopping', name: 'Shopify Shopping Assistant', shopify: true, ...base('assistant', 'configurable', 'conversion'),
    pitch: 'A product-finding assistant on the store that answers fit, size and availability questions and links to real product pages.',
    buyers: 'Shopify stores with a large or technical catalogue', whenToSell: 'Shoppers ask the same pre-purchase questions or abandon after browsing many products.', whenNotTo: 'Catalogue under ~50 products, or Shopify’s own search already answers most questions.',
    features: [F('Catalogue sync from Shopify', 10), F('Guided product questions', 8), F('Product cards linking to the store', 6), F('Order-status answers', 6, true), F('Store theme widget', 4)],
    integrations: [SHOPIFY], clientInputs: ['Shopify store access', 'Product questions shoppers ask', 'Brand tone'],
    directCosts: 0, monthlyRunning: 60, keywords: ['shopify', 'store', 'ecommerce', 'e-commerce', 'product', 'catalogue', 'catalog', 'shoppers', 'cart', 'retail', 'furniture', 'apparel', 'sizing'],
    architecture: ['Website chat widget', 'NitroStack MCP server (product search, product detail tools)', 'Shopify Admin API (read-only)', 'NitroCloud hosting + NitroChat'],
    persona: 'Shopper', steps: [
      { user: 'I need a sofa for a small living room, under $1,200.', reply: 'Here are three options from {client} that fit rooms under 12 ft and your budget.', card: 'products' },
      { user: 'Does the second one come in grey?', reply: 'Yes — the grey linen version is in stock and ships in 5–7 days.', card: 'variant' },
      { reply: 'Shopper is linked to the product page with the variant pre-selected. No checkout happens inside the chat.' },
    ] }),
  T({ id: 'lead-qualification', name: 'Lead Qualification Assistant', ...base('assistant', 'configurable', 'leads'),
    pitch: 'Qualifies website enquiries with the client’s own questions and books good-fit leads straight into the CRM.',
    buyers: 'Service businesses with inbound enquiries', whenToSell: 'Sales staff spend time on unqualified enquiries or leads wait hours for a reply.', whenNotTo: 'Few enquiries per month or every lead is handled personally by design.',
    features: [F('Qualification question flow', 8), F('CRM record creation', 8), F('Meeting booking hand-off', 6, true), F('Lead summary email to sales', 4)],
    integrations: [HUBSPOT, EMAIL], clientInputs: ['Qualification criteria', 'CRM access', 'Sales owner'],
    directCosts: 0, monthlyRunning: 45, keywords: ['leads', 'enquiries', 'inquiries', 'sales', 'qualify', 'crm', 'hubspot', 'quote requests', 'b2b', 'demo requests', 'consultation'],
    architecture: ['Website chat widget', 'NitroStack MCP server (qualify, create lead tools)', 'HubSpot API', 'NitroCloud'],
    persona: 'Website visitor', steps: [
      { user: 'Do you handle commercial projects?', reply: 'We do. To point you to the right person: roughly what size is the project and when do you need it?' },
      { user: 'About 40 units, starting in March.', reply: 'That fits our commercial team. I’ve shared your details with {client} — would Tuesday or Thursday suit a call?', card: 'booking' },
      { reply: 'A qualified lead with a summary is created in HubSpot and the sales owner is emailed.', card: 'crm' },
    ] }),
  T({ id: 'enquiry-assistant', name: 'Customer Care & Enquiry Assistant', alias: { legal: 'Customer Care & Legal Enquiry Assistant' }, ...base('assistant', 'configurable', 'support'),
    pitch: 'Explains the firm’s services from approved content, helps visitors find the right service area, and turns real enquiries into complete service requests for the team.',
    buyers: 'Professional-services firms with many first-time enquiries', whenToSell: 'Prospective clients ask similar first questions, or enquiries arrive incomplete and need back-and-forth before anyone can respond.', whenNotTo: 'An existing assistant or intake process already answers and routes enquiries well — improve it instead of adding another.',
    features: [F('Approved service knowledge base', 6), F('Service-area guidance', 4), F('Enquiry intake and service request', 6), F('Hand-off to the right professional', 4), F('Website widget', 4), F('English and Spanish responses', 4, true)],
    integrations: [EMAIL], clientInputs: ['Approved service descriptions', 'Escalation contacts per practice area', 'What may and may not be answered'],
    directCosts: 0, monthlyRunning: 40, keywords: ['legal', 'lawyer', 'lawyers', 'law firm', 'enquiries', 'enquiry', 'inquiries', 'service request', 'consultation', 'practice area', 'professional services', 'immigration', 'contracts'],
    architecture: ['Website chat widget (NitroChat)', 'NitroStack MCP server (service lookup, create enquiry tools)', 'Approved service content', 'Email hand-off to the team', 'NitroCloud'],
    persona: 'Prospective client', steps: [
      { user: 'Do you provide immigration assistance for businesses relocating employees?', reply: '{client} lists immigration services, including visas and residence permits. I can’t give legal advice, but I can pass your request to the right professional.', card: 'service' },
      { user: 'Yes please — we are moving three engineers in March.', reply: 'Thanks. I’ve prepared a service request with your timeline and team size. A member of the team will reply with a service proposal.', card: 'request' },
      { reply: 'The team receives a complete request, tagged “Immigration”, with the visitor’s contact details. Fees and advice come from a professional, never from the assistant.' },
    ] }),
  T({ id: 'customer-support', name: 'Customer Support Assistant', ...base('assistant', 'one-click', 'support'),
    pitch: 'Answers repeat customer questions from approved help content and hands anything else to staff with context.',
    buyers: 'Any business with repetitive support questions', whenToSell: 'The same questions arrive daily and the answers already exist in an FAQ or help docs.', whenNotTo: 'Questions need account-specific data the client cannot share, or the helpdesk’s built-in AI already covers it.',
    features: [F('Knowledge import from help pages', 6), F('Answer with source links', 6), F('Human hand-off by email', 4), F('Helpdesk ticket creation', 8, true)],
    integrations: [EMAIL], clientInputs: ['Approved FAQ or help pages', 'Hand-off email'],
    directCosts: 0, monthlyRunning: 40, keywords: ['support', 'faq', 'questions', 'customer service', 'help desk', 'helpdesk', 'tickets', 'returns', 'shipping', 'order status', 'where is my order'],
    architecture: ['NitroChat widget', 'NitroStack MCP server (knowledge search tool)', 'NitroCloud'],
    persona: 'Customer', steps: [
      { user: 'What’s your return window?', reply: '{client} accepts returns within 30 days of delivery. Here’s the returns page.', card: 'source' },
      { user: 'My item arrived damaged.', reply: 'Sorry about that. I’ve passed this to the support team with your order details — they reply within one business day.', card: 'handoff' },
    ] }),
  T({ id: 'appointment-booking', name: 'Appointment Booking Assistant', ...base('assistant', 'configurable', 'time'),
    pitch: 'Lets customers ask about services and book an available slot without calling.',
    buyers: 'Clinics, salons, trades and professional services', whenToSell: 'Phones are busy with booking calls, or bookings are lost after hours.', whenNotTo: 'Their booking software already has a good self-serve page that customers use.',
    features: [F('Service and price questions', 6), F('Calendar availability lookup', 10), F('Booking confirmation', 6), F('Reminder messages', 4, true)],
    integrations: [CALENDAR, EMAIL], clientInputs: ['Service list', 'Calendar access', 'Booking rules'],
    directCosts: 0, monthlyRunning: 45, keywords: ['appointments', 'booking', 'bookings', 'clinic', 'dental', 'salon', 'schedule', 'calendar', 'reservations', 'phone calls'],
    architecture: ['Website chat widget', 'NitroStack MCP server (availability, book tools)', 'Calendar API', 'NitroCloud'],
    persona: 'Patient', steps: [
      { user: 'Can I get a cleaning next week?', reply: '{client} has Tuesday 9:30 or Thursday 2:00 available. Which suits you?', card: 'slots' },
      { user: 'Thursday please.', reply: 'Booked for Thursday at 2:00. A confirmation is on its way to your email.', card: 'confirm' },
    ] }),
  T({ id: 'employee-knowledge', name: 'Employee Knowledge Assistant', ...base('assistant', 'one-click', 'time'),
    pitch: 'Staff ask questions about policies and procedures and get answers with links to the source document.',
    buyers: 'Teams of 20+ with documented processes', whenToSell: 'New staff repeatedly ask colleagues where things are or how processes work.', whenNotTo: 'Documents are out of date or scattered — fix content first.',
    features: [F('Drive folder import', 6), F('Answers with citations', 6), F('Access limited to approved folders', 4), F('Slack / Teams access', 8, true)],
    integrations: [GDRIVE], clientInputs: ['Approved document folders', 'Admin contact'],
    directCosts: 0, monthlyRunning: 50, keywords: ['employees', 'staff', 'internal', 'policies', 'handbook', 'procedures', 'onboarding staff', 'knowledge', 'documents', 'sop'],
    architecture: ['NitroChat (internal)', 'NitroStack MCP server (document search tool)', 'Google Drive API (read-only)', 'NitroCloud'],
    persona: 'Employee', steps: [
      { user: 'How do I submit a mileage claim?', reply: 'Use the expenses form by the 25th of the month. Steps are on page 3 of the Finance Handbook.', card: 'source' },
    ] }),
  T({ id: 'product-advisory', name: 'Product Advisory Assistant', ...base('assistant', 'configurable', 'conversion'),
    pitch: 'Guides buyers through technical product choices using the client’s specifications and compatibility rules.',
    buyers: 'Specialty and B2B product sellers', whenToSell: 'Buyers need expert advice to choose correctly and sales staff answer the same comparisons.', whenNotTo: 'Simple products where filters are enough.',
    features: [F('Specification import', 10), F('Comparison answers', 8), F('Compatibility rules', 10), F('Quote request hand-off', 4, true)],
    integrations: [SHEETS], clientInputs: ['Product specifications', 'Compatibility rules', 'Sales contact'],
    directCosts: 0, monthlyRunning: 50, keywords: ['specifications', 'technical products', 'compare', 'comparison', 'advice', 'compatibility', 'industrial', 'equipment', 'parts'],
    architecture: ['Website chat widget', 'NitroStack MCP server (spec lookup, compare tools)', 'Specification sheet', 'NitroCloud'],
    persona: 'Buyer', steps: [
      { user: 'Which pump works with 2-inch lines at 40 psi?', reply: 'Two models from {client} match. The P-200 is quieter; the P-250 handles higher flow.', card: 'compare' },
    ] }),

  // 2. Workflow automation
  T({ id: 'document-processing', name: 'Document Processing', ...base('automation', 'configurable', 'processing'),
    pitch: 'Reads incoming forms, invoices or intake documents, extracts the agreed fields and flags exceptions for review.',
    buyers: 'Professional services, finance and operations teams', whenToSell: 'Staff re-type document data into another system every day.', whenNotTo: 'Volumes are small or documents are handwritten scans with poor quality.',
    features: [F('Document intake (email or upload)', 8), F('Field extraction rules', 14), F('Exception review queue', 10), F('Export to destination system', 10)],
    integrations: [GDRIVE, SHEETS], clientInputs: ['Sample documents', 'Field list', 'Destination system'],
    directCosts: 150, monthlyRunning: 80, keywords: ['documents', 'invoices', 'forms', 'intake', 'data entry', 'paperwork', 'pdf', 'extract', 're-typing', 'manual entry', 'applications'],
    architecture: ['Upload / email intake', 'NitroStack workflow (extract, validate, route)', 'Review widget', 'Destination system', 'NitroCloud'],
    persona: 'Operations team', steps: [
      { reply: 'New intake form received from {client}’s portal.', card: 'doc' },
      { reply: '9 of 10 fields extracted. "Policy number" is missing — sent to the review queue.', card: 'fields' },
      { reply: 'Reviewer fills one field; the record is exported to the destination system.', card: 'done' },
    ] }),
  T({ id: 'enquiry-routing', name: 'Enquiry Routing Automation', alias: { legal: 'Legal Enquiry Routing Automation' }, ...base('automation', 'configurable', 'processing'),
    pitch: 'Reads each incoming enquiry, suggests the service area and urgency, and routes it to the right person with a short summary.',
    buyers: 'Firms where staff sort and forward every enquiry by hand', whenToSell: 'Someone reads every enquiry to decide who should handle it, and enquiries wait while that happens.', whenNotTo: 'Volumes are low or one person handles every enquiry anyway.',
    features: [F('Enquiry classification', 8), F('Routing rules per service area', 6), F('Summary for the assigned professional', 4), F('Daily unassigned-enquiry digest', 4, true)],
    integrations: [EMAIL], clientInputs: ['Service areas and owners', 'Routing rules', 'Shared enquiry inbox'],
    directCosts: 0, monthlyRunning: 30, keywords: ['legal', 'routing', 'classify', 'enquiries', 'inbox', 'triage', 'practice area', 'manual intervention'],
    architecture: ['Shared enquiry inbox', 'NitroStack Workflows (classify, route)', 'Email notifications', 'NitroCloud'],
    persona: 'Coordinator', steps: [
      { reply: 'New enquiry: “We need to register our trademark in Colombia.” Suggested area: Intellectual property · Normal urgency.', card: 'route' },
      { reply: 'Routed to the IP coordinator with a three-line summary. The coordinator can change the area with one click.' },
    ] }),
  T({ id: 'lead-routing', name: 'Lead Routing and Follow-up', ...base('automation', 'configurable', 'leads'),
    pitch: 'Scores new leads, assigns the right owner and sends a first follow-up so no enquiry waits.',
    buyers: 'Sales teams with several reps or regions', whenToSell: 'Leads sit unassigned or follow-up is inconsistent.', whenNotTo: 'Their CRM workflows already route leads well.',
    features: [F('Lead scoring rules', 8), F('Owner assignment', 8), F('First follow-up email', 6), F('Stale lead reminders', 6, true)],
    integrations: [HUBSPOT, EMAIL], clientInputs: ['Routing rules', 'CRM access', 'Email templates'],
    directCosts: 0, monthlyRunning: 40, keywords: ['lead routing', 'follow-up', 'follow up', 'unassigned', 'sales reps', 'pipeline', 'crm', 'response time'],
    architecture: ['CRM webhook', 'NitroStack workflow (score, assign, notify)', 'HubSpot API', 'NitroCloud'],
    persona: 'Sales manager', steps: [
      { reply: 'New lead from {client}’s website: 120-person company, asks for pricing.', card: 'lead' },
      { reply: 'Scored “high”, assigned to the enterprise rep, and a personalised follow-up sent within 2 minutes.', card: 'done' },
    ] }),
  T({ id: 'customer-onboarding', name: 'Customer Onboarding', ...base('automation', 'configurable', 'time'),
    pitch: 'Tracks each new customer’s onboarding steps, chases missing items and tells account owners what is blocked.',
    buyers: 'Service and SaaS businesses with structured onboarding', whenToSell: 'Onboarding stalls on missing documents or forgotten steps.', whenNotTo: 'Fewer than a handful of new customers a month.',
    features: [F('Onboarding checklist model', 8), F('Missing-item reminders', 8), F('Owner digest', 6), F('Customer status page', 12, true)],
    integrations: [HUBSPOT, EMAIL], clientInputs: ['Onboarding steps', 'Owner list'],
    directCosts: 0, monthlyRunning: 40, keywords: ['onboarding', 'new customers', 'checklist', 'missing documents', 'kickoff', 'welcome'],
    architecture: ['NitroStack workflow (check, remind, digest)', 'CRM', 'Email', 'NitroCloud'],
    persona: 'Account manager', steps: [
      { reply: '3 new customers this week. One is waiting on a signed form for 4 days.', card: 'digest' },
      { reply: 'A polite reminder was sent and the owner is notified if nothing arrives in 2 days.' },
    ] }),
  T({ id: 'shopify-order-ops', name: 'Shopify Order Operations', shopify: true, ...base('automation', 'configurable', 'processing'),
    pitch: 'Finds problem orders — delayed, unfulfilled, address issues — and routes them to the right person with a suggested action.',
    buyers: 'Shopify stores with 500+ orders a month', whenToSell: 'Staff check orders manually to catch delays and exceptions.', whenNotTo: 'Low order volume or a 3PL already handles exceptions.',
    features: [F('Order exception rules', 10), F('Daily exception digest', 6), F('Customer delay notice drafts', 6), F('Slack alerts', 4, true)],
    integrations: [SHOPIFY, EMAIL], clientInputs: ['Shopify store access', 'Exception rules', 'Who handles what'],
    directCosts: 0, monthlyRunning: 40, keywords: ['shopify', 'orders', 'fulfilment', 'fulfillment', 'delayed', 'shipping', 'exceptions', 'unfulfilled', 'operations'],
    architecture: ['Shopify webhooks', 'NitroStack workflow (detect, classify, route)', 'Shopify Admin API', 'NitroCloud'],
    persona: 'Store operations', steps: [
      { reply: '14 orders at {client} unfulfilled for 3+ days. 3 have address validation issues.', card: 'digest' },
      { reply: 'Delay notices drafted for review; address issues assigned to customer service.', card: 'done' },
    ] }),
  T({ id: 'support-tickets', name: 'Support Ticket Automation', ...base('automation', 'configurable', 'support'),
    pitch: 'Categorises incoming tickets, drafts replies from approved answers and escalates urgent ones.',
    buyers: 'Support teams using a helpdesk', whenToSell: 'Agents spend time triaging and writing the same replies.', whenNotTo: 'The helpdesk’s native AI add-on is already in use.',
    features: [F('Ticket categorisation', 8), F('Reply drafts from approved answers', 10), F('Urgency escalation', 6), F('Weekly topic report', 4, true)],
    integrations: [HELPDESK], clientInputs: ['Helpdesk access', 'Approved answers', 'Escalation rules'],
    directCosts: 0, monthlyRunning: 50, keywords: ['tickets', 'zendesk', 'freshdesk', 'helpdesk', 'triage', 'support team', 'backlog'],
    architecture: ['Helpdesk webhook', 'NitroStack workflow (classify, draft, escalate)', 'Helpdesk API', 'NitroCloud'],
    persona: 'Support agent', steps: [
      { reply: 'Ticket tagged “Billing — refund” and a reply drafted from the refund policy.', card: 'draft' },
      { reply: 'Agent edits one line and sends. Urgent outage tickets skip the queue.' },
    ] }),
  T({ id: 'reporting', name: 'Reporting Automation', ...base('automation', 'configurable', 'time'),
    pitch: 'Builds the weekly management report from existing systems and writes a plain-language summary.',
    buyers: 'Owners and managers who compile reports by hand', whenToSell: 'Someone spends hours each week copying numbers into a report.', whenNotTo: 'They already use a BI tool with scheduled reports.',
    features: [F('Data source connections', 12), F('Report template', 8), F('Narrative summary', 6), F('Scheduled delivery', 4)],
    integrations: [SHEETS, DB], clientInputs: ['Current report example', 'Data access'],
    directCosts: 0, monthlyRunning: 35, keywords: ['reports', 'reporting', 'weekly report', 'kpi', 'dashboard', 'spreadsheet', 'management report'],
    architecture: ['NitroStack workflow (collect, compute, summarise)', 'Sheets / database', 'Email', 'NitroCloud'],
    persona: 'Managing director', steps: [{ reply: 'Monday 8:00 — {client} weekly report: revenue up 6%, two overdue projects, summary attached.', card: 'report' }] }),
  T({ id: 'approvals', name: 'Approval Automation', ...base('automation', 'configurable', 'processing'),
    pitch: 'Routes requests — purchases, discounts, leave — to the right approver and records decisions.',
    buyers: 'Growing teams with email-based approvals', whenToSell: 'Approvals get lost in email or there is no record of who approved what.', whenNotTo: 'An ERP or HR system already enforces approvals.',
    features: [F('Request form', 6), F('Approval rules', 8), F('Approve from email', 8), F('Audit log', 4)],
    integrations: [EMAIL, SHEETS], clientInputs: ['Approval rules', 'Approver list'],
    directCosts: 0, monthlyRunning: 30, keywords: ['approvals', 'approve', 'purchase requests', 'discount', 'sign-off', 'authorisation'],
    architecture: ['Request form', 'NitroStack workflow (route, remind, log)', 'Email', 'NitroCloud'],
    persona: 'Finance lead', steps: [{ reply: 'Purchase request $2,400 from the design team — routed to the finance lead. Approved in one click; logged.', card: 'approve' }] }),

  // 3. Interactive applications
  T({ id: 'dealer-portal', name: 'B2B Dealer Portal', ...base('app', 'custom', 'time'),
    pitch: 'A portal where dealers check price lists, stock and order status, and ask questions in plain language.',
    buyers: 'Manufacturers and distributors with dealer networks', whenToSell: 'Dealers phone or email for stock and order updates daily.', whenNotTo: 'The ERP vendor’s portal is already adopted.',
    features: [F('Dealer sign-in', 10), F('Price list and stock lookup', 16), F('Order status', 12), F('Assistant for dealer questions', 12), F('Reorder requests', 12, true)],
    integrations: [ERP], clientInputs: ['ERP access', 'Dealer list', 'Price rules'],
    directCosts: 300, monthlyRunning: 120, keywords: ['dealers', 'distributors', 'wholesale', 'b2b portal', 'manufacturer', 'stock', 'price list', 'resellers'],
    architecture: ['Interactive MCP App (portal UI)', 'NitroStack MCP server (stock, order tools)', 'Custom ERP connector', 'NitroCloud'],
    persona: 'Dealer', steps: [
      { user: 'Stock of model X40 in the east warehouse?', reply: '120 units at {client}’s east warehouse. Your dealer price is $412.', card: 'stock' },
      { user: 'Where is order 5521?', reply: 'Shipped yesterday, arriving Thursday.', card: 'status' },
    ] }),
  T({ id: 'status-portal', name: 'Order and Service Status Portal', alias: { legal: 'Client Service Status Portal' }, ...base('app', 'configurable', 'support'),
    pitch: 'Customers check order or service status themselves instead of calling.',
    buyers: 'Logistics, repair and service businesses', whenToSell: '“Where is my order / job?” is a top reason customers call.', whenNotTo: 'Status data is not recorded anywhere digital.',
    features: [F('Lookup by reference', 10), F('Status timeline', 10), F('Exception explanations', 8), F('Notifications', 8, true)],
    integrations: [CUSTOM_API], clientInputs: ['Status data source', 'Status definitions'],
    directCosts: 100, monthlyRunning: 70, keywords: ['tracking', 'status', 'where is my', 'shipments', 'logistics', 'delivery', 'repairs', 'service status', 'carrier', 'dispatch'],
    architecture: ['Interactive MCP App (status UI)', 'NitroStack MCP server (status lookup tool)', 'Client API', 'NitroCloud'],
    persona: 'Customer', steps: [{ user: 'Tracking SW-88213', reply: 'Out for delivery — expected 2–4 pm. Delayed earlier by weather at the hub.', card: 'timeline' }] }),
  T({ id: 'quote-builder', name: 'Interactive Quote Builder', ...base('app', 'configurable', 'leads'),
    pitch: 'Prospects build an indicative quote from the client’s pricing rules and submit it to sales.',
    buyers: 'Trades, manufacturing and service providers', whenToSell: 'Quotes take days and many prospects never hear back.', whenNotTo: 'Every quote is bespoke and needs a site visit.',
    features: [F('Pricing rule model', 14), F('Step-by-step quote UI', 14), F('Quote summary PDF', 6), F('CRM submission', 6)],
    integrations: [HUBSPOT], clientInputs: ['Pricing rules', 'Options list'],
    directCosts: 0, monthlyRunning: 50, keywords: ['quotes', 'quote', 'estimate', 'pricing calculator', 'proposal requests', 'installation'],
    architecture: ['Interactive MCP App (quote UI)', 'NitroStack MCP server (price tool)', 'CRM', 'NitroCloud'],
    persona: 'Prospect', steps: [{ user: 'Quote for 3 office rooms, carpet tiles.', reply: 'Indicative quote: $4,850 installed. Sent to {client}’s sales team for confirmation.', card: 'quote' }] }),
  T({ id: 'configurator', name: 'Product Configurator', shopify: true, ...base('app', 'custom', 'conversion'),
    pitch: 'Customers configure a product with valid options and see price and lead time update instantly.',
    buyers: 'Made-to-order and customisable product sellers', whenToSell: 'Many options create invalid orders or long email back-and-forth.', whenNotTo: 'Few options — standard variants are enough.',
    features: [F('Option and rule model', 16), F('Configurator UI', 18), F('Price and lead time', 8), F('Add to cart / quote', 8)],
    integrations: [SHOPIFY], clientInputs: ['Option rules', 'Prices and lead times'],
    directCosts: 200, monthlyRunning: 60, keywords: ['custom', 'configure', 'made to order', 'options', 'personalised', 'bespoke products'],
    architecture: ['Interactive MCP App', 'NitroStack MCP server (validate, price tools)', 'Shopify cart', 'NitroCloud'],
    persona: 'Customer', steps: [{ user: 'Oak table, 180 cm, black legs.', reply: 'Valid configuration — $1,640, ships in 4 weeks.', card: 'config' }] }),
  T({ id: 'ops-interface', name: 'Employee Operations Interface', ...base('app', 'custom', 'time'),
    pitch: 'One screen where staff ask for and update operational data across systems in plain language.',
    buyers: 'Operations teams using several systems', whenToSell: 'Staff switch between many tools to answer simple operational questions.', whenNotTo: 'One system already covers the job well.',
    features: [F('Unified search across systems', 16), F('Action buttons with confirmation', 14), F('Role-based access', 10), F('Activity log', 6)],
    integrations: [DB, CUSTOM_API], clientInputs: ['Systems list', 'Roles'],
    directCosts: 200, monthlyRunning: 90, keywords: ['operations', 'multiple systems', 'internal tool', 'back office', 'warehouse', 'dispatch', 'admin panel'],
    architecture: ['Interactive MCP App', 'NitroStack MCP server (per-system tools)', 'Database + client API', 'NitroCloud'],
    persona: 'Operations staff', steps: [{ user: 'Which jobs are late today?', reply: '4 late jobs. Reassign job 203 to the north team?', card: 'actions' }] }),
  T({ id: 'account-portal', name: 'Customer Account Portal', ...base('app', 'custom', 'support'),
    pitch: 'Customers see invoices, documents and service history and ask account questions in one place.',
    buyers: 'Subscription and service businesses', whenToSell: 'Account questions and document requests take staff time.', whenNotTo: 'Their billing tool’s portal already covers it.',
    features: [F('Customer sign-in', 10), F('Invoices and documents', 12), F('Service history', 10), F('Account assistant', 12)],
    integrations: [DB], clientInputs: ['Account data source', 'Document storage'],
    directCosts: 150, monthlyRunning: 80, keywords: ['customer portal', 'account', 'invoices', 'billing questions', 'subscription', 'self-service'],
    architecture: ['Interactive MCP App', 'NitroStack MCP server (account tools)', 'Database', 'NitroCloud'],
    persona: 'Customer', steps: [{ user: 'Can I get last month’s invoice?', reply: 'Here’s invoice #1042 from {client}, paid on the 3rd.', card: 'invoice' }] }),

  // 4. AI enablement & MCP integrations
  T({ id: 'knowledge-mcp', name: 'Service Knowledge MCP Server', alias: { legal: 'Legal Knowledge & Service Integration' }, ...base('integration', 'configurable', 'access'),
    pitch: 'Makes approved service information and selected request tools available to ChatGPT, Claude and other MCP-capable assistants.',
    buyers: 'Firms whose clients already use AI assistants', whenToSell: 'Clients or staff already ask AI assistants about the firm’s services and get generic answers.', whenNotTo: 'The firm has no approved, current service content yet.',
    features: [F('Approved content as MCP resources', 8), F('Service lookup tool', 6), F('Create-enquiry tool with permissions', 8), F('Usage logging', 4)],
    integrations: [EMAIL], clientInputs: ['Approved service content', 'Which actions AI assistants may take'],
    directCosts: 0, monthlyRunning: 35, keywords: ['mcp', 'chatgpt', 'claude', 'knowledge', 'legal', 'services'],
    architecture: ['ChatGPT / Claude (MCP clients)', 'NitroStack MCP server (resources + tools)', 'Approved service content', 'NitroCloud'],
    persona: 'Assistant user', steps: [
      { user: 'Which firms in Santo Domingo help with trademark registration?', reply: 'Using {client}’s approved service information: trademark registration is offered under Intellectual property. Want me to start an enquiry?', card: 'service' },
    ] }),
  T({ id: 'saas-to-chatgpt', name: 'SaaS to ChatGPT', ...base('integration', 'configurable', 'access'),
    pitch: 'Makes a client’s software product usable from ChatGPT and Claude through an MCP server and app.',
    buyers: 'SaaS companies with an API', whenToSell: 'Their customers already use AI assistants and the product has a usable API.', whenNotTo: 'No public or internal API exists yet.',
    features: [F('MCP server for core API actions', 16), F('Interactive result widgets', 12), F('Authentication', 10), F('Directory listing preparation', 6, true)],
    integrations: [CUSTOM_API], clientInputs: ['API documentation', 'Test account', 'Priority actions'],
    directCosts: 0, monthlyRunning: 60, keywords: ['saas', 'software product', 'api', 'chatgpt', 'claude', 'app directory', 'platform'],
    architecture: ['NitroStack MCP server (SDK)', 'Interactive widgets (MCP App)', 'Client API', 'NitroCloud'],
    persona: 'ChatGPT user', steps: [{ user: '@{client} show my open projects', reply: 'Calling {client} → list_projects. 3 open projects shown in an interactive card.', card: 'widget' }] }),
  T({ id: 'crm-integration', name: 'CRM Integration', ...base('integration', 'configurable', 'time'),
    pitch: 'Lets the client’s team query and update their CRM from an AI assistant safely.',
    buyers: 'Sales teams on HubSpot or Salesforce', whenToSell: 'Reps avoid updating the CRM or spend time searching records.', whenNotTo: 'The CRM vendor’s own AI assistant is already licensed and adopted.',
    features: [F('Read tools (contacts, deals)', 10), F('Update tools with confirmation', 10), F('Permission scoping', 6), F('Usage log', 4)],
    integrations: [HUBSPOT, SALESFORCE], clientInputs: ['CRM admin access', 'Allowed actions'],
    directCosts: 0, monthlyRunning: 40, keywords: ['crm', 'hubspot', 'salesforce', 'sales team', 'pipeline updates', 'records'],
    architecture: ['NitroStack MCP server', 'CRM API', 'NitroCloud'], persona: 'Sales rep',
    steps: [{ user: 'Move the Acme deal to proposal sent', reply: 'Confirm: update deal “Acme renewal” stage → Proposal sent?', card: 'confirm' }] }),
  T({ id: 'erp-integration', name: 'ERP Integration', ...base('integration', 'custom', 'time'),
    pitch: 'Gives staff safe, read-mostly AI access to ERP data such as stock, orders and invoices.',
    buyers: 'Manufacturers and distributors', whenToSell: 'Simple ERP questions need a specialist or a report request.', whenNotTo: 'ERP has no API access or the client cannot grant it.',
    features: [F('ERP connector', 24), F('Read tools', 12), F('Write tools with approval', 12, true), F('Access controls', 8)],
    integrations: [ERP], clientInputs: ['ERP API user', 'Data scope'],
    directCosts: 400, monthlyRunning: 90, keywords: ['erp', 'netsuite', 'sap', 'odoo', 'inventory', 'stock', 'invoices', 'manufacturing'],
    architecture: ['NitroStack MCP server', 'Custom ERP connector', 'NitroCloud'], persona: 'Planner',
    steps: [{ user: 'Stock of part 7741 across sites?', reply: 'North 340, South 25 (below reorder point).', card: 'table' }] }),
  T({ id: 'shopify-mcp', name: 'Shopify Custom MCP', shopify: true, ...base('integration', 'configurable', 'time'),
    pitch: 'An MCP server so the merchant’s team can ask about products, orders and customers from ChatGPT or Claude.',
    buyers: 'Shopify merchants with operations staff', whenToSell: 'Staff run the same Shopify admin searches many times a day.', whenNotTo: 'Shopify’s own AI tools already cover their questions.',
    features: [F('Product and order tools', 12), F('Customer lookup', 6), F('Inventory alerts', 6, true), F('Staff permissions', 6)],
    integrations: [SHOPIFY], clientInputs: ['Shopify store access', 'Staff list'],
    directCosts: 0, monthlyRunning: 35, keywords: ['shopify', 'merchant', 'store staff', 'orders', 'inventory', 'admin'],
    architecture: ['NitroStack MCP server', 'Shopify Admin API', 'NitroCloud'], persona: 'Store manager',
    steps: [{ user: 'Best sellers this week with under 10 in stock?', reply: '3 products at {client} — reorder suggested for the oak side table.', card: 'table' }] }),
  T({ id: 'database-integration', name: 'Database Integration', ...base('integration', 'configurable', 'time'),
    pitch: 'Safe, read-only natural-language access to an approved database schema.',
    buyers: 'Teams with data in Postgres or MySQL', whenToSell: 'Managers wait on someone technical for simple data questions.', whenNotTo: 'Sensitive data that cannot leave a restricted network.',
    features: [F('Schema mapping', 8), F('Read-only query tools', 10), F('Saved questions', 6, true), F('Query log', 4)],
    integrations: [DB], clientInputs: ['Read-only database user', 'Approved tables'],
    directCosts: 0, monthlyRunning: 40, keywords: ['database', 'sql', 'postgres', 'mysql', 'data questions', 'analytics'],
    architecture: ['NitroStack MCP server', 'Read-only database user', 'NitroCloud'], persona: 'Manager',
    steps: [{ user: 'How many new customers last month by region?', reply: 'North 42, South 31, West 18. Query logged.', card: 'table' }] }),
  T({ id: 'custom-api-mcp', name: 'Custom API to MCP', ...base('integration', 'custom', 'time'),
    pitch: 'Wraps any documented internal or partner API as MCP tools an AI assistant can use.',
    buyers: 'Businesses with internal systems and an API', whenToSell: 'A specific system is the bottleneck for questions or updates.', whenNotTo: 'The API is undocumented or unstable.',
    features: [F('API analysis', 6), F('MCP tools for priority endpoints', 16), F('Auth handling', 8), F('Tests', 6)],
    integrations: [CUSTOM_API], clientInputs: ['API docs', 'Test credentials'],
    directCosts: 0, monthlyRunning: 40, keywords: ['api', 'internal system', 'integration', 'legacy', 'tracking api', 'carrier api'],
    architecture: ['NitroStack MCP server', 'Client API', 'NitroCloud'], persona: 'Staff member',
    steps: [{ user: 'Check status of job 4410', reply: 'Calling {client} API → get_job. Job 4410 is awaiting parts.', card: 'widget' }] }),
];

/** Commercial name in the client's context (e.g. legal services). */
export const nameIn = (t: Template | undefined, kind?: string) => (t && kind && t.alias?.[kind]) || t?.name || '';
export const templateById = (id: string | null | undefined) => templates.find(t => t.id === id);
export const categoryName = (c: Category) => categories.find(x => x.id === c)!.name;
export const deliveryLabel: Record<Delivery, string> = {
  'one-click': 'One-click simulation',
  configurable: 'Configure & deploy',
  custom: 'Custom build',
};
export const deliveryHelp: Record<Delivery, string> = {
  'one-click': 'Verify configuration and client authorization, then run a simulated template deployment.',
  configurable: 'Template foundation plus client-specific configuration and light development.',
  custom: 'Template provides the pattern; meaningful custom development is required.',
};
export const templateHours = (t: Template) => t.features.reduce((s, f) => s + f.hours, 0);

/** Platforms a template works with — a filter, not a classification. */
export const ecosystems = ['Shopify', 'HubSpot', 'Salesforce', 'Google Workspace', 'Zendesk', 'ERP', 'Custom API'] as const;
export const ecosystemsOf = (t: Template): string[] => [...new Set(t.integrations.map(i => /shopify/i.test(i.name) ? 'Shopify' : /hubspot/i.test(i.name) ? 'HubSpot' : /salesforce/i.test(i.name) ? 'Salesforce' : /google|drive|sheets|calendar/i.test(i.name) ? 'Google Workspace' : /zendesk|freshdesk/i.test(i.name) ? 'Zendesk' : /erp/i.test(i.name) ? 'ERP' : /api|postgres/i.test(i.name) ? 'Custom API' : '').filter(Boolean))];
