import { demoLink, readDemoRoute } from './demo-state';
import { useState } from 'react';
import { date, recordRevision, requirementsFingerprint, usd } from './domain';
import type { Agency, Client, Deployment, Template } from './model';
import { blankExecution, defaultCommercial } from './seed';
import { Badge, Field, Note, Panel } from './ui';
import type { GoStage, SaveClient } from './workflow-types';

type Props={client:Client;agency:Agency;templates:Template[];save:SaveClient;go:GoStage};

export function Maintenance({client,agency,templates,save,go}:Props) {
  const releases=client.deployments??[];
  const [active,setActive]=useState(releases.at(-1)?.id);
  const [remediation,setRemediation]=useState('');
  const [permissionsChecked,setPermissionsChecked]=useState(false);
  const [editing,setEditing]=useState(false);
  const selected=releases.find(item=>item.id===active)??releases.at(-1);
  if(!selected)return <Note>Launch and verify a release to begin maintenance. <button className="text-control" onClick={()=>go('Launch')}>Open Launch</button></Note>;
  const release=selected;
  const issue=Boolean(release.issue&&!release.resolved);
  const overBudget=release.monthly>release.budget;
  const activeProposal=client.execution.status!=='live'&&client.feedback.at(-1)?.outcome!=='rejected'&&Boolean(client.selection.title||client.selection.ids.length||client.contract);
  const previouslyExplored=releases.some(item=>item.extensionOrigin===release.id)||client.extensionOrigin===release.id;
  const orders=templates.find(asset=>asset.id==='shopify'&&asset.active);
  function update(patch:Partial<Deployment>,message:string) {
    return save({...client,deployments:releases.map(item=>item.id===release.id?{...item,...patch}:item)},message);
  }
  function retest() {
    const pass=!issue||Boolean(remediation.trim()&&permissionsChecked);
    update({testedRemediation:pass?remediation.trim():undefined,latestTest:{date:new Date().toISOString(),functional:pass,access:pass,detail:pass?`Simulated functional and access checks passed for ${release.title}.`:'Simulated access check failed. Verify owner-approved configuration and run the checks again.'}},'Maintenance test recorded');
  }
  function followOn() {
    if(activeProposal||!orders||!release.unmetOrders||releases.some(item=>item.extensionOrigin===release.id)||client.extensionOrigin===release.id)return;
    const intake={...client.intake,path:'known' as const,manual:`Explore authorized order status for ${client.company}. ${release.unmetOrders} order-status inquiries were recorded in the sample baseline. Keep the catalogue release in service.`,transcript:'',files:[],analyzed:true};
    const updated={...client,intake};
    const selection={ids:[orders.id],opportunity:'orders' as const,mode:'template' as const,title:'Authorized order status',scope:'Look up order status for authorized customers and route exceptions to support.',problem:'Customers ask for order updates that the catalogue experience does not cover.',requirementsSnapshot:requirementsFingerprint(updated)};
    const commercial={...defaultCommercial,rate:agency.preferences?.rate??defaultCommercial.cost/defaultCommercial.effort,target:agency.preferences?.margin??40};
    if(save({...updated,selection,commercial,feedback:[],contract:null,assessment:undefined,extensionOrigin:release.id,execution:blankExecution(),revisions:recordRevision(client,templates,'Follow-on proposal started')},'Follow-on proposal prepared'))go('Solution');
  }
  return <div className="stage-stack">
    <Panel title={release.title} detail={`Owner ${release.owner} · Released ${date(release.date)}`} action={<Badge tone={issue?'orange':'green'}>{issue?'Degraded':'Healthy'}</Badge>}>
      <div className="form-section">
        {releases.length>1&&<Field label="Deployment"><select value={release.id} onChange={event=>{setActive(event.target.value);setRemediation('');setPermissionsChecked(false);setEditing(false);}}>{releases.map(item=><option value={item.id} key={item.id}>{item.title} · {date(item.date)}</option>)}</select></Field>}
        <div className="row-actions"><a href={demoLink(readDemoRoute().scenario,`release/${client.id}/${release.id}`)}>Open application preview</a><a href="https://docs.nitrostack.ai/docs/cloud/apps" target="_blank" rel="noreferrer">NitroCloud monitoring guide</a></div>
        <div className="commercial-metrics">{[[release.visits.toLocaleString(),'Requests'],[release.credits.toLocaleString(),'AI credits'],[usd(release.monthly),'Monthly running cost'],[usd(release.fee),'Monthly service fee']].map(([value,label])=><div key={label} className="financial-card"><span>{label}</span><strong>{value}</strong></div>)}</div>
        <div className="row-actions"><Badge>Simulated or manually recorded snapshot</Badge><button className="text-control" onClick={()=>setEditing(!editing)}>{editing?'Close snapshot editor':'Update usage or report issue'}</button></div>
        {editing&&<Snapshot key={release.id} release={release} save={patch=>{if(update(patch,'Maintenance snapshot saved'))setEditing(false);}}/>}
        {overBudget&&<Note tone="warn">Running costs are {usd(release.monthly-release.budget)} above the monthly budget. Review request volume, model and credit usage, and configuration before changing the plan.</Note>}
        <details><summary>Configuration and responsibilities</summary><p>{release.config}</p><p>{release.owner} owns the client organization. {agency.name} maintains the agreed scope and handles support escalation.</p><code>{release.account}</code></details>
      </div>
    </Panel>
    <Panel title="Tests and issues">
      <div className="form-section">
        {issue?<Note tone="warn">{release.issue}</Note>:<p>{release.resolved?`Resolved: ${release.resolved}`:'No open issues in this snapshot.'}</p>}
        {release.latestTest&&<p>{date(release.latestTest.date)} · {release.latestTest.detail}</p>}
        {issue&&<Field label="Troubleshooting action" hint="For example, ask the owner to restore authorized catalogue access and verify the scopes."><input value={remediation} onChange={event=>{setRemediation(event.target.value);setPermissionsChecked(false);}}/></Field>}
        {issue&&remediation.trim()&&<label className="check-row"><input type="checkbox" checked={permissionsChecked} onChange={event=>setPermissionsChecked(event.target.checked)}/>Client-approved access and configuration were checked for this remediation</label>}
        <div className="actions"><button className={issue&&(!release.latestTest?.functional||release.testedRemediation!==remediation.trim())?'btn primary':'btn'} onClick={retest}>Run maintenance tests</button>{issue&&<button className="btn primary" disabled={!permissionsChecked||!release.latestTest?.functional||!release.latestTest.access||!remediation.trim()||release.testedRemediation!==remediation.trim()} onClick={()=>update({resolved:remediation.trim()},'Maintenance issue resolved')}>Mark issue resolved</button>}</div>
      </div>
    </Panel>
    {!issue&&release.unmetOrders&&!previouslyExplored?<Panel title="Explore an extension" detail="Authorized order status"><div className="form-section">
      <p>{release.unmetOrders} order-status enquiries in the sample baseline point to a possible support gap. Check native tracking and customer ownership before pricing a limited pilot.</p>
      {activeProposal&&<Note>Finish the active proposal before opening an extension.</Note>}
      {!orders&&<Note>The order template is unavailable. Ask a developer to review a custom path.</Note>}
      <div className="actions"><button className="btn primary" disabled={activeProposal||!orders} onClick={followOn}>Explore extension</button></div>
    </div></Panel>:!issue&&previouslyExplored?<Note>An order-status extension has already been explored for this release. The original deployment stays available.</Note>:null}

  </div>;
}

function Snapshot({release,save}: {release:Deployment;save:(value:Partial<Deployment>)=>void}) {
  const [draft,setDraft]=useState({visits:String(release.visits),credits:String(release.credits),monthly:String(release.monthly),budget:String(release.budget),unmetOrders:String(release.unmetOrders??0),issue:release.issue});
  return <form className="form-section flush" onSubmit={event=>{
    event.preventDefault();
    const issue=draft.issue.trim();
    save({visits:Number(draft.visits),credits:Number(draft.credits),monthly:Number(draft.monthly),budget:Number(draft.budget),unmetOrders:Number(draft.unmetOrders),issue,
      ...(issue!==release.issue?{resolved:undefined,latestTest:undefined,testedRemediation:undefined}:{})});
  }}>
    <div className="form-grid">{([['visits','Requests'],['credits','AI credits'],['monthly','Monthly running cost ($)'],['budget','Monthly budget ($)'],['unmetOrders','Unmet order-status inquiries']] as const).map(([key,label])=><Field key={key} label={label}><input required type="number" min={0} max={1_000_000_000} step="any" value={draft[key]} onChange={event=>setDraft({...draft,[key]:event.target.value})}/></Field>)}</div>
    <Field label="Known issue"><input value={draft.issue} onChange={event=>setDraft({...draft,issue:event.target.value})}/></Field>
    <div className="actions"><button className="btn primary">Save manual snapshot</button></div>
  </form>;
}

export function ReleasePreview({client,release}: {client:Client;release:Deployment}) {
  return <div className="page"><div className="page-title"><div><h1>{release.title}</h1><p>{client.company} · Simulated release preview</p></div><a className="btn" href={demoLink(readDemoRoute().scenario,`client/${client.id}/maintain`)}>Return to maintenance</a></div><Panel title="Released scope"><div className="form-section"><p>{release.scope}</p><Note>This local page represents the released scope and deployment details.</Note><p>Client owner {release.owner} · {date(release.date)}</p></div></Panel></div>;
}
