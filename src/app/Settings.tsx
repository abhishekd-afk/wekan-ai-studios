import { useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { go, href } from '../lib/router';
import { currentOrg, invite, me, revokeInvite, signOut, updateOrg } from '../lib/actions';
import { update } from '../lib/store';
import { day, validEmail } from '../lib/format';
import { Avatar, Badge, Button, Card, FillDemo, Input, PageHeader, Select, Simulated, Tabs, feedback, toast } from '../ui';
import type { Role } from '../lib/types';

export function SettingsPage({ tab }: { tab: string }) {
  return <div className="content-narrow">
    <PageHeader title="Settings" />
    <Tabs base="settings" active={tab} tabs={[{ id: '', label: 'Organization' }, { id: 'team', label: 'Team' }, { id: 'rates', label: 'Rates' }, { id: 'account', label: 'Account' }]} />
    {tab === 'team' ? <Team /> : tab === 'rates' ? <Rates /> : tab === 'account' ? <Account /> : <General />}
  </div>;
}

function General() {
  const s = useStore(); const o = currentOrg(s)!; const [name, setName] = useState(o.name);
  return <Card title="Organization"><div className="stack">
    <Input label="Agency name" value={name} onChange={e => setName(e.target.value)} hint={`agencykit.nitrostack.ai/${o.slug}`} />
    <div><Button variant="primary" disabled={!name.trim() || name === o.name} onClick={() => { updateOrg({ name: name.trim() }); toast('Organization updated'); }}>Save</Button></div>
  </div></Card>;
}

function Team() {
  const s = useStore(); const o = currentOrg(s)!; const user = me(s)!;
  const members = s.memberships.filter(m => m.orgId === o.id).map(m => ({ ...m, a: s.accounts.find(a => a.id === m.accountId)! }));
  const pending = s.invitations.filter(i => i.orgId === o.id && !i.accepted);
  const [email, setEmail] = useState(''); const [role, setRole] = useState<Role>('Member'); const [err, setErr] = useState('');
  const link = (code: string) => `${location.origin}${location.pathname}${href(`invite/${code}`)}`;
  const send = () => {
    if (!validEmail(email)) return setErr('Enter a valid email.');
    const code = feedback(invite(email, role)); if (code) { setEmail(''); setErr(''); navigator.clipboard?.writeText(link(code)).catch(() => undefined); }
  };
  return <div className="stack-lg">
    <Card title="Invite a teammate" action={<FillDemo onFill={() => setEmail('sam.ortiz@northstar.example')} />}><div className="stack">
      <div className="row" style={{ alignItems: 'flex-start' }}><div style={{ flex: 1 }}><Input label="Email" value={email} onChange={e => { setEmail(e.target.value); setErr(''); }} error={err || undefined} placeholder="name@agency.com" /></div>
        <div style={{ width: 140 }}><Select label="Role" value={role} onChange={e => setRole(e.target.value as Role)} options={['Member', 'Admin']} /></div></div>
      <div className="row-between"><Simulated>No email is sent — share the link</Simulated><Button variant="primary" onClick={send}>Create invitation</Button></div>
    </div></Card>
    <Card title={`Members · ${members.length}`} pad={false}><div className="table" style={{ border: 0 }}>{members.map(m => <div key={m.accountId} className="table-row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span className="cell-main"><Avatar name={m.a.name} /><span><strong>{m.a.name}{m.a.id === user.id && <span className="subtle"> (you)</span>}</strong><small>{m.a.email}</small></span></span><Badge>{m.role}</Badge></div>)}</div></Card>
    {pending.length > 0 && <Card title="Pending invitations" pad={false}><div className="table" style={{ border: 0 }}>{pending.map(i => <div key={i.code} className="table-row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto auto' }}><span className="cell-main"><span><strong>{i.email}</strong><small>{i.role} · invited {day(i.created)}</small></span></span>
      <Button size="sm" variant="ghost" icon={<Copy size={13} />} onClick={() => { navigator.clipboard?.writeText(link(i.code)).then(() => toast('Invitation link copied'), () => toast(link(i.code), 'info')); }}>Copy link</Button>
      <button className="icon-btn" aria-label={`Revoke invitation for ${i.email}`} onClick={() => { revokeInvite(i.code); toast('Invitation revoked'); }}><Trash2 size={14} /></button></div>)}</div></Card>}
  </div>;
}

function Rates() {
  const s = useStore(); const o = currentOrg(s)!; const [r, setR] = useState(o.rates);
  const valid = r.hourlyCost >= 0 && r.targetMargin >= 0 && r.targetMargin < 100 && r.maintenanceHourly >= 0;
  return <Card title="Rate card"><div className="stack">
    <p className="muted" style={{ fontSize: 13.5 }}>Used to price new proposals. Existing proposals keep their own figures.</p>
    <div className="grid-2"><Input label="Loaded hourly cost" type="number" prefix="$" value={r.hourlyCost} onChange={e => setR({ ...r, hourlyCost: Number(e.target.value) })} hint="Salary, overheads and tools per billable hour" />
      <Input label="Target gross margin" type="number" suffix="%" value={r.targetMargin} onChange={e => setR({ ...r, targetMargin: Number(e.target.value) })} error={r.targetMargin >= 100 || r.targetMargin < 0 ? 'Between 0 and 99.' : undefined} /></div>
    <Input label="Support hourly cost" type="number" prefix="$" value={r.maintenanceHourly} onChange={e => setR({ ...r, maintenanceHourly: Number(e.target.value) })} />
    <div><Button variant="primary" disabled={!valid} onClick={() => { updateOrg({ rates: r }); toast('Rates saved'); }}>Save rates</Button></div>
  </div></Card>;
}

function Account() {
  const s = useStore(); const user = me(s)!; const [name, setName] = useState(user.name);
  return <div className="stack-lg"><Card title="Your account"><div className="stack">
    <Input label="Name" value={name} onChange={e => setName(e.target.value)} /><Input label="Email" value={user.email} readOnly hint="Sign-in email. Verified." />
    <div><Button variant="primary" disabled={!name.trim() || name === user.name} onClick={() => { update(d => { d.accounts.find(a => a.id === user.id)!.name = name.trim(); }); toast('Account updated'); }}>Save</Button></div>
  </div></Card>
  <Card title="Sign out"><div className="row-between"><p className="muted" style={{ fontSize: 13.5 }}>Sign out of Agency Kit on this browser.</p><Button onClick={() => { signOut(); go('signin'); toast('Signed out'); }}>Sign out</Button></div></Card></div>;
}
