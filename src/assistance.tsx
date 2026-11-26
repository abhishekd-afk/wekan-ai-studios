import { useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { date, id, requirement, solution } from './domain';
import type { AssistanceRequest, Client, Template } from './model';
import { Badge, Field, Modal, Note } from './ui';
import type { SaveClient } from './workflow-types';

const kinds=['Developer consultation','Implementation assistance'] as const;
const labels:Record<typeof kinds[number],string>={'Developer consultation':'Talk to a developer','Implementation assistance':'Get implementation help'};
type Kind = typeof kinds[number];

export function Assistance({client,templates,stage,save}: {client:Client;templates:Template[];stage:string;save:SaveClient}) {
  const [open,setOpen]=useState(false);
  const [kind,setKind]=useState<Kind>();
  const [submitted,setSubmitted]=useState<AssistanceRequest>();
  const [question,setQuestion]=useState('');
  const [context,setContext]=useState('');
  const plan=solution(client,templates);
  const requests=client.requests??[];
  function openComposer() {
    setQuestion('');setKind(undefined);setSubmitted(undefined);
    setContext([
      client.company, `Stage: ${stage}`, client.description,
      requirement(client).slice(0,2400),
      plan.ready ? `Scope: ${plan.scope}\nAssets: ${plan.selected.map(asset=>asset.name).join(', ')||'Custom'}\nDependencies: ${[...plan.integrations,...plan.setup].join(', ')}` : '',
      client.execution.test ? `Last test: ${client.execution.test.detail}` : '',
      client.deployments?.find(release=>release.issue&&!release.resolved)?.issue ?? '',
    ].filter(Boolean).join('\n\n'));
    setOpen(true);
  }
  return <>
    <button className="btn" aria-label="Get assistance" onClick={openComposer}><LifeBuoy size={16}/>Get assistance{requests.length>0&&<Badge>{requests.length}</Badge>}</button>
    {open&&<Modal title={submitted?'Request saved':kind?labels[kind]:'How can we help?'} subtitle={kind&&!submitted?client.company:undefined} wide={Boolean(kind)} onClose={()=>setOpen(false)}>
      {!kind?<div className="dialog-content"><div className="entry-options">{kinds.map(value=><button className="choice-button" key={value} onClick={()=>setKind(value)}><strong>{labels[value]}</strong><small>{value==='Developer consultation'?'Review feasibility, access or a technical issue.':'Ask about delivery support for part or all of the project.'}</small></button>)}</div>
      {requests.length>0&&<details><summary>Saved requests ({requests.length})</summary><div className="history">{[...requests].reverse().map(item=><div key={item.id}><strong>{labels[item.kind]}</strong><p>{item.question}</p><small>{date(item.date)} · Saved locally · Availability unconfirmed</small><details><summary>Reviewed context</summary><p className="preline">{item.context}</p></details></div>)}</div></details>}</div>:
      submitted?<div className="dialog-content"><Note tone="success">{submitted.kind} is saved locally. Availability and fees are unconfirmed.</Note><p>{submitted.question}</p><p>Continue work that does not depend on this request. Keep affected scope and delivery terms pending until an authorized owner confirms the dependency.</p><div className="actions"><button className="btn primary" onClick={()=>setOpen(false)}>Return to {stage}</button></div></div>:
      <form className="dialog-content" onSubmit={event=>{
        event.preventDefault();
        if(!question.trim())return;
        const request:AssistanceRequest={id:id(),kind,question:question.trim(),context:context.trim(),stage,date:new Date().toISOString()};
        if(save({...client,requests:[...requests,request]},'Assistance request saved locally'))setSubmitted(request);
      }}>
        <Field label="What would you like help with?"><input required value={question} onChange={event=>setQuestion(event.target.value)}/></Field>
        <Field label="Context to include" hint="Review the text before sharing it outside the demo."><textarea rows={6} value={context} onChange={event=>setContext(event.target.value)}/></Field>
        <Note>This demo saves a local request. Service, availability and fees require separate confirmation.</Note>
        <div className="actions spread"><button type="button" className="text-control" onClick={()=>setKind(undefined)}>Change assistance type</button><button className="btn primary">Save simulated request</button></div>
      </form>}
    </Modal>}

  </>;
}
