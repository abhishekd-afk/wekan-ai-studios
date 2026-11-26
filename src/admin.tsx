import { useState, type FormEvent } from 'react';
import { Building2, Mail, Plus } from 'lucide-react';
import type { Agency, ContractDefaults, Sector, Store, Template } from './model';
import { contractVariables, opportunities } from './seed';
import { date, id, validWebsite } from './domain';
import { demoLink, navigate, readDemoRoute } from './demo-state';
import { CatalogueSettings } from './templates';
import { Team } from './dashboard';
import { Badge, Field, Modal, Panel } from './ui';

export const adminTabs = ['Agencies','MCP templates','Contract defaults'] as const;
export type AdminTab = typeof adminTabs[number];

export function Admin({ store, tab, recordId, change }: { store: Store; tab: AdminTab; recordId?: string; change: (store: Store, message: string) => boolean }) {
  if(tab==='Agencies'&&recordId)return <AgencyRecord key={recordId} agency={store.agencies.find(item=>item.id===recordId)} store={store} change={change}/>;
  return <div className="page"><div className="page-title"><div><h1>{tab}</h1><p>{tab === 'Agencies' ? 'Manage agency workspaces and preview demo onboarding.' : tab === 'MCP templates' ? 'Manage reusable MCP templates and deployment requirements.' : 'Set the agreement text, payment terms and default clauses for new contracts.'}</p></div><Badge tone="purple">Admin portal</Badge></div>
    {tab === 'Agencies' && <Agencies store={store} change={change}/>}
    {tab === 'MCP templates' && <div className="stage-stack"><CatalogueSettings store={store} save={change}/><Assets store={store} change={change}/></div>}
    {tab === 'Contract defaults' && <Defaults key={JSON.stringify(store.defaults)} defaults={store.defaults} save={defaults => change({...store,defaults},'Contract defaults saved')}/>}
  </div>;
}

function Agencies({store,change}: {store:Store;change:(store:Store,message:string)=>boolean}) {
  const [draft,setDraft]=useState<Agency>();
  const [error,setError]=useState('');
  function save(agency:Agency) {
    const duplicate=store.agencies.some(item=>item.email.toLowerCase()===agency.email.toLowerCase());
    if(duplicate){setError('An agency already uses that owner email.');return;}
    const result={...agency,members:[{id:id(),name:agency.owner,email:agency.email,role:'Owner' as const}]};
    if(change({...store,agencies:[...store.agencies,result]},'Agency created')){
      setDraft(undefined);navigate(`admin/agencies/${result.id}`);
    }
  }
  return <>
    <Panel title="Agency workspaces" action={<button className="btn primary" onClick={()=>{setError('');setDraft({id:id(),invitation:id(),name:'',owner:'',email:'',active:true,created:new Date().toISOString(),members:[]});}}><Plus size={16}/>Create agency</button>}>
      <div className="table-scroll"><table><thead><tr><th>Agency</th><th>Owner</th><th>Members</th><th>Status</th></tr></thead><tbody>{store.agencies.map(agency=><tr key={agency.id}>
        <td><a className="client-link" href={demoLink(readDemoRoute().scenario,`admin/agencies/${agency.id}`)}><span className="tile-icon"><Building2 size={17}/></span><strong>{agency.name}</strong></a></td><td>{agency.owner}</td><td>{agency.members.length}</td><td><Badge tone={agency.active?'green':'gray'}>{agency.active?'Active':'Inactive'}</Badge></td>
      </tr>)}</tbody></table></div>
    </Panel>
    {draft&&<AgencyForm draft={draft} title="Create agency" error={error} close={()=>setDraft(undefined)} save={save}/>}
  </>;
}

function AgencyRecord({agency,store,change}: {agency?:Agency;store:Store;change:(store:Store,message:string)=>boolean}) {
  const [edit,setEdit]=useState(false);
  const [invite,setInvite]=useState(false);
  const [copied,setCopied]=useState(false);
  const [copyFailed,setCopyFailed]=useState(false);
  const [error,setError]=useState('');
  if(!agency)return <div className="page"><h1>Agency unavailable</h1><a className="btn" href={demoLink(readDemoRoute().scenario,'admin/agencies')}>Back to agencies</a></div>;
  const agencyId=agency.id;
  function update(next:Agency,message:string) {
    return change({...store,agencies:store.agencies.map(item=>item.id===agencyId?next:item)},message);
  }
  const invitation=window.location.origin+'/'+demoLink(readDemoRoute().scenario,`invite/${agency.invitation}`);
  return <div className="page">
    <a className="text-control" href={demoLink(readDemoRoute().scenario,'admin/agencies')}>Back to agencies</a>
    <div className="page-title section-gap"><div><h1>{agency.name}</h1><p>{agency.owner} · {agency.email}</p></div><button className="btn" onClick={()=>{setError('');setEdit(true);}}>Edit agency</button></div>
    <div className="stage-stack"><Panel title="Agency invitation" detail={agency.active?'The local invitation is ready to review.':'Activate this agency to enable invitations.'} action={<button className="btn primary" disabled={!agency.active} onClick={()=>{setCopied(false);setCopyFailed(false);setInvite(true);}}><Mail size={16}/>Review invitation</button>}><div className="form-section"><small>{agency.active?'Active workspace':'Inactive workspace'} · Created {date(agency.created)}</small></div></Panel>
    <Team agency={agency} embedded change={updated=>update(updated,'Agency members updated')}/></div>
    {edit&&<AgencyForm draft={agency} title="Edit agency" error={error} close={()=>setEdit(false)} save={value=>{
      if(store.agencies.some(item=>item.id!==value.id&&item.email.toLowerCase()===value.email.toLowerCase())){setError('Another agency already uses that email.');return;}
      const members=value.members.map(member=>member.email===agency.email&&member.role==='Owner'?{...member,name:value.owner,email:value.email}:member);
      if(update({...value,members},'Agency updated'))setEdit(false);
    }}/>}
    {invite&&<Modal title="Onboarding email preview" subtitle={`To ${agency.email} · Simulated`} onClose={()=>setInvite(false)}><div className="dialog-content">
      <p>Hi {agency.owner}, join {agency.name} in NitroStack Agency Kit.</p>
      <Field label="Local invitation link"><input readOnly value={invitation} onFocus={event=>event.currentTarget.select()}/></Field>
      <div className="actions"><button className="btn" onClick={async()=>{try{await navigator.clipboard.writeText(invitation);setCopied(true);setCopyFailed(false);}catch{setCopied(false);setCopyFailed(true);}}}>{copied?'Copied':'Copy link'}</button><a className="btn primary" href={invitation}>Open invitation preview</a></div>
      {copyFailed&&<p role="status">Copy is unavailable. Select the local invitation link and copy it manually.</p>}
    </div></Modal>}
  </div>;
}

function AgencyForm({draft,title,error,close,save}: {draft:Agency;title:string;error:string;close:()=>void;save:(agency:Agency)=>void}) {
  const [value,setValue]=useState(draft);
  const [validation,setValidation]=useState('');
  return <Modal title={title} onClose={close}><form className="dialog-content" onSubmit={event=>{
    event.preventDefault();
    if(!value.name.trim()||!value.owner.trim()){setValidation('Enter the agency and owner names.');return;}
    setValidation('');
    save({...value,name:value.name.trim(),owner:value.owner.trim(),email:value.email.trim().toLowerCase()});
  }}>
    <Field label="Agency name"><input required value={value.name} onChange={event=>setValue({...value,name:event.target.value})}/></Field>
    <Field label="Owner name"><input required value={value.owner} onChange={event=>setValue({...value,owner:event.target.value})}/></Field>
    <Field label="Owner email"><input required type="email" value={value.email} onChange={event=>setValue({...value,email:event.target.value})}/></Field>
    {title==='Edit agency'&&<label className="check-row"><input type="checkbox" checked={value.active} onChange={event=>setValue({...value,active:event.target.checked})}/>Workspace active</label>}
    {(validation||error)&&<p role="alert" className="error">{validation||error}</p>}
    <div className="actions"><button className="btn primary">{title==='Create agency'?'Create agency':'Save agency'}</button></div>
  </form></Modal>;
}

function Assets({store,change}: {store: Store;change: (store: Store,message: string) => boolean}) {
  const [draft,setDraft]=useState<Template>();
  const [error,setError]=useState('');
  const split = (value: string) => value.split('\n');
  const clean = (lines: string[]) => [...new Set(lines.map(line=>line.trim()).filter(Boolean))];
  function save(event: FormEvent) {
    event.preventDefault();
    if(!draft) return;
    if (!draft.name.trim() || !draft.description.trim() || !clean(draft.capabilities).length) {setError('Enter a name, purpose and at least one capability.');return;}
    if(draft.sourceUrl&&!validWebsite(draft.sourceUrl)){setError('Enter a full HTTP or HTTPS source URL.');return;}
    const item = {...draft,name:draft.name.trim(),description:draft.description.trim(),capabilities:clean(draft.capabilities),integrations:clean(draft.integrations),setup:clean(draft.setup)};
    if (change({...store,templates:store.templates.some(template=>template.id===item.id) ? store.templates.map(template=>template.id===item.id ? item : template) : [...store.templates,item]},'Template saved')) setDraft(undefined);
  }
  return <><Panel title="MCP template library" action={<button className="btn primary" onClick={()=>{setError('');setDraft({id:id(),name:'',mode:'configurable',sector:'support',description:'',capabilities:[],integrations:[],setup:[],active:true});}}><Plus size={16}/>Add template</button>}>
    <div className="table-scroll"><table><thead><tr><th>Template</th><th>Deployment</th><th>Status</th><th>Actions</th></tr></thead><tbody>{store.templates.map(asset=><tr key={asset.id}><td><strong>{asset.name}</strong></td><td><Badge>{asset.mode==='one-click'?'One-click simulation':'Configurable'}</Badge></td><td>{asset.active?'Active':'Archived'}</td><td><button className="text-control" aria-label={`Edit ${asset.name}`} onClick={()=>{setError('');setDraft(asset);}}>Edit</button></td></tr>)}</tbody></table></div></Panel>
    {draft && <Modal title={store.templates.some(asset=>asset.id===draft.id)?'Edit template':'Add template'} onClose={()=>setDraft(undefined)} wide><form className="dialog-content" onSubmit={save}>
      <Field label="Name"><input required value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></Field>
      <div className="form-grid"><Field label="Deployment classification"><select value={draft.mode} onChange={e=>setDraft({...draft,mode:e.target.value as Template['mode']})}><option value="one-click">One-click simulation</option><option value="configurable">Configurable</option></select></Field>
      <Field label="Business category"><select value={draft.sector} onChange={e=>setDraft({...draft,sector:e.target.value as Sector})}>{opportunities.map(item=><option key={item.sector} value={item.sector}>{item.title}</option>)}<option value="custom">Custom workflow</option></select></Field></div>
      <Field label="Purpose"><textarea required rows={2} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></Field>
      <div className="form-grid">{(['capabilities','integrations','setup'] as const).map(key=><Field key={key} label={({capabilities:'Capabilities',integrations:'Integrations',setup:'Required setup'})[key]} hint="One item per line"><textarea rows={3} value={draft[key].join('\n')} onChange={e=>setDraft({...draft,[key]:split(e.target.value)})}/></Field>)}</div>
      <div className="form-grid">{(['source','sourceUrl','permissions','limitations','customization'] as const).map(key=><Field key={key} label={({source:'Source',sourceUrl:'Source URL',permissions:'Permissions',limitations:'Known limitations',customization:'Estimated customization'})[key]}><input type={key==='sourceUrl'?'url':'text'} value={draft[key]??''} onChange={event=>setDraft({...draft,[key]:event.target.value})}/></Field>)}</div>
      <label className="check-row"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/>Show in agency library</label>
      {error && <p className="error" role="alert">{error}</p>}<div className="modal-actions"><button className="btn primary">Save template</button></div>
    </form></Modal>}
  </>;
}

function Defaults({defaults,save}: {defaults: ContractDefaults;save: (defaults: ContractDefaults) => boolean}) {
  const [draft,setDraft]=useState(defaults);
  const [error,setError]=useState('');
  return <Panel title="Default service agreement"><form className="form-section" onSubmit={e=>{
    e.preventDefault();
    const used=[...draft.body.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(item=>item[1]);
    const unknown=used.filter(name=>!contractVariables.includes(name));
    if(unknown.length) {setError(`Unknown placeholders: ${unknown.join(', ')}`);return;}
    if(!draft.body.trim() || !draft.terms.trim() || !draft.payment.trim()) {setError('Complete the body, terms and payment fields.');return;}
    if(!['client','agency','scope','solution','price','monthly','implementation','terms','payment'].every(name=>used.includes(name))) {setError('Include the client, agency, solution, scope, implementation, price, monthly, terms and payment placeholders.');return;}
    save(draft);
  }}>
    <Field label="Template body"><textarea rows={13} className="mono" required value={draft.body} onChange={e=>setDraft({...draft,body:e.target.value})}/></Field>
    <div className="tag-row">{contractVariables.map(name=><Badge key={name}>{`{{${name}}}`}</Badge>)}</div>
    <Field label="Payment terms"><input required value={draft.payment} onChange={e=>setDraft({...draft,payment:e.target.value})}/></Field>
    <Field label="Default terms and conditions"><textarea required rows={4} value={draft.terms} onChange={e=>setDraft({...draft,terms:e.target.value})}/></Field>
    {error && <p className="error" role="alert">{error}</p>}<div className="actions"><button className="btn primary">Save defaults</button></div>
  </form></Panel>;
}
