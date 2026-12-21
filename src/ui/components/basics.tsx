import { useEffect, useState, type ReactNode } from 'react';
import { BASE, cls, numStr, parseNum, sketchUrl } from '../util';

export function Logo({ dark, height = 28 }: { dark?: boolean; height?: number }) {
  return <img className="logo" src={`${BASE}${dark ? 'fly-logo-dunkel.svg' : 'fly-logo.svg'}`} alt="FLY" style={{ height }} />;
}

/** Zeigt das passende Logo für hell/dunkel. */
export function ThemedLogo({ height = 28 }: { height?: number }) {
  return (
    <>
      <img className="logo only-light" src={`${BASE}fly-logo.svg`} alt="FLY" style={{ height }} />
      <img className="logo only-dark" src={`${BASE}fly-logo-dunkel.svg`} alt="FLY" style={{ height }} />
    </>
  );
}

export function Sketch({ name, size = 88, onClick, alt }: { name: string; size?: number; onClick?: () => void; alt?: string }) {
  return (
    <button type="button" className="sketch" style={{ width: size, height: size }} onClick={onClick} aria-label={alt ?? 'Zeichnung'} disabled={!onClick}>
      <img src={sketchUrl(name)} alt="" />
    </button>
  );
}

export function Card({ title, children, right, className }: { title?: ReactNode; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <section className={cls('card', className)}>
      {(title || right) && (
        <div className="card-head">
          {title && <h3>{title}</h3>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className={cls('check', checked && 'on')}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="box" aria-hidden>{checked ? '✓' : ''}</span>
      <span className="check-text">{children}</span>
    </label>
  );
}

/** Zahlenfeld mit Komma-Unterstützung. Speichert beim Verlassen bzw. bei jeder Änderung. */
export function NumField({
  value, onChange, placeholder, decimal = true, label, unit, className, disabled,
}: {
  value: number | undefined; onChange: (v: number | undefined) => void; placeholder?: string;
  decimal?: boolean; label?: string; unit?: string; className?: string; disabled?: boolean;
}) {
  const [text, setText] = useState(numStr(value));
  useEffect(() => {
    if (parseNum(text) !== value) setText(numStr(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <label className={cls('field', className)}>
      {label && <span className="field-label">{label}</span>}
      <span className="field-input">
        <input
          type="text"
          inputMode={decimal ? 'decimal' : 'numeric'}
          pattern={decimal ? undefined : '[0-9]*'}
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => {
            const t = e.target.value.replace(/[^0-9.,]/g, '');
            setText(t);
            const n = parseNum(t);
            if (t === '' || n !== undefined) onChange(n);
          }}
        />
        {unit && <span className="unit">{unit}</span>}
      </span>
    </label>
  );
}

export function TimeField({ value, onChange, label, hint }: { value?: string; onChange: (v: string | undefined) => void; label: string; hint?: string }) {
  return (
    <label className="field">
      <span className="field-label">{label}{hint && <em> · {hint}</em>}</span>
      <span className="field-input">
        <input type="time" value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)} />
      </span>
    </label>
  );
}

export function Segments<T extends string | number>({ options, value, onChange, render, className }: { options: T[]; value: T | undefined; onChange: (v: T | undefined) => void; render?: (v: T) => ReactNode; className?: string }) {
  return (
    <div className={cls('segments', className)}>
      {options.map((o) => (
        <button key={String(o)} type="button" className={cls('seg', value === o && 'on')} onClick={() => onChange(value === o ? undefined : o)}>
          {render ? render(o) : String(o)}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  if (!open) return null;
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Schließen">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
