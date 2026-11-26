import { useEffect, useState } from 'react';
import { ArrowRight, Check, CircleHelp, Download, MoreHorizontal, Pencil, Plus, Presentation as PresentIcon, Printer, Trash2, Undo2, X } from 'lucide-react';
import { getStore, useStore } from '../lib/store';
import { go, href } from '../lib/router';
import { editProposal, feasibilityLabel, prepareAgreement, recordAcceptance, recordResponse, recordReview, resolveApprovalCondition, reopenProposal, reviewCurrent, reviewRequired } from '../lib/actions';
import { accepted, awaitingReacceptance, proposalDelivery, proposalStatus } from '../lib/model';
import { clientValue, economics, pricingErrors, scopedHours, valueModels } from '../lib/economics';
import { activeFeatures, commercialFingerprint, technicalFingerprint } from '../lib/agreement';
import { day, pct, uid, usd } from '../lib/format';
import { deliveryLabel, templateById, templates } from '../lib/templates';
import { Badge, Button, Callout, Card, Choice, Disclosure, Input, Menu, Modal, PageHeader, Select, Stat, Tabs, Textarea, Toggle, feedback, toast } from '../ui';
import type { Feasibility, Objection, Proposal } from '../lib/types';
import { ActionBar } from './Workspace';
import { PresentationEditor } from './Present';
import { Walkthrough } from './Walkthrough';
import { AssistanceModal, RequestCard } from './Assistance';
import { NotFound } from './NotFound';

const objections: { value: Objection; label: string; description: string }[] = [
  { value: 'price', label: 'Too expensive', description: 'Budget or price concerns' },
  { value: 'value', label: 'Unsure about the value', description: 'Not convinced it will pay off' },
  { value: 'technical', label: 'Technical concerns', description: 'Doubts it will work with their systems' },
  { value: 'existing', label: 'Already have something', description: 'An existing tool may cover it' },
  { value: 'other', label: 'Something else', description: 'Scope, timing or other changes' },
];

export function ProposalDetail({ id, tab }: { id: string; tab: string }) {
  const s = useStore(); const p = s.proposals.find(x => x.id === id && x.orgId === s.session.orgId);
  const [modal, setModal] = useState<'' | 'response' | 'accept' | 'review' | 'consult' | 'implement' | 'phase' | 'edit'>('');
  if (!p) return <NotFound what="proposal" back="proposals" />;
  const c = s.clients.find(x => x.id === p.clientId)!;
  const t = templateById(p.templateId);
  const project = s.projects.find(j => j.proposalId === p.id);
  const e = economics(p.pricing);
  const needsReview = reviewRequired(p) && !reviewCurrent(p);
  const base = `proposals/${id}`;
  const st = proposalStatus[p.status];
  const selfReview = s.orgs.find(o => o.id === p.orgId)?.hasDevelopers ?? false;
  // After an objection, the guidance is the main action until the proposal has actually been revised.
  const revised = !p.objection || p.revisions.some(r => r.date > p.objection!.date);

  const present = () => {
    const errs = pricingErrors(p.pricing);
    if (errs.length) { toast(errs[0], 'error'); go(`${base}/pricing`); return; }
    if (p.review && !reviewCurrent(p) && p.review.fingerprint !== technicalFingerprint(p) && !confirm('Scope changed since the technical review. Present anyway? You’ll need to update the review before the agreement.')) { go(`${base}/technical`); return; }
    if (e.profit < 0 && !confirm(`At ${usd(p.pricing.price)} this project loses ${usd(-e.profit)}. Present anyway?`)) { go(`${base}/pricing`); return; }
    go(`${base}/presentation`);
  };
  const agreement = () => {
    const r = prepareAgreement(id);
    if (!r.ok) return;
    if (r.value === 'review') { toast('A technical review is needed first — the agreement will be prepared as soon as it’s recorded', 'info'); go(`${base}/technical`); setModal(selfReview ? 'review' : 'consult'); }
    else { toast('Agreement prepared'); go(`${base}/agreement`); }
  };
  const primary = {
    draft: <Button variant="primary" icon={<PresentIcon size={15} />} onClick={present}>Present to client</Button>,
    presented: <Button variant="primary" onClick={() => setModal('response')}>Record client response</Button>,
    revising: <Button variant={revised ? 'primary' : 'secondary'} icon={<PresentIcon size={15} />} onClick={present}>Present revised proposal</Button>,
    conditional: <Button variant="primary" onClick={() => { if (confirm('Confirm the client’s condition has been met.')) feedback(resolveApprovalCondition(p.id)); }}>Mark condition met</Button>,
    approved: p.pendingAction === 'agreement' && needsReview ? (s.requests.some(r => r.proposalId === id && r.kind === 'consultation' && r.status === 'requested' && r.scopeFingerprint === technicalFingerprint(p)) ? <Button variant="secondary" onClick={() => go(`${base}/technical`)}>Waiting for developer review</Button>
      : <Button variant="primary" onClick={() => { go(`${base}/technical`); setModal(selfReview ? 'review' : 'consult'); }}>{selfReview ? (p.review ? 'Update technical review' : 'Record technical review') : 'Ask a developer to review'}</Button>) : <Button variant="primary" onClick={agreement}>Prepare agreement</Button>,
    agreement: <Button variant="primary" onClick={() => setModal('accept')}>Record acceptance</Button>,
    won: project ? <Button variant="primary" onClick={() => go(`projects/${project.id}`)}>Open project <ArrowRight size={15} /></Button> : null,
    declined: <Button onClick={() => { reopenProposal(id); toast('Proposal reopened'); }} icon={<Undo2 size={15} />}>Reopen</Button>,
  }[p.status];

  return <>
    <PageHeader crumbs={[{ label: 'Clients', to: 'clients' }, { label: c.name, to: `clients/${c.id}` }, { label: 'Proposal' }]}
      title={p.title} meta={<><Badge tone={st.tone} dot>{st.label}</Badge><a href={href(`clients/${c.id}`)}>{c.name}</a>{t ? <a href={href(`templates/${t.id}`)}>{t.name}</a> : <span>Custom solution</span>}<span>{usd(p.pricing.price)}</span>{p.expandsProjectId && <Badge tone="violet">Expansion of a live solution</Badge>}</>}
      actions={<><Menu trigger={open => <button className="icon-btn" aria-label="More proposal actions" onClick={open}><MoreHorizontal size={16} /></button>} items={[
        { label: 'Preview client presentation', icon: <PresentIcon size={15} />, onSelect: () => go(`present/${id}`) },
        { label: 'Edit title and outcome', icon: <Pencil size={15} />, onSelect: () => setModal('edit') },
        ...(['presented', 'revising'].includes(p.status) ? [{ label: 'Record client response', icon: <Check size={15} />, onSelect: () => setModal('response') }] : []),
        ...(p.status !== 'declined' && p.status !== 'won' ? ['sep' as const, { label: 'Mark as declined', danger: true, icon: <X size={15} />, onSelect: () => setModal('response') }] : []),
      ]} /></>} />

    <StatusBanner p={p} needsReview={needsReview} selfReview={selfReview} onReview={() => { go(`${base}/technical`); setModal('review'); }} onPhase={() => setModal('phase')} onConsult={() => { go(`${base}/technical`); setModal('consult'); }} />

    <Tabs base={base} active={tab} tabs={[{ id: '', label: 'Overview' }, { id: 'pricing', label: 'Pricing', dot: e.profit < 0 || pricingErrors(p.pricing).length > 0 }, { id: 'technical', label: 'Technical', dot: needsReview && ['approved', 'agreement'].includes(p.status) || Boolean(p.review && !reviewCurrent(p)) }, { id: 'presentation', label: 'Presentation' }, { id: 'agreement', label: 'Agreement', count: p.agreements.length || undefined }]} />
    {tab === 'pricing' ? <PricingTab p={p} onPhase={() => setModal('phase')} onImplement={() => setModal('implement')} />
      : tab === 'technical' ? <TechnicalTab p={p} onReview={() => setModal('review')} onConsult={() => setModal('consult')} onImplement={() => setModal('implement')} />
      : tab === 'presentation' ? <PresentationEditor p={p} />
      : tab === 'agreement' ? <AgreementTab p={p} onAccept={() => setModal('accept')} onPrepare={agreement} />
      : <OverviewTab p={p} />}

    {tab !== 'presentation' && <ActionBar back={`clients/${c.id}`} saved={p.followup ? 'Follow-up '+p.followup : undefined}>{primary}</ActionBar>}
    <ResponseModal open={modal === 'response'} onClose={() => setModal('')} p={p} />
    <AcceptModal open={modal === 'accept'} onClose={() => setModal('')} p={p} />
    <ReviewModal open={modal === 'review'} onClose={() => setModal('')} p={p} onConsult={() => setModal('consult')} />
    <PhaseModal open={modal === 'phase'} onClose={() => setModal('')} p={p} />
    <EditModal open={modal === 'edit'} onClose={() => setModal('')} p={p} />
    <AssistanceModal open={modal === 'consult'} onClose={() => setModal('')} kind="consultation" clientId={c.id} proposalId={id} topic={`Feasibility: ${p.title}`}
      context={contextFor(p, c.name)} defaultQuestion={`Can we deliver this with ${p.integrations.map(i => i.name).join(', ') || 'the listed components'}? Anything we should scope differently?`} />
    <AssistanceModal open={modal === 'implement'} onClose={() => setModal('')} kind="implementation" clientId={c.id} proposalId={id} topic={`Build: ${p.title}`}
      context={contextFor(p, c.name)} defaultQuestion="We’d like a partner to build the integration and core features. We’ll handle the client, configuration review and testing." />
  </>;
}

const contextFor = (p: Proposal, client: string) => [`Client: ${client}`, `Solution: ${p.title}`, `Template: ${templateById(p.templateId)?.name ?? 'Custom'}`, `Scope: ${activeFeatures(p).map(f => f.name).join('; ')}`, `Integrations: ${p.integrations.map(i => `${i.name} (${i.readiness})`).join('; ') || 'none'}`, p.customNotes && `Requirement: ${p.customNotes}`].filter(Boolean).join('\n');

function StatusBanner({ p, needsReview, selfReview, onReview, onPhase, onConsult }: { p: Proposal; needsReview: boolean; selfReview: boolean; onReview: () => void; onPhase: () => void; onConsult: () => void }) {
  const s = useStore(); const project = s.projects.find(j => j.proposalId === p.id);
  const pending = s.requests.find(r => r.proposalId === p.id && r.kind === 'consultation' && r.status === 'requested' && r.scopeFingerprint === technicalFingerprint(p));
  const box = (el: JSX.Element) => <div style={{ marginBottom: 20 }}>{el}</div>;
  if (p.status === 'conditional') return box(<Callout title="Client approval condition" tone="warning">{p.approvalCondition?.text}</Callout>);
  if (p.status === 'declined') return box(<Callout tone="info" title={`Declined ${day(p.declined?.date)}`}>{p.declined?.reason ? p.declined.reason.replace(/[.\s]*$/, '.') : 'No reason recorded.'} The client record and its history are unchanged.</Callout>);
  if (p.pendingAction === 'agreement' && needsReview) return box(<Callout tone="warning" title="Agreement waiting on technical review" action={!pending && <div className="row"><Button size="sm" onClick={selfReview ? onReview : onConsult}>{selfReview ? 'Record review' : 'Ask a NitroStack developer'}</Button><Button size="sm" variant="ghost" onClick={selfReview ? onConsult : onReview}>{selfReview ? 'Ask a developer' : 'Review it myself'}</Button></div>}>
    {pending ? 'A developer consultation is in progress. The agreement will be prepared automatically when it’s answered.' : selfReview ? 'Record the review and the agreement will be prepared automatically — you won’t need to start again.' : 'No developers on your team? A NitroStack developer can confirm it’s feasible. The agreement is prepared automatically once they answer.'}</Callout>);
  if (awaitingReacceptance(p)) return box(<Callout tone="warning" title="Accepted terms changed">Price or scope changed after the client accepted. Prepare a new agreement version and record acceptance again. {project && 'Deployment is paused until then; setup and testing can continue.'}</Callout>);
  if (p.status === 'won' && project) return box(<Callout tone="success" title="Won — project created">Agreement v{p.agreements[p.agreements.length - 1].version} accepted by {p.agreements[p.agreements.length - 1].accepted?.by}.</Callout>);
  if (p.status === 'revising' && p.objection) return box(<ObjectionGuide p={p} onPhase={onPhase} onConsult={onConsult} revised={p.revisions.some(r => r.date > p.objection!.date)} />);
  return null;
}

function ObjectionGuide({ p, onPhase, onConsult, revised }: { p: Proposal; onPhase: () => void; onConsult: () => void; revised: boolean }) {
  const kind = p.objection!.kind; const base = `proposals/${p.id}`;
  const v = revised ? 'secondary' : 'primary';
  const guide: Record<Objection, { title: string; body: string; actions: JSX.Element }> = {
    price: { title: 'Client said: too expensive', body: 'Offer a smaller first phase or remove optional features rather than discounting the same scope. A partner may also build it for less than your team’s time.', actions: <>{!p.phase && <Button size="sm" variant={v} onClick={onPhase}>Propose a smaller phase 1</Button>}<Button size="sm" onClick={() => go(`${base}/pricing`)}>Review pricing</Button></> },
    value: { title: 'Client is unsure about the value', body: 'Confirm the value assumptions with them — volumes and time spent — and show the result in the presentation.', actions: <><Button size="sm" variant={v} onClick={() => go(`${base}/pricing`)}>Validate value assumptions</Button></> },
    technical: { title: 'Client has technical concerns', body: 'Get a developer’s view on feasibility and share the conditions with the client.', actions: <Button size="sm" variant={v} onClick={onConsult}>Ask a NitroStack developer</Button> },
    existing: { title: 'Client already has something', body: 'Show what this adds to their current tool. If it truly covers the need, close the proposal — the relationship stays intact.', actions: <><Button size="sm" variant={v} onClick={() => go(base)}>Adjust scope to complement it</Button><Button size="sm" variant="ghost" onClick={() => { recordResponse(p.id, 'declined', 'Existing tool already covers the need.'); toast('Closed as no fit. The client record is unchanged.'); }}>Close as no fit</Button></> },
    other: { title: 'Client asked for changes', body: 'Update the scope or pricing, then present the revised proposal.', actions: <Button size="sm" variant={v} onClick={() => go(base)}>Edit scope</Button> },
  };
  const g = guide[kind];
  return <div className="callout callout-warning"><CircleHelp size={16} className="callout-icon" /><div className="callout-body stack-sm"><div><strong>{g.title}</strong>{revised && <span className="muted">Revised — present it when ready. </span>}{p.objection!.note && <span className="muted">“{p.objection!.note}” · </span>}{g.body}</div><div className="row wrap">{g.actions}</div></div></div>;
}

/* ---------------- Overview ---------------- */
function OverviewTab({ p }: { p: Proposal }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const t = templateById(p.templateId); const e = economics(p.pricing);
  const [adding, setAdding] = useState(false); const [nf, setNf] = useState({ name: '', hours: '8' });
  const locked = p.status === 'won' && !awaitingReacceptance(p);
  const toggle = (fid: string) => {
    const r = editProposal(p.id, d => { d.disabled = d.disabled.includes(fid) ? d.disabled.filter(x => x !== fid) : [...d.disabled, fid]; }, 'Scope changed');
    if (r.ok) scopeToast(p.id, r.value.reacceptance ? 'Scope changed — the client must accept a new agreement' : r.value.reviewStale ? 'Scope changed — technical review needs updating' : 'Scope updated');
  };
  const addFeature = () => {
    const h = Number(nf.hours); if (!nf.name.trim() || !(h > 0)) return toast('Enter a feature name and hours.', 'error');
    const r = editProposal(p.id, d => { d.features.push({ id: uid('f'), name: nf.name.trim(), hours: h }); }, 'Scope changed');
    if (r.ok) { setAdding(false); setNf({ name: '', hours: '8' }); scopeToast(p.id, r.value.reviewStale ? 'Feature added — technical review needs updating' : 'Feature added'); }
  };
  const cv = clientValue(t?.valueModel ?? 'time', p.pricing.value);
  return <div className="detail">
    <div className="stack-lg">
      {p.review && p.review.fingerprint !== technicalFingerprint(p) && <Callout tone="warning" title="Technical review is out of date" action={<Button size="sm" onClick={() => go(`proposals/${p.id}/technical`)}>Update review</Button>}>Scope or integrations changed since it was reviewed.</Callout>}
      <section><span className="eyebrow">Outcome for {c.name}</span><p style={{ fontSize: 18, fontWeight: 500, letterSpacing: '-.01em', marginTop: 4 }}>{p.outcome}</p>{p.problem && <p className="muted" style={{ marginTop: 6 }}>Problem: {p.problem}</p>}</section>
      {t ? <section><h2 className="section-title">What {c.name} will see</h2><Walkthrough template={t} client={c.name} context={`${c.description} ${c.industry} ${p.customNotes}`} /></section>
        : <Callout title="Custom solution">There’s no template walkthrough for custom work. Describe the experience in the requirement and use the client presentation to walk through scope.</Callout>}
      <Card title="Scope" action={!locked && <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => setAdding(true)}>Add feature</Button>}>
        <div>{p.features.map(f => { const off = p.disabled.includes(f.id); return <div key={f.id} className={`feature-row ${off ? 'off' : ''}`}>
          <span className="fname"><input type="checkbox" checked={!off} disabled={locked} onChange={() => toggle(f.id)} aria-label={`Include ${f.name}`} style={{ accentColor: 'var(--text)' }} />{f.name}{f.optional && <span className="pill-opt">Optional</span>}</span>
          <span className="subtle">{f.hours} h</span></div>; })}</div>
        {adding && <div className="row wrap" style={{ marginTop: 12 }}><input className="input" style={{ flex: 2, minWidth: 180 }} placeholder="Feature name" value={nf.name} onChange={e => setNf({ ...nf, name: e.target.value })} aria-label="Feature name" autoFocus /><input className="input" style={{ width: 90 }} type="number" min={1} value={nf.hours} onChange={e => setNf({ ...nf, hours: e.target.value })} aria-label="Hours" /><Button size="sm" variant="primary" onClick={addFeature}>Add</Button><Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button></div>}
        {p.customNotes && <Disclosure summary="Client requirement"><p className="muted" style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{p.customNotes}</p></Disclosure>}
        {locked && <p className="subtle" style={{ fontSize: 12.5, marginTop: 10 }}>Scope is part of the accepted agreement. Changing it requires a new acceptance.</p>}
        {locked && <Button size="sm" style={{ marginTop: 8 }} onClick={() => { if (confirm('Changing accepted scope will require the client to accept a new agreement version. Continue?')) toggleLock(p.id); }}>Request a change</Button>}
      </Card>
    </div>
    <aside className="aside">
      <Card title="Investment" action={<a className="text-link" href={href(`proposals/${p.id}/pricing`)}>Pricing</a>}><div className="stack-sm">
        <Stat label="Client pays" value={usd(p.pricing.price)} sub={e.clientMonthly ? `+ ${usd(e.clientMonthly)}/month ongoing` : undefined} />
        <div className="row-between" style={{ fontSize: 13 }}><span className="muted">Your profit</span><strong style={{ color: e.profit < 0 ? 'var(--red)' : 'var(--green)' }}>{usd(e.profit)} · {pct(e.margin)}</strong></div>
        <p className="subtle" style={{ fontSize: 12 }}>Profit and costs are never shown to the client.</p>
      </div></Card>
      {cv && <Card title="Why they might pay"><p style={{ fontSize: 13.5 }}>{cv.sentence}, worth about <strong>{usd(cv.monthly)}/month</strong>.</p><p className="subtle" style={{ fontSize: 12.5, marginTop: 6 }}>{p.pricing.valueConfirmed ? 'Confirmed with the client.' : 'Estimate — not yet confirmed by the client.'}</p></Card>}
      {p.discovery && <Card title="Validation"><dl className="kv">{Object.entries({ demand: 'Problem confirmed', existing: 'Covered by current tools', access: 'Access available' }).map(([k, l]) => <div key={k}><dt style={{ gridColumn: 'span 1' }}>{l}</dt><dd>{p.discovery!.answers[k] ? { yes: 'Yes', no: 'No', unsure: 'Not sure' }[p.discovery!.answers[k]] : 'Not asked'}</dd></div>)}</dl></Card>}
      {p.revisions.length > 0 && <Card title="Revisions"><div className="stack-sm">{[...p.revisions].reverse().slice(0, 4).map(r => <div key={r.id} style={{ fontSize: 13 }}><div className="row-between"><span>{r.reason}</span><span className="subtle">{day(r.date)}</span></div><span className="subtle">{usd(r.price)} · {r.summary}</span></div>)}</div></Card>}
    </aside>
  </div>;
}
/** After a scope change, say what happened to the margin so the price can be revisited. */
function scopeToast(id: string, msg: string) {
  const p = getStore().proposals.find(x => x.id === id)!; const e = economics(p.pricing);
  if (e.margin !== null && e.margin < p.pricing.targetMargin) toast(`${msg}. Margin is now ${pct(e.margin)} — below your ${p.pricing.targetMargin}% target.`, 'info', { label: 'Review price', to: `proposals/${id}/pricing` });
  else toast(msg);
}
// After acceptance, scope edits go through an explicit change request: we re-enable the optional feature toggle path by marking the agreement superseded.
function toggleLock(id: string) {
  editProposal(id, d => { d.status = 'approved'; }, 'Change request opened');
  toast('Change request opened — edit scope or price, then prepare a new agreement', 'info');
}

/* ---------------- Pricing ---------------- */
function Num({ label, value, onCommit, prefix, suffix, hint, step = 1 }: { label: string; value: number; onCommit: (v: number) => void; prefix?: string; suffix?: string; hint?: string; step?: number }) {
  const [v, setV] = useState(String(value));
  useEffect(() => { setV(String(value)); }, [value]);
  const n = Number(v); const bad = v.trim() === '' || !Number.isFinite(n) || n < 0;
  const commit = () => { if (!bad && n !== value) onCommit(n); };
  return <Input label={label} type="number" inputMode="decimal" min={0} step={step} value={v} prefix={prefix} suffix={suffix} hint={hint} error={bad ? 'Enter a number of zero or more.' : undefined} onChange={e => setV(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} />;
}

function PricingTab({ p, onPhase, onImplement }: { p: Proposal; onPhase: () => void; onImplement?: () => void }) {
  const t = templateById(p.templateId); const e = economics(p.pricing); const errs = pricingErrors(p.pricing);
  const locked = p.status === 'won' && !awaitingReacceptance(p);
  const set = (fn: (d: Proposal) => void, reason = 'Pricing updated') => {
    if (!locked && ['approved', 'agreement'].includes(p.status) && /Price/.test(reason) && !confirm(`The client approved ${usd(p.pricing.price)}. Changing the price means confirming it with them again${p.status === 'agreement' ? ', and the prepared agreement will be regenerated' : ''}. Continue?`)) return;
    if (locked && !confirm('These terms were accepted. Changing them requires the client to accept a new agreement version. Continue?')) return;
    const r = editProposal(p.id, fn, reason);
    if (r.ok) toast(r.value.reacceptance ? 'Updated — the client must accept a new agreement' : 'Pricing updated');
  };
  const model = valueModels[t?.valueModel ?? 'time'];
  const cv = clientValue(t?.valueModel ?? 'time', p.pricing.value);
  const net = cv ? cv.monthly - e.clientMonthly : 0;
  const payback = cv && net > 0 ? p.pricing.price / net : null;
  return <div className="stack-lg">
    <div className="money-grid">
      <div><Stat label="Cost to deliver" value={usd(e.cost)} /><p className="formula">{p.pricing.hours} h × {usd(p.pricing.hourlyCost, 2)}{p.pricing.directCosts ? ` + ${usd(p.pricing.directCosts)} direct` : ''}</p></div>
      <div><Stat label="Client pays" value={usd(p.pricing.price)} /><p className="formula">Fixed implementation fee</p></div>
      <div><Stat label="Gross profit" value={usd(e.profit)} tone={e.profit < 0 ? 'bad' : 'good'} /><p className="formula">Price − cost</p></div>
      <div><Stat label="Gross margin" value={pct(e.margin)} tone={e.margin !== null && e.margin < 0 ? 'bad' : undefined} /><p className="formula">Target {p.pricing.targetMargin}%</p></div>
    </div>

    <figure className="price-comparison" aria-label="Delivery cost compared with proposal fee">
      {([['Delivery cost',e.cost],['Proposal fee',p.pricing.price]] as const).map(([label,value])=><div key={label}><span>{label}</span><div className="price-track"><i style={{width:100*value/Math.max(1,e.cost,p.pricing.price)+'%'}} /></div><strong>{usd(value)}</strong></div>)}
    </figure>

    {p.pricing.delegatedHours ? <Callout tone="info" title="Implementation partner quote applied">A partner delivers {p.pricing.delegatedHours} h of the build; their fee is in direct costs ({usd(p.pricing.directCosts)}). Your team’s hours dropped to {p.pricing.hours} h. The client’s price hasn’t changed — raise it if you want to keep your target margin{e.targetPrice ? ` (${usd(e.targetPrice)})` : ''}.</Callout> : null}
    {errs.length > 0 && <Callout tone="error" title="Check these inputs">{errs.map(x => <div key={x}>{x}</div>)}</Callout>}
    {!errs.length && e.profit < 0 && <Callout tone="error" title={`This price loses ${usd(-e.profit)}`}>
      Break-even is {usd(e.breakEven)}. Choose how to recover:
      <div className="row wrap" style={{ marginTop: 10 }}>
        {e.targetPrice && <Button size="sm" variant="primary" onClick={() => set(d => { d.pricing.price = e.targetPrice!; }, 'Price set to target margin')}>Price at {p.pricing.targetMargin}% margin · {usd(e.targetPrice)}</Button>}
        <Button size="sm" onClick={onPhase}>Phase the delivery</Button>
        <Button size="sm" onClick={() => go(`proposals/${p.id}`)}>Reduce scope</Button>
        <Button size="sm" variant="ghost" onClick={() => set(d => { d.pricing.price = e.breakEven; }, 'Price set to break-even')}>Break even · {usd(e.breakEven)}</Button>
      </div>
      <p style={{ marginTop: 8, fontSize: 12.5 }}>Reusing components from earlier projects? Lower the hours for those features under “Edit cost assumptions”.</p>
    </Callout>}
    {!errs.length && e.profit >= 0 && e.margin !== null && e.margin < p.pricing.targetMargin && e.targetPrice && <Callout tone="warning" title={`Below your ${p.pricing.targetMargin}% target margin`} action={<Button size="sm" onClick={() => set(d => { d.pricing.price = e.targetPrice!; }, 'Price set to target margin')}>Use {usd(e.targetPrice)}</Button>}>You’d earn {usd(e.profit)}. After {p.pricing.presalesHours} h of sales effort, {usd(e.contribution)}.</Callout>}

    <div className="grid-2" style={{ alignItems: 'start' }}>
      <Card title="Price">
        <div className="stack">
          <Num label="Implementation fee" value={p.pricing.price} prefix="$" step={50} onCommit={v => set(d => { d.pricing.price = v; }, 'Price changed')} hint={e.targetPrice ? `${p.pricing.targetMargin}% target margin → ${usd(e.targetPrice)}` : undefined} />
          <dl className="kv" style={{ fontSize: 13 }}>
            <div><dt>After unpaid sales time</dt><dd><strong>{usd(e.contribution)}</strong> <span className="subtle">({p.pricing.presalesHours} h preparing and selling = {usd(e.presales)})</span></dd></div>
            <div><dt>Each month</dt><dd>Client pays {usd(e.clientMonthly)} ({usd(p.pricing.maintenanceFee)} support + {usd(p.pricing.monthlyRunning)} hosting & AI, passed through). Your support time costs {usd(e.maintenanceCost)}, so you earn <strong>{usd(e.maintenanceProfit)}/month</strong>.</dd></div>
          </dl>
        </div>
      </Card>
      <Card title="Why the client might pay" action={<Badge tone={p.pricing.valueConfirmed ? 'green' : 'amber'}>{p.pricing.valueConfirmed ? 'Confirmed' : 'Estimate'}</Badge>}>
        <div className="stack">
          {cv ? <p style={{ fontSize: 14 }}>{cv.sentence} — about <strong>{usd(cv.monthly)}/month</strong> in {model.label.toLowerCase()}.{payback && <> Pays back in <strong>{payback < 1 ? 'under a month' : `${Math.ceil(payback)} months`}</strong> after ongoing fees.</>}{cv && net <= 0 && <> Ongoing fees exceed this estimate — revisit the scope or the assumptions.</>}</p> : <p className="muted">Fill in the figures below to estimate client value.</p>}
          <Disclosure summary="Value assumptions" defaultOpen={p.objection?.kind === 'value'}>
            <div className="assump">{model.fields.map(f => <Num key={f.key} label={f.label} value={p.pricing.value[f.key] ?? 0} prefix={f.money ? '$' : undefined} suffix={f.unit} onCommit={v => set(d => { d.pricing.value[f.key] = v; d.pricing.valueConfirmed = false; }, 'Value assumptions updated')} />)}</div>
            <Toggle checked={p.pricing.valueConfirmed} onChange={v => set(d => { d.pricing.valueConfirmed = v; }, 'Value assumptions updated')} label="Confirmed with the client" description="Only mark this when the client has agreed the figures." />
          </Disclosure>
        </div>
      </Card>
    </div>

    <Disclosure summary="Edit cost assumptions">
      <div className="stack">
        <div className="assump">
          <Num label="Loaded hourly cost" value={p.pricing.hourlyCost} prefix="$" step={0.5} onCommit={v => set(d => { d.pricing.hourlyCost = v; })} hint="What an hour of your team costs you: pay, overheads, tools" />
          <Num label="Other direct costs" value={p.pricing.directCosts} prefix="$" onCommit={v => set(d => { d.pricing.directCosts = v; })} hint="Licences, partner fees" />
          <Num label="Unpaid sales hours" value={p.pricing.presalesHours} suffix="h" onCommit={v => set(d => { d.pricing.presalesHours = v; })} />
          <Input label="Assumed win rate (%)" optional type="number" min={0} max={100} key={p.pricing.winRate} defaultValue={p.pricing.winRate} onBlur={e=>{const raw=e.target.value;const value=raw===''?undefined:Number(raw);if(value!==undefined&&(!Number.isFinite(value)||value<0||value>100)){toast('Enter a win rate from 0 to 100.','error');e.target.value=String(p.pricing.winRate??'');return;}if(value!==p.pricing.winRate)set(d=>{d.pricing.winRate=value;});}}/>
          {e.expectedContribution!==null&&<p>Expected contribution per opportunity <strong>{usd(e.expectedContribution)}</strong>. Uses the assumed win rate and unpaid sales time.</p>}
          <Num label="Target margin" value={p.pricing.targetMargin} suffix="%" onCommit={v => { if (v >= 100) return toast('Target margin must be below 100%.', 'error'); set(d => { d.pricing.targetMargin = v; }); }} hint={p.pricing.targetMargin === 0 ? '0% prices at cost — no profit' : undefined} />
          <Num label="Hosting & AI usage" value={p.pricing.monthlyRunning} prefix="$" suffix="/mo" onCommit={v => set(d => { d.pricing.monthlyRunning = v; })} hint="Estimate — confirm current NitroCloud pricing" />
          <Num label="Support & maintenance fee" value={p.pricing.maintenanceFee} prefix="$" suffix="/mo" onCommit={v => set(d => { d.pricing.maintenanceFee = v; })} />
          <Num label="Support hours per month" value={p.pricing.maintenanceHours} suffix="h" onCommit={v => set(d => { d.pricing.maintenanceHours = v; })} />
        </div>
        <div><h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Effort by feature</h4>
          <div className="assump">{activeFeatures(p).map(f => <Num key={f.id} label={f.name} value={f.hours} suffix="h" onCommit={v => set(d => { d.features.find(x => x.id === f.id)!.hours = v; }, 'Effort updated')} />)}</div>
          {p.pricing.delegatedHours ? <div className="feature-row"><span>Delivered by implementation partner</span><span className="subtle">−{p.pricing.delegatedHours} h</span></div> : null}
          <div className="feature-row"><strong>Your team’s hours</strong><strong>{p.pricing.hours} h</strong></div>
        </div>
      </div>
    </Disclosure>
    {!p.pricing.delegatedHours && onImplement && <p className="muted" style={{ fontSize: 13 }}>No one to build it? <button className="text-link" onClick={onImplement}>Request implementation help</button> — a partner quote flows straight into these numbers.</p>}
    <p className="subtle" style={{ fontSize: 12.5 }}>Cost = hours × loaded hourly cost + direct costs. Gross profit = price − cost. Margin = profit ÷ price. Figures are your own estimates, not market prices.</p>
  </div>;
}

/* ---------------- Technical ---------------- */
function TechnicalTab({ p, onReview, onConsult, onImplement }: { p: Proposal; onReview: () => void; onConsult: () => void; onImplement: () => void }) {
  const s = useStore(); const t = templateById(p.templateId);
  const requests = s.requests.filter(r => r.proposalId === p.id);
  const [newInt, setNewInt] = useState('');
  const current = reviewCurrent(p); const stale = p.review && p.review.fingerprint !== technicalFingerprint(p);
  const custom = p.integrations.filter(i => i.readiness === 'custom');
  const missing = [...custom.map(i => `${i.name} connector (not a documented API)`), ...p.features.filter(f => !p.disabled.includes(f.id) && !t?.features.some(tf => tf.name === f.name)).map(f => `${f.name} (not in the template)`)];
  const related = t ? templates.filter(x => x.id !== t.id && x.integrations.some(i => t.integrations.some(j => j.id === i.id))).slice(0, 3) : [];
  const addIntegration = () => {
    const query = newInt.trim().toLowerCase();
    if (!query) return;
    const known = templates.flatMap(x => x.integrations).find(i => i.id === query || i.name.toLowerCase() === query);
    if (p.integrations.some(i => i.name.toLowerCase() === query || i.id === known?.id)) return toast('This integration is already in the proposal.', 'info');
    const r = editProposal(p.id, d => { d.integrations.push(known ? { ...known } : { id: uid('int'), name: newInt.trim(), readiness: 'custom', authorization: 'Client provides API access — connector to be built' }); }, 'Integration added');
    if (r.ok) { toast(known ? `${known.name} added` : `${newInt.trim()} isn’t a documented integration — marked as custom work`, known ? 'success' : 'info'); setNewInt(''); }
  };
  return <div className="detail">
    <div className="stack-lg">
      <Card title="Technical review" action={p.review && <Badge tone={!current ? 'amber' : p.review.outcome === 'feasible' ? 'green' : p.review.outcome === 'conditions' ? 'blue' : 'red'}>{stale ? 'Outdated' : feasibilityLabel[p.review.outcome]}</Badge>}>
        <div className="stack">
          {!reviewRequired(p) && !p.review ? <p className="muted">Standard one-click template with documented integrations — no technical review needed.</p>
            : !p.review ? <p className="muted">Not reviewed yet. A review is needed before the agreement — do it yourself or ask a NitroStack developer.</p>
            : <div><p style={{ fontSize: 13.5 }}>{p.review.notes || 'No notes.'}</p>{p.review.conditions && <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>Conditions: {p.review.conditions}</p>}<p className="subtle" style={{ fontSize: 12.5, marginTop: 4 }}>{p.review.reviewer} · {day(p.review.date)}</p>
              {stale && <Callout tone="warning" title="Scope or integrations changed since this review">Price changes never require a new review — only components do.</Callout>}
              {current && p.review.outcome === 'conditions' && <p className="subtle" style={{ fontSize: 12.5 }}>Conditions are carried into project setup.</p>}
              {p.review.outcome === 'not-feasible' && !stale && <Callout tone="error" title="Not feasible as scoped">Remove the blocking feature or integration, switch to another template, or close the proposal — the client record stays.</Callout>}
            </div>}
          {(reviewRequired(p) || p.review) && <div className="row wrap"><Button variant={p.pendingAction === 'agreement' ? 'primary' : 'secondary'} onClick={onReview}>{p.review ? 'Update review' : 'Record review'}</Button><Button variant="ghost" onClick={onConsult}>Ask a NitroStack developer</Button></div>}
        </div>
      </Card>
      {requests.length > 0 && <section className="stack-sm"><h2 className="section-title">Assistance</h2>{requests.map(r => <RequestCard key={r.id} r={r} />)}</section>}
      <Card title="Architecture"><ol className="flow" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{(t?.architecture ?? ['Client-specific interface', 'NitroStack MCP server (custom tools)', 'Client systems via API', 'NitroCloud hosting']).map((a, i) => <li key={a} className="flow-step"><span className="n">{i + 1}</span>{a}</li>)}</ol></Card>
      <Card title="Integrations" action={<span className="subtle" style={{ fontSize: 12.5 }}>Client authorizes access during project setup</span>}>
        <div className="stack-sm">{p.integrations.map(i => <div key={i.id} className="row-between"><div><strong style={{ fontWeight: 500, fontSize: 13.5 }}>{i.name}</strong><p className="subtle" style={{ fontSize: 12.5 }}>{i.authorization}</p></div>
          <span className="row"><Badge tone={i.readiness === 'documented' ? 'green' : 'amber'}>{i.readiness === 'documented' ? 'Documented API' : 'Custom connector'}</Badge><button className="icon-btn" aria-label={`Remove ${i.name}`} onClick={() => editProposal(p.id, d => { d.integrations = d.integrations.filter(x => x.id !== i.id); }, 'Integration removed')}><Trash2 size={14} /></button></span></div>)}
          {!p.integrations.length && <p className="muted">No integrations.</p>}
          <div className="row" style={{ marginTop: 6 }}><input className="input" placeholder="Add a system, e.g. NetSuite, Zendesk" value={newInt} onChange={e => setNewInt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addIntegration(); }} aria-label="Add integration" /><Button onClick={addIntegration}>Add</Button></div>
        </div>
      </Card>
    </div>
    <aside className="aside">
      <Card title="Delivery approach">{t ? <div className="stack-sm"><a className="text-link" href={href(`templates/${t.id}`)}>{t.name}</a><Badge>{deliveryLabel[proposalDelivery(p)]}</Badge>{related.length > 0 && <p className="subtle" style={{ fontSize: 12.5 }}>Shares components with {related.map(r => r.name).join(', ')}.</p>}</div> : <p className="muted">Custom — no template match.</p>}</Card>
      <Card title="Missing components" action={missing.length > 0 && current ? <Badge tone="blue">Accepted in review</Badge> : undefined}>{missing.length ? <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }} className="muted">{missing.map(m => <li key={m}>{m}</li>)}</ul> : <p className="muted" style={{ fontSize: 13 }}>Everything in scope is covered by the template.</p>}</Card>
      <Card title="Need delivery help?"><p className="muted" style={{ fontSize: 13 }}>A NitroStack partner can build part or all of this for a quoted fee. The quote flows into your pricing.</p><Button size="sm" style={{ marginTop: 10 }} onClick={onImplement}>Request implementation help</Button></Card>
    </aside>
  </div>;
}

/* ---------------- Agreement ---------------- */
function AgreementTab({ p, onAccept, onPrepare }: { p: Proposal; onAccept: () => void; onPrepare: () => void }) {
  const latest = p.agreements[p.agreements.length - 1];
  const outdated = latest && latest.fingerprint !== commercialFingerprint(p);
  if (!latest) return <Card><div className="empty"><h3>No agreement yet</h3><p>Once the client approves, the agreement is generated from the final scope and price — no retyping.</p>{p.status === 'approved' && <div className="empty-action"><Button variant="primary" onClick={onPrepare}>Prepare agreement</Button></div>}</div></Card>;
  const download = () => { const blob = new Blob([latest.text], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${p.title} — agreement v${latest.version}.txt`; a.click(); toast('Agreement downloaded'); };
  return <div className="detail">
    <div className="stack">
      {outdated && <Callout tone="warning" title={`Version ${latest.version} no longer matches the proposal`} action={p.status === 'approved' && <Button size="sm" variant="primary" onClick={onPrepare}>Prepare v{latest.version + 1}</Button>}>Price or scope changed{latest.accepted ? ' after acceptance' : ''}. The client needs to accept an updated version.</Callout>}
      <div className="row-between"><h2 className="section-title" style={{ margin: 0 }}>Version {latest.version}</h2><div className="row"><Button size="sm" variant="ghost" icon={<Download size={14} />} onClick={download}>Download</Button><Button size="sm" variant="ghost" icon={<Printer size={14} />} onClick={() => { const w = open('', '_blank'); if (w) { w.document.write(`<pre style="font:13px/1.6 ui-monospace,monospace;white-space:pre-wrap;padding:32px">${latest.text.replace(/</g, '&lt;')}</pre>`); w.print(); } }}>Print</Button></div></div>
      <pre className="agreement">{latest.text}</pre>
    </div>
    <aside className="aside">
      <Card title="Acceptance">{latest.accepted ? <dl className="kv"><div><dt>Accepted by</dt><dd>{latest.accepted.by}{latest.accepted.title && `, ${latest.accepted.title}`}</dd></div><div><dt>Date</dt><dd>{day(latest.accepted.date)}</dd></div><div><dt>Method</dt><dd>{latest.accepted.method}</dd></div></dl>
        : <div className="stack-sm">{(() => { const e = economics(p.pricing); return e.margin !== null && e.margin < p.pricing.targetMargin ? <Callout tone="warning" title="Check before sending">Margin is {pct(e.margin)}, below your {p.pricing.targetMargin}% target. Only you see this.</Callout> : null; })()}<p className="muted" style={{ fontSize: 13 }}>Download or print it and send it the way you normally do — Agency Kit doesn’t email it. When the client accepts, record it here.</p>{!outdated && <Button variant="primary" onClick={onAccept}>Record acceptance</Button>}</div>}</Card>
      {p.agreements.length > 1 && <Card title="History"><div className="stack-sm">{[...p.agreements].reverse().map(a => <div key={a.version} className="row-between" style={{ fontSize: 13 }}><span>Version {a.version}</span><span className="subtle">{a.accepted ? `Accepted ${day(a.accepted.date)}` : a.superseded ? 'Superseded' : day(a.created)}</span></div>)}</div></Card>}
    </aside>
  </div>;
}

/* ---------------- Modals ---------------- */
function ResponseModal({ open, onClose, p }: { open: boolean; onClose: () => void; p: Proposal }) {
  const [outcome, setOutcome] = useState<'approved' | 'conditional' | 'waiting' | 'changes' | 'declined' | ''>(''); const [obj, setObj] = useState<Objection | ''>(''); const [note, setNote] = useState('');
  const s = useStore();
  const lastTalk = s.activities.filter(a => a.clientId === p.clientId && a.kind !== 'system' && a.body.trim() && (!p.presentedAt || a.date >= p.presentedAt)).sort((a, b) => b.date.localeCompare(a.date))[0];
  const [followup, setFollowup] = useState(p.followup ?? '');
  const [prev, setPrev] = useState(open); if (prev !== open) { setPrev(open); if (open) { setOutcome(''); setObj(''); setNote(lastTalk?.body ?? ''); setFollowup(p.followup ?? ''); } }
  const save = () => {
    if (!outcome) return toast('Choose what the client said.', 'error');
    if (outcome === 'changes' && !obj) return toast('Choose the main concern.', 'error');
    if (feedback(recordResponse(p.id, outcome, note, obj || undefined, followup))) onClose();
  };
  return <Modal open={open} onClose={onClose} title="How did the client respond?" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={!outcome}>Save response</Button></>}>
    <Choice name="Response" value={outcome} onChange={setOutcome} options={[{ value: 'approved', label: 'Approved', description: 'Ready for an agreement' }, { value: 'conditional', label: 'Approved with conditions', description: 'Track what needs to happen before the agreement' }, { value: 'waiting', label: 'Awaiting response', description: 'Save a follow-up without recording a decision' }, { value: 'changes', label: 'Wants changes', description: 'Has a concern or asked for something different' }, { value: 'declined', label: 'Declined', description: 'Not going ahead — the client record is kept' }]} />
    {outcome === 'changes' && <Select label="Main concern" value={obj} onChange={e => setObj(e.target.value as Objection)} options={[{ value: '', label: 'Choose…' }, ...objections.map(o => ({ value: o.value, label: o.label }))]} />}
    {outcome && <Textarea label={outcome === 'declined' ? 'Reason' : outcome === 'conditional' ? 'Client condition' : 'Notes'} optional value={note} onChange={e => setNote(e.target.value)} rows={3} placeholder={outcome === 'changes' ? 'What exactly did they say?' : ''} hint={lastTalk && note === lastTalk.body ? `From your ${lastTalk.kind} “${lastTalk.title}” — edit if needed.` : undefined} />}
    {outcome && outcome !== 'declined' && <Input label="Follow-up date" optional type="date" value={followup} onChange={e=>setFollowup(e.target.value)} />}
  </Modal>;
}

function AcceptModal({ open, onClose, p }: { open: boolean; onClose: () => void; p: Proposal }) {
  const s = useStore(); const contacts = s.contacts.filter(c => c.clientId === p.clientId);
  const first = contacts.find(c => c.primary) ?? contacts[0];
  const [f, setF] = useState({ by: first?.name ?? '', title: first?.title ?? '', date: new Date().toISOString().slice(0, 10), method: 'Signed PDF by email' });
  const latest = p.agreements[p.agreements.length - 1];
  const save = () => { const id = feedback(recordAcceptance(p.id, f.by, f.title, new Date(f.date).toISOString(), f.method)); if (id) { onClose(); go(`projects/${id}`); } };
  return <Modal open={open} onClose={onClose} title={`Record acceptance of version ${latest?.version ?? 1}`} description="Acceptance happens outside Agency Kit — record who accepted and how. A project is created automatically."
    footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Record acceptance</Button></>}>
    <div className="grid-2"><Input label="Accepted by" value={f.by} onChange={e => setF({ ...f, by: e.target.value })} list="contact-names" /><Input label="Job title" optional value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></div>
    <datalist id="contact-names">{contacts.map(c => <option key={c.id} value={c.name} />)}</datalist>
    <div className="grid-2"><Input label="Date" type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /><Select label="How" value={f.method} onChange={e => setF({ ...f, method: e.target.value })} options={['Signed PDF by email', 'E-signature', 'Email confirmation', 'Purchase order']} /></div>
    <p className="subtle" style={{ fontSize: 12.5 }}>Price {usd(p.pricing.price)} · {activeFeatures(p).length} features. Any later change to these terms needs a new acceptance.</p>
  </Modal>;
}

function ReviewModal({ open, onClose, p, onConsult }: { open: boolean; onClose: () => void; p: Proposal; onConsult: () => void }) {
  const [outcome, setOutcome] = useState<Feasibility | ''>(''); const [notes, setNotes] = useState(''); const [conditions, setConditions] = useState('');
  const [checks, setChecks] = useState<string[]>([]);
  const [prev, setPrev] = useState(open); if (prev !== open) { setPrev(open); if (open) { setOutcome(''); setNotes(''); setConditions(''); setChecks([]); } }
  const items = [...p.integrations.map(i => `${i.name}: ${i.readiness === 'documented' ? 'documented API covers what we need' : 'we can build and test a connector'}`), 'The client can grant the access listed', 'Scope fits the estimated hours'];
  const save = () => {
    if (!outcome) return toast('Choose a review outcome.', 'error');
    if (outcome === 'conditions' && !conditions.trim()) return toast('List the conditions.', 'error');
    if (outcome === 'feasible' && checks.length < items.length) return toast('Tick every check to mark it feasible — otherwise choose “Feasible with conditions”.', 'error');
    const r = recordReview(p.id, outcome, notes, conditions); if (!r.ok) return;
    onClose();
    if (r.value === 'resumed') { toast('Review saved — agreement prepared'); go(`proposals/${p.id}/agreement`); }
    else if (outcome === 'assessment') { toast('Saved. Ask a developer to complete the assessment — your agreement stays pending.', 'info'); onConsult(); }
    else toast('Review saved');
  };
  return <Modal open={open} onClose={onClose} wide title="Technical review" description={p.pendingAction === 'agreement' ? 'The agreement will be prepared automatically if the outcome is feasible.' : 'Record whether this can be delivered as scoped.'}
    footer={<><Button variant="ghost" className="grow" onClick={() => { onClose(); onConsult(); }}>Ask a NitroStack developer instead</Button><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={!outcome}>{p.pendingAction === 'agreement' && (outcome === 'feasible' || outcome === 'conditions') ? 'Save and prepare agreement' : 'Save review'}</Button></>}>
    <div className="stack-sm"><span className="eyebrow">Check</span>{items.map(i => <label key={i} className="check"><input type="checkbox" checked={checks.includes(i)} onChange={e => setChecks(e.target.checked ? [...checks, i] : checks.filter(x => x !== i))} />{i}</label>)}</div>
    <Choice name="Outcome" columns={2} value={outcome} onChange={setOutcome} options={[
      { value: 'feasible', label: 'Feasible', description: 'Can be delivered as scoped' }, { value: 'conditions', label: 'Feasible with conditions', description: 'Deliverable if specific conditions are met' },
      { value: 'assessment', label: 'Needs further assessment', description: 'Get a developer’s view first' }, { value: 'not-feasible', label: 'Not feasible', description: 'Can’t be delivered as scoped' }]} />
    {outcome === 'conditions' && <Textarea label="Conditions" value={conditions} onChange={e => setConditions(e.target.value)} rows={2} placeholder="e.g. Client provides API docs and a test account before build" />}
    <Textarea label="Notes" optional value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
  </Modal>;
}

function PhaseModal({ open, onClose, p }: { open: boolean; onClose: () => void; p: Proposal }) {
  const optional = p.features.filter(f => f.optional && !p.disabled.includes(f.id));
  const keep = activeFeatures(p).filter(f => !f.optional);
  const [cut, setCut] = useState<string[]>([]);
  const [prev, setPrev] = useState(open); if (prev !== open) { setPrev(open); if (open) setCut(optional.length ? optional.map(f => f.id) : []); }
  const hours = activeFeatures(p).filter(f => !cut.includes(f.id)).reduce((s, f) => s + f.hours, 0) - (p.pricing.delegatedHours ?? 0);
  const after = economics({ ...p.pricing, hours: Math.max(0, hours) });
  const price = cut.length && after.targetPrice ? Math.ceil(after.targetPrice / 50) * 50 : p.pricing.price;
  const now = economics(p.pricing); const next = economics({ ...p.pricing, hours: Math.max(0, hours), price });
  const apply = () => {
    if (!cut.length) return toast('Choose at least one feature to move to a later phase.', 'error');
    const r = editProposal(p.id, d => { d.disabled = [...new Set([...d.disabled, ...cut])]; d.pricing.price = price; d.phase = 1; if (!/Phase 1/.test(d.title)) d.title = `${d.title} — Phase 1`; }, 'Phase 1 proposed');
    if (r.ok) { toast('Phase 1 ready — present the revised proposal'); onClose(); }
  };
  return <Modal open={open} onClose={onClose} wide title="Propose a smaller first phase" description="Move features to a later phase. Price is recalculated at your target margin."
    footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={apply} disabled={!cut.length}>Apply phase 1</Button></>}>
    <div><span className="eyebrow">Move to a later phase</span>{activeFeatures(p).map(f => <label key={f.id} className="check"><input type="checkbox" checked={cut.includes(f.id)} onChange={e => setCut(e.target.checked ? [...cut, f.id] : cut.filter(x => x !== f.id))} />{f.name} <span className="subtle">· {f.hours} h</span></label>)}</div>
    {!optional.length && keep.length > 0 && <p className="subtle" style={{ fontSize: 12.5 }}>No optional features left — moving core features changes what the client gets; check the walkthrough still holds.</p>}
    <div className="grid-2"><div className="card"><div className="card-body"><span className="eyebrow">Now</span><Stat label="Client pays" value={usd(p.pricing.price)} sub={`${usd(now.profit)} profit · ${pct(now.margin)}`} /></div></div>
      <div className="card"><div className="card-body"><span className="eyebrow">Phase 1</span><Stat label="Client pays" value={usd(price)} sub={`${usd(next.profit)} profit · ${pct(next.margin)}`} /></div></div></div>
  </Modal>;
}

function EditModal({ open, onClose, p }: { open: boolean; onClose: () => void; p: Proposal }) {
  const [f, setF] = useState({ title: p.title, outcome: p.outcome, problem: p.problem });
  const [prev, setPrev] = useState(open); if (prev !== open) { setPrev(open); if (open) setF({ title: p.title, outcome: p.outcome, problem: p.problem }); }
  const save = () => { if (!f.title.trim()) return toast('Title is required.', 'error'); editProposal(p.id, d => { d.title = f.title.trim(); d.outcome = f.outcome; d.problem = f.problem; }, 'Wording updated'); toast('Proposal updated'); onClose(); };
  return <Modal open={open} onClose={onClose} title="Edit proposal" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}>
    <Input label="Title" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
    <Textarea label="Outcome for the client" value={f.outcome} onChange={e => setF({ ...f, outcome: e.target.value })} rows={2} />
    <Textarea label="Problem" optional value={f.problem} onChange={e => setF({ ...f, problem: e.target.value })} rows={2} />
  </Modal>;
}

export { scopedHours };
