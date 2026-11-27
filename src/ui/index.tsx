import { useEffect, useId, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, ChevronDown, Info, Loader2, TriangleAlert, X } from 'lucide-react';
import { href, parse } from '../lib/router';
import { initials } from '../lib/format';

/* ---------- Buttons & links ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' | 'lg'; loading?: boolean; icon?: ReactNode };
export function Button({ variant = 'secondary', size = 'md', loading, icon, children, className = '', disabled, ...rest }: BtnProps) {
  return <button type="button" className={`btn btn-${variant} btn-${size} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
    {loading ? <Loader2 className="spin" size={14} /> : icon}{children}
  </button>;
}
export function Link({ to, children, className = '', ...rest }: { to: string; children: ReactNode; className?: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={href(to)} className={className} {...rest}>{children}</a>;
}
export function ButtonLink({ to, variant = 'secondary', size = 'md', icon, children }: { to: string; variant?: BtnProps['variant']; size?: BtnProps['size']; icon?: ReactNode; children: ReactNode }) {
  return <a href={href(to)} className={`btn btn-${variant} btn-${size}`}>{icon}{children}</a>;
}

/* ---------- Form ---------- */
export function Field({ label, hint, error, optional, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; optional?: boolean; children: ReactNode; htmlFor?: string }) {
  return <div className={`field ${error ? 'has-error' : ''}`}>
    <label htmlFor={htmlFor}>{label}{optional && <span className="optional">Optional</span>}</label>
    {children}
    {error ? <p className="field-error" role="alert">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
  </div>;
}
type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string; optional?: boolean; prefix?: string; suffix?: string };
export function Input({ label, hint, error, optional, prefix, suffix, id, ...rest }: InputProps) {
  const auto = useId(); const fid = id ?? auto;
  return <Field label={label} hint={hint} error={error} optional={optional} htmlFor={fid}>
    <div className={`input-wrap ${prefix ? 'has-prefix' : ''} ${suffix ? 'has-suffix' : ''}`}>
      {prefix && <span className="affix">{prefix}</span>}
      <input id={fid} className="input" aria-invalid={Boolean(error) || undefined} {...rest} />
      {suffix && <span className="affix affix-r">{suffix}</span>}
    </div>
  </Field>;
}
export function Textarea({ label, hint, error, optional, id, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode; error?: string; optional?: boolean }) {
  const auto = useId(); const fid = id ?? auto;
  return <Field label={label} hint={hint} error={error} optional={optional} htmlFor={fid}><textarea id={fid} className="input textarea" {...rest} /></Field>;
}
export function Select({ label, options, optional, hint, id, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: (string | { value: string; label: string })[]; optional?: boolean; hint?: ReactNode }) {
  const auto = useId(); const fid = id ?? auto;
  return <Field label={label} optional={optional} hint={hint} htmlFor={fid}>
    <div className="select-wrap"><select id={fid} className="input" {...rest}>
      {options.map(o => typeof o === 'string' ? <option key={o} value={o}>{o || 'Select…'}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
    </select><ChevronDown size={14} className="select-icon" /></div>
  </Field>;
}
export function Choice<T extends string>({ value, onChange, options, name, columns }: { value: T | ''; onChange: (v: T) => void; options: { value: T; label: string; description?: string; icon?: ReactNode }[]; name: string; columns?: number }) {
  return <div className="choices" role="radiogroup" aria-label={name} style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` } : undefined}>
    {options.map(o => <button type="button" role="radio" aria-checked={value === o.value} key={o.value} className={`choice ${value === o.value ? 'selected' : ''}`} onClick={() => onChange(o.value)}>
      {o.icon && <span className="choice-icon">{o.icon}</span>}
      <span><strong>{o.label}</strong>{o.description && <small>{o.description}</small>}</span>
    </button>)}
  </div>;
}
export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return <label className="toggle-row"><span><strong>{label}</strong>{description && <small>{description}</small>}</span>
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}><span /></button>
  </label>;
}

/* ---------- Surfaces ---------- */
export const Card = ({ children, className = '', title, action, pad = true }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode; pad?: boolean }) =>
  <section className={`card ${className}`}>{(title || action) && <header className="card-head"><h3>{title}</h3>{action}</header>}<div className={pad ? 'card-body' : ''}>{children}</div></section>;
export const Badge = ({ tone = 'gray', children, dot }: { tone?: string; children: ReactNode; dot?: boolean }) => <span className={`badge badge-${tone}`}>{dot && <i className="dot" />}{children}</span>;
export function Callout({ tone = 'info', title, children, action }: { tone?: 'info' | 'warning' | 'error' | 'success'; title?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  const Icon = tone === 'success' ? Check : tone === 'info' ? Info : TriangleAlert;
  return <div className={`callout callout-${tone}`} role={tone === 'error' ? 'alert' : undefined}><Icon size={16} className="callout-icon" /><div className="callout-body">{title && <strong>{title}</strong>}{children && <div>{children}</div>}</div>{action && <div className="callout-action">{action}</div>}</div>;
}
export function Empty({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="empty">{icon && <div className="empty-icon">{icon}</div>}<h3>{title}</h3>{children && <p>{children}</p>}{action && <div className="empty-action">{action}</div>}</div>;
}
export const Avatar = ({ name, size = 28 }: { name: string; size?: number }) => {
  const hue = [...name].reduce((h, c) => h + c.charCodeAt(0), 0) % 360;
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4, background: `hsl(${hue} 60% 92%)`, color: `hsl(${hue} 45% 32%)` }}>{initials(name)}</span>;
};
export const Stat = ({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'good' | 'bad' }) =>
  <div className={`stat ${tone ? 'stat-' + tone : ''}`}><span className="stat-label">{label}</span><span className="stat-value">{value}</span>{sub && <span className="stat-sub">{sub}</span>}</div>;
export const Simulated = ({ children = 'Simulated' }: { children?: ReactNode }) => <span className="sim-tag" title="This prototype does not contact an external service">{children}</span>;

export function Tabs({ tabs, active, base }: { tabs: { id: string; label: string; count?: number; dot?: boolean }[]; active: string; base: string }) {
  return <nav className="tabs" aria-label="Sections">{tabs.map(t => <a key={t.id} href={href(t.id ? `${base}/${t.id}` : base)} className={`tab ${active === t.id ? 'active' : ''}`} aria-current={active === t.id ? 'page' : undefined}>
    {t.label}{t.count !== undefined && <span className="tab-count">{t.count}</span>}{t.dot && <i className="tab-dot" aria-label="needs attention" />}
  </a>)}</nav>;
}
export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return <div className="segmented" role="tablist">{options.map(o => <button key={o.value} role="tab" type="button" aria-selected={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}{o.count !== undefined && <span>{o.count}</span>}</button>)}</div>;
}

/* ---------- Overlays ---------- */
export function Modal({ open, onClose, title, description, children, footer, wide }: { open: boolean; onClose: () => void; title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if(e.key!=='Tab'||!ref.current)return;
      const controls=Array.from(ref.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled):not([type=hidden]),textarea:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')).filter(el=>el.getClientRects().length);
      const first=controls[0], last=controls.at(-1);
      if(e.shiftKey&&(document.activeElement===first||!ref.current.contains(document.activeElement))){e.preventDefault();last?.focus();}
      else if(!e.shiftKey&&(document.activeElement===last||!ref.current.contains(document.activeElement))){e.preventDefault();first?.focus();}
    };
    addEventListener('keydown', onKey);
    const timer=setTimeout(() => ref.current?.querySelector<HTMLElement>('input:not([type=hidden]),textarea,select,button.btn-primary,button')?.focus(), 30);
    return () => { clearTimeout(timer); removeEventListener('keydown', onKey); prev?.focus(); };
  }, [open]);
  if (!open) return null;
  return <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
      <header className="modal-head"><div><h2>{title}</h2>{description && <p>{description}</p>}</div><button className="icon-btn" aria-label="Close" onClick={onClose}><X size={16} /></button></header>
      <div className="modal-body">{children}</div>
      {footer && <footer className="modal-foot">{footer}</footer>}
    </div>
  </div>;
}
export function Menu({ trigger, items, align = 'right' }: { trigger: (open: () => void, isOpen: boolean) => ReactNode; items: ({ label: string; onSelect: () => void; icon?: ReactNode; danger?: boolean; hint?: string } | 'sep')[]; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('mousedown', close); addEventListener('keydown', key);
    return () => { removeEventListener('mousedown', close); removeEventListener('keydown', key); };
  }, [open]);
  return <div className="menu-wrap" ref={ref}>{trigger(() => setOpen(o => !o), open)}
    {open && <div className={`menu menu-${align}`} role="menu">{items.map((it, i) => it === 'sep' ? <hr key={i} /> :
      <button key={i} role="menuitem" className={`menu-item ${it.danger ? 'danger' : ''}`} onClick={() => { setOpen(false); it.onSelect(); }}>{it.icon}<span>{it.label}{it.hint && <small>{it.hint}</small>}</span></button>)}</div>}
  </div>;
}

/* ---------- Toasts ---------- */
type ToastT = { id: number; text: string; tone: 'success' | 'error' | 'info'; action?: { label: string; to: string } };
let toasts: ToastT[] = []; const tl = new Set<() => void>(); let tid = 0;
export function toast(text: string, tone: ToastT['tone'] = 'success', action?: ToastT['action']) {
  const t = { id: ++tid, text, tone, action }; toasts = [...toasts.slice(-2), t]; tl.forEach(l => l());
  setTimeout(() => { toasts = toasts.filter(x => x.id !== t.id); tl.forEach(l => l()); }, tone === 'error' ? 6000 : 3800);
}
export function Toaster() {
  const list = useSyncExternalStore(cb => { tl.add(cb); return () => { tl.delete(cb); }; }, () => toasts);
  return <div className="toaster" aria-live="polite">{list.map(t => <div key={t.id} className={`toast toast-${t.tone}`}>
    {t.tone === 'success' ? <Check size={15} /> : t.tone === 'error' ? <TriangleAlert size={15} /> : <Info size={15} />}<span>{t.text}</span>
    {t.action && <a href={href(t.action.to)}>{t.action.label}</a>}
  </div>)}</div>;
}
/** Shows a toast for an action result; returns the value on success. */
export function feedback<T>(r: { ok: true; value: T; message?: string } | { ok: false; error: string }): T | undefined {
  if (r.ok) { if (r.message) toast(r.message); return r.value; }
  toast(r.error, 'error'); return undefined;
}

/* ---------- Draft persistence (survives refresh, scoped per scenario) ---------- */
export function useDraft<T>(key: string, initial: T) {
  const storageKey = `draft:${parse().scenario}:${key}`;
  const [value, setValue] = useState<T>(() => { try { const raw = sessionStorage.getItem(storageKey); return raw ? { ...initial, ...JSON.parse(raw) } : initial; } catch { return initial; } });
  useEffect(() => { try { sessionStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* ignore */ } }, [storageKey, value]);
  const clear = () => { try { sessionStorage.removeItem(storageKey); } catch { /* ignore */ } };
  return [value, setValue, clear] as const;
}

/* ---------- Misc ---------- */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return <ol className="steps">{steps.map((s, i) => <li key={s} className={i < current ? 'done' : i === current ? 'current' : ''}><span className="step-dot">{i < current ? <Check size={12} /> : i + 1}</span>{s}</li>)}</ol>;
}
export function PageHeader({ title, description, actions, crumbs, meta }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; crumbs?: { label: string; to?: string }[]; meta?: ReactNode }) {
  return <header className="page-head">
    {crumbs && <nav className="crumbs" aria-label="Breadcrumb">{crumbs.map((c, i) => <span key={i}>{c.to ? <a href={href(c.to)}>{c.label}</a> : c.label}{i < crumbs.length - 1 && <span className="crumb-sep">/</span>}</span>)}</nav>}
    <div className="page-head-row"><div className="page-head-text"><h1>{title}</h1>{description && <p>{description}</p>}{meta && <div className="page-meta">{meta}</div>}</div>{actions && <div className="page-actions">{actions}</div>}</div>
  </header>;
}
export function FillDemo({ onFill }: { onFill: () => void }) {
  return <button type="button" className="fill-demo" onClick={() => onFill()} title="Fills example data for this demo. Nothing is submitted.">Fill demo data</button>;
}
export function Disclosure({ summary, children, defaultOpen = false }: { summary: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return <div className={`disclosure ${open ? 'open' : ''}`}><button type="button" className="disclosure-btn" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown size={14} />{summary}</button>{open && <div className="disclosure-body">{children}</div>}</div>;
}
