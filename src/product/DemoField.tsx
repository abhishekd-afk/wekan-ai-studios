import { cloneElement, useId, type ReactElement } from 'react';

export function DemoField({ label, fill, children, disabled = false }: { label: string; fill: () => void; children: ReactElement<{ id?: string }>; disabled?: boolean }) {
  const id = useId();
  return <div className="demo-field">
    <div className="demo-control"><label htmlFor={id}>{label}</label>{cloneElement(children, { id })}</div>
    <button type="button" className="fill-demo" onClick={fill} disabled={disabled} aria-label={'Fill demo data for ' + label}>Fill demo data</button>
  </div>;
}
