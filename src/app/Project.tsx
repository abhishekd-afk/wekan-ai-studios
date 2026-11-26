import { useEffect, useState } from 'react';
import { Activity as Pulse, ArrowRight, Check, CircleAlert, ExternalLink, KeyRound, Plus, TrendingUp, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { go, href } from '../lib/router';
import { completeBuild, completeSetup, confirmResources, logActivity, createProposal, deployBlocker, deployDuration, editProposal, finishDeploy, goLive, healthCheck, patchProject, reportIssue, resolveIssue, runTests, setupMissing, startDeploy, verifyRelease } from '../lib/actions';
import { accepted, awaitingReacceptance, configFields, openIssues, projectStageLabel } from '../lib/model';
import { ago, day, uid, usd } from '../lib/format';
import { deliveryHelp, deliveryLabel, templateById } from '../lib/templates';
import { Badge, Button, Callout, Card, FillDemo, Input, Modal, PageHeader, Simulated, Textarea, Toggle, feedback, toast } from '../ui';
import type { Project, ProjectStage } from '../lib/types';
import { ActionBar } from './Workspace';
import { AssistanceModal, RequestCard } from './Assistance';
import { NotFound } from './NotFound';

const stages: ProjectStage[] = ['setup', 'build', 'test', 'deploy', 'live'];
const docs = [{ label: 'NitroStack SDK', url: 'https://docs.nitrostack.ai/docs/getting-started/overview' }, { label: 'Studio — inspect and test', url: 'https://docs.nitrostack.ai/docs/studio/overview' }, { label: 'NitroCloud deployment', url: 'https://docs.nitrostack.ai/docs/cloud/overview' }];

export function ProjectDetail({ id }: { id: string }) {
  const s = useStore(); const j = s.projects.find(x => x.id === id && x.orgId === s.session.orgId);
  const [help, setHelp] = useState<'' | 'consultation' | 'implementation'>('');
  if (!j) return <NotFound what="project" back="projects" />;
  const c = s.clients.find(x => x.id === j.clientId)!; const p = s.proposals.find(x => x.id === j.proposalId)!;
  const idx = stages.indexOf(j.stage);
  const requests = s.requests.filter(r => r.projectId === j.id);
  const ctx = `Client: ${c.name}\nProject: ${j.name}\nDelivery: ${deliveryLabel[j.delivery]}\nStage: ${projectStageLabel[j.stage]}\nIntegrations: ${p.integrations.map(i => i.name).join(', ') || 'none'}${j.tests ? `\nLatest tests: ${j.tests.results.filter(r => !r.ok).map(r => r.name + ' — ' + r.detail).join('; ') || 'all passed'}` : ''}${j.deploy?.error ? `\nDeploy error: ${j.deploy.error}` : ''}`;
  return <>
    <PageHeader crumbs={[{ label: 'Projects', to: 'projects' }, { label: j.name }]} title={j.name}
      meta={<><a href={href(`clients/${c.id}`)}>{c.name}</a><Badge>{deliveryLabel[j.delivery]}</Badge><a href={href(`proposals/${p.id}`)}>Proposal · agreement v{p.agreements.filter(a => a.accepted).slice(-1)[0]?.version ?? '—'}</a>{j.stage === 'live' && <Badge tone={openIssues(j).length ? 'red' : 'green'} dot>{openIssues(j).length ? 'Needs attention' : 'Live'}</Badge>}</>}
 />
    {j.stage !== 'live' && <div className="stage-track" role="list">{stages.filter(st => st !== 'build' || j.delivery !== 'one-click').map(st => { const i = stages.indexOf(st); return <div role="listitem" key={st} className={i < idx ? 'done' : i === idx ? 'current' : ''} aria-current={i === idx ? 'step' : undefined}>{i < idx && <Check size={14} />}{projectStageLabel[st]}</div>; })}</div>}
    {awaitingReacceptance(p) && <div style={{ marginBottom: 20 }}><Callout tone="warning" title="Waiting for the client to accept updated terms" action={<Button size="sm" onClick={() => go(`proposals/${p.id}/agreement`)}>Open agreement</Button>}>Setup, build and testing can continue. Deployment is blocked until the new agreement version is accepted.</Callout></div>}
    {!accepted(p) && !awaitingReacceptance(p) && <div style={{ marginBottom: 20 }}><Callout tone="error" title="No accepted agreement">Deployment is blocked until the client accepts the agreement.</Callout></div>}
    {p.review?.outcome === 'conditions' && j.stage !== 'live' && <div style={{ marginBottom: 20 }}><Callout title="Conditions from the technical review">{p.review.conditions}</Callout></div>}
    <div className="detail">
      <div className="stack-lg">
        {j.stage === 'setup' && <Setup j={j} />}
        {j.stage === 'build' && <Build j={j} />}
        {j.stage === 'test' && <Tests j={j} />}
        {j.stage === 'deploy' && <Deploy j={j} onHelp={() => setHelp('consultation')} />}
        {j.stage === 'live' && <Live j={j} />}
        {requests.length > 0 && <section className="stack-sm"><h2 className="section-title">Assistance</h2>{requests.map(r => <RequestCard key={r.id} r={r} />)}</section>}
      </div>
      <aside className="aside">
        <Card title="Delivery"><p className="muted" style={{ fontSize: 13 }}>{j.stage === 'live' ? `Simulated release since ${day(j.live!.since)}. Delivered as ${deliveryLabel[j.delivery].toLowerCase()}.` : deliveryHelp[j.delivery]}</p></Card>
        <Card title="Get help"><div className="stack-sm">
          <Button onClick={() => setHelp('consultation')}>Developer consultation</Button><p className="subtle" style={{ fontSize: 12.5 }}>Advice on architecture, failures or troubleshooting.</p>
          <Button onClick={() => setHelp('implementation')}>Implementation help</Button><p className="subtle" style={{ fontSize: 12.5 }}>A partner builds part or all of it for a quoted fee.</p>
        </div></Card>
        <Card title="Documentation"><div className="stack-sm"><a className="text-link" href={href(`clients/${c.id}/documents`)}>Client briefs and documents</a>{docs.map(d => <a key={d.url} className="text-link row" style={{ fontSize: 13 }} href={d.url} target="_blank" rel="noreferrer">{d.label}<ExternalLink size={12} /></a>)}</div></Card>
      </aside>
    </div>
    <ActionBar back={`clients/${c.id}`}><StageAction j={j} /></ActionBar>
    {help && <AssistanceModal open onClose={() => setHelp('')} kind={help} clientId={c.id} projectId={j.id} topic={`${help === 'consultation' ? 'Help' : 'Build'}: ${j.name}`} context={ctx}
      defaultQuestion={help === 'consultation' ? (j.deploy?.status === 'failed' ? 'Our deployment failed at the health check. What should we check?' : 'We’d like a second opinion on our setup before testing.') : 'Please quote for building the integration and core features; we’ll handle configuration and client testing.'} />}
  </>;
}

function StageAction({ j }: { j: Project }) {
  switch (j.stage) {
    case 'setup': return <Button variant="primary" onClick={() => feedback(completeSetup(j.id))}>Complete setup</Button>;
    case 'build': return <Button variant="primary" onClick={() => feedback(completeBuild(j.id))}>Mark build complete</Button>;
    case 'test': return <Button variant="primary" onClick={() => feedback(runTests(j.id))}>Run tests</Button>;
    case 'deploy': return j.deploy?.status === 'done' ? (!j.releaseCheck?.functional || !j.releaseCheck.access ?
      <Button variant="primary" disabled={Boolean(deployBlocker(j))} onClick={() => feedback(verifyRelease(j.id))}>{j.releaseCheck?'Retry verification':'Verify deployment'}</Button> : <Button variant="primary" disabled={Boolean(deployBlocker(j))} onClick={() => feedback(goLive(j.id))}>Go live <ArrowRight size={15} /></Button>)
      : <Button variant="primary" disabled={Boolean(deployBlocker(j))} loading={j.deploy?.status === 'running'} onClick={() => feedback(startDeploy(j.id))}>{j.deploy?.status === 'failed' ? 'Retry deployment' : 'Deploy to NitroCloud'}</Button>;
    case 'live': return openIssues(j).length ? <Button variant="primary" onClick={() => document.getElementById('issues')?.scrollIntoView({ behavior: 'smooth' })}>Resolve issue</Button> : <Button onClick={() => feedback(healthCheck(j.id))} icon={<Pulse size={15} />}>Run health check</Button>;
  }
}

/* ---------- Setup ---------- */
function Setup({ j }: { j: Project }) {
  const s = useStore(); const p = s.proposals.find(x => x.id === j.proposalId)!; const c = s.clients.find(x => x.id === j.clientId)!;
  const contacts = s.contacts.filter(x => x.clientId === c.id);
  const [auth, setAuth] = useState<string | null>(null); const [approved, setApproved] = useState(false);
  const missing = setupMissing(j);
  const int = p.integrations.find(i => i.id === auth);
  const fill = () => patchProject(j.id, x => { x.config = { name: `${c.name.split(/[ &]/)[0]} Helper`, contact: contacts[0]?.email || `support@${c.website.replace(/^https?:\/\//, '') || 'client.example'}`, tone: 'Warm and concise' }; x.owner = contacts.find(k => k.primary)?.name ?? contacts[0]?.name ?? 'Client owner'; if (x.delivery !== 'one-click') x.repo = `https://github.com/${s.orgs.find(o => o.id === x.orgId)?.slug ?? 'agency'}/${c.name.toLowerCase().replace(/[^a-z]+/g, '-')}-assistant`; });
  return <>
    <div className="row-between"><p className="muted">{missing.length ? `${missing.length} item${missing.length > 1 ? 's' : ''} left: ${missing.join(', ')}.` : 'Setup is complete.'}</p><FillDemo onFill={fill} /></div>
    <Card title="Implementation resources"><p className="muted">Choose the foundation for the agreed scope.</p>
      {p.templateId && <p><a className="text-link" href={href('templates/'+p.templateId)}>{templateById(p.templateId)?.name}</a> · candidate template</p>}
      <label className="field"><span>Implementation approach</span><select className="input" value={j.resources??''} onChange={e=>{if(e.target.value)feedback(confirmResources(j.id,e.target.value as 'reuse'|'custom'));}}>
        <option value="" disabled>Choose an approach</option>{p.templateId&&<option value="reuse">Reuse recommended template</option>}<option value="custom">Use a custom implementation</option>
      </select></label>
    </Card>
    <Card title="Client authorization"  action={<Simulated />}>
      {p.integrations.length ? <div className="stack-sm">{p.integrations.map(i => { const ok = j.authorized.includes(i.id); return <div key={i.id} className="row-between"><div><strong style={{ fontWeight: 500, fontSize: 13.5 }}>{i.name}</strong><p className="subtle" style={{ fontSize: 12.5 }}>{i.authorization}</p></div>
        {ok ? <Badge tone="green"><Check size={12} />Authorized</Badge> : <Button size="sm" icon={<KeyRound size={14} />} onClick={() => { setApproved(false); setAuth(i.id); }}>Request access</Button>}</div>; })}</div> : <p className="muted">No client systems to connect.</p>}
    </Card>
    <Card title="Configuration"><div className="stack">{configFields(j).map(f => <Input key={`${f.key}:${j.config[f.key] ?? ''}`} label={f.label} placeholder={f.placeholder} defaultValue={j.config[f.key] ?? ''} onBlur={e => patchProject(j.id, x => { x.config[f.key] = e.target.value; })} />)}</div></Card>
    {j.delivery !== 'one-click' && <Card title="Code repository"><Input label="Repository URL" placeholder="https://github.com/your-agency/client-project" defaultValue={j.repo} key={j.repo} onBlur={e => patchProject(j.id, x => { x.repo = e.target.value.trim(); })} hint="GitHub, GitLab or Bitbucket. Your team builds with the NitroStack SDK from the template starter." error={j.repo && !/^https:\/\/(github\.com|gitlab\.com|bitbucket\.org)\/[\w.-]+\/[\w.-]+/.test(j.repo) ? 'Enter a full repository URL, e.g. https://github.com/org/repo' : undefined} /></Card>}
    <Card title="Ownership"><Input label="Client-side owner" list="owners" placeholder="Who at the client owns this solution?" defaultValue={j.owner} key={j.owner} onBlur={e => patchProject(j.id, x => { x.owner = e.target.value.trim(); })} hint="Receives escalations and approves changes." />
      <datalist id="owners">{contacts.map(k => <option key={k.id} value={k.name} />)}</datalist></Card>
    <Modal open={Boolean(int)} onClose={() => setAuth(null)} title={`Connect ${int?.name}`} description="In a live product the client signs in and approves access. Here, record that they did."
      footer={<><Simulated>No external system is contacted</Simulated><span className="grow" /><Button variant="ghost" onClick={() => setAuth(null)}>Cancel</Button><Button variant="primary" disabled={!approved} onClick={() => { patchProject(j.id, x => { x.authorized.push(int!.id); }); toast(`${int!.name} authorized`); setAuth(null); }}>Record authorization</Button></>}>
      <p className="muted">{int?.authorization}.</p>
      <label className="check"><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} />The client approved access with the minimum permissions needed</label>
    </Modal>
  </>;
}

/* ---------- Build ---------- */
function Build({ j }: { j: Project }) {
  const [name, setName] = useState('');
  const done = j.tasks.filter(t => t.done).length;
  return <Card title={`Build tasks · ${done}/${j.tasks.length}`}>
    <div>{j.tasks.map(t => <label key={t.id} className="feature-row" style={{ cursor: 'pointer' }}><span className="fname"><input type="checkbox" checked={t.done} onChange={() => patchProject(j.id, x => { const k = x.tasks.find(y => y.id === t.id)!; k.done = !k.done; })} style={{ accentColor: 'var(--text)' }} />{t.name}</span>
      <button className="icon-btn" aria-label={`Remove ${t.name}`} onClick={e => { e.preventDefault(); patchProject(j.id, x => { x.tasks = x.tasks.filter(y => y.id !== t.id); }); }}><X size={14} /></button></label>)}</div>
    <div className="row" style={{ marginTop: 12 }}><input className="input" placeholder="Add a task" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && name.trim()) { patchProject(j.id, x => { x.tasks.push({ id: uid('t'), name: name.trim(), done: false }); }); setName(''); } }} aria-label="New task" />
      <Button icon={<Plus size={14} />} onClick={() => { if (name.trim()) { patchProject(j.id, x => { x.tasks.push({ id: uid('t'), name: name.trim(), done: false }); }); setName(''); } }}>Add</Button></div>
    {done < j.tasks.length && <button className="text-link" style={{ marginTop: 12, fontSize: 13 }} onClick={() => patchProject(j.id, x => { x.tasks.forEach(t => { t.done = true; }); })}>Mark all done (demo)</button>}
  </Card>;
}

/* ---------- Tests ---------- */
function Tests({ j }: { j: Project }) {
  const [fixing, setFixing] = useState(false);
  return <>
    {fixing && <><Callout title="Fix it here, then run the tests again" action={<Button size="sm" variant="ghost" onClick={() => setFixing(false)}>Done</Button>} /><Setup j={j} /></>}
    {!j.tests ? <Card><div className="empty"><h3>Ready to test</h3><p>Runs sample scenarios against the client’s systems and checks the escalation path.</p></div></Card>
      : <Card title={`Test results · ${day(j.tests.date)}`} action={j.tests.results.every(r => r.ok) ? <Badge tone="green">Passed</Badge> : <Badge tone="red">{j.tests.results.filter(r => !r.ok).length} failed</Badge>}>
        <div>{j.tests.results.map(r => <div key={r.name} className="test-row">{r.ok ? <Check size={16} className="ok" /> : <CircleAlert size={16} className="bad" />}<div style={{ flex: 1 }}><strong style={{ fontWeight: 500 }}>{r.name}</strong><p className="muted" style={{ fontSize: 13 }}>{r.detail}</p>
          {!r.ok && r.fix && <div style={{ marginTop: 6 }}>{r.fix === 'authorize' || r.fix === 'config' ? <Button size="sm" onClick={() => setFixing(true)}>{r.fix === 'authorize' ? 'Fix access' : 'Fix configuration'}</Button> : null}</div>}</div></div>)}</div>
      </Card>}
    <Card title="Simulation controls" action={<Simulated />}><Toggle checked={j.simulateFailure.tests} onChange={v => patchProject(j.id, x => { x.simulateFailure.tests = v; })} label="Make the next test run fail" description="Demonstrates failure and recovery." /></Card>
  </>;
}

/* ---------- Deploy ---------- */
const deploySteps = ['Packaging MCP server', 'Uploading build to NitroCloud', 'Provisioning environment and variables', 'Health check', 'Assigning URL'];
function Deploy({ j, onHelp }: { j: Project; onHelp: () => void }) {
  const s = useStore(); const c = s.clients.find(x => x.id === j.clientId)!; const org = s.orgs.find(o => o.id === j.orgId)!;
  const [, tick] = useState(0);
  const d = j.deploy;
  useEffect(() => {
    if (d?.status !== 'running') return;
    const t = setInterval(() => { tick(n => n + 1); if (Date.now() - new Date(d.started).getTime() >= deployDuration) { finishDeploy(j.id); clearInterval(t); } }, 300);
    return () => clearInterval(t);
  }, [d?.status, d?.started, j.id]);
  const elapsed = d ? Date.now() - new Date(d.started).getTime() : 0;
  const step = d?.status === 'running' ? Math.min(4, Math.floor(elapsed / (deployDuration / 5))) : d?.status === 'failed' ? 3 : 5;
  const block = deployBlocker(j);
  return <>
    <Card title="Before deploying"><div className="stack-sm">
      <div className="row"><Check size={15} style={{ color: 'var(--green)' }} />Tests passed</div>
      <label className="check"><input type="checkbox" checked={j.ownerConfirmed} onChange={e => patchProject(j.id, x => { x.ownerConfirmed = e.target.checked; })} /><span>{j.owner || 'The client owner'} at {c.name} owns the solution and its accounts; {org.name} supports it under the agreement.</span></label>
      {block && <p className="subtle" style={{ fontSize: 13 }}>{block}</p>}
    </div></Card>
    {d && <Card title={d.status === 'done' ? 'Deployed' : d.status === 'failed' ? 'Deployment failed' : 'Deploying…'} action={<Simulated>Simulated NitroCloud</Simulated>}>
      <div className="deploy-log">{deploySteps.map((label, i) => <div key={label} className={i < step ? 'ok' : d.status === 'failed' && i === 3 ? 'err' : i === step && d.status === 'running' ? '' : 'dim'}>{i < step ? '✓' : d.status === 'failed' && i === 3 ? '✕' : i === step && d.status === 'running' ? '›' : '·'} {label}</div>)}
        {d.status === 'done' && <div className="ok">→ {d.url}</div>}</div>
      {d.status === 'failed' && <div className="stack-sm" style={{ marginTop: 12 }}><Callout tone="error" title="Health check timed out">{d.error} Your configuration and test results are kept.</Callout><div><Button variant="ghost" onClick={onHelp}>Ask a developer</Button></div></div>}
      {d.status === 'done' && <p className="muted" style={{ marginTop: 10, fontSize: 13 }}>Simulated endpoint {d.url}. Verify the client experience and approved access before going live.</p>}
      {d.attempts > 1 && <p className="subtle" style={{ fontSize: 12.5, marginTop: 6 }}>Attempt {d.attempts}</p>}
    </Card>}
    {d?.status==='done'&&<Card title="Post-deployment verification" action={<Simulated />}>
      <p>{j.releaseCheck ? (j.releaseCheck.functional&&j.releaseCheck.access?'Client workflow and authorized access passed.':'The simulated client workflow failed. Check configuration in NitroCloud and retry verification.'):'Check one intended user workflow and confirm authorized system access against the deployed environment.'}</p>
      {(!j.releaseCheck?.functional||!j.releaseCheck.access)&&<Toggle checked={!!j.simulateFailure.verify} onChange={v=>patchProject(j.id,x=>{x.simulateFailure.verify=v;})} label="Make the next verification fail" />}
    </Card>}
    <Card title="Prefer to deploy yourself?"><p className="muted" style={{ fontSize: 13 }}>Push the repository and deploy from the NitroCloud dashboard (repository or ZIP), then add environment variables for the client’s keys. <a className="text-link" href="https://docs.nitrostack.ai/docs/cloud/overview" target="_blank" rel="noreferrer">NitroCloud guide</a></p></Card>
    <Card title="Simulation controls" action={<Simulated />}><Toggle checked={j.simulateFailure.deploy} onChange={v => patchProject(j.id, x => { x.simulateFailure.deploy = v; })} label="Make the next deployment fail" description="Fails once at the health check; retry succeeds." /></Card>
  </>;
}

/* ---------- Live ---------- */
function Live({ j }: { j: Project }) {
  const s = useStore(); const c = s.clients.find(x => x.id === j.clientId)!; const org = s.orgs.find(o => o.id === j.orgId)!; const p = s.proposals.find(x => x.id === j.proposalId)!;
  const l = j.live!; const issues = openIssues(j); const resolved = j.issues.filter(i => i.resolved);
  const [reporting, setReporting] = useState(false); const [ri, setRi] = useState({ title: '', detail: '' });
  const expansions = s.proposals.filter(x => x.expandsProjectId === j.id);
  const over = l.monthlyCost > l.budget;
  const t = templateById(j.templateId);
  const orderDemand = l.orderDemand ?? 0;
  const expand = () => {
    if (!orderDemand || issues.length || expansions.length) return;
    const r = createProposal({ clientId: c.id, templateId: null, source: 'expansion', title: `Order-status answers for ${j.config.name || j.name}`, problem: `${orderDemand} conversations in the simulated baseline asked “where is my order?” and had to be handed to staff.`, expandsProjectId: j.id });
    const pid = feedback(r); if (!pid) return;
    editProposal(pid, d => {
      d.outcome = `${c.name}'s customers get order status instantly instead of waiting for staff.`;
      d.features = [{ id: uid('f'), name: 'Shopify order lookup tool', hours: 8 }, { id: uid('f'), name: 'Customer verification (order number + email)', hours: 4 }, { id: uid('f'), name: 'Order-status answers in the existing assistant', hours: 6 }, { id: uid('f'), name: 'Testing and release', hours: 3 }];
      d.integrations = [{ id: 'shopify', name: 'Shopify Admin API', readiness: 'documented', authorization: 'Store owner installs a custom app with read access to orders' }];
      d.pricing.value = { volume: orderDemand, share: 90, minutes: 8, rate: 30 };
      d.pricing.monthlyRunning = 15; d.pricing.maintenanceFee = 0; d.pricing.maintenanceHours = 0;
      d.pricing.price = Math.ceil((21 * d.pricing.hourlyCost) / (1 - d.pricing.targetMargin / 100) / 50) * 50;
    }, 'Expansion drafted');
    go(`proposals/${pid}`);
  };
  return <>
    <div className="grid-3">
      <Card><div className="stack-sm"><span className="eyebrow">Health</span><span className={`health ${l.health}`}><i />{l.health === 'healthy' ? 'Healthy' : 'Degraded'}</span><span className="subtle" style={{ fontSize: 12.5 }}>Checked {ago(l.lastCheck)}</span></div></Card>
      <Card><div className="stack-sm"><span className="eyebrow">Usage</span><span style={{ fontSize: 22, fontWeight: 600 }}>{l.usage.toLocaleString()}</span><span className="subtle" style={{ fontSize: 12.5 }}>{l.usageLabel}</span></div></Card>
      <Card><div className="stack-sm"><span className="eyebrow">Running cost this month</span><span style={{ fontSize: 22, fontWeight: 600, color: over ? 'var(--red)' : undefined }}>{usd(l.monthlyCost)} <span className="subtle" style={{ fontSize: 13, fontWeight: 400 }}>of {usd(l.budget)}</span></span><div className={`meter ${over ? 'over' : ''}`}><i style={{ width: `${Math.min(100, l.monthlyCost / Math.max(1, l.budget) * 100)}%` }} /></div>{over && <span style={{ fontSize: 12.5, color: 'var(--red)' }}>{usd(l.monthlyCost - l.budget)} over the agreed estimate</span>}</div></Card>
    </div>
    {over && !issues.length && <Callout tone="warning" title={`Running cost is ${usd(l.monthlyCost - l.budget)} over the agreed ${usd(l.budget)} estimate`}
      action={<div className="row"><Button size="sm" onClick={() => { logActivity({ clientId: c.id, kind: 'note', title: 'Usage overage to review', body: `This month's hosting and AI usage was ${usd(l.monthlyCost)} against the ${usd(l.budget)} estimate. Review usage, model and configuration before updating the estimate.` }); toast('Cost review note added to client activity'); }}>Log cost review note</Button><Button size="sm" variant="ghost" onClick={() => go(`proposals/${p.id}/pricing`)}>Revise the estimate</Button></div>}>
      Compare request volume, model and configuration before changing the estimate. A new recurring fee requires client acceptance.</Callout>}
    <section id="issues" className="stack-sm"><div className="row-between"><h2 className="section-title" style={{ margin: 0 }}>Issues</h2><Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => setReporting(true)}>Report issue</Button></div>
      {issues.map(i => <div key={i.id} className="card" style={{ borderColor: '#f5c6c6' }}><div className="card-body stack">
        <div className="row-between"><strong>{i.title}</strong><Badge tone="red">{i.severity === 'high' ? 'High' : 'Medium'} · opened {ago(i.opened)}</Badge></div>
        <p className="muted" style={{ fontSize: 13.5 }}>{i.detail}</p>
        <ol style={{ listStyle: 'none', padding: 0, margin: 0 }} className="stack-sm">{i.steps.map((st, n) => { const done = i.done.includes(st); const next = !done && i.steps.slice(0, n).every(x => i.done.includes(x)); return <li key={st} className="row" style={{ alignItems: 'flex-start', opacity: done || next ? 1 : .55 }}>
          <span className="step-dot" style={done ? { background: 'var(--text)', color: '#fff', borderColor: 'var(--text)' } : undefined}>{done ? <Check size={12} /> : n + 1}</span>
          <div style={{ flex: 1 }}><span>{st}</span>
            {next && n === 0 && /escalation email/i.test(st) && <div className="row" style={{ marginTop: 8 }}><input className="input" style={{ maxWidth: 280 }} defaultValue={j.config.contact} id={`fix-${i.id}`} aria-label="Escalation email" /><Button size="sm" onClick={() => { const v = (document.getElementById(`fix-${i.id}`) as HTMLInputElement).value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v === j.config.contact) return toast('Enter the new, valid support address.', 'error'); patchProject(j.id, x => { x.config.contact = v; x.issues.find(y => y.id === i.id)!.done.push(st); }); toast('Escalation email updated'); }}>Save</Button><FillDemo onFill={() => { (document.getElementById(`fix-${i.id}`) as HTMLInputElement).value = 'support@harborhome.example'; }} /></div>}
            {next && n === 0 && !/escalation email/i.test(st) && <div style={{ marginTop: 8 }}><Button size="sm" onClick={() => patchProject(j.id, x => { x.issues.find(y => y.id === i.id)!.done.push(st); })}>Mark done</Button></div>}
            {next && n === 1 && <div style={{ marginTop: 8 }}><Button size="sm" onClick={() => feedback(healthCheck(j.id, i.id))}>Run health check</Button></div>}
            {next && n === 2 && <div style={{ marginTop: 8 }}><Button size="sm" variant="primary" onClick={() => feedback(resolveIssue(j.id, i.id))}>Mark resolved</Button></div>}
          </div></li>; })}</ol>
      </div></div>)}
      {!issues.length && <p className="muted" style={{ fontSize: 13.5 }}>No open issues.{resolved.length > 0 && ` ${resolved.length} resolved.`}</p>}
    </section>
    <Card title="Growth opportunities" action={<TrendingUp size={15} className="subtle" />}>
      {expansions.length > 0 && <div className="stack-sm" style={{ marginBottom: 12 }}>{expansions.map(x => <a key={x.id} href={href(`proposals/${x.id}`)} className="row-between text-link"><span>{x.title}</span><ArrowRight size={14} /></a>)}</div>}
      {orderDemand > 0 && !issues.length && !expansions.length ? <div className="stack-sm"><p style={{ fontSize: 13.5 }}><strong>Answer order-status questions.</strong> {orderDemand} conversations in the simulated baseline asked for order status and had to go to staff. Evaluate an authorized Shopify order lookup and verify customer identity.</p><div><Button variant="primary" onClick={expand}>Draft expansion proposal</Button></div></div>
        : !expansions.length && <p className="muted" style={{ fontSize: 13.5 }}>{l.usage < 200 ? 'Not enough usage yet to justify an expansion. Check back after a month of real conversations.' : `Usage is healthy. Review the conversation log with ${c.name} for repeated unanswered questions before proposing more.`}</p>}
    </Card>
    <Card title="Who does what"><dl className="kv"><div><dt>{org.name}</dt><dd>Monitoring, fixes, updates and monthly review ({usd(p.pricing.maintenanceFee)}/mo)</dd></div><div><dt>{c.name}</dt><dd>{j.owner || 'Owner'}: keeps help content and access current, approves changes</dd></div><div><dt>NitroStack</dt><dd>Hosting and platform availability on NitroCloud</dd></div></dl></Card>
    <Card title="Testing and deployment history" action={<Simulated />}>
      {j.tests&&<div className="stack-sm"><strong>Last test run · {day(j.tests.date)}</strong>{j.tests.results.map(r=><p key={r.name}>{r.ok?'✓':'✕'} {r.name} · {r.detail}</p>)}</div>}
      {j.releases?.map(r=><div key={r.version} className="row-between"><span>Version {r.version} · {r.status} · {day(r.date)} · {r.owner}</span><small>{r.verification ? (r.verification.access&&r.verification.functional?'Verified':'Verification failed') : r.detail}</small></div>)}
      {!j.releases?.length&&<p className="muted">Initial release recorded {day(l.since)}.</p>}
    </Card>
    <Card title="Release"><dl className="kv"><div><dt>URL</dt><dd><span className="mono">{l.url}</span></dd></div><div><dt>Live since</dt><dd>{day(l.since)}</dd></div><div><dt>Template</dt><dd>{t?.name ?? 'Custom'}</dd></div><div><dt>Escalations to</dt><dd>{j.config.contact || '—'}</dd></div></dl></Card>
    <Modal open={reporting} onClose={() => setReporting(false)} title="Report an issue" footer={<><Button variant="ghost" onClick={() => setReporting(false)}>Cancel</Button><Button variant="primary" onClick={() => { if (feedback(reportIssue(j.id, ri.title, ri.detail)) !== undefined) { setReporting(false); setRi({ title: '', detail: '' }); } }}>Log issue</Button></>}>
      <Input label="What’s wrong?" value={ri.title} onChange={e => setRi({ ...ri, title: e.target.value })} /><Textarea label="Details" optional value={ri.detail} onChange={e => setRi({ ...ri, detail: e.target.value })} />
    </Modal>
  </>;
}
