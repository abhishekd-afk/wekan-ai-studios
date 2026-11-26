import { useSyncExternalStore } from 'react';
import { parse, type Scenario } from './router';
import { seed } from './seeds';
import type { Store } from './types';

const key = (s: Scenario) => `agency-kit-v4:${s}`;
let current: Store | null = null;
let currentScenario: Scenario | null = null;
const listeners = new Set<() => void>();

function load(s: Scenario): Store {
  try {
    const raw = localStorage.getItem(key(s));
    if (raw) { const parsed = JSON.parse(raw) as Store; if (parsed.version === 4) return parsed; }
  } catch { /* fall through to seed */ }
  const fresh = seed(s);
  save(s, fresh);
  return fresh;
}
function save(s: Scenario, store: Store) {
  try { localStorage.setItem(key(s), JSON.stringify(store)); } catch { /* storage full or blocked: keep working in memory */ }
}

let idle: Store | null = null;
export function getStore(): Store {
  const s = parse().scenario;
  // The launcher has no scenario: return an unsaved placeholder so browsing it never creates scenario data.
  if (!s) { idle ??= seed('empty'); return idle; }
  if (!current || currentScenario !== s) { current = load(s); currentScenario = s; }
  return current;
}

/** Apply a mutation to a copy of the store, persist it, notify subscribers. */
export function update(fn: (draft: Store) => void) {
  if (!parse().scenario) return;
  const draft = structuredClone(getStore());
  fn(draft);
  current = draft;
  if (currentScenario) save(currentScenario, draft);
  listeners.forEach(l => l());
}

export function resetScenario(s: Scenario) {
  localStorage.removeItem(key(s));
  try { Object.keys(sessionStorage).filter(k => k.startsWith(`draft:${s}:`)).forEach(k => sessionStorage.removeItem(k)); } catch { /* ignore */ }
  if (currentScenario === s) { current = null; listeners.forEach(l => l()); }
}
export const scenarioTouched = (s: Scenario) => { try { return localStorage.getItem(key(s)) !== null; } catch { return false; } };

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  const onHash = () => { if (parse().scenario !== currentScenario) cb(); };
  const onStorage = (e: StorageEvent) => { if (currentScenario && e.key === key(currentScenario)) { current = null; cb(); } };
  addEventListener('hashchange', onHash); addEventListener('storage', onStorage);
  return () => { listeners.delete(cb); removeEventListener('hashchange', onHash); removeEventListener('storage', onStorage); };
};
export function useStore() { return useSyncExternalStore(subscribe, getStore); }
