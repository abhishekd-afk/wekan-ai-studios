import { useState } from 'react';
import { ArrowRight, Check, CircleAlert } from 'lucide-react';
import type { Solution } from './catalogue';
import { DemoField } from './DemoField';
import { Economics, usd } from './Economics';
import { costs, deploy, deployable, fingerprint, latestVerified, runChecks, suggestedAssistance, verify, type Client, type Work } from './model';
import { Preview, previewHref } from './Preview';

type Change = (edit: (work: Work) => void) => void;
const stages = ['explore', 'estimate', 'build', 'test', 'deploy', 'maintain'] as const;
const labels = { explore: 'Explore', estimate: 'Economics', build: 'Build', test: 'Test', deploy: 'Deploy', maintain: 'Maintain' };

export function Delivery({ w, t, client, change, billing }: { w: Work; t: Solution; client: Client; change: Change; billing: string }) {
  const [message, setMessage] = useState('');
  const live = latestVerified(w);
  const latest = w.history.at(-1);
  const currentTests = w.tests?.fingerprint === fingerprint(w) ? w.tests : undefined;
  const currentRelease = latest?.fingerprint === fingerprint(w) ? latest : undefined;
  const stage = w.stage;
  const next = (stage: Work['stage']) => { setMessage(''); change(work => { work.stage = stage; }); };
  function run(fail: boolean) {
    change(work => { work.tests = { fingerprint: fingerprint(work), checks: runChecks(work, t, fail) }; });
    setMessage('Local test results updated.');
  }
  function release(fail: boolean) {
    change(work => { if (work.history.length === w.history.length) deploy(work, fail); });
    setMessage(fail ? 'The sample deployment failed. Your configuration is saved.' : 'Sample release staged for verification.');
  }
  function verification(fail: boolean) {
    if (fail) {
      setMessage('The sample availability check failed. Retry verification to finish this release.');
      return;
    }
    change(work => { if (verify(work, false)) work.stage = 'maintain'; });
    setMessage('Sample release verified.');
  }
  return <div className="project">
    <p className="eyeline">{client.name}</p><h1>{t.name}</h1>
    <nav className="project-tabs" aria-label="Solution lifecycle">{stages.map(s => <button key={s} aria-current={s === stage ? 'step' : undefined} onClick={() => next(s)}>{labels[s]}</button>)}</nav>
    <div className="project-body">
      {stage === 'explore' && <><h2>Explore the solution</h2><p className="muted">{t.promise}</p><Preview t={t} client={client} enhanced={w.config.enhanced}/><button className="primary" onClick={() => next('estimate')}>See what you could earn <ArrowRight size={18}/></button></>}
      {stage === 'estimate' && <><h2>Check the economics</h2><p>{w.config.enhanced ? t.option + ' is included.' : 'Base configuration selected.'}</p><Economics t={t} c={w.config} estimate={w.estimate} change={estimate => change(work => { work.estimate = estimate; })}/><button className="primary" onClick={() => next('build')}>Configure solution <ArrowRight size={18}/></button></>}
      {stage === 'build' && <><h2>Configure the solution</h2><p className="muted">Changes save to your draft. Check the preview before running tests.</p>
        <div className="form-stack">
          <label className="check"><input type="checkbox" checked={w.config.enhanced} onChange={e => change(work => { work.config.enhanced = e.target.checked; })}/>{t.option}</label>
          <DemoField label="Escalation email" fill={() => change(work => { work.config.contact = 'frontdesk@example.com'; })}><input type="email" value={w.config.contact} onChange={e => change(work => { work.config.contact = e.target.value; })} placeholder="operations@example.com"/></DemoField>
          <div className="evidence"><strong>Required access</strong><p>{t.integrations.join(' · ')}</p><p>{t.prerequisite}</p><label className="check"><input type="checkbox" checked={w.config.authorized} onChange={e => change(work => { work.config.authorized = e.target.checked; })}/> Record access approval for the sandbox</label><label className="check"><input type="checkbox" checked={w.config.unsupported ?? false} onChange={e => change(work => { work.config.unsupported = e.target.checked; })}/> A required connection is unsupported</label>{w.config.unsupported && <p>Confirm an approved connector or scope the work with technical help. The release stays blocked while this is selected.</p>}</div>
          <details><summary>Implementation instructions</summary><ol><li>Map approved sources and actions to scoped tools.</li><li>Configure one test account and sample data for each required system.</li><li>Verify permissions and escalation before connecting any real system.</li></ol><p>{t.limitation}</p></details>
          <label>Optional assistance<select value={w.config.assistance} onChange={e => {
            const assistance = e.target.value as Work['config']['assistance'];
            change(work => { work.config.assistance = assistance; work.estimate.assistanceCost = suggestedAssistance[assistance]; });
          }}><option value="none">No assistance</option><option value="consultation">Developer Consultation · illustrative $300</option><option value="implementation">Implementation Assistance · illustrative $1,200</option></select></label>
          <details><summary>What each service includes</summary><p>Developer Consultation reviews the proposed connections and returns technical guidance for your developers. Share the scope and name a technical owner.</p><p>Implementation Assistance estimates engineering work for a defined part of the solution. Confirm requirements, access and a delivery owner first.</p><p>Selecting assistance updates your estimate. It creates no booking or charge.</p></details>
          <p aria-live="polite"><strong>{usd(costs(t, w.config, w.estimate).cost)}</strong> estimated implementation cost</p>
          <details><summary>Try the configured preview</summary><Preview t={t} client={client} enhanced={w.config.enhanced}/></details>
          <button className="primary" onClick={() => next('test')}>Review test requirements <ArrowRight size={18}/></button>
        </div>
      </>}
      {stage === 'test' && <><h2>Test your configuration</h2><p className="muted">Local sample checks cover expected behaviour, access, and error handling. External integrations require their own verification.</p>
        {w.tests && !currentTests && <p className="notice">Configuration changed. Run the tests again before deploying.</p>}
        {currentTests ? <div className="checks">{currentTests.checks.map(check => <details key={check.name} open={!check.passed}><summary>{check.passed ? <Check size={16}/> : <CircleAlert size={16}/>} {check.name} · {check.passed ? 'Passed' : 'Needs attention'}</summary><p><strong>Expected:</strong> {check.expected}</p><p><strong>Observed in simulation:</strong> {check.actual}</p></details>)}</div>
          : <ul>{runChecks(w, t, false).map(check => <li key={check.name}>{check.name}</li>)}</ul>}
        <div className="inline-actions">
          {deployable(w) ? <><button className="primary" onClick={() => next('deploy')}>Review deployment <ArrowRight size={18}/></button><button className="secondary" onClick={() => run(false)}>Run tests again</button></>
            : <button className="primary" onClick={() => run(false)}>Run local tests</button>}
          {!w.config.authorized || !w.config.contact ? <button className="text-button" onClick={() => next('build')}>Update configuration</button> : null}
        </div><details><summary>Practice test recovery</summary><button className="secondary" onClick={() => run(true)}>Simulate a failed test</button></details>
      </>}
      {stage === 'deploy' && <><h2>Review deployment</h2><p className="muted">This release is a simulation. It creates a versioned preview on this device.</p>
        <div className="evidence"><strong>{t.surface}</strong><p>{w.config.enhanced ? t.option + ' included.' : 'Base configuration.'}</p><p>{usd(costs(t, w.config, w.estimate).monthly)}/month projected operating cost.</p></div>
        {!deployable(w) ? <><p className="notice">Current configuration needs passing tests and recorded access approval.</p><button className="primary" onClick={() => next('test')}>Open test requirements</button></>
          : currentRelease?.status === 'verified' ? <button className="primary" onClick={() => next('maintain')}>Open verified sample release</button>
          : currentRelease?.status === 'staged' ? <><button className="primary" onClick={() => verification(false)}>Verify sample release</button><details key="verification"><summary>Practice verification recovery</summary><button className="secondary" onClick={() => verification(true)}>Simulate failed verification</button></details></>
          : <><button className="primary" onClick={() => release(false)}>{currentRelease?.status === 'failed' ? 'Retry sample deployment' : 'Deploy sample release'}</button><details key="deployment"><summary>Practice deployment recovery</summary><button className="secondary" onClick={() => release(true)}>Simulate a failed deployment</button></details></>}
        <details><summary>Preview what will ship</summary><Preview t={t} client={client} enhanced={w.config.enhanced}/></details>
      </>}
      {stage === 'maintain' && <><h2>Operational status</h2>{live ? <>
        <div className="status-band"><div><small>Verified sample release</small><strong>Version {live.version} · {w.incident ? 'Needs attention' : 'Operational in simulation'}</strong></div><div><small>Usage this period</small><strong>{w.sampleUsage === undefined ? 'No usage recorded' : w.sampleUsage.toLocaleString() + ' sample requests'}</strong></div></div>
        {live.fingerprint !== fingerprint(w) && <p className="notice">The draft has changes. The preview below uses verified version {live.version}.</p>}
        {w.sampleUsage !== undefined && w.sampleUsage > live.estimate.volume && <p className="notice">Sample usage exceeds the release estimate. Review operating costs in Billing.</p>}
        {w.incident && <div className="evidence"><strong>Sample incident · delayed routing</strong><p>Review scoped integration permissions. Rerun the local checks once the route is corrected.</p><div className="inline-actions"><button className="secondary" onClick={() => next('test')}>Open tests</button>{deployable(w) && <button className="secondary" onClick={() => { change(work => { work.incident = false; }); setMessage('Sample incident marked resolved.'); }}>Record sample incident resolution</button>}</div></div>}
        <Preview t={t} client={client} enhanced={live.config.enhanced}/>
        <div className="inline-actions"><a className="secondary" href={billing}>Review client operating costs <ArrowRight size={17}/></a><a className="text-button" href={previewHref(t, live.config.enhanced)} target="_blank" rel="noreferrer">Open verified sample preview</a></div>
      </> : <><p className="muted">Verify a sample release to see its operating state here.</p><button className="primary" onClick={() => next('deploy')}>Review deployment</button></>}</>}
      {!!w.history.length && (stage === 'deploy' || stage === 'maintain') && <details><summary>Release history ({w.history.length})</summary><ul>{[...w.history].reverse().map(item => <li key={item.version}>v{item.version} · {item.status} · {new Date(item.date).toLocaleDateString()}</li>)}</ul></details>}
      {message && <p className="notice" role="status">{message}</p>}
    </div>
  </div>;
}
