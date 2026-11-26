import { useState, type FormEvent } from 'react';
import { Boxes, Building2, Check, ChevronDown, ChevronRight, Filter, Plus, Search, Sparkles } from 'lucide-react';
import { defaultPreferences, economics } from './economics';
import { blankClient, opportunities } from './seed';
import { createProposal, id, nextStage, requirement, status, stepLabels, validWebsite } from './domain';
import type { Agency, Client, Intake, Member, Stage, Template } from './model';
import { Uploads } from './intake';
import { Badge, ClientIcon, Field, Modal, Note, Panel, Status, TemplateCard } from './ui';

export function Dashboard({agency,clients,templates,add,open,explore,fill}: {agency:Agency;clients:Client[];templates:Template[];add:()=>void;open:(client:Client)=>void;explore:()=>void;fill:()=>void}) {
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('All statuses');
  const statuses=['All statuses',...new Set(clients.map(status))];
  const matching=clients.filter(client=>`${client.company} ${client.selection.title} ${client.industry}`.toLowerCase().includes(search.toLowerCase())&&(filter==='All statuses'||status(client)===filter)).sort((a,b)=>b.updated.localeCompare(a.updated));
  if(!clients.length)return <div className="page"><div className="page-title"><h1>Clients</h1></div><div className="workspace-empty"><span className="tile-icon"><Building2 size={22}/></span><h2>Find something new to sell to your clients</h2><p>Add an existing client to discover an opportunity or prepare an offer.</p><button className="btn primary" onClick={add}><Plus size={16}/>Add your first client</button><div className="row-actions"><button className="text-control" onClick={explore}>Explore templates</button><button className="text-control" onClick={fill}>Fill demo data</button></div></div></div>;
  return <div className="page dashboard">
    <div className="page-title"><div><h1>Clients</h1><p>{agency.name}</p></div><button className="btn primary" onClick={add}><Plus size={16}/>Add client</button></div>
    <section className="client-table">
      <div className="table-heading"><h2>Client work</h2><div className="table-controls"><label className="search"><Search size={16}/><input aria-label="Search clients" placeholder="Search clients…" value={search} onChange={event=>setSearch(event.target.value)}/></label>{statuses.length>2&&<label className="filter"><Filter size={15}/><select aria-label="Filter by status" value={filter} onChange={event=>setFilter(event.target.value)}>{statuses.map(value=><option key={value}>{value}</option>)}</select><ChevronDown size={13}/></label>}</div></div>
      <div className="table-scroll"><table><thead><tr><th>Client</th><th>Current work</th><th>Status</th><th>Next action</th><th><span className="sr-only">Open</span></th></tr></thead>
      <tbody>{matching.map(client=>{
        const next=nextStage(client,templates);
        const objective=client.selection.title||client.deployments?.at(-1)?.title||(client.intake.path==='known'?'Client requirement':'Explore an opportunity');
        return <tr key={client.id} onClick={()=>open(client)}><td><button className="client-link" onClick={event=>{event.stopPropagation();open(client);}}><ClientIcon client={client} small/><span><strong>{client.company}</strong><small>{client.website?new URL(client.website).hostname:client.industry}</small></span></button></td><td>{objective}</td><td><Status client={client}/></td><td className="muted">{stepLabels[next]}</td><td><ChevronRight size={16}/></td></tr>;
      })}</tbody></table></div>
      {!matching.length&&<div className="empty"><strong>No clients match</strong><button className="text-control" onClick={()=>{setSearch('');setFilter('All statuses');}}>Clear filters</button></div>}
    </section>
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
    
    {error && <p className="error" role="alert">{error}</p>}
    <div className="modal-actions"><button type="button" className="btn" onClick={close}>Cancel</button><button className="btn primary">{client ? 'Save changes' : 'Create client'}</button></div>
  </form></Modal>;
}

export function QuickStart({agency,clients,templates,save,close}: {agency:Agency;clients:Client[];templates:Template[];save:(client:Client,step:Stage)=>boolean;close:()=>void}) {
  const [path,setPath]=useState<Intake['path']>();
  const [selected,setSelected]=useState('');
  const [website,setWebsite]=useState('');
  const [name,setName]=useState('');
  const [context,setContext]=useState('');
  const [notes,setNotes]=useState('');
  const [files,setFiles]=useState<Client['intake']['files']>([]);
  const [reading,setReading]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const existing=clients.find(item=>item.id===selected);
  const options=clients.filter(item=>!item.contract?.accepted&&item.execution.status!=='live');
  function useClient(client?:Client){
    setSelected(client?.id??'');setWebsite(client?.website??'');setName(client?.company??'');setContext(path==='known'?client?.intake.manual??'':client?.description??'');setNotes(client?.intake.transcript??'');setFiles(client?.intake.files??[]);setError('');
  }
  function submit(event:FormEvent){
    event.preventDefault();
    if(busy||reading||!path)return;
    const url=website.trim();
    if(url&&!validWebsite(url)){setError('Enter a full website URL, or use the description or brief field.');return;}
    if(!existing&&!url&&!context.trim()&&!notes.trim()&&!files.some(file=>file.text)){setError('Add a website or describe one business process worth exploring.');return;}
    const duplicate=url?clients.find(item=>item.website&&new URL(item.website).hostname===new URL(url).hostname):undefined;
    if(duplicate&&duplicate.id!==selected){useClient(duplicate);setError('This website belongs to an existing client. Review the details to continue.');return;}
    if(existing?.contract?.accepted||existing?.execution.status==='live'){setError('Open the existing project or explore an extension from Maintain.');return;}
    const profile=agency.preferences??defaultPreferences;
    const base=existing??blankClient(id(),agency.id);
    const commercial=existing?base.commercial:{...base.commercial,rate:profile.rate,target:profile.margin};
    if(!existing)commercial.price=economics(commercial).targetPrice??commercial.price;
    const sample=(!existing&&url==='https://bloomandco.example'&&name==='Bloom & Co.')?'Fictional storefront lists furniture dimensions, materials and prices. Collection search and filters already exist.':undefined;
    const updated:Client={...base,company:name.trim()||(url?new URL(url).hostname.replace(/^www\./,''):'New client'),website:url,
      websiteContext:existing&&url===existing.website?existing.websiteContext:sample,description:path==='discover'?context.trim():base.description,commercial,discoveryDeferred:false,
      intake:{...base.intake,path,manual:path==='known'?context.trim():base.intake.manual,transcript:notes.trim(),files,analyzed:true}};
    if(path==='known'&&!requirement(updated)){setError('Paste the requirement, meeting notes, or a readable text attachment.');return;}
    setError('');setBusy(true);
    const prepared=path==='known'?createProposal(updated,templates):updated;
    if(save(prepared,path==='known'?'Solution':'Opportunities'))close();
    else setBusy(false);
  }
  return <Modal title={path==='discover'?'Find something to sell':path==='known'?'Prepare a client requirement':'How would you like to get started?'} onClose={close}>
    {!path?<div className="dialog-content"><div className="entry-options">
      <button className="choice-button" onClick={()=>setPath('discover')}><strong>Find something to sell</strong><small>Start with your client’s business.</small><ChevronRight size={16}/></button>
      <button className="choice-button" onClick={()=>setPath('known')}><strong>I have a client requirement</strong><small>Turn an existing brief into a proposal.</small><ChevronRight size={16}/></button>
    </div></div>:<form className="dialog-content" onSubmit={submit}>
      {options.length>0&&<Field label="Existing client (optional)"><select value={selected} onChange={event=>useClient(clients.find(item=>item.id===event.target.value))}><option value="">New client</option>{(existing&&!options.some(item=>item.id===existing.id)?[...options,existing]:options).map(item=><option key={item.id} value={item.id}>{item.company}</option>)}</select></Field>}
      {path==='discover'&&<Field label="Client website"><input value={website} onChange={event=>setWebsite(event.target.value)} placeholder="https://company.example"/></Field>}
      <Field label={path==='discover'?'Business description (alternative to website)':'Client requirement'}><textarea rows={3} value={context} onChange={event=>setContext(event.target.value)} placeholder={path==='discover'?'What does the business sell?':'Paste the request or describe what the client needs.'}/></Field>
      <details open={Boolean(name)}><summary>Client name and optional context</summary><div className="optional-fields">
        <Field label="Company name (optional)"><input value={name} onChange={event=>setName(event.target.value)}/></Field>
        {path==='known'&&<Field label="Client website"><input value={website} onChange={event=>setWebsite(event.target.value)} placeholder="https://company.example"/></Field>}
        <Field label="Meeting notes or transcript"><textarea rows={3} value={notes} onChange={event=>setNotes(event.target.value)}/></Field>
        <Uploads files={files} change={setFiles} purpose="Upload requirement document" onBusy={setReading}/>
      </div></details>
      {website&&!existing?.websiteContext&&<p className="subcopy">Website retrieval is unavailable here. Paste relevant text if needed.</p>}
      {error&&<p className="error" role="alert">{error}</p>}
      <div className="modal-actions spread"><div className="row-actions"><button type="button" className="text-control" onClick={()=>setPath(undefined)}>Back</button><button type="button" className="text-control" onClick={()=>{
        if(path==='discover'){
          const demo=clients.find(client=>client.id==='alder'&&!client.contract?.accepted&&client.execution.status!=='live');
          if(demo){useClient(demo);return;}
          setName('Bloom & Co.');setWebsite('https://bloomandco.example');setContext('Shopify furniture retailer selling compact sofas and dining tables. Customers compare dimensions, material and price.');setSelected('');
        }else{setSelected('');setName('Swiftline Logistics');setWebsite('https://swiftline.example');setContext('Let authorized shippers retrieve shipment status, destination, ETA and dispatch exceptions across the carrier and dispatch systems.');}
      }}>Fill demo data</button></div>
      <button className="btn primary" disabled={reading||busy}>{path==='known'?'Prepare solution':'Find opportunities'}</button></div>
    </form>}
  </Modal>;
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

export function Team({ agency, change, embedded=false }: { agency: Agency; change: (agency: Agency) => boolean; embedded?:boolean }) {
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
  return <div className={embedded?'':'page'}><div className="page-title"><div><h1>{embedded?'Agency members':'Team'}</h1>{!embedded&&<p>Manage your agency team.</p>}</div><button className="btn primary" onClick={() => {setError('');setDraft({id:id(),name:'',email:'',role:'Member'});}}><Plus size={16}/>Add member</button></div>
    <Panel title="Team members" detail="Names, contact details and workspace roles."><div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead><tbody>{agency.members.map(member => <tr key={member.id}><td><div className="member-name"><span className="avatar">{member.name.split(' ').map(word=>word[0]).slice(0,2).join('')}</span><strong>{member.name}</strong></div></td><td>{member.email}</td><td><Badge>{member.role}</Badge></td><td><div className="row-actions"><button className="text-control" aria-label={`Edit ${member.name}`} onClick={() => {setError('');setDraft(member);}}>Edit</button><button className="text-control danger" aria-label={`Remove ${member.name}`} onClick={() => setRemove(member)}>Remove</button></div></td></tr>)}</tbody></table></div>{!agency.members.length && <div className="empty">No team members yet.</div>}</Panel>
    {draft && <Modal title={agency.members.some(member=>member.id === draft.id) ? 'Edit team member' : 'Add team member'} onClose={() => setDraft(undefined)}><form className="dialog-content" onSubmit={save}><Field label="Name"><input required value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></Field><Field label="Email"><input required type="email" value={draft.email} onChange={e=>setDraft({...draft,email:e.target.value})}/></Field><Field label="Role"><select value={draft.role} onChange={e=>setDraft({...draft,role:e.target.value as Member['role']})}><option>Member</option><option>Owner</option></select></Field>{error && <p role="alert" className="error">{error}</p>}<div className="modal-actions"><button className="btn primary">Save member</button></div></form></Modal>}
    {remove && <Modal title="Remove team member?" onClose={()=>setRemove(undefined)}><div className="dialog-content"><p>{remove.name} will be removed from this workspace’s team list.</p><div className="modal-actions"><button className="btn" onClick={()=>setRemove(undefined)}>Cancel</button><button className="btn destructive" onClick={() => {if(change({...agency,members:agency.members.filter(member=>member.id!==remove.id)}))setRemove(undefined);}}>Remove member</button></div></div></Modal>}
  </div>;
}
