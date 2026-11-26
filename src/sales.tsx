import { useState } from 'react';
import { Check, FileSignature, MessageSquare, X } from 'lucide-react';
import type { Agency, Client, ContractDefaults, Feedback, Objection, Template } from './model';
import { contractFingerprint, currentFeedback, date, feasibilityReady, isApproved, renderContract, solution, usd } from './domain';
import { Badge, Field, Modal, Note, Panel, PrintDocument } from './ui';
import type { GoStage, SaveClient } from './workflow-types';

const outcomes=[['approved','Approved',Check],['discussion','Further discussion',MessageSquare],['rejected','Rejected',X]] as const;

const guidance: Record<Objection,string> = {
  Price:'Compare a smaller first phase or reuse existing assets. Check margin before changing the quote.',
  'Uncertain value':'Identify the missing baseline and agree how a pilot will measure it.',
  'Uncertain functionality':'Review the walkthrough together and agree on a small proof of concept.',
  'Existing alternative':'Compare the current software’s capabilities. Pursue complementary work only where a gap is confirmed.',
  'Technical concern':'Request a developer consultation and resolve the dependency before agreeing to deliver.',
  'Additional requirements':'Update the scope and effort, then recalculate pricing before seeking renewed acceptance.',
};
const objections=Object.keys(guidance) as Objection[];

export function FeedbackStage({client,templates,save,go}: {client:Client;templates:Template[];save:SaveClient;go:GoStage}) {
  const [outcome,setOutcome]=useState<Feedback['outcome']>(currentFeedback(client)?.outcome ?? 'approved');
  const [note,setNote]=useState('');
  const [objection,setObjection]=useState<Objection>('Price');
  const [error,setError]=useState('');
  const latest=currentFeedback(client);
  return <div className="stage-stack">
    <Panel title="Record client feedback" detail="The latest outcome determines whether the agreement can proceed.">
      <form className="form-section" onSubmit={e=>{
        e.preventDefault();
        if(outcome==='approved' && !solution(client,templates).ready){setError('Prepare a solution before recording approval.');return;}
        if(outcome!=='approved' && !note.trim()){setError(outcome==='rejected'?'Add the reason for closing the project.':'Add the points to discuss with the client.');return;}
        if(save({...client,feedback:[...client.feedback,{outcome,note:note.trim(),objection:outcome==='discussion'?objection:undefined,date:new Date().toISOString()}]},'Client feedback recorded')){setNote('');setError('');}
      }}>
        <fieldset className="choice-set horizontal"><legend>Client outcome</legend>{outcomes.map(([key,label,Icon])=><label className={`choice ${outcome===key?'selected':''}`} key={key}><input type="radio" name="feedback" checked={outcome===key} onChange={()=>{setOutcome(key);setError('');}}/><Icon size={17}/>{label}</label>)}</fieldset>
        <Field label={outcome==='rejected'?'Rejection reason':outcome==='discussion'?'Discussion notes':'Approval notes (optional)'}><textarea required={outcome!=='approved'} rows={4} value={note} onChange={e=>setNote(e.target.value)} placeholder="Record what the client said and any conditions for moving forward."/></Field>
        {outcome==='discussion'&&<><Field label="Client concern"><select value={objection} onChange={event=>setObjection(event.target.value as Objection)}>{objections.map(value=><option key={value}>{value}</option>)}</select></Field><Note>{guidance[objection]}</Note></>}
        {error&&<p className="error" role="alert">{error}</p>}
        <div className="actions"><button className="btn primary">Save feedback</button></div>
      </form>
    </Panel>
    {latest && <Panel title="Latest outcome" action={<Badge tone={latest.outcome==='approved'?'green':latest.outcome==='rejected'?'gray':'orange'}>{outcomes.find(item=>item[0]===latest.outcome)?.[1]}</Badge>}><div className="form-section">
      <p>{latest.note || 'Approval recorded.'}</p>
      {latest.outcome==='approved' && <div className="actions"><button className="btn primary" onClick={()=>go('Contract')}><FileSignature size={16}/>Review contract</button></div>}
      {latest.outcome==='rejected' && <Note>The current project is closed. The company profile and past feedback remain available.</Note>}
      {latest.outcome==='discussion' && <><Note>{guidance[latest.objection??'Price']}</Note><div className="actions"><button className="btn" onClick={()=>go('Solution')}>Revise solution</button><button className="btn primary" onClick={()=>go('Commercial')}>Review scope and pricing</button></div></>}

    </div></Panel>}
    {client.feedback.length>0 && <Panel title="Feedback history"><div className="history">{[...client.feedback].reverse().map((entry,index)=><div key={`${entry.date}-${index}`}><strong>{outcomes.find(item=>item[0]===entry.outcome)?.[1]}</strong><p>{entry.note || 'Recorded without additional notes.'}</p><small>{date(entry.date)}</small></div>)}</div></Panel>}
    {client.revisions?.length ? <Panel title="Proposal revisions"><div className="form-section"><div><strong>Current quote · {usd(client.commercial.price)}</strong><p>{solution(client,templates).scope}</p></div>{[...client.revisions].reverse().map((revision,index)=><div key={index} className="context-strip"><div><strong>Previous quote · {usd(revision.price)}</strong><p>{revision.scope}</p><small>{revision.reason} · {date(revision.date)}</small></div></div>)}</div></Panel> : null}

  </div>;
}

export function ContractStage({client,agency,templates,defaults,save,go}: {client:Client;agency:Agency;templates:Template[];defaults:ContractDefaults;save:SaveClient;go:GoStage}) {
  const [edit,setEdit]=useState(false);
  const [text,setText]=useState(client.contract?.text ?? '');
  const [sign,setSign]=useState(false);
  const [signer,setSigner]=useState(client.contact);
  const contract=client.contract;
  const fingerprint=contractFingerprint(client,agency,templates);
  const stale=contract && contract.fingerprint!==fingerprint;
  if(solution(client,templates).needsReview) return <Note tone="warn">Review the solution against the updated requirements before generating a contract. <button className="text-control" onClick={()=>go('Solution')}>Review solution</button></Note>;
  if(!isApproved(client) || !solution(client,templates).ready) return <Note>Record approval for a prepared solution before generating a contract. <button className="text-control" onClick={()=>go('Feedback')}>Open Feedback</button></Note>;
  if(!feasibilityReady(client,templates))return <Note tone="warn">Confirm feasibility, access and dependencies for this scope before agreeing to delivery. <button className="text-control" onClick={()=>go('Solution')}>Review technical assessment</button></Note>;
  if(!client.contact||!client.email)return <Note>Add the client contact name and email using Edit client, then return to the agreement.</Note>;
  function generate(){
    const draft=renderContract(client,agency,templates,defaults);
    if(save({...client,contract:{text:draft,fingerprint,accepted:'',signer:''}},'Contract draft generated')){setText(draft);setEdit(false);}
  }
  return <div className="stage-stack"><Panel title="Service agreement" detail="Generate the agreement from the current client scope and admin defaults." action={contract && <Badge tone={stale?'orange':contract.accepted?'green':'purple'}>{stale?'Review required':contract.accepted?'Acceptance recorded':'Draft'}</Badge>}>
    <div className="form-section">
      {!contract && <><Note>Review the generated wording with the client before recording acceptance. Digital signing is simulated by a manual record.</Note><div className="actions"><button className="btn primary" onClick={generate}><FileSignature size={17}/>Generate contract</button></div></>}
      {contract && <>{stale && <Note tone="warn">Project details changed. Generate and review an updated agreement before recording acceptance.</Note>}
        {contract.accepted && !stale && <Note tone="success">Acceptance recorded for {contract.signer} on {date(contract.accepted)}. Project execution is available.</Note>}
        {edit && !stale ? <form className="form-section flush" onSubmit={e=>{
          e.preventDefault();if(!text.trim())return;
          if(save({...client,contract:{...contract,text:text.trim(),accepted:'',signer:''}},'Contract edits saved'))setEdit(false);
        }}><Field label="Agreement text"><textarea className="mono" rows={15} required value={text} onChange={e=>setText(e.target.value)}/></Field><div className="actions"><button type="button" className="btn" onClick={()=>setEdit(false)}>Cancel</button><button className="btn primary" disabled={!text.trim()}>Save agreement</button></div></form> :
          <><pre className="agreement">{contract.text}</pre>{!stale && <PrintDocument title={`${client.company} — Service Agreement`} content={contract.text}><button className="btn" onClick={()=>{setText(contract.text);setEdit(true);}}>Edit agreement</button></PrintDocument>}
          <div className="actions">{stale ? <button className="btn primary" onClick={generate}>Generate updated contract</button> : contract.accepted ? <button className="btn primary" onClick={()=>go('Execution')}>Open Build</button> : <button className="btn primary" onClick={()=>setSign(true)}>Record contract acceptance</button>}</div></>}
      </>}
    </div>
  </Panel>{sign && contract && !stale && <Modal title="Record contract acceptance" subtitle="Manual record · no electronic signature" onClose={()=>setSign(false)}><form className="dialog-content" onSubmit={e=>{
    e.preventDefault();if(!signer.trim())return;
    if(save({...client,contract:{...contract,accepted:new Date().toISOString(),signer:signer.trim()}},'Contract acceptance recorded'))setSign(false);
  }}><Field label="Accepted by"><input required value={signer} onChange={e=>setSigner(e.target.value)}/></Field><label className="check-row"><input type="checkbox" required/>I confirm that the client accepted this agreement.</label><div className="modal-actions"><button className="btn primary" disabled={!signer.trim()}>Record acceptance</button></div></form></Modal>}</div>;
}
