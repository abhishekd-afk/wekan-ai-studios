import { editProposal, reviewCurrent } from '../../lib/actions';
import { activeFeatures } from '../../lib/agreement';
import { clientValue, economics } from '../../lib/economics';
import { pct, usd } from '../../lib/format';
import { getStore } from '../../lib/store';
import { templateById } from '../../lib/templates';
import type { StageId } from '../../lib/types';

export type Answer = { text: string; suggestion?: { label: string; apply: () => void } };
type Q = { id: string; q: string; match: RegExp };

const Qs: Q[] = [
  { id: 'why-rec', q: 'Why is this recommended?', match: /why.*(recommend|this one|suit)|recommend/i },
  { id: 'unsure', q: 'What are we still unsure about?', match: /unsure|assum|confirm|risk|missing/i },
  { id: 'alt', q: 'What are the alternatives?', match: /alternativ|other option|instead/i },
  { id: 'why-price', q: 'How was the price worked out?', match: /price|charge|how much|fee/i },
  { id: 'margin', q: 'Is my margin healthy?', match: /margin|profit|earn|make/i },
  { id: 'cheaper', q: 'The client says it’s too expensive — what can I do?', match: /expensive|cheaper|discount|budget|lower/i },
  { id: 'value', q: 'How do I explain the value?', match: /value|roi|worth|benefit/i },
  { id: 'arch', q: 'Explain the architecture simply', match: /architect|how does it work|technical|integrat/i },
  { id: 'feasible', q: 'Do I need a developer to review this?', match: /developer|feasib|review|build it/i },
  { id: 'next', q: 'What happens after this step?', match: /next|after|then what/i },
];
const byStage: Record<StageId, string[]> = {
  discovery: ['why-rec', 'unsure', 'alt', 'next'], solution: ['why-rec', 'why-price', 'margin', 'value', 'next'],
  scope: ['arch', 'feasible', 'unsure', 'next'], agreement: ['cheaper', 'value', 'next'], build: ['feasible', 'next'], launch: ['next', 'feasible'], maintain: ['value', 'next'],
};
export const suggestions = (stage: StageId, step: string) => {
  const ids = step === 'pricing' || step === 'economics' ? ['why-price', 'margin', 'cheaper'] : step === 'template' ? ['why-rec', 'alt', 'feasible'] : byStage[stage];
  return Qs.filter(q => ids.includes(q.id));
};

/** Rule-based, grounded only in this opportunity's data. Changes are offered, never applied silently. */
export function answer(text: string, pid: string): Answer {
  const s = getStore(); const p = s.proposals.find(x => x.id === pid)!; const c = s.clients.find(x => x.id === p.clientId)!;
  const t = templateById(p.templateId); const e = economics(p.pricing); const d = p.journey?.discovery;
  const q = Qs.find(x => x.q === text) ?? Qs.find(x => x.match.test(text));
  if (!q) return { text: 'I can only answer questions about this opportunity — its recommendation, pricing, margin, scope and next steps. Try one of the suggestions, or ask a developer for anything technical.' };
  switch (q.id) {
    case 'why-rec': return { text: t ? `${t.name} fits because ${t.whenToSell.toLowerCase()} ${d?.problems.filter(x => x.on).length ? `Your discovery noted: “${d.problems.filter(x => x.on)[0].text}”` : ''} It’s worth reconsidering if ${t.whenNotTo.toLowerCase()}` : 'No template is chosen yet. Pick an opportunity in Discovery, or choose a custom solution.' };
    case 'unsure': return { text: [d?.unread.length ? `Couldn’t read: ${d.unread.join(' ')}` : '', p.pricing.valueConfirmed ? '' : 'The value figures are estimates the client hasn’t confirmed.', d?.answers.access !== 'yes' ? `Access to ${p.integrations[0]?.name ?? 'their systems'} isn’t confirmed.` : '', reviewCurrent(p) ? '' : 'No technical review covers the current scope yet.'].filter(Boolean).join(' ') || 'Nothing open — the key assumptions are confirmed.' };
    case 'alt': return { text: d?.candidates.length ? `Other options from discovery: ${d.candidates.slice(1).map(id => templateById(id)?.name).filter(Boolean).join(', ') || 'none strong enough'}. You can also choose a custom solution on the Template step.` : 'Browse Templates for other options, or choose a custom solution.' };
    case 'why-price': return { text: `Delivery costs you ${usd(e.cost)} (${p.pricing.hours} h × ${usd(p.pricing.hourlyCost, 2)}${p.pricing.directCosts ? ` + ${usd(p.pricing.directCosts)} other costs` : ''}). At your ${p.pricing.targetMargin}% target margin that suggests ${usd(e.targetPrice ?? 0)}. You’ve set ${usd(p.pricing.price)}.` };
    case 'margin': {
      const healthy = e.margin !== null && e.margin >= p.pricing.targetMargin;
      return { text: `At ${usd(p.pricing.price)} you keep ${usd(e.profit)} (${pct(e.margin)}). ${healthy ? 'That meets your target.' : `That’s below your ${p.pricing.targetMargin}% target.`} After ${p.pricing.presalesHours} unpaid sales hours it’s ${usd(e.contribution)}.`,
        suggestion: !healthy && e.targetPrice ? { label: `Set the price to ${usd(e.targetPrice)} (${p.pricing.targetMargin}% margin)`, apply: () => editProposal(pid, x => { x.pricing.price = e.targetPrice!; }, 'Price set to target margin') } : undefined };
    }
    case 'cheaper': {
      const optional = activeFeatures(p).filter(f => f.optional);
      return { text: `Avoid discounting the same scope. ${optional.length ? `Moving ${optional.map(f => f.name).join(', ')} to a later phase saves ${optional.reduce((n, f) => n + f.hours, 0)} hours.` : 'Consider a smaller first phase.'} You could also reconfirm the value figures with ${c.name}.`,
        suggestion: optional.length ? { label: `Move ${optional.length} optional feature${optional.length > 1 ? 's' : ''} to a later phase`, apply: () => editProposal(pid, x => { x.disabled = [...new Set([...x.disabled, ...optional.map(f => f.id)])]; }, 'Optional features deferred') } : undefined };
    }
    case 'value': { const v = t ? clientValue(t.valueModel, p.pricing.value) : null; return { text: v ? `Lead with the outcome: ${v.sentence}, roughly ${usd(v.monthly)} a month. Say clearly it’s an estimate and invite ${c.name} to correct the inputs — that builds trust.` : 'Add the value figures on the Business value step first.' }; }
    case 'arch': return { text: t ? `In plain words: ${t.architecture.join(' → ')}. The AI never acts on its own outside these systems; it reads what it’s allowed to and hands anything unusual to a person.` : 'Custom solutions need a developer to sketch the architecture — use “Talk to a developer”.' };
    case 'feasible': return { text: p.integrations.some(i => i.readiness === 'custom') ? 'Yes — this needs a custom connector, so a developer review is worth it before you commit to a price.' : 'Probably not essential: the integrations use documented APIs. A review is still required before the agreement if you change the scope.' };
    case 'next': return { text: 'Finish this step, review the summary at the end of the stage, then confirm it. You’ll see a milestone screen and choose when to move on — nothing advances without you.' };
  }
  return { text: 'I’m not sure. Ask a developer for anything I can’t answer.' };
}
