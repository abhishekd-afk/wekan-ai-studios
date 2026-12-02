import { hostOf } from './discovery';
import type { Client } from './model';

type EarlierClient = { id: string; orgId?: string; name: string; website?: string; industry?: string; description?: string; status?: string };
type EarlierStore = {
  orgs?: { id: string; name: string }[]; session?: { orgId?: string }; clients?: EarlierClient[];
  contacts?: { clientId: string }[]; activities?: { clientId: string }[]; documents?: { clientId: string }[];
  proposals?: { clientId: string }[]; projects?: { clientId: string }[];
};

/** Reads clients from the earlier prototype's stores without modifying them. */
export function olderWorkspaces() {
  try {
    const keys = Object.keys(localStorage).filter(key => /^agency-kit-v[456]:/.test(key)).sort().reverse();
    const seen = new Set<string>();
    return keys.flatMap(key => {
      const id = key.split(':')[1];
      if (seen.has(id)) return [];
      try {
        const store = JSON.parse(localStorage.getItem(key) ?? 'null') as EarlierStore | null;
        if (!store?.clients?.length || !Array.isArray(store.orgs)) return [];
        seen.add(id);
        const org = store.orgs.find(o => o.id === store.session?.orgId);
        const clients = store.clients.filter(c => (!org || c.orgId === org.id) && c.name);
        if (!clients.length) return [];
        const ids = new Set(clients.map(c => c.id));
        const belongs = (c: { clientId: string }) => ids.has(c.clientId);
        return [{
          id, name: org?.name ?? id,
          clients: clients.filter(c => c.status !== 'archived').map(c => ({
            id: '', name: c.name, website: hostOf(c.website ?? '') ? c.website ?? '' : '', told: [],
            note: [c.industry, c.description].filter(Boolean).join('. '), createdAt: new Date().toISOString(), origin: 'earlier',
          } satisfies Client)),
          archive: {
            clients, contacts: store.contacts?.filter(belongs), activity: store.activities?.filter(belongs), documents: store.documents?.filter(belongs),
            commercialHistory: store.proposals?.filter(belongs), projectHistory: store.projects?.filter(belongs),
          },
        }];
      } catch { return []; }
    });
  } catch { return []; }
}
