import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowRight, ArrowUp, Check, ChevronLeft, ChevronRight, Copy, ExternalLink, Eye, EyeOff, Lock, Maximize2, Plus, Printer, Trash2, X } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go, href } from '../../lib/router';
import { applyTemplate, confirmStage, defaultSlides, ecoFingerprint, economicsFresh, evidenceDefaults, feasibilityOk, journeyLink, markStep, presentationMissing, setJourney, stageState, stepDone } from '../../lib/journey';
import { editProposal, feasibilityLabel, recordReview, simulateResponse, simulateUnavailable } from '../../lib/actions';
import { activeFeatures, commercialFingerprint } from '../../lib/agreement';
import { clientValue, economics, expenseLines, noCosts, pricingErrors, valueModels } from '../../lib/economics';
import { pct, uid, usd } from '../../lib/format';
import { categoryName, deliveryLabel, templateById, templates } from '../../lib/templates';
import { Button, FillDemo, Simulated, Toggle, feedback, toast } from '../../ui';
import type { Evidence, EvidenceKind, Feasibility, Proposal, Slide } from '../../lib/types';
import { Celebrate, HelpSheet, StepFrame, goNext } from './Frame';
import { DemoApp, Storyboard } from './Demo';
import { scriptFor } from '../Walkthrough';

export function NumField({ label, value, onCommit, prefix, suffix, hint, tag }: { label: string; value: number; onCommit: (v: number) => void; prefix?: string; suffix?: string; hint?: string; tag?: 'estimate' | 'confirmed' }) {
  const [v, setV] = useState(String(value)); useEffect(() => { setV(String(value)); }, [value]);
  const n = Number(v); const bad = v.trim() === '' || !Number.isFinite(n) || n < 0;
  const commit = () => { if (!bad && n !== value) onCommit(n); };
  return <div className={`field ${bad ? 'has-error' : ''}`}><label>{label}{tag === 'estimate' && <span className="assume">Estimate</span>}{tag === 'confirmed' && <span className="fact">Confirmed</span>}</label>
    <div className={`input-wrap ${prefix ? 'has-prefix' : ''} ${suffix ? 'has-suffix' : ''}`}>{prefix && <span className="affix">{prefix}</span>}
      <input className="input tnum" type="number" min={0} inputMode="decimal" value={v} aria-invalid={bad || undefined} onChange={e => { const raw=e.target.value; setV(raw); const amount=Number(raw); if(raw.trim()&&Number.isFinite(amount)&&amount>=0&&amount!==value)onCommit(amount); }} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} aria-label={label} />
      {suffix && <span className="affix affix-r">{suffix}</span>}</div>
    {bad ? <p className="field-error" role="alert">Enter a number of zero or more.</p> : hint ? <p className="field-hint">{hint}</p> : null}</div>;
}

export function ProposalStep({ p, step, sub }: { p: Proposal; step: string; sub?: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const t = templateById(p.templateId); const e = economics(p.pricing);
  const F = { p, stage: 'proposal' as const, step };
  const done = (id = step) => { markStep(p.id, 'proposal', id); goNext(p, 'proposal', id); };
  const edit = (fn: (x: Proposal) => void, why: string) => editProposal(p.id, fn, why);
  const ctx = `${c.description} ${c.industry}`;

  if (!t && step !== 'scope' && p.source === 'discovery' && !p.features.length) return <StepFrame {...F} back={journeyLink(p, 'discovery', 'blueprint')} title="Confirm an opportunity first" lede="The proposal is built from the opportunity blueprint." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'discovery', 'options'))}>See opportunities</Button>} />;

  if (step === 'overview') {
    const off = p.features.filter(f => p.disabled.includes(f.id));
    const words = (x: string) => x.toLowerCase().split(/\W+/).filter(w => w.length > 4);
    const covered = new Set(p.features.flatMap(f => words(f.name)));
    const gaps = p.customNotes.split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(x => /\b(should|must|want|need)\b/i.test(x) && words(x).filter(w => covered.has(w)).length < 2 && !p.features.some(f => x.toLowerCase().includes(f.name.toLowerCase()))).slice(0, 3);
    return <StepFrame {...F} back={null} title={`What you’ll propose to ${c.name}`} lede="From the confirmed opportunity. Check it says what you mean." help={{ prompt: 'Not sure about the scope?', kinds: ['consultation'] }}
      primary={<Button variant="primary" size="lg" onClick={() => done()}>Confirm the overview</Button>}>
      <dl className="summary">
        <div className="summary-row"><dt>Business problem</dt><dd>{p.problem || t?.whenToSell}</dd><span /></div>
        <div className="summary-row"><dt>Outcome</dt><dd>{p.outcome}</dd><span /></div>
        <div className="summary-row"><dt>What it does</dt><dd>{activeFeatures(p).map(f => `• ${f.name}`).join('\n') || 'To be scoped'}</dd><button className="text-link" onClick={() => go(journeyLink(p, 'proposal', 'scope'))}>Change</button></div>
        <div className="summary-row"><dt>End-user experience</dt><dd>{t ? (() => { const st = scriptFor(t, ctx).steps[0]; return `A ${t.walkthrough.persona.toLowerCase()} asks: “${(st.user ?? st.reply).replace('{client}', c.name)}”`; })() : 'Described in the technical scope'}</dd><a className="text-link" href={href(`demo/${p.id}`)} target="_blank" rel="noreferrer">Try it</a></div>
        <div className="summary-row"><dt>Not included</dt><dd>{[...off.map(f => `• ${f.name} (later phase)`), '• Anything not listed above'].join('\n')}</dd><span /></div>
      </dl>
      {gaps.length > 0 && <div className="hero-card"><strong>From the client’s requirement — not yet in scope</strong><small className="muted">Add them so the price and agreement cover them, or leave them out deliberately.</small>
        {gaps.map(g => <div key={g} className="row-between" style={{ alignItems: 'flex-start' }}><span style={{ fontSize: 14 }}>{g}</span><Button size="sm" onClick={() => { edit(x => { x.features.push({ id: uid('f'), name: g.replace(/^(we want|they want|we need|should|must)\s+/i, '').replace(/\.$/, '').slice(0, 70), hours: 8 }); }, 'Requirement added to scope'); toast('Added to scope — estimate 8 h, adjust in economics'); }}>Add to scope</Button></div>)}</div>}
      {t && <div className="row wrap"><span className="kind-commercial tag-plain">Commercial solution: {t.name}</span><span className="tag-plain">Reusable template: {t.name} · {deliveryLabel[t.delivery]}</span></div>}
    </StepFrame>;
  }

  if (step === 'evidence') return <EvidenceStep p={p} onDone={() => done()} />;

  if (step === 'economics') {
    const model = valueModels[t?.valueModel ?? 'time']; const cv = clientValue(t?.valueModel ?? 'time', p.pricing.value);
    const capacity = ['support','processing','time'].includes(t?.valueModel ?? 'time');
    const errs = pricingErrors(p.pricing); const loss = e.profit < 0; const max = Math.max(e.cost, p.pricing.price, (cv?.monthly ?? 0) * 12, 1);
    const reuse = () => go(journeyLink(p, 'proposal', 'scope'));
    return <StepFrame {...F} title="Is it worth it — for you and for them?" lede={e.targetPrice ? <>We suggest <strong>{usd(e.targetPrice)}</strong>: your delivery cost at a {p.pricing.targetMargin}% target margin. You decide the price.</> : 'Set a valid price.'} wide
      help={{ prompt: 'Want an expert to review these estimates?', kinds: ['consultation', 'implementation'] }}
      badge={<FillDemo onFill={() => { if (e.targetPrice) edit(x => { x.pricing.price = Math.ceil(e.targetPrice! / 50) * 50; }, 'Price set to target margin'); }} />}
      primary={<Button variant="primary" size="lg" disabled={errs.length > 0} onClick={() => { if (loss && !confirm(`This price loses ${usd(-e.profit)}. Confirm anyway?`)) return; setJourney(p.id, (jj, x) => { jj.ecoFp = ecoFingerprint(x); }); done(); }}>Confirm economics</Button>}>
      <div className="figures">
        <div><span>Delivery cost</span><strong>{usd(e.cost)}</strong><small>{e.direct ? 'Direct estimate' : `${p.pricing.hours} h × ${usd(p.pricing.hourlyCost, 2)}${e.expenses ? ` + ${usd(e.expenses)} expenses` : ''}`}</small></div>
        <div><span>Client price</span><strong>{usd(p.pricing.price)}</strong><small>one-time</small></div>
        <div><span>Gross profit</span><strong style={{ color: loss ? 'var(--red)' : 'var(--green)' }}>{usd(e.profit)}</strong><small>price − cost</small></div>
        <div><span>Gross margin</span><strong style={{ color: loss ? 'var(--red)' : undefined }}>{pct(e.margin)}</strong><small>target {p.pricing.targetMargin}%</small></div>
        <div><span>{capacity?'Staff capacity value':'Client benefit'}</span><strong>{cv ? usd(cv.monthly) : '—'}<small>/mo</small></strong><small>{p.pricing.valueConfirmed ? 'inputs confirmed' : 'illustrative estimate'}</small></div>
      </div>
      {loss && <div className="item" style={{ border: '1px solid #fecaca', background: 'var(--red-soft)', borderRadius: 12 }}><span className="item-icon" style={{ background: '#fff', color: 'var(--red)' }}><AlertTriangle size={16} /></span>
        <div className="item-text"><strong>This price loses {usd(-e.profit)} ({pct(e.margin)})</strong><small>Break-even is {usd(e.breakEven)}. Choose a way to recover:</small>
          <div className="row wrap" style={{ marginTop: 8 }}>{e.targetPrice && <Button size="sm" onClick={() => edit(x => { x.pricing.price = e.targetPrice!; }, 'Price set to target margin')}>Price at {p.pricing.targetMargin}% margin · {usd(e.targetPrice)}</Button>}
            <Button size="sm" variant="ghost" onClick={() => edit(x => { x.pricing.price = e.breakEven; }, 'Price set to break-even')}>Break even · {usd(e.breakEven)}</Button>
            <Button size="sm" variant="ghost" onClick={() => go(journeyLink(p, 'proposal', 'scope'))}>Smaller scope</Button>
            <Button size="sm" variant="ghost" onClick={reuse}>Review reusable work</Button></div></div></div>}
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="hero-card"><span className="cp-label">Compared</span>
          <div className="bars">
            <div className="bar-row"><span>Your cost</span><div className="bar muted"><i style={{ width: `${e.cost / max * 100}%` }} /></div><strong>{usd(e.cost)}</strong></div>
            <div className="bar-row"><span>Client price</span><div className="bar"><i style={{ width: `${p.pricing.price / max * 100}%` }} /></div><strong>{usd(p.pricing.price)}</strong></div>
            <div className="bar-row"><span>{capacity?'Capacity value / yr':'Client benefit / yr'}</span><div className="bar profit"><i style={{ width: `${(cv?.monthly ?? 0) * 12 / max * 100}%` }} /></div><strong>{cv ? usd(cv.monthly * 12) : '—'}</strong></div>
          </div>
          <dl className="kv" style={{ fontSize: 13.5 }}>
            <div><dt>After sales time</dt><dd className="tnum">{usd(e.contribution)} <span className="muted">({p.pricing.presalesHours} h unpaid = {usd(e.presales)})</span></dd></div>
            <div><dt>Each month</dt><dd className="tnum">Client pays {usd(e.clientMonthly)} · you keep <strong>{usd(e.maintenanceProfit)}</strong> after support time</dd></div>
          </dl></div>
        <div className="stack">
          <div className="grid-2"><NumField label="Client price" prefix="$" value={p.pricing.price} onCommit={n => edit(x => { x.pricing.price = n; }, 'Price changed')} />
            <NumField label="Target margin" suffix="%" value={p.pricing.targetMargin} onCommit={n => { if (n >= 100) return toast('Target margin must be below 100%.', 'error'); edit(x => { x.pricing.targetMargin = n; }, 'Target margin updated'); }} /></div>
          <div className="grid-2"><NumField label="Monthly support fee" prefix="$" value={p.pricing.maintenanceFee} onCommit={n => edit(x => { x.pricing.maintenanceFee = n; }, 'Support fee changed')} />
            <NumField label="Hosting & AI (passed through)" prefix="$" suffix="/mo" value={p.pricing.monthlyRunning} hint="Estimate — confirm current NitroCloud pricing" onCommit={n => edit(x => { x.pricing.monthlyRunning = n; }, 'Running cost updated')} /></div>
        </div>
      </div>
      <details className="hero-card"><summary style={{ fontWeight: 600, cursor: 'pointer' }}>Client benefit — {model.label.toLowerCase()} {cv && <span className="muted" style={{ fontWeight: 400 }}>· {cv.sentence}</span>}</summary>
        <div className="grid-2" style={{ marginTop: 12 }}>{model.fields.map(f => <NumField key={f.key} label={f.label} value={p.pricing.value[f.key] ?? 0} prefix={f.money ? '$' : undefined} suffix={f.unit} tag={p.pricing.valueConfirmed ? 'confirmed' : 'estimate'} onCommit={n => edit(x => { x.pricing.value[f.key] = n; x.pricing.valueConfirmed = false; }, 'Value assumptions updated')} />)}</div>
        <Toggle checked={p.pricing.valueConfirmed} onChange={on => edit(x => { x.pricing.valueConfirmed = on; }, 'Value confirmation')} label={`${c.name} agreed these figures`} description="Until then the pitch says “estimate”. If the benefit can’t be verified, keep it as an estimate." /></details>
      <details className="cost-settings"><summary>Cost assumptions</summary>
        <div className="grid-2">
          <label className="field"><span>Delivery cost method</span><select className="input" value={p.pricing.costMode ?? 'detailed'} onChange={ev=>{
            const mode=ev.target.value as 'direct'|'detailed';
            edit(x=>{x.pricing.costMode=mode;if(mode==='direct'&&x.pricing.directEstimate===undefined)x.pricing.directEstimate=e.cost;},'Delivery cost method changed');
          }}><option value="detailed">Hours and expenses</option><option value="direct">Direct estimate</option></select></label>
          {e.direct ? <NumField label="Direct delivery estimate" prefix="$" value={p.pricing.directEstimate??0} hint="Replaces implementation hours and expenses in this calculation." onCommit={n=>edit(x=>{x.pricing.directEstimate=n;},'Direct estimate updated')}/> :
            <NumField label="Other direct expenses" prefix="$" value={p.pricing.directCosts} onCommit={n=>edit(x=>{x.pricing.directCosts=n;},'Direct expenses updated')}/>}
          <NumField label="Loaded hourly cost" prefix="$" value={p.pricing.hourlyCost} hint={e.direct?'Used for presales and support time.':'Pay, overheads and tools per hour.'} onCommit={n=>edit(x=>{x.pricing.hourlyCost=n;},'Loaded rate updated')}/>
          {!e.direct&&expenseLines.map(line=><NumField key={line.key} label={line.label} prefix="$" value={p.pricing.costs?.[line.key]??0} hint={line.hint} onCommit={n=>edit(x=>{x.pricing.costs={...noCosts,...x.pricing.costs,[line.key]:n};},'Delivery expense updated')}/>)}
          <NumField label="Unpaid sales hours" suffix="h" value={p.pricing.presalesHours} onCommit={n=>edit(x=>{x.pricing.presalesHours=n;},'Sales effort updated')}/>
          <NumField label="Support hours per month" suffix="h" value={p.pricing.maintenanceHours} onCommit={n=>edit(x=>{x.pricing.maintenanceHours=n;},'Support effort updated')}/>
          <NumField label="Monthly support expenses" prefix="$" value={p.pricing.maintenanceExpenses??0} onCommit={n=>edit(x=>{x.pricing.maintenanceExpenses=n;},'Support expenses updated')}/>
          <label className="field"><span>Assumed win rate (%)</span><input aria-label="Assumed win rate (%)" className="input" type="number" min={0} max={100} key={p.pricing.winRate} defaultValue={p.pricing.winRate} onBlur={ev=>{
            const raw=ev.target.value;const n=raw===''?undefined:Number(raw);
            if(n!==undefined&&(!Number.isFinite(n)||n<0||n>100)){ev.target.value=String(p.pricing.winRate??'');toast('Enter a win rate from 0 to 100.','error');return;}
            if(n!==p.pricing.winRate)edit(x=>{x.pricing.winRate=n;},'Win rate assumption updated');
          }}/></label>
          {e.expectedContribution!==null&&<p>Expected contribution per pursuit <strong>{usd(e.expectedContribution)}</strong></p>}
        </div>
        {!e.direct&&<details><summary>Hours by feature · {p.pricing.hours} h</summary><div className="grid-2">{activeFeatures(p).map(f=><NumField key={f.id} label={f.name} suffix="h" value={f.hours} onCommit={n=>edit(x=>{x.features.find(y=>y.id===f.id)!.hours=n;},'Effort updated')}/>)}</div></details>}
      </details>
    </StepFrame>;
  }

  if (step === 'scope') return <ScopeStep p={p} onDone={() => { if (stepDone(p, 'proposal', 'economics') && !economicsFresh(getStore().proposals.find(x => x.id === p.id)!)) { markStep(p.id, 'proposal', 'scope'); toast('Scope changed — check the price before you continue', 'info'); go(journeyLink(p, 'proposal', 'economics')); } else done(); }} />;

  if (step === 'demo') return <DemoResources p={p} sub={sub} onDone={() => done()} />;

  if (step === 'presentation') return <Deck p={p} />;

  if (step === 'done') return <Celebrate p={p} stage="proposal" title="Proposal ready to present" body={<>The pitch, demo and pricing for {c.name} are consistent and client-ready. Your costs stay private.</>} cta="Plan the client meeting" to={journeyLink(p, 'agreement', 'present')} />;
  return null;
}

const demoTabs = [['interactive','Interactive demo'],['walkthrough','Playable walkthrough'],['access','Demo access'],['summary','Commercial summary']] as const;

function DemoResources({ p, sub, onDone }: { p: Proposal; sub?: string; onDone: () => void }) {
  const s=useStore(); const c=s.clients.find(x=>x.id===p.clientId)!; const t=templateById(p.templateId);
  const section=demoTabs.some(([key])=>key===sub)?sub:'interactive';
  const route=journeyLink(p,'proposal','demo');
  const context=c.description+' '+c.industry;
  const prepared=p.journey?.steps['proposal.demo'];
  const title=demoTabs.find(([key])=>key===section)?.[1];
  return <StepFrame p={p} stage="proposal" step="demo" title={title??'Interactive demo'} lede={prepared?'Resources reviewed.':'Review what you will share with '+c.name+'.'} wide
    help={{prompt:'Need a custom prototype?',kinds:['consultation']}}
    primary={<Button variant="primary" size="lg" onClick={onDone}>{t?'The demo is ready':'Continue with commercial summary'}</Button>}>
    <nav className="resource-tabs" aria-label="Demonstration resources">{demoTabs.map(([key,label])=><a key={key} href={href(route+'/'+key)} aria-current={section===key?'page':undefined}>{label}</a>)}</nav>
    {section==='interactive'&&(t?<DemoApp t={t} client={c.name} context={context}/>:<p>No interactive demo is available for this custom scope. Use the commercial summary or request a developer consultation.</p>)}
    {section==='walkthrough'&&(t?<Storyboard t={t} client={c.name} context={context}/>:<p>A playable walkthrough is not available for this proposal.</p>)}
    {section==='access'&&<div className="stack-sm">
      {t&&<div className="row wrap"><a className="text-link row" href={href('demo/'+p.id)} target="_blank" rel="noreferrer">Open demo <ExternalLink size={13}/></a>
        <Button size="sm" variant="ghost" icon={<Copy size={13}/>} onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+href('demo/'+p.id));toast('Local demo link copied');}catch{toast('Open the demo and copy its address.','info');}}}>Copy local link</Button></div>}
      <p>{t?'The demo opens in this browser with the same saved scenario.':'No demo link is available for this scope.'}</p><p className="muted">This prototype has no live MCP endpoint.</p>
    </div>}
    {section==='summary'&&<div className="stack"><dl className="summary">
      {[['Proposed outcome',p.outcome],['Project investment',usd(p.pricing.price)],['Estimated monthly service',usd(economics(p.pricing).clientMonthly)]].map(([label,value])=><div className="summary-row" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <a className="text-link" href={href(journeyLink(p,'proposal','economics'))}>Edit commercial assumptions</a></div>}
  </StepFrame>;
}

/* ---------- Commercial evidence ---------- */
const evidenceKinds: [EvidenceKind, string][] = [['industry', 'Industry context'], ['customer', 'Customer needs'], ['existing', 'Existing solutions'], ['value', 'Client-specific value']];

function EvidenceStep({ p, onDone }: { p: Proposal; onDone: () => void }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!;
  const list = p.journey?.evidence ?? evidenceDefaults(s, p);
  const [kind, setKind] = useState<EvidenceKind>('existing');
  const [form, setForm] = useState<Evidence>();
  const blank = (): Evidence => ({ id: uid('ev'), claim: '', source: '', url: '', kind, stance: 'supports', use: true, own: true });
  const save = (change: (rows: Evidence[]) => void) => setJourney(p.id, j => { j.evidence ??= evidenceDefaults(getStore(), p); change(j.evidence); });
  const visible = list.filter(e => (e.kind ?? (e.url ? 'industry' : 'value')) === kind);
  const selected = list.filter(e => e.use);
  function submit() {
    if (!form?.claim.trim() || !form.source.trim()) return toast('Enter a finding and a source.', 'error');
    if (form.url.trim() && !/^https?:\/\/[^ /]+/i.test(form.url.trim())) return toast('Enter a full HTTP or HTTPS source link.', 'error');
    save(rows => {
      const i = rows.findIndex(e => e.id === form.id);
      const row = { ...form, claim: form.claim.trim(), source: form.source.trim(), url: form.url.trim(), reviewed: true };
      if (i < 0) rows.push(row); else rows[i] = row;
    });
    setForm(undefined); toast('Evidence saved');
  }
  return <StepFrame p={p} stage="proposal" step="evidence" title="Why would they buy?" lede="Client facts, market context and assumptions each have a place." wide
    badge={<FillDemo onFill={() => setForm({ ...blank(), claim: 'Illustrative assumption: incomplete enquiries may take four hours of staff follow-up each week.', source: c.name + ' · fictional agency notes', internal: true })} />}
    primary={<Button variant="primary" size="lg" onClick={() => { save(rows => rows.filter(e => e.use).forEach(e => { e.reviewed = true; })); onDone(); }}>Use this evidence</Button>}>
    <div className="resource-tabs" role="group" aria-label="Evidence categories">{evidenceKinds.map(([key, label]) => <button key={key} aria-pressed={kind === key} onClick={() => { setKind(key); setForm(undefined); }}>{label}</button>)}</div>
    <div className="item-list">{visible.length ? visible.map(e => <div className="item" key={e.id}>
      <input type="checkbox" checked={e.use} aria-label={'Include ' + e.claim} onChange={() => save(rows => { const row = rows.find(x => x.id === e.id)!; row.use = !row.use; row.reviewed = true; })} />
      <div className="item-text"><strong>{e.claim}</strong><small>{e.url ? <a className="text-link" href={e.url} target="_blank" rel="noreferrer">{e.source} <ExternalLink size={11} /></a> : e.source}{e.scope ? ' · ' + e.scope : ''}</small>
        <small> · {e.internal ? 'Agency only · ' : ''}{e.stance === 'caution' ? 'Limit or caution' : e.stance === 'mixed' ? 'Mixed evidence' : 'Supporting context'}</small>
        {e.attachment && <a className="text-link" href={e.attachment.data} download={e.attachment.name}>{e.attachment.name}</a>}</div>
      <div className="row"><Button size="sm" variant="ghost" onClick={() => setForm({ ...e })}>Edit</Button>{e.own && <button className="icon-btn" aria-label="Remove evidence" onClick={() => save(rows => { const i = rows.findIndex(x => x.id === e.id); if (i >= 0) rows.splice(i, 1); })}><Trash2 size={14} /></button>}</div>
    </div>) : <p className="muted">No source recorded here. Add one if it helps the decision.</p>}</div>
    {form ? <form className="cost-settings stack" onSubmit={ev => { ev.preventDefault(); submit(); }} aria-label="Evidence details">
      <label className="field"><span>Finding</span><textarea className="input textarea" rows={3} value={form.claim} onChange={ev => setForm({ ...form, claim: ev.target.value })} /></label>
      <div className="grid-2"><label className="field"><span>Source</span><input className="input" value={form.source} onChange={ev => setForm({ ...form, source: ev.target.value })} /></label>
      <label className="field"><span>Source link (optional)</span><input className="input" value={form.url} onChange={ev => setForm({ ...form, url: ev.target.value })} /></label></div>
      <label className="field"><span>Attach reference (optional)</span><input className="input" type="file" accept=".pdf,.txt,.png,.jpg,.jpeg" onChange={ev => {
        const file = ev.target.files?.[0]; if (!file) return;
        if (file.size > 200000 || !['application/pdf', 'text/plain', 'image/png', 'image/jpeg'].includes(file.type)) return toast('Choose a PDF, text file or image under 200 KB.', 'error');
        const reader = new FileReader(); reader.onload = () => setForm(current => current?.id === form.id ? { ...current, attachment: { name: file.name, data: String(reader.result) } } : current); reader.readAsDataURL(file);
      }} /></label>
      <label className="check"><input type="checkbox" checked={!!form.internal} onChange={ev => setForm({ ...form, internal: ev.target.checked })} />Keep this evidence private</label>
      <div className="row"><Button type="submit" size="sm">Save evidence</Button><Button type="button" size="sm" variant="ghost" onClick={() => setForm(undefined)}>Cancel</Button></div>
    </form> : <Button size="sm" icon={<Plus size={14} />} onClick={() => setForm(blank())}>Add evidence</Button>}
    <details className="cost-settings"><summary>Business case · {selected.length} selected sources</summary>
      {selected.length ? <ul>{selected.map(e => <li key={e.id}>{e.client ?? e.claim}</li>)}</ul> : <p>No evidence selected. Confirm the opportunity with the client before relying on the estimate.</p>}</details>
  </StepFrame>;
}

/* ---------- Technical scope & feasibility ---------- */
function ScopeStep({ p, onDone }: { p: Proposal; onDone: () => void }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const t = templateById(p.templateId);
  const [mode, setMode] = useState<'' | 'self'>(''); const [outcome, setOutcome] = useState<Feasibility | ''>(''); const [cond, setCond] = useState(''); const [checks, setChecks] = useState<string[]>([]);
  const [consult, setConsult] = useState(false); const [ni, setNi] = useState('');
  const pending = s.requests.find(r => r.proposalId === p.id && r.kind === 'consultation' && r.status === 'requested');
  const fromTemplate = activeFeatures(p).filter(f => t?.features.some(g => g.name === f.name));
  const custom = [...activeFeatures(p).filter(f => !t?.features.some(g => g.name === f.name)).map(f => f.name), ...p.integrations.filter(i => i.readiness === 'custom').map(i => `${i.name} connector`)];
  const items = [...p.integrations.map(i => `${i.name}: ${i.readiness === 'documented' ? 'the documented API covers what we need' : 'we can build and test the connector'}`), `${c.name} can grant the access listed`, 'The effort estimate is realistic'];
  const stale = p.review && !feasibilityOk(p) && p.review.outcome !== 'not-feasible';
  const priceStale = stageState(s, p, 'proposal') === 'attention';
  const save = () => {
    if (!outcome) return toast('Choose an outcome.', 'error');
    if (outcome === 'feasible' && checks.length < items.length) return toast('Tick every check to mark it feasible — otherwise choose “Feasible with conditions”.', 'error');
    if (outcome === 'conditions' && !cond.trim()) return toast('List the conditions.', 'error');
    feedback(recordReview(p.id, outcome, '', cond)); setMode('');
  };
  const addInt = () => {
    if (!ni.trim()) return;
    const query=ni.trim().toLowerCase();
    const known=templates.flatMap(x=>x.integrations).find(i=>i.id===query||i.name.toLowerCase()===query);
    if(p.integrations.some(i=>i.id===known?.id||i.name.toLowerCase()===query))return toast('This integration is already in scope.','info');
    editProposal(p.id, x => { x.integrations.push(known ? { ...known } : { id: uid('int'), name: ni.trim(), readiness: 'custom', authorization: `${c.name} provides API access — connector to be built` }); }, 'Integration added');
    toast(known ? `${known.name} added` : `${ni.trim()} isn’t a documented integration — added as custom work`, known ? 'success' : 'info'); setNi('');
  };
  return <StepFrame p={p} stage="proposal" step="scope" title="What will it take to deliver?" lede="The plain version first. Expand the details when you need them." wide
    help={{ prompt: 'Discuss this with a developer', kinds: ['consultation', 'implementation'] }}
    badge={<FillDemo onFill={() => { setMode('self'); setChecks(items); setOutcome(p.integrations.some(i => i.readiness === 'custom') ? 'conditions' : 'feasible'); setCond(p.integrations.some(i => i.readiness === 'custom') ? 'Client provides API documentation and a test account before build' : ''); }} />}
    primary={feasibilityOk(p) ? <Button variant="primary" size="lg" onClick={onDone}>Confirm technical scope</Button> : <Button variant="primary" size="lg" disabled={Boolean(pending)} onClick={() => { if (mode === 'self') return save(); setMode('self'); setTimeout(() => document.getElementById('feasibility')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); }}>{pending ? 'Waiting for the developer' : mode === 'self' ? 'Save feasibility outcome' : 'Review feasibility'}</Button>}>
    {stepDone(p, 'proposal', 'economics') && !economicsFresh(p) && <div className="item" style={{ border: '1px solid #fde68a', background: 'var(--amber-soft)', borderRadius: 12 }}><AlertTriangle size={16} color="var(--amber)" /><div className="item-text"><strong>Scope changes affect your price</strong><small>Effort is now {p.pricing.hours} h ({usd(economics(p.pricing).cost)} cost). Review economics and the presentation before finalizing.</small></div><Button size="sm" onClick={() => go(journeyLink(p, 'proposal', 'economics'))}>Review economics</Button></div>}
    <div className="arch" aria-label="What it’s made of">
      <div className="arch-node kind-commercial"><small>Commercial solution</small>{t?.name ?? 'Custom solution'}</div><ArrowRight className="arch-arrow" size={16} />
      <div className="arch-node kind-template"><small>Reusable template</small>{t ? `${t.name} · ${fromTemplate.length} features reused` : 'None — custom build'}
        {p.source !== 'discovery' && p.status === 'draft' && <select className="input" style={{ height: 30, fontSize: 12.5 }} aria-label="Use a different template" value={p.templateId ?? ''} onChange={ev => { if (confirm('Switch template? Scope and pricing reset to the new template’s defaults.')) { applyTemplate(p.id, ev.target.value || null); toast('Template changed — review scope and price'); } }}>
          {templates.filter(x => x.category === (t?.category ?? 'app') || x.id === p.templateId).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="">Custom build (no template)</option></select>}</div><ArrowRight className="arch-arrow" size={16} />
      <div className="arch-node kind-connector"><small>Connectors</small>{p.integrations.length ? p.integrations.map(i => i.name).join(', ') : 'None'}</div><ArrowRight className="arch-arrow" size={16} />
      <div className="arch-node kind-custom"><small>Custom development</small>{custom.length ? custom.join(', ') : 'None needed'}</div>
    </div>
    <div className="grid-2" style={{ alignItems: 'start' }}>
      <div className="stack-sm"><span className="cp-label">Included · {p.pricing.hours} h</span>
        <div className="item-list">{p.features.map(f => { const off = p.disabled.includes(f.id); return <div key={f.id} className={`item ${off ? 'off' : ''}`}>
          <div className="item-text"><strong>{f.name}</strong><small>{f.hours} h{f.optional ? ' · optional' : ''}</small></div>
          <Button size="sm" variant="ghost" onClick={() => editProposal(p.id, x => { x.disabled = off ? x.disabled.filter(y => y !== f.id) : [...x.disabled, f.id]; }, 'Scope changed')}>{off ? 'Include' : 'Leave out'}</Button></div>; })}</div></div>
      <div className="stack-sm"><span className="cp-label">Access and dependencies</span>
        <div className="item-list">{p.integrations.map(i => <div className="item" key={i.id}><div className="item-text"><strong>{i.name}</strong><small>{i.authorization}</small></div><span className={i.readiness === 'documented' ? 'fact' : 'assume'}>{i.readiness === 'documented' ? 'Documented API' : 'Custom'}</span>
          <button className="icon-btn" aria-label={`Remove ${i.name}`} onClick={() => editProposal(p.id, x => { x.integrations = x.integrations.filter(y => y.id !== i.id); }, 'Integration removed')}><X size={14} /></button></div>)}
          {(t?.clientInputs ?? []).map(x => <div className="item" key={x}><div className="item-text"><strong>{x}</strong><small>Provided by {c.name}</small></div><span className="who-tag who-Client">Client</span></div>)}</div>
        <form className="row" onSubmit={ev => { ev.preventDefault(); addInt(); }}><input className="input" value={ni} onChange={e => setNi(e.target.value)} placeholder="Add a system, e.g. NetSuite" aria-label="Add integration" /><Button type="submit">Add</Button></form></div>
    </div>
    <details className="hero-card"><summary style={{ fontWeight: 600, cursor: 'pointer' }}>Technical details: architecture, data and security</summary>
      <ul className="muted" style={{ marginTop: 10, display: 'grid', gap: 6 }}>
        {(t?.architecture ?? ['Client-facing interface', 'NitroStack MCP server (custom tools)', 'Client systems via API', 'NitroCloud hosting']).map(a => <li key={a}>{a}</li>)}
        <li>Built with the NitroStack SDK as an MCP server; tested with Studio test cases; deployed to NitroCloud with secrets in environment variables.</li>
        <li>Least access: read-only wherever possible; write actions ask a person to confirm. Customer data stays in {c.name}’s systems.</li>
        <li>Check before committing: {t ? `this template isn’t a fit if ${t.whenNotTo.charAt(0).toLowerCase() + t.whenNotTo.slice(1)}` : 'scope not yet defined'}{custom.length ? ` Custom work: ${custom.join(', ')}.` : ''}</li>
      </ul></details>
    <div className="hero-card" id="feasibility"><div className="row-between wrap"><strong>Feasibility</strong>{p.review && <span className={feasibilityOk(p) ? 'fact' : 'assume'}>{stale ? 'Outdated — scope changed' : feasibilityLabel[p.review.outcome]}</span>}</div>
      {p.review && <p className="muted" style={{ fontSize: 13.5 }}>{p.review.notes || ''} {p.review.conditions && <><strong>Conditions:</strong> {p.review.conditions}</>} <span className="subtle">— {p.review.reviewer}</span></p>}
      {feasibilityOk(p) && !p.review && <p className="muted">A ready-made template with documented integrations — no review needed.</p>}
      {pending && <div className="row wrap"><span className="who-tag who-NitroStack">Waiting for NitroStack</span><span className="muted" style={{ fontSize: 13 }}>Developer consultation requested. Keep working; this updates when they reply.</span><Simulated /><Button size="sm" onClick={() => feedback(simulateResponse(pending.id))}>Simulate reply</Button><Button size="sm" variant="ghost" onClick={() => feedback(simulateUnavailable(pending.id))}>Simulate unavailable</Button></div>}
      {!feasibilityOk(p) && !pending && mode !== 'self' && <div className="row wrap"><Button onClick={() => setMode('self')}>Review it myself</Button><Button variant="ghost" onClick={() => setConsult(true)}>Ask a NitroStack developer</Button></div>}
      {mode === 'self' && <div className="stack-sm">
        {items.map(i => <label key={i} className="check"><input type="checkbox" checked={checks.includes(i)} onChange={ev => setChecks(ev.target.checked ? [...checks, i] : checks.filter(x => x !== i))} />{i}</label>)}
        <div className="ans">{(['feasible', 'conditions', 'assessment', 'not-feasible'] as Feasibility[]).map(o => <button key={o} aria-pressed={outcome === o} onClick={() => setOutcome(o)}>{feasibilityLabel[o]}</button>)}</div>
        {outcome === 'conditions' && <textarea className="input textarea" rows={2} placeholder="e.g. Client provides API docs and a test account before build" value={cond} onChange={e => setCond(e.target.value)} aria-label="Conditions" />}
        {outcome === 'assessment' && <p className="muted">Saved as “assessment required”. Ask a developer to finish it.</p>}
        {outcome === 'not-feasible' && <p className="muted">Leave out the blocking feature or integration above, or close the opportunity — the client record stays.</p>}
        <div className="row"><Button variant="ghost" onClick={() => setMode('')}>Cancel</Button></div></div>}
    </div>
    {consult && <HelpSheet p={p} stage="proposal" step="scope" kinds={['consultation', 'implementation']} initial="consultation" onClose={() => setConsult(false)} />}
  </StepFrame>;
}

/* ---------- Final presentation ---------- */
function Deck({ p }: { p: Proposal }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId)!;
  const slides = p.journey?.slides ?? defaultSlides(s, p); const brand = p.journey?.brand ?? { accent: '#2563eb', showAgencyLogo: true };
  const [i, setI] = useState(0); const [editing, setEditing] = useState(false); const [full, setFull] = useState(false);
  const missing = presentationMissing(p); const cur = slides[Math.min(i, slides.length - 1)];
  const stale = stageState(s, p, 'proposal') === 'attention';
  const save = (fn: (all: Slide[]) => void) => setJourney(p.id, j => { const all = j.slides ?? defaultSlides(getStore(), p); fn(all); j.slides = all; });
  const setBrand = (b: Partial<typeof brand>) => setJourney(p.id, j => { j.brand = { ...(j.brand ?? { accent: '#2563eb', showAgencyLogo: true }), ...b }; });
  const move = (d: -1 | 1) => { if (i + d < 0 || i + d >= slides.length) return; save(all => { [all[i], all[i + d]] = [all[i + d], all[i]]; }); setI(i + d); };
  useEffect(() => {
    if (!full) return;
    const vis = slides.map((x, n) => x.hidden ? -1 : n).filter(n => n >= 0);
    const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setFull(false); if (ev.key === 'ArrowRight') setI(n => vis.find(v => v > n) ?? n); if (ev.key === 'ArrowLeft') setI(n => [...vis].reverse().find(v => v < n) ?? n); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [full, slides]);
  return <StepFrame p={p} stage="proposal" step="presentation" title={missing.length ? 'Draft presentation' : `Your pitch to ${c.name}`} wide
    lede={missing.length ? 'You can explore and edit the draft, but it isn’t client-ready until the items below are reviewed.' : `${slides.filter(x => !x.hidden).length} slides built from your reviewed work. Investment always matches your pricing; your costs never appear.`}
    help={{ prompt: 'How do I explain the value?', kinds: [] }}
    badge={missing.length ? <span className="assume">Draft — not client-ready</span> : stale ? <span className="assume">Changed since you finalized</span> : undefined}
    secondary={<><Button variant="ghost" icon={<Maximize2 size={15} />} onClick={() => setFull(true)}>Present</Button><Button variant="ghost" icon={<Printer size={15} />} onClick={() => go(`present/${p.id}`)}>Client view</Button></>}
    primary={<Button variant="primary" size="lg" disabled={missing.length > 0} onClick={() => {
      setJourney(p.id, j => { if (!j.slides) j.slides = defaultSlides(getStore(), p); });
      markStep(p.id, 'proposal', 'presentation'); confirmStage(p.id, 'proposal'); go(journeyLink(p, 'proposal', 'done'));
    }}>{stale ? 'Finalize again' : 'Finalize presentation'}</Button>}>
    {missing.length > 0 && <div className="item-list">{missing.map(m => <div className="item" key={m}><Lock size={14} color="var(--text-3)" /><div className="item-text"><strong>{m}</strong><small>Needs review before the pitch is client-ready</small></div>
      <button className="text-link" onClick={() => go(journeyLink(p, 'proposal', ({ 'Solution overview': 'overview', 'Commercial evidence': 'evidence', 'Economics & pricing': 'economics', 'Demo resources': 'demo', 'Technical scope & feasibility': 'scope' } as Record<string, string>)[m]))}>Review</button></div>)}</div>}
    <div className="deck-stage" style={{ ['--deck' as string]: brand.accent }}><SlideView p={p} slide={cur} /></div>
    <div className="row-between wrap">
      <div className="row"><Button size="sm" variant="secondary" icon={<ChevronLeft size={15} />} disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Previous slide" /><span className="muted tnum">Slide {i + 1} of {slides.length}</span><Button size="sm" variant="secondary" icon={<ChevronRight size={15} />} disabled={i >= slides.length - 1} onClick={() => setI(i + 1)} aria-label="Next slide" /></div>
      <div className="row wrap"><Button size="sm" variant="secondary" onClick={() => setEditing(!editing)}>{editing ? 'Done editing' : 'Edit'}</Button>
        <Button size="sm" variant="ghost" icon={cur.hidden ? <Eye size={14} /> : <EyeOff size={14} />} disabled={['cover', 'investment'].includes(cur.kind)} onClick={() => save(all => { const x = all.find(y => y.id === cur.id)!; x.hidden = !x.hidden; })}>{cur.hidden ? 'Show slide' : 'Hide slide'}</Button>
        <Button size="sm" variant="ghost" icon={<ArrowUp size={14} />} disabled={i === 0} onClick={() => move(-1)} aria-label="Move slide earlier" /><Button size="sm" variant="ghost" icon={<ArrowDown size={14} />} disabled={i >= slides.length - 1} onClick={() => move(1)} aria-label="Move slide later" /></div>
    </div>
    {editing && <div className="grid-2" style={{ alignItems: 'start' }}>
      <div className="hero-card"><strong>This slide</strong>
        <label className="field"><span>Title</span><input className="input" value={cur.title} onChange={ev => save(all => { all.find(y => y.id === cur.id)!.title = ev.target.value; })} /></label>
        {['investment', 'demo', 'evidence', 'value'].includes(cur.kind) ? <p className="muted" style={{ fontSize: 13 }}>Content comes from {cur.kind === 'investment' ? 'Economics & pricing' : cur.kind === 'demo' ? 'the interactive demo' : cur.kind === 'evidence' ? 'Commercial evidence' : 'the client benefit estimate'}, so it stays consistent.</p>
          : <label className="field"><span>Text (one point per line)</span><textarea className="input textarea" rows={5} value={cur.body} onChange={ev => save(all => { all.find(y => y.id === cur.id)!.body = ev.target.value; })} /></label>}
        <button className="text-link" style={{ justifySelf: 'start' }} onClick={() => { if (confirm('Rebuild all slides from the latest data? Your text edits will be replaced.')) save(all => { all.splice(0, all.length, ...defaultSlides(getStore(), p)); }); }}>Rebuild from latest data</button></div>
      <div className="hero-card"><strong>Branding</strong><FillDemo onFill={() => setBrand({ accent: '#0f766e', title: `${c.name} × ${org.name}` })} />
        <label className="field"><span>Accent colour</span><input type="color" className="input" style={{ width: 80, padding: 4 }} value={brand.accent} onChange={ev => setBrand({ accent: ev.target.value })} /></label>
        <label className="field"><span>Client logo <span className="optional">PNG/JPEG/WebP under 300 KB</span></span><input className="input" type="file" accept="image/png,image/jpeg,image/webp" onChange={ev => { const f = ev.target.files?.[0]; if (!f) return; if (f.size > 300000) return toast('Choose an image under 300 KB.', 'error'); const r = new FileReader(); r.onload = () => setBrand({ clientLogo: String(r.result) }); r.readAsDataURL(f); }} /></label>
        {brand.clientLogo && <Button size="sm" variant="ghost" onClick={() => setBrand({ clientLogo: undefined })}>Remove client logo</Button>}
        <Toggle checked={brand.showAgencyLogo} onChange={v => setBrand({ showAgencyLogo: v })} label="Show your agency logo" description={org.logo ? undefined : 'Add a logo in Settings to show it.'} /></div>
    </div>}
    <div className="thumbs">{slides.map((x, n) => <button key={x.id} className={`thumb ${n === i ? 'on' : ''} ${x.hidden ? 'hidden-slide' : ''}`} onClick={() => setI(n)}><small>{n + 1}{x.hidden ? ' · hidden' : ''}</small>{x.title.slice(0, 42)}</button>)}</div>
    {p.presentationVersions?.length ? <details><summary className="muted">Earlier versions ({p.presentationVersions.length})</summary>{p.presentationVersions.map((v, n) => <p key={v.date} className="muted" style={{ fontSize: 13 }}>Version {n + 1} · {new Date(v.date).toLocaleDateString()} · {usd(v.fee)} + {usd(v.monthly)}/mo · {v.scope.join(', ')}</p>)}</details> : null}
    {full && <div className="presenting" role="dialog" aria-label="Presentation mode"><div className="deck-stage" style={{ ['--deck' as string]: brand.accent }}><SlideView p={p} slide={slides[i]} /></div>
      <div className="presenting-bar"><Button variant="ghost" icon={<ChevronLeft size={16} />} onClick={() => setI(Math.max(0, i - 1))} aria-label="Previous" /><Button variant="ghost" icon={<ChevronRight size={16} />} onClick={() => setI(Math.min(slides.length - 1, i + 1))} aria-label="Next" /><Button variant="ghost" icon={<X size={16} />} onClick={() => setFull(false)}>Exit</Button></div></div>}
  </StepFrame>;
}

/** Client-facing slide. Never renders cost, profit, margin, rates or hours. */
export function SlideView({ p, slide }: { p: Proposal; slide: Slide }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId)!; const t = templateById(p.templateId); const e = economics(p.pricing);
  const brand = p.journey?.brand; const lines = slide.body.split('\n').filter(Boolean);
  const logos = <div className="slide-logos">{brand?.showAgencyLogo !== false && org.logo && <span style={{background:org.logoPlate}}><img src={org.logo} alt={org.name} /></span>}{(brand?.clientLogo??c.logo) && <span style={{background:c.logoPlate}}><img src={brand?.clientLogo??c.logo} alt={c.name} /></span>}</div>;
  const foot = <span className="slide-foot">{org.name} · Prepared for {c.name}</span>;
  const wrap = (eyebrow: string, body: React.ReactNode, cls = '') => <div className={`slide ${cls}`}>{logos}<span className="slide-eyebrow">{eyebrow}</span><h2>{slide.title}</h2>{body}{cls !== 'cover' && foot}</div>;
  if (slide.kind === 'cover') return wrap(brand?.title ?? `${org.name} × ${c.name}`, <><p>{slide.body}</p>{c.id==='c_awl'&&<p className="slide-disclosure">Illustrative proposal · AWL has not approved this project.</p>}</>, 'cover');
  if (slide.kind === 'demo' && t) return <div className="slide" style={{ alignContent: 'start' }}>{logos}<span className="slide-eyebrow">Interactive demo · simulated</span><h2 style={{ fontSize: 'clamp(16px,2vw,26px)' }}>{slide.title}</h2><div style={{ transform: 'scale(.8)', transformOrigin: 'top left', width: '125%' }}><DemoApp t={t} client={c.name} context={c.description} compact /></div></div>;
  if (slide.kind === 'scope') return wrap('Proposed scope', <ul>{activeFeatures(p).map(f=><li key={f.id}>{f.name}</li>)}</ul>);
  if (slide.kind === 'evidence') { const ev = (p.journey?.evidence ?? []).filter(x => x.use && !x.internal).slice(0, 3); return wrap('Evidence', ev.length ? <ul>{ev.map(x => <li key={x.id}>{x.client ?? x.claim}{x.url && <em style={{ color: '#94a3b8' }}> — {x.source.split(' —')[0]}</em>}</li>)}</ul> : <p>Evidence will be added after review.</p>); }
  if (slide.kind === 'value') { const v = t ? clientValue(t.valueModel, p.pricing.value) : null; const capacity=t&&['support','processing','time'].includes(t.valueModel); return wrap(capacity?'Value of staff capacity':'Estimated benefit', v ? <><div className="bigfig">{usd(v.monthly)}<span style={{ fontSize: '40%' }}>/month</span></div><p>{v.sentence}. {p.pricing.valueConfirmed ? 'Based on client-confirmed inputs.' : 'Illustrative assumptions for pilot review.'}{capacity?' This estimates time staff could use elsewhere.':''}</p></> : <p>{slide.body}</p>); }
  if (slide.kind === 'plan') return wrap('Delivery', <div className="flowline">{lines.map((l, n) => <div key={l}><b>Step {n + 1}</b>{l}</div>)}</div>);
  if (slide.kind === 'investment') return wrap('Investment', <><div className="bigfig">{usd(p.pricing.price)}</div><p>One-time implementation{e.clientMonthly > 0 ? `, then ${usd(e.clientMonthly)}/month for support, hosting and AI usage (usage billed at cost).` : '.'}</p><p><strong style={{ color: '#0f172a' }}>Next:</strong> confirm scope · short agreement · agree a kick-off date.</p></>);
  const eyebrows: Record<string, string> = { problem: 'The problem', why: 'Why now', solution: 'Our proposal' };
  return wrap(eyebrows[slide.kind] ?? categoryName(t?.category ?? 'assistant'), lines.length > 1 ? <ul>{lines.map(l => <li key={l}>{l}</li>)}</ul> : <p>{slide.body}</p>);
}
export { Check };
