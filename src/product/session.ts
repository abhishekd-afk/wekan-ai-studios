import { useSyncExternalStore } from 'react';
import { blankDraft, demoWorkspace, emptyWorkspace, migrateV7, normalizeDraft, normalizeWorkspace, type Mode, type Workspace } from './model';
import { seedDemoSales } from './proposal';

const prefix = 'agency-kit-v8:';
const previous = 'agency-kit-v7:';
const cache = new Map<Mode, Workspace>();
const listeners = new Set<() => void>();

function initial(mode: Mode): Workspace {
  if (mode === 'demo') return seedDemoSales(demoWorkspace());
  if (mode === 'onboarding') return { ...emptyWorkspace(), draft: blankDraft() };
  return { ...emptyWorkspace(), ready: true };
}

function read(key: string) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch { return undefined; }
}

export function load(mode: Mode): Workspace {
  const cached = cache.get(mode);
  if (cached) return cached;
  let state = read(prefix + mode) as Workspace | undefined;
  if (state && state.version !== 8) state = undefined;
  if (!state && mode !== 'demo') {
    const old = read(previous + mode);
    if (old && (old.clients?.length || old.work?.length || old.draft)) {
      state = migrateV7(old);
      if (mode === 'workspace') state.ready = true;
      if (mode === 'onboarding' && !state.draft && !state.ready) state.draft = blankDraft();
    }
  }
  const resolved = state ?? initial(mode);
  if (resolved.draft) resolved.draft = normalizeDraft(resolved.draft);
  resolved.expenses ??= [];
  normalizeWorkspace(resolved);
  cache.set(mode, resolved);
  return resolved;
}

export function update(mode: Mode, edit: (state: Workspace) => void) {
  const state = structuredClone(load(mode));
  edit(state);
  cache.set(mode, state);
  let saved = true;
  try { localStorage.setItem(prefix + mode, JSON.stringify(state)); } catch { saved = false; }
  listeners.forEach(listener => listener());
  return saved;
}

export function resetDemo() {
  cache.delete('demo');
  try { localStorage.removeItem(prefix + 'demo'); } catch { /* storage unavailable: the in-memory reset still applies */ }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const storage = (event: StorageEvent) => {
    if (event.key?.startsWith(prefix)) {
      cache.delete(event.key.slice(prefix.length) as Mode);
      listener();
    }
  };
  addEventListener('storage', storage);
  return () => { listeners.delete(listener); removeEventListener('storage', storage); };
}

export const useWorkspace = (mode: Mode) => useSyncExternalStore(subscribe, () => load(mode));
