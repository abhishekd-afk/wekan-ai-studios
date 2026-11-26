import { useMemo, useState } from 'react';
import { Building2, Plus, Search } from 'lucide-react';
import { useStore } from '../lib/store';
import { go, href } from '../lib/router';
import { addClient, currentOrg, findDuplicate } from '../lib/actions';
import { clientSummary } from '../lib/model';
import { ago, domain, validEmail, validUrl } from '../lib/format';
import { Badge, Button, ButtonLink, Disclosure, Empty, FillDemo, Input, Modal, PageHeader, Segmented, Select, Textarea, feedback, useDraft } from '../ui';
import type { Client } from '../lib/types';

export const industries = ['', 'Retail · Shopify', 'Retail · Other e-commerce', 'Healthcare', 'Professional services', 'Logistics', 'Manufacturing', 'Hospitality', 'Real estate', 'Education', 'SaaS / Software', 'Non-profit', 'Other'];

export const ClientLogo = ({ c }: { c: Pick<Client, 'name'> }) => {
  const hue = [...c.name].reduce((h, ch) => h + ch.charCodeAt(0), 0) % 360;
  return <span className="co-logo" style={{ background: `hsl(${hue} 70% 96%)`, color: `hsl(${hue} 45% 35%)`, borderColor: `hsl(${hue} 50% 90%)` }}>{c.name[0]}</span>;
};

type Filter = 'all' | 'active' | 'attention' | 'idle' | 'archived';

export function ClientsPage() {
  const s = useStore(); const org = currentOrg(s)!;
  const [q, setQ] = useState(''); const [filter, setFilter] = useState<Filter>('all'); const [adding, setAdding] = useState(false);
  const rows = useMemo(() => s.clients.filter(c => c.orgId === org.id).map(c => ({ c, sum: clientSummary(s, c), contact: s.contacts.find(x => x.clientId === c.id && x.primary) ?? s.contacts.find(x => x.clientId === c.id) })), [s, org.id]);
  const active = rows.filter(r => r.c.status === 'active');
  const counts = { all: active.length, active: active.filter(r => r.sum.status !== 'No active work' && r.sum.status !== 'Live').length, attention: active.filter(r => r.sum.status === 'Needs attention').length, idle: active.filter(r => r.sum.status === 'No active work').length, archived: rows.length - active.length };
  const visible = (filter === 'archived' ? rows.filter(r => r.c.status === 'archived') : active.filter(r =>
    filter === 'all' || (filter === 'active' && r.sum.status !== 'No active work' && r.sum.status !== 'Live') || (filter === 'attention' && r.sum.status === 'Needs attention') || (filter === 'idle' && r.sum.status === 'No active work')))
    .filter(r => !q || `${r.c.name} ${r.c.website} ${r.c.industry} ${r.contact?.name ?? ''}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.c.updated.localeCompare(a.c.updated));

  return <>
    <PageHeader title="Clients" description="The businesses you already work with." actions={rows.length > 0 && <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Add client</Button>} />
    {rows.length === 0 ? <div className="card"><Empty icon={<Building2 size={20} />} title="Add your first client" action={<><Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Add client</Button><ButtonLink to="templates" variant="ghost">Browse solution templates</ButtonLink></>}>
      Start with a business you already serve. Keep their contacts and notes here — finding something to sell them is a separate, optional step.
    </Empty></div> : <>
      <div className="toolbar">
        <div className="search"><Search size={14} /><input className="input" placeholder="Search clients or contacts" value={q} onChange={e => setQ(e.target.value)} aria-label="Search clients" /></div>
        <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All', count: counts.all }, { value: 'active', label: 'Active work', count: counts.active }, ...(counts.attention ? [{ value: 'attention' as Filter, label: 'Needs attention', count: counts.attention }] : []), { value: 'idle', label: 'No active work', count: counts.idle }, ...(counts.archived ? [{ value: 'archived' as Filter, label: 'Archived', count: counts.archived }] : [])]} />
      </div>
      <div className="table">
        <div className="table-row table-head" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1.3fr) minmax(0,1.2fr) minmax(0,1.5fr) 90px' }}><span>Client</span><span>Status</span><span>Primary contact</span><span>Next step</span><span>Updated</span></div>
        {visible.map(({ c, sum, contact }) => <a key={c.id} href={href(`clients/${c.id}`)} className="table-row" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1.3fr) minmax(0,1.2fr) minmax(0,1.5fr) 90px' }}>
          <span className="cell-main"><ClientLogo c={c} /><span style={{ minWidth: 0 }}><strong>{c.name}</strong><small>{domain(c.website) || c.industry || '—'}</small></span></span>
          <span><Badge tone={c.status === 'archived' ? 'gray' : sum.tone} dot>{c.status === 'archived' ? 'Archived' : sum.status}</Badge></span>
          <span className="cell-muted">{contact?.name ?? '—'}</span>
          <span className="cell-muted">{sum.next || '—'}</span>
          <span className="cell-muted">{ago(c.updated)}</span>
        </a>)}
        {visible.length === 0 && <div className="table-row"><span className="muted">No clients match. <button className="text-link" onClick={() => { setQ(''); setFilter('all'); }}>Clear filters</button></span></div>}
      </div>
    </>}
    <AddClientModal open={adding} onClose={() => setAdding(false)} onCreated={id => go(`clients/${id}`)} />
  </>;
}

const blank = { name: '', website: '', industry: '', size: '', description: '', contactName: '', contactEmail: '', contactTitle: '' };

export function AddClientModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [f, setF, clear] = useDraft('add-client', blank);
  const [errors, setErrors] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const dup = (f.name.trim().length > 1 || domain(f.website)) ? findDuplicate(f.name, f.website) : undefined;
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setErrors({}); };
  const submit = () => {
    if (busy) return;
    const err: Record<string, string> = {};
    if (!f.name.trim()) err.name = 'Company name is required.';
    if (!validUrl(f.website)) err.website = 'Enter a valid website, e.g. example.com';
    if (f.contactEmail && !validEmail(f.contactEmail)) err.contactEmail = 'Enter a valid email.';
    setErrors(err); if (Object.keys(err).length || dup) return;
    setBusy(true);
    const website = f.website.trim() && !/^https?:\/\//.test(f.website.trim()) ? `https://${f.website.trim()}` : f.website.trim();
    const id = feedback(addClient({ name: f.name, website, industry: f.industry, size: f.size, description: f.description }, { name: f.contactName, email: f.contactEmail, title: f.contactTitle }));
    setBusy(false);
    if (id) { clear(); setF(blank); onClose(); onCreated(id); }
  };
  return <Modal open={open} onClose={onClose} title="Add client" description="Only the company name is required. Add the rest now or later."
    footer={<><span className="grow"><FillDemo onFill={() => setF({ name: 'Oak & Ember Home', website: 'oakandember.example', industry: 'Retail · Shopify', size: '10–20', description: 'Shopify home décor store. We run their paid social. Customers email a lot of questions about rug sizes and materials before buying.', contactName: 'Jamie Cole', contactEmail: 'jamie@oakandember.example', contactTitle: 'Owner' })} /></span>
      <Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit} loading={busy} disabled={Boolean(dup)}>Add client</Button></>}>
    <form onSubmit={e => { e.preventDefault(); submit(); }} className="stack">
      <Input label="Company name" value={f.name} onChange={set('name')} error={errors.name} autoFocus placeholder="Acme Corp" />
      {dup && <div className="callout callout-warning" role="alert"><div className="callout-body"><strong>{dup.name} is already a client</strong>Matching {domain(dup.website) && domain(dup.website) === domain(f.website) ? 'website' : 'name'}. Open the existing record to keep its history in one place.</div><div className="callout-action"><Button size="sm" onClick={() => { onClose(); go(`clients/${dup.id}`); }}>Open {dup.name}</Button></div></div>}
      <div className="grid-2">
        <Input label="Website" optional value={f.website} onChange={set('website')} error={errors.website} placeholder="acme.com" />
        <Select label="Industry" optional value={f.industry} onChange={set('industry')} options={industries} />
      </div>
      <Disclosure summary="Primary contact" defaultOpen={Boolean(f.contactName)}>
        <div className="stack"><div className="grid-2"><Input label="Name" optional value={f.contactName} onChange={set('contactName')} /><Input label="Job title" optional value={f.contactTitle} onChange={set('contactTitle')} /></div>
          <Input label="Email" optional type="email" value={f.contactEmail} onChange={set('contactEmail')} error={errors.contactEmail} /></div>
      </Disclosure>
      <Disclosure summary="About the business" defaultOpen={Boolean(f.description)}>
        <Textarea label="Notes" optional value={f.description} onChange={set('description')} placeholder="What they do, what you do for them, anything useful to remember." />
      </Disclosure>
      <button type="submit" hidden />
    </form>
  </Modal>;
}
