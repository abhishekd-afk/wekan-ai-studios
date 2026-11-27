import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { href, type Scenario } from '../lib/router';
import { resetScenario, scenarioTouched } from '../lib/store';
import { Brand } from './Shell';
import { toast } from '../ui';

const list: { id: Scenario; group: string; title: string; description: string; start: string }[] = [
  { id: 'signup', group: 'Access', title: 'First-time agency access', description: 'Sign in with credentials provided by NitroStack, then set up your profile and agency.', start: 'signin' },
  { id: 'empty', group: 'Clients', title: 'Add or import clients', description: 'Brightlane Studio has no clients yet. Add one step by step, or import a spreadsheet.', start: 'clients' },
  { id: 'agency', group: 'Selling', title: 'Find a Shopify opportunity', description: 'WeKan and Fernwood Outdoor, a Shopify merchant with no AI requirement yet.', start: 'clients/c_fern' },
  { id: 'requirement', group: 'Selling', title: 'Existing client requirement', description: 'Atlas Systems’ logistics client already knows what it wants. Discovery is skipped.', start: 'clients/c_swift' },
  { id: 'feedback', group: 'Selling', title: 'Presentation, negotiation and agreement', description: 'Bloom & Co. has seen the proposal. Review the pitch, handle an objection and reach agreement.', start: 'clients/c_bloom/o/p_bloom/agreement/response' },
  { id: 'approved', group: 'Delivery', title: 'Implementation, testing and go-live', description: 'Bloom & Co. signed. Set up, build, test, deploy and verify the live solution.', start: 'projects' },
  { id: 'live', group: 'Ongoing', title: 'Maintenance', description: 'Harbor Home’s live assistant is degraded and over budget. Restore it, then look for growth.', start: 'clients/c_harbor' },
  { id: 'admin-demo', group: 'NitroStack', title: 'NitroStack administrator', description: 'Agencies, members, template availability and agreement defaults.', start: 'admin' },
];

const awlStops: { id: Scenario; title: string; start: string }[] = [
  { id: 'awl-proposal', title: 'Review the proposal', start: 'clients/c_awl/o/p_awl/proposal/overview' },
  { id: 'awl-decision', title: 'Record the client response', start: 'clients/c_awl/o/p_awl/agreement/response' },
  { id: 'awl-delivery', title: 'Start implementation', start: 'clients/c_awl/o/p_awl/build/setup' },
  { id: 'awl-live', title: 'Review ongoing service', start: 'clients/c_awl/o/p_awl/maintain/health' },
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
    <section className="awl-launch">
      <div className="awl-identity"><span><img src="/brand/wekan.svg" alt="WeKan Enterprise Solutions" /></span><span><img src="/brand/awl.png" alt="AWL Consultores" /></span></div>
      <div className="stack-sm"><h1>WeKan × AWL Consultores</h1><p className="muted">Explore whether AWL’s existing service enquiry experience could benefit from a focused pilot.</p>
        <div className="row wrap"><a className="btn btn-primary" href={href('clients/c_awl','awl')}>Open AWL workspace <ArrowRight size={15}/></a>
          <a className="btn btn-ghost" href={href('signin','signup')}>Try agency sign-in</a>
          {scenarioTouched('awl')&&<button className="btn btn-ghost btn-sm" onClick={()=>reset('awl','AWL workspace')}>Reset AWL workspace</button>}</div></div>
      <div className="awl-launch-links">{awlStops.map(stop=><div key={stop.id}><a href={href(stop.start,stop.id)}>{stop.title}<ArrowRight size={14}/></a>
        {scenarioTouched(stop.id)&&<button className="icon-btn" aria-label={'Reset '+stop.title} onClick={()=>reset(stop.id,stop.title)}><RotateCcw size={14}/></button>}</div>)}</div>
    </section>
    <div style={{ marginTop: 40 }}>
      <h2 style={{ fontSize: 24, letterSpacing: '-.03em', fontWeight: 600 }}>Demo scenarios</h2>
      <p className="muted" style={{ marginTop: 6, maxWidth: 620 }}>Each scenario is independent and remembers its progress. External services — email, client systems, NitroStack assistance and NitroCloud deployment — are simulated and labelled.</p>
    </div>
    <div className="scenarios">
      {list.map(s => <article key={s.id} className="scenario">
        <span className="cp-label">{s.group}</span><h3><a className="row-between" href={href(s.start, s.id)}>{s.title}<ArrowRight size={14} aria-hidden="true" /></a></h3>
        <p>{s.description}</p>
        {scenarioTouched(s.id) && <div><button className="btn btn-ghost btn-sm" aria-label={`Reset ${s.title}`} onClick={() => reset(s.id, s.title)}><RotateCcw size={13} />Reset</button></div>}
      </article>)}
    </div>
    <p className="subtle" style={{ marginTop: 28, fontSize: 13 }}>Demo sign-in for every scenario: the listed email with password <span className="mono">demo-password</span>. Admin: <span className="mono">admin@nitrostack.example</span>.</p>
  </div></div>;
}
