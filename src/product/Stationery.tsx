import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Template } from './catalogue';
import { reduceMotion } from './ui';

/* ---------- Shared looping: pauses off-screen, in a hidden tab, or when the person pauses it; still under reduced motion ---------- */

const pauseKey = 'wk-illustrations-paused';
const readPaused = () => { try { return localStorage.getItem(pauseKey) === '1'; } catch { return false; } };

/** Whether an illustration should be moving now. The pause choice is shared by every illustration and remembered. */
export function useLoop(ref: RefObject<Element>) {
  const [visible, setVisible] = useState(true);
  const [shown, setShown] = useState(() => typeof document === 'undefined' || !document.hidden);
  const [paused, setPausedState] = useState(readPaused);
  useEffect(() => {
    const el = ref.current;
    const io = el && typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.1 }) : undefined;
    if (el && io) io.observe(el);
    const vis = () => setShown(!document.hidden);
    const sync = () => setPausedState(readPaused());
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('wk-illustrations', sync);
    return () => { io?.disconnect(); document.removeEventListener('visibilitychange', vis); window.removeEventListener('wk-illustrations', sync); };
  }, []);
  const setPaused = (v: boolean) => { try { localStorage.setItem(pauseKey, v ? '1' : '0'); } catch { /* the choice still applies to this page */ } setPausedState(v); window.dispatchEvent(new Event('wk-illustrations')); };
  const still = reduceMotion();
  return { running: !still && !paused && visible && shown, paused, still, setPaused };
}

/** An illustration with its own small pause control (WCAG 2.2.2). The control is hidden when motion is reduced, since nothing moves. */
function Looping({ className, label, children, extra }: { className: string; label: string; children: (running: boolean) => ReactNode; extra?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const loop = useLoop(ref);
  return <span ref={ref} className={'ill ' + className + (loop.running ? '' : ' halted') + (extra ? ' ' + extra : '')}>
    {children(loop.running)}
    {!loop.still && <button type="button" className="ill-toggle" aria-pressed={loop.paused} aria-label={(loop.paused ? 'Play ' : 'Pause ') + label} title={loop.paused ? 'Play animation' : 'Pause animation'} onClick={() => loop.setPaused(!loop.paused)}>{loop.paused ? <Play size={10}/> : <Pause size={10}/>}</button>}
  </span>;
}

/**
 * An enquiry becomes an opportunity: a conversation bubble with a typing indicator moves into a compact application,
 * which resolves into a customer profile with an appointment and a quiet confirmation. Plays once, then settles.
 */
export function EnquiryToOutcome({ settled }: { settled: boolean }) {
  return <Looping className="eo-wrap" label="enquiry illustration" extra={settled ? 'settled' : ''}>{() => <EnquiryArt/>}</Looping>;
}

/** Both objects share one horizontal axis (y = 42) and similar optical weight: a rounded enquiry bubble and a compact app. */
function EnquiryArt() {
  const id = useId();
  return <svg className="eo" viewBox="0 0 280 84" role="img" aria-label="A customer enquiry moves into an application and becomes an organised customer profile with a confirmed appointment">
    <defs>
      <linearGradient id={id + 'bubble'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fffdf8"/><stop offset="1" stopColor="#f6ece0"/></linearGradient>
      <linearGradient id={id + 'app'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffffff"/><stop offset="1" stopColor="#fbf5ef"/></linearGradient>
      <filter id={id + 'soft'} x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3.2" floodColor="#7a4a33" floodOpacity=".12"/></filter>
    </defs>
    <ellipse className="eo-ground" cx="140" cy="81" rx="118" ry="2.6" fill="#8a5a42" opacity=".07"/>
    <g className="eo-app" filter={'url(#' + id + 'soft)'}>
      <rect x="160" y="8" width="98" height="68" rx="14" fill={'url(#' + id + 'app)'} stroke="#ecdccf"/>
      <path d="M160 23h98" stroke="#f1e5da"/>
      <circle cx="171" cy="15.5" r="2" fill="#efd9cb"/><circle cx="178" cy="15.5" r="2" fill="#efd9cb"/>
      <g className="eo-profile">
        <circle cx="181" cy="41" r="10.5" fill="#fbe6dc"/>
        <circle cx="181" cy="38" r="3.6" fill="#d98a6c"/>
        <path d="M173.8 48.2c1.6-4.4 4.4-6.4 7.2-6.4s5.6 2 7.2 6.4" fill="#d98a6c"/>
      </g>
      <g className="eo-lines" strokeLinecap="round">
        <path className="eo-line l1" d="M198 36h44" pathLength="1" stroke="#e7cdbf" strokeWidth="4"/>
        <path className="eo-line l2" d="M198 45h30" pathLength="1" stroke="#f0e1d7" strokeWidth="4"/>
      </g>
      <g className="eo-slots">
        <rect x="171" y="58" width="22" height="10" rx="4" fill="#f6ebe3"/>
        <rect className="eo-slot-on" x="198" y="58" width="22" height="10" rx="4" fill="#e9643f"/>
        <rect x="225" y="58" width="22" height="10" rx="4" fill="#f6ebe3"/>
      </g>
    </g>
    <g className="eo-bubble" filter={'url(#' + id + 'soft)'}>
      <path d="M40 16h60c9.4 0 17 7.6 17 17v10c0 9.4-7.6 17-17 17H62l-11.5 10c-1.4 1.2-3.5.2-3.5-1.6V60h-7c-9.4 0-17-7.6-17-17V33c0-9.4 7.6-17 17-17Z" fill={'url(#' + id + 'bubble)'} stroke="#ead8c8"/>
      <circle className="eo-dot d1" cx="55" cy="38" r="4" fill="#d98a6c"/>
      <circle className="eo-dot d2" cx="70" cy="38" r="4" fill="#d98a6c"/>
      <circle className="eo-dot d3" cx="85" cy="38" r="4" fill="#d98a6c"/>
    </g>
    <g className="eo-travel" aria-hidden="true">
      <circle cx="55" cy="38" r="4" fill="#d98a6c"/><circle cx="70" cy="38" r="4" fill="#d98a6c"/><circle cx="85" cy="38" r="4" fill="#d98a6c"/>
    </g>
    <g className="eo-done">
      <circle cx="256" cy="10" r="8.5" fill="#e9643f" stroke="#fffaf6" strokeWidth="2.5"/>
      <path className="eo-check" d="m252.3 10.2 2.6 2.6 4.8-5" pathLength="1" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
  </svg>;
}

type Pose = 'idle' | 'look' | 'write' | 'review' | 'done' | 'think' | 'smile';

/** After the research is finished, a calm decorative cycle: a thoughtful look up, back to the notes, a smile, a small nod, then rest.
 *  It never writes again, so nothing suggests more research is happening. */
const afterCycle: [Pose, number][] = [['idle', 3200], ['think', 1500], ['review', 1700], ['smile', 1000], ['done', 1100], ['idle', 2600]];

/**
 * A researcher who notes each finding as it appears: a glance at the information, a short written mark, and after the last
 * finding a review, a lifted head, a smile and a nod. Driven by real finding events; it never holds the findings back.
 */
export function Researcher({ total, seen }: { total: number; seen: number }) {
  return <Looping className="rs-wrap" label="researcher illustration">{running => <ResearcherArt total={total} seen={seen} running={running}/>}</Looping>;
}

function ResearcherArt({ total, seen, running }: { total: number; seen: number; running: boolean }) {
  const still = reduceMotion();
  const [pose, setPose] = useState<Pose>(still ? 'done' : 'idle');
  const [written, setWritten] = useState(still ? total : 0);
  const [finished, setFinished] = useState(still);
  const count = useRef(still ? total : 0);
  const target = useRef(0);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => () => { clear(); busy.current = false; }, []);
  // Notes are written for real findings even when the loop is paused: the marks are the record, the movement is decoration.
  function step() {
    if (count.current >= target.current) {
      busy.current = false;
      if (count.current >= total && total > 0) { setPose('review'); later(() => { setPose('done'); setFinished(true); }, 650); }
      else setPose('idle');
      return;
    }
    busy.current = true;
    setPose('look');
    later(() => setPose('write'), 320);
    later(() => { count.current += 1; setWritten(count.current); }, 560);
    later(step, 1080);
  }
  useEffect(() => {
    if (still) return;
    target.current = Math.max(target.current, Math.min(seen, total));
    if (!busy.current) step();
  }, [seen, total]);
  // The decorative cycle runs only after the research is finished, and only while the illustration should move.
  useEffect(() => {
    if (!finished || still || !running) return;
    let i = 0, timer = 0;
    const next = () => { const [p, ms] = afterCycle[i % afterCycle.length]; setPose(p); i += 1; timer = window.setTimeout(next, ms); };
    timer = window.setTimeout(next, 2400);
    return () => clearTimeout(timer);
  }, [finished, running]);
  const marks = [0, 1, 2].slice(0, Math.max(1, Math.min(3, total)));
  const id = useId();
  return <svg className={'rs pose-' + pose + (finished ? ' finished' : '')} viewBox="0 0 200 232" role="img" aria-label={finished ? 'A friendly researcher has finished their notes and smiles' : 'A friendly researcher notes each finding in a notebook'}>
    <defs>
      <linearGradient id={id + 'fade'} gradientUnits="userSpaceOnUse" x1="0" y1="196" x2="0" y2="232"><stop stopColor="#fff"/><stop offset="1" stopColor="#000"/></linearGradient>
      <mask id={id + 'm'}><rect width="200" height="232" fill={'url(#' + id + 'fade)'}/></mask>
      <linearGradient id={id + 'knit'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ec9174"/><stop offset="1" stopColor="#e07a5d"/></linearGradient>
    </defs>
    <g mask={'url(#' + id + 'm)'}>
      {/* Torso: a soft coral knit over a cream tee */}
      <g className="rs-body">
        <path d="M91.5 108h17v28h-17Z" fill="#e3a888"/>
        <path d="M40 234c0-46 3-74 17-87 10-9.4 25-14 43-14s33 4.6 43 14c14 13 17 41 17 87Z" fill={'url(#' + id + 'knit)'}/>
        <path d="M138 142c13 11 19 36 20 92h-16c0-44-1-72-4-92Z" fill="#d8704f" opacity=".22"/>
        <path d="M87 130.5c3.6 9.6 8 14.5 13 14.5s9.4-4.9 13-14.5c-4-1.4-8.4-2-13-2s-9 .6-13 2Z" fill="#fff4ea"/>
        <path d="M85 130c4 11.6 9 17.5 15 17.5s11-5.9 15-17.5" fill="none" stroke="#d4694b" strokeWidth="2.6" strokeLinecap="round" opacity=".7"/>
        <path d="M60 200c4-1.5 7-1.5 10 0M131 200c4-1.5 7-1.5 10 0" stroke="#d8704f" strokeWidth="1.6" strokeLinecap="round" opacity=".35"/>
      </g>
      {/* The arm that holds the notebook */}
      <g className="rs-hold">
        <path d="M59 150c-10 15-12 33-6 43 3 5 8.6 6 14.6 3.6" fill="none" stroke="#e3805f" strokeWidth="17" strokeLinecap="round"/>
      </g>
      {/* An open notebook: written lines on the left page, one new mark per finding on the right */}
      <g className="rs-book">
        <g transform="rotate(-7 100 176)">
          <rect x="62" y="155" width="76" height="47" rx="5" fill="#c96b51"/>
          <path d="M66 152.5c9-1.6 22-1.6 34 1.5v45.5c-12-3-25-3-34-1.5Z" fill="#fffdf8" stroke="#eadfd2"/>
          <path d="M100 154c12-3.1 25-3.1 34-1.5v44.5c-9-1.5-22-1.5-34 1.5Z" fill="#fffdf8" stroke="#eadfd2"/>
          <path d="M71 163h22M71 171h18M71 179h21" stroke="#efe2d6" strokeWidth="2.2" strokeLinecap="round"/>
          {marks.map(i => <path key={i} className={'rs-mark' + (i < written ? ' on' : '')} d={`M106 ${162.5 + i * 8.5}h${i === 1 ? 15 : 21}`} pathLength="1" stroke="#c39a80" strokeWidth="2.4" strokeLinecap="round"/>)}
          <path className={'rs-tick' + (finished ? ' on' : '')} d="m118 188.5 3 3 6.2-6.6" pathLength="1" fill="none" stroke="#e9643f" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
        </g>
        <path d="M66.5 196.5c-3.4-1.4-4.6-5.8-2-8.2 2.2-2 5.6-1.6 7.6.4l3 3.2c1.4 1.6.8 4-1 4.8-2.4 1-5 .9-7.6-.2Z" fill="#efbb9b"/>
      </g>
      {/* The writing arm, with a clearly visible pencil */}
      <g className="rs-arm">
        <path d="M141 150c10 14 14 32 9.4 42.6-3.4 6.8-12.4 6.4-21.4-.6" fill="none" stroke="#e68767" strokeWidth="17" strokeLinecap="round"/>
        <g className="rs-hand">
          <path d="m109.5 179.5 20-23" stroke="#33405a" strokeWidth="3.4" strokeLinecap="round"/>
          <path d="m127.6 158.6 2.6-3" stroke="#e9643f" strokeWidth="3.4" strokeLinecap="round"/>
          <path d="m109.5 179.5 1.4-4.6 3.2 2.8Z" fill="#f1d2a8"/>
          <circle cx="109.9" cy="179" r=".9" fill="#2f2a2c"/>
          <path d="M115.4 180.6c-1.6-4 .8-8 4.8-8.8l6.2-1c3.6-.4 6 3.2 4.6 6.4-1.2 2.8-3.6 4.6-6.8 5l-4.8.6c-1.8.2-3.4-.6-4-2.2Z" fill="#f1c2a3"/>
        </g>
      </g>
      {/* Neck and head */}
      <g className="rs-head"><g transform="translate(0 6)">
        <path d="M63.5 78c-2-28 13.5-44 36.5-44s38.6 16 36.5 44c-.9 12.4-4.2 23-9.5 29.6-2 2.4-5 3.4-8 2.6H81c-3 .8-6-.2-8-2.6C67.7 101 64.4 90.4 63.5 78Z" fill="#2f2a30"/>
        <ellipse cx="70" cy="80" rx="4.4" ry="6.4" fill="#eab092"/>
        <ellipse cx="130" cy="80" rx="4.4" ry="6.4" fill="#eab092"/>
        <path d="M71.5 74c0-21 12.5-32 28.5-32s28.5 11 28.5 32c0 19.6-12.4 33-28.5 33S71.5 93.6 71.5 74Z" fill="#f3c6a8"/>
        <path d="M69 72c-.4-21.4 13.4-34.6 32.6-34.6 18.4 0 30.8 12.4 30 32.2-6.2-8.4-15.2-13.2-26.4-14.4-8.4 8.2-21.6 13.4-36.2 16.8Z" fill="#2f2a30"/>
        <path d="M104 41.6c9.4.8 17.4 5.6 21.2 13.6" fill="none" stroke="#4a4249" strokeWidth="2" strokeLinecap="round" opacity=".8"/>
        <circle cx="130.4" cy="88" r="1.7" fill="#e9643f"/>
        <g className="rs-face">
          <path className="rs-brows" d="M82.4 66.6c3.2-2.4 7.4-2.8 10.6-1.2M107 65.4c3.2-1.6 7.4-1.2 10.6 1.2" fill="none" stroke="#3a3034" strokeWidth="1.7" strokeLinecap="round"/>
          <g className="rs-eyes">
            <ellipse cx="88" cy="75.5" rx="2.9" ry="3.7" fill="#2a2326"/>
            <ellipse cx="112" cy="75.5" rx="2.9" ry="3.7" fill="#2a2326"/>
            <circle cx="89.1" cy="74.2" r="1" fill="#fff"/><circle cx="113.1" cy="74.2" r="1" fill="#fff"/>
            <path d="M85 73l-1.8-1.2M115 73l1.8-1.2" stroke="#2a2326" strokeWidth="1.2" strokeLinecap="round"/>
          </g>
          <path d="M100.6 79.6c-1.2 3-1.8 5 .8 5.8" fill="none" stroke="#d69479" strokeWidth="1.4" strokeLinecap="round"/>
          <ellipse cx="81.5" cy="86.5" rx="4.6" ry="3" fill="#ec8a6f" opacity=".26"/><ellipse cx="118.5" cy="86.5" rx="4.6" ry="3" fill="#ec8a6f" opacity=".26"/>
          <path className="rs-smile" d="M93.6 91.6c3.8 3 9 3 12.8 0" fill="none" stroke="#a24f3c" strokeWidth="1.8" strokeLinecap="round"/>
          <path className="rs-hmm" d="M95.5 92.4c2.6-.9 6-.7 8.6.4" fill="none" stroke="#a24f3c" strokeWidth="1.8" strokeLinecap="round"/>
          <path className="rs-smile-wide" d="M92.6 90.6c4.6 6.4 10.2 6.4 14.8 0-4.8 1.6-10 1.6-14.8 0Z" fill="#fff" stroke="#a24f3c" strokeWidth="1.6" strokeLinejoin="round"/>
        </g>
      </g></g>
    </g>
  </svg>;
}

type Archetype = 'consult' | 'profile' | 'knowledge' | 'document' | 'briefing' | 'approval' | 'quote' | 'shop' | 'outreach';

export function archetypeOf(t: Template, caps: string[]): Archetype {
  if (t.id === 'leads') return caps.includes('book') || caps.includes('consult') ? 'consult' : 'profile';
  if (t.id === 'knowledge') return 'knowledge';
  if (t.id === 'shopify') return 'shop';
  if (t.id === 'reactivation') return 'outreach';
  if (t.id === 'briefing') return 'briefing';
  if (t.id === 'requests') return caps.includes('quote') ? 'quote' : 'approval';
  return 'document';
}

/**
 * A miniature product emblem for the prepared solution: one application silhouette whose contents say what it does, with one
 * finishing detail and the client's initial as the last, personal touch. Without a run, the finishing detail is a prepared
 * state, never a completed business action.
 */
export function ProductEmblem(props: { t: Template; caps: string[]; ran: boolean; client?: string; accent?: string }) {
  return <Looping className="pe-wrap" label="solution illustration">{() => <EmblemArt {...props}/>}</Looping>;
}

function EmblemArt({ t, caps, ran, client, accent }: { t: Template; caps: string[]; ran: boolean; client?: string; accent?: string }) {
  const id = useId();
  const kind = archetypeOf(t, caps);
  const ink = accent ?? '#3d3437';
  return <svg className={'pe kind-' + kind + (ran ? ' ran' : ' prepared')} viewBox="0 0 220 170" role="img"
    aria-label={(ran ? 'The prepared ' : 'A prepared preview of the ') + t.name + (client ? ' for ' + client : '') + (ran ? ', with the result of your session' : ', not run')}>
    <defs>
      <linearGradient id={id + 'face'} x1="0" y1="0" x2=".3" y2="1"><stop stopColor="#ffffff"/><stop offset="1" stopColor="#f9f2ea"/></linearGradient>
      <linearGradient id={id + 'edge'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#efe2d5"/><stop offset="1" stopColor="#e3d2c2"/></linearGradient>
      <filter id={id + 'lift'} x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#6b432d" floodOpacity=".14"/></filter>
    </defs>
    <ellipse cx="110" cy="160" rx="70" ry="4" fill="#6b432d" opacity=".08"/>
    <g className="pe-body" filter={'url(#' + id + 'lift)'}>
      <rect x="38" y="20" width="144" height="128" rx="24" fill={'url(#' + id + 'edge)'}/>
      <rect x="38" y="16" width="144" height="128" rx="24" fill={'url(#' + id + 'face)'} stroke="#eddccd"/>
      <path d="M38 44h144" stroke="#f2e6db"/>
      <path className="pe-title" d="M94 30.5h32" stroke="#efe0d4" strokeWidth="5" strokeLinecap="round"/>
      {kind !== 'profile' && <circle className="pe-status" cx="162.5" cy="30.5" r="3.6" fill={ran ? '#7fbf93' : '#e6cbbb'}/>}
      <g className="pe-content">{content(kind)}</g>
    </g>
    <g className="pe-finish">{finish(kind, ran)}</g>
    {client && <g className="pe-client">
      <rect x="50" y="23" width="15" height="15" rx="5" fill={ink}/>
      <text x="57.5" y="34" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff" fontFamily="Manrope, Inter, system-ui, sans-serif" aria-hidden="true">{client.trim().charAt(0).toUpperCase()}</text>
    </g>}
  </svg>;
}

const soft = '#f3e7dd', line = '#e8d6c9', warm = '#d98a6c', accentOrange = '#e9643f';

function content(kind: Archetype) {
  switch (kind) {
    case 'consult': case 'profile': return <>
      <circle cx="66" cy="68" r="12" fill="#fbe6dc"/><circle cx="66" cy="64.5" r="4.4" fill={warm}/><path d="M57.6 76.6c1.8-5 5-7.4 8.4-7.4s6.6 2.4 8.4 7.4" fill={warm}/>
      <path d="M86 62.5h50M86 72.5h34" stroke={line} strokeWidth="5" strokeLinecap="round"/>
      {kind === 'consult' ? [0, 1, 2, 3, 4].map(i => <rect key={i} x={54 + i * 23} y="96" width="18" height="28" rx="6" fill={i === 2 ? 'none' : soft}/>) : <path d="M54 100h112M54 112h84M54 124h96" stroke={soft} strokeWidth="6" strokeLinecap="round"/>}
    </>;
    case 'knowledge': return <>
      <path d="M58 56h62c4.4 0 8 3.6 8 8v6c0 4.4-3.6 8-8 8H76l-7 6v-6h-11c-4.4 0-8-3.6-8-8v-6c0-4.4 3.6-8 8-8Z" fill="#fbe6dc"/>
      <path d="M62 66.5h44" stroke={warm} strokeWidth="4" strokeLinecap="round" opacity=".7"/>
      <path d="M100 96h56M100 108h40M100 120h48" stroke={line} strokeWidth="5" strokeLinecap="round"/>
      <path d="M56 94c6-3 13-3 19 0v32c-6-3-13-3-19 0Zm19 0c6-3 13-3 19 0v32c-6-3-13-3-19 0Z" fill={soft} stroke={line} strokeLinejoin="round"/>
    </>;
    case 'document': return <>
      <path d="M62 54h40l14 14v62c0 3.3-2.7 6-6 6H62c-3.3 0-6-2.7-6-6V60c0-3.3 2.7-6 6-6Z" fill="#fffaf5" stroke={line}/>
      <path d="M102 54v10c0 2.2 1.8 4 4 4h10" fill="none" stroke={line}/>
      <path d="M66 80h32M66 92h40M66 104h26M66 116h36" stroke={soft} strokeWidth="5" strokeLinecap="round"/>
      <path d="M132 80h28M132 98h22M132 116h26" stroke={line} strokeWidth="5" strokeLinecap="round"/>
    </>;
    case 'briefing': return <>
      {[30, 44, 36, 58, 50, 70].map((h, i) => <rect key={i} x={58 + i * 18} y={132 - h} width="11" height={h} rx="4" fill={i === 5 ? 'none' : soft}/>)}
      <path d="M58 64h40M58 74h26" stroke={line} strokeWidth="5" strokeLinecap="round"/>
    </>;
    case 'approval': return <>
      <rect x="54" y="56" width="112" height="40" rx="10" fill="#fffaf5" stroke={line}/>
      <circle cx="72" cy="76" r="8" fill="#fbe6dc"/><path d="M88 70h52M88 82h34" stroke={line} strokeWidth="5" strokeLinecap="round"/>
      <path d="M58 112h10M58 126h10" stroke={soft} strokeWidth="6" strokeLinecap="round"/><path d="M76 112h50M76 126h36" stroke={soft} strokeWidth="5" strokeLinecap="round"/>
    </>;
    case 'quote': return <>
      {[0, 1, 2].map(i => <g key={i}><path d={`M56 ${62 + i * 16}h56`} stroke={line} strokeWidth="5" strokeLinecap="round"/><path d={`M130 ${62 + i * 16}h30`} stroke={soft} strokeWidth="5" strokeLinecap="round"/></g>)}
      <path d="M54 108h112" stroke={line}/><path d="M56 124h40" stroke={line} strokeWidth="5" strokeLinecap="round"/>
    </>;
    case 'shop': return <>
      <rect x="54" y="56" width="50" height="46" rx="10" fill={soft}/><rect x="116" y="56" width="50" height="46" rx="10" fill={soft}/>
      <path d="M66 74c4-6 12-8 18-4m48 4c4-6 12-8 18-4" stroke={warm} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".6"/>
      <path d="M56 116h34M118 116h30M56 128h22M118 128h22" stroke={line} strokeWidth="5" strokeLinecap="round"/>
    </>;
    case 'outreach': return <>
      <path d="M58 58h50c3.3 0 6 2.7 6 6v10c0 3.3-2.7 6-6 6H70l-6 5v-5h-6c-3.3 0-6-2.7-6-6V64c0-3.3 2.7-6 6-6Z" fill="#fbe6dc"/>
      <path d="M112 90h50c3.3 0 6 2.7 6 6v10c0 3.3-2.7 6-6 6h-6v5l-6-5h-38c-3.3 0-6-2.7-6-6V96c0-3.3 2.7-6 6-6Z" fill={soft}/>
      <path d="M60 128h80" stroke={line} strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round"/>
      {[60, 100, 140].map((x, i) => <circle key={x} cx={x} cy="128" r="4.2" fill={i === 2 ? 'none' : line}/>)}
    </>;
  }
}

/** The one detail that completes the emblem: an appointment, a citation, a validated field, a new high, a decision, a total, a pick or a sent step. */
function finish(kind: Archetype, ran: boolean) {
  const on = ran ? accentOrange : '#e6cbbb';
  const tick = (x: number, y: number) => ran && <path className="pe-tick" d={`m${x - 3.6} ${y} 2.6 2.6 4.8-5`} pathLength="1" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>;
  switch (kind) {
    case 'consult': return <><rect x="100" y="96" width="18" height="28" rx="6" fill={on}/>{ran ? tick(109, 109.5) : <path d="M104.5 110h9" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>}</>;
    case 'profile': return <><circle cx="164" cy="30" r="9" fill={on}/>{tick(164, 30)}</>;
    case 'knowledge': return <><rect x="137" y="56" width="22" height="16" rx="6" fill={on}/><path d="M144 64h8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"/></>;
    case 'document': return <><circle cx="116" cy="124" r="10" fill={on}/>{ran ? tick(116, 124) : <path d="M111.5 124h9" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>}</>;
    case 'briefing': return <><rect x="148" y="62" width="11" height="70" rx="4" fill={on}/><path d="M60 98l30-14 24 8 36-26" fill="none" stroke={ran ? '#b9533a' : '#d9bba9'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity=".7"/></>;
    case 'approval': return <><rect x="132" y="104" width="34" height="28" rx="8" fill={on}/>{ran ? tick(149, 118) : <path d="M143.5 118h11" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>}</>;
    case 'quote': return <><rect x="118" y="116" width="48" height="16" rx="6" fill={on}/><path d="M128 124h28" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"/></>;
    case 'shop': return <><circle cx="160" cy="58" r="10" fill={on}/><path d="M155.5 56.5h9l-1 6h-7Zm2 0c0-2.4 1-3.6 2.5-3.6s2.5 1.2 2.5 3.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round"/></>;
    case 'outreach': return <><circle cx="140" cy="128" r="6.5" fill={on}/>{ran && <path className="pe-tick" d="m137.4 128 1.8 1.8 3.4-3.6" pathLength="1" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>}</>;
  }
}
