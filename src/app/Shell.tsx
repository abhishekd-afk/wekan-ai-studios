import { useEffect, useState, type ReactNode } from 'react';
import { Sparkles, Bell, Briefcase, Building2, Check, ChevronsUpDown, FlaskConical, LayoutGrid, LogOut, Menu as MenuIcon, RotateCcw, Settings } from 'lucide-react';
import { useStore, resetScenario } from '../lib/store';
import { go, href, launcher, parse } from '../lib/router';
import { currentOrg, me, signOut, switchOrg } from '../lib/actions';
import { ContextPanel } from './journey/Journey';
import { inboxItems } from './journey/Inbox';
import { openIssues } from '../lib/model';
import { Avatar, Menu, toast } from '../ui';

export const Brand = () => <span className="brand"><img className="brand-rocket" src="/brand/nitrostack.png" alt="" />NitroStack <span className="brand-sub">Agency Kit</span></span>;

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
  const [nav, setNav] = useState(false);
  useEffect(() => { setNav(false); }, [section]);
  const myOrgs = s.memberships.filter(m => m.accountId === user.id).map(m => s.orgs.find(o => o.id === m.orgId)!).filter(o => o?.active);
  const role = s.memberships.find(m => m.accountId === user.id && m.orgId === org.id)?.role;
  const clients = s.clients.filter(c => c.orgId === org.id && c.status === 'active').length;
  const attention = s.projects.some(p => p.orgId === org.id && openIssues(p).length);
  const items = [
    { id: 'overview', label: 'Overview', icon: <LayoutGrid size={16} /> },
    { id: 'clients', label: 'Clients', icon: <Building2 size={16} />, count: clients },
    { id: 'projects', label: 'Projects', icon: <Briefcase size={16} />, alert: attention },
    { id: 'templates', label: 'Templates', icon: <Sparkles size={16} /> },
    { id: 'inbox', label: 'Inbox', icon: <Bell size={16} />, count: inboxItems(s).filter(i => !s.inbox?.[i.id]).length },
    { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  ];
  const journey = parse().parts[2] === 'o';
  return <div className={`shell ${journey ? 'has-panel' : ''}`}>
    <button className="skip-link" onClick={() => (document.querySelector('main .step, main') as HTMLElement | null)?.querySelector<HTMLElement>('button, input, textarea, a')?.focus()}>Skip to content</button>
    <aside className={`sidebar ${nav ? 'open' : ''}`} aria-label="Workspace navigation">
      <Menu align="left" trigger={open => <button className="org-switch" onClick={open} aria-label="Switch organization">
        {org.logo ? <span className="org-plate" style={{ background: org.logoPlate ?? 'var(--surface)' }}><img src={org.logo} alt={`${org.name} logo`} /></span> : <span className="org-logo">{org.name[0]}</span>}<span style={{ minWidth: 0, flex: 1 }}><strong className={org.logo ? 'sr' : undefined}>{org.name}</strong><small>{role} · {myOrgs.length > 1 ? `${myOrgs.length} organizations` : 'Agency'}</small></span><ChevronsUpDown size={14} className="subtle" />
      </button>} items={[
        ...myOrgs.map(o => ({ label: o.name, icon: o.id === org.id ? <Check size={15} /> : <span style={{ width: 15 }} />, onSelect: () => { if (o.id !== org.id) { switchOrg(o.id); go('clients'); toast(`Switched to ${o.name}`); } } })),
      ]} />
      <nav className="nav">
        {items.map(i => <a key={i.id} href={href(i.id)} className={section === i.id ? 'active' : ''} aria-current={section === i.id ? 'page' : undefined}>{i.icon}{i.label}{i.alert ? <span className="alert" aria-label="needs attention" /> : i.count ? <span className="count">{i.count}</span> : null}</a>)}
      </nav>
      <a className="powered" href="https://nitrostack.ai/" target="_blank" rel="noreferrer"><img src="/brand/nitrostack.png" alt="" />Powered by <b>NitroStack</b></a>
      <div className="sidebar-foot">
        <Menu align="left" trigger={open => <button className="account-btn" onClick={open}><Avatar name={user.name} /><span style={{ minWidth: 0 }}><strong>{user.name}</strong><small>{user.email}</small></span></button>} items={[
          { label: 'Your profile', icon: <Settings size={15} />, onSelect: () => go('settings/account') },
          { label: 'Agency settings & team', icon: <Settings size={15} />, onSelect: () => go('settings') },
          { label: 'Sign out', icon: <LogOut size={15} />, onSelect: () => { signOut(); go('signin'); toast('Signed out'); } },
        ]} />
      </div>
    </aside>
    <div className="main">
      <div className="topbar"><button className="icon-btn mobile-menu" aria-label="Open navigation" onClick={() => setNav(!nav)}><MenuIcon size={18} /></button><DemoMenu /></div>
      <main className="content">{children}</main>
    </div>
    {journey && <ContextPanel />}
  </div>;
}
