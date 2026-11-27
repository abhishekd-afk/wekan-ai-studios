import { useMemo } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { createProposal } from '../lib/actions';
import { matchRequirement } from '../lib/discovery';
import { Button, FillDemo, feedback, useDraft } from '../ui';
import { NotFound } from './NotFound';

/** The "I already know what they need" path: one question, then straight to the solution stage (discovery is skipped). */
export function RequirementPage({ clientId }: { clientId: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === clientId && x.orgId === s.session.orgId);
  const reqDocs = s.documents.filter(d => d.clientId === clientId && d.readable && d.kind === 'requirement');
  const [d, setD, clear] = useDraft(`requirement-${clientId}`, { text: reqDocs.map(x => x.text).join('\n\n') });
  const best = useMemo(() => matchRequirement(d.text, s.templateOverrides)[0]?.t, [d.text, s.templateOverrides]);
  if (!c) return <NotFound what="client" back="clients" />;
  const create = () => {
    if (d.text.trim().length < 15) return feedback({ ok: false, error: 'Describe the requirement in a sentence or two first.' });
    const id = feedback(createProposal({ clientId, templateId: best?.id ?? null, source: 'requirement', problem: (d.text.trim().match(/^[^.!?\n]+[.!?]?/)?.[0] ?? d.text.trim()).slice(0, 240), customNotes: d.text.trim() }));
    if (id) { clear(); go(`clients/${clientId}/o/${id}/proposal/overview`); }
  };
  return <>
    <div className="step">
      <div className="step-kicker"><span className="pill">New opportunity · {c.name}</span></div>
      <header><h1>What does {c.name} need?</h1><p className="lede">Describe it in their words. We’ll match a reusable template. You can check or change it in the technical scope.</p></header>
      <div className="hero-card">
        <div className="row-between">{reqDocs.length ? <span className="prepared"><Sparkles size={13} />From {reqDocs.map(x => x.name).join(', ')}</span> : <span />}
          <FillDemo onFill={() => setD({ text: `${c.name} wants customers to stop phoning for updates. They’d like a page where customers enter a reference and see status, using data from their existing system’s API.` })} /></div>
        <textarea className="input textarea" rows={7} value={d.text} onChange={e => setD({ text: e.target.value })} aria-label="Requirement" placeholder="e.g. Customers keep calling to ask where their order is…" style={{ fontSize: 16 }} />
        {best && <span className="prepared">Closest template: {best.name}</span>}
      </div>
    </div>
    <div className="actionbar"><div className="actionbar-inner">
      <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => go(`clients/${clientId}`)}>Back</Button><span className="grow" />
      <Button variant="primary" size="lg" disabled={d.text.trim().length < 15} onClick={create}>Prepare the solution</Button></div></div>
  </>;
}
