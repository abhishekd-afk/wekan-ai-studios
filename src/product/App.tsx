import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { solutionById } from './catalogue';
import { Onboard } from './Discovery';
import { blankDraft, startWork, upsertClient, type Mode, type Workspace } from './model';
import { Preview } from './Preview';
import { update, useWorkspace } from './session';
import { WorkspacePage } from './Workspace';

function subscribe(listener: () => void) {
  addEventListener('hashchange', listener);
  return () => removeEventListener('hashchange', listener);
}
const route = () => location.hash;
const options = [
  ['restart', 'Restart onboarding'],
  ['workspace', 'Open workspace'],
  ['demo', 'Load demo workspace'],
] as const;

export function App() {
  const hash = useSyncExternalStore(subscribe, route);
  const [area, ...parts] = hash.replace(/^#\/?/, '').split('/');
  const mode: Mode = area === 'demo' ? 'demo' : area === 'workspace' ? 'workspace' : 'onboarding';
  const state = useWorkspace(mode);
  const [status, setStatus] = useState('');
  const [menu, setMenu] = useState(false);
  const [restart, setRestart] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (restart && !dialog.current?.open) dialog.current?.showModal();
    if (!restart) dialog.current?.close();
  }, [restart]);
  function closeRestart() {
    setRestart(false);
    document.querySelector<HTMLButtonElement>('.mode-button')?.focus();
  }
  const link = (path = '') => '#/' + (mode === 'onboarding' ? 'saved' : mode) + (path ? '/' + path : '');
  function edit(fn: (state: Workspace) => void) {
    if (!update(mode, fn)) setStatus('Browser storage is unavailable. Changes can be lost when you close this tab.');
  }
  function reset() {
    const saved = update('onboarding', draft => { draft.draft = blankDraft(); });
    setRestart(false);
    setStatus(saved ? 'Onboarding restarted. Saved workspace records were kept.' : 'Onboarding restarted in this tab only.');
    location.hash = '#/';
  }
  function select(option: typeof options[number][0]) {
    setMenu(false);
    if (option === 'restart') {
      if (mode === 'onboarding' && !state.ready && (!state.draft || state.draft.stage === 'entry')) reset();
      else setRestart(true);
      return;
    }
    setStatus(option === 'demo' ? 'Demo workspace opened.' : 'Independent workspace opened.');
    location.hash = '#/' + option;
  }
  useEffect(() => { document.title = 'Agency Kit'; }, []);
  const publicTemplate = area === 'preview' && solutionById(parts[0]);
  const validWorkspace = mode !== 'onboarding' || (area === 'saved' && state.ready) || (!area && state.ready && !state.draft);
  const known = !area || ['saved', 'workspace', 'demo', 'preview'].includes(area);
  return <>
    <header className="topbar"><a className="wordmark" href={validWorkspace ? link() : '#/'}><span aria-hidden="true" className="wordmark-icon"><i/><i/><i/></span> Agency Kit</a>
      {!publicTemplate && <div className="mode-wrap"><button className="secondary mode-button" aria-expanded={menu} onClick={() => setMenu(!menu)} onKeyDown={e => { if (e.key === 'Escape') setMenu(false); }}>Prototype states <ChevronDown size={15}/></button>
        {menu && <div className="state-menu" onKeyDown={e => { if (e.key === 'Escape') { setMenu(false); document.querySelector<HTMLButtonElement>('.mode-button')?.focus(); } }}>{options.map(([key, label]) => <button key={key} onClick={() => select(key)}>{label}</button>)}</div>}</div>}
    </header>
    {status && <p className="app-notice" role="status">{status}{status.startsWith('Demo account created') && <a className="text-button" href="#/saved/activity">View local sign-up activity <ArrowRight size={15}/></a>}<button aria-label="Dismiss notice" onClick={() => setStatus('')}>×</button></p>}
    {restart && <dialog ref={dialog} className="confirmation" role="alertdialog" aria-labelledby="restart-title" onCancel={closeRestart}><h2 id="restart-title">Restart onboarding?</h2><p>Your current onboarding draft will be cleared. Saved clients and solutions stay in their workspaces.</p><div className="inline-actions"><button className="primary" onClick={reset}>Restart onboarding</button><button className="secondary" autoFocus onClick={closeRestart}>Keep draft</button></div></dialog>}
    {publicTemplate ? <main className="onboard wide"><h1>{publicTemplate.name}</h1><Preview key={publicTemplate.id} t={publicTemplate} enhanced={parts[1] !== 'base'} share={false}/></main>
      : area === 'saved' && parts[0] === 'activity' && state.ready ? <main className="onboard signup-activity"><a className="text-button" href={link()}>Back to workspace</a><h1>Local sign-up activity</h1><p className="muted">This log stays in this browser. External sign-up analytics require a connected production integration.</p>{state.signup ? <dl className="evidence"><dt>Event</dt><dd><code>{state.signup.event}</code></dd><dt>Method</dt><dd>Google (simulated)</dd><dt>Recorded</dt><dd>{new Date(state.signup.at).toLocaleString()}</dd></dl> : <p>No demo sign-up recorded. Saving as a guest does not create a sign-up event.</p>}</main>
      : validWorkspace ? <WorkspacePage key={mode} state={state} parts={!area ? [] : parts} link={link} edit={edit}/>
      : <>{!known && <p className="app-notice">This older link has moved. <a href="#/">Start at onboarding <ArrowRight size={15}/></a></p>}
        <Onboard draft={state.draft ?? blankDraft()} update={draft => edit(workspace => { workspace.draft = draft; })} save={(draft, estimate, simulated) => {
          let destination = '';
          const persisted = update('onboarding', workspace => {
            const existing = workspace.clients.find(c => c.website.toLowerCase() === draft.client.website.toLowerCase());
            const client = upsertClient(workspace, { ...draft.client, id: existing?.id ?? '' });
            const t = solutionById(draft.templateId);
            destination = t ? 'solutions/' + startWork(workspace, client.id, t, estimate).id : 'clients/' + client.id;
            workspace.name = draft.agency.trim() || workspace.name;
            workspace.ready = true;
            if (simulated) workspace.signup ??= { event: 'signup_demo', method: 'google_simulated', at: new Date().toISOString() };
            delete workspace.draft;
          });
          setStatus(!persisted ? 'Changes are in this tab only. Browser storage is unavailable.' : simulated ? 'Demo account created. The sign-up was recorded locally.' : 'Saved to your workspace.');
          location.hash = link(destination);
        }}/></>}
    {mode === 'onboarding' && validWorkspace && state.draft && <a className="resume-draft" href="#/">Resume onboarding draft <ArrowRight size={15}/></a>}
  </>;
}
