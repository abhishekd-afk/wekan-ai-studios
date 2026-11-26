import { useState } from 'react';
import { AlertTriangle, Box, Check, Cloud, Database, Lock, Plug, Plus, Shield, Trash2, User } from 'lucide-react';
import { useStore } from '../../lib/store';
import { go } from '../../lib/router';
import { confirmStage, journeyLink, markStep, stageState } from '../../lib/journey';
import { editProposal, feasibilityLabel, recordReview, requestAssistance, reviewCurrent, reviewRequired, simulateResponse, simulateUnavailable } from '../../lib/actions';
import { activeFeatures } from '../../lib/agreement';
import { economics } from '../../lib/economics';
import { uid, usd } from '../../lib/format';
import { templateById, templates } from '../../lib/templates';
import { Button, Simulated, feedback, toast } from '../../ui';
import type { Feasibility, Proposal } from '../../lib/types';
import { Celebrate, StepFrame, goNext } from './Frame';

export function ScopeStep({ p, step }: { p: Proposal; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const t = templateById(p.templateId);
  const F = { p, stage: 'scope' as const, step };
  const next = () => { markStep(p.id, 'scope', step); goNext(p, 'scope', step); };
  const dev = { prompt: 'Discuss this with a developer', kinds: ['consultation' as const, 'implementation' as const] };
  const [nf, setNf] = useState({ name: '', hours: '8' }); const [ni, setNi] = useState('');
  const priceNote = stageState(s, p, 'solution') === 'attention' && <div className="item" style={{ background: 'var(--amber-soft)' }}><span className="item-icon" style={{ background: '#fff', color: 'var(--amber)' }}><AlertTriangle size={18} /></span><div className="item-text"><strong>This changes your pricing</strong><span className="muted">Effort is now {p.pricing.hours} h ({usd(economics(p.pricing).cost)} cost). You’ll reconfirm the solution package before sharing it.</span></div><Button size="sm" onClick={() => go(journeyLink(p, 'solution', 'review'))}>Review package</Button></div>;

  if (step === 'functionality') return <StepFrame {...F} title="What exactly will it do?" lede="Each feature is a deliverable. Switch off what isn’t needed now — that lowers cost and price." help={dev}
    primary={<Button variant="primary" size="lg" disabled={!activeFeatures(p).length} onClick={next}>Confirm functionality</Button>}>
    {priceNote}
    <div className="item-list">{p.features.map(f => { const off = p.disabled.includes(f.id); return <div key={f.id} className={`item ${off ? 'off' : ''}`}>
      <span className="item-icon"><Box size={18} /></span><div className="item-text"><strong>{f.name}</strong><small>{f.hours} hours{f.optional ? ' · optional' : ''}</small></div>
      <Button size="sm" variant={off ? 'secondary' : 'ghost'} onClick={() => editProposal(p.id, x => { x.disabled = off ? x.disabled.filter(y => y !== f.id) : [...x.disabled, f.id]; }, 'Scope changed')}>{off ? 'Include' : 'Leave out'}</Button>
    </div>; })}</div>
    <form className="row wrap" onSubmit={e => { e.preventDefault(); const h = Number(nf.hours); if (!nf.name.trim() || !(h > 0)) return toast('Add a name and hours.', 'error'); editProposal(p.id, x => { x.features.push({ id: uid('f'), name: nf.name.trim(), hours: h }); }, 'Scope changed'); setNf({ name: '', hours: '8' }); toast('Feature added'); }}>
      <input className="input" style={{ flex: 2, minWidth: 200 }} placeholder="Add a feature the client asked for" value={nf.name} onChange={e => setNf({ ...nf, name: e.target.value })} aria-label="New feature" />
      <input className="input" style={{ width: 90 }} type="number" min={1} value={nf.hours} onChange={e => setNf({ ...nf, hours: e.target.value })} aria-label="Hours" /><Button type="submit" icon={<Plus size={15} />}>Add</Button></form>
  </StepFrame>;

  if (step === 'integrations') {
    const add = () => {
      if (!ni.trim()) return;
      const known = templates.flatMap(x => x.integrations).find(i => i.name.toLowerCase().includes(ni.trim().toLowerCase()));
      editProposal(p.id, x => { x.integrations.push(known ? { ...known } : { id: uid('int'), name: ni.trim(), readiness: 'custom', authorization: `${c.name} provides API access — connector to be built` }); }, 'Integration added');
      toast(known ? `${known.name} added` : `${ni.trim()} isn’t a documented integration — added as custom work`, known ? 'success' : 'info'); setNi('');
    };
    return <StepFrame {...F} title={`What does it connect to?`} lede={`Systems ${c.name} must give access to. Documented APIs are lower risk than custom connectors.`} help={dev}
      primary={<Button variant="primary" size="lg" onClick={next}>Confirm integrations</Button>}>
      {priceNote}
      <div className="item-list">{p.integrations.map(i => <div className="item" key={i.id}><span className="item-icon"><Plug size={18} /></span>
        <div className="item-text"><strong>{i.name}</strong><small>{i.authorization}</small></div>
        <span className={i.readiness === 'documented' ? 'fact' : 'assume'}>{i.readiness === 'documented' ? 'Documented API' : 'Custom connector'}</span>
        <button className="icon-btn" aria-label={`Remove ${i.name}`} onClick={() => editProposal(p.id, x => { x.integrations = x.integrations.filter(y => y.id !== i.id); }, 'Integration removed')}><Trash2 size={15} /></button></div>)}
        {!p.integrations.length && <p className="muted">No integrations — it runs on its own.</p>}</div>
      <form className="row" onSubmit={e => { e.preventDefault(); add(); }}><input className="input" value={ni} onChange={e => setNi(e.target.value)} placeholder="Add a system, e.g. NetSuite, Zendesk" aria-label="Add integration" /><Button type="submit" icon={<Plus size={15} />}>Add</Button></form>
    </StepFrame>;
  }

  if (step === 'architecture') {
    const nodes = t?.architecture ?? ['Client-facing interface', 'NitroStack MCP server (custom tools)', `${c.name}’s systems via API`, 'NitroCloud hosting'];
    const icons = [<User size={18} key="u" />, <Box size={18} key="b" />, <Database size={18} key="d" />, <Cloud size={18} key="c" />, <Plug size={18} key="p" />];
    return <StepFrame {...F} title="How it fits together" lede="Read top to bottom: a person asks, the AI uses approved tools, the tools talk to the client’s systems." help={dev}
      primary={<Button variant="primary" size="lg" onClick={next}>Got it</Button>}>
      <div className="arch">{nodes.map((n, i) => <div key={n} style={{ display: 'contents' }}>{i > 0 && <span className="arch-arrow" />}<div className="arch-node"><span className="item-icon">{icons[i % icons.length]}</span>{n}</div></div>)}</div>
      <details className="hero-card"><summary style={{ fontWeight: 700, cursor: 'pointer' }}>Technical details</summary>
        <ul className="muted" style={{ marginTop: 10, display: 'grid', gap: 6 }}>
          <li>Built with the NitroStack SDK as an MCP server; each capability is a typed tool with input validation.</li>
          <li>{t?.category === 'app' ? 'Interactive MCP App widgets render the interface.' : t?.category === 'integration' ? 'Exposed to ChatGPT/Claude as an MCP server; widgets show rich results.' : 'Delivered through NitroChat or a website widget.'}</li>
          <li>Hosted on NitroCloud (repository or ZIP deploy) with secrets in environment variables.</li>
          <li>Integrations: {p.integrations.map(i => `${i.name} (${i.readiness === 'documented' ? 'documented API' : 'custom connector'})`).join(', ') || 'none'}.</li>
          <li>Tested in NitroStack Studio before release.</li></ul></details>
    </StepFrame>;
  }

  if (step === 'data') {
    const reads = p.integrations.map(i => `${i.name}: only the records needed — ${i.authorization.toLowerCase()}`);
    return <StepFrame {...F} title="Data and security" lede="What it touches, and how it stays safe. Share this with the client’s IT contact." help={dev}
      primary={<Button variant="primary" size="lg" onClick={next}>Confirm data & security</Button>}>
      <div className="item-list">
        <div className="item"><span className="item-icon"><Database size={18} /></span><div className="item-text"><strong>Data it needs</strong><span className="muted">{reads.join('. ') || 'Only the content the client provides.'}</span></div></div>
        <div className="item"><span className="item-icon"><Lock size={18} /></span><div className="item-text"><strong>Least access</strong><span className="muted">Read-only wherever possible. Any write action asks a person to confirm.</span></div></div>
        <div className="item"><span className="item-icon"><Shield size={18} /></span><div className="item-text"><strong>Personal data</strong><span className="muted">Customer details stay in {c.name}’s systems; conversations are logged for support and can be deleted on request.</span></div></div>
        <div className="item"><span className="item-icon"><User size={18} /></span><div className="item-text"><strong>Human hand-off</strong><span className="muted">Anything outside approved answers goes to a named person at {c.name}.</span></div></div>
      </div>
      <span className="assume" style={{ justifySelf: 'start' }}>Security review by the client’s IT is still recommended</span>
    </StepFrame>;
  }

  if (step === 'delivery') {
    const feats = activeFeatures(p);
    return <StepFrame {...F} title="Effort and deliverables" lede="What you’ll hand over, what you need from the client, and how everyone knows it’s done." help={dev}
      primary={<Button variant="primary" size="lg" onClick={next}>Confirm deliverables</Button>}>
      <div className="hero-card"><div className="row-between wrap"><div><span className="muted">Total effort</span><div className="big-number">{p.pricing.hours} h</div></div><div><span className="muted">About</span><div className="mid-number">{Math.max(2, Math.ceil(p.pricing.hours / 15) + 1)} weeks</div></div></div></div>
      <dl className="summary">
        <div className="summary-row"><dt>Deliverables</dt><dd>{feats.map(f => `• ${f.name}`).join('\n')}</dd><span /></div>
        <div className="summary-row"><dt>Client provides</dt><dd>{(t?.clientInputs ?? ['A named owner', 'Access to the systems listed']).map(x => `• ${x}`).join('\n')}</dd><span /></div>
        <div className="summary-row"><dt>Acceptance criteria</dt><dd>{feats.map(f => `• ${f.name} works on 10 sample cases agreed with ${c.name}`).join('\n')}{'\n'}• Anything unanswered reaches the named person</dd><span /></div>
        <div className="summary-row"><dt>Limitations</dt><dd>{t ? `Not designed for: ${t.whenNotTo}` : 'To be defined with a developer.'}</dd><span /></div>
      </dl>
    </StepFrame>;
  }

  if (step === 'review') return <FeasibilityStep p={p} />;
  if (step === 'done') return <Celebrate p={p} stage="scope" title="Scope locked in!" body={<>You know exactly what you’re delivering to {c.name}{p.review ? <> — reviewed as <strong>{feasibilityLabel[p.review.outcome].toLowerCase()}</strong></> : ''}.</>}
    cta={stageState(s, p, 'solution') === 'done' ? 'Share the proposal' : 'Reconfirm the solution package'} to={stageState(s, p, 'solution') === 'done' ? journeyLink(p, 'agreement', 'share') : journeyLink(p, 'solution', 'review')} />;
  return null;
}

function FeasibilityStep({ p }: { p: Proposal }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!;
  const required = reviewRequired(p); const current = reviewCurrent(p);
  const pending = s.requests.find(r => r.proposalId === p.id && r.kind === 'consultation' && r.status === 'requested');
  const unavailable = s.requests.find(r => r.proposalId === p.id && r.kind === 'consultation' && r.status === 'unavailable');
  const [mode, setMode] = useState<'' | 'self'>(''); const [outcome, setOutcome] = useState<Feasibility | ''>(''); const [cond, setCond] = useState(''); const [checks, setChecks] = useState<string[]>([]);
  const items = [...p.integrations.map(i => `${i.name}: ${i.readiness === 'documented' ? 'the documented API covers what we need' : 'we can build and test the connector'}`), `${c.name} can grant the access listed`, 'The effort estimate is realistic'];
  const stale = p.review && !current && p.review.outcome !== 'not-feasible';
  const save = () => {
    if (!outcome) return toast('Choose an outcome.', 'error');
    if (outcome === 'feasible' && checks.length < items.length) return toast('Tick every check to mark it feasible — otherwise choose “Feasible with conditions”.', 'error');
    if (outcome === 'conditions' && !cond.trim()) return toast('List the conditions.', 'error');
    feedback(recordReview(p.id, outcome, '', cond)); setMode('');
  };
  const ask = () => feedback(requestAssistance('consultation', { clientId: c.id, proposalId: p.id, topic: `Feasibility: ${p.title}`, question: `Can we deliver this with ${p.integrations.map(i => i.name).join(', ') || 'the listed components'}?`, context: `${p.title}\nScope: ${activeFeatures(p).map(f => f.name).join('; ')}` }));
  const canConfirm = !required || current;
  return <StepFrame p={p} stage="scope" step="review" title={canConfirm ? 'Ready to sign off the scope' : 'Is it feasible?'} lede={canConfirm ? 'The scope is reviewed. Confirm it to lock it in.' : 'Every custom or configured solution needs an explicit feasibility outcome before an agreement.'}
    help={{ prompt: 'Discuss this with a developer', kinds: ['consultation'] }}
    primary={<Button variant="primary" size="lg" disabled={!canConfirm} onClick={() => { markStep(p.id, 'scope', 'review'); confirmStage(p.id, 'scope'); go(journeyLink(p, 'scope', 'done')); }}>Confirm technical scope</Button>}>
    {p.review && <div className="hero-card"><span className={current ? 'fact' : 'assume'} style={{ justifySelf: 'start' }}>{stale ? 'Outdated — scope changed since review' : feasibilityLabel[p.review.outcome]}</span>
      <p>{p.review.notes || 'No notes.'}{p.review.conditions && <><br /><strong>Conditions:</strong> {p.review.conditions}</>}</p><small className="subtle">{p.review.reviewer}</small>
      {p.review.outcome === 'not-feasible' && !stale && <p className="muted">Remove the blocking feature or integration, or switch template — or close the opportunity. The client record stays.</p>}</div>}
    {!required && !p.review && <div className="item"><span className="item-icon"><Check size={18} /></span><div className="item-text"><strong>No review needed</strong><span className="muted">A standard one-click template with documented integrations.</span></div></div>}
    {pending && <div className="hero-card"><span className="prepared">Developer consultation requested</span><p>Waiting for a reply. Keep working — this step updates when they answer.</p>
      <div className="row"><Simulated /><Button size="sm" onClick={() => feedback(simulateResponse(pending.id))}>Simulate reply</Button><Button size="sm" variant="ghost" onClick={() => feedback(simulateUnavailable(pending.id))}>Simulate unavailable</Button></div></div>}
    {unavailable && !pending && !current && <div className="item" style={{ background: 'var(--amber-soft)' }}><div className="item-text"><strong>No developer available right now</strong><span className="muted">Review it yourself below, or ask again later.</span></div></div>}
    {(!current || stale) && required && !pending && mode !== 'self' && <div className="grid-2">
      <button className="optcard" onClick={() => setMode('self')}><h3>Review it myself</h3><p>Check the integrations and effort, then record an outcome.</p></button>
      <button className="optcard" onClick={ask}><h3>Ask a NitroStack developer</h3><p>They confirm feasibility. Response time to be confirmed.</p></button></div>}
    {mode === 'self' && <div className="hero-card">
      {items.map(i => <label key={i} className="check"><input type="checkbox" checked={checks.includes(i)} onChange={e => setChecks(e.target.checked ? [...checks, i] : checks.filter(x => x !== i))} />{i}</label>)}
      <div className="ans">{(['feasible', 'conditions', 'assessment', 'not-feasible'] as Feasibility[]).map(o => <button key={o} aria-pressed={outcome === o} onClick={() => setOutcome(o)}>{feasibilityLabel[o]}</button>)}</div>
      {outcome === 'conditions' && <textarea className="input textarea" rows={2} placeholder="e.g. Client provides API docs and a test account before build" value={cond} onChange={e => setCond(e.target.value)} aria-label="Conditions" />}
      {outcome === 'assessment' && <p className="muted">Saved as “needs assessment”. Ask a developer to finish it.</p>}
      <div className="row"><Button variant="secondary" onClick={save}>Save outcome</Button><Button variant="ghost" onClick={() => setMode('')}>Cancel</Button></div></div>}
  </StepFrame>;
}
