import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleAlert, FileText, Link2, Minus, PenLine, Upload, X } from 'lucide-react';
import { enabledCapabilities, framingFor, templateById, type Template } from './catalogue';
import { hostOf, isObserved, kindLabel, kindOf, rank, readSite, siteFindings, siteSource, type SiteRead } from './discovery';
import { Earnings } from './Earnings';
import { answerAt, demoAnswer, questionAt, questionCount, type Option, type Question } from './intake';
import { baseFacts, blankClient, builderFor, capabilitiesFor, demoClientFor, estimateFor, formatDuration, optionsFor, type Agency, type Client, type ClientFile, type Draft, type DraftStage, type Registration } from './model';
import { emptyProgress, Opportunities } from './Opportunity';
import { Demo } from './Demo';
import { economics, usd } from './pricing';
import { agencyFromEmail, sampleAccounts, sampleClients, sampleExtra } from './samples';
import { WalkthroughVideo } from './Video';
import { Dialog, Dock, FillDemo, TopbarSlot, WeKanMark, reduceMotion } from './ui';

export { surfaceNoun, TemplatePicker } from './Opportunity';

const steps: { stage: DraftStage[]; label: string }[] = [
  { stage: ['client', 'reading'], label: 'Client' }, { stage: ['extra', 'questions'], label: 'Questions' },
  { stage: ['opportunities'], label: 'Opportunities' }, { stage: ['preview'], label: 'Preview' }, { stage: ['economics'], label: 'Economics' }, { stage: ['save'], label: 'Review' },
];

export function allowedStage(d: Draft, stage: DraftStage): boolean {
  if (stage === 'client') return true;
  if (!d.client.name.trim() || !hostOf(d.client.website)) return false;
  if (stage === 'reading') return true;
  if (!d.client.site) return false;
  if (stage === 'preview' || stage === 'economics') return Boolean(templateById(d.templateId));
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
const estimateOf = (d: Draft, t: Template, agency: Agency) => d.estimates[t.id] ?? estimateFor(t, d.client, agency);
const nounOf = (d: Draft, t: Template) => framingFor(t, capsOf(d, t)).noun;

export function Onboarding({ draft, agency, stage, setDraft, go, save, variant = 'onboarding' }: Props) {
  const heading = useRef<HTMLDivElement>(null);
  const update: Update = patch => setDraft(d => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch), updatedAt: new Date().toISOString() }));
  const pending = useElapsedTime(ms => setDraft(d => ({ ...d, activeMs: (d.activeMs || 0) + ms })), stage);
  useEffect(() => {
    const h = heading.current?.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    window.scrollTo({ top: 0 });
  }, [stage, stage === 'questions' ? draft.qStep : 0]);
  useEffect(() => {
    if (stage === 'opportunities' && draft.firstValueMs === undefined) update(d => ({ firstValueMs: (d.activeMs || 0) + pending() }));
    if (stage === 'economics' && !draft.economicsSeen) update({ economicsSeen: true });
  }, [stage]);
  const current = steps.findIndex(s => s.stage.includes(stage));
  const updateClient = (patch: Partial<Client>) => update(d => ({ client: { ...d.client, ...patch } }));
  const answers = draft.client.answers ?? {};
  function back() {
    if (stage === 'questions' && draft.qStep > 0) return update({ qStep: draft.qStep - 1 });
    if (stage === 'questions') return go('extra');
    if (stage === 'extra') return go('client');
    if (stage === 'opportunities') { update({ qStep: Math.max(0, Object.keys(answers).length - 1) }); return go('questions'); }
    const order: DraftStage[] = ['client', 'reading', 'extra', 'questions', 'opportunities', 'preview', 'economics', 'save'];
    let prev = order[Math.max(0, order.indexOf(stage) - 1)];
    if (stage === 'save' && !templateById(draft.templateId)) prev = 'opportunities';
    go(prev);
  }
  return <main className={'onboarding stage-' + stage + (variant === 'workspace' ? ' in-workspace' : '')} ref={heading} id="main" tabIndex={-1}>
    {stage !== 'client' && stage !== 'reading' && <TopbarSlot>
      <div className="ob-bar">
        <button className="back" onClick={back}><ArrowLeft size={15}/> Back</button>
        <nav className="progress" aria-label="Progress"><ol>{steps.map((s, i) =>
          <li key={s.label} className={i < current ? 'done' : i === current ? 'current' : ''} aria-current={i === current ? 'step' : undefined}>
            <span className="dot" aria-hidden="true">{i < current ? <Check size={10}/> : null}</span>{s.label}</li>)}</ol></nav>
      </div>
    </TopbarSlot>}
    {stage === 'client' && <ClientStep draft={draft} update={update} go={go} variant={variant}/>}
    {stage === 'reading' && <ReadingStep draft={draft} updateClient={updateClient} back={() => go('client')} next={() => go('extra', { replace: true })}/>}
    {stage === 'extra' && <ExtraStep draft={draft} updateClient={updateClient} next={() => { update({ qStep: 0 }); go('questions'); }}/>}
    {stage === 'questions' && <QuestionStep draft={draft} update={update} done={() => go('opportunities')}/>}
    {stage === 'opportunities' && <OpportunitiesStep draft={draft} agency={agency} update={update} next={() => go('preview')} economicsNow={() => go('economics')} moreContext={() => go('extra')}/>}
    {stage === 'preview' && <PreviewStep draft={draft} next={() => go('economics')}/>}
    {stage === 'economics' && <EconomicsStep draft={draft} agency={agency} update={update} next={() => go('save')}/>}
    {stage === 'save' && <SaveStep draft={draft} agency={agency} update={update} pending={pending()} save={save} variant={variant}/>}
  </main>;
}

function ClientStep({ draft, update, go, variant }: { draft: Draft; update: Update; go: Go; variant: 'onboarding' | 'workspace' }) {
  const [name, setName] = useState(draft.client.name);
  const [website, setWebsite] = useState(draft.client.website);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const resumed = draft.client.name || draft.client.website;
  function persist(n: string, w: string, sample?: boolean) {
    update(d => {
      const same = hostOf(w) === hostOf(d.client.website);
      return same ? { client: { ...d.client, name: n, website: w, ...(sample !== undefined ? { sample } : {}) } }
        : { client: { ...blankClient(), name: n, website: w, sample: Boolean(sample), createdAt: d.client.createdAt }, templateId: '', qStep: 0, estimates: {}, caps: {}, progress: {}, problems: {}, assembled: false, firstValueMs: undefined, economicsSeen: undefined };
    });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    if (!name.trim() && !hostOf(website)) return setError('Add your client’s name and website.');
    if (!name.trim()) return setError('Add your client’s name.');
    if (!hostOf(website)) return setError('That website doesn’t look right. Try something like clientname.com.');
    busy.current = true;
    go('reading');
  }
  const fill = (i: number) => { const s = sampleClients[i]; setName(s.name); setWebsite(s.website); setError(''); persist(s.name, s.website, Boolean('illustrative' in s && s.illustrative)); };
  function showcase() {
    if (busy.current) return;
    busy.current = true;
    fill(0);
    go('reading');
  }
  return <section className="entry">
    <div className="entry-bg" aria-hidden="true"><i className="orb a"/><i className="orb b"/><i className="orb c"/><i className="orb d"/></div>
    {variant === 'onboarding' && <div className="entry-brand"><WeKanMark size={30}/><span>WeKan <b>AI Kit</b></span></div>}
    <div className="entry-copy">
      <h1>{variant === 'workspace' ? 'Who’s your next client?' : 'Start selling AI solutions to your clients.'}</h1>
      <p className="lede">Add a client and see what you could sell them.</p>
    </div>
    <form className="entry-box" onSubmit={submit} noValidate>
      <label className="input-field"><span>Client name</span><input value={name} maxLength={100} autoComplete="off" placeholder="Medline" aria-invalid={Boolean(error) && !name.trim()} onChange={e => { setName(e.target.value); setError(''); persist(e.target.value, website); }}/></label>
      <label className="input-field"><span>Client website</span><input value={website} maxLength={300} inputMode="url" autoComplete="off" placeholder="medline.com" aria-invalid={Boolean(error) && !hostOf(website)} onChange={e => { setWebsite(e.target.value); setError(''); persist(name, e.target.value, false); }}/></label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn-primary xl block">Find opportunities <ArrowRight size={20}/></button>
    </form>
    <div className="entry-foot">
      <FillDemo count={sampleClients.length} onFill={fill}/>
      {variant === 'onboarding' && <button type="button" className="showcase-link" onClick={showcase}>Don’t have a client in mind? <b>See how it works <ArrowRight size={14} aria-hidden="true"/></b></button>}
      {draft.client.sample && hostOf(website) === 'medline.com' && <span className="resume-note">Illustrative scenario with synthetic data. Not Medline’s actual requirements.</span>}
      {resumed && !draft.client.sample && <span className="resume-note">Your progress is saved in this browser.</span>}
    </div>
  </section>;
}

function siteSummary(site?: SiteRead) {
  const read = site?.status === 'read' || site?.status === 'fictional';
  return { read, failed: Boolean(site) && !read };
}

type Phase = 'render' | 'scan' | 'done';

/** An abstract homepage: [kind, x, y, width, height] in percent of the page body. */
const pageBlocks: [string, number, number, number, number][] = [
  ['logo', 5, 6, 14, 6], ['link', 58, 7.5, 9, 3], ['link', 70, 7.5, 9, 3], ['link', 82, 7.5, 12, 3],
  ['title', 5, 20, 58, 8], ['title', 5, 31, 44, 8], ['line', 5, 44, 52, 3], ['line', 5, 50, 40, 3], ['cta', 5, 58, 20, 7],
  ['img', 68, 20, 27, 45],
  ['card', 5, 74, 27, 19], ['card', 36.5, 74, 27, 19], ['card', 68, 74, 27, 19],
];

/** The website read, shown as a page being scanned. It finishes only when the real read has; the pauses just keep it readable. */
function ReadingStep({ draft, updateClient, next, back }: { draft: Draft; updateClient: (p: Partial<Client>) => void; next: () => void; back: () => void }) {
  const c = draft.client;
  const host = hostOf(c.website);
  const [retry, setRetry] = useState(0);
  const [phase, setPhase] = useState<Phase>('render');
  const moved = useRef(false);
  useEffect(() => {
    if (c.site) return;
    const controller = new AbortController();
    readSite(c.website, controller.signal, c.sample).then(site => updateClient({ site })).catch(() => {});
    return () => controller.abort();
  }, [c.website, Boolean(c.site), retry]);
  const { read, failed } = siteSummary(c.site);
  useEffect(() => {
    if (!read) { setPhase('render'); return; }
    const quick = reduceMotion();
    const ids = [window.setTimeout(() => setPhase('scan'), quick ? 0 : 500), window.setTimeout(() => setPhase('done'), quick ? 50 : 2600)];
    return () => ids.forEach(clearTimeout);
  }, [read, retry]);
  useEffect(() => {
    if (phase !== 'done' || moved.current) return;
    const id = window.setTimeout(() => { moved.current = true; next(); }, reduceMotion() ? 300 : 850);
    return () => clearTimeout(id);
  }, [phase]);
  const s = c.site;
  return <section className="processing" aria-live="polite">
    <div className="entry-bg" aria-hidden="true"><i className="orb a"/><i className="orb b"/><i className="orb c"/><i className="orb d"/></div>
    {!failed ? <div className="scan" role="status">
      <span className="sr-only">{phase === 'done' ? `Finished reading ${host}` : `Reading ${host}`}</span>
      <div className={'scanner phase-' + phase} aria-hidden="true">
        <i className="scan-glow"/>
        <div className="scan-page">
          <div className="scan-bar"><i/><i/><i/><span/></div>
          <div className="scan-body">
            {pageBlocks.map(([k, x, y, w, h], i) => <i key={i} className={'blk ' + k} style={{ ['--x' as string]: x + '%', ['--y' as string]: y + '%', ['--w' as string]: w + '%', ['--h' as string]: h + '%', ['--i' as string]: i, ['--d' as string]: Math.round(480 + y * 12) + 'ms' }}/>)}
            <i className="beam"/>
          </div>
        </div>
        <span className="scan-done"><Check size={30} strokeWidth={2.6}/></span>
      </div>
    </div> : <div className="proc-card" role="status">
      <div className="page-fail"><CircleAlert size={22}/></div>
      <h1>We couldn’t read {host}</h1>
      <p className="lede">{s!.error} Tell us a little instead.</p>
      <div className="actions center"><button className="btn-ghost lg" onClick={() => { updateClient({ site: undefined }); setRetry(r => r + 1); }}>Try again</button><button className="btn-primary lg" onClick={next}>Continue <ArrowRight size={18}/></button></div>
      <button className="btn-link sm" onClick={back}>Change the website</button>
    </div>}
  </section>;
}

function QuestionStep({ draft, update, done }: { draft: Draft; update: Update; done: () => void }) {
  const c = draft.client;
  const facts = useMemo(() => baseFacts(c), [c.site, c.note, c.files, c.name, c.told]);
  const answers = c.answers ?? {};
  const step = Math.min(draft.qStep, Object.keys(answers).length);
  const q = questionAt(facts, answers, step);
  const existing = q ? answers[q.id] : undefined;
  const [choice, setChoice] = useState(existing ?? '');
  const [custom, setCustom] = useState(existing?.startsWith('custom:') ? existing.slice(7) : '');
  const busy = useRef(false);
  useEffect(() => { setChoice(existing ?? ''); setCustom(existing?.startsWith('custom:') ? existing.slice(7) : ''); busy.current = false; }, [q?.id, step]);
  useEffect(() => { if (!q) done(); }, [q?.id]);
  if (!q) return null;
  const value = choice === 'custom' ? (custom.trim() ? 'custom:' + custom.trim() : '') : choice;
  function submit() {
    if (!value || busy.current) return;
    busy.current = true;
    const nextAnswers = answerAt(answers, step, q!.id, value);
    const following = questionAt(facts, nextAnswers, step + 1);
    update(d => ({ client: { ...d.client, answers: nextAnswers }, qStep: following ? step + 1 : step }));
    if (!following) done();
  }
  const pick = (o: Option) => setChoice(o.id);
  const total = questionCount(facts, answers, step, value);
  return <section className="question-stage">
    <div className="q-main">
      <div className="q-card" key={q.id}>
        <div className="q-count">
          <span>{total === 1 ? 'One question' : `Question ${step + 1} of ${total}`}</span>
          {total > 1 && <span className="q-steps" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i < step ? 'done' : i === step ? 'now' : ''}/>)}</span>}
        </div>
        {q.lead && <p className="q-lead">{q.lead}</p>}
        <h1><Emphasis q={q} name={c.name}/></h1>
        <div className="q-options" role="radiogroup" aria-label={q.prompt}>
          {q.options.map(o => <button key={o.id} type="button" role="radio" aria-checked={choice === o.id} className={'q-option' + (o.unsure ? ' unsure' : '')} onClick={() => pick(o)}>
            <span className="q-check" aria-hidden="true">{choice === o.id && <Check size={13}/>}</span>
            <span>{o.label}</span>
          </button>)}
          {q.custom && <div className={'q-option custom' + (choice === 'custom' ? ' on' : '')}>
            <span className="q-check" aria-hidden="true">{choice === 'custom' && <Check size={13}/>}</span>
            <input value={custom} maxLength={200} placeholder="Something else…" aria-label="Your own answer" onFocus={() => setChoice('custom')} onChange={e => { setCustom(e.target.value); setChoice('custom'); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}/>
          </div>}
        </div>
        <div className="q-actions"><FillDemo onFill={() => setChoice(demoAnswer(facts, answers, q))}/></div>
      </div>
      <Dock><button className="btn-primary xl" disabled={!value} onClick={submit}>Continue <ArrowRight size={20}/></button></Dock>
    </div>
  </section>;
}

/** The question with the client's name and its key phrase given weight. */
function Emphasis({ q, name }: { q: Question; name: string }) {
  const marks = [name.trim(), q.em].filter((x): x is string => Boolean(x));
  if (!marks.length) return <>{q.prompt}</>;
  const parts = q.prompt.split(new RegExp('(' + marks.map(m => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'i'));
  return <>{parts.map((p, i) => p.toLowerCase() === name.trim().toLowerCase() ? <b key={i} className="q-name">{p}</b> : q.em && p.toLowerCase() === q.em.toLowerCase() ? <em key={i} className="q-em">{p}</em> : p)}</>;
}

const readable = /^(text\/|application\/(json|csv))/;
const normalLink = (s: string) => { const v = s.trim(); return /^https?:\/\//i.test(v) ? v : 'https://' + v; };

function ExtraStep({ draft, updateClient, next }: { draft: Draft; updateClient: (p: Partial<Client>) => void; next: () => void }) {
  const c = draft.client;
  const files = c.files ?? [];
  const links = c.links ?? [];
  const [open, setOpen] = useState<'' | 'note' | 'link'>(c.note.trim() ? 'note' : '');
  const [drag, setDrag] = useState(false);
  const [link, setLink] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const { read } = siteSummary(c.site);
  const findings = useMemo(() => read ? siteFindings(baseFacts(c)) : [], [c.site, c.name]);
  const [more, setMore] = useState(false);
  async function add(list: FileList | null) {
    if (!list) return;
    setError('');
    const out: ClientFile[] = [];
    for (const f of [...list].slice(0, 5)) {
      if (f.size > 5_000_000) { setError(f.name + ' is larger than 5 MB.'); continue; }
      const text = readable.test(f.type) || /\.(txt|md|csv)$/i.test(f.name) ? (await f.text()).slice(0, 8000) : undefined;
      out.push({ name: f.name, size: f.size, type: f.type || 'file', text });
    }
    updateClient({ files: [...files.filter(x => !out.some(o => o.name === x.name)), ...out] });
  }
  function addLink(e?: FormEvent) {
    e?.preventDefault();
    if (!link.trim()) return;
    if (!hostOf(link)) return setError('That link doesn’t look right. Try something like docs.example.com/pricing.');
    const url = normalLink(link);
    updateClient({ links: [...links.filter(l => l !== url), url].slice(0, 5) });
    setLink(''); setError(''); setOpen('');
  }
  const fill = () => { const s = sampleExtra(kindOf(baseFacts(c)), c.name); setOpen('note'); updateClient({ note: s.note, files: [...files.filter(f => f.name !== s.file.name), s.file], links: [...links.filter(l => l !== s.link), s.link] }); };
  const has = Boolean(c.note.trim() || files.length || links.length);
  return <section className="extra-stage" onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={e => { if (e.currentTarget === e.target) setDrag(false); }} onDrop={e => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
    <div className="q-main">
      <h1>{read ? <>We’ve got a good understanding of {c.name}.</> : <><span className="h-lead">We couldn’t read {hostOf(c.website)}.</span> What should we know about {c.name}?</>}</h1>
      {c.site?.prepared && <p className="q-sub">Illustrative sample page, prepared for this demo.</p>}
      {findings.length > 0 && <div className="findings">
        <ul>{findings.slice(0, 3).map(f => <li key={f}><Check size={15} aria-hidden="true"/>{f}</li>)}</ul>
        {findings.length > 3 && <>
          <button type="button" className="see-more" aria-expanded={more} aria-controls="more-findings" onClick={() => setMore(!more)}>{more ? 'See less' : 'See more'} <ChevronDown size={15} aria-hidden="true"/></button>
          {more && <ul className="findings-more" id="more-findings">{findings.slice(3).map(f => <li key={f}><Check size={15} aria-hidden="true"/>{f}</li>)}</ul>}
        </>}
      </div>}
      {read && <h2 className="extra-ask">Anything else you’d like us to know?</h2>}
      <div className={'methods' + (drag ? ' over' : '')} role="group" aria-label="Optional context">
        <button type="button" className={'method' + (open === 'note' ? ' on' : '')} aria-expanded={open === 'note'} onClick={() => setOpen(open === 'note' ? '' : 'note')}><PenLine size={18}/><span>Add information</span></button>
        <button type="button" className="method" onClick={() => input.current?.click()}><Upload size={18}/><span>Upload a file</span></button>
        <button type="button" className={'method' + (open === 'link' ? ' on' : '')} aria-expanded={open === 'link'} onClick={() => setOpen(open === 'link' ? '' : 'link')}><Link2 size={18}/><span>Add a link</span></button>
        <input ref={input} type="file" multiple hidden aria-label="Choose files" onChange={(e: ChangeEvent<HTMLInputElement>) => { add(e.target.files); e.target.value = ''; }}/>
      </div>
      {open === 'note' && <label className="big-note"><span className="sr-only">Notes about {c.name}</span><textarea autoFocus rows={3} maxLength={2000} value={c.note} onChange={e => updateClient({ note: e.target.value })} placeholder={`For example, ${c.name}’s reps wait on another team for answers`}/></label>}
      {open === 'link' && <form className="link-box" onSubmit={addLink} noValidate>
        <input autoFocus value={link} maxLength={300} inputMode="url" placeholder="docs.example.com/pricing" aria-label="Add a link" onChange={e => { setLink(e.target.value); setError(''); }}/>
        <button type="submit" className="btn-ghost sm" disabled={!link.trim()}>Add</button>
      </form>}
      {error && <p className="field-error" role="alert">{error}</p>}
      {(files.length > 0 || links.length > 0) && <ul className="attached">
        {files.map(f => <li key={f.name} title={f.text ? 'Read in your browser' : 'Name only'}><FileText size={14}/><span>{f.name}</span><button className="icon-btn" aria-label={'Remove ' + f.name} onClick={() => updateClient({ files: files.filter(x => x.name !== f.name) })}><X size={13}/></button></li>)}
        {links.map(l => <li key={l} title="Kept as a reference, not opened"><Link2 size={14}/><span>{l.replace(/^https?:\/\//, '')}</span><button className="icon-btn" aria-label={'Remove ' + l} onClick={() => updateClient({ links: links.filter(x => x !== l) })}><X size={13}/></button></li>)}
      </ul>}
      <div className="q-actions"><FillDemo onFill={fill}/><span className="hint">Files are read in your browser and never uploaded. Links aren’t opened.</span></div>
      <Dock><button className={has ? 'btn-primary xl' : 'btn-ghost xl btn-skip'} onClick={next}>{has ? 'Continue' : 'Skip'} <ArrowRight size={20}/></button></Dock>
    </div>
  </section>;
}

function OpportunitiesStep({ draft, agency, update, next, economicsNow, moreContext }: { draft: Draft; agency: Agency; update: Update; next: () => void; economicsNow: () => void; moreContext: () => void }) {
  const { options, strong } = optionsFor(draft.client);
  useEffect(() => { if (!templateById(draft.templateId) && strong && options[0]) update({ templateId: options[0].template.id }); }, []);
  const t = templateById(draft.templateId);
  return <section className="opp-stage">
    <Opportunities client={draft.client} templateId={draft.templateId} onTemplate={id => update({ templateId: id })}
      capsFor={t => capsOf(draft, t)} onCaps={(t, ids) => update(d => ({ caps: { ...d.caps, [t.id]: ids } }))}
      estimateFor={t => estimateOf(draft, t, agency)} progressFor={t => draft.progress[t.id] ?? emptyProgress()}
      onProgress={(t, p) => update(d => ({ progress: { ...d.progress, [t.id]: p } }))}
      problemFor={t => draft.problems?.[t.id] || undefined} onProblem={(t, text) => update(d => ({ problems: { ...d.problems, [t.id]: text } }))}
      assembled={Boolean(draft.assembled)} onAssembled={() => update({ assembled: true })} onEconomics={economicsNow} onMoreContext={moreContext}
      cta={t => <button className="btn-primary xl" onClick={next}>Preview {draft.client.name}’s {nounOf(draft, t)} <ArrowRight size={20}/></button>}/>
  </section>;
}

/** A brief generation moment before the preview: this configuration's parts come together into the assistant. Plays once per visit. */
function Applying({ t, caps, onDone }: { t: Template; caps: string[]; onDone: () => void }) {
  const parts = enabledCapabilities(t, caps).slice(0, 7);
  const removed = t.capabilities.filter(c => !c.core && c.on && !caps.includes(c.id)).slice(0, 3);
  useEffect(() => {
    if (reduceMotion()) { onDone(); return; }
    const id = window.setTimeout(onDone, 2300);
    return () => clearTimeout(id);
  }, []);
  const ring = parts.length + removed.length;
  const lower = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
  return <div className="applying" role="status" aria-live="polite">
    <span className="sr-only">Generating the preview with {parts.map(c => lower(c.name)).join(', ')}{removed.length ? ', without ' + removed.map(c => lower(c.name)).join(', ') : ''}.</span>
    <div className="forge" aria-hidden="true">
      <i className="forge-glow"/>
      {[...parts, ...removed].map((c, i) => <i key={c.id} className={'shard' + (i >= parts.length ? ' gone' : '')} style={{ ['--a' as string]: (i / ring) * 360 - 90 + 'deg', ['--i' as string]: i }}/>)}
      <div className="forge-frame">
        <i className="fr-top"/>
        <i className="fr-msg in"/><i className="fr-msg out"/><i className="fr-msg in short"/>
        <i className="fr-input"/>
        <i className="fr-sheen"/>
      </div>
    </div>
  </div>;
}

function PreviewStep({ draft, next }: { draft: Draft; next: () => void }) {
  const t = templateById(draft.templateId)!;
  const c = draft.client;
  const caps = capsOf(draft, t);
  const frame = framingFor(t, caps);
  const [ready, setReady] = useState(false);
  return <section className="preview-stage" style={{ ['--hue' as string]: t.hue }}>
    <header className="preview-head"><h1>{c.name}’s {frame.noun}</h1><span className="fine">Simulated with sample data</span></header>
    {ready ? <div className="preview-reveal"><Demo key={t.id} variant="immersive" t={t} client={demoClientFor(c)} caps={caps} assistantName={c.name + ' assistant'} approval memoryKey={(c.id || c.website) + ':' + t.id}/></div>
      : <Applying t={t} caps={caps} onDone={() => setReady(true)}/>}
    <Dock><button className="btn-primary xl" onClick={next}>See the economics <ArrowRight size={20}/></button></Dock>
  </section>;
}

function EconomicsStep({ draft, agency, update, next }: { draft: Draft; agency: Agency; update: Update; next: () => void }) {
  const t = templateById(draft.templateId)!;
  const caps = capsOf(draft, t);
  const frame = framingFor(t, caps);
  return <section className="econ-stage">
    <header className="econ-head"><h1>The economics of {draft.client.name}’s {frame.noun}</h1><p className="lede">Edit any figure; everything recalculates as you type.</p></header>
    <Earnings t={t} caps={caps} onCaps={ids => update(d => ({ caps: { ...d.caps, [t.id]: ids } }))} estimate={estimateOf(draft, t, agency)}
      change={e => update(d => ({ estimates: { ...d.estimates, [t.id]: e } }))} clientName={draft.client.name} recommended={agency.developers ? builderFor(agency) : undefined}/>
    <Dock><button className="btn-primary xl" onClick={next}>Review {draft.client.name}’s solution <ArrowRight size={20}/></button></Dock>
  </section>;
}

function SaveStep({ draft, agency, update, pending, save, variant }: { draft: Draft; agency: Agency; update: Update; pending: number; save: (d: SaveDetails) => void; variant: 'onboarding' | 'workspace' }) {
  const t = templateById(draft.templateId);
  const c = draft.client;
  const reg = draft.registration;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = (draft.activeMs || 0) + pending;
  const caps = t ? capsOf(draft, t) : [];
  const frame = t ? framingFor(t, caps) : undefined;
  const r = t ? economics(t, caps, estimateOf(draft, t, agency)) : undefined;
  const setReg = (patch: Partial<Registration>) => update(d => ({ registration: { step: 'account', name: '', email: '', agency: '', owner: '', ...d.registration, ...patch } }));
  function finish(method: SaveDetails['method']) {
    if (busy) return;
    setBusy(true);
    const x = draft.registration;
    save({ method, name: x?.name ?? '', email: x?.email ?? '', agency: x?.agency ?? '', owner: x?.owner ?? '', activeMs: active });
  }
  const primary = () => variant === 'workspace' ? finish('workspace') : setOpen(true);
  return <section className="save-stage" style={t ? { ['--hue' as string]: t.hue } : undefined}>
    <h1 title="Measured in this browser while the tab was open">Look what you’ve created in {formatDuration(active)}.</h1>
    {t && frame && r ? <>
      <p className="reveal-profit">Estimated agency profit in the first year for {c.name}’s {frame.name} is <strong className={r.yearOne > 0 ? 'pos' : r.yearOne < 0 ? 'neg' : ''}>{r.yearOne < 0 ? '−' : ''}{usd(Math.abs(r.yearOne))}</strong>.</p>
      <div className="reveal-video"><WalkthroughVideo t={t} caps={caps} label={frame.name}/></div>
    </> : <p className="lede">You saved {c.name} without choosing a solution. You can pick one in your workspace.</p>}
    <p className="closing">Build it. Deploy it. Sell it.</p>
    <button className="btn-primary xl" disabled={busy} onClick={primary}>{variant === 'workspace' ? 'Save and continue building' : 'Continue building and selling'} <ArrowRight size={20}/></button>
    {variant === 'onboarding' && <Dialog open={open} onClose={() => setOpen(false)} title={!reg ? 'Save your work' : reg.step === 'details' ? 'One last thing' : 'Choose an account'}>
      {!reg ? <div className="g-start">
        <p className="muted">Sign in to keep {c.name}’s solution and continue to build, test and deploy it.</p>
        <button className="btn-google xl block" onClick={() => setReg({ step: 'account' })}><GoogleMark/> Continue with Google</button>
        <button className="btn-link sm" disabled={busy} onClick={() => finish('local')}>Save in this browser without an account</button>
        <p className="fine">Prototype sign-in: nothing is sent to Google. Everything stays in this browser.</p>
      </div> : reg.step !== 'details' ? <Account reg={reg} setReg={setReg}/> : <Details reg={reg} setReg={setReg} busy={busy} finish={() => finish('google')}/>}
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
      <button type="button" className="g-account ghost" onClick={() => setOther(true)}><span className="avatar empty">+</span><span><strong>Use another account</strong></span></button>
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
    <div className="actions"><button className="btn-primary lg" disabled={busy}>Create my workspace <ArrowRight size={16}/></button>
      <FillDemo count={sampleAccounts.length} onFill={i => setReg({ agency: sampleAccounts[i].agency, owner: reg.owner || sampleAccounts[i].name })}/>
      <button type="button" className="btn-link" onClick={() => setReg({ step: 'account' })}>Change account</button></div>
  </form>;
}

export function GoogleMark() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>;
}
