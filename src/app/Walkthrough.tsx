import { useEffect, useState } from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import type { Template } from '../lib/types';
import { Button } from '../ui';

export const cardText: Record<string, string> = {
  variant: 'Grey linen · In stock · Ships in 5–7 days', booking: 'Tue 10:00 · Thu 14:30 — Book', crm: 'HubSpot · New qualified lead · Owner: Sales', source: 'Source: Help center › Returns policy',
  handoff: 'Ticket created · Priority: normal · Assigned: Support', slots: 'Tue 9:30 · Thu 2:00', confirm: 'Booked ✓ · Confirmation email sent', compare: 'P-200 vs P-250 · flow, noise, price',
  doc: 'intake_form_0412.pdf · 2 pages', fields: '9 / 10 fields · 1 needs review', done: 'Exported ✓', lead: 'Lead · 120 employees · Pricing enquiry', digest: 'Daily digest · 3 need action',
  draft: 'Draft reply ready for review', report: 'Weekly report.pdf · summary inside', approve: 'Approve · Decline', stock: 'East · 120 units · $412', status: 'Shipped · ETA Thursday',
  timeline: 'Picked up → Hub → Out for delivery', quote: 'Indicative quote · $4,850', config: 'Valid ✓ · $1,640 · 4 weeks', actions: 'Reassign · Notify customer', invoice: 'Invoice #1042 · Paid',
  service: 'Immigration · Visas and residence permits · Approved service description', request: 'Service request · Immigration · 3 employees · March · Contact captured', route: 'Assigned: IP coordinator · Summary attached',
  widget: 'Interactive card · 3 items', confirm2: 'Confirm · Cancel', table: 'Table · 3 rows',
};

/** Shopping examples follow what the client actually sells (from their record), so the preview reflects the selected client. */
const profiles = [
  { re: /\brugs?\b|carpet/i, ask: 'I need a rug for a 10×12 ft living room, under $600.', reply: 'Here are three rugs from {client} sized for a 10×12 room and within budget.', cards: ['Wool flatweave 9×12 · $540', 'Jute blend 9×12 · $390', 'Washable low-pile 8×10 · $310'], follow: 'Is the jute one OK over underfloor heating?', followReply: 'Yes — the jute blend is rated for underfloor heating and ships in 3–5 days.' },
  { re: /apparel|clothing|fashion|shoes|boots/i, ask: 'Looking for waterproof hiking boots, size 9, under $180.', reply: 'Three waterproof styles from {client} are in stock in size 9.', cards: ['Trail Mid GTX · $169', 'Ridge Low WP · $145', 'Summit Leather · $179'], follow: 'Do the Trail Mids run small?', followReply: 'Reviews say true to size; half a size up if you wear thick socks.' },
  { re: /lighting|lamps?\b/i, ask: 'I want a warm floor lamp for a reading corner.', reply: 'These three floor lamps from {client} have warm, dimmable light.', cards: ['Arc brass · $289', 'Linen tripod · $179', 'Matte black task · $149'], follow: 'Does the tripod take a smart bulb?', followReply: 'Yes — standard E26 fitting, compatible with smart bulbs.' },
];

/** Client-specific script for a template (also used by the interactive demo). */
export function scriptFor(template: Template, context: string) {
  const prof = template.id === 'shopify-shopping' ? profiles.find(x => x.re.test(context)) : undefined;
  const steps = prof ? [{ user: prof.ask, reply: prof.reply, card: 'products' }, { user: prof.follow, reply: prof.followReply, card: 'variant2' }, template.walkthrough.steps[2]] : template.walkthrough.steps;
  return { steps, productCards: prof?.cards ?? ['Compact sofa · $980', 'Linen 2-seater · $1,140', 'Modular 3-piece · $1,190'] };
}

export function Walkthrough({ template, client, context = '', compact }: { template: Template; client: string; context?: string; compact?: boolean }) {
  const prof = template.id === 'shopify-shopping' ? profiles.find(x => x.re.test(context)) : undefined;
  const steps = prof ? [{ user: prof.ask, reply: prof.reply, card: 'products' }, { user: prof.follow, reply: prof.followReply, card: 'variant2' }, template.walkthrough.steps[2]] : template.walkthrough.steps;
  const productCards = prof?.cards ?? ['Compact sofa · $980', 'Linen 2-seater · $1,140', 'Modular 3-piece · $1,190'];
  const [i, setI] = useState(0);
  useEffect(() => { setI(0); }, [template.id, client]);
  const fill = (s: string) => s.replaceAll('{client}', client);
  const kind = template.walkthrough.kind;
  const frameTitle = kind === 'integration' ? 'ChatGPT · connected to ' + client : kind === 'automation' ? `${client} · automation run` : kind === 'app' ? `${client} portal` : `${client} website`;
  const shown = steps.slice(0, i + 1);
  return <div className="walk" aria-label={`Example walkthrough for ${client}`}>
    <div className="walk-bar"><span className="dots"><i /><i /><i /></span><span>{frameTitle}</span><span style={{ marginLeft: 'auto' }} className="subtle">Illustrative example</span></div>
    <div className="walk-stage" style={compact ? { minHeight: 180 } : undefined}>
      {kind === 'automation' ? <div className="flow">{shown.map((s, n) => <div className="flow-step" key={n}><span className="n">{n + 1}</span><div><div>{fill(s.reply)}</div>{s.card && <div className="subtle" style={{ fontSize: 12.5, marginTop: 4 }}>{cardText[s.card] ?? s.card}</div>}</div></div>)}</div>
        : shown.map((s, n) => <div key={n} className="stack-sm">
          {s.user && <div className="bubble user">{fill(s.user)}</div>}
          {kind === 'integration' && s.user && <span className="tool-call">→ {client.toLowerCase().replace(/[^a-z]+/g, '_')}.{template.id.includes('crm') ? 'update_deal' : 'query'}()</span>}
          {s.user ? <div className="bubble bot">{fill(s.reply)}{s.card === 'products' ? <div className="mini-card">{productCards.map(p => <div key={p}><div className="ph" />{p}</div>)}</div> : s.card && s.card !== 'variant2' && <div className="mini-card" style={{ gridTemplateColumns: '1fr' }}><div>{cardText[s.card] ?? s.card}</div></div>}</div>
            : <div className="bubble sys">{fill(s.reply)}</div>}
        </div>)}
    </div>
    <div className="walk-foot">
      <span className="progress-dots" aria-label={`Step ${i + 1} of ${steps.length}`}>{steps.map((_, n) => <i key={n} className={n <= i ? 'on' : ''} />)}</span>
      {i < steps.length - 1 ? <Button size="sm" onClick={() => setI(i + 1)}>Next step <ChevronRight size={14} /></Button> : <Button size="sm" variant="ghost" onClick={() => setI(0)} icon={<RotateCcw size={13} />}>Replay</Button>}
    </div>
  </div>;
}
