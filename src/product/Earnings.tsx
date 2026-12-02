import { useId, useState, type ReactNode } from 'react';
import { AlertTriangle, Bot, ChevronDown, Cloud, Gauge, Hammer, LayoutList, RotateCcw, Tag, TrendingUp, UserRound } from 'lucide-react';
import { buildHours, defaultValue, enabledCapabilities, type Template } from './catalogue';
import { assistance, defaultEstimate, economics, illustrative, num, pct, published, scenarioTable, usd, usdc, type Builder, type Estimate, type ModelId, type Plan } from './pricing';
import { sampleEconomics } from './samples';
import { Disclosure, FillDemo, NumberInput } from './ui';

export function BuilderChoice({ t, caps, estimate, change, recommended }: { t: Template; caps: string[]; estimate: Estimate; change?: (e: Estimate) => void; recommended?: Builder }) {
  const name = useId();
  return <fieldset className="builder">
    <legend>Who builds it?</legend>
    {(Object.keys(assistance) as Builder[]).map(key => {
      const option = assistance[key];
      const r = economics(t, caps, { ...estimate, builder: key });
      return <label key={key} className={'option' + (estimate.builder === key ? ' selected' : '')}>
        <input type="radio" name={name} checked={estimate.builder === key} onChange={() => change?.({ ...estimate, builder: key })} disabled={!change}/>
        <span className="option-text"><strong>{option.name}{recommended === key && <em className="tag">Suggested for you</em>}</strong><small>{option.detail}</small></span>
        <span className="option-cost">{key === 'team' ? Math.round(r.agencyHours) + ' h of your time' : '+' + usd(r.assistanceFee) + ' illustrative'}</span>
      </label>;
    })}
  </fieldset>;
}

type Source = 'published' | 'illustrative' | 'yours';
const sourceText: Record<Source, string> = { published: 'Published rate', illustrative: 'Illustrative', yours: 'Your figure' };
const Badge = ({ s }: { s: Source }) => <span className={'src src-' + s}>{sourceText[s]}</span>;

function Slider({ label, value, min, max, step, onChange, prefix, suffix, marker, markerLabel }: { label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void; prefix?: string; suffix?: string; marker?: number; markerLabel?: string }) {
  const id = useId();
  const span = Math.max(max - min, 1);
  return <div className="slider">
    <div className="slider-top"><label htmlFor={id}>{label}</label><NumberInput label={label} value={value} prefix={prefix} suffix={suffix} onChange={onChange}/></div>
    <div className="slider-track">
      <input id={id} type="range" min={min} max={max} step={step} value={Math.min(max, Math.max(min, value))} onChange={e => onChange(Number(e.target.value))}/>
      {marker !== undefined && marker >= min && marker <= max && <span className="marker" style={{ left: ((marker - min) / span) * 100 + '%' }} title={markerLabel}><i/>{markerLabel && <small>{markerLabel}</small>}</span>}
    </div>
  </div>;
}

function Module({ icon, title, summary, source, children, open: initial }: { icon: ReactNode; title: string; summary: ReactNode; source?: Source; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(Boolean(initial));
  const id = useId();
  return <div className={'module' + (open ? ' open' : '')}>
    <button type="button" className="module-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <span className="m-icon" aria-hidden="true">{icon}</span>
      <span className="m-title">{title}{source && <Badge s={source}/>}</span>
      <span className="m-sum">{summary}</span>
      <ChevronDown size={18} className="m-chev" aria-hidden="true"/>
    </button>
    {open && <div className="module-body" id={id}>{children}</div>}
  </div>;
}

function Split({ price, cost, label }: { price: number; cost: number; label: string }) {
  const max = Math.max(price, cost, 1);
  const profit = price - cost;
  return <div className="split" aria-label={label + ': price ' + usd(price) + ', cost ' + usd(cost)}>
    <div className="bar"><i className="cost" style={{ width: Math.min(cost, max) / max * 100 + '%' }}/>{profit > 0 && <i className="profit" style={{ width: profit / max * 100 + '%' }}/>}</div>
    <div className="bar-legend"><span><i className="cost"/>Cost {usdc(cost)}</span><span><i className="profit"/>{profit >= 0 ? 'Profit ' + usdc(profit) : 'Loss ' + usdc(-profit)}</span></div>
  </div>;
}

type Props = {
  t: Template; caps: string[]; estimate: Estimate; change?: (e: Estimate) => void; clientName: string; recommended?: Builder; full?: boolean;
  onCaps?: (ids: string[]) => void; options?: Template[]; onTemplate?: (id: string) => void;
};

/** Every figure is computed from the modules below; nothing is stored as a result. */
export function Earnings({ t, caps, estimate, change, clientName, recommended, full, onCaps, options, onTemplate }: Props) {
  const r = economics(t, caps, estimate);
  const editable = Boolean(change);
  const set = (patch: Partial<Estimate>) => change?.({ ...estimate, ...patch });
  const base = defaultEstimate(t, estimate.builder);
  const unit = t.usage.unit.replace(/s$/, '').split(' ').at(-1);
  const value = { ...defaultValue(t), ...estimate.value };
  const enabled = enabledCapabilities(t, caps);
  const warnings: string[] = [];
  if (r.setupPrice === 0 && r.monthlyPrice === 0) warnings.push('With no price set there’s no revenue, so margin can’t be calculated.');
  if (r.monthlyProfit < 0) warnings.push(`At this price you lose ${usd(-r.monthlyProfit)} a month. Charge at least ${usd(Math.ceil(r.monthlyCost))} a month to break even.`);
  if (r.setupProfit < 0) warnings.push(`The setup price is ${usd(-r.setupProfit)} below what it costs you to deliver.`);
  if (r.hosting.refused > 0) warnings.push(`The Free plan includes ${num(published.plans.free.included)} requests. About ${num(r.hosting.refused)} would be refused each month; Pro avoids this.`);
  if (r.hosting.exceedsPublished) warnings.push('Usage is beyond the published Pro limit, which needs custom pricing that isn’t published. Treat this estimate as incomplete.');
  if (r.volume === 0) warnings.push(`With zero ${t.usage.unit} there’s no AI or usage cost, but hosting and maintenance still apply.`);
  const fill = (i: number) => {
    const s = sampleEconomics[i];
    const tmp = { ...estimate, volume: Math.round(t.usage.volume * s.volumeFactor), rate: s.rate, maintenanceHours: s.maintenanceHours, setupPrice: undefined, monthlyPrice: undefined };
    const sug = economics(t, caps, tmp);
    change?.({ ...tmp, setupPrice: Math.round(sug.suggestedSetup * s.setupFactor / 100) * 100, monthlyPrice: Math.round(sug.suggestedMonthly * s.monthlyFactor / 50) * 50 });
  };
  const reset = () => change?.({ ...defaultEstimate(t, estimate.builder), value: estimate.value });
  const changed = JSON.stringify({ ...estimate, value: undefined }) !== JSON.stringify({ ...base, value: undefined });
  const maxVolume = Math.max(t.usage.volume * 5, estimate.volume);
  const volStep = Math.max(1, Math.round(t.usage.volume / 100));
  const level = estimate.volume === Math.round(t.usage.volume * 0.5) ? 'low' : estimate.volume === t.usage.volume ? 'expected' : estimate.volume === t.usage.volume * 2 ? 'high' : '';

  const signed = (n: number, fmt: (n: number) => string) => (n < 0 ? '−' : '') + fmt(Math.abs(n));
  return <div className="calculator">
    <div className="calc-result" aria-live="polite">
      <div className="res-card">
        <small>It costs you</small>
        <p><strong>{usd(r.oneTimeCost)}</strong><span>to deliver</span></p>
        <p><strong>{usdc(r.monthlyCost)}</strong><span>a month to run</span></p>
      </div>
      <div className="res-card charge">
        <small>You charge {clientName}</small>
        <p><strong>{usd(r.setupPrice)}</strong><span>setup</span></p>
        <p><strong>{usd(r.monthlyPrice)}</strong><span>a month</span></p>
      </div>
      <div className="res-card keep">
        <small>You keep</small>
        <p><strong className={r.setupProfit < 0 ? 'neg' : ''}>{signed(r.setupProfit, usd)}</strong><span>{pct(r.setupMargin)} margin on setup</span></p>
        <p><strong className={r.monthlyProfit < 0 ? 'neg' : ''}>{signed(r.monthlyProfit, usdc)}</strong><span>{pct(r.monthlyMargin)} margin a month</span></p>
      </div>
    </div>
    {warnings.map(w => <p key={w} className="warning" role="alert"><AlertTriangle size={15}/>{w}</p>)}

    {editable && <div className="calc-inputs">
      <Slider label="Setup price" value={Math.round(r.setupPrice)} min={0} max={Math.max(r.suggestedSetup * 3, r.setupPrice, 500)} step={50} prefix="$" onChange={n => set({ setupPrice: n })} marker={r.suggestedSetup} markerLabel="suggested"/>
      <Slider label="Monthly price" value={Math.round(r.monthlyPrice)} min={0} max={Math.max(r.suggestedMonthly * 3, r.monthlyPrice, 200)} step={10} prefix="$" onChange={n => set({ monthlyPrice: n })} marker={r.suggestedMonthly} markerLabel="suggested"/>
      <div className="calc-choice"><span>How busy is {clientName}?</span><div className="segmented" role="radiogroup" aria-label="Usage level">
        {([['low', 0.5, 'Quiet'], ['expected', 1, 'Typical'], ['high', 2, 'Busy']] as const).map(([key, f, label]) =>
          <button key={key} type="button" role="radio" aria-checked={level === key} onClick={() => set({ volume: Math.round(t.usage.volume * f) })}>{label}</button>)}
      </div><small>{num(r.volume)} {t.usage.unit} a month</small></div>
      <div className="calc-choice"><span>Who builds it?</span><div className="segmented" role="radiogroup" aria-label="Who builds it">
        {(Object.keys(assistance) as Builder[]).map(key => <button key={key} type="button" role="radio" aria-checked={estimate.builder === key} onClick={() => set({ builder: key })}>{assistance[key].short}</button>)}
      </div><small>{estimate.builder === 'team' ? Math.round(r.agencyHours) + ' h of your time' : usd(r.assistanceFee) + ' build support, illustrative'}{recommended === estimate.builder ? ' · suggested for you' : ''}</small></div>
    </div>}
    <p className="calc-note">Suggested prices aim for a {illustrative.setupMargin}% setup and {illustrative.monthlyMargin}% monthly margin. Hosting and AI use NitroStack’s published rates (checked {published.checked}); everything else is illustrative until you change it. Worth roughly {usd(r.clientValue)} a month to {clientName}, an estimate.</p>
    {editable && <div className="calc-tools">
      <FillDemo label="Fill demo data" count={sampleEconomics.length} onFill={fill}/>
      <span className="spacer"/>
      {changed && <button type="button" className="btn-link sm" onClick={reset}><RotateCcw size={14}/> Reset to starting values</button>}
    </div>}

    <Disclosure title="Advanced economics" open={full} className="advanced">
    <div className="modules">
      <Module icon={<LayoutList size={17}/>} title="Solution" summary={<>{enabled.length} capabilities · {buildHours(t, caps)} h build</>}>
        {options && options.length > 1 && onTemplate && <div className="tpl-switch" role="radiogroup" aria-label="Solution">{options.map(o => <button key={o.id} type="button" role="radio" aria-checked={o.id === t.id} onClick={() => onTemplate(o.id)} style={{ ['--hue' as string]: o.hue }}><i/>{o.name}</button>)}</div>}
        <ul className="cap-toggles">{t.capabilities.map(c => { const on = enabled.some(e => e.id === c.id); return <li key={c.id}>
          <button type="button" role="switch" aria-checked={on} disabled={c.core || !onCaps} className={'cap-switch' + (on ? ' on' : '')} onClick={() => onCaps?.(on ? caps.filter(x => x !== c.id) : [...caps, c.id])}><span className="knob" aria-hidden="true"/>{c.name}</button>
          <small>{c.core ? 'Always included' : c.hours + ' h build' + (c.calls ? ' · ' + c.calls + ' tool call' + (c.calls > 1 ? 's' : '') + ' per ' + unit : '')}</small></li>; })}</ul>
      </Module>

      <Module icon={<Gauge size={17}/>} title="Monthly usage" source={estimate.volume === base.volume ? 'illustrative' : 'yours'} summary={<>{num(r.volume)} {t.usage.unit} · {num(r.requests)} requests</>} open={full}>
        {editable && <div className="segmented" role="radiogroup" aria-label="Usage level">
          {([['low', 0.5, 'Low'], ['expected', 1, 'Expected'], ['high', 2, 'High']] as const).map(([key, f, label]) =>
            <button key={key} type="button" role="radio" aria-checked={level === key} onClick={() => set({ volume: Math.round(t.usage.volume * f) })}>{label}</button>)}
        </div>}
        {editable ? <Slider label={'Monthly ' + t.usage.unit} value={estimate.volume} min={0} max={maxVolume} step={volStep} onChange={n => set({ volume: Math.round(n) })} marker={t.usage.volume} markerLabel="typical"/> : <p>{num(estimate.volume)} {t.usage.unit}</p>}
        <p className="hint">Each {unit} makes {r.calls} platform request{r.calls === 1 ? '' : 's'} with this configuration.</p>
      </Module>

      <Module icon={<Bot size={17}/>} title="AI consumption" source="published" summary={<>{usdc(r.model)}/mo · {published.models[estimate.model].label}</>}>
        <div className="grid-fields">
          <label className="mini-field"><span>Model</span><select disabled={!editable} value={estimate.model} onChange={e => set({ model: e.target.value as ModelId })}>{(Object.keys(published.models) as ModelId[]).map(m => <option key={m} value={m}>{published.models[m].label} · ${published.models[m].input} in / ${published.models[m].output} out per 1M tokens</option>)}</select></label>
          <label className="mini-field"><span>Input tokens per {unit} <Badge s={estimate.inputTokens === base.inputTokens ? 'illustrative' : 'yours'}/></span><NumberInput value={estimate.inputTokens} onChange={n => set({ inputTokens: Math.round(n) })}/></label>
          <label className="mini-field"><span>Output tokens per {unit} <Badge s={estimate.outputTokens === base.outputTokens ? 'illustrative' : 'yours'}/></span><NumberInput value={estimate.outputTokens} onChange={n => set({ outputTokens: Math.round(n) })}/></label>
        </div>
        <p className="hint">{num(r.volume)} × ({num(estimate.inputTokens)} × ${published.models[estimate.model].input} + {num(estimate.outputTokens)} × ${published.models[estimate.model].output}) ÷ 1M = {usdc(r.model)}. Token rates published by NitroStack, checked {published.checked}; token counts are assumptions.</p>
      </Module>

      <Module icon={<Cloud size={17}/>} title="Hosting" source="published" summary={<>{usdc(r.hosting.cost)}/mo · {published.plans[estimate.plan].label}</>}>
        <div className="segmented" role="radiogroup" aria-label="Hosting plan">{(Object.keys(published.plans) as Plan[]).map(p => <button key={p} type="button" role="radio" disabled={!editable} aria-checked={estimate.plan === p} onClick={() => set({ plan: p })}>{published.plans[p].label} · {usd(published.plans[p].base)}/mo</button>)}</div>
        <p className="hint">{published.plans[estimate.plan].label} includes {num(published.plans[estimate.plan].included)} requests{published.plans[estimate.plan].overagePer10k !== null ? `, then $${published.plans[estimate.plan].overagePer10k} per 10,000` : ' and refuses the rest'}. This configuration uses {num(r.requests)}{r.hosting.overage > 0 ? ` (+${usdc(r.hosting.overage)} overage)` : ''}. NitroStack per-app plan, published rate checked {published.checked}.</p>
      </Module>

      <Module icon={<Hammer size={17}/>} title="Build support" source={estimate.builder === 'team' ? undefined : 'illustrative'} summary={<>{assistance[estimate.builder].short}{r.assistanceFee ? ' · ' + usd(r.assistanceFee) : ''}</>}>
        <BuilderChoice t={t} caps={caps} estimate={estimate} change={change} recommended={recommended}/>
        {editable && estimate.builder === 'consultation' && <div className="grid-fields"><label className="mini-field"><span>Consultation hours</span><NumberInput value={estimate.consultHours} onChange={n => set({ consultHours: n })} suffix="h"/></label><label className="mini-field"><span>Rate <Badge s={estimate.consultRate === illustrative.consultRate ? 'illustrative' : 'yours'}/></span><NumberInput prefix="$" value={estimate.consultRate} onChange={n => set({ consultRate: n })}/></label></div>}
        {editable && estimate.builder === 'implementation' && <div className="grid-fields"><Slider label="Share of build delivered" value={estimate.implShare} min={0} max={100} step={5} suffix="%" onChange={n => set({ implShare: n })}/><label className="mini-field"><span>Rate <Badge s={estimate.implRate === illustrative.implRate ? 'illustrative' : 'yours'}/></span><NumberInput prefix="$" value={estimate.implRate} onChange={n => set({ implRate: n })}/></label></div>}
        <p className="hint">Consultation and implementation rates are illustrative. No official rates are published.</p>
      </Module>

      <Module icon={<UserRound size={17}/>} title="Your delivery costs" source={estimate.rate === illustrative.rate && estimate.maintenanceHours === t.maintenanceHours && !estimate.oneTimeExtras && !estimate.monthlyExtras ? 'illustrative' : 'yours'} summary={<>{usd(r.labour + r.extras)} once · {usdc(r.maintenance + r.monthlyExtras)}/mo</>}>
        {editable ? <div className="grid-fields">
          <Slider label="Your cost per hour" value={estimate.rate} min={0} max={250} step={5} prefix="$" onChange={n => set({ rate: n })}/>
          <Slider label="Maintenance hours a month" value={estimate.maintenanceHours} min={0} max={40} step={1} suffix="h" onChange={n => set({ maintenanceHours: n })}/>
          <label className="mini-field"><span>Other one-time costs</span><NumberInput prefix="$" value={estimate.oneTimeExtras} onChange={n => set({ oneTimeExtras: n })}/></label>
          <label className="mini-field"><span>Other monthly costs</span><NumberInput prefix="$" value={estimate.monthlyExtras} onChange={n => set({ monthlyExtras: n })}/></label>
        </div> : null}
        <p className="hint">{Math.round(r.agencyHours)} h of your team’s build time × {usd(estimate.rate)} = {usd(r.labour)}. Maintenance: {estimate.maintenanceHours} h × {usd(estimate.rate)} = {usd(r.maintenance)} a month.</p>
      </Module>

      <Module icon={<Tag size={17}/>} title="Margins and cost breakdown" source={estimate.setupPrice === undefined && estimate.monthlyPrice === undefined ? 'illustrative' : 'yours'} summary={<>{usd(r.yearOne)} first-year profit</>}>
        <Split price={r.setupPrice} cost={r.oneTimeCost} label="One-time"/>
        <Split price={r.monthlyPrice} cost={r.monthlyCost} label="Monthly"/>
        <p className="hint">One-time cost: {usd(r.labour)} your time{r.assistanceFee ? ' + ' + usd(r.assistanceFee) + ' build support' : ''}{r.extras ? ' + ' + usd(r.extras) + ' other' : ''}. Monthly cost: {usdc(r.hosting.cost)} hosting + {usdc(r.model)} AI + {usdc(r.maintenance)} maintenance{r.monthlyExtras ? ' + ' + usdc(r.monthlyExtras) + ' other' : ''}. Margin is profit divided by price. First year: setup plus 12 months.</p>
        {!editable && <p>{usd(r.setupPrice)} setup · {usd(r.monthlyPrice)} a month</p>}
        {editable && (estimate.setupPrice !== undefined || estimate.monthlyPrice !== undefined) && <button type="button" className="btn-ghost sm" onClick={() => set({ setupPrice: undefined, monthlyPrice: undefined })}>Use suggested prices</button>}
      </Module>

      <Module icon={<TrendingUp size={17}/>} title={'Value to ' + clientName} source={t.value.inputs.every(i => value[i.key] === i.value) ? 'illustrative' : 'yours'} summary={<>≈ {usd(r.clientValue)}/mo</>}>
        <p>{t.value.sentence(value)}. Confirm these with {clientName}; they are assumptions, not a guaranteed return.</p>
        {editable && <div className="grid-fields">{t.value.inputs.map(i => <label key={i.key} className="mini-field"><span>{i.label}</span>
          <NumberInput value={value[i.key] ?? i.value} prefix={i.unit === '$' ? '$' : undefined} suffix={i.unit === '%' ? '%' : undefined} onChange={n => set({ value: { ...estimate.value, [i.key]: n } })}/></label>)}</div>}
      </Module>
    </div>

    <Disclosure title="Compare usage scenarios" open={full}>
      <table className="scenarios"><thead><tr><th scope="col">Usage</th><th scope="col">{t.usage.unit}</th><th scope="col">Your monthly cost</th><th scope="col">Monthly profit</th><th scope="col">Margin</th></tr></thead>
        <tbody>{scenarioTable(t, caps, estimate).map(s => <tr key={s.id}><th scope="row">{s.label}</th><td>{num(s.result.volume)}</td><td>{usdc(s.result.monthlyCost)}</td><td className={s.result.monthlyProfit < 0 ? 'neg' : ''}>{usdc(s.result.monthlyProfit)}</td><td>{pct(s.result.monthlyMargin)}</td></tr>)}</tbody></table>
      <p className="hint">Scenarios keep your monthly price fixed and change usage only.</p>
    </Disclosure>
    </Disclosure>
  </div>;
}
