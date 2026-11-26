import { useEffect, useRef, useState } from 'react';
import { ChevronRight, FileText, Paperclip, X } from 'lucide-react';
import type { Client, FileNote, Template } from './model';
import { conflictingRequirements, createProposal, discover, readUpload, requirement, validWebsite } from './domain';
import { Badge, Field, Note, Panel } from './ui';
import type { GoStage, SaveClient } from './workflow-types';

export function Uploads({ files, change, purpose, onBusy }: { files: FileNote[]; change: (files: FileNote[]) => void; purpose: string; onBusy?: (reading: boolean) => void }) {
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
  return <div className="upload">
    <label className="upload-button"><Paperclip size={17}/>{busy ? 'Reading file…' : purpose}<input type="file" disabled={busy} onChange={async e=>{
      const file=e.target.files?.[0];e.target.value='';
      if(!file) return;
      setBusy(true);onBusy?.(true);setError('');
      try {
        const attachment=await readUpload(file);
        if(mounted.current)change([...files,attachment]);
      }
      catch(error) {if(mounted.current)setError(error instanceof TypeError ? 'This file could not be read as UTF-8. Save it as text or paste the contents.' : (error as Error).message);}
      finally {if(mounted.current){setBusy(false);onBusy?.(false);}}
    }}/></label>
    {error && <p className="error" role="alert">{error}</p>}
    {files.map(file=><div key={file.id} className="file-row"><FileText size={17}/><div><a href={file.data} download={file.name}>{file.name}</a><small>{file.note}</small></div><button type="button" className="icon-button" disabled={busy} aria-label={`Remove ${file.name}`} onClick={()=>change(files.filter(item=>item.id!==file.id))}><X size={16}/></button></div>)}
  </div>;
}

type IntakeProps={client:Client;templates:Template[];save:SaveClient;go:GoStage};

export function Requirements({client,templates,save,go}:IntakeProps) {
  const [draft,setDraft]=useState(client);
  const [reading,setReading]=useState(false);
  const [error,setError]=useState('');
  const known=draft.intake.path==='known';
  function submit(){
    const website=draft.website.trim();
    if(website&&!validWebsite(website)){setError('Enter a full website URL or leave it blank and add context.');return;}
    const updated={...draft,website,websiteContext:website===client.website?client.websiteContext:undefined,
      discoveryDeferred:false,intake:{...draft.intake,analyzed:true}};
    if(known&&!requirement(updated)){setError('Add the client’s brief, notes or a readable document.');return;}
    if(known&&!updated.adequateExisting){
      if(save(createProposal(updated,templates),'Client requirement saved'))go('Solution');
    }else if(save(updated,'Client context saved'))go('Opportunities');
  }
  return <Panel title={known?'Client requirement':'What does your client do?'}>
    <form className="form-section" onSubmit={event=>{event.preventDefault();submit();}}>
      {known?<Field label="Client requirement"><textarea rows={4} value={draft.intake.manual} onChange={event=>setDraft({...draft,intake:{...draft.intake,manual:event.target.value}})}/></Field>:
        <Field label="Business description or pasted website content"><textarea rows={3} value={draft.description} onChange={event=>setDraft({...draft,description:event.target.value})} placeholder="What do they sell, and where do customers or staff spend time?"/></Field>}
      <Field label="Client website" hint={client.websiteContext?'This demo client has a seeded website snapshot.':'Live website retrieval is unavailable. A brief description or pasted content is enough.'}><input value={draft.website} onChange={event=>setDraft({...draft,website:event.target.value})}/></Field>
      <details><summary>Optional notes, files and existing software</summary><div className="optional-fields">
        <Field label="Meeting transcript"><textarea rows={3} value={draft.intake.transcript} onChange={event=>setDraft({...draft,intake:{...draft.intake,transcript:event.target.value}})}/></Field>
        <Uploads files={draft.intake.files} change={files=>setDraft(value=>({...value,intake:{...value.intake,files}}))} purpose="Upload requirement document" onBusy={setReading}/>
        <label className="check-row"><input type="checkbox" checked={Boolean(draft.adequateExisting)} onChange={event=>setDraft({...draft,adequateExisting:event.target.checked})}/>Existing software already meets this need</label>
      </div></details>
      {error&&<p className="error" role="alert">{error}</p>}
      <div className="actions"><button className="btn primary" disabled={reading}>{known?'Prepare solution':'Find opportunities'}</button></div>
    </form>
  </Panel>;
}

export function Opportunities({client,templates,save,go}:IntakeProps) {
  const [all,setAll]=useState(false);
  const matches=client.adequateExisting||client.discoveryDeferred||!client.intake.analyzed?[]:discover(client,templates);
  const conflicts=conflictingRequirements(client);
  const insufficient=!(client.description||client.websiteContext||client.industry||requirement(client));
  const shown=all?matches:matches.slice(0,1);
  function choose(sector:Client['pendingOpportunity']) {
    if(save({...client,pendingOpportunity:sector},'Opportunity selected'))go('Validation');
  }
  function exploreCustom(){
    const prepared=createProposal(client,[]);
    if(save(prepared,'Custom proposal prepared'))go('Solution');
  }
  return <div className="stage-stack">
    <div className="page-title inner-title"><div><h2>Opportunity discovery</h2>{client.industry&&<p>{client.industry}</p>}</div><button className="btn" onClick={()=>go('Requirements')}>Edit client context</button></div>
    {(client.websiteContext||client.description||requirement(client))&&<details className="context-details"><summary>Context used for this recommendation</summary>
      {client.websiteContext&&<p><strong>Seeded website observation</strong> · {client.websiteContext}</p>}
      {client.description&&<p><strong>Agency-provided information</strong> · {client.description}</p>}
      {requirement(client)&&<p><strong>Supplied brief and notes</strong> · {requirement(client)}</p>}
    </details>}
    {client.adequateExisting&&<Note>Existing software meets the reported need. Explore another process or add evidence of a complementary gap.</Note>}
    {client.discoveryDeferred&&<Note tone="success">Exploration is deferred. Client details remain saved.</Note>}
    {!client.adequateExisting&&!client.discoveryDeferred&&!matches.length&&<Note>{insufficient?'What does this business sell, and where do its customers or employees spend time? Add one detail to explore a fit.':'There is no convincing match for the information provided. Explore a different business process or set this aside.'}</Note>}
    {conflicts.length>0&&<Note tone="warn">The brief both requests and rules out {conflicts.slice(0,3).join(', ')}. Confirm those constraints before proposing delivery.</Note>}
    {shown.map((item,index)=><Panel key={item.sector} title={item.title} action={<Badge tone={index===0?'purple':'gray'}>{index===0?'Recommended':'Alternative'}</Badge>}>
      <div className="form-section recommendation">
        <p>{item.impact}</p>
        <dl className="fit-details"><div><dt>Why it fits</dt><dd>{item.why}</dd></div><div><dt>Still to verify</dt><dd>{item.questions[0]}</dd></div><div><dt>Delivery</dt><dd>{item.templates.length?'Configuration and permissions review':'Custom work or consultation required'}</dd></div></dl>
        <div className="actions"><button className={index===0?'btn primary':'btn'} onClick={()=>choose(item.sector)}>Explore this solution <ChevronRight size={15}/></button></div>
      </div>
    </Panel>)}
    {matches.length>1&&<div><button className="text-control" onClick={()=>setAll(!all)}>{all?'Hide alternatives':`Show ${matches.length-1} alternatives`}</button></div>}
    <div className="row-actions">
      {!client.adequateExisting&&!matches.length&&!client.discoveryDeferred&&requirement(client)&&<button className="btn" onClick={exploreCustom}>Prepare custom solution</button>}
      {!client.discoveryDeferred&&<button className="text-control" onClick={()=>save({...client,discoveryDeferred:true,pendingOpportunity:undefined},'Exploration deferred')}>Defer this exploration</button>}
    </div>
  </div>;
}

export function Validation({client,templates,save,go}:IntakeProps) {
  const fit=discover(client,templates).find(item=>item.sector===client.pendingOpportunity);
  const [answers,setAnswers]=useState(client.validation?.sector===client.pendingOpportunity?client.validation?.answers??{}:{});
  const [note,setNote]=useState(client.validation?.sector===client.pendingOpportunity?client.validation?.note??'':'');
  if(!fit)return <Note>Choose an opportunity to review its fit. <button className="text-control" onClick={()=>go('Opportunities')}>Back to recommendations</button></Note>;
  const questions=fit.sector==='product'?['Do shoppers frequently need help choosing products?','Is there a gap in the current search or support tools?','Is improving product discovery a client priority?']:fit.questions.slice(0,3);
  const noFit=Object.values(answers).includes('No');
  return <Panel title="Check if it’s a good fit" detail={fit.title}>
    <form className="form-section" onSubmit={event=>{
      event.preventDefault();
      const validated={...client,validation:{sector:fit.sector,answers,note:note.trim()},pendingOpportunity:undefined,discoveryDeferred:noFit};
      if(noFit){
        if(save(validated,'Fit recorded. Explore another opportunity when ready.'))go('Opportunities');
      }else if(save(createProposal(validated,templates,fit.sector),'Proposal prepared'))go('Solution');
    }}>
      <div className="validation-list">{questions.map(question=><Field label={question} key={question}><select value={answers[question]??'Not sure'} onChange={event=>setAnswers({...answers,[question]:event.target.value})}><option>Not sure</option><option>Yes</option><option>No</option></select></Field>)}</div>
      <Field label="Notes (optional)"><input value={note} onChange={event=>setNote(event.target.value)} placeholder="e.g. review search analytics in a pilot"/></Field>
      <Note tone={noFit?'warn':''}>{noFit?'One answer points to a poor fit. Save it and consider a different process.':'Unconfirmed answers stay visible as assumptions. You can prepare an exploratory proposal.'}</Note>
      <div className="actions"><button type="button" className="btn" onClick={()=>go('Opportunities')}>Back to recommendations</button><button className="btn primary">{noFit?'Save and defer':'Prepare solution'}</button></div>
    </form>
  </Panel>;
}
