import { useEffect, useRef, useState } from 'react';
import { BrainCircuit, Check, FileText, Globe, Paperclip, Sparkles, Workflow, X } from 'lucide-react';
import type { Client, FileNote, Template } from './model';
import { conflictingRequirements, discover, facts, readUpload, requirement, requirementsFingerprint, validWebsite } from './domain';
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

export function Requirements({client,save,go}: {client: Client;save: SaveClient;go: GoStage}) {
  const [intake,setIntake]=useState(client.intake);
  const [website,setWebsite]=useState(client.website);
  const [reading,setReading]=useState(false);
  const [analyzing,setAnalyzing]=useState(false);
  const [description,setDescription]=useState(client.description);
  const [adequate,setAdequate]=useState(Boolean(client.adequateExisting));
  const timer=useRef<ReturnType<typeof setTimeout>>();
  useEffect(()=>()=>clearTimeout(timer.current),[]);

  const [error,setError]=useState('');
  return <div className="stage-stack">
    <Panel title="How are you starting?" detail="Choose a starting point for this client. Both paths lead to the same solution workspace.">
      <fieldset className="path-picker"><legend className="sr-only">Choose a starting point</legend>
        {([['discover','Help me discover what I can sell','Start with what you know about the business.',Sparkles],['known','I already have a client requirement','Match an existing requirement to a solution.',Workflow]] as const).map(([value,name,description,Icon])=><label className={`path-card ${intake.path===value?'selected':''}`} key={value}><input type="radio" name="intake" checked={intake.path===value} onChange={()=>setIntake({...intake,path:value})}/><span className="tile-icon"><Icon size={19}/></span><span><strong>{name}</strong><small>{description}</small></span></label>)}</fieldset>
    </Panel>
    <Panel title="Client inputs" detail="Add the information you have. For discovery, the company profile can be enough to start.">
      <form className="form-section" onSubmit={e=>{
        e.preventDefault();
        const link=website.trim();
        if(link && !validWebsite(link)) {setError('Enter a full HTTP or HTTPS website URL.');return;}
        const update={...client,description:description.trim(),adequateExisting:adequate,discoveryDeferred:false,website:link,websiteContext:link===client.website ? client.websiteContext : undefined,intake:{...intake,analyzed:true}};
        if(intake.path==='known' && !requirement(update).trim()) {setError('Add an explicit requirement using manual text, a transcript or a readable text file.');return;}
        setError('');
        setAnalyzing(true);
        timer.current=setTimeout(()=>{setAnalyzing(false);if(save(update,'Recommendations updated from supplied inputs'))go('Opportunities');},360);
      }}>
        <Field label="Client website URL" hint={website===client.website && client.websiteContext ? 'A preloaded company profile is available for this demo client.' : 'Live website retrieval is unavailable in this prototype. Paste relevant content or describe the business.'}><input value={website} onChange={e=>setWebsite(e.target.value)} placeholder="https://company.example"/></Field>
        {website===client.website && client.websiteContext && <div className="context-strip"><Globe size={16}/>{client.websiteContext}</div>}
        <Field label="Business description or pasted website content"><textarea rows={3} value={description} onChange={event=>setDescription(event.target.value)} placeholder="What does the business sell, and which process is worth exploring?"/></Field>
        <label className="check-row"><input type="checkbox" checked={adequate} onChange={event=>setAdequate(event.target.checked)}/>The current software already meets this need</label>
        <Field label="Manual requirements"><textarea rows={4} value={intake.manual} onChange={e=>setIntake({...intake,manual:e.target.value})} placeholder="Describe the workflow, pain points or desired outcomes." /></Field>
        <Field label="Meeting transcript"><textarea rows={4} value={intake.transcript} onChange={e=>setIntake({...intake,transcript:e.target.value})} placeholder="Paste meeting notes or a transcript." /></Field>
        <div><h3>Supporting documents</h3><p className="subcopy">UTF-8 text, Markdown, CSV, TSV and JSON are read locally. Other formats can be attached for reference.</p><Uploads files={intake.files} change={files=>setIntake(value=>({...value,files}))} purpose="Upload requirement document" onBusy={setReading}/></div>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="actions"><button type="button" className="btn" disabled={reading||analyzing} onClick={()=> {
          const link=website.trim();
          if(link && !validWebsite(link)) {setError('Enter a full HTTP or HTTPS website URL.');return;}
          if (save({...client,description:description.trim(),adequateExisting:adequate,website:link,websiteContext:link===client.website ? client.websiteContext : undefined,intake:{...intake,analyzed:false}},'Requirement draft saved')) setError('');
        }}>Save draft</button><button className="btn primary" disabled={reading||analyzing}><BrainCircuit size={16}/>{analyzing?'Reviewing supplied context…':intake.path==='known'?'Analyze requirements':'Find opportunities'}</button></div>
      </form>
    </Panel>
  </div>;
}

export function Opportunities({client,templates,save,go}: {client: Client;templates: Template[];save: SaveClient;go: GoStage}) {
  const matches=client.intake.analyzed ? discover(client,templates) : [];
  const conflicts=client.intake.analyzed ? conflictingRequirements(client) : [];
  const knownFacts=facts(client);
  const provided=requirement(client);
  const [expand,setExpand]=useState(false);
  const shown=client.adequateExisting?[]:expand?matches:matches.slice(0,1);
  const supplied=provided.split(/\n|(?<=[.!?])\s+/).filter(Boolean);
  const audience=supplied.find(line=>/\b(users?|customers?|employees?|staff|team|shippers|partners)\b/i.test(line));
  const constraints=supplied.filter(line=>/\b(must|restrict|before|only|approve|authorized|permission|limit)\b/i.test(line));
  const brief=supplied.find(line=>/\b(build|need|require|provide|enable|create|want)\b/i.test(line))??supplied[0];
  function prepare(item:typeof matches[number]) {
    const suggested=(item.sector==='product'||item.sector==='shipment')?item.templates.slice(0,2):item.templates.slice(0,1);
    if(client.selection.mode==='template'&&client.selection.opportunity===item.sector&&client.selection.ids.length){go('Solution');return;}
    const selection={ids:suggested.map(template=>template.id),opportunity:item.sector,mode:'template' as const,title:item.title,scope:'',problem:item.problem,requirementsSnapshot:requirementsFingerprint(client)};
    if(save({...client,selection,discoveryDeferred:false},'Recommended assets added to the proposal'))go('Solution');
  }
  return <div className="stage-stack">
    <Panel title={client.intake.path==='known' ? 'Requirement matches' : 'Opportunity discovery'} detail="Recommendations combine supplied client context with prototype template metadata." action={<button className="btn" onClick={()=>go('Requirements')}>Revise inputs</button>}>
      <div className="form-section">
        <h3>Known client context</h3>
        {knownFacts.length ? <ul className="fact-list">{client.websiteContext&&<li><strong>Seeded website observation</strong> · {client.websiteContext}</li>}{client.description&&<li><strong>Agency context</strong> · {client.description}</li>}{client.industry&&<li><strong>Industry</strong> · {client.industry}</li>}</ul> : <p className="muted">Add what the business sells or describe one process customers or staff struggle with.</p>}
        {client.intake.path==='known'&&provided&&<details><summary>Extracted brief · review the excerpts</summary><div className="form-section flush"><p><strong>Objective and functionality</strong> · {brief}</p><p><strong>Intended users</strong> · {audience||'Confirm who will use the solution.'}</p><p><strong>Constraints</strong> · {constraints.slice(0,3).join(' ')||'Confirm access and acceptance constraints.'}</p></div></details>}
        {provided && <details><summary>Submitted requirements and notes</summary><p className="preline">{provided}</p></details>}
      </div>
    </Panel>
    {!client.intake.analyzed && <Note>Run analysis from Requirements to use the latest saved inputs.</Note>}
    {client.adequateExisting&&<Note>The agency says existing software meets the need. Explore a different process or defer this opportunity unless a complementary gap is confirmed.</Note>}
    {client.discoveryDeferred&&<Note tone="success">Discovery deferred. The client context remains available.</Note>}
    {client.intake.analyzed && !matches.length && !client.adequateExisting && <Note>There is no reliable match for the current information. Add a specific workflow or discuss the desired outcome with the client, then try again. You can also define a custom project.</Note>}
    {conflicts.length > 0 && <Note tone="warn">Some inputs both request and rule out the same work ({conflicts.slice(0,4).join(', ')}). Confirm the intended scope with the client, then revise the inputs or document the decision in the solution.</Note>}
    {matches.length>1&&!client.adequateExisting&&<div><button className="text-control" onClick={()=>setExpand(!expand)}>{expand?'Show recommended opportunity':`Show ${matches.length-1} alternatives`}</button></div>}
    {shown.map((item,index)=><Panel key={item.sector} title={item.title} action={<Badge tone={index===0?'purple':'gray'}>{index===0?'Top match':'Alternative'}</Badge>}>
      <div className="form-section opportunity"><div className="tag-row"><Badge>Inferred opportunity</Badge></div>
        <div className="form-grid"><div><h3>Potential problem</h3><p>{item.problem}</p></div><div><h3>Why it fits {client.company}</h3><p>{item.why} {item.fromRequirements.length ? `The supplied requirements mention ${item.fromRequirements.slice(0,3).join(', ')}.` : `The company context mentions ${item.fromContext.slice(0,3).join(', ')}.`}</p></div></div>
        <div><h3>Potential impact</h3><p>{item.impact}</p></div><div><h3>Before building</h3><p>{item.alternative??'Check whether the current software or a native integration already covers the process.'} Confirm access to the required data and estimate the economics in Prepare.</p></div>
        <div><h3>Validate with the client</h3><ul className="plain-list">{item.questions.map(question=><li key={question}><Check size={15}/>{question}</li>)}</ul></div>
        <div><h3>Relevant MCP templates</h3><div className="tag-row">{item.templates.length ? item.templates.map(template=><Badge key={template.id}>{template.name}</Badge>) : <span className="muted">No active MCP template matches. Define a custom project.</span>}</div></div>
        {item.templates.length>0&&<div className="actions"><button className="btn primary" onClick={()=>prepare(item)}>Prepare this solution</button></div>}

      </div>
    </Panel>)}
    <div className="actions"><button className="btn" onClick={()=>save({...client,discoveryDeferred:true},'Discovery deferred')}>Defer opportunity</button>{!client.adequateExisting&&<><button className="btn" onClick={()=>{if(client.selection.mode==='custom' || save({...client,selection:{ids:[],opportunity:'',mode:'custom',title:'',scope:requirement(client),problem:''}},'Custom path selected'))go('Solution');}}>Define a custom solution</button><button className="btn" onClick={()=>go('Solution')}>Browse templates</button></>}</div>
  </div>;
}
