import type { Store } from '../lib/types';
import { websiteHost, type Client } from './model';

export function olderWorkspaces() {
  try {
    const keys = Object.keys(localStorage).filter(key => /^agency-kit-v[456]:/.test(key)).sort().reverse();
    const seen = new Set<string>();
    return keys.flatMap(key => {
      const id = key.split(':')[1];
      if (seen.has(id)) return [];
      try {
        const store = JSON.parse(localStorage.getItem(key) ?? 'null') as Store | null;
        if (!store?.clients?.length || !Array.isArray(store.orgs)) return [];
        seen.add(id);
        const org = store.orgs.find(o => o.id === store.session?.orgId);
        const clients = store.clients.filter(c => (!org || c.orgId === org.id) && c.name);
        if (!clients.length) return [];
        const ids = new Set(clients.map(c => c.id));
        const belongs = (c: { clientId: string }) => ids.has(c.clientId);
        return [{
          id, name: org?.name ?? id, clients: clients.filter(c => c.status !== 'archived').map(c => ({
            id: '', name: c.name, website: websiteHost(c.website) ? c.website : '', evidence: [c.industry, c.description].filter(Boolean).join('. '),
            source: 'Earlier local workspace',
          } satisfies Client)), archive: {
            clients, contacts: store.contacts?.filter(belongs), activity: store.activities?.filter(belongs), documents: store.documents?.filter(belongs),
            commercialHistory: store.proposals?.filter(belongs), projectHistory: store.projects?.filter(belongs),
          },
        }];
      } catch { return []; }
    });
  } catch { return []; }
}
