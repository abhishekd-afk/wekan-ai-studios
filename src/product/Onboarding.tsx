import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, CircleAlert, FileText, Globe, HeartPulse, Link2, Lock, Paperclip, Pause, PenLine, PhoneCall, Play, Plus, Receipt, Smartphone, Store, Trash2, UserRound, X } from 'lucide-react';
import { framingFor, templateById, type Template } from './catalogue';
import { EnquiryToOutcome, ProductEmblem, Researcher } from './Stationery';
import { useTypedFindings } from './Craft';
import { brandFor } from './clientBrand';
import { Brand } from './Brand';
import { findingsFor, hostOf, inferName, kindOf, readSite, type FindingIcon, type SiteFinding, type SiteRead } from './discovery';
import { AppPreview, Experience } from './Experience';
import { Explore } from './Explore';
import { baseFacts, blankClient, capabilitiesFor, demoClientFor, keptTemplates, optionsFor, evidenceStrength, type Agency, type Client, type ClientFile, type Draft, type DraftStage, type Registration } from './model';
import { hasRun, savedTraces, type PlaygroundData } from './Playground';
import { agencyFromEmail, demoClient, sampleAccounts, sampleClient, sampleExtra } from './samples';
import { Dialog, FillDemo, TopbarFill, TopbarSlot, reduceMotion } from './ui';

export { surfaceNoun, TemplatePicker } from './Opportunity';

const steps: { stage: DraftStage[]; label: string }[] = [
  { stage: ['client', 'reading'], label: 'Client' }, { stage: ['extra'], label: 'Understanding' },
  { stage: ['opportunities'], label: 'Opportunities' }, { stage: ['save'], label: 'Preview' },
];
const order: DraftStage[] = ['client', 'reading', 'extra', 'opportunities', 'save'];

export function allowedStage(d: Draft, stage: DraftStage): boolean {
  if (stage === 'client') return true;
  if (!hostOf(d.client.website)) return false;
  if (stage === 'reading') return true;
  if (!d.client.site || !d.client.name.trim()) return false;
  if (stage === 'save') return keptTemplates(d).length > 0;
  return true;
}

export type SaveDetails = { method: 'google' | 'local' | 'workspace'; name: string; email: string; agency: string; owner: string; activeMs: number };
type Update = (patch: Partial<Draft> | ((d: Draft) => Partial<Draft>)) => void;
export type Go = (s: DraftStage, options?: { replace?: boolean }) => void;
type Props = {
  draft: Draft; agency: Agency; stage: DraftStage; setDraft: (fn: (d: Draft) => Draft) => void; go: Go; save: (details: SaveDetails) => void;
  /** “workspace” is an authenticated agency adding a client: the same journey, without registration. */
  variant?: 'onboarding' | 'workspace';
};

/** Measures elapsed time while this tab is visible, from timestamps. Hidden time isn't counted. */
function useElapsedTime(flush: (ms: number) => void, stage: DraftStage) {
  const since = useRef<number | null>(document.visibilityState === 'visible' ? Date.now() : null);
  const take = () => { if (since.current === null) return 0; const t = Date.now(), ms = t - since.current; since.current = t; return ms; };
  const pending = () => since.current === null ? 0 : Date.now() - since.current;
  useEffect(() => {
    const out = () => { const ms = take(); if (ms) flush(ms); };
    const vis = () => { if (document.visibilityState === 'hidden') { out(); since.current = null; } else since.current = Date.now(); };
    addEventListener('visibilitychange', vis); addEventListener('pagehide', out);
    return () => { removeEventListener('visibilitychange', vis); removeEventListener('pagehide', out); };
  }, []);
  const shown = useRef(stage);
  useEffect(() => { if (shown.current === stage) return; shown.current = stage; const ms = take(); if (ms) flush(ms); }, [stage]);
  return pending;
}

const capsOf = (d: Draft, t: Template) => d.caps[t.id] ?? capabilitiesFor(t, d.client);
const findingsOf = (c: Client) => c.findings ?? findingsFor(baseFacts(c));

export function Onboarding({ draft, stage, setDraft, go, save, variant = 'onboarding' }: Props) {
  const heading = useRef<HTMLDivElement>(null);
  const update: Update = patch => setDraft(d => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch), updatedAt: new Date().toISOString() }));
  const pending = useElapsedTime(ms => setDraft(d => ({ ...d, activeMs: (d.activeMs || 0) + ms })), stage);
  useEffect(() => {
    const h = heading.current?.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    window.scrollTo({ top: 0 });
  }, [stage]);
  useEffect(() => {
    if (stage === 'opportunities' && draft.firstValueMs === undefined) update(d => ({ firstValueMs: (d.activeMs || 0) + pending() }));
  }, [stage]);
  /** A double click on one step's button must not also press the next step's button in the same place. */
  const step = (s: DraftStage) => (e?: { detail?: number }) => { if ((e?.detail ?? 1) <= 1) go(s); };
  const current = steps.findIndex(s => s.stage.includes(stage));
  const updateClient = (patch: Partial<Client>) => update(d => ({ client: { ...d.client, ...patch } }));
  function back() {
    const prev = order[Math.max(0, order.indexOf(stage) - 1)];
    go(prev === 'reading' ? 'client' : prev);
  }
  return <main className={'onboarding stage-' + stage + (variant === 'workspace' ? ' in-workspace' : '')} ref={heading} id="main" tabIndex={-1}>
    {stage !== 'client' && <TopbarSlot>
      <div className="ob-bar">
        <button className="back" onClick={back}><ArrowLeft size={15}/> Back</button>
        <nav className="progress" aria-label="Progress"><ol>{steps.map((s, i) =>
          <li key={s.label} className={i < current ? 'done' : i === current ? 'current' : ''} aria-current={i === current ? 'step' : undefined}>
            <span className="dot" aria-hidden="true">{i < current ? <Check size={10}/> : null}</span>{s.label}</li>)}</ol></nav>
      </div>
    </TopbarSlot>}
    {stage === 'client' && <IntroStep draft={draft} update={update} go={go} variant={variant}/>}
    {stage === 'reading' && <ReadingStep draft={draft} updateClient={updateClient} back={() => go('client')} next={() => go('extra', { replace: true })}/>}
    {stage === 'extra' && <UnderstandingStep draft={draft} updateClient={updateClient} next={step('opportunities')} rewrite={website => { update(d => ({ client: { ...d.client, website, site: undefined, findings: undefined, nameEdited: d.client.nameEdited, sample: false } })); go('reading'); }}/>}
    {stage === 'opportunities' && <OpportunitiesStep draft={draft} update={update} pending={pending} next={step('save')} moreContext={() => go('extra')}/>}
    {stage === 'save' && <RevealStep draft={draft} update={update} pending={pending()} save={save} variant={variant}/>}
  </main>;
}

/* ---------- Introduction ---------- */

/** Logos from NitroStack’s own customer section on nitrostack.ai. They are NitroStack’s customers, credited to the technology.
 *  Heights equalise the visible marks optically (similar area, allowing for each file’s padding), not the image boxes. */
const nitroLogos = [
  ['honeyquote.svg', 'HoneyQuote', 15], ['my-coaching-place.svg', 'My Coaching Place', 15], ['baack.png', 'Baack', 19], ['konfhub.png', 'Konfhub', 40],
  ['devtron.png', 'Devtron', 21], ['nimrobo-ai.png', 'Nimrobo AI', 34], ['smart-post.png', 'Smart Post', 32], ['awl-consultores.png', 'AWL Consultores', 22],
] as const;

function IntroStep({ draft, update, go, variant }: { draft: Draft; update: Update; go: Go; variant: 'onboarding' | 'workspace' }) {
  const [website, setWebsite] = useState(draft.client.website);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  function persist(w: string, sample: boolean) {
    update(d => {
      const same = hostOf(w) === hostOf(d.client.website) && Boolean(d.client.sample) === sample;
      return same ? { client: { ...d.client, website: w } }
        : { client: { ...blankClient(), website: w, sample, createdAt: d.client.createdAt }, templateId: '', qStep: 0, estimates: {}, caps: {}, progress: {}, problems: {}, assembled: false, firstValueMs: undefined, firstRunMs: undefined, selected: undefined, playground: undefined, economicsSeen: undefined };
    });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    if (!website.trim()) return setError('Add your client’s website.');
    if (!hostOf(website)) return setError('That website doesn’t look right. Try something like clientname.com.');
    busy.current = true;
    go('reading');
  }
  const fill = () => { setWebsite(demoClient.website); setError(''); persist(demoClient.website, true); };
  function trySample() {
    if (busy.current) return;
    busy.current = true;
    setWebsite(sampleClient.website);
    persist(sampleClient.website, true);
    go('reading');
  }
  return <section className="st-intro">
    <div className="entry-bg" aria-hidden="true"/>
    <TopbarFill onFill={fill}/>
    {variant === 'onboarding' && <TopbarSample onSample={trySample}/>}
    <div className="st-hero">
      {variant === 'onboarding' && <Brand height={44} className="st-brand"/>}
      <h1>{variant === 'workspace' ? 'Who’s your next client?' : 'Sell AI solutions to your clients.'}</h1>
      <p className="st-sub">Enter a client’s website. Discover what you can build and sell.</p>
      {variant === 'onboarding' && <EnquiryToOutcome settled={settled}/>}
      <form className="st-form" onSubmit={submit} onFocusCapture={() => setSettled(true)} onPointerDown={() => setSettled(true)} noValidate>
        <label className="st-input"><span className="sr-only">Enter your client’s website</span><Globe size={18} aria-hidden="true"/>
          <input value={website} maxLength={300} inputMode="url" autoComplete="off" placeholder="Enter your client’s website" aria-invalid={Boolean(error)} aria-describedby={error ? 'st-err' : undefined}
            onChange={e => { setWebsite(e.target.value); setError(''); persist(e.target.value, false); }}/></label>
        {error && <p className="field-error" id="st-err" role="alert">{error}</p>}
        <button className="btn-primary st-cta">Find opportunities <ArrowRight size={19}/></button>
      </form>
      {variant === 'onboarding' && <p className="st-assure">No AI expertise or sign-up required to explore.</p>}
      {variant === 'workspace' && <button type="button" className="st-sample" onClick={trySample}>No client in mind? <span>Try a sample client.</span></button>}
    </div>
    {variant === 'onboarding' && <footer className="st-proof" aria-label="Trusted by">
      <p className="st-trusted">Trusted by <span className="st-trusted-src">· NitroStack customers</span></p>
      <LogoCarousel/>
    </footer>}
  </section>;
}

/** NitroStack’s customer logos, slowly moving, monochrome. The reel pauses under the pointer or keyboard focus, and its pause
 *  control (WCAG 2.2.2) stays out of sight until it receives keyboard focus. Static under reduced motion. */
function LogoCarousel() {
  const [paused, setPaused] = useState(false);
  const list = (hidden?: boolean) => <ul className="lc-track" aria-hidden={hidden || undefined}>{nitroLogos.map(([file, name, h]) => <li key={file}><img src={'brand/nitrostack-customers/' + file} alt={hidden ? '' : name} style={{ ['--h' as string]: h }} loading="lazy"/></li>)}</ul>;
  return <div className={'lc' + (paused ? ' paused' : '')}>
    <div className="lc-view">{list()}{list(true)}</div>
    <button type="button" className="lc-toggle reveal-on-focus" aria-pressed={paused} aria-label={paused ? 'Play logo carousel' : 'Pause logo carousel'} onClick={() => setPaused(!paused)}>{paused ? <Play size={12}/> : <Pause size={12}/>}</button>
  </div>;
}

/** The sample client, a small prototype utility in the top bar beside Fill demo data. */
function TopbarSample({ onSample }: { onSample: () => void }) {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => setEl(document.getElementById('topbar-fill')), []);
  return el ? createPortal(<button type="button" className="fill-demo topbar-fill-btn" onClick={onSample}><UserRound size={14} aria-hidden="true"/>Try a sample client</button>, el) : null;
}

/* ---------- Website analysis ---------- */

type Phase = 'read' | 'extract' | 'done';

function siteSummary(site?: SiteRead) {
  const read = site?.status === 'read' || site?.status === 'fictional';
  return { read, failed: Boolean(site) && !read };
}

/**
 * Website → information extraction → findings. A live read shows a scanning line while the page is fetched; a prepared
 * summary says so and never pretends to scan. The fragments that move are text the read actually returned.
 */
function ReadingStep({ draft, updateClient, next, back }: { draft: Draft; updateClient: (p: Partial<Client>) => void; next: () => void; back: () => void }) {
  const c = draft.client;
  const host = hostOf(c.website);
  const [retry, setRetry] = useState(0);
  const [phase, setPhase] = useState<Phase>('read');
  const moved = useRef(false);
  useEffect(() => {
    if (c.site) return;
    const controller = new AbortController();
    readSite(c.website, controller.signal, c.sample).then(site => updateClient({ site, ...(c.nameEdited ? {} : { name: inferName(site.status === 'read' || site.status === 'fictional' ? site : undefined, c.website) }) })).catch(() => {});
    return () => controller.abort();
  }, [c.website, Boolean(c.site), retry]);
  const { read, failed } = siteSummary(c.site);
  useEffect(() => {
    if (!read || moved.current) return;
    moved.current = true;
    next();
  }, [read]);
  const s = c.site;
  const prepared = Boolean(s?.prepared);
  const findings = read ? findingsOf(c).slice(0, 3) : [];
  const fragments = read ? [...(s?.headings ?? []), ...(s?.links ?? [])].filter(x => x.length < 46).slice(0, 3) : [];
  const lines = read ? [s?.title, ...(s?.headings ?? [])].filter((x): x is string => Boolean(x)).slice(0, 5) : [];
  return <section className="st-read" aria-live="polite">
    {!failed ? <div className={'rd phase-' + phase + (prepared ? ' prepared' : ' live')} role="status">
      <span className="sr-only">{!read ? `Reading ${host}` : `Read ${host}. Extracting what ${c.name || host} does.`}</span>
      <p className="rd-caption" aria-hidden="true">{!read ? <>Reading <strong>{host}</strong></> : prepared ? <>Using the prepared summary of <strong>{host}</strong></> : <>Extracting what matters from <strong>{host}</strong></>}</p>
      <div className="rd-scene" aria-hidden="true">
        <div className="rd-site">
          <div className="rd-chrome"><i/><i/><i/><span>{host}</span></div>
          <div className="rd-page">
            {lines.length ? lines.map((l, i) => <span key={i} className={'rd-text' + (fragments.includes(l) ? ' hit' : '')} style={{ ['--i' as string]: i }}>{l}</span>)
              : <><i className="rd-ph w1"/><i className="rd-ph w2"/><i className="rd-ph w3"/><i className="rd-ph w4"/><i className="rd-ph w2"/></>}
            {!prepared && <i className="rd-scan"/>}
          </div>
        </div>
        <div className="rd-flow">{fragments.map((f, i) => <span key={f} className="rd-frag" style={{ ['--i' as string]: i }}>{f}</span>)}</div>
        <ol className="rd-found">{[0, 1, 2].map(i => { const f = findings[i]; const Icon = f ? icons[f.icon] ?? PenLine : PenLine; return <li key={i} style={{ ['--i' as string]: i }} className={f ? 'has' : ''}>
          <span className="rd-ico"><Icon size={15}/></span><span className="rd-txt">{f ? f.title ?? f.text : ''}</span></li>; })}</ol>
      </div>
    </div> : <div className="proc-card" role="status">
      <div className="page-fail"><CircleAlert size={22}/></div>
      <h1>We couldn’t read {host}</h1>
      <p className="lede">{s!.error} You can add what you know instead.</p>
      <div className="actions center"><button className="btn-ghost lg" onClick={() => { updateClient({ site: undefined }); setRetry(r => r + 1); }}>Try again</button><button className="btn-primary lg" onClick={() => { if (!c.name.trim()) updateClient({ name: inferName(undefined, c.website) }); next(); }}>Continue <ArrowRight size={18}/></button></div>
      <button className="btn-link sm" onClick={back}>Change the website</button>
    </div>}
  </section>;
}

/* ---------- Client understanding ---------- */

const icons: Record<FindingIcon, typeof Store> = { business: Store, service: HeartPulse, quote: Receipt, catalogue: BookOpen, booking: PhoneCall, team: Smartphone, note: PenLine };

/** The three findings, typed once in reading order; each icon arrives as its point begins. */
function TypedFindings({ findings, memory }: { findings: SiteFinding[]; memory: string }) {
  const ty = useTypedFindings(memory, findings);
  return <ul className="st-findings typed">{findings.map((f, i) => { const Icon = icons[f.icon] ?? PenLine; return <li key={f.text} className={ty.started(i) ? 'on' : 'wait'}>
    <span className="st-f-ico" aria-hidden="true"><Icon size={18}/></span>
    <div><strong>{ty.title(i)}</strong>{f.title && <span>{ty.text(i)}</span>}</div></li>; })}</ul>;
}

function UnderstandingStep({ draft, updateClient, next, rewrite }: { draft: Draft; updateClient: (p: Partial<Client>) => void; next: (e?: { detail?: number }) => void; rewrite: (website: string) => void }) {
  const c = draft.client;
  const { read } = siteSummary(c.site);
  const all = useMemo(() => findingsOf(c), [c.site, c.findings, c.name]);
  const shown = all.slice(0, 3);
  const [editing, setEditing] = useState(false);
  const { strong } = useMemo(() => optionsFor(c), [c]);
  const strength = useMemo(() => evidenceStrength(c), [c]);
  const added = Boolean(c.note.trim() || c.files?.length || c.links?.length);
  const note = c.site?.prepared ? c.site.prepared : c.site?.status === 'fictional' ? 'Fictional example site' : read ? 'Read live from ' + hostOf(c.website) : '';
  return <section className="st-know">
    <div className="st-know-id"><span className="st-fav" aria-hidden="true">{(c.name || hostOf(c.website)).charAt(0).toUpperCase()}</span><span>{hostOf(c.website)}</span>{note && <span className="st-stamp">{note}{added ? ' · including what you added' : ''}</span>}</div>
    <h1>{read ? <>Here’s what we learned about {c.name}.</> : <>We couldn’t read {hostOf(c.website)}. What should we know about {c.name}?</>}</h1>
    <div className="st-findings-composition">{shown.length > 0 ? <TypedFindings findings={shown} memory={'onb:' + hostOf(c.website)}/>
      : <p className="st-empty">{read ? `The homepage didn’t say much about how ${c.name} works.` : 'Add a few lines about the business, a document or a link.'} What you add shapes the opportunities.</p>}
    {shown.length > 0 && <Researcher/>}</div>
    <div className="st-know-foot" style={{ ['--i' as string]: shown.length }}>
      <button type="button" className="st-edit" onClick={() => setEditing(true)}><PenLine size={14} aria-hidden="true"/> Edit or add information</button>
    </div>
    <div className="st-nudge" style={{ ['--i' as string]: shown.length + 1 }}>
      <p>{strength === 'strong' ? 'There’s an interesting opportunity here.' : strength === 'thin' ? 'The website says little, so treat this as a first idea. Add what you know to sharpen it.' : 'Nothing points clearly to one solution yet.'}</p>
      <button className="btn-primary st-cta" onClick={next}>{strong ? 'See what you can sell' : 'See the closest fits'} <ArrowRight size={19}/></button>
    </div>
    <FindingsEditor open={editing} onClose={() => setEditing(false)} client={c} findings={all} save={updateClient} rewrite={rewrite}/>
  </section>;
}

const readable = /^(text\/|application\/(json|csv))/;
const normalLink = (s: string) => { const v = s.trim(); return /^https?:\/\//i.test(v) ? v : 'https://' + v; };
const credential = /\b(password|passwd|api[ _-]?key|secret|token|bearer|private key|ssn)\b|sk-[a-z0-9]{8,}/i;
type EdTab = 'client' | 'found' | 'add';

/** One place to correct the client, see and correct each finding with its source, and add notes, files or links. Nothing changes until Save changes. */
function FindingsEditor({ open, onClose, client: c, findings, save, rewrite }: { open: boolean; onClose: () => void; client: Client; findings: SiteFinding[]; save: (p: Partial<Client>) => void; rewrite: (website: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<EdTab>('found');
  const [name, setName] = useState(c.name);
  const [website, setWebsite] = useState(c.website);
  const [items, setItems] = useState(findings);
  const [editAt, setEditAt] = useState(-1);
  const [note, setNote] = useState(c.note);
  const [files, setFiles] = useState<ClientFile[]>(c.files ?? []);
  const [links, setLinks] = useState<string[]>(c.links ?? []);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  // Layout effect: the editor's fresh state is in place before it is first painted.
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { setTab(findings.length ? 'found' : 'add'); setName(c.name); setWebsite(c.website); setItems(findings); setEditAt(-1); setNote(c.note); setFiles(c.files ?? []); setLinks(c.links ?? []); setError(''); setLink(''); setLinkOpen(false); d.showModal(); }
    if (!open && d.open) d.close();
  }, [open]);
  async function add(list: FileList | null) {
    if (!list) return;
    setError('');
    const out: ClientFile[] = [];
    for (const f of [...list].slice(0, 5)) {
      if (f.size > 5_000_000) { setError(f.name + ' is larger than 5 MB.'); continue; }
      const text = readable.test(f.type) || /\.(txt|md|csv)$/i.test(f.name) ? (await f.text()).slice(0, 8000) : undefined;
      out.push({ name: f.name, size: f.size, type: f.type || 'file', text });
    }
    setFiles(cur => [...cur.filter(x => !out.some(o => o.name === x.name)), ...out]);
  }
  function addLink(e?: FormEvent) {
    e?.preventDefault();
    if (!link.trim()) return;
    if (!hostOf(link)) return setError('That link doesn’t look right. Try something like docs.example.com/pricing.');
    const url = normalLink(link);
    setLinks(cur => [...cur.filter(l => l !== url), url].slice(0, 5));
    setLink(''); setError(''); setLinkOpen(false);
  }
  function submit() {
    if (!name.trim()) { setTab('client'); return setError('Add the client’s name.'); }
    if (!hostOf(website)) { setTab('client'); return setError('That website doesn’t look right. Try something like clientname.com.'); }
    const kept = items.map(f => ({ ...f, title: f.title?.trim() || undefined, text: f.text.trim() })).filter(f => f.text);
    const changed = JSON.stringify(kept) !== JSON.stringify(findings);
    save({ name: name.trim(), nameEdited: c.nameEdited || name.trim() !== c.name, ...(changed ? { findings: kept } : {}), note, files, links });
    onClose();
    if (hostOf(website) !== hostOf(c.website)) rewrite(website.trim());
  }
  const edit = (i: number, patch: Partial<SiteFinding>) => setItems(cur => cur.map((x, j) => j === i ? { ...x, ...patch, source: x.source.startsWith('Edited') ? x.source : 'Edited by you · ' + x.source } : x));
  const fill = () => { const s = sampleExtra(kindOf(baseFacts(c)), name || c.name); setNote(s.note); setFiles(cur => [...cur.filter(f => f.name !== s.file.name), s.file]); setLinks(cur => [...cur.filter(l => l !== s.link), s.link]); };
  const tabs: { id: EdTab; label: string }[] = [{ id: 'client', label: 'Client' }, { id: 'found', label: 'What we found' }, { id: 'add', label: 'Add information' }];
  const warn = credential.test(note);
  return <dialog ref={ref} className="ed2" aria-labelledby="ed2-title" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }}>
    {open && <div className="ed2-inner">
      <header className="ed2-head"><h2 id="ed2-title">Edit or add information</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={18}/></button></header>
      <div className="ed2-tabs" role="tablist" aria-label="Sections">{tabs.map(x => <button key={x.id} type="button" role="tab" id={'ed2-tab-' + x.id} aria-selected={tab === x.id} aria-controls={'ed2-panel-' + x.id} className={tab === x.id ? 'on' : ''} onClick={() => setTab(x.id)}>{x.label}{x.id === 'found' && <small>{items.length}</small>}</button>)}</div>
      <div className="ed2-panel" role="tabpanel" id={'ed2-panel-' + tab} aria-labelledby={'ed2-tab-' + tab}>
        {tab === 'client' && <div className="ed2-client">
          <label className="ed2-field"><span>Client name</span><input value={name} maxLength={100} onChange={e => { setName(e.target.value); setError(''); }}/></label>
          <label className="ed2-field"><span>Website</span><input value={website} maxLength={300} inputMode="url" onChange={e => { setWebsite(e.target.value); setError(''); }}/><small>Changing the website reads the new site again.</small></label>
        </div>}
        {tab === 'found' && <>
          {items.length ? <ol className="ed2-found">{items.map((f, i) => { const Icon = icons[f.icon] ?? PenLine; return <li key={i} className={editAt === i ? 'editing' : ''}>
            <span className="st-f-ico" aria-hidden="true"><Icon size={16}/></span>
            {editAt === i ? <div className="ed2-edit">
              <label className="ed2-field"><span>Title</span><input value={f.title ?? ''} maxLength={80} aria-label={'Finding ' + (i + 1) + ' title'} onChange={e => edit(i, { title: e.target.value })}/></label>
              <label className="ed2-field"><span>Detail</span><textarea rows={2} maxLength={300} value={f.text} aria-label={'Finding ' + (i + 1)} onChange={e => edit(i, { text: e.target.value })}/></label>
              <button type="button" className="btn-ghost sm" onClick={() => setEditAt(-1)}>Done</button>
            </div> : <div className="ed2-read"><strong>{f.title ?? f.text}</strong>{f.title && <span>{f.text}</span>}
              <small>{f.url ? <a href={f.url} target="_blank" rel="noreferrer noopener">{f.source}</a> : f.source}{i < 3 ? ' · shown' : ''}</small></div>}
            {editAt !== i && <div className="ed2-acts">
              <button type="button" className="icon-btn" aria-label={'Edit finding ' + (i + 1)} title="Edit" onClick={() => setEditAt(i)}><PenLine size={15}/></button>
              <button type="button" className="icon-btn" aria-label={'Remove finding ' + (i + 1)} title="Remove" onClick={() => { setItems(cur => cur.filter((_, j) => j !== i)); setEditAt(-1); }}><Trash2 size={15}/></button>
            </div>}
          </li>; })}</ol> : <p className="muted">No findings from the website. Add what you know under Add information.</p>}
          <p className="ed2-note">The first three appear on the summary. Sources open in a new tab.</p>
        </>}
        {tab === 'add' && <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); add(e.dataTransfer.files); }}>
          <div className="ed2-composer">
            <textarea rows={6} maxLength={2000} value={note} aria-label={'Notes about ' + (name || 'the client')} onChange={e => setNote(e.target.value)} placeholder={`What else should we know about ${name || 'this client'}? For example, how enquiries are handled today.`}/>
            {linkOpen && <form className="ed-link" onSubmit={addLink} noValidate><input autoFocus value={link} maxLength={300} inputMode="url" placeholder="docs.example.com/pricing" aria-label="Link" onChange={e => { setLink(e.target.value); setError(''); }}/><button type="submit" className="btn-ghost sm" disabled={!link.trim()}>Add link</button></form>}
            <div className="ed-tools">
              <button type="button" className="tool-text" onClick={() => fileInput.current?.click()} aria-label="Attach a document"><Paperclip size={15} aria-hidden="true"/> Attach</button>
              <button type="button" className={'tool-text' + (linkOpen ? ' on' : '')} aria-label="Include a link" aria-expanded={linkOpen} onClick={() => setLinkOpen(!linkOpen)}><Link2 size={15} aria-hidden="true"/> Link</button>
              <input ref={fileInput} type="file" multiple hidden aria-label="Choose files" onChange={(e: ChangeEvent<HTMLInputElement>) => { add(e.target.files); e.target.value = ''; }}/>
              <span className="spacer"/>
              <FillDemo onFill={fill} className="quiet"/>
            </div>
          </div>
          {(files.length > 0 || links.length > 0) && <ul className="attached">
            {files.map(f => <li key={f.name}><FileText size={14} aria-hidden="true"/><span>{f.name}{f.sample ? ' · sample' : ''}</span><button type="button" className="icon-btn" aria-label={'Remove ' + f.name} onClick={() => setFiles(cur => cur.filter(x => x.name !== f.name))}><X size={14}/></button></li>)}
            {links.map(l => <li key={l}><Link2 size={14} aria-hidden="true"/><span>{l.replace(/^https?:\/\//, '')}</span><button type="button" className="icon-btn" aria-label={'Remove ' + l} onClick={() => setLinks(cur => cur.filter(x => x !== l))}><X size={14}/></button></li>)}
          </ul>}
          <p className={'ed-warn' + (warn ? ' alert' : '')} role={warn ? 'alert' : undefined}><Lock size={13} aria-hidden="true"/>{warn ? 'This looks like a credential. Remove it: don’t share passwords, keys or confidential client information here.' : 'Don’t include passwords, keys or confidential client information. Files are read in this browser and links aren’t opened.'}</p>
        </div>}
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <footer className="ed2-foot"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn-primary" onClick={submit}>Save changes</button></footer>
    </div>}
  </dialog>;
}

/* ---------- Opportunities ---------- */

const firstSentence = (x: string) => (x.match(/^.*?[.!?](\s|$)/)?.[0] ?? x).trim();
const lowerFirst = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/**
 * One opportunity at a time: a horizontal picker, one sentence, the application’s starting state, and three actions whose
 * emphasis follows what the person has done: experience it, then understand why, then continue.
 */
function OpportunitiesStep({ draft, update, pending, next, moreContext }: { draft: Draft; update: Update; pending: () => number; next: (e?: { detail?: number }) => void; moreContext: () => void }) {
  const c = draft.client;
  const { options, strong } = useMemo(() => optionsFor(c), [c]);
  const thin = useMemo(() => evidenceStrength(c) === 'thin', [c]);
  const ids = options.map(m => m.template.id);
  const shownIds = templateById(draft.templateId) && !ids.includes(draft.templateId) ? [...ids, draft.templateId] : ids;
  const [explore, setExplore] = useState(false);
  const [full, setFull] = useState(false);
  const win = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = templateById(draft.templateId) ? draft.templateId : ids[0];
    if (id && (id !== draft.templateId || draft.selected?.length !== 1 || draft.selected[0] !== id)) update({ templateId: id, selected: [id] });
  }, []);
  const t = templateById(draft.templateId) ?? templateById(ids[0]);
  if (!t) return null;
  const show = (id: string) => { if (id !== draft.templateId) update({ templateId: id, selected: [id] }); };
  const caps = capsOf(draft, t);
  const frame = framingFor(t, caps);
  const saved = draft.playground?.[t.id];
  const tried = savedTraces(saved).some(tr => !tr.failed && tr.steps.some(step => step.status === 'ok'));
  const whySeen = Boolean(draft.progress?.[t.id]?.viewed?.includes('how'));
  const focus = !tried ? 'experience' : !whySeen ? 'why' : 'continue';
  const demo = demoClientFor(c);
  const markWhy = () => { update(d => { const p = d.progress?.[t.id] ?? { viewed: [], done: [] }; return p.viewed.includes('how') ? {} : { progress: { ...d.progress, [t.id]: { ...p, viewed: [...p.viewed, 'how'] } } }; }); };
  const btn = (k: typeof focus) => (focus === k ? 'btn-primary' : 'btn-ghost') + ' st-act';
  return <section className="st-opp" style={{ ['--hue' as string]: t.hue }}>
    <h1>{strong ? <>Here’s what you could offer {c.name}.</> : <>The closest fits for {c.name}.</>}</h1>
    {!strong ? <p className="st-opp-note">Nothing on the website points clearly to one solution, so confirm the need with {c.name} first. <button type="button" className="btn-link sm" onClick={moreContext}>Edit or add information</button></p>
      : thin && <p className="st-opp-note">The website says little about this, so confirm the need with {c.name} first. <button type="button" className="btn-link sm" onClick={moreContext}>Edit or add information</button></p>}
    <div className="st-pick" role="radiogroup" aria-label="Opportunities">
      {shownIds.map(id => { const tt = templateById(id)!; const on = id === t.id; return <button key={id} type="button" role="radio" aria-checked={on} className={'st-opt' + (on ? ' on' : '')} tabIndex={on ? 0 : -1} onKeyDown={e => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const at = shownIds.indexOf(id), target = e.key === 'Home' ? 0 : e.key === 'End' ? shownIds.length - 1 : (at + (e.key === 'ArrowRight' ? 1 : -1) + shownIds.length) % shownIds.length;
        show(shownIds[target]);
        const buttons = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=radio]');
        buttons?.[target]?.focus();
      }} onClick={() => show(id)}>{framingFor(tt, capsOf(draft, tt)).name}</button>; })}
    </div>
    <div className="st-showcase" key={t.id}>
      <div className="st-product-copy">
        <h2>{frame.name}</h2>
        <p className="st-what">For {c.name}, {lowerFirst(firstSentence(frame.outcome))}</p>
        <div className="st-actions">
          <button type="button" className={btn('experience')} onClick={() => setFull(true)}><Play size={15} aria-hidden="true"/> Experience the product</button>
          <button type="button" className={btn('why')} onClick={() => setExplore(true)}>Why this solution?</button>
        </div>
      </div>
      <div className="st-preview">
        <AppPreview t={t} client={demo} clientName={c.name} caps={caps} windowRef={win}/>
        <button type="button" className="st-preview-hit" onClick={() => setFull(true)} aria-label={'Experience the ' + frame.name}><span className="st-preview-hint" aria-hidden="true"><Play size={14}/> Explore the product</span></button>
      </div>
    </div>
    <div className="st-continue"><button type="button" className={btn('continue')} onClick={next}>Continue <ArrowRight size={18} aria-hidden="true"/></button></div>
    <Experience open={full} onClose={() => setFull(false)} t={t} client={demo} clientName={c.name} caps={caps} saved={saved} origin={() => win.current?.getBoundingClientRect()}
      onSave={s => update(d => ({ playground: { ...d.playground, [t.id]: s } }))}
      onRun={() => { if (draft.firstRunMs === undefined) update(d => d.firstRunMs === undefined ? { firstRunMs: (d.activeMs || 0) + pending() } : {}); }}/>
    <Explore open={explore} onClose={() => setExplore(false)} onExplored={markWhy} client={c} t={t} caps={caps} onCaps={next => update(d => ({ caps: { ...d.caps, [t.id]: next } }))}
      problem={draft.problems?.[t.id] || undefined} onAlternative={id => show(id)}/>
  </section>;
}

/* ---------- Final reveal ---------- */

function RevealStep({ draft, update, pending, save, variant }: { draft: Draft; update: Update; pending: number; save: (d: SaveDetails) => void; variant: 'onboarding' | 'workspace' }) {
  const c = draft.client;
  const reg = draft.registration;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = (draft.activeMs || 0) + pending;
  const t = templateById(keptTemplates(draft)[0])!;
  const caps = capsOf(draft, t);
  const name = framingFor(t, caps).name;
  const saved = draft.playground?.[t.id];
  const demo = demoClientFor(c);
  const x = { t, client: demo, caps, approval: true };
  const data = saved?.data as PlaygroundData | undefined;
  const ran = hasRun(saved);
  const setReg = (patch: Partial<Registration>) => update(d => ({ registration: { step: 'account', name: '', email: '', agency: '', owner: '', ...d.registration, ...patch } }));
  function finish(method: SaveDetails['method']) {
    if (busy) return;
    setBusy(true);
    const r = draft.registration;
    save({ method, name: r?.name ?? '', email: r?.email ?? '', agency: r?.agency ?? '', owner: r?.owner ?? '', activeMs: active });
  }
  const primary = () => variant === 'workspace' ? finish('workspace') : setOpen(true);
  return <section className="st-reveal" style={{ ['--hue' as string]: t.hue }}>
    <h1>Your first AI solution preview is ready.</h1>
    <div className="rv-object"><ProductEmblem t={t} caps={caps} ran={ran} client={c.name} accent={brandFor(c.website)?.primary}/>
      {!ran && <span className="rv-prepared">Prepared preview · not run</span>}</div>
    <div className="rv-copy">
      <p className="rv-id"><strong>{c.name}</strong> · {name}</p>
      <p className="rv-line">Now, make it client-ready.</p>
      <button className="btn-primary st-cta" disabled={busy} aria-busy={busy} onClick={primary}>Continue with this opportunity <ArrowRight size={19}/></button>
      <p className="st-assure">{variant === 'workspace' ? 'Save it to refine, prepare and sell it to your client.' : 'Sign in to refine, prepare and sell it to your client.'}</p>
    </div>
    {variant === 'onboarding' && <Dialog open={open} onClose={() => setOpen(false)} closable className="signin" title={!reg ? 'Sign in to continue' : reg.step === 'details' ? 'One last thing' : 'Choose an account'}>
      <div className="g-step" key={!reg ? 'start' : reg.step}>{!reg ? <div className="g-start">
        <p className="muted">Keep {c.name}, what you learned, the {name} and everything you tried, then refine, prepare and sell it.</p>
        <button className="btn-google xl block" onClick={() => setReg({ step: 'account' })}><GoogleMark/> Continue with Google</button>
        <button className="btn-link sm" disabled={busy} onClick={() => finish('local')}>Save in this browser without an account</button>
        <p className="fine">Prototype sign-in: nothing is sent to Google. Everything stays in this browser.</p>
      </div> : reg.step !== 'details' ? <Account reg={reg} setReg={setReg}/> : <Details reg={reg} setReg={setReg} busy={busy} finish={() => finish('google')}/>}</div>
    </Dialog>}
  </section>;
}

function Account({ reg, setReg }: { reg?: Registration; setReg: (p: Partial<Registration>) => void }) {
  const [other, setOther] = useState(Boolean(reg?.email && !sampleAccounts.some(a => a.email === reg.email)));
  const [error, setError] = useState('');
  const choose = (name: string, email: string, agency: string) => setReg({ step: 'details', name, email, owner: name, agency: agency || agencyFromEmail(email) });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!reg?.name?.trim()) return setError('Add your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(reg.email ?? '')) return setError('That email doesn’t look right.');
    choose(reg.name.trim(), reg.email.trim(), '');
  }
  return <div className="g-chooser">
    <p className="sim-label">Simulated Google sign-in · prototype only</p>
    {!other ? <>
      <button type="button" className="g-account" onClick={() => choose(sampleAccounts[0].name, sampleAccounts[0].email, sampleAccounts[0].agency)}>
        <span className="avatar">{sampleAccounts[0].name[0]}</span><span><strong>{sampleAccounts[0].name}</strong><small>{sampleAccounts[0].email} · fictional</small></span><ArrowRight size={16}/>
      </button>
      <button type="button" className="g-account ghost" onClick={() => setOther(true)}><span className="avatar empty" aria-hidden="true"><Plus size={16}/></span><span><strong>Use another account</strong></span></button>
    </> : <form onSubmit={submit} className="g-form" noValidate>
      <label className="mini-field"><span>Your name</span><input autoFocus value={reg?.name ?? ''} maxLength={80} onChange={e => { setReg({ name: e.target.value }); setError(''); }}/></label>
      <label className="mini-field"><span>Email</span><input type="email" value={reg?.email ?? ''} maxLength={120} onChange={e => { setReg({ email: e.target.value }); setError(''); }}/></label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="actions"><button className="btn-primary">Continue</button><FillDemo count={sampleAccounts.length} onFill={i => setReg({ name: sampleAccounts[i].name, email: sampleAccounts[i].email })}/><button type="button" className="btn-link" onClick={() => setOther(false)}>Back</button></div>
    </form>}
  </div>;
}

function Details({ reg, setReg, busy, finish }: { reg: Registration; setReg: (p: Partial<Registration>) => void; busy: boolean; finish: () => void }) {
  const [error, setError] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!reg.agency.trim()) return setError('Add your agency’s name.');
    finish();
  }
  return <form onSubmit={submit} className="g-form" noValidate>
    <p className="muted">Signed in as {reg.email} <small>(simulated)</small>. We’ve filled in what we could.</p>
    <label className="mini-field"><span>Agency name</span><input autoFocus value={reg.agency} maxLength={80} onChange={e => { setReg({ agency: e.target.value }); setError(''); }} placeholder="Alder Studio"/></label>
    <label className="mini-field"><span>Owner’s name</span><input value={reg.owner} maxLength={80} onChange={e => setReg({ owner: e.target.value })}/></label>
    {error && <p className="field-error" role="alert">{error}</p>}
    <div className="actions"><button className="btn-primary lg" disabled={busy}>Continue to the project <ArrowRight size={16}/></button>
      <button type="button" className="btn-link" onClick={() => setReg({ step: 'account' })}>Change account</button></div>
  </form>;
}

export function GoogleMark() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>;
}

