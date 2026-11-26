import type { Pricing, Proposal, ValueModel } from './types';

/** Implementation cost = labour + direct delivery costs. Gross profit = price − cost. Margin = profit / price. */
export function economics(p: Pricing) {
  const labour = p.hours * p.hourlyCost;
  const cost = labour + p.directCosts;
  const profit = p.price - cost;
  const margin = p.price > 0 ? (profit / p.price) * 100 : null;
  const presales = p.presalesHours * p.hourlyCost;
  const contribution = profit - presales;
  const targetPrice = p.targetMargin >= 0 && p.targetMargin < 100 ? Math.ceil(cost / (1 - p.targetMargin / 100)) : null;
  const maintenanceCost = p.maintenanceHours * p.hourlyCost;
  const maintenanceProfit = p.maintenanceFee - maintenanceCost;
  const clientMonthly = p.maintenanceFee + p.monthlyRunning;
  const expectedContribution = p.winRate === undefined || p.winRate < 0 || p.winRate > 100 ? null : profit * p.winRate / 100 - presales;
  return { expectedContribution, labour, cost, profit, margin, presales, contribution, targetPrice, breakEven: Math.ceil(cost), maintenanceCost, maintenanceProfit, clientMonthly };
}

export const pricingErrors = (p: Pricing) => {
  const e: string[] = [];
  const num = (v: number) => Number.isFinite(v) && v >= 0;
  if (!num(p.hours)) e.push('Hours must be zero or more.');
  if (!num(p.hourlyCost)) e.push('Hourly cost must be zero or more.');
  if (!num(p.directCosts)) e.push('Direct costs must be zero or more.');
  if (!num(p.price) || p.price === 0) e.push('Enter a selling price above zero.');
  if (!(p.targetMargin >= 0 && p.targetMargin < 100)) e.push('Target margin must be between 0 and 99%.');
  return e;
};

/** Hours actually in scope (disabled optional features excluded). */
export const scopedHours = (proposal: Proposal) =>
  proposal.features.filter(f => !proposal.disabled.includes(f.id)).reduce((s, f) => s + f.hours, 0);

type Field = { key: string; label: string; unit?: string; money?: boolean };
type Model = { label: string; fields: Field[]; compute: (v: Record<string, number>) => { monthly: number; sentence: string } };

/** Solution-specific client value. Each model is transparent and every input is an editable, unconfirmed assumption. */
export const valueModels: Record<ValueModel, Model> = {
  support: {
    label: 'Support capacity',
    fields: [{ key: 'volume', label: 'Support questions per month' }, { key: 'share', label: 'Share answered without staff', unit: '%' }, { key: 'minutes', label: 'Minutes per question today' }, { key: 'rate', label: "Client's staff cost per hour", money: true }],
    compute: v => { const hrs = v.volume * v.share / 100 * v.minutes / 60; return { monthly: hrs * v.rate, sentence: `${Math.round(hrs)} staff hours a month freed from repeat questions` }; },
  },
  leads: {
    label: 'Qualified leads',
    fields: [{ key: 'volume', label: 'Enquiries per month' }, { key: 'lift', label: 'Extra enquiries qualified', unit: '%' }, { key: 'close', label: 'Close rate of qualified leads', unit: '%' }, { key: 'value', label: 'Gross profit per new customer', money: true }],
    compute: v => { const deals = v.volume * v.lift / 100 * v.close / 100; return { monthly: deals * v.value, sentence: `${Math.round(deals * 10) / 10} extra customers a month` }; },
  },
  conversion: {
    label: 'Conversion',
    fields: [{ key: 'volume', label: 'Shoppers helped per month' }, { key: 'lift', label: 'Conversion improvement', unit: 'pts %' }, { key: 'value', label: 'Gross profit per order', money: true }],
    compute: v => { const orders = v.volume * v.lift / 100; return { monthly: orders * v.value, sentence: `${Math.round(orders)} additional orders a month` }; },
  },
  processing: {
    label: 'Processing effort',
    fields: [{ key: 'volume', label: 'Items processed per month' }, { key: 'minutes', label: 'Minutes saved per item' }, { key: 'rate', label: "Client's staff cost per hour", money: true }],
    compute: v => { const hrs = v.volume * v.minutes / 60; return { monthly: hrs * v.rate, sentence: `${Math.round(hrs)} hours of manual processing removed each month` }; },
  },
  time: {
    label: 'Staff time',
    fields: [{ key: 'volume', label: 'Staff using it' }, { key: 'minutes', label: 'Minutes saved per person per week' }, { key: 'rate', label: "Client's staff cost per hour", money: true }],
    compute: v => { const hrs = v.volume * v.minutes / 60 * 4.33; return { monthly: hrs * v.rate, sentence: `${Math.round(hrs)} staff hours a month` }; },
  },
  access: {
    label: 'New channel',
    fields: [{ key: 'volume', label: 'Customers using AI assistants monthly' }, { key: 'value', label: 'Value per active customer', money: true }],
    compute: v => ({ monthly: v.volume * v.value, sentence: `${v.volume} customers reaching the product from AI assistants` }),
  },
};

export function clientValue(model: ValueModel, v: Record<string, number>) {
  const m = valueModels[model];
  const complete = m.fields.every(f => Number.isFinite(v[f.key]) && v[f.key] > 0);
  if (!complete) return null;
  return m.compute(v);
}
