import { economics } from './economics';
import { day, hash, usd } from './format';
import type { Client, Organization, Proposal } from './types';

export const defaultTerms = `Payment: 50% on signature, 50% on go-live. Invoices are due within 14 days.
Change requests outside this scope are quoted separately and require written approval.
The client provides timely access to the systems listed and owns its data and accounts.
Either party may end ongoing support with 30 days' written notice.`;

export const activeFeatures = (p: Proposal) => p.features.filter(f => !p.disabled.includes(f.id));

/** Material terms only: scope, integrations and money. Wording-only changes do not require re-acceptance. */
const commercialFields = (p: Proposal) => [activeFeatures(p).map(f => f.name), p.integrations.map(i => i.id), p.pricing.price, p.pricing.maintenanceFee, p.pricing.monthlyRunning];
export const legacyCommercialFingerprint = (p: Proposal) => hash(JSON.stringify(commercialFields(p)));
export const commercialFingerprint = (p: Proposal) => hash(JSON.stringify([
  ...commercialFields(p), p.customNotes.trim(), p.integrations.map(i => [i.name, i.readiness, i.authorization]),
  p.review?.outcome === 'conditions' ? p.review.conditions.trim() : '',
]));

/** Technical fingerprint: only components and integrations, so price edits never invalidate a review. */
export const legacyTechnicalFingerprint = (p: Proposal) =>
  hash(JSON.stringify([activeFeatures(p).map(f => f.name).sort(), p.integrations.map(i => i.id).sort(), p.templateId]));
export const technicalFingerprint = (p: Proposal) =>
  hash(JSON.stringify([activeFeatures(p).map(f => f.name).sort(), p.integrations.map(i => JSON.stringify([i.id, i.readiness, i.authorization])).sort(), p.templateId, p.customNotes.trim()]));

export function agreementText(p: Proposal, client: Client, org: Organization, terms: string, version: number) {
  const e = economics(p.pricing);
  const lines = [
    `SERVICES AGREEMENT — ${p.title}`,
    `Version ${version} · Prepared ${day(new Date().toISOString())}`,
    '',
    `Between ${org.name} ("Agency") and ${client.name} ("Client").`,
    '',
    '1. Outcome',
    p.outcome,
    '',
    '2. Scope of work',
    ...activeFeatures(p).map(f => `  • ${f.name}`),
    ...(p.disabled.length ? ['', 'Not included in this phase:', ...p.features.filter(f => p.disabled.includes(f.id)).map(f => `  • ${f.name}`)] : []),
    '',
    '3. Systems and access the client provides',
    ...(p.integrations.length ? p.integrations.map(i => `  • ${i.name}: ${i.authorization}`) : ['  • None beyond hosting accounts.']),
    ...(p.review?.outcome === 'conditions' && p.review.conditions.trim() ? ['', 'Delivery conditions:', `  • ${p.review.conditions.trim()}`] : []),
    '',
    ...(p.approvalCondition?.met ? ['Client approval condition addressed: '+p.approvalCondition.text, ''] : []),
    '4. Fees',
    `  • Implementation: ${usd(p.pricing.price)} (fixed fee)`,
    ...(e.clientMonthly > 0 ? [`  • Ongoing: ${usd(e.clientMonthly)} per month (support and maintenance ${usd(p.pricing.maintenanceFee)}, hosting and AI usage estimate ${usd(p.pricing.monthlyRunning)}). Usage above the estimate is billed at cost.`] : []),
    '',
    '5. Terms',
    terms,
    '',
    '6. Acceptance',
    'Accepted by the Client: ______________________   Date: __________',
  ];
  return lines.join('\n');
}

/* ---------- Structured, client-facing agreement document (no agency cost, profit or margin) ---------- */
export type ContractTerms = { payment: string; start: string; term: string };
export type DocCondition = { text: string; owner: 'Client' | 'Agency' | 'NitroStack'; when?: 'before' | 'delivery' };
export type FeeLine = { item: string; basis: string; amount: number; monthly: boolean };
export type AgreementDoc = {
  solution: string; outcome: string;
  agency: { name: string; website?: string }; client: { name: string; website: string; contact?: string };
  scope: string[]; excluded: string[]; integrations: string[];
  deliverables: string[];
  fees: FeeLine[]; monthlyTotal: number; terms: [string, string][];
  agencyDuties: string[]; clientDuties: string[];
  assumptions: string[];
};

const professional = /legal|law\b|lawyer|solicitor|attorney|health|dental|medical|clinic|accountin|tax|financ|advis|insurance|pharm/i;
const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Builds the document from the agreed proposal. Only client-facing figures: fees, never costs or margins. */
export function agreementDocument(p: Proposal, client: Client, org: Organization, opts: { contract: ContractTerms; conditions?: DocCondition[]; terms?: string; contact?: { name: string; title: string }; clientInputs?: string[] }): AgreementDoc {
  const e = economics(p.pricing); const features = activeFeatures(p);
  const delivery = (opts.conditions ?? []).filter(x => x.when === 'delivery');
  const fees: FeeLine[] = [{ item: 'Implementation', basis: 'One-time, fixed fee', amount: p.pricing.price, monthly: false }];
  if (p.pricing.maintenanceFee > 0) fees.push({ item: 'Support & maintenance', basis: 'Monthly, from go-live', amount: p.pricing.maintenanceFee, monthly: true });
  if (p.pricing.monthlyRunning > 0) fees.push({ item: 'Hosting & AI usage', basis: 'Monthly estimate, passed through at cost', amount: p.pricing.monthlyRunning, monthly: true });
  const hasAccess = p.integrations.length > 0;
  const inputs = (opts.clientInputs ?? []).filter(x => !(hasAccess && /access/i.test(x)));
  const context = `${client.industry} ${client.description} ${p.title}`;
  const extraTerms = (opts.terms ?? '').split('\n').map(x => x.trim()).filter(Boolean)
    .filter(x => !/^payment\s*:/i.test(x) && !(/notice/i.test(x) && /notice/i.test(opts.contract.term)) && !/provides timely access/i.test(x));
  return {
    solution: p.title, outcome: p.outcome,
    agency: { name: org.name, website: org.website }, client: { name: client.name, website: client.website, contact: opts.contact ? `${opts.contact.name}${opts.contact.title ? `, ${opts.contact.title}` : ''}` : undefined },
    scope: features.map(f => f.name),
    excluded: p.features.filter(f => p.disabled.includes(f.id)).map(f => f.name),
    integrations: p.integrations.map(i => i.name),
    deliverables: [
      `A working ${p.title.endsWith(` for ${client.name}`) ? p.title.slice(0, -` for ${client.name}`.length) : p.title} covering the scope in section 2, configured with ${client.name}’s approved content.`,
      `Acceptance testing against agreed criteria, with ${client.name}’s sign-off before go-live.`,
      'Deployment to the live environment and a verification check once live.',
      'Handover of access details and a record of the configuration.',
      ...(e.clientMonthly > 0 ? ['Ongoing support and maintenance from go-live, as set out in section 4.'] : []),
      ...delivery.filter(x => x.owner !== 'Client').map(x => `Agreed condition: ${x.text}`),
    ],
    fees, monthlyTotal: e.clientMonthly,
    terms: [['Payment', opts.contract.payment], ['Start', opts.contract.start], ['Ongoing support', opts.contract.term]],
    agencyDuties: [
      'Build and configure the scope in section 2.',
      `Test with ${client.name} and fix defects found before go-live.`,
      'Deploy, verify and monitor the live solution.',
      'Quote any change request before work on it starts.',
      ...delivery.filter(x => x.owner === 'Agency').map(x => x.text),
    ],
    clientDuties: [
      ...p.integrations.map(i => `${i.name}: ${i.authorization.replace(/\.$/, '')}.`),
      ...inputs.map(x => `Provide ${lc(x)}.`),
      `Name a contact${opts.contact ? ` (${opts.contact.name})` : ''} who approves content and test results.`,
      'Review and approve content before it goes live.',
      ...delivery.filter(x => x.owner === 'Client').map(x => x.text),
    ],
    assumptions: [
      `The solution answers only from content and data ${client.name} has supplied or approved.`,
      ...(professional.test(context) ? ['It provides general information and is not a substitute for professional advice.'] : []),
      ...(p.pricing.monthlyRunning > 0 ? ['Hosting and AI usage is an estimate; usage above it is passed through at cost.'] : []),
      ...(p.integrations.length ? [`${p.integrations.map(i => i.name).join(', ')} ${p.integrations.length > 1 ? 'remain' : 'remains'} subject to the provider’s own terms and availability.`] : []),
      ...(p.review?.outcome === 'conditions' && p.review.conditions.trim() ? [`Delivery condition: ${p.review.conditions.trim()}`] : []),
      ...(p.approvalCondition?.met ? [`Client approval condition addressed: ${p.approvalCondition.text}`] : []),
      ...extraTerms,
    ],
  };
}

/** Plain-text export of the structured document, same order and numbering as the rendered page. */
export function agreementDocText(d: AgreementDoc, version: number, date: string) {
  const list = (xs: string[]) => xs.map(x => `  • ${x}`);
  const money = (f: FeeLine) => `${usd(f.amount)}${f.monthly ? ' / month' : ''}`;
  return [
    'SERVICES AGREEMENT', d.solution, `Version ${version} · ${day(date)}`, 'Illustrative draft — not legally reviewed', '',
    '1. Parties', `  Agency: ${d.agency.name}${d.agency.website ? ` (${d.agency.website})` : ''}`, `  Client: ${d.client.name} (${d.client.website})${d.client.contact ? `, represented by ${d.client.contact}` : ''}`, '',
    '2. Scope of work', `  ${d.outcome}`, ...list(d.scope), ...(d.excluded.length ? ['  Not included in this phase:', ...list(d.excluded)] : []), '',
    '3. Deliverables', ...list(d.deliverables), '',
    '4. Commercial terms', ...d.fees.map(f => `  ${f.item} — ${f.basis}: ${money(f)}`), ...(d.monthlyTotal > 0 ? [`  Estimated monthly total: ${usd(d.monthlyTotal)} / month`] : []), ...d.terms.map(([k, v]) => `  ${k}: ${v}`), '',
    '5. Responsibilities', '  Agency:', ...list(d.agencyDuties), '  Client:', ...list(d.clientDuties), '',
    '6. Assumptions & exclusions', ...list(d.assumptions), '',
    '7. Acceptance', `  By signing, both parties agree to the scope, fees and terms in version ${version} of this agreement.`, '',
    `  For ${d.agency.name}`, '  Signature: ______________________', '  Name: ______________________', '  Title: ______________________', '  Date: __________', '',
    `  For ${d.client.name}`, '  Signature: ______________________', '  Name: ______________________', '  Title: ______________________', '  Date: __________',
  ].join('\n');
}
