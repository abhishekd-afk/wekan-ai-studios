import type { AgencyPreferences, Commercial } from './model.js';

export const defaultPreferences: AgencyPreferences = {
  service: 'Web and marketing', capability: 'hands-on', rate: 62.5, margin: 40,
};

export function economics(values: Commercial) {
  const cost = values.rate === undefined ? values.cost : values.effort * values.rate + (values.directExpenses ?? 0);
  const gross = values.price - cost;
  const hours = values.interactions * values.minutes * values.coverage / 6000;
  const presales = (values.presalesHours ?? 0) * (values.rate ?? 0) + (values.presalesExpenses ?? 0);
  const target = values.target ?? 40;
  const maintenanceFee = values.maintenanceFee ?? 0;
  const platform = (values.hosting ?? 0) + (values.credits ?? 0) * (values.creditCost ?? 0) / 1000;
  const running = values.monthly + maintenanceFee + platform;
  const productBenefit = values.interactions * (values.conversionLift ?? 0) / 100 * (values.unitContribution ?? 0);
  const benefit = values.benefitBasis?.trim() ? (values.monetaryBenefit ?? productBenefit) : 0;
  const net = benefit - running;
  const margin = values.price > 0 ? gross / values.price * 100 : null;
  return {
    cost, gross, margin: margin !== null && Number.isFinite(margin) ? margin : null, hours, presales, contribution: gross - presales,
    targetPrice: target >= 0 && target < 100 ? Math.ceil(cost / (1 - target / 100) * 100 - 1e-8) / 100 : null,
    maintenanceFee, maintenanceContribution: maintenanceFee - (values.maintenanceCost ?? 0),
    expectedPursuit:values.winRate===undefined||values.winRate<0||values.winRate>100?null:gross*values.winRate/100-presales,
    platform, running, benefit, productBenefit, payback: net > 0 ? values.price / net : null,
  };
}

export function phasedScenario(values: Commercial, scope: string, hours: number, price: number) {
  const effort = hours;
  const cost = values.rate === undefined && values.effort > 0 ? values.cost * effort / values.effort : values.cost;
  return { scope: scope.trim(), commercial: { ...values, effort, cost, price } };
}
