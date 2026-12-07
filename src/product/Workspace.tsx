import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Archive, Check, ChevronDown, CircleAlert, Clock, Download, ExternalLink, FileUp, FolderKanban, Globe, Home as HomeIcon, LayoutGrid, LifeBuoy, Loader2, PanelLeftClose, PanelLeftOpen, PauseCircle, Plus, Receipt, Search, Settings as SettingsIcon, Trash2, Users } from 'lucide-react';
import { defaultCapabilities, templateById, templates, type Template } from './catalogue';
import type { DemoClient } from './conversation';
import { ContextInput } from './Context';
import { Playground } from './Playground';
import { ProjectPage } from './Project';
import { WalkthroughVideo } from './Video';
import { hostOf, inferName, needs, readSite, siteSource, type SiteRead } from './discovery';
import { olderWorkspaces } from './legacy';
import {
  blankClient, blankDraft, capabilitiesFor, components, createProject, decisionOf, draftStages, latestProposal, legacyStages, saveDraft, type DraftStage, demoClientFor, estimateFor, findClient, health, liveRelease, matchesFor,
  phaseLabel, phases, projectNext, stageAt, stages, projectOf, runningInProduction, upsertClient, type Client, type Expense, type Phase, type Progress, type Project, type Settings, type Stage, type Work, type Workspace,
} from './model';
import { emptyProgress, Opportunities, rankedFor, surfaceNoun } from './Opportunity';
import type { Estimate } from './pricing';
import { clientLedger, portfolio, projectLedger } from './billing';
import { sampleAccounts, sampleClients, sampleExpenses, sampleImportCsv } from './samples';
import { defaultEstimate, economics, illustrative, num, pct, published, usd, usdc } from './pricing';
import { csvParse, importRows, xlsxRows } from './tabular';
import { Dialog, Disclosure, FillDemo, Flash, Status, Toggle, useFlash, useMedia, useUiPref } from './ui';
import { allowedStage, Onboarding } from './Onboarding';

type Edit = (fn: (s: Workspace) => void) => void;
type Ctx = { state: Workspace; link: (p?: string) => string; edit: Edit; mode: string; query: URLSearchParams };

const nav = [
  { path: '', label: 'Home', icon: HomeIcon, match: ['', 'home'] },
  { path: 'clients', label: 'Clients', icon: Users, match: ['clients', 'earlier'] },
  { path: 'projects', label: 'Projects', icon: FolderKanban, match: ['projects', 'solutions'] },
  { path: 'templates', label: 'Templates', icon: LayoutGrid, match: ['templates'] },
  { path: 'billing', label: 'Billing', icon: Receipt, match: ['billing'] },
];
const foot = [
  { path: 'settings', label: 'Settings', icon: SettingsIcon, match: ['settings', 'account'] },
  { path: 'help', label: 'Help & support', icon: LifeBuoy, match: ['help'] },
];
const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const nowIso = () => new Date().toISOString();

export function WorkspacePage({ state, parts, link, edit, mode, query }: Ctx & { parts: string[] }) {
  const [section = '', a, b, c] = parts;
  const ctx: Ctx = { state, link, edit, mode, query };
  useEffect(() => { window.scrollTo({ top: 0 }); }, [section, a]);
  const wide = section === 'projects' && Boolean(a) && a !== 'new';
  const phone = useMedia('(max-width: 880px)');
  const tablet = useMedia('(max-width: 1100px)');
  const [inProject, setInProject] = useUiPref<'rail' | 'full'>('nav-in-project');
  const [elsewhere, setElsewhere] = useUiPref<'rail' | 'full'>('nav');
  const chosen = wide ? inProject : elsewhere;
  const rail = !phone && (chosen ? chosen === 'rail' : wide || tablet);
  const toggleRail = () => (wide ? setInProject : setElsewhere)(rail ? 'full' : 'rail');
  if (section === 'intake' || (section === 'clients' && a === 'new' && !b)) return <Intake {...ctx} asked={section === 'intake' ? a : undefined}/>;
  let page: ReactNode;
  if (section === 'clients' && a === 'new') page = <Replace to={link('projects/new?template=' + encodeURIComponent(b ?? ''))}/>;
  else if (section === 'clients' && a) page = <ClientDetail key={a} {...ctx} id={a}/>;
  else if (section === 'clients') page = <Clients {...ctx}/>;
  else if (section === 'templates' && a) page = <TemplateDetail key={a} {...ctx} id={a} clientId={query.get('client') ?? undefined}/>;
  else if (section === 'templates') page = <Templates {...ctx}/>;
  else if (section === 'projects' && a === 'new') page = <NewProject key={query.toString()} {...ctx}/>;
  else if (section === 'projects' && a) page = <ProjectPage {...ctx} id={a} phase={b} step={c}/>;
  else if (section === 'projects') page = <Projects {...ctx}/>;
  else if (section === 'solutions') page = <SolutionRedirect {...ctx} id={a} stage={b}/>;
  else if (section === 'billing' && a) page = <ClientBilling key={a} {...ctx} id={a}/>;
  else if (section === 'billing') page = <Billing {...ctx}/>;
  else if (section === 'account') page = <Replace to={link('settings/profile')}/>;
  else if (section === 'settings') page = <SettingsPage {...ctx} tab={a}/>;
  else if (section === 'help') page = <Help {...ctx}/>;
  else if (section === 'earlier') page = <Earlier {...ctx}/>;
  else if (section === '' || section === 'home') page = <Home {...ctx}/>;
  else page = <section className="page"><h1>Page not found</h1><p className="lede">This link doesn’t match anything in the workspace.</p><a className="btn-primary" href={link()}>Go to home</a></section>;
  const scope = mode === 'demo' ? 'Demo workspace' : mode === 'workspace' ? 'Clean workspace' : 'Your workspace';
  const tip = (label: string) => rail ? { 'aria-label': label, title: label } : {};
  const item = (n: typeof nav[number]) => { const Icon = n.icon; const active = n.match.includes(section); return <li key={n.label}><a href={link(n.path)} aria-current={active ? 'page' : undefined} {...tip(n.label)}><Icon size={18} aria-hidden="true"/><span className="side-label">{n.label}</span></a></li>; };
  const owner = state.account?.owner || state.name;
  const sample = 'Fictional sample data. Nothing here is a real client, deployment or payment.';
  return <div className={'shell' + (rail ? ' rail' : '')}>
    <aside className="sidebar" id="workspace-nav">
      <a className="btn-primary side-new" href={link('projects/new')} aria-current={section === 'projects' && a === 'new' ? 'page' : undefined} {...tip('New project')}><Plus size={16} aria-hidden="true"/><span className="side-label">New project</span></a>
      <nav aria-label="Workspace"><ul>{nav.map(item)}</ul></nav>
      <div className="side-foot">
        {mode === 'demo' && <p className="sample-note" title={rail ? sample : undefined}><span className="side-label">{sample}</span><span className="rail-only" aria-hidden="true">Sample</span></p>}
        <nav aria-label="Settings and help"><ul>{foot.map(item)}</ul></nav>
        <a className="ws-name" href={link('settings/profile')} {...tip(owner + ' · ' + scope)}><span className="ws-avatar" aria-hidden="true">{state.name.charAt(0).toUpperCase()}</span><span className="side-label"><strong>{owner}</strong><small>{state.account?.owner ? state.name + ' · ' : ''}{scope}</small></span></a>
        <button type="button" className="rail-toggle" aria-controls="workspace-nav" aria-expanded={!rail} onClick={toggleRail} aria-label={rail ? 'Expand navigation' : 'Collapse navigation'} title={rail ? 'Expand navigation' : 'Collapse navigation'}>
          {rail ? <PanelLeftOpen size={17} aria-hidden="true"/> : <PanelLeftClose size={17} aria-hidden="true"/>}<span className="side-label">Collapse</span></button>
      </div>
    </aside>
    <main className={'content' + (wide ? ' wide' : '')} id="main">{page}</main>
  </div>;
}

/* ---------------- Home ---------------- */

const phaseRank: Record<Phase, number> = { live: 0, deliver: 1, sell: 2, discover: 3 };
/** Projects in the order they need attention: problems first, then the closest to going live. Running ones last. */
function projectRows(state: Workspace, archived = false) {
  return (state.projects ?? []).filter(p => Boolean(p.archived) === archived).map(p => {
    const works = components(state, p);
    const n = projectNext(state, p);
    const running = works.length > 0 && works.every(runningInProduction) && n.phase === 'live' && n.label === 'Running smoothly';
    const x = latestProposal(p);
    const requested = works.flatMap(w => Object.entries(w.config.connections).filter(([, v]) => v === 'requested').map(([k]) => templateById(w.templateId)?.integrations.find(i => i.id === k)?.name ?? k));
    const d = decisionOf(x);
    const hold = !p.archived && n.phase === 'sell' && n.step === 'approval' && d === 'declined';
    const waiting = hold && x ? `On hold · proposal v${x.version} declined`
      : n.phase === 'sell' && n.step === 'approval' && x?.sharedAt && (d === 'awaiting' || d === 'postponed')
      ? `Proposal v${x.version} · ${d === 'postponed' ? 'postponed' : 'shared ' + fmt(x.sharedAt)}${x.decision?.followUp ? ' · follow up ' + fmt(x.decision.followUp) : ''}`
      : n.phase === 'deliver' && requested.length ? 'Access requested: ' + requested.join(', ') : undefined;
    const alert = n.phase === 'live' && !running;
    const blocked = !hold && /^Fix|declined/i.test(n.label);
    const client = state.clients.find(c => c.id === p.clientId)?.name ?? 'Client';
    return { p, n, running, waiting, hold, alert, blocked, rank: running ? 9 : phaseRank[n.phase], client, hue: works[0] ? templateById(works[0].templateId)!.hue : 'var(--line)' };
  }).sort((x, y) => x.rank - y.rank || y.p.updatedAt.localeCompare(x.p.updatedAt));
}

export function PhaseDots({ phase, live }: { phase: Phase; live?: boolean }) {
  const at = phases.indexOf(phase);
  return <span className={'p7' + (live ? ' live' : '')} role="img" aria-label={live ? 'Live' : phaseLabel[phase] + ', stage ' + (at + 1) + ' of ' + phases.length}>
    {phases.map((x, i) => <i key={x} className={i < at || live ? 'done' : i === at ? 'now' : ''}/>)}</span>;
}

type Row = ReturnType<typeof projectRows>[number];
const projectRow = (link: Ctx['link']) => (x: Row) => <li key={x.p.id}>
  <a href={link('projects/' + x.p.id + '/' + x.n.phase + '/' + x.n.step)}><span className="swatch" style={{ background: x.hue }} aria-hidden="true"/><span className="grow"><strong>{x.p.name || 'New project'}</strong><small>{x.client}</small></span>
    <PhaseDots phase={x.n.phase} live={x.running}/><span className="muted">{x.running ? 'Running' : x.waiting ?? phaseLabel[x.n.phase] + ' · ' + x.n.label}</span><ArrowRight size={16} aria-hidden="true"/></a></li>;

function Home({ state, link }: Ctx) {
  const rows = projectRows(state);
  if (!rows.length) return <section className="page empty-home">
    <p className="eyebrow">{state.name}</p>
    <h1>Start your first project</h1>
    <p className="lede">Tell us about a client. You’ll scope, price, propose and deliver an AI solution for them, one step at a time.</p>
    <div className="actions"><a className="btn-primary lg" href={link('projects/new')}>New project <ArrowRight size={18}/></a></div>
  </section>;
  const alerts = rows.filter(x => x.alert || x.blocked);
  const held = rows.filter(x => x.hold);
  const waiting = rows.filter(x => x.waiting && !x.hold && !x.alert && !x.blocked);
  const next = rows.filter(x => !x.running && !x.alert && !x.blocked && !x.waiting);
  const running = rows.filter(x => x.running);
  const top = alerts[0] ?? next[0];
  return <section className="page home">
    <div className="page-head"><div><h1>{top ? 'What’s next' : waiting.length ? 'Waiting on clients' : running.length ? 'Everything is running' : 'Nothing needs you right now'}</h1></div></div>
    {top && <a className="next-card" href={link('projects/' + top.p.id + '/' + top.n.phase + '/' + top.n.step)}>
      <span className="swatch" style={{ background: top.hue }} aria-hidden="true"/>
      <span className="grow"><small>{top.client} · {top.p.name || 'New project'}</small><strong>{top.n.label}</strong><PhaseDots phase={top.n.phase}/></span>
      <span className="btn-primary">Continue <ArrowRight size={16}/></span></a>}
    {alerts.length > (top === alerts[0] ? 1 : 0) && <><h2 className="section-title"><CircleAlert size={15} aria-hidden="true"/> Needs attention</h2><ul className="rows">{alerts.filter(x => x !== top).map(projectRow(link))}</ul></>}
    {waiting.length > 0 && <><h2 className="section-title"><Clock size={15} aria-hidden="true"/> Waiting on clients</h2><ul className="rows">{waiting.map(projectRow(link))}</ul></>}
    {next.filter(x => x !== top).length > 0 && <><h2 className="section-title">In progress</h2><ul className="rows">{next.filter(x => x !== top).map(projectRow(link))}</ul></>}
    {running.length > 0 && <><h2 className="section-title">Live</h2><ul className="rows">{running.map(projectRow(link))}</ul></>}
    {held.length > 0 && <><h2 className="section-title"><PauseCircle size={15} aria-hidden="true"/> On hold</h2><ul className="rows">{held.map(projectRow(link))}</ul></>}
  </section>;
}

/* ---------------- Projects ---------------- */

function Projects({ state, link, query }: Ctx) {
  const archived = query.has('archived');
  const rows = projectRows(state, archived);
  const [q, setQ] = useState('');
  const wanted = query.get('stage');
  const filter = (phases as string[]).includes(wanted ?? '') ? wanted as Phase : undefined;
  const term = q.trim().toLowerCase();
  const shown = rows.filter(x => (!filter || x.n.phase === filter) && (!term || (x.p.name + ' ' + x.client).toLowerCase().includes(term)));
  const archivedCount = (state.projects ?? []).filter(p => p.archived).length;
  return <section className="page">
    <div className="page-head"><div><h1>{archived ? 'Archived projects' : 'Projects'}</h1></div><div className="actions"><a className="btn-ghost" href={link('projects/new')}><Plus size={16}/> New project</a></div></div>
    {rows.length > 0 && <div className="proj-tools">
      <label className="search"><Search size={15} aria-hidden="true"/><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search projects or clients" aria-label="Search projects"/></label>
      <nav className="stage-filter" aria-label="Filter by stage">
        <a href={link('projects' + (archived ? '?archived' : ''))} aria-current={!filter ? 'page' : undefined}>All <small>{rows.length}</small></a>
        {phases.map(ph => { const n = rows.filter(x => x.n.phase === ph).length; return <a key={ph} href={link('projects?stage=' + ph + (archived ? '&archived' : ''))} aria-current={filter === ph ? 'page' : undefined}>{phaseLabel[ph]} <small>{n}</small></a>; })}
      </nav></div>}
    {shown.length ? <ul className="rows">{shown.map(projectRow(link))}</ul>
      : rows.length ? <p className="muted">{term ? `Nothing matches “${q.trim()}”.` : `No projects in ${phaseLabel[filter!]}.`}</p>
      : archived ? <p className="muted">No archived projects.</p>
      : <div className="empty"><p>No projects yet.</p><a className="btn-primary" href={link('projects/new')}>New project</a></div>}
    {(archivedCount > 0 || archived) && <p className="fine"><a className="btn-link sm" href={link(archived ? 'projects' : 'projects?archived')}>{archived ? <><ArrowLeft size={13}/> Active projects</> : <><Archive size={13}/> Archived ({archivedCount})</>}</a></p>}
  </section>;
}

/** Links from before projects open the owning project at the matching stage. */
function SolutionRedirect({ state, link, id, stage }: Ctx & { id?: string; stage?: string }) {
  const w = id ? state.work.find(x => x.id === id) : undefined;
  const p = w && projectOf(state, w);
  const s = stage === 'explore' ? 'earnings' : stage as Stage | undefined;
  const at = s && (stages as string[]).includes(s) ? stageAt(s) : undefined;
  const to = !p ? link('projects') : link('projects/' + p.id + (at ? '/' + at.phase + '/' + at.step : '') + (p.componentIds.length > 1 ? '?c=' + w!.id : ''));
  return <Replace to={to}/>;
}

/* ---------------- New project ---------------- */

/** Starts a project for a client. `?first` follows the sample: a fresh real client, with nothing carried over. `?template=` starts from a template. */
const nameFor = (website: string) => inferName(undefined, website);

function NewProject({ state, link, edit, query }: Ctx) {
  const first = query.has('first');
  const t = templateById(query.get('template') ?? undefined);
  const preset = state.clients.find(c => c.id === query.get('client'));
  const [mode, setMode] = useState<'existing' | 'new'>(preset || (state.clients.length && !first) ? 'existing' : 'new');
  const [clientId, setClientId] = useState(preset?.id ?? '');
  const [website, setWebsite] = useState('');
  const [name, setName] = useState('');
  const [named, setNamed] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<{ field: 'client' | 'website' | 'name' | 'form'; text: ReactNode } | null>(null);
  const busy = useRef(false);
  const fail = (field: NonNullable<typeof error>['field'], text: ReactNode) => { setError({ field, text }); document.getElementById('np-' + field)?.focus(); };
  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    if (mode === 'existing' && !clientId) { fail('client', 'Choose a client, or switch to New client.'); return; }
    if (mode === 'new') {
      if (website.trim() && !hostOf(website)) { fail('website', 'That website doesn’t look right. Try something like example.com.'); return; }
      if (!name.trim() && !hostOf(website)) { fail('website', 'Add the client’s website, or type their name below.'); return; }
      const existing = findClient(state, { name: name.trim() || nameFor(website), website });
      if (existing) { setError({ field: 'form', text: <>{existing.name} is already a client. <button type="button" className="btn-link sm" onClick={() => { setMode('existing'); setClientId(existing.id); setError(null); }}>Use {existing.name}</button></> }); return; }
    }
    busy.current = true;
    let dest = '';
    edit(s => {
      const c = mode === 'existing' ? s.clients.find(x => x.id === clientId)
        : upsertClient(s, { ...blankClient(), name: name.trim() || nameFor(website), website: website.trim(), nameEdited: named, origin: hostOf(website).endsWith('.example') ? 'fictional' : undefined });
      if (!c) return;
      const p = createProject(s, c.id, t ? [t.id] : [], t ? 'template' : 'workspace');
      p.clientConfirmed ??= nowIso();
      if (p.componentIds.length && p.solutionsConfirmed) { dest = 'projects/' + p.id; return; }
      dest = 'projects/' + p.id + '/discover/questions';
    });
    location.hash = link(dest);
  }
  const fill = (i: number) => { setMode('new'); setWebsite(sampleClients[i].website); setName(sampleClients[i].name); setNamed(false); setError(null); };
  const switchTo = (m: typeof mode) => { setMode(m); setError(null); };
  const term = search.trim().toLowerCase();
  const sorted = [...state.clients].sort((x, y) => x.name.localeCompare(y.name));
  const found = sorted.filter(c => !term || (c.name + ' ' + c.website).toLowerCase().includes(term));
  const picked = state.clients.find(c => c.id === clientId);
  const inferred = !named && Boolean(name) && Boolean(hostOf(website));
  const err = (f: NonNullable<typeof error>['field']) => error?.field === f ? { 'aria-invalid': true, 'aria-describedby': 'np-' + f + '-error' } : {};
  const msg = (f: NonNullable<typeof error>['field']) => error?.field === f && <p className="field-error" id={'np-' + f + '-error'} role="alert">{error.text}</p>;
  return <section className="page new-project np28">
    <a className="back" href={link(t ? 'templates/' + t.id : 'projects')}><ArrowLeft size={14}/> {t ? t.name : 'Projects'}</a>
    <div className="np28-card">
      <h1>{first ? 'Let’s start with your client.' : t ? <>Who is the {t.name} for?</> : 'Who is this project for?'}</h1>
      {first && <p className="lede">Nothing from the sample carries over.</p>}
      <form onSubmit={submit} noValidate>
        {state.clients.length > 0 && <div className="segmented np28-seg" role="radiogroup" aria-label="Client">
          <button type="button" role="radio" aria-checked={mode === 'existing'} onClick={() => switchTo('existing')}>Existing client</button>
          <button type="button" role="radio" aria-checked={mode === 'new'} onClick={() => switchTo('new')}>New client</button></div>}
        {mode === 'existing' ? <div className="np28-pane" key="existing">
          <label className="search np28-search"><Search size={15} aria-hidden="true"/><input id="np-client" type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${state.clients.length} clients`} aria-label="Search clients" {...err('client')}/></label>
          {found.length ? <ul className="pick-client" role="radiogroup" aria-label="Clients">{found.map(c => <li key={c.id}>
            <button type="button" role="radio" aria-checked={clientId === c.id} onClick={() => { setClientId(c.id); setError(null); }}><span className="client-avatar" aria-hidden="true">{c.name.charAt(0).toUpperCase()}</span>
              <span className="grow"><strong>{c.name}</strong><small>{hostOf(c.website) || 'No website'}{c.origin === 'fictional' ? ' · fictional' : ''}</small></span>{clientId === c.id && <Check size={16} aria-hidden="true"/>}</button></li>)}</ul>
            : <p className="np28-none">No client matches “{search.trim()}”. <button type="button" className="btn-link sm" onClick={() => { switchTo('new'); if (!hostOf(search)) { setName(search.trim()); setNamed(true); } else setWebsite(search.trim()); }}>Add it as a new client</button></p>}
          {msg('client')}
        </div> : <div className="np28-pane" key="new">
          <label className="np28-field"><span>Website</span><input id="np-website" autoFocus={first || !state.clients.length || undefined} value={website} inputMode="url" autoComplete="url" maxLength={300} placeholder="clientname.com" {...err('website')}
            onChange={e => { setWebsite(e.target.value); setError(null); if (!named) setName(hostOf(e.target.value) ? nameFor(e.target.value) : ''); }}/></label>
          {msg('website')}
          <label className="np28-field"><span>Client name</span><input id="np-name" value={name} maxLength={120} placeholder="Taken from the website" {...err('name')}
            onChange={e => { setName(e.target.value); setNamed(e.target.value.trim() !== ''); setError(null); }}/></label>
          {inferred && <p className="np28-hint">Taken from the website. Change it if it’s not quite right.</p>}
          {msg('name')}
        </div>}
        {msg('form')}
        <button className="btn-primary lg np28-go">{picked && mode === 'existing' ? <>Continue with {picked.name}</> : 'Continue'} <ArrowRight size={18}/></button>
      </form>
      {mode === 'new' && <div className="np28-fill"><FillDemo count={sampleClients.length} onFill={fill}/></div>}
    </div>
  </section>;
}

/* ---------------- Clients ---------------- */

function download(name: string, rows: string[][]) {
  const esc = (v: string) => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  const blob = new Blob([rows.map(r => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function addAll(edit: Edit, clients: Client[]) {
  let added = 0, dup = 0;
  edit(s => { for (const c of clients) { if (findClient(s, c)) { dup++; continue; } upsertClient(s, c); added++; } });
  return { added, dup };
}

function Clients({ state, link, edit }: Ctx) {
  const [flash, setFlash] = useFlash(5000);
  const file = useRef<HTMLInputElement>(null);
  const [staged, setStaged] = useState<{ source: string; clients: Client[]; skipped: number; sample?: boolean } | null>(null);
  const earlier = useMemo(() => olderWorkspaces().reduce((n, s) => n + s.clients.length, 0), []);
  function stage(rows: string[][], source: string, sample?: boolean) {
    const { clients, skipped, error } = importRows(rows);
    if (error) { setFlash(error); return; }
    setStaged({ source, clients: sample ? clients.map(c => ({ ...c, origin: 'fictional' as const })) : clients, skipped, sample });
  }
  async function onFile(f?: File) {
    if (!f) return;
    try { stage(/\.xlsx$/i.test(f.name) ? await xlsxRows(await f.arrayBuffer()) : csvParse(await f.text()), f.name); }
    catch { setFlash('That file couldn’t be read. Use a CSV or XLSX file with a “name” column.'); }
    finally { if (file.current) file.current.value = ''; }
  }
  function confirmImport() {
    if (!staged) return;
    const { added, dup } = addAll(edit, staged.clients);
    setFlash(`Imported ${added} client${added === 1 ? '' : 's'}.${dup ? ' ' + dup + ' already in your list.' : ''}${staged.skipped ? ' ' + staged.skipped + ' row(s) without a name skipped.' : ''}`);
    setStaged(null);
  }
  return <section className="page">
    <div className="page-head"><div><h1>Clients</h1></div>
      <div className="actions"><a className="btn-primary" href={link('clients/new')}><Plus size={16}/> Add client</a></div></div>
    <Flash message={flash}/>
    {state.clients.length ? <ul className="rows client-rows">{state.clients.map(c => {
      const work = state.work.filter(w => w.clientId === c.id);
      const live = work.filter(w => liveRelease(w));
      const projects = (state.projects ?? []).filter(x => x.clientId === c.id).length;
      const attention = work.some(w => health(w).state === 'attention' || health(w).state === 'usage');
      const best = !work.length ? matchesFor(c)[0] : undefined;
      return <li key={c.id}><a href={link('clients/' + c.id)}>
        <span className="client-avatar" aria-hidden="true">{c.name.charAt(0).toUpperCase()}</span>
        <span className="grow"><strong>{c.name}</strong><small>{hostOf(c.website) || 'No website'}{c.origin === 'fictional' ? ' · fictional' : c.origin === 'imported' ? ' · imported' : ''}</small></span>
        <span className="muted">{projects ? `${projects} project${projects === 1 ? '' : 's'}${live.length ? ' · ' + live.length + ' live' : ''}` : best ? 'Fits ' + best.template.name : 'No opportunity yet'}</span>
        {attention ? <Status tone="warn">Needs attention</Status> : live.length ? <Status tone="ok">Live</Status> : null}
        <ArrowRight size={16} aria-hidden="true"/></a></li>; })}</ul>
      : <div className="empty"><p>No clients yet.</p><a className="btn-primary" href={link('clients/new')}>Add your first client</a></div>}
    <div className="quiet-actions">
      <button className="btn-ghost sm" onClick={() => file.current?.click()}><FileUp size={15}/> Import CSV or XLSX</button>
      <FillDemo label="Fill demo data: sample import" onFill={() => stage(csvParse(sampleImportCsv), 'sample-clients.csv', true)}/>
      <input ref={file} type="file" accept=".csv,.xlsx,text/csv" hidden aria-label="Import clients file" onChange={e => onFile(e.target.files?.[0])}/>
      {state.clients.length > 0 && <button className="btn-ghost sm" onClick={() => download(state.name.replace(/[^\w]+/g, '-').toLowerCase() + '-clients.csv',
        [['name', 'website', 'needs', 'notes', 'solutions'], ...state.clients.map(c => [c.name, c.website, c.told.join('; '), c.note, state.work.filter(w => w.clientId === c.id).map(w => templateById(w.templateId)?.name ?? '').join('; ')])])}><Download size={15}/> Export CSV</button>}
      {earlier > 0 && <a className="btn-link sm" href={link('earlier')}>Records from the earlier prototype ({earlier})</a>}
    </div>
    <Dialog open={Boolean(staged)} onClose={() => setStaged(null)} title="Review the import" closable>
      {staged && <>
        <p className="muted">{staged.source}{staged.sample ? ' · fictional sample' : ''}. Nothing is added until you confirm.</p>
        <ul className="import-preview">{staged.clients.map((c, i) => { const dup = findClient(state, c); return <li key={i} className={dup ? 'dup' : ''}><strong>{c.name}</strong><small>{hostOf(c.website) || 'No website'}{dup ? ' · already in your clients, will be skipped' : ''}</small></li>; })}</ul>
        {staged.skipped > 0 && <p className="hint">{staged.skipped} row(s) without a name will be skipped.</p>}
        <div className="actions"><button className="btn-primary" onClick={confirmImport}>Import {staged.clients.filter(c => !findClient(state, c)).length} clients</button><button className="btn-ghost" onClick={() => setStaged(null)}>Cancel</button></div>
      </>}
    </Dialog>
  </section>;
}

/** Adding a client from the workspace: the onboarding journey and its components, with registration skipped. */
function Intake({ state, link, edit, asked }: Ctx & { asked?: string }) {
  const draft = state.intake;
  const named = legacyStages[asked ?? ''] ?? asked;
  useEffect(() => { if (!draft || (!asked && draft.stage === 'save')) edit(s => { s.intake = blankDraft(); }); }, [Boolean(draft)]);
  if (!draft) return null;
  const wanted = draftStages.includes(named as DraftStage) ? named as DraftStage : draft.stage;
  const stage = allowedStage(draft, wanted) ? wanted : allowedStage(draft, draft.stage) ? draft.stage : 'client';
  const to = (s: DraftStage) => link('intake/' + s);
  const go = (s: DraftStage, options?: { replace?: boolean }) => { edit(w => { if (w.intake) w.intake.stage = s; }); if (options?.replace) location.replace(to(s)); else location.hash = to(s); };
  return <>
    {asked !== stage && <Replace to={to(stage)}/>}
    <Onboarding key="intake" variant="workspace" draft={draft} agency={state.agency} stage={stage} go={go}
      setDraft={fn => edit(w => { w.intake = fn(w.intake ?? blankDraft()); })}
      save={() => {
        let dest = '';
        edit(w => { if (!w.intake) return; dest = saveDraft(w, w.intake); delete w.intake; });
        location.hash = link(dest);
      }}/>
  </>;
}

function Replace({ to }: { to: string }) {
  useEffect(() => { if (location.hash !== to) location.replace(to); }, [to]);
  return null;
}

function useSiteReading(client: Client | undefined, edit: Edit) {
  const [reading, setReading] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!client || !hostOf(client.website) || (client.site && !tick)) return;
    const controller = new AbortController();
    const id = client.id;
    setReading(true);
    readSite(client.website, controller.signal, client.sample)
      .then(site => edit(s => { const c = s.clients.find(x => x.id === id); if (c) c.site = site; }))
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setReading(false); });
    return () => { controller.abort(); setReading(false); };
  }, [client?.id, client?.website, tick]);
  return { reading, reread: () => setTick(n => n + 1) };
}

function SiteSummary({ site, reading, reread, hasWebsite }: { site?: SiteRead; reading: boolean; reread: () => void; hasWebsite: boolean }) {
  if (reading) return <p className="muted"><Loader2 size={14} className="spin"/> Reading their homepage…</p>;
  if (!site) return <p className="muted">{hasWebsite ? 'Not read yet.' : 'No website to read.'} Add what they need below.</p>;
  const label = site.status === 'read' || site.status === 'fictional' ? siteSource(site) : site.status === 'unavailable' ? 'Homepage reading unavailable' : 'Couldn’t read the homepage';
  return <div className="site-summary">
    <small>{label}{site.at && site.status === 'read' ? ' · ' + new Date(site.at).toLocaleDateString() : ''}</small>
    {(site.status === 'read' || site.status === 'fictional') ? <>
      {site.title && <strong>{site.title}</strong>}
      {site.description && <p>{site.description}</p>}
      {site.tech && site.tech.length > 0 && <p className="tags">{site.tech.map(x => <span key={x.name} className="tag">{x.name}</span>)}</p>}
    </> : <p className="muted">{site.error || 'Tell us what they need instead.'}</p>}
    {site.status !== 'fictional' && <button className="btn-link sm" onClick={reread}>Read again</button>}
  </div>;
}

function ClientDetail({ state, link, edit, id }: Ctx & { id: string }) {
  const client = state.clients.find(c => c.id === id);
  const { reading, reread } = useSiteReading(client, edit);
  const [templateId, setTemplateId] = useState('');
  const [caps, setCaps] = useState<Record<string, string[]>>({});
  const [estimates, setEstimates] = useState<Record<string, Estimate>>({});
  const [progress, setProgress] = useState<Record<string, Progress>>({});
  const starting = useRef(false);
  if (!client) return <section className="page"><h1>Client not found</h1><p className="lede">It may have been removed, or this link belongs to another workspace.</p><a className="btn-primary" href={link('clients')}>Back to clients</a></section>;
  const work = state.work.filter(w => w.clientId === client.id);
  const { recommended } = rankedFor(client);
  const fresh = recommended.filter(m => !work.some(w => w.templateId === m.template.id));
  const shownId = templateId || fresh[0]?.template.id || '';
  const setClient = (fn: (c: Client) => void) => edit(s => { const c = s.clients.find(x => x.id === id); if (c) fn(c); });
  const projects = (state.projects ?? []).filter(x => x.clientId === client.id && components(state, x).length);
  const begin = (t: Template) => {
    if (starting.current) return;
    const existing = work.find(w => w.templateId === t.id && w.projectId);
    if (existing) { location.hash = link('projects/' + existing.projectId); return; }
    starting.current = true;
    let pid = '';
    edit(s => { pid = createProject(s, client.id, [t.id], 'workspace', () => ({ caps: caps[t.id], estimate: estimates[t.id], progress: progress[t.id] })).id; });
    location.hash = link('projects/' + pid);
  };
  const updateClient = (patch: Partial<Client>) => edit(s => { const c = s.clients.find(x => x.id === id); if (c) Object.assign(c, patch); });
  const host = hostOf(client.website);
  return <section className="page client-page">
    <a className="back" href={link('clients')}>← Clients</a>
    <div className="page-head"><div><h1>{client.name}</h1>{host && <p className="lede">{client.origin === 'fictional' || host.endsWith('.example') ? <><Globe size={14}/> {host} · fictional</> : <a href={'https://' + host} target="_blank" rel="noreferrer"><Globe size={14}/> {host} <ExternalLink size={12}/></a>}</p>}</div>
      <div className="actions">{work.some(w => liveRelease(w)) && <a className="btn-ghost sm" href={link('billing/' + client.id)}>Billing for {client.name}</a>}<a className="btn-ghost sm" href={link('projects/new?client=' + client.id)}><Plus size={14}/> New project</a></div></div>
    {projects.length > 0 && <><h2 className="section-title">Projects</h2><ul className="rows">{projectRows(state).filter(x => x.p.clientId === client.id).map(projectRow(link))}</ul></>}
    <details className="client-facts-panel">
      <summary><ChevronDown size={16} aria-hidden="true"/>What we know about {client.name}</summary>
      <div className="client-facts">
        <div><h3>From their website</h3><SiteSummary site={client.site} reading={reading} reread={reread} hasWebsite={Boolean(host)}/></div>
        <div><h3>What they need</h3>
          <div className="chip-set" role="group" aria-label="What they need">{needs.map(n => <button key={n.id} className={'chip' + (client.told.includes(n.id) ? ' on' : '')} aria-pressed={client.told.includes(n.id)} onClick={() => setClient(c => { c.told = c.told.includes(n.id) ? c.told.filter(x => x !== n.id) : [...c.told, n.id]; })}>{n.label}</button>)}</div>
        </div>
        <div className="client-shared"><h3>Shared context</h3><p className="muted">Notes, files and links every project for {client.name} can use.</p><ContextInput client={client} update={updateClient}/></div>
      </div>
    </details>
    {reading && !client.site ? <div className="block"><p className="muted"><Loader2 size={14} className="spin"/> Reading their homepage…</p></div>
      : <Opportunities client={client} templateId={shownId} onTemplate={setTemplateId}
        heading={<h2 className="opp-title sm">{fresh.length ? <>Opportunities for {client.name}</> : work.length ? <>No other clear opportunity</> : <>No clear opportunity yet</>}</h2>}
        capsFor={t => caps[t.id] ?? work.find(w => w.templateId === t.id)?.config.capabilities ?? capabilitiesFor(t, client)} onCaps={(t, ids) => setCaps(c => ({ ...c, [t.id]: ids }))}
        estimateFor={t => estimates[t.id] ?? work.find(w => w.templateId === t.id)?.estimate ?? estimateFor(t, client, state.agency)}
        progressFor={t => progress[t.id] ?? work.find(w => w.templateId === t.id)?.progress ?? emptyProgress()} onProgress={(t, p) => setProgress(x => ({ ...x, [t.id]: p }))}
        cta={t => { const existing = work.find(w => w.templateId === t.id && w.projectId); return <button className="btn-primary xl" onClick={() => begin(t)}>{existing ? 'Open the project' : 'Start a project for ' + client.name + '’s ' + surfaceNoun(t)} <ArrowRight size={20}/></button>; }}/>}
  </section>;
}

/* ---------------- Templates ---------------- */

const sampleClient = (t: Template): DemoClient => ({ name: t.id === 'shopify' ? 'Sample store' : 'Sample business', host: '', kind: t.id === 'shopify' ? 'retail' : t.id === 'leads' ? 'beauty' : 'general' });

function Templates({ link }: Ctx) {
  return <section className="page">
    <div className="page-head"><div><h1>Templates</h1></div></div>
    <ul className="template-grid video-grid">{templates.map(t => <li key={t.id} style={{ ['--hue' as string]: t.hue }}>
      <WalkthroughVideo t={t}/>
      <div className="tpl-body">
        <h2>{t.name}</h2>
        <p>{t.tagline}</p>
        <div className="tpl-actions v34"><a className="btn-primary" href={link('projects/new?template=' + t.id)}>Start building <ArrowRight size={16}/></a><a className="btn-ghost" href={link('templates/' + t.id)}>Explore template</a></div>
      </div>
    </li>)}</ul>
  </section>;
}

function TemplateDetail({ state, link, id, clientId, query }: Ctx & { id: string; clientId?: string }) {
  const t = templateById(id);
  const [forClient, setForClient] = useState(clientId ?? '');
  if (!t) return <section className="page"><h1>Template not found</h1><a className="btn-primary" href={link('templates')}>All templates</a></section>;
  const client = state.clients.find(c => c.id === forClient);
  const extension = t.capabilities.find(c => c.id === query.get('with') && !c.core);
  const caps = extension ? [...defaultCapabilities(t), extension.id] : defaultCapabilities(t);
  const r = economics(t, caps, defaultEstimate(t));
  const existing = client && state.work.find(w => w.clientId === client.id && w.templateId === t.id);
  return <section className="page template-page" style={{ ['--hue' as string]: t.hue }}>
    <a className="back" href={link('templates')}>← Templates</a>
    <div className="page-head"><div><p className="eyebrow"><span className="swatch" style={{ background: t.hue }}/>{t.surfaceLabel}</p><h1>{t.name}</h1><p className="lede">{t.outcome}</p></div></div>
    <div className="use-bar">
      {state.clients.length > 0 && <label className="mini-field inline"><span>Show it for</span><select value={forClient} onChange={e => setForClient(e.target.value)}><option value="">A sample business</option>{state.clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      <span className="spacer"/>
      {client ? existing?.projectId ? <a className="btn-primary" href={link('projects/' + existing.projectId)}>Open {client.name}’s project <ArrowRight size={16}/></a>
        : <a className="btn-primary" href={link('clients/' + client.id)}>See the fit for {client.name} <ArrowRight size={16}/></a>
        : <a className="btn-primary" href={link('projects/new?template=' + t.id)}>Start building <ArrowRight size={16}/></a>}
    </div>
    <Playground key={forClient + caps.join()} t={t} client={client ? demoClientFor(client) : extension?.suggest ? { name: 'Sample supplier', host: '', kind: extension.suggest[0] } : sampleClient(t)} caps={caps} assistantName={client ? client.name + ' assistant' : 'Assistant'} approval label="Template demo · sample data"/>
    <div className="facts-grid">
      <div><h3>Who buys it</h3><p>{t.buyer}</p></div>
      <div><h3>The problem</h3><p>{t.problem}</p></div>
      <div><h3>Starting economics</h3><p><strong>{usd(r.setupPrice)}</strong> setup · <strong>{usd(r.monthlyPrice)}</strong>/month<br/><span className="muted">{pct(r.monthlyMargin)} monthly margin · worth ≈ {usd(r.clientValue)}/month to the client</span></p></div>
    </div>
    <Disclosure title={'Capabilities (' + t.capabilities.length + ')'} open><ul className="caps">{t.capabilities.map(c => <li key={c.id} className={c.core || c.on ? 'on' : 'off'}><span aria-hidden="true">{c.core || c.on ? '✓' : '+'}</span><div><strong>{c.name}{c.core || c.on ? '' : ' · optional'}</strong><small>{c.detail}{c.consequential ? ' Waits for confirmation.' : ''}</small></div></li>)}</ul></Disclosure>
    <Disclosure title={'Integrations (' + t.integrations.length + ')'}><ul className="plain">{t.integrations.map(i => <li key={i.id}><strong>{i.name}</strong> · {i.examples}. Access: {i.scope.toLowerCase()}.</li>)}</ul><p className="fine">Connectors are built during implementation against each provider’s documented API.</p></Disclosure>
    <Disclosure title="Prerequisites and limitations"><ul className="plain">{t.prerequisites.map(x => <li key={x}>{x}</li>)}{t.limitations.map(x => <li key={x} className="limit">{x}</li>)}</ul></Disclosure>
    <Disclosure title="How it’s built, tested and run"><ol className="plain">{t.build.map(x => <li key={x}>{x}</li>)}</ol><p className="muted">{t.howItRuns}</p><p><strong>Before deployment:</strong> every enabled capability passes a sandbox test, the client approves data access, and failures reach a named person.</p><p><strong>Maintenance:</strong> {t.maintenance.join('; ')}.</p></Disclosure>
    <Disclosure title="Usage and cost assumptions"><p>Per {t.usage.unit.replace(/s$/, '')}: about {num(t.usage.inputTokens)} input and {num(t.usage.outputTokens)} output tokens and {t.usage.calls} tool calls. Starting volume {num(t.usage.volume)} {t.usage.unit} a month. Projected operating cost {usdc(r.monthlyCost)} a month.</p><p className="fine">Model and hosting rates are published prices checked {published.checked}. Labour rates are illustrative and editable.</p></Disclosure>
  </section>;
}

/* ---------------- Billing ---------------- */

type Basis = 'projected' | 'manual' | 'simulated' | 'actual';
const less = (n: number, f: (n: number) => string) => (n > 0 ? '−' : '') + f(n);
const tone = (n: number) => n < 0 ? 'neg' : n > 0 ? 'pos' : '';
const basisText: Record<Basis, string> = { projected: 'Projected', manual: 'Manual', simulated: 'Simulated', actual: 'Actual' };
const Basis = ({ b }: { b: Basis }) => <span className={'basis basis-' + b}>{basisText[b]}</span>;

function Billing({ state, link }: Ctx) {
  const p = portfolio(state);
  const name = (id: string) => state.clients.find(c => c.id === id)?.name ?? 'Client';
  const ledgers = state.clients.map(c => ({ c, l: clientLedger(state, c.id) })).filter(x => x.l.rows.length).sort((a, b) => b.l.monthlyProfit - a.l.monthlyProfit);
  const total = (f: (l: ReturnType<typeof clientLedger>) => number) => ledgers.reduce((s, x) => s + f(x.l), 0);
  const mrr = total(l => l.monthlyRevenue), opex = total(l => l.monthlyCost), once = total(l => l.oneTimeCost), setup = total(l => l.setupRevenue);
  const monthlyProfit = mrr - opex, setupProfit = setup - once;
  const yearRevenue = setup + 12 * mrr, yearProfit = setupProfit + 12 * monthlyProfit;
  const hasManual = (state.expenses ?? []).length > 0;
  const exportCsv = () => download('billing-by-client.csv', [['client', 'live_solutions', 'monthly_revenue_projected', 'monthly_cost', 'monthly_profit', 'monthly_margin_pct', 'one_time_revenue_projected', 'one_time_cost', 'manual_expenses_included'],
    ...ledgers.map(({ c, l }) => [c.name, String(l.rows.length), l.monthlyRevenue.toFixed(2), l.monthlyCost.toFixed(2), l.monthlyProfit.toFixed(2), l.monthlyMargin === null ? '' : l.monthlyMargin.toFixed(1), l.setupRevenue.toFixed(2), l.oneTimeCost.toFixed(2), l.expenses.length ? 'yes' : 'no'])]);
  return <section className="page billing">
    <div className="page-head"><div><h1>Billing</h1><p className="lede">Profitability per client. Only solutions that passed their tests and are live count here.</p></div>
      {ledgers.length > 0 && <div className="actions"><button className="btn-ghost sm" onClick={exportCsv}><Download size={15}/> Export CSV</button></div>}</div>
    <div className="bill-hero">
      <div className="bh-main"><small>Gross profit, first 12 months <Basis b="projected"/></small><strong className={yearProfit < 0 ? 'neg' : ''}>{usd(yearProfit)}</strong><span>{yearRevenue ? pct(yearProfit / yearRevenue * 100) + ' margin' : 'No live revenue yet'} · {ledgers.length} billable client{ledgers.length === 1 ? '' : 's'}</span></div>
      <dl className="bh-grid">
        <div><dt>Recurring revenue</dt><dd>{usd(mrr)}<small>/month</small></dd></div>
        <div><dt>Operating costs</dt><dd>{usdc(opex)}<small>/month{hasManual ? ' · incl. manual' : ''}</small></dd></div>
        <div><dt>Monthly profit</dt><dd className={monthlyProfit < 0 ? 'neg' : ''}>{usd(monthlyProfit)}<small>{pct(mrr ? monthlyProfit / mrr * 100 : null)}</small></dd></div>
        <div><dt>One-time revenue</dt><dd>{usd(setup)}</dd></div>
        <div><dt>One-time costs</dt><dd>{usd(once)}</dd></div>
        <div><dt>One-time profit</dt><dd className={setupProfit < 0 ? 'neg' : ''}>{usd(setupProfit)}<small>{pct(setup ? setupProfit / setup * 100 : null)}</small></dd></div>
      </dl>
    </div>
    {!ledgers.length && <div className="empty"><p>No billable clients yet. Opportunities count once they’re tested and deployed.</p><a className="btn-primary" href={link('clients')}>Go to clients</a></div>}
    {ledgers.length > 0 && <ul className="profit-rows">{ledgers.map(({ c, l }) => { const max = Math.max(...ledgers.map(x => x.l.monthlyRevenue), 1); return <li key={c.id}><a href={link('billing/' + c.id)}>
      <span className="grow"><strong>{c.name}</strong><small>{l.rows.map(x => x.t.name).join(', ')}</small></span>
      <span className="pr-bar" aria-hidden="true"><i className="cost" style={{ width: Math.min(l.monthlyCost, l.monthlyRevenue || l.monthlyCost) / max * 100 + '%' }}/><i className="profit" style={{ width: Math.max(0, l.monthlyProfit) / max * 100 + '%' }}/></span>
      <span className="pr-num"><strong className={l.monthlyProfit < 0 ? 'neg' : ''}>{usd(l.monthlyProfit)}</strong><small>/mo · {pct(l.monthlyMargin)}</small></span>
      <ArrowRight size={16} aria-hidden="true"/></a></li>; })}</ul>}
        <ProjectsBilling state={state} link={link}/>
    {p.pipeline.length > 0 && <Disclosure title={'Pipeline, not counted (' + p.pipeline.length + ')'}><ul className="plain">{p.pipeline.map(x => <li key={x.w.id}><a href={link('projects/' + (x.w.projectId ?? ''))}>{name(x.w.clientId)} · {x.t.name}</a>: {usd(x.r.setupPrice)} setup + {usd(x.r.monthlyPrice)}/month projected.</li>)}</ul><p className="fine">{usd(p.pipelineSetup)} setup and {usd(p.pipelineMonthly)}/month if all of it goes live.</p></Disclosure>}
    <BasisLegend/>
  </section>;
}

function ProjectsBilling({ state, link }: { state: Workspace; link: Ctx['link'] }) {
  const rows = (state.projects ?? []).filter(x => components(state, x).length).map(x => ({ x, l: projectLedger(state, x.id), client: state.clients.find(c => c.id === x.clientId)?.name ?? 'Client' }));
  if (!rows.length) return null;
  return <><h2 className="section-title">By project</h2>
    <table className="bill-table"><thead><tr><th scope="col">Project</th><th scope="col" className="r">Live monthly profit</th><th scope="col" className="r">Projected monthly</th><th scope="col" className="r">Projected setup</th></tr></thead>
      <tbody>{rows.map(({ x, l, client }) => <tr key={x.id}><th scope="row"><a href={link('projects/' + x.id + '/manage/billing')}>{x.name}</a><small>{client}</small></th>
        <td className={'r' + (l.actual.monthlyProfit < 0 ? ' neg' : '')}>{l.actual.rows.length ? usdc(l.actual.monthlyProfit) : '—'}</td><td className="r">{usd(l.projected.monthly)}</td><td className="r">{usd(l.projected.setup)}</td></tr>)}</tbody></table>
    <p className="fine">Live figures count verified Production releases only. Projected figures are your prices for everything in the project.</p></>;
}

function BasisLegend() {
  return <Disclosure title="How figures are labelled"><ul className="plain">
    <li><Basis b="projected"/> Your prices and the cost model for live solutions. Hosting and model rates are published prices checked {published.checked}; labour ({usd(illustrative.rate)}/hour) and assistance rates are illustrative.</li>
    <li><Basis b="manual"/> Expenses you recorded yourself.</li>
    <li><Basis b="simulated"/> Usage from the demo workspace or practice traffic. No real traffic reaches a prototype deployment.</li>
    <li><Basis b="actual"/> Invoiced or metered figures. Always empty here: this prototype has no billing provider and takes no payments.</li>
  </ul></Disclosure>;
}

function ClientBilling({ state, link, edit, id }: Ctx & { id: string }) {
  const client = state.clients.find(c => c.id === id);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState<Expense['kind']>('one-time');
  const [error, setError] = useState('');
  if (!client) return <section className="page"><h1>Client not found</h1><a className="btn-primary" href={link('billing')}>Back to billing</a></section>;
  const l = clientLedger(state, client.id);
  function add(e: FormEvent) {
    e.preventDefault();
    const n = Number(amount.replace(/[$,\s]/g, ''));
    if (!label.trim()) return setError('Describe the expense.');
    if (!Number.isFinite(n) || n <= 0) return setError('Enter an amount above zero.');
    edit(s => { s.expenses = [...(s.expenses ?? []), { id: crypto.randomUUID(), clientId: client!.id, label: label.trim(), amount: Math.round(n * 100) / 100, kind, at: new Date().toISOString() }]; });
    setLabel(''); setAmount(''); setError('');
  }
  const history = l.rows.flatMap(x => (x.w.usage ?? []).map(u => ({ x, u, at: economics(x.t, x.live!.config.capabilities, { ...x.w.estimate, model: x.live!.model }, u.units) })));
  return <section className="page billing client-billing">
    <a className="back" href={link('billing')}><ArrowLeft size={14}/> Billing</a>
    <div className="page-head"><div><h1>{client.name}</h1><p className="lede">{l.rows.length ? l.rows.length + ' live solution' + (l.rows.length === 1 ? '' : 's') : 'Not billable yet: nothing is live for this client.'}</p></div><a className="btn-link sm" href={link('clients/' + client.id)}>Open client</a></div>
    <div className="ledger">
      <div className="ledger-col"><h2>Every month</h2><dl>
        <div><dt>Revenue <Basis b="projected"/></dt><dd>{usd(l.monthlyRevenue)}</dd></div>
        <div><dt>Hosting and AI <Basis b="projected"/></dt><dd>{less(l.hostingAi, usdc)}</dd></div>
        <div><dt>Maintenance and fees <Basis b="projected"/></dt><dd>{less(l.maintenance, usdc)}</dd></div>
        {l.manualMonthly > 0 && <div><dt>Recorded expenses <Basis b="manual"/></dt><dd>{less(l.manualMonthly, usdc)}</dd></div>}
        <div className="total"><dt>Profit</dt><dd className={tone(l.monthlyProfit)}>{usdc(l.monthlyProfit)} <small>{pct(l.monthlyMargin)}</small></dd></div>
      </dl></div>
      <div className="ledger-col"><h2>One-time</h2><dl>
        <div><dt>Setup revenue <Basis b="projected"/></dt><dd>{usd(l.setupRevenue)}</dd></div>
        <div><dt>Your delivery time <Basis b="projected"/></dt><dd>{less(l.delivery, usd)}</dd></div>
        <div><dt>Implementation and assistance <Basis b="projected"/></dt><dd>{less(l.assistanceCost, usd)}</dd></div>
        {l.manualOnce > 0 && <div><dt>Recorded expenses <Basis b="manual"/></dt><dd>{less(l.manualOnce, usd)}</dd></div>}
        <div className="total"><dt>Profit</dt><dd className={tone(l.setupProfit)}>{usd(l.setupProfit)} <small>{pct(l.setupMargin)}</small></dd></div>
      </dl></div>
    </div>
    {l.rows.length > 0 && <><h2 className="section-title">By solution</h2><table className="bill-table"><thead><tr><th scope="col">Solution</th><th scope="col" className="r">Price</th><th scope="col" className="r">Hosting + AI</th><th scope="col" className="r">Monthly profit</th></tr></thead>
      <tbody>{l.rows.map(x => <tr key={x.w.id}><th scope="row"><a href={link('projects/' + (x.w.projectId ?? '') + '/manage/overview')}>{x.t.name}</a><small>Live v{x.live!.version} · {num(x.w.estimate.volume)} {x.t.usage.unit} estimated</small></th>
        <td className="r">{usd(x.r.monthlyPrice)}</td><td className="r">{usdc(x.r.hosting.cost + x.r.model)}</td><td className={'r' + (x.r.monthlyProfit < 0 ? ' neg' : '')}>{usdc(x.r.monthlyProfit)}</td></tr>)}</tbody></table></>}
    <h2 className="section-title">Usage and billing history</h2>
    {history.length ? <table className="bill-table"><thead><tr><th scope="col">Period</th><th scope="col">Usage</th><th scope="col" className="r">Cost at this usage</th><th scope="col" className="r">Profit at this usage</th><th scope="col">Basis</th></tr></thead>
      <tbody>{history.map(({ x, u, at }, i) => <tr key={i}><th scope="row">{u.period}<small>{x.t.name}</small></th><td>{num(u.units)} {x.t.usage.unit}<small>{Math.round(u.units / Math.max(1, x.w.estimate.volume) * 100)}% of estimate · {u.availability.toFixed(2)}% available</small></td>
        <td className="r">{usdc(at.monthlyCost)}</td><td className={'r' + (at.monthlyProfit < 0 ? ' neg' : '')}>{usdc(at.monthlyProfit)}</td><td><Basis b="simulated"/></td></tr>)}</tbody></table>
      : <p className="muted">No usage recorded. Invoices: none. This prototype doesn’t issue invoices.</p>}
    <h2 className="section-title">Recorded expenses</h2>
    {l.expenses.length > 0 && <ul className="expense-list">{l.expenses.map(e => <li key={e.id}><span className="grow"><strong>{e.label}</strong><small>{e.kind === 'monthly' ? 'Monthly' : 'One-time'} · {new Date(e.at).toLocaleDateString()}</small></span><Basis b="manual"/><span>{usdc(e.amount)}</span>
      <button className="icon-btn" aria-label={'Remove ' + e.label} onClick={() => edit(s => { s.expenses = (s.expenses ?? []).filter(x => x.id !== e.id); })}><Trash2 size={14}/></button></li>)}</ul>}
    <form className="expense-form" onSubmit={add} noValidate>
      <label className="mini-field"><span>Expense</span><input value={label} maxLength={80} onChange={e => { setLabel(e.target.value); setError(''); }} placeholder="Client workshop travel"/></label>
      <label className="mini-field"><span>Amount</span><input value={amount} inputMode="decimal" onChange={e => { setAmount(e.target.value); setError(''); }} placeholder="$0"/></label>
      <div className="segmented" role="radiogroup" aria-label="Expense type">{(['one-time', 'monthly'] as const).map(k => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>{k === 'monthly' ? 'Monthly' : 'One-time'}</button>)}</div>
      <button className="btn-primary">Add expense</button>
      <FillDemo count={sampleExpenses.length} onFill={i => { const x = sampleExpenses[i]; setLabel(x.label); setAmount(String(x.amount)); setKind(x.kind); setError(''); }}/>
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
    <BasisLegend/>
  </section>;
}

/* ---------------- Settings & help ---------------- */

const settingTabs = [
  { id: 'profile', label: 'Profile' }, { id: 'agency', label: 'Agency' }, { id: 'branding', label: 'Branding' }, { id: 'team', label: 'Team & permissions' },
  { id: 'commercial', label: 'Commercial defaults' }, { id: 'notifications', label: 'Notifications' }, { id: 'security', label: 'Security' },
];
const roleText: Record<NonNullable<Settings['team']>[number]['role'], string> = {
  owner: 'Everything, including billing and deleting the workspace', admin: 'Everything except billing ownership', member: 'Works on projects; can’t change settings', viewer: 'Reads projects and proposals',
};

function SettingsPage({ state, link, edit, mode, tab = 'profile' }: Ctx & { tab?: string }) {
  const [flash, setFlash] = useFlash();
  const cur = settingTabs.some(x => x.id === tab) ? tab : 'profile';
  const st = state.settings ?? {};
  const setS = (fn: (s: Settings) => void, msg = 'Saved.') => { edit(w => { w.settings ??= {}; fn(w.settings); }); setFlash(msg); };
  return <section className="page settings">
    <div className="page-head"><div><h1>Settings</h1></div></div>
    <div className="settings-body">
      <nav className="settings-nav" aria-label="Settings"><ul>{settingTabs.map(x => <li key={x.id}><a href={link('settings/' + x.id)} aria-current={cur === x.id ? 'page' : undefined}>{x.label}</a></li>)}</ul></nav>
      <div className="settings-main">
        <Flash message={flash}/>
        {cur === 'profile' && <Profile state={state} edit={edit} saved={() => setFlash('Saved.')} mode={mode}/>}
        {cur === 'agency' && <AgencyTab state={state} edit={edit} saved={() => setFlash('Saved.')}/>}
        {cur === 'branding' && <>
          <h2>Branding</h2>
          <label className="mini-field"><span>Name on proposals</span><input defaultValue={st.logoText ?? ''} maxLength={60} placeholder={state.name} onBlur={e => { if (e.target.value.trim() !== (st.logoText ?? '')) setS(s => { s.logoText = e.target.value.trim() || undefined; }); }}/></label>
          <label className="mini-field"><span>Brand colour</span><input type="color" value={st.brandColor ?? '#e8542f'} onChange={e => setS(s => { s.brandColor = e.target.value; })}/></label>
          <p className="fine">The name appears on the solution brief. The colour is saved for client-facing assets; this prototype doesn’t apply it yet.</p>
        </>}
        {cur === 'team' && <Team state={state} setS={setS}/>}
        {cur === 'commercial' && <>
          <h2>Commercial defaults</h2>
          <p className="muted">New estimates start from these. Existing projects keep their own figures.</p>
          <NumField label="Your hourly rate" prefix="$" value={st.rate} placeholder={String(illustrative.rate)} onSave={n => setS(s => { s.rate = n; })}/>
          <NumField label="Target setup margin" suffix="%" value={st.setupMargin} placeholder={String(illustrative.setupMargin)} max={95} onSave={n => setS(s => { s.setupMargin = n; })}/>
          <NumField label="Target monthly margin" suffix="%" value={st.monthlyMargin} placeholder={String(illustrative.monthlyMargin)} max={95} onSave={n => setS(s => { s.monthlyMargin = n; })}/>
          <NumField label="Proposals valid for" suffix="days" value={st.validDays} placeholder="30" max={365} onSave={n => setS(s => { s.validDays = n; })}/>
          <p className="fine">Blank fields use the illustrative defaults. Hosting and model rates are NitroStack’s published prices and aren’t editable.</p>
        </>}
        {cur === 'notifications' && <>
          <h2>Notifications</h2>
          {([['approvals', 'A client decision is recorded or a follow-up is due'], ['failures', 'A build, test or deployment fails'], ['incidents', 'A live solution needs attention'], ['weekly', 'A weekly summary of every project']] as const).map(([k, label]) =>
            <Toggle key={k} checked={st.notify?.[k] ?? k !== 'weekly'} label={label} onChange={v => setS(s => { s.notify = { approvals: true, failures: true, incidents: true, weekly: false, ...s.notify, [k]: v }; })}/>)}
          <p className="fine">Saved as preferences. This prototype sends no email or notifications.</p>
        </>}
        {cur === 'security' && <>
          <h2>Security</h2>
          <dl className="facts">
            <div><dt>Sign-in</dt><dd>{state.account?.method === 'google-simulated' ? 'Google, simulated. Nothing was sent to Google.' : state.account ? 'This browser only, no account' : 'No account in this workspace'}</dd></div>
            <div><dt>Client credentials</dt><dd>Never stored here. Clients authorize each system through its own sign-in; in production, secrets live in NitroStack’s secret store.</dd></div>
            <div><dt>Data</dt><dd>Everything is stored in this browser’s local storage.</dd></div>
            <div><dt>In production</dt><dd>OAuth sign-in, server-side sessions, role-based access and an audit log. None exist in this prototype.</dd></div>
          </dl>
        </>}
      </div>
    </div>
  </section>;
}

function NumField({ label, value, placeholder, prefix, suffix, max = 100000, onSave }: { label: string; value?: number; placeholder: string; prefix?: string; suffix?: string; max?: number; onSave: (n: number | undefined) => void }) {
  return <label className="mini-field num"><span>{label}</span><span className="num-input">{prefix && <span className="affix">{prefix}</span>}
    <input inputMode="decimal" defaultValue={value ?? ''} placeholder={placeholder} onBlur={e => { const v = e.target.value.trim(); const n = v === '' ? undefined : Math.min(max, Math.max(0, Math.round(Number(v)))); if (v !== '' && !Number.isFinite(Number(v))) { e.target.value = String(value ?? ''); return; } if (n !== value) onSave(n); }}/>
    {suffix && <span className="affix">{suffix}</span>}</span></label>;
}

function Profile({ state, edit, saved, mode }: { state: Workspace; edit: Edit; saved: () => void; mode: string }) {
  const [owner, setOwner] = useState(state.account?.owner ?? '');
  return <>
    <h2>Profile</h2>
    {state.account ? <form className="account-form" onSubmit={e => { e.preventDefault(); edit(s => { if (s.account) s.account.owner = owner.trim() || undefined; }); saved(); }}>
      <label className="mini-field"><span>Your name</span><input value={owner} maxLength={80} onChange={e => setOwner(e.target.value)}/></label>
      {state.account.email && <p className="muted">Signed in as {state.account.email} (simulated)</p>}
      <div className="actions"><button className="btn-primary">Save</button><FillDemo count={sampleAccounts.length} onFill={i => setOwner(sampleAccounts[i].name)}/></div>
    </form> : <p className="muted">{mode === 'demo' ? 'The demo workspace has no account.' : 'This workspace opens without sign-in.'}</p>}
  </>;
}

function AgencyTab({ state, edit, saved }: { state: Workspace; edit: Edit; saved: () => void }) {
  const [name, setName] = useState(state.name);
  const [site, setSite] = useState(state.settings?.website ?? '');
  return <>
    <h2>Agency</h2>
    <form className="account-form" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; edit(s => { s.name = name.trim(); s.settings = { ...s.settings, website: site.trim() || undefined }; }); saved(); }}>
      <label className="mini-field"><span>Agency name</span><input value={name} maxLength={80} onChange={e => setName(e.target.value)}/></label>
      <label className="mini-field"><span>Website <small>Optional</small></span><input value={site} maxLength={200} inputMode="url" onChange={e => setSite(e.target.value)}/></label>
      <label className="mini-field"><span>Developers on the team</span><select value={state.agency.developers ?? ''} onChange={e => edit(s => { s.agency.developers = (e.target.value || undefined) as Workspace['agency']['developers']; })}>
        <option value="">Not set</option><option value="yes">Yes, a development team</option><option value="some">One or two</option><option value="no">No developers</option></select></label>
      <div className="actions"><button className="btn-primary" disabled={!name.trim()}>Save</button><FillDemo count={sampleAccounts.length} onFill={i => setName(sampleAccounts[i].agency)}/></div>
    </form>
    <p className="fine">Whether you have developers changes who builds by default and which optional help is suggested.</p>
  </>;
}

function Team({ state, setS }: { state: Workspace; setS: (fn: (s: Settings) => void, msg?: string) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'member' | 'viewer'>('member');
  const team = state.settings?.team ?? [];
  return <>
    <h2>Team & permissions</h2>
    <ul className="versions">
      <li><span>{state.account?.owner || state.account?.name || 'You'}</span><span className="muted">{state.account?.email ?? 'this browser'}</span><Status tone="ok">owner</Status></li>
      {team.map(m => <li key={m.id}><span>{m.name}</span><span className="muted">{m.email}</span>
        <select aria-label={'Role for ' + m.name} value={m.role} onChange={e => setS(s => { const x = s.team?.find(y => y.id === m.id); if (x) x.role = e.target.value as typeof m.role; })}><option value="admin">admin</option><option value="member">member</option><option value="viewer">viewer</option></select>
        <button type="button" className="icon-btn" aria-label={'Remove ' + m.name} onClick={() => setS(s => { s.team = s.team?.filter(y => y.id !== m.id); }, 'Removed.')}><Trash2 size={14}/></button></li>)}
    </ul>
    <form className="req-form" onSubmit={e => { e.preventDefault(); if (!name.trim() || !/\S+@\S+\.\S+/.test(email)) return; setS(s => { s.team = [...(s.team ?? []), { id: crypto.randomUUID(), name: name.trim(), email: email.trim(), role }]; }, 'Added. No invitation was sent.'); setName(''); setEmail(''); }}>
      <input value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="Name" aria-label="Name"/>
      <input type="email" value={email} maxLength={120} onChange={e => setEmail(e.target.value)} placeholder="name@agency.com" aria-label="Email"/>
      <select value={role} onChange={e => setRole(e.target.value as typeof role)} aria-label="Role"><option value="admin">Admin</option><option value="member">Member</option><option value="viewer">Viewer</option></select>
      <button className="btn-ghost sm" disabled={!name.trim() || !/\S+@\S+\.\S+/.test(email)}><Plus size={14}/> Add</button>
    </form>
    <dl className="facts">{Object.entries(roleText).map(([r, t]) => <div key={r}><dt>{r}</dt><dd>{t}</dd></div>)}</dl>
    <p className="fine">Roles are recorded, not enforced: this prototype has one person per browser and sends no invitations.</p>
  </>;
}

function Help({ link }: Ctx) {
  return <section className="page narrow help">
    <h1>Help & support</h1>
    <p className="lede">Every project moves through four stages. Each page has one job and one main button, bottom right.</p>
    <ol className="help-stages">
      <li><strong>Discovery</strong><span>Confirm the client, answer only the questions that matter, check what we understood, choose the solution and agree its scope.</span></li>
      <li><strong>Proposal</strong><span>Price it, generate the proposal’s four assets, share them yourself and record the client’s decision.</span></li>
      <li><strong>Implementation</strong><span>Get access, build, test, review, deploy and verify. Production waits for the client’s approval and passing tests.</span></li>
      <li><strong>Operations</strong><span>Health, usage, versions, incidents and billing for what’s running. Changes go through Update solution.</span></li>
    </ol>
    <h2 className="section-title">What the labels mean</h2>
    <dl className="facts">
      <div><dt>Published rate</dt><dd>NitroStack’s published price, checked {published.checked}.</dd></div>
      <div><dt>Illustrative</dt><dd>A reasonable starting figure, not a quote. Change it to yours.</dd></div>
      <div><dt>Estimate</dt><dd>Worked out from your inputs; real usage will differ.</dd></div>
      <div><dt>Pending</dt><dd>Needs a quote or a decision before it’s priced.</dd></div>
      <div><dt>Simulated</dt><dd>Sign-in, connections, builds, tests, deployments and usage run in this browser. Nothing reaches a real system.</dd></div>
    </dl>
    <h2 className="section-title">Get help</h2>
    <p className="muted">For questions about the platform underneath, NitroStack’s documentation covers MCP servers, deployment and pricing. Your projects stay in this browser; nobody else can see them.</p>
    <div className="actions"><a className="btn-ghost" href={link('projects/new')}>Start a project</a><a className="btn-link" href={link('templates')}>Browse the templates</a></div>
  </section>;
}

/* ---------------- Earlier records ---------------- */

function Earlier({ state, link, edit }: Ctx) {
  const stores = useMemo(() => olderWorkspaces(), []);
  const [flash, setFlash] = useFlash(5000);
  return <section className="page narrow">
    <a className="back" href={link('clients')}>← Clients</a>
    <h1>Records from the earlier prototype</h1>
    <p className="lede">The earlier version’s data stays where it was. Copy clients into this workspace to work with them here; nothing is deleted.</p>
    <Flash message={flash}/>
    {!stores.length && <p className="muted">No earlier records in this browser.</p>}
    {stores.map(s => <div key={s.id} className="block"><h3>{s.name}</h3><p className="muted">{s.clients.length} client{s.clients.length === 1 ? '' : 's'}: {s.clients.slice(0, 5).map(c => c.name).join(', ')}{s.clients.length > 5 ? '…' : ''}</p>
      <div className="actions"><button className="btn-ghost sm" onClick={() => { const { added, dup } = addAll(edit, s.clients); setFlash(`Copied ${added} client${added === 1 ? '' : 's'}.${dup ? ' ' + dup + ' already here.' : ''}`); }}>Copy clients into this workspace</button>
        <button className="btn-link sm" onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(s.archive, null, 2)], { type: 'application/json' })); a.download = 'earlier-records-' + s.id + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }}><Download size={14}/> Download full history</button></div></div>)}
    {state.clients.length > 0 && <a className="btn-link sm" href={link('clients')}>Go to clients</a>}
  </section>;
}
