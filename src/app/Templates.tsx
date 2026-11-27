import { useState } from 'react';
import { AppWindow, ArrowRight, Bot, Plug, Search, Workflow } from 'lucide-react';
import { useStore } from '../lib/store';
import { go, href } from '../lib/router';
import { createProposal, currentOrg } from '../lib/actions';
import { categories, deliveryHelp, deliveryLabel, ecosystems, ecosystemsOf, templateById, templateHours, templates } from '../lib/templates';
import { matchRequirement } from '../lib/discovery';
import { economics } from '../lib/economics';
import { pricingFor } from '../lib/model';
import { usd } from '../lib/format';
import { Badge, Button, Callout, Card, Modal, PageHeader, Select, feedback } from '../ui';
import type { Category, Template } from '../lib/types';
import { Walkthrough, scriptFor } from './Walkthrough';
import { AddClientModal } from './Clients';
import { NotFound } from './NotFound';

export const catIcon: Record<Category, JSX.Element> = { assistant: <Bot size={17} />, automation: <Workflow size={17} />, app: <AppWindow size={17} />, integration: <Plug size={17} /> };
const available = (t: Template, overrides: Record<string, boolean>) => overrides[t.id] !== false;

export function TemplatesPage() {
  const s = useStore();
  const [q, setQ] = useState(''); const [cat, setCat] = useState<Category | 'all'>('all'); const [eco, setEco] = useState('');
  const forClient = s.clients.find(c => c.id === sessionStorage.getItem('template-for-client'));
  const clients = s.clients.filter(c => c.orgId === s.session.orgId && c.status === 'active');
  // Connect the catalogue to real accounts: which clients each template suits, from discovery or matching.
  const fits = (t: Template) => clients.filter(c => s.proposals.some(p => p.clientId === c.id && (p.templateId === t.id || p.journey?.discovery?.candidates.includes(t.id))) || matchRequirement(`${c.description} ${c.industry}`, s.templateOverrides)[0]?.t.id === t.id);
  const list = templates.filter(t => available(t, s.templateOverrides) && (cat === 'all' || t.category === cat) && (!eco || ecosystemsOf(t).includes(eco)) && (!q || `${t.name} ${t.pitch} ${t.buyers} ${t.keywords.join(' ')}`.toLowerCase().includes(q.toLowerCase())));
  const groups = categories.filter(c => list.some(t => t.category === c.id));
  return <>
    <PageHeader title="Templates" description="Proven AI solutions you can sell to the clients you already have — and deliver without starting from scratch." />
    {forClient && <Callout tone="info" title={`Choosing a template for ${forClient.name}`} action={<button className="text-link" onClick={() => { sessionStorage.removeItem('template-for-client'); location.reload(); }}>Clear</button>}>Open a template and choose “Use for a client”.</Callout>}
    <div className="toolbar" style={{ marginTop: forClient ? 16 : 0 }}>
      <div className="search"><Search size={14} /><input className="input" placeholder="Search, e.g. bookings, invoices" value={q} onChange={e => setQ(e.target.value)} aria-label="Search templates" /></div>
      <select className="input" style={{ width: 'auto' }} value={eco} onChange={e => setEco(e.target.value)} aria-label="Works with"><option value="">Works with any platform</option>{ecosystems.map(x => <option key={x} value={x}>Works with {x}</option>)}</select>
    </div>
    <div className="cat-nav" role="tablist" aria-label="Solution type">
      <button role="tab" aria-selected={cat === 'all'} className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>All</button>
      {categories.map(c => <button key={c.id} role="tab" aria-selected={cat === c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{catIcon[c.id]}{c.short}</button>)}
    </div>
    <div style={{ marginTop: 20 }}>{groups.map(g => <section key={g.id} className="cat-section">
      <header><h2 style={{ fontSize: 22, fontWeight: 800 }}>{g.name}</h2><p>{g.description}</p></header>
      <div className="tpl-grid">{list.filter(t => t.category === g.id).map(t => <TemplateCard key={t.id} t={t} fits={fits(t).map(c => c.name)} />)}</div>
    </section>)}
    {!list.length && <p className="muted">No templates match. Try a different word, or start a custom solution from a client.</p>}</div>
    <p className="subtle" style={{ fontSize: 12.5, marginTop: 12 }}>Templates are prototype solution patterns built on documented NitroStack capabilities (MCP SDK, Studio, NitroChat, MCP Apps, NitroCloud). They aren’t verified production implementations; readiness is shown per integration.</p>
  </>;
}

/** A small, template-specific infographic of what the solution actually does. */
export function TemplateArt({ t, client, context }: { t: Template; client?: string; context?: string }) {
  const st = context !== undefined ? scriptFor(t, context).steps : t.walkthrough.steps; const f = (x: string) => x.replaceAll('{client}', client ?? 'the client');
  const short = (x: string, n = 54) => (x.length > n ? x.slice(0, n - 1) + '…' : x);
  if (t.category === 'assistant') return <div className="mini" aria-hidden><span className="bub">{short(f(st[0].user ?? ''), 48)}</span><span className="rep">{short(f(st[0].reply), 70)}</span>{st[1]?.user && <span className="bub">{short(f(st[1].user), 40)}</span>}</div>;
  if (t.category === 'automation') return <div className="mini" aria-hidden><div className="flowrow">{t.architecture.slice(0, 3).map((a, i) => <span key={a}>{i ? '→ ' : ''}{short(a.replace(/\(.*\)/, ''), 18)}</span>)}</div><span className="rep">{short(f(st[0].reply), 64)}</span>{st[1] && <span className="rep">{short(f(st[1].reply), 64)}</span>}</div>;
  if (t.category === 'app') return <div className="mini" aria-hidden><strong style={{ fontSize: 11 }}>{t.name}</strong><div className="gridrow"><span>{short(f(st[0].user ?? 'Request'), 30)}</span><span>›</span></div><span className="rep">{short(f(st[0].reply), 64)}</span></div>;
  return <div className="mini" aria-hidden><span style={{ fontSize: 10, color: 'var(--text-3)' }}>ChatGPT / Claude</span><span className="bub">{short(f(st[0].user ?? ''), 44)}</span><span className="demo-tool" style={{ fontSize: 9.5 }}>→ tool call</span><span className="rep">{short(f(st[0].reply), 56)}</span></div>;
}

export function TemplateCard({ t, fits = [] }: { t: Template; fits?: string[] }) {
  return <a href={href(`templates/${t.id}`)} className="tpl">
    <div className="tpl-art"><TemplateArt t={t} /></div>
    <div className="tpl-body"><h3>{t.name}</h3><p>{t.pitch}</p>
      <div className="tpl-foot"><Badge>{deliveryLabel[t.delivery]}</Badge>{ecosystemsOf(t).slice(0, 2).map(x => <Badge key={x} tone="gray">{x}</Badge>)}</div>
      {fits.length > 0 && <span className="prepared">Could suit {fits.slice(0, 2).join(', ')}{fits.length > 2 ? ` +${fits.length - 2}` : ''}</span>}</div>
  </a>;
}

export function TemplateDetail({ id }: { id: string }) {
  const s = useStore(); const t = templateById(id); const org = currentOrg(s)!;
  const [use, setUse] = useState(false);
  if (!t || !available(t, s.templateOverrides)) return <NotFound what="template" back="templates" />;
  const p = pricingFor(t, templateHours(t), org); const e = economics(p);
  return <>
    <PageHeader crumbs={[{ label: 'Templates', to: 'templates' }, { label: t.name }]} title={<span className="row" style={{ gap: 12 }}><span className={`tpl-icon cat-${t.category}`}>{catIcon[t.category]}</span>{t.name}</span>}
      description={t.pitch} actions={<Button variant="primary" onClick={() => setUse(true)}>Use for a client <ArrowRight size={15} /></Button>} />
    <div className="detail">
      <div className="stack-lg">
        <div className="qa grid-2">
          <div><h4>Who buys it</h4><p>{t.buyers}</p></div>
          <div><h4>The client provides</h4><p>{t.clientInputs.join(' · ')}</p></div>
          <div><h4>Sell it when</h4><p>{t.whenToSell}</p></div>
          <div><h4>Don’t sell it when</h4><p>{t.whenNotTo}</p></div>
        </div>
        <section><h2 className="section-title">What the experience looks like</h2><Walkthrough template={t} client="Your client" /></section>
        <Card title="What’s included" pad><div>{t.features.map(f => <div key={f.id} className="feature-row"><span className="fname">{f.name}{f.optional && <span className="pill-opt">Optional</span>}</span><span className="subtle">{f.hours} h</span></div>)}</div></Card>
      </div>
      <aside className="aside">
        <Card title="Delivery"><div className="stack-sm"><Badge tone="blue">{deliveryLabel[t.delivery]}</Badge><p className="muted" style={{ fontSize: 13 }}>{deliveryHelp[t.delivery]}</p></div></Card>
        <Card title="Typical economics"><dl className="kv">
          <div><dt>Effort</dt><dd>{templateHours(t)} hours</dd></div><div><dt>Your cost</dt><dd>{usd(e.cost)}</dd></div>
          <div><dt>Price at {org.rates.targetMargin}% margin</dt><dd>{usd(e.targetPrice ?? 0)}</dd></div><div><dt>Running cost</dt><dd>~{usd(t.monthlyRunning)}/mo estimate</dd></div>
        </dl><p className="subtle" style={{ fontSize: 12, marginTop: 10 }}>Based on your rate card. Not market prices.</p></Card>
        <Card title="Integrations">{t.integrations.length ? <div className="stack-sm">{t.integrations.map(i => <div key={i.id}><div className="row-between"><strong style={{ fontWeight: 500, fontSize: 13.5 }}>{i.name}</strong><Badge tone={i.readiness === 'documented' ? 'green' : 'amber'}>{i.readiness === 'documented' ? 'Documented API' : 'Custom connector'}</Badge></div><p className="subtle" style={{ fontSize: 12.5 }}>{i.authorization}</p></div>)}</div> : <p className="muted">None</p>}</Card>
        <Card title="Architecture"><ol style={{ margin: 0, paddingLeft: 18, fontSize: 13 }} className="muted">{t.architecture.map(a => <li key={a}>{a}</li>)}</ol></Card>
      </aside>
    </div>
    <UseTemplate open={use} onClose={() => setUse(false)} template={t} />
  </>;
}

function UseTemplate({ open, onClose, template }: { open: boolean; onClose: () => void; template: Template }) {
  const s = useStore();
  const clients = s.clients.filter(c => c.orgId === s.session.orgId && c.status === 'active');
  const [clientId, setClientId] = useState(sessionStorage.getItem('template-for-client') ?? ''); const [adding, setAdding] = useState(false);
  const make = (id: string) => {
    const pid = feedback(createProposal({ clientId: id, templateId: template.id, source: 'template' }));
    if (pid) { sessionStorage.removeItem('template-for-client'); go(`proposals/${pid}`); }
  };
  return <>
    <Modal open={open && !adding} onClose={onClose} title={`Use ${template.name}`} description="Creates a draft proposal for the client with this template’s scope and your pricing."
      footer={<><Button variant="ghost" onClick={() => setAdding(true)} className="grow">Add a new client</Button><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!clientId} onClick={() => make(clientId)}>Create proposal</Button></>}>
      {clients.length ? <Select label="Client" value={clientId} onChange={e => setClientId(e.target.value)} options={[{ value: '', label: 'Choose a client…' }, ...clients.map(c => ({ value: c.id, label: c.name }))]} />
        : <p className="muted">You don’t have any clients yet. Add one to continue.</p>}
    </Modal>
    <AddClientModal open={adding} onClose={() => setAdding(false)} onCreated={id => { setAdding(false); make(id); }} />
  </>;
}
