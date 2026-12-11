import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import GlassSurface from './GlassSurface.jsx';
import { BRAND_LINKS, CONCERNS, fmt, img, PRODUCTS, SHOP, waLink } from './data.js';
import { go, Link, useRoute, useStore } from './store.jsx';

/* ================= Bouton en verre (repris de NStore) ================= */
export function useIsPhone() {
  const q = '(max-width: 640px)';
  const [phone, setPhone] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setPhone(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return phone;
}

/* variant : "light" (texte encre sur fond clair), "rose" (gelée rose sous le verre), "dark" (texte blanc sur photo) */
export function GlassButton({ to, onClick, type = 'button', variant = 'light', size = 'md', block = false, disabled, children, label }) {
  const phone = useIsPhone();
  const h = size === 'lg' ? (phone ? 54 : 62) : size === 'sm' ? 42 : 52;
  const cls = `glass-btn glass-btn--${variant} glass-btn--${size}${block ? ' glass-btn--block' : ''}`;
  const inner = (
    <GlassSurface width={block ? '100%' : 'auto'} height={h} borderRadius={h / 2} distortionScale={-180} displace={0.5} backgroundOpacity={variant === 'light' ? 0.35 : 0.08}>
      <span className="glass-btn__label">{children}</span>
    </GlassSurface>
  );
  if (to) return <Link to={to} className={cls} aria-label={label} onClick={onClick}>{inner}</Link>;
  return <button type={type} className={cls} onClick={onClick} disabled={disabled} aria-label={label}>{inner}</button>;
}

/* ================= Apparition au défilement ================= */
export function Reveal({ children, delay = 0, as: Tag = 'div', className = '', ...rest }) {
  return <Tag className={`reveal ${className}`} style={{ '--d': `${delay}ms` }} {...rest}>{children}</Tag>;
}

/* ================= Logo ================= */
export function Logo({ gold = false, className = '' }) {
  return (
    <img
      className={'logo ' + className}
      src={img(gold ? 'logo-gold.webp' : 'logo.webp')}
      alt={SHOP.fullName}
      width="720"
      height="581"
      decoding="async"
    />
  );
}

/* ================= Bande d'annonce ================= */
const NOTES = [
  ['truck', 'Livraison dans les 58 wilayas'],
  ['cash', 'Paiement à la livraison'],
  ['shield', 'Produits 100 % originaux, importés de Corée']
];
export function AnnounceBar() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % NOTES.length), 3800);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="announce" role="note">
      <div className="announce__all">
        {NOTES.map(([icon, text]) => <span key={text}><Icon name={icon} size={16} />{text}</span>)}
      </div>
      <div className="announce__one" aria-live="off">
        {NOTES.map(([icon, text], k) => (
          <span key={text} className={k === i ? 'is-on' : ''} aria-hidden={k !== i}><Icon name={icon} size={16} />{text}</span>
        ))}
      </div>
    </div>
  );
}

/* ================= En-tête ================= */
const NAV = [
  ['/boutique', 'Boutique'],
  ['/boutique?soin=rougeurs', 'Rougeurs'],
  ['/boutique?soin=fermete', 'Anti-âge'],
  ['/livraison', 'Livraison'],
  ['/contact', 'Contact']
];

export function Header({ onMenu, onSearch }) {
  const { count, setDrawer } = useStore();
  const { path } = useRoute();
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(false);
  const prev = useRef(count);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (count > prev.current) { setBump(true); const t = setTimeout(() => setBump(false), 450); prev.current = count; return () => clearTimeout(t); }
    prev.current = count;
    return undefined;
  }, [count]);

  return (
    <header className={'header' + (scrolled ? ' is-scrolled' : '')}>
      <div className="header__inner">
        <div className="header__left">
          <button className="icon-btn header__burger" onClick={onMenu} aria-label="Ouvrir le menu"><Icon name="menu" size={24} /></button>
          <nav className="header__nav" aria-label="Navigation principale">
            {NAV.slice(0, 3).map(([to, label]) => (
              <Link key={to} to={to} className={'nav-link' + (path === to ? ' is-active' : '')}>{label}</Link>
            ))}
          </nav>
        </div>
        <Link to="/" className="header__logo" aria-label={`${SHOP.fullName}, accueil`}><Logo /></Link>
        <div className="header__right">
          <nav className="header__nav header__nav--right" aria-label="Aide">
            {NAV.slice(3).map(([to, label]) => (
              <Link key={to} to={to} className={'nav-link' + (path === to ? ' is-active' : '')}>{label}</Link>
            ))}
          </nav>
          <button className="icon-btn" onClick={onSearch} aria-label="Rechercher un produit"><Icon name="search" size={22} /></button>
          <button className={'icon-btn cart-btn' + (bump ? ' is-bump' : '')} onClick={() => setDrawer(true)} aria-label={`Ouvrir le panier, ${count} article${count > 1 ? 's' : ''}`}>
            <Icon name="bag" size={23} />
            {count > 0 && <span className="cart-btn__count">{count}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}

/* ================= Panneaux latéraux (menu, panier) ================= */
function useLockScroll(open) {
  useEffect(() => {
    if (!open) return undefined;
    const y = window.scrollY;
    document.documentElement.classList.add('is-locked');
    return () => { document.documentElement.classList.remove('is-locked'); window.scrollTo(0, y); };
  }, [open]);
}
function useEscape(open, close) {
  useEffect(() => {
    if (!open) return undefined;
    const on = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open, close]);
}

export function Sheet({ open, onClose, side = 'left', label, children, className = '' }) {
  useLockScroll(open);
  useEscape(open, onClose);
  const panel = useRef(null);
  useEffect(() => { if (open) setTimeout(() => panel.current?.focus(), 60); }, [open]);
  return (
    <div className={`sheet sheet--${side}${open ? ' is-open' : ''} ${className}`} aria-hidden={!open} inert={!open}>
      <div className="sheet__scrim" onClick={onClose} />
      <aside className="sheet__panel" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={panel}>
        {children}
      </aside>
    </div>
  );
}

export function MenuDrawer({ open, onClose }) {
  const nav = (to) => { onClose(); go(to); };
  return (
    <Sheet open={open} onClose={onClose} side="left" label="Menu" className="menu">
      <div className="sheet__head">
        <Logo className="menu__logo" />
        <button className="icon-btn" onClick={onClose} aria-label="Fermer le menu"><Icon name="close" size={24} /></button>
      </div>
      <nav className="menu__nav" aria-label="Menu">
        {[['/', 'Accueil'], ...NAV, ['/panier', 'Mon panier']].map(([to, label], k) => (
          <a key={to} href="#" style={{ '--k': k }} onClick={(e) => { e.preventDefault(); nav(to); }}>
            {label}<Icon name="chevron" size={18} />
          </a>
        ))}
      </nav>
      <p className="menu__title">Nos soins</p>
      <div className="menu__products">
        {PRODUCTS.map((p) => (
          <a key={p.slug} href="#" className={`menu__product tint-${p.tint}`} onClick={(e) => { e.preventDefault(); nav(`/produit/${p.slug}`); }}>
            <span className="menu__thumb"><img src={img(p.image)} alt="" width="64" height="64" loading="lazy" /></span>
            <span><strong>{p.brand}</strong>{p.short}</span>
            <em>{fmt(p.price)}</em>
          </a>
        ))}
      </div>
      <div className="menu__contact">
        <a href={waLink('Bonjour Rzm Beauty, j’ai une question sur un soin.')} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={20} />WhatsApp</a>
        <a href={`https://instagram.com/${SHOP.instagram}`} target="_blank" rel="noreferrer"><Icon name="instagram" size={20} />Instagram</a>
        <a href={`tel:${SHOP.phone.replace(/\s/g, '')}`}><Icon name="phone" size={20} />Appeler</a>
      </div>
    </Sheet>
  );
}

export function QtyStepper({ value, onChange, small = false, label = 'Quantité' }) {
  return (
    <div className={'qty' + (small ? ' qty--sm' : '')} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Retirer un" disabled={value <= (small ? 0 : 1)}><Icon name="minus" size={16} /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Ajouter un" disabled={value >= 10}><Icon name="plus" size={16} /></button>
    </div>
  );
}

export function CartLine({ line, compact = false }) {
  const { setQty, remove, setDrawer } = useStore();
  const p = line.product;
  return (
    <li className={'line' + (compact ? ' line--compact' : '')}>
      <Link to={`/produit/${p.slug}`} className={`line__img tint-${p.tint}`} onClick={() => setDrawer(false)}>
        <img src={img(p.image)} alt={`${p.brand} ${p.name}`} width="96" height="96" loading="lazy" />
      </Link>
      <div className="line__body">
        <Link to={`/produit/${p.slug}`} className="line__name" onClick={() => setDrawer(false)}>
          <span>{p.brand}</span>{p.name}
        </Link>
        <span className="line__meta">{p.volume} · {fmt(p.price)}</span>
        <div className="line__row">
          <QtyStepper small value={line.qty} onChange={(q) => setQty(p.slug, q)} label={`Quantité de ${p.brand}`} />
          <button className="line__remove" onClick={() => remove(p.slug)} aria-label={`Retirer ${p.brand} du panier`}><Icon name="trash" size={18} /></button>
        </div>
      </div>
      <strong className="line__total">{fmt(p.price * line.qty)}</strong>
    </li>
  );
}

export function EmptyCart({ onClose }) {
  return (
    <div className="empty">
      <span className="empty__icon"><Icon name="bag" size={30} /></span>
      <h3>Votre panier est vide</h3>
      <p>Trois soins coréens, choisis un par un pour des résultats visibles.</p>
      <GlassButton to="/boutique" variant="rose" onClick={onClose}>Découvrir les soins <Icon name="arrow" size={18} /></GlassButton>
    </div>
  );
}

export function CartDrawer() {
  const { drawer, setDrawer, lines, subtotal, count } = useStore();
  const close = () => setDrawer(false);
  const missing = PRODUCTS.filter((p) => !lines.some((l) => l.slug === p.slug));
  const { add } = useStore();
  return (
    <Sheet open={drawer} onClose={close} side="right" label="Panier" className="cart">
      <div className="sheet__head">
        <h2 className="cart__title">Panier <span>{count}</span></h2>
        <button className="icon-btn" onClick={close} aria-label="Fermer le panier"><Icon name="close" size={24} /></button>
      </div>
      {lines.length === 0 ? <EmptyCart onClose={close} /> : (
        <>
          <ul className="cart__lines">{lines.map((l) => <CartLine key={l.slug} line={l} compact />)}</ul>
          {missing.length > 0 && (
            <div className="cart__upsell">
              <p>Complétez votre routine</p>
              {missing.map((p) => (
                <div key={p.slug} className="upsell">
                  <span className={`upsell__img tint-${p.tint}`}><img src={img(p.image)} alt="" width="52" height="52" /></span>
                  <span className="upsell__txt"><strong>{p.brand}</strong>{p.short}</span>
                  <button className="upsell__add" onClick={() => add(p.slug, 1, { open: false })} aria-label={`Ajouter ${p.brand} ${p.name}`}>
                    <Icon name="plus" size={16} />{fmt(p.price)}
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="cart__foot">
            <div className="cart__sum"><span>Sous-total</span><strong>{fmt(subtotal)}</strong></div>
            <p className="cart__note"><Icon name="truck" size={16} />Frais de livraison calculés selon votre wilaya</p>
            <GlassButton to="/commande" variant="rose" size="lg" block onClick={close}>Commander <Icon name="arrow" size={18} /></GlassButton>
            <Link to="/panier" className="cart__view" onClick={close}>Voir le panier détaillé</Link>
          </div>
        </>
      )}
    </Sheet>
  );
}

/* ================= Recherche ================= */
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function SearchPanel({ open, onClose }) {
  const [q, setQ] = useState('');
  const input = useRef(null);
  useEscape(open, onClose);
  useLockScroll(open);
  useEffect(() => { if (open) { setQ(''); setTimeout(() => input.current?.focus(), 80); } }, [open]);
  const terms = norm(q.trim());
  const results = PRODUCTS.filter((p) => !terms || norm([p.brand, p.name, p.short, p.type, ...p.concerns.map((c) => CONCERNS[c].label), ...p.ingredients.map((i) => i[0])].join(' ')).includes(terms));
  return (
    <div className={'search' + (open ? ' is-open' : '')} aria-hidden={!open} inert={!open}>
      <div className="search__scrim" onClick={onClose} />
      <div className="search__panel" role="dialog" aria-modal="true" aria-label="Rechercher">
        <div className="search__bar">
          <Icon name="search" size={22} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Un soin, une marque, un actif : niacinamide, rougeurs…" aria-label="Rechercher un produit" />
          <button className="icon-btn" onClick={onClose} aria-label="Fermer la recherche"><Icon name="close" size={22} /></button>
        </div>
        <div className="search__results">
          {results.length === 0 && <p className="search__none">Aucun soin ne correspond à « {q} ». Essayez « sérum », « crème » ou « rides ».</p>}
          {results.map((p) => (
            <a key={p.slug} href="#" className="search__item" onClick={(e) => { e.preventDefault(); onClose(); go(`/produit/${p.slug}`); }}>
              <span className={`search__img tint-${p.tint}`}><img src={img(p.image)} alt="" width="60" height="60" /></span>
              <span><strong>{p.brand}</strong> {p.name}<small>{p.short} · {p.volume}</small></span>
              <em>{fmt(p.price)}</em>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= Bande des marques qui défile ================= */
const STYLES = ['serif', 'sans', 'caps', 'italic', 'wide'];
export function BrandMarquee({ brands, reverse = false, label = 'Marques' }) {
  const list = brands.map((b, k) => {
    const longest = Math.max(...b.split(' ').map((w) => w.length));
    return { b, s: STYLES[(b.length + k) % STYLES.length] + (longest > 8 || b.length > 14 ? ' brand--long' : '') };
  });
  const row = (hidden) => (
    <ul className="marquee__row" aria-hidden={hidden || undefined}>
      {list.map(({ b, s }) => {
        const slug = BRAND_LINKS[b];
        const inner = <span className={`brand brand--${s}`}>{b}</span>;
        return (
          <li key={b} className={slug ? 'is-shop' : ''}>
            {slug ? <Link to={`/produit/${slug}`} tabIndex={hidden ? -1 : undefined} aria-label={`${b}, voir le produit`}>{inner}</Link> : <span className="brand-dot">{inner}</span>}
          </li>
        );
      })}
    </ul>
  );
  return (
    <section className={'marquee' + (reverse ? ' marquee--rev' : '')} aria-label={label}>
      <div className="marquee__track">{row(false)}{row(true)}</div>
    </section>
  );
}

/* ================= Carte produit ================= */
export function ProductCard({ p, index = 0, eager = false }) {
  const { add, notify } = useStore();
  return (
    <Reveal delay={(index % 3) * 90} className={`card tint-${p.tint}`}>
      <Link to={`/produit/${p.slug}`} className="card__media" aria-label={`${p.brand} ${p.name}`}>
        <img src={img(p.image)} alt={`${p.brand} ${p.name}, ${p.volume}`} width="1000" height="1000" loading={eager ? 'eager' : 'lazy'} decoding="async" />
        <span className="card__type">{p.type}</span>
        <span className="card__cta" aria-hidden="true">
          <GlassSurface width="100%" height="100%" borderRadius={24} distortionScale={-180} displace={0.5} backgroundOpacity={0.3}>
            <span className="card__cta-label">Voir le soin <Icon name="arrow" size={16} /></span>
          </GlassSurface>
        </span>
      </Link>
      <div className="card__info">
        <p className="card__brand">{p.brand}</p>
        <h3 className="card__name"><Link to={`/produit/${p.slug}`}>{p.name}</Link></h3>
        <p className="card__short">{p.short} · {p.volume}</p>
        <div className="card__tags">{p.concerns.slice(0, 2).map((c) => <span key={c}>{CONCERNS[c].label}</span>)}</div>
        <div className="card__buy">
          <strong className="price">{fmt(p.price)}</strong>
          <button className="add-btn" onClick={() => { add(p.slug); notify(`${p.brand} ajouté au panier`); }} aria-label={`Ajouter ${p.brand} ${p.name} au panier`}>
            <Icon name="bag" size={18} /><span>Ajouter</span>
          </button>
        </div>
      </div>
    </Reveal>
  );
}

/* ================= Accordéon ================= */
export function Accordion({ items, defaultOpen = 0 }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="acc">
      {items.map(([title, body], k) => (
        <div key={title} className={'acc__item' + (open === k ? ' is-open' : '')}>
          <button className="acc__head" aria-expanded={open === k} onClick={() => setOpen(open === k ? -1 : k)}>
            <span>{title}</span><Icon name="plus" size={20} />
          </button>
          <div className="acc__body" role="region"><div><div className="acc__inner">{body}</div></div></div>
        </div>
      ))}
    </div>
  );
}

/* ================= Message éphémère ================= */
export function Toast() {
  const { toast } = useStore();
  return (
    <div className={'toast' + (toast ? ' is-on' : '')} role="status" aria-live="polite">
      {toast && <><Icon name="check" size={18} />{toast.msg}</>}
    </div>
  );
}

/* ================= Garanties ================= */
export const PROMISES = [
  ['truck', 'Livraison 58 wilayas', 'Dès 24 h à Alger, partout en Algérie'],
  ['cash', 'Paiement à la livraison', 'Vous payez en recevant le colis'],
  ['shield', '100 % originaux', 'Importés de Corée, scellés'],
  ['chat', 'Conseil gratuit', 'Une réponse sur WhatsApp']
];

export function Promises({ compact = false }) {
  return (
    <ul className={'promises' + (compact ? ' promises--compact' : '')}>
      {PROMISES.map(([icon, t, d]) => (
        <li key={t}><span className="promises__icon"><Icon name={icon} size={compact ? 20 : 24} /></span><span><strong>{t}</strong>{d}</span></li>
      ))}
    </ul>
  );
}

/* ================= Pied de page ================= */
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <Link to="/" aria-label="Accueil"><Logo gold className="footer__logo" /></Link>
          <p>Soins coréens originaux, choisis pour des résultats visibles et livrés partout en Algérie.</p>
          <div className="footer__social">
            <a href={`https://instagram.com/${SHOP.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram"><Icon name="instagram" size={20} /></a>
            <a href={`https://tiktok.com/@${SHOP.tiktok}`} target="_blank" rel="noreferrer" aria-label="TikTok"><Icon name="tiktok" size={20} /></a>
            <a href={waLink()} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Icon name="whatsapp" size={20} /></a>
          </div>
        </div>
        <div className="footer__col">
          <h4>Boutique</h4>
          <Link to="/boutique">Tous les soins</Link>
          {PRODUCTS.map((p) => <Link key={p.slug} to={`/produit/${p.slug}`}>{p.brand} {p.type}</Link>)}
        </div>
        <div className="footer__col">
          <h4>Aide</h4>
          <Link to="/livraison">Livraison et tarifs</Link>
          <Link to="/panier">Mon panier</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/conditions">Conditions de vente</Link>
        </div>
        <div className="footer__col">
          <h4>Nous joindre</h4>
          <a href={`tel:${SHOP.phone.replace(/\s/g, '')}`}><Icon name="phone" size={16} />{SHOP.phone}</a>
          <a href={`mailto:${SHOP.email}`}><Icon name="mail" size={16} />{SHOP.email}</a>
          <span><Icon name="clock" size={16} />{SHOP.hours}</span>
          <span><Icon name="pin" size={16} />{SHOP.city}</span>
        </div>
      </div>
      <div className="footer__bottom">
        <span>© {new Date().getFullYear()} {SHOP.fullName}. Tous droits réservés.</span>
        <span>Paiement à la livraison · 58 wilayas</span>
      </div>
    </footer>
  );
}
