import { useState } from 'react';
import { Briefcase } from 'lucide-react';
import { useStore } from '../lib/store';
import { href } from '../lib/router';
import { openIssues, projectStageLabel } from '../lib/model';
import { ago } from '../lib/format';
import { deliveryLabel } from '../lib/templates';
import { Badge, ButtonLink, Empty, PageHeader, Segmented } from '../ui';
import { ClientLogo } from './Clients';

type F = 'delivery' | 'live' | 'all';
export function ProjectsPage() {
  const s = useStore();
  const all = s.projects.filter(p => p.orgId === s.session.orgId);
  const live = all.filter(p => p.stage === 'live'); const delivery = all.filter(p => p.stage !== 'live');
  const [f, setF] = useState<F>(delivery.length ? 'delivery' : 'live');
  const list = (f === 'all' ? all : f === 'live' ? live : delivery).sort((a, b) => openIssues(b).length - openIssues(a).length || b.created.localeCompare(a.created));
  const cols = 'minmax(0,2fr) minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) 90px';
  return <>
    <PageHeader title="Projects" description="Approved work being delivered, and solutions you maintain." />
    {all.length === 0 ? <div className="card"><Empty icon={<Briefcase size={20} />} title="No projects yet" action={<ButtonLink to="proposals" variant="primary">View proposals</ButtonLink>}>A project is created automatically when a client accepts a proposal’s agreement.</Empty></div> : <>
      <div className="toolbar"><Segmented value={f} onChange={setF} options={[{ value: 'delivery', label: 'In delivery', count: delivery.length }, { value: 'live', label: 'Live', count: live.length }, { value: 'all', label: 'All' }]} /></div>
      <div className="table">
        <div className="table-row table-head" style={{ gridTemplateColumns: cols }}><span>Project</span><span>Client</span><span>Status</span><span>Delivery</span><span>Started</span></div>
        {list.map(j => { const c = s.clients.find(x => x.id === j.clientId)!; const issues = openIssues(j).length; return <a key={j.id} href={href(`projects/${j.id}`)} className="table-row" style={{ gridTemplateColumns: cols }}>
          <span className="cell-main"><strong>{j.name}</strong></span>
          <span className="cell-main"><ClientLogo c={c} /><span className="cell-muted">{c.name}</span></span>
          <span>{j.stage === 'live' ? <Badge tone={issues ? 'red' : 'green'} dot>{issues ? 'Needs attention' : 'Live'}</Badge> : <Badge tone="blue" dot>{projectStageLabel[j.stage]}</Badge>}</span>
          <span className="cell-muted">{deliveryLabel[j.delivery]}</span><span className="cell-muted">{ago(j.created)}</span></a>; })}
        {!list.length && <div className="table-row"><span className="muted">Nothing here.</span></div>}
      </div></>}
  </>;
}
