import { useMemo } from 'react';
import { ArrowRight, Wrench } from 'lucide-react';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { createProposal } from '../lib/actions';
import { matchRequirement } from '../lib/discovery';
import { deliveryLabel, templateById } from '../lib/templates';
import { Badge, Button, ButtonLink, Card, Choice, FillDemo, Input, PageHeader, Textarea, feedback, useDraft } from '../ui';
import { NotFound } from './NotFound';

export function RequirementPage({ clientId }: { clientId: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === clientId && x.orgId === s.session.orgId);
  const reqDocs = s.documents.filter(d => d.clientId === clientId && d.readable && d.kind === 'requirement');
  const [d, setD, clear] = useDraft(`requirement-${clientId}`, { text: reqDocs.map(x => x.text).join('\n\n'), pick: '', title: '' });
  const matches = useMemo(() => matchRequirement(d.text, s.templateOverrides), [d.text, s.templateOverrides]);
  if (!c) return <NotFound what="client" back="clients" />;
  const pick = d.pick || (matches[0]?.t.id ?? 'custom');
  const t = templateById(pick === 'custom' ? null : pick);
  const create = () => {
    if (d.text.trim().length < 15) return feedback({ ok: false, error: 'Describe the requirement in a sentence or two first.' });
    const id = feedback(createProposal({ clientId, templateId: t?.id ?? null, source: 'requirement', title: d.title.trim() || undefined, problem: d.text.trim().split(/\n/)[0].slice(0, 240), customNotes: d.text.trim() }));
    if (id) { clear(); go(`proposals/${id}`); }
  };
  return <div className="content-narrow" style={{ margin: '0 auto' }}>
    <PageHeader crumbs={[{ label: 'Clients', to: 'clients' }, { label: c.name, to: `clients/${clientId}` }, { label: 'New proposal' }]} title={`What does ${c.name} need?`} description="Describe the requirement. We’ll match it to a template so you don’t start from scratch." />
    <div className="stack-lg">
      <Card><div className="stack">
        <div className="row-between"><span className="eyebrow">{reqDocs.length ? `Prefilled from ${reqDocs.map(x => x.name).join(', ')}` : 'Requirement'}</span><FillDemo onFill={() => setD({ ...d, text: 'Customers call to ask where their delivery is. We want a page where they enter a tracking number and see status and ETA, using data from our dispatch system API. Coordinators should see exceptions.' })} /></div>
        <Textarea label="Requirement" value={d.text} onChange={e => setD({ ...d, text: e.target.value, pick: '' })} rows={6} placeholder="e.g. Customers keep calling to ask where their order is. They want a page where customers can check status themselves…" />
      </div></Card>
      {d.text.trim().length >= 15 && <section>
        <h2 className="section-title">Start from</h2>
        <Choice name="Template" value={pick} onChange={v => setD({ ...d, pick: v })} options={[
          ...matches.map((m, i) => ({ value: m.t.id, label: m.t.name, description: `${m.t.pitch} · ${deliveryLabel[m.t.delivery]}${i === 0 ? ' · Best match' : ''}` })),
          { value: 'custom', label: 'Custom solution', description: matches.length ? 'Scope it yourself. You can still reuse components later.' : 'No template matches this requirement closely. Scope it yourself.', icon: <Wrench size={16} /> },
        ]} />
        {t && <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Includes {t.features.length} standard features, {t.integrations.map(i => i.name).join(', ') || 'no integrations'}{t.integrations.some(i => i.readiness === 'custom') && <> · <Badge tone="amber">custom connector needed</Badge></>}. Your requirement is kept in the proposal for the technical review.</p>}
      </section>}
      <Input label="Proposal title" optional value={d.title} onChange={e => setD({ ...d, title: e.target.value })} placeholder={t ? `${t.name} for ${c.name}` : `Custom solution for ${c.name}`} />
      <div className="row-between"><ButtonLink to={`clients/${clientId}`} variant="ghost">Cancel</ButtonLink><Button variant="primary" size="lg" onClick={create}>Create proposal <ArrowRight size={15} /></Button></div>
    </div>
  </div>;
}
