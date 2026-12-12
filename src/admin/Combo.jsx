import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons.jsx';

const fold = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Liste déroulante avec recherche (on tape les premières lettres).
 * options : [{ value, label, sub? }]. free : la saisie libre est acceptée (ex. nouvelle marque).
 */
export default function Combo({ id, value, onChange, options, free = false, placeholder, emptyText }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState(null); // null = toute la liste
  const box = useRef(null);
  const list = useRef(null);
  const current = options.find((o) => o.value === value);
  const shownText = query ?? (current ? current.label : free ? value || '' : '');
  const q = fold(query ?? '').trim();
  const filtered = q
    ? [...options.filter((o) => fold(o.label).startsWith(q)), ...options.filter((o) => !fold(o.label).startsWith(q) && (fold(o.label).includes(q) || fold(o.sub).includes(q)))]
    : options;
  const shown = filtered.slice(0, 200);

  useEffect(() => {
    if (!open) return undefined;
    const out = (e) => { if (!box.current?.contains(e.target)) close(); };
    document.addEventListener('pointerdown', out);
    return () => document.removeEventListener('pointerdown', out);
  });
  useEffect(() => { if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' }); }, [active, open]);

  const close = () => { setOpen(false); setQuery(null); };
  const pick = (o) => { onChange(o.value); close(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); if (shown[active]) pick(shown[active]); else close(); }
    else if (e.key === 'Escape' && open) { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); close(); }
    else if (e.key === 'Tab') close();
  };

  return (
    <div className="acombo" ref={box}>
      <div className="acombo__field">
        <input id={id} className="ainput" value={shownText} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
          autoComplete="off" placeholder={placeholder}
          aria-activedescendant={open && shown[active] ? `${id}-o${active}` : undefined}
          onFocus={(e) => { setOpen(true); e.target.select(); }} onClick={() => setOpen(true)} onKeyDown={onKey}
          onChange={(e) => { setQuery(e.target.value); if (free) onChange(e.target.value); setActive(0); setOpen(true); }} />
        <button type="button" className="acombo__toggle" tabIndex={-1} aria-label="Afficher toute la liste"
          onClick={() => { setQuery(null); setOpen((o) => !o); }}>
          <Icon name="chevronDown" size={16} />
        </button>
      </div>
      {open && (
        <ul className="acombo__list" id={`${id}-list`} role="listbox" ref={list}>
          {shown.map((o, i) => (
            <li key={o.value} id={`${id}-o${i}`} role="option" aria-selected={o.value === value}
              className={`acombo__opt${i === active ? ' is-active' : ''}${o.value === value ? ' is-on' : ''}`}
              onPointerDown={(e) => e.preventDefault()} onClick={() => pick(o)} onMouseEnter={() => setActive(i)}>
              <span>{o.label}{o.sub && <small>{o.sub}</small>}</span>
              {o.value === value && <Icon name="check" size={16} />}
            </li>
          ))}
          {shown.length === 0 && (
            <li className="acombo__empty">{free && query ? `Nouvelle marque : « ${query.trim()} » sera ajoutée à la liste.` : emptyText || 'Aucun résultat.'}</li>
          )}
        </ul>
      )}
    </div>
  );
}
