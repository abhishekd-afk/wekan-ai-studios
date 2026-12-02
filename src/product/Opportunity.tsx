import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, ChevronDown, Database, Eye, MessageCircleQuestion, Play, Sparkles, ThumbsDown, ThumbsUp, Undo2, User } from 'lucide-react';
import { buildHours, categoryLabel, defaultValue, enabledCapabilities, requiredIntegrations, templateById, templates, type Category, type Template } from './catalogue';
import { advise, applyChanges, impactOf, promptsFor, type AdvisorReply, type Impact, type Proposal } from './advisor';
import { Demo } from './Demo';
import { SolutionViews, type View } from './Diagram';
import { isObserved, kindOf, rank, sourceLabel, type Evidence, type Match } from './discovery';
import { clientFacts, demoClientFor, type Client, type Progress, type Section } from './model';
import { economics, usd, type Estimate } from './pricing';
import { environments, layersFor, stackFor, storyFor } from './story';
import { FillDemo, reduceMotion } from './ui';

export function surfaceNoun(t: Template) {
  return ({ leads: 'booking assistant', shopify: 'shopping app', knowledge: 'internal assistant', reactivation: 'follow-up engine', onboarding: 'onboarding assistant', briefing: 'briefing assistant', requests: 'request desk' } as Record<string, string>)[t.id] ?? 'assistant';
}

export function TemplatePicker({ onPick, current, label = 'Use this solution' }: { onPick: (t: Template) => void; current?: string; label?: string }) {
  const [chosen, setChosen] = useState(current ?? '');
  return <div className="picker">
    <div role="radiogroup" aria-label="Solutions">{templates.map(t => <label key={t.id} className={'option' + (chosen === t.id ? ' selected' : '')}>
      <input type="radio" name="template" checked={chosen === t.id} onChange={() => setChosen(t.id)}/>
      <span className="swatch" style={{ background: t.hue }} aria-hidden="true"/>
      <span className="option-text"><strong>{t.name}</strong><small>{t.tagline}</small></span></label>)}</div>
    <button className="btn-primary" disabled={!chosen} onClick={() => { const t = templateById(chosen); if (t) onPick(t); }}>{label} <ArrowRight size={16}/></button>
  </div>;
}

export type Filter = 'recommended' | 'all' | Category;
const filters: Filter[] = ['recommended', 'all', 'cx', 'revenue', 'automation', 'productivity'];
const filterLabel = (f: Filter) => f === 'recommended' ? 'Recommended' : f === 'all' ? 'All 7' : categoryLabel[f];

/** All seven templates ranked for a client; only those with enough evidence count as recommended. */
export function rankedFor(c: Client) {
  const all = rank(clientFacts(c));
  return { all, recommended: all.filter(m => m.score >= 3 || (m.score >= 2 && m.reasons.length > 0)) };
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function OpportunityList({ client, selected, onSelect, filter, onFilter }: { client: Client; selected: string; onSelect: (id: string) => void; filter: Filter; onFilter: (f: Filter) => void }) {
  const { all, recommended } = useMemo(() => rankedFor(client), [client]);
  const rec = new Set(recommended.map(m => m.template.id));
  const list = filter === 'recommended' ? recommended : filter === 'all' ? all : all.filter(m => m.template.categories.includes(filter));
  return <div className="opp-list">
    <div className="filters" role="tablist" aria-label="Filter opportunities">
      {filters.map(f => <button key={f} type="button" role="tab" aria-selected={filter === f} className="filter" onClick={() => onFilter(f)}>{filterLabel(f)}{f === 'recommended' && <span className="count">{recommended.length}</span>}</button>)}
    </div>
    {list.length === 0 && <p className="muted empty-filter">Nothing here fits {client.name} from what we found. <button className="btn-link" onClick={() => onFilter('all')}>Show all 7</button></p>}
    <div className="opp-cards">{list.map((m, i) => {
      const fit = rec.has(m.template.id);
      const lead = i === 0 && fit;
      const story = storyFor(m.template);
      const why = fit && m.reasons[0] ? m.reasons[0] : undefined;
      return <button key={m.template.id} type="button" className={'opp-card' + (lead ? ' lead' : '') + (selected === m.template.id ? ' selected' : '') + (fit ? '' : ' weak')} style={{ ['--hue' as string]: m.template.hue, animationDelay: reduceMotion() ? '0s' : i * 0.05 + 's' }} aria-pressed={selected === m.template.id} onClick={() => onSelect(m.template.id)}>
        {lead && <span className="opp-lead">Strongest match for {client.name}</span>}
        <strong className="opp-problem">{story.headline}</strong>
        <span className="opp-solution">{m.template.name}{lead && <> · {lowerFirst(story.solution)}</>}</span>
        <small className="opp-why">{why ? <>Why: {lowerFirst(why.label)}{isObserved(why) ? ' (on their website)' : ' (from you)'}</> : 'No evidence from their website or your answers yet'}</small>
        {selected === m.template.id && <span className="opp-viewing"><Eye size={13}/> Viewing</span>}
      </button>;
    })}</div>
  </div>;
}

const sections: { id: Section; label: string; next: string }[] = [
  { id: 'problem', label: 'The problem', next: 'See how it works' },
  { id: 'how', label: 'How it works', next: 'The details' },
  { id: 'understand', label: 'The details', next: 'Explore changes' },
  { id: 'ask', label: 'Explore changes', next: 'See it in action' },
  { id: 'try', label: 'See it in action', next: '' },
];

const doneMessage: Record<Section, string> = {
  problem: 'Problem confirmed',
  how: 'How it works, explored',
  understand: 'Details reviewed',
  ask: 'Question answered',
  try: 'Demo experienced',
};

export type DetailProps = {
  client: Client; t: Template; caps: string[]; onCaps: (ids: string[]) => void; estimate: Estimate;
  progress: Progress; onProgress: (p: Progress) => void; cta?: ReactNode; onAlternative?: (id: string) => void; onEconomics?: () => void; hero?: boolean;
};

export function OpportunityDetail({ client, t, caps, onCaps, estimate, progress, onProgress, cta, onAlternative, onEconomics, hero = true }: DetailProps) {
  const { all, recommended } = useMemo(() => rankedFor(client), [client]);
  const match = all.find(m => m.template.id === t.id);
  const fits = recommended.some(m => m.template.id === t.id);
  const [view, setView] = useState<View>('business');
  const [play, setPlay] = useState(0);
  const [canvas, setCanvas] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number>();
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const refs = useRef<Record<string, HTMLElement | null>>({});

  const update = (fn: (p: Progress) => Progress) => { const next = fn(progressRef.current); progressRef.current = next; onProgress(next); };
  const markDone = (s: Section) => {
    if (progressRef.current.done.includes(s)) return;
    update(p => ({ ...p, done: [...p.done, s], viewed: p.viewed.includes(s) ? p.viewed : [...p.viewed, s] }));
    setToast(doneMessage[s]);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2400);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        const s = (e.target as HTMLElement).dataset.section as Section;
        if (e.isIntersecting && s && !progressRef.current.viewed.includes(s)) update(p => ({ ...p, viewed: [...p.viewed, s] }));
      }
    }, { threshold: 0.35 });
    for (const el of Object.values(refs.current)) if (el) io.observe(el);
    return () => io.disconnect();
  }, [t.id]);
  const go = (s: Section) => refs.current[s]?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
  const toggleCap = (id: string, on: boolean) => onCaps(on ? [...new Set([...caps, id])] : caps.filter(x => x !== id));
  const interact = () => {
    const n = (progressRef.current.interactions ?? 0) + 1;
    update(p => ({ ...p, interactions: n }));
    if (n >= 2) markDone('try');
  };
  const doneCount = progress.done.length;
  const values = { ...defaultValue(t), ...estimate.value };
  const worth = economics(t, caps, estimate).clientValue;
  const noun = surfaceNoun(t);
  const story = storyFor(t);
  const demoClient = demoClientFor(client);
  const ctx = { t, client: demoClient, caps, assistantName: client.name + ' assistant', approval: true };
  const Next = ({ from }: { from: Section }) => {
    const i = sections.findIndex(s => s.id === from);
    const n = sections[i + 1];
    return n ? <button type="button" className={'next-btn' + (progress.done.includes(from) ? ' primary' : '')} onClick={() => go(n.id)}>{sections[i].next} <ArrowDown size={16}/></button> : null;
  };
  const Head = ({ s, title }: { s: Section; title: ReactNode }) => {
    const n = sections.findIndex(x => x.id === s) + 1;
    return <header className="sec-head">
      <span className={'sec-num' + (progress.done.includes(s) ? ' done' : '')}>{progress.done.includes(s) ? <Check size={14}/> : n}</span>
      <div><small className="sec-label">{sections[n - 1].label}</small><h2>{title}</h2></div>
    </header>;
  };
  const register = (s: Section) => (el: HTMLElement | null) => { refs.current[s] = el; };

  return <div className="opp-detail" style={{ ['--hue' as string]: t.hue }}>
    {hero && <div className="opp-hero">
      <p className="eyebrow">{t.name}</p>
      <h1>{client.name}’s {noun}</h1>
    </div>}
    <nav className="sec-nav" aria-label="Opportunity sections">
      <ol>{sections.map((s, i) => {
        const done = progress.done.includes(s.id), seen = progress.viewed.includes(s.id);
        return <li key={s.id}><button type="button" className={(done ? 'done' : seen ? 'seen' : '')} onClick={() => go(s.id)} aria-label={s.label + (done ? ', completed' : seen ? ', viewed' : '')}>
          <span className="dot" aria-hidden="true">{done ? <Check size={11}/> : i + 1}</span>{s.label}</button></li>;
      })}</ol>
      <span className="sec-meter" aria-label={doneCount + ' of 5 sections completed'}><i style={{ width: doneCount * 20 + '%' }}/></span>
      {toast && <span className="sec-toast" role="status"><Check size={13}/>{toast}</span>}
    </nav>

    <section className="sec sec-problem" id="sec-problem" data-section="problem" ref={register('problem')}>
      <Head s="problem" title={story.headline}/>
      <ProblemSection client={client} t={t} match={match} fits={fits} sentence={t.value.sentence(values)} worth={worth}/>
      <div className="confirm-row">
        <span>Does this sound like {client.name}?</span>
        <button type="button" className={'choice' + (progress.done.includes('problem') ? ' on' : '')} onClick={() => markDone('problem')}><ThumbsUp size={16}/> Yes, sounds right</button>
        <button type="button" className="choice" onClick={() => { markDone('problem'); onAlternative && window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); }}><ThumbsDown size={16}/> Not quite, show others</button>
      </div>
      <Next from="problem"/>
    </section>

    <section className="sec sec-how" id="sec-how" data-section="how" ref={register('how')}>
      <Head s="how" title="How it works"/>
      <SolutionViews t={t} caps={caps} ctx={ctx} view={view} onView={setView} onInteract={() => markDone('how')}/>
      <Next from="how"/>
    </section>

    <section className="sec sec-understand" id="sec-understand" data-section="understand" ref={register('understand')}>
      <Head s="understand" title="What you’d want to know"/>
      <Understand client={client} t={t} caps={caps} toggleCap={toggleCap} match={match} opened={progress.opened ?? []}
        onOpen={id => { const opened = [...new Set([...(progressRef.current.opened ?? []), id])]; update(p => ({ ...p, opened })); if (opened.length >= 2) markDone('understand'); }}/>
      <Next from="understand"/>
    </section>

    <section className="sec sec-ask" id="sec-ask" data-section="ask" ref={register('ask')}>
      <Head s="ask" title="What if…?"/>
      <Ask client={client} t={t} caps={caps} onCaps={onCaps} estimate={estimate} alternatives={recommended.filter(m => m.template.id !== t.id)} value={t.value.sentence(values)} onAsked={() => markDone('ask')} onAlternative={onAlternative} onEconomics={onEconomics}/>
      <Next from="ask"/>
    </section>

    <section className="sec sec-try" id="sec-try" data-section="try" ref={register('try')}>
      <Head s="try" title={<>Meet {client.name}’s {noun}</>}/>
      <div className="showdown-top">
        <Walkthrough t={t} clientName={client.name} noun={noun} onPlay={() => setPlay(p => p + 1)}/>
        <div className="showdown-config">
          <small>This version includes</small>
          <ul className="pill-list">{enabledCapabilities(t, caps).map(c => <li key={c.id}>{c.name}</li>)}</ul>
          <p className="muted">{story.focus}</p>
          <button type="button" role="switch" aria-checked={canvas} className={'cap-switch' + (canvas ? ' on' : '')} onClick={() => setCanvas(!canvas)}><span className="knob" aria-hidden="true"/>Show what happens behind the scenes</button>
        </div>
      </div>
      <Demo key={t.id} t={t} client={demoClient} caps={caps} assistantName={client.name + ' assistant'} approval site={client.site} share=""
        canvas={canvas} view={view} onView={setView} memoryKey={(client.id || client.website) + ':' + t.id} play={play} onInteract={interact} onTourDone={() => markDone('try')}/>
    </section>

    {cta && <div className="opp-cta">{cta}</div>}
  </div>;
}

function ProblemSection({ client, t, match, fits, sentence, worth }: { client: Client; t: Template; match?: Match; fits: boolean; sentence: string; worth: number }) {
  const reasons = match?.reasons ?? [];
  const observed = reasons.filter(isObserved);
  const told = reasons.filter(e => !isObserved(e));
  const site = client.site;
  const story = storyFor(t);
  return <div className="problem">
    <p className="problem-consequence">{story.consequence} <span className="tag-hyp">Our hypothesis</span></p>
    <div className="problem-evidence">
      <div>
        <h3><Eye size={15}/> Observed</h3>
        {observed.length ? <EvidenceList client={client} items={observed}/> : <p className="muted">{site?.status === 'read' || site?.status === 'fictional' ? 'Nothing on their homepage points to this directly.' : 'We couldn’t read their website, so nothing here is observed.'}</p>}
      </div>
      <div>
        <h3><User size={15}/> Confirmed by you</h3>
        {told.length ? <EvidenceList client={client} items={told}/> : <p className="muted">Nothing yet. Confirm it with {client.name} before you pitch.</p>}
      </div>
    </div>
    {!fits && <p className="caution">We haven’t found strong evidence that {client.name} needs this. Confirm the need with them first.</p>}
    {story.validation && <p className="caution">{story.validation}</p>}
    <p className="problem-value"><Sparkles size={15}/><span>If it holds: <strong>{sentence}</strong>, roughly {usd(worth)} a month to {client.name}. An estimate from assumptions you can change.</span></p>
  </div>;
}

function EvidenceList({ client, items }: { client: Client; items: Evidence[] }) {
  return <ul className="evidence">{items.map((e, i) => <li key={i}><strong>{e.label}</strong>{(e.source === 'site' || e.source === 'note' || e.source === 'file') && e.quote && <q>{e.quote.replace(/^“|”$/g, '')}</q>}<small>{sourceLabel(e, client.site)}</small></li>)}</ul>;
}

function Walkthrough({ t, clientName, noun, onPlay }: { t: Template; clientName: string; noun: string; onPlay: () => void }) {
  const first = storyFor(t).journey[0];
  return <button type="button" className="walkthrough" onClick={onPlay} style={{ ['--hue' as string]: t.hue }} aria-label={'Play the guided walkthrough of ' + clientName + '’s ' + noun}>
    <span className="thumb" aria-hidden="true">
      <span className="thumb-title">{clientName}</span>
      {first.ui.kind === 'say' && <span className="thumb-bubble">{first.ui.text}</span>}
      <span className="play"><Play size={22} fill="currentColor"/></span>
    </span>
    <span className="wt-text"><strong>Play the walkthrough</strong><small>Plays step by step in the demo below. No recorded video yet.</small></span>
  </button>;
}

type QA = { id: string; q: string; a: ReactNode };

function Understand({ client, t, caps, toggleCap, match, opened, onOpen }: { client: Client; t: Template; caps: string[]; toggleCap: (id: string, on: boolean) => void; match?: Match; opened: string[]; onOpen: (id: string) => void }) {
  const enabled = enabledCapabilities(t, caps);
  const needed = new Set(requiredIntegrations(t, caps).map(i => i.id));
  const hours = buildHours(t, caps);
  const level = hours <= 26 ? 1 : hours <= 40 ? 2 : 3;
  const story = storyFor(t);
  const kind = kindOf(clientFacts(client));
  const items: QA[] = [
    { id: 'does', q: 'What exactly does it do?', a: <><p>{story.solution}</p><ul className="pill-list">{enabled.map(c => <li key={c.id}>{c.name}</li>)}</ul></> },
    { id: 'why', q: `Why is it relevant to ${client.name}?`, a: match?.reasons.length ? <ul className="plain">{match.reasons.slice(0, 3).map((r, i) => <li key={i}>{r.label} <small className="muted">({isObserved(r) ? 'observed' : 'from you'})</small></li>)}</ul> : <p className="muted">We don’t have evidence for this yet. Ask {client.name} first.</p> },
    { id: 'needs', q: `What does ${client.name} need?`, a: <ul className="plain">{t.prerequisites.map(x => <li key={x}>{x}</li>)}</ul> },
    { id: 'systems', q: 'Which systems can it connect to?', a: <><ul className="sys-grid">{t.integrations.map(i => <li key={i.id} className={needed.has(i.id) ? 'on' : 'off'}><Database size={15}/><div><strong>{i.name}</strong><small>{i.examples}</small><small className="scope">{needed.has(i.id) ? 'Access: ' + i.scope : 'Not needed by this configuration'}</small></div></li>)}</ul>
      <details className="more"><summary>How it connects</summary><p>The assistant reaches these systems through an MCP (Model Context Protocol) server. It can only call the tools listed there, with the inputs and permissions defined for each. The server is hosted on NitroStack.</p></details></> },
    { id: 'custom', q: 'What can be customized?', a: <><ul className="cap-toggles">{t.capabilities.filter(c => !c.core).map(c => { const on = enabled.some(e => e.id === c.id); return <li key={c.id}><button type="button" role="switch" aria-checked={on} className={'cap-switch' + (on ? ' on' : '')} onClick={() => toggleCap(c.id, !on)}><span className="knob" aria-hidden="true"/>{c.name}</button><small>{c.detail}</small></li>; })}</ul><p className="muted">Name, tone and approved answers are set during the build.</p></> },
    { id: 'limits', q: 'What are its limitations?', a: <ul className="plain">{t.limitations.map(x => <li key={x}>{x}</li>)}</ul> },
    { id: 'effort', q: 'How difficult is it to implement?', a: <>
      <div className="difficulty" aria-label={['', 'Light', 'Moderate', 'Substantial'][level] + ' effort'}>{[1, 2, 3].map(n => <i key={n} className={n <= level ? 'on' : ''}/>)}<strong>{['', 'Light', 'Moderate', 'Substantial'][level]}</strong><span>about {hours} hours · {requiredIntegrations(t, caps).length} connections</span></div>
      <ol className="steps-list">{t.build.map(x => <li key={x}>{x}</li>)}</ol>
      <details className="more"><summary>How it’s built</summary>
        <ul className="layers">{layersFor(t, caps, kind, client.name).map(l => <li key={l.name}><strong>{l.name}</strong><span>{l.detail}</span></li>)}</ul>
        <dl className="stack">{stackFor(t, caps).map(s => <div key={s.slot}><dt>{s.slot}</dt><dd>{s.detail}</dd></div>)}</dl>
        <p className="muted">Built in {environments[0]}, checked in {environments[1]}, then shipped to {environments[2]} once critical tests pass. Commercial role: {story.role.toLowerCase()}. {story.roleNote}</p>
      </details></> },
  ];
  return <div className="qa">{items.map(item => <details key={item.id} className="qa-item" onToggle={e => { if ((e.currentTarget as HTMLDetailsElement).open) onOpen(item.id); }}>
    <summary><span>{item.q}</span>{opened.includes(item.id) && <Check size={14} className="seen-tick" aria-label="Opened"/>}<ChevronDown size={18} aria-hidden="true"/></summary>
    <div className="qa-body">{item.a}</div>
  </details>)}</div>;
}

const delta = (a: number, b: number, fmt: (n: number) => string) => a === b ? fmt(a) + ' (no change)' : `${fmt(a)} → ${fmt(b)}`;

function ImpactView({ impact }: { impact: Impact }) {
  const rows: [string, ReactNode][] = [
    ['Functionality', [...impact.added.map(x => '+ ' + x), ...impact.removed.map(x => '− ' + x)].join(' · ') || 'No change'],
    ['Customer journey', impact.journeyChanged.length ? impact.journeyChanged.join(' · ') : 'No change'],
    ['Integrations', [...impact.integrationsAdded.map(x => '+ ' + x), ...impact.integrationsRemoved.map(x => '− ' + x)].join(' · ') || 'No change'],
    ['Technical', `${delta(impact.tools[0], impact.tools[1], n => n + ' tools')}, ${delta(impact.calls[0], impact.calls[1], n => n + ' calls per request')}`],
    ['Implementation', delta(impact.hours[0], impact.hours[1], n => n + ' hours')],
    ['Economics', <>Setup {delta(impact.setup[0], impact.setup[1], usd)} · monthly {delta(impact.monthly[0], impact.monthly[1], usd)} · your monthly cost {delta(impact.monthlyCost[0], impact.monthlyCost[1], usd)}</>],
  ];
  return <dl className="impact">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

type Applied = { label: string; before: string[] };

function ProposalCard({ t, caps, estimate, proposal, onApply }: { t: Template; caps: string[]; estimate: Estimate; proposal: Proposal; onApply: (p: Proposal, before: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const current = enabledCapabilities(t, caps).map(c => c.id);
  const next = applyChanges(t, caps, proposal.changes);
  const same = next.length === current.length && next.every(id => current.includes(id));
  return <div className={'proposal' + (open ? ' open' : '')}>
    <div className="proposal-head">
      <span><small>Suggested change</small><strong>{proposal.label}</strong></span>
      {same ? <span className="muted sm"><Check size={13}/> Already in this configuration</span>
        : <button type="button" className="btn-ghost sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide preview' : 'Preview impact'}</button>}
    </div>
    {open && !same && <>
      <ImpactView impact={impactOf(t, current, next, estimate)}/>
      <div className="proposal-actions"><button type="button" className="btn-primary sm" onClick={() => { onApply(proposal, current); setOpen(false); }}>Apply change</button><button type="button" className="btn-link sm" onClick={() => setOpen(false)}>Not now</button></div>
    </>}
  </div>;
}

function Ask({ client, t, caps, onCaps, estimate, alternatives, value, onAsked, onAlternative, onEconomics }: { client: Client; t: Template; caps: string[]; onCaps: (ids: string[]) => void; estimate: Estimate; alternatives: Match[]; value: string; onAsked: () => void; onAlternative?: (id: string) => void; onEconomics?: () => void }) {
  const [log, setLog] = useState<{ q: string; r: AdvisorReply }[]>([]);
  const [applied, setApplied] = useState<Applied[]>([]);
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const prompts = promptsFor(t, caps);
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); }, [log.length]);
  function ask(q: string) {
    const question = q.trim();
    if (!question) return;
    setLog(l => [...l, { q: question, r: advise({ t, caps, clientName: client.name, alternatives, value }, question) }]);
    setText('');
    onAsked();
  }
  const apply = (p: Proposal, before: string[]) => { onCaps(applyChanges(t, caps, p.changes)); setApplied(a => [...a, { label: p.label, before }]); };
  const undo = () => { const last = applied.at(-1); if (!last) return; onCaps(last.before); setApplied(a => a.slice(0, -1)); };
  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); };
  return <div className="ask">
    {applied.length > 0 && <div className="applied" role="status">
      <Check size={15}/><span><strong>Applied:</strong> {applied.map(a => a.label).join(' · ')}. The views, demo and economics now use this.</span>
      <button type="button" className="btn-ghost sm" onClick={undo}><Undo2 size={14}/> Undo</button>
    </div>}
    <div className="ask-log" aria-live="polite">
      {!log.length && <p className="ask-empty"><MessageCircleQuestion size={18}/>Ask what would change for {client.name}. Nothing changes until you apply it.</p>}
      {log.map((x, i) => <div key={i} className="ask-turn">
        <p className="ask-q">{x.q}</p>
        <div className="ask-a"><p>{x.r.text}</p>
          {x.r.points && <ul className="plain">{x.r.points.map(p => <li key={p}>{p}</li>)}</ul>}
          {x.r.proposals?.map(p => <ProposalCard key={p.label} t={t} caps={caps} estimate={estimate} proposal={p} onApply={apply}/>)}
          {x.r.link === 'alternative' && x.r.alternative && onAlternative && <button type="button" className="btn-link" onClick={() => onAlternative(x.r.alternative!)}>Look at {templateById(x.r.alternative)?.name} <ArrowRight size={14}/></button>}
          {x.r.link === 'economics' && onEconomics && <button type="button" className="btn-link" onClick={onEconomics}>Open the economics <ArrowRight size={14}/></button>}
        </div>
      </div>)}
      <div ref={end}/>
    </div>
    <div className="chip-row suggestions">{prompts.map(q => <button key={q} type="button" className="chip" onClick={() => ask(q)}>{q}</button>)}</div>
    <form className="ask-box" onSubmit={submit}>
      <input value={text} onChange={e => setText(e.target.value)} placeholder="Ask a question or suggest a change" aria-label="Ask about this solution" maxLength={300}/>
      <FillDemo className="inline" label="Fill" count={prompts.length} onFill={i => setText(prompts[i])}/>
      <button className="send" aria-label="Ask" disabled={!text.trim()}><ArrowUp size={16}/></button>
    </form>
    <p className="fine">Scripted helper: it answers from this template’s specification and what we found. It isn’t a live AI model.</p>
  </div>;
}

/** List and detail together, used in onboarding and the workspace. */
export function Opportunities({ client, templateId, onTemplate, capsFor, onCaps, estimateFor, progressFor, onProgress, cta, onEconomics, heading }: {
  client: Client; templateId: string; onTemplate: (id: string) => void; capsFor: (t: Template) => string[]; onCaps: (t: Template, ids: string[]) => void;
  estimateFor: (t: Template) => Estimate; progressFor: (t: Template) => Progress; onProgress: (t: Template, p: Progress) => void; cta?: (t: Template) => ReactNode; onEconomics?: () => void; heading?: ReactNode;
}) {
  const { recommended } = useMemo(() => rankedFor(client), [client]);
  const [filter, setFilter] = useState<Filter>(recommended.length ? 'recommended' : 'all');
  const t = templateById(templateId);
  const top = useRef<HTMLDivElement>(null);
  const select = (id: string) => { onTemplate(id); requestAnimationFrame(() => top.current?.nextElementSibling?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })); };
  return <div className="opportunities">
    <div className="opp-top" ref={top}>
      {heading ?? <h1 className="opp-title">{recommended.length ? <>We found <em>{recommended.length} {recommended.length === 1 ? 'opportunity' : 'opportunities'}</em> for {client.name}</> : <>No clear opportunity for {client.name} yet</>}</h1>}
      {!recommended.length && <p className="lede">Nothing we found points clearly to one of the seven solutions. That’s worth knowing before you pitch anything.</p>}
      <OpportunityList client={client} selected={templateId} onSelect={select} filter={filter} onFilter={setFilter}/>
    </div>
    {t && <OpportunityDetail key={t.id} client={client} t={t} caps={capsFor(t)} onCaps={ids => onCaps(t, ids)} estimate={estimateFor(t)} progress={progressFor(t)} onProgress={p => onProgress(t, p)}
      cta={cta?.(t)} onEconomics={onEconomics} onAlternative={id => { onTemplate(id); window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); }}/>}
  </div>;
}

export const emptyProgress = (): Progress => ({ viewed: [], done: [] });
