import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Building2, Check, ChevronDown, ChevronRight, ChevronsUpDown, CircleHelp, FileSignature, LayoutTemplate, Menu, Pencil, RotateCcw, Settings, ShieldCheck, Users, X } from 'lucide-react';
import { Admin, adminTabs } from './admin';
import { ClientForm, Dashboard, Library, QuickStart, Team } from './dashboard';
import { accepted, buildReady, currentFeedback, deploymentReady, journey, migrateStore, nextStage, reconcile, solution, stages, stepLabels } from './domain';
import { ExecutionStage, LaunchStage } from './execution';
import { AgencySettings } from './agency-settings';
import { Assistance } from './assistance';
import { Maintenance, ReleasePreview } from './maintenance';
import { Opportunities, Requirements } from './intake';
import type { Agency, Client, Intake, Stage, Store } from './model';
import { CommercialStage } from './commercial';
import { ContractStage, FeedbackStage } from './sales';
import { blankExecution, initialStore } from './seed';
import { deploymentDuration } from './simulations';
import { SolutionStage } from './solution';
import { ClientIcon, Crumb, Logo, Modal, Note, Status } from './ui';
import './style.css';

const storageKey='nitrostack-agency-kit-v1';
const slug=(name: string)=>name.toLowerCase().replaceAll(' ','-');
const clientRoute=(id:string,stage:Stage)=>`client/${id}/${slug(stage)}`;
const readRoute=()=>location.hash.replace(/^#\/?/,'') || 'clients';
const navigate=(path:string)=>{location.hash=path;};
const load=()=>{
  try {
    const raw=localStorage.getItem(storageKey);
    if(raw){const parsed=JSON.parse(raw) as Store; if(parsed.agencies?.length && parsed.clients && parsed.templates && parsed.defaults)return reconcile(migrateStore(parsed));}
  } catch { /* The seeded workspace is available if stored data is unreadable. */ }
  return initialStore();
};

function App(){
  const [store,setStore]=useState(load);
  const storeRef=useRef(store);
  const [route,setRoute]=useState(readRoute);
  const [notice,setNotice]=useState<{text:string;bad?:boolean;key:number}>();
  const [profile,setProfile]=useState(false);
  const [mobile,setMobile]=useState(false);
  const [modal,setModal]=useState<'edit'|'reset'|'about'|'quick'|'settings'>();
  const [entry,setEntry]=useState<Intake['path']>('discover');
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const onHash=()=>{setRoute(readRoute());setProfile(false);setMobile(false);setModal(undefined);window.scrollTo(0,0);};
    window.addEventListener('hashchange',onHash);
    return ()=>window.removeEventListener('hashchange',onHash);
  },[]);
  useEffect(()=>{
    if(!notice)return;
    const timer=setTimeout(()=>setNotice(undefined),notice.bad?6500:2900);
    return ()=>clearTimeout(timer);
  },[notice]);

  function write(next:Store,message=''){
    const result=reconcile(next);
    try {localStorage.setItem(storageKey,JSON.stringify(result));}
    catch {setNotice({text:'This browser could not save the workspace. Remove large attachments or free local storage and try again.',bad:true,key:Date.now()});return false;}
    storeRef.current=result;
    setStore(result);
    if(message)setNotice({text:message,key:Date.now()});
    return true;
  }

  useEffect(()=>{
    if(!store.clients.some(client=>client.execution.status==='deploying'))return;
    const tick=()=>{
      const latest=storeRef.current;
      const now=Date.now();
      const due=latest.clients.filter(client=>client.execution.status==='deploying' && now-client.execution.startedAt>=deploymentDuration);
      if(!due.length)return;
      const clients=latest.clients.map(client=>{
        if(!due.includes(client))return client;
        const live=deploymentReady(client,latest.templates)&&!client.execution.fail;
        return {...client,updated:new Date(now).toISOString(),execution:{...client.execution,status:live?'deployed' as const:'failed' as const,fail:false,deployedAt:live?new Date(now).toISOString():''}};
      });
      write({...latest,clients},clients.filter(client=>due.some(item=>item.id===client.id)).every(client=>client.execution.status==='deployed')?'Simulated deployment completed. Verify the release.':'Simulated deployment failed. Retry from Launch.');
    };
    const timer=setInterval(tick,180);
    tick();
    return ()=>clearInterval(timer);
  },[store]);

  const agency=store.agencies.find(item=>item.id===store.activeAgency && item.active) ?? store.agencies.find(item=>item.active) ?? store.agencies[0];
  const [area,record,step]=route.split('/');
  const admin=area==='admin';
  const adminTab=adminTabs.find(value=>slug(value)===record) ?? 'Agencies';
  const client=(area==='client'||area==='release')?store.clients.find(item=>item.id===record && item.agencyId===agency.id):undefined;
  const release=area==='release'?client?.deployments?.find(item=>item.id===step):undefined;
  const clientStep=step==='sales-materials' ? 'Commercial' : stages.find(value=>slug(value)===step) ?? (client?nextStage(client,store.templates):'Requirements');
  const invites=area==='invite';
  const invited=invites?store.agencies.find(item=>item.invitation===record && item.active):undefined;
  const clients=store.clients.filter(item=>item.agencyId===agency.id);
  const pageName=admin?adminTab:(area==='templates'||area==='library')?'Library':area==='team'?'Team':'Clients';
  const open=(target:Client)=>navigate(clientRoute(target.id,nextStage(target,store.templates)));
  const login=(item:Agency)=>{if(item.active && write({...storeRef.current,activeAgency:item.id},`Opened ${item.name}`))navigate('clients');};
  const saveClient=(item:Client,message='')=>{
    const latest=storeRef.current;
    const previous=latest.clients.find(client=>client.id===item.id);
    if(previous && previous.agencyId!==item.agencyId)return false;
    const next={...item,updated:new Date().toISOString()};
    if(previous?.contract?.accepted && !next.contract?.accepted) next.execution={...blankExecution(),account:item.execution.account,files:item.execution.files,repo:item.execution.repo};
    return write({...latest,clients:previous?latest.clients.map(client=>client.id===item.id?next:client):[...latest.clients,next]},message);
  };
  const nav=admin?adminTabs.map((name,index)=>({name,icon:[Building2,LayoutTemplate,FileSignature][index],path:`admin/${slug(name)}`})):
    [{name:'Clients',icon:Building2,path:'clients'},{name:'Library',icon:LayoutTemplate,path:'library'},{name:'Team',icon:Users,path:'team'}];
  const initials=agency.owner.split(' ').filter(Boolean).map(word=>word[0]).slice(0,2).join('').toUpperCase();
  const saveSettings=(updated:Agency)=>write({...storeRef.current,agencies:storeRef.current.agencies.map(item=>item.id===updated.id?updated:item)},'Agency preferences saved');
  const changeTeam=(updated:Agency)=>write({...storeRef.current,agencies:storeRef.current.agencies.map(item=>item.id===updated.id?updated:item)},'Team updated');

  if(invites)return <div className="login-page"><div className="login-card"><Logo/><h1>{invited?invited.name:'Invitation unavailable'}</h1><p>{invited?'Open your NitroStack Agency Kit demo workspace.':'This link does not match an active agency in this browser.'}</p>{invited?<button className="btn primary" onClick={()=>login(invited)}>Sign in to demo workspace</button>:<button className="btn" onClick={()=>navigate('clients')}>Back to clients</button>}</div></div>;

  return <div className={`shell ${mobile?'mobile-open':''}`} key={revision}>
    {mobile&&<button className="mobile-overlay" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    <aside className="sidebar">
      <button className="brand" onClick={()=>navigate(admin?'admin/agencies':'clients')}><Logo/><span><strong>NitroStack</strong><small>Agency Kit</small></span></button>
      <div className="sidebar-main">
        <div className="profile-wrap"><button className="workspace-switch" aria-expanded={profile} onClick={()=>setProfile(!profile)}><span className="workspace-avatar">{admin?<ShieldCheck size={17}/>:agency.name.charAt(0)}</span><span className="workspace-name"><strong>{admin?'NitroStack Admin':agency.name}</strong><small>{admin?'Administration':'Agency workspace'}</small></span><ChevronsUpDown size={14} className="switch-arrows"/></button>
        {profile&&<><button className="dismiss-menu" aria-label="Close workspace menu" onClick={()=>setProfile(false)}/><div className="popover"><p>Switch workspace</p>{store.agencies.filter(item=>item.active).map(item=><button key={item.id} onClick={()=>{setProfile(false);login(item);}}><Building2 size={15}/>{item.name}{!admin&&agency.id===item.id&&<Check size={14}/>}</button>)}<button onClick={()=>{setProfile(false);navigate('admin/agencies');}}><ShieldCheck size={15}/>Admin portal{admin&&<Check size={14}/>}</button></div></>}
        </div>
        <div className="nav-label">{admin?'Administration':'Workspace'}</div>
        <nav aria-label="Primary">{nav.map(item=><a key={item.name} href={`#${item.path}`} aria-current={pageName===item.name?'page':undefined} className={pageName===item.name?'active':''}><item.icon size={18}/><span>{item.name}</span>{pageName===item.name&&<span className="nav-indicator"/>}</a>)}</nav>
      </div>
      <div className="sidebar-bottom"><div className="utility-nav"><button onClick={()=>navigate(admin?'clients':'admin/agencies')}><ShieldCheck size={17}/>{admin?'Agency workspace':'Admin portal'}<ChevronRight size={14}/></button>{!admin&&<button onClick={()=>setModal('settings')}><Settings size={16}/>Agency preferences</button>}<button onClick={()=>setModal('reset')}><RotateCcw size={16}/>Reset demo data</button></div>
        <button className="user-control" onClick={()=>{setProfile(!profile);}} aria-label="Switch user workspace"><span className="avatar">{admin?'NS':initials}</span><span><strong>{admin?'NitroStack Admin':agency.owner}</strong><small>{admin?'Demo administrator':'Agency owner'}</small></span><ChevronDown size={14}/></button>
      </div>
    </aside>
    <div className="main-shell"><header className="topbar"><div className="topbar-start"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={()=>setMobile(!mobile)}><Menu size={20}/></button><Crumb labels={client?['Clients',client.company]:admin?['Admin portal',adminTab]:['Workspace',pageName]} first={client?()=>navigate('clients'):undefined}/></div><div className="topbar-end"><span className="demo-badge"><i/> Demo environment</span><span className="topbar-divider"/><button className="icon-button" aria-label="About this prototype" onClick={()=>setModal('about')}><CircleHelp size={19}/></button></div></header>
      <main id="main">
        {admin?<Admin store={store} tab={adminTab} change={write} login={login}/>:
          (area==='templates'||area==='library')?<Library templates={store.templates}/>:
          area==='team'?<Team agency={agency} change={changeTeam}/>:
          area==='clients'?<Dashboard agency={agency} clients={clients} templates={store.templates} add={path=>{setEntry(path??'discover');setModal('quick');}} open={open}/>:
          client&&release?<ReleasePreview client={client} release={release}/>:area==='client'&&client?<ClientWorkspace key={client.id} client={client} stage={clientStep} store={store} agency={agency} save={saveClient} edit={()=>setModal('edit')}/>:
          <div className="page"><div className="page-title"><div><h1>{(area==='client'||area==='release')?'Client unavailable':'Page unavailable'}</h1><p>Return to Clients to open a project in this workspace.</p></div><button className="btn primary" onClick={()=>navigate('clients')}>Back to clients</button></div></div>}
      </main>
    </div>
    {modal==='settings'&&<AgencySettings agency={agency} save={saveSettings} close={()=>setModal(undefined)}/>}
    {modal==='quick'&&<QuickStart path={entry} agency={agency} clients={clients} close={()=>setModal(undefined)} save={item=>{
      if(!saveClient(item,'Client context saved'))return false;
      navigate(clientRoute(item.id,'Requirements'));return true;
    }}/>}
    {modal==='edit'&&client&&<ClientForm client={client} agency={agency.id} save={item=>saveClient(item,'Client profile updated')} close={()=>setModal(undefined)}/>}
    {modal==='reset'&&<Modal title="Reset demo data?" subtitle="Restore the original demo clients, agencies and library." onClose={()=>setModal(undefined)}><div className="dialog-content"><p>This clears the client projects, files, team changes and agencies saved by this prototype in this browser.</p><div className="modal-actions"><button className="btn" onClick={()=>setModal(undefined)}>Cancel</button><button className="btn destructive" onClick={()=>{if(write(initialStore(),'Original demo data restored')){setModal(undefined);setRevision(value=>value+1);navigate('clients');}}}>Reset demo data</button></div></div></Modal>}
    {modal==='about'&&<Modal title="NitroStack Agency Kit" subtitle="Prototype environment" onClose={()=>setModal(undefined)}><div className="dialog-content"><Note>Client projects and uploaded files are stored on this browser. Recommendations use local rules. Walkthroughs use scripted examples.</Note><p>Invitations, assistance booking, contract acceptance, account provisioning and Cloud deployment are simulated.</p><div className="modal-actions"><button className="btn" onClick={()=>setModal(undefined)}>Close</button></div></div></Modal>}
    {notice&&<div key={notice.key} className={`toast ${notice.bad?'bad':''}`} role={notice.bad?'alert':'status'}>{notice.bad?<CircleHelp size={17}/>:<Check size={17}/>}<span>{notice.text}</span><button className="icon-button" aria-label="Dismiss notification" onClick={()=>setNotice(undefined)}><X size={16}/></button></div>}
  </div>;
}

function ClientWorkspace({client,stage,store,agency,save,edit}: {client:Client;stage:Stage;store:Store;agency:Agency;save:(client:Client,message?:string)=>boolean;edit:()=>void}) {
  const go=(target:Stage)=>navigate(clientRoute(client.id,target));
  const group=journey.find(item=>(item.steps as Stage[]).includes(stage))??journey[0];
  const stageStart=(steps:Stage[])=>{
    if(steps.includes('Requirements'))return client.intake.analyzed?'Opportunities':'Requirements';
    if(steps.includes('Feedback'))return accepted(client)||currentFeedback(client)?.outcome==='approved'?'Contract':'Feedback';
    return steps[0];
  };
  const completed: Record<string,boolean>={Discover:client.intake.analyzed,Prepare:solution(client,store.templates).ready,Close:accepted(client),Build:buildReady(client,store.templates),Launch:client.execution.status==='live','Maintain & Upsell':false};
  const props={client,templates:store.templates,save,go};
  return <div className="page client-page">
    <div className="client-header"><div className="client-heading"><ClientIcon client={client}/><div><div className="client-title"><h1>{client.company}</h1><Status client={client}/></div><p>{[client.industry,client.contact,client.email].filter(Boolean).join(' · ')||'Client profile'}</p></div></div><div className="row-actions"><Assistance client={client} templates={store.templates} stage={group.name} save={save}/><button className="btn" onClick={edit}><Pencil size={15}/>Edit client</button></div></div>
    <div className="workflow">
      <nav aria-label="Client journey" className="stage-nav">{journey.map(item=><a key={item.name} href={`#${clientRoute(client.id,stageStart(item.steps))}`} className={item===group?'active':''} aria-current={item===group?'step':undefined}>{completed[item.name]&&<Check size={13}/>}<span>{item.name}</span></a>)}</nav>
      {group.steps.length>1&&<nav aria-label={group.name+' steps'} className="sub-nav">{group.steps.map(name=><a key={name} href={`#${clientRoute(client.id,name)}`} aria-current={name===stage?'page':undefined}>{stepLabels[name]}</a>)}</nav>}
    </div>
    <div className="stage-content" key={stage}>
      {stage==='Requirements'&&<Requirements key={client.website} {...props}/>}
      {stage==='Opportunities'&&<Opportunities {...props}/>}
      {stage==='Solution'&&<SolutionStage {...props} agency={agency}/>}
      {stage==='Commercial'&&<CommercialStage {...props} agency={agency}/>}
      {stage==='Feedback'&&<FeedbackStage {...props}/>}
      {stage==='Contract'&&<ContractStage {...props} agency={agency} defaults={store.defaults}/>}
      {stage==='Execution'&&<ExecutionStage {...props}/>}
      {stage==='Launch'&&<LaunchStage {...props}/>}
      {stage==='Maintain'&&<Maintenance {...props} agency={agency}/>}
    </div>
    <footer className="workspace-footer"><span><span className="footer-dot"/> {agency.name} workspace</span><span>Prototype · Saved on this browser</span></footer>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
