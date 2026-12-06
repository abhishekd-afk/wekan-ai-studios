import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowRight, ArrowUp, BadgeCheck, CalendarCheck, Check, CheckCircle2, CirclePause, CirclePlay, ClipboardList, Code2, FileText, Filter,
  GitBranch, Hourglass, Lock, Mail, MessageSquareText, RotateCcw, Search, ShieldCheck, Sparkles, Tag, UserCheck, UserRound, X,
} from 'lucide-react';
import { framingFor, type Template } from './catalogue';
import { act, enquiryForm, guideFor, type Chip, type DemoClient, type DemoContext, type Msg, type Widget } from './conversation';
import { ArtifactView, outcomeOf } from './Artifacts';
import { ProductEmblem } from './Stationery';
import { Card, Quote, labelFor } from './Demo';
import { Inspector } from './Inspector';
import { EnquiryCard, summaryOf } from './Enquiry';
export { summaryOf } from './Enquiry';
import type { Sandbox } from './model';
import { configKey, fresh, initialData, sandboxTour, SandboxBody, tracesOf, type PlaygroundData } from './Playground';
import { failedStep, type SandboxContext } from './sandbox';
import { sceneFor, storyFor, valueFor, type Story, type Value } from './story';
import { reduceMotion } from './ui';
import { brandFor, brandStyle } from './clientBrand';
import { Calendar, ConfirmInline, ConfirmModal, DoneCard, OptionCards, PolicyCard, ProfilePanel } from './Widgets';

/**
 * Three environments around one persistent sandbox: the context, the product itself, then the outcome and the comparison.
 * The way out of the product appears only once the session reaches a meaningful completion.
 */
type Act = 'scene' | 'try' | 'outcome' | 'compare';

type Props = {
  open: boolean; onClose: () => void; t: Template; client: DemoClient; clientName: string; caps: string[];
  saved?: Sandbox; onSave: (s: Sandbox) => void; onRun?: () => void;
  /** Where the preview sat, so the application can expand from it. */
  origin?: () => DOMRect | undefined;
};

export function Experience(props: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (props.open && !d.open) d.showModal();
    if (!props.open && d.open) d.close();
  }, [props.open]);
  const name = framingFor(props.t, props.caps).name;
  return <dialog ref={ref} className="xp-dialog" aria-label={name + ' for ' + props.clientName} onCancel={e => { e.preventDefault(); props.onClose(); }}>
    {props.open && <ExperienceInner {...props}/>}
  </dialog>;
}

const assistantFor = (clientName: string) => clientName + ' assistant';

function ExperienceInner({ onClose, t, client, clientName, caps, saved, onSave, onRun, origin }: Props) {
  const x: SandboxContext = useMemo(() => ({ t, client, caps, approval: true }), [t, client.name, client.kind, caps.join(',')]);
  const assistant = assistantFor(clientName);
  const ctx: DemoContext = useMemo(() => ({ t, client, caps, assistantName: assistant, approval: true }), [x, assistant]);
  const key = configKey(t, client, caps, true, assistant);
  const [data, setDataRaw] = useState<PlaygroundData>(() => initialData(x, assistant, saved, key));
  const dataRef = useRef(data);
  const setData = (next: PlaygroundData) => { dataRef.current = next; setDataRaw(next); onSave({ key, data: next }); };
  const [stage, setStage] = useState<Act>(tracesOf(data).length ? 'try' : 'scene');
  const [tech, setTech] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [tour, setTour] = useState<{ playing: boolean; step: number } | null>(null);
  const frame = framingFor(t, caps);
  const scene = sceneFor(t, caps, clientName);
  const story = storyFor(t, caps);
  const brand = brandFor(client.host);
  const appRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const from = useRef<DOMRect | undefined>(undefined);

  // The application expands from where the preview sat.
  useLayoutEffect(() => {
    const at = origin?.();
    const el = appRef.current;
    if (stage !== 'try' || !at || !el || reduceMotion() || !el.animate) return;
    const to = el.getBoundingClientRect();
    if (!to.width || !to.height) return;
    el.animate([
      { transform: `translate(${at.left - to.left}px, ${at.top - to.top}px) scale(${at.width / to.width}, ${at.height / to.height})`, opacity: 0.9 },
      { transform: 'none', opacity: 1 },
    ], { duration: 460, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }, [stage === 'try']);

  // The result moves from where it sat in the product to the centre of the outcome scene.
  useLayoutEffect(() => {
    const el = artRef.current, at = from.current;
    if (stage !== 'outcome' || !el || !at || reduceMotion() || !el.animate) return;
    const to = el.getBoundingClientRect();
    if (!to.width) return;
    el.animate([
      { transform: `translate(${at.left + at.width / 2 - (to.left + to.width / 2)}px, ${at.top + at.height / 2 - (to.top + to.height / 2)}px) scale(${Math.min(1.2, at.width / to.width)})`, opacity: 0.4 },
      { transform: 'none', opacity: 1 },
    ], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
    from.current = undefined;
  }, [stage]);

  function apply(fn: (d: PlaygroundData, fail: boolean) => PlaygroundData, fromTour = false) {
    if (!fromTour) setTour(null);
    const before = tracesOf(dataRef.current).length;
    const next = fn(dataRef.current, failNext && !fromTour);
    const added = tracesOf(next).slice(before);
    if (failNext && !fromTour && added.some(tr => tr.failed)) setFailNext(false);
    setData(next);
    if (added.some(tr => !tr.failed)) onRun?.();
  }
  const opts = (fail: boolean) => ({ fail });

  const chatSteps = useMemo(() => guideFor(ctx), [ctx]);
  const steps: { label: string; caption: string }[] = data.kind === 'chat' ? chatSteps : sandboxTour(x);
  useEffect(() => {
    if (!tour?.playing) return;
    if (tour.step >= steps.length) { setTour(null); return; }
    const id = window.setTimeout(() => {
      if (dataRef.current.kind === 'chat') {
        const s = chatSteps[tour.step];
        const label = s.action.startsWith('enquiry:') ? summaryOf(enquiryForm(ctx), Object.fromEntries(enquiryForm(ctx).map(f => [f.id, f.value]))) : labelFor(dataRef.current.chat.messages, s.action) ?? s.label;
        apply(cur => cur.kind === 'chat' ? { ...cur, chat: act(ctx, cur.chat, { action: s.action, label }) } : cur, true);
      } else apply(cur => sandboxTour(x)[tour.step].apply(cur), true);
      setTour({ playing: true, step: tour.step + 1 });
    }, tour.step === 0 ? 650 : reduceMotion() ? 900 : 1900);
    return () => clearTimeout(id);
  }, [tour]);

  const outcome = outcomeOf(t, caps, data);
  // A short acknowledgement when the session first reaches a completion, not when it reopens already complete.
  const known = useRef(outcome?.key);
  const [cheer, setCheer] = useState(false);
  // Attention moves to the way out once: the product dims briefly while the button is highlighted, then everything returns.
  // Nothing is focused or blocked, and exploring continues.
  const [spot, setSpot] = useState(false);
  useEffect(() => {
    if (!outcome || outcome.key === known.current) { known.current = outcome?.key; return; }
    const first = known.current === undefined;
    known.current = outcome.key;
    setCheer(true);
    if (first && !reduceMotion()) setSpot(true);
    const id = window.setTimeout(() => setCheer(false), 2600);
    const off = window.setTimeout(() => setSpot(false), 1100);
    return () => { clearTimeout(id); clearTimeout(off); };
  }, [outcome?.key]);

  const begin = () => setStage('try');
  function restart() { setTour(null); setTech(false); setFailNext(false); setData(fresh(x, assistant)); setStage('try'); }
  function playTour() {
    if (tour && !tour.playing) { setTour({ ...tour, playing: true }); setStage('try'); return; }
    setFailNext(false); setData(fresh(x, assistant)); setStage('try'); setTour({ playing: true, step: 0 });
  }
  function toOutcome() {
    setTour(null); setTech(false);
    const app = appRef.current;
    const source = app?.querySelector('.sw-ticket:last-of-type') ?? [...(app?.querySelectorAll('.cs-log .cs-bot .sw') ?? [])].at(-1) ?? app?.querySelector('.app-sandbox');
    from.current = source?.getBoundingClientRect();
    setStage('outcome');
  }
  const touring = Boolean(tour);
  const traces = tracesOf(data);
  const failed = failedStep(traces.at(-1));
  const value = valueFor(t, caps);
  const context = t.id === 'leads' && client.kind === 'insurance' ? 'You’re exploring health insurance for your family.'
    : t.id === 'leads' ? `You’re a customer arranging a visit with ${clientName}.`
    : t.id === 'knowledge' && caps.includes('policy') ? 'You’re an advisor helping a customer understand health cover.'
    : t.id === 'knowledge' && caps.includes('data') ? 'You’re a sales rep answering a customer’s stock question.'
    : t.id === 'knowledge' ? 'You’re an employee looking for an answer in company documents.'
    : t.id === 'shopify' ? 'You’re a shopper choosing a product.' : scene.detail;
  const inProduct = stage === 'scene' || stage === 'try';

  return <div className={'xp xp-refined v28 act-' + stage + (tech ? ' with-tech' : '') + (spot ? ' spotlight' : '')} style={{ ['--hue' as string]: t.hue }}>
    <header className="xp-bar">
      <span className="xp-shell-label">{stage === 'compare' ? 'What changes for the business' : stage === 'outcome' ? 'Your result' : 'Interactive demonstration'}</span>
      <div className="xp-tools">
        {stage === 'try' && <>
          {tour?.playing ? <button type="button" className="tool-text" onClick={() => setTour({ ...tour, playing: false })}><CirclePause size={15} aria-hidden="true"/> Pause</button>
            : <button type="button" className="tool-text" onClick={playTour}><CirclePlay size={15} aria-hidden="true"/> {tour ? 'Resume' : 'Guided walkthrough'}</button>}
          {touring && <button type="button" className="tool-text" onClick={() => setTour(null)}>Take over</button>}
          <button type="button" className={'tool-text' + (tech ? ' on' : '')} aria-pressed={tech} onClick={() => setTech(!tech)}><Code2 size={15} aria-hidden="true"/> Technical view</button>
          <button type="button" className="tool-icon" onClick={restart} aria-label="Restart" title="Restart"><RotateCcw size={16}/></button>
        </>}
        <button type="button" className="tool-icon" onClick={onClose} aria-label="Close" title="Close"><X size={17}/></button>
      </div>
    </header>
    <div className="xp-body">
      <div className="xp-main">
        <div className="xp-stage">
          <div className="xp-app-slot" onPointerDownCapture={() => { if (tour) setTour(null); }} onKeyDownCapture={() => { if (tour) setTour(null); }} ref={el => { if (el) el.toggleAttribute('inert', stage !== 'try'); }} aria-hidden={stage !== 'try'}>
            <AppWindow ref={appRef} t={t} client={client} clientName={clientName} caps={caps}>
              {data.kind === 'chat'
                ? <ChatStage ctx={ctx} d={data} run={input => apply((d, fail) => d.kind === 'chat' ? { ...d, chat: act(ctx, d.chat, input, { fail }) } : d)}/>
                : <div className="app-sandbox"><SandboxBody x={x} d={data} set={setData} apply={apply} opts={opts}/>
                  {failed && <p className="pg-failure" role="alert">{failed.system ?? 'A connected system'} didn’t respond, so the run stopped there and nothing was changed. Run it again to retry.</p>}</div>}
            </AppWindow>
          </div>
          {stage === 'scene' && <div className="xp-intro-veil">
            <div className="xp-intro" role="dialog" aria-modal="true" aria-labelledby="xp-intro-title">
              <button type="button" className="xp-intro-close" onClick={onClose} aria-label="Close"><X size={16}/></button>
              <span className="xp-client-name">{clientName} · {frame.name}</span>
              <h2 id="xp-intro-title">{context}</h2>
              <p>{value.intro}</p>
              <button type="button" className="btn-primary xp-cta" onClick={begin} autoFocus>Let’s begin <ArrowRight size={18}/></button>
            </div>
          </div>}
          {stage === 'outcome' && <div className="xp-outcome v30">
            <div className="xp-impact-grid">
              <div className="xp-impact-art">
                <small className="xp-eyebrow">What happened</small>
                <h2>{outcome ? value.happened : 'Nothing is complete yet.'}</h2>
                {outcome && <p className="xp-impact-sub">{outcome.headline}</p>}
                <div className="xp-artifact" ref={artRef}><ArtifactView x={x} d={data}/></div>
              </div>
              {outcome ? <div className="xp-impact-copy">
                <small className="xp-eyebrow">What the business receives</small>
                <ul className="xp-receives">{value.receives.map(([lead, rest]) => <li key={lead}><Check size={16} aria-hidden="true"/><span><strong>{lead}</strong>{rest}</span></li>)}</ul>
                <small className="xp-eyebrow">Why it matters</small>
                <p className="xp-why"><mark>{value.why[0]}</mark>{value.why[1]}</p>
                <p className="xp-impact-note">From your session in the sandbox. Every record is simulated.</p>
              </div> : <p className="xp-impact-copy">Go back to the product to finish an action.</p>}
            </div>
            <button type="button" className="btn-primary" onClick={() => setStage('compare')} autoFocus>See the comparison <ArrowRight size={17}/></button>
          </div>}
          {stage === 'compare' && <div className="xp-outcome v28 compare v30">
            <div className="xp-result-title"><h2>What changes for {clientName}.</h2></div>
            <Transformation story={story} value={value} name={frame.name} clientName={clientName}/>
          </div>}
        </div>
        {stage !== 'outcome' && stage !== 'scene' && <footer className="xp-foot">
          {stage === 'try' && <>
            <span className="xp-sandbox-note">Simulation · supported scenarios, no live AI or external actions</span>
            {tour && <span className="xp-tour-status" role="status">{tour.playing ? 'Walkthrough' : 'Paused'} · {Math.min(steps.length, tour.step + 1)} / {steps.length}</span>}
            <div className={'xp-next' + (outcome ? ' ready' : '') + (cheer ? ' cheer' : '')} aria-live="polite">
              {outcome && <><span className="xp-next-done"><Check size={14} aria-hidden="true"/>{outcome.label}</span>
                <button type="button" className="btn-primary xp-impact" onClick={toOutcome}>See the business impact <ArrowRight size={16}/></button></>}
            </div>
          </>}
          {stage === 'compare' && <div className="xp-done">
            <button type="button" className="btn-ghost" onClick={begin}>Back to product</button>
            <button type="button" className="btn-primary" onClick={onClose}>Close</button>
          </div>}
        </footer>}
      </div>
      {tech && inProduct && <Inspector t={t} caps={caps} traces={traces} failNext={failNext} onFailNext={setFailNext} onClose={() => setTech(false)}/>}
    </div>
  </div>;
}

/* ---------- The application frame ---------- */

type WindowProps = { t: Template; client: DemoClient; clientName: string; caps: string[]; children: ReactNode };
const AppWindow = forwardRef<HTMLDivElement, WindowProps>(function AppWindow({ t, client, clientName, caps, children }, ref) {
  const frame = framingFor(t, caps);
  const brand = brandFor(client.host);
  const surface = t.surface === 'website' ? (client.host || 'website') : t.surface === 'chatgpt' ? 'ChatGPT app' : t.surface === 'console' ? clientName + ' · console' : clientName + ' · internal';
  return <div className={'app-frame' + (brand ? ' branded' : '')} ref={ref} style={brandStyle(client.host)}>
    <div className="app-chrome"><i/><i/><i/><span className="app-url">{t.surface === 'website' ? <Lock size={11} aria-hidden="true"/> : null}{surface}</span><span className="app-tag">{brand ? 'Independent solution preview · sample data' : 'Proposed solution · sample data'}</span></div>
    <div className="app-body" aria-label={frame.name + ' (sandbox)'}>{children}</div>
  </div>;
});

/** The application in its starting state, or as it was left, without interaction. Used for previews. */
export function AppPreview({ t, client, clientName, caps, saved, windowRef, end }: { t: Template; client: DemoClient; clientName: string; caps: string[]; saved?: Sandbox; windowRef?: React.Ref<HTMLDivElement>; end?: boolean }) {
  const x: SandboxContext = { t, client, caps, approval: true };
  const assistant = assistantFor(clientName);
  const ctx: DemoContext = { t, client, caps, assistantName: assistant, approval: true };
  const data = useMemo(() => saved ? initialData(x, assistant, saved, configKey(t, client, caps, true, assistant)) : fresh(x, assistant), [t.id, caps.join(','), client.name, saved]);
  return <div className="app-preview" ref={el => el?.setAttribute('inert', '')}>
    <AppWindow ref={windowRef} t={t} client={client} clientName={clientName} caps={caps}>
      {data.kind === 'chat' ? <ChatStage ctx={ctx} d={data} run={() => undefined} preview={end ? 'end' : 'start'}/> : <div className="app-sandbox"><SandboxBody x={x} d={data} set={() => undefined} apply={() => undefined} opts={f => ({ fail: f })}/></div>}
    </AppWindow>
  </div>;
}

function iconFor(step: string) {
  const s = step.toLowerCase();
  if (/question|enquiry|request|email the/.test(s)) return MessageSquareText;
  if (/collect|information|details|documents?/.test(s)) return ClipboardList;
  if (/qualif|filter/.test(s)) return Filter;
  if (/route|approver|advisor|right person/.test(s)) return GitBranch;
  if (/price|pricing/.test(s)) return Tag;
  if (/find|search|open|check|browse|export/.test(s)) return Search;
  if (/approv|validat|consent/.test(s)) return ShieldCheck;
  if (/send|reply|mail/.test(s)) return Mail;
  if (/book|calendar|time/.test(s)) return CalendarCheck;
  if (/quot|draft|slide|sheet|brief|report/.test(s)) return FileText;
  return CheckCircle2;
}

export function BusinessChange({ story, name }: { story: Story; name: string }) {
  const row = (steps: string[], cls: string) => <ol className={'tf-steps ' + cls}>{steps.map((s, i) => { const Icon = i === steps.length - 1 && cls === 'after' ? BadgeCheck : iconFor(s); return <li key={s + i} style={{ ['--i' as string]: i }}><span className="tf-node" aria-hidden="true"><Icon size={17}/></span><small>{s}</small></li>; })}</ol>;
  return <section className="tf" aria-label="What changes for the business">
    <div className="tf-row"><span className="tf-label">A typical process</span>{row(story.before, 'before')}</div>
    <div className="tf-row now"><span className="tf-label">With the {name}</span>{row(story.after, 'after')}</div>
    <p className="tf-human"><UserCheck size={15} aria-hidden="true"/>{story.human}</p>
  </section>;
}

/**
 * The transformation, illustrated in four parts: the conventional friction, what the solution handles, what the business
 * receives, and what stays with people. Then one sentence of business value. Illustrative; no savings are claimed.
 */
function Transformation({ story, value, name, clientName }: { story: Story; value: Value; name: string; clientName: string }) {
  return <section className="tx tx30" aria-label="How the process changes">
    <div className="tx-lane before">
      <header><small>Conventional process · illustrative</small><span>{value.friction}</span></header>
      <ol>{story.before.map((s, i) => { const Icon = iconFor(s); return <li key={s} style={{ ['--i' as string]: i }}>
        {i > 0 && <span className="tx-wait" aria-hidden="true"><Hourglass size={12}/></span>}
        <span className="tx-node"><Icon size={18} aria-hidden="true"/></span><b>{s}</b></li>; })}</ol>
    </div>
    <div className="tx-lane after">
      <header><small>With the {name}</small><span>Fewer hand-offs, the same people in charge</span></header>
      <ol>
        <li style={{ ['--i' as string]: 0 }}><span className="tx-node"><MessageSquareText size={18} aria-hidden="true"/></span><b>{story.after[0] ?? story.before[0]}</b></li>
        <li className="tx-app" style={{ ['--i' as string]: 1 }}><span className="tx-node app"><Sparkles size={18} aria-hidden="true"/></span><b>The solution handles</b>
          <span className="tx-absorbed">{value.handles.map(m => <i key={m}><Check size={11} aria-hidden="true"/>{m}</i>)}</span></li>
        <li className="tx-result" style={{ ['--i' as string]: 2 }}><span className="tx-node result"><BadgeCheck size={18} aria-hidden="true"/></span><b>The business receives</b><span className="tx-what">{value.outcome}</span></li>
        <li className="tx-person" style={{ ['--i' as string]: 3 }}><span className="tx-node person"><UserRound size={18} aria-hidden="true"/></span><b>People stay responsible</b><span className="tx-what">{story.human}</span></li>
      </ol>
    </div>
    <p className="tx-value"><strong>{value.value}</strong></p>
    <p className="tx-note">The conventional process is illustrative, not a measurement of {clientName}’s current workflow. No time or cost savings are claimed.</p>
  </section>;
}

/* ---------- The conversational product ---------- */

type ChatData = Extract<PlaygroundData, { kind: 'chat' }>;
type Run = (input: { action?: string; text?: string; label?: string }) => void;

const insuranceStarters: Chip[] = [{ label: 'Find cover for my family', action: 'ins:start' }, { label: 'Compare cover types', action: 'ins:compare' }, { label: 'How waiting periods work', action: 'ins:waiting' }, { label: 'Talk to an advisor', action: 'ins:book' }];

function ChatStage({ ctx, d, run, preview }: { ctx: DemoContext; d: ChatData; run: Run; preview?: 'start' | 'end' }) {
  const msgs = d.chat.messages;
  const log = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState(false);
  const count = useRef(msgs.length);
  // New messages scroll into view; on opening, a conversation that hasn't started stays at its beginning.
  useEffect(() => {
    const el = log.current;
    const grew = msgs.length > count.current;
    count.current = msgs.length;
    if (!el || preview === 'start' || (!grew && !msgs.some(m => m.from === 'user'))) return;
    el.scrollTo({ top: el.scrollHeight, behavior: reduceMotion() || preview || !grew ? 'auto' : 'smooth' });
  }, [msgs.length]);
  const isLeads = ctx.t.id === 'leads';
  const profiled = isLeads && ctx.client.kind === 'insurance';
  const started = msgs.some(m => m.from === 'user');
  const last = msgs.at(-1);
  const internal = ctx.t.surface === 'internal' || ctx.t.surface === 'console';
  const confirm = !preview && last?.from === 'bot' && !last.spent && last.widget?.type === 'confirm' ? last.widget : undefined;
  const starters = profiled ? insuranceStarters : msgs[0]?.chips ?? [];
  function submit(e: FormEvent) { e.preventDefault(); if (!text.trim()) return; run({ text: text.trim() }); setText(''); }
  const send = (c: Chip) => { setSheet(false); run({ action: c.action, label: c.label }); };
  return <div className={'cs' + (preview ? ' preview' : '') + (profiled ? ' profiled' : '')}>
    <header className="cs-head">
      <span className="cs-avatar" aria-hidden="true">{ctx.client.name.charAt(0).toUpperCase()}</span>
      <div><strong>{ctx.assistantName}</strong><small>{isLeads ? (ctx.client.kind === 'insurance' ? 'Health insurance enquiries' : 'Enquiries and bookings') : internal ? 'For ' + (ctx.caps.includes('policy') ? 'advisors and service teams' : 'staff') : 'Shopping assistant'}</small></div>
      {profiled && <button type="button" className="cs-profile-toggle" aria-expanded={sheet} onClick={() => setSheet(!sheet)}><UserRound size={14} aria-hidden="true"/> Your enquiry</button>}
      <span className="cs-live demo-status"><i aria-hidden="true"/>Sandbox</span>
    </header>
    <div className="cs-main">
      <div className="cs-col">
        <div className="cs-log" ref={log} role="log" aria-live="polite" aria-label="Conversation">
          {msgs.map((m, i) => <ChatItem key={m.id} ctx={ctx} m={m} run={run} last={m === last} showChips={!(m === msgs[0] && (!started))} chosen={msgs.slice(i + 1).find(u => u.from === 'user')?.text}/>)}
          {!started && starters.length > 0 && <div className="cs-starters">{starters.map((c, i) => <button key={c.action} type="button" style={{ ['--i' as string]: i }} onClick={() => send(c)}><Search size={15} aria-hidden="true"/><span>{c.label}</span><ArrowRight size={15} aria-hidden="true"/></button>)}</div>}
        </div>
        <form className="cs-composer" onSubmit={submit}>
          <input value={text} onChange={e => setText(e.target.value)} placeholder={isLeads ? (profiled ? 'Ask about cover, or tell me what’s changed' : 'Or type a message') : ctx.caps.includes('policy') ? 'Ask about cover, waiting periods or exclusions' : ctx.t.id === 'shopify' ? 'Ask for a recommendation' : 'Ask a question'} aria-label="Type a message"/>
          <button aria-label="Send message" disabled={!text.trim()}><ArrowUp size={16}/></button>
        </form>
      </div>
      {profiled && <div className={'cs-side' + (sheet ? ' open' : '')}><ProfilePanel ctx={ctx} memory={d.chat.memory} run={send} onClose={sheet ? () => setSheet(false) : undefined}/></div>}
    </div>
    {confirm && <ConfirmModal key={last!.id} w={confirm} run={c => run({ action: c.action, label: c.label })}/>}
  </div>;
}

function ChatItem({ ctx, m, run, last, showChips, chosen }: { ctx: DemoContext; m: Msg; run: Run; last: boolean; showChips: boolean; chosen?: string }) {
  if (m.from === 'user') return <div className="cs-user"><p>{m.text}</p></div>;
  return <div className="cs-bot">
    {m.text && <p>{m.text}</p>}
    {m.widget && <StageWidget ctx={ctx} w={m.widget} spent={Boolean(m.spent)} chosen={chosen} run={c => run({ action: c.action, label: c.label })}/>}
    {last && showChips && m.chips && m.chips.length > 0 && <div className="cs-chips">{m.chips.map(c => <button key={c.action + c.label} type="button" onClick={() => run({ action: c.action, label: c.label })}>{c.label}</button>)}</div>}
  </div>;
}

/** The product's own widgets, drawn as business objects rather than chat bubbles. */
function StageWidget({ ctx, w, spent, run, chosen }: { ctx: DemoContext; w: Widget; spent: boolean; run: (c: Chip) => void; chosen?: string }) {
  if (w.type === 'enquiry') return <EnquiryCard ctx={ctx} initial={Object.keys(w.values ?? {}).length ? w.values : undefined} disabled={spent} run={input => run({ action: input.action!, label: input.label! })}/>;
  if (w.type === 'slots') return <Calendar w={w} spent={spent} chosen={chosen} run={run}/>;
  if (w.type === 'confirm') return <ConfirmInline w={w} spent={spent} chosen={chosen}/>;
  if (w.type === 'done') return <DoneCard w={w}/>;
  if (w.type === 'options') return <OptionCards w={w} spent={spent} chosen={chosen} run={run}/>;
  if (w.type === 'policy') return <PolicyCard w={w}/>;
  if (w.type === 'sources') return <div className="sw sw-cites"><small className="sw-eyebrow">Sources</small><ol>{w.sources.map((s, i) => <li key={s.title}><b aria-hidden="true">{i + 1}</b><div><strong>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}</strong><span>{s.excerpt}</span>{s.checked && <small className="sw-source-date">Public source · checked {s.checked}</small>}</div></li>)}</ol></div>;
  if (w.type === 'compare') return <div className="sw sw-table"><table><thead><tr>{w.columns.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead><tbody>{w.rows.map(([label, ...cells]) => <tr key={label}><th scope="row">{label}</th>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div>;
  if (w.type === 'quote') return <Quote w={w}/>;
  return <div className="sw sw-card"><Card w={w} spent={spent} run={run}/></div>;
}
