import { useState } from 'react';
import { ArrowRight, Bell } from 'lucide-react';
import { update, useStore } from '../../lib/store';
import { href } from '../../lib/router';
import { dependencies, journeyLink } from '../../lib/journey';
import { ago } from '../../lib/format';
import { Button, Empty, PageHeader, Segmented } from '../../ui';
import type { Store } from '../../lib/types';

export type InboxItem = { id: string; title: string; detail: string; who: string; to: string; date?: string; kind: 'action' | 'waiting' | 'update' };

/** Actionable updates and pending dependencies, derived from live data — nothing to keep in sync. */
export function inboxItems(s: Store): InboxItem[] {
  const items: InboxItem[] = [];
  for (const p of s.proposals.filter(x => x.orgId === s.session.orgId)) {
    const c = s.clients.find(x => x.id === p.clientId); if (!c) continue;
    for (const d of dependencies(s, p)) items.push({ id: `dep:${p.id}:${d.what}:${p.status}`, title: d.who === 'Client' ? `Waiting for ${c.name}: ${d.what.toLowerCase()}` : d.who === 'NitroStack' ? `Waiting for NitroStack: ${d.what.toLowerCase()}` : d.what, detail: `${c.name} · ${p.title}`, who: d.who, to: d.to ?? journeyLink(p), date: d.since, kind: d.status === 'waiting' ? 'waiting' : 'action' });
    for (const f of p.journey?.followups ?? []) if (f.due && new Date(f.due).getTime() <= Date.now() + 864e5 && p.status === 'presented') items.push({ id: `fu:${p.id}:${f.date}`, title: `Follow up with ${c.name}`, detail: f.note, who: 'You', to: journeyLink(p, 'agreement', 'response'), date: f.due, kind: 'action' });
  }
  for (const r of s.requests.filter(x => x.orgId === s.session.orgId && x.status !== 'requested')) {
    const p = s.proposals.find(x => x.id === r.proposalId) ?? s.proposals.find(x => x.id === s.projects.find(j => j.id === r.projectId)?.proposalId); if (!p) continue;
    items.push({ id: `req:${r.id}:${r.status}`, title: r.status === 'answered' ? `NitroStack replied: ${r.kind === 'consultation' ? 'developer consultation' : 'implementation quote'}` : 'NitroStack: no one available', detail: r.topic, who: 'NitroStack', to: journeyLink(p, r.projectId ? 'build' : 'proposal', r.projectId ? 'tasks' : 'scope'), date: r.response?.date, kind: 'update' });
  }
  return items.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

export function Inbox() {
  const s = useStore(); const [f, setF] = useState<'all' | 'action' | 'waiting'>('all');
  const all = inboxItems(s); const list = all.filter(i => f === 'all' || (f === 'action' ? i.kind !== 'waiting' : i.kind === 'waiting'));
  const mark = (id: string, v: 'read' | 'resolved') => update(d => { (d.inbox ??= {})[id] = v; });
  return <div style={{ maxWidth: 860 }}>
    <PageHeader title="Inbox" description="What needs you, and what you’re waiting on." />
    <div className="toolbar"><Segmented value={f} onChange={setF} options={[{ value: 'all', label: 'All', count: all.length }, { value: 'action', label: 'Needs you', count: all.filter(i => i.kind !== 'waiting').length }, { value: 'waiting', label: 'Waiting on others', count: all.filter(i => i.kind === 'waiting').length }]} /></div>
    {list.length ? <div className="item-list">{list.map(i => <div key={i.id} className="item" style={{ alignItems: 'center', opacity: s.inbox?.[i.id] === 'resolved' ? .5 : 1 }}>
      <span className={`who-tag who-${i.who}`}>{i.who}</span>
      <a className="item-text" href={href(i.to)} onClick={() => { if (!s.inbox?.[i.id]) mark(i.id, 'read'); }}><strong style={{ fontWeight: s.inbox?.[i.id] ? 400 : 600 }}>{i.title}</strong><small>{i.detail}{i.date ? ` · ${ago(i.date)}` : ''}</small></a>
      {s.inbox?.[i.id] !== 'resolved' && <Button size="sm" variant="ghost" onClick={() => mark(i.id, 'resolved')}>Dismiss</Button>}<ArrowRight size={14} className="subtle" />
    </div>)}</div> : <div className="card"><Empty icon={<Bell size={18} />} title="You’re all caught up">Client follow-ups, NitroStack replies and blocked work appear here.</Empty></div>}
  </div>;
}
