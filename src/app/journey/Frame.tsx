import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, Check, Code2, Hammer, LifeBuoy, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { go } from '../../lib/router';
import { useStore } from '../../lib/store';
import { STAGES, journeyLink, stageDef, stageSteps, type StageState } from '../../lib/journey';
import { applyQuote, requestAssistance, retryRequest, simulateResponse, simulateUnavailable } from '../../lib/actions';
import { Button, Simulated, feedback, toast } from '../../ui';
import type { Proposal, StageId } from '../../lib/types';
import { answer, suggestions, type Answer } from './assistant';

export type HelpKind = 'consultation' | 'implementation';
export type StepProps = { p: Proposal; stage: StageId; step: string };

/** One screen = one purpose: kicker, a big heading, the content, one sticky primary action. */
export function StepFrame({ p, stage, step, title, lede, children, primary, secondary, back, help, wide, badge }: StepProps & {
  title: ReactNode; lede?: ReactNode; children?: ReactNode; primary?: ReactNode; secondary?: ReactNode; back?: string | null;
  help?: { prompt: string; kinds?: HelpKind[] }; wide?: boolean; badge?: ReactNode;
}) {
  const steps = stageSteps(p, stage); const idx = steps.findIndex(x => x.id === step); const def = stageDef(stage);
  const [helpOpen, setHelpOpen] = useState(false);
  const prev = back !== undefined ? back : idx > 0 ? journeyLink(p, stage, steps[idx - 1].id) : null;
  return <>
    <div className={`step ${wide ? 'step-wide' : ''}`}>
      <div className="step-kicker">
        <span className="pill">Stage {def.n} of 7 · {def.title}</span>
        {idx >= 0 && <span className="step-dots" aria-label={`Step ${idx + 1} of ${steps.length}`}>{steps.map((x, i) => <i key={x.id} className={i === idx ? 'on' : i < idx || p.journey?.steps[`${stage}.${x.id}`] ? 'done' : ''} />)}</span>}
        {badge}
      </div>
      <header><h1>{title}</h1>{lede && <p className="lede">{lede}</p>}</header>
      {children}
    </div>
    <div className={`actionbar ${wide ? 'actionbar-wide' : ''}`}><div className="actionbar-inner">
      {prev ? <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => go(prev)}>Back</Button> : <span style={{ width: 4 }} />}
      <span className="grow">{help && <button className="helpbtn" onClick={() => setHelpOpen(true)}><LifeBuoy size={16} /><span>{help.prompt}</span></button>}</span>
      {secondary}{primary}
    </div></div>
    {helpOpen && <HelpSheet p={p} stage={stage} step={step} kinds={help?.kinds ?? []} onClose={() => setHelpOpen(false)} />}
  </>;
}

/** Stage completion: a real milestone, then an explicit choice to continue. */
export function Celebrate({ p, stage, title, body, cta, to, extra }: { p: Proposal; stage: StageId; title: string; body: ReactNode; cta: string; to: string; extra?: ReactNode }) {
  const s = useStore();
  const n = stageDef(stage).n;
  const pieces = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * .5, color: ['#fff', '#ffe36e', '#bba9ff', '#9ff0c6'][i % 4] })), []);
  void s;
  return <div className="celebrate">
    <div className="celebrate-card" role="status">
      <div className="confetti" aria-hidden>{pieces.map((c, i) => <i key={i} style={{ left: `${c.left}%`, animationDelay: `${c.delay}s`, background: c.color }} />)}</div>
      <span className="celebrate-check"><Check size={44} strokeWidth={3} /></span>
      <h1>{title}</h1><p>{body}</p>
      <div className="milestones" aria-label={`${n} of 7 stages complete`}>{STAGES.map(st => <span key={st.id} className={st.n <= n ? 'on' : ''} />)}</div>
      <div className="row wrap" style={{ justifyContent: 'center', marginTop: 10 }}>
        <Button variant="primary" size="lg" onClick={() => go(to)}>{cta}</Button>
        {extra}
      </div>
      <Button variant="ghost" size="sm" onClick={() => go(`clients/${p.clientId}`)}>Back to {s.clients.find(c => c.id === p.clientId)?.name}</Button>
    </div>
  </div>;
}

export function StateBadge({ state }: { state: StageState }) {
  const map: Record<StageState, [string, string]> = { done: ['fact', 'Completed'], current: ['prepared', 'In progress'], attention: ['assume', 'Needs your attention'], waiting: ['prepared', 'Waiting for client'], upcoming: ['prepared', 'Upcoming'], skipped: ['fact', 'Skipped'], closed: ['assume', 'Closed'] };
  const [cls, label] = map[state];
  return <span className={cls}>{label}</span>;
}

/* ---------- Help: ask a question, or request real people ---------- */
type Msg = { me?: string; ai?: Answer };
export function HelpSheet({ p, stage, step, kinds, onClose }: StepProps & { kinds: HelpKind[]; onClose: () => void }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!;
  const [mode, setMode] = useState<'menu' | 'ask' | HelpKind>('menu');
  const [log, setLog] = useState<Msg[]>([]); const [q, setQ] = useState(''); const [ask, setAsk] = useState('');
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  const chips = suggestions(stage, step);
  const send = (text: string) => { if (!text.trim()) return; setLog(l => [...l, { me: text }, { ai: answer(text, p.id) }]); setQ(''); };
  const open = s.requests.filter(r => r.proposalId === p.id || (r.projectId && s.projects.find(j => j.id === r.projectId)?.proposalId === p.id));
  const context = `Client: ${c.name}\nOpportunity: ${p.title}\nStage: ${stageDef(stage).title} → ${stageSteps(p, stage).find(x => x.id === step)?.title ?? step}\nScope: ${p.features.filter(f => !p.disabled.includes(f.id)).map(f => f.name).join('; ') || 'not yet scoped'}\nIntegrations: ${p.integrations.map(i => i.name).join(', ') || 'none'}`;
  const request = (kind: HelpKind) => {
    const project = s.projects.find(j => j.proposalId === p.id);
    const r = requestAssistance(kind, { clientId: c.id, proposalId: project ? undefined : p.id, projectId: project?.id, topic: `${stageDef(stage).title}: ${p.title}`, question: ask, context });
    if (feedback(r)) { setAsk(''); setMode('menu'); }
  };
  return <>
    <div className="sheet-overlay" onClick={onClose} />
    <aside className="sheet" role="dialog" aria-modal="true" aria-label="Help">
      <div className="sheet-head"><div><span className="prepared"><Sparkles size={13} />{stageDef(stage).title}</span><h2 style={{ marginTop: 8 }}>{mode === 'ask' ? 'Ask a question' : mode === 'consultation' ? 'Talk to a developer' : mode === 'implementation' ? 'Get it built for you' : 'How can we help?'}</h2></div>
        <button className="icon-btn" aria-label="Close help" onClick={onClose}><X size={18} /></button></div>
      <div className="sheet-body">
        {mode === 'menu' && <>
          <button className="helpopt" onClick={() => setMode('ask')}><span className="item-icon"><MessageCircle size={18} /></span><span><strong>Ask a quick question</strong><small>Instant answers from this opportunity’s data. Suggestions are never applied without your OK.</small></span></button>
          {kinds.includes('consultation') && <button className="helpopt" onClick={() => setMode('consultation')}><span className="item-icon"><Code2 size={18} /></span><span><strong>Talk to a developer</strong><small>A NitroStack developer reviews feasibility, architecture or a problem. Response time to be confirmed.</small></span></button>}
          {kinds.includes('implementation') && <button className="helpopt" onClick={() => setMode('implementation')}><span className="item-icon"><Hammer size={18} /></span><span><strong>Get it built for you</strong><small>A partner quotes to build part or all of it. You keep the client.</small></span></button>}
          {open.length > 0 && <div className="stack-sm"><span className="eyebrow">Your requests</span>{open.map(r => <div key={r.id} className="helpopt" style={{ cursor: 'default', display: 'grid' }}><span><strong>{r.kind === 'consultation' ? 'Developer consultation' : 'Implementation help'}</strong><small>{r.status === 'requested' ? 'Waiting for a reply — keep working, nothing is lost.' : r.status === 'answered' ? r.response?.text : 'No one available right now. Your work is saved.'}</small></span>
            {r.status === 'requested' && <div className="row wrap"><Simulated /><Button size="sm" onClick={() => feedback(simulateResponse(r.id))}>Simulate reply</Button><Button size="sm" variant="ghost" onClick={() => feedback(simulateUnavailable(r.id))}>Simulate unavailable</Button></div>}
            {r.status === 'unavailable' && <Button size="sm" onClick={() => { retryRequest(r.id); toast('Asked again (simulated)'); }}>Ask again</Button>}
            {r.status === 'answered' && r.response?.quote && r.proposalId && (p.pricing.delegatedHours ? <small className="fact">Applied to your pricing</small> : <Button size="sm" variant="primary" onClick={() => { if (confirm(`Add the ${r.response!.quote!.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} partner quote to your costs? Your team’s hours drop by ${r.response!.hours} h. The client price doesn’t change.`)) feedback(applyQuote(r.id)); }}>Apply quote to my costs</Button>)}
          </div>)}</div>}
        </>}
        {mode === 'ask' && <>
          {!log.length && <p className="muted">Try one of these about this step:</p>}
          <div className="qchips">{chips.map(x => <button key={x.id} onClick={() => send(x.q)}>{x.q}</button>)}</div>
          {log.map((m, i) => m.me ? <div key={i} className="msg me">{m.me}</div> : <div key={i} className="msg ai">{m.ai!.text}
            {m.ai!.suggestion && <div className="suggest"><small className="eyebrow">Suggested change — not applied</small><strong>{m.ai!.suggestion.label}</strong>
              <div className="row"><Button size="sm" variant="primary" onClick={() => { if (confirm(`${m.ai!.suggestion!.label}?`)) { m.ai!.suggestion!.apply(); toast('Change applied'); setLog(l => [...l, { ai: { text: 'Done. You can change it back on the same screen.' } }]); } }}>Apply</Button><Button size="sm" variant="ghost" onClick={() => setLog(l => [...l, { ai: { text: 'OK — nothing changed.' } }])}>No thanks</Button></div></div>}
          </div>)}
          <form className="row" onSubmit={e => { e.preventDefault(); send(q); }}><input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Ask about this step…" aria-label="Your question" /><Button variant="secondary" type="submit" aria-label="Send question"><Send size={15} /></Button></form>
          <small className="subtle">Prototype assistant: it answers from this opportunity’s figures and can’t browse or contact anyone.</small>
          <button className="text-link" style={{ justifySelf: 'start' }} onClick={() => setMode('menu')}>← Other kinds of help</button>
        </>}
        {(mode === 'consultation' || mode === 'implementation') && <>
          <p className="muted">{mode === 'consultation' ? 'Describe what you’d like a developer to check. We attach the client, scope and integrations for you.' : 'Describe what you’d like built. A partner replies with a quote you can apply to your pricing.'}</p>
          <textarea className="input textarea" rows={4} value={ask} onChange={e => setAsk(e.target.value)} placeholder={mode === 'consultation' ? 'e.g. Can we connect to their dispatch API safely?' : 'e.g. Build the integration and core features; we handle the client.'} aria-label="Your request" />
          <details><summary className="subtle">What we’ll share</summary><pre className="agreement" style={{ fontSize: 12 }}>{context}</pre></details>
          <div className="row-between"><Simulated>Simulated — nothing is sent</Simulated><Button variant="primary" disabled={!ask.trim()} onClick={() => request(mode)}>{mode === 'consultation' ? 'Request consultation' : 'Request a quote'}</Button></div>
          <button className="text-link" style={{ justifySelf: 'start' }} onClick={() => setMode('menu')}>← Back</button>
        </>}
      </div>
    </aside>
  </>;
}

export function Prepared({ children = 'Prepared for you' }: { children?: ReactNode }) { return <span className="prepared"><Sparkles size={13} />{children}</span>; }
export const goNext = (p: Proposal, stage: StageId, step: string) => {
  const steps = stageSteps(p, stage); const i = steps.findIndex(x => x.id === step);
  go(journeyLink(p, stage, steps[i + 1]?.id ?? 'done'));
};
