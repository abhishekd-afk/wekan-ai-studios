import { useEffect, useState } from 'react';
import { Activity, BookOpen, Check, CircleAlert, ExternalLink, KeyRound, RotateCcw, TrendingUp, Users } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go, href } from '../../lib/router';
import { freshDiscovery, journeyLink, markStep, projectOf, setJourney, startOpportunity } from '../../lib/journey';
import { completeBuild, completeSetup, confirmResources, logActivity, deployBlocker, deployDuration, finishDeploy, goLive, healthCheck, patchProject, reportIssue, resolveIssue, runTests, setupMissing, startDeploy, verifyRelease } from '../../lib/actions';
import { activeFeatures } from '../../lib/agreement';
import { configFields, openIssues } from '../../lib/model';
import { ago, day, uid, usd } from '../../lib/format';
import { templateById } from '../../lib/templates';
import { Button, FillDemo, Simulated, Toggle, feedback, toast } from '../../ui';
import type { Proposal } from '../../lib/types';
import { Celebrate, StepFrame } from './Frame';

const docs = [
  ['Create an MCP server in Studio', 'https://docs.nitrostack.ai/docs/studio/create-mcp-server'], ['Compose', 'https://docs.nitrostack.ai/docs/studio/compose'],
  ['Studio test cases', 'https://docs.nitrostack.ai/docs/studio/test-cases'], ['Deploy from Studio', 'https://docs.nitrostack.ai/docs/studio/deployments'],
  ['NitroCloud dashboard', 'https://docs.nitrostack.ai/docs/cloud/dashboard'], ['NitroChat apps', 'https://docs.nitrostack.ai/docs/cloud/apps/chat'],
];
const deploySteps = ['Packaging the MCP server', 'Uploading to NitroCloud', 'Setting environment variables', 'Health check', 'Assigning a URL'];
const Docs = () => <details className="hero-card"><summary style={{ fontWeight: 600, cursor: 'pointer' }}><BookOpen size={14} /> NitroStack documentation</summary>
  <div className="stack-sm" style={{ marginTop: 8 }}>{docs.map(([l, u]) => <a key={u} className="text-link row" href={u} target="_blank" rel="noreferrer">{l} <ExternalLink size={12} /></a>)}</div></details>;

export function DeliveryStep({ p, stage, step }: { p: Proposal; stage: 'build' | 'launch' | 'maintain'; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const j = projectOf(s, p);
  const F = { p, stage, step };
  const [, tick] = useState(0); const [issue, setIssue] = useState({ title: '', detail: '' }); const [fb, setFb] = useState(''); const [ok, setOk] = useState({ by: '', checked: false });
  useEffect(() => {
    if (j?.deploy?.status !== 'running') return;
    const t = setInterval(() => { tick(n => n + 1); if (Date.now() - new Date(j.deploy!.started).getTime() >= deployDuration) { finishDeploy(j.id); clearInterval(t); } }, 300);
    return () => clearInterval(t);
  }, [j?.deploy?.status, j?.deploy?.started, j?.id]);
  if (!j) return <StepFrame {...F} back={null} title="Locked until the agreement is accepted" lede="Implementation starts once the client’s signed acceptance is recorded. Nothing here can begin earlier."
    primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', p.status === 'agreement' ? 'acceptance' : 'agreement'))}>Go to the agreement</Button>} />;
  const t = templateById(j.templateId); const contacts = s.contacts.filter(x => x.clientId === c.id);
  const helpBuild = { prompt: 'Need help building this?', kinds: ['consultation' as const, 'implementation' as const] };

  if (stage === 'build' && step === 'setup') {
    if (j.stage !== 'setup') return <StepFrame {...F} back={null} title="Setup is complete" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, j.stage === 'build' ? 'build' : 'launch', j.stage === 'build' ? 'tasks' : 'test'))}>Continue</Button>} />;
    const missing = [...(j.resources ? [] : ['Delivery path']), ...setupMissing(j)];
    const fill = () => patchProject(j.id, x => { x.config = { name: `${c.name.split(/[ &]/)[0]} Assistant`, contact: contacts[0]?.email || 'support@client.example', tone: 'Warm and concise' }; x.owner = contacts.find(k => k.primary)?.name ?? contacts[0]?.name ?? 'Client owner'; if (x.delivery !== 'one-click' || x.resources === 'custom') x.repo = `https://github.com/${s.orgs.find(o => o.id === x.orgId)?.slug ?? 'agency'}/${c.name.toLowerCase().replace(/[^a-z]+/g, '-')}-ai`; });
    const path = (key: 'ready' | 'config' | 'custom', title: string, desc: string, enabled: boolean) => {
      const on = key === 'custom' ? j.resources === 'custom' : j.resources === 'reuse' && (key === 'ready' ? j.delivery === 'one-click' : j.delivery !== 'one-click');
      return <button className={`optcard ${on ? 'selected' : ''}`} disabled={!enabled} style={enabled ? undefined : { opacity: .5, cursor: 'not-allowed' }} aria-pressed={on} onClick={() => feedback(confirmResources(j.id, key === 'custom' ? 'custom' : 'reuse'))}><h3>{title}</h3><p>{desc}</p>{!enabled && <small className="muted">Not available for this scope</small>}</button>;
    };
    return <StepFrame {...F} back={null} title="Set up the build" lede={missing.length ? `${missing.length} thing${missing.length > 1 ? 's' : ''} left. The confirmed template and scope carry over — nothing to choose again.` : 'All set.'} wide help={helpBuild}
      badge={<FillDemo onFill={fill} />}
      primary={<Button variant="primary" size="lg" onClick={() => { if (feedback(completeSetup(j.id))) { markStep(p.id, 'build', 'setup'); const st = getStore().projects.find(x => x.id === j.id)?.stage; go(journeyLink(p, st === 'test' ? 'launch' : 'build', st === 'test' ? 'test' : 'tasks')); } }}>Finish setup</Button>}>
      <div className="row wrap"><span className="tag-plain">Confirmed in proposal: {t?.name ?? 'Custom solution'}</span><span className="tag-plain">{activeFeatures(p).length} features · {p.pricing.hours} h</span></div>
      <span className="cp-label">1 · Delivery path</span>
      <div className="grid-3">{path('ready', 'Ready-made implementation', 'Deploy the template as-is after configuration. Fastest.', t?.delivery === 'one-click' && !p.integrations.some(i => i.readiness === 'custom'))}
        {path('config', 'Configurable implementation', 'Start from the template, configure and lightly extend it.', Boolean(t) && t?.delivery !== 'one-click' || p.integrations.some(i => i.readiness === 'custom'))}
        {path('custom', 'Custom implementation', 'Build from scratch with the NitroStack SDK. Most effort.', true)}</div>
      <span className="cp-label">2 · Client access <Simulated /></span>
      <div className="item-list">{p.integrations.map(i => <div className="item" key={i.id}><div className="item-text"><strong>{i.name}</strong><small>{i.authorization}</small></div>
        {j.authorized.includes(i.id) ? <span className="fact"><Check size={12} />Access recorded</span> : <Button size="sm" icon={<KeyRound size={14} />} onClick={() => { if (confirm(`Has ${c.name} granted access to ${i.name} with the minimum permissions?`)) { patchProject(j.id, x => { x.authorized.push(i.id); }); toast(`${i.name} access recorded`); } }}>Record access</Button>}</div>)}
        {!p.integrations.length && <div className="item"><small className="muted">No client systems to connect.</small></div>}</div>
      <span className="cp-label">3 · Configuration</span>
      <div className="grid-2">{configFields(j).map(f => <label key={f.key + (j.config[f.key] ?? '')} className="field"><span>{f.label}</span><input className="input" defaultValue={j.config[f.key] ?? ''} placeholder={f.placeholder} onBlur={e => patchProject(j.id, x => { x.config[f.key] = e.target.value; })} /></label>)}
        {(j.delivery !== 'one-click' || j.resources === 'custom') && <label className="field" key={'repo' + j.repo}><span>Code repository</span><input className="input" defaultValue={j.repo} placeholder="https://github.com/your-agency/project" onBlur={e => patchProject(j.id, x => { x.repo = e.target.value.trim(); })} /></label>}
        <label className="field" key={'owner' + j.owner}><span>Owner at {c.name}</span><input className="input" list="owners" defaultValue={j.owner} placeholder="Who approves changes?" onBlur={e => patchProject(j.id, x => { x.owner = e.target.value.trim(); })} /></label></div>
      <datalist id="owners">{contacts.map(k => <option key={k.id} value={k.name} />)}</datalist>
      <Docs />
    </StepFrame>;
  }

  if (stage === 'build' && step === 'tasks') {
    if (j.stage === 'setup') return <StepFrame {...F} title="Finish setup first" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'build', 'setup'))}>Go to setup</Button>} />;
    if (j.stage !== 'build') return <StepFrame {...F} title="Build complete" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'test'))}>Start testing</Button>} />;
    const done = j.tasks.filter(x => x.done).length; const partner = s.requests.find(r => r.projectId === j.id && r.kind === 'implementation');
    const reused = (name: string) => t?.features.some(f => f.name === name);
    return <StepFrame {...F} title="Build it" lede={`${done} of ${j.tasks.length} done. ${partner ? 'Implementation assistance has been requested.' : 'Your team owns these tasks — or request implementation assistance.'}`} help={helpBuild}
      badge={<FillDemo onFill={() => patchProject(j.id, y => { y.tasks.forEach(z => { z.done = true; }); })} />}
      primary={<Button variant="primary" size="lg" disabled={done < j.tasks.length} onClick={() => { if (feedback(completeBuild(j.id))) { markStep(p.id, 'build', 'tasks'); go(journeyLink(p, 'build', 'done')); } }}>{done < j.tasks.length ? `${j.tasks.length - done} tasks to go` : 'Mark the build complete'}</Button>}>
      <div className="split" aria-label={`${done} of ${j.tasks.length}`}><i style={{ width: `${done / Math.max(1, j.tasks.length) * 100}%`, background: '#16a34a' }} /></div>
      <div className="item-list">{j.tasks.map(x => <label key={x.id} className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={x.done} onChange={() => patchProject(j.id, y => { const k = y.tasks.find(z => z.id === x.id)!; k.done = !k.done; })} style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--green)' }} />
        <span className="item-text"><strong>{x.name}</strong><small>{reused(x.name) ? 'Configure from the template' : 'Custom work'} · {partner?.status === 'answered' ? 'Partner or your team' : 'Your team'}</small></span></label>)}</div>
      <Docs />
    </StepFrame>;
  }
  if (stage === 'build' && step === 'done') return <Celebrate p={p} stage="build" title="Built" body={<>{j.name} is built. Now prove it works before {c.name} sees it.</>} cta="Start testing" to={journeyLink(p, 'launch', 'test')} />;

  if (stage === 'launch' && step === 'test') {
    if (j.stage === 'setup' || j.stage === 'build') return <StepFrame {...F} back={null} title="Testing starts after the build" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'build', j.stage === 'setup' ? 'setup' : 'tasks'))}>Continue the build</Button>} />;
    const res = j.tests?.results; const passed = res?.every(r => r.ok); const access = res?.find(r => r.name.includes('access')); const fn = res?.find(r => r.name.includes('Functional'));
    const tool = `${t?.id.includes('shopify') ? 'search_products' : t?.id.includes('booking') ? 'find_slots' : t?.id.includes('status') ? 'get_status' : t?.id.includes('document') ? 'extract_fields' : 'answer_question'}`;
    const rows = res ? [
      { n: 'MCP tool', i: `${tool}({ sample input })`, o: fn?.ok ? '200 OK · 3 results in 410 ms' : 'Error: incomplete result', ok: Boolean(fn?.ok) },
      { n: t?.category === 'automation' ? 'Workflow run' : 'Chat interaction', i: (t?.walkthrough.steps[0].user ?? 'Run sample item').replace('{client}', c.name), o: fn?.ok ? 'Expected answer with source link' : fn?.detail ?? '', ok: Boolean(fn?.ok) },
      ...(t && ['app', 'integration'].includes(t.category) ? [{ n: 'Widget', i: 'Render result card', o: fn?.ok ? 'Rendered in Studio preview' : 'Not rendered', ok: Boolean(fn?.ok) }] : []),
      { n: 'Authentication', i: p.integrations.map(x => x.name).join(', ') || 'No integrations', o: access?.detail ?? '', ok: Boolean(access?.ok) },
      { n: 'Escalation', i: 'Hand-off to a person', o: res.find(r => r.name.includes('Escalation'))?.detail ?? '', ok: Boolean(res.find(r => r.name.includes('Escalation'))?.ok) },
      ...activeFeatures(p).slice(0, 3).map(f => ({ n: 'Acceptance', i: f.name, o: passed ? 'Meets the agreed criterion on sample cases' : 'Blocked by failures above', ok: Boolean(passed) })),
    ] : [];
    return <StepFrame {...F} back={null} title={passed ? 'All tests passed' : res ? 'Some tests failed' : 'Test it with real scenarios'} lede={passed ? `Let ${c.name} try the test version, then deploy.` : 'Runs the MCP tools, conversations, access and the client’s acceptance criteria — as you would with Studio test cases.'} wide help={{ prompt: 'Something failing? Get help', kinds: ['consultation'] }}
      badge={passed ? <FillDemo onFill={() => setOk({ by: contacts.find(k => k.primary)?.name ?? 'Client owner', checked: true })} /> : undefined}
      secondary={passed ? <Button variant="ghost" icon={<RotateCcw size={14} />} onClick={() => feedback(runTests(j.id))}>Run again</Button> : undefined}
      primary={passed ? <Button variant="primary" size="lg" disabled={!ok.checked} onClick={() => { setJourney(p.id, x => { x.signoff = { by: ok.by || 'Client', date: new Date().toISOString(), note: '' }; }); markStep(p.id, 'launch', 'test'); go(journeyLink(p, 'launch', 'deploy')); }}>Continue to deployment</Button> : <Button variant="primary" size="lg" onClick={() => feedback(runTests(j.id))}>{res ? 'Retest' : 'Run tests'}</Button>}>
      {res && <div className="results">{rows.map((r, n) => <div key={n} className="result"><span className={r.ok ? 'ok' : 'bad'}>{r.ok ? <Check size={16} /> : <CircleAlert size={16} />}</span><strong>{r.n}</strong><span><code>in: {r.i}</code><br /><code>out: {r.o}</code></span>
        <span /></div>)}</div>}
      {res && !passed && <div className="hero-card" id="fix"><strong>Fix and retest</strong>
        {p.integrations.filter(x => !j.authorized.includes(x.id)).map(x => <div key={x.id} className="row-between"><span>{x.name}: access not recorded</span><Button size="sm" icon={<KeyRound size={14} />} onClick={() => { if (confirm(`Has ${c.name} granted access to ${x.name}?`)) patchProject(j.id, y => { y.authorized.push(x.id); }); }}>Record access</Button></div>)}
        {configFields(j).map(f => <label key={f.key + (j.config[f.key] ?? '')} className="field"><span>{f.label}</span><input className="input" defaultValue={j.config[f.key] ?? ''} onBlur={ev => patchProject(j.id, y => { y.config[f.key] = ev.target.value; })} /></label>)}
        <small className="muted">{fn && !fn.ok ? 'Functional failures are usually a configuration value — check the fields above, then retest.' : 'Fix the items above, then retest.'}</small></div>}
      {passed && <label className="item" style={{ cursor: 'pointer', border: '1px solid var(--border)', borderRadius: 12 }}><input type="checkbox" checked={ok.checked} onChange={e => setOk({ ...ok, checked: e.target.checked })} style={{ width: 18, height: 18 }} /><span className="item-text"><strong>{c.name} tried the test version and accepts it</strong><small>Client acceptance protects you both before go-live.</small></span>
        <input className="input" style={{ maxWidth: 200 }} placeholder="Accepted by" list="okby" value={ok.by} onChange={e => setOk({ ...ok, by: e.target.value })} aria-label="Accepted by" /><datalist id="okby">{contacts.map(k => <option key={k.id} value={k.name} />)}</datalist></label>}
      <Toggle checked={j.simulateFailure.tests} onChange={v => patchProject(j.id, x => { x.simulateFailure.tests = v; })} label="Demo: make the next test run fail" />
    </StepFrame>;
  }

  if (stage === 'launch' && step === 'deploy') {
    if (j.stage === 'live') return <StepFrame {...F} title="It’s live" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'maintain', 'health'))}>Open maintenance</Button>} />;
    const d = j.deploy; const block = deployBlocker(j);
    const elapsed = d ? Date.now() - new Date(d.started).getTime() : 0;
    const at = d?.status === 'running' ? Math.min(4, Math.floor(elapsed / (deployDuration / 5))) : d?.status === 'failed' ? 3 : 5;
    return <StepFrame {...F} title={d?.status === 'done' ? 'Deployed' : d?.status === 'failed' ? 'Deployment failed' : 'Deploy to NitroCloud'} lede={block && !d ? block : 'Deployment is simulated in this prototype; the steps mirror NitroCloud. Configuration is kept if it fails.'} help={{ prompt: 'Deployment problem? Get help', kinds: ['consultation'] }}
      badge={!d ? <FillDemo onFill={() => patchProject(j.id, x => { x.ownerConfirmed = true; })} /> : undefined}
      primary={d?.status === 'done' ? <Button variant="primary" size="lg" onClick={() => { markStep(p.id, 'launch', 'deploy'); go(journeyLink(p, 'launch', 'verify')); }}>Verify the live solution</Button>
        : d?.status === 'running' ? <Button variant="primary" size="lg" loading>Deploying…</Button>
        : <Button variant="primary" size="lg" disabled={!j.ownerConfirmed || Boolean(block && !block.includes('owns'))} icon={d?.status === 'failed' ? <RotateCcw size={16} /> : undefined} onClick={() => feedback(startDeploy(j.id))}>{d?.status === 'failed' ? 'Retry deployment' : 'Deploy'}</Button>}>
      <dl className="summary">
        <div className="summary-row"><dt>Destination</dt><dd>NitroCloud (simulated) · or deploy yourself from <a className="text-link" href="https://docs.nitrostack.ai/docs/studio/deployments" target="_blank" rel="noreferrer">Studio</a></dd><span /></div>
        <div className="summary-row"><dt>Configuration</dt><dd>{configFields(j).map(f => `${f.label}: ${j.config[f.key] || '—'}`).join('\n')}</dd><button className="text-link" onClick={() => { patchProject(j.id, x => { x.stage = 'setup'; }); go(journeyLink(p, 'build', 'setup')); }}>Change</button></div>
        <div className="summary-row"><dt>Ownership</dt><dd><label className="check"><input type="checkbox" checked={j.ownerConfirmed} onChange={e => patchProject(j.id, x => { x.ownerConfirmed = e.target.checked; })} />{j.owner || 'The client owner'} at {c.name} owns the solution and its accounts; you support it under the agreement.</label></dd><span /></div>
      </dl>
      {d && <div className="hero-card"><Simulated>Simulated NitroCloud</Simulated><div className="deploy-log" style={{ borderRadius: 10 }}>{deploySteps.map((label, i) => <div key={label} className={i < at ? 'ok' : d.status === 'failed' && i === 3 ? 'err' : 'dim'}>{i < at ? '✓' : d.status === 'failed' && i === 3 ? '✕' : i === at && d.status === 'running' ? '›' : '·'} {label}</div>)}{d.status === 'done' && <div className="ok">→ {d.url}</div>}</div>
        {d.status === 'failed' && <p className="muted">{d.error} Your setup and test results are kept — retry when ready.</p>}</div>}
      <Toggle checked={j.simulateFailure.deploy} onChange={v => patchProject(j.id, x => { x.simulateFailure.deploy = v; })} label="Demo: make the next deployment fail" />
    </StepFrame>;
  }

  if (stage === 'launch' && step === 'verify') {
    if (j.stage === 'live') return <StepFrame {...F} title="Verified and live" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'maintain', 'health'))}>Open maintenance</Button>} />;
    if (j.deploy?.status !== 'done') return <StepFrame {...F} title="Deploy first" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'deploy'))}>Go to deployment</Button>} />;
    const rc = j.releaseCheck; const pass = rc?.functional && rc.access;
    const checks = rc ? [['Connectivity', true, `${j.deploy.url} responds`], ['MCP tools', rc.functional, rc.functional ? 'All tools respond with expected shapes' : 'A tool returned an error'], ['User experience', rc.functional, rc.functional ? 'Sample conversation completes end to end' : 'Conversation fails at step 2'], ['Permissions', rc.access, rc.access ? 'Client systems accept the deployed credentials' : 'Missing environment variable or access'], ['Function', rc.functional, rc.functional ? 'Matches the agreed acceptance criteria' : 'Does not match acceptance criteria']] as [string, boolean, string][] : [];
    return <StepFrame {...F} title={pass ? 'Verified — ready to go live' : rc ? 'Verification failed' : 'Check the live solution works'} lede={pass ? 'Deployment alone isn’t enough — these checks passed against the deployed version.' : 'Runs the key checks against the deployed environment before anyone relies on it.'} help={{ prompt: 'Verification failing? Get help', kinds: ['consultation'] }}
      primary={pass ? <Button variant="primary" size="lg" onClick={() => { if (feedback(goLive(j.id))) { markStep(p.id, 'launch', 'verify'); go(journeyLink(p, 'launch', 'done')); } }}>Go live</Button> : <Button variant="primary" size="lg" onClick={() => feedback(verifyRelease(j.id))}>{rc ? 'Verify again' : 'Run verification'}</Button>}>
      {rc && <div className="results">{checks.map(([n, okk, dtl]) => <div key={n} className="result"><span className={okk ? 'ok' : 'bad'}>{okk ? <Check size={16} /> : <CircleAlert size={16} />}</span><strong>{n}</strong><span className="muted">{dtl}</span><span /></div>)}</div>}
      {rc && !pass && <p className="muted">Check configuration and environment variables in the NitroCloud dashboard, then verify again. The solution isn’t marked live until this passes.</p>}
      <Toggle checked={Boolean(j.simulateFailure.verify)} onChange={v => patchProject(j.id, x => { x.simulateFailure.verify = v; })} label="Demo: make the next verification fail" />
    </StepFrame>;
  }
  if (stage === 'launch' && step === 'done') return <Celebrate p={p} stage="launch" title="Live and verified" body={<>{j.name} is running for {c.name}. From now on this project opens in maintenance.</>} cta="Open maintenance" to={journeyLink(p, 'maintain', 'health')} />;

  if (j.stage !== 'live') return <StepFrame {...F} back={null} title="Maintenance starts after go-live" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'test'))}>Go to testing</Button>} />;
  const l = j.live!; const issues = openIssues(j); const over = l.monthlyCost > l.budget;

  if (step === 'health') return <StepFrame {...F} back={null} title={issues.length ? 'Needs attention: restore service first' : over ? 'Running, but over the cost estimate' : 'Running smoothly'} lede={`Live since ${day(l.since)} · last checked ${ago(l.lastCheck)}.`} wide help={{ prompt: 'Get help resolving an issue', kinds: ['consultation'] }}
    secondary={issues.length ? <Button variant="ghost" icon={<Activity size={15} />} onClick={() => feedback(healthCheck(j.id))}>Run health check</Button> : undefined}
    primary={issues.length ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'maintain', 'issues'))}>Resolve the issue</Button> : <Button variant="primary" size="lg" icon={<Activity size={16} />} onClick={() => feedback(healthCheck(j.id))}>Run a health check</Button>}>
    <div className="figures" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }}>
      <div><span>Health</span><strong style={{ color: l.health === 'healthy' ? 'var(--green)' : 'var(--red)' }}>{l.health === 'healthy' ? 'Healthy' : 'Degraded'}</strong><small>{issues.length} open issue{issues.length === 1 ? '' : 's'}</small></div>
      <div><span>Usage</span><strong>{l.usage.toLocaleString()}</strong><small>{l.usageLabel}</small></div>
      <div><span>Operating cost</span><strong style={{ color: over ? 'var(--red)' : undefined }}>{usd(l.monthlyCost)}</strong><small>{over ? `${usd(l.monthlyCost - l.budget)} over ${usd(l.budget)} estimate` : `of ${usd(l.budget)} estimate`}</small></div>
      <div><span>Support revenue</span><strong>{usd(p.pricing.maintenanceFee)}</strong><small>per month</small></div>
    </div>
    {over && !issues.length && <div className="item" style={{ border: '1px solid #fde68a', background: 'var(--amber-soft)', borderRadius: 12 }}><div className="item-text"><strong>{usd(l.monthlyCost - l.budget)} over the agreed {usd(l.budget)} monthly estimate</strong><small>This month’s spend already happened. Explain it to {c.name}; if usage has grown for good, propose a revised estimate (they’ll need to accept it).</small>
      <div className="row wrap" style={{ marginTop: 8 }}><Button size="sm" onClick={() => { logActivity({ clientId: c.id, kind: 'email', title: 'Usage overage explained', body: `Hosting and AI usage was ${usd(l.monthlyCost)} against the ${usd(l.budget)} estimate, caused by repeated hand-offs while the escalation email was failing. That is fixed; next month should return to the estimate.` }); toast('Explanation logged in the client timeline'); }}>Log an explanation to the client</Button>
        <Button size="sm" variant="ghost" onClick={() => go(journeyLink(p, 'proposal', 'economics'))}>Propose a revised estimate</Button></div></div></div>}
    <div className="grid-2" style={{ alignItems: 'start' }}>
      <dl className="summary"><div className="summary-row"><dt>Latest tests</dt><dd>{j.tests ? `${j.tests.results.filter(r => r.ok).length}/${j.tests.results.length} passed · ${day(j.tests.date)}` : '—'}</dd><span /></div>
        <div className="summary-row"><dt>Versions</dt><dd>{(j.releases ?? []).slice(-3).map(r => `v${r.version} · ${r.status} · ${day(r.date)}`).join('\n') || `v1 · deployed · ${day(l.since)}`}</dd><span /></div>
        <div className="summary-row"><dt>URL</dt><dd className="mono">{l.url}</dd><span /></div></dl>
      <dl className="summary"><div className="summary-row"><dt>You</dt><dd>Monitoring, fixes, monthly review</dd><span /></div><div className="summary-row"><dt>{c.name}</dt><dd>{j.owner || 'Owner'}: content and access</dd><span /></div><div className="summary-row"><dt>NitroStack</dt><dd>Hosting on NitroCloud</dd><span /></div></dl>
    </div>
  </StepFrame>;

  if (step === 'issues') {
    const i = issues[0];
    if (!i) return <StepFrame {...F} title="No open issues" lede="Log anything the client reports so it’s tracked." help={{ prompt: 'Get help resolving an issue', kinds: ['consultation'] }}
      badge={<FillDemo onFill={() => setIssue({ title: 'Assistant answers with last season’s returns policy', detail: 'Client updated the policy page on Monday.' })} />}
      primary={<Button variant="primary" size="lg" disabled={!issue.title.trim()} onClick={() => { if (feedback(reportIssue(j.id, issue.title, issue.detail)) !== undefined) setIssue({ title: '', detail: '' }); }}>Log the issue</Button>}>
      <div className="hero-card"><input className="input" placeholder="What’s wrong?" value={issue.title} onChange={e => setIssue({ ...issue, title: e.target.value })} aria-label="Issue" /><textarea className="input textarea" rows={2} placeholder="Details (optional)" value={issue.detail} onChange={e => setIssue({ ...issue, detail: e.target.value })} aria-label="Details" /></div>
      {j.issues.filter(x => x.resolved).map(x => <div key={x.id} className="item" style={{ border: '1px solid var(--border)', borderRadius: 12 }}><span className="item-icon" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}><Check size={16} /></span><div className="item-text"><strong>{x.title}</strong><small>Resolved {day(x.resolved)}</small></div></div>)}
    </StepFrame>;
    const k = i.steps.findIndex(x => !i.done.includes(x)); const isEmail = k === 0 && /escalation email/i.test(i.steps[0]);
    const act = k === 0 ? (isEmail ? <Button variant="primary" size="lg" onClick={() => { const v = (document.getElementById('fix-email') as HTMLInputElement).value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v === j.config.contact) return toast('Enter the new support address.', 'error'); patchProject(j.id, x => { x.config.contact = v; x.issues.find(y => y.id === i.id)!.done.push(i.steps[0]); }); toast('Escalation email updated'); }}>Save the new address</Button>
      : <Button variant="primary" size="lg" onClick={() => patchProject(j.id, x => { x.issues.find(y => y.id === i.id)!.done.push(i.steps[0]); })}>Mark the fix done</Button>)
      : k === 1 ? <Button variant="primary" size="lg" onClick={() => feedback(healthCheck(j.id, i.id))}>Run the health check</Button>
      : <Button variant="primary" size="lg" disabled={!ok.by.trim()} onClick={() => { if (feedback(resolveIssue(j.id, i.id))) logActivity({ clientId: c.id, kind: 'email', title: `${ok.by.trim()} confirmed the fix`, body: i.title }); }}>Mark resolved</Button>;
    return <StepFrame {...F} title={i.title} lede={i.detail} help={{ prompt: 'Get help resolving this issue', kinds: ['consultation'] }}
      badge={isEmail ? <FillDemo onFill={() => { (document.getElementById('fix-email') as HTMLInputElement).value = i.expected ?? 'support@client.example'; }} /> : k === 2 ? <FillDemo onFill={() => setOk({ ...ok, by: j.owner || contacts[0]?.name || 'Client owner' })} /> : undefined} primary={act}>
      <div className="item-list">{i.steps.map((st, n) => <div key={st} className="item" style={{ opacity: n > k ? .55 : 1 }}><span className={`jdot ${i.done.includes(st) ? 'done' : n === k ? 'current' : ''}`}>{i.done.includes(st) ? <Check size={11} /> : n + 1}</span><div className="item-text"><strong>{st}</strong></div></div>)}</div>
      {isEmail && <label className="field"><span>New escalation email</span><input id="fix-email" className="input" defaultValue={j.config.contact} /></label>}
      {k === 2 && <label className="field"><span>Who at {c.name} confirmed it’s working?</span><input className="input" list="confirmers" value={ok.by} onChange={ev => setOk({ ...ok, by: ev.target.value })} placeholder="Name" /><datalist id="confirmers">{contacts.map(x => <option key={x.id} value={x.name} />)}</datalist></label>}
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
      {demand > 0 ? <div className={`hero-card ${justified ? 'vivid' : ''}`}><span className="cp-label">Evidence from usage · simulated</span><div className="mid-number">{demand} unanswered order questions</div><span className="muted">An authorized Shopify order lookup could answer them directly.{issues.length ? ' Restore service first.' : ''}</span></div>
        : <div className="hero-card"><strong>No expansion is justified yet</strong><span className="muted">Usage and feedback don’t point to an unmet need. Review again next month.</span></div>}
      {expansions.map(x => <a key={x.id} className="item" style={{ border: '1px solid var(--border)', borderRadius: 12 }} href={href(journeyLink(x))}><span className="item-icon"><TrendingUp size={16} /></span><div className="item-text"><strong>{x.title}</strong><small>Separate opportunity — the live solution is unchanged</small></div></a>)}
      <div className="hero-card"><strong><Users size={14} /> Client feedback</strong><textarea className="input textarea" rows={2} placeholder={`What has ${c.name} said about it?`} value={fb} onChange={e => setFb(e.target.value)} aria-label="Client feedback" />
        {notes.map(n => <p key={n.id} className="muted" style={{ fontSize: 13 }}>{day(n.date)} — {n.text}</p>)}</div>
      <p className="muted" style={{ fontSize: 13.5 }}>Support renews monthly at {usd(p.pricing.maintenanceFee)}. Review it with {c.name} each quarter.</p>
    </StepFrame>;
  }
  return null;
}
