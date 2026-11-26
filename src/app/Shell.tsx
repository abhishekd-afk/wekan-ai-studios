import { useEffect, useState, type ReactNode } from 'react';
import { Briefcase, Building2, Check, ChevronsUpDown, FileText, FlaskConical, LayoutGrid, LogOut, Menu as MenuIcon, Plus, RotateCcw, Settings, Zap } from 'lucide-react';
import { useStore, resetScenario } from '../lib/store';
import { go, href, launcher, parse } from '../lib/router';
import { createOrg, currentOrg, me, signOut, switchOrg } from '../lib/actions';
import { openIssues } from '../lib/model';
import { Avatar, Button, Input, Menu, Modal, feedback, toast } from '../ui';

export const Brand = () => <span className="brand"><span className="brand-mark"><Zap size={14} /></span>NitroStack <span style={{ color: 'var(--text-3)', fontWeight: 500 }}>Agency Kit</span></span>;

export function DemoMenu() {
  return <Menu trigger={open => <button className="demo-pill" onClick={open}><FlaskConical size={13} />Demo</button>} items={[
    { label: 'Back to demo launcher', onSelect: launcher, icon: <LayoutGrid size={15} /> },
    { label: 'Reset this scenario', hint: 'Restores the starting data. Other scenarios are unaffected.', icon: <RotateCcw size={15} />, onSelect: () => {
      const s = parse().scenario!; if (!confirm('Reset this scenario to its starting data?')) return; resetScenario(s); toast('Scenario reset'); launcher();
    } },
  ]} />;
}

export function Shell({ section, children }: { section: string; children: ReactNode }) {
  const s = useStore(); const org = currentOrg(s)!; const user = me(s)!;
  const [nav, setNav] = useState(false); const [creating, setCreating] = useState(false); const [orgName, setOrgName] = useState('');
  useEffect(() => { setNav(false); }, [section]);
  const myOrgs = s.memberships.filter(m => m.accountId === user.id).map(m => s.orgs.find(o => o.id === m.orgId)!).filter(o => o?.active);
  const role = s.memberships.find(m => m.accountId === user.id && m.orgId === org.id)?.role;
  const clients = s.clients.filter(c => c.orgId === org.id && c.status === 'active').length;
  const openProposals = s.proposals.filter(p => p.orgId === org.id && !['won', 'declined'].includes(p.status)).length;
  const attention = s.projects.some(p => p.orgId === org.id && openIssues(p).length);
  const items = [
    { id: 'clients', label: 'Clients', icon: <Building2 size={16} />, count: clients },
    { id: 'proposals', label: 'Proposals', icon: <FileText size={16} />, count: openProposals },
    { id: 'projects', label: 'Projects', icon: <Briefcase size={16} />, alert: attention },
    { id: 'templates', label: 'Templates', icon: <LayoutGrid size={16} /> },
  ];
  return <div className="shell">
    <aside className={`sidebar ${nav ? 'open' : ''}`} aria-label="Workspace navigation">
      <Menu align="left" trigger={open => <button className="org-switch" onClick={open} aria-label="Switch organization">
        <span className="org-logo">{org.name[0]}</span><span style={{ minWidth: 0, flex: 1 }}><strong>{org.name}</strong><small>{role} · {myOrgs.length > 1 ? `${myOrgs.length} organizations` : 'Agency'}</small></span><ChevronsUpDown size={14} className="subtle" />
      </button>} items={[
        ...myOrgs.map(o => ({ label: o.name, icon: o.id === org.id ? <Check size={15} /> : <span style={{ width: 15 }} />, onSelect: () => { if (o.id !== org.id) { switchOrg(o.id); go('clients'); toast(`Switched to ${o.name}`); } } })),
        'sep', { label: 'Create organization', icon: <Plus size={15} />, onSelect: () => setCreating(true) },
      ]} />
      <nav className="nav">
        {items.map(i => <a key={i.id} href={href(i.id)} className={section === i.id ? 'active' : ''} aria-current={section === i.id ? 'page' : undefined}>{i.icon}{i.label}{i.alert ? <span className="alert" aria-label="needs attention" /> : i.count ? <span className="count">{i.count}</span> : null}</a>)}
        <div className="nav-label">Organization</div>
        <a href={href('settings')} className={section === 'settings' ? 'active' : ''}><Settings size={16} />Settings</a>
      </nav>
      <div className="sidebar-foot">
        <Menu align="left" trigger={open => <button className="account-btn" onClick={open}><Avatar name={user.name} /><span style={{ minWidth: 0 }}><strong>{user.name}</strong><small>{user.email}</small></span></button>} items={[
          { label: 'Account settings', icon: <Settings size={15} />, onSelect: () => go('settings/account') },
          { label: 'Sign out', icon: <LogOut size={15} />, onSelect: () => { signOut(); go('signin'); toast('Signed out'); } },
        ]} />
      </div>
    </aside>
    <div className="main">
      <div className="topbar"><button className="icon-btn mobile-menu" aria-label="Open navigation" onClick={() => setNav(!nav)}><MenuIcon size={18} /></button><DemoMenu /></div>
      <main className="content">{children}</main>
    </div>
    <Modal open={creating} onClose={() => setCreating(false)} title="Create organization" description="A separate workspace with its own clients and team." footer={<><Button variant="ghost" onClick={() => setCreating(false)}>Cancel</Button><Button variant="primary" onClick={() => { if (feedback(createOrg(orgName, false))) { setCreating(false); setOrgName(''); go('clients'); } }}>Create</Button></>}>
      <Input label="Organization name" value={orgName} onChange={e => setOrgName(e.target.value)} placeholder="Acme Agency" onKeyDown={e => { if (e.key === 'Enter' && feedback(createOrg(orgName, false))) { setCreating(false); setOrgName(''); go('clients'); } }} />
    </Modal>
  </div>;
}
