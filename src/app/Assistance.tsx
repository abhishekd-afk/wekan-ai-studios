import { useState } from 'react';
import { Code2, Hammer } from 'lucide-react';
import { useStore } from '../lib/store';
import { applyQuote, requestAssistance, retryRequest, simulateResponse, simulateUnavailable, feasibilityLabel } from '../lib/actions';
import { ago, usd } from '../lib/format';
import { technicalFingerprint } from '../lib/agreement';
import { Badge, Button, Callout, Modal, Simulated, Textarea, Input, feedback, toast } from '../ui';
import type { AssistanceKind, AssistanceRequest } from '../lib/types';

export const assistanceInfo: Record<AssistanceKind, { name: string; icon: JSX.Element; what: string }> = {
  consultation: { name: 'Developer consultation', icon: <Code2 size={16} />, what: 'A NitroStack developer advises on feasibility, architecture or troubleshooting. Your team still builds.' },
  implementation: { name: 'Implementation help', icon: <Hammer size={16} />, what: 'A NitroStack partner builds part or all of the solution for a quoted fee. You keep the client relationship.' },
};

export function AssistanceModal({ open, onClose, kind, clientId, proposalId, projectId, topic, context, defaultQuestion }: { open: boolean; onClose: () => void; kind: AssistanceKind; clientId: string; proposalId?: string; projectId?: string; topic: string; context: string; defaultQuestion: string }) {
  const [q, setQ] = useState(defaultQuestion);
  const [prev, setPrev] = useState(open); if (prev !== open) { setPrev(open); if (open) setQ(defaultQuestion); }
  const info = assistanceInfo[kind];
  const send = () => { if (feedback(requestAssistance(kind, { clientId, proposalId, projectId, topic, question: q, context }))) onClose(); };
  return <Modal open={open} onClose={onClose} title={info.name} description={info.what}
    footer={<><span className="grow"><Simulated>Simulated request — nothing is sent</Simulated></span><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={send}>Send request</Button></>}>
    <Input label="Topic" value={topic} readOnly />
    <Textarea label="Your question" value={q} onChange={e => setQ(e.target.value)} rows={4} />
    <div className="field"><label>Context shared automatically</label><pre className="agreement" style={{ maxHeight: 160, fontSize: 12 }}>{context}</pre></div>
    <p className="subtle" style={{ fontSize: 12.5 }}>Your work is saved and stays where it is while you wait. Response times and fees for real requests must be confirmed with NitroStack.</p>
  </Modal>;
}

export function RequestCard({ r }: { r: AssistanceRequest }) {
  const s = useStore(); const info = assistanceInfo[r.kind];
  const p = s.proposals.find(x => x.id === r.proposalId);
  const stale = p && r.scopeFingerprint !== technicalFingerprint(p);
  return <div className="card"><div className="card-body stack-sm">
    <div className="row-between"><span className="row" style={{ fontWeight: 500 }}>{info.icon}{info.name}</span>{r.status === 'requested' ? <Badge tone="amber" dot>Waiting for response</Badge> : r.status === 'unavailable' ? <Badge tone="red" dot>Unavailable</Badge> : <Badge tone="green" dot>Answered</Badge>}</div>
    <p className="muted" style={{ fontSize: 13 }}>“{r.question}” · {ago(r.created)}</p>
    {stale ? <Callout tone="warning" title="Scope changed">Open a new request to review the current proposal.</Callout> : <>
    {r.status === 'requested' && <div className="row-between wrap" style={{ marginTop: 4 }}><span className="subtle" style={{ fontSize: 12.5 }}>You can keep working. Anything waiting on this resumes when it’s answered.</span>
      <Button size="sm" onClick={() => { const res = simulateResponse(r.id); if (res.ok && /agreement prepared/.test(res.message ?? '') && r.proposalId) toast(res.message!, 'success', { label: 'View agreement', to: `proposals/${r.proposalId}/agreement` }); else feedback(res); }}>Simulate response</Button><Button size="sm" variant="ghost" onClick={() => feedback(simulateUnavailable(r.id))}>Simulate unavailable</Button></div>}
    {r.status === 'unavailable' && <Callout tone="warning" title="No developer available right now" action={<Button size="sm" onClick={() => { retryRequest(r.id); toast('Request sent again (simulated)'); }}>Ask again</Button>}>Your work is still saved. {r.kind === 'consultation' ? 'You can record the technical review yourself — e.g. “Feasible with conditions” — or ask again later.' : 'Deliver it with your own team, or ask again later.'} <Simulated /></Callout>}
    {r.response && r.status === 'answered' && <Callout tone={r.response.feasibility === 'not-feasible' ? 'error' : 'success'} title={r.response.feasibility ? feasibilityLabel[r.response.feasibility] : r.response.quote ? `Quote: ${usd(r.response.quote)}` : 'Response'}>
      {r.response.text} <Simulated />
      {r.response.quote && p && <div style={{ marginTop: 8 }}>{p.pricing.delegatedHours ? <span className="subtle">Applied to pricing.</span> : <Button size="sm" variant="primary" onClick={() => feedback(applyQuote(r.id))}>Apply to pricing</Button>}</div>}
    </Callout>}</>}
  </div></div>;
}
