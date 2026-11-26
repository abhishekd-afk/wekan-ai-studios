import { useEffect } from 'react';
import { ArrowRight, Check, ClipboardList, Compass, Plus } from 'lucide-react';
import { useStore } from '../../lib/store';
import { go, href, useRoute } from '../../lib/router';
import { STAGES, journeyLink, progressOf, resumePoint, stageDef, stageState, stageSteps, startOpportunity, stateLabel, stepDone, isProjectStage } from '../../lib/journey';
import { openIssues } from '../../lib/model';
import { templateById } from '../../lib/templates';
import { Button, Menu } from '../../ui';
import type { Proposal, StageId } from '../../lib/types';
import { NotFound } from '../NotFound';
import { DiscoveryStep } from './Discovery';
import { SolutionStep } from './Solution';
import { ScopeStep } from './Scope';
import { AgreementStep } from './Agreement';
import { DeliveryStep } from './Delivery';

const valid = (x: string): x is StageId => STAGES.some(s => s.id === x);

/** clients/:cid/o/:pid[/:stage[/:step]] — resumes where the user left off when no step is given. */
export function JourneyPage({ clientId, pid, stage, step }: { clientId: string; pid: string; stage?: string; step?: string }) {
  const s = useStore(); const p = s.proposals.find(x => x.id === pid && x.clientId === clientId && x.orgId === s.session.orgId);
  const target = p && (!stage || !valid(stage) || !step) ? (stage && valid(stage) ? { stage, step: firstStep(s, p, stage) } : resumePoint(s, p)) : null;
  useEffect(() => { if (p && target) go(journeyLink(p, target.stage, target.step)); }, [p, target?.stage, target?.step]);
  if (!p) return <NotFound what="opportunity" back={`clients/${clientId}`} />;
  if (target || !valid(stage!)) return null;
  const st = stage as StageId;
  if (st === 'discovery') return <DiscoveryStep p={p} step={step!} key={step} />;
  if (st === 'solution') return <SolutionStep p={p} step={step!} key={step} />;
  if (st === 'scope') return <ScopeStep p={p} step={step!} key={step} />;
  if (st === 'agreement') return <AgreementStep p={p} step={step!} key={step} />;
  return <DeliveryStep p={p} stage={st as 'build' | 'launch' | 'maintain'} step={step!} key={st + step} />;
}
function firstStep(s: ReturnType<typeof useStore>, p: Proposal, stage: StageId) {
  const r = resumePoint(s, p); if (r.stage === stage) return r.step;
  const st = stageState(s, p, stage); if (st === 'done' && !isProjectStage(stage)) return 'review';
  const steps = stageSteps(p, stage); return (steps.find(x => !stepDone(p, stage, x.id)) ?? steps[0]).id;
}

/** Sidebar journey map: every stage visible, only the active stage expanded. */
export function JourneyMap() {
  const route = useRoute(); const s = useStore(); const [head, a, b, c, d, e] = route.parts;
  const proj = head === 'projects' && a ? s.projects.find(x => x.id === a) : undefined;
  const clientId = head === 'clients' ? a : proj?.clientId; if (!clientId) return null;
  const client = s.clients.find(x => x.id === clientId && x.orgId === s.session.orgId); if (!client) return null;
  const opps = s.proposals.filter(x => x.clientId === clientId).sort((x, y) => y.updated.localeCompare(x.updated));
  const pid = b === 'o' ? c : proj?.proposalId;
  const p = opps.find(x => x.id === pid) ?? (!pid ? opps.filter(x => x.status !== 'declined').map(x => ({ x, r: rank(stageState(s, x, resumePoint(s, x).stage)) })).sort((m, n) => n.r - m.r)[0]?.x : undefined);
  const activeStage = (d && valid(d) ? d : p ? resumePoint(s, p).stage : undefined) as StageId | undefined;
  return <nav className="jmap" aria-label={`${client.name} journey`}>
    <a className="jmap-client" href={href(`clients/${client.id}`)}><span className="org-logo" style={{ width: 26, height: 26, fontSize: 12 }}>{client.name[0]}</span>{client.name}</a>
    {opps.length > 0 && <div className="jmap-opp">{opps.length > 1 || !p ? <select aria-label="Opportunity" value={p?.id ?? ''} onChange={ev => ev.target.value && go(journeyLink(opps.find(x => x.id === ev.target.value)!))}>
      {!p && <option value="">Choose an opportunity…</option>}{opps.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select> : <span>{p.title}</span>}</div>}
    {p ? STAGES.map(st => {
      const state = stageState(s, p, st.id); const on = st.id === activeStage;
      return <div key={st.id} className={`jstage ${on ? 'on' : ''}`}>
        <a href={href(journeyLink(p, st.id))} aria-current={on ? 'true' : undefined} title={stateLabel[state]}>
          <span className={`jdot ${state}`}>{state === 'done' || state === 'skipped' ? <Check size={13} strokeWidth={3} /> : st.n}</span>{st.title}
          {state !== 'upcoming' && state !== 'done' && state !== 'current' && <span className={`jstate ${state}`}>{stateLabel[state]}</span>}</a>
        {on && <ol className="jsteps">{stageSteps(p, st.id).map(x => <li key={x.id}><a href={href(journeyLink(p, st.id, x.id))} aria-current={e === x.id ? 'step' : undefined}>
          <span className={`tick ${stepDone(p, st.id, x.id) ? 'done' : ''}`}>{stepDone(p, st.id, x.id) && <Check size={9} strokeWidth={4} />}</span>{x.title}</a></li>)}</ol>}
      </div>;
    }) : <p className="subtle" style={{ fontSize: 12.5, padding: '0 10px' }}>Start an opportunity to see the 7-stage journey.</p>}
  </nav>;
}

/** Client home: who they are and where each opportunity stands. One primary action. */
export function ClientHub({ id }: { id: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === id)!;
  const opps = s.proposals.filter(p => p.clientId === id).sort((a, b) => b.updated.localeCompare(a.updated));
  const live = opps.filter(p => s.projects.find(j => j.proposalId === p.id)?.stage === 'live');
  const active = opps.filter(p => p.status !== 'declined');
  const focus = active.map(p => ({ p, r: resumePoint(s, p), st: stageState(s, p, resumePoint(s, p).stage) })).sort((x, y) => rank(y.st) - rank(x.st))[0];
  const start = () => { const pid = startOpportunity(id); go(`clients/${id}/o/${pid}/discovery/business`); };
  const contact = s.contacts.find(x => x.clientId === id && x.primary);
  return <div className="stack-lg" style={{ maxWidth: 860 }}>
    {c.status === 'archived' ? <div className="hero-card"><strong>This client is archived</strong><span className="muted">Their history is kept. Restore them from the ⋯ menu to start new work.</span></div>
      : focus ? <div className="nextup"><small>{stateLabel[focus.st]} · Stage {stageDef(focus.r.stage).n} of 7</small>
        <h2 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.03em' }}>{nextLine(focus.p, focus.r.stage, focus.st, s.projects.find(j => j.proposalId === focus.p.id))}</h2>
        <span style={{ opacity: .9 }}>{focus.p.title}</span>
        <div><Button variant="primary" size="lg" onClick={() => go(journeyLink(focus.p, focus.r.stage, focus.r.step))}>Continue <ArrowRight size={16} /></Button></div></div>
      : <div className="nextup"><small>No opportunity yet</small><h2 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.03em' }}>What could you sell {c.name}?</h2>
        <span style={{ opacity: .9 }}>We’ll prepare the research from their website, your notes and documents. You review everything.</span>
        <div className="row wrap"><Button variant="primary" size="lg" icon={<Compass size={16} />} onClick={start}>Start discovery</Button>
          <Button variant="ghost" style={{ color: '#fff' }} icon={<ClipboardList size={16} />} onClick={() => go(`clients/${id}/requirement`)}>I already know what they need</Button></div></div>}

    {opps.length > 0 && <section className="stack-sm"><div className="row-between"><h2 className="section-title" style={{ margin: 0 }}>Opportunities</h2>
      {c.status === 'active' && focus && <NewOpp clientId={id} />}</div>
      {opps.map(p => { const r = resumePoint(s, p); const st = stageState(s, p, r.stage); const t = templateById(p.templateId); return <a key={p.id} className="opp-card" href={href(journeyLink(p, r.stage, r.step))}>
        <div className="row-between"><strong style={{ fontSize: 16 }}>{p.title}</strong><span className={st === 'attention' ? 'assume' : st === 'done' ? 'fact' : 'prepared'}>{p.status === 'declined' ? 'Declined' : live.includes(p) && st !== 'attention' ? 'Live' : `${stageDef(r.stage).title} · ${stateLabel[st]}`}</span></div>
        <div className="journey-bar" aria-label={`${progressOf(s, p)} of 7 stages complete`}>{STAGES.map(x => <i key={x.id} className={stageState(s, p, x.id)} />)}</div>
        <small className="subtle">{t ? t.name : 'Custom or not chosen yet'}{p.expandsProjectId ? ' · expands a live solution' : ''}</small>
      </a>; })}</section>}

    <section className="grid-2">
      <div className="hero-card"><span className="eyebrow">About</span><p>{c.description || 'No notes yet.'}</p><small className="subtle">{[c.industry, c.size && `${c.size} people`].filter(Boolean).join(' · ')}</small></div>
      <div className="hero-card"><span className="eyebrow">Main contact</span>{contact ? <><strong>{contact.name}</strong><small className="subtle">{contact.title} · {contact.email}</small></> : <span className="muted">No contacts yet.</span>}<a className="text-link" href={href(`clients/${id}/contacts`)}>Manage contacts</a></div>
    </section>
  </div>;
}
/** A second way in: discovery, a known requirement, or a template. */
function NewOpp({ clientId }: { clientId: string }) {
  return <Menu trigger={open => <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={open}>New opportunity</Button>} items={[
    { label: 'Start discovery', hint: 'We prepare findings for you to review', icon: <Compass size={15} />, onSelect: () => { const pid = startOpportunity(clientId); go(`clients/${clientId}/o/${pid}/discovery/business`); } },
    { label: 'I already know what they need', hint: 'Start from their requirement', icon: <ClipboardList size={15} />, onSelect: () => go(`clients/${clientId}/requirement`) },
    { label: 'Start from a template', icon: <Plus size={15} />, onSelect: () => { sessionStorage.setItem('template-for-client', clientId); go('templates'); } },
  ]} />;
}
const rank = (st: string) => ({ attention: 5, current: 4, waiting: 3, upcoming: 1 } as Record<string, number>)[st] ?? 0;
function nextLine(p: Proposal, stage: StageId, st: string, j?: { stage: string; issues: { resolved?: string }[] }) {
  if (stage === 'maintain' && j && openIssues(j as never).length) return 'The live solution needs attention';
  if (st === 'waiting') return stage === 'agreement' && p.status === 'agreement' ? 'Waiting for their signature' : 'Waiting for the client’s response';
  if (st === 'attention') return 'Something changed — review and confirm';
  return ({ discovery: 'Finish discovery', solution: 'Prepare the solution', scope: 'Define the technical scope', agreement: 'Win the client’s approval', build: 'Build the solution', launch: 'Test and go live', maintain: 'Keep it healthy and grow' } as Record<StageId, string>)[stage];
}
