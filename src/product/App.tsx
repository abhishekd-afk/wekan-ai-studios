import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, LayoutDashboard, RotateCcw, SlidersHorizontal, SquareDashed, X } from 'lucide-react';
import { defaultCapabilities, templateById } from './catalogue';
import { Playground } from './Playground';
import { kindLabel, type Kind } from './discovery';
import { allowedStage, Onboarding } from './Onboarding';
import { blankDraft, draftStages, isDraftEmpty, isSampleDraft, legacyStages, saveDraft, type DraftStage, type Mode, type Workspace } from './model';
import { load, resetDemo, update, useWorkspace } from './session';
import { Brand } from './Brand';
import { Dialog } from './ui';
import { WorkspacePage } from './Workspace';

function subscribe(listener: () => void) {
  addEventListener('hashchange', listener);
  return () => removeEventListener('hashchange', listener);
}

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
  useEffect(() => { document.title = 'WeKan AI Studios'; }, []);
  // A status belongs to the page it arrived on: it goes when the person navigates on, and its 7 s only count while the tab is visible.
  const here = useRef(path);
  here.current = path;
  const shownOn = useRef<string | null>(null);
  useEffect(() => {
    shownOn.current = null;
    if (!status) return;
    const settle = window.setTimeout(() => { shownOn.current = here.current; }, 300);
    let left = 7000, since = Date.now(), id = 0;
    const run = () => { since = Date.now(); id = window.setTimeout(() => setStatus(''), left); };
    const vis = () => { if (document.hidden) { clearTimeout(id); left -= Date.now() - since; } else run(); };
    if (!document.hidden) run();
    document.addEventListener('visibilitychange', vis);
    return () => { clearTimeout(settle); clearTimeout(id); document.removeEventListener('visibilitychange', vis); };
  }, [status]);
  useEffect(() => { if (status && shownOn.current !== null && shownOn.current !== path) setStatus(''); }, [path]);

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
    const go = (s: DraftStage, options?: { replace?: boolean }) => {
      update('onboarding', w => { if (w.draft) w.draft.stage = s; });
      const to = s === 'client' ? '#/' : '#/start/' + s;
      if (options?.replace) location.replace(to); else location.hash = to;
    };
    page = <>
      {asked !== stage && <Redirect to={stage === 'client' ? '#/' : '#/start/' + stage}/>}
      <Onboarding key="onboarding" draft={draft} agency={state.agency} stage={stage} go={go}
        setDraft={fn => edit(w => { w.draft = fn(w.draft ?? blankDraft()); })}
        save={details => {
          let dest = '';
          const saved = update('onboarding', w => {
            const d = w.draft;
            if (!d) return;
            // Path A: a real client resumes as a project, prefilled. Path B: the sample client stays behind; the workspace opens on a fresh real-client start.
            dest = isSampleDraft(d) ? 'projects/new?first' : saveDraft(w, d);
            if (details.agency.trim()) w.name = details.agency.trim();
            const at = new Date().toISOString();
            w.account ??= details.method === 'google'
              ? { method: 'google-simulated', name: details.name.trim() || w.name, email: details.email.trim() || undefined, owner: details.owner.trim() || details.name.trim() || undefined, at }
              : { method: 'local', name: w.name, at };
            w.ready = true;
            delete w.draft;
          });
          if (!saved) setStatus('Saved in this tab only. Browser storage is unavailable.');
          else if (dest.endsWith('?resumed')) setStatus('This client already has this project, so it opened where you left off. Its history is unchanged.');
          else if (details.method === 'google') setStatus('Workspace created. Sign-in was simulated; nothing was sent to Google.');
          location.hash = '#/saved/' + dest;
        }}/>
    </>;
  }

  const savedHasDraft = mode === 'onboarding' && area === 'saved' && state.draft && !isDraftEmpty(state.draft);
  return <>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
    <header className="topbar">
      <a className="wordmark" href={mode === 'onboarding' ? (state.ready && area === 'saved' ? '#/saved' : '#/') : link()}><Brand height={30}/></a>
      <div className="topbar-slot" id="topbar-slot"/>
      <span className="spacer"/>
      {savedHasDraft && <a className="btn-link sm" href="#/start">Resume onboarding</a>}
      <span className="topbar-fill" id="topbar-fill"/>
      {area !== 'share' && <PrototypeMenu onChoose={choose} compact={mode === 'onboarding' && area !== 'saved'}/>}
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

function PrototypeMenu({ onChoose, compact }: { onChoose: (o: 'restart' | 'workspace' | 'demo') => void; compact?: boolean }) {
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
    { id: 'demo' as const, label: 'Load populated demo workspace', detail: 'Fresh fictional sample agency', icon: LayoutDashboard },
  ];
  function key(e: React.KeyboardEvent) {
    const all = [...(wrap.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') { setOpen(false); button.current?.focus(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); all[(i + 1) % all.length]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); all[(i - 1 + all.length) % all.length]?.focus(); }
  }
  return <div className="proto" ref={wrap} onKeyDown={key}>
    <button ref={button} className={'proto-btn' + (compact ? ' compact' : '')} aria-haspopup="menu" aria-expanded={open} aria-label="Prototype controls" title="Prototype controls" onClick={() => setOpen(!open)}><SlidersHorizontal size={14} aria-hidden="true"/>{!compact && <>Prototype<ChevronDown size={14} aria-hidden="true"/></>}</button>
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
  const rules = Object.fromEntries((query.get('r') ?? '').split(',').map(x => x.split(':')).filter(([k, v]) => /^\w{1,20}$/.test(k ?? '') && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)]));
  return <main className="share-page" id="main" tabIndex={-1} style={{ ['--hue' as string]: t.hue }}>
    <div className="share-head"><p className="eyebrow">Interactive demo for {name}</p><h1>{t.name}</h1><p className="lede">{t.outcome}</p></div>
    <Playground t={t} client={{ name, host, kind }} caps={caps} assistantName={name + ' assistant'} approval={query.get('a') !== '0'} rules={rules} label="Interactive demo · sample data"/>
    <p className="fine">A demonstration with sample data. Bookings, messages and orders are simulated; nothing reaches a real system.</p>
  </main>;
}

