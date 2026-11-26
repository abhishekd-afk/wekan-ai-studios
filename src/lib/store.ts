import { useSyncExternalStore } from 'react';
import { parse, type Scenario } from './router';
import { seed } from './seeds';
import { agreementText, commercialFingerprint, legacyCommercialFingerprint, legacyTechnicalFingerprint, technicalFingerprint } from './agreement';
import type { Store } from './types';
import { migrateJourney } from './journey';

const key = (s: Scenario) => `agency-kit-v4:${s}`;
let current: Store | null = null;
let currentScenario: Scenario | null = null;
const listeners = new Set<() => void>();

function load(s: Scenario): Store {
  try {
    const raw = localStorage.getItem(key(s));
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (parsed.version === 4) {
        let removedLegacySecrets = false;
        for (const account of parsed.accounts) {
          const legacy = account as typeof account & { password?: string; code?: string; verified?: boolean };
          if ('password' in legacy || 'code' in legacy) {
            delete legacy.password; delete legacy.code; delete legacy.verified;
            removedLegacySecrets = true;
          }
        }
        if (s === 'signup' && !parsed.session.accountId) {
          const provisioned = parsed.accounts.find(a => a.id === 'acc_jordan' && a.onboardingPending === undefined);
          if (provisioned) { provisioned.onboardingPending = true; provisioned.temporaryUntil = new Date(Date.now() + 86400000).toISOString(); removedLegacySecrets = true; }
        }
        if (removedLegacySecrets) save(s, parsed);
        for (const project of parsed.projects) {
          if (!project.live || project.live.orderDemand !== undefined || project.clientId !== 'c_harbor') continue;
          const fixture = project.issues.find(issue => issue.id === 'iss_1' && issue.detail.startsWith('64 conversations this month'));
          if (fixture) project.live.orderDemand = 64;
        }
        for (const proposal of parsed.proposals) {
          const agreement = proposal.agreements.at(-1);
          if (!agreement || agreement.fingerprint !== legacyCommercialFingerprint(proposal)) continue;
          const client = parsed.clients.find(c => c.id === proposal.clientId);
          const org = parsed.orgs.find(o => o.id === proposal.orgId);
          if (!client || !org) continue;
          const expected = agreementText(proposal, client, org, parsed.agreementTerms, agreement.version);
          const scope = (text: string) => text.split('2. Scope of work\n')[1]?.split('\n4. Fees')[0];
          if (scope(expected) !== scope(agreement.text)) continue;
          agreement.fingerprint = commercialFingerprint(proposal);
          if (agreement.accepted && proposal.review?.fingerprint === legacyTechnicalFingerprint(proposal)) proposal.review.fingerprint = technicalFingerprint(proposal);
        }
        return migrateJourney(parsed);
      }
    }
  } catch { /* fall through to seed */ }
  const fresh = migrateJourney(seed(s));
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
