import { useMemo, useState } from 'react';
import { ArrowRight, Check, CircleHelp, Compass, FileText, Globe, MessageSquare, StickyNote } from 'lucide-react';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { createProposal } from '../lib/actions';
import { discover, validationQuestions, type Candidate } from '../lib/discovery';
import { domain } from '../lib/format';
import { categoryName, deliveryLabel } from '../lib/templates';
import { Badge, Button, ButtonLink, Callout, Card, FillDemo, PageHeader, Textarea, feedback, useDraft } from '../ui';
import { NotFound } from './NotFound';

type Answer = 'yes' | 'no' | 'unsure';

export function DiscoverPage({ clientId }: { clientId: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === clientId && x.orgId === s.session.orgId);
  const [d, setD, clear] = useDraft(`discover-${clientId}`, { useSite: true, useNotes: true, useActivity: true, docIds: [] as string[] | null, extra: '', ran: false, chosen: '', answers: {} as Record<string, Answer> });
  const [busy, setBusy] = useState(false);
  const docs = s.documents.filter(x => x.clientId === clientId);
  const convos = s.activities.filter(a => a.clientId === clientId && a.kind !== 'system' && a.body.trim());
  const docIds = d.docIds ?? docs.map(x => x.id);
  const result = useMemo(() => {
    if (!c || !d.ran) return null;
    const notes = [d.useActivity ? convos.map(a => a.body).join('\n') : '', d.extra].filter(Boolean).join('\n');
    return discover({ ...c, description: d.useNotes ? c.description : '' }, { website: d.useSite ? c.website : '', description: d.useNotes ? c.description : '', notes, documents: docs.filter(x => docIds.includes(x.id)) }, s.templateOverrides);
  }, [c, d, convos, docs, docIds, s.templateOverrides]);
  if (!c) return <NotFound what="client" back="clients" />;

  const run = () => { setBusy(true); setTimeout(() => { setD({ ...d, ran: true, chosen: '', answers: {} }); setBusy(false); }, 650); };
  const sources = [
    c.website && { key: 'useSite', icon: <Globe size={15} />, label: `Website · ${domain(c.website)}`, on: d.useSite },
    c.description && { key: 'useNotes', icon: <StickyNote size={15} />, label: 'Client notes', on: d.useNotes },
    convos.length > 0 && { key: 'useActivity', icon: <MessageSquare size={15} />, label: `${convos.length} logged conversation${convos.length > 1 ? 's' : ''}`, on: d.useActivity },
  ].filter(Boolean) as { key: 'useSite' | 'useNotes' | 'useActivity'; icon: JSX.Element; label: string; on: boolean }[];

  const chosen = result?.status === 'ok' ? [result.recommended, ...result.alternatives].find(x => x.template.id === (d.chosen || result.recommended.template.id))! : null;

  const create = () => {
    if (!chosen || result?.status !== 'ok') return;
    const id = feedback(createProposal({ clientId, templateId: chosen.template.id, source: 'discovery', problem: chosen.problem, discovery: { recommended: result.recommended.template.id, alternatives: result.alternatives.map(a => a.template.id), facts: result.facts.map(f => f.text), assumptions: result.assumptions, answers: d.answers } }));
    if (id) { clear(); go(`proposals/${id}`); }
  };

  return <div className="content-narrow" style={{ margin: '0 auto' }}>
    <PageHeader crumbs={[{ label: 'Clients', to: 'clients' }, { label: c.name, to: `clients/${clientId}` }, { label: 'Find an opportunity' }]} title={`Find an opportunity for ${c.name}`} description="We compare what you know about this client with proven solution templates and show one recommendation with up to two alternatives." />

    {!result && <Card>
      <div className="stack">
        <div className="row-between"><h3 className="section-title" style={{ margin: 0 }}>Use what you already know</h3><FillDemo onFill={() => setD({ ...d, extra: demoNotes(c.industry) })} /></div>
        {sources.length ? <div className="stack-sm">{sources.map(x => <label key={x.key} className="check"><input type="checkbox" checked={x.on} onChange={e => setD({ ...d, [x.key]: e.target.checked })} /><span className="row">{x.icon}{x.label}</span></label>)}
          {docs.map(x => <label key={x.id} className="check"><input type="checkbox" checked={docIds.includes(x.id)} onChange={e => setD({ ...d, docIds: e.target.checked ? [...docIds, x.id] : docIds.filter(i => i !== x.id) })} /><span className="row"><FileText size={15} />{x.name}{!x.readable && <Badge tone="amber">Not readable</Badge>}</span></label>)}
        </div> : <p className="muted">There’s nothing saved about {c.name} yet — add a few sentences below.</p>}
        <Textarea label="Anything else?" optional value={d.extra} onChange={e => setD({ ...d, extra: e.target.value })} rows={4} placeholder="Paste meeting notes or a transcript, or describe what the client does and where they lose time." hint="Specific problems and the systems they use lead to better suggestions." />
        <div className="row-between"><ButtonLink to={`clients/${clientId}`} variant="ghost">Cancel</ButtonLink><Button variant="primary" loading={busy} onClick={run} icon={<Compass size={15} />}>Find opportunities</Button></div>
      </div>
    </Card>}

    {result && <div className="stack-lg">
      {result.unread.length > 0 && <Callout tone="warning" title="Some sources couldn’t be used">{result.unread.map(u => <div key={u}>{u}</div>)}</Callout>}

      {result.status === 'insufficient' && <Card><div className="stack">
        <div><h3 className="section-title">We need a little more to go on</h3><p className="muted">Recommending something now would be guesswork. A few sentences on any of these is enough:</p></div>
        <ul className="check-list">{result.ask.map(q => <li key={q}><CircleHelp size={15} />{q}</li>)}</ul>
        <Textarea label="Add details" value={d.extra} onChange={e => setD({ ...d, extra: e.target.value })} rows={4} />
        <div className="row-between"><FillDemo onFill={() => setD({ ...d, extra: 'They sell home décor on Shopify. Staff spend hours answering sizing questions by email and shoppers abandon when unsure what fits.' })} /><Button variant="primary" onClick={run} loading={busy}>Try again</Button></div>
      </div></Card>}

      {result.status === 'no-fit' && <Card><div className="stack">
        <h3 className="section-title" style={{ margin: 0 }}>No credible opportunity yet</h3><p className="muted">{result.reason}</p>
        <p className="muted">A short discovery conversation usually reveals one. Ask where staff repeat the same work, which questions customers ask most, and which systems hold the answers.</p>
        <div className="row wrap"><Button variant="primary" onClick={() => go(`clients/${clientId}/activity`)}>Log a discovery call</Button><Button onClick={() => setD({ ...d, ran: false })}>Add more information</Button><ButtonLink to="templates" variant="ghost">Browse templates</ButtonLink></div>
      </div></Card>}

      {result.status === 'ok' && chosen && <>
        <div className="row-between"><h2 style={{ fontSize: 17, fontWeight: 600 }}>{chosen === result.recommended ? 'Recommended' : 'Alternative'}</h2><button className="text-link" onClick={() => setD({ ...d, ran: false })}>Change inputs</button></div>
        <OpportunityCard o={chosen} recommended={chosen === result.recommended} />

        <Card title="Confirm with the client" action={<span className="subtle" style={{ fontSize: 12.5 }}>Optional · saved to the proposal</span>}>
          <div className="stack">{validationQuestions(chosen.template, c).map(q => <div key={q.id} className="row-between wrap" style={{ alignItems: 'flex-start' }}>
            <p style={{ flex: 1, minWidth: 240, fontSize: 13.5 }}>{q.q}</p>
            <div className="segmented">{(['yes', 'no', 'unsure'] as Answer[]).map(a => <button key={a} type="button" className={d.answers[q.id] === a ? 'on' : ''} aria-pressed={d.answers[q.id] === a} onClick={() => setD({ ...d, answers: { ...d.answers, [q.id]: a } })}>{a === 'unsure' ? 'Not sure' : a[0].toUpperCase() + a.slice(1)}</button>)}</div>
          </div>)}
            {d.answers.demand === 'no' && <Callout tone="warning" title="The problem may not be real for this client">Consider an alternative below, or keep the client record without a proposal.</Callout>}
            {d.answers.existing === 'yes' && <Callout tone="warning" title="Their current tools may already cover this">Only continue if you can show what this adds — otherwise choose an alternative.</Callout>}
            {d.answers.access === 'no' && <Callout tone="warning" title="Access is a delivery risk">You can still draft the proposal; the technical review will flag it.</Callout>}
          </div>
        </Card>

        <div className="row-between"><span className="muted" style={{ fontSize: 13 }}>Creates a draft with scope, pricing and a client walkthrough you can edit.</span><Button variant="primary" size="lg" onClick={create}>Create proposal <ArrowRight size={15} /></Button></div>

        {result.alternatives.length + 1 > 1 && <section><h3 className="section-title">{chosen === result.recommended ? 'Alternatives' : 'Other options'}</h3><div className="stack-sm">
          {[result.recommended, ...result.alternatives].filter(x => x !== chosen).map(a => <div key={a.template.id} className="card"><div className="card-body row-between wrap">
            <div style={{ minWidth: 0, flex: 1 }}><div className="row"><strong style={{ fontWeight: 500 }}>{a.template.name}</strong>{a === result.recommended && <Badge tone="blue">Recommended</Badge>}<Badge>{a.confidence} fit</Badge></div><p className="muted" style={{ fontSize: 13 }}>{a.outcome}</p></div>
            <Button size="sm" onClick={() => setD({ ...d, chosen: a.template.id, answers: {} })}>View</Button>
          </div></div>)}
        </div></section>}

        <section className="grid-2">
          <Card title="What we know"><ul className="check-list" style={{ fontSize: 13.5 }}>{result.facts.length ? result.facts.map(f => <li key={f.text}><Check size={14} /><span>{f.text} <span className="subtle">— {f.source}</span></span></li>) : <li className="muted">No direct evidence quoted.</li>}</ul></Card>
          <Card title="What we’re assuming"><ul className="check-list" style={{ fontSize: 13.5 }}>{result.assumptions.map(a => <li key={a}><CircleHelp size={14} style={{ color: 'var(--amber)' }} /><span>{a}</span></li>)}</ul></Card>
        </section>
      </>}
    </div>}
  </div>;
}

/** Demo meeting notes that match the client's industry, so the demo never suggests a mismatched solution. */
function demoNotes(industry: string) {
  if (/shopify|retail|e-commerce/i.test(industry)) return 'From our last call: staff answer the same product-fit and sizing questions every day by email, and shoppers abandon when they can’t tell what fits. They use Shopify and don’t have chat on the site.';
  if (/professional|accounting|legal/i.test(industry)) return 'From our last call: two staff spend most mornings re-typing client intake forms and invoices into the practice system. Errors cause rework before deadlines. Forms arrive as PDFs by email.';
  if (/health|dental|clinic/i.test(industry)) return 'From our last call: the front desk is overwhelmed by booking calls, and patients can only book by phone during office hours.';
  if (/logistic|transport|freight/i.test(industry)) return 'From our last call: customers call dispatch hundreds of times a month asking where their shipment is. Tracking data exists in the dispatch system API.';
  return 'From our last call: the team answers the same customer questions every day and wants staff time back. Answers already exist in their FAQ and help pages.';
}

function OpportunityCard({ o, recommended }: { o: Candidate; recommended: boolean }) {
  return <div className="card"><div className="card-body stack">
    <div className="row-between wrap"><div><span className="eyebrow">{categoryName(o.template.category)}</span><h3 style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-.01em' }}>{o.template.name}</h3></div>
      <div className="row">{recommended && <Badge tone="blue">Best match</Badge>}<Badge tone={o.confidence === 'Strong' ? 'green' : o.confidence === 'Moderate' ? 'amber' : 'gray'}>{o.confidence} fit</Badge><Badge>{deliveryLabel[o.template.delivery]}</Badge></div></div>
    <div className="grid-2">
      <div className="qa"><div><h4>Business problem</h4><p>{o.problem}</p></div><div><h4>Proposed solution</h4><p>{o.solution}</p></div><div><h4>Potential outcome</h4><p>{o.outcome}</p></div></div>
      <div className="qa"><div><h4>Why it may fit</h4><ul>{o.fit.map(f => <li key={f}>{f}</li>)}</ul></div><div><h4>Not yet confirmed</h4><ul>{o.unconfirmed.map(f => <li key={f}>{f}</li>)}</ul></div></div>
    </div>
  </div></div>;
}
