import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { Icon } from './icons.jsx';

export function Btn({ variant = 'ink', size, icon, children, busy, className = '', ...rest }) {
  return (
    <button type="button" className={`abtn abtn--${variant}${size ? ` abtn--${size}` : ''}${busy ? ' is-busy' : ''} ${className}`.trim()}
      disabled={busy || rest.disabled} aria-busy={busy || undefined} {...rest}>
      {busy ? <span className="abtn__spin" aria-hidden="true" /> : icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} /> : null}
      {children}
    </button>
  );
}

export function IconBtn({ icon, label, className = '', ...rest }) {
  return (
    <button type="button" className={`aicon ${className}`.trim()} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={18} />
    </button>
  );
}

/** Bouton de suppression en deux temps (pas de fenêtre modale) : un premier clic arme, le second confirme. */
export function ConfirmBtn({ children, confirmLabel = 'Confirmer la suppression', onConfirm, size, icon = 'trash', busy }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <Btn variant={armed ? 'danger' : 'ghost-danger'} size={size} icon={icon} busy={busy}
      onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirmLabel : children}
    </Btn>
  );
}

export function Field({ label, hint, error, children, optional, className = '' }) {
  const id = useId();
  const child = typeof children === 'function' ? children(id) : children;
  return (
    <div className={`afield${error ? ' has-error' : ''} ${className}`.trim()}>
      {label && <label htmlFor={id} className="afield__label">{label}{optional && <span> · facultatif</span>}</label>}
      {child}
      {error ? <p className="afield__error" role="alert">{error}</p> : hint ? <p className="afield__hint">{hint}</p> : null}
    </div>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <header className="apage-head">
      <div>
        <h1 className="apage-title">{title}</h1>
        {sub && <p className="apage-sub">{sub}</p>}
      </div>
      {children && <div className="apage-actions">{children}</div>}
    </header>
  );
}

export function Empty({ icon = 'package', title, children, action }) {
  return (
    <div className="aempty">
      <span className="aempty__icon"><Icon name={icon} size={26} stroke={1.4} /></span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

const STATUS_TONE = { nouvelle: 'ink', 'confirmée': 'slate', 'expédiée': 'amber', 'livrée': 'sage', 'annulée': 'brick', 'retournée': 'plum' };
export function StatusPill({ status, children }) {
  return <span className={`apill apill--${STATUS_TONE[status] || 'ink'}`}>{children || status}</span>;
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="asearch">
      <Icon name="search" size={17} />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}

export function Select({ value, onChange, children, label, className = '' }) {
  return (
    <span className={`aselect ${className}`.trim()}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>{children}</select>
      <Icon name="chevronDown" size={15} />
    </span>
  );
}

/** Panneau latéral (plein écran sur téléphone). Échap ou clic à côté ferme, sauf pendant un envoi. */
export function Sheet({ open, onClose, title, sub, children, footer, wide, locked }) {
  const ref = useRef(null);
  // onClose / locked changent à chaque frappe : on les lit via une ref pour que l'ouverture
  // (focus, verrouillage du défilement) ne se rejoue qu'à l'ouverture réelle du panneau.
  const live = useRef({ onClose, locked });
  live.current = { onClose, locked };
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape' && !live.current.locked) live.current.onClose(); };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('adm-locked');
    const raf = requestAnimationFrame(() => {
      if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('adm-locked');
      prev?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="asheet-root">
      <div className="asheet-scrim" onClick={() => !locked && onClose()} />
      <section className={`asheet${wide ? ' asheet--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header className="asheet__head">
          <div>
            <h2 className="asheet__title">{title}</h2>
            {sub && <p className="asheet__sub">{sub}</p>}
          </div>
          <IconBtn icon="x" label="Fermer" onClick={onClose} disabled={locked} />
        </header>
        <div className="asheet__body">{children}</div>
        {footer && <footer className="asheet__foot">{footer}</footer>}
      </section>
    </div>
  );
}

// ---------- Notifications ----------
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const show = useCallback((text, tone = 'ok') => {
    setToast({ text, tone, key: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), toast.tone === 'error' ? 6000 : 2800);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="atoast-zone" aria-live="polite">
        {toast && (
          <p key={toast.key} className={`atoast atoast--${toast.tone}`}>
            <Icon name={toast.tone === 'error' ? 'alert' : 'check'} size={17} /> {toast.text}
          </p>
        )}
      </div>
    </ToastCtx.Provider>
  );
}

export const fmtDate = (ms, withTime = true) => (ms ? new Intl.DateTimeFormat('fr-FR', withTime
  ? { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }
  : { day: '2-digit', month: 'short', year: 'numeric' }).format(ms) : '—');
