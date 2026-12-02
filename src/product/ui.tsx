import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, WandSparkles } from 'lucide-react';
import { createPortal } from 'react-dom';

export function Field({ label, hint, children, error }: { label: string; hint?: string; error?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {children(id)}
    {hint && !error && <small className="hint">{hint}</small>}
    {error && <small className="field-error" role="alert">{error}</small>}
  </div>;
}

export function Toggle({ checked, onChange, label, detail, disabled, locked }: { checked: boolean; onChange: (v: boolean) => void; label: string; detail?: ReactNode; disabled?: boolean; locked?: string }) {
  const id = useId();
  return <div className={'toggle-row' + (checked ? ' on' : '')}>
    <div className="toggle-text"><label htmlFor={id}>{label}</label>{detail && <small>{detail}</small>}</div>
    {locked ? <span className="locked">{locked}</span>
      : <button id={id} type="button" role="switch" aria-checked={checked} disabled={disabled} className="switch" onClick={() => onChange(!checked)}><span/></button>}
  </div>;
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return <div className="segmented" role="radiogroup" aria-label={label}>
    {options.map(o => <button type="button" role="radio" aria-checked={o.value === value} key={o.value} onClick={() => onChange(o.value)}>{o.label}</button>)}
  </div>;
}

export function Disclosure({ title, children, open, className = '' }: { title: ReactNode; children: ReactNode; open?: boolean; className?: string }) {
  return <details className={'disclosure ' + className} open={open}>
    <summary><ChevronDown size={16} aria-hidden="true"/>{title}</summary>
    <div className="disclosure-body">{children}</div>
  </details>;
}

export function Status({ tone, children }: { tone: 'ok' | 'warn' | 'bad' | 'idle' | 'info'; children: ReactNode }) {
  return <span className={'status status-' + tone}><i aria-hidden="true"/>{children}</span>;
}

export function Money({ value, tone }: { value: string; tone?: 'pos' | 'neg' }) {
  return <span className={'money' + (tone ? ' ' + tone : '')}>{value}</span>;
}

export function Dialog({ open, onClose, title, children, labelledBy }: { open: boolean; onClose: () => void; title: string; children: ReactNode; labelledBy?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return <dialog ref={ref} className="dialog" aria-labelledby={labelledBy ?? id} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }}>
    {open && <div className="dialog-inner"><h2 id={labelledBy ?? id}>{title}</h2>{children}</div>}
  </dialog>;
}

export function useFlash(ms = 3200) {
  const [message, setMessage] = useState('');
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);
  return [message, (text: string) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(''), ms);
  }] as const;
}

export function Flash({ message }: { message: string }) {
  return <div className="flash" role="status" aria-live="polite">{message && <span><Check size={15}/>{message}</span>}</div>;
}

export function NumberInput({ value, onChange, id, min = 0, max = 1e9, step = 'any', prefix, suffix, label }: { value: number; onChange: (n: number) => void; id?: string; min?: number; max?: number; step?: string; prefix?: string; suffix?: string; label?: string }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { if (Number(text) !== value) setText(String(value)); }, [value]);
  return <span className="num-input">
    {prefix && <span className="affix">{prefix}</span>}
    <input id={id} aria-label={label} inputMode="decimal" value={text} onChange={e => {
      setText(e.target.value);
      const n = Number(e.target.value.replace(/[,$\s]/g, ''));
      if (e.target.value.trim() !== '' && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
    }} onBlur={() => setText(String(value))} step={step}/>
    {suffix && <span className="affix">{suffix}</span>}
  </span>;
}

/** Fills the nearby inputs with fictional sample data. Never submits. Repeated clicks cycle through scenarios. */
export function FillDemo({ onFill, count = 1, label = 'Fill demo data', className = '' }: { onFill: (i: number) => void; count?: number; label?: string; className?: string }) {
  const n = useRef(0);
  const [shown, setShown] = useState(0);
  return <button type="button" className={'fill-demo ' + className} onClick={() => { onFill(n.current % count); n.current++; setShown(n.current); }}>
    <WandSparkles size={14} aria-hidden="true"/>{label}{count > 1 && shown > 0 && <small>{(shown - 1) % count + 1}/{count}</small>}
  </button>;
}

export const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The persistent footer for guided steps, portalled so transformed ancestors can't capture it. Secondary actions first, the one primary action last. */
export function Dock({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return createPortal(<div className="step-dock" role="region" aria-label="Next step"><div className="step-dock-inner">{note && <span className="step-dock-note">{note}</span>}<span className="spacer"/>{children}</div></div>, document.body);
}
