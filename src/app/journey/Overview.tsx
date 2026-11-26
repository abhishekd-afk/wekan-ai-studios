import { ArrowRight, Building2, Plus } from 'lucide-react';
import { useStore } from '../../lib/store';
import { go, href } from '../../lib/router';
import { me } from '../../lib/actions';
import { STAGES, journeyLink, resumePoint, stageDef, stageState, stateLabel } from '../../lib/journey';
import { economics } from '../../lib/economics';
import { usd } from '../../lib/format';
import { Button } from '../../ui';

const weight: Record<string, number> = { attention: 4, current: 3, waiting: 2 };

/** Home: one thing to do next, then the pipeline at a glance. */
export function Overview() {
  const s = useStore(); const user = me(s)!; const org = s.orgs.find(o => o.id === s.session.orgId)!;
  const clients = s.clients.filter(c => c.orgId === org.id && c.status === 'active');
  const opps = s.proposals.filter(p => p.orgId === org.id && p.status !== 'declined').map(p => { const r = resumePoint(s, p); return { p, r, st: stageState(s, p, r.stage), c: s.clients.find(c => c.id === p.clientId)! }; });
  const todo = opps.filter(x => weight[x.st]).sort((a, b) => weight[b.st] - weight[a.st] || b.p.updated.localeCompare(a.p.updated));
  const next = todo[0];
  const hour = new Date().getHours(); const hi = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const pipeline = opps.filter(x => !['build', 'launch', 'maintain'].includes(x.r.stage));
  const value = pipeline.reduce((n, x) => n + x.p.pricing.price, 0);
  const live = s.projects.filter(j => j.orgId === org.id && j.stage === 'live').length;
  return <div className="stack-lg" style={{ maxWidth: 880 }}>
    <div><p className="muted" style={{ fontWeight: 700 }}>{org.name}</p><h1 className="hello">{hi}, {user.name.split(' ')[0]}.</h1></div>
    {!clients.length ? <div className="nextup"><small>Let’s get started</small><h2 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.03em' }}>Add a client you already work with</h2>
      <span style={{ opacity: .9 }}>We’ll help you find something valuable to sell them — and do most of the research for you.</span>
      <div><Button variant="primary" size="lg" icon={<Plus size={16} />} onClick={() => go('clients?add')}>Add your first client</Button></div></div>
      : next ? <div className="nextup"><small>Next up · {next.c.name} · {stateLabel[next.st]}</small>
        <h2 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.03em' }}>{next.st === 'attention' ? (next.r.stage === 'maintain' ? 'Fix the live solution' : 'Review what changed') : next.st === 'waiting' ? 'Follow up with the client' : `${stageDef(next.r.stage).title}: keep going`}</h2>
        <span style={{ opacity: .9 }}>{next.p.title}</span>
        <div><Button variant="primary" size="lg" onClick={() => go(journeyLink(next.p, next.r.stage, next.r.step))}>Continue <ArrowRight size={16} /></Button></div></div>
      : <div className="nextup"><small>All caught up</small><h2 style={{ fontSize: 30, fontWeight: 800 }}>Find your next opportunity</h2><div><Button variant="primary" size="lg" onClick={() => go('clients')}>Open clients</Button></div></div>}

    {clients.length > 0 && <div className="grid-3">
      <a className="hero-card" href={href('clients')}><span className="muted">Clients</span><div className="mid-number">{clients.length}</div></a>
      <div className="hero-card"><span className="muted">In the pipeline</span><div className="mid-number">{usd(value)}</div><small className="subtle">{pipeline.length} open opportunit{pipeline.length === 1 ? 'y' : 'ies'}</small></div>
      <a className="hero-card" href={href('projects')}><span className="muted">Live solutions</span><div className="mid-number">{live}</div></a>
    </div>}

    {opps.length > 0 && <section className="stack-sm"><h2 className="section-title">Your opportunities</h2>
      {opps.sort((a, b) => (weight[b.st] ?? 0) - (weight[a.st] ?? 0)).slice(0, 6).map(({ p, r, st, c }) => <a key={p.id} className="opp-card" href={href(journeyLink(p, r.stage, r.step))}>
        <div className="row-between wrap"><span><strong style={{ fontSize: 16 }}>{c.name}</strong> <span className="muted">· {p.title.replace(` for ${c.name}`, '')}</span></span><span className={st === 'attention' ? 'assume' : st === 'done' ? 'fact' : 'prepared'}>{stageDef(r.stage).title} · {stateLabel[st]}</span></div>
        <div className="journey-bar">{STAGES.map(x => <i key={x.id} className={stageState(s, p, x.id)} />)}</div>
        <small className="subtle">{usd(p.pricing.price)} · you keep {usd(economics(p.pricing).profit)}</small>
      </a>)}</section>}
    {clients.length > 0 && !opps.length && <div className="hero-card"><Building2 /><strong>No opportunities yet</strong><span className="muted">Open a client and start discovery.</span></div>}
  </div>;
}
