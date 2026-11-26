import { useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ArrowDown, ArrowUp, Check, Printer } from 'lucide-react';
import { useStore, update } from '../lib/store';
import { go } from '../lib/router';
import { activeFeatures } from '../lib/agreement';
import { presentProposal } from '../lib/actions';
import { clientValue, economics } from '../lib/economics';
import { day, usd } from '../lib/format';
import { templateById } from '../lib/templates';
import type { PresentationSettings, Proposal } from '../lib/types';
import { Button, Callout, Input, Textarea, toast, useDraft } from '../ui';
import { ActionBar } from './Workspace';
import { Walkthrough } from './Walkthrough';
import { NotFound } from './NotFound';

const labels: Record<string,string> = { demo:'Experience', benefit:'Potential value', scope:'Scope', delivery:'Delivery', fee:'Investment' };
const defaults = (p:Proposal):PresentationSettings => p.presentation ?? { headline:p.outcome, intro:p.problem, accent:'#2563eb', sections:Object.keys(labels) };

export function PresentationEditor({p}: {p:Proposal}) {
  const [draft,set,clear] = useDraft('presentation-'+p.id,defaults(p));
  const [omitted, setOmitted] = useState(Object.keys(labels).filter(k=>!draft.sections.includes(k)));
  function save(preview:boolean) {
    update(s=>{s.proposals.find(x=>x.id===p.id)!.presentation={...draft,headline:draft.headline.trim()||p.outcome};});
    clear(); toast('Presentation saved'); if(preview)go('present/'+p.id);
  }
  return <div className="stack-lg"><h2 className="section-title">Client presentation</h2>
    <div className="presentation-edit">
      <form className="card draft-fields" onSubmit={e=>{e.preventDefault();save(false);}}>
        <Input label="Cover headline" value={draft.headline} onChange={e=>set({...draft,headline:e.target.value})}/>
        <Textarea label="Client problem" value={draft.intro} onChange={e=>set({...draft,intro:e.target.value})} rows={3}/>
        <Input label="Brand accent" type="color" value={draft.accent} onChange={e=>set({...draft,accent:e.target.value})}/>
        <Input label="Client logo or image" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
          const file=e.target.files?.[0];if(!file)return;
          if(file.size>350000||!['image/png','image/jpeg','image/webp'].includes(file.type)){toast('Choose a PNG, JPEG or WebP under 350 KB.','error');return;}
          const reader=new FileReader();reader.onload=()=>set({...draft,image:String(reader.result)});reader.readAsDataURL(file);
        }}/>
        {draft.image&&<Button size="sm" onClick={()=>set({...draft,image:undefined})}>Remove image</Button>}
        <details><summary>Sections and order</summary>{[...draft.sections,...omitted].map(key=>{
          const index=draft.sections.indexOf(key);const locked=key==='scope'||key==='fee';
          const move=(offset:number)=>{const items=[...draft.sections];[items[index],items[index+offset]]=[items[index+offset],items[index]];set({...draft,sections:items});};
          return <div className="row-between" key={key}><label className="check"><input type="checkbox" checked={index>=0} disabled={locked} onChange={e=>{
            if(e.target.checked){set({...draft,sections:[...draft.sections,key]});setOmitted(omitted.filter(k=>k!==key));}
            else {set({...draft,sections:draft.sections.filter(k=>k!==key)});setOmitted([...omitted,key]);}
          }}/>{labels[key]}</label>{index>=0&&<div className="row">
            <Button size="sm" variant="ghost" aria-label={'Move '+labels[key]+' up'} disabled={index===0} onClick={()=>move(-1)}><ArrowUp size={15}/></Button>
            <Button size="sm" variant="ghost" aria-label={'Move '+labels[key]+' down'} disabled={index===draft.sections.length-1} onClick={()=>move(1)}><ArrowDown size={15}/></Button></div>}</div>;
        })}</details>
      </form>
      <section className="card draft-fields" aria-label="Cover preview"><h3>Cover preview</h3>{draft.image&&<img className="pitch-logo" src={draft.image} alt="Client visual"/>}
        <div className="pitch-mini" style={{borderTopColor:draft.accent}}><small>Prepared for the client</small><strong>{draft.headline||p.outcome}</strong><p>{draft.intro}</p></div>
        <p className="muted">{usd(p.pricing.price)} project fee · {activeFeatures(p).length} included deliverables. Price and scope come from this proposal.</p>
      </section>
    </div>
    {p.presentationVersions?.length ? <details className="card draft-fields"><summary>Presentation history</summary>{p.presentationVersions.map((v,i)=><div key={v.date} className="stack-sm"><strong>Version {i+1} · {day(v.date)}</strong><p>{v.settings.headline} · {usd(v.fee)} · {usd(v.monthly)}/month</p><p>{v.scope.join(' · ')}</p></div>)}</details>:null}
    {p.status==='presented'&&<Callout title="Awaiting client response">The client decision can be recorded from the proposal when it arrives.</Callout>}
    <ActionBar back={'proposals/'+p.id}><div className="row"><Button onClick={()=>save(false)}>Save changes</Button><Button variant="primary" onClick={()=>save(true)}>Open client view</Button></div></ActionBar>
  </div>;
}

export function Presentation({ id }: { id: string }) {
  const s = useStore(); const p = s.proposals.find(x => x.id === id && x.orgId === s.session.orgId);
  if (!p) return <div className="content"><NotFound what="proposal" back="clients" /></div>;
  const c = s.clients.find(x => x.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId)!; const t = templateById(p.templateId);
  const settings=defaults(p); const e=economics(p.pricing); const cv=t?clientValue(t.valueModel,p.pricing.value):null;
  const sections:Record<string,ReactNode>={
    demo:t?<section><h2>How it works</h2><Walkthrough template={t} client={c.name} context={c.industry} /></section>:<section><h2>Client experience</h2><p>{p.outcome}</p></section>,
    scope:<section><h2>What’s included</h2><ul className="check-list">{activeFeatures(p).map(f=><li key={f.id}><Check size={16}/>{f.name}</li>)}</ul>{p.disabled.length>0&&<p className="muted">Later phase: {p.features.filter(f=>p.disabled.includes(f.id)).map(f=>f.name).join(', ')}.</p>}</section>,
    benefit:cv&&<section><h2>Potential business value</h2><div className="pitch-value"><strong>{usd(cv.monthly)}<small>/month</small></strong><p>{cv.sentence}</p><small>{p.pricing.valueConfirmed?'Estimate based on client-confirmed inputs.':'Illustrative estimate. Validate inputs in a pilot.'}</small></div></section>,
    fee:<section><h2>Investment</h2><div className="invest"><div><span>Project fee</span><strong>{usd(p.pricing.price)}</strong></div>{e.clientMonthly>0&&<div><span>Estimated ongoing costs</span><strong>{usd(e.clientMonthly)}<small>/month</small></strong></div>}</div></section>,
    delivery:<section><h2>Delivery and responsibilities</h2><p>We agree on access and the client owner first. A pilot verifies the outcome before release.</p><ul className="check-list">{(t?.clientInputs??['A named client owner']).map(x=><li key={x}><Check size={16}/>{x}</li>)}</ul></section>,
  };
  const mark=()=>{
    if(!['draft','revising','presented'].includes(p.status))return;
    const snapshot={settings,fee:p.pricing.price,monthly:e.clientMonthly,scope:activeFeatures(p).map(f=>f.name)};
    update(s=>{
      const d=s.proposals.find(x=>x.id===id)!;
      const versions=d.presentationVersions??=[];
      const latest=versions.at(-1);
      if(!latest||JSON.stringify(snapshot)!==JSON.stringify({settings:latest.settings,fee:latest.fee,monthly:latest.monthly,scope:latest.scope}))versions.push({date:new Date().toISOString(),...snapshot});
    });
    presentProposal(id); toast('Presentation recorded'); go('proposals/'+id);
  };
  return <div className="present" style={{'--pitch-accent':settings.accent} as CSSProperties}>
    <div className="present-bar"><Button variant="ghost" icon={<ArrowLeft size={15}/>} onClick={()=>go('proposals/'+id+'/presentation')}>Back to editor</Button>
      <span className="muted">Client view</span><Button variant="ghost" icon={<Printer size={15}/>} onClick={()=>print()}>Print / PDF</Button></div>
    <article className="present-doc"><header className="pitch-cover">
      {settings.image&&<img className="pitch-logo" src={settings.image} alt={c.name}/>}
      <span className="eyebrow">Prepared for {c.name} by {org.name}</span>
      <h1>{settings.headline}</h1>{settings.intro&&<p className="lead">{settings.intro}</p>}
    </header>{settings.sections.map(key=><div className="pitch-section" key={key}>{sections[key]}</div>)}</article>
    <div className="present-bottom"><ActionBar back={'proposals/'+id+'/presentation'}>{['draft','revising','presented'].includes(p.status)&&<Button variant="primary" onClick={mark}>Record as presented</Button>}</ActionBar></div>
  </div>;
}
