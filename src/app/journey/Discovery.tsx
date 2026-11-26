import { useEffect, useState } from 'react';
import { AlertTriangle, Check, CircleHelp, Globe, Plus, Target, X } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go } from '../../lib/router';
import { confirmStage, journeyLink, markStep, prepareDiscovery, setDiscovery, setJourney, stageState } from '../../lib/journey';
import { validationQuestions } from '../../lib/discovery';
import { editProposal } from '../../lib/actions';
import { uid } from '../../lib/format';
import { categoryName, templateById } from '../../lib/templates';
import { outcomeFor } from '../../lib/model';
import { Button, toast } from '../../ui';
import type { Proposal } from '../../lib/types';
import { Celebrate, Prepared, StepFrame, goNext } from './Frame';

const COMMON = ['Shopify', 'HubSpot', 'Salesforce', 'Google Workspace', 'Microsoft 365', 'Zendesk', 'QuickBooks', 'Booking calendar', 'Spreadsheets', 'Own system with an API'];
type A = 'yes' | 'no' | 'unsure';

export function DiscoveryStep({ p, step }: { p: Proposal; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!;
  const d = p.journey?.discovery;
  useEffect(() => { if (!d) setJourney(p.id, j => { j.discovery = prepareDiscovery(getStore(), c); }); }, [d, p.id, c]);
  const [text, setText] = useState(d?.business ?? '');
  const [newSys, setNewSys] = useState(''); const [newProb, setNewProb] = useState('');
  useEffect(() => { if (d && !text) setText(d.business); }, [d, text]);
  if (!d) return null;
  const F = { p, stage: 'discovery' as const, step };
  const next = () => { markStep(p.id, 'discovery', step); goNext(p, 'discovery', step); };
  const help = { prompt: 'Not sure this is the right opportunity?', kinds: ['consultation' as const] };

  if (step === 'business') return <StepFrame {...F} title={`Here’s what we know about ${c.name}`} lede="We pulled this together from their website, your notes and documents. Correct anything that’s off." help={help}
    primary={<Button variant="primary" size="lg" disabled={!text.trim()} onClick={() => { setDiscovery(p.id, x => { x.business = text.trim(); }); next(); }}>Looks right</Button>}>
    <div className="hero-card"><Prepared />
      <textarea className="input textarea" rows={6} value={text} onChange={e => setText(e.target.value)} aria-label="Business summary" style={{ fontSize: 16 }} />
      <div className="row wrap">{d.businessSources.map(src => <span key={src} className="fact"><Check size={12} />{src}</span>)}</div>
    </div>
    {d.unread.map(u => <div key={u} className="item"><span className="item-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}><Globe size={18} /></span><div className="item-text"><strong>We couldn’t read this</strong><small>{u}</small></div></div>)}
  </StepFrame>;

  if (step === 'systems') return <StepFrame {...F} title={`What does ${c.name} use today?`} lede="Knowing their tools tells us what to connect to — and what they might already have." help={help}
    primary={<Button variant="primary" size="lg" onClick={next}>That’s everything</Button>}>
    {d.systems.length > 0 && <Prepared>Spotted in your notes</Prepared>}
    <div className="sysgrid">{d.systems.map(x => <span key={x} className="sys">{x}<button aria-label={`Remove ${x}`} onClick={() => setDiscovery(p.id, dd => { dd.systems = dd.systems.filter(y => y !== x); })}><X size={14} /></button></span>)}
      {!d.systems.length && <p className="muted">Nothing spotted yet — add what you know.</p>}</div>
    <div className="stack-sm"><span className="eyebrow">Add more</span><div className="qchips">{COMMON.filter(x => !d.systems.includes(x)).map(x => <button key={x} onClick={() => setDiscovery(p.id, dd => { dd.systems.push(x); })}>+ {x}</button>)}</div>
      <form className="row" onSubmit={e => { e.preventDefault(); if (newSys.trim()) { setDiscovery(p.id, dd => { dd.systems.push(newSys.trim()); }); setNewSys(''); } }}><input className="input" value={newSys} onChange={e => setNewSys(e.target.value)} placeholder="Something else…" aria-label="Add a system" /><Button type="submit" icon={<Plus size={15} />}>Add</Button></form></div>
  </StepFrame>;

  if (step === 'problems') {
    const on = d.problems.filter(x => x.on).length;
    return <StepFrame {...F} title="What’s getting in their way?" lede="Keep the problems that are real. Each one should cost them time, money or customers." help={help}
      primary={<Button variant="primary" size="lg" disabled={!on} onClick={next}>{on ? `Keep ${on} problem${on > 1 ? 's' : ''}` : 'Add at least one problem'}</Button>}>
      <div className="item-list">{d.problems.map(x => <div key={x.id} className={`item ${x.on ? '' : 'off'}`}>
        <span className="item-icon"><Target size={18} /></span>
        <div className="item-text"><strong>{x.text}</strong><small>From {x.source}</small></div>
        <Button size="sm" variant={x.on ? 'ghost' : 'secondary'} onClick={() => setDiscovery(p.id, dd => { const y = dd.problems.find(z => z.id === x.id)!; y.on = !y.on; })}>{x.on ? 'Not relevant' : 'Keep'}</Button>
      </div>)}
        {!d.problems.length && <p className="muted">We didn’t find clear problems in what you have. Add what you heard from the client.</p>}</div>
      <form className="row" onSubmit={e => { e.preventDefault(); if (newProb.trim()) { setDiscovery(p.id, dd => { dd.problems.push({ id: uid('pb'), text: newProb.trim(), source: 'you', on: true }); }); setNewProb(''); } }}>
        <input className="input" value={newProb} onChange={e => setNewProb(e.target.value)} placeholder="e.g. Staff answer the same sizing questions every day" aria-label="Add a problem" /><Button type="submit" icon={<Plus size={15} />}>Add</Button></form>
    </StepFrame>;
  }

  if (step === 'opportunities') {
    const ids = d.candidates.filter(id => templateById(id) && s.templateOverrides[id] !== false);
    const chosen = d.chosen ?? ids[0];
    return <StepFrame {...F} title={ids.length ? `Here’s what you could sell ${c.name}` : 'No clear opportunity yet'} wide
      lede={ids.length ? 'One recommendation and up to two alternatives, based on the problems you kept.' : 'Nothing you have points to a repeated, costly task we can solve. Guessing would hurt your credibility.'} help={help}
      primary={<Button variant="primary" size="lg" disabled={!chosen} onClick={() => { setDiscovery(p.id, dd => { dd.chosen = chosen; }); next(); }}>{chosen === 'custom' ? 'Explore a custom solution' : 'Explore this opportunity'}</Button>}>
      <div className="grid-3" style={{ gridTemplateColumns: `repeat(${Math.min(3, ids.length + 1)}, minmax(0,1fr))` }}>
        {ids.map((id, i) => { const t = templateById(id)!; return <button key={id} className={`optcard ${chosen === id ? 'selected' : ''}`} aria-pressed={chosen === id} onClick={() => setDiscovery(p.id, dd => { dd.chosen = id; })}>
          {i === 0 && <span className="tag prepared">Best match</span>}
          <span className="eyebrow">{categoryName(t.category)}</span><h3>{t.name}</h3>
          <p><strong>Problem:</strong> {t.whenToSell}</p><p><strong>Outcome:</strong> {outcomeFor(t, c)}</p>
          <span className="assume"><CircleHelp size={12} />Unconfirmed: volume and access</span>
        </button>; })}
        <button className={`optcard ${chosen === 'custom' ? 'selected' : ''}`} aria-pressed={chosen === 'custom'} onClick={() => setDiscovery(p.id, dd => { dd.chosen = 'custom'; })}>
          <span className="eyebrow">Something else</span><h3>A custom solution</h3><p>You already know what they need and none of these fit.</p></button>
      </div>
      {!ids.length && <div className="row wrap"><Button onClick={() => go(journeyLink(p, 'discovery', 'problems'))}>Add more problems</Button><Button variant="ghost" onClick={() => go(`clients/${c.id}/activity`)}>Log a discovery call</Button></div>}
    </StepFrame>;
  }

  if (step === 'validate') {
    const t = templateById(d.chosen);
    const qs = t ? validationQuestions(t, c) : [{ id: 'demand', q: `Has ${c.name} confirmed they want this?` }];
    const set = (id: string, a: A) => setDiscovery(p.id, dd => { dd.answers[id] = a; });
    return <StepFrame {...F} title="Check three things with the client" lede="Quick yes / no answers. Unsure is fine — it’s flagged, not hidden." help={help}
      primary={<Button variant="primary" size="lg" onClick={next}>Save answers</Button>}>
      {qs.map(q => <div key={q.id} className="answer-row"><p>{q.q}</p><div className="ans">{(['yes', 'no', 'unsure'] as A[]).map(a => <button key={a} aria-pressed={d.answers[q.id] === a} onClick={() => set(q.id, a)}>{a === 'unsure' ? 'Not sure yet' : a === 'yes' ? 'Yes' : 'No'}</button>)}</div>
        {q.id === 'demand' && d.answers.demand === 'no' && <span className="assume"><AlertTriangle size={12} />If the problem isn’t real, pick an alternative.</span>}
        {q.id === 'existing' && d.answers.existing === 'yes' && <span className="assume"><AlertTriangle size={12} />Their tools may cover this. Only continue if you can show what it adds.</span>}
        {q.id === 'access' && d.answers.access === 'no' && <span className="assume"><AlertTriangle size={12} />Access is a delivery risk — the technical scope will flag it.</span>}
      </div>)}
    </StepFrame>;
  }

  if (step === 'review') {
    const t = templateById(d.chosen); const ans = (k: string) => ({ yes: 'Yes', no: 'No', unsure: 'Not sure yet' }[d.answers[k] ?? ''] ?? 'Not asked');
    const rows: [string, string, string][] = [
      ['Their business', d.business, 'business'], ['Current systems', d.systems.join(', ') || 'None listed', 'systems'],
      ['Problems', d.problems.filter(x => x.on).map(x => `• ${x.text}`).join('\n'), 'problems'], ['Opportunity', t?.name ?? (d.chosen === 'custom' ? 'Custom solution' : 'Not chosen'), 'opportunities'],
      ['Validated', `Problem is real: ${ans('demand')}\nCurrent tools cover it: ${ans('existing')}\nAccess available: ${ans('access')}`, 'validate'],
    ];
    const ready = d.chosen && d.problems.some(x => x.on);
    return <StepFrame {...F} title="Review your findings" lede="This is what you’ll build the proposal on. Change anything before you confirm." help={help}
      primary={<Button variant="primary" size="lg" disabled={!ready} onClick={() => {
        editProposal(p.id, x => { x.problem = d.problems.filter(y => y.on).map(y => y.text)[0] ?? x.problem; x.discovery = { recommended: d.candidates[0] ?? '', alternatives: d.candidates.slice(1), facts: d.problems.filter(y => y.on).map(y => y.text), assumptions: [], answers: d.answers }; }, 'Discovery confirmed');
        markStep(p.id, 'discovery', 'review'); confirmStage(p.id, 'discovery'); go(journeyLink(p, 'discovery', 'done'));
      }}>Confirm discovery</Button>}>
      <dl className="summary">{rows.map(([k, v, to]) => <div className="summary-row" key={k}><dt>{k}</dt><dd>{v}</dd><button className="text-link" onClick={() => go(journeyLink(p, 'discovery', to))}>Change<span className="sr"> {k}</span></button></div>)}</dl>
      {stageState(s, p, 'discovery') === 'attention' && <p className="assume">You changed something after confirming — confirm again to keep going.</p>}
    </StepFrame>;
  }

  if (step === 'done') {
    const t = templateById(d.chosen);
    return <Celebrate p={p} stage="discovery" title="Discovery complete!" body={<>You’ve found an opportunity worth exploring{t ? <>: <strong>{t.name}</strong></> : ''}.</>} cta="Prepare the solution" to={journeyLink(p, 'solution', 'recommendation')} />;
  }
  toast('Unknown step', 'error'); return null;
}

