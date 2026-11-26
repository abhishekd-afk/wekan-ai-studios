import { cloneElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Box, BriefcaseBusiness, Check, ChevronRight, CircleHelp, Code2, HeartPulse, Layers3, Truck, X } from 'lucide-react';
import type { Client, Template } from './model';
import { status } from './domain';

export function Logo() {
  return <span className="brand-mark"><Layers3 size={21} strokeWidth={2.15}/></span>;
}

export function ClientIcon({ client, small = false }: { client: Client; small?: boolean }) {
  const Icon = client.id === 'acme' ? Truck : client.id === 'lumen' ? HeartPulse : client.id === 'nova' ? Code2 : BriefcaseBusiness;
  return <span className={`client-icon ${client.color} ${small ? 'small' : ''}`}><Icon size={small ? 17 : 23}/></span>;
}

export function Status({ client }: { client: Client }) {
  const value = status(client);
  const style = ({ 'Solution ready':'blue', 'Review required':'orange', 'Approved':'green', 'Discovery':'purple', 'Closed':'gray', 'Deferred':'gray', 'In execution':'blue', 'In discussion':'orange', 'Live':'green' })[value];
  return <span className={`status ${style}`}><span/>{value}</span>;
}

export function Badge({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Panel({ title, detail, action, children }: { title?: ReactNode; detail?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return <section className="panel">{(title || action) && <div className="panel-heading"><div>{title && <h2>{title}</h2>}{detail && <p>{detail}</p>}</div>{action}</div>}{children}</section>;
}

export function Note({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  const Icon = tone === 'success' ? Check : CircleHelp;
  return <div className={`note ${tone}`}><Icon size={17}/><div>{children}</div></div>;
}

export function Field({ label, children, hint }: { label: string; children: ReactElement<{ id?: string; 'aria-describedby'?: string }>; hint?: string }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>
    {cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
    {hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>;
}

export function Modal({ title, subtitle, onClose, wide = false, children }: { title: string; subtitle?: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className={wide ? 'modal wide' : 'modal'} aria-labelledby="dialog-heading" onCancel={event => {event.preventDefault(); onClose();}} onClick={event => {if(event.target === ref.current) onClose();}}>
    <div className="dialog-inner"><header className="dialog-header"><div><h2 id="dialog-heading">{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20}/></button></header>{children}</div>
  </dialog>;
}

export function TemplateCard({ template, action }: { template: Template; action?: ReactNode }) {
  return <article className="asset-card"><div className="asset-top"><span className="tile-icon"><Box size={19}/></span><Badge tone={template.mode === 'one-click' ? 'green' : 'gray'}>{template.mode === 'one-click' ? 'One-click simulation' : 'Configurable'}</Badge></div>
    <h3>{template.name}</h3><p>{template.description}</p>
    <div className="asset-footer"><span>{template.integrations.join(', ') || 'No integration specified'}</span>{action}</div>
  </article>;
}

export function Crumb({ labels, first }: { labels: string[]; first?: () => void }) {
  return <div className="crumb">{labels.map((label,index) => <span key={label}>{index > 0 && <ChevronRight size={13}/>}
    {index === 0 && first ? <button className="text-control" onClick={first}>{label}</button> : <span>{label}</span>}</span>)}</div>;
}

export function downloadText(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url; link.download = `${name}.txt`; link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

export function PrintDocument({ title, content, children }: { title: string; content: string; children?: ReactNode }) {
  const [copy, setCopy] = useState('');
  return <><div className="document-actions no-print"><button className="btn" onClick={async () => {
    try { await navigator.clipboard.writeText(content); setCopy('Copied'); }
    catch {setCopy('Clipboard unavailable. Download the text instead.');}
  }}>{copy === 'Copied' ? 'Copied' : 'Copy text'}</button>
    <button className="btn" onClick={() => downloadText(title,content)}>Download text</button><button className="btn" onClick={() => window.print()}>Print / save PDF</button>{children}
    {copy && copy !== 'Copied' && <small role="status">{copy}</small>}</div><pre className="print-only">{content}</pre></>;
}

