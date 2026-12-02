import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronRight, CircleAlert, CircleDashed, ExternalLink, Link2, Loader2, Plug, RotateCcw, ShieldCheck, Trash2, Wrench } from 'lucide-react';
import { enabledCapabilities, requiredIntegrations, type Template } from './catalogue';
import type { Trace } from './conversation';
import { Demo, shareLink } from './Demo';
import { Earnings } from './Earnings';
import { surfaceNoun } from './Opportunity';
import { hostOf } from './discovery';
import {
  advanceDeploy, beginDeploy, blocking, builderFor, currentTests, demoClientFor, deploySteps, deployable, envLabel, envOf, envs, fingerprint, health, latestRelease, liveRelease, log,
  needsAppReview, nextStep, previewed, recordTests, simulateIncident, simulateTraffic, stageLabel, stages, verified, verifyRelease,
  type Client, type Connection, type Env, type Release, type Stage, type TestResult, type Work, type Workspace,
} from './model';
import { assistance, economics, num, pct, usdc, type Builder } from './pricing';
import { sampleBuild } from './samples';
import { Dialog, Disclosure, FillDemo, Flash, Segmented, Status, Toggle, reduceMotion, useFlash } from './ui';

type Change = (fn: (w: Work) => void) => void;
type Go = (s: Stage, query?: string) => void;
type Props = { w: Work; t: Template; client: Client; state: Workspace; stage: Stage; link: (p: string) => string; change: Change; remove: () => void; welcome?: boolean; focus?: string; mode: string };

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const objective: Record<Stage, string> = {
  earnings: 'Agree what you charge and confirm it pays.',
  build: 'Configure the solution for your client.',
  test: 'Prove it works before anyone relies on it.',
  preview: 'Experience the configured solution end to end.',
  deploy: 'Ship the tested configuration to an environment.',
  verify: 'Confirm the deployed version behaves like the tested one.',
  maintain: 'Keep it healthy and profitable.',
};

function StageHead({ stage, children }: { stage: Stage; children?: ReactNode }) {
  return <header className="stage-head"><div><h2>{stageLabel[stage]}</h2><p className="lede">{objective[stage]}</p></div>{children}</header>;
}

export function Solution({ w, t, client, state, stage, link, change, remove, welcome, focus, mode }: Props) {
  const go: Go = (s, query = '') => { change(x => { x.stage = s; }); location.hash = link('solutions/' + w.id + '/' + s + query); };
  const live = liveRelease(w);
  const anyLive = w.releases.some(r => r.status === 'live');
  const h = health(w);
  const reached = stages.indexOf(w.stage);
  const done: Record<Stage, boolean> = {
    earnings: reached > 0 || anyLive, build: Boolean(w.tests) || anyLive, test: deployable(w) || anyLive, preview: previewed(w) || anyLive,
    deploy: anyLive, verify: w.releases.some(r => r.status === 'live' && verified(r)), maintain: false,
  };
  const delivery = stages.filter(s => s !== 'earnings');
  const next = delivery.find(s => !done[s]);
  return <div className="solution" style={{ ['--hue' as string]: t.hue }}>
    <header className="sol-head">
      <nav className="crumbs" aria-label="Breadcrumb"><a href={link('clients')}>Clients</a><ChevronRight size={13} aria-hidden="true"/><a className="eyebrow" href={link('clients/' + client.id)}>{client.name}</a></nav>
      <div className="sol-title"><h1>{t.name}</h1>
        {live && <Status tone={h.state === 'ok' ? 'ok' : 'warn'}>Live v{live.version}</Status>}
        <span className="spacer"/>
        <a className={'econ-link' + (stage === 'earnings' ? ' on' : '')} href={link('solutions/' + w.id + '/earnings')} aria-current={stage === 'earnings' ? 'page' : undefined} onClick={() => change(x => { x.stage = 'earnings'; })}>Economics</a></div>
    </header>
    <nav className="lifecycle" aria-label="Solution lifecycle"><ol>{delivery.map((s, i) => <li key={s}>
      <a href={link('solutions/' + w.id + '/' + s)} aria-current={s === stage ? 'step' : undefined} className={(done[s] ? 'done' : '') + (s === next && s !== stage ? ' next' : '')} onClick={() => change(x => { x.stage = s; })}>
        <span className="n" aria-hidden="true">{done[s] ? <Check size={12}/> : i + 1}</span>{stageLabel[s]}{s === next && s !== stage && <span className="sr-only"> (next)</span>}</a></li>)}</ol></nav>
    {welcome && <p className="welcome-banner" role="status"><Check size={16}/> Saved to your workspace. When {client.name} agrees, configure it here.</p>}
    <div className="sol-main" key={stage}>
      {stage === 'earnings' && <Economics w={w} t={t} client={client} state={state} change={change} go={go} remove={remove}/>}
      {stage === 'build' && <Build w={w} t={t} client={client} change={change} go={go} focus={focus}/>}
      {stage === 'test' && <Test w={w} t={t} client={client} change={change} go={go}/>}
      {stage === 'preview' && <Preview w={w} t={t} client={client} change={change} go={go}/>}
      {stage === 'deploy' && <Deploy w={w} t={t} change={change} go={go} focus={focus}/>}
      {stage === 'verify' && <Verify w={w} t={t} client={client} change={change} go={go} focus={focus}/>}
      {stage === 'maintain' && <Maintain w={w} t={t} client={client} change={change} go={go} link={link} mode={mode}/>}
    </div>
  </div>;
}

/* ---------------- Economics ---------------- */

function Economics({ w, t, client, state, change, go, remove }: { w: Work; t: Template; client: Client; state: Workspace; change: Change; go: Go; remove: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const live = liveRelease(w);
  return <section>
    <StageHead stage="earnings"/>
    <Earnings t={t} caps={w.config.capabilities} onCaps={live ? undefined : ids => change(x => { x.config.capabilities = ids; })} estimate={w.estimate} change={e => change(x => { x.estimate = e; })} clientName={client.name} recommended={state.agency.developers ? builderFor(state.agency) : undefined} full/>
    <div className="actions">{live ? <button className="btn-primary lg" onClick={() => go('maintain')}>Back to operations <ArrowRight size={18}/></button> : <button className="btn-primary lg" onClick={() => go('build')}>Start building <ArrowRight size={18}/></button>}</div>
    {!w.releases.length && <div className="quiet-actions"><button className="btn-link sm danger" onClick={() => setConfirm(true)}><Trash2 size={14}/> Not pursuing this</button></div>}
    <Dialog open={confirm} onClose={() => setConfirm(false)} title="Remove this opportunity?">
      <p className="muted">{client.name} stays in your clients, and you can start this solution again later. The configuration and estimate for it will be removed.</p>
      <div className="actions"><button className="btn-danger" onClick={remove}>Remove opportunity</button><button className="btn-ghost" autoFocus onClick={() => setConfirm(false)}>Keep it</button></div>
    </Dialog>
  </section>;
}

/* ---------------- Build ---------------- */

type BuildTab = 'capabilities' | 'integrations' | 'tools' | 'customize' | 'help';
const buildTabs: { id: BuildTab; label: string }[] = [
  { id: 'capabilities', label: 'Capabilities & rules' }, { id: 'integrations', label: 'Integrations' }, { id: 'tools', label: 'Tools & resources' }, { id: 'customize', label: 'Customize' }, { id: 'help', label: 'Get help' },
];

function Tabs<T extends string>({ tabs, value, onChange, label, badge }: { tabs: { id: T; label: string }[]; value: T; onChange: (t: T) => void; label: string; badge?: (t: T) => ReactNode }) {
  return <div className="tabs" role="tablist" aria-label={label}>{tabs.map(x => <button key={x.id} type="button" role="tab" id={'tab-' + x.id} aria-selected={value === x.id} onClick={() => onChange(x.id)}>{x.label}{badge?.(x.id)}</button>)}</div>;
}

function Build({ w, t, client, change, go, focus }: { w: Work; t: Template; client: Client; change: Change; go: Go; focus?: string }) {
  const [tab, setTab] = useState<BuildTab>(buildTabs.some(x => x.id === focus) ? focus as BuildTab : 'capabilities');
  const [flash, setFlash] = useFlash();
  const [connecting, setConnecting] = useState('');
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const c = w.config;
  const needed = requiredIntegrations(t, c.capabilities);
  const missing = needed.filter(i => (c.connections[i.id] ?? 'none') !== 'sandbox').length + (c.dataAccess ? 0 : 1);
  const toggleCap = (id: string, on: boolean) => {
    const cap = t.capabilities.find(x => x.id === id)!;
    change(x => { x.config.capabilities = on ? [...c.capabilities, id] : c.capabilities.filter(y => y !== id); });
    const integration = cap.needs && t.integrations.find(i => i.id === cap.needs);
    setFlash(`${on ? 'Added' : 'Removed'} ${cap.name} · ${on ? '+1 test' : '−1 test'}${on && integration && (c.connections[integration.id] ?? 'none') !== 'sandbox' ? ' · needs ' + integration.name : ''}`);
  };
  const connect = (id: string, state: Connection) => {
    if (connecting) return;
    if (state !== 'sandbox') { change(x => { x.config.connections[id] = state; }); return; }
    setConnecting(id);
    timer.current = window.setTimeout(() => {
      change(x => { x.config.connections[id] = 'sandbox'; log(x, 'Connected ' + (t.integrations.find(i => i.id === id)?.name ?? id) + ' in the sandbox (simulated).'); });
      setConnecting('');
      setFlash('Sandbox connected (simulated).');
    }, 900);
  };
  const caps = enabledCapabilities(t, c.capabilities);
  return <section className="build">
    <StageHead stage="build"/>
    <div className="studio">
      <div className="studio-main">
        <Tabs tabs={buildTabs} value={tab} onChange={setTab} label="Configuration" badge={id => id === 'integrations' && missing > 0 ? <em className="tab-badge">{missing}</em> : null}/>
        <Flash message={flash}/>
        <div className="tab-panel" role="tabpanel" aria-labelledby={'tab-' + tab}>
          {tab === 'capabilities' && <div id="capabilities">
            <h3>What it does</h3>
            {t.capabilities.filter(x => x.core).map(cap => <Toggle key={cap.id} checked label={cap.name} detail={cap.detail} onChange={() => {}} locked="Always included"/>)}
            {t.capabilities.filter(x => !x.core).map(cap => <Toggle key={cap.id} checked={c.capabilities.includes(cap.id)} label={cap.name} detail={cap.detail} onChange={on => toggleCap(cap.id, on)}/>)}
            <h3>Business rules</h3>
            {caps.some(x => x.consequential) ? <Toggle checked={c.approval} label="Ask a person to confirm before consequential actions" detail={c.approval ? 'Bookings, sends, record changes and executed actions wait for confirmation.' : 'Actions run without confirmation. Tests will block deployment.'} onChange={v => change(x => { x.config.approval = v; })}/>
              : <p className="muted">Nothing enabled can book, send or change records, so no confirmation rule is needed.</p>}
          </div>}
          {tab === 'integrations' && <div id="connections">
            <h3>Connect {client.name}’s systems</h3>
            {!needed.length && <p className="muted">This configuration needs no external connections.</p>}
            {needed.map(i => { const state = c.connections[i.id] ?? 'none'; return <div key={i.id} className={'connection' + (state === 'sandbox' ? ' ok' : '')}>
              <Plug size={18} aria-hidden="true"/>
              <div className="connection-text"><strong>{i.name}</strong><small>{i.examples} · Needs: {i.scope.toLowerCase()}</small></div>
              <div className="connection-state">
                {connecting === i.id ? <span className="muted"><Loader2 size={14} className="spin"/> Connecting…</span>
                  : state === 'sandbox' ? <><Status tone="ok">Sandbox connected</Status><button className="btn-link sm" onClick={() => connect(i.id, 'none')}>Disconnect</button></>
                  : state === 'unavailable' ? <><Status tone="bad">Not available for this client</Status><button className="btn-link sm" onClick={() => connect(i.id, 'none')}>Undo</button></>
                  : <><button className="btn-ghost sm" disabled={Boolean(connecting)} onClick={() => connect(i.id, 'sandbox')}>Connect sandbox</button><button className="btn-link sm" onClick={() => connect(i.id, 'unavailable')}>They don’t use one</button></>}
              </div></div>; })}
            <div id="approval"><Toggle checked={c.dataAccess} label={client.name + ' approved this access'} detail={needed.length ? 'Ask them to approve: ' + needed.map(i => i.scope.toLowerCase()).join('; ') + '.' : 'Record that the client approved the solution’s data use.'} onChange={v => change(x => { x.config.dataAccess = v; log(x, v ? 'Recorded client approval for data access.' : 'Removed client approval for data access.'); })}/></div>
            <p className="fine">{w.sampleSetup ? 'Demo setup: sandbox connections and a sample approval were pre-filled. ' : ''}Sandbox connections are simulated; real connectors are built during implementation.</p>
          </div>}
          {tab === 'tools' && <ToolInspector t={t} w={w}/>}
          {tab === 'customize' && <div id="details">
            <div className="panel-head"><h3>Assistant</h3><FillDemo onFill={() => { const s = sampleBuild(hostOf(client.website), client.name); change(x => { x.config.assistantName = s.assistantName; x.config.contact = s.contact; }); }}/></div>
            <label className="mini-field"><span>Assistant name</span><input value={c.assistantName} maxLength={60} onChange={e => change(x => { x.config.assistantName = e.target.value; })}/></label>
            <label className="mini-field" id="contact"><span>Escalation email <small>Who hears about errors and handoffs</small></span><input type="email" value={c.contact} placeholder={'ops@' + (hostOf(client.website) || 'client.com')} onChange={e => change(x => { x.config.contact = e.target.value; })}/></label>
          </div>}
          {tab === 'help' && <HelpChoice w={w} change={change} onPick={b => setFlash(assistance[b].name + ' selected. See Economics for the cost.')}/>}
        </div>
      </div>
      <aside className="studio-preview" aria-label="Live preview"><div className="preview-label"><span className="live-dot" aria-hidden="true"/>Live preview <small>draft · simulated</small></div>
        <Demo t={t} client={demoClientFor(client)} caps={c.capabilities} assistantName={c.assistantName} approval={c.approval} variant="compact"/></aside>
    </div>
    <div className="actions"><button className="btn-primary lg" onClick={() => go('test')}>Run tests <ArrowRight size={18}/></button></div>
  </section>;
}

function HelpChoice({ w, change, onPick }: { w: Work; change: Change; onPick: (b: Builder) => void }) {
  return <div id="assistance"><h3>Who builds it</h3><div className="help-options">{(Object.keys(assistance) as Builder[]).map(k => <button key={k} type="button" className={'help-option' + (w.estimate.builder === k ? ' on' : '')} aria-pressed={w.estimate.builder === k}
    onClick={() => { if (w.estimate.builder === k) return; change(x => { x.estimate = { ...x.estimate, builder: k }; }); onPick(k); }}>
    <strong>{assistance[k].name}</strong><span>{assistance[k].detail}</span><small>{assistance[k].deliverables.join(' · ')}</small></button>)}</div>
    <p className="fine">Choosing an option updates your estimate. It doesn’t book or charge anything.</p></div>;
}

function ToolInspector({ t, w }: { t: Template; w: Work }) {
  const c = w.config;
  const caps = enabledCapabilities(t, c.capabilities);
  const needed = requiredIntegrations(t, c.capabilities);
  return <div id="tools" className="tools-panel">
    <h3>MCP tools <small>{caps.length}</small></h3>
    <table className="tool-table"><thead><tr><th scope="col">Tool</th><th scope="col">Capability</th><th scope="col">Uses</th><th scope="col">Rule</th></tr></thead>
      <tbody>{caps.map(cap => <tr key={cap.id}><td><code>{cap.tool}</code></td><td>{cap.name}</td><td>{cap.needs ? t.integrations.find(i => i.id === cap.needs)?.name : 'Model only'}</td><td>{cap.consequential ? (c.approval ? 'Confirm first' : <span className="neg">Runs unconfirmed</span>) : 'No confirmation needed'}</td></tr>)}</tbody></table>
    <h3>Resources <small>{needed.length}</small></h3>
    {needed.length ? <ul className="resource-list">{needed.map(i => <li key={i.id}><strong>{i.name}</strong><span>{i.scope}</span><Status tone={c.connections[i.id] === 'sandbox' ? 'ok' : 'idle'}>{c.connections[i.id] === 'sandbox' ? 'Sandbox' : 'Not connected'}</Status></li>)}</ul> : <p className="muted">No external resources.</p>}
    <p className="fine">Tool names are the interface the implementation exposes. In this prototype they run against sample data.</p>
  </div>;
}

/* ---------------- Test ---------------- */

type TestTab = 'cases' | 'chat';
const fixTab = (fix?: string) => fix?.startsWith('Connect') || fix?.startsWith('Record') ? 'integrations' : fix?.startsWith('Add an escalation') ? 'customize' : 'capabilities';

function TraceView({ trace }: { trace: Trace }) {
  return <div className="trace">
    <p className="trace-req"><small>Request</small>{trace.request}</p>
    {!trace.steps.length && <p className="muted">No tools ran for this request.</p>}
    {trace.steps.length > 0 && <ol className="trace-steps">{trace.steps.map((s, i) => <li key={i} className={'st-' + s.status}>
      <span className="st" aria-hidden="true">{s.status === 'ok' ? <Check size={12}/> : s.status === 'failed' ? <CircleAlert size={12}/> : <CircleDashed size={12}/>}</span>
      <div><strong>{s.name}</strong> <code>{s.tool}</code> <em>{s.status}</em>
        {s.input.length > 0 && <dl>{s.input.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        <small>{s.output}</small></div></li>)}</ol>}
    <p className="trace-req"><small>Response</small>{trace.response}</p>
    <p className="fine">Simulated execution with sample data · estimated {num(trace.tokens.input)} input and {num(trace.tokens.output)} output tokens.</p>
  </div>;
}

function Test({ w, t, client, change, go }: { w: Work; t: Template; client: Client; change: Change; go: Go }) {
  const [tab, setTab] = useState<TestTab>('cases');
  const [selected, setSelected] = useState('');
  const [revealed, setRevealed] = useState(Infinity);
  const [ms, setMs] = useState<number>();
  const tests = currentTests(w);
  const stale = w.tests && !tests;
  const results = tests?.results ?? [];
  const running = revealed < results.length;
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setRevealed(n => n + 1), 45);
    return () => clearTimeout(id);
  }, [running, revealed]);
  function run(inject?: 'timeout') {
    if (running) return;
    const start = performance.now();
    change(x => recordTests(x, t, inject));
    setMs(performance.now() - start);
    setSelected('');
    setRevealed(reduceMotion() ? Infinity : 0);
  }
  const blockers = blocking(results);
  const passed = results.filter(r => r.passed).length;
  const notes = results.filter(r => !r.passed && !r.critical).length;
  const groups = [...new Set(results.map(r => r.group))];
  const current = results.find(r => r.id === selected) ?? blockers[0] ?? results[0];
  const state = (r: TestResult) => results.indexOf(r) >= revealed ? 'pending' : r.passed ? 'pass' : r.critical ? 'fail' : 'info';
  return <section className="tests">
    <StageHead stage="test"/>
    <Tabs tabs={[{ id: 'cases' as TestTab, label: 'Test cases' }, { id: 'chat' as TestTab, label: 'Simulation chat' }]} value={tab} onChange={setTab} label="Test views"/>
    {tab === 'chat' ? <div className="tab-panel" role="tabpanel" aria-labelledby="tab-chat">
      <p className="muted">Talk to the draft configuration. Open “How this worked” on any reply to see the tool calls. Sample data only.</p>
      <Demo t={t} client={demoClientFor(client)} caps={w.config.capabilities} assistantName={w.config.assistantName} approval={w.config.approval} canvas memoryKey={'test-' + w.id}/>
    </div> : <div className="tab-panel" role="tabpanel" aria-labelledby="tab-cases">
      {stale && <p className="warning" role="status"><CircleAlert size={15}/> The configuration changed since the last run. Run the tests again before deploying.</p>}
      {!tests ? <div className="test-empty"><ShieldCheck size={28} aria-hidden="true"/><h3>Ready to test {w.config.assistantName || 'the assistant'}</h3>
          <p className="muted">Functional journeys, edge cases, integrations and permissions run against sandbox connections and sample data in this browser.</p></div>
        : <>
          <div className={'run-bar ' + (running ? 'run' : blockers.length ? 'bad' : 'ok')} role="status">
            <span className="run-icon" aria-hidden="true">{running ? <Loader2 size={18} className="spin"/> : blockers.length ? <CircleAlert size={18}/> : <Check size={18}/>}</span>
            {running ? <span>Running {results.length} checks…</span> : <span><strong>{blockers.length ? passed + ' of ' + results.length + ' passed' : 'All ' + results.length + ' checks passed'}</strong>{blockers.length ? blockers.length + ' must be fixed before deployment.' : 'Ready to deploy.'}{notes ? ' ' + notes + ' informational.' : ''}</span>}
            <span className="spacer"/>{ms !== undefined && !running && <small>Ran in {ms < 1 ? '<1' : Math.round(ms)} ms</small>}
          </div>
          <div className="suite">
            <ul className="suite-list" aria-label="Test cases">{groups.map(g => <li key={g}><small className="suite-group">{g}</small><ul>{results.filter(r => r.group === g).map(r => <li key={r.id}>
              <button type="button" className={'case ' + state(r)} aria-current={current?.id === r.id ? 'true' : undefined} onClick={() => setSelected(r.id)}>
                <span className="icon" aria-hidden="true">{state(r) === 'pending' ? <Loader2 size={14} className="spin"/> : r.passed ? <Check size={14}/> : r.critical ? <CircleAlert size={14}/> : <CircleDashed size={14}/>}</span>{r.name}</button></li>)}</ul></li>)}</ul>
            {current && state(current) !== 'pending' && <div className="case-detail" aria-live="polite">
              <div className="cd-head"><Status tone={current.passed ? 'ok' : current.critical ? 'bad' : 'idle'}>{current.passed ? 'Passed' : current.critical ? 'Failed · blocks deployment' : 'Not testable locally'}</Status><small>{current.group}</small></div>
              <h3>{current.name}</h3>
              <div className="ea"><div><small>Expected</small><p>{current.expected}</p></div><div className={current.passed ? 'ok' : 'bad'}><small>Actual</small><p>{current.actual}</p></div></div>
              {!current.passed && <p className="why">{current.why}</p>}
              {!current.passed && current.fix && (current.fix === 'Run tests again' ? <button className="btn-ghost sm" onClick={() => run()}>Run tests again</button>
                : <a className="btn-ghost sm" href={'#' + fixTab(current.fix)} onClick={e => { e.preventDefault(); go('build', '?focus=' + fixTab(current.fix)); }}><Wrench size={14}/> {current.fix} <ArrowRight size={13}/></a>)}
              {current.trace && <Disclosure title="Execution details"><TraceView trace={current.trace}/></Disclosure>}
            </div>}
          </div>
          {blockers.length > 0 && !running && <p className="sr-only">{blockers.map(b => b.fix).filter(Boolean).join('. ')}</p>}
        </>}
      <div className="actions">
        {tests && !blockers.length && !running ? <><button className="btn-primary lg" onClick={() => go('preview')}>Preview the solution <ArrowRight size={18}/></button><button className="btn-ghost" onClick={() => run()}>Run again</button></>
          : <button className="btn-primary lg" disabled={running} onClick={() => run()}>{tests ? 'Run tests again' : 'Run tests'}</button>}
      </div>
      <Disclosure title="Practice: what a failure looks like"><p className="muted">See how a failed check is reported and recovered. This simulates a slow response.</p><button className="btn-ghost sm" disabled={running} onClick={() => run('timeout')}>Simulate a timeout</button></Disclosure>
      {blockers.length > 0 && !running && <div className="fix-list">{blockers.filter(b => b.fix && b.fix !== 'Run tests again').map(b => <a key={b.id} className="btn-link sm" href={'#' + fixTab(b.fix)} onClick={e => { e.preventDefault(); go('build', '?focus=' + fixTab(b.fix)); }}>{b.fix} <ArrowRight size={13}/></a>)}</div>}
    </div>}
  </section>;
}

/* ---------------- Preview ---------------- */

function Preview({ w, t, client, change, go }: { w: Work; t: Template; client: Client; change: Change; go: Go }) {
  const [copied, setCopied] = useState('');
  const ready = deployable(w);
  const mark = () => { if (!previewed(w)) change(x => { x.previewed = fingerprint(x); }); };
  async function copy() {
    const url = shareLink(t, demoClientFor(client), w.config.capabilities, w.config.approval);
    try { await navigator.clipboard.writeText(url); setCopied('Demo link copied. It opens this simulation wherever the prototype runs.'); }
    catch { setCopied('Copy this link: ' + url); }
  }
  return <section className="preview-stage">
    <StageHead stage="preview"><span className="env-tag draft">Pre-deployment preview · draft · simulated</span></StageHead>
    <div className="preview-frame"><Demo t={t} client={demoClientFor(client)} caps={w.config.capabilities} assistantName={w.config.assistantName} approval={w.config.approval} variant="immersive" onInteract={mark}/></div>
    <div className="actions">
      {ready ? <button className="btn-primary lg" onClick={() => { mark(); go('deploy'); }}>Deploy solution <ArrowRight size={18}/></button>
        : <><p className="warning"><CircleAlert size={15}/> {currentTests(w) ? 'Some checks are failing.' : 'Run the tests for this configuration first.'}</p><button className="btn-primary lg" onClick={() => go('test')}>Open tests</button></>}
      <button className="btn-link sm" onClick={copy}><Link2 size={14}/> Share this demo with {client.name}</button>
    </div>
    {copied && <p className="copied" role="status">{copied}</p>}
  </section>;
}

/* ---------------- Deploy ---------------- */

const envInfo: Record<Env, { who: string; data: string }> = {
  development: { who: 'Only you', data: 'Sample data and sandbox connections' },
  staging: { who: 'You and the client’s reviewers', data: 'Sandbox connections, client-approved test accounts' },
  production: { who: 'The client’s customers or staff', data: 'Live connections, after the client approves access' },
};

function Deploy({ w, t, change, go, focus }: { w: Work; t: Template; change: Change; go: Go; focus?: string }) {
  const [env, setEnv] = useState<Env>(envs.includes(focus as Env) ? focus as Env : 'production');
  const [failAt, setFailAt] = useState(-1);
  const [active, setActive] = useState<number>();
  const fp = fingerprint(w);
  const latest = latestRelease(w, env);
  const release = latest?.fingerprint === fp ? latest : undefined;
  const live = liveRelease(w, env);
  const interrupted = release?.status === 'deploying' && active === undefined;
  const ref = useRef(w);
  ref.current = w;
  useEffect(() => {
    if (active === undefined) return;
    const current = ref.current.releases.find(r => r.version === active);
    if (!current || current.status !== 'deploying') { setActive(undefined); return; }
    const id = window.setTimeout(() => {
      const fail = failAt === current.step;
      if (fail) setFailAt(-1);
      change(x => advanceDeploy(x, current.version, fail));
    }, 850);
    return () => clearTimeout(id);
  }, [active, w.releases]);
  function start() {
    if (active !== undefined) return;
    let version: number | undefined;
    change(x => { version = beginDeploy(x, env)?.version; });
    if (version !== undefined) setActive(version);
  }
  const caps = enabledCapabilities(t, w.config.capabilities);
  const liveCaps = live ? new Set(enabledCapabilities(t, live.config.capabilities).map(c => c.id)) : undefined;
  const added = liveCaps ? caps.filter(c => !liveCaps.has(c.id)) : [];
  const removed = live ? enabledCapabilities(t, live.config.capabilities).filter(c => !caps.some(x => x.id === c.id)) : [];
  if (!deployable(w) && !(release && release.status !== 'superseded')) return <section><StageHead stage="deploy"/>
    <p className="warning" role="status"><CircleAlert size={15}/> {currentTests(w) ? 'Some checks are failing.' : 'Run the tests for this configuration first.'} Deployment stays locked until every blocking check passes.</p>
    <div className="actions"><button className="btn-primary" onClick={() => go('test')}>Open tests</button></div></section>;
  const busy = active !== undefined;
  const nextVersion = release?.version ?? Math.max(0, ...w.releases.map(x => x.version)) + 1;
  const progress = !release || release.status === 'superseded' ? 0 : release.status === 'live' ? deploySteps.length : release.step;
  const stepState = (i: number) => !release || release.status === 'superseded' ? 'wait' : release.status === 'live' || i < release.step ? 'done' : release.status === 'failed' && i === release.failedStep ? 'fail' : release.status === 'deploying' && i === release.step ? (busy ? 'run' : 'paused') : 'wait';
  return <section className="deploy">
    <StageHead stage="deploy"/>
    <div className="env-pick" aria-disabled={busy}>
      <Segmented label="Environment" value={env} onChange={v => { if (!busy) setEnv(v); }} options={envs.map(e => ({ value: e, label: envLabel[e] + (liveRelease(w, e) ? ' · v' + liveRelease(w, e)!.version : '') }))}/>
      <p className="env-line">{envInfo[env].who} · {envInfo[env].data}</p>
    </div>
    <div className={'pipeline' + (release?.status === 'live' ? ' is-live' : release?.status === 'failed' ? ' is-failed' : '')} aria-live="polite">
      <div className="pipe-track" aria-hidden="true"><i style={{ width: progress / deploySteps.length * 100 + '%' }}/></div>
      <ol>{deploySteps.map((s, i) => { const st = stepState(i); return <li key={s} className={st}>
        <span className="node" aria-hidden="true">{st === 'done' ? <Check size={16}/> : st === 'fail' ? <CircleAlert size={16}/> : st === 'run' ? <Loader2 size={16} className="spin"/> : i + 1}</span>
        <span className="label">{s}</span>{st === 'fail' && <small>Simulated failure. Nothing else is affected.</small>}</li>; })}</ol>
      {release?.status === 'live' && <div className="pipe-done"><span className="burst" aria-hidden="true"><Check size={26}/></span><strong>Version {release.version} is live on {envLabel[env]} in simulation</strong><small>Passed its health check.</small></div>}
    </div>
    <div className="actions center">
      {release?.status === 'live' ? <button className="btn-primary lg" onClick={() => go('verify', '?focus=' + env)}>Verify deployment <ArrowRight size={18}/></button>
        : release?.status === 'failed' ? <button className="btn-primary lg" onClick={start}><RotateCcw size={16}/> Retry from “{deploySteps[release.failedStep ?? 0]}”</button>
        : interrupted ? <><p className="warning"><CircleAlert size={15}/> Deployment was interrupted at “{deploySteps[release!.step]}”.</p><button className="btn-primary lg" onClick={start}>Resume deployment</button></>
        : busy ? <button className="btn-primary lg" disabled><Loader2 size={16} className="spin"/> Deploying to {envLabel[env]}…</button>
        : <button className="btn-primary lg" onClick={start}>Deploy to {envLabel[env]} <ArrowRight size={18}/></button>}
    </div>
    <div className="quiet-stack">
      <Disclosure title={'Release details · version ' + nextVersion}><dl className="facts">
        <div><dt>Surface</dt><dd>{t.surfaceLabel}</dd></div>
        <div><dt>Capabilities</dt><dd>{caps.map(c => c.name).join(', ')}</dd></div>
        <div><dt>Connections</dt><dd>{requiredIntegrations(t, w.config.capabilities).map(i => i.name + ' (sandbox)').join(', ') || 'None'}</dd></div>
        <div><dt>Currently running</dt><dd>{live ? 'Version ' + live.version + ' since ' + fmtDate(live.finishedAt ?? live.startedAt) : 'Nothing yet'}</dd></div>
        {live && <div><dt>Changes from v{live.version}</dt><dd>{added.length || removed.length ? [...added.map(c => '+ ' + c.name), ...removed.map(c => '− ' + c.name)].join(', ') : 'Settings only'}</dd></div>}
      </dl>
        <p className="fine">Deployments are simulated in this browser. They follow the real sequence and failure handling; nothing is published.{needsAppReview(t, w.config.capabilities) ? ' After a real deployment, the ChatGPT app is submitted for review before shoppers can find it.' : ''}</p></Disclosure>
      {w.releases.length > 0 && <Disclosure title={'Release history (' + w.releases.length + ')'}><ul className="plain">{[...w.releases].reverse().map(x => <li key={x.version}>v{x.version} · {envLabel[envOf(x)]} · {x.status === 'superseded' ? 'replaced' : x.status}{verified(x) ? ' · verified' : ''} · {fmtDate(x.finishedAt ?? x.startedAt)}</li>)}</ul></Disclosure>}
      {!busy && release?.status !== 'live' && <Disclosure title="Practice: what a failure looks like"><label className="mini-field"><span>Fail at step</span><select value={failAt} onChange={e => setFailAt(Number(e.target.value))}><option value={-1}>Don’t fail</option>{deploySteps.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></label><p className="muted">Retrying reuses the same version, so a failure never creates a duplicate deployment.</p></Disclosure>}
    </div>
  </section>;
}

/* ---------------- Verify ---------------- */

const verifyChecks = ['Health check', 'Matches the tested configuration', 'Customer journey on the deployed version', 'Connections', 'Escalation route'];

function Verify({ w, t, client, change, go, focus }: { w: Work; t: Template; client: Client; change: Change; go: Go; focus?: string }) {
  const wanted = envs.includes(focus as Env) ? focus as Env : undefined;
  const lives = envs.map(e => liveRelease(w, e)).filter((r): r is Release => Boolean(r));
  const [env, setEnv] = useState<Env | undefined>(wanted && liveRelease(w, wanted) ? wanted : lives.sort((a, b) => b.version - a.version)[0] && envOf(lives[0]));
  const release = env ? liveRelease(w, env) : undefined;
  if (!release) return <section><StageHead stage="verify"/><p className="lede">Nothing is deployed yet. Deploy a tested version, then confirm it here.</p><div className="actions"><button className="btn-primary" onClick={() => go('deploy')}>Go to deployment</button></div></section>;
  const v = release.verification;
  const ok = verified(release);
  const url = shareLink(t, demoClientFor(client), release.config.capabilities, release.config.approval);
  const run = () => change(x => { const r = x.releases.find(y => y.version === release.version); if (r) verifyRelease(x, t, r); });
  return <section className="verify">
    <StageHead stage="verify">{lives.length > 1 && <Segmented label="Deployed environment" value={env!} onChange={setEnv} options={lives.map(r => ({ value: envOf(r), label: envLabel[envOf(r)] }))}/>}</StageHead>
    <div className="verify-grid">
      <div className="deployed-frame">
        <div className="deployed-bar"><span className="live-dot" aria-hidden="true"/><strong>Deployed · {envLabel[envOf(release)]} · v{release.version}</strong><span className="spacer"/>
          <a className="btn-link sm" href={url} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Open app link</a></div>
        <Demo t={t} client={demoClientFor(client)} caps={release.config.capabilities} assistantName={release.config.assistantName} approval={release.config.approval} site={client.site}/>
        <p className="fine">Runs the deployed configuration, not your draft. The link is a prototype link; a real deployment has its own URL.</p>
      </div>
      <div className="checks">
        <h3>Verification</h3>
        <ul className="check-list">{(v?.results ?? verifyChecks.map(name => ({ name, passed: false, actual: '' }))).map(r => <li key={r.name} className={!v ? 'wait' : r.passed ? 'pass' : 'fail'}><span aria-hidden="true">{!v ? <CircleDashed size={14}/> : r.passed ? <Check size={14}/> : <CircleAlert size={14}/>}</span><div><strong>{r.name}</strong>{r.actual && <small>{r.actual}</small>}</div></li>)}</ul>
        {v && <p className={ok ? 'success' : 'warning'} role="status">{ok ? <><Check size={15}/> All checks passed · {new Date(v.at).toLocaleString()}</> : <><CircleAlert size={15}/> Some checks failed. Fix them in Build, then test and deploy again.</>}</p>}
        <div className="actions">
          {!v || !ok ? <button className="btn-primary lg" onClick={run}>{v ? 'Verify again' : 'Run verification'} <ShieldCheck size={18}/></button>
            : envOf(release) === 'production' ? <button className="btn-primary lg" onClick={() => go('maintain')}>Start monitoring <ArrowRight size={18}/></button>
            : <button className="btn-primary lg" onClick={() => go('deploy', '?focus=production')}>Promote to Production <ArrowRight size={18}/></button>}
        </div>
      </div>
    </div>
  </section>;
}

/* ---------------- Maintain ---------------- */

function Spark({ w }: { w: Work }) {
  const months = (w.usage ?? []).slice(-6);
  const max = Math.max(w.estimate.volume, ...months.map(m => m.units), 1);
  return <div className="spark" role="img" aria-label={'Usage by month against the estimate: ' + months.map(m => m.period + ' ' + num(m.units)).join(', ')}>
    <b style={{ bottom: w.estimate.volume / max * 100 + '%' }} aria-hidden="true"/>
    {months.map((m, i) => <i key={m.period} style={{ height: Math.max(4, m.units / max * 100) + '%', ['--i' as string]: i }} className={m.units > w.estimate.volume * 1.25 ? 'over' : ''}/>)}
  </div>;
}

function Maintain({ w, t, client, change, go, link, mode }: { w: Work; t: Template; client: Client; change: Change; go: Go; link: (p: string) => string; mode: string }) {
  const [flash, setFlash] = useFlash();
  const [checking, setChecking] = useState('');
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const live = liveRelease(w);
  if (!live) return <section><StageHead stage="maintain"/><p className="lede">Once the solution is live on Production, its health, usage and costs appear here.</p><div className="actions"><button className="btn-primary" onClick={() => go('deploy')}>Go to deployment</button></div></section>;
  const h = health(w);
  const period = w.usage?.at(-1);
  const projected = economics(t, live.config.capabilities, { ...w.estimate, model: live.model });
  const recorded = period ? economics(t, live.config.capabilities, { ...w.estimate, model: live.model }, period.units) : undefined;
  const open = (w.incidents ?? []).filter(i => !i.resolved);
  const ratio = period ? period.units / Math.max(1, w.estimate.volume) : 0;
  function healthCheck(id: string) {
    if (checking) return;
    setChecking(id);
    timer.current = window.setTimeout(() => { change(x => { const inc = x.incidents?.find(i => i.id === id); if (inc) { inc.resolved = new Date().toISOString(); log(x, 'Resolved incident: ' + inc.title + '.'); } }); setChecking(''); setFlash('Health check passed. Incident resolved.'); }, 900);
  }
  const actions = [
    !verified(live) && <p key="v" className="notice">Version {live.version} hasn’t been verified. <button className="btn-link sm" onClick={() => go('verify', '?focus=production')}>Verify it</button></p>,
    fingerprint(w) !== live.fingerprint && <p key="d" className="notice">Your draft differs from live version {live.version}. <button className="btn-link sm" onClick={() => go('test')}>Test and deploy the changes</button></p>,
    h.state === 'usage' && recorded && <p key="u" className="notice">Usage is {ratio.toFixed(1)}× the estimate. At this volume your monthly profit is {usdc(recorded.monthlyProfit)} ({pct(recorded.monthlyMargin)}). <a className="btn-link sm" href={link('solutions/' + w.id + '/earnings')}>Review pricing</a></p>,
  ].filter(Boolean);
  return <section className="maintain">
    <div className={'health health-' + h.state}><Status tone={h.state === 'ok' ? 'ok' : 'warn'}>{h.label}</Status><h2>{h.state === 'ok' ? client.name + '’s ' + surfaceNoun(t) + ' is running' : nextStep(w)}</h2>
      <p className="muted">Production v{live.version} since {fmtDate(live.finishedAt ?? live.startedAt)} · simulated deployment</p></div>
    <Flash message={flash}/>
    {open.map(i => <div key={i.id} className="incident" role="alert"><strong><CircleAlert size={16}/> {i.title}</strong><p>{i.detail}</p>
      <ol className="steps"><li className={i.reconnected ? 'done' : ''}>Reconnect {t.integrations.find(x => x.id === i.integration)?.name ?? 'the connection'} {i.reconnected ? <Check size={14}/> : <button className="btn-ghost sm" onClick={() => change(x => { const inc = x.incidents?.find(y => y.id === i.id); if (inc && !inc.reconnected) { inc.reconnected = true; log(x, 'Reconnected ' + (i.integration ?? 'connection') + ' (simulated).'); } })}>Reconnect (simulated)</button>}</li>
        <li>Run a health check {i.reconnected && <button className="btn-primary sm" disabled={checking === i.id} onClick={() => healthCheck(i.id)}>{checking === i.id ? 'Checking…' : 'Run health check'}</button>}</li></ol></div>)}
    {actions}
    <div className="ops-grid four">
      <div><small>Usage this period</small><strong>{period ? num(period.units) : '—'}</strong><span>{period ? `${t.usage.unit} · ${Math.round(ratio * 100)}% of estimate` : 'No usage recorded'}</span>
        {period && <Spark w={w}/>}</div>
      <div><small>Availability</small><strong>{period ? period.availability.toFixed(2) + '%' : '—'}</strong><span>{period ? 'Target 99.9%' : 'Health check passing'}</span></div>
      <div><small>Errors</small><strong>{period ? num(period.errors) : '—'}</strong><span>{period ? (period.units ? (period.errors / period.units * 100).toFixed(2) + '% of ' + t.usage.unit : '') : 'No traffic yet'}</span></div>
      <div><small>Operating cost</small><strong>{usdc(recorded?.monthlyCost ?? projected.monthlyCost)}</strong><span>{recorded ? 'at recorded usage' : 'projected per month'}</span></div>
    </div>
    <p className="fine">{period ? (w.usageIsSample ? 'Usage figures are fictional sample data.' : 'Usage recorded in this browser.') : 'Simulated deployments receive no real traffic.'} <a className="btn-link sm" href={link('billing')}>Open billing</a></p>
    <Disclosure title="Activity log"><ul className="log">{[...(w.log ?? [])].reverse().map((l, i) => <li key={i}><time>{new Date(l.at).toLocaleString()}</time>{l.text}</li>)}</ul></Disclosure>
    <Disclosure title="Maintenance routine"><ul className="plain">{t.maintenance.map(m => <li key={m}>{m}</li>)}</ul></Disclosure>
    <Disclosure title="Practice: incidents and traffic"><p className="muted">Rehearse what happens when something goes wrong. Everything here is simulated.</p>
      <div className="actions"><button className="btn-ghost sm" disabled={open.length > 0} onClick={() => { change(x => simulateIncident(x, t)); }}>Simulate an incident</button>
        {mode !== 'demo' && <button className="btn-ghost sm" onClick={() => change(x => simulateTraffic(x))}>Simulate a week of traffic</button>}</div></Disclosure>
  </section>;
}
