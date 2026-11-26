import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useStore } from '../lib/store';
import { go, href } from '../lib/router';
import { provisionAgency, setAgreementTerms, setOrgActive, setTemplateAvailable, signOut } from '../lib/actions';
import { categories, deliveryLabel, templates } from '../lib/templates';
import { day } from '../lib/format';
import { Badge, Button, Card, Input, Modal, PageHeader, Tabs, Textarea, Toggle, feedback, toast } from '../ui';
import { Brand, DemoMenu } from './Shell';

/** NitroStack staff portal — separate from agency workspaces and never shows agency economics. */
export function AdminPortal({ parts }: { parts: string[] }) {
  const tab = parts[1] ?? '';
  return <div style={{ minHeight: '100vh', background: 'var(--bg-subtle)' }}>
    <div className="topbar" style={{ justifyContent: 'space-between' }}><span className="row"><Brand /><Badge tone="violet">Admin</Badge></span><span className="row"><DemoMenu /><Button size="sm" variant="ghost" icon={<LogOut size={14} />} onClick={() => { signOut(); go('signin'); }}>Sign out</Button></span></div>
    <main className="content">
      <PageHeader title="NitroStack administration" description="Agencies, template availability and default agreement terms. Agency client data and economics are not visible here." />
      <Tabs base="admin" active={tab} tabs={[{ id: '', label: 'Agencies' }, { id: 'templates', label: 'Templates' }, { id: 'terms', label: 'Agreement terms' }]} />
      {tab === 'templates' ? <TemplatesAdmin /> : tab === 'terms' ? <Terms /> : <Agencies />}
    </main>
  </div>;
}

function Agencies() {
  const s = useStore();
  const [form,setForm]=useState(false); const [name,setName]=useState(''); const [email,setEmail]=useState(''); const [ready,setReady]=useState('');
  const cols = 'minmax(0,1.6fr) 90px 90px 110px 100px auto';
  return <div className="stack">
    <div className="actions"><Button variant="primary" onClick={()=>{setForm(true);setReady('');}}>Provision demo agency</Button></div>
    <Modal open={form} title="Provision demo agency" onClose={()=>setForm(false)} footer={<><Button variant="ghost" onClick={()=>setForm(false)}>{ready?'Done':'Cancel'}</Button>{!ready&&<Button variant="primary" onClick={()=>{if(feedback(provisionAgency(name,email))){setReady(email.trim().toLowerCase());setName('');setEmail('');}}}>Provision access</Button>}</>}>
      {ready?<div className="stack"><p>Sign out, then use these credentials in this demo scenario.</p><Input label="Provided email" readOnly value={ready}/><Input label="Temporary demo credential" readOnly value="demo-password"/></div>:<><Input label="Agency name" value={name} onChange={e=>setName(e.target.value)}/><Input label="Owner email" value={email} onChange={e=>setEmail(e.target.value)}/></>}
    </Modal>
    <div className="table">
    <div className="table-row table-head" style={{ gridTemplateColumns: cols }}><span>Agency</span><span>Members</span><span>Clients</span><span>Live solutions</span><span>Created</span><span>Status</span></div>
    {s.orgs.map(o => <div key={o.id} className="table-row" style={{ gridTemplateColumns: cols }}>
      <span className="cell-main"><span className="org-logo">{o.name[0]}</span><span><strong>{o.name}</strong><small>{s.invitations.filter(i => i.orgId === o.id && !i.accepted).length} pending invitations</small></span></span>
      <span className="cell-muted">{s.memberships.filter(m => m.orgId === o.id).length}</span><span className="cell-muted">{s.clients.filter(c => c.orgId === o.id).length}</span>
      <span className="cell-muted">{s.projects.filter(j => j.orgId === o.id && j.stage === 'live').length}</span><span className="cell-muted">{day(o.created)}</span>
      <Toggle checked={o.active} onChange={v => { setOrgActive(o.id, v); toast(`${o.name} ${v ? 'reactivated' : 'suspended'}`); }} label={o.active ? 'Active' : 'Suspended'} />
    </div>)}
  </div></div>;
}

function TemplatesAdmin() {
  const s = useStore();
  return <div className="stack-lg">{categories.map(c => <Card key={c.id} title={c.name} pad={false}><div className="table" style={{ border: 0 }}>
    {templates.filter(t => t.category === c.id).map(t => <div key={t.id} className="table-row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto auto' }}><span className="cell-main"><span><strong>{t.name}</strong><small>{t.buyers}</small></span></span><Badge>{deliveryLabel[t.delivery]}</Badge>
      <Toggle checked={s.templateOverrides[t.id] !== false} onChange={v => { setTemplateAvailable(t.id, v); toast(`${t.name} ${v ? 'available to agencies' : 'hidden from agencies'}`); }} label={s.templateOverrides[t.id] !== false ? 'Available' : 'Hidden'} /></div>)}
  </div></Card>)}<p className="subtle" style={{ fontSize: 12.5 }}>Hidden templates disappear from the library and from opportunity suggestions. Existing proposals keep their scope. Preview the agency view in <a className="text-link" href={href('templates', 'agency')}>a demo agency</a>.</p></div>;
}

function Terms() {
  const s = useStore(); const [t, setT] = useState(s.agreementTerms);
  return <Card title="Default agreement terms"><div className="stack"><p className="muted" style={{ fontSize: 13.5 }}>Inserted into every newly prepared agreement. Existing agreement versions don’t change.</p>
    <Textarea label="Terms" value={t} onChange={e => setT(e.target.value)} rows={8} /><div><Button variant="primary" disabled={t === s.agreementTerms || !t.trim()} onClick={() => { setAgreementTerms(t); toast('Terms saved'); }}>Save terms</Button></div></div></Card>;
}
