import { useDraft } from './drafts';
import { useEffect, useState } from 'react';
import { AppWindow, Cable, ChevronLeft, ChevronRight, CirclePlay, Eye, GitBranch, Layers3, Package, Pause, Play, Plus, Workflow } from 'lucide-react';
import type { Agency, Client, Template } from './model';
import { feasibilityReady, recordRevision, requirement, requirementsFingerprint, solution, technicalKey, usd } from './domain';
import { Badge, Field, Modal, Note, Panel, PrintDocument, TemplateCard } from './ui';
import { economics } from './economics';
import { opportunities } from './seed';
import { AssetDetails } from './dashboard';
import type { GoStage, SaveClient } from './workflow-types';

type Plan = ReturnType<typeof solution>;

export function SolutionStage({client,agency,templates,save,go}: {client: Client;agency:Agency;templates: Template[];save: SaveClient;go: GoStage}) {
  const [draft,setDraft]=useDraft(client.id+'/solution/'+client.updated,client.selection);
  const [edit,setEdit]=useState(false);
  const [picker,setPicker]=useState(false);
  const [error,setError]=useState('');
  const [preview,setPreview]=useState<'Walkthrough'|'Client preview'>();
  const [assessment,setAssessment]=useState(client.assessment?.note??'');
  const [reviewed,setReviewed]=useState(false);
  const plan=solution(client,templates);
  const selection={...draft,title:draft.title.trim(),scope:draft.scope.trim(),problem:draft.problem.trim(),requirementsSnapshot:requirementsFingerprint(client)};
  const staged=solution({...client,selection},templates);
  const feasible=feasibilityReady(client,templates);
  const opportunity=opportunities.find(item=>item.sector===(client.selection.opportunity||plan.selected[0]?.sector));
  const edited=JSON.stringify(draft)!==JSON.stringify(client.selection);
  return <div className="stage-stack">
    {client.adequateExisting&&<Note>Existing software covers the reported need. <button className="text-control" onClick={()=>go('Requirements')}>Add evidence of a complementary gap</button></Note>}
    {plan.needsReview && <Note tone="warn">Requirements changed. Review the selected templates and scope, then generate a new preview. Any existing agreement needs review and renewed acceptance.</Note>}
    {plan.ready && <Panel title={plan.title} detail={client.selection.scope?undefined:plan.problem} action={<Badge tone="purple">{plan.route==='One-click'?'One-click simulation':plan.route}</Badge>}>
      <div className="form-section">
        {edited && <Note>The preview shows the saved solution. Generate a new preview to apply your edits.</Note>}
        <div className="prepare-overview">
          <Illustration client={client} plan={plan}/>
          <div className="prepare-summary"><h3>Pricing and profit</h3>
            <dl><div><dt>Client price</dt><dd>{usd(client.commercial.price)}</dd></div><div><dt>Delivery cost</dt><dd>{usd(economics(client.commercial).cost)}</dd></div><div><dt>Gross profit</dt><dd>{usd(economics(client.commercial).gross)}</dd></div><div><dt>Margin</dt><dd>{economics(client.commercial).margin===null?'—':`${Number(economics(client.commercial).margin?.toFixed(1))}%`}</dd></div></dl>
            <button className="text-control" onClick={()=>go('Commercial')}>Review pricing</button>
          </div>
        </div>
        <div className="solution-outcome"><strong>What the client gets</strong><p>{client.selection.scope||opportunity?.experience||plan.scope}</p><p>{opportunity?.impact??'Use a pilot to verify the agreed process and measure the effort saved.'}</p></div>
        {client.validation&&<p className="subcopy">Fit assumptions remain exploratory. {client.validation.note}</p>}
        <div className="actions spread"><div className="row-actions"><button className="btn" onClick={()=>setPreview('Walkthrough')}><CirclePlay size={17}/>Play walkthrough</button><button className="text-control" onClick={()=>setEdit(!edit)}>{edit?'Hide solution editor':'Edit solution'}</button></div><button className="btn primary" onClick={()=>setPreview('Client preview')}><Eye size={17}/>Present to client</button></div>
        <details><summary>Architecture, assets and implementation</summary>
          <div className="section-gap"><Architecture client={client} plan={plan}/></div>
          <div className="form-grid section-gap"><div><h3>Project scope</h3>{client.selection.scope || !plan.capabilities.length ? <p>{plan.scope}</p> : <ul className="fact-list">{plan.capabilities.map(value=><li key={value}>{value}</li>)}</ul>}</div>
          <div><h3>Remaining implementation work</h3>{plan.setup.length ? <ul className="fact-list">{plan.setup.map(value=><li key={value}>{value}</li>)}</ul> : <p>Confirm configuration and test before release.</p>}</div></div>
          {plan.selected.map(asset=><details key={asset.id} className="asset-detail"><summary>{asset.name}</summary><AssetDetails template={asset}/></details>)}
        </details>
        <div>
          <Badge tone={feasible?'green':'orange'}>{feasible?'Feasibility reviewed':'Technical assessment required'}</Badge>
          <details className="section-gap"><summary>Review permissions and technical feasibility</summary><div className="form-section flush">
            <p>{plan.integrations.length?`Confirm access to ${plan.integrations.join(', ')}.`:'Identify the source systems and access owner.'} {agency.preferences?.capability==='needs-help'?'Use Get assistance for a developer review or implementation support.':'Record the agreed delivery path and any unresolved dependency.'}</p>
            {feasible&&<p>{client.assessment?.note}</p>}
            <Field label="Feasibility notes"><textarea rows={2} value={assessment} onChange={event=>setAssessment(event.target.value)} placeholder="Name the source, authorization owner and any dependency resolved."/></Field>
            <label className="check-row"><input type="checkbox" checked={reviewed} onChange={event=>setReviewed(event.target.checked)}/>Feasibility, required permissions and implementation responsibilities are confirmed for this scope</label>
            <div className="actions"><button className="btn" disabled={!reviewed||!assessment.trim()} onClick={()=>save({...client,assessment:{key:technicalKey(client,templates),note:assessment.trim()}},'Technical assessment saved')}>Save technical assessment</button></div>
          </div></details>
        </div>
        {requirement(client) && <details><summary>Requirements used for this design</summary><p className="preline">{requirement(client)}</p></details>}
      </div>
    </Panel>}
    {(!plan.ready||edit)&&<Panel title="Prepare the solution" detail="Combine MCP templates or define a custom project." action={<Badge tone="purple">{plan.needsReview ? 'Review required' : plan.ready ? (plan.route==='One-click'?'One-click simulation':plan.route) : 'Draft'}</Badge>}>
      <form className="form-section" onSubmit={e=>{
        e.preventDefault();
        if(client.adequateExisting){setError('Review the existing alternative and record the remaining gap in client context.');return;}
        if(!staged.ready){setError(draft.mode==='custom'?'Enter a solution name and describe the custom scope.':'Select at least one template or switch to a custom project.');return;}
        const changed=plan.ready&&(staged.scope!==plan.scope||staged.title!==plan.title||staged.selected.map(item=>item.id).join()!==plan.selected.map(item=>item.id).join());
        if(save({...client,selection,revisions:changed?recordRevision(client,templates,'Solution scope changed'):client.revisions},'Solution preview generated')){setDraft(selection);setError('');setEdit(false);window.scrollTo(0,0);}
      }}>
        <fieldset className="choice-set horizontal"><legend className="sr-only">Solution type</legend>{(['template','custom'] as const).map(mode=><label className={`choice ${draft.mode===mode?'selected':''}`} key={mode}><input type="radio" name="solution-mode" checked={draft.mode===mode} onChange={()=>setDraft({...draft,mode,opportunity:mode==='custom'?'':draft.opportunity})}/>{mode==='template'?<Package size={17}/>:<GitBranch size={17}/>} {mode==='template'?'Use templates':'Custom project'}</label>)}</fieldset>
        {draft.mode==='template' && <div className="asset-picking"><div className="tag-row">{staged.selected.length ? staged.selected.map(asset=><Badge key={asset.id} tone="purple">{asset.name}</Badge>) : <span className="muted">No templates selected</span>}</div><button type="button" className="btn" onClick={()=>setPicker(true)}><Plus size={16}/>Choose templates</button></div>}
        <div className="form-grid"><Field label={`Solution name${draft.mode==='template'?' (optional)':''}`}><input value={draft.title} placeholder={staged.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></Field><Field label="Business problem (optional)"><textarea rows={2} value={draft.problem} placeholder={staged.problem} onChange={e=>setDraft({...draft,problem:e.target.value})}/></Field></div>
        <Field label={`Project scope${draft.mode==='template'?' (optional override)':''}`}><textarea rows={3} value={draft.scope} placeholder={staged.scope || 'Describe what the solution will do.'} onChange={e=>setDraft({...draft,scope:e.target.value})}/></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions"><button className="btn primary"><Layers3 size={16}/>Save solution</button></div>
      </form>
    </Panel>}
    {picker && <TemplatePicker templates={templates} selected={draft.ids} close={()=>setPicker(false)} apply={ids=>{setDraft({...draft,ids});setPicker(false);}}/>}
    {preview && <Modal title={preview} subtitle={`${client.company} · ${plan.title}`} onClose={()=>setPreview(undefined)} wide><div className="dialog-content">
      {preview==='Walkthrough' && <Walkthrough client={client} plan={plan}/>}
      {preview==='Client preview'&&<><ClientPreview client={client} plan={plan}/><div className="actions no-print"><button className="btn primary" onClick={()=>{setPreview(undefined);go('Feedback');}}>Record client decision</button></div></>}
    </div></Modal>}
  </div>;
}

function TemplatePicker({templates,selected,close,apply}: {templates: Template[];selected: string[];close: () => void;apply: (ids: string[])=>void}) {
  const [picks,setPicks]=useState(selected);
  return <Modal title="Choose templates" subtitle="Select the MCP templates that cover the client’s requirements." onClose={close} wide><div className="dialog-content">
    <div className="picker-list">{templates.filter(item=>item.active || selected.includes(item.id)).map(item=><TemplateCard key={item.id} template={item} action={<label className="check-row"><input type="checkbox" aria-label={`Select ${item.name}`} checked={picks.includes(item.id)} onChange={e=>setPicks(e.target.checked?[...picks,item.id]:picks.filter(id=>id!==item.id))}/>{picks.includes(item.id)?'Selected':'Select'}</label>}/>)}</div>
    <div className="modal-actions"><button className="btn" onClick={close}>Cancel</button><button className="btn primary" onClick={()=>apply(picks)}>Use {picks.length} {picks.length===1?'template':'templates'}</button></div>
  </div></Modal>;
}

export function Architecture({client,plan}: {client: Client;plan:Plan}) {
  const custom=plan.route==='Custom development';
  return <figure className="architecture"><figcaption><Workflow size={16}/> Solution architecture</figcaption>
    <div className="architecture-flow">
      <div className="arch-group"><span className="arch-label">Proposed interface</span><div className="arch-node"><AppWindow size={16}/>{client.company} · {plan.title}</div></div>
      <ChevronRight className="arch-arrow" size={18}/>
      <div className="arch-group"><span className="arch-label">{custom?'Custom application logic':'Selected MCP templates'}</span>
        {custom ? <div className="arch-node"><Layers3 size={16}/>Client-specific workflows</div> : plan.selected.map(template=><div className="arch-node" key={template.id}><Layers3 size={16}/><div>{template.name}{template.integrations.length>0 && <small>{template.integrations.join(', ')}</small>}</div></div>)}
      </div>
      <ChevronRight className="arch-arrow" size={18}/>
      <div className="arch-group"><span className="arch-label">Data sources and integrations</span>{(plan.integrations.length ? plan.integrations : [custom?'Client systems confirmed during implementation':'Configuration supplied by the agency']).map(name=><div className="arch-node" key={name}><Cable size={16}/>{name}</div>)}</div>
    </div>
  </figure>;
}

const examples = {
  document: {
    request:'New intake packet received', result:'Review needed · Engagement date missing',
    detail:'A case coordinator checks extracted fields and approves the record before handoff.',
    metric:'Measure intake review time', evidence:'Compare time per packet and the share of fields that need manual correction.',
  },
  shipment: {
    request:'Where is shipment SW-1048?', result:'In transit · Estimated arrival Thursday',
    detail:'Return the authorized carrier milestone and route exceptions to dispatch.',
    metric:'Measure shipment self-service', evidence:'Compare routine tracking enquiries and missing or outdated milestones against the current process.',
  },
  crm: {
    request:'Which open renewals need a follow-up?', result:'Westbank Studio · Renewal review due Friday',
    detail:'Return approved deal fields for records the current user is authorized to read.',
    metric:'Measure CRM lookup time', evidence:'Compare time to retrieve a deal and verify that users cannot see records outside their role.',
  },
};

function workflowExample(client:Client,plan:Plan) {
  if(client.offerId==='doc-intake'||/document intake/i.test(plan.title))return examples.document;
  if(client.selection.opportunity==='shipment')return examples.shipment;
  if(client.offerId==='crm-mcp')return examples.crm;
}

function hasShoppingExample(client:Client,plan:Plan) {
  return client.offerId==='shopping'||(client.selection.opportunity==='product'&&plan.selected.some(asset=>asset.id==='catalogue'));
}

function Illustration({client,plan}: {client:Client;plan:Plan}) {
  const shopping=hasShoppingExample(client,plan);
  const example=workflowExample(client,plan);
  const full=plan.selected.some(item=>item.id==='widget');
  return <div className="solution-illustration">
    <div className="illustration-heading"><span className="tile-icon">{shopping?<Package size={17}/>:<Workflow size={17}/>}</span><div><strong>{client.company}</strong><small>Illustrative client experience</small></div></div>
    {shopping?<><p className="sample-prompt">I need a compact sofa under $800.</p>
      <div className={full?'sample-products':'sample-products one'}>
        <div><span className="sample-swatch oak"/><strong>Marlow loveseat</strong><small>68 in · Linen · $749</small></div>
        {full&&<div><span className="sample-swatch clay"/><strong>Rowan apartment sofa</strong><small>72 in · Woven · $789</small></div>}
      </div><small className="sample-caption">{full?'Sample shortlist from the approved catalogue.':'First phase shows a matching listing and links back to the store.'}</small>
    </>:example?<><p className="sample-prompt">{example.request}</p><div className="sample-products one"><div><strong>{example.result}</strong></div></div><small className="sample-caption">{example.detail}</small></>:
      <div className="sample-flow"><span>{plan.route==='Custom development'?'Client record received':'Authorized request'}</span><span>{plan.title}</span><span>{plan.route==='Custom development'?'Human review of exceptions':'Approved result'}</span></div>}
  </div>;
}

function Walkthrough({client,plan}: {client: Client;plan: Plan}) {
  const [frame,setFrame]=useState(0);
  const [playing,setPlaying]=useState(false);
  const opportunity=opportunities.find(item=>item.sector===(client.selection.opportunity||plan.selected[0]?.sector));
  const steps=client.selection.scope?[plan.scope]:opportunity?.steps??plan.capabilities;
  const example=workflowExample(client,plan);
  const shopping=hasShoppingExample(client,plan);
  const metric=example?.metric??(shopping?'Measure product engagement':'Measure the workflow outcome');
  const evidence=example?.evidence??(shopping?'Compare product-page visits and incremental conversions with the current storefront.':'Set a baseline and measure the agreed outcome in a limited pilot.');
  const scenes=[
    {title:'The problem',caption:plan.problem,body:<div className="walk-hero"><span className="tile-icon"><Workflow size={25}/></span><h3>{client.company}</h3><p>{plan.problem}</p></div>},
    {title:'How the solution would work',caption:plan.selected.length ? 'The proposed interface calls the selected MCP templates for the approved data.' : 'The custom application applies the client’s workflow and approval rules.',body:<div className="walk-hero"><span className="tile-icon"><AppWindow size={25}/></span><h3>{plan.title}</h3>{(shopping||example)&&<Illustration client={client} plan={plan}/>} {steps.length>1?<ol className="story-steps">{steps.map(step=><li key={step}>{step}</li>)}</ol>:<p>{plan.scope}</p>}{plan.selected.length>0 && <div className="tag-row">{plan.selected.map(template=><Badge key={template.id}>{template.name}</Badge>)}</div>}</div>},
    {title:'Measure the outcome',caption:'Validate the assumptions with the client during a pilot.',body:<div className="walk-hero"><span className="tile-icon"><CirclePlay size={25}/></span><h3>{metric}</h3><p>{evidence}</p></div>},
  ];
  useEffect(()=>{
    if(!playing)return;
    const timer=setTimeout(()=>{if(frame<2)setFrame(frame+1);else setPlaying(false);},4800);
    return ()=>clearTimeout(timer);
  },[frame,playing]);
  return <div className="walkthrough"><div className="tag-row"><Badge tone="purple">Scripted walkthrough</Badge><Badge>Proposed workflow</Badge></div>
    <div className="walk-scene" aria-live="polite"><span className="walk-title">{scenes[frame].title}</span>{scenes[frame].body}</div>
    <div className="walk-caption">{scenes[frame].caption}</div>
    <div className="walk-controls"><button className="icon-button" aria-label="Previous scene" disabled={frame===0} onClick={()=>setFrame(frame-1)}><ChevronLeft size={21}/></button><button className="btn primary" onClick={()=>{if(!playing && frame===2)setFrame(0);setPlaying(!playing);}}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Pause':'Play'}</button><button className="icon-button" aria-label="Next scene" disabled={frame===2} onClick={()=>setFrame(frame+1)}><ChevronRight size={21}/></button><label className="walk-seek"><span>Scene {frame+1} of {scenes.length}</span><input aria-label="Seek walkthrough scene" type="range" min={0} max={2} value={frame} onChange={e=>setFrame(Number(e.target.value))}/></label></div>
  </div>;
}

function ClientPreview({client,plan}: {client: Client;plan: Plan}) {
  const [view,setView]=useState('Overview');
  const information=opportunities.find(item=>item.sector===(client.selection.opportunity||plan.selected[0]?.sector));
  const financial=economics(client.commercial);
  const benefit=information?.impact??'Validate the proposed process in a pilot and measure the time or effort it saves.';
  const experience=client.selection.scope||information?.experience||plan.scope;
  const limit='Expected outcomes and costs are estimates. The walkthrough illustrates the proposed experience. Final access and pilot results require verification.';
  const summary=[client.company,plan.title,plan.problem,experience,benefit,'Scope',plan.scope,`Project fee ${usd(client.commercial.price)}`,`Estimated monthly running cost ${usd(financial.running)}`,limit].join('\n\n');
  return <div className="client-preview"><div className="segmented">{['Overview','Walkthrough'].map(name=><button key={name} className={view===name?'active':''} onClick={()=>setView(name)}>{name}</button>)}</div>
    {view==='Overview'&&<div className="preview-overview"><div className="preview-hero"><Badge tone="purple">Prepared for {client.company}</Badge><h2>{plan.title}</h2><p>{plan.problem}</p></div>
      <Illustration client={client} plan={plan}/><div><h3>Proposed experience</h3><p>{experience}</p></div><div><h3>Potential benefit</h3><p>{benefit}</p></div><div><h3>{client.contract?.accepted?'Agreed':'Proposed'} functionality and implementation scope</h3><p>{plan.scope}</p></div>
      <div className="form-grid"><div><h3>Estimated project fee</h3><strong>{usd(client.commercial.price)}</strong></div><div><h3>Estimated monthly running cost</h3><strong>{usd(financial.running)}</strong></div></div><Note>{limit}</Note>
      <PrintDocument title={`${client.company} solution overview`} content={summary}/>
    </div>}
    {view==='Walkthrough'&&<Walkthrough client={client} plan={plan}/>}
  </div>;
}
