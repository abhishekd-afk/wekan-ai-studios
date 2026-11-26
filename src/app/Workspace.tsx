import { useState, type ReactNode } from 'react';
import { ArrowRight, Bell, Building2 } from 'lucide-react';
import { useStore, update } from '../lib/store';
import { href, useRoute } from '../lib/router';
import { ago } from '../lib/format';
import { awaitingReacceptance, openIssues, proposalStatus } from '../lib/model';
import { Badge, Button, ButtonLink, Empty, PageHeader } from '../ui';

type Item = { id: string; title: string; detail: string; to: string; date?: string };
type State = ReturnType<typeof useStore>;
export function workspaceUpdates(s: State): Item[] {
  const clients = s.clients.filter(c => c.orgId === s.session.orgId);
  return [
    ...s.proposals.filter(p => p.orgId === s.session.orgId && !['draft','declined','won'].includes(p.status)).map(p => ({
      id: 'proposal:'+p.id+':'+p.status+':'+p.updated, title: p.status === 'agreement' ? 'Record agreement acceptance' : p.status === 'presented' ? 'Awaiting client response' : proposalStatus[p.status].label,
      detail: p.title, to: `proposals/${p.id}${p.status === 'agreement' ? '/agreement' : ''}`, date: p.updated,
    })),
    ...s.requests.filter(r => r.orgId === s.session.orgId).map(r => ({
      id: 'request:'+r.id+':'+r.status, title: (r.kind === 'consultation' ? 'Developer consultation' : 'Implementation assistance')+' · '+({ requested: 'Pending', answered: 'Response ready', unavailable: 'Unavailable' }[r.status]),
      detail: r.topic, to: r.projectId ? 'projects/'+r.projectId : 'proposals/'+r.proposalId+'/technical', date: r.response?.date ?? r.created,
    })),
    ...s.projects.filter(j=>j.orgId === s.session.orgId&&(j.stage !== 'live'||openIssues(j).length)).map(j => ({
      id: 'project:'+j.id+':'+j.stage+':'+(openIssues(j)[0]?.id??j.deploy?.status??j.tests?.date??''), title: openIssues(j)[0]?.title ?? (j.deploy?.status === 'done' ? 'Deployment ready to verify' : j.deploy?.status === 'failed' ? 'Deployment failed' : j.tests?.results.some(r=>!r.ok) ? 'Tests need attention' : 'Continue implementation'),
      detail: j.name, to: 'projects/'+j.id, date: openIssues(j)[0]?.opened??j.deploy?.started??j.tests?.date??j.created,
    })),
    ...s.activities.filter(a => clients.some(c=>c.id===a.clientId) && /review|follow.up|requested changes|approval condition|approved with conditions|went live|agreement.*accepted|verification/i.test(a.title)).slice(-30).map(a => ({
      id: 'activity:'+a.id, title: a.title, detail: clients.find(c=>c.id===a.clientId)!.name,
      to: a.proposalId ? 'proposals/'+a.proposalId+(a.title.includes('review')?'/technical':'') : 'clients/'+a.clientId+'/activity', date:a.date,
    })),
  ].sort((a,b)=>(b.date??'').localeCompare(a.date??''));
}

export function WorkspaceHome({ inbox = false }: { inbox?: boolean }) {
  const s = useStore(); const [onlyUnread, setOnlyUnread] = useState(false);
  const updates = workspaceUpdates(s);
  const items = inbox ? updates.filter(i=>!onlyUnread || !s.inbox?.[i.id]) : updates.filter(i=>i.id.startsWith('proposal:')||i.id.startsWith('project:')).slice(0,5);
  const read = (id: string, status: 'read'|'resolved') => update(d=>{ (d.inbox??={})[id]=status; });
  return <><PageHeader title={inbox?'Inbox':'Overview'} description={inbox?'Follow-ups and updates from your client work.':s.orgs.find(o=>o.id===s.session.orgId)?.name} actions={inbox ? <Button onClick={()=>setOnlyUnread(!onlyUnread)}>{onlyUnread?'Show all':'Unread only'}</Button> : <ButtonLink variant="primary" to="clients">Open clients</ButtonLink>} />
    {!inbox && <div className="grid-3 overview-stats">{[['Clients',s.clients.filter(c=>c.orgId===s.session.orgId&&c.status==='active').length,'clients'],['Projects in delivery',s.projects.filter(p=>p.orgId===s.session.orgId&&p.stage!=='live').length,'projects'],['Live solutions',s.projects.filter(p=>p.orgId===s.session.orgId&&p.stage==='live').length,'projects']].map(([label,count,to])=><a href={href(String(to))} className="card overview-stat" key={label}><span>{label}</span><strong>{count}</strong></a>)}</div>}
    {!inbox&&<h2 className="section-title">Needs your attention</h2>}
    {items.length ? <div className="table">{items.map(i=><div className="workspace-update" key={i.id}>
      <a href={href(i.to)} onClick={()=>{if(inbox&&!s.inbox?.[i.id])read(i.id,'read');}}><span><strong>{i.title}</strong><small>{i.detail}{i.date?' · '+ago(i.date):''}</small></span><ArrowRight size={16}/></a>
      {inbox&&(s.inbox?.[i.id]==='resolved'?<Badge tone="green">Resolved</Badge>:<Button size="sm" variant="ghost" onClick={()=>read(i.id,'resolved')}>{s.inbox?.[i.id]?'Resolve':'Mark resolved'}</Button>)}
    </div>)}</div>:<div className="card"><Empty title={inbox?'You’re caught up':'No work waiting'} icon={inbox?<Bell size={18}/>:<Building2 size={18}/>}>{inbox?'Updates appear here as client work progresses.':'Open a client record to start work.'}</Empty></div>}
  </>;
}

export function ActionBar({ back, children, saved }: { back: string; children: ReactNode; saved?: string }) {
  return <div className="work-action"><ButtonLink to={back} variant="ghost">Back</ButtonLink>{saved&&<small>{saved}</small>}<div className="work-action-main">{children}</div></div>;
}

export function RecordNavigation() {
  const route = useRoute(); const s = useStore(); const [head,id,sub] = route.parts;
  const p = head==='proposals' ? s.proposals.find(x=>x.id===id) : undefined;
  const j = head==='projects' ? s.projects.find(x=>x.id===id) : undefined;
  const c = s.clients.find(x=>x.id===(head==='clients'?id:p?.clientId??j?.clientId) && x.orgId===s.session.orgId);
  if (!c) return null;
  const current = sub || '';
  const tasks = p ? [
    ['','Proposed solution',p.status==='draft'?'In progress':'Reviewed'],
    ['pricing','Pricing',''], ['technical','Technical review',p.review?.outcome==='feasible'||p.review?.outcome==='conditions'?'Reviewed':p.pendingAction?'Required for agreement':''],
    ['presentation','Presentation',p.presentedAt?'Presented':''],
    ['agreement','Agreement',awaitingReacceptance(p)?'Updated terms need acceptance':p.status==='won'?'Accepted':p.agreements.length?'Ready':''],
  ] : head==='clients' ? [['','Overview',''],['activity','Activity',''],['contacts','Contacts',''],['documents','Documents','']] : [];
  const base = head+'/'+id;
  return <aside className="record-context" aria-label="Client and activity navigation">
    <a className="record-name" href={href('clients/'+c.id)}>{c.name}</a>
    {tasks.length ? <nav>{tasks.map(([key,label,status])=><a key={key} href={href(base+(key?'/'+key:''))} aria-current={current===key?'page':undefined}>{label}{status&&<small>{status}</small>}</a>)}</nav> : j&&<p>{j.stage==='live'?'Live solution':'Project delivery'}{openIssues(j).length?' · Needs attention':''}</p>}
    {(p||j)&&<details><summary>Related records</summary>
      {s.proposals.filter(x=>x.clientId===c.id&&x.id!==p?.id).map(x=><a href={href('proposals/'+x.id)} key={x.id}>{x.title}</a>)}
      {s.projects.filter(x=>x.clientId===c.id&&x.id!==j?.id).map(x=><a href={href('projects/'+x.id)} key={x.id}>{x.name}</a>)}
    </details>}
  </aside>;
}
