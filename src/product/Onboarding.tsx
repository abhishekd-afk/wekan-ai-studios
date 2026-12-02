import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Check, CircleAlert, FileText, Globe, Paperclip, ShoppingBag, Sparkles, TrendingUp, Upload, X } from 'lucide-react';
import { defaultCapabilities, templateById, templates, type Template } from './catalogue';
import { hostOf, isObserved, kindLabel, kindOf, rank, readSite, type SiteRead } from './discovery';
import { Earnings } from './Earnings';
import { answerAt, answerEvidence, answerLabel, demoAnswer, feedback, questionAt, type Answers, type Option } from './intake';
import { baseFacts, blankClient, builderFor, estimateFor, type Agency, type Client, type ClientFile, type Draft, type DraftStage, type Registration, type Workspace } from './model';
import { emptyProgress, Opportunities, rankedFor, surfaceNoun } from './Opportunity';
import { economics, pct, usd } from './pricing';
import { agencyFromEmail, sampleAccounts, sampleClients, sampleExtra } from './samples';
import { Dialog, FillDemo, reduceMotion } from './ui';

export { surfaceNoun, TemplatePicker } from './Opportunity';

const steps: { stage: DraftStage[]; label: string }[] = [
  { stage: ['client', 'reading'], label: 'Client' }, { stage: ['questions', 'extra'], label: 'Questions' },
  { stage: ['opportunities'], label: 'Opportunities' }, { stage: ['economics'], label: 'Economics' }, { stage: ['save'], label: 'Save' },
];

export function allowedStage(d: Draft, stage: DraftStage): boolean {
  if (stage === 'client') return true;
  if (!d.client.name.trim() || !hostOf(d.client.website)) return false;
  if (stage === 'reading') return true;
  if (!d.client.site) return false;
  if (stage === 'economics') return Boolean(templateById(d.templateId));
  return true;
}

export type SaveDetails = { method: 'google' | 'local'; name: string; email: string; agency: string; owner: string; activeMs: number };
type Update = (patch: Partial<Draft> | ((d: Draft) => Partial<Draft>)) => void;
type Props = { state: Workspace; stage: DraftStage; setDraft: (fn: (d: Draft) => Draft) => void; go: (s: DraftStage) => void; save: (details: SaveDetails) => void };

/** Counts time only while the tab is visible and the person has interacted in the last 30 seconds. */
function useActiveTime(flush: (ms: number) => void, stage: DraftStage) {
  const pending = useRef(0);
  const last = useRef(Date.now());
  useEffect(() => {
    const touch = () => { last.current = Date.now(); };
    const tick = window.setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - last.current < 30_000) pending.current += 1000; }, 1000);
    const out = () => { if (pending.current) { flush(pending.current); pending.current = 0; } };
    const vis = () => { if (document.visibilityState === 'hidden') out(); else touch(); };
    for (const e of ['pointerdown', 'keydown', 'scroll', 'pointermove']) addEventListener(e, touch, { passive: true });
    addEventListener('visibilitychange', vis); addEventListener('pagehide', out);
    return () => { clearInterval(tick); for (const e of ['pointerdown', 'keydown', 'scroll', 'pointermove']) removeEventListener(e, touch); removeEventListener('visibilitychange', vis); removeEventListener('pagehide', out); out(); };
  }, []);
  useEffect(() => { if (pending.current) { flush(pending.current); pending.current = 0; } }, [stage]);
  return pending;
}

export function Onboarding({ state, stage, setDraft, go, save }: Props) {
  const draft = state.draft!;
  const heading = useRef<HTMLDivElement>(null);
  const update: Update = patch => setDraft(d => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch), updatedAt: new Date().toISOString() }));
  const pending = useActiveTime(ms => setDraft(d => ({ ...d, activeMs: (d.activeMs || 0) + ms })), stage);
  useEffect(() => {
    const h = heading.current?.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    window.scrollTo({ top: 0 });
  }, [stage, stage === 'questions' ? draft.qStep : 0]);
  useEffect(() => {
    if (stage === 'opportunities' && draft.firstValueMs === undefined) update(d => ({ firstValueMs: (d.activeMs || 0) + pending.current }));
    if (stage === 'economics' && !draft.economicsSeen) update({ economicsSeen: true });
  }, [stage]);
  const current = steps.findIndex(s => s.stage.includes(stage));
  const updateClient = (patch: Partial<Client>) => update(d => ({ client: { ...d.client, ...patch } }));
  const answers = draft.client.answers ?? {};
  function back() {
    if (stage === 'questions' && draft.qStep > 0) return update({ qStep: draft.qStep - 1 });
    if (stage === 'extra') { update({ qStep: Math.max(0, Object.keys(answers).length - 1) }); return go('questions'); }
    const order: DraftStage[] = ['client', 'reading', 'questions', 'extra', 'opportunities', 'economics', 'save'];
    let prev = order[Math.max(0, order.indexOf(stage) - 1)];
    if (stage === 'save' && !templateById(draft.templateId)) prev = 'opportunities';
    go(prev);
  }
  return <main className={'onboarding stage-' + stage} ref={heading} id="main" tabIndex={-1}>
    {stage !== 'client' && <div className="ob-bar">
      <button className="back" onClick={back}><ArrowLeft size={16}/> Back</button>
      <nav className="progress" aria-label="Onboarding progress"><ol>{steps.map((s, i) =>
        <li key={s.label} className={i < current ? 'done' : i === current ? 'current' : ''} aria-current={i === current ? 'step' : undefined}>
          <span className="dot" aria-hidden="true">{i < current ? <Check size={11}/> : null}</span>{s.label}</li>)}</ol></nav>
      <span className="ob-client">{draft.client.name}</span>
    </div>}
    {stage === 'client' && <ClientStep draft={draft} update={update} go={go}/>}
    {stage === 'reading' && <ReadingStep draft={draft} updateClient={updateClient} next={() => { update({ qStep: 0 }); go('questions'); }}/>}
    {stage === 'questions' && <QuestionStep draft={draft} update={update} done={() => go('extra')}/>}
    {stage === 'extra' && <ExtraStep draft={draft} updateClient={updateClient} next={() => go('opportunities')}/>}
    {stage === 'opportunities' && <OpportunitiesStep draft={draft} agency={state.agency} update={update} next={() => go('economics')} later={() => { update({ templateId: '' }); go('save'); }}/>}
    {stage === 'economics' && <EconomicsStep draft={draft} agency={state.agency} update={update} next={() => go('save')}/>}
    {stage === 'save' && <SaveStep draft={draft} agency={state.agency} update={update} pending={pending.current} save={save}/>}
  </main>;
}

function ClientStep({ draft, update, go }: { draft: Draft; update: Update; go: (s: DraftStage) => void }) {
  const [name, setName] = useState(draft.client.name);
  const [website, setWebsite] = useState(draft.client.website);
  const [error, setError] = useState('');
  const resumed = draft.client.name || draft.client.website;
  function persist(n: string, w: string) {
    update(d => {
      const same = hostOf(w) === hostOf(d.client.website);
      return same ? { client: { ...d.client, name: n, website: w } }
        : { client: { ...blankClient(), name: n, website: w, createdAt: d.client.createdAt }, templateId: '', qStep: 0, estimates: {}, caps: {}, progress: {}, firstValueMs: undefined, economicsSeen: undefined };
    });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() && !hostOf(website)) return setError('Add your client’s name and website.');
    if (!name.trim()) return setError('Add your client’s name.');
    if (!hostOf(website)) return setError('That website doesn’t look right. Try something like clientname.com.');
    go('reading');
  }
  const fill = (i: number) => { const s = sampleClients[i]; setName(s.name); setWebsite(s.website); setError(''); persist(s.name, s.website); };
  return <section className="entry">
    <div className="entry-bg" aria-hidden="true"><i className="orb a"/><i className="orb b"/><i className="orb c"/></div>
    <FloatingPreviews/>
    <div className="entry-copy">
      <p className="entry-kicker"><Sparkles size={14}/> No AI expertise required</p>
      <h1>Start selling AI solutions to <em>your clients.</em></h1>
      <p className="lede">Add a client you already work with. Discover what AI could do for them, try a working solution and see the economics. No sign-up until you’re ready to save.</p>
    </div>
    <form className="entry-box" onSubmit={submit} noValidate>
      <div className="entry-fields">
        <label><span>Client name</span><input value={name} maxLength={100} autoComplete="off" placeholder="Maple & Main Salon" onChange={e => { setName(e.target.value); setError(''); persist(e.target.value, website); }}/></label>
        <label><span>Their website</span><input value={website} maxLength={300} inputMode="url" autoComplete="off" placeholder="mapleandmain.com" onChange={e => { setWebsite(e.target.value); setError(''); persist(name, e.target.value); }}/></label>
      </div>
      <button className="btn-primary xl">Find opportunities <ArrowRight size={20}/></button>
    </form>
    {error && <p className="field-error center" role="alert">{error}</p>}
    <div className="entry-foot">
      <FillDemo count={sampleClients.length} onFill={fill}/>
      {resumed && <span className="resume-note">Your progress is saved in this browser.</span>}
    </div>
    <div className="marquee" aria-hidden="true"><div>{[...templates, ...templates].map((t, i) => <span key={i} style={{ ['--hue' as string]: t.hue }}><i/>{t.name}</span>)}</div></div>
  </section>;
}

function FloatingPreviews() {
  return <div className="floaters" aria-hidden="true">
    <div className="floater f1"><small>Website assistant</small><p className="bub user">Can I book Saturday morning?</p><p className="bub bot">Two chairs are free. Pick one:</p><div className="slots"><span>9:30</span><span className="on">10:15</span><span>11:00</span></div></div>
    <div className="floater f2"><small>In ChatGPT</small><div className="prod"><ShoppingBag size={16}/><div><strong>Trail 16 Daypack</strong><span>$69 · in stock</span></div></div><span className="pill">Add to cart</span></div>
    <div className="floater f3"><small>How it worked</small><ul><li><Check size={11}/><code>find_slots</code></li><li><Check size={11}/><code>create_booking</code></li><li className="wait"><Calendar size={11}/>Confirmed</li></ul></div>
    <div className="floater f4"><small>Monday briefing</small><div className="metric"><TrendingUp size={15}/><strong>+12%</strong><span>bookings</span></div></div>
  </div>;
}

function siteSummary(site?: SiteRead) {
  const read = site?.status === 'read' || site?.status === 'fictional';
  return { read, failed: Boolean(site) && !read };
}

function ReadingStep({ draft, updateClient, next }: { draft: Draft; updateClient: (p: Partial<Client>) => void; next: () => void }) {
  const c = draft.client;
  const host = hostOf(c.website);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (c.site) return;
    const controller = new AbortController();
    readSite(c.website, controller.signal).then(site => updateClient({ site })).catch(() => {});
    return () => controller.abort();
  }, [c.website, Boolean(c.site), retry]);
  const { read, failed } = siteSummary(c.site);
  const facts = baseFacts(c);
  const signals = rank(facts).flatMap(m => m.reasons.filter(isObserved)).filter((e, i, all) => all.findIndex(x => x.label === e.label) === i);
  const kind = kindOf(facts);
  const s = c.site;
  const checks = [
    { label: 'Requested ' + host, done: true },
    { label: failed ? 'Homepage couldn’t be read' : 'Homepage received', done: Boolean(s), failed },
    ...(read ? [{ label: signals.length + ' signal' + (signals.length === 1 ? '' : 's') + ' found', done: true }, { label: 'Compared with 7 solutions', done: true }] : []),
  ];
  return <section className="reading-stage">
    <div className="browser" aria-hidden={!read}>
      <div className="browser-bar"><i/><i/><i/><span className="url"><Globe size={12}/>{host}</span></div>
      <div className="browser-body">
        {!s && <div className="skeleton"><i className="w60"/><i className="w90"/><i className="w75"/><i className="w40"/></div>}
        {read && <div className="page-text">
          <strong>{s!.title || s!.siteName || host}</strong>
          {s!.description && <p>{s!.description}</p>}
          {s!.headings?.slice(0, 4).map(h => <span key={h} className="h">{h}</span>)}
          {s!.products?.slice(0, 3).map(p => <span key={p.title} className="p"><ShoppingBag size={12}/>{p.title} · {p.price}</span>)}
        </div>}
        {failed && <div className="page-fail"><CircleAlert size={22}/><p>{s!.error}</p></div>}
      </div>
      <p className="browser-note">{s?.status === 'fictional' ? 'Fictional example site, written for this demo' : read ? 'Text read from the public homepage, not a screenshot' : 'Only the public homepage is read'}</p>
    </div>

    <div className="found" aria-live="polite">
      <ol className="checks">{checks.map(x => <li key={x.label} className={x.failed ? 'failed' : x.done ? 'done' : ''}><span>{x.failed ? <X size={12}/> : x.done ? <Check size={12}/> : <i className="pulse"/>}</span>{x.label}</li>)}
        {!s && <li><span><i className="pulse"/></span>Waiting for their website…</li>}</ol>
      {read && <>
        <h1>Here’s what we found about {c.name}</h1>
        <div className="found-grid">
          <div className="found-card"><small>Business <em>inferred</em></small><strong>{kindLabel[kind]}</strong></div>
          {s!.description && <div className="found-card wide"><small>In their words</small><p>“{s!.description.slice(0, 180)}{s!.description.length > 180 ? '…' : ''}”</p></div>}
          <div className="found-card wide"><small>Signals on the page</small>{signals.length ? <ul>{signals.slice(0, 4).map(e => <li key={e.label}><Check size={13}/>{e.label}</li>)}</ul> : <p className="muted">No clear signals. Your answers will matter more.</p>}</div>
          {(s!.tech?.length ?? 0) > 0 && <div className="found-card"><small>Technology</small><strong>{s!.tech!.map(t => t.name).join(', ')}</strong></div>}
          {(s!.products?.length ?? 0) > 0 && <div className="found-card"><small>Products</small><strong>{s!.products!.length} in the catalogue</strong></div>}
        </div>
        <div className="actions"><button className="btn-primary xl" onClick={next}>Continue <ArrowRight size={20}/></button><span className="muted">Next: up to three quick questions</span></div>
      </>}
      {failed && <>
        <h1>We couldn’t read {host}</h1>
        <p className="lede">That’s fine. We won’t guess. A few quick questions about {c.name} will do the job instead.</p>
        <div className="actions"><button className="btn-primary xl" onClick={next}>Answer a few questions <ArrowRight size={20}/></button><button className="btn-ghost" onClick={() => { updateClient({ site: undefined }); setRetry(r => r + 1); }}>Try again</button></div>
      </>}
    </div>
  </section>;
}

function Emerging({ facts, answers, title = 'Taking shape' }: { facts: ReturnType<typeof baseFacts>; answers: Answers; title?: string }) {
  const ranked = rank({ ...facts, extra: [...(facts.extra ?? []), ...answerEvidence(facts, answers)] }).slice(0, 3);
  const max = Math.max(10, ranked[0].score);
  return <aside className="emerging" aria-label="Opportunities taking shape">
    <small>{title}</small>
    <ul>{ranked.map((m, i) => <li key={m.template.id} className={m.score >= 3 ? 'fit' : ''} style={{ ['--hue' as string]: m.template.hue }}>
      <span className="em-name">{m.template.name}{i === 0 && m.score >= 3 && <em>Leading</em>}</span>
      <span className="em-bar"><i style={{ width: Math.max(4, Math.max(0, m.score) / max * 100) + '%' }}/></span>
    </li>)}</ul>
    <p>Based on their website{Object.keys(answers).length ? ' and your answers' : ''}.</p>
  </aside>;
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
  const [note, setNote] = useState('');
  const busy = useRef(false);
  useEffect(() => { setChoice(existing ?? ''); setCustom(existing?.startsWith('custom:') ? existing.slice(7) : ''); busy.current = false; }, [q?.id, step]);
  useEffect(() => { if (!q) done(); }, [q?.id]);
  if (!q) return null;
  const value = choice === 'custom' ? (custom.trim() ? 'custom:' + custom.trim() : '') : choice;
  const preview = value ? answerAt(answers, step, q.id, value) : Object.fromEntries(Object.entries(answers).slice(0, step));
  const total = Math.max(step + 1, Math.min(3, Object.keys(answers).length));
  function submit() {
    if (!value || busy.current) return;
    busy.current = true;
    const nextAnswers = answerAt(answers, step, q!.id, value);
    const before = Object.fromEntries(Object.entries(answers).slice(0, step));
    setNote(feedback(facts, before, nextAnswers));
    const following = questionAt(facts, nextAnswers, step + 1);
    update(d => ({ client: { ...d.client, answers: nextAnswers }, qStep: following ? step + 1 : step }));
    if (!following) done();
  }
  const pick = (o: Option) => { setChoice(o.id); };
  return <section className="question-stage">
    <div className="q-main">
      <div className="q-progress" aria-label={'Question ' + (step + 1) + ' of up to 3'}>{[0, 1, 2].map(i => <i key={i} className={i < step ? 'done' : i === step ? 'on' : i < total ? '' : 'maybe'}/>)}<span>Question {step + 1}{step === 0 ? ' · up to 3' : ''}</span></div>
      {note && step > 0 && <p className="q-feedback" role="status"><Sparkles size={14}/>{note}</p>}
      <div className="q-card" key={q.id}>
        <p className="q-lead">{q.lead}</p>
        <h1>{q.prompt}</h1>
        <div className="q-options" role="radiogroup" aria-label={q.prompt}>
          {q.options.map(o => <button key={o.id} type="button" role="radio" aria-checked={choice === o.id} className={'q-option' + (o.unsure ? ' unsure' : '')} onClick={() => pick(o)} onDoubleClick={() => { pick(o); }}>
            <span className="q-check" aria-hidden="true">{choice === o.id && <Check size={14}/>}</span>
            <span><strong>{o.label}</strong>{o.hint && <small>{o.hint}</small>}</span>
          </button>)}
          {q.custom && <div className={'q-option custom' + (choice === 'custom' ? ' on' : '')}>
            <span className="q-check" aria-hidden="true">{choice === 'custom' && <Check size={14}/>}</span>
            <input value={custom} maxLength={200} placeholder="Something else…" aria-label="Your own answer" onFocus={() => setChoice('custom')} onChange={e => { setCustom(e.target.value); setChoice('custom'); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}/>
          </div>}
        </div>
        <div className="q-actions">
          <button className="btn-primary xl" disabled={!value} onClick={submit}>Continue <ArrowRight size={20}/></button>
          <FillDemo onFill={() => { setChoice(demoAnswer(facts, answers, q)); }}/>
        </div>
        {existing && existing !== value && value && <p className="hint">Changing this answer resets the questions after it.</p>}
      </div>
      {step > 0 && <ul className="q-history" aria-label="Your answers so far">{Object.keys(answers).slice(0, step).map((id, i) => { const asked = questionAt(facts, answers, i); return asked ? <li key={id}><button type="button" onClick={() => update({ qStep: i })}><small>{asked.prompt}</small><strong>{answerLabel(asked, answers[id])}</strong></button></li> : null; })}</ul>}
    </div>
    <Emerging facts={facts} answers={preview}/>
  </section>;
}

const readable = /^(text\/|application\/(json|csv))/;
function ExtraStep({ draft, updateClient, next }: { draft: Draft; updateClient: (p: Partial<Client>) => void; next: () => void }) {
  const c = draft.client;
  const files = c.files ?? [];
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  async function add(list: FileList | null) {
    if (!list) return;
    const out: ClientFile[] = [];
    for (const f of [...list].slice(0, 5)) {
      if (f.size > 5_000_000) { setError(f.name + ' is larger than 5 MB.'); continue; }
      const text = readable.test(f.type) || /\.(txt|md|csv)$/i.test(f.name) ? (await f.text()).slice(0, 8000) : undefined;
      out.push({ name: f.name, size: f.size, type: f.type || 'file', text });
    }
    updateClient({ files: [...files.filter(x => !out.some(o => o.name === x.name)), ...out] });
  }
  const fill = () => { const s = sampleExtra(kindOf(baseFacts(c)), c.name); updateClient({ note: s.note, files: [...files.filter(f => f.name !== s.file.name), s.file] }); };
  const has = Boolean(c.note.trim() || files.length);
  return <section className="extra-stage">
    <div className="q-main">
      <p className="q-lead">Optional</p>
      <h1>Anything else we should know about {c.name}?</h1>
      <p className="lede">Call notes, a brief or a sentence about what they struggle with. It sharpens the recommendations. Skip it if you like.</p>
      <label className="big-note"><span className="sr-only">Notes about {c.name}</span><textarea rows={4} maxLength={2000} value={c.note} onChange={e => updateClient({ note: e.target.value })} placeholder={`e.g. ${c.name} misses calls on busy days`}/></label>
      <div className={'dropzone' + (drag ? ' over' : '')} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
        <Upload size={18}/><span>Drop files here or <button type="button" className="btn-link" onClick={() => input.current?.click()}>choose files</button></span>
        <small>Text files (.txt, .md, .csv) are read in your browser. Other files are kept by name only. Nothing is uploaded.</small>
        <input ref={input} type="file" multiple hidden onChange={(e: ChangeEvent<HTMLInputElement>) => { add(e.target.files); e.target.value = ''; }}/>
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
      {files.length > 0 && <ul className="files">{files.map(f => <li key={f.name}><FileText size={15}/><span>{f.name}<small>{f.text ? 'Read · ' : 'Name only · '}{Math.max(1, Math.round(f.size / 1024))} KB{f.sample ? ' · fictional sample' : ''}</small></span><button className="icon-btn" aria-label={'Remove ' + f.name} onClick={() => updateClient({ files: files.filter(x => x.name !== f.name) })}><X size={14}/></button></li>)}</ul>}
      <div className="q-actions">
        <button className="btn-primary xl" onClick={next}>See opportunities <ArrowRight size={20}/></button>
        {!has && <button className="btn-ghost xl" onClick={next}>Skip</button>}
        <FillDemo onFill={fill}/>
      </div>
    </div>
    <Emerging facts={baseFacts(c)} answers={c.answers ?? {}} title="What we’ll show you"/>
  </section>;
}

const capsOf = (d: Draft, t: Template) => d.caps[t.id] ?? defaultCapabilities(t);
const estimateOf = (d: Draft, t: Template, agency: Agency) => d.estimates[t.id] ?? estimateFor(t, d.client, agency);

function OpportunitiesStep({ draft, agency, update, next, later }: { draft: Draft; agency: Agency; update: Update; next: () => void; later: () => void }) {
  const { recommended } = rankedFor(draft.client);
  useEffect(() => { if (!templateById(draft.templateId) && recommended[0]) update({ templateId: recommended[0].template.id }); }, []);
  return <section className="opp-stage">
    <Opportunities client={draft.client} templateId={draft.templateId} onTemplate={id => update({ templateId: id })}
      capsFor={t => capsOf(draft, t)} onCaps={(t, ids) => update(d => ({ caps: { ...d.caps, [t.id]: ids } }))}
      estimateFor={t => estimateOf(draft, t, agency)} progressFor={t => draft.progress[t.id] ?? emptyProgress()}
      onProgress={(t, p) => update(d => ({ progress: { ...d.progress, [t.id]: p } }))} onEconomics={next}
      cta={t => <><p>Ready to see what {draft.client.name}’s {surfaceNoun(t)} is worth?</p><button className="btn-primary xl" onClick={next}>Explore the economics <ArrowRight size={20}/></button></>}/>
    {!recommended.length && !templateById(draft.templateId) && <div className="actions center"><button className="btn-ghost" onClick={later}>Save {draft.client.name} for later</button></div>}
  </section>;
}

function EconomicsStep({ draft, agency, update, next }: { draft: Draft; agency: Agency; update: Update; next: () => void }) {
  const t = templateById(draft.templateId)!;
  const { recommended } = rankedFor(draft.client);
  const options = [...recommended.map(m => m.template), ...(recommended.some(m => m.template.id === t.id) ? [] : [t])];
  return <section className="econ-stage">
    <p className="eyebrow">{draft.client.name} · {t.name}</p>
    <h1>The economics of {draft.client.name}’s {surfaceNoun(t)}</h1>
    <p className="lede">Starting values you can change. Everything recalculates as you go.</p>
    <Earnings t={t} caps={capsOf(draft, t)} onCaps={ids => update(d => ({ caps: { ...d.caps, [t.id]: ids } }))} estimate={estimateOf(draft, t, agency)}
      change={e => update(d => ({ estimates: { ...d.estimates, [t.id]: e } }))} clientName={draft.client.name} recommended={agency.developers ? builderFor(agency) : undefined}
      options={options} onTemplate={id => update({ templateId: id })}/>
    <div className="actions"><button className="btn-primary xl" onClick={next}>Save {draft.client.name}’s opportunity <ArrowRight size={20}/></button></div>
  </section>;
}

export function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return s + ' seconds';
  const m = Math.floor(s / 60), r = s % 60;
  return m + ' minute' + (m === 1 ? '' : 's') + (r ? ' ' + r + ' seconds' : '');
}

function SaveStep({ draft, agency, update, pending, save }: { draft: Draft; agency: Agency; update: Update; pending: number; save: (d: SaveDetails) => void }) {
  const t = templateById(draft.templateId);
  const c = draft.client;
  const reg = draft.registration;
  const [open, setOpen] = useState(Boolean(reg));
  const [busy, setBusy] = useState(false);
  const active = (draft.activeMs || 0) + pending;
  const r = t ? economics(t, capsOf(draft, t), estimateOf(draft, t, agency)) : undefined;
  const progress = t ? draft.progress[t.id] : undefined;
  const { read } = siteSummary(c.site);
  const setReg = (patch: Partial<Registration>) => update(d => ({ registration: { step: 'account', name: '', email: '', agency: '', owner: '', ...d.registration, ...patch } }));
  function finish(method: 'google' | 'local') {
    if (busy) return;
    setBusy(true);
    const x = draft.registration;
    save({ method, name: x?.name ?? '', email: x?.email ?? '', agency: x?.agency ?? '', owner: x?.owner ?? '', activeMs: active });
  }
  const quick = active > 0 && active < 10 * 60_000;
  return <section className="save-stage">
    <div className="celebrate" aria-hidden="true">{Array.from({ length: reduceMotion() ? 0 : 14 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }}/>)}</div>
    <p className="eyebrow">{c.name}</p>
    <h1>{quick ? <>Look what you’ve discovered in just <em>{formatDuration(active)}</em></> : <>Here’s what you’ve put together</>}</h1>
    {quick && <p className="measured">Measured active time in this browser. Time with the tab hidden or idle isn’t counted.</p>}
    <ol className="summary-cards">
      <li><span className="sc-num"><Check size={14}/></span><div><small>Client</small><strong>{c.name}</strong><span>{hostOf(c.website)} · {read ? (c.site?.status === 'fictional' ? 'fictional example site' : 'homepage read') : 'from your answers'}{Object.keys(c.answers ?? {}).length ? ' · ' + Object.keys(c.answers ?? {}).length + ' answer' + (Object.keys(c.answers ?? {}).length === 1 ? '' : 's') : ''}</span></div></li>
      {t && <li><span className="sc-num"><Check size={14}/></span><div><small>Opportunity discovered</small><strong>{t.name}</strong><span>{rankedFor(c).recommended.length} relevant opportunit{rankedFor(c).recommended.length === 1 ? 'y' : 'ies'} found</span></div></li>}
      {t && <li><span className="sc-num"><Check size={14}/></span><div><small>Solution preview</small><strong>{c.name}’s {surfaceNoun(t)}</strong><span>{progress?.done.length ?? 0} of 5 sections completed · demo ready to share</span></div></li>}
      {r && draft.economicsSeen && <li><span className="sc-num"><Check size={14}/></span><div><small>Economics explored</small><strong>{usd(r.setupPrice)} setup · {usd(r.monthlyPrice)}/month</strong><span>{pct(r.monthlyMargin)} monthly margin · estimate</span></div></li>}
      <li className="next"><span className="sc-num"><ArrowRight size={14}/></span><div><small>Next</small><strong>Configure, test and deploy</strong><span>When {c.name} says yes, pick up exactly here</span></div></li>
    </ol>
    <div className="save-cta">
      <button className="btn-google xl" disabled={busy} onClick={() => { setOpen(true); if (!reg) setReg({ step: 'account' }); }}><GoogleMark/> Continue with Google</button>
      <button className="btn-link" disabled={busy} onClick={() => finish('local')}>Save in this browser without an account</button>
      <p className="fine">Prototype sign-in: nothing is sent to Google, and everything stays in this browser. A production version would use Google’s real sign-in.</p>
    </div>
    <Dialog open={open} onClose={() => setOpen(false)} title={reg?.step === 'details' ? 'One last thing' : 'Choose an account'}>
      {reg?.step !== 'details' ? <Account reg={reg} setReg={setReg}/> : <Details reg={reg} setReg={setReg} busy={busy} finish={() => finish('google')}/>}
    </Dialog>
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
