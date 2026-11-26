import { ActionBar } from './Workspace';
import { useRef, useState } from 'react';
import { Archive, ArrowRight, Calendar, ClipboardList, Compass, ExternalLink, FileText, Mail, MessageSquare, MoreHorizontal, Pencil, Phone, Plus, Sparkles, Star, Trash2, Upload, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import { go, href } from '../lib/router';
import { addDocuments, logActivity, removeContact, removeDocument, saveContact, setClientStatus, updateClient } from '../lib/actions';
import { clientSummary, openIssues, proposalStatus, projectStageLabel } from '../lib/model';
import { ago, day, domain, uid, validEmail, validUrl } from '../lib/format';
import { Avatar, Badge, Button, Callout, Card, Empty, FillDemo, Input, Menu, Modal, PageHeader, Select, Tabs, Textarea, feedback, toast, useDraft } from '../ui';
import { ClientLogo, industries } from './Clients';
import type { Activity, ActivityKind, Contact } from '../lib/types';
import { NotFound } from './NotFound';

const kindIcon: Record<ActivityKind, JSX.Element> = { note: <MessageSquare size={14} />, call: <Phone size={14} />, email: <Mail size={14} />, meeting: <Calendar size={14} />, system: <ClipboardList size={14} /> };
const kindLabel: Record<ActivityKind, string> = { note: 'Note', call: 'Call', email: 'Email', meeting: 'Meeting', system: 'Update' };

export function NewProposalMenu({ clientId, label = 'New proposal', variant = 'secondary' }: { clientId: string; label?: string; variant?: 'primary' | 'secondary' }) {
  return <Menu trigger={open => <Button variant={variant} icon={<Plus size={15} />} onClick={open}>{label}</Button>} items={[
    { label: 'Find an opportunity', hint: 'Suggestions from their website, notes and documents', icon: <Compass size={15} />, onSelect: () => go(`clients/${clientId}/discover`) },
    { label: 'I know what they need', hint: 'Turn a requirement into a proposal', icon: <ClipboardList size={15} />, onSelect: () => go(`clients/${clientId}/requirement`) },
    { label: 'Start from a template', icon: <Sparkles size={15} />, onSelect: () => { sessionStorage.setItem('template-for-client', clientId); go('templates'); } },
  ]} />;
}

export function ClientDetail({ id, tab }: { id: string; tab: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === id && x.orgId === s.session.orgId);
  const [editing, setEditing] = useState(false);
  if (!c) return <NotFound what="client" back="clients" />;
  const contacts = s.contacts.filter(x => x.clientId === id);
  const activities = s.activities.filter(a => a.clientId === id).sort((a, b) => b.date.localeCompare(a.date));
  const docs = s.documents.filter(d => d.clientId === id);
  const base = `clients/${id}`;
  const showProposalMenu = c.status === 'active' && (Boolean(tab) || Boolean(clientSummary(s, c).link));
  return <>
    <PageHeader crumbs={[{ label: 'Clients', to: 'clients' }, { label: c.name }]}
      title={<span className="row" style={{ gap: 12 }}><ClientLogo c={c} />{c.name}{c.status === 'archived' && <Badge>Archived</Badge>}</span>}
      meta={<>{c.website && <a href={c.website} target="_blank" rel="noreferrer" className="row" style={{ gap: 4 }}>{domain(c.website)}<ExternalLink size={12} /></a>}{c.industry && <span>{c.industry}</span>}<span>Added {day(c.created)}</span></>}
      actions={<>{showProposalMenu && <NewProposalMenu clientId={id} />}
        <Menu trigger={open => <button className="icon-btn" aria-label="More actions" onClick={open}><MoreHorizontal size={16} /></button>} items={[
          { label: 'Edit client', icon: <Pencil size={15} />, onSelect: () => setEditing(true) },
          c.status === 'active' ? { label: 'Archive client', hint: 'Hidden from the list. History is kept.', icon: <Archive size={15} />, onSelect: () => { setClientStatus(id, 'archived'); toast(`${c.name} archived`); } }
            : { label: 'Restore client', icon: <Archive size={15} />, onSelect: () => { setClientStatus(id, 'active'); toast(`${c.name} restored`); } },
        ]} /></>} />
    <Tabs base={base} active={tab} tabs={[{ id: '', label: 'Overview' }, { id: 'activity', label: 'Activity', count: activities.length }, { id: 'contacts', label: 'Contacts', count: contacts.length }, { id: 'documents', label: 'Documents', count: docs.length }]} />
    {tab === 'activity' ? <ActivityTab clientId={id} items={activities} contacts={contacts} />
      : tab === 'contacts' ? <ContactsTab clientId={id} contacts={contacts} />
      : tab === 'documents' ? <DocumentsTab clientId={id} />
      : <Overview id={id} />}
    {!tab && c.status==='active' && clientSummary(s,c).link && <ActionBar back="clients"><Button variant="primary" onClick={()=>go(clientSummary(s,c).link)}>{clientSummary(s,c).next}</Button></ActionBar>}
    <EditClient open={editing} onClose={() => setEditing(false)} id={id} />
  </>;
}

function Overview({ id }: { id: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === id)!;
  const sum = clientSummary(s, c);
  const proposals = s.proposals.filter(p => p.clientId === id).sort((a, b) => b.updated.localeCompare(a.updated));
  const projects = s.projects.filter(p => p.clientId === id);
  const contact = s.contacts.find(x => x.clientId === id && x.primary) ?? s.contacts.find(x => x.clientId === id);
  const recent = s.activities.filter(a => a.clientId === id && a.kind !== 'system').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const hasWork = proposals.length + projects.length > 0;
  return <div className="detail">
    <div className="stack-lg">
      {c.status === 'archived' ? <Callout title="This client is archived">Their history is kept. Restore them from the ⋯ menu to start new work.</Callout>
        : sum.link ? <div className="next-card"><div><span className="eyebrow">Next step</span><h3>{sum.next}</h3><p>{sum.status}</p></div></div>
        : <div className="card"><div className="card-body stack">
          <div><h3 style={{ fontSize: 16, fontWeight: 600 }}>{hasWork ? `Sell something new to ${c.name}` : `What could you sell to ${c.name}?`}</h3><p className="muted" style={{ marginTop: 2 }}>Optional — the client record stays useful either way.</p></div>
          <div className="row wrap">
            <Button variant="primary" icon={<Compass size={16} />} onClick={() => go(`clients/${id}/discover`)}>Help me find something to sell</Button>
            <Button variant="ghost" icon={<ClipboardList size={16} />} onClick={() => go(`clients/${id}/requirement`)}>I already know what they need</Button>
          </div>
        </div></div>}

      {hasWork && <section><h2 className="section-title">Work</h2><div className="table">
        {projects.map(j => <a key={j.id} href={href(`projects/${j.id}`)} className="table-row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto auto' }}>
          <span className="cell-main"><span><strong>{j.name}</strong><small>Project · started {day(j.created)}</small></span></span>
          {j.stage === 'live' ? <Badge tone={openIssues(j).length ? 'red' : 'green'} dot>{openIssues(j).length ? 'Live · needs attention' : 'Live'}</Badge> : <Badge tone="blue" dot>{projectStageLabel[j.stage]}</Badge>}<ArrowRight size={14} className="subtle" />
        </a>)}
        {proposals.filter(p => !projects.some(j => j.proposalId === p.id)).map(p => <a key={p.id} href={href(`proposals/${p.id}`)} className="table-row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto auto' }}>
          <span className="cell-main"><span><strong>{p.title}</strong><small>Proposal · updated {ago(p.updated)}</small></span></span>
          <Badge tone={proposalStatus[p.status].tone} dot>{proposalStatus[p.status].label}</Badge><ArrowRight size={14} className="subtle" />
        </a>)}
      </div></section>}

      <section><div className="row-between" style={{ marginBottom: 10 }}><h2 className="section-title" style={{ margin: 0 }}>Recent conversations</h2><a className="text-link" href={href(`clients/${id}/activity`)}>{recent.length ? 'View all' : 'Log one'}</a></div>
        {recent.length ? <Card><div className="list">{recent.map(a => <div className="list-item" key={a.id}><span className="tl-icon">{kindIcon[a.kind]}</span><div style={{ minWidth: 0 }}><div className="tl-head"><strong>{a.title}</strong><small>{kindLabel[a.kind]} · {ago(a.date)} · {a.by}</small></div><p className="tl-body">{a.body}</p></div></div>)}</div></Card>
          : <p className="muted">No calls, meetings or notes yet.</p>}
      </section>
    </div>
    <aside className="aside">
      <Card title="Details"><dl className="kv">
        <div><dt>Website</dt><dd>{c.website ? domain(c.website) : '—'}</dd></div><div><dt>Industry</dt><dd>{c.industry || '—'}</dd></div>
        <div><dt>Company size</dt><dd>{c.size || '—'}</dd></div><div><dt>Owner</dt><dd>{c.owner}</dd></div>
      </dl></Card>
      <Card title="Primary contact" action={<a className="text-link" href={href(`clients/${id}/contacts`)}>{contact ? 'All' : 'Add'}</a>}>{contact ? <div className="row" style={{ alignItems: 'flex-start' }}><Avatar name={contact.name} /><div style={{ minWidth: 0 }}><strong style={{ fontWeight: 500 }}>{contact.name}</strong><p className="subtle" style={{ fontSize: 13 }}>{contact.title}</p>{contact.email && <a className="text-link" style={{ fontSize: 13 }} href={`mailto:${contact.email}`}>{contact.email}</a>}</div></div> : <p className="muted">No contacts yet.</p>}</Card>
      {c.description && <Card title="About"><p className="muted" style={{ fontSize: 13.5, whiteSpace: 'pre-wrap' }}>{c.description}</p></Card>}
    </aside>
  </div>;
}

function ActivityTab({ clientId, items, contacts }: { clientId: string; items: Activity[]; contacts: Contact[] }) {
  const [d, setD, clear] = useDraft(`activity-${clientId}`, { kind: 'call' as ActivityKind, title: '', body: '', contactId: '', date: '' });
  const [show, setShow] = useState<'all' | 'conversations'>('all');
  const submit = () => {
    const r = feedback(logActivity({ clientId, kind: d.kind, title: d.title, body: d.body, contactId: d.contactId || undefined, date: d.date ? new Date(d.date).toISOString() : undefined }));
    if (r !== undefined) { clear(); setD({ kind: d.kind, title: '', body: '', contactId: '', date: '' }); }
  };
  const list = items.filter(a => show === 'all' || a.kind !== 'system');
  return <div style={{ maxWidth: 760 }}>
    <div className="composer">
      <div className="row-between"><div className="kind-pills" role="radiogroup" aria-label="Activity type">{(['call', 'meeting', 'email', 'note'] as ActivityKind[]).map(k => <button key={k} role="radio" aria-checked={d.kind === k} className={d.kind === k ? 'on' : ''} onClick={() => setD({ ...d, kind: k })}>{kindIcon[k]}{kindLabel[k]}</button>)}</div>
        <FillDemo onFill={() => setD({ ...d, kind: 'call', title: 'Pricing follow-up', body: 'Discussed the proposal. They like the idea but asked whether a smaller first phase is possible to fit this quarter’s budget.', contactId: contacts[0]?.id ?? '' })} /></div>
      <input className="input" placeholder="Summary, e.g. Pricing follow-up" value={d.title} onChange={e => setD({ ...d, title: e.target.value })} aria-label="Summary" />
      <textarea className="input textarea" placeholder="What was discussed? Decisions, objections, next steps…" value={d.body} onChange={e => setD({ ...d, body: e.target.value })} aria-label="Notes" />
      <div className="row-between"><div className="row wrap">
        {contacts.length > 0 && <select className="input" style={{ width: 'auto', height: 30 }} value={d.contactId} onChange={e => setD({ ...d, contactId: e.target.value })} aria-label="With contact"><option value="">With…</option>{contacts.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}
        <input type="date" className="input" style={{ width: 'auto', height: 30 }} value={d.date} onChange={e => setD({ ...d, date: e.target.value })} aria-label="Date" max={new Date().toISOString().slice(0, 10)} />
      </div><div className="row wrap">{d.kind==='email'&&<Button size="sm" variant="ghost" disabled={!d.title.trim()&&!d.body.trim()} onClick={async()=>{
        const recipient=contacts.find(c=>c.id===d.contactId)?.email??'';
        try{await navigator.clipboard.writeText([recipient&&'To: '+recipient,'Subject: '+d.title,'',d.body].filter((v,i)=>i!==0||v).join('\n'));toast('Email draft copied');}
        catch{toast('Copy the subject and message from the fields above.','info');}
      }}>Copy email draft</Button>}<Button variant="primary" size="sm" onClick={submit} disabled={!d.title.trim() && !d.body.trim()}>Log {kindLabel[d.kind].toLowerCase()}</Button></div></div>
    </div>
    <div className="row-between" style={{ marginBottom: 14 }}><h2 className="section-title" style={{ margin: 0 }}>Timeline</h2><select className="input" style={{ width: 'auto', height: 30 }} value={show} onChange={e => setShow(e.target.value as typeof show)} aria-label="Filter timeline"><option value="all">Everything</option><option value="conversations">Conversations only</option></select></div>
    {list.length ? <div className="timeline">{list.map(a => { const who = a.contactName ?? contacts.find(x => x.id === a.contactId)?.name; return <div className="tl-item" key={a.id}>
      <span className="tl-icon">{kindIcon[a.kind]}</span>
      <div><div className="tl-head"><strong>{a.title}</strong><small>{kindLabel[a.kind]}{who ? ` with ${who}` : ''} · {day(a.date)} · {a.by}</small>{a.proposalId && <a className="text-link" style={{ fontSize: 12.5 }} href={href(`proposals/${a.proposalId}`)}>Proposal</a>}</div>{a.body && <p className="tl-body">{a.body}</p>}</div>
    </div>; })}</div> : <Empty title="No activity yet">Log calls, meetings and emails so anyone on your team can pick up the conversation.</Empty>}
  </div>;
}

function ContactsTab({ clientId, contacts }: { clientId: string; contacts: Contact[] }) {
  const [draft, setDraft] = useDraft(`contact-${clientId}`, { c: null as Contact | null });
  const edit = draft.c; const setEdit = (c: Contact | null | ((x: Contact | null) => Contact | null)) => setDraft(d => ({ c: typeof c === 'function' ? c(d.c) : c }));
  const [err, setErr] = useState<Record<string, string>>({});
  const blank = (): Contact => ({ id: uid('ct'), clientId, name: '', title: '', email: '', phone: '', primary: contacts.length === 0 });
  const save = () => {
    if (!edit) return; const e: Record<string, string> = {};
    if (!edit.name.trim()) e.name = 'Name is required.'; if (edit.email && !validEmail(edit.email)) e.email = 'Enter a valid email.';
    setErr(e); if (Object.keys(e).length) return;
    if (feedback(saveContact(edit))) setEdit(null);
  };
  return <>
    <div className="row-between" style={{ marginBottom: 14 }}><p className="muted">People you work with at this client.</p><Button variant="primary" icon={<Plus size={15} />} onClick={() => { setErr({}); setEdit(blank()); }}>Add contact</Button></div>
    {contacts.length ? <div className="table">{contacts.map(x => <div key={x.id} className="table-row" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1.5fr) minmax(0,1fr) auto' }}>
      <span className="cell-main"><Avatar name={x.name} /><span><strong>{x.name} {x.primary && <Badge tone="blue">Primary</Badge>}</strong><small>{x.title || '—'}</small></span></span>
      <span className="cell-muted">{x.email ? <a className="text-link" href={`mailto:${x.email}`}>{x.email}</a> : '—'}</span><span className="cell-muted">{x.phone || '—'}</span>
      <Menu trigger={open => <button className="icon-btn" aria-label={`Actions for ${x.name}`} onClick={open}><MoreHorizontal size={16} /></button>} items={[
        { label: 'Edit', icon: <Pencil size={15} />, onSelect: () => { setErr({}); setEdit({ ...x }); } },
        ...(!x.primary ? [{ label: 'Make primary', icon: <Star size={15} />, onSelect: () => feedback(saveContact({ ...x, primary: true })) }] : []),
        { label: 'Remove', danger: true, icon: <Trash2 size={15} />, onSelect: () => { removeContact(x.id); toast(`${x.name} removed`); } },
      ]} />
    </div>)}</div> : <div className="card"><Empty icon={<Users size={20} />} title="No contacts yet">Add the people you speak to — decision makers, day-to-day contacts and technical owners.</Empty></div>}
    <Modal open={Boolean(edit)} onClose={() => setEdit(null)} title={edit && contacts.some(x => x.id === edit.id) ? 'Edit contact' : 'Add contact'}
      footer={<><span className="grow"><FillDemo onFill={() => setEdit(e => e && { ...e, name: 'Priya Desai', title: 'Marketing manager', email: 'priya@client.example', phone: '+1 555 0142' })} /></span><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" onClick={save}>Save contact</Button></>}>
      {edit && <form className="stack" onSubmit={e => { e.preventDefault(); save(); }}>
        <div className="grid-2"><Input label="Name" value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} error={err.name} /><Input label="Job title" optional value={edit.title} onChange={e => setEdit({ ...edit, title: e.target.value })} /></div>
        <div className="grid-2"><Input label="Email" optional type="email" value={edit.email} onChange={e => setEdit({ ...edit, email: e.target.value })} error={err.email} /><Input label="Phone" optional value={edit.phone} onChange={e => setEdit({ ...edit, phone: e.target.value })} /></div>
        <label className="check"><input type="checkbox" checked={edit.primary} onChange={e => setEdit({ ...edit, primary: e.target.checked })} />Primary contact</label>
        <button type="submit" hidden />
      </form>}
    </Modal>
  </>;
}

function DocumentsTab({ clientId }: { clientId: string }) {
  const s = useStore(); const docs = s.documents.filter(d => d.clientId === clientId).sort((a, b) => b.added.localeCompare(a.added));
  const input = useRef<HTMLInputElement>(null); const [paste, setPaste] = useState(false); const [p, setP] = useState({ name: '', text: '' });
  const upload = async (files: FileList | null) => { if (!files?.length) return; const added = await addDocuments(clientId, files); const bad = added.filter(d => !d.readable).length; toast(bad ? `${added.length} added — ${bad} couldn’t be read (text files only)` : `${added.length} document${added.length > 1 ? 's' : ''} added`, bad ? 'info' : 'success'); };
  const savePaste = async () => { if (!p.text.trim()) return toast('Paste some text first.', 'error'); await addDocuments(clientId, [new File([p.text], (p.name.trim() || 'Requirement notes') + '.txt', { type: 'text/plain' })], 'requirement'); setPaste(false); setP({ name: '', text: '' }); toast('Requirement saved'); };
  return <>
    <div className="row-between" style={{ marginBottom: 14 }}><p className="muted">Requirements, transcripts and reference material. Text is used when finding opportunities.</p>
      <div className="row"><Button variant="ghost" onClick={() => setPaste(true)}>Paste text</Button><Button variant="primary" icon={<Upload size={15} />} onClick={() => input.current?.click()}>Upload</Button></div>
      <input ref={input} type="file" multiple hidden onChange={e => { void upload(e.target.files); e.target.value = ''; }} /></div>
    {docs.length ? <div className="table">{docs.map(d => <div key={d.id} className="table-row" style={{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1.4fr) 100px auto' }}>
      <span className="cell-main"><span className="co-logo"><FileText size={15} /></span><span style={{ minWidth: 0 }}><strong>{d.name}</strong><small>{d.readable ? d.text.slice(0, 90) : 'Not readable'}</small></span></span>
      <span>{d.readable ? <Badge tone="green">Text extracted</Badge> : <Badge tone="amber">Couldn’t read — text files only</Badge>}</span>
      <span className="cell-muted">{day(d.added)}</span>
      <button className="icon-btn" aria-label={`Remove ${d.name}`} onClick={() => { removeDocument(d.id); toast('Document removed'); }}><Trash2 size={15} /></button>
    </div>)}</div> : <div className="card"><Empty icon={<FileText size={20} />} title="No documents">Upload briefs, meeting transcripts (.txt, .md, .vtt) or paste a requirement.</Empty></div>}
    <Modal open={paste} onClose={() => setPaste(false)} title="Paste requirement or notes" footer={<><span className="grow"><FillDemo onFill={() => setP({ name: 'Call transcript', text: 'Client: we get maybe 300 emails a month asking which rug size fits a room. Our two staff answer them by hand. We use Shopify. We tried a generic chat widget but it made things up.' })} /></span><Button variant="ghost" onClick={() => setPaste(false)}>Cancel</Button><Button variant="primary" onClick={() => void savePaste()}>Save</Button></>}>
      <Input label="Title" optional value={p.name} onChange={e => setP({ ...p, name: e.target.value })} placeholder="Requirement notes" />
      <Textarea label="Text" value={p.text} onChange={e => setP({ ...p, text: e.target.value })} rows={8} />
    </Modal>
  </>;
}

function EditClient({ open, onClose, id }: { open: boolean; onClose: () => void; id: string }) {
  const s = useStore(); const c = s.clients.find(x => x.id === id)!;
  const [f, setF] = useState(c); const [err, setErr] = useState('');
  const [prev, setPrev] = useState(open); if (open !== prev) { setPrev(open); if (open) { setF(c); setErr(''); } }
  const save = () => { if (!validUrl(f.website)) return setErr('Enter a valid website.'); const r = updateClient(id, { name: f.name, website: f.website, industry: f.industry, size: f.size, description: f.description }); if (!r.ok) return setErr(r.error); toast('Client updated'); onClose(); };
  return <Modal open={open} onClose={onClose} title="Edit client" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save changes</Button></>}>
    {err && <Callout tone="error">{err}</Callout>}
    <Input label="Company name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    <div className="grid-2"><Input label="Website" optional value={f.website} onChange={e => setF({ ...f, website: e.target.value })} /><Select label="Industry" optional value={f.industry} onChange={e => setF({ ...f, industry: e.target.value })} options={industries} /></div>
    <Input label="Company size" optional value={f.size} onChange={e => setF({ ...f, size: e.target.value })} placeholder="e.g. 20–50" />
    <Textarea label="About" optional value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
  </Modal>;
}
