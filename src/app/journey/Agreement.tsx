import { useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Download, ExternalLink, FileText, Printer, Send, Upload } from 'lucide-react';
import { update, useStore } from '../../lib/store';
import { go, href } from '../../lib/router';
import { journeyLink, markStep, presentationMissing, setJourney, stageState } from '../../lib/journey';
import { editProposal, prepareAgreement, presentProposal, recordAcceptance, recordResponse, reopenProposal, resolveApprovalCondition } from '../../lib/actions';
import { activeFeatures, agreementDocText, agreementDocument, type AgreementDoc } from '../../lib/agreement';
import { agreementCurrent } from '../../lib/model';
import { templateById } from '../../lib/templates';
import { day, initials, uid, usd } from '../../lib/format';
import { economics } from '../../lib/economics';
import { Button, FillDemo, feedback, toast } from '../../ui';
import type { Client, Objection, Organization, Proposal } from '../../lib/types';
import { Celebrate, HelpSheet, StepFrame } from './Frame';
import '../../doc.css';

type R = 'approved' | 'conditional' | 'changes' | 'declined' | 'waiting';
const objections: [Objection, string][] = [['price', 'Price is too high'], ['value', 'Not sure about the value'], ['technical', 'Technical concerns'], ['other', 'Wants more or different functionality'], ['existing', 'Already has something']];
/** Direct record update (presentation versions, agreement text) with no commercial side effects. */
const patchP = (pid: string, fn: (p: Proposal) => void) => update(s => fn(s.proposals.find(x => x.id === pid)!));
const since = (iso?: string) => { if (!iso) return ''; const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5); return d <= 0 ? 'today' : d === 1 ? '1 day' : `${d} days`; };
const download = (name: string, text: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; a.click(); };

/* ---------- Waiting / decision status composition ---------- */
type Who = 'Client' | 'You' | 'NitroStack';
type Tone = 'waiting' | 'attention' | 'done' | 'todo';
type Row = { what: string; owner: Who; status: string; tone: Tone };
function StatusBoard({ sent, responder, rows, after, afterNote }: { sent: { label?: string; item: string; meta: string }; responder: { label?: string; name: string; role: string }; rows: Row[]; after: string[]; afterNote?: string }) {
  return <section className="ws" aria-label="Status">
    <div className="ws-top">
      <div><span className="ws-label">{sent.label ?? 'Sent'}</span><strong>{sent.item}</strong><small>{sent.meta}</small></div>
      <div><span className="ws-label">{responder.label ?? 'Needs to respond'}</span><strong>{responder.name}</strong><small>{responder.role}</small></div>
    </div>
    <div className="ws-block"><span className="ws-label">Outstanding</span>
      <ul className="ws-rows">{rows.map(r => <li key={r.what} className={`ws-row ${r.tone}`}><i className="ws-dot" aria-hidden /><strong>{r.what}</strong><span className={`who-tag who-${r.owner}`}>{r.owner}</span><span className={`ws-st ${r.tone}`}>{r.status}</span></li>)}</ul>
    </div>
    <div className="ws-block"><span className="ws-label">After approval{afterNote && <em> · {afterNote}</em>}</span>
      <ol className="ws-after">{after.map((a, i) => <li key={a}><span className="ws-n">{i + 1}</span>{a}{i < after.length - 1 && <ArrowRight size={14} className="ws-arrow" aria-hidden />}</li>)}</ol>
    </div>
  </section>;
}

type Event = { date: string; title: string; detail?: string };
function History({ items, title = 'History' }: { items: Event[]; title?: string }) {
  if (!items.length) return null;
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
  return <section className="ws-hist" aria-label={title}><span className="ws-label">{title}</span>
    <ol>{sorted.map((x, i) => <li key={i}><time>{day(x.date)}</time><span><strong>{x.title}</strong>{x.detail && <small>{x.detail}</small>}</span></li>)}</ol>
  </section>;
}

/* ---------- The agreement as a document ---------- */
function Logo({ name, logo, plate, size = 36 }: { name: string; logo?: string; plate?: string; size?: number }) {
  return logo ? <span className="doc-logo" style={{ background: plate ?? 'transparent', height: size, padding: plate ? '6px 10px' : 0 }}><img src={logo} alt={name} /></span>
    : <span className="doc-mono" style={{ width: size, height: size }} aria-hidden>{initials(name)}</span>;
}

function Paper({ d, version, date, org, c, state, text }: { d: AgreementDoc; version: number; date: string; org: Organization; c: Client; state: string; text?: string }) {
  const H = (num: number, title: ReactNode) => <h3><span className="doc-num">{num}</span>{title}</h3>;
  const clauses = (sec: number, xs: string[]) => <ol className="doc-clauses">{xs.map((x, i) => <li key={x}><span className="doc-cn">{sec}.{i + 1}</span><span>{x}</span></li>)}</ol>;
  const sign = (who: string) => <div className="doc-sign"><span className="doc-sign-for">For {who}</span>
    {['Signature', 'Name', 'Title', 'Date'].map(l => <div key={l} className={`doc-line ${l === 'Signature' ? 'tall' : ''}`}><span>{l}</span></div>)}</div>;
  return <article className="doc-page" aria-label={`Services Agreement, version ${version}`}>
    <div className="doc-mark" role="note">{c.id==='c_awl' ? 'Illustrative agreement · AWL has not approved or signed this proposal' : 'Illustrative draft — not legally reviewed'}</div>
    <header className="doc-head">
      <div className="doc-party"><Logo name={org.name} logo={org.logo} plate={org.logoPlate} /><span><strong>{org.name}</strong>{org.website && <small>{org.website.replace(/^https?:\/\//, '')}</small>}</span></div>
      <div className="doc-party right"><span><small>Prepared for</small><strong>{c.name}</strong></span><Logo name={c.name} logo={c.logo} plate={c.logoPlate} size={32} /></div>
    </header>
    <div className="doc-title">
      <h2>Services Agreement</h2>
      <p className="doc-sub">{d.solution}</p>
      <dl className="doc-meta"><div><dt>Version</dt><dd>{version}</dd></div><div><dt>Date</dt><dd>{day(date)}</dd></div><div><dt>Status</dt><dd>{state}</dd></div></dl>
    </div>
    {text !== undefined ? <div className="doc-text">{text}</div> : <>
      <section className="doc-sec">{H(1, 'Parties')}
        <p>This agreement is made between the parties below for the services described in it.</p>
        <div className="doc-cols">
          <div><span className="doc-k">Agency (“we”)</span><strong>{d.agency.name}</strong>{d.agency.website && <span>{d.agency.website}</span>}</div>
          <div><span className="doc-k">Client (“you”)</span><strong>{d.client.name}</strong><span>{d.client.website}</span>{d.client.contact && <span>Represented by {d.client.contact}</span>}</div>
        </div></section>
      <section className="doc-sec">{H(2, 'Scope of work')}
        <p>{d.outcome}</p>
        <p>The work covers the following features{d.integrations.length ? <>, connected to {d.integrations.join(', ')}</> : null}:</p>
        {clauses(2, d.scope)}
        {d.excluded.length > 0 && <p className="doc-note">Not included in this phase: {d.excluded.join(', ')}.</p>}</section>
      <section className="doc-sec">{H(3, 'Deliverables')}
        {clauses(3, d.deliverables)}</section>
      <section className="doc-sec">{H(4, 'Commercial terms')}
        <table className="doc-table"><thead><tr><th>Fee</th><th>Basis</th><th className="num">Amount (USD)</th></tr></thead>
          <tbody>{d.fees.map(f => <tr key={f.item}><td>{f.item}</td><td>{f.basis}</td><td className="num">{usd(f.amount)}{f.monthly && <small> / month</small>}</td></tr>)}</tbody>
          {d.monthlyTotal > 0 && <tfoot><tr><td colSpan={2}>Estimated monthly total from go-live</td><td className="num">{usd(d.monthlyTotal)}<small> / month</small></td></tr></tfoot>}</table>
        <dl className="doc-kv">{d.terms.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
      <section className="doc-sec">{H(5, 'Responsibilities')}
        <div className="doc-cols">
          <div><span className="doc-k">{d.agency.name} will</span><ul>{d.agencyDuties.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><span className="doc-k">{d.client.name} will</span><ul>{d.clientDuties.map(x => <li key={x}>{x}</li>)}</ul></div>
        </div></section>
      <section className="doc-sec">{H(6, 'Assumptions & exclusions')}
        <ul>{d.assumptions.map(x => <li key={x}>{x}</li>)}</ul></section>
      <section className="doc-sec">{H(7, 'Acceptance')}
        <p>By signing, both parties agree to the scope, fees and terms in version {version} of this agreement. Changes to scope or price after signing require a new version accepted by both parties.</p>
        <div className="doc-cols doc-signs">{sign(d.agency.name)}{sign(d.client.name)}</div></section>
    </>}
    <footer className="doc-foot"><span>{org.name} · Services Agreement v{version}</span><span>{c.name}</span></footer>
  </article>;
}

export function AgreementStep({ p, step }: { p: Proposal; step: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId)!;
  const contacts = s.contacts.filter(x => x.clientId === c.id); const who = contacts.find(x => x.primary) ?? contacts[0];
  const decider = contacts.find(x => x.id === p.contactId) ?? who;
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

  /* Shared pieces for the status screens */
  const lastShown = j.presented?.at(-1); const shownVersion = lastShown?.version || p.presentationVersions?.length || 1;
  const sentPresentation = { item: `Proposal presentation · v${shownVersion}`, meta: p.presentedAt ? `Presented ${day(lastShown?.date ?? p.presentedAt)}${lastShown?.with ? ` to ${lastShown.with}` : ''}` : 'Not presented yet' };
  const responder = decider ? { name: decider.name, role: [decider.title, c.name].filter(Boolean).join(' · ') } : { name: c.name, role: 'Add a contact on the client record' };
  const price = `${usd(p.pricing.price)} one-time${e.clientMonthly ? ` + ${usd(e.clientMonthly)}/month` : ''}`;
  const events: Event[] = [
    ...(j.presented?.length ? j.presented.map(x => ({ date: x.date, title: `Presented v${x.version || 1}`, detail: x.with ? `To ${x.with}` : undefined })) : p.presentedAt ? [{ date: p.presentedAt, title: 'Presented v1' }] : []),
    ...p.revisions.map(x => ({ date: x.date, title: `Revised: ${x.reason}`, detail: `${x.summary ? `${x.summary} · ` : ''}${usd(x.price)}` })),
    ...(j.followups ?? []).map(x => ({ date: x.date, title: 'Follow-up', detail: `${x.note}${x.due ? ` · next ${day(x.due)}` : ''}` })),
    ...(p.objection ? [{ date: p.objection.date, title: `Changes requested: ${objections.find(([k]) => k === p.objection!.kind)?.[1].toLowerCase()}`, detail: p.objection.note || undefined }] : []),
    ...p.agreements.map(a => ({ date: a.created, title: `Agreement v${a.version} created`, detail: a.accepted ? `Accepted by ${a.accepted.by} on ${day(a.accepted.date)}` : a.superseded ? 'Superseded' : undefined })),
    ...(j.agreementSent ? [{ date: j.agreementSent, title: 'Agreement marked as sent' }] : []),
  ];
  const ct = j.contract ?? { payment: '50% on signature, 50% on go-live', start: 'Within 5 working days of signature', term: 'Monthly support, cancellable with 30 days’ notice' };
  const doc = () => agreementDocument(p, c, org, { contract: ct, conditions: j.conditions, terms: s.agreementTerms, contact: decider, clientInputs: templateById(p.templateId)?.clientInputs });
  const render = (text: string) => text.replaceAll('{{client}}', c.name).replaceAll('{{agency}}', org.name).replaceAll('{{price}}', usd(p.pricing.price)).replaceAll('{{monthly}}', usd(e.clientMonthly)).replaceAll('{{scope}}', activeFeatures(p).map(f => `• ${f.name}`).join('\n')).replaceAll('{{payment}}', ct.payment).replaceAll('{{start}}', ct.start).replaceAll('{{term}}', ct.term).replaceAll('{{date}}', new Date().toLocaleDateString());

  if (step === 'present') {
    if (!ready) return <StepFrame {...F} back={null} title="Finish the proposal first" lede="Present only a reviewed, finalized proposal — so the client sees one consistent offer." help={help}
      primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'proposal', presentationMissing(p).length ? 'overview' : 'presentation'))}>{presentationMissing(p).length ? 'Continue proposal preparation' : 'Finalize the presentation'}</Button>}>
      {presentationMissing(p).map(m => <span key={m} className="assume" style={{ justifySelf: 'start' }}>{m} not reviewed</span>)}</StepFrame>;
    const shown = p.status !== 'draft' && p.status !== 'revising';
    const summary = () => { const text = [`${p.title}`, `Prepared for ${c.name} by ${org.name}`, '', 'Outcome', p.outcome, '', 'Included', ...activeFeatures(p).map(f => `• ${f.name}`), '', 'Investment', `• ${usd(p.pricing.price)} one-time implementation`, ...(e.clientMonthly ? [`• ${usd(e.clientMonthly)}/month support, hosting and AI usage`] : [])].join('\n');
      download(`${c.name} — commercial summary.txt`, text); toast('Commercial summary downloaded'); };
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
      primary={<Button variant="primary" size="lg" onClick={() => { reopenProposal(p.id); toast('Opportunity reopened'); go(journeyLink(p, 'agreement', 'changes')); }}>Reopen and revise</Button>}>
      <History items={events} /></StepFrame>;
    if (p.status !== 'presented') return <StepFrame {...F} title={p.status === 'draft' ? 'Present the proposal first' : 'Decision recorded'} lede={p.status === 'draft' ? undefined : `Current status: ${({ revising: 'changes requested', conditional: 'approved with conditions', approved: 'approved', agreement: 'agreement prepared', won: 'agreement accepted' } as Record<string, string>)[p.status] ?? p.status}.`}
      primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', p.status === 'draft' ? 'present' : p.status === 'revising' ? 'changes' : p.status === 'conditional' ? 'conditions' : p.status === 'won' ? 'done' : 'agreement'))}>Continue</Button>}>
      <History items={events} /></StepFrame>;
    const lastFu = j.followups?.at(-1); const overdue = Boolean(lastFu?.due && new Date(lastFu.due).getTime() < Date.now() - 864e5);
    const saveFollowup = () => {
      if (!fu.note.trim()) return toast('Describe the follow-up.', 'error');
      setJourney(p.id, jj => { (jj.followups ??= []).push({ date: new Date().toISOString(), note: fu.note.trim(), due: fu.due ? new Date(fu.due).toISOString() : undefined }); });
      recordResponse(p.id, 'waiting', fu.note.trim(), undefined, fu.due || undefined);
      setFu({ note: '', due: '' }); setR(''); toast('Follow-up saved — still waiting for the client');
    };
    const save = () => {
      if (!r) return;
      if (r === 'waiting') return saveFollowup();
      if (r === 'conditional' && !note.trim()) return toast('Describe the client’s condition.', 'error');
      if (!feedback(recordResponse(p.id, r, note, r === 'changes' ? obj : undefined))) return;
      if (r === 'conditional') setJourney(p.id, jj => { (jj.conditions ??= []).push({ id: uid('cd'), text: note.trim(), owner: 'Client' }); });
      markStep(p.id, 'agreement', 'response');
      go(journeyLink(p, 'agreement', r === 'approved' ? 'agreement' : r === 'changes' ? 'changes' : r === 'conditional' ? 'conditions' : 'response'));
    };
    const label: Record<R, string> = { approved: 'Record approval received', conditional: 'Record conditional approval', changes: 'Record requested changes', declined: 'Record that they’re not proceeding', waiting: 'Save follow-up' };
    return <StepFrame {...F} title={`Waiting for ${c.name}`} lede={`The decision is theirs. Follow up if it goes quiet, and record their answer when it arrives.`} help={help}
      badge={<FillDemo onFill={() => { if (r === 'conditional') setNote('Go-live must wait until after their January sale.'); else if (r === 'changes') { setObj('price'); setNote('Budget is tight this quarter — can we start smaller?'); } else if (!r || r === 'waiting') { setR('waiting'); setFu({ note: `Emailed ${decider?.name ?? 'the client'} to check they had what they need.`, due: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10) }); } }} />}
      primary={<Button variant="primary" size="lg" disabled={!r || (r === 'waiting' && !fu.note.trim())} onClick={save}>{r ? label[r] : 'Record their decision'}</Button>}>
      <StatusBoard sent={sentPresentation} responder={responder} afterNote={price}
        rows={[
          { what: 'Decision on the proposal', owner: 'Client', status: p.presentedAt ? `Waiting · ${since(p.presentedAt)}` : 'Waiting', tone: 'waiting' },
          { what: `Follow up with ${decider?.name.split(' ')[0] ?? c.name}`, owner: 'You', status: lastFu?.due ? `${overdue ? 'Overdue · was due' : 'Next'} ${day(lastFu.due)}` : lastFu ? `Last ${day(lastFu.date)}` : 'None logged yet', tone: overdue ? 'attention' : 'todo' },
        ]}
        after={['Agreement prepared from the approved scope', `${c.name} signs`, 'Implementation starts']} />
      <div className="ws-decide">
        <h2 className="ws-sec">Record their reply</h2>
        <div className="choice-big" role="radiogroup" aria-label="Their reply">{([['approved', 'Approved'], ['conditional', 'Approved with a condition'], ['changes', 'Asked for changes'], ['declined', 'Not proceeding'], ['waiting', 'No decision yet — log a follow-up']] as [R, string][]).map(([k, l]) =>
          <button key={k} role="radio" aria-checked={r === k} onClick={() => setR(k)}><span className="radio" />{l}</button>)}</div>
        {r === 'changes' && <div className="ans">{objections.map(([k, l]) => <button key={k} aria-pressed={obj === k} onClick={() => setObj(k)}>{l}</button>)}</div>}
        {r && r !== 'waiting' && <textarea className="input textarea" rows={2} value={note} onChange={ev => setNote(ev.target.value)} placeholder={r === 'conditional' ? 'The condition (required)' : 'What they said (optional)'} aria-label="Notes" />}
        {r === 'waiting' && <div className="ws-fu"><input className="input" placeholder="What did you do? e.g. Emailed to check they had what they need" value={fu.note} onChange={ev => setFu({ ...fu, note: ev.target.value })} aria-label="Follow-up note" />
          <label className="field"><span>Next follow-up <span className="optional">Optional</span></span><input className="input" type="date" value={fu.due} onChange={ev => setFu({ ...fu, due: ev.target.value })} aria-label="Next follow-up" /></label></div>}
      </div>
      <History items={events} />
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
      <StatusBoard sent={{ ...sentPresentation, label: 'Last sent' }} responder={{ ...responder, label: p.objection ? `Asked for changes · ${day(p.objection.date)}` : 'Asked for changes' }} afterNote={price}
        rows={[
          { what: 'Revise the offer', owner: 'You', status: revised ? 'Done' : 'To do', tone: revised ? 'done' : 'todo' },
          { what: 'Finalize the updated presentation', owner: 'You', status: canShare ? 'Done' : revised ? 'To do' : 'After the revision', tone: canShare ? 'done' : revised ? 'todo' : 'todo' },
          { what: 'Present the revision', owner: 'You', status: canShare ? 'Ready' : 'Not started', tone: 'todo' },
          { what: 'Decision on the revision', owner: 'Client', status: 'After you present it', tone: 'waiting' },
        ]}
        after={['Agreement prepared from the approved scope', `${c.name} signs`, 'Implementation starts']} />
      <History items={events} title="Versions and revisions" />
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
    const latest = agreementCurrent(p);
    if (!['approved', 'agreement', 'won'].includes(p.status)) return <StepFrame {...F} title="Waiting for approval" lede="Prepare the agreement once the client approves and any conditions are met." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', p.status === 'conditional' ? 'conditions' : 'response'))}>Go to the client’s decision</Button>} />;
    const setCt = (patch: Partial<typeof ct>) => setJourney(p.id, jj => { jj.contract = { ...ct, ...patch }; });
    const create = () => {
      const res = prepareAgreement(p.id); if (!res.ok) return feedback(res);
      if (res.value === 'review') { toast('The current scope needs a feasibility review first', 'info'); go(journeyLink(p, 'proposal', 'scope')); return; }
      const agreed = (j.conditions ?? []).filter(x => x.when === 'delivery').map(x => `• ${x.text}`);
      patchP(p.id, x => { const a = x.agreements.at(-1)!; a.text = (ct.template ? render(ct.template) : `${a.text}\n\nPayment: ${ct.payment}\nStart: ${ct.start}\nSupport: ${ct.term}`) + (agreed.length ? `\n\nAgreed conditions:\n${agreed.join('\n')}` : ''); });
      toast('Agreement created from the approved scope and price');
    };
    const d = doc(); const n = latest?.version ?? p.agreements.length + 1;
    const own = Boolean(ct.template);
    const text = own ? (latest ? latest.text : render(ct.template!)) : undefined;
    const exportText = latest ? (own ? latest.text : agreementDocText(d, latest.version, latest.created)) : '';
    const state = latest?.accepted ? `${c.id==='c_awl'?'Simulated acceptance':'Signed'} ${day(latest.accepted.date)}` : latest ? (j.agreementSent ? `Sent ${day(j.agreementSent)}` : 'Ready to send') : 'Preview';
    return <StepFrame {...F} title={latest ? `Agreement v${latest.version}` : 'Prepare the agreement'} lede={latest ? 'Built from the approved scope and price. Export it and send it the way you usually do — Agency Kit doesn’t send it.' : `From the approved scope and price: ${price}. Check the key terms, then create it.`} wide help={help}
      badge={!latest ? <FillDemo onFill={() => setCt({ payment: '50% on signature, 50% on go-live; invoices due in 14 days', start: 'Kick-off on the first Monday after signature', term: 'Monthly support, cancellable with 30 days’ notice' })} /> : undefined}
      secondary={latest ? <><Button variant="ghost" icon={<Download size={15} />} onClick={() => { download(`${c.name} agreement v${latest.version}.txt`, (c.id==='c_awl'?'ILLUSTRATIVE AGREEMENT — AWL has not approved or signed this proposal.\n\n':'') + exportText); toast('Agreement downloaded'); }}>Download</Button><Button variant="ghost" icon={<Printer size={15} />} onClick={() => { toast('Print dialog opened — choose “Save as PDF” for a file'); setTimeout(() => window.print(), 50); }}>Print / PDF</Button></> : undefined}
      primary={!latest ? <Button variant="primary" size="lg" icon={<FileText size={16} />} onClick={create}>Create the agreement</Button>
        : latest.accepted ? <Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'done'))}>Continue</Button>
        : <Button variant="primary" size="lg" icon={<Send size={16} />} onClick={() => { setJourney(p.id, jj => { jj.agreementSent = new Date().toISOString(); }); markStep(p.id, 'agreement', 'agreement'); toast('Marked as sent — now waiting for the signature'); go(journeyLink(p, 'agreement', 'acceptance')); }}>Mark as sent to {c.name}</Button>}>
      {!latest && <section className="doc-setup" aria-label="Key terms">
        <h2 className="ws-sec">Key terms</h2>
        <div className="doc-setup-rows">
          <label><span>Payment</span><input className="input" value={ct.payment} onChange={ev => setCt({ payment: ev.target.value })} /></label>
          <label><span>Start</span><input className="input" value={ct.start} onChange={ev => setCt({ start: ev.target.value })} /></label>
          <label><span>Ongoing support</span><input className="input" value={ct.term} onChange={ev => setCt({ term: ev.target.value })} /></label>
          <div className="doc-setup-tpl"><span>Your own template <span className="optional">Optional</span></span>
            <div><small className="muted">{ct.templateName ? <>Using <strong>{ct.templateName}</strong> instead of the standard agreement.</> : <>Upload a .txt or .md agreement. Placeholders: <code>{'{{client}} {{agency}} {{price}} {{monthly}} {{scope}} {{payment}} {{start}} {{term}} {{date}}'}</code></>}</small>
              <div className="row wrap"><Button size="sm" variant="secondary" icon={<Upload size={14} />} onClick={() => tplInput.current?.click()}>{ct.templateName ? `Replace ${ct.templateName}` : 'Upload template'}</Button>
                {ct.templateName && <Button size="sm" variant="ghost" onClick={() => setCt({ template: undefined, templateName: undefined })}>Use the standard agreement</Button>}</div>
              <input ref={tplInput} type="file" hidden accept=".txt,.md" onChange={async ev => { const f = ev.target.files?.[0]; if (!f) return; if (!/\.(txt|md)$/i.test(f.name)) return toast('Upload a .txt or .md file.', 'error'); setCt({ template: await f.text(), templateName: f.name }); toast(`${f.name} will be used`); ev.target.value = ''; }} />
              <small className="muted">Your agency logo {org.logo ? 'appears at the top of the document.' : 'can be added in Settings; initials are used until then.'}</small></div></div>
        </div>
        <h2 className="ws-sec">Preview</h2>
      </section>}
      {latest && <div className="doc-status no-print"><span>Version {latest.version}</span><span>Created {day(latest.created)}</span><span className={`ws-st ${latest.accepted ? 'done' : j.agreementSent ? 'waiting' : 'todo'}`}>{state}</span>{own && <span>From {ct.templateName ?? 'your template'}</span>}</div>}
      <div className="doc-print"><Paper d={d} version={n} date={latest?.created ?? new Date().toISOString()} org={org} c={c} state={state} text={text} /></div>
    </StepFrame>;
  }

  if (step === 'acceptance') {
    const latest = agreementCurrent(p);
    if (!latest) return <StepFrame {...F} title="The agreement changed" lede="Scope or price changed after it was prepared. Create a new version for the client." primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'agreement'))}>Create a new version</Button>} />;
    const own = Boolean(ct.template); const d = doc();
    const paper = (state: string) => <div className="doc-print"><Paper d={d} version={latest.version} date={latest.created} org={org} c={c} state={state} text={own ? latest.text : undefined} /></div>;
    if (latest.accepted) return <StepFrame {...F} title={c.id==='c_awl'?'Simulated acceptance':'Signed'} lede={`${latest.accepted.by}${latest.accepted.title ? `, ${latest.accepted.title},` : ''} accepted version ${latest.version} on ${day(latest.accepted.date)} (${latest.accepted.method.toLowerCase()}).`} wide primary={<Button variant="primary" size="lg" onClick={() => go(journeyLink(p, 'agreement', 'done'))}>Continue</Button>}>
      {paper(`${c.id==='c_awl'?'Simulated acceptance':'Signed'} ${day(latest.accepted.date)}`)}</StepFrame>;
    return <StepFrame {...F} title={`Waiting for ${c.name} to sign`} lede="Record acceptance only once you hold the signed document. Implementation stays locked until then." help={help}
      badge={<FillDemo onFill={() => setSig({ by: decider?.name ?? 'Client owner', title: decider?.title ?? '', date: new Date().toISOString().slice(0, 10), method: 'Signed PDF by email' })} />}
      secondary={<Button variant="ghost" onClick={() => { recordResponse(p.id, 'changes', 'Asked for changes to the agreement', 'other'); go(journeyLink(p, 'agreement', 'changes')); }}>They asked for changes</Button>}
      primary={<Button variant="primary" size="lg" disabled={!sig.by.trim() || !sig.date} onClick={() => { const id = feedback(recordAcceptance(p.id, sig.by, sig.title, new Date(sig.date).toISOString(), sig.method)); if (id) { markStep(p.id, 'agreement', 'acceptance'); go(journeyLink(p, 'agreement', 'done')); } }}>Record signed agreement</Button>}>
      <StatusBoard sent={{ item: `Services Agreement · v${latest.version}`, meta: j.agreementSent ? `Marked as sent ${day(j.agreementSent)}` : `Created ${day(latest.created)} · not marked as sent` }} responder={{ ...responder, label: 'Needs to sign' }} afterNote="Project created automatically"
        rows={[
          { what: `Signature on agreement v${latest.version}`, owner: 'Client', status: j.agreementSent ? `Waiting · ${since(j.agreementSent)}` : 'Waiting', tone: 'waiting' },
          { what: 'Record the signed copy', owner: 'You', status: 'When it arrives', tone: 'todo' },
        ]}
        after={['Project opens with the agreed scope', 'Client access and setup', 'Build starts']} />
      <section className="ws-form" aria-label="Signed agreement">
        <h2 className="ws-sec">Record the signed agreement</h2>
        <div className="grid-2">
          <label className="field"><span>Signed by</span><input className="input" list="signers" value={sig.by} onChange={ev => setSig({ ...sig, by: ev.target.value })} /></label>
          <label className="field"><span>Job title</span><input className="input" value={sig.title} onChange={ev => setSig({ ...sig, title: ev.target.value })} /></label>
          <label className="field"><span>Date signed</span><input className="input" type="date" value={sig.date} onChange={ev => setSig({ ...sig, date: ev.target.value })} /></label>
          <label className="field"><span>How</span><select className="input" value={sig.method} onChange={ev => setSig({ ...sig, method: ev.target.value })}>{['Signed PDF by email', 'E-signature service', 'Email confirmation', 'Purchase order'].map(m => <option key={m}>{m}</option>)}</select></label>
        </div><datalist id="signers">{contacts.map(x => <option key={x.id} value={x.name} />)}</datalist>
        <small className="muted">This records an acceptance obtained outside Agency Kit. It is not an electronic signature.</small>
      </section>
      <details className="ws-doc"><summary>Agreement v{latest.version} as sent</summary>{paper(j.agreementSent ? `Sent ${day(j.agreementSent)}` : 'Ready to send')}</details>
      <History items={events} />
    </StepFrame>;
  }

  if (step === 'done') return <Celebrate p={p} stage="agreement" title="Agreement accepted" body={<>{c.id==='c_awl'?'Demo acceptance recorded for':c.name+' signed for'} <strong>{usd(p.pricing.price)}</strong>{e.clientMonthly ? <> plus {usd(e.clientMonthly)}/month</> : null}. A project now carries the confirmed template and scope into delivery.</>} cta="Start implementation" to={journeyLink(p, 'build', 'setup')} />;
  return null;
}
