import { useEffect, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Eye, EyeOff, Maximize2, Pencil, Printer, Sparkles, Wrench, X } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go } from '../../lib/router';
import { applyTemplate, confirmStage, defaultSlides, journeyLink, markStep, setJourney, stageState } from '../../lib/journey';
import { editProposal } from '../../lib/actions';
import { activeFeatures } from '../../lib/agreement';
import { clientValue, economics, pricingErrors, valueModels } from '../../lib/economics';
import { pct, usd } from '../../lib/format';
import { outcomeFor } from '../../lib/model';
import { categoryName, deliveryLabel, templateById, templates } from '../../lib/templates';
import { Button, Toggle, toast } from '../../ui';
import type { Proposal, Slide } from '../../lib/types';
import { Walkthrough } from '../Walkthrough';
import { Celebrate, Prepared, StepFrame, goNext } from './Frame';

export function NumField({ label, value, onCommit, prefix, suffix, hint, tag }: { label: string; value: number; onCommit: (v: number) => void; prefix?: string; suffix?: string; hint?: string; tag?: 'estimate' | 'confirmed' }) {
  const [v, setV] = useState(String(value)); useEffect(() => { setV(String(value)); }, [value]);
  const n = Number(v); const bad = v.trim() === '' || !Number.isFinite(n) || n < 0;
  const commit = () => { if (!bad && n !== value) onCommit(n); };
  return <div className={`field ${bad ? 'has-error' : ''}`}><label>{label}{tag === 'estimate' && <span className="assume">Estimate</span>}{tag === 'confirmed' && <span className="fact">Confirmed</span>}</label>
    <div className={`input-wrap ${prefix ? 'has-prefix' : ''} ${suffix ? 'has-suffix' : ''}`}>{prefix && <span className="affix">{prefix}</span>}
      <input className="input" type="number" min={0} inputMode="decimal" value={v} aria-invalid={bad || undefined} onChange={e => setV(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} aria-label={label} />
      {suffix && <span className="affix affix-r">{suffix}</span>}</div>
    {bad ? <p className="field-error" role="alert">Enter a number of zero or more.</p> : hint ? <p className="field-hint">{hint}</p> : null}</div>;
}

export function SolutionStep({ p, step }: { p: Proposal; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const d = p.journey?.discovery;
  const t = templateById(p.templateId); const rec = templateById(d?.chosen) ?? t; const e = economics(p.pricing);
  const F = { p, stage: 'solution' as const, step };
  const next = () => { markStep(p.id, 'solution', step); goNext(p, 'solution', step); };
  const edit = (fn: (x: Proposal) => void, why: string) => editProposal(p.id, fn, why);

  if (step === 'recommendation') {
    const custom = d?.chosen === 'custom' && !t;
    return <StepFrame {...F} title={custom ? 'A custom solution' : `We recommend ${rec?.name ?? 'a solution'}`} lede={custom ? 'You’ll describe what it does in the technical scope. You can still pick a template as a starting point.' : rec?.pitch}
      help={{ prompt: 'Not convinced? Ask why', kinds: ['consultation'] }} primary={<Button variant="primary" size="lg" onClick={next}>Choose the template</Button>}>
      {rec && <div className="item-list">
        {[['What it does', rec.pitch], ['The problem it solves', d?.problems.filter(x => x.on).map(x => x.text).join(' ') || rec.whenToSell], ['Why it suits ' + c.name, `${rec.whenToSell}${d?.answers.demand === 'yes' ? ' The client confirmed this happens.' : ''}`],
          ['What they gain', outcomeFor(rec, c)], ['Limits & assumptions', `Not a fit if ${rec.whenNotTo.toLowerCase()} Volumes and access still need confirming.`]].map(([k, v], i) =>
          <div className="item" key={k}><span className="item-icon" style={i === 4 ? { background: 'var(--amber-soft)', color: 'var(--amber)' } : undefined}>{i === 4 ? <AlertTriangle size={18} /> : <Sparkles size={18} />}</span><div className="item-text"><strong>{k}</strong><span className="muted">{v}</span></div></div>)}
      </div>}
    </StepFrame>;
  }

  if (step === 'template') return <TemplatePick p={p} rec={rec?.id ?? null} onDone={next} />;

  if (step === 'preview') return <StepFrame {...F} title={`What ${c.name} will get`} lede="Click through the experience their customers or staff will have." wide
    help={{ prompt: 'Need help choosing a solution?', kinds: ['consultation'] }} primary={<Button variant="primary" size="lg" onClick={next}>Continue to business value</Button>}>
    {t ? <><span className="assume" style={{ justifySelf: 'start' }}>Illustrative mockup — not a working build</span><Walkthrough template={t} client={c.name} context={`${c.description} ${c.industry}`} /></>
      : <div className="hero-card"><Wrench /><h3>Custom solutions don’t have a ready-made preview</h3><p className="muted">You’ll describe the experience in the technical scope. A developer consultation can help sketch it.</p></div>}
  </StepFrame>;

  if (step === 'value') {
    const model = valueModels[t?.valueModel ?? 'time']; const v = clientValue(t?.valueModel ?? 'time', p.pricing.value);
    return <StepFrame {...F} title={`What it could be worth to ${c.name}`} lede="Rough figures are fine. Mark them confirmed only when the client agrees."
      help={{ prompt: 'How do I explain the value?', kinds: [] }} primary={<Button variant="primary" size="lg" onClick={next}>Use this value estimate</Button>}>
      <div className="hero-card vivid"><span className="muted">{model.label}</span><div className="big-number">{v ? usd(v.monthly) : '—'}<span style={{ fontSize: 20 }}>/month</span></div><span>{v?.sentence ?? 'Fill in the figures below.'}</span></div>
      <div className="grid-2">{model.fields.map(f => <NumField key={f.key} label={f.label} value={p.pricing.value[f.key] ?? 0} prefix={f.money ? '$' : undefined} suffix={f.unit} tag={p.pricing.valueConfirmed ? 'confirmed' : 'estimate'} onCommit={n => edit(x => { x.pricing.value[f.key] = n; x.pricing.valueConfirmed = false; }, 'Value assumptions updated')} />)}</div>
      <Toggle checked={p.pricing.valueConfirmed} onChange={on => edit(x => { x.pricing.valueConfirmed = on; }, 'Value confirmation')} label={`${c.name} agreed these figures`} description="The presentation says “estimate” until you switch this on." />
    </StepFrame>;
  }

  if (step === 'presentation') return <Deck p={p} onDone={next} />;

  if (step === 'economics') {
    const max = Math.max(e.cost, p.pricing.price, 1);
    const confirmedCosts = Boolean(p.pricing.delegatedHours);
    return <StepFrame {...F} title="What it costs you to deliver" lede="Your private numbers. The client never sees this screen." help={{ prompt: 'Want an expert to review these estimates?', kinds: ['consultation', 'implementation'] }}
      primary={<Button variant="primary" size="lg" disabled={pricingErrors(p.pricing).some(x => !/price/i.test(x))} onClick={next}>Confirm economics</Button>}>
      <div className="hero-card"><span className="muted">Delivery cost</span><div className="big-number">{usd(e.cost)}</div><span className="muted">{p.pricing.hours} hours × {usd(p.pricing.hourlyCost, 2)}{p.pricing.directCosts ? ` + ${usd(p.pricing.directCosts)} other costs` : ''}</span>
        <div className="bars">
          <div className="bar-row"><span>Team time</span><div className="bar"><i style={{ width: `${e.labour / max * 100}%` }} /></div><strong>{usd(e.labour)}</strong></div>
          <div className="bar-row"><span>Other costs</span><div className="bar"><i style={{ width: `${p.pricing.directCosts / max * 100}%` }} /></div><strong>{usd(p.pricing.directCosts)}</strong></div>
          <div className="bar-row"><span>Unpaid sales time</span><div className="bar"><i style={{ width: `${e.presales / max * 100}%` }} /></div><strong>{usd(e.presales)}</strong></div>
        </div>
        <span className={confirmedCosts ? 'fact' : 'assume'} style={{ justifySelf: 'start' }}>{confirmedCosts ? 'Includes a partner quote' : 'Provisional — based on template effort and your rate card'}</span>
      </div>
      <div className="hero-card"><span className="muted">Every month after launch</span>
        <div className="row-between wrap"><div><div className="mid-number" style={{ color: e.maintenanceProfit >= 0 ? 'var(--green)' : 'var(--red)' }}>{usd(e.maintenanceProfit)}<span style={{ fontSize: 16 }}>/month</span></div><span className="muted">recurring profit from support</span></div>
          <div style={{ textAlign: 'right' }}><div className="mid-number">{usd(e.maintenanceProfit * 12)}</div><span className="muted">a year if they stay</span></div></div>
        <div className="bars">
          <div className="bar-row"><span>Support fee</span><div className="bar profit"><i style={{ width: '100%' }} /></div><strong>{usd(p.pricing.maintenanceFee)}</strong></div>
          <div className="bar-row"><span>Support time</span><div className="bar"><i style={{ width: `${Math.min(100, e.maintenanceCost / Math.max(1, p.pricing.maintenanceFee) * 100)}%` }} /></div><strong>{usd(e.maintenanceCost)}</strong></div>
          <div className="bar-row"><span>Hosting & AI</span><div className="bar"><i style={{ width: `${Math.min(100, p.pricing.monthlyRunning / Math.max(1, p.pricing.maintenanceFee) * 100)}%` }} /></div><strong>{usd(p.pricing.monthlyRunning)}</strong></div>
        </div><small className="subtle">Hosting & AI usage is passed through to the client at cost (estimate — confirm current NitroCloud pricing).</small></div>
      <details className="hero-card"><summary style={{ fontWeight: 700, cursor: 'pointer' }}>Adjust the estimate</summary>
        <div className="grid-2" style={{ marginTop: 14 }}>
          {activeFeatures(p).map(f => <NumField key={f.id} label={f.name} suffix="h" value={f.hours} onCommit={n => edit(x => { x.features.find(y => y.id === f.id)!.hours = n; }, 'Effort updated')} />)}
          <NumField label="Your hourly cost" prefix="$" value={p.pricing.hourlyCost} hint="Pay, overheads and tools per hour" onCommit={n => edit(x => { x.pricing.hourlyCost = n; }, 'Rate updated')} />
          <NumField label="Other delivery costs" prefix="$" value={p.pricing.directCosts} hint="Licences, partner fees" onCommit={n => edit(x => { x.pricing.directCosts = n; }, 'Direct costs updated')} />
          <NumField label="Unpaid sales hours" suffix="h" value={p.pricing.presalesHours} onCommit={n => edit(x => { x.pricing.presalesHours = n; }, 'Sales effort updated')} />
          <NumField label="Platform (hosting & AI) per month" prefix="$" value={p.pricing.monthlyRunning} hint="Estimate — confirm current NitroCloud pricing" onCommit={n => edit(x => { x.pricing.monthlyRunning = n; }, 'Platform cost updated')} />
          <NumField label="Support hours per month" suffix="h" value={p.pricing.maintenanceHours} onCommit={n => edit(x => { x.pricing.maintenanceHours = n; }, 'Support effort updated')} />
        </div></details>
    </StepFrame>;
  }

  if (step === 'pricing') {
    const errs = pricingErrors(p.pricing); const loss = e.profit < 0;
    const costPct = Math.min(100, e.cost / Math.max(p.pricing.price, 1) * 100);
    return <StepFrame {...F} title={`What to charge ${c.name}`} lede={e.targetPrice ? <>We suggest <strong>{usd(e.targetPrice)}</strong> — your cost plus your {p.pricing.targetMargin}% target margin. You decide.</> : 'Set your price.'}
      help={{ prompt: 'Want an expert to review this price?', kinds: ['consultation'] }}
      primary={<Button variant="primary" size="lg" disabled={errs.length > 0} onClick={() => { if (loss && !confirm(`This price loses ${usd(-e.profit)}. Confirm anyway?`)) return; next(); }}>Confirm pricing</Button>}>
      <div className="hero-card">
        <div className="row-between wrap"><div><span className="muted">Client pays</span><div className="big-number">{usd(p.pricing.price)}</div></div>
          <div style={{ textAlign: 'right' }}><span className="muted">You keep</span><div className="mid-number" style={{ color: loss ? 'var(--red)' : 'var(--green)' }}>{usd(e.profit)}</div><span className="muted">{pct(e.margin)} margin</span></div></div>
        <div className="split" aria-label={`Cost ${usd(e.cost)}, profit ${usd(e.profit)}`}><i style={{ width: `${costPct}%`, background: '#b6a6ff' }}>Cost</i>{!loss && <i style={{ width: `${100 - costPct}%`, background: '#2ec27e' }}>Profit</i>}</div>
        {e.targetPrice && p.pricing.price !== e.targetPrice && <Button variant="secondary" onClick={() => edit(x => { x.pricing.price = e.targetPrice!; }, 'Price set to target margin')}>Use suggested {usd(e.targetPrice)}</Button>}
      </div>
      {loss && <div className="item" style={{ background: 'var(--red-soft)' }}><span className="item-icon" style={{ background: '#fff', color: 'var(--red)' }}><AlertTriangle size={18} /></span><div className="item-text"><strong>This price loses {usd(-e.profit)}</strong><span className="muted">Break-even is {usd(e.breakEven)}. Raise the price, or cut scope in the technical scope stage.</span></div></div>}
      <div className="grid-2">
        <NumField label="One-time implementation fee" prefix="$" value={p.pricing.price} onCommit={n => edit(x => { x.pricing.price = n; }, 'Price changed')} />
        <NumField label="Monthly support fee" prefix="$" value={p.pricing.maintenanceFee} hint={`You earn ${usd(e.maintenanceProfit)}/month after support time`} onCommit={n => edit(x => { x.pricing.maintenanceFee = n; }, 'Support fee changed')} />
        <NumField label="Hosting & AI usage (passed through)" prefix="$" value={p.pricing.monthlyRunning} hint="Billed at cost — estimate" onCommit={n => edit(x => { x.pricing.monthlyRunning = n; }, 'Platform cost updated')} />
        <NumField label="Your target margin" suffix="%" value={p.pricing.targetMargin} onCommit={n => { if (n >= 100) return toast('Target margin must be below 100%.', 'error'); edit(x => { x.pricing.targetMargin = n; }, 'Target margin updated'); }} />
      </div>
      <p className="muted">The client sees <strong>{usd(p.pricing.price)}</strong> once and <strong>{usd(e.clientMonthly)}/month</strong> ongoing. Your costs and margin stay private.</p>
    </StepFrame>;
  }

  if (step === 'review') {
    const v = clientValue(t?.valueModel ?? 'time', p.pricing.value);
    const slides = p.journey?.slides;
    const issues = [
      !t && 'No template chosen — fine for custom work, but confirm it’s intentional.',
      !p.pricing.valueConfirmed && 'Value figures are still estimates (the presentation says so).',
      e.profit < 0 && `The price loses ${usd(-e.profit)}.`,
      !slides && 'The presentation hasn’t been reviewed yet.',
    ].filter(Boolean) as string[];
    const blocking = e.profit < 0 || !slides || pricingErrors(p.pricing).length > 0;
    const rows: [string, string, string][] = [
      ['Solution', t?.name ?? 'Custom solution', 'recommendation'], ['Template', t ? `${t.name} · ${deliveryLabel[t.delivery]}` : 'None', 'template'],
      ['Business value', v ? `${usd(v.monthly)}/month · ${p.pricing.valueConfirmed ? 'confirmed' : 'estimate'}` : '—', 'value'],
      ['Presentation', slides ? `${slides.filter(x => !x.hidden).length} slides · pricing synced` : 'Not reviewed', 'presentation'],
      ['Your cost', usd(e.cost), 'economics'], ['Client price', `${usd(p.pricing.price)} + ${usd(e.clientMonthly)}/month`, 'pricing'], ['Your profit', `${usd(e.profit)} · ${pct(e.margin)}`, 'pricing'],
    ];
    return <StepFrame {...F} title="Review the complete package" lede="Everything the client will see, and what you’ll earn. Confirm when it’s right." help={{ prompt: 'Want a second opinion?', kinds: ['consultation'] }}
      primary={<Button variant="primary" size="lg" disabled={blocking} onClick={() => { markStep(p.id, 'solution', 'review'); confirmStage(p.id, 'solution'); go(journeyLink(p, 'solution', 'done')); }}>Finalize the solution</Button>}>
      {stageState(s, p, 'solution') === 'attention' && <div className="item" style={{ background: 'var(--amber-soft)' }}><span className="item-icon" style={{ background: '#fff', color: 'var(--amber)' }}><AlertTriangle size={18} /></span><div className="item-text"><strong>Something changed since you confirmed</strong><span className="muted">Scope, pricing or the presentation changed. Check the package and confirm it again.</span></div></div>}
      <dl className="summary">{rows.map(([k, val, to]) => <div className="summary-row" key={k}><dt>{k}</dt><dd>{val}</dd><button className="text-link" onClick={() => go(journeyLink(p, 'solution', to))}>Change<span className="sr"> {k}</span></button></div>)}</dl>
      {issues.length > 0 && <div className="stack-sm">{issues.map(x => <span key={x} className="assume" style={{ justifySelf: 'start' }}><AlertTriangle size={12} />{x}</span>)}</div>}
    </StepFrame>;
  }

  if (step === 'done') return <Celebrate p={p} stage="solution" title="Your solution is ready!" body={<>You know what you’ll sell, why {c.name} should buy it, and what you’ll earn: <strong>{usd(e.profit)}</strong>.</>} cta="Define the technical scope" to={journeyLink(p, 'scope', 'functionality')} />;
  return null;
}

/* ---------- Template: an explicit choice, never silent ---------- */
function TemplatePick({ p, rec, onDone }: { p: Proposal; rec: string | null; onDone: () => void }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const d = p.journey?.discovery;
  const recT = templateById(rec);
  const pool = [...new Set([...(d?.candidates ?? []), ...(recT ? templates.filter(t => t.category === recT.category).map(t => t.id) : [])])].filter(id => id !== rec && s.templateOverrides[id] !== false).slice(0, 2);
  const [pick, setPick] = useState<string>(p.templateId ?? rec ?? 'custom'); const [peek, setPeek] = useState<string | null>(null);
  const tp = templateById(pick);
  return <StepFrame p={p} stage="solution" step="template" title="Choose the template" lede="Templates mean you don’t start from scratch. We’ve picked the best fit — compare or change it." wide
    help={{ prompt: 'Need help choosing a solution?', kinds: ['consultation'] }}
    primary={<Button variant="primary" size="lg" onClick={() => {
      const target = pick === 'custom' ? null : pick;
      if (target !== p.templateId && p.journey?.confirmed.solution && !confirm('Changing the template resets scope and pricing to its defaults. You’ll review them again. Continue?')) return;
      applyTemplate(p.id, target); toast(tp ? `${tp.name} selected` : 'Custom solution selected'); onDone();
    }}>{tp ? `Use ${tp.name}` : 'Use a custom solution'}</Button>}>
    <div className="grid-3">
      {[rec, ...pool].filter(Boolean).map((id, i) => { const t = templateById(id)!; return <div key={id} className={`optcard ${pick === id ? 'selected' : ''}`} role="radio" aria-checked={pick === id} tabIndex={0} onClick={() => setPick(id!)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setPick(id!); }}>
        {i === 0 && <span className="tag prepared">Recommended</span>}
        <span className="eyebrow">{categoryName(t.category)}</span><h3>{t.name}</h3><p>{t.pitch}</p>
        <div className="row wrap"><span className="fact">{deliveryLabel[t.delivery]}</span><span className="prepared">~{t.features.reduce((n, f) => n + f.hours, 0)} h</span></div>
        <button className="text-link" style={{ justifySelf: 'start' }} onClick={ev => { ev.stopPropagation(); setPeek(peek === id ? null : id!); }}>{peek === id ? 'Hide preview' : 'Preview'}</button>
      </div>; })}
      <div className={`optcard ${pick === 'custom' ? 'selected' : ''}`} role="radio" aria-checked={pick === 'custom'} tabIndex={0} onClick={() => setPick('custom')} onKeyDown={e => { if (e.key === 'Enter') setPick('custom'); }}>
        <span className="eyebrow">No template</span><h3>Custom solution</h3><p>Scope it yourself. A developer consultation can help.</p></div>
    </div>
    {peek && templateById(peek) && <Walkthrough template={templateById(peek)!} client={c.name} context={`${c.description} ${c.industry}`} />}
    {p.templateId && pick !== p.templateId && <span className="assume" style={{ justifySelf: 'start' }}>Switching resets scope and pricing to the new template’s defaults.</span>}
  </StepFrame>;
}

/* ---------- Presentation: a real sales asset ---------- */
function Deck({ p, onDone }: { p: Proposal; onDone: () => void }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!;
  const slides = p.journey?.slides ?? defaultSlides(s, p);
  const [i, setI] = useState(0); const [editing, setEditing] = useState(false); const [full, setFull] = useState(false);
  const visible = slides.filter(x => !x.hidden); const cur = slides[Math.min(i, slides.length - 1)];
  const save = (fn: (all: Slide[]) => void) => setJourney(p.id, j => { const all = j.slides ?? defaultSlides(getStore(), p); fn(all); j.slides = all; });
  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); if (e.key === 'ArrowRight') setI(n => nextVisible(slides, n, 1)); if (e.key === 'ArrowLeft') setI(n => nextVisible(slides, n, -1)); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [full, slides]);
  return <StepFrame p={p} stage="solution" step="presentation" title={`Your pitch to ${c.name}`} lede={`${visible.length} slides written for this client. Edit any slide — investment always matches your pricing, and your costs never appear.`} wide
    help={{ prompt: 'How do I explain the value?', kinds: [] }}
    secondary={<Button variant="ghost" icon={<Maximize2 size={15} />} onClick={() => { setI(nextVisible(slides, -1, 1)); setFull(true); }}>Present</Button>}
    primary={<Button variant="primary" size="lg" onClick={() => { if (!p.journey?.slides) save(() => undefined); onDone(); }}>Approve the presentation</Button>}>
    <div className="deck-stage"><SlideView p={p} slide={cur} /></div>
    <div className="row-between wrap">
      <div className="row"><Button size="sm" variant="secondary" icon={<ChevronLeft size={15} />} disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Previous slide" /><span className="muted">Slide {i + 1} of {slides.length}</span><Button size="sm" variant="secondary" icon={<ChevronRight size={15} />} disabled={i >= slides.length - 1} onClick={() => setI(i + 1)} aria-label="Next slide" /></div>
      <div className="row"><Button size="sm" variant="secondary" icon={<Pencil size={14} />} onClick={() => setEditing(!editing)}>{editing ? 'Done editing' : 'Edit slide'}</Button>
        <Button size="sm" variant="ghost" icon={cur.hidden ? <Eye size={14} /> : <EyeOff size={14} />} disabled={['cover', 'investment'].includes(cur.kind)} onClick={() => save(all => { const x = all.find(y => y.id === cur.id)!; x.hidden = !x.hidden; })}>{cur.hidden ? 'Show slide' : 'Hide slide'}</Button>
        <Button size="sm" variant="ghost" icon={<Printer size={14} />} onClick={() => go(`present/${p.id}`)}>Share / PDF</Button></div>
    </div>
    {editing && <div className="hero-card"><label className="field"><span style={{ fontWeight: 700 }}>Slide title</span><input className="input" value={cur.title} onChange={e => save(all => { all.find(y => y.id === cur.id)!.title = e.target.value; })} /></label>
      {cur.kind === 'investment' || cur.kind === 'demo' ? <p className="muted">{cur.kind === 'investment' ? 'Figures come from Client pricing, so they can’t drift out of sync.' : 'The walkthrough comes from the chosen template.'}</p>
        : <label className="field"><span style={{ fontWeight: 700 }}>Text (one point per line)</span><textarea className="input textarea" rows={5} value={cur.body} onChange={e => save(all => { all.find(y => y.id === cur.id)!.body = e.target.value; })} /></label>}
      <button className="text-link" style={{ justifySelf: 'start' }} onClick={() => { if (confirm('Rewrite all slides from the latest data? Your edits will be replaced.')) save(all => { all.splice(0, all.length, ...defaultSlides(getStore(), p)); }); }}>Reset slides to the prepared version</button></div>}
    <div className="thumbs">{slides.map((x, n) => <button key={x.id} className={`thumb ${n === i ? 'on' : ''} ${x.hidden ? 'hidden-slide' : ''}`} onClick={() => setI(n)}><small>{n + 1}{x.hidden ? ' · hidden' : ''}</small>{x.title.slice(0, 40)}</button>)}</div>
    {full && <div className="presenting" role="dialog" aria-label="Presentation mode"><div className="deck-stage"><SlideView p={p} slide={slides[i]} /></div>
      <div className="presenting-bar"><Button variant="ghost" icon={<ChevronLeft size={16} />} onClick={() => setI(nextVisible(slides, i, -1))} aria-label="Previous" /><Button variant="ghost" icon={<ChevronRight size={16} />} onClick={() => setI(nextVisible(slides, i, 1))} aria-label="Next" /><Button variant="ghost" icon={<X size={16} />} onClick={() => setFull(false)}>Exit</Button></div></div>}
  </StepFrame>;
}
const nextVisible = (slides: Slide[], from: number, dir: 1 | -1) => { let n = from + dir; while (n >= 0 && n < slides.length && slides[n].hidden) n += dir; return n < 0 || n >= slides.length ? Math.max(0, Math.min(from, slides.length - 1)) : n; };

/** Client-facing slide. Never renders cost, profit, margin or hours. */
export function SlideView({ p, slide }: { p: Proposal; slide: Slide }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId)!; const t = templateById(p.templateId); const e = economics(p.pricing);
  const lines = slide.body.split('\n').filter(Boolean);
  if (slide.kind === 'cover') return <div className="slide cover"><span className="slide-eyebrow">{org.name} × {c.name}</span><h2>{slide.title}</h2><p>{slide.body}</p></div>;
  if (slide.kind === 'demo' && t) return <div className="slide" style={{ alignContent: 'start' }}><span className="slide-eyebrow">Illustrative walkthrough</span><h2 style={{ fontSize: 'clamp(18px,2.2vw,28px)' }}>{slide.title}</h2><div style={{ transform: 'scale(.82)', transformOrigin: 'top left', width: '122%' }}><Walkthrough template={t} client={c.name} context={c.description} compact /></div></div>;
  if (slide.kind === 'value') { const v = t ? clientValue(t.valueModel, p.pricing.value) : null; return <div className="slide"><span className="slide-eyebrow">Expected benefit</span><h2>{slide.title}</h2>{v ? <><div className="bigfig">{usd(v.monthly)}<span style={{ fontSize: '40%' }}>/month</span></div><p>{v.sentence}.</p><p><em>{p.pricing.valueConfirmed ? 'Based on figures we agreed together.' : 'An estimate from assumptions we’ll confirm with you — not a guarantee.'}</em></p></> : <p>{slide.body}</p>}</div>; }
  if (slide.kind === 'investment') return <div className="slide"><span className="slide-eyebrow">Investment</span><h2>{slide.title}</h2><div className="bigfig">{usd(p.pricing.price)}</div><p>One-time implementation{e.clientMonthly > 0 ? `, then ${usd(e.clientMonthly)}/month for support, hosting and AI usage (usage billed at cost).` : '.'}</p></div>;
  return <div className="slide"><span className="slide-eyebrow">{({ today: 'Today', problem: 'The opportunity', gap: 'The gap', solution: 'Our proposal', fit: 'Integration', plan: 'Delivery', next: 'Next steps' } as Record<string, string>)[slide.kind] ?? ''}</span><h2>{slide.title}</h2>{lines.length > 1 ? <ul>{lines.map(l => <li key={l}>{l}</li>)}</ul> : <p>{slide.body}</p>}</div>;
}
