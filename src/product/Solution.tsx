import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, CircleAlert, CircleDashed, Copy, ExternalLink, Loader2, Plug, RotateCcw, Trash2 } from 'lucide-react';
import { enabledCapabilities, requiredIntegrations, type Template } from './catalogue';
import { Demo, shareLink } from './Demo';
import { BuilderChoice, Earnings } from './Earnings';
import { surfaceNoun } from './Onboarding';
import {
  advanceDeploy, beginDeploy, blocking, builderFor, currentTests, demoClientFor, deploySteps, deployable, fingerprint, health, latestRelease, liveRelease, log,
  nextStep, recordTests, simulateTraffic, stageLabel, stages, type Client, type Connection, type Stage, type Work, type Workspace,
} from './model';
import { assistance, economics, num, pct, usd, usdc } from './pricing';
import { Dialog, Disclosure, Flash, Status, Toggle, useFlash } from './ui';

type Change = (fn: (w: Work) => void) => void;
type Props = { w: Work; t: Template; client: Client; state: Workspace; stage: Stage; link: (p: string) => string; change: Change; remove: () => void; welcome?: boolean; mode: string };

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function Solution({ w, t, client, state, stage, link, change, remove, welcome, mode }: Props) {
  const go = (s: Stage) => { change(x => { x.stage = s; }); location.hash = link('solutions/' + w.id + '/' + s); };
  const live = liveRelease(w);
  const h = health(w);
  const tests = currentTests(w);
  const done: Record<Stage, boolean> = {
    explore: stages.indexOf(w.stage) > 0 || Boolean(live), earnings: stages.indexOf(w.stage) > 1 || Boolean(live),
    build: Boolean(w.tests) || Boolean(live), test: deployable(w) || Boolean(live), deploy: Boolean(live), maintain: false,
  };
  const r = economics(t, w.config.capabilities, w.estimate);
  const rail = stage !== 'explore' && stage !== 'maintain';
  return <div className="solution" style={{ ['--hue' as string]: t.hue }}>
    <header className="sol-head">
      <a className="eyebrow" href={link('clients/' + client.id)}>{client.name}</a>
      <div className="sol-title"><h1>{t.name}</h1>
        <div className="pills">{live ? <Status tone={h.state === 'ok' ? 'ok' : 'warn'}>Live v{live.version} · {h.label}</Status> : <Status tone="idle">Not deployed</Status>}
          {live && fingerprint(w) !== live.fingerprint && <Status tone="info">Draft changes</Status>}</div></div>
    </header>
    <nav className="lifecycle" aria-label="Solution lifecycle"><ol>{stages.map((s, i) => <li key={s}>
      <a href={link('solutions/' + w.id + '/' + s)} aria-current={s === stage ? 'step' : undefined} className={done[s] ? 'done' : ''} onClick={() => change(x => { x.stage = s; })}>
        <span className="n" aria-hidden="true">{done[s] ? <Check size={12}/> : i + 1}</span>{stageLabel[s]}</a></li>)}</ol></nav>
    {welcome && <p className="welcome-banner" role="status"><Check size={16}/> Saved to your workspace. Share the demo with {client.name}; when they agree, start building.</p>}
    <div className={'sol-body' + (rail ? ' with-rail' : '')}>
      <div className="sol-main">
        {stage === 'explore' && <Explore w={w} t={t} client={client} go={go} remove={remove} r={r}/>}
        {stage === 'earnings' && <section><h2>Earnings</h2><p className="lede">Includes {enabledCapabilities(t, w.config.capabilities).map(c => c.name.toLowerCase()).join(', ')}. Change capabilities in Build and these numbers follow.</p>
          <Earnings t={t} caps={w.config.capabilities} estimate={w.estimate} change={e => change(x => { x.estimate = e; })} clientName={client.name} recommended={state.agency.developers ? builderFor(state.agency) : undefined} full/>
          <div className="actions">{live ? <button className="btn-primary lg" onClick={() => go('maintain')}>Back to operations <ArrowRight size={18}/></button> : <button className="btn-primary lg" onClick={() => go('build')}>{client.name} said yes: start building <ArrowRight size={18}/></button>}</div></section>}
        {stage === 'build' && <Build w={w} t={t} client={client} change={change} go={go} recommended={state.agency.developers ? builderFor(state.agency) : undefined}/>}
        {stage === 'test' && <Test w={w} t={t} change={change} go={go}/>}
        {stage === 'deploy' && <Deploy w={w} t={t} change={change} go={go}/>}
        {stage === 'maintain' && <Maintain w={w} t={t} client={client} change={change} go={go} link={link} mode={mode}/>}
      </div>
      {rail && <aside className="rail">
        <div className="rail-card"><h3>Your numbers</h3><dl className="rail-numbers">
          <div><dt>Setup profit</dt><dd className={r.setupProfit < 0 ? 'neg' : ''}>{usd(r.setupProfit)}</dd></div>
          <div><dt>Monthly profit</dt><dd className={r.monthlyProfit < 0 ? 'neg' : ''}>{usdc(r.monthlyProfit)} <small>{pct(r.monthlyMargin)}</small></dd></div>
          <div><dt>Year one</dt><dd>{usd(r.yearOne)}</dd></div></dl>
          {stage !== 'earnings' && <a className="btn-link sm" href={link('solutions/' + w.id + '/earnings')}>Adjust pricing</a>}</div>
        <div className="rail-card preview-card"><h3>Live preview <small>your draft</small></h3>
          <Demo t={t} client={demoClientFor(client)} caps={w.config.capabilities} assistantName={w.config.assistantName} approval={w.config.approval} variant="compact"/></div>
      </aside>}
    </div>
  </div>;
}

function Explore({ w, t, client, go, remove, r }: { w: Work; t: Template; client: Client; go: (s: Stage) => void; remove: () => void; r: ReturnType<typeof economics> }) {
  const [confirm, setConfirm] = useState(false);
  const [flash, setFlash] = useFlash();
  const points = [
    `${client.name}: ${t.problem.charAt(0).toLowerCase() + t.problem.slice(1)}`,
    `With a ${surfaceNoun(t)}, ${t.outcome.charAt(0).toLowerCase() + t.outcome.slice(1)}`,
    `On conservative assumptions that’s worth about ${usd(r.clientValue)} a month (${t.value.sentence({ ...Object.fromEntries(t.value.inputs.map(i => [i.key, i.value])), ...w.estimate.value })}), for ${usd(r.setupPrice)} to set up and ${usd(r.monthlyPrice)} a month.`,
  ];
  return <section>
    <div className="explore-head"><div><h2>Show {client.name} what they’d get</h2><p className="lede">Try it yourself, then share the demo. It shows no prices or agency costs.</p></div>
      <div className="actions">{liveRelease(w) ? <button className="btn-primary" onClick={() => go('maintain')}>Open operations <ArrowRight size={16}/></button>
        : <><button className="btn-ghost" onClick={() => go('earnings')}>See what you could earn</button><button className="btn-primary" onClick={() => go('build')}>Client said yes: start building <ArrowRight size={16}/></button></>}</div></div>
    <Demo t={t} client={demoClientFor(client)} caps={w.config.capabilities} assistantName={w.config.assistantName} approval={w.config.approval} site={client.site} share=""/>
    <div className="pitch">
      <h3>How to pitch it</h3>
      <ol>{points.map(p => <li key={p}>{p}</li>)}</ol>
      <button className="btn-ghost sm" onClick={async () => { try { await navigator.clipboard.writeText(points.join('\n')); setFlash('Talking points copied.'); } catch { setFlash('Select the text to copy it.'); } }}><Copy size={14}/> Copy talking points</button>
      <Flash message={flash}/>
    </div>
    {!liveRelease(w) && <div className="quiet-actions"><button className="btn-link sm danger" onClick={() => setConfirm(true)}><Trash2 size={14}/> Not pursuing this</button></div>}
    <Dialog open={confirm} onClose={() => setConfirm(false)} title={'Remove this opportunity?'}>
      <p className="muted">{client.name} stays in your clients, and you can start this solution again later. The configuration and estimate for it will be removed.</p>
      <div className="actions"><button className="btn-danger" onClick={remove}>Remove opportunity</button><button className="btn-ghost" autoFocus onClick={() => setConfirm(false)}>Keep it</button></div>
    </Dialog>
  </section>;
}

function Build({ w, t, client, change, go, recommended }: { w: Work; t: Template; client: Client; change: Change; go: (s: Stage) => void; recommended?: ReturnType<typeof builderFor> }) {
  const [flash, setFlash] = useFlash();
  const [connecting, setConnecting] = useState('');
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const c = w.config;
  const before = economics(t, c.capabilities, w.estimate);
  const toggleCap = (id: string, on: boolean) => {
    const cap = t.capabilities.find(x => x.id === id)!;
    const caps = on ? [...c.capabilities, id] : c.capabilities.filter(x => x !== id);
    const after = economics(t, caps, w.estimate);
    change(x => { x.config.capabilities = caps; });
    const integration = cap.needs && t.integrations.find(i => i.id === cap.needs);
    setFlash(`${on ? 'Added' : 'Removed'} ${cap.name}: setup cost ${after.oneTimeCost >= before.oneTimeCost ? '+' : '−'}${usd(Math.abs(after.oneTimeCost - before.oneTimeCost))}, ${on ? '+1 test' : '−1 test'}${on && integration && (c.connections[integration.id] ?? 'none') !== 'sandbox' ? ', needs ' + integration.name : ''}.`);
  };
  const connect = (id: string, state: Connection) => {
    if (state !== 'sandbox') { change(x => { x.config.connections[id] = state; }); return; }
    setConnecting(id);
    timer.current = window.setTimeout(() => {
      change(x => { x.config.connections[id] = 'sandbox'; log(x, 'Connected ' + (t.integrations.find(i => i.id === id)?.name ?? id) + ' in the sandbox (simulated).'); });
      setConnecting('');
      setFlash('Sandbox connected (simulated).');
    }, 900);
  };
  const needed = requiredIntegrations(t, c.capabilities);
  const optional = t.capabilities.filter(x => !x.core);
  return <section className="build">
    <h2>Build</h2>
    <p className="lede">Configure the template for {client.name}. Your changes save as a draft and the preview on the right updates as you go.</p>
    <Flash message={flash}/>
    <div className="block" id="capabilities"><h3>What it does</h3>
      {t.capabilities.filter(x => x.core).map(cap => <Toggle key={cap.id} checked label={cap.name} detail={cap.detail} onChange={() => {}} locked="Always included"/>)}
      {optional.map(cap => <Toggle key={cap.id} checked={c.capabilities.includes(cap.id)} label={cap.name} detail={<>{cap.detail} <span className="cost">+{cap.hours} h build</span></>} onChange={on => toggleCap(cap.id, on)}/>)}
    </div>
    <div className="block" id="details"><h3>Assistant details</h3>
      <label className="mini-field"><span>Assistant name</span><input value={c.assistantName} maxLength={60} onChange={e => change(x => { x.config.assistantName = e.target.value; })}/></label>
      <label className="mini-field" id="contact"><span>Escalation email <small>Who hears about errors and handoffs</small></span><input type="email" value={c.contact} placeholder={'ops@' + (client.website.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'client.com')} onChange={e => change(x => { x.config.contact = e.target.value; })}/></label>
      {enabledCapabilities(t, c.capabilities).some(x => x.consequential) && <Toggle checked={c.approval} label="Ask a person to confirm before consequential actions" detail={c.approval ? 'Bookings, sends, record changes and executed actions wait for confirmation.' : 'Actions run without confirmation. Tests will block deployment.'} onChange={v => change(x => { x.config.approval = v; })}/>}
    </div>
    <div className="block" id="connections"><h3>Connections</h3>
      {!needed.length && <p className="muted">This configuration needs no external connections.</p>}
      {needed.map(i => { const state = c.connections[i.id] ?? 'none'; return <div key={i.id} className="connection">
        <Plug size={18} aria-hidden="true"/>
        <div className="connection-text"><strong>{i.name}</strong><small>{i.examples} · Needs: {i.scope.toLowerCase()}</small><small className="fine">The connector is built during implementation using the provider’s documented API.</small></div>
        <div className="connection-state">
          {connecting === i.id ? <span className="muted"><Loader2 size={14} className="spin"/> Connecting…</span>
            : state === 'sandbox' ? <><Status tone="ok">Sandbox connected</Status><button className="btn-link sm" onClick={() => connect(i.id, 'none')}>Disconnect</button></>
            : state === 'unavailable' ? <><Status tone="bad">Not available for this client</Status><button className="btn-link sm" onClick={() => connect(i.id, 'none')}>Undo</button></>
            : <><button className="btn-ghost sm" onClick={() => connect(i.id, 'sandbox')}>Connect sandbox</button><button className="btn-link sm" onClick={() => connect(i.id, 'unavailable')}>They don’t use one</button></>}
        </div></div>; })}
      <div id="approval"><Toggle checked={c.dataAccess} label={client.name + ' approved this access'} detail={needed.length ? 'Ask them to approve: ' + needed.map(i => i.scope.toLowerCase()).join('; ') + '.' : 'Record that the client approved the solution’s data use.'} onChange={v => change(x => { x.config.dataAccess = v; log(x, v ? 'Recorded client approval for data access.' : 'Removed client approval for data access.'); })}/></div>
    </div>
    <div className="block" id="assistance"><h3>Who builds it</h3>
      <BuilderChoice t={t} caps={c.capabilities} estimate={w.estimate} change={e => { change(x => { x.estimate = e; }); setFlash(assistance[e.builder].name + ' selected. Earnings updated.'); }} recommended={recommended}/>
      <Disclosure title="What each option includes">{(Object.keys(assistance) as (keyof typeof assistance)[]).map(k => <div key={k} className="assist"><strong>{assistance[k].name}</strong><p>{assistance[k].detail}</p><small>You get: {assistance[k].deliverables.join(' · ')}. Needs: {assistance[k].prerequisite}.</small></div>)}<p className="fine">Assistance prices are illustrative. Selecting one updates your estimate; it doesn’t book or charge anything.</p></Disclosure>
    </div>
    <Disclosure title="Build guide"><ol className="plain">{t.build.map(s => <li key={s}>{s}</li>)}</ol><p className="muted">{t.howItRuns}</p><p><strong>Prerequisites:</strong> {t.prerequisites.join('; ')}.</p></Disclosure>
    <div className="actions"><button className="btn-primary lg" onClick={() => go('test')}>Run tests <ArrowRight size={18}/></button></div>
  </section>;
}

function Test({ w, t, change, go }: { w: Work; t: Template; change: Change; go: (s: Stage) => void }) {
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState(99);
  const tests = currentTests(w);
  const stale = w.tests && !tests;
  const results = tests?.results ?? [];
  useEffect(() => {
    if (!running) return;
    if (shown >= results.length) { setRunning(false); return; }
    const id = window.setTimeout(() => setShown(s => s + 1), 140);
    return () => clearTimeout(id);
  }, [running, shown, results.length]);
  function run(inject?: 'timeout') {
    if (running) return;
    change(x => recordTests(x, t, inject));
    setShown(0); setRunning(true);
  }
  const blockers = blocking(results);
  const passed = results.filter(r => r.passed).length;
  const groups = [...new Set(results.map(r => r.group))];
  const fixTarget = (fix?: string) => fix?.startsWith('Connect') || fix?.startsWith('Record') || fix?.startsWith('Remove') ? 'connections' : fix?.startsWith('Add an escalation') ? 'details' : fix?.startsWith('Turn approval') ? 'details' : 'capabilities';
  return <section className="tests">
    <h2>Test</h2>
    <p className="lede">Checks run against sandbox connections and sample data in this browser. They don’t touch the client’s real systems.</p>
    {stale && <p className="warning" role="status"><CircleAlert size={15}/> The configuration changed since the last run. Run the tests again before deploying.</p>}
    {!tests && <div className="block"><h3>{runTestsCount(w, t)} checks will run</h3><ul className="plain">{[...new Set(previewGroups(w, t))].map(g => <li key={g}>{g}</li>)}</ul></div>}
    {tests && !running && <p className={'test-summary ' + (blockers.length ? 'bad' : 'ok')} role="status">{blockers.length ? <CircleAlert size={18}/> : <Check size={18}/>}{passed} of {results.length} checks passed. {blockers.length ? blockers.length + ' must be fixed before deployment.' : 'Ready to deploy.'}</p>}
    {tests && groups.map(g => <div key={g} className="test-group"><h3>{g}</h3><ul>{results.filter(r => r.group === g).map(r => {
      const visible = results.indexOf(r) < shown;
      return <li key={r.id} className={!visible ? 'pending' : r.passed ? 'pass' : r.critical ? 'fail' : 'info'}>
        <span className="icon" aria-hidden="true">{!visible ? <Loader2 size={15} className="spin"/> : r.passed ? <Check size={15}/> : r.critical ? <CircleAlert size={15}/> : <CircleDashed size={15}/>}</span>
        <div><strong>{r.name}</strong>{visible && <>
          <small>{r.passed ? r.actual : <>Expected: {r.expected}<br/>Got: {r.actual}</>}</small>
          {!r.passed && <small className="why">{r.why}</small>}
          {!r.passed && r.fix && (r.fix === 'Run tests again' ? <button className="btn-link sm" onClick={() => run()}>Run tests again</button>
            : <a className="btn-link sm" href={'#' + fixTarget(r.fix)} onClick={e => { e.preventDefault(); go('build'); setTimeout(() => document.getElementById(fixTarget(r.fix))?.scrollIntoView({ block: 'center' }), 50); }}>{r.fix} <ArrowRight size={13}/></a>)}
        </>}</div></li>; })}</ul></div>)}
    <div className="actions">
      {tests && !blockers.length && !running ? <><button className="btn-primary lg" onClick={() => go('deploy')}>Review deployment <ArrowRight size={18}/></button><button className="btn-ghost" onClick={() => run()}>Run again</button></>
        : <button className="btn-primary lg" disabled={running} onClick={() => run()}>{running ? 'Running…' : tests ? 'Run tests again' : 'Run tests'}</button>}
    </div>
    <Disclosure title="Practice: what a failure looks like"><p className="muted">See how a failed check is reported and recovered. This simulates a slow response.</p><button className="btn-ghost sm" disabled={running} onClick={() => run('timeout')}>Simulate a timeout</button></Disclosure>
  </section>;
}

const previewGroups = (w: Work, t: Template) => {
  const caps = enabledCapabilities(t, w.config.capabilities);
  return [`User journeys: ${caps.length}`, `Integrations: ${requiredIntegrations(t, w.config.capabilities).length}`, 'Permissions and data access', 'Failure handling', ...(caps.some(c => c.consequential) ? ['Human approval'] : [])];
};
const runTestsCount = (w: Work, t: Template) => enabledCapabilities(t, w.config.capabilities).length + requiredIntegrations(t, w.config.capabilities).length + 2 + (enabledCapabilities(t, w.config.capabilities).some(c => c.consequential) ? 1 : 0);

function Deploy({ w, t, change, go }: { w: Work; t: Template; change: Change; go: (s: Stage) => void }) {
  const [failAt, setFailAt] = useState(-1);
  const [active, setActive] = useState(false);
  const latest = latestRelease(w);
  const live = liveRelease(w);
  const fp = fingerprint(w);
  const release = latest?.fingerprint === fp ? latest : undefined;
  const interrupted = release?.status === 'deploying' && !active;
  const ref = useRef(w);
  ref.current = w;
  useEffect(() => {
    if (!active) return;
    const current = latestRelease(ref.current);
    if (!current || current.status !== 'deploying') { setActive(false); return; }
    const id = window.setTimeout(() => {
      const fail = failAt === current.step;
      if (fail) setFailAt(-1);
      change(x => advanceDeploy(x, current.version, fail));
    }, 850);
    return () => clearTimeout(id);
  }, [active, w.releases]);
  function start() {
    if (active) return;
    let started = false;
    change(x => { started = Boolean(beginDeploy(x)); });
    if (started) setActive(true);
  }
  const r = economics(t, w.config.capabilities, w.estimate);
  const caps = enabledCapabilities(t, w.config.capabilities);
  const liveCaps = live ? new Set(enabledCapabilities(t, live.config.capabilities).map(c => c.id)) : undefined;
  const added = liveCaps ? caps.filter(c => !liveCaps.has(c.id)) : [];
  const removed = live ? enabledCapabilities(t, live.config.capabilities).filter(c => !caps.some(x => x.id === c.id)) : [];
  if (!deployable(w) && !(release && release.status !== 'superseded')) return <section><h2>Deploy</h2>
    <p className="warning" role="status"><CircleAlert size={15}/> {currentTests(w) ? 'Some checks are failing.' : 'Run the tests for this configuration first.'} Deployment stays locked until every blocking check passes.</p>
    <div className="actions"><button className="btn-primary" onClick={() => go('test')}>Open tests</button></div></section>;
  return <section className="deploy">
    <h2>Deploy</h2>
    <p className="lede">This deployment is simulated in your browser. It shows the real sequence and failure handling; nothing is published.</p>
    <div className="block"><h3>What will ship{release ? ' · version ' + release.version : live ? ' · version ' + (Math.max(...w.releases.map(x => x.version)) + 1) : ' · version 1'}</h3>
      <dl className="facts">
        <div><dt>Surface</dt><dd>{t.surfaceLabel}</dd></div>
        <div><dt>Assistant</dt><dd>{w.config.assistantName}</dd></div>
        <div><dt>Capabilities</dt><dd>{caps.map(c => c.name).join(', ')}</dd></div>
        <div><dt>Connections</dt><dd>{requiredIntegrations(t, w.config.capabilities).map(i => i.name + ' (sandbox)').join(', ') || 'None'}</dd></div>
        <div><dt>Operating cost</dt><dd>{usdc(r.monthlyCost)}/month projected</dd></div>
        {live && <div><dt>Changes from v{live.version}</dt><dd>{added.length || removed.length ? [...added.map(c => '+ ' + c.name), ...removed.map(c => '− ' + c.name)].join(', ') : 'Settings only'}</dd></div>}
      </dl></div>
    {release && (release.status === 'deploying' || release.status === 'failed' || release.status === 'live') && <ol className="deploy-steps" aria-live="polite">{deploySteps.map((s, i) => {
      const state = release.status === 'live' || i < release.step ? 'done' : release.status === 'failed' && i === release.failedStep ? 'fail' : release.status === 'deploying' && i === release.step ? (active ? 'run' : 'paused') : 'wait';
      return <li key={s} className={state}><span aria-hidden="true">{state === 'done' ? <Check size={14}/> : state === 'fail' ? <CircleAlert size={14}/> : state === 'run' ? <Loader2 size={14} className="spin"/> : <CircleDashed size={14}/>}</span>{s}
        {state === 'fail' && <small>Simulated failure. Your configuration and earlier versions are unaffected. Retry resumes from this step.</small>}</li>; })}</ol>}
    <div className="actions">
      {release?.status === 'live' ? <><p className="success"><Check size={16}/> Version {release.version} is live in simulation and passed its health check.</p><button className="btn-primary lg" onClick={() => go('maintain')}>Open operations <ArrowRight size={18}/></button></>
        : release?.status === 'failed' ? <button className="btn-primary lg" onClick={start}><RotateCcw size={16}/> Retry from “{deploySteps[release.failedStep ?? 0]}”</button>
        : interrupted ? <><p className="warning"><CircleAlert size={15}/> Deployment was interrupted at “{deploySteps[release!.step]}”.</p><button className="btn-primary lg" onClick={start}>Resume deployment</button></>
        : active ? <button className="btn-primary lg" disabled><Loader2 size={16} className="spin"/> Deploying…</button>
        : <button className="btn-primary lg" onClick={start}>Deploy solution <ArrowRight size={18}/></button>}
    </div>
    {!active && release?.status !== 'live' && <Disclosure title="Practice: what a failure looks like"><label className="mini-field"><span>Fail at step</span><select value={failAt} onChange={e => setFailAt(Number(e.target.value))}><option value={-1}>Don’t fail</option>{deploySteps.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></label><p className="muted">Retrying reuses the same version, so a failure never creates a duplicate deployment.</p></Disclosure>}
    {w.releases.length > 0 && <Disclosure title={'Release history (' + w.releases.length + ')'}><ul className="plain">{[...w.releases].reverse().map(x => <li key={x.version}>v{x.version} · {x.status === 'superseded' ? 'replaced' : x.status} · {fmtDate(x.finishedAt ?? x.startedAt)}</li>)}</ul></Disclosure>}
  </section>;
}

function Maintain({ w, t, client, change, go, link, mode }: { w: Work; t: Template; client: Client; change: Change; go: (s: Stage) => void; link: (p: string) => string; mode: string }) {
  const [flash, setFlash] = useFlash();
  const [checking, setChecking] = useState('');
  const live = liveRelease(w);
  if (!live) return <section><h2>Maintain</h2><p className="lede">Once the solution is deployed, its health, usage and costs appear here.</p><div className="actions"><button className="btn-primary" onClick={() => go('deploy')}>Go to deployment</button></div></section>;
  const h = health(w);
  const period = w.usage?.at(-1);
  const projected = economics(t, live.config.capabilities, { ...w.estimate, model: live.model });
  const recorded = period ? economics(t, live.config.capabilities, { ...w.estimate, model: live.model }, period.units) : undefined;
  const open = (w.incidents ?? []).filter(i => !i.resolved);
  const ratio = period ? period.units / Math.max(1, w.estimate.volume) : 0;
  function healthCheck(id: string) {
    setChecking(id);
    window.setTimeout(() => { change(x => { const inc = x.incidents?.find(i => i.id === id); if (inc) { inc.resolved = new Date().toISOString(); log(x, 'Resolved incident: ' + inc.title + '.'); } }); setChecking(''); setFlash('Health check passed. Incident resolved.'); }, 900);
  }
  return <section className="maintain">
    <div className={'health health-' + h.state}><Status tone={h.state === 'ok' ? 'ok' : 'warn'}>{h.label}</Status><h2>{h.state === 'ok' ? client.name + '’s ' + surfaceNoun(t) + ' is running' : nextStep(w)}</h2>
      <p className="muted">Live version {live.version} since {fmtDate(live.finishedAt ?? live.startedAt)} · simulated deployment</p></div>
    <Flash message={flash}/>
    {fingerprint(w) !== live.fingerprint && <p className="notice">Your draft differs from live version {live.version}. <button className="btn-link sm" onClick={() => go('test')}>Test and deploy the changes</button></p>}
    {open.map(i => <div key={i.id} className="incident" role="alert"><strong><CircleAlert size={16}/> {i.title}</strong><p>{i.detail}</p>
      <ol className="steps"><li className={i.reconnected ? 'done' : ''}>Reconnect {t.integrations.find(x => x.id === i.integration)?.name ?? 'the connection'} {i.reconnected ? <Check size={14}/> : <button className="btn-ghost sm" onClick={() => change(x => { const inc = x.incidents?.find(y => y.id === i.id); if (inc) { inc.reconnected = true; log(x, 'Reconnected ' + (i.integration ?? 'connection') + ' (simulated).'); } })}>Reconnect (simulated)</button>}</li>
        <li>Run a health check {i.reconnected && <button className="btn-primary sm" disabled={checking === i.id} onClick={() => healthCheck(i.id)}>{checking === i.id ? 'Checking…' : 'Run health check'}</button>}</li></ol>
      <small className="fine">Sample incident in the demo workspace.</small></div>)}
    <div className="ops-grid">
      <div><small>This period</small><strong>{period ? num(period.units) : '—'}</strong><span>{period ? `${t.usage.unit} · ${Math.round(ratio * 100)}% of estimate` : 'No usage recorded'}</span>
        {period && <div className="meter" role="img" aria-label={`Usage is ${Math.round(ratio * 100)}% of the estimate`}><i style={{ width: Math.min(100, ratio / 2 * 100) + '%' }} className={ratio > 1.25 ? 'over' : ''}/><b style={{ left: '50%' }}/></div>}</div>
      <div><small>Availability</small><strong>{period ? period.availability.toFixed(2) + '%' : '—'}</strong><span>{period ? num(period.errors) + ' errors' : 'Health check passing'}</span></div>
      <div><small>Operating cost</small><strong>{usdc(recorded?.monthlyCost ?? projected.monthlyCost)}</strong><span>{recorded ? 'at recorded usage · ' + usdc(projected.monthlyCost) + ' projected' : 'projected per month'}</span></div>
    </div>
    <p className="fine">{period ? (w.usageIsSample ? 'Usage figures are fictional sample data.' : 'Usage recorded in this browser.') : 'Simulated deployments receive no real traffic.'} <a className="btn-link sm" href={link('billing')}>Open billing</a></p>
    {h.state === 'usage' && <p className="notice">Usage is {ratio.toFixed(1)}× the estimate. At this volume your monthly profit is {usdc(recorded!.monthlyProfit)} ({pct(recorded!.monthlyMargin)}). <a className="btn-link sm" href={link('solutions/' + w.id + '/earnings')}>Review pricing</a></p>}
    <h3 className="section-title">Live version</h3>
    <Demo t={t} client={demoClientFor(client)} caps={live.config.capabilities} assistantName={live.config.assistantName} approval={live.config.approval} site={client.site} share=""/>
    <p className="fine"><a className="btn-link sm" href={shareLink(t, demoClientFor(client), live.config.capabilities, live.config.approval)} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Open the live preview link</a> Simulated: a production deployment would have its own URL.</p>
    <Disclosure title="Maintenance routine"><ul className="plain">{t.maintenance.map(m => <li key={m}>{m}</li>)}</ul></Disclosure>
    <Disclosure title="Activity log"><ul className="log">{[...(w.log ?? [])].reverse().map((l, i) => <li key={i}><time>{new Date(l.at).toLocaleString()}</time>{l.text}</li>)}</ul></Disclosure>
    {mode !== 'demo' && <Disclosure title="Practice: generate sample traffic"><p className="muted">Adds a week of fictional usage so you can see how monitoring and billing respond.</p><button className="btn-ghost sm" onClick={() => change(x => simulateTraffic(x))}>Simulate a week of traffic</button></Disclosure>}
  </section>;
}
