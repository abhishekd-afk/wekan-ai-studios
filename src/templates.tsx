import { useState } from 'react';
import { Activity, AppWindow, Boxes, Cable, CheckCircle2, ChevronRight, MessageCircle, Search, ShoppingBag } from 'lucide-react';
import { applyOffer, catalogue, categories, type Category, type Offer } from './catalogue';
import { defaultPreferences, economics } from './economics';
import { id, recordRevision } from './domain';
import { blankClient } from './seed';
import type { Agency, Client, Store, Template } from './model';
import { AssetDetails } from './dashboard';
import { Badge, Field, Modal, Note, Panel } from './ui';

const icons=[MessageCircle,Activity,AppWindow,Cable];
export function visibleOffers(store:Store) {
  return catalogue.map(offer=>({...offer,...store.catalogueSettings?.[offer.id]})).filter(offer=>offer.active!==false);
}
export function Templates({store,agency,record,open,back,prepare}: {store:Store;agency:Agency;record?:string;open:(id:string)=>void;back:()=>void;prepare:(client:Client)=>boolean}) {
  const [category,setCategory]=useState<Category|'All'>('All');
  const [search,setSearch]=useState('');
  const [choosing,setChoosing]=useState(false);
  const [clientId,setClientId]=useState('');
  const [name,setName]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  const [done,setDone]=useState(false);
  const offers=visibleOffers(store);
  const clients=store.clients.filter(client=>client.agencyId===agency.id&&!client.contract?.accepted&&client.execution.status!=='live');
  const client=clients.find(item=>item.id===clientId);
  const current=record?offers.find(offer=>offer.id===record):undefined;
  if(record&&!current)return <div className="page"><h1>Template unavailable</h1><button className="btn" onClick={back}>Back to templates</button></div>;
  if(current){
    const assets=current.assets.map(key=>store.templates.find(template=>template.id===key&&template.active)).filter((asset):asset is Template=>Boolean(asset));
    const replacing=Boolean(client&&(client.selection.title||client.selection.ids.length||client.contract));
    return <div className="page"><button className="text-control" onClick={back}>Back to templates</button>
      <div className="page-title section-gap"><div><p className="subcopy">{current.buyer}</p><h1>{current.name}</h1><p>{current.outcome}</p></div><button className="btn primary" onClick={()=>{setChoosing(true);setDone(false);}}>Use this template</button></div>
      <Panel title="What the client gets"><div className="form-section"><Example offer={current}/><p>{current.scope}</p>
        <details><summary>When it is worth selling</summary><p>Confirm the workflow is frequent enough for this buyer and that a native tool or existing service cannot already meet the same need.</p></details>
        <details><summary>What’s needed to build it</summary><div className="optional-fields">
          <p>{assets.length!==current.assets.length||!assets.length?'Custom work and access verification required.':'Available blueprint. Review configuration and permissions before quoting.'}</p>
          {assets.map(asset=><details key={asset.id}><summary>{asset.name}</summary><AssetDetails template={asset}/></details>)}
          <a href="https://nitrostack.ai/templates" target="_blank" rel="noreferrer">Public NitroStack connections and source notes</a>
        </div></details>
      </div></Panel>
      {choosing&&<Modal title="Choose the client" subtitle={current.name} onClose={()=>setChoosing(false)}><form className="dialog-content" onSubmit={event=>{
        event.preventDefault();if(done||replacing&&!confirmed||!client&&!name.trim())return;
        const base=client??blankClient(id(),agency.id);
        const prefs=agency.preferences??defaultPreferences;
        const commercial=client?base.commercial:{...base.commercial,rate:prefs.rate,target:prefs.margin};
        if(!client)commercial.price=economics(commercial).targetPrice??commercial.price;
        const proposed=applyOffer({...base,company:base.company||name.trim(),commercial},current,store.templates);
        setDone(true);
        if(prepare({...proposed,revisions:client&&replacing?recordRevision(client,store.templates,'Template proposal replaced'):base.revisions}))setChoosing(false);
        else setDone(false);
      }}>
        {clients.length>0&&<Field label="Client"><select value={clientId} onChange={event=>{setClientId(event.target.value);setConfirmed(false);}}><option value="">Create new client</option>{clients.map(item=><option value={item.id} key={item.id}>{item.company}</option>)}</select></Field>}
        {!client&&<Field label="Company name"><input required value={name} onChange={event=>setName(event.target.value)}/></Field>}
        {replacing&&<label className="check-row"><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/>Replace the active draft and keep the previous scope and price in history</label>}
        <div className="actions"><button className="btn primary" disabled={done||(replacing&&!confirmed)}>Open preparation</button></div>
      </form></Modal>}
    </div>;
  }
  const filtered=offers.filter(offer=>(category==='All'||offer.category===category)&&`${offer.name} ${offer.buyer} ${offer.outcome}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="page"><div className="page-title"><div><h1>Templates</h1><p>Find an offer you can prepare for a client.</p></div><label className="search"><Search size={16}/><input aria-label="Find something to sell" placeholder="Find something to sell" value={search} onChange={event=>setSearch(event.target.value)}/></label></div>
    <nav className="catalogue-tabs" aria-label="Template categories">{(['All',...categories] as const).map(value=><button key={value} aria-pressed={category===value} onClick={()=>setCategory(value)}>{value}</button>)}</nav>
    <div className="catalogue-grid">{filtered.map(offer=>{
      const Icon=icons[categories.indexOf(offer.category)];
      const available=offer.assets.length>0&&offer.assets.every(key=>store.templates.some(asset=>asset.id===key&&asset.active));
      return <button className="offer-card" key={offer.id} onClick={()=>open(offer.id)}><div className="spread row-actions"><span className="tile-icon"><Icon size={17}/></span><ChevronRight size={15}/></div><h2>{offer.name}</h2><p>{offer.outcome}</p><small>{offer.buyer}</small><span className="offer-readiness">{available?'Configuration needed':'Custom delivery'}</span></button>;
    })}</div>
    {!filtered.length&&<div className="empty"><Boxes size={22}/><strong>No templates match</strong><button className="text-control" onClick={()=>{setCategory('All');setSearch('');}}>Clear filters</button></div>}
  </div>;
}

function Example({offer}: {offer:Offer}) {
  if(offer.id==='shopping')return <div className="offer-example"><ShoppingBag size={19}/><div><strong>“I need a compact sofa under $800.”</strong><p>Shows a shortlist sorted by fit with price and dimensions.</p></div></div>;
  const presentations=[
    ['Customer asks','Answer with approved information','Route exceptions'],
    ['Record arrives','Check the required fields','Send exceptions for review'],
    ['Open the client interface','Find the right record','Review the next action'],
    ['AI client requests an action','Check the allowed operation','Return the approved result'],
  ];
  const example=presentations[categories.indexOf(offer.category)];
  return <div className="offer-example"><CheckCircle2 size={19}/><ol>{example.map(step=><li key={step}>{step}</li>)}</ol></div>;
}

export function CatalogueSettings({store,save}: {store:Store;save:(store:Store,message:string)=>boolean}) {
  const [selected,setSelected]=useState(catalogue[0].id);
  const [edited,setEdited]=useState<{name:string;active:boolean}>();
  const current=catalogue.find(item=>item.id===selected)!;
  const draft=edited??{name:store.catalogueSettings?.[selected]?.name??current.name,active:store.catalogueSettings?.[selected]?.active??true};
  return <Panel title="Agency catalogue"><form className="form-section" onSubmit={event=>{
    event.preventDefault();if(!draft.name.trim())return;
    if(save({...store,catalogueSettings:{...store.catalogueSettings,[selected]:{...draft,name:draft.name.trim()}}},'Catalogue entry saved'))setEdited(undefined);
  }}>
    <Field label="Catalogue offer"><select value={selected} onChange={event=>{setSelected(event.target.value);setEdited(undefined);}}>{catalogue.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select></Field>
    <Field label="Offer name"><input required value={draft.name} onChange={event=>setEdited({...draft,name:event.target.value})}/></Field>
    <label className="check-row"><input type="checkbox" checked={draft.active} onChange={event=>setEdited({...draft,active:event.target.checked})}/>Available in agency Templates</label>
    {!draft.active&&<Note>Existing proposals retain their selected scope and assets.</Note>}
    <div className="actions"><button className="btn primary">Save catalogue entry</button></div>
  </form></Panel>;
}
