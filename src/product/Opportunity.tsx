import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Bot, Check, ChevronDown, Database, Eye, LayoutGrid, MessageCircleQuestion, Play, Server, Sparkles, ThumbsDown, ThumbsUp, User } from 'lucide-react';
import { buildHours, categoryLabel, defaultValue, enabledCapabilities, requiredIntegrations, templateById, templates, type Category, type Template } from './catalogue';
import { advise, type AdvisorReply } from './advisor';
import { startersFor } from './conversation';
import { Demo } from './Demo';
import { SolutionDiagram, type View } from './Diagram';
import { isObserved, rank, sourceLabel, type Evidence, type Match } from './discovery';
import { clientFacts, demoClientFor, type Client, type Progress, type Section } from './model';
import { economics, usd, type Estimate } from './pricing';
import { sampleAdvisorQuestions } from './samples';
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

export type Filter = 'recommended' | Category;
const filters: Filter[] = ['recommended', 'cx', 'revenue', 'automation', 'productivity'];
const filterLabel = (f: Filter) => f === 'recommended' ? 'Recommended' : categoryLabel[f];

/** All seven templates ranked for a client; only those with enough evidence count as recommended. */
export function rankedFor(c: Client) {
  const all = rank(clientFacts(c));
  return { all, recommended: all.filter(m => m.score >= 3 || (m.score >= 2 && m.reasons.length > 0)) };
}

function OpportunityList({ client, selected, onSelect, filter, onFilter }: { client: Client; selected: string; onSelect: (id: string) => void; filter: Filter; onFilter: (f: Filter) => void }) {
  const { all, recommended } = useMemo(() => rankedFor(client), [client]);
  const rec = new Set(recommended.map(m => m.template.id));
  const count = (f: Filter) => f === 'recommended' ? recommended.length : recommended.filter(m => m.template.categories.includes(f)).length;
  const shown = filter === 'recommended' ? recommended : all.filter(m => m.template.categories.includes(filter));
  const [browse, setBrowse] = useState(false);
  const list = browse ? all : shown;
  return <div className="opp-list">
    <div className="filters" role="tablist" aria-label="Filter opportunities">
      {filters.map(f => <button key={f} type="button" role="tab" aria-selected={!browse && filter === f} className="filter" onClick={() => { setBrowse(false); onFilter(f); }}>{filterLabel(f)}<span className="count">{count(f)}</span></button>)}
      <button type="button" role="tab" aria-selected={browse} className="filter ghost" onClick={() => setBrowse(!browse)}><LayoutGrid size={14}/> All 7</button>
    </div>
    {list.length === 0 && <p className="muted empty-filter">Nothing in {filterLabel(filter).toLowerCase()} fits {client.name} from what we found. <button className="btn-link" onClick={() => onFilter('recommended')}>Show recommended</button></p>}
    <div className="opp-cards">{list.map((m, i) => {
      const fit = rec.has(m.template.id);
      const best = fit && recommended[0]?.template.id === m.template.id;
      return <button key={m.template.id} type="button" className={'opp-card' + (selected === m.template.id ? ' selected' : '') + (fit ? '' : ' weak')} style={{ ['--hue' as string]: m.template.hue, animationDelay: reduceMotion() ? '0s' : i * 0.05 + 's' }} aria-pressed={selected === m.template.id} onClick={() => onSelect(m.template.id)}>
        <span className="opp-tag">{best ? 'Best fit' : fit ? (m.confidence === 'strong' ? 'Strong fit' : 'Possible fit') : 'Less evidence'}</span>
        <strong>{m.template.name}</strong>
        <small>{fit && m.reasons[0] ? 'Because ' + lowerFirst(m.reasons[0].label) : m.template.tagline}</small>
        {selected === m.template.id && <span className="opp-viewing"><Eye size={13}/> Viewing</span>}
      </button>;
    })}</div>
  </div>;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const sections: { id: Section; label: string; title: string; next: string }[] = [
  { id: 'problem', label: 'The problem', title: 'What problem are we solving?', next: 'See how it works' },
  { id: 'how', label: 'How it works', title: 'How does the solution work?', next: 'Try it yourself' },
  { id: 'try', label: 'Try it', title: 'Experience the solution', next: 'Understand the details' },
  { id: 'understand', label: 'Understand it', title: 'Understand the solution', next: 'Ask anything' },
  { id: 'ask', label: 'Explore further', title: 'Explore further', next: '' },
];

const doneMessage: Record<Section, string> = {
  problem: 'Problem confirmed',
  how: 'You’ve explored how it works',
  try: 'You’ve tried the demo',
  understand: 'You know the details',
  ask: 'Question answered',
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
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number>();
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const refs = useRef<Record<string, HTMLElement | null>>({});

  const update = (fn: (p: Progress) => Progress) => { const next = fn(progressRef.current); progressRef.current = next; onProgress(next); };
  const markDone = (s: Section) => {
    if (progressRef.current.done.includes(s)) return;
    update(p => ({ ...p, done: [...p.done, s], viewed: p.viewed.includes(s) ? p.viewed : [...p.viewed, s] }));
    const n = progressRef.current.done.length;
    setToast(doneMessage[s] + ' · ' + n + ' of 5');
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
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
  const Next = ({ from }: { from: Section }) => {
    const i = sections.findIndex(s => s.id === from);
    const n = sections[i + 1];
    return n ? <button type="button" className={'next-btn' + (progress.done.includes(from) ? ' primary' : '')} onClick={() => go(n.id)}>{sections[i].next} <ArrowDown size={16}/></button> : null;
  };
  const Head = ({ s, n, lead }: { s: Section; n: number; lead: ReactNode }) => <header className="sec-head">
    <span className={'sec-num' + (progress.done.includes(s) ? ' done' : '')}>{progress.done.includes(s) ? <Check size={14}/> : n}</span>
    <div><h2>{sections[n - 1].title}</h2><p>{lead}</p></div>
  </header>;
  const register = (s: Section) => (el: HTMLElement | null) => { refs.current[s] = el; };

  return <div className="opp-detail" style={{ ['--hue' as string]: t.hue }}>
    {hero && <div className="opp-hero">
      <p className="eyebrow">{fits ? (recommended[0]?.template.id === t.id ? 'Best opportunity for ' : 'Opportunity for ') + client.name : 'You chose this for ' + client.name}</p>
      <h1>{client.name}’s {noun}</h1>
      <p className="lede">{t.name}. {t.outcome}</p>
    </div>}
    <nav className="sec-nav" aria-label="Opportunity sections">
      <ol>{sections.map((s, i) => {
        const done = progress.done.includes(s.id), seen = progress.viewed.includes(s.id);
        return <li key={s.id}><button type="button" className={(done ? 'done' : seen ? 'seen' : '')} onClick={() => go(s.id)} aria-label={s.label + (done ? ', completed' : seen ? ', viewed' : '')}>
          <span className="dot" aria-hidden="true">{done ? <Check size={11}/> : i + 1}</span>{s.label}</button></li>;
      })}</ol>
      <span className="sec-meter" aria-label={doneCount + ' of 5 sections completed'}><i style={{ width: doneCount * 20 + '%' }}/></span>
      <span className="sec-count">{doneCount}/5</span>
      {toast && <span className="sec-toast" role="status"><Sparkles size={13}/>{toast}</span>}
    </nav>

    <section className="sec sec-problem" id="sec-problem" data-section="problem" ref={register('problem')}>
      <Head s="problem" n={1} lead={'What we know about ' + client.name + ', and what that suggests.'}/>
      <ProblemSection client={client} t={t} match={match} fits={fits} sentence={t.value.sentence(values)} worth={worth}/>
      <div className="confirm-row">
        <span>Does this sound like {client.name}?</span>
        <button type="button" className={'choice' + (progress.done.includes('problem') ? ' on' : '')} onClick={() => markDone('problem')}><ThumbsUp size={16}/> Yes, sounds right</button>
        <button type="button" className="choice" onClick={() => { markDone('problem'); onAlternative && window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); }}><ThumbsDown size={16}/> Not quite, show others</button>
      </div>
      <Next from="problem"/>
    </section>

    <section className="sec sec-how" id="sec-how" data-section="how" ref={register('how')}>
      <Head s="how" n={2} lead="Who uses it, what it’s allowed to do, and which systems it touches. Click anything to look closer."/>
      <SolutionDiagram t={t} caps={caps} clientName={client.name} view={view} onView={setView} onToggle={toggleCap} onInteract={() => markDone('how')}/>
      <Next from="how"/>
    </section>

    <section className="sec sec-try" id="sec-try" data-section="try" ref={register('try')}>
      <Head s="try" n={3} lead={`This is ${client.name}’s ${noun} working with sample data. Talk to it, and watch each step on the right.`}/>
      <Walkthrough t={t} clientName={client.name} noun={noun} onPlay={() => { setPlay(p => p + 1); }}/>
      <Demo key={t.id} t={t} client={demoClientFor(client)} caps={caps} assistantName={client.name + ' assistant'} approval site={client.site} share=""
        canvas view={view} onView={setView} memoryKey={(client.id || client.website) + ':' + t.id} play={play} onInteract={interact} onTourDone={() => markDone('try')}/>
      <Next from="try"/>
    </section>

    <section className="sec sec-understand" id="sec-understand" data-section="understand" ref={register('understand')}>
      <Head s="understand" n={4} lead="Open what you’d want to know before suggesting it."/>
      <Understand client={client} t={t} caps={caps} toggleCap={toggleCap} match={match} sentence={t.value.sentence(values)} opened={progress.opened ?? []}
        onOpen={id => { const opened = [...new Set([...(progressRef.current.opened ?? []), id])]; update(p => ({ ...p, opened })); if (opened.length >= 2) markDone('understand'); }}/>
      <Next from="understand"/>
    </section>

    <section className="sec sec-ask" id="sec-ask" data-section="ask" ref={register('ask')}>
      <Head s="ask" n={5} lead="Question an assumption, look for alternatives or change the solution."/>
      <Ask client={client} t={t} caps={caps} toggleCap={toggleCap} alternatives={recommended.filter(m => m.template.id !== t.id)} value={t.value.sentence(values)} onAsked={() => markDone('ask')} onAlternative={onAlternative} onEconomics={onEconomics}/>
    </section>

    {cta && <div className="opp-cta">{cta}</div>}
  </div>;
}

function ProblemSection({ client, t, match, fits, sentence, worth }: { client: Client; t: Template; match?: Match; fits: boolean; sentence: string; worth: number }) {
  const reasons = match?.reasons ?? [];
  const observed = reasons.filter(isObserved);
  const told = reasons.filter(e => !isObserved(e));
  const site = client.site;
  return <div className="problem-grid">
    <div className="facts">
      <h3><Eye size={15}/> What we observed</h3>
      {observed.length ? <EvidenceList client={client} items={observed}/> : <p className="muted">{site?.status === 'read' || site?.status === 'fictional' ? 'Nothing on the homepage points to this directly.' : 'We couldn’t read the website, so nothing here is observed.'}</p>}
      {told.length > 0 && <><h3><User size={15}/> What you told us</h3><EvidenceList client={client} items={told}/></>}
      {!fits && <p className="caution">We haven’t found strong evidence that {client.name} needs this. Confirm the need with them first.</p>}
    </div>
    <div className="inferred">
      <h3><Sparkles size={15}/> What we think the opportunity is <small>Inferred</small></h3>
      <p className="problem-line">{t.problem}</p>
      <div className="change"><ArrowRight size={16}/><p>{t.outcome}</p></div>
      <div className="worth"><strong>≈ {usd(worth)}<small>/month</small></strong><span>{sentence}. An estimate from assumptions you can change, not a promise.</span></div>
    </div>
  </div>;
}

function EvidenceList({ client, items }: { client: Client; items: Evidence[] }) {
  return <ul className="evidence">{items.map((e, i) => <li key={i}><strong>{e.label}</strong>{(e.source === 'site' || e.source === 'note' || e.source === 'file') && e.quote && <q>{e.quote.replace(/^“|”$/g, '')}</q>}<small>{sourceLabel(e, client.site)}</small></li>)}</ul>;
}

function Walkthrough({ t, clientName, noun, onPlay }: { t: Template; clientName: string; noun: string; onPlay: () => void }) {
  return <button type="button" className="walkthrough" onClick={onPlay} style={{ ['--hue' as string]: t.hue }} aria-label={'Play the guided walkthrough of ' + clientName + '’s ' + noun}>
    <span className="thumb" aria-hidden="true">
      <span className="thumb-ui"><i/><i/><i/></span>
      <span className="play"><Play size={20} fill="currentColor"/></span>
      <span className="dur">Guided</span>
    </span>
    <span className="wt-text"><strong>Watch it in action</strong><small>A recorded video isn’t available in this prototype. This plays a guided walkthrough in the live demo below.</small></span>
  </button>;
}

type QA = { id: string; q: string; a: ReactNode };

function Understand({ client, t, caps, toggleCap, match, sentence, opened, onOpen }: { client: Client; t: Template; caps: string[]; toggleCap: (id: string, on: boolean) => void; match?: Match; sentence: string; opened: string[]; onOpen: (id: string) => void }) {
  const enabled = enabledCapabilities(t, caps);
  const needed = new Set(requiredIntegrations(t, caps).map(i => i.id));
  const hours = buildHours(t, caps);
  const level = hours <= 26 ? 1 : hours <= 40 ? 2 : 3;
  const starter = startersFor({ t, client: demoClientFor(client), caps, assistantName: client.name + ' assistant', approval: true })[0]?.label;
  const items: QA[] = [
    { id: 'does', q: 'What does this solution do?', a: <><p>{t.outcome}</p><ul className="pill-list">{enabled.map(c => <li key={c.id}>{c.name}</li>)}</ul></> },
    { id: 'why', q: `Why would ${client.name} need it?`, a: <><p>{t.problem}</p>{match?.reasons.length ? <ul className="plain">{match.reasons.slice(0, 3).map((r, i) => <li key={i}>{r.label} <small className="muted">({isObserved(r) ? 'observed' : 'from you'})</small></li>)}</ul> : <p className="muted">We don’t have evidence for this yet. Ask {client.name} first.</p>}</> },
    { id: 'use', q: 'How would people use it?', a: <div className="use-flow"><span className="uf"><User size={15}/>{t.users}</span><ArrowRight size={14}/><span className="uf"><Bot size={15}/>{t.surfaceLabel.split(' · ')[0]}</span>{starter && <><ArrowRight size={14}/><span className="uf quote">“{starter}”</span></>}</div> },
    { id: 'value', q: 'What business value could it generate?', a: <><p>{sentence}.</p><p className="muted">Based on starting assumptions ({t.value.inputs.map(i => i.label.toLowerCase()).join(', ')}). You can change them in the economics step. Not a guaranteed return.</p></> },
    { id: 'systems', q: 'What systems or integrations are required?', a: <ul className="sys-grid">{t.integrations.map(i => <li key={i.id} className={needed.has(i.id) ? 'on' : 'off'}><Database size={15}/><div><strong>{i.name}</strong><small>{i.examples}</small><small className="scope">{needed.has(i.id) ? 'Access: ' + i.scope : 'Not needed by this configuration'}</small></div></li>)}</ul> },
    { id: 'mcp', q: 'What is the role of MCP?', a: <><div className="mcp-mini"><span><Bot size={15}/>AI assistant</span><i/><span className="mid"><Server size={15}/>MCP server<small>lists the allowed tools</small></span><i/><span><Database size={15}/>{client.name}’s systems</span></div><p>The Model Context Protocol is how the assistant reaches systems safely. It can only call the tools listed on the server, with the inputs and permissions defined there. It runs as an MCP server hosted on NitroStack.</p></> },
    { id: 'custom', q: 'What can be customized?', a: <><ul className="cap-toggles">{t.capabilities.filter(c => !c.core).map(c => { const on = enabled.some(e => e.id === c.id); return <li key={c.id}><button type="button" role="switch" aria-checked={on} className={'cap-switch' + (on ? ' on' : '')} onClick={() => toggleCap(c.id, !on)}><span className="knob" aria-hidden="true"/>{c.name}</button><small>{c.detail}</small></li>; })}</ul><p className="muted">The assistant’s name, tone and approved answers are set during the build. Changes here update the diagram, demo and economics.</p></> },
    { id: 'limits', q: 'What are its limitations and prerequisites?', a: <div className="two-col"><div><h4>You’ll need</h4><ul className="plain">{t.prerequisites.map(x => <li key={x}>{x}</li>)}</ul></div><div><h4>Be upfront that</h4><ul className="plain">{t.limitations.map(x => <li key={x}>{x}</li>)}</ul></div></div> },
    { id: 'effort', q: 'How difficult would implementation be?', a: <><div className="difficulty" aria-label={['', 'Light', 'Moderate', 'Substantial'][level] + ' effort'}>{[1, 2, 3].map(n => <i key={n} className={n <= level ? 'on' : ''}/>)}<strong>{['', 'Light', 'Moderate', 'Substantial'][level]}</strong><span>about {hours} hours · {requiredIntegrations(t, caps).length} connections</span></div><ol className="steps-list">{t.build.map(x => <li key={x}>{x}</li>)}</ol><p className="muted">No developers? Implementation Assistance can build most of it.</p></> },
  ];
  return <div className="qa">{items.map(item => <details key={item.id} className="qa-item" onToggle={e => { if ((e.currentTarget as HTMLDetailsElement).open) onOpen(item.id); }}>
    <summary><span>{item.q}</span>{opened.includes(item.id) && <Check size={14} className="seen-tick" aria-label="Opened"/>}<ChevronDown size={18} aria-hidden="true"/></summary>
    <div className="qa-body">{item.a}</div>
  </details>)}</div>;
}

function Ask({ client, t, caps, toggleCap, alternatives, value, onAsked, onAlternative, onEconomics }: { client: Client; t: Template; caps: string[]; toggleCap: (id: string, on: boolean) => void; alternatives: Match[]; value: string; onAsked: () => void; onAlternative?: (id: string) => void; onEconomics?: () => void }) {
  const [log, setLog] = useState<{ q: string; r: AdvisorReply }[]>([]);
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); }, [log.length]);
  function ask(q: string) {
    const question = q.trim();
    if (!question) return;
    setLog(l => [...l, { q: question, r: advise({ t, caps, clientName: client.name, alternatives, value }, question) }]);
    setText('');
    onAsked();
  }
  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); };
  return <div className="ask">
    <div className="ask-log" aria-live="polite">
      {!log.length && <p className="ask-empty"><MessageCircleQuestion size={18}/>Ask about {client.name}’s {surfaceNoun(t)}.</p>}
      {log.map((x, i) => <div key={i} className="ask-turn">
        <p className="ask-q">{x.q}</p>
        <div className="ask-a"><p>{x.r.text}</p>
          {x.r.points && <ul className="plain">{x.r.points.map(p => <li key={p}>{p}</li>)}</ul>}
          {x.r.actions && x.r.actions.length > 0 && <div className="chip-row">{x.r.actions.map(a => { const on = caps.includes(a.capability) || enabledCapabilities(t, caps).some(c => c.id === a.capability); const applied = a.on === on; return <button key={a.capability} type="button" className="chip" disabled={applied} onClick={() => toggleCap(a.capability, a.on)}>{applied ? <><Check size={13}/> Done</> : a.label}</button>; })}</div>}
          {x.r.link === 'alternative' && x.r.alternative && onAlternative && <button type="button" className="btn-link" onClick={() => onAlternative(x.r.alternative!)}>Look at {templateById(x.r.alternative)?.name} <ArrowRight size={14}/></button>}
          {x.r.link === 'economics' && onEconomics && <button type="button" className="btn-link" onClick={onEconomics}>Open the economics <ArrowRight size={14}/></button>}
        </div>
      </div>)}
      <div ref={end}/>
    </div>
    <div className="chip-row suggestions">{sampleAdvisorQuestions.map(q => <button key={q} type="button" className="chip" onClick={() => ask(q)}>{q}</button>)}</div>
    <form className="ask-box" onSubmit={submit}>
      <input value={text} onChange={e => setText(e.target.value)} placeholder="Ask a question or suggest a change" aria-label="Ask about this solution" maxLength={300}/>
      <FillDemo className="inline" label="Fill" count={sampleAdvisorQuestions.length} onFill={i => setText(sampleAdvisorQuestions[i])}/>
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
  const [filter, setFilter] = useState<Filter>('recommended');
  const { recommended } = useMemo(() => rankedFor(client), [client]);
  const t = templateById(templateId);
  const top = useRef<HTMLDivElement>(null);
  const select = (id: string) => { onTemplate(id); requestAnimationFrame(() => top.current?.nextElementSibling?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })); };
  return <div className="opportunities">
    <div className="opp-top" ref={top}>
      {heading ?? <h1 className="opp-title">{recommended.length ? <>We found <em>{recommended.length} {recommended.length === 1 ? 'opportunity' : 'opportunities'}</em> for {client.name}</> : <>No clear opportunity for {client.name} yet</>}</h1>}
      {!recommended.length && <p className="lede">Nothing we found points clearly to one of the seven solutions. That’s worth knowing before you pitch anything. Browse all seven if you already know what they need.</p>}
      <OpportunityList client={client} selected={templateId} onSelect={select} filter={filter} onFilter={setFilter}/>
    </div>
    {t && <OpportunityDetail key={t.id} client={client} t={t} caps={capsFor(t)} onCaps={ids => onCaps(t, ids)} estimate={estimateFor(t)} progress={progressFor(t)} onProgress={p => onProgress(t, p)}
      cta={cta?.(t)} onEconomics={onEconomics} onAlternative={id => { onTemplate(id); window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }); }}/>}
  </div>;
}

export const emptyProgress = (): Progress => ({ viewed: [], done: [] });
