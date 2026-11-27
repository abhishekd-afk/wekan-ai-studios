import { daysAgo } from './format';
import { applyTemplate, confirmStage, defaultSlides, ecoFingerprint, evidenceDefaults, markStep, setDiscovery, setJourney, startOpportunity, freshDiscovery } from './journey';
import { editProposal, presentProposal, prepareAgreement, recordAcceptance, recordResponse, recordReview } from './actions';
import { withStore } from './store';
import type { Client, Contact, Organization, Store } from './types';

/* WeKan × AWL demonstration. Public facts come from wekan.ai and awl.com.do (read 27 Nov 2026).
   Everything AWL "said" in this journey is a labelled demo assumption — AWL has not seen or approved this proposal. */

export const WEKAN = { name: 'WeKan Enterprise Solutions', logo: '/brand/wekan.svg', logoPlate: '#0B1220', website: 'https://www.wekan.ai',
  about: 'Applied AI company that connects AI agents to enterprise systems and data, tests their actions, and takes them from pilot to secure production. Incubated NitroStack.' };

export const AWL_ID = 'c_awl';
export const AWL_PID = 'p_awl';
export const AWL_DEMO_NOTE = 'Demo assumption (fictional): AWL’s coordinators say many website requests arrive without enough detail to prepare a service proposal, so they follow up by email before a lawyer can be matched.';
export const AWL_ANSWERS = { channel: 'Website', need: 'Understanding available legal services', existing: 'Some enquiries still require manual intervention', focus: 'Improve the customer-facing assistant' };

export function awlClient(orgId: string): { client: Client; contact: Contact } {
  const client: Client = { id: AWL_ID, orgId, name: 'AWL Consultores', website: 'https://awl.com.do', industry: 'Legal services', size: '',
    description: 'Legal services through a network of independent lawyers in the Dominican Republic and Colombia, with reach across Latin America. Clients request services through the website, receive a service proposal, and a lawyer is then selected.',
    owner: 'Jordan Lee', created: daysAgo(240), updated: daysAgo(3), status: 'active', logo: '/brand/awl.png', logoPlate: '#1E293B' };
  const contact: Contact = { id: 'ct_awl', clientId: AWL_ID, name: 'AWL service intake', title: 'Public contact (from awl.com.do)', email: 'contratacion@awl.com.do', phone: '809-745-3296', primary: true };
  return { client, contact };
}

export type AwlStage = 'start' | 'proposal' | 'decision' | 'delivery' | 'live';

/** Advances the AWL opportunity with the app's own actions, so every starting point is a state a user could reach. */
export function advanceAwl(store: Store, upto: AwlStage, org: Organization) {
  if (upto === 'start') return;
  withStore(store, () => {
    const tmp = startOpportunity(AWL_ID);
    // Stable id so launcher links can deep-link into the journey.
    const p0 = store.proposals.find(p => p.id === tmp)!; p0.id = AWL_PID; store.activities.forEach(a => { if (a.proposalId === tmp) a.proposalId = AWL_PID; });
    const pid = AWL_PID; const c = store.clients.find(x => x.id === AWL_ID)!;
    setJourney(pid, j => { j.discovery = freshDiscovery(store, c, { notes: AWL_DEMO_NOTE, useSite: true, useNotes: true, useDocs: true }); });
    setDiscovery(pid, d => { Object.assign(d.answers, AWL_ANSWERS); d.chosen = 'enquiry-assistant'; });
    for (const st of ['context', 'profile', 'questions', 'options']) markStep(pid, 'discovery', st);
    applyTemplate(pid, 'enquiry-assistant');
    editProposal(pid, x => {
      x.problem = 'Some enquiries still require manual intervention before anyone can respond';
      x.title = 'Customer Care & Legal Enquiry Assistant for AWL Consultores';
      x.pricing.hours = 24; x.pricing.hourlyCost = 62.5; x.pricing.price = 4000; x.pricing.maintenanceFee = 350; x.pricing.maintenanceHours = 3;
      x.pricing.value = { volume: 300, share: 40, minutes: 15, rate: 20 };
    }, '');
    markStep(pid, 'discovery', 'blueprint'); confirmStage(pid, 'discovery');
    if (upto === 'proposal') return;

    const s = store; const p = s.proposals.find(x => x.id === pid)!;
    setJourney(pid, j => { j.evidence = evidenceDefaults(s, p).map(e => ({ ...e, reviewed: true })); j.slides = defaultSlides(s, p); j.brand = { accent: '#2563EB', showAgencyLogo: true, clientLogo: '/brand/awl.png' }; });
    recordReview(pid, 'feasible', 'Answers come only from AWL-approved service content; requests hand off to the team by email. How AWLi’s request page receives data is still to be confirmed with AWL — not assumed.', '', 'Jordan Lee');
    setJourney(pid, (j, pp) => { j.ecoFp = ecoFingerprint(pp); });
    for (const st of ['overview', 'evidence', 'economics', 'scope', 'demo', 'presentation']) markStep(pid, 'proposal', st);
    confirmStage(pid, 'proposal');
    markStep(pid, 'agreement', 'present'); presentProposal(pid);
    setJourney(pid, j => { j.presented = [{ date: daysAgo(4), with: 'AWL service intake (demo)', version: 1 }]; });
    if (upto === 'decision') return;

    recordResponse(pid, 'approved', 'Demo assumption: AWL approved the proposed scope in a review call.');
    prepareAgreement(pid);
    setJourney(pid, j => { j.agreementSent = daysAgo(3); });
    recordAcceptance(pid, 'AWL authorised signatory (demo)', 'Demo signatory', daysAgo(2).slice(0, 10), 'Signed PDF by email (demo)');
    if (upto === 'delivery') return;

    const proj = s.projects.find(j => j.proposalId === pid)!;
    Object.assign(proj, {
      stage: 'live', authorized: ['email'], config: { name: 'AWL Care Assistant', contact: 'contratacion@awl.com.do', tone: 'Warm, precise, bilingual' }, owner: 'AWL service intake', ownerConfirmed: true,
      tasks: proj.tasks.map(t => ({ ...t, done: true })),
      tests: { date: daysAgo(20), results: [{ name: 'Knowledge retrieval', ok: true, detail: '30/30 sample questions answered from approved service content.' }, { name: 'Human handoff', ok: true, detail: 'Legal-advice questions handed to the team every time (12/12).' }] },
      deploy: { status: 'done', step: 4, started: daysAgo(18), url: 'https://awl-care.nitrocloud.example', attempts: 1 },
      live: { since: daysAgo(18), url: 'https://awl-care.nitrocloud.example', usage: 412, usageLabel: 'conversations this month', monthlyCost: 36, budget: 40, health: 'healthy', lastCheck: daysAgo(0, 7) },
    });
    store.activities.push({ id: 'a_awl_live', clientId: AWL_ID, kind: 'system', title: 'Solution went live', body: 'Customer Care & Legal Enquiry Assistant deployed to NitroCloud (simulated).', date: daysAgo(18), by: 'Jordan Lee', proposalId: pid });
  });
  // Spread the journey's history over the last weeks so timelines read naturally.
  const acts = store.activities.filter(a => a.clientId === AWL_ID && a.date > daysAgo(1));
  acts.forEach((a, i) => { a.date = daysAgo(Math.max(1, 28 - Math.round(i * 26 / Math.max(1, acts.length - 1)))); });
  const p = store.proposals.find(x => x.id === AWL_PID);
  if (p) {
    p.created = daysAgo(30);
    if (p.presentedAt) p.presentedAt = daysAgo(upto==='live'?26:4);
    if (p.journey?.presented?.[0]) p.journey.presented[0].date=p.presentedAt??p.created;
    if(p.journey?.agreementSent) p.journey.agreementSent=daysAgo(upto==='live'?24:3);
    p.agreements.forEach(a=>{a.created=daysAgo(upto==='live'?24:3);if(a.accepted)a.accepted.date=daysAgo(upto==='live'?22:2).slice(0,10);});
  }
  void org;
}
