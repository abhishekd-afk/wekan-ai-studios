import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Blocks, Building2, CircleDollarSign, Compass, Rocket, Upload } from 'lucide-react';
import { csvParse, xlsxRows } from '../lib/tabular';
import { solutions, solutionById, type Solution } from './catalogue';
import { DemoField } from './DemoField';
import { ClientContext, ClientForm, Match } from './Discovery';
import { Delivery } from './Delivery';
import { usd, percent } from './Economics';
import { blankClient, clientLink, costs, latestVerified, matchClient, startWork, upsertClient, websiteHost, type Client, type Workspace, type Work } from './model';
import { Preview } from './Preview';
import { olderWorkspaces } from './legacy';

type Link = (path: string) => string;
type Update = (edit: (state: Workspace) => void) => void;
const stageNames = { explore: 'Explore', estimate: 'Review economics', build: 'Configure', test: 'Test', deploy: 'Deploy', maintain: 'Maintain' };
const nav = [['', 'Opportunities', Compass], ['clients', 'Clients', Building2], ['templates', 'Templates', Blocks], ['solutions', 'Active solutions', Rocket], ['billing', 'Billing', CircleDollarSign]] as const;

function Title({ title, children }: { title: string; children?: React.ReactNode }) {
  return <header className="page-title"><h1>{title}</h1>{children}</header>;
}
function WorkList({ work, clients, link }: { work: Work[]; clients: Client[]; link: Link }) {
  return <div className="row-list">{work.map(w => {
    const client = clients.find(c => c.id === w.clientId);
    return <a key={w.id} href={link('solutions/' + w.id)}><div><strong>{client?.name}</strong><small>{solutionById(w.templateId)?.name}</small></div><span className={w.incident ? 'attention' : 'muted'}>{w.incident ? 'Needs attention' : stageNames[w.stage]}</span><ArrowUpRight size={17}/></a>;
  })}</div>;
}
function ClientPicker({ state, select, link }: { state: Workspace; select: (client: Client) => void; link: Link }) {
  return <form className="form-stack" onSubmit={event => {
    event.preventDefault();
    const id = new FormData(event.currentTarget).get('client');
    const client = state.clients.find(c => c.id === id);
    if (client) select(client);
  }}>
    {state.clients.length ? <><label>Choose a client<select name="client" required defaultValue=""><option value="" disabled>Select a client</option>{state.clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button className="primary">Personalize this preview <ArrowRight size={16}/></button></> : null}
    <a className={state.clients.length ? 'text-button' : 'primary'} href={link('clients/new')}>Add a client <ArrowRight size={16}/></a>
  </form>;
}

function ClientPage({ client, state, link, edit, open }: { client: Client; state: Workspace; link: Link; edit: Update; open: (c: Client, t: Solution) => void }) {
  const [view, setView] = useState<'discovery' | 'context' | 'requirement'>('discovery');
  const [chosen, setChosen] = useState('');
  const url = clientLink(client.website);
  const work = state.work.filter(item => item.clientId === client.id);
  return <><Title title={client.name}>{url && <a className="text-button" href={url} target="_blank" rel="noreferrer">{websiteHost(client.website)} <ArrowUpRight size={14}/></a>}</Title>
    <div className="segmented">
      <button aria-pressed={view !== 'requirement'} onClick={() => setView('discovery')}>Discover an opportunity</button>
      <button aria-pressed={view === 'requirement'} onClick={() => setView('requirement')}>I have a client requirement</button>
    </div>
    {view === 'discovery' && (client.evidence || matchClient(client).length ? <Match client={client} select={t => open(client, t)} amend={() => setView('context')}/> : <ClientContext client={client} apply={c => edit(state => { upsertClient(state, c); })}/>)}
    {view === 'context' && <ClientContext client={client} apply={c => { edit(state => { upsertClient(state, c); }); setView('discovery'); }}/>}
    {view === 'requirement' && <form className="form-stack" onSubmit={e => {
      e.preventDefault();
      const template = solutionById(chosen);
      if (template) open(client, template);
    }}>
      <label>Which solution fits the brief?<select value={chosen} required onChange={e => setChosen(e.target.value)}><option value="" disabled>Choose a template</option>{solutions.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <button className="primary">Explore the chosen solution <ArrowRight size={16}/></button>
    </form>}
    {!!work.length && <section className="section-space"><h2>Saved work</h2><WorkList work={work} clients={state.clients} link={link}/></section>}
  </>;
}
function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportClients(clients: Client[]) {
  const cell = (value: string) => '"' + (/^[=+@\-\t\r]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"';
  const content = ['Client name,Website,Business context', ...clients.map(c => [c.name, c.website, c.evidence].map(cell).join(','))].join('\r\n');
  download(content, 'clients.csv', 'text/csv');
}

function ClientList({ state, link, edit }: { state: Workspace; link: Link; edit: Update }) {
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<Client[] | null>(null);
  const [legacy] = useState(olderWorkspaces);
  const [selected, setSelected] = useState('');
  const earlier = legacy.find(item => item.id === selected);
  const [legacyStatus, setLegacyStatus] = useState('');
  function sampleFile() {
    const csv = 'Client name,Website,Business context\nMaple & Main Salon,mapleandmain.example,Visitors want to book a haircut online.\n';
    void load(new File([csv], 'sample-clients.csv', { type: 'text/csv' }));
  }
  async function load(file: File) {
    setNotice('');
    setPending(null);
    try {
      if (file.size > 2_000_000) throw new Error();
      const [headers, ...rows] = /\.xlsx$/i.test(file.name) ? await xlsxRows(await file.arrayBuffer()) : csvParse(await file.text());
      const name = headers.findIndex(h => /company|client|business name|^name$/i.test(h));
      const website = headers.findIndex(h => /web|url|domain/i.test(h));
      const evidence = headers.findIndex(h => /context|description/i.test(h));
      if (name < 0 || website < 0) throw new Error();
      const valid = rows.filter(r => r[name]?.trim() && websiteHost(r[website]?.trim() ?? '')).map(r => ({ id: '', name: r[name].trim(), website: r[website].trim(), evidence: r[evidence]?.trim() ?? '', source: 'Imported context' }));
      setPending(valid);
      setNotice(`${file.name} · ${valid.length} valid rows · ${rows.length - valid.length} skipped. Rows with an existing website will be skipped on import.`);
    } catch {
      setNotice('Use a CSV or XLSX under 2 MB with Client name and Website columns.');
    }
  }
  return <><Title title="Clients"><a className="primary" href={link('clients/new')}>Add client <ArrowRight size={17}/></a></Title>
    <div className="row-list">{state.clients.map(c => <a key={c.id} href={link('clients/' + c.id)}><div><strong>{c.name}</strong><small>{websiteHost(c.website) || 'Website not entered'}</small></div><ArrowUpRight size={17}/></a>)}</div>
    {!state.clients.length && <p className="muted">Add or import the businesses you already work with.</p>}
    <details className="section-space"><summary><Upload size={16}/> Import or export clients</summary>
      <div className="form-stack"><DemoField label="CSV or XLSX file" fill={sampleFile}><input type="file" accept=".csv,.xlsx" onChange={e => { const file = e.target.files?.[0]; if (file) void load(file); e.target.value = ''; }}/></DemoField>
        {notice && <p role="status">{notice}</p>}
        {!!pending?.length && <button className="secondary" onClick={() => {
          let created = 0;
          edit(draft => { for (const client of pending) {
            if (draft.clients.some(c => websiteHost(c.website) === websiteHost(client.website))) continue;
            upsertClient(draft, client);
            created++;
          } });
          setNotice(`${created} clients imported. ${pending.length - created} duplicate rows skipped.`);
          setPending(null);
        }}>Import valid clients</button>}
        {!!state.clients.length && <button className="secondary" onClick={() => exportClients(state.clients)}>Export client list</button>}
      </div>
    </details>
    {!!legacy.length && <details><summary>Earlier workspace records</summary><div className="form-stack">
      <p className="muted">Copy client names and context into this workspace, or export the earlier records for reference. Released configurations and commercial history remain historical.</p>
      <label>Earlier workspace<select value={selected} onChange={e => { setSelected(e.target.value); setLegacyStatus(''); }}><option value="">Choose an earlier workspace</option>{legacy.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id}</option>)}</select></label>
      {earlier && <div className="inline-actions"><button className="secondary" onClick={() => {
        let copied = 0;
        edit(draft => { for (const c of earlier.clients) {
          if (draft.clients.some(existing => c.website ? websiteHost(c.website) === websiteHost(existing.website) : existing.name.toLowerCase() === c.name.toLowerCase())) continue;
          upsertClient(draft, c);
          copied++;
        } });
        setLegacyStatus(copied + (copied === 1 ? ' client copied.' : ' clients copied.') + ' Existing records were kept.');
      }}>Copy clients</button><button className="secondary" onClick={() => download(JSON.stringify(earlier.archive, null, 2), 'earlier-workspace.json', 'application/json')}>Download earlier records</button></div>}
      {legacyStatus && <p role="status">{legacyStatus}</p>}
    </div></details>}
  </>;
}

function Billing({ state, link, clientId }: { state: Workspace; link: Link; clientId?: string }) {
  const all = state.work.flatMap(work => {
    const t = solutionById(work.templateId);
    const release = latestVerified(work);
    const client = state.clients.find(c => c.id === work.clientId);
    if (!t || !release || !client) return [];
    return [{ work, t, release, client, projection: costs(t, release.config, release.estimate),
      recorded: work.sampleUsage === undefined ? undefined : costs(t, release.config, release.estimate, work.sampleUsage) }];
  });
  const rows = all.filter(row => !clientId || row.client.id === clientId);
  const projected = rows.reduce((sum, row) => sum + row.projection.monthly, 0);
  const sampleTotal = rows.reduce((sum, row) => sum + (row.recorded?.monthly ?? 0), 0);
  return <><Title title={clientId ? 'Client billing' : 'Billing'}>{clientId && <a className="text-button" href={link('billing')}><ArrowLeft size={16}/> All clients</a>}</Title>
    <p className="muted">Current period estimates in USD. Sample consumption is fictional. No invoices or payments have been recorded.</p>
    <div className="status-band"><div><small>Projected monthly cost</small><strong>{usd(projected)}</strong></div><div><small>Clients with verified samples · active releases</small><strong>{new Set(rows.map(row => row.client.id)).size} · {rows.length}</strong></div><div><small>Cost at recorded sample usage</small><strong>{rows.some(row => row.recorded) ? usd(sampleTotal) : '—'}</strong></div></div>
    {!rows.length && <p className="muted">Verify a release to see the client’s operating costs here.</p>}
    {rows.map(row => <section className="billing-row" key={row.work.id}>
      <div><h2>{row.client.name}</h2><p className="muted">{row.t.name} · v{row.release.version}</p></div>
      <dl className="billing-grid">
        <div><dt>Projected monthly</dt><dd>{usd(row.projection.monthly)}</dd></div>
        <div><dt>Hosting · AI · support</dt><dd>{usd(row.projection.hosting)} · {usd(row.projection.model)} · {usd(row.release.estimate.support)}</dd></div>
        <div><dt>Entered revenue · gross profit · margin</dt><dd>{usd(row.release.estimate.monthlyFee)} · {usd(row.projection.monthlyProfit)} · {percent(row.projection.monthlyMargin)}</dd></div>
        <div><dt>Setup · included assistance</dt><dd>{usd(row.projection.cost)} · {usd(row.projection.assistance)}</dd></div>
      </dl>
      {row.recorded && <p>{row.work.sampleUsage?.toLocaleString()} sample requests · {usd(row.recorded.monthly)} estimated monthly cost at that volume</p>}
      <details><summary>Release cost history</summary><ul>{row.work.history.filter(release => release.status === 'verified').map(release =>
        <li key={release.version}>v{release.version} · {new Date(release.date).toLocaleDateString()} · {usd(costs(row.t, release.config, release.estimate).monthly)}/month projected at release</li>)}</ul></details>
      <div className="inline-actions"><a className="text-button" href={link('clients/' + row.client.id)}>Open client <ArrowUpRight size={15}/></a><a className="text-button" href={link('solutions/' + row.work.id)}>Open solution <ArrowUpRight size={15}/></a></div>
    </section>)}
  </>;
}

export function WorkspacePage({ state, parts, link, edit }: { state: Workspace; parts: string[]; link: Link; edit: Update }) {
  const [section = '', id, detail] = parts;
  function open(client: Client, t: Solution) {
    edit(draft => {
      const work = startWork(draft, client.id, t);
      location.hash = link('solutions/' + work.id);
    });
  }
  const client = state.clients.find(c => c.id === id);
  const t = solutionById(id);
  const w = state.work.find(item => item.id === id);
  const workClient = state.clients.find(c => c.id === w?.clientId);
  const workTemplate = w && solutionById(w.templateId);
  const selected = state.clients.find(c => c.id === detail);
  const priorities = state.work.filter(item => item.incident || !latestVerified(item));
  let page: React.ReactNode;
  if (!section) {
    page = <><Title title="What could you sell next?"><a className="primary" href={link(state.clients.length ? 'clients' : 'clients/new')}>{state.clients.length ? 'Choose a client' : 'Add your first client'} <ArrowRight size={17}/></a></Title>
      <p className="muted">Find an opportunity in an existing client relationship or start with a solution you can try.</p>
      <a className="text-button" href={link('templates')}>Explore seven ready-to-try solutions <ArrowUpRight size={16}/></a>
      <section className="section-space"><h2>Pick up where you left off</h2>{priorities.length ? <WorkList work={priorities} clients={state.clients} link={link}/> : <p className="muted">{state.work.length ? 'No work is waiting for attention.' : 'Saved opportunities and solutions needing attention appear here.'}</p>}</section></>;
  } else if (section === 'clients' && id === 'new') {
    const selectedTemplate = solutionById(detail);
    page = <><Title title="Add an existing client"/><ClientForm client={blankClient()} apply={candidate => {
      edit(draft => {
        const existing = draft.clients.find(c => websiteHost(c.website) === websiteHost(candidate.website));
        const client = existing ?? upsertClient(draft, candidate);
        const next = selectedTemplate ? 'solutions/' + startWork(draft, client.id, selectedTemplate).id : 'clients/' + client.id;
        location.hash = link(next);
      });
    }}/></>;
  } else if (section === 'clients' && !id) {
    page = <ClientList state={state} link={link} edit={edit}/>;
  } else if (section === 'clients' && client) {
    page = <ClientPage key={client.id} client={client} state={state} link={link} edit={edit} open={open}/>;
  } else if (section === 'templates' && !id) {
    page = <><Title title="Solutions you can sell"/><p className="muted">Try the working sample for any solution before choosing a client.</p>
      <div className="template-index">{solutions.map(item => <a key={item.id} href={link('templates/' + item.id)} className={'template sample-' + item.id}>
        <div className="template-art"><div className="sample-mark"><span/><span/><span/></div><div className="template-prompt">{item.scenarios[0].prompt}<ArrowUpRight size={15}/></div></div>
        <div className="template-info"><small>{item.audience}</small><h2>{item.name}</h2><p>{item.promise}</p><span>Try the preview <ArrowUpRight size={15}/></span></div>
      </a>)}</div></>;
  } else if (section === 'templates' && t) {
    page = <><a className="text-button" href={link('templates')}><ArrowLeft size={16}/> All templates</a><Title title={t.name}/><p className="muted">{t.audience} · {t.problem}</p>
      <Preview key={t.id + (selected?.id ?? '')} t={t} client={selected}/>
      <section className="section-space"><h2>Try it with a client</h2>{selected ? <button className="primary" onClick={() => open(selected, t)}>Save {selected.name}’s solution <ArrowRight size={16}/></button>
        : <ClientPicker state={state} select={client => { location.hash = link('templates/' + t.id + '/' + client.id); }} link={path => link(path + '/' + t.id)}/>}</section></>;
  } else if (section === 'solutions' && w && workClient && workTemplate) {
    page = <Delivery key={w.id} w={w} t={workTemplate} client={workClient} billing={link('billing/' + workClient.id)} change={fn => edit(draft => {
      const work = draft.work.find(item => item.id === w.id);
      if (work) fn(work);
    })}/>;
  } else if (section === 'solutions' && !id) {
    page = <><Title title="Active solutions"/><WorkList work={state.work} clients={state.clients} link={link}/>{!state.work.length && <p className="muted">Save an opportunity to start configuring a solution.</p>}</>;
  } else if (section === 'billing') {
    page = <Billing state={state} link={link} clientId={id}/>;
  } else {
    page = <><Title title="That page has moved"/><a className="primary" href={link('')}>Open opportunities <ArrowRight size={17}/></a></>;
  }
  return <div className="workspace">
    <aside className="sidebar"><div className="agency-name">{state.name}</div><nav aria-label="Workspace">{nav.map(([path, text, Icon]) => <a key={text} href={link(path)} aria-current={section === path ? 'page' : undefined}><Icon size={18}/>{text}</a>)}</nav>{state.signup && <a className="sidebar-account" href={link('activity')}>Local sign-up activity <ArrowUpRight size={14}/></a>}</aside>
    <main className="workspace-main">{page}</main>
  </div>;
}
