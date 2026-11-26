import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { href, type Scenario } from '../lib/router';
import { resetScenario, scenarioTouched } from '../lib/store';
import { Brand } from './Shell';
import { toast } from '../ui';

const list: { id: Scenario; title: string; description: string; start: string; persona?: string }[] = [
  { id: 'signup', title: 'Sign up', description: 'Create an account, verify your email and set up an agency — or accept an invitation to Northstar Digital.', start: 'signup', persona: 'Persona A starts here' },
  { id: 'empty', title: 'New, empty agency', description: 'Brightlane Studio has just signed up and has no clients yet.', start: 'clients' },
  { id: 'agency', title: 'Agency with clients', description: 'Northstar Digital: clients, contacts, a proposal awaiting a response and a live solution. Includes a second organization.', start: 'clients', persona: 'Personas C, D' },
  { id: 'requirement', title: 'Existing client requirement', description: 'Atlas Systems has a logistics client with a written requirement and no proposal yet.', start: 'clients/c_swift', persona: 'Persona B' },
  { id: 'approved', title: 'Approved project', description: 'Bloom & Co. accepted the agreement. The project is ready to set up, test and deploy.', start: 'projects' },
  { id: 'live', title: 'Live client needs attention', description: 'Harbor Home’s support assistant is degraded and over its usage budget.', start: 'clients/c_harbor', persona: 'Persona E' },
  { id: 'admin-demo', title: 'NitroStack administrator', description: 'Manage agencies, members, template availability and agreement terms.', start: 'admin' },
];

export function Launcher() {
  const [, force] = useState(0);
  const reset = (s: Scenario, title: string) => {
    if (!confirm(`Reset “${title}”? Changes made in this scenario will be lost. Other scenarios are not affected.`)) return;
    resetScenario(s); force(n => n + 1); toast(`${title} reset`);
  };
  return <div className="launcher"><div className="launcher-inner">
    <div className="row-between"><Brand /><span className="sim-tag">Prototype · all data stays in this browser</span></div>
    {location.hash.replace(/^#\/?/, '') && <div style={{ marginTop: 24 }} className="callout callout-warning" role="alert"><div className="callout-body"><strong>That link isn’t a page in this demo</strong>Choose a scenario below.</div></div>}
    <div style={{ marginTop: 40 }}>
      <h1 style={{ fontSize: 30, letterSpacing: '-.03em', fontWeight: 600 }}>Demo scenarios</h1>
      <p className="muted" style={{ marginTop: 6, maxWidth: 620 }}>Each scenario is independent and remembers its progress. External services — email, client systems, NitroStack assistance and NitroCloud deployment — are simulated and labelled.</p>
    </div>
    <div className="scenarios">
      {list.map(s => <article key={s.id} className="scenario">
        <h3>{s.title}</h3><p>{s.description}</p>
        <div className="row-between">
          <a className="btn btn-secondary btn-sm" href={href(s.start, s.id)}>Open <ArrowRight size={14} /></a>
          <span className="row">{s.persona && <span className="persona">{s.persona}</span>}{scenarioTouched(s.id) && <button className="btn btn-ghost btn-sm" aria-label={`Reset ${s.title}`} onClick={() => reset(s.id, s.title)}><RotateCcw size={13} />Reset</button>}</span>
        </div>
      </article>)}
    </div>
    <p className="subtle" style={{ marginTop: 28, fontSize: 13 }}>Demo sign-in for every scenario: the listed email with password <span className="mono">demo-password</span>. Admin: <span className="mono">admin@nitrostack.example</span>.</p>
  </div></div>;
}
