import { useState } from 'react';
import { ClipboardList, Compass, FileText, Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import { go, href } from '../lib/router';
import { proposalStatus } from '../lib/model';
import { economics } from '../lib/economics';
import { ago, usd } from '../lib/format';
import { Badge, Button, ButtonLink, Empty, Modal, PageHeader, Segmented, Select } from '../ui';
import { ClientLogo } from './Clients';

type F = 'open' | 'won' | 'declined' | 'all';
export function ProposalsPage() {
  const s = useStore(); const [f, setF] = useState<F>(() => s.proposals.some(p => p.orgId === s.session.orgId && !['won', 'declined'].includes(p.status)) ? 'open' : 'all'); const [creating, setCreating] = useState(false);
  const all = s.proposals.filter(p => p.orgId === s.session.orgId);
  const isOpen = (st: string) => !['won', 'declined'].includes(st);
  const list = all.filter(p => f === 'all' || (f === 'open' ? isOpen(p.status) : p.status === f)).sort((a, b) => b.updated.localeCompare(a.updated));
  const open = all.filter(p => isOpen(p.status));
  const pipeline = open.reduce((n, p) => n + p.pricing.price, 0);
  const profit = open.reduce((n, p) => n + economics(p.pricing).profit, 0);
  const cols = 'minmax(0,2.2fr) minmax(0,1.2fr) minmax(0,1fr) 100px 90px';
  return <>
    <PageHeader title="Proposals" description={open.length ? `${open.length} open · ${usd(pipeline)} in fees · ${usd(profit)} expected gross profit` : 'Solutions you’re selling to clients.'} actions={all.length > 0 && <Button variant="primary" icon={<Plus size={15} />} onClick={() => setCreating(true)}>New proposal</Button>} />
    {all.length === 0 ? <div className="card"><Empty icon={<FileText size={20} />} title="No proposals yet" action={<><Button variant="primary" onClick={() => setCreating(true)}>New proposal</Button><ButtonLink to="templates" variant="ghost">Browse templates</ButtonLink></>}>Start from a client: find an opportunity, or turn a requirement they already have into a proposal.</Empty></div> : <>
      <div className="toolbar"><Segmented value={f} onChange={setF} options={[{ value: 'open', label: 'Open', count: open.length }, { value: 'won', label: 'Won', count: all.filter(p => p.status === 'won').length }, { value: 'declined', label: 'Declined', count: all.filter(p => p.status === 'declined').length }, { value: 'all', label: 'All' }]} /></div>
      <div className="table">
        <div className="table-row table-head" style={{ gridTemplateColumns: cols }}><span>Proposal</span><span>Client</span><span>Status</span><span>Fee</span><span>Updated</span></div>
        {list.map(p => { const c = s.clients.find(x => x.id === p.clientId)!; const st = proposalStatus[p.status]; return <a key={p.id} href={href(`proposals/${p.id}`)} className="table-row" style={{ gridTemplateColumns: cols }}>
          <span className="cell-main"><span style={{ minWidth: 0 }}><strong>{p.title}</strong>{p.expandsProjectId && <small>Expansion of a live solution</small>}</span></span>
          <span className="cell-main"><ClientLogo c={c} /><span className="cell-muted">{c.name}</span></span>
          <span><Badge tone={st.tone} dot>{st.label}</Badge></span><span className="cell-muted">{usd(p.pricing.price)}</span><span className="cell-muted">{ago(p.updated)}</span></a>; })}
        {!list.length && <div className="table-row"><span className="muted">Nothing here.</span></div>}
      </div></>}
    <NewProposalModal open={creating} onClose={() => setCreating(false)} />
  </>;
}

function NewProposalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore(); const clients = s.clients.filter(c => c.orgId === s.session.orgId && c.status === 'active');
  const [id, setId] = useState('');
  return <Modal open={open} onClose={onClose} title="New proposal" description="Proposals always belong to a client.">
    {clients.length ? <>
      <Select label="Client" value={id} onChange={e => setId(e.target.value)} options={[{ value: '', label: 'Choose a client…' }, ...clients.map(c => ({ value: c.id, label: c.name }))]} />
      <div className="grid-2">
        <button className="choice" disabled={!id} onClick={() => go(`clients/${id}/discover`)} style={{ opacity: id ? 1 : .5 }}><span className="choice-icon"><Compass size={16} /></span><span><strong>Find an opportunity</strong><small>Get suggestions</small></span></button>
        <button className="choice" disabled={!id} onClick={() => go(`clients/${id}/requirement`)} style={{ opacity: id ? 1 : .5 }}><span className="choice-icon"><ClipboardList size={16} /></span><span><strong>I know what they need</strong><small>Use their requirement</small></span></button>
      </div></> : <><p className="muted">Add a client first — proposals are always for a client.</p><Button variant="primary" onClick={() => { onClose(); go('clients'); }}>Go to clients</Button></>}
  </Modal>;
}
