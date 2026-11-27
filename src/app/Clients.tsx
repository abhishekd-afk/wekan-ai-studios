import { useMemo, useState } from 'react';
import { Building2, Plus, Search } from 'lucide-react';
import { useStore } from '../lib/store';
import { exportClients } from './ClientIntake';
import { go, href } from '../lib/router';
import { addClient, currentOrg, findDuplicate } from '../lib/actions';
import { clientSummary } from '../lib/model';
import { ago, domain, validEmail, validUrl } from '../lib/format';
import { Badge, Button, ButtonLink, Disclosure, Empty, FillDemo, Input, Modal, PageHeader, Select, Textarea, feedback, toast, useDraft } from '../ui';
import type { Client } from '../lib/types';

/** Distinct, internally consistent fictional businesses (each with seeded website observations). */
export const demoProfiles = [
  { name: 'Oak & Ember Home', website: 'oakandember.example', industry: 'Retail · Shopify', size: '10–20', description: 'Shopify home décor store. We run their paid social. Customers email a lot of questions about rug sizes and materials before buying.', contactName: 'Jamie Cole', contactEmail: 'jamie@oakandember.example', contactTitle: 'Owner' },
  { name: 'Northwind Supply', website: 'northwindsupply.example', industry: 'Manufacturing', size: '50–100', description: 'Industrial supplies distributor. We manage their website. Dealers phone and email every day for stock levels and price lists.', contactName: 'Rosa Diaz', contactEmail: 'rosa@northwindsupply.example', contactTitle: 'Sales operations lead' },
  { name: 'Peak Physio', website: 'peakphysio.example', industry: 'Healthcare', size: '10–20', description: 'Three-clinic physiotherapy practice. Reception spends mornings on booking calls; patients can only book by phone.', contactName: 'Sam Patel', contactEmail: 'sam@peakphysio.example', contactTitle: 'Practice manager' },
  { name: 'Ledgerline Bookkeeping', website: 'ledgerline.example', industry: 'Professional services', size: '10–20', description: 'Bookkeeping firm. Staff re-type receipts and invoices from PDFs into accounting software every week.', contactName: 'Hana Ito', contactEmail: 'hana@ledgerline.example', contactTitle: 'Founder' },
];
export const industries = ['', 'Retail · Shopify', 'Retail · Other e-commerce', 'Healthcare', 'Professional services', 'Logistics', 'Manufacturing', 'Hospitality', 'Real estate', 'Education', 'SaaS / Software', 'Non-profit', 'Other'];

export const ClientLogo = ({ c, size }: { c: Pick<Client, 'name'> & Partial<Pick<Client, 'logo' | 'logoPlate'>>; size?: 'lg' }) => {
  if (c.logo) return <span className={`co-logo co-logo-img ${size ?? ''}`} style={{ background: c.logoPlate ?? 'var(--surface)' }}><img src={c.logo} alt={`${c.name} logo`} /></span>;
  const hue = [...c.name].reduce((h, ch) => h + ch.charCodeAt(0), 0) % 360;
  return <span className="co-logo" style={{ background: `hsl(${hue} 70% 96%)`, color: `hsl(${hue} 45% 35%)`, borderColor: `hsl(${hue} 50% 90%)` }}>{c.name[0]}</span>;
};

const clientFilters = ['All clients','New client','In discussion','Proposal presented','Agreement accepted','Active implementation','Live solution','Not proceeding','Archived'];

export function ClientsPage() {
  const s = useStore(); const org = currentOrg(s)!;
  const [q, setQ] = useState(''); const [filter, setFilter] = useState('All clients'); const [source, setSource] = useState('Any source'); const [adding, setAdding] = useState(() => location.hash.includes('?add'));
  const rows = useMemo(() => s.clients.filter(c => c.orgId === org.id).map(c => {
    const proposal = s.proposals.filter(p=>p.clientId===c.id).sort((a,b)=>b.updated.localeCompare(a.updated))[0];
    const projects = s.projects.filter(p=>p.clientId===c.id);
    const labels = new Set<string>();
    if(!proposal&&!projects.length)labels.add('New client');
    if(proposal?.status==='presented')labels.add('Proposal presented');
    if(proposal&&['draft','revising','conditional','approved','agreement'].includes(proposal.status))labels.add('In discussion');
    if(proposal?.status==='won')labels.add('Agreement accepted');
    if(proposal?.status==='declined')labels.add('Not proceeding');
    if(projects.some(p=>p.stage!=='live'))labels.add('Active implementation');
    if(projects.some(p=>p.stage==='live'))labels.add('Live solution');
    const source=proposal?.source==='requirement'?'Inbound':proposal&&['discovery','expansion'].includes(proposal.source)?'Outbound':'Undetermined';
    const latest = s.activities.filter(a=>a.clientId===c.id&&a.kind!=='system').sort((a,b)=>b.date.localeCompare(a.date))[0];
    return {c,source,labels,latest, sum:clientSummary(s,c), contact:s.contacts.find(x=>x.clientId===c.id&&x.primary)??s.contacts.find(x=>x.clientId===c.id)};
  }), [s,org.id]);
  const visible = rows.filter(r => (filter==='Archived'?r.c.status==='archived':r.c.status==='active'&&(filter==='All clients'||r.labels.has(filter))))
    .filter(r=>source==='Any source'||r.source===source)
    .filter(r=>!q||`${r.c.name} ${r.c.website} ${r.c.industry} ${r.contact?.name??''}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a,b)=>(b.latest?.date??b.c.updated).localeCompare(a.latest?.date??a.c.updated));

  return <>
    <PageHeader title="Clients" description="The businesses you already work with." actions={rows.length > 0 && <><Button variant="ghost" onClick={exportClients}>Export</Button><Button variant="secondary" onClick={() => go('clients/import')}>Import</Button><Button variant="primary" icon={<Plus size={15} />} onClick={() => go('clients/new')}>Add client</Button></>} />
    {rows.length === 0 ? <div className="card"><Empty icon={<Building2 size={20} />} title="Add your first client" action={<><Button variant="primary" icon={<Plus size={15} />} onClick={() => go('clients/new')}>Add client</Button><Button variant="secondary" onClick={() => go('clients/import')}>Import a spreadsheet</Button></>}>
      Start with a business you already serve. Keep their contacts and notes here — finding something to sell them is a separate, optional step.
    </Empty></div> : <>
      <div className="toolbar">
        <div className="search"><Search size={14} /><input className="input" placeholder="Search clients or contacts" value={q} onChange={e => setQ(e.target.value)} aria-label="Search clients" /></div>
        <Select label="Commercial status" value={filter} onChange={e=>setFilter(e.target.value)} options={clientFilters}/>
        <Select label="Opportunity source" value={source} onChange={e=>setSource(e.target.value)} options={['Any source','Inbound','Outbound','Undetermined']}/>
      </div>
      <div className="table client-table">
        <div className="table-row table-head" style={{ gridTemplateColumns: 'minmax(0,1.65fr) minmax(0,1.3fr) minmax(0,1.05fr) 100px minmax(0,1.55fr) 100px' }}><span>Client</span><span>Status</span><span>Primary contact</span><span>Source</span><span>Next step</span><span>Last interaction</span></div>
        {visible.map(({ c, sum, contact, source, latest }) => <a key={c.id} href={href(`clients/${c.id}`)} className="table-row" style={{ gridTemplateColumns: 'minmax(0,1.65fr) minmax(0,1.3fr) minmax(0,1.05fr) 100px minmax(0,1.55fr) 100px' }}>
          <span className="cell-main"><ClientLogo c={c} /><span style={{ minWidth: 0 }}><strong>{c.name}</strong><small>{domain(c.website) || c.industry || '—'}</small></span></span>
          <span><Badge tone={c.status === 'archived' ? 'gray' : sum.tone} dot>{c.status === 'archived' ? 'Archived' : sum.status}</Badge></span>
          <span className="cell-muted">{contact?.name ?? '—'}</span>
          <span className="cell-muted">{source}</span>
          <span className="cell-muted">{sum.next || '—'}</span>
          <span className="cell-muted">{latest?ago(latest.date):"—"}</span>
        </a>)}
        {visible.length === 0 && <div className="table-row"><span className="muted">No clients match. <button className="text-link" onClick={() => { setQ(''); setFilter('All clients'); setSource('Any source'); }}>Clear filters</button></span></div>}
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
    footer={<><span className="grow"><FillDemo onFill={() => { const next = demoProfiles.find(d => !findDuplicate(d.name, d.website)); if (next) setF(next); else toast('All demo businesses are already added — type your own.', 'info'); }} /></span>
      <Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit} loading={busy} disabled={Boolean(dup)}>Add client</Button></>}>
    <form onSubmit={e => { e.preventDefault(); submit(); }} className="stack">
      <Input label="Company name" value={f.name} onChange={set('name')} error={errors.name} autoFocus placeholder="Acme Corp" />
      {dup && <div className="callout callout-warning" role="alert"><div className="callout-body"><strong>{dup.name} is already a client</strong>Matching {domain(dup.website) && domain(dup.website) === domain(f.website) ? 'website' : 'name'}. Open the existing record to keep its history in one place.</div><div className="callout-action"><Button size="sm" onClick={() => { onClose(); go(`clients/${dup.id}`); }}>Open {dup.name}</Button></div></div>}
      <Input label="Website" optional value={f.website} onChange={set('website')} error={errors.website} placeholder="acme.com" />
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
