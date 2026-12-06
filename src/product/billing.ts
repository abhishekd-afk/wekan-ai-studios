import { templateById } from './catalogue';
import { liveRelease, verified, type Expense, type Workspace } from './model';
import { economics } from './pricing';

/** Every solution's economics. Actual means a verified live Production release; everything else is projected. */
export function portfolio(state: Workspace) {
  const rows = state.work.flatMap(w => {
    const t = templateById(w.templateId);
    if (!t) return [];
    const release = liveRelease(w);
    const live = verified(release) ? release : undefined;
    const r = economics(t, (live?.config ?? w.config).capabilities, live ? { ...w.estimate, model: live.model } : w.estimate);
    return [{ w, t, live, r }];
  });
  const live = rows.filter(x => x.live);
  const pipeline = rows.filter(x => !x.live);
  const sum = (xs: typeof rows, f: (x: typeof rows[number]) => number) => xs.reduce((s, x) => s + f(x), 0);
  return {
    rows, live, pipeline,
    mrr: sum(live, x => x.r.monthlyPrice), cost: sum(live, x => x.r.monthlyCost), profit: sum(live, x => x.r.monthlyProfit),
    pipelineYear: sum(pipeline, x => x.r.yearOne), pipelineSetup: sum(pipeline, x => x.r.setupPrice), pipelineMonthly: sum(pipeline, x => x.r.monthlyPrice),
  };
}

type Row = ReturnType<typeof portfolio>['rows'][number];

function ledger(rows: Row[], expenses: Expense[]) {
  const sum = (f: (x: Row) => number) => rows.reduce((s, x) => s + f(x), 0);
  const manualOnce = expenses.filter(e => e.kind === 'one-time').reduce((s, e) => s + e.amount, 0);
  const manualMonthly = expenses.filter(e => e.kind === 'monthly').reduce((s, e) => s + e.amount, 0);
  const setupRevenue = sum(x => x.r.setupPrice), monthlyRevenue = sum(x => x.r.monthlyPrice);
  const hostingAi = sum(x => x.r.hosting.cost + x.r.model), maintenance = sum(x => x.r.maintenance + x.r.monthlyExtras);
  const delivery = sum(x => x.r.labour + x.r.extras), assistanceCost = sum(x => x.r.assistanceFee);
  const oneTimeCost = delivery + assistanceCost + manualOnce, monthlyCost = hostingAi + maintenance + manualMonthly;
  const margin = (profit: number, revenue: number) => revenue > 0 ? profit / revenue * 100 : null;
  return {
    rows, expenses, setupRevenue, monthlyRevenue, hostingAi, maintenance, delivery, assistanceCost, manualOnce, manualMonthly, oneTimeCost, monthlyCost,
    setupProfit: setupRevenue - oneTimeCost, monthlyProfit: monthlyRevenue - monthlyCost,
    setupMargin: margin(setupRevenue - oneTimeCost, setupRevenue), monthlyMargin: margin(monthlyRevenue - monthlyCost, monthlyRevenue),
  };
}

/** Client-level profitability. Only verified live releases count; manual expenses are added on top. */
export function clientLedger(state: Workspace, clientId: string) {
  const p = portfolio(state);
  return ledger(p.live.filter(x => x.w.clientId === clientId), (state.expenses ?? []).filter(e => e.clientId === clientId));
}

/** Project-level actuals and projections, kept apart. */
export function projectLedger(state: Workspace, projectId: string) {
  const p = portfolio(state);
  const project = state.projects?.find(x => x.id === projectId);
  const ids = new Set(project?.componentIds ?? []);
  const expenses = (state.expenses ?? []).filter(e => e.projectId === projectId || (e.workId && ids.has(e.workId)));
  const projected = p.rows.filter(x => ids.has(x.w.id));
  return {
    actual: ledger(p.live.filter(x => ids.has(x.w.id)), expenses),
    projected: { setup: projected.reduce((s, x) => s + x.r.setupPrice, 0), monthly: projected.reduce((s, x) => s + x.r.monthlyPrice, 0), monthlyProfit: projected.reduce((s, x) => s + x.r.monthlyProfit, 0), rows: projected },
  };
}
