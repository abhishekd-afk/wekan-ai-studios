import type { Solution } from './catalogue';
import { DemoField } from './DemoField';
import { defaults, suggestedAssistance, costs, type Config, type Estimate } from './model';

export const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
export const percent = (n: number | null) => n === null ? '—' : new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(n) + '%';

export function Economics({ t, c, estimate, change, simple = false }: { t: Solution; c: Config; estimate: Estimate; change?: (e: Estimate) => void; simple?: boolean }) {
  const result = costs(t, c, estimate);
  function input(key: keyof Estimate, label: string) {
    const value = key === 'assistanceCost' ? suggestedAssistance[c.assistance] : defaults(t)[key];
    return <DemoField label={label} fill={() => change?.({ ...estimate, [key]: value })}><input type="number" min="0" max="10000000000" step="any" inputMode="decimal" value={estimate[key]} onChange={event => {
      const number = Number(event.target.value);
      if (Number.isFinite(number)) change?.({ ...estimate, [key]: Math.min(1e10, Math.max(0, number)) });
    }}/></DemoField>;
  }
  return <div className="estimate-wrap">
    <p className="muted">Illustrative estimates in USD. Replace assumptions with your own rates and expected usage.</p>
    {change && <div className="fields">
      {input('fee', 'Client setup fee ($)')}{!simple && <>{input('monthlyFee', 'Client monthly fee ($)')}{input('volume', 'Monthly requests')}</>}
    </div>}
    <div className="money-grid" aria-live="polite">
      <section><h3>One-time</h3><dl><div><dt>Implementation cost</dt><dd>{usd(result.cost)}</dd></div><div><dt>Agency revenue</dt><dd>{usd(estimate.fee)}</dd></div><div><dt>Gross profit</dt><dd>{usd(result.profit)} <small>{percent(result.margin)}</small></dd></div></dl></section>
      <section><h3>Monthly</h3><dl><div><dt>Operating cost</dt><dd>{usd(result.monthly)}</dd></div><div><dt>Agency revenue</dt><dd>{usd(estimate.monthlyFee)}</dd></div><div><dt>Gross profit</dt><dd>{usd(result.monthlyProfit)} <small>{percent(result.monthlyMargin)}</small></dd></div></dl></section>
    </div>
    <details><summary>Cost breakdown and usage scenarios</summary>
      <p>{result.hours} implementation hours at {usd(estimate.rate)}/hr · {usd(estimate.integration)} integration costs · {usd(result.assistance)} assistance.</p>
      <p>{usd(result.hosting)} hosting · {usd(result.model)} model usage · {usd(estimate.support)} internal maintenance per month.</p>
      <ul>{[['Low', 0.5], ['Expected', 1], ['High', 2]].map(([label, multiplier]) => {
        const usage = Math.round(estimate.volume * Number(multiplier));
        return <li key={label}>{label} · {usage.toLocaleString()} requests · {usd(costs(t, c, estimate, usage).monthly)}/month</li>;
      })}</ul>
      {change && <div className="fields">
        {simple && <>{input('monthlyFee', 'Client monthly fee ($)')}{input('volume', 'Monthly requests')}</>}
        {input('rate', 'Delivery cost per hour ($)')}{input('integration', 'Integration and customization ($)')}{input('hosting', 'Allocated monthly hosting ($)')}{input('modelRate', 'Model cost per 1,000 requests ($)')}{input('support', 'Monthly internal maintenance ($)')}
        {c.assistance !== 'none' && input('assistanceCost', 'Assistance estimate ($)')}
      </div>}
    </details>
  </div>;
}
