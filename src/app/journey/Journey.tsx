import { useEffect, useState } from 'react';
import { ArrowRight, Check, ClipboardList, Compass, ListChecks, Plus, X } from 'lucide-react';
import { useStore } from '../../lib/store';
import { go, href, useRoute } from '../../lib/router';
import { STAGES, dependencies, journeyLink, progressOf, resumePoint, stageDef, stageState, stageSteps, startOpportunity, stateLabel, stepDone, isProjectStage } from '../../lib/journey';
import { openIssues } from '../../lib/model';
import { ago, day, usd } from '../../lib/format';
import { templateById } from '../../lib/templates';
import { Button } from '../../ui';
import type { Proposal, StageId } from '../../lib/types';
import { NotFound } from '../NotFound';
import { DiscoveryStep } from './Discovery';
import { ProposalStep } from './Proposal';
import { AgreementStep } from './Agreement';
import { DeliveryStep } from './Delivery';

const valid = (x?: string): x is StageId => STAGES.some(s => s.id === x);

/** clients/:cid/o/:pid[/:stage[/:step[/:sub]]] — resumes where the user left off when no step is given. */
export function JourneyPage({ clientId, pid, stage, step, sub }: { clientId: string; pid: string; stage?: string; step?: string; sub?: string }) {
  const s = useStore(); const p = s.proposals.find(x => x.id === pid && x.clientId === clientId && x.orgId === s.session.orgId);
  const target = p && (!valid(stage) || !step) ? (valid(stage) ? { stage, step: firstStep(s, p, stage) } : resumePoint(s, p)) : null;
  useEffect(() => { if (p && target) go(journeyLink(p, target.stage, target.step) + (target.stage === 'discovery' && target.step === 'questions' ? '/1' : '')); }, [p, target?.stage, target?.step]);
  if (!p) return <NotFound what="opportunity" back={`clients/${clientId}`} />;
  if (target || !valid(stage)) return null;
  if (stage === 'discovery') return <DiscoveryStep p={p} step={step!} sub={sub} key={step + (sub ?? '')} />;
  if (stage === 'proposal') return <ProposalStep p={p} step={step!} key={step} />;
  if (stage === 'agreement') return <AgreementStep p={p} step={step!} key={step} />;
  return <DeliveryStep p={p} stage={stage as 'build' | 'launch' | 'maintain'} step={step!} key={stage + step} />;
}
function firstStep(s: ReturnType<typeof useStore>, p: Proposal, stage: StageId) {
  const r = resumePoint(s, p); if (r.stage === stage) return r.step;
  if (stageState(s, p, stage) === 'done' && !isProjectStage(stage)) return stageSteps(p, stage).at(-1)!.id;
  const steps = stageSteps(p, stage); return (steps.find(x => !stepDone(p, stage, x.id)) ?? steps[0]).id;
}

/** Right-hand context panel: current activity, what's done, what's left, and who we're waiting on. */
export function ContextPanel() {
  const route = useRoute(); const s = useStore(); const [open, setOpen] = useState(false);
  const [, cid, o, pid, st, stp] = route.parts;
  const p = o === 'o' ? s.proposals.find(x => x.id === pid && x.clientId === cid) : undefined;
  if (!p) return null;
  const c = s.clients.find(x => x.id === p.clientId)!; const opps = s.proposals.filter(x => x.clientId === c.id).sort((a, b) => b.updated.localeCompare(a.updated));
  const active = (valid(st) ? st : resumePoint(s, p).stage) as StageId; const deps = dependencies(s, p); const r = resumePoint(s, p);
  const prereq: Partial<Record<StageId, string>> = { proposal: 'Starts after discovery is confirmed', agreement: 'Starts when the presentation is finalized', build: 'Unlocks when the client’s signed acceptance is recorded', launch: 'Unlocks when the build is complete', maintain: 'Unlocks when the solution is verified live' };
  return <>
    <button className="btn btn-secondary btn-sm cp-toggle" style={{ position: 'fixed', top: 9, right: 90, zIndex: 25 }} onClick={() => setOpen(true)}><ListChecks size={14} />Progress</button>
    <aside className={`context-panel ${open ? 'open' : ''}`} aria-label="Progress for this opportunity">
      <div className="row-between"><a className="cp-client" href={href(`clients/${c.id}`)}><span className="org-logo" style={{ width: 24, height: 24, fontSize: 11 }}>{c.name[0]}</span>{c.name}</a>{open && <button className="icon-btn" aria-label="Close progress" onClick={() => setOpen(false)}><X size={16} /></button>}</div>
      <div className="cp-opp">{opps.length > 1 ? <select aria-label="Opportunity" value={p.id} onChange={ev => go(journeyLink(opps.find(x => x.id === ev.target.value)!))}>{opps.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select> : <small className="muted">{p.title}</small>}</div>
      <div className="stack-sm"><span className="cp-label">Progress · {progressOf(s, p)} of {STAGES.length}</span>
        {STAGES.map(sd => { const state = stageState(s, p, sd.id); const on = sd.id === active; return <div key={sd.id} className={`cp-stage ${on ? 'on' : ''}`}>
          <a href={href(journeyLink(p, sd.id))} title={stateLabel[state]}><span className={`jdot ${state}`}>{state === 'done' || state === 'skipped' ? <Check size={11} strokeWidth={3} /> : sd.n}</span>
            <span>{sd.title}{!on && state === 'upcoming' && prereq[sd.id] && <small>{prereq[sd.id]}</small>}</span>
            {!['upcoming', 'current'].includes(state) && <span className={`jstate ${state}`}>{stateLabel[state]}</span>}</a>
          {on && <ol className="jsteps">{stageSteps(p, sd.id).map(x => <li key={x.id}><a href={href(journeyLink(p, sd.id, x.id) + (x.id === 'questions' ? '/1' : ''))} aria-current={stp === x.id ? 'step' : undefined}>
            <span className={`tick ${stepDone(p, sd.id, x.id) ? 'done' : ''}`}>{stepDone(p, sd.id, x.id) && <Check size={9} strokeWidth={4} />}</span>{x.title}</a></li>)}</ol>}
        </div>; })}</div>
      {deps.length > 0 && <div className="stack-sm"><span className="cp-label">Waiting on</span><div className="deps">{deps.map(d => <a key={d.what} className="dep" href={d.to ? href(d.to) : undefined}>
        <span className="row" style={{ gap: 6 }}><span className={`who-tag who-${d.who}`}>{d.who}</span>{d.since && <small className="muted">{ago(d.since)}</small>}</span>
        <strong>{d.what}</strong><span className="who">Unlocks: {d.unlocks}</span></a>)}</div></div>}
      <div className="stack-sm"><span className="cp-label">Next</span><a className="text-link" href={href(journeyLink(p, r.stage, r.step) + (r.step === 'questions' ? '/1' : ''))}>{stageDef(r.stage).title}: {stageSteps(p, r.stage).find(x => x.id === r.step)?.title ?? r.step} <ArrowRight size={13} /></a></div>
    </aside>
  </>;
}

/** Client workspace: the permanent relationship, its opportunities and projects, and the one relevant next action. */
export function ClientHub({ id }: { id: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === id)!;
  const opps = s.proposals.filter(p => p.clientId === id).sort((a, b) => b.updated.localeCompare(a.updated));
  const [choosing, setChoosing] = useState(false);
  const focus = opps.filter(p => p.status !== 'declined').map(p => ({ p, r: resumePoint(s, p), st: stageState(s, p, resumePoint(s, p).stage) })).sort((x, y) => rank(y.st) - rank(x.st))[0];
  const start = () => { const pid = startOpportunity(id); go(`clients/${id}/o/${pid}/discovery/context`); };
  const contact = s.contacts.find(x => x.clientId === id && x.primary) ?? s.contacts.find(x => x.clientId === id);
  const history = s.activities.filter(a => a.clientId === id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const projects = s.projects.filter(j => j.clientId === id);
  const decide = <div className="nextup"><small>New work for {c.name}</small><h2>What would you like to do for this client?</h2>
    <div className="choice-big" role="radiogroup" style={{ maxWidth: 560 }}>
      <button role="radio" aria-checked="false" onClick={start}><Compass size={18} color="var(--accent)" /><span><strong>Find an AI opportunity</strong><br /><small className="muted">We prepare the research; you answer a few questions.</small></span></button>
      <button role="radio" aria-checked="false" onClick={() => go(`clients/${id}/requirement`)}><ClipboardList size={18} color="var(--accent)" /><span><strong>Work on an existing requirement</strong><br /><small className="muted">They already know what they want — skip discovery.</small></span></button>
    </div>{focus && <Button variant="ghost" size="sm" style={{ justifySelf: 'start' }} onClick={() => setChoosing(false)}>Cancel</Button>}</div>;
  return <div className="stack-lg" style={{ maxWidth: 920 }}>
    {c.status === 'archived' ? <div className="hero-card"><strong>This client is archived</strong><span className="muted">Their history is kept. Restore them from the ⋯ menu to start new work.</span></div>
      : choosing || !focus ? decide
      : <div className="nextup"><small>{stageDef(focus.r.stage).title} · {stateLabel[focus.st]}</small>
        <h2>{nextLine(focus.p, focus.r.stage, focus.st, s.projects.find(j => j.proposalId === focus.p.id))}</h2>
        <span className="muted">{focus.p.title}</span>
        <div className="row"><Button variant="primary" onClick={() => go(journeyLink(focus.p, focus.r.stage, focus.r.step) + (focus.r.step === 'questions' ? '/1' : ''))}>{focus.st === 'waiting' ? 'Open' : 'Continue'} <ArrowRight size={15} /></Button>
          <Button variant="ghost" icon={<Plus size={14} />} onClick={() => setChoosing(true)}>New opportunity</Button></div></div>}

    <section className="grid-2" style={{ alignItems: 'start' }}>
      <dl className="summary">
        <div className="summary-row"><dt>Business</dt><dd>{c.description || '—'}</dd><span /></div>
        <div className="summary-row"><dt>Industry</dt><dd>{[c.industry, c.size && `${c.size} people`].filter(Boolean).join(' · ') || '—'}</dd><span /></div>
        <div className="summary-row"><dt>Main contact</dt><dd>{contact ? `${contact.name}${contact.title ? `, ${contact.title}` : ''}` : 'None yet'}</dd><a className="text-link" href={href(`clients/${id}/contacts`)}>Contacts</a></div>
      </dl>
      <div className="stack-sm"><span className="cp-label">Recent history</span>
        <div className="item-list">{history.length ? history.map(a => <div className="item" key={a.id}><div className="item-text"><strong>{a.title}</strong><small>{day(a.date)} · {a.by}</small></div></div>) : <div className="item"><small className="muted">No history yet.</small></div>}</div>
        <a className="text-link" href={href(`clients/${id}/activity`)}>Full timeline</a></div>
    </section>

    {opps.length > 0 && <section className="stack-sm"><span className="cp-label">Opportunities and projects</span>
      {opps.map(p => { const r = resumePoint(s, p); const st = stageState(s, p, r.stage); const pj = projects.find(j => j.proposalId === p.id); const t = templateById(p.templateId); return <a key={p.id} className="opp-card" href={href(journeyLink(p, r.stage, r.step) + (r.step === 'questions' ? '/1' : ''))}>
        <div className="row-between wrap"><strong>{p.title}</strong><span className={st === 'attention' ? 'assume' : st === 'done' || pj?.stage === 'live' ? 'fact' : st === 'waiting' ? 'prepared' : 'tag-plain'}>{p.status === 'declined' ? 'Not proceeding' : pj?.stage === 'live' && st !== 'attention' ? 'Live' : `${stageDef(r.stage).title} · ${stateLabel[st]}`}</span></div>
        <div className="journey-bar" aria-label={`${progressOf(s, p)} of ${STAGES.length} stages complete`}>{STAGES.map(x => <i key={x.id} className={stageState(s, p, x.id)} />)}</div>
        <small className="muted">{t ? t.name : 'Template not chosen yet'} · {usd(p.pricing.price)}{p.expandsProjectId ? ' · expands a live solution' : ''}{pj ? ` · project ${pj.stage === 'live' ? 'live' : 'in delivery'}` : ''}</small>
      </a>; })}</section>}
  </div>;
}
const rank = (st: string) => ({ attention: 5, current: 4, waiting: 3, upcoming: 1 } as Record<string, number>)[st] ?? 0;
function nextLine(p: Proposal, stage: StageId, st: string, j?: { stage: string; issues: { resolved?: string }[] }) {
  if (stage === 'maintain' && j && openIssues(j as never).length) return 'Restore the live solution';
  if (st === 'waiting') return p.status === 'agreement' ? 'Waiting for their signature' : p.status === 'presented' ? 'Waiting for the client’s decision' : 'Waiting on NitroStack';
  if (st === 'attention') return stage === 'agreement' && p.status === 'revising' ? 'Revise the offer after their feedback' : 'Something changed — review and confirm';
  return ({ discovery: 'Finish discovery', proposal: 'Prepare the proposal', agreement: 'Present and agree', build: 'Set up and build', launch: 'Test, deploy and verify', maintain: 'Keep it healthy and grow' } as Record<StageId, string>)[stage];
}
