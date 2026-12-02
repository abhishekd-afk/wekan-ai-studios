import { useId } from 'react';
import { AlertTriangle } from 'lucide-react';
import { enabledCapabilities, type Template } from './catalogue';
import { assistance, economics, num, pct, published, scenarioTable, usd, usdc, type Builder, type Estimate, type ModelId, type Plan } from './pricing';
import { Disclosure, NumberInput } from './ui';

type Props = { t: Template; caps: string[]; estimate: Estimate; change?: (e: Estimate) => void; clientName: string; recommended?: Builder; full?: boolean };

export function BuilderChoice({ t, caps, estimate, change, recommended }: { t: Template; caps: string[]; estimate: Estimate; change?: (e: Estimate) => void; recommended?: Builder }) {
  const name = useId();
  return <fieldset className="builder">
    <legend>Who builds it?</legend>
    {(Object.keys(assistance) as Builder[]).map(key => {
      const option = assistance[key];
      const r = economics(t, caps, { ...estimate, builder: key });
      const fee = r.assistanceFee;
      return <label key={key} className={'option' + (estimate.builder === key ? ' selected' : '')}>
        <input type="radio" name={name} checked={estimate.builder === key} onChange={() => change?.({ ...estimate, builder: key })} disabled={!change}/>
        <span className="option-text"><strong>{option.name}{recommended === key && <em className="tag">Suggested for you</em>}</strong><small>{option.detail}</small></span>
        <span className="option-cost">{key === 'team' ? Math.round(r.agencyHours) + ' h of your time' : '+' + usd(fee) + ' illustrative'}</span>
      </label>;
    })}
  </fieldset>;
}

export function Earnings({ t, caps, estimate, change, clientName, recommended, full }: Props) {
  const r = economics(t, caps, estimate);
  const set = (patch: Partial<Estimate>) => change?.({ ...estimate, ...patch });
  const value = { ...estimate.value };
  const factor = estimate.volume / t.usage.volume;
  const level = Math.abs(factor - 0.5) < 0.01 ? 'low' : Math.abs(factor - 2) < 0.01 ? 'high' : Math.abs(factor - 1) < 0.01 ? 'expected' : 'custom';
  const warnings: string[] = [];
  if (r.setupPrice === 0 && r.monthlyPrice === 0) warnings.push('With no price set, there’s no revenue, so margin can’t be calculated.');
  if (r.monthlyProfit < 0) warnings.push(`At this price you lose ${usd(-r.monthlyProfit)} a month. Raise the monthly price to at least ${usd(Math.ceil(r.monthlyCost))} to break even.`);
  if (r.setupProfit < 0) warnings.push(`The setup fee is ${usd(-r.setupProfit)} below what it costs you to build.`);
  if (r.hosting.refused > 0) warnings.push(`The Free plan includes ${num(published.plans.free.included)} requests. About ${num(r.hosting.refused)} would be refused each month; Pro avoids this.`);
  if (r.hosting.exceedsPublished) warnings.push('Usage is beyond the published Pro limit, which needs custom enterprise pricing. Treat this estimate as incomplete.');
  const editable = Boolean(change);
  const priceCell = (key: 'setupPrice' | 'monthlyPrice', amount: number, label: string) => editable
    ? <NumberInput label={label} prefix="$" value={Math.round(amount)} onChange={n => set({ [key]: n })}/>
    : <span>{usd(amount)}</span>;

  return <div className="earnings">
    <div className="hero-figure">
      <small>Year-one gross profit for your agency</small>
      <strong className={r.yearOne < 0 ? 'neg' : ''}>{usd(r.yearOne)}</strong>
      <span>{usd(r.setupProfit)} from setup + {usd(r.monthlyProfit)} a month</span>
    </div>

    <table className="pnl">
      <thead><tr><th scope="col"><span className="sr-only">Line</span></th><th scope="col">One-time setup</th><th scope="col">Every month</th></tr></thead>
      <tbody>
        <tr><th scope="row">{clientName} pays you</th><td>{priceCell('setupPrice', r.setupPrice, 'Setup price')}</td><td>{priceCell('monthlyPrice', r.monthlyPrice, 'Monthly price')}</td></tr>
        <tr><th scope="row">It costs you</th><td>{usd(r.oneTimeCost)}</td><td>{usdc(r.monthlyCost)}</td></tr>
        <tr className="total"><th scope="row">You keep</th><td className={r.setupProfit < 0 ? 'neg' : 'pos'}>{usd(r.setupProfit)} <small>{pct(r.setupMargin)} margin</small></td><td className={r.monthlyProfit < 0 ? 'neg' : 'pos'}>{usdc(r.monthlyProfit)} <small>{pct(r.monthlyMargin)} margin</small></td></tr>
      </tbody>
    </table>
    {editable && (estimate.setupPrice === undefined || estimate.monthlyPrice === undefined) && <p className="hint">Starting prices aim for a {50}% setup and {60}% monthly gross margin. Type your own price to replace them.</p>}
    {warnings.map(w => <p key={w} className="warning" role="alert"><AlertTriangle size={15}/>{w}</p>)}

    <div className="usage">
      <div>
        <strong>How much will {clientName} use it?</strong>
        <small>{num(r.volume)} {t.usage.unit} a month · {num(r.requests)} platform requests</small>
      </div>
      {editable && <div className="usage-controls">
        <div className="segmented" role="radiogroup" aria-label="Usage level">
          {([['low', 0.5, 'Low'], ['expected', 1, 'Expected'], ['high', 2, 'High']] as const).map(([key, f, label]) =>
            <button key={key} type="button" role="radio" aria-checked={level === key} onClick={() => set({ volume: Math.round(t.usage.volume * f) })}>{label}</button>)}
        </div>
        <NumberInput label={'Monthly ' + t.usage.unit} value={estimate.volume} onChange={n => set({ volume: Math.round(n) })} suffix={t.usage.unit}/>
      </div>}
    </div>

    <BuilderChoice t={t} caps={caps} estimate={estimate} change={change} recommended={recommended}/>

    <div className="value-line">
      <strong>Why {clientName} would pay: about {usd(r.clientValue)} a month in {t.value.label.toLowerCase()}</strong>
      <small>{t.value.sentence({ ...Object.fromEntries(t.value.inputs.map(i => [i.key, i.value])), ...value })}{r.clientPayback ? ` · the setup fee pays back in about ${Math.max(1, Math.round(r.clientPayback))} month${Math.round(r.clientPayback) === 1 ? '' : 's'}` : r.monthlyPrice >= r.clientValue ? ' · your monthly price is at or above this value' : ''}. These are assumptions to confirm with {clientName}.</small>
      {editable && <Disclosure title="Edit value assumptions">
        <div className="grid-fields">{t.value.inputs.map(i => <label key={i.key} className="mini-field"><span>{i.label}</span>
          <NumberInput value={value[i.key] ?? i.value} prefix={i.unit === '$' ? '$' : undefined} suffix={i.unit === '%' ? '%' : undefined} onChange={n => set({ value: { ...value, [i.key]: n } })}/></label>)}</div>
      </Disclosure>}
    </div>

    <Disclosure title="Usage scenarios" open={full}>
      <table className="scenarios"><thead><tr><th scope="col">Usage</th><th scope="col">{t.usage.unit}</th><th scope="col">Your monthly cost</th><th scope="col">Monthly profit</th><th scope="col">Margin</th></tr></thead>
        <tbody>{scenarioTable(t, caps, estimate).map(s => <tr key={s.id}><th scope="row">{s.label}</th><td>{num(s.result.volume)}</td><td>{usdc(s.result.monthlyCost)}</td><td className={s.result.monthlyProfit < 0 ? 'neg' : ''}>{usdc(s.result.monthlyProfit)}</td><td>{pct(s.result.monthlyMargin)}</td></tr>)}</tbody></table>
      <p className="hint">Scenarios keep your monthly price fixed and change usage only.</p>
    </Disclosure>

    <Disclosure title="How this is calculated" open={false}>
      <div className="breakdown">
        <section>
          <h4>One-time cost · {usd(r.oneTimeCost)}</h4>
          <dl>
            <div><dt>Your team’s time</dt><dd>{Math.round(r.agencyHours)} h × {usd(estimate.rate)}/h = {usd(r.labour)}</dd></div>
            {r.assistanceFee > 0 && <div><dt>{assistance[estimate.builder].name}</dt><dd>{usd(r.assistanceFee)} <small>illustrative</small></dd></div>}
            {r.extras > 0 && <div><dt>Other one-time costs</dt><dd>{usd(r.extras)}</dd></div>}
            <div><dt>Build effort</dt><dd>{r.hours} h for {enabledCapabilities(t, caps).length} capabilities{estimate.builder === 'implementation' ? `, ${estimate.implShare}% delivered by Implementation Assistance` : ''}</dd></div>
          </dl>
        </section>
        <section>
          <h4>Monthly cost · {usdc(r.monthlyCost)}</h4>
          <dl>
            <div><dt>Hosting · {published.plans[estimate.plan].label} plan</dt><dd>{usdc(r.hosting.cost)} <small>published rate</small></dd></div>
            <div><dt>AI model · {published.models[estimate.model].label}</dt><dd>{usdc(r.model)} <small>published token rates × your token assumptions</small></dd></div>
            <div><dt>Your maintenance time</dt><dd>{estimate.maintenanceHours} h × {usd(estimate.rate)}/h = {usd(r.maintenance)}</dd></div>
            {r.monthlyExtras > 0 && <div><dt>Other monthly fees</dt><dd>{usdc(r.monthlyExtras)}</dd></div>}
          </dl>
        </section>
        <p className="hint">Gross profit is price minus cost. Margin is gross profit divided by price, not a markup on cost. Hosting and model rates are the platform’s published rates, checked {published.checked}; everything else is your assumption.</p>
        {editable && <div className="grid-fields">
          <label className="mini-field"><span>Your delivery cost per hour</span><NumberInput prefix="$" value={estimate.rate} onChange={n => set({ rate: n })}/></label>
          <label className="mini-field"><span>Maintenance hours a month</span><NumberInput value={estimate.maintenanceHours} onChange={n => set({ maintenanceHours: n })} suffix="h"/></label>
          <label className="mini-field"><span>Hosting plan</span><select value={estimate.plan} onChange={e => set({ plan: e.target.value as Plan })}>{(Object.keys(published.plans) as Plan[]).map(p => <option key={p} value={p}>{published.plans[p].label} · {usd(published.plans[p].base)}/month · {num(published.plans[p].included)} requests</option>)}</select></label>
          <label className="mini-field"><span>AI model</span><select value={estimate.model} onChange={e => set({ model: e.target.value as ModelId })}>{(Object.keys(published.models) as ModelId[]).map(m => <option key={m} value={m}>{published.models[m].label} · ${published.models[m].input}/${published.models[m].output} per 1M tokens</option>)}</select></label>
          <label className="mini-field"><span>Input tokens per {t.usage.unit.replace(/s$/, '').split(' ').at(-1)}</span><NumberInput value={estimate.inputTokens} onChange={n => set({ inputTokens: Math.round(n) })}/></label>
          <label className="mini-field"><span>Output tokens per {t.usage.unit.replace(/s$/, '').split(' ').at(-1)}</span><NumberInput value={estimate.outputTokens} onChange={n => set({ outputTokens: Math.round(n) })}/></label>
          <label className="mini-field"><span>Other one-time costs</span><NumberInput prefix="$" value={estimate.oneTimeExtras} onChange={n => set({ oneTimeExtras: n })}/></label>
          <label className="mini-field"><span>Other monthly fees</span><NumberInput prefix="$" value={estimate.monthlyExtras} onChange={n => set({ monthlyExtras: n })}/></label>
          {estimate.builder === 'consultation' && <><label className="mini-field"><span>Consultation hours</span><NumberInput value={estimate.consultHours} onChange={n => set({ consultHours: n })} suffix="h"/></label><label className="mini-field"><span>Consultation rate (illustrative)</span><NumberInput prefix="$" value={estimate.consultRate} onChange={n => set({ consultRate: n })}/></label></>}
          {estimate.builder === 'implementation' && <><label className="mini-field"><span>Share of build delivered</span><NumberInput value={estimate.implShare} max={100} onChange={n => set({ implShare: n })} suffix="%"/></label><label className="mini-field"><span>Implementation rate (illustrative)</span><NumberInput prefix="$" value={estimate.implRate} onChange={n => set({ implRate: n })}/></label></>}
          {(estimate.setupPrice !== undefined || estimate.monthlyPrice !== undefined) && <button type="button" className="btn-ghost sm" onClick={() => set({ setupPrice: undefined, monthlyPrice: undefined })}>Use starting prices again</button>}
        </div>}
      </div>
    </Disclosure>
  </div>;
}
