import { useSyncExternalStore } from 'react';

export const scenarios = ['signup', 'empty', 'awl', 'awl-proposal', 'awl-decision', 'awl-delivery', 'awl-live', 'agency', 'requirement', 'feedback', 'approved', 'live', 'admin-demo'] as const;
export type Scenario = typeof scenarios[number];

export type Route = { scenario: Scenario | null; parts: string[]; path: string };

export function parse(hash = location.hash): Route {
  const raw = hash.replace(/^#\/?/, '').split('?')[0];
  if (raw === 'clients') return { scenario: 'agency', parts: ['clients'], path: 'clients' };
  const [first, ...rest] = raw.split('/').filter(Boolean);
  if (first && (scenarios as readonly string[]).includes(first)) return { scenario: first as Scenario, parts: rest, path: rest.join('/') };
  return { scenario: null, parts: [], path: '' };
}

const subscribe = (cb: () => void) => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb); };
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  return parse(hash);
}

export const href = (path: string, scenario = parse().scenario) => scenario ? `#/${scenario}/${path}` : '#/';
export function go(path: string, scenario = parse().scenario) {
  const target = href(path, scenario);
  if (location.hash !== target) { location.hash = target; scrollTo(0, 0); }
}
export const launcher = () => { location.hash = '#/'; };
