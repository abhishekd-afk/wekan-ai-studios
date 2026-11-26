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
    ...(p.customNotes.trim() ? ['', 'Additional requirements:', p.customNotes.trim()] : []),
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
