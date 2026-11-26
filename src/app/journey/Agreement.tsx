import { useState } from 'react';
import { AlertTriangle, Clock, Download, ExternalLink, FileText, Send } from 'lucide-react';
import { getStore, useStore } from '../../lib/store';
import { go } from '../../lib/router';
import { journeyLink, markStep, setJourney, stageState } from '../../lib/journey';
import { prepareAgreement, presentProposal, recordAcceptance, recordResponse, reopenProposal, resolveApprovalCondition } from '../../lib/actions';
import { agreementCurrent } from '../../lib/model';
import { day, usd } from '../../lib/format';
import { economics } from '../../lib/economics';
import { Button, feedback, toast } from '../../ui';
import type { Objection, Proposal } from '../../lib/types';
import { Celebrate, StepFrame } from './Frame';
import { SlideView } from './Solution';
import { defaultSlides } from '../../lib/journey';

type R = 'approved' | 'conditional' | 'changes' | 'declined' | 'waiting';
const objections: [Objection, string][] = [['price', 'Too expensive'], ['value', 'Unsure about the value'], ['technical', 'Technical concerns'], ['existing', 'Already have something'], ['other', 'Something else']];

export function AgreementStep({ p, step }: { p: Proposal; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!;
  const contacts = s.contacts.filter(x => x.clientId === c.id); const who = contacts.find(x => x.primary) ?? contacts[0];
  const F = { p, stage: 'agreement' as const, step }; const e = economics(p.pricing);
  const help = { prompt: 'How do I handle this?', kinds: ['consultation' as const] };
  const ready = stageState(s, p, 'solution') === 'done' && stageState(s, p, 'scope') === 'done';
  const [r, setR] = useState<R | ''>(''); const [note, setNote] = useState(''); const [obj, setObj] = useState<Objection>('price'); const [follow, setFollow] = useState('');
  const [sig, setSig] = useState({ by: who?.name ?? '', title: who?.title ?? '', date: new Date().toISOString().slice(0, 10), method: 'Signed PDF by email' });

  if (step === 'share') {
    if (!ready) return <StepFrame {...F} back={null} title="Almost ready to share" lede="Finish and confirm the earlier stages first, so the client sees a consistent proposal." help={help}
      primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, stageState(s, p, 'solution') !== 'done' ? 'solution' : 'scope', 'review'))}>{stageState(s, p, 'solution') !== 'done' ? 'Review the solution package' : 'Review the technical scope'}</Button>} />;
    const shared = p.status !== 'draft' && p.status !== 'revising';
    const slide = (p.journey?.slides ?? defaultSlides(getStore(), p))[0];
    return <StepFrame {...F} back={null} title={shared ? `Shared with ${c.name}` : 'Your proposal is ready to share'} lede={shared ? `You shared it ${p.presentedAt ? day(p.presentedAt) : ''}. Next, record what they said.` : `Present it in a meeting or send it to ${who?.name ?? c.name}. Then mark it as shared.`} help={help}
      secondary={<Button variant="ghost" icon={<ExternalLink size={15} />} onClick={() => go(`present/${p.id}`)}>Open client view</Button>}
      primary={shared ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'feedback'))}>Record their response</Button>
        : <Button variant="primary" size="lg" icon={<Send size={16} />} onClick={() => { presentProposal(p.id); markStep(p.id, 'agreement', 'share'); toast(`Marked as shared with ${c.name}`); go(journeyLink(p, 'agreement', 'feedback')); }}>Mark as shared</Button>}>
      <div className="deck-stage" style={{ maxWidth: 560 }}><SlideView p={p} slide={slide} /></div>
      <p className="muted">{usd(p.pricing.price)} one-time · {usd(e.clientMonthly)}/month · {p.journey?.slides?.filter(x => !x.hidden).length ?? '11'} slides. Your costs and margin are not included.</p>
    </StepFrame>;
  }

  if (step === 'feedback') {
    if (p.status === 'declined') return <StepFrame {...F} title="Not this time" lede={`${c.name} declined: “${p.declined?.reason || 'no reason given'}”. Their record, contacts and history are untouched.`}
      secondary={<Button variant="ghost" onClick={() => go(`clients/${c.id}`)}>Back to {c.name}</Button>}
      primary={<Button variant="primary" size="lg" onClick={() => { reopenProposal(p.id); toast('Opportunity reopened'); go(journeyLink(p, 'agreement', 'changes')); }}>Reopen and revise</Button>} />;
    if (p.status === 'conditional') return <StepFrame {...F} title="Approved — with a condition" lede={`${c.name} said yes if: “${p.approvalCondition?.text}”. Resolve it, then prepare the agreement.`} help={help}
      primary={<Button variant="primary" size="lg" onClick={() => { if (feedback(resolveApprovalCondition(p.id))) go(journeyLink(p, 'agreement', 'prepare')); }}>The condition is met</Button>} />;
    if (p.status === 'draft' || p.status === 'revising') return <StepFrame {...F} title="Share the proposal first" primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'share'))}>Go to sharing</Button>} />;
    if (!['presented'].includes(p.status)) return <StepFrame {...F} title={`${c.name} said yes`} lede="Their approval is recorded." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', p.status === 'won' ? 'done' : 'prepare'))}>{p.status === 'won' ? 'See the result' : 'Prepare the agreement'}</Button>} />;
    const save = () => {
      if (!r) return toast('Choose what they said.', 'error');
      const res = recordResponse(p.id, r, note, r === 'changes' ? obj : undefined, r === 'waiting' ? follow : undefined);
      if (!feedback(res)) return;
      markStep(p.id, 'agreement', 'feedback');
      go(journeyLink(p, 'agreement', r === 'approved' ? 'prepare' : r === 'changes' ? 'changes' : 'feedback')); setR(''); setNote('');
    };
    return <StepFrame {...F} title={`What did ${who ? who.name.replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '').split(' ')[0] : c.name} say?`} lede={p.followup ? `Waiting for ${c.name} — you planned to follow up ${p.followup}.` : `Waiting for ${c.name.replace(/\.$/, "")}. Record their answer when you have it.`} help={help}
      badge={<span className="prepared"><Clock size={12} />Waiting for client</span>}
      primary={<Button variant="primary" size="lg" disabled={!r} onClick={save}>Save their response</Button>}>
      <div className="grid-2">{([['approved', 'Yes, let’s do it', 'Prepare the agreement next'], ['conditional', 'Yes, if…', 'They have a condition'], ['changes', 'Wants changes', 'Price, scope or something else'], ['declined', 'No', 'Close it — the client stays'], ['waiting', 'No answer yet', 'Set a follow-up']] as [R, string, string][]).map(([k, l, d]) =>
        <button key={k} className={`optcard ${r === k ? 'selected' : ''}`} aria-pressed={r === k} onClick={() => setR(k)}><h3 style={{ fontSize: 17 }}>{l}</h3><p>{d}</p></button>)}</div>
      {r === 'changes' && <div className="ans">{objections.map(([k, l]) => <button key={k} aria-pressed={obj === k} onClick={() => setObj(k)}>{l}</button>)}</div>}
      {r === 'waiting' && <input className="input" type="date" value={follow} onChange={e => setFollow(e.target.value)} aria-label="Follow-up date" />}
      {r && r !== 'waiting' && <textarea className="input textarea" rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder={r === 'conditional' ? 'Their condition (required)' : 'What exactly did they say? (optional)'} aria-label="Notes" />}
    </StepFrame>;
  }

  if (step === 'changes') {
    const solutionOk = stageState(s, p, 'solution') === 'done' && stageState(s, p, 'scope') === 'done';
    const kind = p.objection?.kind ?? 'other';
    const tip: Record<Objection, [string, string, string]> = {
      price: ['Offer a smaller first phase rather than a discount.', 'Adjust scope', journeyLink(p, 'scope', 'functionality')],
      value: ['Confirm the value figures together, then show them again.', 'Revisit business value', journeyLink(p, 'solution', 'value')],
      technical: ['Get a developer’s view and share the conditions.', 'Open feasibility', journeyLink(p, 'scope', 'review')],
      existing: ['Show what this adds to their current tool — or close it honestly.', 'Revisit the recommendation', journeyLink(p, 'solution', 'recommendation')],
      other: ['Update what they asked for, then share again.', 'Edit the package', journeyLink(p, 'solution', 'review')],
    };
    const [advice, label, to] = tip[kind];
    return <StepFrame {...F} title="They asked for changes" lede={`${p.objection?.note ? `“${p.objection.note}” — ` : ''}${advice}`} help={help}
      secondary={!solutionOk ? undefined : <Button variant="ghost" onClick={() => go(to)}>{label}</Button>}
      primary={solutionOk && p.revisions.some(x => p.objection && x.date > p.objection.date)
        ? <Button variant="primary" size="lg" icon={<Send size={16} />} onClick={() => { presentProposal(p.id); markStep(p.id, 'agreement', 'changes'); toast('Revised proposal marked as shared'); go(journeyLink(p, 'agreement', 'feedback')); }}>Share the revised proposal</Button>
        : <Button variant="primary" size="lg" onClick={() => go(solutionOk ? to : journeyLink(p, 'solution', 'review'))}>{solutionOk ? label : 'Reconfirm the revised package'}</Button>}>
      {p.revisions.length > 0 && <dl className="summary">{p.revisions.slice(-3).map(x => <div className="summary-row" key={x.id}><dt>{day(x.date)}</dt><dd>{x.reason} · {usd(x.price)}</dd><span /></div>)}</dl>}
    </StepFrame>;
  }

  if (step === 'prepare') {
    const latest = agreementCurrent(p);
    if (p.status !== 'approved' && !latest) return <StepFrame {...F} title="Waiting for a yes" lede="Prepare the agreement once the client approves the proposal." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'feedback'))}>Record their response</Button>} />;
    if (!latest) return <StepFrame {...F} title="Create the agreement" lede={`Built from the approved scope and price: ${usd(p.pricing.price)} + ${usd(e.clientMonthly)}/month. No retyping.`} help={help}
      primary={<Button variant="primary" size="lg" icon={<FileText size={16} />} onClick={() => { const res = prepareAgreement(p.id); if (!res.ok) return feedback(res); if (res.value === 'review') { toast('The scope needs a feasibility review first', 'info'); go(journeyLink(p, 'scope', 'review')); } else toast('Agreement created'); }}>Create the agreement</Button>} />;
    const dl = () => { const b = new Blob([latest.text], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${p.title} — agreement v${latest.version}.txt`; a.click(); toast('Agreement downloaded'); };
    return <StepFrame {...F} title={`Agreement v${latest.version} is ready`} lede="Read it through, download it, and send it the way you usually do. Agency Kit doesn’t email it." help={help} wide
      secondary={<Button variant="ghost" icon={<Download size={15} />} onClick={dl}>Download</Button>}
      primary={<Button variant="primary" size="lg" icon={<Send size={16} />} onClick={() => { setJourney(p.id, j => { j.agreementSent = new Date().toISOString(); }); markStep(p.id, 'agreement', 'prepare'); toast('Marked as sent'); go(journeyLink(p, 'agreement', 'approval')); }}>Mark as sent</Button>}>
      <pre className="agreement" style={{ borderRadius: 20, background: '#fff', boxShadow: 'var(--shadow)', border: 0 }}>{latest.text}</pre>
    </StepFrame>;
  }

  if (step === 'approval') {
    const latest = agreementCurrent(p);
    if (!latest) return <StepFrame {...F} title="No current agreement" lede="Something changed after the agreement was created. Create a new version." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'prepare'))}>Create a new version</Button>} />;
    if (latest.accepted) return <StepFrame {...F} title="Signed" lede={`${latest.accepted.by} accepted version ${latest.version} on ${day(latest.accepted.date)}.`} primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'done'))}>Continue</Button>} />;
    return <StepFrame {...F} title={`Waiting for ${c.name} to sign`} lede={`Sent ${p.journey?.agreementSent ? day(p.journey.agreementSent) : 'outside Agency Kit'}. When the signed copy comes back, record it here — that’s what makes it official.`} help={help}
      badge={<span className="prepared"><Clock size={12} />Waiting for client</span>}
      secondary={<Button variant="ghost" onClick={() => { recordResponse(p.id, 'changes', 'Asked for changes to the agreement', 'other'); go(journeyLink(p, 'agreement', 'changes')); }}>They asked for changes</Button>}
      primary={<Button variant="primary" size="lg" disabled={!sig.by.trim()} onClick={() => { const id = feedback(recordAcceptance(p.id, sig.by, sig.title, new Date(sig.date).toISOString(), sig.method)); if (id) { markStep(p.id, 'agreement', 'approval'); go(journeyLink(p, 'agreement', 'done')); } }}>Record signed agreement</Button>}>
      <div className="hero-card"><div className="grid-2">
        <label className="field"><span>Signed by</span><input className="input" list="signers" value={sig.by} onChange={e => setSig({ ...sig, by: e.target.value })} /></label>
        <label className="field"><span>Job title</span><input className="input" value={sig.title} onChange={e => setSig({ ...sig, title: e.target.value })} /></label>
        <label className="field"><span>Date signed</span><input className="input" type="date" value={sig.date} onChange={e => setSig({ ...sig, date: e.target.value })} /></label>
        <label className="field"><span>How</span><select className="input" value={sig.method} onChange={e => setSig({ ...sig, method: e.target.value })}>{['Signed PDF by email', 'E-signature', 'Email confirmation', 'Purchase order'].map(m => <option key={m}>{m}</option>)}</select></label>
      </div><datalist id="signers">{contacts.map(x => <option key={x.id} value={x.name} />)}</datalist>
        <span className="assume" style={{ justifySelf: 'start' }}><AlertTriangle size={12} />Only record this once you actually have their signature.</span></div>
    </StepFrame>;
  }

  if (step === 'done') return <Celebrate p={p} stage="agreement" title="Deal won! 🎉" body={<>{c.name} signed for <strong>{usd(p.pricing.price)}</strong>{e.clientMonthly ? <> plus {usd(e.clientMonthly)}/month</> : null}. Your project is ready to set up.</>} cta="Start the build" to={journeyLink(p, 'build', 'setup')} />;
  return null;
}
