import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import './theme.css';
import { useRoute, go } from './lib/router';
import { getStore, useStore } from './lib/store';
import { Toaster } from './ui';
import { Launcher } from './app/Launcher';
import { SignIn, Onboarding, InvitePage } from './app/Auth';
import { Shell } from './app/Shell';
import { ClientsPage } from './app/Clients';
import { ClientDetail } from './app/ClientDetail';
import { RequirementPage } from './app/Requirement';
import { ProposalsPage } from './app/Proposals';
import { Presentation } from './app/Present';
import { ProjectsPage } from './app/Projects';
import { TemplatesPage, TemplateDetail } from './app/Templates';
import { SettingsPage } from './app/Settings';
import { AdminPortal } from './app/Admin';
import { NotFound } from './app/NotFound';
import { JourneyPage } from './app/journey/Journey';
import { Overview } from './app/journey/Overview';
import { Inbox } from './app/journey/Inbox';
import { DemoPage } from './app/journey/Demo';
import { AddClientWizard, ImportClients } from './app/ClientIntake';
import { resumePoint, journeyLink, startOpportunity } from './lib/journey';

const PUBLIC = ['signin', 'signup', 'verify', 'invite'];

function StartDiscovery({ clientId }: { clientId: string }) { useEffect(() => { const s = getStore(); const open = s.proposals.find(p => p.clientId === clientId && p.source === 'discovery' && !p.journey?.confirmed.discovery); go(`clients/${clientId}/o/${open?.id ?? startOpportunity(clientId)}/discovery/context`); }, [clientId]); return null; }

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
  if (head === 'demo' && id) return <DemoPage id={id} />;

  let page;
  switch (head) {
    case 'overview': page = <Overview />; break;
    case 'inbox': page = <Inbox />; break;
    case 'clients': page = !id ? <ClientsPage /> : sub === 'o' && route.parts[3] ? <JourneyPage clientId={id} pid={route.parts[3]} stage={route.parts[4]} step={route.parts[5]} sub={route.parts[6]} /> : sub === 'new' || id === 'new' ? <AddClientWizard /> : id === 'import' ? <ImportClients /> : sub === 'discover' ? <StartDiscovery clientId={id} /> : sub === 'requirement' ? <RequirementPage clientId={id} /> : <ClientDetail id={id} tab={sub ?? ''} />; break;
    case 'proposals': { const p = id && s.proposals.find(x => x.id === id); if (p) { const r = resumePoint(s, p); return <Redirect to={journeyLink(p, r.stage, r.step)} />; } page = <ProposalsPage />; break; }
    case 'projects': { const j = id && s.projects.find(x => x.id === id); const p = j && s.proposals.find(x => x.id === j.proposalId); if (p) { const r = resumePoint(s, p); return <Redirect to={journeyLink(p, r.stage, r.step)} />; } page = id ? <NotFound what="project" back="projects" /> : <ProjectsPage />; break; }
    case 'templates': page = id ? <TemplateDetail id={id} /> : <TemplatesPage />; break;
    case 'settings': page = <SettingsPage tab={id ?? ''} />; break;
    default: page = <NotFound />;
  }
  return <Shell section={head === 'proposals' ? 'clients' : head}>{page}</Shell>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Router /><Toaster /></StrictMode>);
