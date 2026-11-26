import { useState, type FormEvent } from 'react';
import { ArrowDown, Boxes, Building2, Check, ChevronDown, ChevronRight, Filter, Plus, Search, Sparkles, Workflow } from 'lucide-react';
import { defaultPreferences, economics } from './economics';
import { blankClient, opportunities } from './seed';
import { id, nextStage, status, stepLabels, validWebsite } from './domain';
import type { Agency, Client, Intake, Member, Template } from './model';
import { Badge, ClientIcon, Field, Modal, Note, Panel, Status, TemplateCard } from './ui';

export function Dashboard({ agency, clients, templates, add, open }: { agency: Agency; clients: Client[]; templates:Template[]; add: (path?: Intake['path']) => void; open: (client: Client) => void }) {
  const [search,setSearch] = useState('');
  const [filter,setFilter] = useState('All statuses');
  const [sort,setSort] = useState(false);
  const statuses = ['All statuses','Discovery','Solution ready','Review required','Approved','In discussion','In execution','Live','Closed','Deferred'];
  const matches = clients.filter(client => [client.company,client.industry,client.contact].join(' ').toLowerCase().includes(search.toLowerCase()) && (filter === 'All statuses' || status(client) === filter))
    .sort((a,b) => sort ? a.company.localeCompare(b.company) : b.updated.localeCompare(a.updated));
  return <div className="page dashboard">
    <div className="page-title dashboard-title"><div><h1>Clients</h1><p>Discover, sell and deliver AI solutions for the businesses you already serve.</p></div></div>
    <section className="discovery-hero">
      <div><span className="tile-icon"><Sparkles size={22}/></span><h2>Find the next opportunity for a client</h2><p>Start with a website, a short description or an existing brief.</p></div>
      <div className="row-actions"><button className="btn primary" onClick={()=>add('discover')}>Discover what I can sell</button><button className="btn" onClick={()=>add('known')}>I already have a client requirement</button></div>
    </section>
    <section className="client-table">
      <div className="table-heading"><div><h2>All clients <span className="count">{clients.length}</span></h2><p>Manage client information and track project progress.</p></div><div className="table-controls"><label className="search"><Search size={16}/><input aria-label="Search clients" placeholder="Search clients…" value={search} onChange={e => setSearch(e.target.value)}/></label><label className="filter"><Filter size={15}/><select aria-label="Filter by status" value={filter} onChange={e => setFilter(e.target.value)}>{statuses.map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={13}/></label></div></div>
      <div className="table-scroll"><table><thead><tr><th><button onClick={() => setSort(!sort)} title="Toggle alphabetical and recent sort">Client <ArrowDown size={12} className={sort ? 'sort-active' : ''}/></button></th><th>Industry</th><th>Status</th><th>Next action</th><th><span className="sr-only">Open client</span></th></tr></thead>
        <tbody>{matches.map(client => <tr key={client.id} onClick={() => open(client)}><td><button className="client-link" onClick={event => {event.stopPropagation();open(client);}}><ClientIcon client={client} small/><span><strong>{client.company}</strong><small>{client.website ? new URL(client.website).hostname : client.email}</small></span></button></td><td>{client.industry}</td><td><Status client={client}/></td><td className="muted">{stepLabels[nextStage(client,templates)]}</td><td><ChevronRight size={16}/></td></tr>)}</tbody></table></div>
      {!matches.length && <div className="empty"><Building2 size={23}/><strong>{clients.length ? 'No matching clients' : 'Add your first client'}</strong><p>{clients.length ? 'Try a different search or status.' : 'Start with a company profile or add an existing requirement.'}</p>{!clients.length && <button className="btn primary" onClick={()=>add()}>Add client</button>}</div>}
      <div className="table-footer">Showing {matches.length} of {clients.length} clients</div>
    </section>
    <footer className="workspace-footer"><span><span className="footer-dot"/> {agency.name} workspace</span><span>Prototype · Saved on this browser</span></footer>
  </div>;
}

export function ClientForm({ client, agency, save, close }: { client?: Client; agency: string; save: (client: Client, stage?: string) => boolean; close: () => void }) {
  const [draft,setDraft] = useState(() => client ?? blankClient(id(),agency));
  const [error,setError] = useState('');
  const set = (name: 'company'|'website'|'industry'|'contact'|'email'|'description',value: string) => setDraft({...draft,[name]:value});
  function submit(event: FormEvent) {
    event.preventDefault();
    const website = draft.website.trim();
    if (website && !validWebsite(website)) {setError('Enter a full website URL, for example https://company.example.');return;}
    if (!draft.company.trim()) {setError('Enter the company name.');return;}
    const result = {...draft,company:draft.company.trim(),industry:draft.industry.trim(),contact:draft.contact.trim(),email:draft.email.trim(),website,description:draft.description.trim(),
      websiteContext:website === client?.website ? draft.websiteContext : undefined,
      intake:{...draft.intake,analyzed: Boolean(client && website === client.website && client.industry === draft.industry && client.description === draft.description && draft.intake.analyzed)}};
    if (save(result,client ? undefined : 'Requirements')) close();
  }
  return <Modal title={client ? 'Edit client' : 'Add client'} subtitle="Set up the company profile and choose how to start." onClose={close}><form className="dialog-content" onSubmit={submit}>
    <div className="form-grid"><Field label="Company name"><input required value={draft.company} onChange={e => set('company',e.target.value)} placeholder="e.g. Atlas Freight"/></Field><Field label="Industry"><input value={draft.industry} onChange={e => set('industry',e.target.value)} placeholder="e.g. Logistics"/></Field>
    <Field label="Website (optional)"><input value={draft.website} onChange={e => set('website',e.target.value)} placeholder="https://company.example"/></Field><Field label="Contact name"><input value={draft.contact} onChange={e => set('contact',e.target.value)} placeholder="e.g. Taylor Brooks"/></Field>
    <div className="span-two"><Field label="Contact email"><input type="email" value={draft.email} onChange={e => set('email',e.target.value)} placeholder="name@company.example"/></Field></div></div>
    <Field label="Business description (optional)"><textarea rows={3} value={draft.description} onChange={e => set('description',e.target.value)} placeholder="What does the company do? How do staff or customers work today?"/></Field>
    {!client && <fieldset className="choice-set"><legend>How would you like to start?</legend>{([['discover','Help me discover what I can sell',Sparkles],['known','I know what my client needs',Workflow]] as const).map(([path,label,Icon]) => <label className={`choice ${draft.intake.path === path ? 'selected' : ''}`} key={path}><input type="radio" name="new-path" checked={draft.intake.path === path} onChange={() => setDraft({...draft,intake:{...draft.intake,path}})}/><Icon size={17}/>{label}</label>)}</fieldset>}
    {error && <p className="error" role="alert">{error}</p>}
    <div className="modal-actions"><button type="button" className="btn" onClick={close}>Cancel</button><button className="btn primary">{client ? 'Save changes' : 'Create client'}</button></div>
  </form></Modal>;
}

export function QuickStart({path,agency,clients,save,close}: {path:Intake['path'];agency:Agency;clients:Client[];save:(client:Client)=>boolean;close:()=>void}) {
  const [selected,setSelected]=useState('');
  const [website,setWebsite]=useState('');
  const [name,setName]=useState('');
  const [context,setContext]=useState('');
  const [error,setError]=useState('');
  const existing=clients.find(item=>item.id===selected);
  const options=clients.filter(item=>!item.contract?.accepted&&item.execution.status!=='live');
  return <Modal title={path==='discover'?'Discover what I can sell':'Start from a client requirement'} subtitle={path==='discover'?'Use an existing client or add a website or a short description.':'Use an existing client or paste the requirement you already have.'} onClose={close}><form className="dialog-content" onSubmit={event=>{
    event.preventDefault();
    const url=website.trim();
    if(url&&!validWebsite(url)){setError('Enter a full HTTP or HTTPS website URL, or continue with a description.');return;}
    if(!existing&&!url&&!context.trim()){setError('Choose an existing client or add a website or a short description.');return;}
    const duplicate=url?clients.find(item=>item.website&&new URL(item.website).hostname===new URL(url).hostname):undefined;
    if(duplicate&&!existing){setSelected(duplicate.id);setError(`A client already uses this website. Review the selected record and continue to confirm.`);return;}
    const profile=agency.preferences??defaultPreferences;
    if(existing?.contract?.accepted||existing?.execution.status==='live')return;
    const base=existing??blankClient(id(),agency.id);
    const commercial=existing?base.commercial:{...base.commercial,rate:profile.rate,target:profile.margin};
    if(!existing)commercial.price=economics(commercial).targetPrice??commercial.price;
    const updated={...base,company:base.company||name.trim()||(url?new URL(url).hostname.replace(/^www\./,''):'New client'),website:existing?base.website:url,
      description:path==='discover'?(context.trim()||base.description):base.description,commercial,discoveryDeferred:false,
      intake:{...base.intake,path,manual:path==='known'?(context.trim()||base.intake.manual):base.intake.manual,analyzed:false}};
    if(save(updated))close();
  }}>
    {options.length>0&&<Field label="Existing client"><select value={selected} onChange={event=>{setSelected(event.target.value);setWebsite('');setError('');}}><option value="">New client</option>{(existing&&!options.some(item=>item.id===existing.id)?[...options,existing]:options).map(item=><option key={item.id} value={item.id}>{item.company}</option>)}</select></Field>}
    {!existing&&<><Field label="Client website"><input value={website} onChange={event=>setWebsite(event.target.value)} placeholder="https://company.example"/></Field><Field label="Company name (optional)"><input value={name} onChange={event=>setName(event.target.value)}/></Field></>}
    <Field label={path==='discover'?'Short business description':'Current requirement'} hint="You can add files or a meeting transcript next."><textarea rows={3} value={context} onChange={event=>setContext(event.target.value)}/></Field>
    {(existing?.contract?.accepted||existing?.execution.status==='live')&&<Note>This client has an accepted project. Open its workspace to review it or start a follow-on from Maintenance.</Note>}
    {error&&<p className="error" role="alert">{error}</p>}
    <div className="modal-actions"><button className="btn primary" disabled={Boolean(existing?.contract?.accepted||existing?.execution.status==='live')}>Continue to client context</button></div>
  </form></Modal>;
}

export function Library({ templates }: { templates: Template[] }) {
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('Business use cases');
  const [preview,setPreview]=useState<Template>();
  const [category,setCategory]=useState<string>();
  const cases=opportunities.filter(item=>`${item.title} ${item.problem}`.toLowerCase().includes(search.toLowerCase()));
  const visible=templates.filter(item=>item.active&&(!category||item.sector===category)&&`${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="page"><div className="page-title"><div><h1>Library</h1><p>Browse what to sell, how it could work, and which assets can help deliver it.</p></div></div>
    <div className="library-tools"><div className="segmented">{['Business use cases','Technical assets'].map(value=><button className={filter===value?'active':''} key={value} onClick={()=>{setFilter(value);setCategory(undefined);setSearch('');}}>{value}</button>)}</div><label className="search"><Search size={16}/><input aria-label="Search library" placeholder="Search library…" value={search} onChange={event=>setSearch(event.target.value)}/></label></div>
    {filter==='Business use cases'?<div className="library-grid">{cases.map(item=><article className="asset-card" key={item.sector}><span className="tile-icon"><Sparkles size={18}/></span><h3>{item.title}</h3><p>{item.impact}</p><details><summary>Solution blueprint</summary><p>{item.experience??item.why}</p>{item.steps&&<ol className="fact-list">{item.steps.map(step=><li key={step}>{step}</li>)}</ol>}</details><button className="text-control" onClick={()=>{setFilter('Technical assets');setCategory(item.sector);setSearch('');}}>View related assets</button></article>)}</div>:
      <div className="library-grid">{visible.map(item=><TemplateCard key={item.id} template={item} action={<button className="text-control" onClick={()=>setPreview(item)}>Details</button>}/>)}</div>}
    {(filter==='Business use cases'?!cases.length:!visible.length)&&<div className="empty panel"><Boxes size={22}/><strong>No matches</strong><p>Try a different search or clear the category.</p>{category&&<button className="btn" onClick={()=>setCategory(undefined)}>Show all assets</button>}</div>}
    <details className="section-gap"><summary>Published NitroStack examples</summary><p>APAF connected guided client discovery to an existing delivery workflow. Devtron used MCP tools and a widget to expose operational information. These examples describe their own implementations.</p><div className="row-actions"><a href="https://nitrostack.ai/case-studies/apaf-wekan-mcp-runtime-project-guide" target="_blank" rel="noreferrer">APAF case study</a><a href="https://nitrostack.ai/case-studies/how-devtron-brought-kubernetes-operations-into-mcp-with-nitrostack" target="_blank" rel="noreferrer">Devtron case study</a></div></details>
    {preview&&<Modal title={preview.name} subtitle={preview.description} onClose={()=>setPreview(undefined)}><div className="dialog-content"><AssetDetails template={preview}/></div></Modal>}
  </div>;
}

export function AssetDetails({template}: {template:Template}) {
  const related=opportunities.find(item=>item.sector===template.sector);
  return <>
    <div><h3>Source and readiness</h3><p>{template.source??'Illustrative Agency Kit blueprint'} · {template.mode==='one-click'?'One-click path simulated':'Configurable component'}{related?` · ${related.title}`:''}</p>{template.sourceUrl&&<a href={template.sourceUrl} target="_blank" rel="noreferrer">Open source documentation</a>}</div>
    <div><h3>Supported functionality</h3><ul className="plain-list">{template.capabilities.map(value=><li key={value}><Check size={15}/>{value}</li>)}</ul></div>
    <div><h3>Integrations and permissions</h3><p>{template.integrations.join(', ')||'Confirm required sources'} · {template.permissions??'Client-approved access and scopes required'}</p></div>
    <div><h3>Customization and limitations</h3><p>{template.customization??template.setup.join('. ')??'Confirm configuration'}</p><p>{template.limitations??'Verify access and implementation against the client systems before committing.'}</p></div>
  </>;
}

export function Team({ agency, change }: { agency: Agency; change: (agency: Agency) => boolean }) {
  const [draft,setDraft] = useState<Member>();
  const [remove,setRemove] = useState<Member>();
  const [error,setError] = useState('');
  function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    if (!draft.name.trim()) {setError('Enter a member name.');return;}
    if (agency.members.some(member => member.id !== draft.id && member.email.toLowerCase() === draft.email.toLowerCase())) {setError('This email is already on the team.');return;}
    const members = agency.members.some(member => member.id === draft.id) ? agency.members.map(member => member.id === draft.id ? draft : member) : [...agency.members,draft];
    if (change({...agency,members})) setDraft(undefined);
  }
  return <div className="page"><div className="page-title"><div><h1>Team</h1><p>Manage the people in the {agency.name} demo workspace.</p></div><button className="btn primary" onClick={() => {setError('');setDraft({id:id(),name:'',email:'',role:'Member'});}}><Plus size={16}/>Add member</button></div>
    <Panel title="Team members" detail="Names, contact details and workspace roles."><div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead><tbody>{agency.members.map(member => <tr key={member.id}><td><div className="member-name"><span className="avatar">{member.name.split(' ').map(word=>word[0]).slice(0,2).join('')}</span><strong>{member.name}</strong></div></td><td>{member.email}</td><td><Badge>{member.role}</Badge></td><td><div className="row-actions"><button className="text-control" aria-label={`Edit ${member.name}`} onClick={() => {setError('');setDraft(member);}}>Edit</button><button className="text-control danger" aria-label={`Remove ${member.name}`} onClick={() => setRemove(member)}>Remove</button></div></td></tr>)}</tbody></table></div>{!agency.members.length && <div className="empty">No team members yet.</div>}</Panel>
    {draft && <Modal title={agency.members.some(member=>member.id === draft.id) ? 'Edit team member' : 'Add team member'} onClose={() => setDraft(undefined)}><form className="dialog-content" onSubmit={save}><Field label="Name"><input required value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></Field><Field label="Email"><input required type="email" value={draft.email} onChange={e=>setDraft({...draft,email:e.target.value})}/></Field><Field label="Role"><select value={draft.role} onChange={e=>setDraft({...draft,role:e.target.value as Member['role']})}><option>Member</option><option>Owner</option></select></Field>{error && <p role="alert" className="error">{error}</p>}<div className="modal-actions"><button className="btn primary">Save member</button></div></form></Modal>}
    {remove && <Modal title="Remove team member?" onClose={()=>setRemove(undefined)}><div className="dialog-content"><p>{remove.name} will be removed from this workspace’s team list.</p><div className="modal-actions"><button className="btn" onClick={()=>setRemove(undefined)}>Cancel</button><button className="btn destructive" onClick={() => {if(change({...agency,members:agency.members.filter(member=>member.id!==remove.id)}))setRemove(undefined);}}>Remove member</button></div></div></Modal>}
  </div>;
}
