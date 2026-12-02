import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, CircleAlert, Globe, Loader2, Sparkles } from 'lucide-react';
import { defaultCapabilities, templateById, templates, type Template } from './catalogue';
import { Demo } from './Demo';
import { examples, fictionalSites, hostOf, needs, readSite, sourceLabel, type SiteRead } from './discovery';
import { Earnings } from './Earnings';
import { blankClient, builderFor, demoClientFor, matchesFor, type Agency, type AgencyFocus, type Client, type Developers, type Draft, type DraftStage, type Workspace } from './model';
import { defaultEstimate, economics, usd } from './pricing';
import { Dialog, Disclosure } from './ui';

const steps: { stage: DraftStage[]; label: string }[] = [
  { stage: ['client', 'reading'], label: 'Client' }, { stage: ['opportunity'], label: 'Opportunity' },
  { stage: ['demo'], label: 'Demo' }, { stage: ['earnings'], label: 'Earnings' }, { stage: ['save'], label: 'Save' },
];
const order: DraftStage[] = ['client', 'reading', 'opportunity', 'demo', 'earnings', 'save'];

export function allowedStage(d: Draft, stage: DraftStage): boolean {
  if (stage === 'client') return true;
  if (!d.client.name.trim() || !hostOf(d.client.website)) return false;
  if (stage === 'reading') return true;
  if (!d.client.site) return false;
  if (stage === 'opportunity') return true;
  if (stage === 'save') return true;
  return Boolean(templateById(d.templateId));
}

type Update = (patch: Partial<Draft> | ((d: Draft) => Partial<Draft>)) => void;
type Props = { state: Workspace; stage: DraftStage; setDraft: (fn: (d: Draft) => Draft) => void; setAgency: (a: Agency) => void; go: (s: DraftStage) => void; save: (method: 'google' | 'local', agencyName: string) => void };

export function Onboarding({ state, stage, setDraft, setAgency, go, save }: Props) {
  const draft = state.draft!;
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = heading.current?.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    window.scrollTo({ top: 0 });
  }, [stage]);
  const current = steps.findIndex(s => s.stage.includes(stage));
  const update: Update = patch => setDraft(d => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch), updatedAt: new Date().toISOString() }));
  const updateClient = (patch: Partial<Client>) => update(d => ({ client: { ...d.client, ...patch } }));
  const back: DraftStage = stage === 'save' && !templateById(draft.templateId) ? 'opportunity' : order[Math.max(0, order.indexOf(stage) - 1)];
  return <main className={'onboarding stage-' + stage} ref={heading}>
    {stage !== 'client' && <nav className="progress" aria-label="Onboarding progress"><ol>{steps.map((s, i) =>
      <li key={s.label} className={i < current ? 'done' : i === current ? 'current' : ''} aria-current={i === current ? 'step' : undefined}>
        <span className="dot" aria-hidden="true">{i < current ? <Check size={11}/> : null}</span>{s.label}</li>)}</ol></nav>}
    {stage !== 'client' && <button className="back" onClick={() => go(back)}><ArrowLeft size={15}/> Back</button>}
    {stage === 'client' && <ClientStep draft={draft} update={update} go={go}/>}
    {stage === 'reading' && <ReadingStep draft={draft} agency={state.agency} updateClient={updateClient} setAgency={setAgency} next={() => go('opportunity')}/>}
    {stage === 'opportunity' && <OpportunityStep draft={draft} update={update} go={go}/>}
    {stage === 'demo' && <DemoStep draft={draft} next={() => go('earnings')}/>}
    {stage === 'earnings' && <EarningsStep draft={draft} agency={state.agency} update={update} next={() => go('save')}/>}
    {stage === 'save' && <SaveStep draft={draft} agency={state.agency} save={save}/>}
  </main>;
}

function ClientStep({ draft, update, go }: { draft: Draft; update: Update; go: (s: DraftStage) => void }) {
  const [name, setName] = useState(draft.client.name);
  const [website, setWebsite] = useState(draft.client.website);
  const [error, setError] = useState('');
  const resumed = draft.client.name || draft.client.website;
  function persist(n: string, w: string) {
    update(d => {
      const sameHost = hostOf(w) === hostOf(d.client.website);
      return { client: { ...d.client, name: n, website: w, site: sameHost ? d.client.site : undefined, told: sameHost ? d.client.told : [], note: sameHost ? d.client.note : '' }, templateId: sameHost ? d.templateId : '', estimate: sameHost ? d.estimate : undefined };
    });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() && !hostOf(website)) return setError('Add your client’s name and website.');
    if (!name.trim()) return setError('Add your client’s name.');
    if (!hostOf(website)) return setError('That website doesn’t look right. Try something like clientname.com.');
    go('reading');
  }
  function example(host: string) {
    const site = fictionalSites[host];
    setName(site.name); setWebsite(host);
    update({ client: { ...blankClient(), name: site.name, website: host, origin: 'fictional' }, templateId: '', estimate: undefined, stage: 'reading' });
    go('reading');
  }
  return <section className="entry">
    <div className="glow" aria-hidden="true"/>
    <h1>What could you sell to a client you already have?</h1>
    <p className="lede">Add one client. You’ll see an opportunity, a working demo and what you could earn. No sign-up until you want to save.</p>
    <form className="entry-box" onSubmit={submit} noValidate>
      <div className="entry-fields">
        <label><span>Client name</span><input value={name} maxLength={100} autoComplete="off" placeholder="Maple & Main Salon" onChange={e => { setName(e.target.value); setError(''); persist(e.target.value, website); }}/></label>
        <label><span>Client website</span><input value={website} maxLength={300} inputMode="url" autoComplete="off" placeholder="mapleandmain.com" onChange={e => { setWebsite(e.target.value); setError(''); persist(name, e.target.value); }}/></label>
      </div>
      <button className="btn-primary lg">Find opportunities <ArrowRight size={18}/></button>
    </form>
    {error && <p className="field-error center" role="alert">{error}</p>}
    <div className="examples"><span>Or try a fictional client:</span>{examples.map(x => <button key={x.host} type="button" className="chip" onClick={() => example(x.host)}>{x.label} <small>{x.hint}</small></button>)}</div>
    {resumed && <p className="resume-note">Your progress is saved in this browser.</p>}
  </section>;
}

const focuses: [AgencyFocus, string][] = [['web', 'Web & design'], ['marketing', 'Marketing'], ['ecommerce', 'E-commerce / Shopify'], ['software', 'Software development'], ['automation', 'AI & automation']];
const devs: [Developers, string][] = [['yes', 'Yes, a team'], ['some', 'One or two'], ['no', 'No developers']];

function observationsOf(site?: SiteRead) {
  if (!site) return [];
  const out: string[] = [];
  if (site.title) out.push('Page title: “' + site.title + '”');
  if (site.description) out.push('Description: “' + site.description.slice(0, 160) + (site.description.length > 160 ? '…' : '') + '”');
  for (const t of site.tech ?? []) out.push(t.name + ': ' + t.evidence.toLowerCase());
  if (site.products?.length) out.push(site.products.length + ' products in the public catalogue');
  return out;
}

function ReadingStep({ draft, agency, updateClient, setAgency, next }: { draft: Draft; agency: Agency; updateClient: (p: Partial<Client>) => void; setAgency: (a: Agency) => void; next: () => void }) {
  const c = draft.client;
  const host = hostOf(c.website);
  const [revealed, setRevealed] = useState(c.site ? 99 : 0);
  useEffect(() => {
    if (c.site) return;
    const controller = new AbortController();
    readSite(c.website, controller.signal).then(site => updateClient({ site })).catch(() => {});
    return () => controller.abort();
  }, [c.website, Boolean(c.site)]);
  const obs = observationsOf(c.site);
  useEffect(() => {
    if (!c.site || revealed >= obs.length) return;
    const id = window.setTimeout(() => setRevealed(r => r + 1), 260);
    return () => clearTimeout(id);
  }, [c.site, revealed, obs.length]);
  const matches = matchesFor(c);
  const read = c.site?.status === 'read' || c.site?.status === 'fictional';
  const needContext = Boolean(c.site) && (!read || !matches.length || c.told.length > 0 || c.note);
  const toggle = (id: string) => updateClient({ told: c.told.includes(id) ? c.told.filter(x => x !== id) : [...c.told, id] });
  return <section className="narrow">
    <h1>{!c.site ? 'Reading ' + host + '…' : read ? 'Here’s what we found' : 'We couldn’t read ' + host}</h1>
    <div className="reading" aria-live="polite">
      {!c.site && <p className="reading-line"><Loader2 className="spin" size={16}/> Looking at their public homepage. Only what the page says is used.</p>}
      {c.site && !read && <p className="reading-line warn"><CircleAlert size={16}/>{c.site.error} We won’t guess. Tell us a little about {c.name} instead.</p>}
      {read && <ul className="observations">{obs.slice(0, revealed).map(o => <li key={o}><Globe size={14}/>{o}</li>)}
        {revealed >= obs.length && <li className="summary"><Sparkles size={14}/>{matches.length ? `${matches.length === 1 ? 'One solution fits' : matches.length + ' solutions could fit'}. ${matches[0].template.name} looks strongest.` : 'Nothing on the homepage clearly points to one of the seven solutions.'}</li>}
        {c.site?.status === 'fictional' && <li className="muted-line">Fictional example site, written for this demo.</li>}
      </ul>}
    </div>
    {needContext && <div className="context">
      <h2>What does {c.name} need? <small>Pick any that apply</small></h2>
      <div className="chip-grid">{needs.map(n => <button key={n.id} type="button" className="chip" aria-pressed={c.told.includes(n.id)} onClick={() => toggle(n.id)}>{c.told.includes(n.id) && <Check size={13}/>}{n.label}</button>)}</div>
      <label className="note"><span>Anything else? <small>Optional</small></span><textarea rows={2} maxLength={1000} value={c.note} onChange={e => updateClient({ note: e.target.value })} placeholder="e.g. They miss calls when the team is busy"/></label>
    </div>}
    <div className="agency-q">
      <h2>{c.site ? 'One more thing about your agency' : 'While that runs, tell us about your agency'} <small>Optional · personalizes your estimate</small></h2>
      <div className="q"><span>What does your agency mostly do?</span><div className="chip-row">{focuses.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={agency.focus === k} onClick={() => setAgency({ ...agency, focus: agency.focus === k ? undefined : k })}>{l}</button>)}</div></div>
      <div className="q"><span>Do you have developers?</span><div className="chip-row">{devs.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={agency.developers === k} onClick={() => setAgency({ ...agency, developers: agency.developers === k ? undefined : k })}>{l}</button>)}</div></div>
    </div>
    <div className="actions"><button className="btn-primary lg" disabled={!c.site} onClick={next}>{c.site ? (matches.length ? 'See the opportunity' : 'See what fits') : 'Reading…'} <ArrowRight size={18}/></button></div>
  </section>;
}

function Evidence({ client, items }: { client: Client; items: ReturnType<typeof matchesFor>[number]['reasons'] }) {
  return <ul className="evidence">{items.map((e, i) => <li key={i}><strong>{e.label}</strong>{e.source !== 'told' && <q>{e.quote.replace(/^“|”$/g, '')}</q>}<small>{sourceLabel(e, client.site)}</small></li>)}</ul>;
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

export function surfaceNoun(t: Template) {
  return ({ leads: 'booking assistant', shopify: 'shopping app', knowledge: 'internal assistant', reactivation: 'follow-up engine', onboarding: 'onboarding assistant', briefing: 'briefing assistant', requests: 'request desk' } as Record<string, string>)[t.id] ?? 'assistant';
}

export function OpportunityView({ client, t, reasons, alternatives, onAlt, cta, extra }: { client: Client; t: Template; reasons: ReturnType<typeof matchesFor>[number]['reasons']; alternatives: ReturnType<typeof matchesFor>; onAlt: (t: Template) => void; cta: ReactNode; extra?: ReactNode }) {
  const r = economics(t, defaultCapabilities(t), defaultEstimate(t));
  return <div className="opportunity" style={{ ['--hue' as string]: t.hue }}>
    <p className="eyebrow"><span className="swatch" style={{ background: t.hue }}/>{reasons.length ? 'Best opportunity for ' + client.name : 'Your choice for ' + client.name}</p>
    <h1>{t.name}</h1>
    <p className="lede">{t.outcome}</p>
    <div className="opp-grid">
      <div><h3>The problem it solves</h3><p>{t.problem}</p></div>
      <div><h3>Why {client.name}</h3>{reasons.length ? <Evidence client={client} items={reasons}/> : <p className="muted">You chose this solution. Confirm the need with {client.name} before pitching.</p>}</div>
      <div><h3>Worth to them</h3><p><strong className="big">≈ {usd(r.clientValue)}/month</strong><br/><span className="muted">{t.value.sentence(Object.fromEntries(t.value.inputs.map(i => [i.key, i.value])))}, using starting assumptions you can edit.</span></p></div>
    </div>
    <div className="actions">{cta}</div>
    <Disclosure title="Before you pitch it: prerequisites and limits"><ul className="plain">{[...t.prerequisites, ...t.limitations].map(x => <li key={x}>{x}</li>)}</ul></Disclosure>
    {alternatives.length > 0 && <Disclosure title={'Other possible fits (' + alternatives.length + ')'}><ul className="alts">{alternatives.map(m => <li key={m.template.id}><div><strong>{m.template.name}</strong><small>{m.reasons[0]?.label}</small></div><button className="btn-ghost sm" onClick={() => onAlt(m.template)}>Use this instead</button></li>)}</ul></Disclosure>}
    {extra}
  </div>;
}

function OpportunityStep({ draft, update, go }: { draft: Draft; update: Update; go: (s: DraftStage) => void }) {
  const [picking, setPicking] = useState(false);
  const matches = matchesFor(draft.client);
  const chosen = templateById(draft.templateId);
  const t = chosen ?? matches[0]?.template;
  const pick = (x: Template) => { update({ templateId: x.id, estimate: x.id === draft.templateId ? draft.estimate : undefined, stage: 'demo' }); go('demo'); };
  if (!t || picking) return <section className="narrow">
    <h1>{picking ? 'Which solution does ' + draft.client.name + ' need?' : 'No clear opportunity for ' + draft.client.name + ' yet'}</h1>
    {!picking && <p className="lede">Nothing we read or you told us points clearly to one of the seven solutions. That’s useful to know before you pitch anything.</p>}
    {!picking && <div className="actions stack"><button className="btn-primary" onClick={() => go('reading')}>Add what they need</button><button className="btn-ghost" onClick={() => setPicking(true)}>I already know what they need</button><button className="btn-link" onClick={() => { update({ templateId: '', stage: 'save' }); go('save'); }}>Save {draft.client.name} for later</button></div>}
    {picking && <TemplatePicker current={t?.id} onPick={pick}/>}
  </section>;
  const match = matches.find(m => m.template.id === t.id);
  return <section className="wide-text">
    <OpportunityView client={draft.client} t={t} reasons={match?.reasons ?? []} alternatives={matches.filter(m => m.template.id !== t.id)} onAlt={pick}
      cta={<><button className="btn-primary lg" onClick={() => pick(t)}>Preview {draft.client.name}’s {surfaceNoun(t)} <ArrowRight size={18}/></button><button className="btn-link" onClick={() => setPicking(true)}>I already know what they need</button></>}/>
  </section>;
}

function DemoStep({ draft, next }: { draft: Draft; next: () => void }) {
  const t = templateById(draft.templateId)!;
  const [tried, setTried] = useState(false);
  const caps = defaultCapabilities(t);
  const client = demoClientFor(draft.client);
  return <section className="demo-step">
    <div className="demo-head">
      <div><h1>Try {draft.client.name}’s {surfaceNoun(t)}</h1><p className="lede">This is the {t.name} as {draft.client.name}’s {t.surface === 'internal' || t.surface === 'console' ? 'team' : 'customers'} would use it. Tap a suggestion or type your own message.</p></div>
      <button className={tried ? 'btn-primary lg' : 'btn-ghost lg'} onClick={next}>See what you could earn <ArrowRight size={18}/></button>
    </div>
    <div className="demo-layout">
      <Demo t={t} client={client} caps={caps} assistantName={draft.client.name + ' assistant'} approval site={draft.client.site} share="" onInteract={() => setTried(true)}/>
      <aside className="included">
        <h2>Included in this solution</h2>
        <ul className="caps">{t.capabilities.map(cap => <li key={cap.id} className={caps.includes(cap.id) ? 'on' : 'off'}><span aria-hidden="true">{caps.includes(cap.id) ? <Check size={13}/> : '+'}</span><div><strong>{cap.name}</strong><small>{caps.includes(cap.id) ? cap.detail : 'Optional · add it when you configure'}</small></div></li>)}</ul>
        <p className="fine">Demo data is sample data. Bookings, messages and records are simulated; nothing reaches a real system.</p>
      </aside>
    </div>
  </section>;
}

function EarningsStep({ draft, agency, update, next }: { draft: Draft; agency: Agency; update: Update; next: () => void }) {
  const t = templateById(draft.templateId)!;
  const estimate = draft.estimate ?? defaultEstimate(t, builderFor(agency));
  return <section className="narrow wide-ish">
    <h1>What you could earn from {draft.client.name}</h1>
    <p className="lede">Starting assumptions for the {t.name}. Change anything; every number updates as you go.</p>
    <Earnings t={t} caps={defaultCapabilities(t)} estimate={estimate} change={e => update({ estimate: e })} clientName={draft.client.name} recommended={agency.developers ? builderFor(agency) : undefined}/>
    <div className="actions"><button className="btn-primary lg" onClick={next}>Save this opportunity <ArrowRight size={18}/></button></div>
  </section>;
}

function SaveStep({ draft, agency, save }: { draft: Draft; agency: Agency; save: (method: 'google' | 'local', agencyName: string) => void }) {
  const t = templateById(draft.templateId);
  const [google, setGoogle] = useState(false);
  const [agencyName, setAgencyName] = useState('');
  const [busy, setBusy] = useState(false);
  const r = t ? economics(t, defaultCapabilities(t), draft.estimate ?? defaultEstimate(t, builderFor(agency))) : undefined;
  const finish = (method: 'google' | 'local') => { if (busy) return; setBusy(true); save(method, agencyName); };
  return <section className="narrow">
    <h1>Keep what you’ve built</h1>
    <p className="lede">Save to your workspace and pick up from here: configure, test and deploy when {draft.client.name} says yes.</p>
    <ul className="saved-list">
      <li><Check size={15}/><div><strong>{draft.client.name}</strong><small>{hostOf(draft.client.website)} · {draft.client.site?.status === 'read' ? 'homepage reading saved' : draft.client.site?.status === 'fictional' ? 'fictional example' : 'your notes saved'}</small></div></li>
      {t && <li><Check size={15}/><div><strong>{t.name}</strong><small>Interactive demo and share link</small></div></li>}
      {r && <li><Check size={15}/><div><strong>{usd(r.yearOne)} year-one estimate</strong><small>{usd(r.setupPrice)} setup · {usd(r.monthlyPrice)}/month · your assumptions kept</small></div></li>}
    </ul>
    <div className="actions stack">
      <button className="btn-google" disabled={busy} onClick={() => setGoogle(true)}><GoogleMark/> Continue with Google <span className="sim">Simulated</span></button>
      <button className="btn-link" disabled={busy} onClick={() => finish('local')}>Save in this browser without an account</button>
    </div>
    <p className="fine">This prototype doesn’t contact Google. Sign-in is simulated and everything stays in this browser.</p>
    <Dialog open={google} onClose={() => setGoogle(false)} title="Simulated Google sign-in">
      <p className="muted">A real version would open Google’s account chooser. Here we only record a local sign-up event.</p>
      <label className="mini-field"><span>Agency name <small>Optional</small></span><input autoFocus value={agencyName} maxLength={80} onChange={e => setAgencyName(e.target.value)} placeholder="Juniper Studio"/></label>
      <div className="actions"><button className="btn-primary" disabled={busy} onClick={() => finish('google')}>Create my workspace</button><button className="btn-ghost" onClick={() => setGoogle(false)}>Cancel</button></div>
    </Dialog>
  </section>;
}

export function GoogleMark() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>;
}
