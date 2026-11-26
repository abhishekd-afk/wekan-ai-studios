import { useState } from 'react';
import { useDraft } from './drafts';
import { recordRevision, solution, usd } from './domain';
import { economics, phasedScenario } from './economics';
import type { Agency, Client, Commercial, Template } from './model';
import { Badge, Field, Note, Panel } from './ui';
import type { GoStage, SaveClient } from './workflow-types';

type NumberKey = Exclude<keyof Commercial,'benefitBasis'|'cost'>;
const limits: Partial<Record<NumberKey,number>>={target:99.99,coverage:100,conversionLift:100,winRate:100};
const labels: Record<NumberKey,string> = {
  effort:'Estimated implementation hours',rate:'Loaded hourly cost ($)',directExpenses:'Other direct implementation costs ($)',price:'Selling price ($)',target:'Target gross margin (%)',
  monthly:'Other monthly operating costs ($)',interactions:'Eligible requests per month',minutes:'Current minutes per request',coverage:'Estimated coverage (%)',
  winRate:'Assumed win rate (%)',presalesHours:'Presales hours',presalesExpenses:'Other presales expenses ($)',maintenanceFee:'Monthly maintenance fee ($)',maintenanceCost:'Monthly maintenance delivery cost ($)',
  hosting:'Monthly hosting estimate ($)',credits:'Estimated monthly AI credits',creditCost:'Assumed cost per 1,000 credits ($)',
  conversionLift:'Illustrative conversion lift (percentage points)',unitContribution:'Contribution per incremental order ($)',monetaryBenefit:'Potential monthly monetary benefit ($)',
};

export function CommercialStage({client,agency,templates,save,go}: {client:Client;agency:Agency;templates:Template[];save:SaveClient;go:GoStage}) {
  const stored=client.commercial;
  const original:Commercial={...stored,rate:stored.rate ?? (stored.effort ? stored.cost/stored.effort : agency.preferences?.rate ?? 0),
    directExpenses:stored.directExpenses ?? (stored.effort ? 0 : stored.cost),target:stored.target ?? agency.preferences?.margin ?? 40};
  const [raw,setRaw]=useDraft<Partial<Record<NumberKey,string>>>(client.id+'/pricing',{});
  const [editing,setEditing]=useState(Object.keys(raw).length>0);
  const [basis,setBasis]=useDraft(client.id+'/benefit',original.benefitBasis??'');
  const [comparison,setComparison]=useState(false);
  const [phaseScope,setPhaseScope]=useState('');
  const [phaseHours,setPhaseHours]=useState('');
  const [phasePrice,setPhasePrice]=useState('');
  const [phaseAssets,setPhaseAssets]=useState<string[]>(client.selection.ids);
  const [saved,setSaved]=useState(original);
  const plan=solution(client,templates);
  if(!plan.ready)return <Note>Prepare a solution before estimating its value. <button className="text-control" onClick={()=>go('Solution')}>Open solution</button></Note>;
  const values={...original,...Object.fromEntries(Object.entries(raw).map(([key,value])=>[key,Number(value)])),benefitBasis:basis.trim()} as Commercial;
  const invalid=Object.entries(raw).some(([key,value])=>!value.trim()||!Number.isFinite(Number(value))||Number(value)<0||Number(value)>(limits[key as NumberKey]??1_000_000_000));
  const totals=economics(values);
  const product=client.selection.opportunity==='product'||plan.selected.some(asset=>asset.sector==='product');
  const phaseValid=Boolean((client.selection.mode==='custom'||phaseAssets.length>0)&&phaseScope.trim()&&phaseHours.trim()&&phasePrice.trim()&&Number.isFinite(Number(phaseHours))&&Number.isFinite(Number(phasePrice))&&Number(phaseHours)>=0&&Number(phaseHours)<=values.effort&&Number(phasePrice)>=0&&Number(phasePrice)<=1_000_000_000);
  const scenario=phasedScenario(values,phaseScope,Number(phaseHours),Number(phasePrice));
  const revised=economics(scenario.commercial);
  const field=(key:NumberKey,label=labels[key])=><Field key={key} label={label}><input type="number" min={0} max={limits[key]??1_000_000_000} step="any" value={raw[key]??values[key]??(key==='winRate'?'':0)} onChange={event=>{const update={...raw,[key]:event.target.value};if(key==='winRate'&&!event.target.value)delete update.winRate;setRaw(update);}}/></Field>;
  const display=(value:number)=>invalid?'—':usd(value);
  const margin=(value:number|null)=>invalid||value===null?'—':`${Number(value.toFixed(2))}%`;
  function commit(next:Commercial,scope?:string) {
    const cost=economics(next).cost;
    const changed=scope!==undefined||saved.price!==next.price||economics(saved).cost!==cost||economics(saved).running!==economics(next).running;
    const updated={...client,commercial:{...next,cost},selection:scope===undefined?client.selection:{...client.selection,scope,ids:phaseAssets},
      revisions:changed?recordRevision(client,templates,scope===undefined?'Commercial assumptions updated':'Phased scope applied'):client.revisions};
    if(!save(updated,scope===undefined?'Commercial assumptions saved':'Phased proposal applied'))return false;
    setSaved(next);
    setRaw({});
    return true;
  }
  return <div className="stage-stack">
    <div className="commercial-metrics">
      <Metric label="Direct delivery cost" value={display(totals.cost)}/>
      <Metric label="Project fee" value={display(values.price)}/>
      <Metric label="Gross profit" value={display(totals.gross)}/>
      <Metric label="Gross margin" value={margin(totals.margin)} hint={!invalid&&values.price===0?'Unavailable at a $0 price':undefined}/>
    </div>
    <Panel title="Pricing and profit" detail="Private to your agency">
      {!editing&&<div className="form-section"><div><h3>Potential client value</h3><p>{product?'A product shortlist could help qualified shoppers reach the right catalogue listing.':'A useful pilot can measure how much time or manual effort this workflow saves.'} Verify the baseline before quoting a financial outcome.</p></div><p>Estimated running cost {display(totals.running)}/mo · Target price {display(totals.targetPrice??0)}</p>
        {totals.gross<0&&<Note tone="warn">This project would cost {usd(totals.cost)} to deliver at a fee of {usd(values.price)}. Break-even is {usd(totals.cost)}.</Note>}
        <div className="actions"><button className="btn" onClick={()=>go('Solution')}>Back to solution</button><button className="btn primary" onClick={()=>setEditing(true)}>Edit assumptions</button></div></div>}
      {editing&&<form className="form-section" onSubmit={event=>{event.preventDefault();if(!invalid&&commit(values))setEditing(false);}}>
        <div className="form-grid">{(['effort','rate','directExpenses','target','price'] as NumberKey[]).map(key=>field(key))}</div>
        {invalid&&<p role="alert" className="error">Enter valid non-negative numbers. Target margin must be below 100%.</p>}
        {!invalid&&totals.gross<0&&<Note tone="warn">Delivery costs exceed the quote by {usd(-totals.gross)}. Break-even is {usd(totals.cost)}. A {values.target}% target requires {usd(totals.targetPrice??0)}. Review reusable assets or compare a smaller first phase.</Note>}
        <div className="context-strip">Target price {display(totals.targetPrice??0)} · Contribution after presales {display(totals.contribution)}</div>
        <details><summary>Presales and maintenance economics</summary><div className="form-grid section-gap">{(['presalesHours','presalesExpenses','winRate','maintenanceFee','maintenanceCost'] as NumberKey[]).map(key=>field(key))}</div><p>Presales {display(totals.presales)} · Monthly maintenance contribution {display(totals.maintenanceContribution)}</p><p>{totals.expectedPursuit===null?'Enter an assumed win rate for contribution per pursuit.':`Expected contribution per pursuit ${display(totals.expectedPursuit)} at an assumed ${values.winRate}% win rate.`}</p></details>
        <details><summary>Client value and ongoing costs</summary>
          <div className="form-grid section-gap">
            {product ? <>{field('interactions','Monthly eligible storefront visits')}{field('conversionLift')}{field('unitContribution')}</> : <>{field('interactions',client.selection.opportunity==='automation'?'Work items per month':labels.interactions)}{field('minutes')}{field('coverage')}</>}
            {field('monetaryBenefit')}
          </div>
          <div className="section-gap"><Field label="Evidence and conversion to money" hint="Describe the pilot baseline or how the benefit would actually produce savings or contribution."><input value={basis} onChange={event=>setBasis(event.target.value)} placeholder="e.g. Conversion lift estimated from a controlled pilot"/></Field></div>
          <p>{product?`Illustrative incremental contribution before operating costs: ${display(totals.productBenefit)} / month.`:`Illustrative capacity freed: ${invalid?'—':totals.hours.toFixed(1)} hours / month.`} Running cost {display(totals.running)} / month. {totals.payback!==null&&!invalid?`Scenario payback: ${totals.payback.toFixed(1)} months.`:'Payback requires a documented positive monetary benefit after ongoing costs.'}</p>
        </details>
        <details><summary>NitroStack and third-party running costs</summary><div className="form-grid section-gap">{(['hosting','credits','creditCost','monthly'] as NumberKey[]).map(key=>field(key))}</div><p>Illustrative platform cost {display(totals.platform)} / month. Verify the organization, plan and model before quoting.</p><div className="row-actions"><a href="https://nitrostack.ai/cloud/pricing" target="_blank" rel="noreferrer">NitroCloud pricing</a><a href="https://docs.nitrostack.ai/docs/cloud/apps/billing" target="_blank" rel="noreferrer">App billing</a><a href="https://docs.nitrostack.ai/docs/cloud/usage" target="_blank" rel="noreferrer">AI credit usage</a></div></details>
        <div className="actions"><button type="button" className="btn" disabled={invalid} onClick={()=>{setComparison(!comparison);setPhaseHours(String(Math.round(values.effort*.65)));setPhasePrice(String(values.price));setPhaseAssets(client.selection.ids);}}>Compare a smaller phase</button><button className={comparison?'btn':'btn primary'} disabled={invalid}>Save assumptions</button></div>
      </form>}
    </Panel>
    {comparison&&<Panel title="Compare a phased proposal" detail="Keep essential outcomes and defer optional integration or customization. Consider reusing the selected assets."><div className="form-section">
      <Field label="Revised phase scope" hint="State what remains in scope and what moves to a later phase."><textarea rows={3} value={phaseScope} onChange={event=>setPhaseScope(event.target.value)}/></Field>
      {plan.selected.length>0&&<fieldset><legend>Assets retained in this phase</legend><div className="row-actions">{plan.selected.map(asset=><label className="check-row" key={asset.id}><input type="checkbox" checked={phaseAssets.includes(asset.id)} onChange={event=>setPhaseAssets(event.target.checked?[...phaseAssets,asset.id]:phaseAssets.filter(value=>value!==asset.id))}/>Keep {asset.name}</label>)}</div></fieldset>}
      <div className="form-grid"><Field label="Phase hours"><input type="number" min={0} max={values.effort} value={phaseHours} onChange={event=>setPhaseHours(event.target.value)}/></Field><Field label="Phase price ($)"><input type="number" min={0} value={phasePrice} onChange={event=>setPhasePrice(event.target.value)}/></Field></div>
      <div className="table-scroll"><table><thead><tr><th>Scenario</th><th>Hours</th><th>Direct cost</th><th>Fee</th><th>Gross margin</th></tr></thead><tbody><tr><td>Current</td><td>{values.effort}</td><td>{usd(totals.cost)}</td><td>{usd(values.price)}</td><td>{margin(totals.margin)}</td></tr><tr><td>Phase 1</td><td>{phaseHours||'—'}</td><td>{usd(revised.cost)}</td><td>{usd(scenario.commercial.price)}</td><td>{margin(revised.margin)}</td></tr></tbody></table></div>
      <div className="actions"><button className="btn primary" disabled={invalid||!phaseValid} onClick={()=>{if(commit(scenario.commercial,scenario.scope)){setComparison(false);setRaw({});go('Solution');}}}>Apply revised scope and price</button></div>
    </div></Panel>}
  </div>;
}

function Metric({label,value,hint}: {label:string;value:string;hint?:string}) {
  return <div className="financial-card"><span>{label}</span><strong>{value}</strong>{hint&&<small>{hint}</small>}</div>;
}
