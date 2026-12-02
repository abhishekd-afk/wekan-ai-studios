import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, Download, ExternalLink, FileUp, Globe, Home as HomeIcon, LayoutGrid, Loader2, Plus, Receipt, Rocket, Users } from 'lucide-react';
import { defaultCapabilities, templateById, templates, type Template } from './catalogue';
import { Demo } from './Demo';
import { act, startDemo, tourFor, type DemoClient } from './conversation';
import { examples, hostOf, needs, readSite, type SiteRead } from './discovery';
import { olderWorkspaces } from './legacy';
import {
  blankClient, demoClientFor, findClient, health, latestRelease, liveRelease, matchesFor, nextStep, removeWork, startWork, upsertClient,
  stageLabel, type Client, type Stage, type Work, type Workspace,
} from './model';
import { OpportunityView, TemplatePicker, surfaceNoun } from './Onboarding';
import { defaultEstimate, economics, illustrative, num, pct, published, usd, usdc } from './pricing';
import { Solution } from './Solution';
import { csvParse, importRows, xlsxRows } from './tabular';
import { Disclosure, Flash, Status, useFlash } from './ui';

type Edit = (fn: (s: Workspace) => void) => void;
type Ctx = { state: Workspace; link: (p?: string) => string; edit: Edit; mode: string; query: URLSearchParams };

const nav = [
  { path: '', label: 'Home', icon: HomeIcon, match: ['', 'home', 'account'] },
  { path: 'clients', label: 'Clients', icon: Users, match: ['clients', 'earlier'] },
  { path: 'templates', label: 'Templates', icon: LayoutGrid, match: ['templates'] },
  { path: 'solutions', label: 'Active solutions', icon: Rocket, match: ['solutions'] },
  { path: 'billing', label: 'Billing', icon: Receipt, match: ['billing'] },
];

export function WorkspacePage({ state, parts, link, edit, mode, query }: Ctx & { parts: string[] }) {
  const [section = '', a, b] = parts;
  const ctx: Ctx = { state, link, edit, mode, query };
  useEffect(() => { window.scrollTo({ top: 0 }); }, [section, a]);
  let page: ReactNode;
  if (section === 'clients' && a === 'new') page = <AddClient {...ctx} templateId={b}/>;
  else if (section === 'clients' && a) page = <ClientDetail key={a} {...ctx} id={a}/>;
  else if (section === 'clients') page = <Clients {...ctx}/>;
  else if (section === 'templates' && a) page = <TemplateDetail key={a} {...ctx} id={a} clientId={query.get('client') ?? undefined}/>;
  else if (section === 'templates') page = <Templates {...ctx}/>;
  else if (section === 'solutions' && a) page = <SolutionRoute {...ctx} id={a} stage={b as Stage}/>;
  else if (section === 'solutions') page = <Solutions {...ctx}/>;
  else if (section === 'billing') page = <Billing {...ctx}/>;
  else if (section === 'account') page = <Account {...ctx}/>;
  else if (section === 'earlier') page = <Earlier {...ctx}/>;
  else if (section === '' || section === 'home') page = <Home {...ctx}/>;
  else page = <section className="page"><h1>Page not found</h1><p className="lede">This link doesn’t match anything in the workspace.</p><a className="btn-primary" href={link()}>Go to home</a></section>;
  const scope = mode === 'demo' ? 'Demo workspace' : mode === 'workspace' ? 'Clean workspace' : 'Your workspace';
  return <div className="shell">
    <aside className="sidebar">
      <a className="ws-name" href={link('account')}><span className="ws-avatar" aria-hidden="true">{state.name.charAt(0).toUpperCase()}</span><span><strong>{state.name}</strong><small>{scope}</small></span></a>
      <nav aria-label="Workspace"><ul>{nav.map(n => { const Icon = n.icon; const active = n.match.includes(section); return <li key={n.label}>
        <a href={link(n.path)} aria-current={active ? 'page' : undefined}><Icon size={17} aria-hidden="true"/>{n.label}</a></li>; })}</ul></nav>
      {mode === 'demo' && <p className="sample-note">Fictional sample data. Nothing here is a real client, deployment or payment.</p>}
    </aside>
    <main className="content" id="main">{page}</main>
  </div>;
}

/* ---------------- Home ---------------- */

const priority = (w: Work) => {
  const h = health(w).state;
  if (h === 'attention') return 0;
  if (h === 'usage') return 1;
  const l = latestRelease(w);
  if (l && (l.status === 'failed' || l.status === 'deploying')) return 2;
  if (h === 'ok') return 9;
  return 3 + ['deploy', 'test', 'build', 'earnings', 'explore'].indexOf(w.stage === 'maintain' ? 'deploy' : w.stage);
};
export const stageFor = (w: Work): Stage => {
  const h = health(w).state;
  if (h !== 'none') return 'maintain';
  const l = latestRelease(w);
  if (l && (l.status === 'failed' || l.status === 'deploying')) return 'deploy';
  return w.stage;
};

export function portfolio(state: Workspace) {
  const rows = state.work.flatMap(w => {
    const t = templateById(w.templateId);
    if (!t) return [];
    const live = liveRelease(w);
    const r = economics(t, (live?.config ?? w.config).capabilities, live ? { ...w.estimate, model: live.model } : w.estimate);
    return [{ w, t, live, r }];
  });
  const live = rows.filter(x => x.live);
  const pipeline = rows.filter(x => !x.live);
  const sum = (xs: typeof rows, f: (x: typeof rows[number]) => number) => xs.reduce((s, x) => s + f(x), 0);
  return {
    rows, live, pipeline,
    mrr: sum(live, x => x.r.monthlyPrice), cost: sum(live, x => x.r.monthlyCost), profit: sum(live, x => x.r.monthlyProfit),
    pipelineYear: sum(pipeline, x => x.r.yearOne),
  };
}

function Home({ state, link }: Ctx) {
  const p = portfolio(state);
  const actions = state.work.filter(w => templateById(w.templateId) && priority(w) < 9).sort((a, b) => priority(a) - priority(b));
  const untapped = state.clients.filter(c => !state.work.some(w => w.clientId === c.id)).map(c => ({ c, m: matchesFor(c)[0] })).filter(x => x.m);
  const name = (id: string) => state.clients.find(c => c.id === id)?.name ?? 'Client';
  if (!state.clients.length) return <section className="page empty-home">
    <p className="eyebrow">{state.name}</p>
    <h1>Find your first opportunity</h1>
    <p className="lede">Add a client and we’ll read their homepage, suggest what you could sell them, and show you a working demo.</p>
    <div className="actions"><a className="btn-primary lg" href={link('clients/new')}>Add a client <ArrowRight size={18}/></a><a className="btn-ghost lg" href={link('templates')}>Browse the 7 templates</a></div>
  </section>;
  const [top, ...rest] = actions;
  const topT = top && templateById(top.templateId)!;
  return <section className="page home">
    <p className="eyebrow">{state.name}</p>
    <h1>{top ? 'What’s next' : untapped.length ? 'Your next opportunity' : 'Everything is running'}</h1>
    {top && topT && <a className="next-card" href={link('solutions/' + top.id + '/' + stageFor(top))}>
      <span className="swatch" style={{ background: topT.hue }} aria-hidden="true"/>
      <span className="grow"><small>{name(top.clientId)} · {topT.name}</small><strong>{nextStep(top)}</strong></span>
      <span className="btn-primary">Open <ArrowRight size={16}/></span></a>}
    <div className="stat-row">
      <div className="stat"><small>Monthly recurring <Status tone="info">Projected</Status></small><strong>{usd(p.mrr)}</strong><span>from {p.live.length} live solution{p.live.length === 1 ? '' : 's'} · {usd(p.profit)} profit</span></div>
      <div className="stat"><small>Pipeline <Status tone="idle">Estimated</Status></small><strong>{usd(p.pipelineYear)}</strong><span>year one across {p.pipeline.length} opportunit{p.pipeline.length === 1 ? 'y' : 'ies'}</span></div>
      <div className="stat"><small>Clients</small><strong>{state.clients.length}</strong><span>{untapped.length} with an untapped opportunity</span></div>
    </div>
    {rest.length > 0 && <><h2 className="section-title">Also waiting on you</h2><ul className="rows">{rest.map(w => { const t = templateById(w.templateId)!; return <li key={w.id}>
      <a href={link('solutions/' + w.id + '/' + stageFor(w))}><span className="swatch" style={{ background: t.hue }} aria-hidden="true"/><span className="grow"><strong>{name(w.clientId)}</strong><small>{t.name}</small></span><span className="muted">{nextStep(w)}</span><ArrowRight size={16} aria-hidden="true"/></a></li>; })}</ul></>}
    {untapped.length > 0 && <><h2 className="section-title">Untapped opportunities</h2><ul className="rows">{untapped.map(({ c, m }) => <li key={c.id}>
      <a href={link('clients/' + c.id)}><span className="swatch" style={{ background: m.template.hue }} aria-hidden="true"/><span className="grow"><strong>{c.name}</strong><small>{m.template.name}{m.confidence === 'strong' ? ' · strong fit' : ''}</small></span><span className="muted">{m.reasons[0]?.label}</span><ArrowRight size={16} aria-hidden="true"/></a></li>)}</ul></>}
    {p.live.length > 0 && <p className="fine">Projected figures use your prices for live solutions. <a className="btn-link sm" href={link('billing')}>Open billing</a></p>}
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
  const earlier = useMemo(() => olderWorkspaces().reduce((n, s) => n + s.clients.length, 0), []);
  async function onFile(f?: File) {
    if (!f) return;
    try {
      const rows = /\.xlsx$/i.test(f.name) ? await xlsxRows(await f.arrayBuffer()) : csvParse(await f.text());
      const { clients, skipped, error } = importRows(rows);
      if (error) { setFlash(error); return; }
      const { added, dup } = addAll(edit, clients);
      setFlash(`Imported ${added} client${added === 1 ? '' : 's'}.${dup ? ' ' + dup + ' already in your list.' : ''}${skipped ? ' ' + skipped + ' row(s) without a name skipped.' : ''}`);
    } catch { setFlash('That file couldn’t be read. Use a CSV or XLSX file with a “name” column.'); }
    finally { if (file.current) file.current.value = ''; }
  }
  return <section className="page">
    <div className="page-head"><div><h1>Clients</h1><p className="lede">Who you could sell to, and what fits each of them.</p></div>
      <div className="actions"><a className="btn-primary" href={link('clients/new')}><Plus size={16}/> Add client</a></div></div>
    <Flash message={flash}/>
    {state.clients.length ? <ul className="rows client-rows">{state.clients.map(c => {
      const work = state.work.filter(w => w.clientId === c.id);
      const live = work.filter(w => liveRelease(w));
      const attention = work.some(w => health(w).state === 'attention' || health(w).state === 'usage');
      const best = !work.length ? matchesFor(c)[0] : undefined;
      return <li key={c.id}><a href={link('clients/' + c.id)}>
        <span className="client-avatar" aria-hidden="true">{c.name.charAt(0).toUpperCase()}</span>
        <span className="grow"><strong>{c.name}</strong><small>{hostOf(c.website) || 'No website'}{c.origin === 'fictional' ? ' · fictional' : c.origin === 'imported' ? ' · imported' : ''}</small></span>
        <span className="muted">{work.length ? `${work.length} solution${work.length === 1 ? '' : 's'}${live.length ? ' · ' + live.length + ' live' : ''}` : best ? 'Fits ' + best.template.name : 'No opportunity yet'}</span>
        {attention ? <Status tone="warn">Needs attention</Status> : live.length ? <Status tone="ok">Live</Status> : null}
        <ArrowRight size={16} aria-hidden="true"/></a></li>; })}</ul>
      : <div className="empty"><p>No clients yet.</p><a className="btn-primary" href={link('clients/new')}>Add your first client</a></div>}
    <div className="quiet-actions">
      <button className="btn-ghost sm" onClick={() => file.current?.click()}><FileUp size={15}/> Import CSV or XLSX</button>
      <input ref={file} type="file" accept=".csv,.xlsx,text/csv" hidden aria-label="Import clients file" onChange={e => onFile(e.target.files?.[0])}/>
      {state.clients.length > 0 && <button className="btn-ghost sm" onClick={() => download(state.name.replace(/[^\w]+/g, '-').toLowerCase() + '-clients.csv',
        [['name', 'website', 'needs', 'notes', 'solutions'], ...state.clients.map(c => [c.name, c.website, c.told.join('; '), c.note, state.work.filter(w => w.clientId === c.id).map(w => templateById(w.templateId)?.name ?? '').join('; ')])])}><Download size={15}/> Export CSV</button>}
      {earlier > 0 && <a className="btn-link sm" href={link('earlier')}>Records from the earlier prototype ({earlier})</a>}
    </div>
  </section>;
}

function AddClient({ state, link, edit, templateId }: Ctx & { templateId?: string }) {
  const t = templateById(templateId);
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState<ReactNode>('');
  const busy = useRef(false);
  function submit(e: FormEvent | React.MouseEvent, n = name, w = website) {
    e.preventDefault();
    if (busy.current) return;
    if (!n.trim()) { setError('Add the client’s name.'); return; }
    if (w.trim() && !hostOf(w)) { setError('That website doesn’t look right. Try something like example.com.'); return; }
    const existing = findClient(state, { name: n, website: w });
    if (existing) { setError(<>{existing.name} is already in your clients. <a href={link('clients/' + existing.id)}>Open {existing.name}</a></>); return; }
    busy.current = true;
    let dest = '';
    edit(s => {
      const c = upsertClient(s, { ...blankClient(), name: n, website: w, origin: hostOf(w).endsWith('.example') ? 'fictional' : undefined });
      dest = t ? 'solutions/' + startWork(s, c.id, t).id + '/explore' : 'clients/' + c.id;
    });
    location.hash = link(dest);
  }
  return <section className="page narrow">
    <a className="back" href={t ? link('templates/' + t.id) : link('clients')}>← Back</a>
    <h1>{t ? 'Who is the ' + t.name + ' for?' : 'Add a client'}</h1>
    <p className="lede">We read the public homepage to suggest opportunities. Nothing is sent to the client.</p>
    <form className="entry-box" onSubmit={submit} noValidate>
      <label><span>Client name</span><input autoFocus value={name} onChange={e => { setName(e.target.value); setError(''); }} placeholder="Maple & Main Salon" maxLength={120}/></label>
      <label><span>Website <small>Optional</small></span><input value={website} onChange={e => { setWebsite(e.target.value); setError(''); }} placeholder="mapleandmain.com" inputMode="url"/></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn-primary lg">{t ? 'Add client and open the demo' : 'Add client and find opportunities'} <ArrowRight size={18}/></button>
    </form>
    <p className="fine examples-line">Or try a fictional example: {examples.map((x, i) => <span key={x.host}>{i > 0 && ' · '}<button className="btn-link sm" onClick={e => submit(e, x.label, x.host)}>{x.label}</button></span>)}</p>
  </section>;
}

function useSiteReading(client: Client | undefined, edit: Edit) {
  const [reading, setReading] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!client || !hostOf(client.website) || (client.site && !tick)) return;
    const controller = new AbortController();
    const id = client.id;
    setReading(true);
    readSite(client.website, controller.signal)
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
  const label = site.status === 'read' ? 'Read from their homepage' : site.status === 'fictional' ? 'Fictional example site' : site.status === 'unavailable' ? 'Homepage reading unavailable' : 'Couldn’t read the homepage';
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
  const [picking, setPicking] = useState(false);
  const [chosen, setChosen] = useState('');
  const starting = useRef(false);
  if (!client) return <section className="page"><h1>Client not found</h1><p className="lede">It may have been removed, or this link belongs to another workspace.</p><a className="btn-primary" href={link('clients')}>Back to clients</a></section>;
  const work = state.work.filter(w => w.clientId === client.id);
  const matches = matchesFor(client).filter(m => !work.some(w => w.templateId === m.template.id));
  const shown = templateById(chosen) ?? matches[0]?.template;
  const match = matches.find(m => m.template.id === shown?.id);
  const setClient = (fn: (c: Client) => void) => edit(s => { const c = s.clients.find(x => x.id === id); if (c) fn(c); });
  const begin = (t: Template) => {
    if (starting.current) return;
    starting.current = true;
    let wid = '';
    edit(s => { wid = startWork(s, client.id, t).id; });
    location.hash = link('solutions/' + wid + '/explore');
  };
  const host = hostOf(client.website);
  return <section className="page client-page">
    <a className="back" href={link('clients')}>← Clients</a>
    <div className="page-head"><div><h1>{client.name}</h1>{host && <p className="lede">{client.origin === 'fictional' || host.endsWith('.example') ? <><Globe size={14}/> {host} · fictional</> : <a href={'https://' + host} target="_blank" rel="noreferrer"><Globe size={14}/> {host} <ExternalLink size={12}/></a>}</p>}</div></div>
    {work.length > 0 && <><h2 className="section-title">Solutions</h2><ul className="rows">{work.map(w => { const t = templateById(w.templateId)!; const live = liveRelease(w); return <li key={w.id}>
      <a href={link('solutions/' + w.id + '/' + stageFor(w))}><span className="swatch" style={{ background: t.hue }} aria-hidden="true"/><span className="grow"><strong>{t.name}</strong><small>{live ? 'Live v' + live.version : stageLabel[w.stage]}</small></span><span className="muted">{nextStep(w)}</span><ArrowRight size={16} aria-hidden="true"/></a></li>; })}</ul></>}
    <div className="client-grid">
      <div>
        {picking ? <div className="block"><h2>Which solution does {client.name} need?</h2><TemplatePicker onPick={t => begin(t)} label="Explore this solution"/><button className="btn-link sm" onClick={() => setPicking(false)}>Cancel</button></div>
          : shown ? <OpportunityView client={client} t={shown} reasons={match?.reasons ?? []} alternatives={matches.filter(m => m.template.id !== shown.id)} onAlt={t => setChosen(t.id)}
            cta={<><button className="btn-primary lg" onClick={() => begin(shown)}>Explore {client.name}’s {surfaceNoun(shown)} <ArrowRight size={18}/></button><button className="btn-link" onClick={() => setPicking(true)}>I already know what they need</button></>}/>
          : reading ? <div className="block"><p className="muted"><Loader2 size={14} className="spin"/> Looking for opportunities…</p></div>
          : <div className="block"><h2>{work.length ? 'No other clear opportunity' : 'No clear opportunity yet'}</h2><p className="muted">Nothing we read or you told us points clearly to {work.length ? 'another' : 'one'} of the seven solutions. Add what they need, or pick one yourself.</p><button className="btn-ghost" onClick={() => setPicking(true)}>I already know what they need</button></div>}
      </div>
      <aside className="client-facts">
        <h3>What we know</h3>
        <SiteSummary site={client.site} reading={reading} reread={reread} hasWebsite={Boolean(host)}/>
        <h3>What they told you</h3>
        <div className="chip-set" role="group" aria-label="What they need">{needs.map(n => <button key={n.id} className={'chip' + (client.told.includes(n.id) ? ' on' : '')} aria-pressed={client.told.includes(n.id)} onClick={() => setClient(c => { c.told = c.told.includes(n.id) ? c.told.filter(x => x !== n.id) : [...c.told, n.id]; })}>{n.label}</button>)}</div>
        <label className="mini-field"><span>Notes</span><textarea rows={3} defaultValue={client.note} placeholder="They lose leads after hours…" onBlur={e => { const v = e.target.value; if (v !== client.note) setClient(c => { c.note = v; }); }}/></label>
      </aside>
    </div>
  </section>;
}

/* ---------------- Templates ---------------- */

const sampleClient = (t: Template): DemoClient => ({ name: t.id === 'shopify' ? 'Sample store' : 'Sample business', host: '', kind: t.id === 'shopify' ? 'retail' : t.id === 'leads' ? 'beauty' : 'general' });

function Snippet({ t }: { t: Template }) {
  const lines = useMemo(() => {
    const ctx = { t, client: sampleClient(t), caps: defaultCapabilities(t), assistantName: 'Assistant', approval: true };
    const first = tourFor(t.id)[0];
    const s = first ? act(ctx, startDemo(ctx), { action: first.action, label: first.label }) : startDemo(ctx);
    const user = [...s.messages].reverse().find(m => m.from === 'user');
    return { user: user?.text, bot: s.messages.at(-1)?.text };
  }, [t]);
  return <div className="snippet" aria-hidden="true">{lines.user && <p className="u">{lines.user}</p>}{lines.bot && <p className="b">{lines.bot}</p>}</div>;
}

function Templates({ link }: Ctx) {
  return <section className="page">
    <div className="page-head"><div><h1>Templates</h1><p className="lede">Seven solutions, each with a working demo you can show a client today.</p></div></div>
    <ul className="template-grid">{templates.map(t => { const r = economics(t, defaultCapabilities(t), defaultEstimate(t)); return <li key={t.id} style={{ ['--hue' as string]: t.hue }}>
      <a href={link('templates/' + t.id)}>
        <Snippet t={t}/>
        <span className="tpl-text"><strong>{t.name}</strong><small>{t.tagline}</small><span className="tpl-meta">{t.surfaceLabel} · {usd(r.setupPrice)} + {usd(r.monthlyPrice)}/mo starting estimate</span></span>
      </a></li>; })}</ul>
    <p className="fine">Starting estimates use editable, illustrative labour rates and published model and hosting prices. Change them per client.</p>
  </section>;
}

function TemplateDetail({ state, link, id, clientId }: Ctx & { id: string; clientId?: string }) {
  const t = templateById(id);
  const [forClient, setForClient] = useState(clientId ?? '');
  if (!t) return <section className="page"><h1>Template not found</h1><a className="btn-primary" href={link('templates')}>All templates</a></section>;
  const client = state.clients.find(c => c.id === forClient);
  const caps = defaultCapabilities(t);
  const r = economics(t, caps, defaultEstimate(t));
  const existing = client && state.work.find(w => w.clientId === client.id && w.templateId === t.id);
  return <section className="page template-page" style={{ ['--hue' as string]: t.hue }}>
    <a className="back" href={link('templates')}>← Templates</a>
    <div className="page-head"><div><p className="eyebrow"><span className="swatch" style={{ background: t.hue }}/>{t.surfaceLabel}</p><h1>{t.name}</h1><p className="lede">{t.outcome}</p></div></div>
    <div className="use-bar">
      {state.clients.length > 0 && <label className="mini-field inline"><span>Show it for</span><select value={forClient} onChange={e => setForClient(e.target.value)}><option value="">A sample business</option>{state.clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      <span className="spacer"/>
      {client ? existing ? <a className="btn-primary" href={link('solutions/' + existing.id + '/' + stageFor(existing))}>Open {client.name}’s solution <ArrowRight size={16}/></a>
        : <a className="btn-primary" href={link('clients/' + client.id)}>See the fit for {client.name} <ArrowRight size={16}/></a>
        : <a className="btn-primary" href={link('clients/new/' + t.id)}>Use for a client <ArrowRight size={16}/></a>}
    </div>
    <Demo key={forClient} t={t} client={client ? demoClientFor(client) : sampleClient(t)} caps={caps} assistantName={client ? client.name + ' assistant' : 'Assistant'} approval site={client?.site} share=""/>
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

/* ---------------- Solutions ---------------- */

function Solutions({ state, link }: Ctx) {
  const p = portfolio(state);
  const name = (id: string) => state.clients.find(c => c.id === id)?.name ?? 'Client';
  const row = (x: typeof p.rows[number]) => { const h = health(x.w); return <li key={x.w.id}><a href={link('solutions/' + x.w.id + '/' + stageFor(x.w))}>
    <span className="swatch" style={{ background: x.t.hue }} aria-hidden="true"/><span className="grow"><strong>{name(x.w.clientId)}</strong><small>{x.t.name}</small></span>
    {x.live ? <><span className="muted">{usd(x.r.monthlyPrice)}/mo · v{x.live.version}</span><Status tone={h.state === 'ok' ? 'ok' : 'warn'}>{h.label}</Status></> : <><span className="muted">{nextStep(x.w)}</span><Status tone="idle">{stageLabel[x.w.stage]}</Status></>}
    <ArrowRight size={16} aria-hidden="true"/></a></li>; };
  return <section className="page">
    <div className="page-head"><div><h1>Active solutions</h1><p className="lede">Everything you’re building or running, from first demo to live operations.</p></div></div>
    {!p.rows.length && <div className="empty"><p>No solutions yet. Start from a client or a template.</p><a className="btn-primary" href={link('clients/new')}>Add a client</a></div>}
    {p.live.length > 0 && <><h2 className="section-title">Live</h2><ul className="rows">{p.live.map(row)}</ul></>}
    {p.pipeline.length > 0 && <><h2 className="section-title">In progress</h2><ul className="rows">{p.pipeline.map(row)}</ul></>}
  </section>;
}

function SolutionRoute({ state, link, edit, id, stage, mode, query }: Ctx & { id: string; stage?: Stage }) {
  const w = state.work.find(x => x.id === id);
  const t = w && templateById(w.templateId);
  const client = w && state.clients.find(c => c.id === w.clientId);
  if (!w || !t || !client) return <section className="page"><h1>Solution not found</h1><p className="lede">It may have been removed, or this link belongs to another workspace.</p><a className="btn-primary" href={link('solutions')}>Active solutions</a></section>;
  const valid: Stage[] = ['explore', 'earnings', 'build', 'test', 'deploy', 'maintain'];
  const s = valid.includes(stage as Stage) ? stage as Stage : stageFor(w);
  return <Solution key={w.id} w={w} t={t} client={client} state={state} stage={s} link={p => link(p)} mode={mode} welcome={query.has('welcome') && s === 'explore'}
    change={fn => edit(st => { const x = st.work.find(y => y.id === id); if (x) { fn(x); x.updatedAt = new Date().toISOString(); } })}
    remove={() => { let ok = false; edit(st => { ok = removeWork(st, id); }); if (ok) location.hash = link('clients/' + client.id); }}/>;
}

/* ---------------- Billing ---------------- */

function Billing({ state, link }: Ctx) {
  const p = portfolio(state);
  const name = (id: string) => state.clients.find(c => c.id === id)?.name ?? 'Client';
  const byClient = state.clients.map(c => ({ c, rows: p.live.filter(x => x.w.clientId === c.id) })).filter(x => x.rows.length);
  const setup = p.live.reduce((s, x) => s + x.r.setupPrice, 0);
  const exportCsv = () => download('billing-projection.csv', [['client', 'solution', 'version', 'monthly_price_projected', 'monthly_cost_projected', 'monthly_profit_projected', 'usage_this_period', 'usage_type'],
    ...p.live.map(x => { const u = x.w.usage?.at(-1); return [name(x.w.clientId), x.t.name, String(x.live!.version), x.r.monthlyPrice.toFixed(2), x.r.monthlyCost.toFixed(2), x.r.monthlyProfit.toFixed(2), u ? String(u.units) : '', u ? (x.w.usageIsSample ? 'sample' : 'recorded') : 'none']; })]);
  return <section className="page billing">
    <div className="page-head"><div><h1>Billing</h1><p className="lede">What each live solution earns and costs. Only solutions that passed their tests and were deployed count here.</p></div>
      {p.live.length > 0 && <div className="actions"><button className="btn-ghost sm" onClick={exportCsv}><Download size={15}/> Export CSV</button></div>}</div>
    <div className="stat-row">
      <div className="stat"><small>Monthly recurring <Status tone="info">Projected</Status></small><strong>{usd(p.mrr)}</strong><span>{p.live.length} live solution{p.live.length === 1 ? '' : 's'}</span></div>
      <div className="stat"><small>Operating cost <Status tone="info">Projected</Status></small><strong>{usdc(p.cost)}</strong><span>hosting, model usage and maintenance</span></div>
      <div className="stat"><small>Monthly profit <Status tone="info">Projected</Status></small><strong className={p.profit < 0 ? 'neg' : ''}>{usd(p.profit)}</strong><span>{p.mrr ? pct(p.profit / p.mrr * 100) + ' margin' : 'no live revenue'}</span></div>
      <div className="stat"><small>Invoiced</small><strong>—</strong><span>This prototype doesn’t issue invoices or take payments</span></div>
    </div>
    {!byClient.length && <div className="empty"><p>No live solutions yet. Opportunities appear under pipeline until they’re tested and deployed.</p><a className="btn-primary" href={link('solutions')}>Active solutions</a></div>}
    {byClient.map(({ c, rows }) => <div key={c.id} className="bill-client"><h2><a href={link('clients/' + c.id)}>{c.name}</a></h2>
      <table className="bill-table"><thead><tr><th scope="col">Solution</th><th scope="col">Usage this period</th><th scope="col" className="r">Price</th><th scope="col" className="r">Cost</th><th scope="col" className="r">Profit</th></tr></thead>
        <tbody>{rows.map(x => { const u = x.w.usage?.at(-1); const atUsage = u ? economics(x.t, x.live!.config.capabilities, { ...x.w.estimate, model: x.live!.model }, u.units) : undefined; return <tr key={x.w.id}>
          <th scope="row"><a href={link('solutions/' + x.w.id + '/maintain')}>{x.t.name}</a><small>Live v{x.live!.version} · setup {usd(x.r.setupPrice)} one-time</small></th>
          <td>{u ? <>{num(u.units)} {x.t.usage.unit}<small>{x.w.usageIsSample ? 'Sample data' : 'Recorded in this browser'} · estimate {num(x.w.estimate.volume)}</small></> : <span className="muted">No usage recorded</span>}</td>
          <td className="r">{usd(x.r.monthlyPrice)}</td>
          <td className="r">{usdc(x.r.monthlyCost)}{atUsage && Math.abs(atUsage.monthlyCost - x.r.monthlyCost) > 1 && <small>{usdc(atUsage.monthlyCost)} at this usage</small>}</td>
          <td className={'r' + (x.r.monthlyProfit < 0 ? ' neg' : '')}>{usd(x.r.monthlyProfit)}{atUsage && atUsage.monthlyProfit < x.r.monthlyProfit - 1 && <small className={atUsage.monthlyProfit < 0 ? 'neg' : ''}>{usd(atUsage.monthlyProfit)} at this usage</small>}</td></tr>; })}</tbody></table></div>)}
    {setup > 0 && <p className="fine">One-time setup fees across live solutions: {usd(setup)} (projected, not invoiced).</p>}
    {p.pipeline.length > 0 && <Disclosure title={'Pipeline, not counted (' + p.pipeline.length + ')'}><ul className="plain">{p.pipeline.map(x => <li key={x.w.id}><a href={link('solutions/' + x.w.id + '/' + stageFor(x.w))}>{name(x.w.clientId)} · {x.t.name}</a>: {usd(x.r.setupPrice)} setup + {usd(x.r.monthlyPrice)}/month estimated. {stageLabel[x.w.stage]}.</li>)}</ul></Disclosure>}
    <Disclosure title="How these figures are labelled"><ul className="plain">
      <li><strong>Projected</strong>: your prices and the cost model, for live solutions only.</li>
      <li><strong>Estimated</strong>: opportunities not yet deployed. Excluded from billing totals.</li>
      <li><strong>Sample data</strong>: fictional usage in the demo workspace or from practice traffic.</li>
      <li><strong>Invoiced</strong>: always empty here. A production version would connect a billing provider.</li>
      <li>Model and hosting rates are published prices checked {published.checked}. Labour ({usd(illustrative.rate)}/hour) and assistance rates are illustrative defaults you can change.</li>
    </ul></Disclosure>
  </section>;
}

/* ---------------- Account & earlier records ---------------- */

function Account({ state, link, edit, mode }: Ctx) {
  const [flash, setFlash] = useFlash();
  return <section className="page narrow">
    <h1>Workspace</h1>
    <label className="mini-field"><span>Agency name</span><input defaultValue={state.name} maxLength={80} onBlur={e => { const v = e.target.value.trim(); if (v && v !== state.name) { edit(s => { s.name = v; }); setFlash('Name saved.'); } }}/></label>
    <Flash message={flash}/>
    <h2 className="section-title">Sign-in</h2>
    {state.account ? <dl className="facts"><div><dt>Method</dt><dd>{state.account.method === 'google-simulated' ? 'Google (simulated, nothing sent to Google)' : 'This browser only, no account'}</dd></div><div><dt>Created</dt><dd>{new Date(state.account.at).toLocaleString()}</dd></div>
      {state.account.method === 'google-simulated' && <div><dt>Local event</dt><dd><code>signup_completed</code>, recorded in this browser only</dd></div>}</dl>
      : <p className="muted">{mode === 'demo' ? 'The demo workspace has no account.' : mode === 'workspace' ? 'The clean workspace opens without sign-in.' : 'No account.'}</p>}
    <h2 className="section-title">Data</h2>
    <p className="muted">Everything is stored in this browser. {mode === 'demo' ? 'Choose “Load demo workspace” in the prototype menu to reset the sample data.' : ''}</p>
    <a className="btn-link sm" href={link('clients')}>Import or export clients</a>
  </section>;
}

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
