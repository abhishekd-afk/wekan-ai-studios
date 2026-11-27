import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, FileText, Globe, MessageSquare, Pencil, Upload } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go } from '../../lib/router';
import { applyTemplate, confirmStage, freshDiscovery, journeyLink, markStep, setDiscovery, setJourney, stageState } from '../../lib/journey';
import { blueprint, kindFor, questionTotal, questionsFor, recommend, volumeFromAnswers } from '../../lib/insight';
import { addDocuments, editProposal } from '../../lib/actions';
import { domain } from '../../lib/format';
import { categoryName, templateById } from '../../lib/templates';
import { Button, FillDemo, toast } from '../../ui';
import type { ProfileField, Proposal } from '../../lib/types';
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
};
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
        setJourney(p.id, j => { j.discovery = { ...next, answers: d.answers, chosen: d.chosen }; }); markStep(p.id, 'discovery', 'context'); goNext(p, 'discovery', 'context');
      }}>Build the business profile</Button>}>
      <div className="item-list">
        {site && src(d.context.useSite, 'useSite', <Globe size={16} />, `Website · ${site}`, readable ? 'Readable (demo observations — no live crawl)' : 'Couldn’t read this site in the prototype — describe the business below', !readable)}
        {src(d.context.useNotes, 'useNotes', <MessageSquare size={16} />, 'Client record and conversations', `${convos} logged conversation${convos === 1 ? '' : 's'} plus the client notes`)}
        {src(d.context.useDocs, 'useDocs', <FileText size={16} />, 'Documents', docs.length ? docs.map(x => x.name + (x.readable ? '' : ' (unreadable)')).join(', ') : 'None yet')}
      </div>
      <div className="row"><Button variant="secondary" size="sm" icon={<Upload size={14} />} onClick={() => file.current?.click()}>Add a document or transcript</Button>
        <input ref={file} type="file" hidden accept=".txt,.md,.csv,.vtt,.srt,.pdf,.docx" onChange={async e => { if (e.target.files?.length) { const r = await addDocuments(c.id, e.target.files, 'transcript'); toast(r.every(x => x.readable) ? 'Document added' : 'Added — only text files can be read; paste the key part below', r.every(x => x.readable) ? 'success' : 'info'); } e.target.value = ''; }} /></div>
      <label className="field"><span>Meeting notes or anything else <span className="optional">Optional</span></span>
        <textarea className="input textarea" rows={4} value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. Customers email every day asking which size fits their room." /></label>
    </StepFrame>;
  }

  if (step === 'profile') {
    const rows: [keyof typeof d.profile, string][] = [['does', 'What they do'], ['customers', 'Their customers'], ['revenue', 'How they make money'], ['processes', 'Where time goes']];
    const save = (k: string) => { setDiscovery(p.id, x => { (x.profile as unknown as Record<string, ProfileField>)[k] = { text: draft.trim() || '—', source: 'agency' }; if (k === 'processes' && draft.trim()) { x.profile.uncertainties = x.profile.uncertainties.filter(u => !/No specific problem/.test(u)); if (!x.problems.some(pb => pb.text === draft.trim())) x.problems.unshift({ id: 'profile-processes', text: draft.trim(), source: 'Your notes', on: true }); } }); setEdit(''); toast('Profile updated'); };
    return <StepFrame {...F} title={`Here’s how we understand ${c.name}`} lede="Correct anything that’s off. Each line shows where it came from." help={help}
      badge={<span className="tag-plain">Simulated analysis</span>}
      primary={<Button variant="primary" size="lg" onClick={() => { markStep(p.id, 'discovery', 'profile'); go(journeyLink(p, 'discovery', 'questions') + '/1'); }}>This looks right</Button>}>
      <dl className="summary">
        {rows.map(([k, label]) => { const f = d.profile[k] as ProfileField; const [cls, txt] = provLabel[f.source]; return <div className="summary-row" key={k}><dt>{label}</dt>
          <dd>{edit === k ? <form className="row" onSubmit={e => { e.preventDefault(); save(k); }}><input className="input" autoFocus value={draft} onChange={e => setDraft(e.target.value)} aria-label={label} /><Button size="sm" type="submit">Save</Button></form>
            : <>{f.text} <span className={cls} style={{ marginLeft: 6 }}>{txt}</span></>}</dd>
          {edit !== k ? <button className="text-link" onClick={() => { setEdit(k); setDraft(f.text); }}><Pencil size={13} /> Edit<span className="sr"> {label}</span></button> : <span />}</div>; })}
        <div className="summary-row"><dt>Systems they use</dt><dd><div className="sysgrid">{d.profile.systems.length ? d.profile.systems.map(x => <span className="sys" key={x}>{x}</span>) : <span className="muted">None recorded</span>}</div></dd><span /></div>
        <div className="summary-row"><dt>Still uncertain</dt><dd>{d.profile.uncertainties.map(x => <div key={x} className="muted">• {x}</div>)}</dd><span /></div>
      </dl>
    </StepFrame>;
  }

  if (step === 'questions') {
    const qs = questionsFor(s, c, d); const i = Math.max(0, Math.min(qs.length - 1, Number(sub ?? 1) - 1)); const q = qs[i]; const total = Math.max(qs.length, questionTotal(s, c, d));
    const answer = d.answers[q.id];
    const nextQ = () => { if (i + 1 < qs.length) go(journeyLink(p, 'discovery', 'questions') + `/${i + 2}`); else { markStep(p.id, 'discovery', 'questions'); go(journeyLink(p, 'discovery', 'options')); } };
    return <StepFrame {...F} back={i === 0 ? journeyLink(p, 'discovery', 'profile') : journeyLink(p, 'discovery', 'questions') + `/${i}`}
      title={q.text} lede={`Question ${i + 1} of ${total} · Only questions that change the recommendation.`} info={{ why: q.why, example: q.example }} help={help}
      badge={<FillDemo onFill={() => { const a = demoAnswers[kind]?.[q.id]; if (a) setDiscovery(p.id, x => { x.answers[q.id] = a; }); }} />}
      primary={<Button variant="primary" size="lg" disabled={!answer} onClick={nextQ}>{i + 1 < qs.length ? 'Next question' : 'See opportunities'}</Button>}>
      <div className="choice-big" role="radiogroup" aria-label={q.text}>
        {q.options.map(o => <button key={o.label} role="radio" aria-checked={answer === o.label} onClick={() => setDiscovery(p.id, x => {
          x.answers[q.id] = o.label; x.openQuestions = o.unsure ? [...new Set([...x.openQuestions, q.text])] : x.openQuestions.filter(t => t !== q.text);
        })}><span className="radio" />{o.label}</button>)}
      </div>
      {answer === 'Not sure yet' && <p className="assume" style={{ justifySelf: 'start' }}>Recorded as a question to ask the client. You can continue.</p>}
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
    const [top, ...alts] = recs;
    const card = (r: typeof top, big: boolean) => <button key={r.t.id} className={`optcard ${chosen?.t.id === r.t.id ? 'selected' : ''}`} aria-pressed={chosen?.t.id === r.t.id} onClick={() => setDiscovery(p.id, x => { x.chosen = r.t.id; })}
      style={big ? { gridTemplateColumns: 'minmax(0,1fr) 240px', alignItems: 'start' } : undefined}>
      <div className="stack-sm">
        <span className={r.label === 'Recommended' ? 'prepared tag' : 'tag-plain tag'}>{r.label}</span>
        <h3 style={big ? { fontSize: 20 } : undefined}>{r.t.name}</h3>
        <p>{r.t.pitch}</p>
        {big && <p><strong style={{ color: 'var(--text)' }}>Who benefits:</strong> {r.t.walkthrough.persona}s at {c.name}</p>}
        {r.reasons.length > 0 && <div className="stack-sm">{r.reasons.map(x => <span key={x} className="fact" style={{ justifySelf: 'start', whiteSpace: 'normal' }}><Check size={12} />{x}</span>)}</div>}
        {r.uncertain.slice(0, big ? 2 : 1).map(x => <span key={x} className="assume" style={{ justifySelf: 'start', whiteSpace: 'normal' }}>{x}</span>)}
        <small className="muted">{r.delivery}</small>
        {r.capability && <small className="assume" style={{ justifySelf: 'start' }}>{r.capability}</small>}
      </div>
      {big && <div style={{ height: 150 }}><TemplateArt t={r.t} client={c.name} context={`${c.description} ${c.industry}`} /></div>}
    </button>;
    return <StepFrame {...F} back={journeyLink(p, 'discovery', 'questions') + '/1'} title={`What you could sell ${c.name}`} lede="Our recommendation and the honest alternatives. Explore them, then choose one." wide help={help}
      primary={<Button variant="primary" size="lg" onClick={() => { setDiscovery(p.id, x => { x.chosen = chosen.t.id; }); markStep(p.id, 'discovery', 'options'); goNext(p, 'discovery', 'options'); }}>Choose {chosen.t.name}</Button>}>
      {card(top, true)}
      {alts.length > 0 && <><span className="cp-label">Alternatives</span><div className="grid-3">{alts.map(r => card(r, false))}</div></>}
    </StepFrame>;
  }

  if (step === 'blueprint') {
    const t = templateById(d.chosen); const bp = blueprint(s, c, d);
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
