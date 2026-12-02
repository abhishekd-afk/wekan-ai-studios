import { templateById, type Template } from './catalogue';
import type { Kind, Product } from './discovery';

export type Chip = { label: string; action: string };
export type Widget =
  | { type: 'slots'; title: string; slots: { label: string; detail: string; action: string }[] }
  | { type: 'confirm'; title: string; lines: [string, string][]; confirm: Chip; cancel: Chip }
  | { type: 'done'; title: string; lines: [string, string][]; note: string }
  | { type: 'products'; products: (Product & { action?: string })[]; source: string; showStock: boolean }
  | { type: 'compare'; columns: string[]; rows: [string, ...string[]][] }
  | { type: 'cart'; items: { title: string; price: string }[]; note: string }
  | { type: 'sources'; sources: { title: string; excerpt: string }[] }
  | { type: 'table'; title: string; columns: string[]; rows: { cells: string[]; tone?: 'ok' | 'muted' | 'flag' }[]; note?: string }
  | { type: 'draft'; to: string; subject: string; body: string; note: string }
  | { type: 'checklist'; title: string; items: { label: string; done: boolean }[] }
  | { type: 'metrics'; title: string; rows: { label: string; value: string; change: string; flag?: boolean }[]; source: string }
  | { type: 'route'; title: string; steps: { who: string; status: string; active?: boolean }[] }
  | { type: 'notice'; text: string; capability: string };
export type Msg = { id: number; from: 'user' | 'bot'; text: string; widget?: Widget; chips?: Chip[]; spent?: boolean };
export type DemoClient = { name: string; host: string; kind: Kind; products?: Product[]; productSource?: string };
export type DemoContext = { t: Template; client: DemoClient; caps: string[]; assistantName: string; approval: boolean };
export type DemoState = { messages: Msg[]; memory: Record<string, string | number | boolean> };

type Memory = DemoState['memory'];
type Script = {
  greeting: (c: DemoContext) => string;
  starters: (c: DemoContext) => Chip[];
  intents: [RegExp, string][];
  handle: (c: DemoContext, m: Memory, action: string, arg: string) => Omit<Msg, 'id' | 'from'>[];
  tour: { action: string; label: string; caption: string }[];
};

let sequence = 0;
const bot = (text: string, widget?: Widget, chips?: Chip[]) => ({ text, widget, chips });
const has = (c: DemoContext, cap: string) => c.t.capabilities.some(x => x.id === cap && (x.core || c.caps.includes(cap)));
const capName = (c: DemoContext, cap: string) => c.t.capabilities.find(x => x.id === cap)?.name ?? cap;
const off = (c: DemoContext, cap: string, fallback: string, chips?: Chip[]) =>
  bot(fallback, { type: 'notice', capability: cap, text: capName(c, cap) + ' isn’t included in this configuration.' }, chips);

/** Consequential actions wait for confirmation unless the configuration turns approval off. */
function gate(c: DemoContext, m: Memory, key: string, title: string, lines: [string, string][], done: Omit<Msg, 'id' | 'from'>) {
  if (!c.approval) return [{ ...done, text: done.text + ' It ran straight away because confirmation is switched off.' }];
  m['pending:' + key] = JSON.stringify(done);
  return [bot('Please check this before I go ahead.', { type: 'confirm', title, lines, confirm: { label: 'Confirm', action: 'confirm:' + key }, cancel: { label: 'Not now', action: 'cancel:' + key } })];
}

const vocab: Record<Kind, { services: [string, string][]; staff: [string, string]; person: string; noun: string }> = {
  beauty: { services: [['Haircut', '45 min'], ['Colour', '2 h'], ['Blow-dry', '30 min']], staff: ['Maya', 'Jonah'], person: 'client', noun: 'visit' },
  health: { services: [['New patient check-up', '45 min'], ['Hygiene appointment', '30 min'], ['Consultation', '20 min']], staff: ['Dr Patel', 'Dr Kim'], person: 'patient', noun: 'appointment' },
  home: { services: [['Free quote visit', '30 min'], ['Repair call-out', '1 h'], ['Installation survey', '45 min']], staff: ['Sam', 'Priya'], person: 'customer', noun: 'visit' },
  professional: { services: [['Initial consultation', '30 min'], ['Project discovery call', '45 min'], ['Site visit', '1 h']], staff: ['Alex', 'Jordan'], person: 'client', noun: 'consultation' },
  retail: { services: [['Product consultation', '20 min'], ['In-store appointment', '30 min'], ['Call back', '10 min']], staff: ['Alex', 'Sam'], person: 'customer', noun: 'appointment' },
  organization: { services: [['Discovery call', '30 min'], ['Demo', '45 min'], ['Call back', '10 min']], staff: ['Alex', 'Jordan'], person: 'customer', noun: 'call' },
  general: { services: [['Consultation', '30 min'], ['Call back', '10 min'], ['Visit', '45 min']], staff: ['Alex', 'Sam'], person: 'customer', noun: 'appointment' },
};

const sampleCatalogue: Product[] = [
  { title: 'Trail 16 Daypack', price: '$69.00', available: true, detail: '16 L · 540 g · hip belt' },
  { title: 'Ridge 22 Daypack', price: '$95.00', available: true, detail: '22 L · 780 g · rain cover' },
  { title: 'Summit 30 Pack', price: '$139.00', available: false, detail: '30 L · 1.1 kg · frame sheet' },
  { title: 'Insulated Bottle 750 ml', price: '$32.00', available: true, detail: 'Keeps cold 24 h' },
];

const leads: Script = {
  greeting: c => `Hi, I’m ${c.assistantName}. I can answer questions about ${c.client.name} and get you booked in.`,
  starters: c => [{ label: `Book a ${vocab[c.client.kind].services[0][0].toLowerCase()}`, action: 'book' }, { label: 'What do you offer?', action: 'services' }, { label: 'How much does it cost?', action: 'quote' }],
  intents: [[/book|appointment|schedule|availab|slot|saturday|monday|tomorrow/i, 'book'], [/price|cost|quote|how much|fee/i, 'quote'], [/offer|services?|menu|treatments?|do you do/i, 'services'], [/change|reschedul|cancel|move my/i, 'reschedule'], [/human|person|someone|call me|speak/i, 'human']],
  handle(c, m, action, arg) {
    const v = vocab[c.client.kind];
    const service = String(m.service || v.services[0][0]);
    if (action === 'services') return [bot(`Here’s what ${c.client.name} offers. Sample services — the real list comes from the client.`, { type: 'table', title: 'Services', columns: ['Service', 'Length'], rows: v.services.map(([s, d]) => ({ cells: [s, d] })) }, v.services.map(([s]) => ({ label: 'Book ' + s.toLowerCase(), action: 'book:' + s })))];
    if (action === 'book') {
      if (arg) m.service = arg;
      if (!m.visited) return [bot(`Happy to help with a ${String(m.service || service).toLowerCase()}. Have you ${c.client.kind === 'health' ? 'been a patient here' : 'been with us'} before?`, undefined, [{ label: 'First time', action: 'visited:new' }, { label: 'I’ve been before', action: 'visited:returning' }])];
      action = 'slots';
    }
    if (action === 'visited') { m.visited = arg; action = 'slots'; }
    if (action === 'slots') {
      if (!has(c, 'book')) return [off(c, 'book', `Thanks. I can’t book online here, so I’ve passed your details to ${v.staff[0]}, who will call you to arrange a time.`)];
      return [bot(`${m.visited === 'new' ? 'Welcome! ' : ''}These times are free for a ${String(m.service || service).toLowerCase()}:`, { type: 'slots', title: 'Sample availability', slots: [['Sat 10:30', v.staff[0]], ['Sat 13:00', v.staff[1]], ['Mon 09:00', v.staff[0]]].map(([label, who], i) => ({ label, detail: 'with ' + who, action: 'slot:' + i })) })];
    }
    if (action === 'slot') {
      const slot = [['Sat 10:30', v.staff[0]], ['Sat 13:00', v.staff[1]], ['Mon 09:00', v.staff[0]]][Number(arg) || 0];
      const lines: [string, string][] = [['Service', String(m.service || service)], ['When', slot[0]], ['With', slot[1]], ['Customer', m.visited === 'new' ? 'New ' + v.person : 'Returning ' + v.person]];
      const after: [string, string][] = [...lines];
      if (has(c, 'route')) after.push(['Routed to', slot[1]]);
      if (has(c, 'crm')) after.push(['CRM', m.visited === 'new' ? 'New contact created' : 'Existing contact updated']);
      return gate(c, m, 'booking', 'Confirm booking', lines, bot(`You’re booked in for ${slot[0]} with ${slot[1]}.`, { type: 'done', title: 'Booking confirmed', lines: after, note: 'Sample booking. No real calendar or CRM was changed.' }, [{ label: 'Change my booking', action: 'reschedule' }]));
    }
    if (action === 'quote') {
      m.qualified = true;
      return [bot(`Prices depend on what you need. A couple of quick questions so ${v.staff[0]} can give you an accurate answer: what’s it for, and when would you like to start?`, undefined, [{ label: 'Something soon', action: 'qualify:soon' }, { label: 'Just researching', action: 'qualify:later' }])];
    }
    if (action === 'qualify') {
      const ready = arg === 'soon';
      const rows = [{ cells: ['Intent', ready ? 'Ready within a month' : 'Researching'] }, { cells: ['Fit', 'Matches ' + v.services[0][0].toLowerCase()] }, { cells: ['Score', ready ? 'Qualified · high' : 'Nurture · low'], tone: ready ? 'ok' as const : 'muted' as const }];
      if (has(c, 'route')) rows.push({ cells: ['Assigned to', ready ? v.staff[0] : 'Follow-up list'] });
      return [bot(ready ? `Thanks. You’re a good fit for a ${v.services[0][0].toLowerCase()}. The fastest next step is to book one.` : 'No problem. I’ve noted your interest so the team can follow up with useful information.', { type: 'table', title: 'Lead summary for the team', columns: ['', ''], rows, note: has(c, 'crm') ? 'Saved to the CRM (sample).' : 'CRM update isn’t included in this configuration.' }, ready ? [{ label: 'Book now', action: 'book' }] : undefined)];
    }
    if (action === 'reschedule' || action === 'human') return [bot(`I’ve passed this to the front desk at ${c.client.name}. ${v.staff[0]} will reply during opening hours.`, { type: 'done', title: 'Handed to a person', lines: [['Assigned to', has(c, 'route') ? v.staff[0] : 'Shared inbox'], ['Context', 'Full conversation attached']], note: 'Sample handoff. No message was sent.' })];
    return [];
  },
  tour: [
    { action: 'book', label: 'Book an appointment', caption: 'A visitor asks to book outside opening hours.' },
    { action: 'visited:new', label: 'First time', caption: 'The assistant qualifies them with the client’s own question.' },
    { action: 'slot:0', label: 'Sat 10:30', caption: 'It offers free slots from the client’s calendar.' },
    { action: 'confirm:booking', label: 'Confirm', caption: 'The customer confirms; the booking and CRM record are created.' },
  ],
};

const stopwords = new Set(['show', 'find', 'want', 'need', 'looking', 'something', 'with', 'that', 'for', 'the', 'and', 'please', 'have', 'you', 'any', 'some', 'what', 'products', 'product', 'popular', 'can', 'get', 'buy', 'best']);

const shopify: Script = {
  greeting: c => `${c.client.name} is connected. Ask about products and I’ll show you what fits.`,
  starters: () => [{ label: 'Show me popular products', action: 'browse' }, { label: 'Compare the top two', action: 'compare' }, { label: 'Add one to my cart', action: 'cart' }],
  intents: [[/compare|difference|versus|vs\.?|better/i, 'compare'], [/cart|buy|checkout|order/i, 'cart'], [/stock|availab|in stock|sold out/i, 'stock']],
  handle(c, m, action, arg) {
    const catalogue = c.client.products?.length ? c.client.products : sampleCatalogue;
    const source = c.client.products?.length ? c.client.productSource ?? 'Store catalogue' : 'Sample catalogue — connect the store to use real products';
    const showStock = has(c, 'availability');
    const cards = (list: Product[]) => list.slice(0, 3).map(p => ({ ...p, action: 'add:' + catalogue.indexOf(p) }));
    if (action === 'browse' || action === 'search') {
      const words = arg.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && !stopwords.has(w));
      const hits = words.length ? catalogue.filter(p => words.some(w => (p.title + ' ' + (p.detail ?? '')).toLowerCase().includes(w))) : [];
      const list = hits.length ? hits : catalogue;
      const lead = !words.length ? `Here are some products from ${c.client.name}:` : hits.length ? `I found ${hits.length} match${hits.length === 1 ? '' : 'es'} in ${c.client.name}’s catalogue:` : `Nothing in the catalogue matches “${arg}” exactly. These are the closest options:`;
      return [bot(lead, { type: 'products', products: cards(list), source, showStock }, [{ label: 'Compare the top two', action: 'compare' }])];
    }
    if (action === 'compare') {
      const [a, b] = catalogue;
      if (!b) return [bot('There’s only one product in this catalogue to show.', { type: 'products', products: cards(catalogue), source, showStock })];
      const rows: [string, ...string[]][] = [['Price', a.price || '—', b.price || '—'], ['Details', a.detail ?? '—', b.detail ?? '—']];
      if (showStock) rows.push(['Availability', a.available === false ? 'Sold out' : 'In stock', b.available === false ? 'Sold out' : 'In stock']);
      return [bot(`${a.title} and ${b.title}, side by side:`, { type: 'compare', columns: ['', a.title, b.title], rows }, [{ label: 'Add ' + a.title + ' to cart', action: 'add:0' }])];
    }
    if (action === 'stock') {
      if (!showStock) return [off(c, 'availability', 'I can show products, but live stock levels aren’t part of this app.')];
      const out = catalogue.filter(p => p.available === false);
      return [bot(out.length ? `${out.length} product${out.length === 1 ? ' is' : 's are'} sold out right now. Everything else is in stock.` : 'Everything shown is in stock.', { type: 'products', products: cards(catalogue), source, showStock })];
    }
    if (action === 'cart' || action === 'add') {
      const index = action === 'add' ? Number(arg) : catalogue.findIndex(p => p.available !== false);
      const product = catalogue[index] ?? catalogue[0];
      if (!has(c, 'cart')) return [off(c, 'cart', `Cart handoff isn’t part of this app, so shoppers continue on ${c.client.name}’s product page.`)];
      if (showStock && product.available === false) return [bot(`${product.title} is sold out, so I can’t add it. Want something similar?`, undefined, [{ label: 'Show alternatives', action: 'browse' }])];
      m.cart = (Number(m.cart) || 0) + 1;
      return [bot(`Added ${product.title}. You’ll finish on ${c.client.name}’s own checkout.`, { type: 'cart', items: [{ title: product.title, price: product.price }], note: 'Sample cart. Checkout links are created only when the store is connected.' })];
    }
    return [];
  },
  tour: [
    { action: 'browse', label: 'Show me popular products', caption: 'A shopper asks ChatGPT for products; the app answers from the store’s catalogue.' },
    { action: 'compare', label: 'Compare the top two', caption: 'Interactive widgets compare products on real attributes.' },
    { action: 'add:0', label: 'Add the first one to my cart', caption: 'The shopper adds to cart and continues on the store’s checkout.' },
  ],
};

const knowledge: Script = {
  greeting: c => `Hi, I’m ${c.assistantName}. Ask me anything covered by ${c.client.name}’s approved documents.`,
  starters: () => [{ label: 'What can I expense on a work trip?', action: 'expense' }, { label: 'I’ve lost VPN access', action: 'access' }, { label: 'Book a meeting with IT', action: 'meeting' }],
  intents: [[/expense|travel|trip|receipt|per diem|meal/i, 'expense'], [/vpn|access|password|login|locked|laptop/i, 'access'], [/meet|calendar|book/i, 'meeting'], [/salary|pay band|compensation|bonus/i, 'restricted'], [/update|change my|phone|address|record/i, 'record'], [/holiday|leave|vacation|pto/i, 'leave']],
  handle(c, m, action) {
    const doc = (name: string) => c.client.name + ' ' + name;
    if (action === 'expense') return [bot('Meals up to $45 a day and economy travel are covered. Keep itemized receipts and submit within 30 days.', { type: 'sources', sources: [{ title: doc('Travel & Expenses Policy · §2.1'), excerpt: 'Meal expenses are reimbursed up to $45 per day with itemized receipts.' }, { title: doc('Travel & Expenses Policy · §3.4'), excerpt: 'Claims must be submitted within 30 days of travel.' }] }, [{ label: 'What about salary bands?', action: 'restricted' }])];
    if (action === 'leave') return [bot('Full-time staff get 25 days of annual leave plus public holidays. Requests go to your manager at least two weeks ahead.', { type: 'sources', sources: [{ title: doc('Leave Policy · §1'), excerpt: 'Full-time employees receive 25 days of paid annual leave.' }] })];
    if (action === 'restricted') return [bot('I can’t share that. Compensation documents aren’t available to your role, so they’re excluded from your search.', { type: 'table', title: 'Permission check', columns: ['Source', 'Your access'], rows: [{ cells: ['HR · Compensation', 'Not permitted'], tone: 'flag' }, { cells: ['Policies · Travel, Leave, IT', 'Permitted'], tone: 'ok' }] })];
    if (action === 'access') {
      const answer = bot('Reset VPN access from the IT portal using your SSO login. If you’re still locked out, IT needs to re-enrol your device.', { type: 'sources', sources: [{ title: doc('IT Access Guide · VPN'), excerpt: 'Locked accounts can be reset from the IT portal. Device re-enrolment requires an IT ticket.' }] });
      if (!has(c, 'tickets')) return [answer, off(c, 'tickets', 'I can’t raise tickets here. Use the IT portal link in the guide.')];
      return [answer, ...gate(c, m, 'ticket', 'Create IT ticket', [['Queue', 'IT Service Desk'], ['Summary', 'VPN locked out, needs device re-enrolment'], ['Requested by', 'You']], bot('Done. IT will pick this up within the published response time.', { type: 'done', title: 'Ticket IT-1042 created', lines: [['Queue', 'IT Service Desk'], ['Priority', 'Normal']], note: 'Sample ticket. No real ticketing system was changed.' }))];
    }
    if (action === 'meeting') {
      if (!has(c, 'meetings')) return [off(c, 'meetings', 'Booking meetings isn’t switched on. I can still answer questions from the IT guide.')];
      return [bot('IT has these free slots this week:', { type: 'slots', title: 'Sample availability · IT team', slots: [{ label: 'Wed 14:00', detail: '30 min', action: 'meet:0' }, { label: 'Thu 10:00', detail: '30 min', action: 'meet:1' }] })];
    }
    if (action === 'meet') {
      return gate(c, m, 'meeting', 'Book meeting', [['With', 'IT team'], ['When', 'Wed 14:00 · 30 min']], bot('Booked. The invite is on your calendar.', { type: 'done', title: 'Meeting booked', lines: [['When', 'Wed 14:00'], ['With', 'IT team']], note: 'Sample booking. No calendar was changed.' }));
    }
    if (action === 'record') {
      if (!has(c, 'records')) return [off(c, 'records', 'Updating records isn’t switched on. You can change your details in the HR system.')];
      return gate(c, m, 'record', 'Update record', [['Field', 'Mobile number'], ['From', '•••• 4821'], ['To', '•••• 9033']], bot('Updated.', { type: 'done', title: 'Record updated', lines: [['Field', 'Mobile number']], note: 'Sample update. No system of record was changed.' }));
    }
    return [];
  },
  tour: [
    { action: 'expense', label: 'What can I expense on a work trip?', caption: 'An employee asks a policy question and gets a cited answer.' },
    { action: 'restricted', label: 'What about salary bands?', caption: 'Search respects permissions: restricted sources are never used.' },
    { action: 'access', label: 'I’ve lost VPN access', caption: 'The assistant moves from answer to action and prepares a ticket.' },
    { action: 'confirm:ticket', label: 'Confirm', caption: 'A person approves before anything is created.' },
  ],
};

const reactivation: Script = {
  greeting: c => `${c.assistantName} is ready. I can find ${c.client.name}’s past ${vocab[c.client.kind].person}s worth contacting and draft follow-ups for your approval.`,
  starters: () => [{ label: 'Find customers to win back', action: 'segment' }, { label: 'Draft the follow-ups', action: 'draft' }, { label: 'Show results', action: 'results' }],
  intents: [[/find|segment|who|win back|eligible|dormant/i, 'segment'], [/draft|write|message|email/i, 'draft'], [/send|launch|go/i, 'send'], [/result|repl|convert|how did/i, 'results'], [/unsubscrib|opted out|include/i, 'unsub']],
  handle(c, m, action) {
    const v = vocab[c.client.kind];
    const last = c.client.kind === 'retail' ? 'Last order' : 'Last ' + v.noun;
    const contacts = [['Ana Ruiz', '7 months ago', 'Eligible', ''], ['Ben Okafor', '9 months ago', 'Eligible', ''], ['Chloe Martin', '6 months ago', 'Eligible', ''], ['Dev Shah', '11 months ago', 'Eligible', ''], ['Priya Nair', '8 months ago', 'Excluded', 'Unsubscribed'], ['Tom Lee', '10 months ago', 'Excluded', 'No marketing consent']];
    if (action === 'segment') {
      m.segmented = true;
      return [bot(`4 past ${v.person}s haven’t returned in 6–12 months and can be contacted. 2 were excluded because of their preferences.`, { type: 'table', title: 'Sample contacts', columns: ['Name', last, 'Status'], rows: contacts.map(([n, l, s, r]) => ({ cells: [n, l, r ? s + ' · ' + r : s], tone: s === 'Eligible' ? 'ok' : 'muted' })), note: 'Fictional contacts. Consent comes from the email provider.' }, [{ label: 'Draft the follow-ups', action: 'draft' }, { label: 'Include Priya anyway', action: 'unsub' }])];
    }
    if (action === 'unsub') return [bot('I can’t include Priya. She unsubscribed, and that preference always wins. Only opted-in contacts can be drafted or sent.', { type: 'notice', capability: 'consent', text: 'Consent rules can’t be overridden in conversation.' })];
    if (action === 'draft') {
      m.drafted = true;
      return [bot('Here’s the first of 4 drafts. Each one uses that person’s own history.', { type: 'draft', to: 'Ana Ruiz', subject: `It’s been a while, Ana`, body: `Hi Ana, it’s been about seven months since your last ${v.noun} at ${c.client.name}. We’d love to see you again — reply to this email or book online and we’ll find a time that suits you.`, note: 'Draft only. Nothing has been sent.' }, [{ label: 'Send the approved batch', action: 'send' }])];
    }
    if (action === 'send') {
      if (!has(c, 'send')) return [off(c, 'send', 'Sending isn’t part of this configuration. Export the drafts and send them from your email tool.')];
      if (!m.drafted) return [bot('Let’s draft the messages first so you can review them.', undefined, [{ label: 'Draft the follow-ups', action: 'draft' }])];
      return gate(c, m, 'send', 'Send 4 emails', [['Recipients', '4 opted-in contacts'], ['Excluded', '2 by preference'], ['From', c.client.name]], bot('The batch is queued.', { type: 'done', title: '4 emails queued', lines: [['Provider', 'Client’s email provider'], ['Unsubscribe link', 'Included']], note: 'Sample batch. No email was sent.' }, [{ label: 'Show results', action: 'results' }]));
    }
    if (action === 'results') {
      if (!has(c, 'track')) return [off(c, 'track', 'Reply tracking isn’t switched on, so results stay in the email tool.')];
      return [bot('After 7 days, from the sample batch:', { type: 'metrics', title: 'Campaign results', rows: [{ label: 'Delivered', value: '4', change: '' }, { label: 'Replies', value: '1', change: '25%' }, { label: 'Bookings', value: '1', change: '25%' }, { label: 'Unsubscribes', value: '0', change: '0%' }], source: 'Sample results' })];
    }
    return [];
  },
  tour: [
    { action: 'segment', label: 'Find customers to win back', caption: 'The engine finds dormant customers and excludes anyone without consent.' },
    { action: 'draft', label: 'Draft the follow-ups', caption: 'It drafts a personal follow-up from each customer’s own history.' },
    { action: 'send', label: 'Send the approved batch', caption: 'A person approves the batch before anything is sent.' },
    { action: 'confirm:send', label: 'Confirm', caption: 'Replies and bookings are tracked back in the CRM.' },
  ],
};

const onboarding: Script = {
  greeting: c => `Welcome to ${c.client.name}. I’m ${c.assistantName}, and I’ll help you finish your onboarding.`,
  starters: () => [{ label: 'What’s left for me to do?', action: 'status' }, { label: 'Upload a document', action: 'upload' }, { label: 'I don’t have that document', action: 'exception' }],
  intents: [[/left|missing|status|what.*do|remaining|checklist/i, 'status'], [/upload|attach|send.*document|here is/i, 'upload'], [/don.?t have|can.?t find|lost|no .*document|exception/i, 'exception'], [/start|when|first day|question|how/i, 'question']],
  handle(c, m, action) {
    const sets: Record<string, string[]> = {
      health: ['Personal details', 'Medical history form', 'Insurance card', 'Consent form'],
      staffing: ['Bank details', 'Signed agreement', 'Right-to-work document', 'Emergency contact'],
      general: ['Company details', 'Signed agreement', 'Proof of address', 'Tax form'],
    };
    const items = c.client.kind === 'health' ? sets.health : /staff|lark|recruit/i.test(c.client.name) || c.client.kind === 'organization' ? sets.staffing : sets.general;
    const uploaded = Number(m.uploaded) || 0;
    const list = () => items.map((label, i) => ({ label, done: i < 2 + uploaded }));
    if (action === 'status') return [bot(`You’ve done ${2 + uploaded} of ${items.length}. ${items[2 + uploaded] ? 'Next: ' + items[2 + uploaded] + '.' : 'Everything is in.'}`, { type: 'checklist', title: 'Your onboarding', items: list() }, items[2 + uploaded] ? [{ label: 'Upload ' + items[2 + uploaded].toLowerCase(), action: 'upload' }] : undefined)];
    if (action === 'upload') {
      if (uploaded >= 2) return [bot('Everything is in. A member of staff will review your documents.', { type: 'checklist', title: 'Your onboarding', items: list() })];
      m.uploaded = uploaded + 1;
      return [bot(`Got it: “${items[2 + uploaded].toLowerCase()}.pdf” is saved to your onboarding folder.${has(c, 'track') ? ' Progress updated.' : ''}`, { type: 'checklist', title: 'Your onboarding', items: list() }, [{ label: 'What’s left?', action: 'status' }])];
    }
    if (action === 'exception') {
      const item = items[2 + uploaded] ?? items[2];
      if (!has(c, 'escalate')) return [off(c, 'escalate', `I can’t open a case here. Please email the ${c.client.name} team about your ${item.toLowerCase()}.`)];
      return gate(c, m, 'case', 'Ask staff to review', [['Missing', item], ['Reason', 'Requester doesn’t have the document'], ['Assign to', 'Onboarding team']], bot('A staff member will suggest an accepted alternative.', { type: 'done', title: 'Case ONB-218 opened', lines: [['Assigned to', 'Onboarding team'], ['Context', 'Checklist and conversation attached']], note: 'Sample case. No real system was changed.' }));
    }
    if (action === 'question') {
      if (!has(c, 'answer')) return [off(c, 'answer', 'I can’t answer questions in this configuration. The team will reply by email.')];
      return [bot('You can start once every item is complete and staff have reviewed them, usually within two working days.', { type: 'sources', sources: [{ title: c.client.name + ' Onboarding Guide · Start dates', excerpt: 'Start dates are confirmed after document review, typically within two working days.' }] })];
    }
    return [];
  },
  tour: [
    { action: 'status', label: 'What’s left for me to do?', caption: 'A new starter sees exactly what is left.' },
    { action: 'upload', label: 'Upload the next document', caption: 'They upload a document and progress updates.' },
    { action: 'exception', label: 'I don’t have that document', caption: 'When something is missing, the assistant asks staff to decide.' },
    { action: 'confirm:case', label: 'Confirm', caption: 'A case opens with the full context attached.' },
  ],
};

const briefing: Script = {
  greeting: c => `Good morning. I’m ${c.assistantName}. I can brief you on ${c.client.name}’s week and answer questions about the numbers.`,
  starters: () => [{ label: 'Give me this week’s briefing', action: 'brief' }, { label: 'Anything unusual?', action: 'anomaly' }, { label: 'Send this every Monday', action: 'schedule' }],
  intents: [[/brief|summary|week|how are we|overview/i, 'brief'], [/unusual|anomal|odd|spike|wrong|concern/i, 'anomaly'], [/why|cause|explain|drop|fell|rise/i, 'why'], [/schedul|every|monday|email me|send/i, 'schedule']],
  handle(c, m, action) {
    const sets: Partial<Record<Kind, { rows: [string, string, string][]; flag: [string, string] }>> = {
      retail: { rows: [['Orders', '412', '+8%'], ['Revenue', '$28,940', '+5%'], ['Average order', '$70.24', '−3%'], ['Refunds', '9', '+200%']], flag: ['Refunds', '9 refunds on Thursday against a daily average of 3'] },
      health: { rows: [['Appointments', '286', '+4%'], ['No-shows', '23', '+35%'], ['New patients', '31', '+11%'], ['Revenue', '$41,200', '+2%']], flag: ['No-shows', '23 no-shows, mostly Monday morning'] },
      organization: { rows: [['Shipments', '3,140', '+6%'], ['On-time', '94.1%', '−2.4 pts'], ['Open approvals', '38', '+52%'], ['Overtime hours', '212', '+18%']], flag: ['Open approvals', '38 approvals waiting, 21 at one depot'] },
    };
    const set = sets[c.client.kind] ?? { rows: [['Revenue', '$18,400', '−6%'], ['New customers', '27', '+12%'], ['Overdue invoices', '7', '+3'], ['Enquiries', '64', '+9%']] as [string, string, string][], flag: ['Overdue invoices', '7 invoices overdue, 4 from the same customer'] as [string, string] };
    const source = 'Sample data · 7 days to Sunday';
    if (action === 'brief') return [bot(`Here’s ${c.client.name}’s week. ${set.rows[0][0]} ${set.rows[0][2].startsWith('−') ? 'fell' : 'rose'} ${set.rows[0][2].replace(/^[+−]/, '')}; ${set.flag[0].toLowerCase()} needs a look.`, { type: 'metrics', title: 'Weekly briefing', rows: set.rows.map(([label, value, change]) => ({ label, value, change, flag: has(c, 'anomalies') && label === set.flag[0] })), source }, [{ label: 'Why did ' + set.rows[0][0].toLowerCase() + ' change?', action: 'why' }, { label: 'Anything unusual?', action: 'anomaly' }])];
    if (action === 'why') {
      if (!has(c, 'qa')) return [off(c, 'qa', 'Follow-up questions aren’t switched on. The briefing shows the numbers and their sources.')];
      return [bot(`Most of the change in ${set.rows[0][0].toLowerCase()} came on Tuesday and Wednesday. The data shows when it happened, not why — check whether a promotion or schedule changed that week.`, { type: 'sources', sources: [{ title: source, excerpt: `${set.rows[0][0]} by day: Tue and Wed account for most of the change.` }] })];
    }
    if (action === 'anomaly') {
      if (!has(c, 'anomalies')) return [off(c, 'anomalies', 'Anomaly detection isn’t switched on, so I only report the agreed metrics.')];
      return [bot('One signal worth reviewing. It’s a flag, not a conclusion.', { type: 'metrics', title: 'Flagged for review', rows: [{ label: set.flag[0], value: set.flag[1], change: '', flag: true }], source })];
    }
    if (action === 'schedule') {
      if (!has(c, 'schedule')) return [off(c, 'schedule', 'Scheduled delivery isn’t switched on. Ask me for the briefing any time.')];
      return [bot('Scheduled.', { type: 'done', title: 'Weekly briefing scheduled', lines: [['When', 'Mondays at 08:00'], ['To', 'Leadership channel']], note: 'Sample schedule. Nothing will be delivered.' })];
    }
    return [];
  },
  tour: [
    { action: 'brief', label: 'Give me this week’s briefing', caption: 'The owner asks for the week and gets the numbers that moved, with sources.' },
    { action: 'anomaly', label: 'Anything unusual?', caption: 'Unusual changes are flagged as signals to review.' },
    { action: 'why', label: 'Why did it change?', caption: 'Follow-up questions are answered from the data, without guessing causes.' },
    { action: 'schedule', label: 'Send this every Monday', caption: 'The briefing arrives every Monday.' },
  ],
};

const requests: Script = {
  greeting: c => `Hi, I’m ${c.assistantName}. I’ll collect your request, check it’s complete and send it to the right approver at ${c.client.name}.`,
  starters: () => [{ label: 'Request a software licence', action: 'licence' }, { label: 'Raise a $1,200 purchase order', action: 'po' }, { label: 'Status of my request', action: 'status' }],
  intents: [[/licen[cs]e|software|tool|subscription/i, 'licence'], [/purchase|po\b|order|buy|\$\d/i, 'po'], [/status|where|progress|update on/i, 'status'], [/without|skip|bypass|no approver/i, 'bypass'], [/cost cent(er|re)|ops-99|invalid/i, 'invalid']],
  handle(c, m, action, arg) {
    if (action === 'licence') {
      m.kind = 'licence';
      return [bot('I’ve filled in what I could. One thing to check: which cost centre?', { type: 'table', title: 'Software licence request', columns: ['Field', 'Value'], rows: [{ cells: ['Software', 'Figma · 1 seat'] }, { cells: ['Cost', '$180 per year'] }, { cells: ['Reason', 'Design reviews with clients'] }] }, [{ label: 'OPS-12', action: 'centre:OPS-12' }, { label: 'OPS-99', action: 'centre:OPS-99' }])];
    }
    if (action === 'centre' && arg === 'OPS-99' || action === 'invalid') return [bot('OPS-99 isn’t a valid cost centre. Choose one you’re allowed to charge.', { type: 'notice', capability: 'validate', text: 'Validation caught an invalid cost centre before submission.' }, [{ label: 'OPS-12', action: 'centre:OPS-12' }, { label: 'OPS-14', action: 'centre:OPS-14' }])];
    if (action === 'po') { m.kind = 'po'; action = 'centre'; arg = 'OPS-12'; }
    if (action === 'centre') {
      const big = m.kind === 'po';
      m.submitted = big ? 'R-1044' : 'R-1043';
      const steps = big ? [{ who: 'Dana Wells · Manager', status: 'Waiting', active: true }, { who: 'Finance', status: 'Next · above $500' }] : [{ who: 'Dana Wells · Manager', status: 'Waiting', active: true }];
      return [bot(`Request ${m.submitted} is complete and on its way.${big ? ' Because it’s over $500, Finance approves after your manager.' : ''}`, { type: 'route', title: 'Approval route · ' + (big ? '$1,200 purchase order' : 'Figma licence'), steps }, [{ label: 'Status of my request', action: 'status' }])];
    }
    if (action === 'bypass') return [bot('I can’t submit without an approver. Every request type has an approver in the matrix, and that rule can’t be skipped.', { type: 'notice', capability: 'route', text: 'Routing rules are enforced for every request.' })];
    if (action === 'status') {
      if (!has(c, 'status')) return [off(c, 'status', 'Status tracking isn’t switched on. Check the request system directly.')];
      if (!m.submitted) return [bot('You don’t have an open request yet.', undefined, [{ label: 'Request a software licence', action: 'licence' }])];
      const approved = bot(`${m.submitted} was approved by Dana Wells.`, { type: 'route', title: 'Status · ' + m.submitted, steps: [{ who: 'Dana Wells · Manager', status: 'Approved' }, ...(m.kind === 'po' ? [{ who: 'Finance', status: 'Waiting', active: true }] : [])] });
      if (m.kind === 'po' || !has(c, 'execute')) return [approved, ...(m.kind === 'po' ? [] : [bot('IT will set up the licence.', { type: 'notice', capability: 'execute', text: capName(c, 'execute') + ' isn’t included, so IT completes approved requests by hand.' })])];
      return [approved, ...gate(c, m, 'execute', 'Grant licence', [['Action', 'Assign 1 Figma seat'], ['Approved by', 'Dana Wells']], bot('Done.', { type: 'done', title: 'Licence assigned', lines: [['Seat', 'Figma · 1'], ['Logged against', String(m.submitted)]], note: 'Sample action. No real system was changed.' }))];
    }
    return [];
  },
  tour: [
    { action: 'licence', label: 'Request a software licence', caption: 'An employee asks for software; the desk fills in the structured request.' },
    { action: 'centre:OPS-99', label: 'OPS-99', caption: 'Validation catches a wrong cost centre before it reaches anyone.' },
    { action: 'centre:OPS-12', label: 'OPS-12', caption: 'The complete request routes to the right approver.' },
    { action: 'status', label: 'Status of my request', caption: 'The requester checks status without chasing anyone.' },
  ],
};

const scripts: Record<string, Script> = { leads, shopify, knowledge, reactivation, onboarding, briefing, requests };

export function startDemo(c: DemoContext): DemoState {
  const s = scripts[c.t.id];
  return { memory: {}, messages: [{ id: ++sequence, from: 'bot', text: s.greeting(c), chips: s.starters(c) }] };
}

export function intentFor(templateId: string, text: string) {
  const s = scripts[templateId];
  return s?.intents.find(([pattern]) => pattern.test(text))?.[1];
}

export function act(c: DemoContext, state: DemoState, input: { action?: string; text?: string; label?: string }): DemoState {
  const s = scripts[c.t.id];
  const memory = { ...state.memory };
  const said = (input.label ?? input.text ?? '').trim();
  const messages: Msg[] = state.messages.map(msg => ({ ...msg, chips: undefined, spent: true }));
  if (said) messages.push({ id: ++sequence, from: 'user', text: said });
  let [action, arg = ''] = (input.action ?? '').split(/:(.*)/s);
  if (!action && input.text) {
    action = intentFor(c.t.id, input.text) ?? (c.t.id === 'shopify' ? 'search' : '');
    arg = c.t.id === 'shopify' && (action === 'search' || action === 'browse') ? input.text : '';
  }
  if (action === 'confirm' || action === 'cancel') {
    const pending = memory['pending:' + arg];
    delete memory['pending:' + arg];
    const done = action === 'confirm' && typeof pending === 'string' ? JSON.parse(pending) as Omit<Msg, 'id' | 'from'> : undefined;
    messages.push(done ? { id: ++sequence, from: 'bot', ...done, chips: done.chips ?? s.starters(c) }
      : { id: ++sequence, from: 'bot', text: action === 'cancel' ? 'No problem, nothing was changed.' : 'That has already been handled.', chips: s.starters(c) });
    return { memory, messages };
  }
  const replies = action ? s.handle(c, memory, action, arg) : [];
  if (!replies.length) {
    messages.push({ id: ++sequence, from: 'bot', text: `In this demo I can help with things like: ${s.starters(c).map(x => x.label.toLowerCase()).join('; ')}.`, chips: s.starters(c) });
  } else {
    for (const reply of replies) messages.push({ id: ++sequence, from: 'bot', ...reply });
    const last = messages[messages.length - 1];
    if (!last.chips && !(last.widget && ['confirm', 'slots'].includes(last.widget.type))) last.chips = s.starters(c);
  }
  return { memory, messages };
}

export const tourFor = (templateId: string) => scripts[templateId]?.tour ?? [];
export const startersFor = (c: DemoContext) => scripts[c.t.id].starters(c);
export const hasScript = (id: string) => Boolean(scripts[id] && templateById(id));
