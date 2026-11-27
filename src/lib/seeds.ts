import { agreementText, commercialFingerprint, defaultTerms, technicalFingerprint } from './agreement';
import { daysAgo } from './format';
import { defaultRates, newProject, newProposal } from './model';
import type { Scenario } from './router';
import { templateById } from './templates';
import { AWL_DEMO_NOTE, WEKAN, advanceAwl, awlClient, type AwlStage } from './awlSeed';
import type { Account, Activity, Client, Contact, Organization, Project, Proposal, Store } from './types';

const empty = (): Store => ({
  version: 4, accounts: [], orgs: [], memberships: [], invitations: [], clients: [], contacts: [], activities: [], documents: [],
  proposals: [], projects: [], requests: [], templateOverrides: {}, agreementTerms: defaultTerms, session: { accountId: null, orgId: null },
});

const account = (id: string, name: string, email: string): Account => ({ id, name, email, created: daysAgo(120) });
const wekan = (o: Organization): Organization => ({ ...o, logo: WEKAN.logo, logoPlate: WEKAN.logoPlate, website: WEKAN.website, about: WEKAN.about });
const org = (id: string, name: string, hasDevelopers = true): Organization => ({ id, name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), created: daysAgo(420), rates: { ...defaultRates }, active: true, hasDevelopers });
let seq = 0;
const client = (orgId: string, id: string, name: string, website: string, industry: string, size: string, description: string, created = 60): Client =>
  ({ id, orgId, name, website, industry, size, description, owner: 'Jordan Lee', created: daysAgo(created), updated: daysAgo(2), status: 'active' });
const contact = (clientId: string, name: string, title: string, email: string, primary = false): Contact => ({ id: `ct${++seq}`, clientId, name, title, email, phone: '', primary });
const act = (clientId: string, kind: Activity['kind'], title: string, body: string, d: number, by = 'Jordan Lee', proposalId?: string): Activity => ({ id: `a${++seq}`, clientId, kind, title, body, date: daysAgo(d), by, proposalId });

function northstar(s: Store, withIssue = false) {
  const me = account('acc_jordan', 'Jordan Lee', 'jordan@wekan.demo');
  const o = wekan(org('org_northstar', WEKAN.name, true));
  const meridian = org('org_meridian', 'Meridian Advisory', false);
  s.accounts.push(me, account('acc_ava', 'Ava Brooks', 'ava@wekan.demo'));
  s.orgs.push(o, meridian);
  s.memberships.push({ accountId: me.id, orgId: o.id, role: 'Owner' }, { accountId: 'acc_ava', orgId: o.id, role: 'Member' }, { accountId: me.id, orgId: meridian.id, role: 'Admin' });
  s.invitations.push({ code: 'inv-northstar-sam', orgId: o.id, email: 'sam@wekan.demo', role: 'Member', invitedBy: me.id, created: daysAgo(1) });
  s.session = { accountId: me.id, orgId: o.id };

  const bloom = client(o.id, 'c_bloom', 'Bloom & Co.', 'https://bloomandco.example', 'Retail · Shopify', '20–50', 'Shopify furniture retailer. WeKan runs their website and paid social. Customers often ask about sizes and fabrics before buying.', 90);
  const lumen = client(o.id, 'c_lumen', 'Lumen Dental', 'https://lumendental.example', 'Healthcare', '10–20', 'Two-location dental practice. WeKan manages their website and local SEO.', 45);
  const harbor = client(o.id, 'c_harbor', 'Harbor Home', 'https://harborhome.example', 'Retail · Shopify', '50–100', 'Home goods store on Shopify. Live support assistant since spring.', 200);
  const green = client(o.id, 'c_green', 'Greenleaf Accounting', 'https://greenleaf.example', 'Professional services', '10–20', 'Accounting firm. Website retainer client.', 150);
  const cedar = client(meridian.id, 'c_cedar', 'Cedar & Finch', 'https://cedarandfinch.example', 'Professional services', '20–50', 'Accounting and advisory firm. Staff re-type data from client intake PDF forms into their practice system — roughly 300 forms a month.', 30);
  const fern = client(o.id, 'c_fern', 'Fernwood Outdoor', 'https://fernwoodoutdoor.example', 'Retail · Shopify', '20–50', 'Shopify store for hiking boots, apparel and camping gear. WeKan runs their paid social and email campaigns.', 70);
  const awl = awlClient(o.id);
  s.clients.push(awl.client, bloom, lumen, harbor, green, cedar, fern);
  s.contacts.push(awl.contact);
  s.activities.push(act(awl.client.id, 'note', 'Account context (demo assumption)', `WeKan supports AWL’s digital channels (fictional relationship for this demo). ${AWL_DEMO_NOTE.replace('Demo assumption (fictional): ', '')}`, 9));
  s.contacts.push(
    contact(bloom.id, 'Elena Park', 'Head of E-commerce', 'elena@bloomandco.example', true), contact(bloom.id, 'Marcus Hale', 'Founder', 'marcus@bloomandco.example'),
    contact(lumen.id, 'Dr. Priya Shah', 'Practice owner', 'priya@lumendental.example', true),
    contact(harbor.id, 'Tom Reyes', 'Operations manager', 'tom@harborhome.example', true),
    contact(green.id, 'Nina Ford', 'Managing partner', 'nina@greenleaf.example', true),
    contact(cedar.id, 'Alex Morgan', 'Operations director', 'alex@cedarandfinch.example', true),
    contact(fern.id, 'Maya Lindqvist', 'E-commerce manager', 'maya@fernwoodoutdoor.example', true),
  );
  s.activities.push(
    act(bloom.id, 'meeting', 'Quarterly website review', 'Elena mentioned shoppers ask about sofa dimensions and fabric care before ordering. About 22 order-status emails a week. No chat on the site today.', 12),
    act(lumen.id, 'call', 'SEO check-in', 'Front desk is overwhelmed by booking calls on Mondays. Priya asked whether online booking could help.', 6),
    act(green.id, 'note', 'Proposal declined', 'Nina said their practice software already qualifies new enquiries. Keep for website retainer.', 20),
    act(fern.id, 'call', 'Campaign review', 'Maya said return rates on boots are high because shoppers guess their size, and the team answers fit questions by email every day.', 5),
    act(cedar.id, 'meeting', 'Intake process review', 'Two staff spend most mornings re-typing intake PDFs. Alex wants fewer errors before tax season.', 4, 'Jordan Lee'),
  );

  const t = templateById('shopify-shopping')!;
  const p = newProposal({ org: o, client: bloom, template: t, source: 'discovery' });
  // Financial reference case: 24 h × $62.50 = $1,500 cost; $4,000 price → $2,500 profit, 62.5% margin.
  p.disabled = [p.features[3].id];
  p.features[0].hours = 6; // catalogue sync reused from an earlier Shopify build
  p.pricing.hours = 24; p.pricing.price = 4000; p.pricing.value = { volume: 1800, lift: 1, value: 95 };
  p.id = 'p_bloom';
  p.status = 'presented'; p.presentedAt = daysAgo(3); p.contactId = s.contacts[0].id;
  p.review = { outcome: 'feasible', notes: 'Shopify Admin API covers products and variants; theme widget is standard.', conditions: '', reviewer: 'Jordan Lee', date: daysAgo(5), fingerprint: technicalFingerprint(p) };
  p.discovery = { recommended: t.id, alternatives: ['customer-support'], facts: ['Shopify storefront with 420 sofas, tables and storage products.', 'No chat or product-finder on the site.'], assumptions: ['Shopper volume and conversion lift are estimates.'], answers: { demand: 'yes', existing: 'no', access: 'unsure' } };
  s.proposals.push(p);
  s.activities.push(act(bloom.id, 'system', 'Proposal presented', p.title, 3, 'Jordan Lee', p.id));

  const g = newProposal({ org: o, client: green, template: templateById('lead-qualification')!, source: 'template' });
  g.status = 'declined'; g.declined = { reason: 'Existing practice software already qualifies enquiries.', date: daysAgo(20) };
  s.proposals.push(g);

  s.projects.push(liveProject(s, o, harbor, withIssue));
  return { o, bloom, harbor, p };
}

function liveProject(s: Store, o: Organization, c: Client, withIssue: boolean): Project {
  const p = newProposal({ org: o, client: c, template: templateById('customer-support')!, source: 'template' });
  p.status = 'won'; p.created = daysAgo(190); p.pricing.price = 3500; p.disabled = [p.features[3].id]; p.pricing.hours = 16;
  p.agreements = [{ version: 1, created: daysAgo(185), fingerprint: commercialFingerprint(p), text: agreementText(p, c, o, defaultTerms, 1), accepted: { by: 'Tom Reyes', title: 'Operations manager', date: daysAgo(184), method: 'Signed PDF by email' } }];
  p.review = { outcome: 'feasible', notes: 'Help pages are public and current.', conditions: '', reviewer: 'Jordan Lee', date: daysAgo(186), fingerprint: technicalFingerprint(p) };
  s.proposals.push(p);
  const j = newProject(p, c);
  Object.assign(j, {
    stage: 'live', created: daysAgo(184), authorized: ['email'], config: { name: 'Harbor Helper', contact: 'help@harborhome.example', tone: 'Friendly' }, owner: 'Tom Reyes', ownerConfirmed: true,
    tests: { date: daysAgo(170), results: [{ name: 'Answers from approved help pages', ok: true, detail: '24/24 sample questions answered with a source.' }] },
    deploy: { status: 'done', step: 4, started: daysAgo(170), url: 'https://harbor-helper.nitrocloud.example', attempts: 1 },
    live: { since: daysAgo(170), url: 'https://harbor-helper.nitrocloud.example', usage: 1240, usageLabel: 'conversations this month', monthlyCost: withIssue ? 77 : 38, budget: 40, health: withIssue ? 'degraded' : 'healthy', lastCheck: daysAgo(0, 7), orderDemand: withIssue ? 64 : undefined },
  } satisfies Partial<Project>);
  if (withIssue) j.issues.push({
    id: 'iss_1', title: 'Order-status questions are failing', severity: 'high', opened: daysAgo(1),
    detail: '64 conversations this month asked “where is my order?”. The assistant can only answer from help pages, so it hands them off — and the hand-off email bounced after Harbor moved support to support@harborhome.example. Usage is also $37 over the $40 monthly budget.',
    steps: ['Update the escalation email to the new support address', 'Run the health check', 'Confirm with the client and resolve'], done: [], expected: 'support@harborhome.example',
  });
  s.activities.push(act(c.id, 'system', 'Solution went live', 'Customer Support Assistant deployed to NitroCloud.', 170));
  return j;
}

export function seed(s: Scenario): Store {
  const store = empty();
  if (s === 'signup') {
    const o = wekan(org('org_northstar', WEKAN.name, true));
    store.orgs.push(o);
    store.accounts.push({ ...account('acc_jordan', 'Jordan Lee', 'jordan@wekan.demo'), onboardingPending: true, temporaryUntil: new Date(Date.now() + 86400000).toISOString() });
    store.memberships.push({ accountId: 'acc_jordan', orgId: o.id, role: 'Owner' });
    store.invitations.push({ code: 'inv-northstar-sam', orgId: o.id, email: 'sam@wekan.demo', role: 'Member', invitedBy: 'acc_jordan', created: daysAgo(1) });
    return store;
  }
  if (s === 'empty') {
    const me = account('acc_maya', 'Maya Chen', 'maya@brightlane.example');
    const o = org('org_brightlane', 'Brightlane Studio', false);
    store.accounts.push(me); store.orgs.push(o); store.memberships.push({ accountId: me.id, orgId: o.id, role: 'Owner' });
    store.session = { accountId: me.id, orgId: o.id };
    return store;
  }
  if (s === 'requirement') {
    const me = account('acc_dev', 'Riya Kapoor', 'riya@atlas-systems.example');
    const o = org('org_atlas', 'Atlas Systems', true);
    store.accounts.push(me); store.orgs.push(o); store.memberships.push({ accountId: me.id, orgId: o.id, role: 'Owner' });
    store.session = { accountId: me.id, orgId: o.id };
    o.rates = { hourlyCost: 85, targetMargin: 45, maintenanceHourly: 85 };
    const c = client(o.id, 'c_swift', 'Swiftline Logistics', 'https://swiftline.example', 'Logistics', '200–500', 'Regional freight carrier. Atlas built their dispatch system in 2023.', 400);
    store.clients.push(c);
    store.contacts.push(contact(c.id, 'Dana Whitfield', 'VP Operations', 'dana@swiftline.example', true), contact(c.id, 'Leo Martins', 'IT manager', 'leo@swiftline.example'));
    store.documents.push({ id: 'd_swift', clientId: c.id, name: 'Swiftline tracking requirement.txt', size: 812, kind: 'requirement', readable: true, added: daysAgo(2),
      text: 'Customers and retailers call dispatch about 900 times a month asking where their shipment is. We want a customer-facing tracking portal where they enter a tracking number and see status, ETA and any delay reason. Data comes from our dispatch system REST API (built by Atlas). Dispatch coordinators should get exceptions flagged automatically. Must go live before peak season in 10 weeks.' });
    store.activities.push(act(c.id, 'meeting', 'Requirement call with Dana and Leo', 'Dana wants fewer “where is my shipment” calls. Leo confirmed the dispatch API exposes shipment status and ETA; delay reasons are free text.', 2, 'Riya Kapoor'));
    return store;
  }
  if (s === 'admin-demo') {
    northstar(store);
    const a = org('org_atlas', 'Atlas Systems', true); store.orgs.push(a);
    store.accounts.push(account('acc_dev', 'Riya Kapoor', 'riya@atlas-systems.example'));
    store.memberships.push({ accountId: 'acc_dev', orgId: a.id, role: 'Owner' });
    store.accounts.push(account('acc_admin', 'Sam Rivera', 'admin@nitrostack.example'));
    store.session = { accountId: 'acc_admin', orgId: null, admin: true };
    return store;
  }
  if (s.startsWith('awl')) {
    const { o } = northstar(store);
    const stage: Record<string, AwlStage> = { awl: 'start', 'awl-proposal': 'proposal', 'awl-decision': 'decision', 'awl-delivery': 'delivery', 'awl-live': 'live' };
    advanceAwl(store, stage[s], o);
    return store;
  }
  const { o, bloom, p } = northstar(store, s === 'live');
  if (s === 'approved') {
    p.status = 'won';
    p.review = { outcome: 'feasible', notes: 'Shopify Admin API covers products and variants. Theme widget is standard.', conditions: '', reviewer: 'NitroStack developer consultation', date: daysAgo(4), fingerprint: technicalFingerprint(p) };
    p.agreements = [{ version: 1, created: daysAgo(3), fingerprint: commercialFingerprint(p), text: agreementText(p, bloom, o, store.agreementTerms, 1), accepted: { by: 'Elena Park', title: 'Head of E-commerce', date: daysAgo(1), method: 'Signed PDF by email' } }];
    store.projects.push(newProject(p, bloom));
    store.activities.push(act(bloom.id, 'system', 'Agreement accepted', 'Elena Park accepted version 1 by signed PDF.', 1, 'Jordan Lee', p.id));
  }
  return store;
}
