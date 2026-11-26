import { useEffect, useState, type ReactNode } from 'react';
import { Activity, ArrowUpRight, BriefcaseBusiness, Building2, Compass, ShieldCheck } from 'lucide-react';
import { id } from './domain';
import { demoLink, endSession, getSession, loadScenario, navigate, readDemoRoute, resetScenario, scenarioList, startSession, storeScenario, type Scenario, type Session } from './demo-state';
import type { Agency } from './model';
import { Field, Logo, Modal, Note } from './ui';

export function DemoRoot({workspace}: {workspace:(scenario:Scenario,session:Session,signOut:()=>void)=>ReactNode}) {
  const [route,setRoute]=useState(readDemoRoute);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    const update=()=>{setRoute(readDemoRoute());window.scrollTo(0,0);};
    window.addEventListener('hashchange',update);
    return ()=>window.removeEventListener('hashchange',update);
  },[]);
  const {scenario,path}=route;
  const session=getSession(scenario);
  function signOut() {
    endSession(scenario);
    setRoute({scenario,path:'signin'});
    setRefresh(value=>value+1);
    navigate('signin',scenario);
  }
  if(path==='launcher')return <Launcher/>;
  if(path.startsWith('invite/'))return <Invite key={path} scenario={scenario} token={path.split('/')[1]}/>;
  if(['signup','setup','signin'].includes(path)||!session) return <Authentication key={scenario+path} scenario={scenario} path={path} session={session}/>;
  if(session.role==='admin'&&!path.startsWith('admin'))return <Frame title="NitroStack Admin"><p>Agency workspaces open through an invitation or an agency demo.</p><a className="btn primary" href={demoLink(scenario,'admin/agencies')}>Back to agencies</a></Frame>;
  if(path.startsWith('admin')&&session.role!=='admin')return <Frame title="Admin access required"><p>Open the NitroStack Admin demo from the scenario launcher.</p><a className="btn primary" href={demoLink(scenario,'clients')}>Return to Clients</a></Frame>;
  return <div key={scenario+refresh}>{workspace(scenario,session,signOut)}</div>;
}

function Launcher() {
  const [reset,setReset]=useState<Scenario>();
  const [error,setError]=useState('');
  const icons=[Building2,BriefcaseBusiness,Compass,Activity];
  const enter=(scenario:Scenario)=>{
    const store=loadScenario(scenario);
    try {
      if(scenario==='new-agency'){navigate('signup',scenario);return;}
      if(scenario==='admin-demo'){
        startSession(scenario,{role:'admin',email:'admin@nitrostack.example'});
        navigate('admin/agencies',scenario);return;
      }
      const agency=store.agencies.find(item=>item.id===store.activeAgency)??store.agencies[0];
      startSession(scenario,{role:'agency',email:agency.email});
      navigate(scenario==='live-client'?'client/harbor/maintain':'clients',scenario);
    } catch {setError('This browser could not open the demo session. Enable browser storage and retry.');}
  };
  return <div className="entry-shell launcher"><header className="entry-top"><div className="entry-brand"><Logo/><span>NitroStack <strong>Agency Kit</strong></span></div><span className="entry-context">Demo launcher</span></header>
    <main className="launcher-content">
      <h1>Choose a demo scenario</h1>
      <p>Each scenario keeps its own progress in this browser.</p>
      <div className="scenario-list">{scenarioList.map((item,index)=>{
        const Icon=icons[index];
        return <div className="scenario-row" key={item.key}>
          <button className="scenario-card" onClick={()=>enter(item.key)}><span className="tile-icon"><Icon size={18}/></span><span><strong>{item.title}</strong><small>{item.description}</small></span><ArrowUpRight size={17}/></button>
          <button className="text-control scenario-reset" aria-label={`Reset ${item.title}`} onClick={()=>setReset(item.key)}>Reset</button>
        </div>;
      })}</div>
      <div className="launcher-tools"><a className="btn" href={demoLink('existing-agency','signin')}>Sign in to a demo account</a><button className="btn" onClick={()=>enter('admin-demo')}><ShieldCheck size={16}/>NitroStack Admin Portal</button><button className="text-control" onClick={()=>setReset('admin-demo')}>Reset Admin demo</button></div>
      {error&&<p className="error" role="alert">{error}</p>}
    </main>
    {reset&&<Modal title="Reset this scenario?" onClose={()=>setReset(undefined)}><div className="dialog-content"><p>This replaces saved changes for the selected scenario with its starting data.</p><div className="actions"><button className="btn" onClick={()=>setReset(undefined)}>Keep changes</button><button className="btn destructive" onClick={()=>{try{resetScenario(reset);setReset(undefined);setError('Scenario restored.');}catch{setError('Browser storage could not be reset.');}}}>Reset scenario</button></div></div></Modal>}
  </div>;
}

function Frame({title,detail,children}: {title:string;detail?:string;children:ReactNode}) {
  return <div className="entry-shell"><header className="entry-top"><div className="entry-brand"><Logo/><span>NitroStack <strong>Agency Kit</strong></span></div><a href="#" className="text-control">Demo launcher</a></header><main className="auth-content"><h1>{title}</h1>{detail&&<p>{detail}</p>}{children}</main></div>;
}

function Authentication({scenario,path,session}: {scenario:Scenario;path:string;session?:Session}) {
  const store=loadScenario(scenario);
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [agencyName,setAgencyName]=useState('');
  const [service,setService]=useState('');
  const [capability,setCapability]=useState<''|'hands-on'|'needs-help'>('');
  const [error,setError]=useState('');
  const [choices,setChoices]=useState<Agency[]>([]);
  const nextPath=path==='signin'||path==='signup'||path==='setup'?'clients':path;
  const draftKey='nitrostack-signup-'+scenario;
  const profile=readSignup(draftKey);
  const accounts=store.agencies.filter(agency=>agency.active);
  function enter(agency:Agency,authEmail:string) {
    try {
      storeScenario(scenario,{...store,activeAgency:agency.id});
      startSession(scenario,{role:'agency',email:authEmail});
      navigate(nextPath.startsWith('admin')?'clients':nextPath,scenario);
    } catch {setError('Browser storage could not save the workspace. Try again.');}
  }
  if(path==='signup')return <Frame title="Create your account" detail="Self-service signup for this local demo.">
    <form className="auth-form" onSubmit={event=>{
      event.preventDefault();
      if(!name.trim())return setError('Enter your name.');
      if(accounts.some(agency=>agency.email.toLowerCase()===email.trim().toLowerCase()||agency.members.some(member=>member.email.toLowerCase()===email.trim().toLowerCase())))return setError('That email already has an account. Sign in to continue.');
      try{sessionStorage.setItem(draftKey,JSON.stringify({name:name.trim(),email:email.trim().toLowerCase()}));navigate('setup',scenario);}catch{setError('Browser storage is unavailable.');}
    }}>
      <Field label="Full name"><input required autoComplete="name" value={name} onChange={event=>setName(event.target.value)}/></Field>
      <Field label="Work email"><input required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)}/></Field>
      {error&&<p role="alert" className="error">{error}</p>}
      <button className="btn primary">Create account</button>
      <div className="row-actions"><button type="button" className="text-control" onClick={()=>{let suffix=1;while(accounts.some(agency=>agency.email===`jules${suffix===1?'':suffix}@fieldline.example`))suffix++;setName('Jules Hart');setEmail(`jules${suffix===1?'':suffix}@fieldline.example`);}}>Fill demo data</button><a href={demoLink(scenario,'signin')}>Sign in</a></div>
    </form>
  </Frame>;
  if(path==='setup'&&profile)return <Frame title="Set up your agency" detail={`Workspace owner · ${profile.email}`}>
    <form className="auth-form" onSubmit={event=>{
      event.preventDefault();
      if(!agencyName.trim())return setError('Enter your agency name.');
      const latest=loadScenario(scenario);
      const duplicate=latest.agencies.find(agency=>agency.email.toLowerCase()===profile.email);
      const agency:Agency=duplicate??{id:id(),name:agencyName.trim(),owner:profile.name,email:profile.email,active:true,created:new Date().toISOString(),invitation:id(),members:[{id:id(),name:profile.name,email:profile.email,role:'Owner'}],preferences:{service:service||'Web and marketing',capability:capability||'hands-on',rate:62.5,margin:40}};
      try{
        storeScenario(scenario,{...latest,agencies:duplicate?latest.agencies:[...latest.agencies,agency],activeAgency:agency.id});
        startSession(scenario,{role:'agency',email:profile.email});
        sessionStorage.removeItem(draftKey);
        navigate('clients',scenario);
      }catch{setError('Could not save the workspace. Check browser storage and retry.');}
    }}>
      <Field label="Agency name"><input required value={agencyName} onChange={event=>setAgencyName(event.target.value)}/></Field>
      <details><summary>Agency services (optional)</summary><div className="auth-optional">
        <Field label="Service type"><select value={service} onChange={event=>setService(event.target.value)}><option value="">Choose if known</option><option>Web and marketing</option><option>Software consultancy</option><option>Business consultancy</option><option>Automation agency</option></select></Field>
        <Field label="Implementation capability"><select value={capability} onChange={event=>setCapability(event.target.value as typeof capability)}><option value="">Choose if known</option><option value="hands-on">We can build it</option><option value="needs-help">We need delivery help</option></select></Field>
      </div></details>
      {error&&<p role="alert" className="error">{error}</p>}
      <button className="btn primary">Create workspace</button>
      <button type="button" className="text-control" onClick={()=>setAgencyName('Fieldline Studio')}>Fill demo data</button>
    </form>
  </Frame>;
  return <Frame title="Sign in" detail="Use a demo email address to open your workspace.">
    <form className="auth-form" onSubmit={event=>{
      event.preventDefault();
      const normalized=email.trim().toLowerCase();
      if(scenario==='admin-demo'&&normalized==='admin@nitrostack.example'){
        startSession(scenario,{role:'admin',email:normalized});navigate('admin/agencies',scenario);return;
      }
      const matching=accounts.filter(agency=>agency.email.toLowerCase()===normalized||agency.members.some(member=>member.email.toLowerCase()===normalized));
      if(matching.length===1)enter(matching[0],normalized);
      else if(matching.length>1){setChoices(matching);setError('');}
      else setError('No active demo workspace uses that email.');
    }}>
      <Field label="Work email"><input required type="email" autoComplete="email" value={email} onChange={event=>{setEmail(event.target.value);setChoices([]);}}/></Field>
      {error&&<p role="alert" className="error">{error}</p>}
      {choices.length>0?<div><h2>Choose your agency</h2>{choices.map(agency=><button type="button" className="btn" key={agency.id} onClick={()=>enter(agency,email.trim().toLowerCase())}>{agency.name}</button>)}</div>:<button className="btn primary">Sign in</button>}
      <a href={demoLink(scenario,'signup')}>Create an account</a>
      {session&&<a href={demoLink(scenario,session.role==='admin'?'admin/agencies':'clients')}>Return to workspace</a>}
    </form>
    {(accounts.length>0||scenario==='admin-demo')&&<details className="section-gap"><summary>Demo accounts</summary><div className="demo-accounts">{scenario==='admin-demo'&&<button className="btn" onClick={()=>setEmail('admin@nitrostack.example')}>NitroStack administrator</button>}{accounts.map(agency=><button key={agency.id} className="btn" onClick={()=>setEmail(agency.email)}>{agency.name}</button>)}</div></details>}
  </Frame>;
}

function readSignup(key:string):{name:string;email:string}|undefined {
  try {const raw=sessionStorage.getItem(key);return raw?JSON.parse(raw):undefined;}catch{return undefined;}
}

function Invite({scenario,token}: {scenario:Scenario;token:string}) {
  const [error,setError]=useState('');
  const store=loadScenario(scenario);
  const invitation=store.agencies.find(agency=>agency.invitation===token&&agency.active);
  return <Frame title={invitation?`Join ${invitation.name}`:'Invitation unavailable'} detail={invitation?`Invitation for ${invitation.email}`:'The invitation is missing or the agency is inactive.'}>
    {invitation?<><Note>Accepting this demo invitation opens the agency workspace in this browser.</Note><button className="btn primary" onClick={()=>{
      try{
        storeScenario(scenario,{...store,activeAgency:invitation.id});startSession(scenario,{role:'agency',email:invitation.email});navigate('clients',scenario);
      }catch{setError('Browser storage could not save the invitation.');}
    }}>Accept invitation</button>{error&&<p role="alert" className="error">{error}</p>}</>:<a className="btn primary" href={demoLink(scenario,'signin')}>Go to sign-in</a>}
  </Frame>;
}
