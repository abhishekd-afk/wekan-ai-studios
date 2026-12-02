import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, FlaskConical, RotateCcw, Sparkles, SquareDashed, X } from 'lucide-react';
import { defaultCapabilities, templateById } from './catalogue';
import { Demo } from './Demo';
import { kindLabel, type Kind } from './discovery';
import { allowedStage, Onboarding } from './Onboarding';
import { applySampleSetup, blankDraft, estimateFor, isDraftEmpty, startWork, upsertClient, type DraftStage, type Mode, type Workspace } from './model';
import { load, resetDemo, update, useWorkspace } from './session';
import { Dialog } from './ui';
import { WorkspacePage } from './Workspace';

function subscribe(listener: () => void) {
  addEventListener('hashchange', listener);
  return () => removeEventListener('hashchange', listener);
}
const draftStages: DraftStage[] = ['client', 'reading', 'questions', 'extra', 'opportunities', 'try', 'economics', 'save'];
const legacyStages: Record<string, DraftStage> = { opportunity: 'opportunities', demo: 'opportunities', earnings: 'economics' };

function useOnline() {
  return useSyncExternalStore(fn => { addEventListener('online', fn); addEventListener('offline', fn); return () => { removeEventListener('online', fn); removeEventListener('offline', fn); }; }, () => navigator.onLine);
}

export function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const [path, search = ''] = hash.replace(/^#\/?/, '').split('?');
  const [area = '', ...parts] = path.split('/').filter(Boolean).map(decodeURIComponent);
  const query = new URLSearchParams(search);
  const mode: Mode = area === 'demo' ? 'demo' : area === 'workspace' ? 'workspace' : 'onboarding';
  const state = useWorkspace(mode);
  const online = useOnline();
  const [status, setStatus] = useState('');
  const [dialog, setDialog] = useState<'' | 'restart' | 'workspace'>('');
  useEffect(() => { document.title = 'WeKan AI Kit'; }, []);
  useEffect(() => {
    if (!status) return;
    const id = window.setTimeout(() => setStatus(''), 7000);
    return () => clearTimeout(id);
  }, [status]);

  const link = (p = '') => '#/' + (mode === 'onboarding' ? 'saved' : mode) + (p ? '/' + p : '');
  function edit(fn: (s: Workspace) => void) {
    if (!update(mode, fn)) setStatus('Browser storage is unavailable. Changes last only until you close this tab.');
  }

  function restart() {
    update('onboarding', s => { s.draft = blankDraft(); });
    setDialog('');
    setStatus('Onboarding restarted. Anything you saved is still in your workspace.');
    location.hash = '#/';
  }
  function openWorkspace(clear: boolean) {
    if (clear) update('workspace', s => { s.clients = []; s.work = []; s.name = 'My agency'; s.agency = {}; delete s.account; s.ready = true; });
    setDialog('');
    setStatus(clear ? 'Clean workspace opened.' : 'Workspace opened.');
    location.hash = '#/workspace';
  }
  function choose(option: 'restart' | 'workspace' | 'demo') {
    if (option === 'restart') { if (isDraftEmpty(load('onboarding').draft)) restart(); else setDialog('restart'); return; }
    if (option === 'workspace') { const w = load('workspace'); if (w.clients.length || w.work.length) setDialog('workspace'); else openWorkspace(false); return; }
    resetDemo();
    setStatus('Demo workspace loaded with fresh fictional sample data.');
    location.hash = '#/demo';
  }

  let page;
  if (area === 'share') page = <SharePage id={parts[0]} query={query}/>;
  else if (mode !== 'onboarding' || area === 'saved') {
    if (mode === 'onboarding' && !state.ready) page = <Redirect to="#/"/>;
    else page = <WorkspacePage key={mode} state={state} parts={parts} link={link} edit={edit} mode={mode} query={query}/>;
  } else if (area !== '' && area !== 'start') page = <Redirect to="#/" notice="That link has moved. Starting at onboarding."/>;
  else if (!state.draft) page = state.ready ? <Redirect to="#/saved"/> : <Redirect to="#/" fix={() => update('onboarding', s => { s.draft = blankDraft(); })}/>;
  else {
    const draft = state.draft;
    const named = legacyStages[parts[0]] ?? parts[0];
    const asked = draftStages.includes(named as DraftStage) ? named as DraftStage : area === 'start' ? draft.stage : 'client';
    const stage = allowedStage(draft, asked) ? asked : allowedStage(draft, draft.stage) ? draft.stage : 'client';
    const go = (s: DraftStage) => { update('onboarding', w => { if (w.draft) w.draft.stage = s; }); location.hash = s === 'client' ? '#/' : '#/start/' + s; };
    page = <>
      {asked !== stage && <Redirect to={stage === 'client' ? '#/' : '#/start/' + stage}/>}
      <Onboarding key="onboarding" state={state} stage={stage} go={go}
        setDraft={fn => edit(w => { w.draft = fn(w.draft ?? blankDraft()); })}
        save={details => {
          let dest = '';
          const saved = update('onboarding', w => {
            const d = w.draft;
            if (!d) return;
            const client = upsertClient(w, { ...d.client, id: '' });
            const t = templateById(d.templateId);
            if (t) {
              const work = startWork(w, client.id, t, d.estimates[t.id] ?? estimateFor(t, d.client, w.agency));
              if (d.caps[t.id]) work.config.capabilities = d.caps[t.id];
              if (d.progress[t.id]) work.progress = d.progress[t.id];
              applySampleSetup(work, t, client);
              work.stage = 'build';
              dest = 'solutions/' + work.id + '/build?welcome';
            } else dest = 'clients/' + client.id;
            if (details.agency.trim()) w.name = details.agency.trim();
            const at = new Date().toISOString();
            w.account ??= details.method === 'google'
              ? { method: 'google-simulated', name: details.name.trim() || w.name, email: details.email.trim() || undefined, owner: details.owner.trim() || details.name.trim() || undefined, at }
              : { method: 'local', name: w.name, at };
            w.ready = true;
            delete w.draft;
          });
          if (!saved) setStatus('Saved in this tab only. Browser storage is unavailable.');
          else if (details.method === 'google') setStatus('Workspace created. Sign-in was simulated; nothing was sent to Google.');
          location.hash = '#/saved/' + dest;
        }}/>
    </>;
  }

  const savedHasDraft = mode === 'onboarding' && area === 'saved' && state.draft && !isDraftEmpty(state.draft);
  return <>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
    <header className="topbar">
      <a className="wordmark" href={mode === 'onboarding' ? (state.ready && area === 'saved' ? '#/saved' : '#/') : link()}><WeKanMark/><span>WeKan <b>AI Kit</b></span></a>
      <span className="spacer"/>
      {savedHasDraft && <a className="btn-link sm" href="#/start">Resume onboarding</a>}
      {area !== 'share' && <PrototypeMenu onChoose={choose}/>}
    </header>
    {!online && <p className="banner offline" role="status">You’re offline. Your work is saved in this browser; reading homepages needs a connection.</p>}
    {status && <p className="banner" role="status">{status}<button className="icon-btn" aria-label="Dismiss" onClick={() => setStatus('')}><X size={15}/></button></p>}
    {page}
    <Dialog open={dialog === 'restart'} onClose={() => setDialog('')} title="Restart onboarding?">
      <p className="muted">Your onboarding progress will be cleared. Clients and solutions you already saved stay in your workspace.</p>
      <div className="actions"><button className="btn-primary" onClick={restart}>Restart onboarding</button><button className="btn-ghost" autoFocus onClick={() => setDialog('')}>Keep my progress</button></div>
    </Dialog>
    <Dialog open={dialog === 'workspace'} onClose={() => setDialog('')} title="Open the workspace">
      <p className="muted">This workspace already has records from an earlier session. Continue with them, or clear it to start clean. Your onboarding workspace and the demo are not affected.</p>
      <div className="actions"><button className="btn-primary" autoFocus onClick={() => openWorkspace(false)}>Continue where I left off</button><button className="btn-ghost" onClick={() => openWorkspace(true)}>Clear and start clean</button></div>
    </Dialog>
  </>;
}

function Redirect({ to, notice, fix }: { to: string; notice?: string; fix?: () => void }) {
  useEffect(() => { fix?.(); if (location.hash !== to) location.replace(to); }, [to]);
  return notice ? <p className="banner" role="status">{notice}</p> : null;
}

function PrototypeMenu({ onChoose }: { onChoose: (o: 'restart' | 'workspace' | 'demo') => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    wrap.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const items = [
    { id: 'restart' as const, label: 'Restart onboarding', detail: 'Start the first-run flow again', icon: RotateCcw },
    { id: 'workspace' as const, label: 'Open empty workspace', detail: 'A separate workspace that starts empty', icon: SquareDashed },
    { id: 'demo' as const, label: 'Load populated demo workspace', detail: 'Fresh fictional sample agency', icon: Sparkles },
  ];
  function key(e: React.KeyboardEvent) {
    const all = [...(wrap.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') { setOpen(false); button.current?.focus(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); all[(i + 1) % all.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); all[(i - 1 + all.length) % all.length]?.focus(); }
  }
  return <div className="proto" ref={wrap} onKeyDown={key}>
    <button ref={button} className="proto-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><FlaskConical size={14} aria-hidden="true"/>Prototype<ChevronDown size={14} aria-hidden="true"/></button>
    {open && <div className="proto-menu" role="menu" aria-label="Prototype states">{items.map(item => { const Icon = item.icon; return <button key={item.id} role="menuitem" onClick={() => { setOpen(false); onChoose(item.id); }}>
      <Icon size={16} aria-hidden="true"/><span><strong>{item.label}</strong><small>{item.detail}</small></span></button>; })}</div>}
  </div>;
}

function SharePage({ id, query }: { id?: string; query: URLSearchParams }) {
  const t = templateById(id);
  if (!t) return <main className="page narrow share-page" id="main" tabIndex={-1}><h1>This demo link isn’t valid</h1><p className="lede">Ask whoever sent it for a new link.</p></main>;
  const kinds = Object.keys(kindLabel) as Kind[];
  const kind = kinds.includes(query.get('k') as Kind) ? query.get('k') as Kind : 'general';
  const name = (query.get('n') ?? '').slice(0, 80).trim() || 'Your business';
  const host = (query.get('h') ?? '').slice(0, 120).replace(/[^\w.-]/g, '');
  const requested = (query.get('c') ?? '').split(',');
  const caps = query.get('c') !== null ? t.capabilities.filter(c => c.core || requested.includes(c.id)).map(c => c.id) : defaultCapabilities(t);
  return <main className="share-page" id="main" tabIndex={-1} style={{ ['--hue' as string]: t.hue }}>
    <div className="share-head"><p className="eyebrow">Interactive demo for {name}</p><h1>{t.name}</h1><p className="lede">{t.outcome}</p></div>
    <Demo t={t} client={{ name, host, kind }} caps={caps} assistantName={name + ' assistant'} approval={query.get('a') !== '0'}/>
    <p className="fine">A demonstration with sample data. Bookings, messages and orders are simulated; nothing reaches a real system.</p>
  </main>;
}

export function WeKanMark({ size = 26 }: { size?: number }) {
  return <svg className="mark" width={size} height={Math.round(size * 194 / 208)} viewBox="0 0 208 194" aria-hidden="true">
    <defs><linearGradient id="wk-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F37555"/><stop offset="1" stopColor="#EE2F58"/></linearGradient></defs>
    <path fill="url(#wk-g)" fillRule="evenodd" d="M176.969 45.8702L130.168 111.133L102.708 83.2962C101.085 81.6503 99.0375 80.6485 96.8492 80.3622C93.4609 79.7897 89.8608 81.0063 87.4608 83.7971L54.4953 122.368L43.7658 111.491C39.7421 107.412 33.2479 107.412 29.2948 111.491L28.0242 112.779C24.0005 116.858 24.0005 123.442 28.0242 127.449L46.2363 145.911C47.507 147.2 48.9893 148.058 50.5423 148.559C54.7071 151.064 60.1425 150.277 63.4602 146.412L96.0022 108.485L123.25 136.108C124.52 137.396 126.073 138.326 127.768 138.755C131.65 141.332 136.944 140.401 139.697 136.537L187.557 69.7713C190.028 78.4301 191.369 87.5898 191.369 97.0358C191.369 150.563 148.521 194 95.7198 194C42.9186 194 0 150.563 0 96.9642C0 43.3655 42.848 0 95.6492 0C129.956 0 160.098 18.391 176.969 45.8702Z"/>
    <path fill="#F26555" d="M195.321 54.958C201.91 54.958 207.25 49.5438 207.25 42.8643C207.25 36.1849 201.91 30.7706 195.321 30.7706C188.732 30.7706 183.391 36.1849 183.391 42.8643C183.391 49.5438 188.732 54.958 195.321 54.958Z"/>
  </svg>;
}
