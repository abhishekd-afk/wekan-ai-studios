import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, FileText, Globe, MessageSquare, Pencil, Upload } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go } from '../../lib/router';
import { applyTemplate, confirmStage, freshDiscovery, journeyLink, markStep, setDiscovery, setJourney, stageState } from '../../lib/journey';
import { blueprint, kindFor, questionTotal, questionsFor, recommend, volumeFromAnswers, type Rec } from '../../lib/insight';
import { outcomeFor } from '../../lib/model';
import { addDocuments, editProposal } from '../../lib/actions';
import { domain } from '../../lib/format';
import { siteSnapshots } from '../../lib/discovery';
import { existingAssistant } from '../../lib/insight';
import { ClientLogo } from '../Clients';
import { categories, categoryName, nameIn, templateById } from '../../lib/templates';
import { Button, FillDemo, toast } from '../../ui';
import type { Category, ProfileField, Proposal } from '../../lib/types';
import { Celebrate, StepFrame, goNext } from './Frame';
import { TemplateArt } from '../Templates';
import { scriptFor } from '../Walkthrough';

const provLabel: Record<ProfileField['source'], [string, string]> = { observed: ['fact', 'Seen on website'], agency: ['prepared', 'From your notes'], inferred: ['assume', 'Our inference'] };
const demoNotes: Record<string, string> = {
  retail: 'Call with the owner: shoppers email every day asking which size or fit is right, and returns are high when they guess. About 2,000 orders a month on Shopify. No chat on the site today.',
  health: 'Practice manager says the front desk is overwhelmed by booking calls on Mondays and patients can only book by phone during office hours. They use Google Calendar.',
  docs: 'Two staff spend most mornings re-typing client intake PDFs into the practice system — around 300 forms a month. Errors cause rework before deadlines.',
  logistics: 'Customers and retailers call dispatch about 900 times a month asking where their shipment is. The dispatch system has a REST API.',
  distribution: 'Dealers phone and email every day for stock levels and price lists. Stock lives in the ERP; the sales team copies figures by hand.',
  general: 'The team answers the same customer questions every day and wants staff time back. Answers already exist in their FAQ.',
  legal: 'Demo assumption (fictional): coordinators say many website requests arrive without enough detail to prepare a service proposal, so they follow up by email before a lawyer can be matched.',
};
/** Where AI usually helps along a customer journey, by business type (labelled as possibilities to confirm). */
const journeys: Record<string, string[]> = {
  retail: ['Finds products', 'Asks before buying', 'Places the order', 'Tracks delivery', 'Returns or reorders'],
  health: ['Looks up treatments', 'Calls to book', 'Gets reminders', 'Attends', 'Pays and rebooks'],
  docs: ['Sends documents', 'Staff re-type data', 'Review and approval', 'Work delivered', 'Follow-up questions'],
  logistics: ['Books a shipment', 'Shipment in transit', 'Asks where it is', 'Delivered', 'Claims or exceptions'],
  distribution: ['Dealer asks stock/price', 'Places order', 'Order processed', 'Delivered', 'Reorders'],
  general: ['Finds the business', 'Asks a question', 'Becomes a customer', 'Gets the service', 'Comes back'],
};
const friction: Record<string, number[]> = { retail: [1, 3], health: [1], docs: [1], logistics: [2], distribution: [0], general: [1], legal: [0, 4] };
const demoAnswers: Record<string, Record<string, string>> = {
  retail: { help: 'Choosing products', orders: '1,000 – 5,000', tools: 'No', catalogue: 'Over 500' },
  health: { booking: 'Phone only', calls: 'Prices and treatments', calendar: 'Google Calendar or Calendly' },
  docs: { paper: 'Client intake forms', volume: 'Over 300', dest: 'A practice-management system' },
  logistics: { contact: 'Delivery status', api: 'Yes' },
  distribution: { who: 'Dealers and resellers', topic: 'Stock and prices', data: 'An ERP system' },
  general: { time: 'Answering customer questions', often: 'Every day', existing: 'No' },
};

export function DiscoveryStep({ p, step, sub }: { p: Proposal; step: string; sub?: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId);
  const d = p.journey?.discovery;
  useEffect(() => { if (!d) setJourney(p.id, j => { j.discovery = freshDiscovery(getStore(), c); }); }, [d, p.id, c]);
  const [notes, setNotes] = useState(d?.context.notes ?? ''); const [edit, setEdit] = useState(''); const [draft, setDraft] = useState('');
  const file = useRef<HTMLInputElement>(null);
  if (!d) return null;
  const F = { p, stage: 'discovery' as const, step };
  const help = { prompt: 'Not sure this is the right opportunity?', kinds: ['consultation' as const] };
  const kind = kindFor(s, c, d);

  if (step === 'context') {
    const site = domain(c.website); const readable = d.businessSources.some(x => x.startsWith('Website'));
    const convos = s.activities.filter(a => a.clientId === c.id && a.kind !== 'system' && a.body.trim()).length;
    const docs = s.documents.filter(x => x.clientId === c.id);
    const toggle = (k: 'useSite' | 'useNotes' | 'useDocs') => setDiscovery(p.id, x => { x.context[k] = !x.context[k]; });
    const src = (on: boolean, k: 'useSite' | 'useNotes' | 'useDocs', icon: JSX.Element, title: string, detail: string, warn?: boolean) =>
      <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={on} onChange={() => toggle(k)} style={{ width: 18, height: 18, marginTop: 6, accentColor: 'var(--accent)' }} />
        <span className="item-icon">{icon}</span><span className="item-text"><strong>{title}</strong><small className={warn ? 'assume' : undefined}>{detail}</small></span></label>;
    return <StepFrame {...F} back={`clients/${c.id}`} title={`What do we already know about ${c.name}?`} lede="We’ll read these first, so you only answer what we can’t find."
      info={{ why: 'Using what you already have avoids asking the client for things you know, and keeps recommendations grounded.', example: 'Meeting notes such as “customers email us about sizing every day”.' }}
      badge={<FillDemo onFill={() => setNotes(demoNotes[kind])} />} help={help}
      primary={<Button variant="primary" size="lg" onClick={() => {
        const next = freshDiscovery(getStore(), c, { ...d.context, notes });
        setJourney(p.id, j => { j.discovery = { ...next, answers: d.answers, chosen: d.chosen, demoAnswersUsed:d.demoAnswersUsed }; }); markStep(p.id, 'discovery', 'context'); goNext(p, 'discovery', 'context');
      }}>Build the business profile</Button>}>
      <div className="item-list">
        {site && src(d.context.useSite, 'useSite', <Globe size={16} />, `Website · ${site}`, readable ? (siteSnapshots[site] ? `Public site read on ${siteSnapshots[site].date} and translated to English — no live crawl in the prototype` : 'Readable (demo observations — no live crawl)') : 'Couldn’t read this site in the prototype — describe the business below', !readable)}
        {src(d.context.useNotes, 'useNotes', <MessageSquare size={16} />, 'Client record and conversations', `${convos} logged conversation${convos === 1 ? '' : 's'} plus the client notes`)}
        {src(d.context.useDocs, 'useDocs', <FileText size={16} />, 'Documents', docs.length ? docs.map(x => x.name + (x.readable ? '' : ' (unreadable)')).join(', ') : 'None yet')}
      </div>
      <div className="row"><Button variant="secondary" size="sm" icon={<Upload size={14} />} onClick={() => file.current?.click()}>Add a document or transcript</Button>
        <input ref={file} type="file" hidden accept=".txt,.md,.csv,.vtt,.srt,.pdf,.docx" onChange={async e => { if (e.target.files?.length) { const r = await addDocuments(c.id, e.target.files, 'transcript'); toast(r.every(x => x.readable) ? 'Document added' : 'Added — only text files can be read; paste the key part below', r.every(x => x.readable) ? 'success' : 'info'); } e.target.value = ''; }} /></div>
      <label className="field"><span>Meeting notes or anything else <span className="optional">Optional</span></span>
        <textarea className="input textarea" rows={4} value={notes} onChange={e => setNotes(e.target.value)} onBlur={e => setDiscovery(p.id, x => { x.context.notes = e.target.value; })} placeholder="e.g. Customers email every day asking which size fits their room." /></label>
    </StepFrame>;
  }

  if (step === 'profile') {
    const rows: [keyof typeof d.profile, string][] = [['does', 'What they do'], ['customers', 'Their customers'], ['revenue', 'How they make money'], ['processes', 'Where time goes']];
    const save = (k: string) => { setDiscovery(p.id, x => { (x.profile as unknown as Record<string, ProfileField>)[k] = { text: draft.trim() || '—', source: 'agency' }; if (k === 'processes' && draft.trim()) { x.profile.uncertainties = x.profile.uncertainties.filter(u => !/No specific problem/.test(u)); if (!x.problems.some(pb => pb.text === draft.trim())) x.problems.unshift({ id: 'profile-processes', text: draft.trim(), source: 'Your notes', on: true }); } }); setEdit(''); toast('Profile updated'); };
    const snap = siteSnapshots[domain(c.website)]; const steps = snap?.journey ?? journeys[kind] ?? journeys.general; const hot = friction[kind] ?? [1];
    const assistant = existingAssistant(d.business);
    const caps = snap ? snap.capabilities.map(x => ({ name: x.name, detail: x.detail })) : d.profile.systems.map(x => ({ name: x, detail: 'Mentioned in your notes' }));
    const facts = snap?.facts ?? d.problems.filter(x => x.on).slice(0, 3).map(x => x.text);
    return <StepFrame {...F} wide title={<>Here’s how we understand <em className="hl">{c.name}</em></>} lede="Check the journey and the gaps. Correct anything that’s wrong — every later step builds on this." help={help}
      badge={<span className="tag-plain">{snap ? `Public website · read ${snap.date}` : 'Simulated analysis'}</span>}
      primary={<Button variant="primary" size="lg" onClick={() => { markStep(p.id, 'discovery', 'profile'); go(journeyLink(p, 'discovery', 'questions') + '/1'); }}>This looks right</Button>}>
      <div className="idrow"><ClientLogo c={c} size="lg" /><div className="meta"><h2>{c.name}</h2><small>{d.profile.does.text}</small></div></div>
      <section className="stack-sm"><span className="label">Their customer’s journey</span>
        <ol className="flow" style={{ margin: 0, padding: 0 }}>{steps.map((x, i) => <li key={x} className={hot.includes(i) ? 'hot' : ''}><strong style={{ fontWeight: 600 }}>{x}</strong>
          {i === 0 && assistant && <span className="cap">{assistant} handles this today</span>}
          {hot.includes(i) && <span className="fr">Possible friction — to confirm</span>}</li>)}</ol></section>
      {caps.length > 0 && <section className="stack-sm"><span className="label">What they already have</span><div className="capchips">{caps.map(x => <span key={x.name}>{x.name}<small>{x.detail}</small></span>)}</div></section>}
      <div className="twocol">
        <section className="stack-sm"><span className="label">Confirmed</span><ul className="dotlist">{facts.map(x => <li key={x}><span>{x}<small>{snap ? 'Public website' : 'Your notes'}</small></span></li>)}</ul></section>
        <section className="stack-sm"><span className="label">Still to confirm</span><ul className="dotlist open">{[...(assistant ? [`How well ${assistant} handles enquiries today`] : []), ...d.profile.uncertainties].map(x => <li key={x}><span>{x}</span></li>)}</ul></section>
      </div>
      <details className="disclose"><summary>Profile details · {rows.length} fields you can correct</summary>
      <dl className="summary" style={{ marginTop: 12 }}>
        {rows.map(([k, label]) => { const f = d.profile[k] as ProfileField; const [cls, txt] = provLabel[f.source]; return <div className="summary-row" key={k}><dt>{label}</dt>
          <dd>{edit === k ? <form className="row" onSubmit={e => { e.preventDefault(); save(k); }}><input className="input" autoFocus value={draft} onChange={e => setDraft(e.target.value)} aria-label={label} /><Button size="sm" type="submit">Save</Button></form>
            : <>{f.text} <span className={cls} style={{ marginLeft: 6 }}>{txt}</span></>}</dd>
          {edit !== k ? <button className="text-link" onClick={() => { setEdit(k); setDraft(f.text); }}><Pencil size={13} /> Edit<span className="sr"> {label}</span></button> : <span />}</div>; })}
      </dl></details>
    </StepFrame>;
  }

  if (step === 'questions') {
    const qs = questionsFor(s, c, d); const n = Number(sub ?? 1); const i = Number.isInteger(n) ? Math.max(0, Math.min(qs.length - 1, n - 1)) : 0; const q = qs[i]; const total = Math.max(qs.length, questionTotal(s, c, d));
    const answer = d.answers[q.id];
    const nextQ = () => { if (i + 1 < qs.length) go(journeyLink(p, 'discovery', 'questions') + `/${i + 2}`); else { markStep(p.id, 'discovery', 'questions'); go(journeyLink(p, 'discovery', 'options')); } };
    return <StepFrame {...F} back={i === 0 ? journeyLink(p, 'discovery', 'profile') : journeyLink(p, 'discovery', 'questions') + `/${i}`}
      title={q.text} lede={`Question ${i + 1} of ${total} · Only questions that change the recommendation.`} info={{ why: q.why, example: q.example }} help={help}
      badge={<FillDemo onFill={() => { const a = q.demo ?? demoAnswers[kind]?.[q.id]; if (a) { setDiscovery(p.id, x => { x.answers[q.id] = a; x.demoAnswersUsed=[...new Set([...(x.demoAnswersUsed??[]),q.id])]; }); } }} />}
      primary={<Button variant="primary" size="lg" disabled={!answer} onClick={nextQ}>{i + 1 < qs.length ? 'Next question' : 'See opportunities'}</Button>}>
      <div className="choice-big" role="radiogroup" aria-label={q.text}>
        {q.options.map(o => <button key={o.label} role="radio" aria-checked={answer === o.label} onClick={() => setDiscovery(p.id, x => {
          x.answers[q.id] = o.label; x.demoAnswersUsed=x.demoAnswersUsed?.filter(id=>id!==q.id); x.openQuestions = o.unsure ? [...new Set([...x.openQuestions, q.text])] : x.openQuestions.filter(t => t !== q.text);
        })}><span className="radio" />{o.label}</button>)}
      </div>
      {d.demoAnswersUsed?.includes(q.id)&&<p className="assume">Demo assumption · confirm with {c.name}</p>}
      {(answer === 'Not sure yet' || answer === 'We need to investigate') && <p className="assume" style={{ justifySelf: 'start' }}>Recorded as a question to ask the client. You can continue.</p>}
      {answer === 'Something else' && <input className="input" autoFocus placeholder="Briefly, what is it?" defaultValue={d.answers[q.id + '_other'] ?? ''} onBlur={ev => setDiscovery(p.id, x => { const v = ev.target.value.trim(); x.answers[q.id + '_other'] = v; x.problems = x.problems.filter(pb => pb.source !== 'Your answer'); if (v) x.problems.unshift({ id: q.id + '-other', text: v, source: 'Your answer', on: true }); })} aria-label="Describe it" />}
    </StepFrame>;
  }

  if (step === 'options') {
    const { recs, noFit } = recommend(s, c, d, org);
    const chosen = recs.find(r => r.t.id === d.chosen) ?? recs[0];
    if (noFit) return <StepFrame {...F} back={journeyLink(p, 'discovery', 'questions') + '/1'} title="No opportunity worth selling yet" lede={noFit} help={help}
      secondary={<Button variant="ghost" onClick={() => go(`clients/${c.id}/activity`)}>Log a discovery call</Button>}
      primary={<Button variant="primary" size="lg" onClick={() => go(`clients/${c.id}`)}>Back to {c.name}</Button>}>
      <div className="item"><span className="item-icon"><Check size={16} /></span><div className="item-text"><strong>That’s a useful result</strong><small>The client record stays as it is. Ask the open questions in your next conversation, add notes, then run discovery again.</small></div></div>
      {d.openQuestions.length > 0 && <dl className="summary">{d.openQuestions.map(qx => <div className="summary-row" key={qx}><dt>Ask the client</dt><dd>{qx}</dd><span /></div>)}</dl>}
    </StepFrame>;
    return <Leaderboard p={p} recs={recs} chosenId={chosen.t.id} clientName={c.name} context={`${c.description} ${c.industry}`} />;
  }

  if (step === 'blueprint') {
    const supported = recommend(s, c, d, org).recs.some(r => r.t.id === d.chosen);
    const t = supported ? templateById(d.chosen) : undefined; const bp = blueprint(s, c, d);
    if (t && bp[3]) { const first = scriptFor(t, `${c.description} ${c.industry} ${d.context.notes}`).steps[0]; bp[3].v = (first.user ?? first.reply).replaceAll('{client}', c.name); }
    if (!t) return <StepFrame {...F} title="Choose an opportunity first" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'discovery', 'options'))}>See opportunities</Button>} />;
    return <StepFrame {...F} title="Your opportunity blueprint" lede="Everything that follows — economics, scope and the pitch — is built from this." wide help={help}
      primary={<Button variant="primary" size="lg" onClick={() => {
        applyTemplate(p.id, t.id, volumeFromAnswers(getStore(), c, d));
        editProposal(p.id, x => { x.problem = bp[1]?.v ?? x.problem; x.discovery = { recommended: d.candidates[0] ?? t.id, alternatives: [], facts: d.problems.filter(y => y.on).map(y => y.text), assumptions: d.openQuestions, answers: {} }; }, 'Opportunity confirmed');
        markStep(p.id, 'discovery', 'blueprint'); confirmStage(p.id, 'discovery'); go(journeyLink(p, 'discovery', 'done'));
      }}>Confirm this opportunity</Button>}>
      <div className="chain">{bp.map((b, i) => <div key={b.k}><b>{i + 1}. {b.k}</b><span>{b.v}</span></div>)}</div>
      <div className="grid-2">
        <div className="hero-card"><span className="cp-label">Matched automatically</span>
          <div className="row"><span className="tag-plain">{categoryName(t.category)}</span><strong>{t.name}</strong></div>
          <small className="muted">The reusable implementation template is linked now — you won’t choose it again. The technical scope will verify it.</small></div>
        <div className="hero-card"><span className="cp-label">To confirm with the client</span>
          {(d.openQuestions.length ? d.openQuestions : ['Monthly volumes', `Access to ${t.integrations[0]?.name ?? 'their systems'}`]).map(x => <span key={x} className="assume" style={{ justifySelf: 'start', whiteSpace: 'normal' }}>{x}</span>)}</div>
      </div>
      {stageState(s, p, 'discovery') === 'attention' && <p className="assume">You changed discovery after confirming — confirm again to keep going.</p>}
    </StepFrame>;
  }

  if (step === 'done') { const t = templateById(d.chosen); return <Celebrate p={p} stage="discovery" title="Opportunity confirmed" body={<>{t ? <><strong>{t.name}</strong> for {c.name}. </> : null}Next, prepare a credible, profitable proposal.</>} cta="Prepare the proposal" to={journeyLink(p, 'proposal', 'overview')} />; }
  return null;
}
export { ArrowRight };

type Lens = 'fit' | 'effort' | 'budget' | 'small';
const lenses: { id: Lens; label: string; why: string }[] = [
  { id: 'fit', label: 'Best fit', why: 'Ordered by how strongly your answers and notes point to each solution.' },
  { id: 'effort', label: 'Lower effort', why: 'Ordered by estimated delivery hours.' },
  { id: 'budget', label: 'Budget-conscious', why: 'Ordered by the likely one-time price at your target margin.' },
  { id: 'small', label: 'Smaller first step', why: 'Ordered by the fewest required capabilities.' },
];
function Leaderboard({ p, recs, chosenId, clientName, context }: { p: Proposal; recs: Rec[]; chosenId: string; clientName: string; context: string }) {
  const s = useStore(); const org = s.orgs.find(o => o.id === p.orgId)!;
  const [cat, setCat] = useState<Category | 'all'>('all'); const [lens, setLens] = useState<Lens>('fit'); const [more, setMore] = useState(false); const [open, setOpen] = useState(chosenId);
  const price = (r: Rec) => (r.hours * org.rates.hourlyCost + r.t.directCosts) / (1 - org.rates.targetMargin / 100);
  const req = (r: Rec) => r.t.features.filter(f => !f.optional).length;
  const sorted = [...recs].filter(r => cat === 'all' || r.t.category === cat).sort((a, b) => lens === 'effort' ? a.hours - b.hours : lens === 'budget' ? price(a) - price(b) : lens === 'small' ? req(a) - req(b) : a.rank - b.rank);
  const shown = more || cat !== 'all' ? sorted : sorted.slice(0, 3);
  const chosen = recs.find(r => r.t.id === chosenId) ?? recs[0];
  const counts = (c: Category) => recs.filter(r => r.t.category === c).length;
  return <StepFrame p={p} stage="discovery" step="options" back={journeyLink(p, 'discovery', 'questions') + '/1'} wide
    title={<>What you could sell <em className="hl">{clientName}</em></>} lede="Ranked by fit with what you know. The order is a judgement from your answers — not a score."
    info={{ why: 'Each position is explained by the evidence behind it. Change the view to compare effort or budget instead.', example: 'A smaller first step can be the better sale when budget is tight.' }}
    help={{ prompt: 'Not sure this is the right opportunity?', kinds: ['consultation'] }}
    primary={<Button variant="primary" size="lg" onClick={() => { setDiscovery(p.id, x => { x.chosen = chosen.t.id; }); markStep(p.id, 'discovery', 'options'); goNext(p, 'discovery', 'options'); }}>Continue with {chosen.name}</Button>}>
    <div className="lb-tools">
      <div className="seg" role="group" aria-label="Category">
        <button aria-pressed={cat === 'all'} onClick={() => setCat('all')}>All<small>{recs.length}</small></button>
        {categories.filter(x => counts(x.id)).map(x => <button key={x.id} aria-pressed={cat === x.id} onClick={() => setCat(x.id)}>{x.short}<small>{counts(x.id)}</small></button>)}
      </div>
      <div className="seg" role="group" aria-label="Order by">{lenses.map(l => <button key={l.id} aria-pressed={lens === l.id} title={l.why} onClick={() => setLens(l.id)}>{l.label}</button>)}</div>
    </div>
    <ol className="lb" aria-label="Ranked opportunities">
      {shown.map(r => { const on = open === r.t.id; const sel = chosen.t.id === r.t.id; return <li key={r.t.id} className={sel ? 'on' : ''}>
        <button className="lb-row" aria-expanded={on} aria-pressed={sel} onClick={() => { setOpen(on ? '' : r.t.id); setDiscovery(p.id, x => { x.chosen = r.t.id; }); }}>
          <span className="lb-rank" aria-label={`Rank ${r.rank}`}>#{r.rank}</span>
          <span className="lb-thumb"><TemplateArt t={r.t} client={clientName} context={context} /></span>
          <span className="lb-main"><span className={`cat cat-${r.t.category}`}>{categoryName(r.t.category)}{r.rank === 1 ? ' · Recommended' : ''}</span>
            <h3>{r.name}</h3><p>{outcomeFor(r.t, { name: clientName } as never)}</p>
            <span className="lb-why"><span className="pro"><b>Why</b>{r.reasons[0]}</span><span className="con"><b>Trade-off</b>{r.tradeoff}</span></span></span>
          <ChevronDown size={18} className="subtle" style={{ transform: on ? 'rotate(180deg)' : undefined, transition: 'transform .18s' }} />
        </button>
        {on && <div className="lb-detail">
          <p style={{ maxWidth: 640 }}>{r.t.pitch}</p>
          <dl>
            <dt>Why it ranks #{r.rank}</dt><dd>{r.reasons.join(' · ')}</dd>
            <dt>Who uses it</dt><dd>{r.t.walkthrough.persona}s of {clientName}</dd>
            <dt>Delivery</dt><dd>{r.delivery}</dd>
            <dt>Still uncertain</dt><dd>{r.uncertain.join(' · ')}</dd>
            {r.capability && <><dt>Your team</dt><dd>{r.capability}</dd></>}
          </dl>
        </div>}
      </li>; })}
    </ol>
    {!more && cat === 'all' && sorted.length > 3 && <Button variant="ghost" onClick={() => setMore(true)}>Show {sorted.length - 3} more alternative{sorted.length - 3 === 1 ? '' : 's'}</Button>}
    <p className="muted-s">Rankings are illustrative — they reflect your discovery answers, not {clientName}’s confirmed priorities.</p>
  </StepFrame>;
}
