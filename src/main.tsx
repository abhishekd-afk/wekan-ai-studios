import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { useRoute, go } from './lib/router';
import { useStore } from './lib/store';
import { Toaster } from './ui';
import { Launcher } from './app/Launcher';
import { SignIn, Onboarding, InvitePage } from './app/Auth';
import { WorkspaceHome } from './app/Workspace';
import { Shell } from './app/Shell';
import { ClientsPage } from './app/Clients';
import { ClientDetail } from './app/ClientDetail';
import { DiscoverPage } from './app/Discover';
import { RequirementPage } from './app/Requirement';
import { ProposalsPage } from './app/Proposals';
import { ProposalDetail } from './app/Proposal';
import { Presentation } from './app/Present';
import { ProjectsPage } from './app/Projects';
import { ProjectDetail } from './app/Project';
import { TemplatesPage, TemplateDetail } from './app/Templates';
import { SettingsPage } from './app/Settings';
import { AdminPortal } from './app/Admin';
import { NotFound } from './app/NotFound';

const PUBLIC = ['signin', 'signup', 'verify', 'invite'];

function Redirect({ to }: { to: string }) { useEffect(() => { go(to); }, [to]); return null; }

function Router() {
  const route = useRoute(); const s = useStore();
  if (!route.scenario) return <Launcher />;
  const [head, id, sub] = route.parts;
  const signedIn = Boolean(s.session.accountId);

  if (head === 'invite') return <InvitePage code={id} />;
  if (!signedIn) {
    if (head === 'signin' || head === 'signup' || head === 'verify') return <SignIn />;
    if (head && head !== 'onboarding') sessionStorage.setItem('agency-return:'+route.scenario, route.path);
    return <Redirect to="signin" />;
  }
  if (s.session.admin) return <AdminPortal parts={route.parts} />;
  const orgOk = s.orgs.some(o => o.id === s.session.orgId && o.active);
  const pending = s.accounts.find(a => a.id === s.session.accountId)?.onboardingPending;
  if (!orgOk || pending) return head === 'onboarding' ? <Onboarding /> : <Redirect to="onboarding" />;
  if (!head || PUBLIC.includes(head) || head === 'onboarding') return <Redirect to="overview" />;
  if (head === 'present' && id) return <Presentation id={id} />;

  let page;
  switch (head) {
    case 'overview': page = <WorkspaceHome />; break;
    case 'inbox': page = <WorkspaceHome inbox />; break;
    case 'clients': page = !id ? <ClientsPage /> : sub === 'discover' ? <DiscoverPage clientId={id} /> : sub === 'requirement' ? <RequirementPage clientId={id} /> : <ClientDetail id={id} tab={sub ?? ''} />; break;
    case 'proposals': page = id ? <ProposalDetail id={id} tab={sub ?? ''} /> : <ProposalsPage />; break;
    case 'projects': page = id ? <ProjectDetail id={id} /> : <ProjectsPage />; break;
    case 'templates': page = id ? <TemplateDetail id={id} /> : <TemplatesPage />; break;
    case 'settings': page = <SettingsPage tab={id ?? ''} />; break;
    default: page = <NotFound />;
  }
  return <Shell section={head === 'proposals' ? 'clients' : head}>{page}</Shell>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Router /><Toaster /></StrictMode>);
