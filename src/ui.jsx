import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { allOut, brandSlug, catalogVersion, CATEGORIES, CONCERNS, findBrand, fmt, img, inCategory, logoBrand, PRODUCTS, SHOP, waLink } from './data.js';
import { Img } from './media.jsx';
import COVERS from './catcovers.json';
import { ltr, setLang, t, useLang } from './i18n.js';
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
    <span className="glass-surface glass-surface--css" style={{ height: h, borderRadius: h / 2 }}>
      <span className="glass-surface__content"><span className="glass-btn__label">{children}</span></span>
    </span>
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
      src={img(gold ? 'logo-gold.webp' : 'logo-bold.webp')}
      alt={SHOP.fullName}
      width="720"
      height="581"
      decoding="async"
    />
  );
}

/* ================= Bande d'annonce ================= */
const NOTES = [
  ['truck', 'Livraison offerte : Alger dès 15 000 DA · ailleurs dès 20 000 DA'],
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
        {NOTES.map(([icon, text]) => <span key={text}><Icon name={icon} size={16} />{t(text)}</span>)}
      </div>
      <div className="announce__one" aria-live="off">
        {NOTES.map(([icon, text], k) => (
          <span key={text} className={k === i ? 'is-on' : ''} aria-hidden={k !== i}><Icon name={icon} size={16} />{t(text)}</span>
        ))}
      </div>
    </div>
  );
}

/* ================= Choix de la langue ================= */
export function LangSwitch({ className = '', onPick }) {
  const lang = useLang();
  // depuis le menu : on le ferme d'abord, puis la page change de langue en fondu une fois qu'il a disparu
  // (sinon on voit deux menus : celui de gauche et celui de droite en arabe)
  const pick = (l) => {
    if (!onPick) { setLang(l); return; }
    onPick();
    if (l !== lang) setTimeout(() => setLang(l), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 560);
  };
  return (
    <div className={'lang ' + className} role="group" aria-label={t('Langue')}>
      <button type="button" lang="fr" className={lang === 'fr' ? 'is-on' : ''} aria-pressed={lang === 'fr'} onClick={() => pick('fr')}>FR</button>
      <button type="button" lang="ar" className={lang === 'ar' ? 'is-on' : ''} aria-pressed={lang === 'ar'} onClick={() => pick('ar')}>العربية</button>
    </div>
  );
}

/* ================= En-tête ================= */
const NAV = [
  ['/boutique?cat=makeup', 'Make-up'],
  ['/boutique?cat=soins-visage', 'Soin visage'],
  ['/boutique?cat=cheveux', 'Cheveux'],
  ['/boutique?cat=parfums', 'Parfums'],
  ['/marques', 'Marques'],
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
          <button className="icon-btn header__burger" onClick={onMenu} aria-label={t('Ouvrir le menu')}><Icon name="menu" size={24} /></button>
          <nav className="header__nav" aria-label={t('Navigation principale')}>
            {NAV.slice(0, 3).map(([to, label]) => (
              <Link key={to} to={to} className={'nav-link' + ((path + location.search) === to ? ' is-active' : '')}>{t(label)}</Link>
            ))}
          </nav>
        </div>
        <Link to="/" className="header__logo" aria-label={`${SHOP.fullName}, ${t('accueil')}`}><Logo /></Link>
        <div className="header__right">
          <LangSwitch className="lang--header" />
          <nav className="header__nav header__nav--right" aria-label={t('Aide')}>
            {NAV.slice(3).map(([to, label]) => (
              <Link key={to} to={to} className={'nav-link' + ((path + location.search) === to ? ' is-active' : '')}>{t(label)}</Link>
            ))}
          </nav>
          <button className="icon-btn" onClick={onSearch} aria-label={t('Rechercher un produit')}><Icon name="search" size={22} /></button>
          <button className={'icon-btn cart-btn' + (bump ? ' is-bump' : '')} onClick={() => setDrawer(true)} aria-label={t(count > 1 ? 'Ouvrir le panier, {n} articles' : 'Ouvrir le panier, {n} article', { n: count })}>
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
    const at = window.location.href;
    document.documentElement.classList.add('is-locked');
    // on ne remet la position que si l’on est resté sur la même page (sinon la nouvelle page s’ouvrirait au milieu)
    return () => { document.documentElement.classList.remove('is-locked'); if (window.location.href === at) window.scrollTo(0, y); };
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

function MenuItem({ c, depth, nav, k }) {
  const [open, setOpen] = useState(false);
  const go2 = (e) => { e.preventDefault(); nav(`/boutique?cat=${c.slug}`); };
  const cls = depth === 0 ? 'menu__top' : depth === 1 ? 'menu__sub' : 'menu__leaf';
  if (!c.children) return <a href="#" className={cls} style={depth === 0 ? { '--k': k } : undefined} onClick={go2}>{t(c.label)}</a>;
  return (
    <div className={'menu__group' + (open ? ' is-open' : '') + (depth === 0 ? ' menu__group--top' : '')} style={depth === 0 ? { '--k': k } : undefined}>
      <div className={'menu__row ' + cls}>
        <a href="#" onClick={go2}>{t(c.label)}</a>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t(open ? 'Fermer {x}' : 'Ouvrir {x}', { x: t(c.label) })}>
          <Icon name={open ? 'minus' : 'plus'} size={depth === 0 ? 20 : 18} stroke={1.8} />
        </button>
      </div>
      {open && <div className={depth === 0 ? 'menu__children' : 'menu__children menu__children--line'}>
        {c.children.map((x) => <MenuItem key={x.slug} c={x} depth={depth + 1} nav={nav} />)}
      </div>}
    </div>
  );
}

export function MenuDrawer({ open, onClose }) {
  const nav = (to) => { onClose(); go(to); };
  return (
    <Sheet open={open} onClose={onClose} side="left" label={t('Menu')} className="menu">
      <div className="sheet__head">
        <Logo className="menu__logo" />
        <button className="icon-btn" onClick={onClose} aria-label={t('Fermer le menu')}><Icon name="close" size={24} /></button>
      </div>
      <LangSwitch className="lang--menu" onPick={onClose} />
      <nav className="menu__nav" aria-label={t('Menu')}>
        <a href="#" className="menu__top" style={{ '--k': 0 }} onClick={(e) => { e.preventDefault(); nav('/'); }}>{t('Accueil')}</a>
        {CATEGORIES.map((c, k) => <MenuItem key={c.slug} c={c} depth={0} nav={nav} k={k + 1} />)}
        <a href="#" className="menu__top" style={{ '--k': CATEGORIES.length + 1 }} onClick={(e) => { e.preventDefault(); nav('/marques'); }}>{t('Marques')}</a>
        <a href="#" className="menu__top" style={{ '--k': CATEGORIES.length + 2 }} onClick={(e) => { e.preventDefault(); nav('/boutique'); }}>{t('Tous les produits')}</a>
      </nav>
      <div className="menu__contact">
        <a href={waLink(t('Bonjour Rzm Beauty, j’ai une question sur un soin.'))} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={20} />WhatsApp</a>
        <a href={SHOP.instagramUrl} target="_blank" rel="noreferrer"><Icon name="instagram" size={20} />Instagram</a>
        <a href={SHOP.facebookUrl} target="_blank" rel="noreferrer"><Icon name="facebook" size={20} />Facebook</a>
        <a href={`tel:${SHOP.phone.replace(/\s/g, '')}`}><Icon name="phone" size={20} />{t('Appeler')}</a>
      </div>
    </Sheet>
  );
}

export function QtyStepper({ value, onChange, small = false, label }) {
  return (
    <div className={'qty' + (small ? ' qty--sm' : '')} role="group" aria-label={label || t('Quantité')}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label={t('Retirer un')} disabled={value <= (small ? 0 : 1)}><Icon name="minus" size={16} /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} aria-label={t('Ajouter un')} disabled={value >= 10}><Icon name="plus" size={16} /></button>
    </div>
  );
}

export function CartLine({ line, compact = false }) {
  const { setQty, remove, setDrawer } = useStore();
  const p = line.product;
  return (
    <li className={'line' + (compact ? ' line--compact' : '')}>
      <Link to={`/produit/${p.page || p.slug}`} className="line__img" onClick={() => setDrawer(false)}>
        <Img src={p.image} alt={`${p.brand} ${p.name}`} width="96" height="96" loading="lazy" />
      </Link>
      <div className="line__body">
        <Link to={`/produit/${p.page || p.slug}`} className="line__name" onClick={() => setDrawer(false)}>
          <span>{p.brand}</span><bdi className="ptitle">{p.name}</bdi>
        </Link>
        <span className="line__meta">{[p.volume && ltr(p.volume), fmt(p.price)].filter(Boolean).join(' · ')}</span>
        <div className="line__row">
          <QtyStepper small value={line.qty} onChange={(q) => setQty(p.slug, q)} label={t('Quantité de {b}', { b: p.brand })} />
          <button className="line__remove" onClick={() => remove(p.slug)} aria-label={t('Retirer {b} du panier', { b: p.brand })}><Icon name="trash" size={18} /></button>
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
      <h3>{t('Votre panier est vide')}</h3>
      <p>{t('Soins coréens, dermocosmétique et maquillage originaux vous attendent.')}</p>
      <GlassButton to="/boutique" variant="rose" onClick={onClose}>{t('Voir la boutique')} <Icon name="arrow" size={18} /></GlassButton>
    </div>
  );
}

export function CartDrawer() {
  const { drawer, setDrawer, lines, subtotal, count } = useStore();
  const close = () => setDrawer(false);
  const missing = PRODUCTS.filter((p) => !lines.some((l) => l.slug === p.slug)).slice(0, 3);
  const { add } = useStore();
  return (
    <Sheet open={drawer} onClose={close} side="right" label={t('Panier')} className="cart">
      <div className="sheet__head">
        <h2 className="cart__title">{t('Mon panier')} <span>({count})</span></h2>
        <button className="icon-btn" onClick={close} aria-label={t('Fermer le panier')}><Icon name="close" size={24} /></button>
      </div>
      {lines.length === 0 ? <EmptyCart onClose={close} /> : (
        <>
          <ul className="cart__lines">{lines.map((l) => <CartLine key={l.slug} line={l} compact />)}</ul>
          {missing.length > 0 && (
            <div className="cart__upsell">
              <p>{t('Vous aimerez aussi')}</p>
              {missing.map((p) => (
                <div key={p.slug} className="upsell">
                  <span className={`upsell__img tint-${p.tint}`}><Img src={p.image} alt="" width="52" height="52" /></span>
                  <span className="upsell__txt"><strong>{p.brand}</strong>{t(p.short)}</span>
                  <button className="upsell__add" onClick={() => add(p.slug, 1, { open: false })} aria-label={`${t('Ajouter')} ${p.brand} ${p.name}`}>
                    <Icon name="plus" size={16} />{fmt(p.price)}
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="cart__foot">
            <div className="cart__sum"><span>{t('Sous-total')}</span><strong>{fmt(subtotal)}</strong></div>
            <p className="cart__note"><Icon name="truck" size={16} />{t('Frais de livraison calculés selon votre wilaya')}</p>
            <GlassButton to="/commande" variant="rose" size="lg" block onClick={close}>{t('Commander')} <Icon name="arrow" size={18} /></GlassButton>
            <Link to="/panier" className="cart__view" onClick={close}>{t('Voir le panier détaillé')}</Link>
          </div>
        </>
      )}
    </Sheet>
  );
}

/* ================= Recherche ================= */
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
let SEARCH = null;
let searchV = -1;
const searchIndex = () => {
  if (!SEARCH || searchV !== catalogVersion()) {
    searchV = catalogVersion();
    SEARCH = PRODUCTS.map((p) => [p, norm([p.brand, p.name, p.short, p.type, p.volume, ...(p.concerns || []).map((c) => CONCERNS[c]?.label), ...(p.ingredients || []).map((i) => i[0])].filter(Boolean).join(' '))]);
  }
  return SEARCH;
};
export function SearchPanel({ open, onClose }) {
  const [q, setQ] = useState('');
  const input = useRef(null);
  useEscape(open, onClose);
  useLockScroll(open);
  useEffect(() => { if (open) { setQ(''); setTimeout(() => input.current?.focus(), 80); } }, [open]);
  const terms = norm(q.trim());
  const results = useMemo(() => {
    if (!terms) return PRODUCTS.slice(0, 8);
    const words = terms.split(/\s+/);
    return searchIndex().filter(([, t]) => words.every((w) => t.includes(w))).slice(0, 40).map(([p]) => p);
  }, [terms, catalogVersion()]);
  return (
    <div className={'search' + (open ? ' is-open' : '')} aria-hidden={!open} inert={!open}>
      <div className="search__scrim" onClick={onClose} />
      <div className="search__panel" role="dialog" aria-modal="true" aria-label={t('Rechercher')}>
        <div className="search__bar">
          <Icon name="search" size={22} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Un soin, une marque, un actif : niacinamide, rougeurs…')} aria-label={t('Rechercher un produit')} />
          <button className="icon-btn" onClick={onClose} aria-label={t('Fermer la recherche')}><Icon name="close" size={22} /></button>
        </div>
        <div className="search__results">
          {results.length === 0 && <p className="search__none">{t('Aucun soin ne correspond à « {q} ». Essayez « sérum », « crème » ou « rides ».', { q })}</p>}
          {results.map((p) => (
            <a key={p.slug} href="#" className="search__item" onClick={(e) => { e.preventDefault(); onClose(); go(`/produit/${p.slug}`); }}>
              <span className="search__img"><Img src={p.image} alt="" width="60" height="60" loading="lazy" /></span>
              <span><strong>{p.brand}</strong> <bdi className="ptitle">{p.name}</bdi><small>{[t(p.short), p.volume && ltr(p.volume)].filter(Boolean).join(' · ')}</small></span>
              <em>{fmt(p.price)}</em>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= Bande des marques qui défile (vrais logos) ================= */
export function BrandMarquee({ brands, reverse = false, label = 'Marques' }) {
  const row = (hidden) => (
    <ul className="marquee__row" aria-hidden={hidden || undefined}>
      {brands.map((b) => {
        const slug = b.slug && findBrand(b.slug) ? b.slug : logoBrand(b.name);
        const file = b.file.includes('/') || b.file.startsWith('m:') ? b.file : 'brands/' + b.file;
        const logo = <Img src={file} alt={hidden ? '' : b.name} width="240" height="240" loading="lazy" decoding="async" />;
        return (
          <li key={b.file} className={slug ? 'is-shop' : ''}>
            {slug ? <Link to={`/boutique?marque=${slug}`} tabIndex={hidden ? -1 : undefined} title={b.name}>{logo}</Link> : <span title={b.name}>{logo}</span>}
          </li>
        );
      })}
    </ul>
  );
  return (
    <div className={'marquee' + (reverse ? ' marquee--rev' : '')} role="region" aria-label={label}>
      <div className="marquee__track">{row(false)}{row(true)}</div>
    </div>
  );
}

/* ================= Carte produit (même construction que Cosmoplus) ================= */
export function ProductCard({ p, eager = false }) {
  const { add, notify } = useStore();
  const out = allOut(p);
  return (
    <Reveal className="card">
      <Link to={`/produit/${p.slug}`} className="card__media" aria-label={`${p.brand} ${p.name}`}>
        <Img src={p.image} alt={`${p.brand} ${p.name}`.trim()} width="1000" height="1000" loading={eager ? "eager" : "lazy"} decoding="async" />
        {out ? <span className="card__out">{t('Épuisé')}</span> : p.best ? <span className="card__out card__best">{t('Best-seller')}</span> : null}
      </Link>
      <div className="card__info">
        <strong className="price">{p.variants ? t('Dès') + ' ' : ''}{fmt(p.price)}{p.oldPrice > p.price ? <s className="price__old">{fmt(p.oldPrice)}</s> : null}</strong>
        <p className="card__brand">{p.brand && brandSlug(p.brand) ? <Link to={`/boutique?marque=${brandSlug(p.brand)}`}>{p.brand}</Link> : p.brand}</p>
        <h3 className="card__name"><Link to={`/produit/${p.slug}`}>{p.name}</Link></h3>
        {out ? (
          <span className="add-btn add-btn--off" aria-disabled="true">{t('Épuisé')}</span>
        ) : p.variants ? (
          <Link to={`/produit/${p.slug}`} className="add-btn">{t('Choisir')}</Link>
        ) : (
          <button className="add-btn" onClick={() => { add(p.slug); notify(t('{b} ajouté au panier', { b: p.brand || p.name })); }} aria-label={t('Ajouter {b} au panier', { b: `${p.brand} ${p.name}` })}>
            {t('Ajouter au panier')}
          </button>
        )}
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
  ['truck', 'Livraison 69 wilayas', 'Dès 24 h à Alger, partout en Algérie'],
  ['cash', 'Paiement à la livraison', 'Vous payez en recevant le colis'],
  ['shield', '100 % originaux', 'Importés de Corée, scellés'],
  ['chat', 'Conseil gratuit', 'Une réponse sur WhatsApp']
];

export function Promises({ compact = false }) {
  return (
    <ul className={'promises' + (compact ? ' promises--compact' : '')}>
      {PROMISES.map(([icon, ti, d]) => (
        <li key={ti}><span className="promises__icon"><Icon name={icon} size={compact ? 20 : 24} /></span><span><strong>{t(ti)}</strong>{t(d)}</span></li>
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
          <Link to="/" aria-label={t('Accueil')}><Logo gold className="footer__logo" /></Link>
          <p>{t('Soins coréens, dermocosmétique et maquillage originaux, livrés partout en Algérie.')}</p>
          <div className="footer__social">
            <a href={SHOP.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram"><Icon name="instagram" size={20} /></a>
            <a href={SHOP.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook"><Icon name="facebook" size={20} /></a>
            <a href={waLink()} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Icon name="whatsapp" size={20} /></a>
          </div>
        </div>
        <div className="footer__col">
          <h4>{t('Boutique')}</h4>
          <Link to="/boutique">{t('Tous les produits')}</Link>
          {CATEGORIES.map((c) => <Link key={c.slug} to={`/boutique?cat=${c.slug}`}>{t(c.label)}</Link>)}
          <Link to="/marques">{t('Marques')}</Link>
        </div>
        <div className="footer__col">
          <h4>{t('Aide')}</h4>
          <Link to="/livraison">{t('Livraison et tarifs')}</Link>
          <Link to="/panier">{t('Mon panier')}</Link>
          <Link to="/contact">{t('Contact')}</Link>
          <Link to="/conditions">{t('Conditions de vente')}</Link>
        </div>
        <div className="footer__col">
          <h4>{t('Nous joindre')}</h4>
          <a href={`tel:${SHOP.phone.replace(/\s/g, '')}`}><Icon name="phone" size={16} /><bdi dir="ltr">{SHOP.phone}</bdi></a>
          <a href={`mailto:${SHOP.email}`}><Icon name="mail" size={16} /><bdi dir="ltr">{SHOP.email}</bdi></a>
          <span><Icon name="clock" size={16} />{t(SHOP.hours)}</span>
          <span><Icon name="pin" size={16} />{t(SHOP.city)}</span>
        </div>
      </div>
      <div className="footer__bottom">
        <span>© {new Date().getFullYear()} {SHOP.fullName}. {t('Tous droits réservés.')}</span>
        <span>{t('Paiement à la livraison · 69 wilayas')}</span>
      </div>
    </footer>
  );
}

/* ================= Cartes catégories de l’accueil (photo) ================= */
// Photo choisie dans le panel (c.img) ; sinon une mise en scène de 3 produits de la catégorie.
// COVERS : pour chaque catégorie, 3 produits dont la photo est sur fond blanc (choisis à l’avance)
function pickTrio(slug) {
  const chosen = (COVERS[slug] || []).map(([s, i]) => { const p = PRODUCTS.find((x) => x.slug === s); return p && p.images?.[i] ? { slug: p.slug, image: p.images[i] } : null; }).filter(Boolean);
  if (chosen.length === 3) return chosen;
  const list = PRODUCTS.filter((p) => p.image && inCategory(p, slug));
  list.sort((a, b) => Number(Boolean(b.best)) - Number(Boolean(a.best)));
  const out = [];
  const brands = new Set();
  for (const p of list) { if (out.length === 3) break; if (brands.has(p.brand)) continue; brands.add(p.brand); out.push(p); }
  for (const p of list) { if (out.length === 3) break; if (!out.includes(p)) out.push(p); }
  return out;
}

export function CategoryCards() {
  const v = catalogVersion();
  const cards = useMemo(() => CATEGORIES.map((c) => ({ c, trio: c.img ? [] : pickTrio(c.slug) })), [v]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ul className="catcards">
      {cards.map(({ c, trio }) => (
        <li key={c.slug}>
          <Link to={`/boutique?cat=${c.slug}`} className="catcard">
            <span className={`catcard__media${c.img ? ' catcard__media--photo' : ''}`} aria-hidden="true">
              {c.img ? (
                <Img src={c.img} alt="" width="600" height="600" loading="lazy" decoding="async" />
              ) : (
                <>
                  <span className="catcard__stage" />
                  {!trio.length && <img className="catcard__mark" src={img('logo-bold.webp')} alt="" width="720" height="581" loading="lazy" />}
                  {trio.map((p, k) => <Img key={p.slug} className={`catcard__p catcard__p--${k}`} src={p.image} alt="" width="400" height="400" loading="lazy" decoding="async" />)}
                </>
              )}
            </span>
            <span className="catcard__label">{t(c.label)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* ================= Bouton WhatsApp flottant ================= */
export function WhatsAppFloat() {
  const { parts } = useRoute();
  useLang();
  if (parts[0] === 'commande') return null;
  return (
    <a className="wa-float" href={waLink(t('Bonjour Rzm Beauty !'))} target="_blank" rel="noopener noreferrer" aria-label={t('Nous écrire sur WhatsApp')}>
      <Icon name="whatsapp" size={30} />
    </a>
  );
}
