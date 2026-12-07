import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Activity, ArrowLeft, ArrowRight, BadgeDollarSign, Check, CircleAlert, Hammer, PanelLeft, RotateCcw, Search, type LucideIcon } from 'lucide-react';
import { framingFor, templateById, type Template } from './catalogue';
import { openQuestions, discoveryQuestions } from './intake';
import {
  baseFacts, components, legacyPhase, reviewOf, reviewPhase, liveRelease, perComponent, phaseLabel, phaseOutcome, phaseSteps, phases, projectNext, recordChange, runningInProduction, stepDone, syncEffort,
  type Client, type Config, type Phase, type ReviewStep, type Project, type Work, type Workspace,
} from './model';
import { Discover } from './Discover';
import { Sell } from './Sell';
import { Deliver } from './Deliver';
import { Live } from './Live';
import { implementationLocked, revisionOpen } from './revision';
import { RevisionTrail } from './RevisionPage';
import { useMedia, useUiPref } from './ui';

export type Edit = (fn: (s: Workspace) => void) => void;
export type Ctx = { state: Workspace; link: (p?: string) => string; edit: Edit; mode: string; query: URLSearchParams };
export type Nav = { c?: string; focus?: string };
export type Change = (fn: (w: Work) => void) => void;
/** Everything a project page needs. `w` is the solution on screen; `works` are all of the project's solutions. */
export type P = {
  state: Workspace; p: Project; client: Client; works: Work[]; w?: Work; t?: Template; phase: Phase; step: string; mode: string; query: URLSearchParams;
  link: (path?: string) => string; href: (phase: Phase, step?: string, nav?: Nav) => string; go: (phase: Phase, step?: string, nav?: Nav) => void;
  edit: Edit; editP: (fn: (p: Project, s: Workspace) => void) => void; editClient: (patch: Partial<Client>) => void; changeWork: (id: string) => Change;
  /** Applies a scope change, records what it replaced and returns the description shown to the person. */
  changeScope: (id: string, describe: (before: Config, after: Work) => string, fn: (w: Work) => void) => string;
};
/** A page that works on one solution. */
export type PW = P & { w: Work; t: Template };

const icon: Record<Phase, LucideIcon> = { discover: Search, sell: BadgeDollarSign, deliver: Hammer, live: Activity };
export const now = () => new Date().toISOString();
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtWhen = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const nameOf = (w: Work) => { const t = templateById(w.templateId)!; return framingFor(t, w.config.capabilities).name; };
/** Steps that need a chosen solution. */
const needsSolution = (ph: Phase, step: string) => ph !== 'discover' || step === 'scope';

export function ProjectPage(props: Ctx & { id: string; phase?: string; step?: string }) {
  const p = props.state.projects?.find(x => x.id === props.id);
  const client = p && props.state.clients.find(c => c.id === p.clientId);
  if (!p || !client) return <section className="page"><h1>Project not found</h1><p className="lede">It may have been removed, or this link belongs to another workspace.</p><a className="btn-primary" href={props.link('projects')}>All projects</a></section>;
  const old = props.phase ? legacyPhase(props.phase, props.step) : undefined;
  if (old) return <Replace to={props.link(`projects/${p.id}/${old.phase}/${old.step}` + (props.query.toString() ? '?' + props.query.toString() : ''))}/>;
  return <ProjectView key={p.id} {...props} p={p} client={client} works={components(props.state, p)}/>;
}

export function Replace({ to }: { to: string }) {
  useEffect(() => { if (location.hash !== to) location.replace(to); }, [to]);
  return null;
}

function ProjectView({ state, link, edit, mode, query, p, client, works, phase, step }: Ctx & { p: Project; client: Client; works: Work[]; phase?: string; step?: string }) {
  const next = projectNext(state, p);
  const review = reviewOf(state, p);
  const lockedImpl = implementationLocked(state, p);
  let asked = (phases as string[]).includes(phase ?? '') ? phase as Phase : p.phase;
  if (asked === 'deliver' && lockedImpl) { asked = 'sell'; step = 'approval'; }
  /** The requested-changes page sits under Client approval and isn't in the stage list. */
  const ids = [...phaseSteps[asked].map(s => s.id), ...(asked === 'sell' && revisionOpen(p) ? ['revision'] : [])];
  const remembered = asked === p.phase && p.step && ids.includes(p.step) ? p.step : undefined;
  let ph = asked;
  let st = step && ids.includes(step) ? step : remembered ?? (next.phase === ph ? next.step : ids[0]);
  if (!works.length && needsSolution(ph, st)) { ph = 'discover'; st = 'solutions'; }
  const comps = works.map(w => ({ templateId: w.templateId, caps: w.config.capabilities, systems: w.config.systems }));
  const answers = { ...client.answers, ...p.answers };
  const questions = discoveryQuestions(baseFacts(client), answers, comps);
  const open = openQuestions(baseFacts(client), answers, comps, p.skipped);
  if (ph === 'discover' && st === 'questions' && !questions.length) st = 'understanding';
  const w = works.find(x => x.id === (query.get('c') ?? p.component)) ?? works[0];
  const t = w && templateById(w.templateId);

  const href = (to: Phase, toStep?: string, nav: Nav = {}) => {
    const q: string[] = [];
    const c = nav.c ?? (works.length > 1 && toStep && perComponent.includes(toStep) ? w?.id : undefined);
    if (c && works.length > 1) q.push('c=' + encodeURIComponent(c));
    if (nav.focus) q.push('focus=' + encodeURIComponent(nav.focus));
    return link(`projects/${p.id}/${to}` + (toStep ? '/' + toStep : '') + (q.length ? '?' + q.join('&') : ''));
  };
  const go = (to: Phase, toStep?: string, nav?: Nav) => { location.hash = href(to, toStep, nav); window.scrollTo({ top: 0 }); };
  const editP = (fn: (x: Project, s: Workspace) => void) => edit(s => { const x = s.projects?.find(y => y.id === p.id); if (x) { fn(x, s); x.updatedAt = now(); } });
  const editClient = (patch: Partial<Client>) => edit(s => { const c = s.clients.find(y => y.id === client.id); if (c) Object.assign(c, patch); });
  const changeWork = (id: string): Change => fn => edit(s => { const x = s.work.find(y => y.id === id); if (x) { fn(x); x.updatedAt = now(); } });
  const changeScope: P['changeScope'] = (id, describe, fn) => {
    let text = '';
    edit(s => {
      const x = s.work.find(y => y.id === id);
      const pr = s.projects?.find(y => y.id === p.id);
      if (!x || !pr) return;
      const before = structuredClone(x.config);
      fn(x);
      syncEffort(x);
      x.updatedAt = now();
      text = describe(before, x);
      recordChange(pr, x, text, before);
    });
    return text;
  };

  useEffect(() => {
    if (p.phase === ph && (p.step ?? '') === st && (!w || p.component === w.id)) return;
    edit(s => { const x = s.projects?.find(y => y.id === p.id); if (x) { x.phase = ph; x.step = st; if (w) x.component = w.id; } });
  }, [ph, st, w?.id]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [ph, st]);
  const drawer = useMedia('(max-width: 1100px)');
  const [stages, setStages] = useUiPref<'shown' | 'hidden'>('stages');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => { setDrawerOpen(false); }, [ph, st, drawer]);
  useEffect(() => {
    if (!drawerOpen) return;
    document.querySelector<HTMLElement>('#project-stages a[aria-current="page"], #project-stages a')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawerOpen(false); toggle.current?.focus(); } };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const ctx: P = { state, p, client, works, w, t, phase: ph, step: st, mode, query, link, href, go, edit, editP, editClient, changeWork, changeScope };
  const keep = new URLSearchParams(query);
  if (!(works.length > 1 && perComponent.includes(st))) keep.delete('c');
  const canonical = link(`projects/${p.id}/${ph}/${st}`) + (keep.toString() ? '?' + keep.toString().replace(/=(&|$)/g, '$1') : '');
  const atNext = next.phase === ph && next.step === st;
  const showSwitch = works.length > 1 && perComponent.includes(st);
  const status = (x: Phase, s: string) => x === 'discover' && s === 'questions' ? questions.length > 0 && !open.length : stepDone(state, p, x, s);
  const stepLabel = st === 'revision' ? 'Requested changes' : phaseSteps[ph].find(s => s.id === st)?.label ?? '';
  const navShown = drawer ? drawerOpen : stages !== 'hidden';
  const toggleNav = () => { if (drawer) setDrawerOpen(o => !o); else setStages(stages === 'hidden' ? 'shown' : 'hidden'); };

  return <div className={'project p27' + (navShown && !drawer ? '' : ' stages-off')} style={t ? { ['--hue' as string]: t.hue } : undefined}>
    {(phase !== ph || step !== st) && <Replace to={canonical}/>}
    <header className="p27-head">
      <button type="button" ref={toggle} className={'stage-toggle' + (navShown ? ' on' : '')} aria-controls="project-stages" aria-expanded={navShown} onClick={toggleNav} title={navShown ? 'Hide project stages' : 'Show project stages'}>
        <PanelLeft size={17} aria-hidden="true"/><span className="sr-only">{navShown ? 'Hide project stages' : 'Show project stages'}</span>
        {!navShown && <span className="stage-now" aria-hidden="true">{phaseLabel[ph]}<small>{stepLabel}</small></span>}
      </button>
      <div className="p27-title">
        <span className="st-fav" aria-hidden="true">{client.name.charAt(0).toUpperCase()}</span>
        <div><p className="p27-crumbs"><a className="back" href={link('projects')}><ArrowLeft size={13} aria-hidden="true"/> Projects</a><span aria-hidden="true">/</span>
          <a className="p27-client" href={link('clients/' + client.id)}>{client.name}{client.origin === 'fictional' || p.origin === 'demo' ? ' · fictional sample' : ''}</a></p>
          <p className="p27-name">{works.length ? p.name : 'New project'}</p></div>
      </div>
      {!atNext && !p.archived && !(next.phase === 'live' && ph === 'live') && <a className="ph-next" href={href(next.phase, next.step)}><small>Next</small><strong>{next.label}</strong><ArrowRight size={15} aria-hidden="true"/></a>}
    </header>
    {p.archived && <p className="notice"><CircleAlert size={15}/> Archived on {fmtDate(p.archived)}. Nothing was deleted. <button type="button" className="btn-link sm" onClick={() => editP(x => { delete x.archived; })}><RotateCcw size={13}/> Restore</button></p>}
    <div className="project-body">
      {drawer && drawerOpen && <button type="button" className="stage-scrim" aria-label="Close project stages" onClick={() => setDrawerOpen(false)}/>}
      <nav id="project-stages" className={'phase-nav p27-nav' + (drawer ? ' drawer' : '')} aria-label="Project stages" hidden={!navShown}><ol>
        {phases.map(x => { const Icon = icon[x]; const active = x === ph; const doneAll = phaseSteps[x].length > 0 && x !== 'live' && phaseSteps[x].every(s => status(x, s.id));
          const target = x === next.phase ? next.step : x === 'live' ? 'overview' : phaseSteps[x].find(s => !status(x, s.id))?.id ?? phaseSteps[x][0].id;
          const waiting = x === 'deliver' && lockedImpl;
          const locked = (!works.length && x !== 'discover') || waiting;
          return <li key={x} className={(active ? 'active' : '') + (doneAll ? ' done' : '') + (locked ? ' locked' : '')}>
            {locked ? <span className="pn-stage" aria-disabled="true" title={waiting ? 'Waiting for approval of the revised proposal' : phaseOutcome[x] + ' · Choose a solution first'}><Icon size={16} aria-hidden="true"/><span>{phaseLabel[x]}</span></span>
              : <a href={href(x, target)} aria-current={active ? 'step' : undefined} title={phaseOutcome[x]}><Icon size={16} aria-hidden="true"/><span>{phaseLabel[x]}</span>{doneAll && !active && <Check size={14} className="pn-done" aria-label="Done"/>}</a>}
            {active && <><ul>{phaseSteps[x].map(s => {
              const done = status(x, s.id) && s.id !== st;
              const skip = x === 'discover' && s.id === 'questions' && !questions.length;
              const blocked = !works.length && needsSolution(x, s.id);
              return <li key={s.id} className={(done ? 'done' : '') + (x === 'live' && ['analytics', 'monitoring', 'usage'].includes(s.id) ? ' group-end' : '')}>
                {skip ? <span className="pn-skip" title="Nothing needed clarifying">{s.label}<small>Not needed</small></span>
                  : blocked ? <span className="pn-skip">{s.label}</span>
                  : <a href={href(x, s.id)} aria-current={s.id === st || (st === 'revision' && s.id === 'approval') ? 'page' : undefined}>{s.label}{done && <Check size={12} aria-label="Done"/>}</a>}
              </li>; })}</ul></>}
          </li>; })}
      </ol></nav>
      <div className="phase-main">
        {w?.updating && ph !== 'live' && <p className="notice draft-note"><CircleAlert size={15}/> You’re preparing a new version. Live v{w.updating.from} keeps serving {client.name} until the new one is deployed and verified.</p>}
        {review?.next && (ph === 'discover' || ph === 'sell') && st !== 'revision' && <RevisionTrail steps={review.steps} kinds={review.kinds} version={review.version} at={review.steps.some(y => y.id === st) ? st as ReviewStep : undefined} href={s => href(reviewPhase(s), s)}/>}
        {showSwitch && <div className="comp-switch" role="tablist" aria-label="Solution">
          {works.map(x => { const xt = templateById(x.templateId)!; return <a key={x.id} role="tab" aria-selected={x.id === w?.id} href={href(ph, st, { c: x.id })}><span className="swatch" style={{ background: xt.hue }} aria-hidden="true"/>{nameOf(x)}{runningInProduction(x) && <small>live</small>}</a>; })}
        </div>}
        {ph === 'discover' ? <Discover key={st + (st === 'scope' ? w?.id : '')} {...ctx} questions={questions}/>
          : ph === 'sell' ? <Sell key={st} {...ctx}/>
          : w && t ? (ph === 'deliver' ? <Deliver key={st + w.id} {...ctx} w={w} t={t}/> : <Live key={st + w.id} {...ctx} w={w} t={t} live={Boolean(liveRelease(w))}/>) : null}
      </div>
    </div>
  </div>;
}

/** Every project page opens with an outcome headline in the onboarding's voice, and at most one line beneath it. */
export function Headline({ title, lede, children }: { title: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return <header className="p27-hl"><div><h1>{title}</h1>{lede && <p className="lede">{lede}</p>}</div>{children}</header>;
}
