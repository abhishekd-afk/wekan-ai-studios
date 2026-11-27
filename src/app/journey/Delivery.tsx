import { useEffect, useState, type ReactNode } from 'react';
import { Activity, ArrowRight, BookOpen, Check, ChevronDown, CircleDashed, Code2, Hammer, KeyRound, Layers, Loader2, MessagesSquare, Plus, RotateCcw, TrendingUp, X } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go, href } from '../../lib/router';
import { freshDiscovery, journeyLink, markStep, projectOf, setJourney, startOpportunity } from '../../lib/journey';
import { completeBuild, completeSetup, confirmResources, logActivity, deployBlocker, deployDuration, finishDeploy, goLive, healthCheck, patchProject, reportIssue, resolveIssue, runTests, setTasksDone, setupMissing, startDeploy, tasksOf, verifyRelease } from '../../lib/actions';
import { DOCS, deliveryTasks, docFor, isCustomTask, pathOptions, requiredOpen, testSuites, type DeliveryPath, type Suite } from '../../lib/delivery';
import { configFields, openIssues } from '../../lib/model';
import { ago, day, uid, usd } from '../../lib/format';
import { categories, deliveryLabel, templateById } from '../../lib/templates';
import { Button, FillDemo, Simulated, Toggle, feedback, toast } from '../../ui';
import type { Project, Proposal, Task } from '../../lib/types';
import { Celebrate, HelpSheet, StepFrame, type HelpKind } from './Frame';
import '../../delivery.css';

/* ---------- Shared presentation ---------- */
type RowState = 'queued' | 'running' | 'done' | 'failed' | 'waiting';
const stateLabel: Record<RowState, string> = { queued: 'Queued', running: 'Running', done: 'Done', failed: 'Failed', waiting: 'Waiting' };
function StateIcon({ state, n }: { state: RowState; n?: number }) {
  if (state === 'done') return <span className="dl-ico done" aria-hidden><Check size={12} strokeWidth={3} /></span>;
  if (state === 'failed') return <span className="dl-ico failed" aria-hidden><X size={12} strokeWidth={3} /></span>;
  if (state === 'running') return <span className="dl-ico running" aria-hidden><Loader2 size={14} className="spin" /></span>;
  if (state === 'waiting') return <span className="dl-ico waiting" aria-hidden><CircleDashed size={16} /></span>;
  return <span className="dl-ico queued" aria-hidden>{n ?? ''}</span>;
}
/** Vercel-style step list: state icon, label, a logs-like line, and a state on the right. */
function StepList({ head, rows, foot }: { head?: ReactNode; rows: { label: ReactNode; state: RowState; log?: ReactNode; meta?: ReactNode; extra?: ReactNode }[]; foot?: ReactNode }) {
  return <div className="dl-steps">
    {head && <div className="dl-steps-head">{head}</div>}
    <ol>{rows.map((r, i) => <li key={i} className={`dl-step ${r.state}`}>
      <StateIcon state={r.state} n={i + 1} />
      <div className="dl-step-main"><span className="dl-step-label">{r.label}</span>{r.log && <code className="dl-log">{r.log}</code>}{r.extra}</div>
      <span className={`dl-state ${r.state}`}>{r.meta ?? stateLabel[r.state]}</span>
    </li>)}</ol>
    {foot && <div className="dl-steps-foot">{foot}</div>}
  </div>;
}
const Sec = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) => <div className="dl-sec"><h2>{children}</h2>{aside}</div>;
const deploySteps: [string, (j: Project) => string][] = [
  ['Packaging the MCP server', j => `Bundled ${j.repo ? j.repo.replace(/^https:\/\//, '') : `${j.name} template`} for NitroCloud`],
  ['Uploading to NitroCloud', () => 'Build artefact uploaded'],
  ['Setting environment variables', j => `${Object.keys(j.config).filter(k => j.config[k]).length + j.authorized.length} variables set · values hidden`],
  ['Health check', () => 'GET /mcp/health → 200 OK'],
  ['Assigning a URL', j => j.deploy?.url ?? 'URL assigned'],
];

export function DeliveryStep({ p, stage, step }: { p: Proposal; stage: 'build' | 'launch' | 'maintain'; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const j = projectOf(s, p);
  const F = { p, stage, step };
  const [, tick] = useState(0); const [issue, setIssue] = useState({ title: '', detail: '' }); const [fb, setFb] = useState('');
  const [ok, setOk] = useState({ by: p.journey?.signoff?.by ?? '', checked: Boolean(p.journey?.signoff) });
  const [openTask, setOpenTask] = useState<string | null>(null); const [help, setHelp] = useState<HelpKind | null>(null);
  useEffect(() => {
    if (j?.deploy?.status !== 'running') return;
    const t = setInterval(() => { tick(n => n + 1); if (Date.now() - new Date(j.deploy!.started).getTime() >= deployDuration) { finishDeploy(j.id); clearInterval(t); } }, 300);
    return () => clearInterval(t);
  }, [j?.deploy?.status, j?.deploy?.started, j?.id]);
  if (!j) return <StepFrame {...F} back={null} title="Locked until the agreement is accepted" lede="Implementation starts once the client’s signed acceptance is recorded. Nothing here can begin earlier."
    primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', p.status === 'agreement' ? 'acceptance' : 'agreement'))}>Go to the agreement</Button>} />;
  const t = templateById(j.templateId); const contacts = s.contacts.filter(x => x.clientId === c.id);
  const helpBuild = { prompt: 'Need help building this?', kinds: ['consultation' as const, 'implementation' as const] };
  const sheet = help && <HelpSheet p={p} stage={stage} step={step} kinds={[help]} initial={help} onClose={() => setHelp(null)} />;
  const recordAccess = (id: string, name: string) => { if (confirm(`Has ${c.name} granted access to ${name} with the minimum permissions?`)) { patchProject(j.id, x => { if (!x.authorized.includes(id)) x.authorized.push(id); }); toast(`${name} access recorded`); } };
  const configInputs = <div className="grid-2">{configFields(j).map(f => <label key={f.key + (j.config[f.key] ?? '')} className="field"><span>{f.label}</span><input className="input" defaultValue={j.config[f.key] ?? ''} placeholder={f.placeholder} onBlur={e => patchProject(j.id, x => { x.config[f.key] = e.target.value.trim(); })} /></label>)}</div>;

  /* ---------- Implementation · setup ---------- */
  if (stage === 'build' && step === 'setup') {
    if (j.stage !== 'setup') return <StepFrame {...F} back={null} title="Setup is complete" lede={`Delivery path: ${j.resources === 'custom' ? 'Custom implementation' : 'Use existing templates'}.`} primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, j.stage === 'build' ? 'build' : 'launch', j.stage === 'build' ? 'tasks' : 'test'))}>Continue</Button>} />;
    const o = pathOptions(p);
    const missing = [...(j.resources ? [] : ['Delivery path']), ...setupMissing(j)];
    const needsRepo = j.delivery !== 'one-click' || j.resources === 'custom';
    const fill = () => patchProject(j.id, x => { x.config = { name: `${c.name.split(/[ &]/)[0]} ${t?.category === 'assistant' || !t ? 'Assistant' : 'App'}`, contact: contacts[0]?.email || 'support@client.example', ...(configFields(j).some(f => f.key === 'tone') ? { tone: 'Warm and concise' } : {}) }; x.owner = contacts.find(k => k.primary)?.name ?? contacts[0]?.name ?? 'Client owner'; x.repo = `https://github.com/${s.orgs.find(g => g.id === x.orgId)?.slug ?? 'agency'}/${c.name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '')}-ai`; });
    const choose = (k: DeliveryPath) => feedback(confirmResources(j.id, k));
    const reuseCount = o.reuseAvailable ? deliveryTasks(p, 'reuse').length : 0; const customCount = deliveryTasks(p, 'custom').length;
    return <StepFrame {...F} back={null} title="Set up the build" wide help={helpBuild} badge={<FillDemo onFill={fill} />}
      lede={missing.length ? `${missing.length} thing${missing.length > 1 ? 's' : ''} left before implementation starts. The agreed scope and template carry forward. Choose how to deliver them.` : 'Everything is in place. Finish setup to open the implementation tasks.'}
      primary={<Button variant="primary" size="lg" onClick={() => { if (feedback(completeSetup(j.id))) { markStep(p.id, 'build', 'setup'); go(journeyLink(p, 'build', 'tasks')); } }}>Finish setup</Button>}>
      <div className="dl-carry"><span className="label">From the accepted proposal</span>
        <span className="tag-plain">{t ? t.name : 'No template linked'}</span><span className="tag-plain">{o.features.length} feature{o.features.length === 1 ? '' : 's'}</span>
        {p.integrations.map(i => <span key={i.id} className={i.readiness === 'custom' ? 'assume' : 'tag-plain'}>{i.name}{i.readiness === 'custom' ? ' · custom' : ''}</span>)}</div>

      <section className="dl-block"><Sec>How will you deliver it?</Sec>
        <div className="dl-paths" role="radiogroup" aria-label="Delivery path">
          <button type="button" role="radio" aria-checked={j.resources === 'reuse'} aria-disabled={!o.reuseAvailable || undefined} className={`optcard dl-path ${j.resources === 'reuse' ? 'selected' : ''} ${o.reuseAvailable ? '' : 'unavailable'}`}
            onClick={() => o.reuseAvailable ? choose('reuse') : toast(o.reuseReason, 'error')}>
            <div className="dl-path-head"><span className="dl-path-ico"><Layers size={18} /></span><h3>Use existing templates</h3>{o.recommended === 'reuse' && <span className="prepared">Recommended</span>}</div>
            <p>Reuse ready-made implementations, configurable templates, existing MCP components and supported integrations — then configure and customise them.</p>
            {o.reuseAvailable ? <ul className="dl-ticks">
              <li><Check size={14} />{t!.name} · {deliveryLabel[t!.delivery].toLowerCase()}</li>
              <li><Check size={14} />{o.covered.length} of {o.features.length} agreed features come from the template</li>
              {o.supported.map(i => <li key={i.id}><Check size={14} />{i.name} — supported integration</li>)}
              {o.connectors.map(i => <li key={i.id} className="add"><Plus size={14} />{i.name} — no existing connector; built as a custom task</li>)}
              {o.extra.length > 0 && <li className="add"><Plus size={14} />{o.extra.length} feature{o.extra.length > 1 ? 's' : ''} outside the template — built as custom tasks</li>}
            </ul> : <p className="dl-why"><strong>Not available for this project.</strong> {o.reuseReason}</p>}
            {o.reuseAvailable && <small className="dl-path-foot">{reuseCount} implementation tasks</small>}
          </button>
          <button type="button" role="radio" aria-checked={j.resources === 'custom'} className={`optcard dl-path ${j.resources === 'custom' ? 'selected' : ''}`} onClick={() => choose('custom')}>
            <div className="dl-path-head"><span className="dl-path-ico custom"><Code2 size={18} /></span><h3>Custom implementation</h3>{o.recommended === 'custom' && <span className="prepared">Recommended</span>}</div>
            <p>Build what templates can’t deliver, with the NitroStack SDK. Choose it when the agreed scope goes beyond what the template does.</p>
            <ul className="dl-ticks"><li className="add"><Plus size={14} />All {o.features.length} agreed features built as custom tasks</li><li className="add"><Plus size={14} />Needs a code repository and more build time</li></ul>
            <small className="dl-path-foot">{customCount} implementation tasks</small>
          </button>
        </div>
      </section>

      <section className="dl-block"><Sec aside={<Simulated />}>Client access</Sec>
        <div className="dl-rows">{p.integrations.map(i => <div className="dl-row" key={i.id}><div className="dl-row-main"><strong>{i.name}</strong><small>{i.authorization}</small></div>
          {j.authorized.includes(i.id) ? <span className="fact"><Check size={12} />Access recorded</span> : <Button size="sm" icon={<KeyRound size={14} />} onClick={() => recordAccess(i.id, i.name)}>Record access</Button>}</div>)}
          {!p.integrations.length && <div className="dl-row"><small className="muted">No client systems to connect.</small></div>}</div>
      </section>

      <section className="dl-block"><Sec>Configuration</Sec>
        {configInputs}
        <div className="grid-2">
          {needsRepo && <label className="field" key={'repo' + j.repo}><span>Code repository</span><input className="input" defaultValue={j.repo} placeholder="https://github.com/your-agency/project" onBlur={e => patchProject(j.id, x => { x.repo = e.target.value.trim(); })} /></label>}
          <label className="field" key={'owner' + j.owner}><span>Owner at {c.name}</span><input className="input" list="owners" defaultValue={j.owner} placeholder="Who approves changes?" onBlur={e => patchProject(j.id, x => { x.owner = e.target.value.trim(); })} /></label>
        </div>
        <datalist id="owners">{contacts.map(k => <option key={k.id} value={k.name} />)}</datalist>
      </section>
    </StepFrame>;
  }

  /* ---------- Implementation · tasks ---------- */
  if (stage === 'build' && step === 'tasks') {
    if (j.stage === 'setup') return <StepFrame {...F} title="Finish setup first" lede="Choose the delivery path and record client access — the tasks are prepared from them." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'build', 'setup'))}>Go to setup</Button>} />;
    if (j.stage !== 'build') return <StepFrame {...F} title="Implementation complete" lede="Every required task is done." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'test'))}>Start testing</Button>} />;
    const tasks = tasksOf(j, s); const req = tasks.filter(x => x.required !== false); const done = req.filter(x => x.done).length; const left = requiredOpen(tasks);
    const partner = s.requests.find(r => r.projectId === j.id && r.kind === 'implementation');
    const current = openTask === null ? left[0]?.id ?? null : openTask;
    const owner = (x: Task) => isCustomTask(x) && partner?.status === 'answered' ? 'NitroStack or partner' : x.owner === 'Client' ? c.name : x.owner === 'NitroStack' ? 'NitroStack' : 'Your team';
    const toggle = (x: Task) => { feedback(setTasksDone(j.id, [x.id], !x.done)); if (!x.done && current === x.id) setOpenTask(left.find(y => y.id !== x.id)?.id ?? ''); };
    return <StepFrame {...F} title="Implementation tasks" wide help={helpBuild}
      lede={<><b className="tnum">{done} of {req.length}</b> required tasks completed · {j.resources === 'custom' ? 'Custom implementation' : `Using ${t?.name ?? 'existing templates'}`}</>}
      badge={<FillDemo onFill={() => feedback(setTasksDone(j.id, 'all', true))} />}
      primary={<Button variant="primary" size="lg" disabled={left.length > 0} onClick={() => { if (feedback(completeBuild(j.id))) { markStep(p.id, 'build', 'tasks'); go(journeyLink(p, 'launch', 'test')); } }}>Start testing</Button>}>
      <div className="dl-seg" aria-hidden>{req.map(x => <i key={x.id} className={x.done ? 'on' : ''} />)}</div>
      {!left.length && <p className="dl-calm"><Check size={16} />All required tasks complete. Start testing when you’re ready.</p>}
      {partner && <p className="muted dl-note">Implementation assistance {partner.status === 'answered' ? 'replied — custom tasks can be handed to NitroStack or a partner.' : 'requested — keep working; nothing is blocked.'}</p>}
      <ul className="dl-tasks">{tasks.map(x => {
        const open = current === x.id; const d = docFor(x.doc);
        return <li key={x.id} className={`dl-task ${x.done ? 'done' : ''} ${open ? 'open' : ''}`}>
          <div className="dl-task-row">
            <button type="button" className="dl-check" role="checkbox" aria-checked={x.done} aria-label={`${x.name}: ${x.done ? 'done' : 'to do'}`} onClick={() => toggle(x)}>{x.done && <Check size={13} strokeWidth={3} />}</button>
            <button type="button" className="dl-task-title" aria-expanded={open} onClick={() => setOpenTask(open ? '' : x.id)}>
              <span><strong>{x.name}</strong><small>{owner(x)}{isCustomTask(x) && <> · <span className="dl-custom">Custom work</span></>}{x.required === false && ' · Optional'}</small></span>
              <span className={`dl-status ${x.done ? 'done' : ''}`}>{x.done ? 'Done' : 'To do'}</span><ChevronDown size={16} className="dl-chev" />
            </button>
          </div>
          {open && <div className="dl-task-body">
            <p>{x.detail}</p>
            <p className="dl-criteria"><span className="label">Done when</span>{x.criteria}</p>
            <div className="dl-task-actions">
              {x.help === 'docs' && d && <a className="text-link dl-help" href={d.url} target="_blank" rel="noreferrer"><BookOpen size={14} />Docs: {d.label}</a>}
              {x.help === 'consultation' && <button type="button" className="text-link dl-help" onClick={() => setHelp('consultation')}><MessagesSquare size={14} />Ask a NitroStack developer</button>}
              {x.help === 'implementation' && <button type="button" className="text-link dl-help" onClick={() => setHelp('implementation')}><Hammer size={14} />Request implementation assistance</button>}
              <span className="grow" />
              <Button size="sm" variant={x.done ? 'ghost' : 'secondary'} icon={x.done ? <RotateCcw size={13} /> : <Check size={14} />} onClick={() => toggle(x)}>{x.done ? 'Reopen' : 'Mark as done'}</Button>
            </div>
          </div>}
        </li>;
      })}</ul>
      {sheet}
    </StepFrame>;
  }
  if (stage === 'build' && step === 'done') return <Celebrate p={p} stage="build" title="Implementation complete" body={<>Every required task for {j.name} is done. Now prove it works before {c.name} relies on it.</>} cta="Start testing" to={journeyLink(p, 'launch', 'test')} />;

  /* ---------- Testing ---------- */
  if (stage === 'launch' && step === 'test') {
    if (j.stage === 'setup' || j.stage === 'build') return <StepFrame {...F} back={null} title="Testing starts after implementation" lede={j.stage === 'build' ? `${requiredOpen(tasksOf(j, s)).length} required tasks are still open.` : 'Setup isn’t finished yet.'} primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'build', j.stage === 'setup' ? 'setup' : 'tasks'))}>Continue implementation</Button>} />;
    const suites = testSuites(p, j, c.name); const auto = suites.filter(x => x.kind !== 'acceptance');
    const byName = new Map((j.tests?.results ?? []).map(r => [r.name, r]));
    const ran = auto.every(x => byName.has(x.name)); const res = ran ? auto.map(x => byName.get(x.name)!) : undefined;
    const passed = Boolean(res?.every(r => r.ok)); const failed = res?.filter(r => !r.ok).length ?? 0;
    const cat = categories.find(x => x.id === (t?.category ?? 'assistant'))!.short.toLowerCase();
    const missingAccess = p.integrations.filter(x => !j.authorized.includes(x.id));
    const fixFor = (x: Suite) => <div className="dl-fix"><span className="label">How to fix</span><p>{x.fix}</p>
      {x.kind === 'access' && missingAccess.map(i => <div key={i.id} className="dl-fix-row"><span>{i.name}: access not recorded</span><Button size="sm" icon={<KeyRound size={14} />} onClick={() => recordAccess(i.id, i.name)}>Record access</Button></div>)}
      {(x.kind === 'handoff' || x.kind === 'functional') && x === auto.find(y => !byName.get(y.name)?.ok && y.kind !== 'access') && configInputs}</div>;
    const row = (x: Suite) => {
      if (x.kind === 'acceptance') {
        const state: RowState = ok.checked && passed ? 'done' : 'waiting';
        return { label: <><strong>{x.name}</strong><span className="dl-req">Required</span></>, state, meta: state === 'done' ? 'Accepted' : passed ? `Waiting for ${c.name}` : 'After the suites pass',
          log: `in: ${x.input}\nout: ${state === 'done' ? `Accepted by ${ok.by || 'the client'}` : '—'}`,
          extra: passed ? <label className="dl-accept"><input type="checkbox" checked={ok.checked} onChange={e => setOk({ ...ok, checked: e.target.checked })} /><span>{c.name} tried the test version and accepts it</span>
            <input className="input" placeholder="Accepted by" list="okby" value={ok.by} onChange={e => setOk({ ...ok, by: e.target.value })} aria-label="Accepted by" /><datalist id="okby">{contacts.map(k => <option key={k.id} value={k.name} />)}</datalist></label> : undefined };
      }
      const r = byName.get(x.name); const state: RowState = !res ? 'queued' : r?.ok ? 'done' : 'failed';
      return { label: <><strong>{x.name}</strong><span className="dl-req">Required</span></>, state, meta: state === 'queued' ? 'Not run' : state === 'done' ? 'Passed' : 'Failed',
        log: `in:  ${x.input}\nout: ${r && res ? r.detail : x.pass.replace(/^/, 'expect ')}`, extra: state === 'failed' ? fixFor(x) : undefined };
    };
    return <StepFrame {...F} back={null} wide help={{ prompt: 'Something failing? Get help', kinds: ['consultation'] }}
      title={passed ? 'All tests passed' : res ? 'Some tests failed' : 'Run the test suites'}
      lede={passed ? `All required tests passed on simulated scenarios. Ask ${c.name} to try the test version and record their acceptance.` : res ? `${failed} of ${auto.length} suites failed. Each failure shows what to fix — your configuration is kept. Retest when ready.` : `${suites.length} suites for this ${cat.replace(/s$/, '')}. Each runs a simulated input and checks the output, as you would with Studio test cases.`}
      badge={passed ? <FillDemo onFill={() => setOk({ by: contacts.find(k => k.primary)?.name ?? 'Client owner', checked: true })} /> : undefined}
      secondary={passed ? <Button variant="ghost" icon={<RotateCcw size={14} />} onClick={() => feedback(runTests(j.id))}>Run again</Button> : undefined}
      primary={passed ? <Button variant="primary" size="lg" disabled={!ok.checked} onClick={() => { setJourney(p.id, x => { x.signoff = { by: ok.by || 'Client', date: new Date().toISOString(), note: '' }; }); markStep(p.id, 'launch', 'test'); toast(`${c.name}’s acceptance recorded`); go(journeyLink(p, 'launch', 'deploy')); }}>Continue to deployment</Button> : <Button variant="primary" size="lg" icon={res ? <RotateCcw size={16} /> : undefined} onClick={() => feedback(runTests(j.id))}>{res ? 'Retest' : 'Run tests'}</Button>}>
      <StepList head={<><strong>Test suites</strong><span className="muted">{res ? `Last run ${ago(j.tests!.date)}` : `${auto.length} automated · 1 client sign-off`}</span><Simulated /></>} rows={suites.map(row)} />
      <Toggle checked={j.simulateFailure.tests} onChange={v => patchProject(j.id, x => { x.simulateFailure.tests = v; })} label="Demo: make the next test run fail" />
    </StepFrame>;
  }

  /* ---------- Deployment ---------- */
  if (stage === 'launch' && step === 'deploy') {
    if (j.stage === 'live') return <StepFrame {...F} title="It’s live" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'maintain', 'health'))}>Open maintenance</Button>} />;
    const d = j.deploy; const block = deployBlocker(j);
    const elapsed = d ? Date.now() - new Date(d.started).getTime() : 0; const per = deployDuration / deploySteps.length;
    const at = d?.status === 'running' ? Math.min(deploySteps.length - 1, Math.floor(elapsed / per)) : d?.status === 'failed' ? 3 : deploySteps.length;
    const rows = deploySteps.map(([label, log], i) => {
      const state: RowState = !d ? 'queued' : d.status === 'failed' ? (i < 3 ? 'done' : i === 3 ? 'failed' : 'queued') : i < at ? 'done' : i === at && d.status === 'running' ? 'running' : 'queued';
      return { label, state, log: state === 'done' ? log(j) : state === 'failed' ? d!.error : state === 'running' ? 'In progress…' : undefined, meta: state === 'done' ? `${(per / 1000).toFixed(1)}s` : state === 'queued' && d?.status === 'failed' ? 'Skipped' : undefined };
    });
    const history = (j.releases ?? []).slice(-4).reverse();
    return <StepFrame {...F} wide help={{ prompt: 'Deployment problem? Get help', kinds: ['consultation'] }}
      title={d?.status === 'done' ? 'Deployed' : d?.status === 'failed' ? 'Deployment failed' : d?.status === 'running' ? 'Deploying to NitroCloud' : 'Deploy to NitroCloud'}
      lede={d?.status === 'done' ? 'The new version is running. Verify it before anyone relies on it.' : d?.status === 'failed' ? 'Nothing was lost — your configuration, access and test results are kept. Fix the cause and retry.' : block && !d ? block : 'Deployment is simulated in this prototype; the steps mirror NitroCloud. Configuration is kept if it fails.'}
      badge={!d ? <FillDemo onFill={() => patchProject(j.id, x => { x.ownerConfirmed = true; })} /> : undefined}
      primary={d?.status === 'done' ? <Button variant="primary" size="lg" onClick={() => { markStep(p.id, 'launch', 'deploy'); go(journeyLink(p, 'launch', 'verify')); }}>Verify the live solution</Button>
        : d?.status === 'running' ? <Button variant="primary" size="lg" loading>Deploying…</Button>
        : <Button variant="primary" size="lg" disabled={!j.ownerConfirmed || Boolean(block && !block.includes('owns'))} icon={d?.status === 'failed' ? <RotateCcw size={16} /> : undefined} onClick={() => feedback(startDeploy(j.id))}>{d?.status === 'failed' ? 'Retry deployment' : 'Deploy'}</Button>}>
      {block?.includes('acceptance of the test')&&<Button variant="ghost" onClick={()=>go(journeyLink(p,'launch','test'))}>Return to testing</Button>}
      {d && <StepList head={<><strong>Deployment v{d.attempts}</strong><span className={`dl-pill ${d.status}`}>{d.status === 'running' ? 'Building' : d.status === 'done' ? 'Ready' : 'Failed'}</span><span className="muted">NitroCloud · started {ago(d.started)}</span><Simulated /></>}
        rows={rows} foot={d.status === 'done' ? <><span className="label">URL</span><code className="dl-url">{d.url}</code></> : undefined} />}
      <dl className="summary">
        <div className="summary-row"><dt>Destination</dt><dd>NitroCloud (simulated) · or deploy yourself from <a className="text-link" href={DOCS.studio.url} target="_blank" rel="noreferrer">Studio</a></dd><span /></div>
        <div className="summary-row"><dt>Configuration</dt><dd>{configFields(j).map(f => `${f.label}: ${j.config[f.key] || '—'}`).join('\n')}</dd>{d?.status !== 'running' ? <button className="text-link" onClick={() => { patchProject(j.id, x => { x.stage = 'setup'; }); go(journeyLink(p, 'build', 'setup')); }}>Change</button> : <span />}</div>
        <div className="summary-row"><dt>Ownership</dt><dd><label className="check"><input type="checkbox" checked={j.ownerConfirmed} disabled={Boolean(d && d.status !== 'failed')} onChange={e => patchProject(j.id, x => { x.ownerConfirmed = e.target.checked; })} />{j.owner || 'The client owner'} at {c.name} owns the solution and its accounts; you support it under the agreement.</label></dd><span /></div>
      </dl>
      {history.length > 1 && <div className="dl-block"><Sec>Release history</Sec><div className="dl-rows">{history.map(r => <div key={r.version + r.date} className="dl-row"><StateIcon state={r.status === 'failed' ? 'failed' : 'done'} /><div className="dl-row-main"><strong>v{r.version} · {r.status === 'failed' ? 'Failed' : 'Deployed'}</strong><small>{r.detail}</small></div><small className="muted">{ago(r.date)}</small></div>)}</div></div>}
      <Toggle checked={j.simulateFailure.deploy} onChange={v => patchProject(j.id, x => { x.simulateFailure.deploy = v; })} label="Demo: make the next deployment fail" />
    </StepFrame>;
  }

  /* ---------- Live verification ---------- */
  if (stage === 'launch' && step === 'verify') {
    if (j.stage === 'live') return <StepFrame {...F} title="Verified and live" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'maintain', 'health'))}>Open maintenance</Button>} />;
    if (j.deploy?.status !== 'done') return <StepFrame {...F} title="Deploy first" lede="Verification runs against the deployed version." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'deploy'))}>Go to deployment</Button>} />;
    const rc = j.releaseCheck; const pass = Boolean(rc?.functional && rc.access);
    const checks: [string, string, boolean | undefined, string, string][] = [
      ['Connectivity', `${j.deploy.url} responds`, rc ? true : undefined, `GET ${j.deploy.url} → 200 OK`, ''],
      ['MCP tools', 'Every tool responds with the expected shape', rc?.functional, 'All tools responded with expected shapes', 'A tool returned an error'],
      ['User experience', 'A sample conversation completes end to end', rc?.functional, 'Sample conversation completed end to end', 'Conversation fails at step 2'],
      ['Permissions', 'Client systems accept the deployed credentials', rc?.access, 'Client systems accepted the deployed credentials', 'Missing environment variable or access'],
      ['Function', 'Matches the agreed acceptance criteria', rc?.functional, 'Matches the agreed acceptance criteria', 'Does not match the acceptance criteria'],
    ];
    return <StepFrame {...F} wide help={{ prompt: 'Verification failing? Get help', kinds: ['consultation'] }}
      title={pass ? 'Verified — ready to go live' : rc ? 'Verification failed' : 'Check the live solution works'}
      lede={pass ? 'All live checks passed against the deployed version.' : rc ? 'The solution isn’t marked live until every check passes. Check configuration and environment variables in the NitroCloud dashboard, then verify again.' : 'Deployment alone isn’t enough. These checks run against the deployed environment before anyone relies on it.'}
      primary={pass ? <Button variant="primary" size="lg" onClick={() => { if (feedback(goLive(j.id))) { markStep(p.id, 'launch', 'verify'); go(journeyLink(p, 'launch', 'done')); } }}>Go live</Button> : <Button variant="primary" size="lg" icon={rc ? <RotateCcw size={16} /> : undefined} onClick={() => feedback(verifyRelease(j.id))}>{rc ? 'Verify again' : 'Run verification'}</Button>}>
      <StepList head={<><strong>Live checks</strong><span className="muted">{j.deploy.url}</span><Simulated /></>}
        rows={checks.map(([n, what, r, good, bad]) => ({ label: n, state: r === undefined ? 'queued' : r ? 'done' : 'failed', log: r === undefined ? what : r ? good : bad, meta: r === undefined ? 'Not run' : r ? 'Passed' : 'Failed' }))} />
      <Toggle checked={Boolean(j.simulateFailure.verify)} onChange={v => patchProject(j.id, x => { x.simulateFailure.verify = v; })} label="Demo: make the next verification fail" />
    </StepFrame>;
  }
  if (stage === 'launch' && step === 'done') return <Celebrate p={p} stage="launch" title="Live and verified" body={<>{j.name} is running for {c.name}. From now on this project opens in maintenance.</>} cta="Open maintenance" to={journeyLink(p, 'maintain', 'health')} />;

  /* ---------- Maintenance ---------- */
  if (j.stage !== 'live') return <StepFrame {...F} back={null} title="Maintenance starts after go-live" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'test'))}>Go to testing</Button>} />;
  const l = j.live!; const issues = openIssues(j); const over = l.monthlyCost > l.budget;

  if (step === 'health') {
    const accepted = [...p.agreements].reverse().find(a => a.accepted);
    const history = [
      { when: p.created, what: 'Proposal prepared', sub: p.title, to: journeyLink(p, 'proposal', 'overview') },
      ...(accepted ? [{ when: accepted.accepted!.date, what: `Agreement v${accepted.version} accepted`, sub: `${accepted.accepted!.by} · ${accepted.accepted!.method}`, to: journeyLink(p, 'agreement', 'agreement') }] : []),
      ...(j.tests ? [{ when: j.tests.date, what: 'Tests passed', sub: `${j.tests.results.filter(r => r.ok).length} of ${j.tests.results.length} suites`, to: journeyLink(p, 'launch', 'test') }] : []),
      { when: l.since, what: 'Went live', sub: l.url, to: journeyLink(p, 'launch', 'verify') },
    ];
    const pct = Math.min(100, l.monthlyCost / Math.max(1, l.budget) * 100); const budgetAt = over ? l.budget / l.monthlyCost * 100 : 100;
    return <StepFrame {...F} back={null} wide help={{ prompt: 'Get help resolving an issue', kinds: ['consultation'] }}
      title={issues.length ? 'Needs attention: restore service first' : over ? 'Running, but over the cost estimate' : 'Running smoothly'} lede={`Simulated release · live since ${day(l.since)} · last checked ${ago(l.lastCheck)}.`}
      secondary={issues.length ? <Button variant="ghost" icon={<Activity size={15} />} onClick={() => feedback(healthCheck(j.id))}>Run health check</Button> : undefined}
      primary={issues.length ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'maintain', 'issues'))}>Resolve the issue</Button> : <Button variant="primary" size="lg" icon={<Activity size={16} />} onClick={() => feedback(healthCheck(j.id))}>Run a health check</Button>}>
      <div className="dl-figs">
        <div><span className="label">Usage this month</span><strong className="figure-xl tnum">{l.usage.toLocaleString()}</strong><small>{l.usageLabel}</small></div>
        <div><span className="label">Operating cost vs estimate</span><strong className={`figure-xl tnum ${over ? 'bad' : ''}`}>{usd(l.monthlyCost)}<small> / {usd(l.budget)}</small></strong>
          <div className={`dl-budget ${over ? 'over' : ''}`} aria-label={`${usd(l.monthlyCost)} of ${usd(l.budget)} estimate`}><i style={{ width: `${over ? 100 : pct}%` }} />{over && <b style={{ left: `${budgetAt}%` }} />}</div>
          <small>{over ? `${usd(l.monthlyCost - l.budget)} over the monthly estimate` : `${usd(l.budget - l.monthlyCost)} under the monthly estimate`}</small></div>
        <div><span className="label">Health</span><strong className={`dl-health ${l.health}`}><i />{l.health === 'healthy' ? 'Healthy' : 'Degraded'}</strong><small>{issues.length} open issue{issues.length === 1 ? '' : 's'} · support {usd(p.pricing.maintenanceFee)}/month</small></div>
      </div>
      {issues.length > 0 && <div className="dl-block"><Sec>Open issues</Sec><div className="dl-rows">{issues.map(i => <a key={i.id} className="dl-row link" href={href(journeyLink(p, 'maintain', 'issues'))}><span className={`dl-sev ${i.severity}`}>{i.severity === 'high' ? 'High' : 'Medium'}</span><div className="dl-row-main"><strong>{i.title}</strong><small>Opened {ago(i.opened)} · {i.done.length} of {i.steps.length} steps done</small></div><ArrowRight size={16} className="muted" /></a>)}</div></div>}
      {over && !issues.length && <div className="dl-row dl-warn"><div className="dl-row-main"><strong>{usd(l.monthlyCost - l.budget)} over the agreed {usd(l.budget)} monthly estimate</strong><small>This month’s spend already happened. Explain it to {c.name}; if usage has grown for good, propose a revised estimate (they’ll need to accept it).</small>
        <div className="row wrap" style={{ marginTop: 10 }}><Button size="sm" onClick={() => { logActivity({ clientId: c.id, kind: 'note', title: 'Usage overage to review', body: `Hosting and AI usage was ${usd(l.monthlyCost)} against the ${usd(l.budget)} estimate. Check usage and configuration before recommending a change.` }); toast('Cost review note added to the client timeline'); }}>Log a cost review note</Button>
          <Button size="sm" variant="ghost" onClick={() => go(journeyLink(p, 'proposal', 'economics'))}>Propose a revised estimate</Button></div></div></div>}
      <div className="dl-two">
        <div className="dl-block"><Sec>Service</Sec><dl className="dl-dl">
          <div><dt>Latest tests</dt><dd>{j.tests ? `${j.tests.results.filter(r => r.ok).length} of ${j.tests.results.length} passed · ${day(j.tests.date)}` : '—'}</dd></div>
          <div><dt>Versions</dt><dd>{(j.releases ?? []).slice(-3).map(r => `v${r.version} · ${r.status} · ${day(r.date)}`).join('\n') || `v1 · deployed · ${day(l.since)}`}</dd></div>
          <div><dt>Demo address</dt><dd className="mono">{l.url}</dd></div>
          <div><dt>You</dt><dd>Monitoring, fixes, monthly review</dd></div>
          <div><dt>{c.name}</dt><dd>{j.owner || 'Owner'}: content and access</dd></div>
          <div><dt>NitroStack</dt><dd>Hosting on NitroCloud</dd></div>
        </dl></div>
        <div className="dl-block"><Sec>History</Sec><ol className="dl-timeline">{history.map(h => <li key={h.what}><a href={href(h.to)}><strong>{h.what}</strong><small>{day(h.when)} · {h.sub}</small></a></li>)}</ol></div>
      </div>
    </StepFrame>;
  }

  if (step === 'issues') {
    const i = issues[0];
    if (!i) return <StepFrame {...F} title="No open issues" lede="Log anything the client reports so it’s tracked." help={{ prompt: 'Get help resolving an issue', kinds: ['consultation'] }}
      badge={<FillDemo onFill={() => setIssue({ title: 'Assistant answers with last season’s returns policy', detail: 'Client updated the policy page on Monday.' })} />}
      primary={<Button variant="primary" size="lg" disabled={!issue.title.trim()} onClick={() => { if (feedback(reportIssue(j.id, issue.title, issue.detail)) !== undefined) setIssue({ title: '', detail: '' }); }}>Log the issue</Button>}>
      <div className="dl-form"><input className="input" placeholder="What’s wrong?" value={issue.title} onChange={e => setIssue({ ...issue, title: e.target.value })} aria-label="Issue" /><textarea className="input textarea" rows={2} placeholder="Details (optional)" value={issue.detail} onChange={e => setIssue({ ...issue, detail: e.target.value })} aria-label="Details" /></div>
      {j.issues.some(x => x.resolved) && <div className="dl-block"><Sec>Resolved</Sec><div className="dl-rows">{j.issues.filter(x => x.resolved).map(x => <div key={x.id} className="dl-row"><StateIcon state="done" /><div className="dl-row-main"><strong>{x.title}</strong><small>Resolved {day(x.resolved)}</small></div></div>)}</div></div>}
    </StepFrame>;
    const k = i.steps.findIndex(x => !i.done.includes(x)); const isEmail = k === 0 && /escalation email/i.test(i.steps[0]);
    const act = k === 0 ? (isEmail ? <Button variant="primary" size="lg" onClick={() => { const v = (document.getElementById('fix-email') as HTMLInputElement).value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v === j.config.contact) return toast('Enter the new support address.', 'error'); patchProject(j.id, x => { x.config.contact = v; x.issues.find(y => y.id === i.id)!.done.push(i.steps[0]); }); toast('Escalation email updated'); }}>Save the new address</Button>
      : <Button variant="primary" size="lg" onClick={() => { patchProject(j.id, x => { x.issues.find(y => y.id === i.id)!.done.push(i.steps[0]); }); toast('Fix recorded'); }}>Mark the fix done</Button>)
      : k === 1 ? <Button variant="primary" size="lg" onClick={() => feedback(healthCheck(j.id, i.id))}>Run the health check</Button>
      : <Button variant="primary" size="lg" disabled={!ok.by.trim()} onClick={() => { if (feedback(resolveIssue(j.id, i.id))) logActivity({ clientId: c.id, kind: 'email', title: `${ok.by.trim()} confirmed the fix`, body: i.title }); }}>Mark resolved</Button>;
    return <StepFrame {...F} title={i.title} lede={i.detail} help={{ prompt: 'Get help resolving this issue', kinds: ['consultation'] }}
      badge={isEmail ? <FillDemo onFill={() => { (document.getElementById('fix-email') as HTMLInputElement).value = i.expected ?? 'support@client.example'; }} /> : k === 2 ? <FillDemo onFill={() => setOk({ ...ok, by: j.owner || contacts[0]?.name || 'Client owner' })} /> : undefined} primary={act}>
      <StepList head={<><strong>Restoration</strong><span className={`dl-sev ${i.severity}`}>{i.severity === 'high' ? 'High' : 'Medium'}</span><span className="muted">Opened {ago(i.opened)}</span></>}
        rows={i.steps.map((st, n) => ({ label: st, state: i.done.includes(st) ? 'done' : n === k ? 'running' : 'queued', meta: i.done.includes(st) ? 'Done' : n === k ? 'Next' : 'Queued',
          extra: n === k && isEmail ? <label className="field dl-inline"><span>New escalation email</span><input id="fix-email" className="input" defaultValue={j.config.contact} /></label>
            : n === k && k === 2 ? <label className="field dl-inline"><span>Who at {c.name} confirmed it’s working?</span><input className="input" list="confirmers" value={ok.by} onChange={ev => setOk({ ...ok, by: ev.target.value })} placeholder="Name" /><datalist id="confirmers">{contacts.map(x => <option key={x.id} value={x.name} />)}</datalist></label> : undefined }))} />
    </StepFrame>;
  }

  if (step === 'grow') {
    const notes = p.journey?.notes ?? []; const demand = l.orderDemand ?? 0; const expansions = s.proposals.filter(x => x.expandsProjectId === j.id);
    const expand = () => {
      const pid = startOpportunity(c.id, j.id); const notes = `${demand} conversations asked “where is my order?” and had to go to staff. The store runs on Shopify.`;
      setJourney(pid, jj => { jj.discovery = freshDiscovery(getStore(), c, { notes, useSite: true, useNotes: true, useDocs: true }); jj.discovery.problems.unshift({ id: uid('pb'), text: notes.split('. ')[0] + '.', source: `${j.name} usage (simulated)`, on: true }); jj.discovery.profile.uncertainties = jj.discovery.profile.uncertainties.filter(u => !/No specific problem/.test(u)); });
      toast('New opportunity started — the live solution is unchanged'); go(`clients/${c.id}/o/${pid}/discovery/context`);
    };
    const justified = demand > 0 && !issues.length && !expansions.length;
    return <StepFrame {...F} title="Grow the account" lede="Propose more only when usage or client feedback justifies it." help={{ prompt: 'How do I pitch an expansion?', kinds: [] }}
      badge={<FillDemo onFill={() => setFb(`${j.owner || 'The client'} says staff now spend far less time on repeat questions.`)} />}
      primary={justified ? <Button variant="primary" size="lg" icon={<TrendingUp size={16} />} onClick={expand}>Explore this opportunity</Button>
        : <Button variant="primary" size="lg" disabled={!fb.trim()} onClick={() => { setJourney(p.id, x => { (x.notes ??= []).push({ id: uid('n'), text: fb.trim(), date: new Date().toISOString() }); }); setFb(''); toast('Feedback saved'); }}>Save client feedback</Button>}>
      {demand > 0 ? <div className="dl-evidence"><span className="label">Evidence from usage · simulated</span><strong className="figure-xl tnum">{demand}</strong><span>unanswered order questions this month</span><small className="muted">An authorized Shopify order lookup could answer them directly.{issues.length ? ' Restore service first.' : ''}</small></div>
        : <div className="dl-evidence"><span className="label">Evidence from usage</span><strong>No expansion is justified yet</strong><small className="muted">Usage and feedback don’t point to an unmet need. Review again next month.</small></div>}
      {expansions.length > 0 && <div className="dl-rows">{expansions.map(x => <a key={x.id} className="dl-row link" href={href(journeyLink(x))}><TrendingUp size={16} className="muted" /><div className="dl-row-main"><strong>{x.title}</strong><small>Separate opportunity — the live solution is unchanged</small></div><ArrowRight size={16} className="muted" /></a>)}</div>}
      <div className="dl-block"><Sec>Client feedback</Sec><textarea className="input textarea" rows={2} placeholder={`What has ${c.name} said about it?`} value={fb} onChange={e => setFb(e.target.value)} aria-label="Client feedback" />
        {notes.length > 0 && <ol className="dl-timeline">{notes.map(n => <li key={n.id}><span><strong>{n.text}</strong><small>{day(n.date)}</small></span></li>)}</ol>}</div>
      <p className="muted" style={{ fontSize: 13.5 }}>Support renews monthly at {usd(p.pricing.maintenanceFee)}. Review it with {c.name} each quarter.</p>
    </StepFrame>;
  }
  return null;
}
