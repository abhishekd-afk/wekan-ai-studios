import { useEffect, useState } from 'react';
import { Activity, Check, CircleAlert, Hammer, KeyRound, RotateCcw, TrendingUp, Users } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go, href } from '../../lib/router';
import { journeyLink, markStep, projectOf, setDiscovery, setJourney, startOpportunity } from '../../lib/journey';
import { completeBuild, completeSetup, confirmResources, deployBlocker, deployDuration, finishDeploy, goLive, healthCheck, patchProject, reportIssue, resolveIssue, runTests, setupMissing, startDeploy, verifyRelease } from '../../lib/actions';
import { configFields, openIssues } from '../../lib/model';
import { ago, day, uid, usd } from '../../lib/format';
import { deliveryLabel, templateById } from '../../lib/templates';
import { Button, FillDemo, Simulated, Toggle, feedback, toast } from '../../ui';
import type { Proposal } from '../../lib/types';
import { Celebrate, StepFrame } from './Frame';

const steps = ['Packaging the MCP server', 'Uploading to NitroCloud', 'Setting environment variables', 'Health check', 'Assigning a URL'];

export function DeliveryStep({ p, stage, step }: { p: Proposal; stage: 'build' | 'launch' | 'maintain'; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const j = projectOf(s, p);
  const F = { p, stage, step };
  const [, tick] = useState(0); const [issue, setIssue] = useState({ title: '', detail: '' }); const [fb, setFb] = useState(''); const [so, setSo] = useState({ by: '', note: '' });
  useEffect(() => {
    if (j?.deploy?.status !== 'running') return;
    const t = setInterval(() => { tick(n => n + 1); if (Date.now() - new Date(j.deploy!.started).getTime() >= deployDuration) { finishDeploy(j.id); clearInterval(t); } }, 300);
    return () => clearInterval(t);
  }, [j?.deploy?.status, j?.deploy?.started, j?.id]);
  if (!j) return <StepFrame {...F} back={null} title="This starts after the client signs" lede="Once the agreement is signed, a project is created and the build begins here."
    primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'approval'))}>Go to approval</Button>} />;
  const t = templateById(j.templateId); const contacts = s.contacts.filter(x => x.clientId === c.id);
  const helpBuild = { prompt: 'Need help building this?', kinds: ['consultation' as const, 'implementation' as const] };

  if (stage === 'build' && step === 'setup') {
    if (j.stage !== 'setup') return <StepFrame {...F} back={null} title="Setup is complete" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, j.stage === 'build' ? 'build' : 'launch', j.stage === 'build' ? 'tasks' : 'test'))}>Continue</Button>} />;
    const missing = setupMissing(j); const items = [...(j.resources ? [] : ['How you’ll build it']), ...missing];
    const fill = () => patchProject(j.id, x => { x.config = { name: `${c.name.split(/[ &]/)[0]} Helper`, contact: contacts[0]?.email || 'support@client.example', tone: 'Warm and concise' }; x.owner = contacts.find(k => k.primary)?.name ?? contacts[0]?.name ?? 'Client owner'; if (x.delivery !== 'one-click') x.repo = `https://github.com/${s.orgs.find(o => o.id === x.orgId)?.slug ?? 'agency'}/${c.name.toLowerCase().replace(/[^a-z]+/g, '-')}-ai`; });
    return <StepFrame {...F} back={null} title="Get everything ready to build" lede={items.length ? `${items.length} thing${items.length > 1 ? 's' : ''} left. Most of it is prepared — confirm and fill the gaps.` : 'All set. Finish setup to start building.'} help={helpBuild}
      badge={<FillDemo onFill={fill} />}
      primary={<Button variant="primary" size="lg" onClick={() => { const r = completeSetup(j.id); if (feedback(r)) { markStep(p.id, 'build', 'setup'); go(journeyLink(p, getStoreStage(j.id) === 'test' ? 'launch' : 'build', getStoreStage(j.id) === 'test' ? 'test' : 'tasks')); } }}>Finish setup</Button>}>
      <div className="hero-card"><strong>1 · How you’ll build it</strong>
        <div className="ans">{t && <button aria-pressed={j.resources === 'reuse'} onClick={() => feedback(confirmResources(j.id, 'reuse'))}>From the {t.name} template</button>}<button aria-pressed={j.resources === 'custom'} onClick={() => feedback(confirmResources(j.id, 'custom'))}>Custom build</button></div>
        <small className="muted">{j.resources ? deliveryLabel[j.delivery] : 'Pick one. The template saves the most time.'}</small></div>
      <div className="hero-card"><strong>2 · Client access</strong> <Simulated />
        {s.proposals.find(x => x.id === j.proposalId)!.integrations.map(i => <div key={i.id} className="row-between"><span>{i.name}<br /><small className="subtle">{i.authorization}</small></span>
          {j.authorized.includes(i.id) ? <span className="fact"><Check size={12} />Access granted</span> : <Button size="sm" icon={<KeyRound size={14} />} onClick={() => { if (confirm(`Has ${c.name} approved access to ${i.name} with minimum permissions?`)) { patchProject(j.id, x => { x.authorized.push(i.id); }); toast(`${i.name} access recorded`); } }}>Record access</Button>}</div>)}
        {!s.proposals.find(x => x.id === j.proposalId)!.integrations.length && <small className="muted">No client systems to connect.</small>}</div>
      <div className="hero-card"><strong>3 · Configuration</strong>{configFields(j).map(f => <label key={f.key + (j.config[f.key] ?? '')} className="field"><span>{f.label}</span><input className="input" defaultValue={j.config[f.key] ?? ''} placeholder={f.placeholder} onBlur={e => patchProject(j.id, x => { x.config[f.key] = e.target.value; })} /></label>)}
        {j.delivery !== 'one-click' && <label className="field" key={'repo' + j.repo}><span>Code repository</span><input className="input" defaultValue={j.repo} placeholder="https://github.com/your-agency/project" onBlur={e => patchProject(j.id, x => { x.repo = e.target.value.trim(); })} /></label>}
        <label className="field" key={'owner' + j.owner}><span>Owner at {c.name}</span><input className="input" list="owners" defaultValue={j.owner} placeholder="Who approves changes?" onBlur={e => patchProject(j.id, x => { x.owner = e.target.value.trim(); })} /></label>
        <datalist id="owners">{contacts.map(k => <option key={k.id} value={k.name} />)}</datalist></div>
    </StepFrame>;
  }

  if (stage === 'build' && step === 'tasks') {
    if (j.stage === 'setup') return <StepFrame {...F} title="Finish setup first" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'build', 'setup'))}>Go to setup</Button>} />;
    if (j.stage !== 'build') return <StepFrame {...F} title="Build complete" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'test'))}>Start testing</Button>} />;
    const done = j.tasks.filter(x => x.done).length;
    const partner = s.requests.find(r => r.projectId === j.id && r.kind === 'implementation');
    return <StepFrame {...F} title="Build it" lede={`${done} of ${j.tasks.length} done. ${partner ? 'A partner has been asked to help.' : 'Your team owns these tasks.'}`} help={helpBuild}
      primary={<Button variant="primary" size="lg" disabled={done < j.tasks.length} onClick={() => { if (feedback(completeBuild(j.id))) { markStep(p.id, 'build', 'tasks'); go(journeyLink(p, 'build', 'done')); } }}>{done < j.tasks.length ? `${j.tasks.length - done} tasks to go` : 'Mark build complete'}</Button>}>
      <div className="split" aria-label={`${done} of ${j.tasks.length}`}><i style={{ width: `${done / Math.max(1, j.tasks.length) * 100}%`, background: 'linear-gradient(90deg,#2ec27e,#7be0a8)' }} /></div>
      <div className="item-list">{j.tasks.map(x => <label key={x.id} className={`item ${x.done ? '' : ''}`} style={{ cursor: 'pointer' }}><input type="checkbox" checked={x.done} onChange={() => patchProject(j.id, y => { const k = y.tasks.find(z => z.id === x.id)!; k.done = !k.done; })} style={{ width: 20, height: 20, accentColor: 'var(--green)' }} /><span className="item-text"><strong>{x.name}</strong><small>{partner?.status === 'answered' ? 'Partner or your team' : 'Your team'}</small></span></label>)}</div>
      {done < j.tasks.length && <button className="text-link" style={{ justifySelf: 'start' }} onClick={() => patchProject(j.id, y => { y.tasks.forEach(z => { z.done = true; }); })}>Mark all done (demo)</button>}
    </StepFrame>;
  }

  if (stage === 'build' && step === 'done') return <Celebrate p={p} stage="build" title="Built!" body={<>{j.name} is built. Now make sure it works before {c.name} sees it.</>} cta="Start testing" to={journeyLink(p, 'launch', 'test')} />;

  if (stage === 'launch' && step === 'test') {
    if (j.stage === 'setup' || j.stage === 'build') return <StepFrame {...F} back={null} title="Testing comes after the build" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'build', j.stage === 'setup' ? 'setup' : 'tasks'))}>Continue the build</Button>} />;
    const passed = j.tests?.results.every(r => r.ok);
    return <StepFrame {...F} back={null} title={passed ? 'All tests passed' : j.tests ? 'Some tests need fixing' : 'Test it with real scenarios'} lede={passed ? 'Ready for the client to try it.' : 'We run sample scenarios against the client’s systems and the hand-off path.'} help={{ prompt: 'Something failing? Get help', kinds: ['consultation'] }}
      secondary={<Button variant="ghost" onClick={() => feedback(runTests(j.id))}>{j.tests ? 'Run again' : ''}</Button>}
      primary={passed ? <Button variant="primary" size="lg" onClick={() => { markStep(p.id, 'launch', 'test'); go(journeyLink(p, 'launch', 'signoff')); }}>Ask the client to try it</Button> : <Button variant="primary" size="lg" onClick={() => feedback(runTests(j.id))}>Run tests</Button>}>
      {j.tests && <div className="item-list">{j.tests.results.map(r => <div key={r.name} className="item"><span className="item-icon" style={r.ok ? { background: 'var(--green-soft)', color: 'var(--green)' } : { background: 'var(--red-soft)', color: 'var(--red)' }}>{r.ok ? <Check size={18} /> : <CircleAlert size={18} />}</span>
        <div className="item-text"><strong>{r.name}</strong><span className="muted">{r.detail}</span></div>{!r.ok && r.fix && r.fix !== 'retry' && <Button size="sm" onClick={() => { patchProject(j.id, x => { x.stage = 'setup'; }); go(journeyLink(p, 'build', 'setup')); toast('Fix it in setup, then finish setup again', 'info'); }}>Fix it</Button>}</div>)}</div>}
      <Toggle checked={j.simulateFailure.tests} onChange={v => patchProject(j.id, x => { x.simulateFailure.tests = v; })} label="Demo: make the next test run fail" />
    </StepFrame>;
  }

  if (stage === 'launch' && step === 'signoff') {
    const ok = p.journey?.signoff;
    return <StepFrame {...F} title={`Has ${c.name} tried it?`} lede="Let the client try the test version. Their OK protects you both before go-live." help={{ prompt: 'What if they find problems?', kinds: ['consultation'] }}
      primary={ok ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'deploy'))}>Continue to go-live</Button>
        : <Button variant="primary" size="lg" disabled={!so.by.trim()} onClick={() => { setJourney(p.id, x => { x.signoff = { by: so.by.trim(), note: so.note, date: new Date().toISOString() }; }); markStep(p.id, 'launch', 'signoff'); toast('Client sign-off recorded'); go(journeyLink(p, 'launch', 'deploy')); }}>Record client sign-off</Button>}>
      {ok ? <div className="hero-card"><span className="fact">Signed off</span><p><strong>{ok.by}</strong> approved the test version on {day(ok.date)}.{ok.note && ` “${ok.note}”`}</p></div>
        : <div className="hero-card"><label className="field"><span>Who approved it?</span><input className="input" list="so" value={so.by} onChange={e => setSo({ ...so, by: e.target.value })} /></label><datalist id="so">{contacts.map(k => <option key={k.id} value={k.name} />)}</datalist>
          <label className="field"><span>Their comments (optional)</span><textarea className="input textarea" rows={2} value={so.note} onChange={e => setSo({ ...so, note: e.target.value })} /></label>
          <FillDemo onFill={() => setSo({ by: contacts.find(k => k.primary)?.name ?? contacts[0]?.name ?? 'Client owner', note: 'Tried ten real questions — happy to go live.' })} /></div>}
    </StepFrame>;
  }

  if (stage === 'launch' && step === 'deploy') {
    if (j.stage === 'live') return <StepFrame {...F} title="It’s live" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'done'))}>Continue</Button>} />;
    const d = j.deploy; const block = deployBlocker(j);
    const elapsed = d ? Date.now() - new Date(d.started).getTime() : 0;
    const at = d?.status === 'running' ? Math.min(4, Math.floor(elapsed / (deployDuration / 5))) : d?.status === 'failed' ? 3 : 5;
    const verified = j.releaseCheck?.functional && j.releaseCheck.access;
    const primary = !d || d.status === 'failed' ? <Button variant="primary" size="lg" disabled={!j.ownerConfirmed} icon={d?.status === 'failed' ? <RotateCcw size={16} /> : undefined} onClick={() => feedback(startDeploy(j.id))}>{d?.status === 'failed' ? 'Retry deployment' : 'Deploy to NitroCloud'}</Button>
      : d.status === 'running' ? <Button variant="primary" size="lg" loading>Deploying…</Button>
      : !verified ? <Button variant="primary" size="lg" onClick={() => feedback(verifyRelease(j.id))}>{j.releaseCheck ? 'Retry the check' : 'Check it works'}</Button>
      : <Button variant="primary" size="lg" onClick={() => { if (feedback(goLive(j.id))) { markStep(p.id, 'launch', 'deploy'); go(journeyLink(p, 'launch', 'done')); } }}>Go live 🚀</Button>;
    return <StepFrame {...F} title={d?.status === 'done' ? (verified ? 'Ready to go live' : 'Deployed — check it works') : 'Deploy it'} lede={block && !d ? block : 'Deployment is simulated in this prototype; the steps mirror NitroCloud.'} help={{ prompt: 'Deployment problem? Get help', kinds: ['consultation'] }} primary={primary}>
      <label className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={j.ownerConfirmed} onChange={e => patchProject(j.id, x => { x.ownerConfirmed = e.target.checked; })} style={{ width: 20, height: 20 }} /><span className="item-text"><strong>Ownership is clear</strong><span className="muted">{j.owner || 'The client owner'} at {c.name} owns the solution and its accounts; you support it under the agreement.</span></span></label>
      {d && <div className="hero-card"><Simulated>Simulated NitroCloud</Simulated><div className="deploy-log" style={{ borderRadius: 16 }}>{steps.map((label, i) => <div key={label} className={i < at ? 'ok' : d.status === 'failed' && i === 3 ? 'err' : 'dim'}>{i < at ? '✓' : d.status === 'failed' && i === 3 ? '✕' : i === at && d.status === 'running' ? '›' : '·'} {label}</div>)}{d.status === 'done' && <div className="ok">→ {d.url}</div>}</div>
        {d.status === 'failed' && <p className="muted">{d.error} Your setup and test results are kept — just retry.</p>}
        {j.releaseCheck && !verified && <p className="muted">The post-deployment check failed. Check configuration in NitroCloud and retry.</p>}</div>}
      <Toggle checked={j.simulateFailure.deploy} onChange={v => patchProject(j.id, x => { x.simulateFailure.deploy = v; })} label="Demo: make the next deployment fail" />
    </StepFrame>;
  }

  if (stage === 'launch' && step === 'done') return <Celebrate p={p} stage="launch" title="You’re live! 🚀" body={<>{j.name} is running for {c.name}. From here, keep it healthy and grow the account.</>} cta="See how it’s doing" to={journeyLink(p, 'maintain', 'health')} />;

  if (j.stage !== 'live') return <StepFrame {...F} back={null} title="Maintenance starts after launch" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'launch', 'test'))}>Go to launch</Button>} />;
  const l = j.live!; const issues = openIssues(j); const over = l.monthlyCost > l.budget;

  if (step === 'health') return <StepFrame {...F} back={null} title={issues.length ? 'It needs attention' : 'Running smoothly'} lede={`Live since ${day(l.since)} · checked ${ago(l.lastCheck)}.`} help={{ prompt: 'Get help resolving this issue', kinds: ['consultation'] }}
    secondary={issues.length ? <Button variant="ghost" icon={<Activity size={15} />} onClick={() => feedback(healthCheck(j.id))}>Run health check</Button> : undefined}
    primary={issues.length ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'maintain', 'issues'))}>Fix the issue</Button> : <Button variant="primary" size="lg" icon={<Activity size={16} />} onClick={() => feedback(healthCheck(j.id))}>Run a health check</Button>}>
    <div className="grid-3">
      <div className="hero-card"><span className="muted">Health</span><div className="mid-number" style={{ color: l.health === 'healthy' ? 'var(--green)' : 'var(--red)' }}>{l.health === 'healthy' ? 'Healthy' : 'Degraded'}</div></div>
      <div className="hero-card"><span className="muted">Usage</span><div className="mid-number">{l.usage.toLocaleString()}</div><small className="subtle">{l.usageLabel}</small></div>
      <div className="hero-card"><span className="muted">Running cost</span><div className="mid-number" style={{ color: over ? 'var(--red)' : undefined }}>{usd(l.monthlyCost)}</div><small className={over ? 'assume' : 'subtle'}>{over ? `${usd(l.monthlyCost - l.budget)} over the ${usd(l.budget)} estimate` : `of ${usd(l.budget)} estimate`}</small></div>
    </div>
    <dl className="summary"><div className="summary-row"><dt>You</dt><dd>Monitoring, fixes and monthly review ({usd(p.pricing.maintenanceFee)}/month)</dd><span /></div><div className="summary-row"><dt>{c.name}</dt><dd>{j.owner || 'Owner'} keeps content and access current</dd><span /></div><div className="summary-row"><dt>NitroStack</dt><dd>Hosting on NitroCloud</dd><span /></div></dl>
  </StepFrame>;

  if (step === 'issues') {
    const i = issues[0];
    if (!i) return <StepFrame {...F} title="No open issues" lede="Nice. Report anything the client mentions so it’s tracked." help={{ prompt: 'Get help resolving an issue', kinds: ['consultation'] }}
      primary={<Button variant="primary" size="lg" disabled={!issue.title.trim()} onClick={() => { if (feedback(reportIssue(j.id, issue.title, issue.detail)) !== undefined) setIssue({ title: '', detail: '' }); }}>Log an issue</Button>}>
      <div className="hero-card"><input className="input" placeholder="What’s wrong?" value={issue.title} onChange={e => setIssue({ ...issue, title: e.target.value })} aria-label="Issue" /><textarea className="input textarea" rows={2} placeholder="Details (optional)" value={issue.detail} onChange={e => setIssue({ ...issue, detail: e.target.value })} aria-label="Details" /></div>
      {j.issues.filter(x => x.resolved).map(x => <div key={x.id} className="item"><span className="item-icon" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}><Check size={18} /></span><div className="item-text"><strong>{x.title}</strong><small>Resolved {day(x.resolved)}</small></div></div>)}
    </StepFrame>;
    const k = i.steps.findIndex(x => !i.done.includes(x)); const isEmail = k === 0 && /escalation email/i.test(i.steps[0]);
    const act = k === 0 ? (isEmail ? <Button variant="primary" size="lg" onClick={() => { const v = (document.getElementById('fix-email') as HTMLInputElement).value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v === j.config.contact) return toast('Enter the new support address.', 'error'); patchProject(j.id, x => { x.config.contact = v; x.issues.find(y => y.id === i.id)!.done.push(i.steps[0]); }); toast('Escalation email updated'); }}>Save the new address</Button>
      : <Button variant="primary" size="lg" onClick={() => patchProject(j.id, x => { x.issues.find(y => y.id === i.id)!.done.push(i.steps[0]); })}>It’s fixed</Button>)
      : k === 1 ? <Button variant="primary" size="lg" onClick={() => feedback(healthCheck(j.id, i.id))}>Run the health check</Button>
      : <Button variant="primary" size="lg" onClick={() => feedback(resolveIssue(j.id, i.id))}>Mark resolved</Button>;
    return <StepFrame {...F} title={i.title} lede={i.detail} help={{ prompt: 'Get help resolving this issue', kinds: ['consultation'] }} primary={act}>
      <div className="item-list">{i.steps.map((st, n) => <div key={st} className="item" style={{ opacity: n > k ? .55 : 1 }}><span className="jdot" style={i.done.includes(st) ? { background: 'var(--green)', borderColor: 'var(--green)', color: '#fff' } : n === k ? { background: 'var(--grad)', border: 0, color: '#fff' } : undefined}>{i.done.includes(st) ? <Check size={12} /> : n + 1}</span><div className="item-text"><strong>{st}</strong></div></div>)}</div>
      {isEmail && <div className="hero-card"><label className="field"><span>New escalation email</span><input id="fix-email" className="input" defaultValue={j.config.contact} /></label><FillDemo onFill={() => { (document.getElementById('fix-email') as HTMLInputElement).value = 'support@harborhome.example'; }} /></div>}
    </StepFrame>;
  }

  if (step === 'grow') {
    const notes = p.journey?.notes ?? []; const demand = l.orderDemand ?? 0;
    const expansions = s.proposals.filter(x => x.expandsProjectId === j.id);
    const expand = () => {
      const pid = startOpportunity(c.id, j.id);
      setDiscovery(pid, dd => { dd.problems.unshift({ id: uid('pb'), text: `${demand} conversations asked “where is my order?” and had to go to staff.`, source: `${j.name} usage`, on: true }); if (!dd.systems.includes('Shopify')) dd.systems.push('Shopify'); });
      toast('New opportunity started — the live solution is untouched'); go(`clients/${c.id}/o/${pid}/discovery/business`);
    };
    return <StepFrame {...F} title="Grow the account" lede="Use real evidence from the live solution. No upsell without a reason." help={{ prompt: 'How do I pitch an expansion?', kinds: [] }}
      primary={demand > 0 && !issues.length && !expansions.length ? <Button variant="primary" size="lg" icon={<TrendingUp size={16} />} onClick={expand}>Explore this opportunity</Button>
        : <Button variant="primary" size="lg" disabled={!fb.trim()} onClick={() => { setJourney(p.id, x => { (x.notes ??= []).push({ id: uid('n'), text: fb.trim(), date: new Date().toISOString() }); }); setFb(''); toast('Feedback saved'); }}>Save client feedback</Button>}>
      {demand > 0 && <div className={`hero-card ${issues.length || expansions.length ? '' : 'vivid'}`}><span className="muted">Evidence from usage</span><div className="mid-number">{demand} unanswered order questions</div><span>Adding an authorized Shopify order lookup could answer them directly.{issues.length ? ' Fix the open issue first.' : ''}</span></div>}
      {expansions.map(x => <a key={x.id} className="item" href={href(journeyLink(x))}><span className="item-icon"><TrendingUp size={18} /></span><div className="item-text"><strong>{x.title}</strong><small>Expansion in progress — live solution unchanged</small></div></a>)}
      <div className="hero-card"><strong>Client feedback</strong><textarea className="input textarea" rows={2} placeholder={`What has ${c.name} said about it?`} value={fb} onChange={e => setFb(e.target.value)} aria-label="Client feedback" />
        {notes.map(n => <div key={n.id} className="row" style={{ alignItems: 'flex-start' }}><Users size={14} /><span><small className="subtle">{day(n.date)}</small><br />{n.text}</span></div>)}</div>
      <div className="item"><span className="item-icon"><Hammer size={18} /></span><div className="item-text"><strong>Renewal</strong><span className="muted">Support renews monthly at {usd(p.pricing.maintenanceFee)}. Review it with {c.name} each quarter.</span></div></div>
    </StepFrame>;
  }
  return null;
}
const getStoreStage = (id: string) => getStore().projects.find(x => x.id === id)?.stage;
