import { ArrowLeft, Check, Printer } from 'lucide-react';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { activeFeatures } from '../lib/agreement';
import { clientValue, economics } from '../lib/economics';
import { day, usd } from '../lib/format';
import { templateById } from '../lib/templates';
import { Button } from '../ui';
import { Walkthrough } from './Walkthrough';
import { NotFound } from './NotFound';

/** Client-facing. Must never render agency cost, profit, margin, rates or hours. */
export function Presentation({ id }: { id: string }) {
  const s = useStore(); const p = s.proposals.find(x => x.id === id && x.orgId === s.session.orgId);
  if (!p) return <div className="content"><NotFound what="proposal" back="proposals" /></div>;
  const c = s.clients.find(x => x.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId)!; const t = templateById(p.templateId);
  const e = economics(p.pricing); const cv = t ? clientValue(t.valueModel, p.pricing.value) : null;
  const weeks = Math.max(2, Math.ceil(p.pricing.hours / 15) + 1);
  return <div className="present">
    <div className="present-bar"><Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => go(`proposals/${id}`)}>Back to proposal</Button>
      <span className="subtle" style={{ fontSize: 13 }}>Client view · your costs and margins are hidden</span>
      <div className="row"><Button variant="ghost" icon={<Printer size={15} />} onClick={() => print()}>Print / PDF</Button><Button variant="primary" onClick={() => go(`proposals/${id}`)}>Done presenting</Button></div></div>
    <article className="present-doc">
      <header><span className="eyebrow">Prepared for {c.name} by {org.name} · {day(new Date().toISOString())}</span><h1 style={{ marginTop: 10 }}>{p.outcome}</h1>{p.problem && <p className="lead">{p.problem}</p>}</header>
      {t && <section><h2>How it works</h2><Walkthrough template={t} client={c.name} context={`${c.description} ${c.industry} ${p.customNotes}`} /></section>}
      <section><h2>What’s included</h2><ul className="check-list">{activeFeatures(p).map(f => <li key={f.id}><Check size={16} />{f.name}</li>)}</ul>
        {p.disabled.length > 0 && <p className="muted" style={{ marginTop: 12, fontSize: 14 }}>Later phase: {p.features.filter(f => p.disabled.includes(f.id)).map(f => f.name).join(', ')}.</p>}</section>
      {cv && <section><h2>Expected impact</h2><p style={{ fontSize: 16 }}>{cv.sentence} — roughly <strong>{usd(cv.monthly)} a month</strong>.</p>
        <p className="muted" style={{ marginTop: 6, fontSize: 14 }}>{p.pricing.valueConfirmed ? 'Based on figures we agreed together.' : 'An estimate based on assumptions we’ll confirm with you — not a guarantee.'}</p></section>}
      <section><h2>Investment</h2><div className="invest">
        <div><span className="muted">One-time implementation</span><strong>{usd(p.pricing.price)}</strong></div>
        {e.clientMonthly > 0 && <div><span className="muted">Ongoing support, hosting and AI usage</span><strong>{usd(e.clientMonthly)}<span style={{ fontSize: 15, fontWeight: 500 }}>/month</span></strong><span className="subtle" style={{ fontSize: 13 }}>Usage above the estimate is billed at cost.</span></div>}
      </div></section>
      <section><h2>What we’ll need from you</h2><ul className="check-list">{p.integrations.map(i => <li key={i.id}><Check size={16} />{i.authorization}</li>)}{(t?.clientInputs ?? ['A named owner for the solution']).map(x => <li key={x}><Check size={16} />{x}</li>)}</ul></section>
      <section><h2>Timeline</h2><p>About {weeks} weeks from approval to launch, including testing with your team.</p></section>
      <section><h2>Next steps</h2><ol style={{ paddingLeft: 20, margin: 0, display: 'grid', gap: 6 }}><li>Confirm the scope and assumptions together.</li><li>We send a short agreement based on this proposal.</li><li>We set up access, build, test and launch.</li></ol></section>
    </article>
  </div>;
}
