import { useEffect, useMemo, useState } from 'react';
import { Bot, Check, CircleAlert, CircleDashed, MonitorSmartphone, Pause, RotateCcw, Server, User, X } from 'lucide-react';
import type { Template } from './catalogue';
import { act, startDemo, tourFor, type DemoContext, type Trace, type TraceStep } from './conversation';
import { num } from './pricing';
import { journeyFor, storyFor, type Preview } from './story';
import { reduceMotion } from './ui';

export type View = 'business' | 'technical';

export function ViewToggle({ view, onView }: { view: View; onView: (v: View) => void }) {
  return <div className="view-toggle" role="radiogroup" aria-label="Level of detail">
    {(['business', 'technical'] as View[]).map(v => <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => onView(v)}>{v === 'business' ? 'Business view' : 'Technical view'}</button>)}
  </div>;
}

const surfaceShort = (t: Template) => ({ website: 'Website chat', chatgpt: 'ChatGPT', internal: 'Internal assistant', console: 'Campaign console' } as const)[t.surface];

/** Business and technical views of one configured solution. They share the configuration, not the picture. */
export function SolutionViews({ t, caps, ctx, view, onView, onInteract }: { t: Template; caps: string[]; ctx: DemoContext; view: View; onView: (v: View) => void; onInteract?: () => void }) {
  return <div className="views">
    <div className="views-bar"><ViewToggle view={view} onView={v => { onView(v); onInteract?.(); }}/></div>
    {view === 'business' ? <Journey t={t} caps={caps} onInteract={onInteract}/> : <ExecutionFlow t={t} caps={caps} ctx={ctx} onInteract={onInteract}/>}
  </div>;
}

function MiniUI({ ui }: { ui: Preview }) {
  if (ui.kind === 'say') return <span className={'mu-bubble ' + ui.from}>{ui.text}</span>;
  if (ui.kind === 'options') return <span className="mu-options">{ui.items.map((x, i) => <i key={x} className={i === ui.pick ? 'on' : ''}>{x}</i>)}</span>;
  if (ui.kind === 'approve') return <span className="mu-approve"><span>{ui.text}</span><span className="mu-btns"><i>Cancel</i><i className="on">Confirm</i></span></span>;
  return <span className="mu-card"><strong>{ui.title}</strong>{ui.lines?.map(l => <small key={l}>{l}</small>)}</span>;
}

function Journey({ t, caps, onInteract }: { t: Template; caps: string[]; onInteract?: () => void }) {
  const steps = journeyFor(t, caps);
  const [run, setRun] = useState(0);
  const who = { customer: t.users.split(' ')[0] === 'Shoppers' ? 'Shopper' : 'Customer', assistant: 'Assistant', team: 'Team' };
  return <div className="journey" key={run + caps.join()}>
    <ol className="journey-steps">{steps.map((s, i) => <li key={s.title} className={'js js-' + s.who + (s.changed ? ' changed' : '')} style={{ ['--i' as string]: i }}>
      <span className="js-num" aria-hidden="true">{i + 1}</span>
      <span className="js-who">{s.who === 'customer' ? (t.surface === 'internal' || t.surface === 'console' ? 'Person' : who.customer) : who[s.who]}</span>
      <strong>{s.title}</strong>
      <span className="js-ui" aria-hidden="true"><MiniUI ui={s.ui}/></span>
      {s.changed && <small className="js-note">Changed by your configuration</small>}
    </li>)}</ol>
    <div className="journey-foot">
      <p className="journey-outcome"><Check size={16}/>{storyFor(t).outcome}</p>
      <button type="button" className="btn-link sm" onClick={() => { setRun(r => r + 1); onInteract?.(); }}><RotateCcw size={13}/> Replay</button>
    </div>
    <p className="fine">Illustration with sample content. Try the working version at the end of this page.</p>
  </div>;
}

type Row = { lane: [number, number]; dir: 'right' | 'left' | 'self'; label: string; sub?: string; status?: TraceStep['status']; step?: TraceStep };

/** The tour's requests replayed through the same simulated engine as the demo, drawn as a sequence across systems. */
function ExecutionFlow({ t, caps, ctx, onInteract }: { t: Template; caps: string[]; ctx: DemoContext; onInteract?: () => void }) {
  const turns = useMemo(() => {
    let state = startDemo(ctx);
    const out: Trace[] = [];
    for (const step of tourFor(t.id)) {
      state = act(ctx, state, { action: step.action, label: step.label });
      const trace = state.traces.at(-1);
      if (trace) out.push(trace);
    }
    return out;
  }, [t.id, caps.join(), ctx.client.name]);
  const busiest = turns.reduce((best, x, i) => x.steps.filter(s => s.kind === 'tool' && s.status !== 'skipped').length > turns[best].steps.filter(s => s.kind === 'tool' && s.status !== 'skipped').length ? i : best, 0);
  const [turn, setTurn] = useState(busiest);
  const [open, setOpen] = useState(-1);
  useEffect(() => { setTurn(busiest); setOpen(-1); }, [turns]);
  const trace = turns[Math.min(turn, turns.length - 1)];
  const lanes = ['User', surfaceShort(t), 'MCP server', 'Systems'];
  const scope = (system?: string) => t.integrations.find(i => system && (i.name === system || i.examples.includes(system)))?.scope;
  const rows: Row[] = trace ? [
    { lane: [0, 1], dir: 'right', label: '“' + trace.request + '”', sub: 'User request' },
    ...trace.steps.flatMap<Row>(s => s.kind === 'model'
      ? [{ lane: [1, 1], dir: 'self', label: s.name, sub: 'Model step · no tool call', status: s.status, step: s }]
      : [{ lane: [1, 2], dir: 'right', label: s.tool + '()', sub: s.status === 'skipped' ? 'Not included in this configuration' : s.status === 'held' ? 'Waits for a person to confirm' : 'MCP tool call', status: s.status, step: s },
         ...(s.system && s.status !== 'skipped' && s.status !== 'not-run' ? [{ lane: [2, 3] as [number, number], dir: 'right' as const, label: s.system, sub: s.status === 'failed' ? 'Request failed' : s.status === 'held' ? 'Not called until confirmed' : 'Request and response', status: s.status, step: s }] : [])]),
    { lane: [0, 1], dir: 'left', label: trace.response, sub: t.surface === 'chatgpt' ? 'Rendered in ChatGPT' : 'Rendered in the ' + surfaceShort(t).toLowerCase() },
  ] : [];
  const sel = open >= 0 ? rows[open] : undefined;
  return <div className="flow">
    <div className="flow-turns" role="tablist" aria-label="Requests">{turns.map((x, i) => <button key={x.id} type="button" role="tab" aria-selected={i === turn} onClick={() => { setTurn(i); setOpen(-1); onInteract?.(); }}>{i + 1}. {x.request}</button>)}</div>
    <div className="flow-grid">
      <div className="flow-lanes" aria-hidden="true">{lanes.map(l => <span key={l}>{l}</span>)}</div>
      <ol className="flow-rows">{rows.map((r, i) => {
        const from = Math.min(...r.lane), to = Math.max(...r.lane);
        return <li key={i} style={{ ['--i' as string]: i }}>
          <button type="button" className={'flow-row ' + r.dir + (r.status ? ' st-' + r.status : '') + (open === i ? ' open' : '')} style={{ gridColumn: `${from + 1} / ${to + 2}` }} aria-expanded={r.step ? open === i : undefined} disabled={!r.step} onClick={() => { setOpen(open === i ? -1 : i); onInteract?.(); }}>
            <span className="fr-label">{r.step?.kind === 'tool' && r.lane[1] === 2 ? <code>{r.label}</code> : r.label}</span>
            <small>{r.sub}</small>
          </button>
        </li>;
      })}</ol>
    </div>
    {sel?.step && <aside className="flow-inspect" aria-label={sel.step.name + ' details'}>
      <div className="inspector-head"><strong>{sel.step.name}</strong><button className="icon-btn" aria-label="Close details" onClick={() => setOpen(-1)}><X size={15}/></button></div>
      <dl>
        <div><dt>Status</dt><dd>{statusLabel[sel.step.status]}</dd></div>
        <div><dt>Tool</dt><dd><code>{sel.step.tool}</code> · {sel.step.kind === 'tool' ? 'MCP tool' : 'model step'}</dd></div>
        <div><dt>Request</dt><dd><code className="io">{sel.step.input.length ? '{ ' + sel.step.input.map(([k, v]) => k + ': "' + v + '"').join(', ') + ' }' : '{}'}</code></dd></div>
        <div><dt>Response</dt><dd>{sel.step.output}</dd></div>
        {sel.step.system && <div><dt>System</dt><dd>{sel.step.system} <small>(simulated)</small></dd></div>}
        {scope(sel.step.system) && <div><dt>Permission</dt><dd>{scope(sel.step.system)}</dd></div>}
        {t.capabilities.find(c => c.id === sel.step!.cap)?.consequential && <div><dt>Approval</dt><dd>A person confirms before this runs</dd></div>}
      </dl>
    </aside>}
    {trace && <p className="fine">Simulated trace from the demo engine · ≈ {num(trace.tokens.input)} input and {num(trace.tokens.output)} output tokens for this request, estimated · hosted as an MCP server on NitroStack.</p>}
  </div>;
}

const statusIcon = (s: TraceStep['status']) => s === 'ok' ? <Check size={13}/> : s === 'failed' ? <CircleAlert size={13}/> : s === 'held' ? <Pause size={12}/> : <CircleDashed size={13}/>;
const statusLabel: Record<TraceStep['status'], string> = { ok: 'Done', held: 'Waiting for confirmation', skipped: 'Not included', failed: 'Failed', 'not-run': 'Not run' };

/** Shows how the last message was handled: request, assistant, MCP tool calls, systems, response. */
export function ExecutionCanvas({ t, trace, view, onView, failNext, onFailNext, count }: { t: Template; trace?: Trace; view: View; onView: (v: View) => void; failNext: boolean; onFailNext: (v: boolean) => void; count: number }) {
  const [open, setOpen] = useState<number>(-1);
  useEffect(() => setOpen(-1), [trace?.id]);
  const tech = view === 'technical';
  const tools = trace?.steps.filter(s => s.kind === 'tool' && s.status !== 'skipped').length ?? 0;
  return <aside className="exec" aria-label="How it works" aria-live="polite">
    <div className="exec-head"><strong>How it worked</strong><ViewToggle view={view} onView={onView}/></div>
    {!trace ? <div className="exec-empty">
      <div className="exec-chain idle" aria-hidden="true">{['You', surfaceShort(t), 'AI assistant', tech ? 'MCP tools' : 'Approved actions', 'Their systems'].map((x, i) => <span key={x} style={{ animationDelay: i * 0.15 + 's' }}>{x}</span>)}</div>
      <p>Send a message in the demo. Each step the assistant takes appears here as it happens.</p>
    </div> : <div className="exec-body" key={trace.id}>
      <div className="exec-node req"><span className="n-icon"><User size={13}/></span><div><small>{tech ? 'User message' : 'They asked'}</small><strong>“{trace.request}”</strong></div></div>
      <div className="exec-node"><span className="n-icon"><Bot size={13}/></span><div><small>{tech ? 'LLM client · ' + surfaceShort(t) : 'AI assistant'}</small><strong>{tech ? 'Selected ' + tools + ' tool call' + (tools === 1 ? '' : 's') : 'Understood the request'}</strong></div></div>
      {tech && <div className="exec-node"><span className="n-icon"><Server size={13}/></span><div><small>MCP server · hosted on NitroStack</small><strong>{trace.steps.length} step{trace.steps.length === 1 ? '' : 's'}</strong></div></div>}
      <ol className="exec-steps">{trace.steps.map((s, i) => <li key={i} className={'st-' + s.status} style={{ animationDelay: (reduceMotion() ? 0 : i * 0.12) + 's' }}>
        <button type="button" className="exec-step" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
          <span className="st-icon" aria-label={statusLabel[s.status]}>{statusIcon(s.status)}</span>
          <span className="st-text"><strong>{tech ? <code>{s.tool}</code> : s.business}</strong><small>{tech ? (s.kind === 'tool' ? 'MCP tool' : 'Model step') + (s.system ? ' → ' + s.system : '') : s.status === 'ok' ? s.output : statusLabel[s.status]}</small></span>
          {s.system && !tech && <span className="sys-chip">{s.system}</span>}
        </button>
        {open === i && <div className="exec-detail">
          <dl>
            <div><dt>Status</dt><dd>{statusLabel[s.status]}</dd></div>
            <div><dt>Capability</dt><dd>{s.name}</dd></div>
            {s.system && <div><dt>System</dt><dd>{s.system} <small>(simulated)</small></dd></div>}
            {tech && <div><dt>Input</dt><dd><code className="io">{s.input.length ? '{ ' + s.input.map(([k, v]) => k + ': "' + v + '"').join(', ') + ' }' : '{}'}</code></dd></div>}
            <div><dt>{tech ? 'Output' : 'Result'}</dt><dd>{s.output}</dd></div>
          </dl>
        </div>}
      </li>)}
        {!trace.steps.length && <li className="st-ok"><span className="exec-step static"><span className="st-icon"><Check size={13}/></span><span className="st-text"><strong>{tech ? 'No tool calls' : 'Answered directly'}</strong><small>{tech ? 'The model replied without calling a tool' : 'No system needed'}</small></span></span></li>}
      </ol>
      <div className="exec-node out"><span className="n-icon"><MonitorSmartphone size={13}/></span><div><small>{tech ? 'Rendered response' : 'They got'}</small><strong>{trace.response}</strong></div></div>
      {trace.value && <p className={'exec-value' + (trace.failed ? ' failed' : '')}>{trace.failed ? <CircleAlert size={14}/> : <Check size={14}/>}{trace.value}</p>}
      {tech && <p className="exec-meta">≈ {num(trace.tokens.input)} input · {num(trace.tokens.output)} output tokens <span>estimated</span></p>}
    </div>}
    <div className="exec-foot">
      <label className="fail-toggle"><input type="checkbox" checked={failNext} onChange={e => onFailNext(e.target.checked)}/> Make the next tool call fail</label>
      <small>Simulated trace{count > 1 ? ' · ' + count + ' turns so far' : ''}. No real systems are called; token counts are estimates.</small>
    </div>
  </aside>;
}
