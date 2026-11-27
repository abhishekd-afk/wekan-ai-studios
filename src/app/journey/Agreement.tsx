import { useRef, useState } from 'react';
import { Clock, Download, ExternalLink, FileText, Printer, Send, Upload } from 'lucide-react';
import { update, useStore } from '../../lib/store';
import { go, href } from '../../lib/router';
import { journeyLink, markStep, presentationMissing, setJourney, stageState } from '../../lib/journey';
import { editProposal, prepareAgreement, presentProposal, recordAcceptance, recordResponse, reopenProposal, resolveApprovalCondition } from '../../lib/actions';
import { activeFeatures } from '../../lib/agreement';
import { agreementCurrent } from '../../lib/model';
import { day, uid, usd } from '../../lib/format';
import { economics } from '../../lib/economics';
import { Button, FillDemo, feedback, toast } from '../../ui';
import type { Objection, Proposal } from '../../lib/types';
import { Celebrate, HelpSheet, StepFrame } from './Frame';

type R = 'approved' | 'conditional' | 'changes' | 'declined';
const objections: [Objection, string][] = [['price', 'Price is too high'], ['value', 'Not sure about the value'], ['technical', 'Technical concerns'], ['other', 'Wants more or different functionality'], ['existing', 'Already has something']];
const Wait = ({ who, what, since, next }: { who: string; what: string; since?: string; next: string }) =>
  <div className="hero-card" style={{ gap: 6 }}><div className="row wrap"><span className={`who-tag who-${who}`}>{who}</span><strong>{what}</strong>{since && <span className="muted" style={{ fontSize: 13 }}><Clock size={12} /> since {day(since)}</span>}</div><span className="muted" style={{ fontSize: 13.5 }}>Next: {next}</span></div>;
/** Direct record update (presentation versions, agreement text) with no commercial side effects. */
const patchP = (pid: string, fn: (p: Proposal) => void) => update(s => fn(s.proposals.find(x => x.id === pid)!));

export function AgreementStep({ p, step }: { p: Proposal; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId)!;
  const contacts = s.contacts.filter(x => x.clientId === c.id); const who = contacts.find(x => x.primary) ?? contacts[0];
  const F = { p, stage: 'agreement' as const, step }; const e = economics(p.pricing); const j = p.journey ?? { steps: {}, confirmed: {} };
  const help = { prompt: 'How should I handle this?', kinds: ['consultation' as const] };
  const [r, setR] = useState<R | ''>(''); const [note, setNote] = useState(''); const [obj, setObj] = useState<Objection>('price');
  const [meet, setMeet] = useState({ date: new Date().toISOString().slice(0, 10), with: who?.name ?? '' }); const [fu, setFu] = useState({ note: '', due: '' });
  const [sig, setSig] = useState({ by: '', title: '', date: '', method: 'Signed PDF by email' });
  const [cond, setCond] = useState<{ text: string; owner: 'Client' | 'Agency' | 'NitroStack' }>({ text: '', owner: 'Client' }); const [consult, setConsult] = useState(false);
  const tplInput = useRef<HTMLInputElement>(null);
  const ready = stageState(s, p, 'proposal') === 'done';
  const snapshot = () => setJourney(p.id, (jj, x) => { (jj.presented ??= []).push({ date: new Date(meet.date).toISOString(), with: meet.with, version: (x.presentationVersions?.length ?? 0) }); });
  const version = () => patchP(p.id, x => { (x.presentationVersions ??= []).push({ date: new Date().toISOString(), settings: { headline: x.outcome, intro: x.problem, accent: x.journey?.brand?.accent ?? '#2563eb', sections: (x.journey?.slides ?? []).filter(y => !y.hidden).map(y => y.kind) }, fee: x.pricing.price, monthly: economics(x.pricing).clientMonthly, scope: activeFeatures(x).map(f => f.name) }); });

  if (step === 'present') {
    if (!ready) return <StepFrame {...F} back={null} title="Finish the proposal first" lede="Present only a reviewed, finalized proposal — so the client sees one consistent offer." help={help}
      primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'proposal', presentationMissing(p).length ? 'overview' : 'presentation'))}>{presentationMissing(p).length ? 'Continue proposal preparation' : 'Finalize the presentation'}</Button>}>
      {presentationMissing(p).map(m => <span key={m} className="assume" style={{ justifySelf: 'start' }}>{m} not reviewed</span>)}</StepFrame>;
    const shown = p.status !== 'draft' && p.status !== 'revising';
    const summary = () => { const text = [`${p.title}`, `Prepared for ${c.name} by ${org.name}`, '', 'Outcome', p.outcome, '', 'Included', ...activeFeatures(p).map(f => `• ${f.name}`), '', 'Investment', `• ${usd(p.pricing.price)} one-time implementation`, ...(e.clientMonthly ? [`• ${usd(e.clientMonthly)}/month support, hosting and AI usage`] : [])].join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = `${c.name} — commercial summary.txt`; a.click(); toast('Commercial summary downloaded'); };
    return <StepFrame {...F} back={null} title={shown ? `Presented to ${c.name}` : `Ready to present to ${c.name}`} lede={shown ? `Presented ${day(p.presentedAt)}${j.presented?.at(-1)?.with ? ` to ${j.presented.at(-1)!.with}` : ''}. The next move is theirs.` : 'Everything you need for the meeting. Mark it as presented once the meeting has happened.'} help={help}
      badge={!shown ? <FillDemo onFill={() => setMeet({ date: new Date().toISOString().slice(0, 10), with: contacts.slice(0, 2).map(x => x.name).join(', ') })} /> : undefined}
      primary={shown ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'response'))}>Go to the client’s decision</Button>
        : <Button variant="primary" size="lg" icon={<Send size={16} />} onClick={() => { version(); snapshot(); presentProposal(p.id); markStep(p.id, 'agreement', 'present'); toast(`Recorded: presented to ${c.name}`); go(journeyLink(p, 'agreement', 'response')); }}>Mark as presented</Button>}>
      <div className="item-list">
        {[['Pitch deck', 'Client view — print or save as PDF', `present/${p.id}`], ['Interactive demo', 'Simulated with sample data — opens in this browser', `demo/${p.id}`]].map(([t, d, to]) =>
          <a key={t} className="item" href={href(to)} target="_blank" rel="noreferrer"><span className="item-icon"><ExternalLink size={15} /></span><span className="item-text"><strong>{t}</strong><small>{d}</small></span></a>)}
        <button className="item" style={{ border: 0, borderTop: '1px solid var(--border)', textAlign: 'left', cursor: 'pointer', font: 'inherit', width: '100%' }} onClick={summary}><span className="item-icon"><Download size={15} /></span><span className="item-text"><strong>Commercial summary</strong><small>Scope and investment only — no costs or margins</small></span></button>
        <a className="item" href={href(journeyLink(p, 'proposal', 'demo'))}><span className="item-icon"><FileText size={15} /></span><span className="item-text"><strong>Playable walkthrough</strong><small>In Demo resources</small></span></a>
      </div>
      {!shown && <div className="grid-2"><label className="field"><span>Meeting date</span><input className="input" type="date" value={meet.date} onChange={ev => setMeet({ ...meet, date: ev.target.value })} /></label>
        <label className="field"><span>Who attended <span className="optional">Optional</span></span><input className="input" list="contacts" value={meet.with} onChange={ev => setMeet({ ...meet, with: ev.target.value })} /></label></div>}
      <datalist id="contacts">{contacts.map(x => <option key={x.id} value={x.name} />)}</datalist>
    </StepFrame>;
  }

  if (step === 'response') {
    if (p.status === 'declined') return <StepFrame {...F} title="Not proceeding" lede={`${c.name}: “${p.declined?.reason || 'no reason given'}”. The client record, contacts and history are untouched.`}
      secondary={<Button variant="ghost" onClick={() => go(`clients/${c.id}`)}>Back to {c.name}</Button>}
      primary={<Button variant="primary" size="lg" onClick={() => { reopenProposal(p.id); toast('Opportunity reopened'); go(journeyLink(p, 'agreement', 'changes')); }}>Reopen and revise</Button>} />;
    if (p.status !== 'presented') return <StepFrame {...F} title={p.status === 'draft' ? 'Present the proposal first' : 'Decision recorded'} lede={p.status === 'draft' ? undefined : `Current status: ${({ revising: 'changes requested', conditional: 'approved with conditions', approved: 'approved', agreement: 'agreement prepared', won: 'agreement accepted' } as Record<string, string>)[p.status] ?? p.status}.`}
      primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', p.status === 'draft' ? 'present' : p.status === 'revising' ? 'changes' : p.status === 'conditional' ? 'conditions' : p.status === 'won' ? 'done' : 'agreement'))}>Continue</Button>} />;
    const save = () => {
      if (!r) return;
      if (r === 'conditional' && !note.trim()) return toast('Describe the client’s condition.', 'error');
      if (!feedback(recordResponse(p.id, r, note, r === 'changes' ? obj : undefined))) return;
      if (r === 'conditional') setJourney(p.id, jj => { (jj.conditions ??= []).push({ id: uid('cd'), text: note.trim(), owner: 'Client' }); });
      markStep(p.id, 'agreement', 'response');
      go(journeyLink(p, 'agreement', r === 'approved' ? 'agreement' : r === 'changes' ? 'changes' : r === 'conditional' ? 'conditions' : 'response'));
    };
    return <StepFrame {...F} title={`Waiting for ${c.name}`} lede="Nothing to do until they reply. Log follow-ups here, and record their decision when you have it." help={help}
      badge={<FillDemo onFill={() => { if (r === 'conditional') setNote('Go-live must wait until after their January sale.'); else if (r === 'changes') { setObj('price'); setNote('Budget is tight this quarter — can we start smaller?'); } else setFu({ note: `Emailed ${who?.name ?? 'the client'} to check they had what they need.`, due: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10) }); }} />}
      primary={<Button variant="primary" size="lg" disabled={!r} onClick={save}>{r === 'approved' ? 'Record approval received' : r === 'conditional' ? 'Record conditional approval' : r === 'changes' ? 'Record requested changes' : r === 'declined' ? 'Record that they’re not proceeding' : 'Record their decision'}</Button>}>
      <Wait who="Client" what="Decision on the proposal" since={p.presentedAt} next="follow up, or record their decision below" />
      <details className="hero-card"><summary style={{ fontWeight: 600, cursor: 'pointer' }}>Log a follow-up ({j.followups?.length ?? 0})</summary>
        {(j.followups ?? []).map(f => <p key={f.date} className="muted" style={{ fontSize: 13 }}>{day(f.date)} — {f.note}{f.due ? ` · next ${day(f.due)}` : ''}</p>)}
        <div className="grid-2"><input className="input" placeholder="What did you do?" value={fu.note} onChange={ev => setFu({ ...fu, note: ev.target.value })} aria-label="Follow-up note" /><input className="input" type="date" value={fu.due} onChange={ev => setFu({ ...fu, due: ev.target.value })} aria-label="Next follow-up" /></div>
        <Button size="sm" style={{ justifySelf: 'start' }} disabled={!fu.note.trim()} onClick={() => { setJourney(p.id, jj => { (jj.followups ??= []).push({ date: new Date().toISOString(), note: fu.note.trim(), due: fu.due ? new Date(fu.due).toISOString() : undefined }); }); setFu({ note: '', due: '' }); toast('Follow-up saved — still waiting for the client'); }}>Save follow-up</Button></details>
      <span className="cp-label">When they reply, what did they decide?</span>
      <div className="choice-big" role="radiogroup">{([['approved', 'Approved'], ['conditional', 'Approved with a condition'], ['changes', 'Asked for changes'], ['declined', 'Not proceeding']] as [R, string][]).map(([k, l]) =>
        <button key={k} role="radio" aria-checked={r === k} onClick={() => setR(k)}><span className="radio" />{l}</button>)}</div>
      {r === 'changes' && <div className="ans">{objections.map(([k, l]) => <button key={k} aria-pressed={obj === k} onClick={() => setObj(k)}>{l}</button>)}</div>}
      {r && <textarea className="input textarea" rows={2} value={note} onChange={ev => setNote(ev.target.value)} placeholder={r === 'conditional' ? 'The condition (required)' : 'What they said (optional)'} aria-label="Notes" />}
    </StepFrame>;
  }

  if (step === 'changes') {
    const kind = p.objection?.kind ?? 'other';
    const revised = p.revisions.some(x => p.objection && x.date > p.objection.date);
    const optional = activeFeatures(p).filter(f => f.optional);
    const plan: Record<Objection, { advice: string; action: string; to?: string; run?: () => void }> = {
      price: { advice: 'Offer a smaller first phase rather than a discount on the same scope.', action: optional.length ? `Move ${optional.length} optional feature${optional.length > 1 ? 's' : ''} to phase 2` : 'Reduce the scope', ...(optional.length ? { run: () => { editProposal(p.id, x => { x.disabled = [...new Set([...x.disabled, ...optional.map(f => f.id)])]; x.phase = 1; }, 'Phase 1 proposed'); toast('Optional features moved to phase 2 — review the price'); go(journeyLink(p, 'proposal', 'economics')); } } : { to: journeyLink(p, 'proposal', 'scope') }) },
      value: { advice: 'Verify the benefit assumptions with them, then show the confirmed figures.', action: 'Review the benefit estimate', to: journeyLink(p, 'proposal', 'economics') },
      technical: { advice: 'Get a developer’s view and share the conditions with the client.', action: 'Ask a NitroStack developer', run: () => setConsult(true) },
      other: { advice: 'Add what they asked for, then update the price to match.', action: 'Revise the scope', to: journeyLink(p, 'proposal', 'scope') },
      existing: { advice: 'Show what this adds to their current tool — or close it honestly and keep the relationship.', action: 'Revisit the solution overview', to: journeyLink(p, 'proposal', 'overview') },
    };
    const a = plan[kind]; const canShare = revised && ready;
    return <StepFrame {...F} title={objections.find(([k]) => k === kind)?.[1] ?? 'They asked for changes'} lede={`${p.objection?.note ? `“${p.objection.note}” — ` : ''}${a.advice}`} help={help}
      secondary={canShare ? <Button variant="ghost" onClick={() => { a.run ? a.run() : go(a.to!); }}>{a.action}</Button> : kind === 'existing' ? <Button variant="ghost" onClick={() => { recordResponse(p.id, 'declined', 'Existing solution covers the need.'); go(journeyLink(p, 'agreement', 'response')); }}>Close as no fit</Button> : undefined}
      primary={canShare ? <Button variant="primary" size="lg" icon={<Send size={16} />} onClick={() => { markStep(p.id, 'agreement', 'changes'); go(journeyLink(p, 'agreement', 'present')); }}>Prepare to present the revision</Button>
        : revised ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'proposal', 'presentation'))}>Finalize the revised presentation</Button>
        : <Button variant="primary" size="lg" onClick={() => { a.run ? a.run() : go(a.to!); }}>{a.action}</Button>}>
      <Wait who="You" what="Revise the offer" next={revised ? (ready ? 'present the revised proposal' : 'finalize the updated presentation') : a.action.toLowerCase()} />
      {p.revisions.length > 0 && <dl className="summary">{p.revisions.slice(-3).map(x => <div className="summary-row" key={x.id}><dt>{day(x.date)}</dt><dd>{x.reason} · {usd(x.price)}</dd><span /></div>)}</dl>}
      {consult && <HelpSheet p={p} stage="agreement" step="changes" kinds={['consultation']} initial="consultation" onClose={() => setConsult(false)} />}
    </StepFrame>;
  }

  if (step === 'conditions') {
    const list = j.conditions?.length ? j.conditions : p.approvalCondition ? [{ id: 'legacy', text: p.approvalCondition.text, owner: 'Client' as const, met: p.approvalCondition.met }] : [];
    const open = list.filter(x => !x.met && (x.when ?? 'before') === 'before');
    return <StepFrame {...F} title="Approved — with conditions" lede="Some conditions must be met before signing; others become part of the agreement and are delivered later." help={help}
      badge={<FillDemo onFill={() => setCond({ text: 'Client provides a Shopify staff account for testing', owner: 'Client' })} />}
      primary={<Button variant="primary" size="lg" disabled={open.length > 0 || p.status !== 'conditional'} onClick={() => { if (feedback(resolveApprovalCondition(p.id))) go(journeyLink(p, 'agreement', 'agreement')); }}>{open.length ? `${open.length} condition${open.length > 1 ? 's' : ''} to meet before signing` : 'Prepare the agreement'}</Button>}>
      <div className="item-list">{list.map(x => <label key={x.id} className="item" style={{ cursor: 'pointer' }}><input type="checkbox" checked={Boolean(x.met)} onChange={() => setJourney(p.id, jj => {
        jj.conditions ??= list.map(y => ({ ...y })); const y = jj.conditions.find(z => z.id === x.id); if (y) y.met = y.met ? undefined : new Date().toISOString(); })} style={{ width: 18, height: 18, marginTop: 4 }} />
        <span className="item-text"><strong>{x.text}</strong><small>{x.met ? `Met ${day(x.met)}` : (x.when ?? 'before') === 'delivery' ? 'Written into the agreement, delivered later' : 'Must be met before signing'}</small></span>
        <select className="input" style={{ width: 'auto', height: 30, fontSize: 12.5 }} aria-label="When" value={x.when ?? 'before'} onClick={ev => ev.preventDefault()} onChange={ev => setJourney(p.id, jj => { jj.conditions ??= list.map(y => ({ ...y })); const y = jj.conditions.find(z => z.id === x.id); if (y) y.when = ev.target.value as 'before' | 'delivery'; })}><option value="before">Before signing</option><option value="delivery">Part of the agreement</option></select>
        <span className={`who-tag who-${x.owner === 'Agency' ? 'You' : x.owner}`}>{x.owner === 'Agency' ? 'You' : x.owner}</span></label>)}</div>
      <form className="row wrap" onSubmit={ev => { ev.preventDefault(); if (!cond.text.trim()) return; setJourney(p.id, jj => { jj.conditions ??= list.map(y => ({ ...y })); jj.conditions.push({ id: uid('cd'), text: cond.text.trim(), owner: cond.owner }); }); setCond({ text: '', owner: 'Client' }); toast('Condition added'); }}>
        <input className="input" style={{ flex: 2, minWidth: 220 }} placeholder="Add a condition" value={cond.text} onChange={ev => setCond({ ...cond, text: ev.target.value })} aria-label="Condition" />
        <select className="input" style={{ width: 'auto' }} value={cond.owner} onChange={ev => setCond({ ...cond, owner: ev.target.value as typeof cond.owner })} aria-label="Owner"><option>Client</option><option value="Agency">You</option><option>NitroStack</option></select><Button type="submit">Add</Button></form>
    </StepFrame>;
  }

  if (step === 'agreement') {
    const latest = agreementCurrent(p); const ct = j.contract ?? { payment: '50% on signature, 50% on go-live', start: 'Within 5 working days of signature', term: 'Monthly support, cancellable with 30 days’ notice' };
    if (!['approved', 'agreement', 'won'].includes(p.status)) return <StepFrame {...F} title="Waiting for approval" lede="Prepare the agreement once the client approves and any conditions are met." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', p.status === 'conditional' ? 'conditions' : 'response'))}>Go to the client’s decision</Button>} />;
    const setCt = (patch: Partial<typeof ct>) => setJourney(p.id, jj => { jj.contract = { ...ct, ...patch }; });
    const render = (text: string) => text.replaceAll('{{client}}', c.name).replaceAll('{{agency}}', org.name).replaceAll('{{price}}', usd(p.pricing.price)).replaceAll('{{monthly}}', usd(e.clientMonthly)).replaceAll('{{scope}}', activeFeatures(p).map(f => `• ${f.name}`).join('\n')).replaceAll('{{payment}}', ct.payment).replaceAll('{{start}}', ct.start).replaceAll('{{term}}', ct.term).replaceAll('{{date}}', new Date().toLocaleDateString());
    const create = () => {
      const res = prepareAgreement(p.id); if (!res.ok) return feedback(res);
      if (res.value === 'review') { toast('The current scope needs a feasibility review first', 'info'); go(journeyLink(p, 'proposal', 'scope')); return; }
      const agreed = (j.conditions ?? []).filter(x => x.when === 'delivery').map(x => `• ${x.text}`);
      patchP(p.id, x => { const a = x.agreements.at(-1)!; a.text = (ct.template ? render(ct.template) : `${a.text}\n\nPayment: ${ct.payment}\nStart: ${ct.start}\nSupport: ${ct.term}`) + (agreed.length ? `\n\nAgreed conditions:\n${agreed.join('\n')}` : ''); });
      toast('Agreement created from the approved scope and price');
    };
    const out = latest?.text ?? '';
    const print = () => { const w = open('', '_blank'); if (!w) return; w.document.write(`<html><body style="font:14px/1.6 system-ui;padding:40px;max-width:760px;margin:auto">${org.logo ? `<img src="${org.logo}" style="height:36px"/>` : `<strong>${org.name}</strong>`}<pre style="white-space:pre-wrap;font:inherit">${out.replace(/</g, '&lt;')}</pre></body></html>`); w.document.close(); w.print(); };
    return <StepFrame {...F} title={latest ? `Agreement v${latest.version}` : 'Prepare the agreement'} lede={latest ? 'Built from the approved scope and price. Export it and send it the way you usually do — Agency Kit doesn’t send it.' : `From the approved scope and price: ${usd(p.pricing.price)} + ${usd(e.clientMonthly)}/month. Check the key terms first.`} wide help={help}
      badge={!latest ? <FillDemo onFill={() => setCt({ payment: '50% on signature, 50% on go-live; invoices due in 14 days', start: 'Kick-off on the first Monday after signature', term: 'Monthly support, cancellable with 30 days’ notice' })} /> : undefined}
      secondary={latest ? <><Button variant="ghost" icon={<Download size={15} />} onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out], { type: 'text/plain' })); a.download = `${c.name} agreement v${latest.version}.txt`; a.click(); toast('Agreement downloaded'); }}>Download</Button><Button variant="ghost" icon={<Printer size={15} />} onClick={print}>Print / PDF</Button></> : undefined}
      primary={!latest ? <Button variant="primary" size="lg" icon={<FileText size={16} />} onClick={create}>Create the agreement</Button>
        : latest.accepted ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'done'))}>Continue</Button>
        : <Button variant="primary" size="lg" icon={<Send size={16} />} onClick={() => { setJourney(p.id, jj => { jj.agreementSent = new Date().toISOString(); }); markStep(p.id, 'agreement', 'agreement'); toast('Marked as sent — now waiting for the signature'); go(journeyLink(p, 'agreement', 'acceptance')); }}>Mark as sent to {c.name}</Button>}>
      {!latest && <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="hero-card"><strong>Key terms</strong>
          <label className="field"><span>Payment</span><input className="input" value={ct.payment} onChange={ev => setCt({ payment: ev.target.value })} /></label>
          <label className="field"><span>Start</span><input className="input" value={ct.start} onChange={ev => setCt({ start: ev.target.value })} /></label>
          <label className="field"><span>Ongoing support</span><input className="input" value={ct.term} onChange={ev => setCt({ term: ev.target.value })} /></label></div>
        <div className="hero-card"><strong>Your own template <span className="optional">Optional</span></strong>
          <small className="muted">Upload a .txt or .md agreement. Placeholders: {'{{client}} {{agency}} {{price}} {{monthly}} {{scope}} {{payment}} {{start}} {{term}} {{date}}'}</small>
          <Button size="sm" variant="secondary" icon={<Upload size={14} />} style={{ justifySelf: 'start' }} onClick={() => tplInput.current?.click()}>{ct.templateName ? `Replace ${ct.templateName}` : 'Upload template'}</Button>
          <input ref={tplInput} type="file" hidden accept=".txt,.md" onChange={async ev => { const f = ev.target.files?.[0]; if (!f) return; if (!/\.(txt|md)$/i.test(f.name)) return toast('Upload a .txt or .md file.', 'error'); setCt({ template: await f.text(), templateName: f.name }); toast(`${f.name} will be used`); ev.target.value = ''; }} />
          {ct.templateName && <Button size="sm" variant="ghost" onClick={() => setCt({ template: undefined, templateName: undefined })}>Use the standard agreement</Button>}
          <small className="muted">Your agency logo {org.logo ? 'appears on the printed copy.' : 'can be added in Settings.'}</small></div></div>}
      {latest && <pre className="agreement" style={{ background: '#fff', borderRadius: 12, maxHeight: 420 }}>{out}</pre>}
    </StepFrame>;
  }

  if (step === 'acceptance') {
    const latest = agreementCurrent(p);
    if (!latest) return <StepFrame {...F} title="The agreement changed" lede="Scope or price changed after it was prepared. Create a new version for the client." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'agreement'))}>Create a new version</Button>} />;
    if (latest.accepted) return <StepFrame {...F} title="Signed" lede={`${latest.accepted.by} accepted version ${latest.version} on ${day(latest.accepted.date)}.`} primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'done'))}>Continue</Button>} />;
    return <StepFrame {...F} title={`Waiting for ${c.name} to sign`} lede="Record acceptance only once you hold the signed document. Implementation stays locked until then." help={help}
      badge={<FillDemo onFill={() => setSig({ by: who?.name ?? 'Client owner', title: who?.title ?? '', date: new Date().toISOString().slice(0, 10), method: 'Signed PDF by email' })} />}
      secondary={<Button variant="ghost" onClick={() => { recordResponse(p.id, 'changes', 'Asked for changes to the agreement', 'other'); go(journeyLink(p, 'agreement', 'changes')); }}>They asked for changes</Button>}
      primary={<Button variant="primary" size="lg" disabled={!sig.by.trim() || !sig.date} onClick={() => { const id = feedback(recordAcceptance(p.id, sig.by, sig.title, new Date(sig.date).toISOString(), sig.method)); if (id) { markStep(p.id, 'agreement', 'acceptance'); go(journeyLink(p, 'agreement', 'done')); } }}>Record signed agreement</Button>}>
      <Wait who="Client" what={`Signature on agreement v${latest.version}`} since={j.agreementSent} next="record it when the signed copy arrives" />
      <div className="hero-card"><div className="grid-2">
        <label className="field"><span>Signed by</span><input className="input" list="signers" value={sig.by} onChange={ev => setSig({ ...sig, by: ev.target.value })} /></label>
        <label className="field"><span>Job title</span><input className="input" value={sig.title} onChange={ev => setSig({ ...sig, title: ev.target.value })} /></label>
        <label className="field"><span>Date signed</span><input className="input" type="date" value={sig.date} onChange={ev => setSig({ ...sig, date: ev.target.value })} /></label>
        <label className="field"><span>How</span><select className="input" value={sig.method} onChange={ev => setSig({ ...sig, method: ev.target.value })}>{['Signed PDF by email', 'E-signature service', 'Email confirmation', 'Purchase order'].map(m => <option key={m}>{m}</option>)}</select></label>
      </div><datalist id="signers">{contacts.map(x => <option key={x.id} value={x.name} />)}</datalist>
        <small className="muted">This records an acceptance obtained outside Agency Kit. It is not an electronic signature.</small></div>
    </StepFrame>;
  }

  if (step === 'done') return <Celebrate p={p} stage="agreement" title="Agreement accepted" body={<>{c.name} signed for <strong>{usd(p.pricing.price)}</strong>{e.clientMonthly ? <> plus {usd(e.clientMonthly)}/month</> : null}. A project now carries the confirmed template and scope into delivery.</>} cta="Start implementation" to={journeyLink(p, 'build', 'setup')} />;
  return null;
}
