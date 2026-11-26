import { useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { date, id, requirement, solution } from './domain';
import type { AssistanceRequest, Client, Template } from './model';
import { Badge, Field, Modal, Note } from './ui';
import type { SaveClient } from './workflow-types';

const kinds = ['Developer consultation','Implementation assistance'] as const;
type Kind = typeof kinds[number];

export function Assistance({client,templates,stage,save}: {client:Client;templates:Template[];stage:string;save:SaveClient}) {
  const [open,setOpen]=useState(false);
  const [kind,setKind]=useState<Kind>('Developer consultation');
  const [question,setQuestion]=useState('');
  const [context,setContext]=useState('');
  const plan=solution(client,templates);
  const requests=client.requests??[];
  function openComposer() {
    setQuestion('');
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
    {open&&<Modal title="NitroStack assistance" subtitle="Review the context before saving a request." wide onClose={()=>setOpen(false)}>
      <form className="dialog-content" onSubmit={event=>{
        event.preventDefault();
        if(!question.trim())return;
        const request:AssistanceRequest={id:id(),kind,question:question.trim(),context:context.trim(),stage,date:new Date().toISOString()};
        if(save({...client,requests:[...requests,request]},'Assistance request saved locally'))setOpen(false);
      }}>
        <Field label="Type of assistance"><select value={kind} onChange={event=>setKind(event.target.value as Kind)}>{kinds.map(value=><option key={value}>{value}</option>)}</select></Field>
        <p>{kind==='Developer consultation'?'Review feasibility, integration, security or test failures with a developer.':'Ask about delivery support for a specific part of the project or the full implementation.'}</p>
        <Field label="What would you like help with?"><input required value={question} onChange={event=>setQuestion(event.target.value)}/></Field>
        <Field label="Context to include" hint="Review the text and remove confidential details before sharing it outside this demo."><textarea rows={7} value={context} onChange={event=>setContext(event.target.value)}/></Field>
        <Note>Requests are saved in this browser. Availability, fees and dates remain unconfirmed. If help is unavailable, use the relevant Studio or Cloud guide, agree a smaller scope, or keep the work paused.</Note>
        {requests.length>0&&<details><summary>Saved requests ({requests.length})</summary><div className="history">{[...requests].reverse().map(item=><div key={item.id}><strong>{item.kind}</strong><p>{item.question}</p><small>{date(item.date)} · {item.stage} · Local record</small><details><summary>Reviewed context</summary><p className="preline">{item.context}</p></details></div>)}</div></details>}
        <div className="modal-actions"><a href="https://docs.nitrostack.ai/docs/getting-started/overview" target="_blank" rel="noreferrer">NitroStack docs</a><button className="btn primary">Save simulated request</button></div>
      </form>
    </Modal>}
  </>;
}
