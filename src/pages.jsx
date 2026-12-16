import { useEffect, useMemo, useRef, useState } from 'react';
import { initiateCheckout, purchase, viewContent } from './pixel.js';
import { cartDone, saveCart } from './abandon.js';
const FREE_ALGER = 15000, FREE_OTHER = 20000;
const freeFrom = (code) => (Number(code) === 16 ? FREE_ALGER : FREE_OTHER);
import Icon from './Icon.jsx';
import Combobox from './Combobox.jsx';
import {
  BASE, BRAND_LIST, BRAND_LOGOS, cloudReady, brandSlug, BRANDS_KBEAUTY, isOut, CATEGORIES, CONCERNS, findBrand, findCategory, inCategory, DELIVERY_MODES, FAQ, findProduct, fmt, img, pad, PRODUCTS, SHOP, waLink, wName, WILAYAS, wilayaByCode
} from './data.js';
import { isAr, ltr, pickParagraphs, t, useLang } from './i18n.js';
import LOGOS from './brandLogos.json';
import { Img } from './media.jsx';
import { getOrder, go, Link, newOrderNumber, saveOrder, useRoute, useStore } from './store.jsx';
import {
  Accordion, BrandMarquee, CategoryCards, CartLine, EmptyCart, GlassButton, ProductCard, Promises, QtyStepper
} from './ui.jsx';

function useTitle(title, description) {
  const lang = useLang();
  useEffect(() => {
    document.title = title ? `${t(title)} | ${SHOP.fullName}` : `${SHOP.fullName} | ${t('Cosmétiques originaux en Algérie')}`;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', t(description));
    // adresse canonique : la page, avec seulement la catégorie ou la marque choisie
    const q = new URLSearchParams(location.search);
    const keep = ['cat', 'marque'].filter((k) => q.get(k)).map((k) => `${k}=${encodeURIComponent(q.get(k))}`).join('&');
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = `https://rzmshopping.com${location.pathname}${keep ? `?${keep}` : ''}`;
  }, [title, description, lang]);
}

/* En-tête d'une page marque : le logo en grand, centré (ou le nom si pas de logo net) */
function BrandHero({ brand, cat }) {
  const up = BRAND_LOGOS[brand.slug];
  if (up?.hd?.startsWith('m:')) {
    return (
      <header className="brand-hero">
        <h1 className="sr-only">{brand.name}{cat ? ` · ${t(cat.label)}` : ''}</h1>
        <Img className="brand-hero__logo" src={up.hd} alt={brand.name} decoding="async" style={{ width: 'auto', maxWidth: 'min(86vw, 560px)' }} />
        {cat ? <p className="brand-hero__cat">{t(cat.label)}</p> : null}
      </header>
    );
  }
  const l = LOGOS[brand.slug];
  return (
    <header className="brand-hero">
      <h1 className="sr-only">{brand.name}{cat ? ` · ${t(cat.label)}` : ''}</h1>
      {l ? (
        <img className={'brand-hero__logo' + (l[2] ? ' brand-hero__logo--tile' : '')} src={img(`brands-hd/${brand.slug}.webp`)} width={l[0]} height={l[1]}
          style={{ width: Math.round(l[0] / 1.5), aspectRatio: `${l[0]} / ${l[1]}` }} alt={brand.name} decoding="async" fetchPriority="high" />
      ) : (
        <p className="brand-hero__name" aria-hidden="true"><bdi dir="ltr">{brand.name}</bdi></p>
      )}
      {cat ? <p className="brand-hero__cat">{t(cat.label)}</p> : null}
    </header>
  );
}

/* ================================================================ Hero : diaporama des marques
   Toutes les photos font 1672 × 941. x / y : centre du bouton, en % de la photo (sous le nom de la marque). */
const SLIDES = [
  { slug: 'larocheposay', name: 'La Roche-Posay', x: 50, y: 75 },
  { slug: 'drmelaxin', name: 'Dr.Melaxin', x: 50, y: 63.5 },
  { slug: 'skin1004', name: 'SKIN1004', x: 50, y: 19.5, my: 21.5, sm: true },
  { slug: 'arencia', name: 'Arencia', x: 22, y: 59 },
  { slug: 'medicube', name: 'medicube', x: 24.5, y: 62.5 }
];
function HeroSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef(null);
  const n = SLIDES.length;
  const goTo = (k) => setI(((k % n) + n) % n);
  useEffect(() => {
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setTimeout(() => goTo(i + 1), 3000);
    return () => clearTimeout(id);
  }, [i, paused]);
  const onStart = (e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; setPaused(true); };
  const onEnd = (e) => {
    const s = touch.current; touch.current = null; setPaused(false);
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) goTo(i + (dx < 0 ? 1 : -1));
  };
  return (
    <section className="hslider" aria-roledescription="carrousel" aria-label={t('Nos marques à la une')} onTouchStart={onStart} onTouchEnd={onEnd}>
      <h1 className="sr-only">Rzm Beauty Makeup : {t('la beauté originale, livrée chez vous')}</h1>
      <div className="hslider__track" style={{ transform: `translateX(${-i * 100}%)` }}>
        {SLIDES.map((s, k) => (
          <div key={s.slug} className="hslider__slide" role="group" aria-roledescription="diapositive" aria-label={`${k + 1} / ${n} : ${s.name}`} aria-hidden={k !== i} inert={k !== i}>
            <Link to={`/boutique?marque=${s.slug}`} className="hslider__img" tabIndex={-1} aria-hidden="true">
              <img src={img(`hero/${s.slug}.webp`)} srcSet={`${img(`hero/${s.slug}-900.webp`)} 900w, ${img(`hero/${s.slug}.webp`)} 1672w`} sizes="100vw"
                width="1672" height="941" alt="" decoding="async" loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : undefined} />
            </Link>
            <div className={'hslider__cta' + (s.sm ? ' hslider__cta--sm' : '')} style={{ '--x': s.x + '%', '--y': s.y + '%', '--my': (s.my || s.y) + '%' }}>
              <GlassButton to={`/boutique?marque=${s.slug}`} variant="light" size="md" label={t('Découvrir {b}', { b: s.name })}>{t('Découvrir')} <Icon name="arrow" size={17} /></GlassButton>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="hslider__nav hslider__nav--prev" onClick={() => goTo(i - 1)} aria-label={t('Photo précédente')}><Icon name="chevronLeft" size={22} /></button>
      <button type="button" className="hslider__nav hslider__nav--next" onClick={() => goTo(i + 1)} aria-label={t('Photo suivante')}><Icon name="chevron" size={22} /></button>
      <div className="hslider__dots">
        {SLIDES.map((s, k) => (
          <button key={s.slug} type="button" className={k === i ? 'is-on' : ''} aria-label={s.name} aria-current={k === i ? 'true' : undefined} onClick={() => goTo(k)} />
        ))}
      </div>
    </section>
  );
}

/* ================================================================ Accueil */
export function Home() {
  useTitle(null, 'Rzm Beauty : soins coréens et dermocosmétique originaux. Paiement à la livraison dans les 69 wilayas.');
  return (
    <>
      <section className="brands" aria-label={t('Nos marques')}>
        <BrandMarquee brands={BRANDS_KBEAUTY} label={t('Marques coréennes')} />
      </section>

      <HeroSlider />

      <section className="section promises-band"><Promises /></section>

      <section className="section" aria-labelledby="t-besoin">
        <div className="section__head"><h2 id="t-besoin" className="h2">{t('Nos catégories')}</h2></div>
        <CategoryCards />
      </section>

      {PRODUCTS.some((x) => x.best) && (
        <section className="section" aria-labelledby="t-best">
          <div className="section__head">
            <h2 id="t-best" className="h2">{t('Best-sellers')}</h2>
            <Link to="/boutique" className="more-link">{t('Toute la boutique')} <Icon name="arrow" size={18} /></Link>
          </div>
          <div className="grid">
            {PRODUCTS.filter((x) => x.best).slice(0, 8).map((p, k) => <ProductCard key={p.slug} p={p} index={k} />)}
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="t-new">
        <div className="section__head">
          <h2 id="t-new" className="h2">{t('Nouveautés')}</h2>
          <Link to="/boutique" className="more-link">{t('Toute la boutique')} <Icon name="arrow" size={18} /></Link>
        </div>
        <div className="grid">
          {[...PRODUCTS.filter((x) => x.rank < 0), ...PRODUCTS.slice(3).filter((x) => !(x.rank < 0))].slice(0, 8).map((p, k) => <ProductCard key={p.slug} p={p} index={k} />)}
        </div>
      </section>

      <section className="banner" aria-label="SKIN1004 Madagascar Centella">
        <div className="banner__inner">
          <Link to="/produit/madagascar-centella-teca-soothing-toner-210-ml" className="banner__link" tabIndex={-1} aria-hidden="true">
            <img src={img("banner-skin1004.webp")} width="1672" height="941" loading="lazy" decoding="async" alt="" />
          </Link>
          <div className="banner__cta">
            <GlassButton to="/produit/madagascar-centella-teca-soothing-toner-210-ml" variant="light" size="md" label={t('Découvrir le SKIN1004 Teca Soothing Toner')}>{t('Découvrir')} <Icon name="arrow" size={17} /></GlassButton>
          </div>
        </div>
      </section>

      <section className="section faq" aria-labelledby="t-faq">
        <div className="faq__side">
          <h2 id="t-faq" className="h2">{t('Vos questions')}</h2>
          <p>{t('Une autre question ? Nous répondons vite sur WhatsApp, avec un conseil adapté à votre peau.')}</p>
          <a className="wa-link" href={waLink(t('Bonjour Rzm Beauty, j’aimerais un conseil pour ma peau.'))} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={22} />{t('Demander un conseil')}
          </a>
        </div>
        <Accordion items={FAQ.map(([q, a]) => [t(q), t(a)])} />
      </section>
    </>
  );
}

/* ================================================================ Boutique */
export function Shop() {
  const { query } = useRoute();
  const soin = query.get('soin') || 'tous';
  const cat = findCategory(query.get('cat') || '');
  const brand = findBrand(query.get('marque') || '');
  const [sort, setSort] = useState('pop');
  const [limit, setLimit] = useState(24);
  useEffect(() => { setLimit(24); }, [cat?.slug, brand?.slug, soin, sort]);
  const label = brand ? brand.name : cat ? t(cat.label) : soin !== 'tous' && CONCERNS[soin] ? `${t('Soins')} ${t(CONCERNS[soin].label).toLowerCase()}` : null;
  // garde la marque quand on change de catégorie, et l'inverse
  const withQ = (c, m) => { const q = new URLSearchParams(); if (c) q.set('cat', c); if (m) q.set('marque', m); const x = q.toString(); return '/boutique' + (x ? '?' + x : ''); };
  const brandsHere = useMemo(() => { const m = new Map(); PRODUCTS.forEach((p) => { if (cat && !inCategory(p, cat.slug)) return; const k = brandSlug(p.brand); if (k) m.set(k, p.brand); }); return [...m].sort((a, b) => a[1].localeCompare(b[1], 'fr', { sensitivity: 'base' })); }, [cat]);
  const subs = cat ? (cat.children || (cat.parents.length ? cat.parents[cat.parents.length - 1].children : null)) : CATEGORIES;
  useTitle(label || 'Boutique', label ? `${label} : produits 100 % originaux chez Rzm Beauty, au meilleur prix. Paiement à la livraison dans les 69 wilayas d’Algérie.` : 'Tous les produits Rzm Beauty : soins coréens, dermocosmétique, maquillage.');
  const list = useMemo(() => {
    const l = PRODUCTS.filter((p) => (cat ? inCategory(p, cat.slug) : true) && (brand ? brandSlug(p.brand) === brand.slug : true) && (soin === 'tous' || (p.concerns || []).includes(soin)));
    if (sort === 'asc') return [...l].sort((a, b) => a.price - b.price);
    if (sort === 'desc') return [...l].sort((a, b) => b.price - a.price);
    return l;
  }, [soin, sort, cat, brand]);
  return (
    <div className="page">
      {brand ? <BrandHero brand={brand} cat={cat} /> : (
        <>
        <nav className="crumbs" aria-label={t('Fil d’Ariane')}><Link to="/">{t('Accueil')}</Link><Icon name="chevron" size={14} />{cat || brand ? <><Link to="/boutique">{t('Boutique')}</Link>{brand && <><Icon name="chevron" size={14} /><Link to="/marques">{t('Marques')}</Link>{cat ? <><Icon name="chevron" size={14} /><Link to={withQ('', brand.slug)}>{brand.name}</Link></> : null}</>}{cat && cat.parents.map((x) => <span key={x.slug} className="crumbs__part"><Icon name="chevron" size={14} /><Link to={withQ(x.slug, brand?.slug)}>{t(x.label)}</Link></span>)}<Icon name="chevron" size={14} /><span>{cat ? t(cat.label) : brand.name}</span></> : <span>{t('Boutique')}</span>}</nav>
        <header className="page__head">
          <h1 className="h1">{brand && cat ? <>{brand.name} · {t(cat.label)}</> : label || t('Tous nos produits')}</h1>
          <p>{brand ? t('Tous les produits {b} originaux, paiement à la livraison partout en Algérie.', { b: brand.name }) : t('Soins, dermocosmétique et maquillage originaux. Paiement à la livraison partout en Algérie.')}</p>
        </header>
        </>
      )}
      <div className="toolbar">
        <div className="chips" role="group" aria-label={t('Catégories')}>
          {(cat ? [{ slug: cat.parents.length ? cat.parents[cat.parents.length - 1].slug : '', label: 'Tout', all: true }, ...(subs || [])] : [{ slug: '', label: 'Tout', all: true }, ...CATEGORIES]).map((c) => {
            const on = c.all ? (cat ? false : soin === 'tous') : cat?.slug === c.slug;
            return <Link key={c.slug + c.label} to={withQ(c.slug, brand?.slug)} className={'chip' + (on ? ' is-on' : '')} aria-current={on ? 'true' : undefined}>{t(c.label)}</Link>;
          })}
        </div>
        <div className="toolbar__selects">
        <label className="sort">
          <span>{t('Marque')}</span>
          <select value={brand?.slug || ''} onChange={(e) => go(withQ(cat?.slug, e.target.value))}>
            <option value="">{t('Toutes les marques')}</option>
            {brandsHere.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          <Icon name="chevronDown" size={16} />
        </label>
        <label className="sort">
          <span>{t('Trier')}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="pop">{t('Les plus demandés')}</option>
            <option value="asc">{t('Prix croissant')}</option>
            <option value="desc">{t('Prix décroissant')}</option>
          </select>
          <Icon name="chevronDown" size={16} />
        </label>
        </div>
      </div>
      <p className="count">{t(list.length > 1 ? '{n} produits' : '{n} produit', { n: ltr(list.length) })}</p>
      {list.length ? (
        <>
          <div className="grid">{list.slice(0, limit).map((p, k) => <ProductCard key={p.slug} p={p} index={k} eager={k < 4} />)}</div>
          {list.length > limit && (
            <div className="more">
              <p>{t('{a} sur {b} produits', { a: ltr(limit), b: ltr(list.length) })}</p>
              <button type="button" className="more__btn" onClick={() => setLimit((n) => n + 24)}>{t('Voir plus de produits')}</button>
            </div>
          )}
        </>
      ) : (
        <div className="empty"><h3>{t('Bientôt disponible')}</h3><p>{t('Les produits de cette catégorie arrivent très vite.')}</p><Link to="/boutique" className="more-link">{t('Voir tous les produits')} <Icon name="arrow" size={18} /></Link></div>
      )}
      <section className="section promises-band"><Promises /></section>
    </div>
  );
}

/* ================================================================ Fiche produit */
function useDescription(p) {
  const [d, setD] = useState(null);
  const lang = useLang();
  useEffect(() => {
    setD(null);
    if (!p?.imported) return undefined;
    let live = true;
    const legacy = () => (p.file
      ? fetch(`${BASE}catalog/${p.file}.json`).then((r) => (r.ok ? r.json() : { d: [] })).then((j) => ({ legacy: j.d || [] }))
      : Promise.resolve({ legacy: [] }));
    import('./cloud.js').then((m) => m.getProductDoc(p.page || p.slug))
      .then((doc) => (doc && (doc.descFr || doc.descAr) ? { fr: doc.descFr || '', ar: doc.descAr || '' } : legacy()))
      .catch(legacy)
      .then((x) => live && setD(x))
      .catch(() => live && setD({ legacy: [] }));
    return () => { live = false; };
  }, [p?.slug]);
  if (!d) return null;
  if (d.legacy) return pickParagraphs(d.legacy) || [];
  const text = lang === 'ar' ? d.ar || d.fr : d.fr || d.ar;
  return text.split(/\n+/).map((x) => x.trim()).filter(Boolean);
}

export function ProductPage({ slug }) {
  const p = findProduct(slug);
  const { add, notify } = useStore();
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [opt, setOpt] = useState(0);
  const [stuck, setStuck] = useState(false);
  // le bouton WhatsApp flottant monte au-dessus de la barre d’achat
  useEffect(() => { document.body.classList.toggle('buy-stuck', stuck); return () => document.body.classList.remove('buy-stuck'); }, [stuck]);
  const desc = useDescription(p);
  const title = p ? `${p.brand} ${p.name}`.trim() : 'Produit introuvable';
  useTitle(title, p ? `${title}${p.volume ? ` (${p.volume})` : ''} à ${fmt(p.price)} : produit original. Paiement à la livraison dans les 69 wilayas d’Algérie.` : undefined);
  useEffect(() => { setQty(1); setView(0); setOpt(0); }, [slug]);
  useEffect(() => { viewContent(p); }, [slug, Boolean(p)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = document.getElementById('buy-box');
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [slug]);
  const others = useMemo(() => {
    if (!p) return [];
    const main = (p.categories || [])[0];
    const same = PRODUCTS.filter((x) => x.slug !== p.slug && main && x.categories?.includes(main));
    const pool = same.length >= 4 ? same : PRODUCTS.filter((x) => x.slug !== p.slug && (x.brand === p.brand || x.categories?.some((c) => p.categories?.includes(c))));
    return pool.slice(0, 8);
  }, [p?.slug]);
  if (!p) return cloudReady() ? <NotFound /> : <div className="page"><p className="desc__wait">{t('Chargement…')}</p></div>;
  const views = p.images || [p.image, p.imageTall];
  const price = p.variants ? p.variants[opt][1] : p.price;
  const id = p.variants ? `${p.slug}~${opt}` : p.slug;
  const out = isOut(findProduct(id));
  const main = findCategory((p.categories || [])[0] || '');
  const buy = (now = false) => {
    if (out) return;
    add(id, qty, { open: !now });
    if (now) go('/commande');
    else notify(t(qty > 1 ? '{q} × {b} ajoutés au panier' : '{q} × {b} ajouté au panier', { q: qty, b: p.brand || p.name }));
  };

  return (
    <div className="page product">
      <nav className="crumbs" aria-label={t('Fil d’Ariane')}>
        <Link to="/">{t('Accueil')}</Link><Icon name="chevron" size={14} />
        <Link to="/boutique">{t('Boutique')}</Link><Icon name="chevron" size={14} />
        {main ? <><Link to={`/boutique?cat=${main.slug}`}>{t(main.label)}</Link><Icon name="chevron" size={14} /></> : null}
        {p.brand && brandSlug(p.brand) ? <Link to={`/boutique?marque=${brandSlug(p.brand)}`}>{p.brand}</Link> : <span>{p.name}</span>}
      </nav>
      <div className="product__main">
        <div className="gallery">
          <div className="gallery__stage">
            {views.map((v, k) => (
              <Img key={v} src={v} alt={k === 0 ? title : ''} className={k === view ? 'is-on' : ''} width="1000" height="1000" fetchPriority={k === 0 ? 'high' : undefined} loading={k === 0 ? 'eager' : 'lazy'} />
            ))}
          </div>
          {views.length > 1 && (
            <div className="gallery__thumbs" role="group" aria-label={t('Photos du produit')}>
              {views.map((v, k) => (
                <button key={v} className={k === view ? 'is-on' : ''} onClick={() => setView(k)} aria-label={`${t('Photo')} ${k + 1}`} aria-pressed={k === view}>
                  <Img src={v} alt="" width="80" height="80" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="buy" id="buy-box">
          {p.brand && <p className="buy__brand">{brandSlug(p.brand) ? <Link to={`/boutique?marque=${brandSlug(p.brand)}`}>{p.brand}</Link> : p.brand}</p>}
          <h1 className="buy__name">{p.name}</h1>
          {(p.short || p.volume) && <p className="buy__short">{[t(p.short), p.volume && ltr(p.volume)].filter(Boolean).join(' · ')}</p>}
          {p.pack?.length > 0 && (
            <div className="buy__pack">
              <p>{t('Contenu du pack')}</p>
              <ul>{p.pack.map((x, k) => <li key={k} dir="auto"><Icon name="check" size={16} />{x}</li>)}</ul>
            </div>
          )}
          <div className="buy__price">
            <strong>{fmt(price)}</strong>
            {!p.variants && p.oldPrice > price ? <s className="price__old">{fmt(p.oldPrice)}</s> : null}
            {out ? <span className="stock stock--out">{t('Épuisé')}</span> : <span className="stock"><Icon name="check" size={16} />{t('En stock')}</span>}
          </div>
          {p.hook && <p className="buy__hook">{t(p.hook)}</p>}

          {p.variants && (
            <div className="options" role="radiogroup" aria-label={t('Choisir une option')}>
              <p className="options__label">{t('Option')} : <strong>{p.variants[opt][0]}</strong></p>
              <div className="options__list">
                {p.variants.map(([ot, pr], k) => (
                  <button key={ot + k} type="button" role="radio" aria-checked={k === opt} className={'option' + (k === opt ? ' is-on' : '')} onClick={() => setOpt(k)}>
                    <span>{ot}</span><small>{fmt(pr)}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="buy__actions">
            <QtyStepper value={qty} onChange={setQty} />
            {out ? <p className="buy__out">{t('Ce produit est épuisé pour le moment.')}</p> : <GlassButton variant="rose" size="lg" block onClick={() => buy(false)}>{t('Ajouter au panier')} <Icon name="bag" size={18} /></GlassButton>}
          </div>
          {out ? <a className="buy__ask" href={waLink(t('Bonjour, je voudrais être prévenue du retour de : {p}', { p: title }))} target="_blank" rel="noreferrer">{t('Me prévenir sur WhatsApp')}</a> : <GlassButton variant="light" size="lg" block onClick={() => buy(true)}>{t('Commander maintenant')} <Icon name="arrow" size={19} /></GlassButton>}

          <Promises compact />
        </div>
      </div>

      <section className="details" aria-label={t('Détails du produit')}>
        {p.imported ? (
          <div className="desc">
            <h2 className="h2">{t('Description')}</h2>
            {desc === null ? <p className="desc__wait">{t('Chargement…')}</p> : desc.length ? desc.map((d, k) => <p key={k} dir="auto">{d}</p>) : <p>{t('Produit original, vendu dans son emballage d’origine scellé.')}</p>}
          </div>
        ) : (
          <Accordion
            items={[
              [t('Description'), <p key="d">{t(p.description)}</p>],
              [t('Bienfaits'), <ul key="b" className="ticks">{p.benefits.map((b) => <li key={b}><Icon name="check" size={18} />{t(b)}</li>)}</ul>],
              [t('Actifs clés'), <dl key="i" className="actives">{p.ingredients.map(([n, d]) => <div key={n}><dt>{t(n)}</dt><dd>{t(d)}</dd></div>)}</dl>],
              [t('Utilisation'), <ol key="u" className="howto">{p.usage.map((u) => <li key={u}>{t(u)}</li>)}</ol>],
              [t('Type de peau'), <p key="s">{t(p.skin)}</p>]
            ]}
          />
        )}
      </section>

      {others.length > 0 && (
        <section className="section" aria-labelledby="t-complete">
          <div className="section__head"><h2 id="t-complete" className="h2">{t('Vous aimerez aussi')}</h2></div>
          <div className="grid grid--2">{others.map((x, k) => <ProductCard key={x.slug} p={x} index={k} />)}</div>
        </section>
      )}

      <div className={'sticky-buy' + (stuck ? ' is-on' : '')} aria-hidden={!stuck}>
        <span className="sticky-buy__img"><Img src={p.image} alt="" width="48" height="48" /></span>
        <span className="sticky-buy__txt"><strong>{p.brand || p.name}</strong>{fmt(price)}</span>
        <button className="sticky-buy__btn" onClick={() => buy(false)} tabIndex={stuck ? 0 : -1}><Icon name="bag" size={18} />{t('Ajouter')}</button>
      </div>
    </div>
  );
}

/* ================================================================ Panier */
export function CartPage() {
  useTitle('Panier');
  const { lines, subtotal, count } = useStore();
  return (
    <div className="page">
      <nav className="crumbs" aria-label={t('Fil d’Ariane')}><Link to="/">{t('Accueil')}</Link><Icon name="chevron" size={14} /><span>{t('Panier')}</span></nav>
      <header className="page__head"><h1 className="h1">{t('Votre panier')}</h1></header>
      {lines.length === 0 ? <EmptyCart /> : (
        <div className="cartpage">
          <ul className="cartpage__lines">{lines.map((l) => <CartLine key={l.slug} line={l} />)}</ul>
          <aside className="summary">
            <h2>{t('Récapitulatif')}</h2>
            <div className="summary__row"><span>{t(count > 1 ? '{n} articles' : '{n} article', { n: ltr(count) })}</span><span>{fmt(subtotal)}</span></div>
            <div className="summary__row"><span>{t('Livraison')}</span><span>{subtotal >= FREE_ALGER ? t(subtotal >= FREE_OTHER ? 'Offerte' : 'Offerte à Alger') : t('Selon la wilaya')}</span></div>
            <div className="summary__row summary__total"><span>{t('Sous-total')}</span><strong>{fmt(subtotal)}</strong></div>
            <GlassButton to="/commande" variant="rose" size="lg" block>{t('Passer la commande')} <Icon name="arrow" size={19} /></GlassButton>
            <Link to="/boutique" className="cart__view">{t('Continuer mes achats')}</Link>
            <Promises compact />
          </aside>
        </div>
      )}
    </div>
  );
}

/* ================================================================ Commande */
const PHONE_RE = /^0[5-7]\d{8}$/;
const cleanPhone = (v) => v.replace(/[\s.-]/g, '').replace(/^\+?213/, '0');

export function Checkout() {
  useTitle('Commande');
  const { lines, subtotal, clear } = useStore();
  const [communes, setCommunes] = useState(null);
  const started = useRef(false);
  useEffect(() => { if (!started.current && lines.length) { started.current = true; initiateCheckout(lines, subtotal); } }, [lines.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const [f, setF] = useState({ name: '', phone: '', wilaya: '', commune: '', mode: 'domicile', address: '', note: '' });
  const [touched, setTouched] = useState({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  useEffect(() => { import('./communes.json').then((m) => setCommunes(m.default)); }, []);

  const w = f.wilaya ? wilayaByCode(f.wilaya) : null;
  const has = (k) => w && w[k] !== null && w[k] !== undefined;
  const mode = w && !has(f.mode) ? (has('domicile') ? 'domicile' : 'bureau') : f.mode;
  // livraison offerte : Alger dès 15 000 DA, ailleurs dès 20 000 DA
  const fee = w ? (subtotal >= freeFrom(w.code) ? 0 : Number(w[mode]) || 0) : 0;
  const total = subtotal + fee;
  const communeList = (communes && f.wilaya && communes[f.wilaya]?.communes) || [];
  // panier abandonné : déposé dès qu’un numéro valide est saisi, mis à jour pendant la saisie
  const phoneOk = /^0[5-7]\d{8}$/.test(cleanPhone(f.phone));
  useEffect(() => {
    if (!phoneOk || !lines.length || sending) return undefined;
    const t = setTimeout(() => saveCart({
      name: f.name.trim(), phone: cleanPhone(f.phone), wilaya: w ? `${pad(w.code)} ${w.name}` : '', commune: f.commune, mode,
      address: f.address.trim(), note: f.note.trim(), lang: isAr() ? 'ar' : 'fr',
      items: lines.map((l) => ({ name: l.product.name, brand: l.product.brand || '', qty: l.qty, price: l.product.price, slug: l.product.page || l.slug })),
      subtotal, total,
    }), 1200);
    return () => clearTimeout(t);
  }, [phoneOk, f.name, f.phone, f.wilaya, f.commune, mode, f.address, f.note, lines, subtotal, total, sending]); // eslint-disable-line react-hooks/exhaustive-deps

  const errors = {
    name: f.name.trim().length < 3 ? t('Indiquez votre nom et prénom.') : '',
    phone: !PHONE_RE.test(cleanPhone(f.phone)) ? t('Numéro à 10 chiffres commençant par 05, 06 ou 07.') : '',
    wilaya: !f.wilaya ? t('Choisissez votre wilaya.') : '',
    commune: !f.commune.trim() ? t('Choisissez votre commune.') : '',
    address: mode === 'domicile' && f.address.trim().length < 4 ? t('Indiquez votre adresse (quartier, rue, repère).') : ''
  };
  const outLines = lines.filter((l) => isOut(l.product));
  const valid = Object.values(errors).every((e) => !e) && outLines.length === 0;
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const err = (k) => (touched[k] || touched.all) && errors[k];

  if (!lines.length) {
    return (
      <div className="page">
        <header className="page__head"><h1 className="h1">{t('Commande')}</h1></header>
        <EmptyCart />
      </div>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    setTouched({ all: true });
    if (!valid) {
      const first = Object.keys(errors).find((k) => errors[k]);
      document.querySelector(`[data-field="${first}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSending(true);
    setSendError(false);
    const order = {
      number: newOrderNumber(),
      createdAt: new Date().toISOString(),
      customer: { name: f.name.trim(), phone: cleanPhone(f.phone) },
      delivery: { wilayaCode: pad(w.code), wilaya: w.name, commune: f.commune.trim(), mode, address: mode === 'domicile' ? f.address.trim() : '', delay: w.delay },
      note: f.note.trim(),
      items: lines.map((l) => ({ slug: l.slug, brand: l.product.brand, name: l.product.name, price: l.product.price, qty: l.qty })),
      subtotal, shippingFee: fee, total, payment: 'livraison', status: 'nouvelle'
    };
    const finish = (number) => { cartDone(number); purchase(lines, total, number); saveOrder({ ...order, number }); clear(); go(`/merci?n=${number}`); };
    const cloudOrder = {
      number: order.number, status: 'nouvelle', stockApplied: false, lang: isAr() ? 'ar' : 'fr',
      customer: { fullName: order.customer.name, phone: order.customer.phone },
      shipping: { wilayaCode: w.code, wilaya: w.name, commune: order.delivery.commune, mode, address: order.delivery.address, fee },
      items: lines.map((l) => ({
        productId: l.product.page || l.product.slug, option: l.product.option ?? null, optionIndex: l.slug.includes('~') ? Number(l.slug.split('~')[1]) : null,
        brand: l.product.brand || '', name: l.product.name, image: l.product.image || '', volume: l.product.volume || '',
        qty: l.qty, unitPrice: l.product.price, lineTotal: l.product.price * l.qty
      })),
      subtotal, total, note: order.note || null
    };
    import('./cloud.js').then((m) => m.createOrder(cloudOrder, newOrderNumber))
      .then(finish)
      .catch(() => { setSending(false); setSendError(true); });
  };

  return (
    <div className="page">
      <nav className="crumbs" aria-label={t('Fil d’Ariane')}><Link to="/panier">{t('Panier')}</Link><Icon name="chevron" size={14} /><span>{t('Commande')}</span></nav>
      <header className="page__head">
        <h1 className="h1">{t('Finaliser la commande')}</h1>
        <p>{t('Aucun paiement en ligne : vous réglez en espèces à la réception du colis.')}</p>
      </header>
      <form className="checkout" onSubmit={submit} noValidate>
        <div className="checkout__form">
          <fieldset className="co-step">
            <legend><span>1</span>{t('Vos coordonnées')}</legend>
            <div className="field" data-field="name">
              <label className="label" htmlFor="co-name">{t('Nom et prénom')}</label>
              <input id="co-name" className={'input' + (err('name') ? ' is-bad' : '')} value={f.name} onChange={set('name')} onBlur={() => setTouched((t) => ({ ...t, name: true }))} autoComplete="name" placeholder={t('Ex. Amina Benali')} />
              {err('name') && <p className="field__err"><Icon name="alert" size={15} />{errors.name}</p>}
            </div>
            <div className="field" data-field="phone">
              <label className="label" htmlFor="co-phone">{t('Téléphone')}</label>
              <input id="co-phone" className={'input' + (err('phone') ? ' is-bad' : '')} value={f.phone} onChange={set('phone')} onBlur={() => setTouched((t) => ({ ...t, phone: true }))} inputMode="tel" autoComplete="tel" dir="ltr" placeholder="05 55 12 34 56" />
              {err('phone') ? <p className="field__err"><Icon name="alert" size={15} />{errors.phone}</p> : <p className="field__hint">{t('Le livreur vous appellera sur ce numéro.')}</p>}
            </div>
          </fieldset>

          <fieldset className="co-step">
            <legend><span>2</span>{t('Livraison')}</legend>
            <div className="field-row">
              <div className="field" data-field="wilaya">
                <Combobox
                  id="co-wilaya" name="wilaya" label={t('Wilaya')} placeholder={t('Rechercher votre wilaya')}
                  options={WILAYAS.map((x) => ({ value: String(x.code), label: wName(x), hint: pad(x.code) }))}
                  value={f.wilaya}
                  onChange={(v) => { setF((s) => ({ ...s, wilaya: v, commune: '' })); setTouched((t) => ({ ...t, wilaya: true })); }}
                />
                {err('wilaya') && <p className="field__err"><Icon name="alert" size={15} />{errors.wilaya}</p>}
              </div>
              <div className="field" data-field="commune">
                {communeList.length ? (
                  <Combobox
                    key={f.wilaya}
                    id="co-commune" name="commune" label={t('Commune')} placeholder={t('Rechercher votre commune')}
                    options={communeList.map((c, k) => ({ value: c, label: isAr() ? communes[f.wilaya].ar?.[k] || c : c }))}
                    value={f.commune}
                    onChange={(v) => { setF((s) => ({ ...s, commune: v })); setTouched((t) => ({ ...t, commune: true })); }}
                  />
                ) : (
                  <>
                    <label className="label" htmlFor="co-commune-txt">{t('Commune')}</label>
                    <input id="co-commune-txt" className={'input' + (err('commune') ? ' is-bad' : '')} value={f.commune} onChange={set('commune')} disabled={!f.wilaya} placeholder={f.wilaya ? t('Votre commune') : t('Choisissez d’abord la wilaya')} />
                  </>
                )}
                {err('commune') && <p className="field__err"><Icon name="alert" size={15} />{errors.commune}</p>}
              </div>
            </div>

            <div className="modes" role="radiogroup" aria-label={t('Mode de livraison')}>
              {Object.entries(DELIVERY_MODES).map(([k, m]) => {
                const price = w ? w[k] : null;
                const off = w && (price === null || price === undefined);
                return (
                  <label key={k} className={'mode' + (mode === k ? ' is-on' : '') + (off ? ' is-off' : '')}>
                    <input type="radio" name="mode" value={k} checked={mode === k} onChange={set('mode')} disabled={off} />
                    <Icon name={k === 'domicile' ? 'home' : 'box'} size={22} />
                    <span className="mode__txt"><strong>{t(m.label)}</strong>{off ? t('Indisponible dans cette wilaya') : t(m.hint)}</span>
                    <span className="mode__price">{w ? (off ? '' : price === 0 ? t('Offerte') : fmt(price)) : t('Selon wilaya')}</span>
                  </label>
                );
              })}
            </div>

            {mode === 'domicile' && (
              <div className="field" data-field="address">
                <label className="label" htmlFor="co-address">{t('Adresse')}</label>
                <input id="co-address" className={'input' + (err('address') ? ' is-bad' : '')} value={f.address} onChange={set('address')} onBlur={() => setTouched((t) => ({ ...t, address: true }))} autoComplete="street-address" placeholder={t('Quartier, rue, numéro, point de repère')} />
                {err('address') && <p className="field__err"><Icon name="alert" size={15} />{errors.address}</p>}
              </div>
            )}
            <div className="field">
              <label className="label" htmlFor="co-note">{t('Note pour la livraison')} <span className="opt">{t('facultatif')}</span></label>
              <textarea id="co-note" className="input" rows="3" value={f.note} onChange={set('note')} placeholder={t('Horaires de disponibilité, précisions…')} />
            </div>
          </fieldset>
        </div>

        <aside className="summary checkout__summary">
          <h2>{t('Votre commande')}</h2>
          <ul className="mini-lines">
            {lines.map((l) => (
              <li key={l.slug}>
                <span className={`mini-lines__img tint-${l.product.tint}`}><Img src={l.product.image} alt="" width="56" height="56" /><b>{l.qty}</b></span>
                <span className="mini-lines__name"><strong>{l.product.brand}</strong><bdi className="ptitle">{l.product.name}</bdi><small>{t('Quantité')} : {l.qty}</small></span>
                <span>{fmt(l.qty * l.product.price)}</span>
              </li>
            ))}
          </ul>
          <div className="summary__row"><span>{t('Sous-total')}</span><span>{fmt(subtotal)}</span></div>
          <div className="summary__row"><span>{t('Livraison')}{w ? ` · ${wName(w)}` : ''}</span><span>{w ? (fee === 0 ? t('Offerte') : fmt(fee)) : t('Choisissez la wilaya')}</span></div>
          {w && <div className="summary__row summary__muted"><span>{t('Délai estimé')}</span><span>{t(w.delay)}</span></div>}
          <div className="summary__row summary__total"><span>{t('Total à payer')}</span><strong>{fmt(total)}</strong></div>
          {outLines.length > 0 && <p className="checkout__err" role="alert">{t("Épuisé entre-temps : {p}. Retirez-le du panier pour continuer.", { p: outLines.map((l) => l.product.name).join(", ") })}</p>}
          {sendError && <p className="checkout__err" role="alert">{t("La commande n’est pas partie (connexion). Réessayez, ou commandez sur WhatsApp.")} <a href={waLink()} target="_blank" rel="noreferrer">WhatsApp</a></p>}
          <GlassButton type="submit" variant="rose" size="lg" block disabled={sending || outLines.length > 0}>
            {sending ? t('Envoi…') : <>{t('Confirmer la commande')} <Icon name="check" size={19} /></>}
          </GlassButton>
          <p className="summary__pay"><Icon name="cash" size={18} />{t('Paiement en espèces à la livraison')}</p>
        </aside>
      </form>
    </div>
  );
}

/* ================================================================ Merci */
export function Thanks() {
  useTitle('Commande confirmée');
  const { query } = useRoute();
  const order = getOrder(query.get('n'));
  if (!order) {
    return (
      <div className="page thanks">
        <h1 className="h1">{t('Commande introuvable')}</h1>
        <p>{t('Cette commande n’existe pas sur cet appareil.')}</p>
        <GlassButton to="/boutique" variant="rose">{t('Retour à la boutique')}</GlassButton>
      </div>
    );
  }
  const msg = [
    `Bonjour Rzm Beauty, voici ma commande ${order.number} :`,
    ...order.items.map((i) => `- ${i.qty} × ${i.brand} ${i.name} (${fmt(i.price * i.qty)})`),
    `Livraison ${DELIVERY_MODES[order.delivery.mode].label.toLowerCase()} : ${order.shippingFee ? fmt(order.shippingFee) : 'offerte'}`,
    `Total : ${fmt(order.total)}`,
    `${order.customer.name}, ${order.customer.phone}`,
    `${order.delivery.wilayaCode} ${order.delivery.wilaya}, ${order.delivery.commune}${order.delivery.address ? `, ${order.delivery.address}` : ''}`
  ].join('\n');
  return (
    <div className="page thanks">
      <span className="thanks__badge"><Icon name="check" size={34} stroke={2} /></span>
      <h1 className="h1">{t('Merci {n}, votre commande est enregistrée', { n: order.customer.name.split(' ')[0] })}</h1>
      <p className="thanks__lead">{t('Commande')} <strong dir="ltr">{order.number}</strong>. {t('Nous vous appelons au')} <strong dir="ltr">{order.customer.phone}</strong> {t('pour la confirmer, puis votre colis est expédié.')}</p>
      <div className="thanks__card">
        <ul className="mini-lines">
          {order.items.map((i) => {
            const p = findProduct(i.slug);
            return (
              <li key={i.slug}>
                <span className={`mini-lines__img tint-${p?.tint}`}>{p && <Img src={p.image} alt="" width="56" height="56" />}<b>{i.qty}</b></span>
                <span className="mini-lines__name"><strong>{i.brand}</strong><bdi className="ptitle">{i.name}</bdi><small>{t('Quantité')} : {i.qty}</small></span>
                <span>{fmt(i.price * i.qty)}</span>
              </li>
            );
          })}
        </ul>
        <div className="summary__row"><span>{t('Livraison')} · {wName(wilayaByCode(order.delivery.wilayaCode)) || order.delivery.wilaya}, {order.delivery.commune}</span><span>{order.shippingFee ? fmt(order.shippingFee) : t('Offerte')}</span></div>
        <div className="summary__row summary__total"><span>{t('À payer à la livraison')}</span><strong>{fmt(order.total)}</strong></div>
      </div>
      <div className="thanks__ctas">
        <a className="wa-link" href={waLink(msg)} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={22} />{t('Envoyer aussi sur WhatsApp')}</a>
        <GlassButton to="/boutique" variant="light">{t('Continuer mes achats')}</GlassButton>
      </div>
    </div>
  );
}

/* ================================================================ Contact */
export function Contact() {
  useTitle('Contact', 'Contactez Rzm Beauty sur WhatsApp, Instagram ou par téléphone.');
  const [f, setF] = useState({ name: '', subject: 'Conseil sur un soin', message: '' });
  const SUBJECTS = ['Conseil sur un soin', 'Suivi de ma commande', 'Livraison', 'Autre demande'];
  const [tried, setTried] = useState(false);
  const ok = f.name.trim().length > 1 && f.message.trim().length > 4;
  const send = (e) => {
    e.preventDefault();
    setTried(true);
    if (!ok) return;
    window.open(waLink(`Bonjour, je suis ${f.name.trim()}.\nSujet : ${f.subject}\n\n${f.message.trim()}`), '_blank', 'noopener');
  };
  const channels = [
    ['whatsapp', 'WhatsApp', t('Réponse rapide, conseil personnalisé'), waLink(t('Bonjour Rzm Beauty !')), SHOP.phone],
    ['instagram', 'Instagram', t('Nouveautés et avant/après'), SHOP.instagramUrl, `@${SHOP.instagram}`],
    ['facebook', 'Facebook', t('Actualités et nouveautés'), SHOP.facebookUrl, 'Rzm Shopping'],
    ['phone', t('Téléphone'), t(SHOP.hours), `tel:${SHOP.phone.replace(/\s/g, '')}`, SHOP.phone],
    ['mail', t('E-mail'), t('Pour les demandes professionnelles'), `mailto:${SHOP.email}`, SHOP.email]
  ];
  return (
    <div className="page contact">
      <nav className="crumbs" aria-label={t('Fil d’Ariane')}><Link to="/">{t('Accueil')}</Link><Icon name="chevron" size={14} /><span>{t('Contact')}</span></nav>
      <header className="page__head">
        <h1 className="h1">{t('Parlons de votre peau')}</h1>
        <p>{t('Une question sur un soin, une commande ou une routine ? Écrivez-nous, nous répondons du samedi au jeudi.')}</p>
      </header>
      <div className="contact__grid">
        <ul className="channels">
          {channels.map(([icon, ct, d, href, v]) => (
            <li key={icon}>
              <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                <span className="channels__icon"><Icon name={icon} size={24} /></span>
                <span className="channels__txt"><strong>{ct}</strong>{d}</span>
                <span className="channels__val"><bdi dir="ltr">{v}</bdi><Icon name="arrow" size={18} /></span>
              </a>
            </li>
          ))}
        </ul>
        <form className="contact__form" onSubmit={send} noValidate>
          <h2>{t('Envoyer un message')}</h2>
          <div className="field">
            <label className="label" htmlFor="c-name">{t('Votre prénom')}</label>
            <input id="c-name" className={'input' + (tried && f.name.trim().length < 2 ? ' is-bad' : '')} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="given-name" />
          </div>
          <div className="field">
            <label className="label" htmlFor="c-subject">{t('Sujet')}</label>
            <div className="select">
              <select id="c-subject" className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}>
                {SUBJECTS.map((x) => <option key={x} value={x}>{t(x)}</option>)}
              </select>
              <Icon name="chevronDown" size={16} />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="c-msg">{t('Message')}</label>
            <textarea id="c-msg" rows="5" className={'input' + (tried && f.message.trim().length < 5 ? ' is-bad' : '')} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder={t('Décrivez votre peau, vos préoccupations ou votre question.')} />
            {tried && !ok && <p className="field__err"><Icon name="alert" size={15} />{t('Indiquez votre prénom et un message.')}</p>}
          </div>
          <GlassButton type="submit" variant="rose" size="lg" block><Icon name="whatsapp" size={20} />{t('Envoyer sur WhatsApp')}</GlassButton>
          <p className="field__hint">{t('Le message s’ouvre dans WhatsApp, prêt à être envoyé.')}</p>
        </form>
      </div>
    </div>
  );
}

/* ================================================================ Livraison */
export function Delivery() {
  useTitle('Livraison et tarifs', 'Tarifs de livraison Rzm Beauty pour les 69 wilayas, paiement à la livraison.');
  const [q, setQ] = useState('');
  const n = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const list = WILAYAS.filter((w) => !q || n(w.name).includes(n(q)) || w.ar.includes(q.trim()) || pad(w.code).startsWith(q.trim()));
  return (
    <div className="page">
      <nav className="crumbs" aria-label={t('Fil d’Ariane')}><Link to="/">{t('Accueil')}</Link><Icon name="chevron" size={14} /><span>{t('Livraison')}</span></nav>
      <header className="page__head">
        <h1 className="h1">{t('Livraison et tarifs')}</h1>
        <p>{t('Nous livrons les 69 wilayas. Vous payez en espèces à la réception, au livreur ou au bureau de livraison.')}</p>
        <p><strong>{t('Livraison offerte : Alger dès 15 000 DA · ailleurs dès 20 000 DA')}</strong></p>
      </header>
      <Promises />
      <div className="rates">
        <label className="rates__search">
          <Icon name="search" size={20} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Rechercher votre wilaya ou son numéro')} aria-label={t('Rechercher une wilaya')} />
        </label>
        <div className="rates__table" role="table" aria-label={t('Tarifs par wilaya')}>
          <div className="rates__row rates__row--head" role="row">
            <span role="columnheader">{t('Wilaya')}</span><span role="columnheader">{t('À domicile')}</span><span role="columnheader">{t('Au bureau')}</span><span role="columnheader">{t('Délai')}</span>
          </div>
          {list.map((w) => (
            <div className="rates__row" role="row" key={w.code}>
              <span role="cell"><b>{pad(w.code)}</b>{wName(w)}</span>
              <span role="cell">{w.domicile === null ? t('Indisponible') : w.domicile === 0 ? t('Offerte') : fmt(w.domicile)}</span>
              <span role="cell">{w.bureau === null || w.bureau === undefined ? t('Indisponible') : w.bureau === 0 ? t('Offerte') : fmt(w.bureau)}</span>
              <span role="cell">{t(w.delay)}</span>
            </div>
          ))}
          {!list.length && <p className="search__none">{t('Aucune wilaya ne correspond.')}</p>}
        </div>
      </div>
    </div>
  );
}

/* ================================================================ Conditions */
export function Terms() {
  useTitle('Conditions de vente');
  return (
    <div className="page prose">
      <nav className="crumbs" aria-label={t('Fil d’Ariane')}><Link to="/">{t('Accueil')}</Link><Icon name="chevron" size={14} /><span>{t('Conditions de vente')}</span></nav>
      <h1 className="h1">{t("Conditions générales de vente")}</h1>
      <h2>{t("Commande")}</h2>
      <p>{t("Toute commande passée sur le site est confirmée par un appel téléphonique de notre équipe. Sans réponse après plusieurs tentatives, la commande peut être annulée.")}</p>
      <h2>{t("Prix et paiement")}</h2>
      <p>{t("Les prix sont indiqués en dinars algériens, toutes taxes comprises. Les frais de livraison dépendent de la wilaya et du mode choisi, ils sont affichés avant la confirmation. Le paiement se fait en espèces à la livraison.")}</p>
      <h2>{t("Livraison")}</h2>
      <p>{t("Les colis sont remis à notre partenaire de livraison après confirmation téléphonique. Les délais indiqués sont des estimations et peuvent varier selon la période et la wilaya.")}</p>
      <h2>{t("Réception")}</h2>
      <p>{t("Vérifiez l’état du colis en présence du livreur. En cas de produit endommagé, contactez-nous le jour même avec une photo afin que nous trouvions une solution.")}</p>
      <h2>{t("Produits")}</h2>
      <p>{t("Nos produits sont des cosmétiques originaux vendus dans leur emballage d’origine scellé. Pour des raisons d’hygiène, un produit ouvert ne peut être ni repris ni échangé. Faites un test de tolérance avant la première utilisation d’un actif.")}</p>
      <h2>{t("Contact")}</h2>
      <p>{t('Pour toute question :')} <bdi dir="ltr">{SHOP.phone}</bdi> {t('ou')} <bdi dir="ltr">{SHOP.email}</bdi>.</p>
    </div>
  );
}

/* ================================================================ 404 */
export function NotFound() {
  useTitle('Page introuvable');
  return (
    <div className="page thanks">
      <h1 className="h1">{t('Cette page n’existe pas')}</h1>
      <p className="thanks__lead">{t('Le lien est peut-être ancien. Nos produits, eux, sont toujours là.')}</p>
      <GlassButton to="/boutique" variant="rose">{t('Voir la boutique')} <Icon name="arrow" size={18} /></GlassButton>
    </div>
  );
}

/* ================================================================ Marques */
export function Brands() {
  useTitle('Marques', 'Toutes les marques Rzm Beauty, de A à Z.');
  const [q, setQ] = useState('');
  const n = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const list = BRAND_LIST.filter((b) => !q || n(b.name).includes(n(q.trim())));
  const groups = useMemo(() => {
    const g = new Map();
    list.forEach((b) => { const c = n(b.name)[0] || '#'; const L = /[a-z]/.test(c) ? c.toUpperCase() : '#'; if (!g.has(L)) g.set(L, []); g.get(L).push(b); });
    return [...g];
  }, [q]);
  return (
    <div className="page brands-page">
      <nav className="crumbs" aria-label={t('Fil d’Ariane')}><Link to="/">{t('Accueil')}</Link><Icon name="chevron" size={14} /><span>{t('Marques')}</span></nav>
      <header className="page__head">
        <h1 className="h1">{t('Nos marques')}</h1>
        <p>{t('{n} marques originales. Choisissez une marque pour voir tous ses produits.', { n: ltr(BRAND_LIST.length) })}</p>
      </header>
      <label className="rates__search brands-page__search">
        <Icon name="search" size={20} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Rechercher une marque')} aria-label={t('Rechercher une marque')} />
      </label>
      {groups.map(([L, bs]) => (
        <section key={L} className="brands-page__group" aria-label={L}>
          <h2 className="brands-page__letter">{L}</h2>
          <ul className="brands-page__list">
            {bs.map((b) => (
              <li key={b.slug}>
                <Link to={`/boutique?marque=${b.slug}`}><bdi className="ptitle">{b.name}</bdi><span>{ltr(b.count)}</span></Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!list.length && <p className="search__none">{t('Aucune marque ne correspond.')}</p>}
    </div>
  );
}
