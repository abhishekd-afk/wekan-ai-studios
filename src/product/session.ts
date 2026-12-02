import { useSyncExternalStore } from 'react';
import { blankDraft, demoWorkspace, empty, type Mode, type Workspace } from './model';

const prefix = 'agency-kit-v7:';
const cache = new Map<Mode, Workspace>();
const listeners = new Set<() => void>();

function initial(mode: Mode): Workspace {
  if (mode === 'demo') return demoWorkspace();
  if (mode === 'onboarding') return { ...empty(), draft: blankDraft() };
  return empty();
}
export function load(mode: Mode) {
  const current = cache.get(mode);
  if (current) return current;
  let state;
  try {
    const raw = localStorage.getItem(prefix + mode);
    if (raw) state = JSON.parse(raw) as Workspace;
  } catch { /* Leave the stored record intact and start an in-memory session. */ }
  const resolved = state ?? initial(mode);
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

function subscribe(listener: () => void) {
  listeners.add(listener);
  const storage = (event: StorageEvent) => {
    const mode = event.key?.slice(prefix.length) as Mode;
    if (event.key?.startsWith(prefix)) {
      cache.delete(mode);
      listener();
    }
  };
  addEventListener('storage', storage);
  return () => { listeners.delete(listener); removeEventListener('storage', storage); };
}
export const useWorkspace = (mode: Mode) => useSyncExternalStore(subscribe, () => load(mode));
