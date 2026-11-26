import { useEffect, useRef, useState } from 'react';
import { Cloud, GitBranch, Rocket, ServerCog } from 'lucide-react';
import type { Client, Template } from './model';
import { accepted, buildReady, date, deploymentReady, executionTasks, id, solution, validRepo } from './domain';
import { economics } from './economics';
import { deploymentDuration, provisionAccount } from './simulations';
import { Uploads } from './intake';
import { Architecture } from './solution';
import { Badge, Field, Modal, Note, Panel } from './ui';
import type { GoStage, SaveClient } from './workflow-types';

type Props = {client:Client;templates:Template[];save:SaveClient;go:GoStage};
const cloudGuide='https://docs.nitrostack.ai/docs/cloud/overview';

function blocked(go:GoStage) {
  return <Note>Implementation unlocks after agreement acceptance. <button className="text-control" onClick={()=>go('Contract')}>Review agreement</button></Note>;
}

export function ExecutionStage({client,templates,save,go}:Props) {
  const execution=client.execution;
  const plan=solution(client,templates);
  const tasks=executionTasks(client,templates);
  const [config,setConfig]=useState(execution.config);
  const [repo,setRepo]=useState(execution.repo);
  const [architecture,setArchitecture]=useState(false);
  const [error,setError]=useState('');
  const [repoError,setRepoError]=useState('');
  const [reading,setReading]=useState(false);
  const current=useRef(client);
  current.current=client;
  if(!accepted(client))return blocked(go);
  const done=execution.status==='live';
  const locked=done||execution.status==='deploying'||execution.status==='deployed';
  const custom=plan.route==='Custom development';
  const pendingConfig=config.trim()!==execution.config;
  const pendingRepo=custom&&repo.trim()!==execution.repo;
  const update=(patch:Partial<Client['execution']>,message?:string)=>save({...current.current,execution:{...current.current.execution,...patch,test:undefined,testRemediation:undefined}},message);
  return <div className="stage-stack">
    <Panel title="Build the approved solution" detail={plan.title} action={<Badge tone="purple">{plan.route==='One-click'?'One-click simulation':plan.route}</Badge>}>
      <div className="form-section"><p>{plan.scope}</p><div className="row-actions"><button className="text-control" onClick={()=>setArchitecture(true)}>Approved architecture</button><a href="https://docs.nitrostack.ai/docs/studio/overview" target="_blank" rel="noreferrer">NitroStudio</a>{custom&&<><a href="https://docs.nitrostack.ai/docs/getting-started/overview" target="_blank" rel="noreferrer">SDK</a><a href="https://docs.nitrostack.ai/docs/studio/compose" target="_blank" rel="noreferrer">Compose</a></>}</div><Note>Use the resources and checklist to implement independently, or open Get assistance for developer or delivery support.</Note></div>
    </Panel>
    <Panel title="Client account and configuration" action={<Badge>{execution.account?'Demo account ready':'Pending'}</Badge>}><div className="form-section">
      {execution.account?<code>{execution.account}</code>:<div><button className="btn primary" onClick={()=>update({account:provisionAccount(client.company)},'Simulated client account provisioned')}><ServerCog size={17}/>Provision demo account</button></div>}
      <form className="form-section flush" onSubmit={event=>{
        event.preventDefault();
        if(!config.trim()){setError('Describe the approved source or release profile.');return;}
        if(update({config:config.trim()},'Simulated configuration applied'))setError('');
      }}>
        <Field label={custom?'Release profile':'Approved source and configuration'} hint="Enter the source and configuration summary. Store credentials in the owner’s Cloud organization."><input disabled={locked} value={config} onChange={event=>setConfig(event.target.value)} placeholder={custom?'e.g. staging and production release with approval gates':'e.g. approved catalogue fields and connection rules'}/></Field>
        {error&&<p role="alert" className="error">{error}</p>}
        <div className="actions spread"><span>{pendingConfig?'Unapplied changes':execution.config?'Configuration applied':''}</span><button className={execution.account&&!execution.config?"btn primary":"btn"} disabled={locked||!execution.account}>Apply configuration</button></div>
      </form>
    </div></Panel>
    {custom&&<Panel title="Implementation files and repository"><div className="form-section">
      {locked?<ul className="fact-list">{execution.files.map(file=><li key={file.id}><a href={file.data} download={file.name}>{file.name}</a></li>)}</ul>:<Uploads files={execution.files} onBusy={setReading} purpose="Upload project documentation" change={files=>update({files},'Project documents updated')}/>}
      <form className="form-section flush" onSubmit={event=>{
        event.preventDefault();
        if(!validRepo(repo.trim())){setRepoError('Enter an HTTPS github.com owner/repository URL.');return;}
        if(update({repo:repo.trim()},'Repository linked'))setRepoError('');
      }}>
        <Field label="GitHub repository URL"><input disabled={locked} value={repo} onChange={event=>setRepo(event.target.value)} placeholder="https://github.com/owner/repository"/></Field>
        {repoError&&<p role="alert" className="error">{repoError}</p>}
        <div className="actions spread">{execution.repo?<a href={execution.repo} target="_blank" rel="noreferrer">{execution.repo}</a>:<span/>}<button className="btn" disabled={locked}><GitBranch size={16}/>Link repository</button></div>
      </form>
    </div></Panel>}
    {tasks.length>0&&<Panel title="Implementation checklist" action={<Badge>{tasks.filter(task=>execution.checked.includes(task)).length} / {tasks.length}</Badge>}><div className="checklist">{tasks.map(task=><label key={task} className="check-row"><input type="checkbox" disabled={locked||!execution.account} checked={execution.checked.includes(task)} onChange={event=>update({checked:event.target.checked?[...execution.checked,task]:execution.checked.filter(value=>value!==task)})}/>{task}</label>)}</div></Panel>}
    {buildReady(client,templates)&&!pendingConfig&&!pendingRepo&&!reading&&<div className="actions"><button className="btn primary" onClick={()=>go('Launch')}>Open release checks</button></div>}
    {architecture&&<Modal title="Approved architecture" subtitle={plan.title} onClose={()=>setArchitecture(false)} wide><div className="dialog-content"><Architecture client={client} plan={plan}/><div><h3>Approved scope</h3><p>{plan.scope}</p></div><div><h3>Implementation requirements</h3><ul className="fact-list">{plan.setup.map(task=><li key={task}>{task}</li>)}</ul></div></div></Modal>}
    {!locked&&!buildReady(client,templates)&&<Note>Provision the account, apply configuration and complete required work before testing. Custom builds also need a repository link.</Note>}
  </div>;
}

export function LaunchStage({client,templates,save,go}:Props) {
  const execution=client.execution;
  const plan=solution(client,templates);
  const [now,setNow]=useState(Date.now());
  const [testFailure,setTestFailure]=useState(false);
  const [deployFailure,setDeployFailure]=useState(false);
  const [verifyFailure,setVerifyFailure]=useState(false);
  const [remediation,setRemediation]=useState('');
  const [testRunning,setTestRunning]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>>();
  const deploying=execution.status==='deploying';
  const pendingVerification=execution.status==='deployed';
  const done=execution.status==='live';
  useEffect(()=>{
    if(!deploying)return;
    const interval=setInterval(()=>setNow(Date.now()),150);
    return ()=>clearInterval(interval);
  },[deploying]);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  if(!accepted(client))return blocked(go);
  if(!buildReady(client,templates))return <Note>Finish account setup, applied configuration and required tasks first. <button className="text-control" onClick={()=>go('Execution')}>Open Build</button></Note>;
  const update=(patch:Partial<Client['execution']>,message?:string)=>save({...client,execution:{...execution,...patch}},message);
  const frozen=deploying||pendingVerification||done||testRunning;
  const failedTest=Boolean(execution.test&&(!execution.test.functional||!execution.test.access));
  const needsRemediation=failedTest&&!execution.testRemediation;
  const ready=deploymentReady(client,templates);
  const testsPassed=execution.test?.functional&&execution.test.access;
  const progress=Math.min(99,Math.max(4,Math.round((now-execution.startedAt)/deploymentDuration*100)));
  const checks=[
    ['permissions','Required credentials and least-privilege access confirmed'],
    ['ownership','Client organization, ownership and billing confirmed'],
    ['production','Client approved production readiness'],
  ] as const;
  function runTests() {
    setTestRunning(true);
    timer.current=setTimeout(()=>{
      const functional=!testFailure;
      const access=Boolean(execution.permissions);
      const detail=!functional?'Functional check failed. Review source mapping and test against a known record.':!access?'Access check failed. Confirm client-approved credentials in the Cloud organization.':'Functional and access-control checks passed in the simulation.';
      update({test:{date:new Date().toISOString(),functional,access,detail},testRemediation:undefined},'Simulated test run completed');
      setTestFailure(false);setTestRunning(false);
    },520);
  }
  function verifyRelease() {
    if(!ready)return;
    if(verifyFailure){if(update({verificationFailed:true},'Simulated endpoint verification failed'))setVerifyFailure(false);return;}
    const stamp=new Date().toISOString();
    const totals=economics(client.commercial);
    const release={id:id(),title:plan.title,scope:plan.scope,date:stamp,owner:client.contact,account:execution.account,config:execution.config,
      monthly:totals.running,fee:totals.maintenanceFee,budget:totals.running,visits:0,credits:0,issue:'',extensionOrigin:client.extensionOrigin,unmetOrders:client.selection.opportunity==='product'?client.orderDemandBaseline:undefined,latestTest:{date:stamp,functional:true,access:true,detail:'Simulated endpoint and authorized access verification passed after deployment.'}};
    const next={...client,deployments:[...(client.deployments??[]),release],execution:{...execution,status:'live' as const,releaseVerified:true,verificationFailed:false,deployedAt:stamp}};
    if(save(next,'Release verified · Live'))go('Maintain');
  }
  return <div className="stage-stack">
    <Panel title={done?'Release verified':'Test and launch'} detail={plan.title} action={<Badge tone={done?'green':execution.status==='failed'?'orange':'purple'}>{done?'Live':pendingVerification?'Awaiting verification':deploying?'Deploying':execution.status==='failed'?'Deployment failed':'Simulation'}</Badge>}>
      <div className="form-section">
        {!done&&!pendingVerification&&!deploying&&<fieldset className="choice-set"><legend>Release prerequisites</legend>{checks.map(([key,label])=><label key={key} className="check-row"><input type="checkbox" checked={Boolean(execution[key])} disabled={frozen} onChange={event=>update({[key]:event.target.checked,...(key==='permissions'&&!failedTest?{test:undefined}:{})})}/>{label}</label>)}</fieldset>}
        {execution.test&&!deploying&&!pendingVerification&&!done&&<Note tone={testsPassed?'success':'warn'}>{execution.test.detail}</Note>}
        {needsRemediation&&!frozen&&<Field label="Remediation performed" hint="Update the approved source, authorization or mapping before rerunning tests."><input value={remediation} onChange={event=>setRemediation(event.target.value)}/></Field>}
        {done?<Note tone="success">Release verified on {date(execution.deployedAt)}. The deployment record is available in Maintain.</Note>:
        deploying?<><span role="status">Deploying to simulated NitroCloud · {progress}%</span><progress aria-label="Deployment progress" max="100" value={progress}/></>:
        pendingVerification?<><Note>Deployment completed. Verify endpoint readiness and authorized access.</Note>{execution.verificationFailed&&<Note tone="warn">The simulated endpoint is not ready. Review readiness and access in NitroCloud, then verify again. The deployment remains saved.</Note>}</>:
        execution.status==='failed'?<Note tone="warn">The simulated upload failed. Configuration and test results are saved. Retry or use the guided handoff.</Note>:null}
        {!done&&!deploying&&<details><summary>Simulation controls</summary><div className="optional-fields">
          {pendingVerification?<label className="check-row"><input type="checkbox" checked={verifyFailure} onChange={event=>setVerifyFailure(event.target.checked)}/>Simulate release verification failure</label>:
          <><label className="check-row"><input type="checkbox" checked={testFailure} disabled={frozen} onChange={event=>setTestFailure(event.target.checked)}/>Simulate functional test failure</label>
          <label className="check-row"><input type="checkbox" checked={deployFailure} onChange={event=>setDeployFailure(event.target.checked)}/>Simulate a deployment failure</label></>}
        </div></details>}
        <details><summary>Guided NitroCloud handoff</summary><ol className="fact-list"><li>Open the client’s organization and create or link the app.</li><li>Connect the approved repository or upload its ZIP. Configure credentials in the client’s Cloud organization.</li><li>Confirm app billing, deploy, and verify the endpoint, tests and access policy.</li></ol><div className="row-actions"><a href={cloudGuide} target="_blank" rel="noreferrer"><Cloud size={16}/> NitroCloud documentation</a><a href="https://docs.nitrostack.ai/docs/studio/test-cases" target="_blank" rel="noreferrer">NitroStudio test cases</a></div></details>
        <div className="actions">
          {done?<button className="btn primary" onClick={()=>go('Maintain')}>Open Maintain</button>:
          pendingVerification?<button className="btn primary" onClick={verifyRelease} disabled={!ready}>Verify release and go live</button>:
          deploying?null:
          needsRemediation?<button className="btn primary" disabled={!remediation.trim()} onClick={()=>update({testRemediation:remediation.trim()},'Remediation recorded. Retest the solution.')}>Record remediation</button>:
          ready?<><button className="btn" disabled={testRunning} onClick={runTests}>Run tests again</button><button className="btn primary" disabled={testRunning} onClick={()=>{
            const startedAt=Date.now();setNow(startedAt);
            if(update({status:'deploying',startedAt,fail:deployFailure},'Simulated deployment started'))setDeployFailure(false);
          }}><Rocket size={16}/>{execution.status==='failed'?'Retry deployment':'Deploy to demo Cloud'}</button></>:
          <button className="btn primary" disabled={testRunning} onClick={runTests}>{testRunning?'Running simulated tests…':execution.test?'Run tests again':'Run tests'}</button>}
        </div>
      </div>
    </Panel>
  </div>;
}
