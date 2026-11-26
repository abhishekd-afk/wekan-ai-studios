import { useState, type FormEvent } from 'react';
import { Building2, KeyRound, Mail, Plus } from 'lucide-react';
import type { Agency, ContractDefaults, Sector, Store, Template } from './model';
import { contractVariables, opportunities } from './seed';
import { date, id, validWebsite } from './domain';
import { invitationLink } from './simulations';
import { Badge, Field, Modal, Note, Panel } from './ui';

export const adminTabs = ['Agencies','MCP templates','Contract defaults'] as const;
export type AdminTab = typeof adminTabs[number];

export function Admin({ store, tab, change, login }: { store: Store; tab: AdminTab; change: (store: Store, message: string) => boolean; login: (agency: Agency) => void }) {
  return <div className="page"><div className="page-title"><div><h1>{tab}</h1><p>{tab === 'Agencies' ? 'Manage agency workspaces and preview demo onboarding.' : tab === 'MCP templates' ? 'Manage reusable MCP templates and deployment requirements.' : 'Set the agreement text, payment terms and default clauses for new contracts.'}</p></div><Badge tone="purple">Admin portal</Badge></div>
    {tab === 'Agencies' && <Agencies store={store} change={change} login={login}/>}
    {tab === 'MCP templates' && <Assets store={store} change={change}/>}
    {tab === 'Contract defaults' && <Defaults key={JSON.stringify(store.defaults)} defaults={store.defaults} save={defaults => change({...store,defaults},'Contract defaults saved')}/>}
  </div>;
}

function Agencies({store,change,login}: { store: Store; change: (store: Store, message: string) => boolean; login: (agency: Agency) => void }) {
  const [draft,setDraft] = useState<Agency>();
  const [invite,setInvite] = useState<Agency>();
  const [error,setError] = useState('');
  function add() {setError('');setDraft({id:id(),invitation:id(),name:'',owner:'',email:'',active:true,created:new Date().toISOString(),members:[]});}
  function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    if (!draft.name.trim() || !draft.owner.trim()) {setError('Enter an agency and owner name.');return;}
    const exists = store.agencies.some(agency=>agency.id === draft.id);
    if (!draft.active && store.activeAgency === draft.id) {setError('Switch to another active workspace before deactivating this agency.');return;}
    const result = {...draft,name:draft.name.trim(),owner:draft.owner.trim(),email:draft.email.trim(),members:exists ? draft.members : [{id:id(),name:draft.owner.trim(),email:draft.email.trim(),role:'Owner' as const}]};
    if (change({...store,agencies:exists ? store.agencies.map(agency => agency.id === result.id ? result : agency) : [...store.agencies,result]},exists ? 'Agency updated' : 'Simulated onboarding email prepared')) {
      setDraft(undefined);
      if (!exists) setInvite(result);
    }
  }
  return <><Panel title="Agency workspaces" action={<button className="btn primary" onClick={add}><Plus size={16}/>Create agency</button>}><div className="table-scroll"><table><thead><tr><th>Agency</th><th>Owner</th><th>Created</th><th>Status</th><th>Actions</th></tr></thead><tbody>{store.agencies.map(agency=><tr key={agency.id}><td><div className="member-name"><span className="tile-icon"><Building2 size={17}/></span><strong>{agency.name}</strong></div></td><td>{agency.owner}<small className="cell-sub">{agency.email}</small></td><td>{date(agency.created)}</td><td><Badge tone={agency.active ? 'green' : 'gray'}>{agency.active ? 'Active' : 'Inactive'}</Badge></td><td><div className="row-actions"><button className="text-control" aria-label={`Edit ${agency.name}`} onClick={()=>{setError('');setDraft(agency);}}>Edit</button><button className="text-control" onClick={()=>setInvite(agency)}>Invitation</button></div></td></tr>)}</tbody></table></div></Panel>
    {draft && <Modal title={store.agencies.some(agency=>agency.id===draft.id) ? 'Edit agency' : 'Create agency'} onClose={()=>setDraft(undefined)}><form className="dialog-content" onSubmit={save}><Field label="Agency name"><input required value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></Field><Field label="Owner name"><input required value={draft.owner} onChange={e=>setDraft({...draft,owner:e.target.value})}/></Field><Field label="Owner email"><input required type="email" value={draft.email} onChange={e=>setDraft({...draft,email:e.target.value})}/></Field><label className="check-row"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/>Workspace active</label>{error && <p role="alert" className="error">{error}</p>}<div className="modal-actions"><button className="btn primary">{store.agencies.some(agency=>agency.id===draft.id) ? 'Save agency' : 'Create agency'}</button></div></form></Modal>}
    {invite && <Modal title="Onboarding email preview" subtitle="Simulated invitation · stays in this browser" onClose={()=>setInvite(undefined)}><div className="dialog-content"><div className="email-preview"><Mail size={20}/><div><small>To {invite.email}</small><h3>You’re invited to {invite.name}</h3><p>Hi {invite.owner}, open your NitroStack Agency Kit workspace to start building client projects.</p></div></div><Field label="Local invitation link"><input readOnly value={invitationLink(invite,window.location.origin)} onFocus={e=>e.currentTarget.select()}/></Field><Note>Demo sign-in uses the local invitation. The link works in the browser where the agency was created.</Note><div className="modal-actions"><button className="btn primary" disabled={!invite.active} onClick={()=>{login(invite);setInvite(undefined);}}><KeyRound size={16}/>Open demo workspace</button></div></div></Modal>}
  </>;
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
