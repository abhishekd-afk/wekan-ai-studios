import { useRef, useState } from 'react';
import { ArrowLeft, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { getStore, useStore } from '../lib/store';
import { go } from '../lib/router';
import { addClient, findDuplicate } from '../lib/actions';
import { domain, normalName, validEmail, validUrl } from '../lib/format';
import { Button, FillDemo, PageHeader, feedback, toast, useDraft } from '../ui';
import { demoProfiles } from './Clients';

/* ---------- Add a client: one question per screen ---------- */
const QS: { k: 'name' | 'website' | 'contact'; q: string; hint: string; ph?: string; optional?: boolean }[] = [
  { k: 'name', q: 'What’s the client’s company name?', hint: 'The name you use with them is fine.', ph: 'e.g. Oak & Ember Home' },
  { k: 'website', q: 'What’s their website?', hint: 'We use it to understand the business. You can skip this.', ph: 'oakandember.com', optional: true },
  { k: 'contact', q: 'Who is your main contact there?', hint: 'Optional — you can add contacts later.', optional: true },
];

export function AddClientWizard() {
  const [f, setF, clear] = useDraft('add-client-wizard', { i: 0, name: '', website: '', contactName: '', contactEmail: '', contactTitle: '', industry: '', description: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const q = QS[f.i]; const dup = f.name.trim().length > 1 || domain(f.website) ? findDuplicate(f.name, f.website) : undefined;
  const fill = () => { const d = demoProfiles.find(x => !findDuplicate(x.name, x.website)); if (!d) return toast('All demo businesses are already added — type your own.', 'info'); setF({ ...f, name: d.name, website: d.website, contactName: d.contactName, contactEmail: d.contactEmail, contactTitle: d.contactTitle, industry: d.industry, description: d.description }); };
  const next = () => {
    setErr('');
    if (q.k === 'name' && !f.name.trim()) return setErr('Enter the company name.');
    if (q.k === 'website' && !validUrl(f.website)) return setErr('Enter a website like example.com, or leave it blank.');
    if (q.k === 'contact' && f.contactEmail && !validEmail(f.contactEmail)) return setErr('Enter a valid email, or leave it blank.');
    if (dup) return setErr(`${dup.name} is already a client.`);
    if (f.i < QS.length - 1) return setF({ ...f, i: f.i + 1 });
    if (busy) return; setBusy(true);
    const website = f.website.trim() && !/^https?:\/\//.test(f.website.trim()) ? `https://${f.website.trim()}` : f.website.trim();
    const id = feedback(addClient({ name: f.name, website, industry: f.industry, size: '', description: f.description }, { name: f.contactName, email: f.contactEmail, title: f.contactTitle }));
    setBusy(false); if (id) { clear(); go(`clients/${id}`); }
  };
  return <>
    <div className="step">
      <div className="step-kicker"><span className="pill">Add a client · <b>{f.i + 1} of {QS.length}</b></span><span className="step-dots">{QS.map((_, n) => <i key={n} className={n === f.i ? 'on' : n < f.i ? 'done' : ''} />)}</span><FillDemo onFill={fill} /></div>
      <header><h1>{q.q}</h1><p className="lede">{q.hint}</p></header>
      <form onSubmit={e => { e.preventDefault(); next(); }} className="stack">
        {q.k === 'name' && <input className="input" style={{ height: 48, fontSize: 17 }} autoFocus value={f.name} placeholder={q.ph} onChange={e => { setF({ ...f, name: e.target.value }); setErr(''); }} aria-label="Company name" />}
        {q.k === 'website' && <input className="input" style={{ height: 48, fontSize: 17 }} autoFocus value={f.website} placeholder={q.ph} onChange={e => { setF({ ...f, website: e.target.value }); setErr(''); }} aria-label="Website" />}
        {q.k === 'contact' && <div className="grid-2"><input className="input" autoFocus value={f.contactName} placeholder="Name" onChange={e => setF({ ...f, contactName: e.target.value })} aria-label="Contact name" />
          <input className="input" value={f.contactTitle} placeholder="Job title" onChange={e => setF({ ...f, contactTitle: e.target.value })} aria-label="Job title" />
          <input className="input" style={{ gridColumn: '1 / -1' }} value={f.contactEmail} placeholder="Email" onChange={e => setF({ ...f, contactEmail: e.target.value })} aria-label="Contact email" /></div>}
        {dup && <div className="item" style={{ border: '1px solid #fde68a', background: 'var(--amber-soft)', borderRadius: 12 }}><div className="item-text"><strong>{dup.name} is already a client</strong><small>Open the existing record to keep its history in one place.</small></div><Button size="sm" onClick={() => { clear(); go(`clients/${dup.id}`); }}>Open {dup.name}</Button></div>}
        {err && !dup && <p className="field-error" role="alert">{err}</p>}
        <button type="submit" hidden />
      </form>
    </div>
    <div className="actionbar"><div className="actionbar-inner">
      <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => f.i ? setF({ ...f, i: f.i - 1 }) : (clear(), go('clients'))}>{f.i ? 'Back' : 'Cancel'}</Button>
      <span className="grow">{q.optional && f.i < QS.length - 1 && <button className="helpbtn" onClick={() => setF({ ...f, i: f.i + 1, ...(q.k === 'website' ? { website: '' } : {}) })}>Skip</button>}</span>
      <Button variant="primary" size="lg" loading={busy} disabled={Boolean(dup)} onClick={next}>{f.i < QS.length - 1 ? 'Continue' : 'Save client'}</Button></div></div>
  </>;
}

/* ---------- Bulk import (CSV or XLSX) ---------- */
type Row = { line: number; name: string; website: string; contact: string; email: string; title: string; industry: string; status: 'valid' | 'incomplete' | 'invalid' | 'duplicate'; reason: string };
const SAMPLE = `Company name,Website,Contact name,Contact email,Job title,Industry
Peak Physio,peakphysio.example,Sam Patel,sam@peakphysio.example,Practice manager,Healthcare
Ledgerline Bookkeeping,ledgerline.example,Hana Ito,hana@ledgerline.example,Founder,Professional services
Northwind Supply,northwindsupply.example,Rosa Diaz,rosa@northwindsupply.example,Sales operations lead,Manufacturing
Copperleaf Cafe,,,,,Hospitality
Bloom & Co.,bloomandco.example,Elena Park,elena@bloomandco.example,Head of E-commerce,Retail · Shopify
,missingname.example,Jo Smith,jo@missingname.example,,Retail
Brightwave Solar,brightwave solar,Leo Grant,leo-at-brightwave,Owner,Energy`;
const download = (name: string, text: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click(); };

export function csvParse(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
/** Minimal XLSX reader: first worksheet only, using the browser's built-in deflate decoder. */
async function xlsxRows(buf: ArrayBuffer): Promise<string[][]> {
  const v = new DataView(buf); const files: Record<string, Uint8Array> = {};
  let eocd = buf.byteLength - 22; while (eocd > 0 && v.getUint32(eocd, true) !== 0x06054b50) eocd--;
  let off = v.getUint32(eocd + 16, true); const n = v.getUint16(eocd + 10, true);
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(off + 10, true), csize = v.getUint32(off + 20, true), nlen = v.getUint16(off + 28, true), xlen = v.getUint16(off + 30, true), clen = v.getUint16(off + 32, true), loc = v.getUint32(off + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, off + 46, nlen)); off += 46 + nlen + xlen + clen;
    if (!/^xl\/(sharedStrings\.xml|worksheets\/sheet1\.xml)$/.test(name)) continue;
    const start = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true); const data = new Uint8Array(buf, start, csize);
    files[name] = method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  const xml = (k: string) => files[k] ? new DOMParser().parseFromString(new TextDecoder().decode(files[k]), 'application/xml') : null;
  const ss = [...(xml('xl/sharedStrings.xml')?.getElementsByTagName('si') ?? [])].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent ?? '').join(''));
  const sheet = xml('xl/worksheets/sheet1.xml'); if (!sheet) throw new Error('No worksheet found');
  return [...sheet.getElementsByTagName('row')].map(r => { const out: string[] = []; for (const cEl of [...r.getElementsByTagName('c')]) {
    const col = (cEl.getAttribute('r') ?? 'A').replace(/\d+/g, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    const val = cEl.getElementsByTagName('v')[0]?.textContent ?? cEl.getElementsByTagName('t')[0]?.textContent ?? '';
    out[col] = cEl.getAttribute('t') === 's' ? ss[Number(val)] ?? '' : val; } return Array.from(out, x => x ?? ''); }).filter(r => r.some(x => String(x).trim()));
}
const FIELDS: [keyof Row, RegExp][] = [['name', /company|client|business|organi[sz]ation|^name$/i], ['website', /web|url|domain|site/i], ['contact', /contact( name)?$|^contact|person|full name/i], ['email', /e-?mail/i], ['title', /title|role|position/i], ['industry', /industry|sector/i]];

export function classify(table: string[][]) {
  const [head, ...body] = table; if (!head) return { rows: [] as Row[], missing: ['Company name'] };
  const map: Partial<Record<keyof Row, number>> = {};
  head.forEach((h, i) => { const f = FIELDS.find(([k, re]) => map[k] === undefined && re.test(h.trim()) && !(k === 'contact' && /e-?mail/i.test(h))); if (f) map[f[0]] = i; });
  if (map.name === undefined) return { rows: [] as Row[], missing: ['Company name'] };
  const seen = new Set<string>();
  const rows = body.map((r, i): Row => {
    const g = (k: keyof Row) => (map[k] !== undefined ? String(r[map[k]!] ?? '').trim() : '');
    const row: Row = { line: i + 2, name: g('name'), website: g('website'), contact: g('contact'), email: g('email'), title: g('title'), industry: g('industry'), status: 'valid', reason: '' };
    const key = normalName(row.name); const dom = domain(row.website);
    if (!row.name) return { ...row, status: 'invalid', reason: 'Missing company name' };
    if (row.website && !validUrl(row.website)) return { ...row, status: 'invalid', reason: 'Website isn’t a valid address' };
    if (row.email && !validEmail(row.email)) return { ...row, status: 'invalid', reason: 'Email isn’t valid' };
    const existing = findDuplicate(row.name, row.website);
    if (existing) return { ...row, status: 'duplicate', reason: `Already a client (${existing.name}) — not changed` };
    if (seen.has(key) || (dom && seen.has(dom))) return { ...row, status: 'duplicate', reason: 'Appears twice in this file' };
    seen.add(key); if (dom) seen.add(dom);
    if (!row.website && !row.contact) return { ...row, status: 'incomplete', reason: 'No website or contact — imported, add details later' };
    return row;
  });
  return { rows, missing: [] as string[] };
}

export function ImportClients() {
  const s = useStore(); const input = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Row[] | null>(null); const [file, setFile] = useState(''); const [err, setErr] = useState(''); const [result, setResult] = useState<{ added: number; skipped: Row[] } | null>(null);
  const load = (name: string, table: string[][]) => { const r = classify(table); setFile(name); setResult(null); if (r.missing.length) { setRows(null); setErr(`We couldn’t find a “Company name” column in ${name}. Download the sample to see the expected columns.`); } else { setErr(''); setRows(r.rows); } };
  const open = async (f: File) => {
    try {
      if (/\.csv$/i.test(f.name) || f.type === 'text/csv') load(f.name, csvParse(await f.text()));
      else if (/\.xlsx$/i.test(f.name)) load(f.name, await xlsxRows(await f.arrayBuffer()));
      else setErr('Upload a .csv or .xlsx file.');
    } catch { setErr(`We couldn’t read ${f.name}. Save it as CSV and try again.`); }
  };
  const count = (st: Row['status']) => rows?.filter(r => r.status === st).length ?? 0;
  const importable = rows?.filter(r => r.status === 'valid' || r.status === 'incomplete') ?? [];
  const confirm = () => {
    let added = 0; const skipped = rows!.filter(r => r.status === 'invalid' || r.status === 'duplicate');
    for (const r of importable) { const res = addClient({ name: r.name, website: r.website && !/^https?:\/\//.test(r.website) ? `https://${r.website}` : r.website, industry: r.industry, size: '', description: '' }, { name: r.contact, email: r.email, title: r.title }); if (res.ok) added++; else skipped.push({ ...r, status: 'duplicate', reason: res.error }); }
    setResult({ added, skipped }); setRows(null); toast(`${added} client${added === 1 ? '' : 's'} imported`);
  };
  const tone: Record<Row['status'], string> = { valid: 'fact', incomplete: 'prepared', invalid: 'assume', duplicate: 'tag-plain' };
  void s;
  return <div style={{ maxWidth: 920, paddingBottom: 80 }}>
    <PageHeader crumbs={[{ label: 'Clients', to: 'clients' }, { label: 'Import' }]} title="Import clients" description="Bring in your existing client list from a spreadsheet. Existing clients are never overwritten." />
    {!rows && !result && <div className="hero-card">
      <div className="row wrap"><Button variant="primary" icon={<Upload size={15} />} onClick={() => input.current?.click()}>Upload CSV or Excel</Button>
        <Button variant="secondary" icon={<Download size={15} />} onClick={() => download('agency-kit-client-import-sample.csv', SAMPLE)}>Download sample file</Button>
        <FillDemo onFill={() => load('sample-clients.csv', csvParse(SAMPLE))} /></div>
      <input ref={input} type="file" hidden accept=".csv,.xlsx" onChange={e => { const f = e.target.files?.[0]; if (f) void open(f); e.target.value = ''; }} />
      <small className="muted">Columns we recognise: Company name (required), Website, Contact name, Contact email, Job title, Industry. Column order doesn’t matter.</small>
      {err && <p className="field-error" role="alert">{err}</p>}</div>}
    {rows && <div className="stack">
      <div className="row wrap"><FileSpreadsheet size={16} /><strong>{file}</strong><span className="fact">{count('valid')} ready</span><span className="prepared">{count('incomplete')} incomplete</span><span className="assume">{count('invalid')} invalid</span><span className="tag-plain">{count('duplicate')} duplicates</span></div>
      <div className="table"><div className="table-row table-head" style={{ gridTemplateColumns: '50px minmax(0,1.4fr) minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.6fr)' }}><span>Row</span><span>Company</span><span>Website</span><span>Contact</span><span>Status</span></div>
        {rows.map(r => <div key={r.line} className="table-row" style={{ gridTemplateColumns: '50px minmax(0,1.4fr) minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.6fr)' }}><span className="muted">{r.line}</span><span>{r.name || <em className="muted">missing</em>}</span><span className="cell-muted">{r.website || '—'}</span><span className="cell-muted">{r.contact || '—'}</span><span><span className={tone[r.status]}>{r.status}</span> <small className="muted">{r.reason}</small></span></div>)}</div>
      <div className="row"><Button variant="primary" disabled={!importable.length} onClick={confirm}>Import {importable.length} client{importable.length === 1 ? '' : 's'}</Button><Button variant="ghost" onClick={() => setRows(null)}>Choose a different file</Button></div></div>}
    {result && <div className="hero-card"><strong>{result.added} client{result.added === 1 ? '' : 's'} imported</strong>
      {result.skipped.length > 0 && <><span className="muted">{result.skipped.length} row{result.skipped.length === 1 ? '' : 's'} skipped: duplicates were left as they are; invalid rows can be fixed in the file and imported again. Nothing already in Agency Kit was changed.</span>
        <Button variant="secondary" size="sm" style={{ justifySelf: 'start' }} icon={<Download size={14} />} onClick={() => download('skipped-rows.csv', ['Row,Company,Reason', ...result.skipped.map(r => `${r.line},"${r.name}","${r.reason}"`)].join('\n'))}>Download skipped rows</Button></>}
      <div className="row"><Button variant="primary" onClick={() => go('clients')}>View clients</Button><Button variant="ghost" onClick={() => setResult(null)}>Import more</Button></div></div>}
  </div>;
}

/** Lightweight export of client information (no proposal economics). */
export function exportClients() {
  const s = getStore(); const esc = (v: string) => `"${(v ?? '').replace(/"/g, '""')}"`;
  const rows = s.clients.filter(c => c.orgId === s.session.orgId).map(c => { const k = s.contacts.find(x => x.clientId === c.id && x.primary) ?? s.contacts.find(x => x.clientId === c.id); return [c.name, c.website, k?.name ?? '', k?.email ?? '', k?.title ?? '', c.industry, c.status].map(esc).join(','); });
  download('clients.csv', ['Company name,Website,Contact name,Contact email,Job title,Industry,Status', ...rows].join('\n')); toast(`${rows.length} clients exported`);
}
