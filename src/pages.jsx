import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import Combobox from './Combobox.jsx';
import {
  BASE, BRANDS_KBEAUTY, CATEGORIES, CONCERNS, findCategory, inCategory, DELIVERY_MODES, FAQ, findProduct, fmt, img, pad, PRODUCTS, SHOP, waLink, WILAYAS, wilayaByCode
} from './data.js';
import { getOrder, go, Link, newOrderNumber, saveOrder, useRoute, useStore } from './store.jsx';
import {
  Accordion, BrandMarquee, CartLine, EmptyCart, GlassButton, ProductCard, Promises, QtyStepper
} from './ui.jsx';

function useTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | ${SHOP.fullName}` : `${SHOP.fullName} | Cosmétiques originaux en Algérie`;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);
}

/* ================================================================ Accueil */
export function Home() {
  useTitle(null, 'Rzm Beauty : soins coréens et dermocosmétique originaux. Paiement à la livraison dans les 58 wilayas.');
  return (
    <>
      <section className="hero">
        <div className="hero__glow" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="hero__inner">
          <div className="hero__copy">
            <h1 className="hero__title">La beauté <em>originale</em>, livrée chez vous.</h1>
            <p className="hero__lead">
              Soins coréens, dermocosmétique et maquillage, sélectionnés pour leur efficacité.
              Paiement à la livraison dans les 58 wilayas.
            </p>
            <div className="hero__ctas">
              <GlassButton to="/boutique" variant="rose" size="lg">Voir la boutique <Icon name="arrow" size={19} /></GlassButton>
              <GlassButton to="/contact" variant="light" size="lg">Demander un conseil</GlassButton>
            </div>
            <ul className="hero__proof">
              <li><Icon name="cash" size={18} />Paiement à la livraison</li>
              <li><Icon name="shield" size={18} />Produits originaux</li>
            </ul>
          </div>
          <div className="hero__stage">
            {PRODUCTS.slice(0, 3).map((p, k) => (
              <Link key={p.slug} to={`/produit/${p.slug}`} className={`arch arch--${k}`} style={{ '--k': k }} aria-label={`${p.brand} ${p.name}`}>
                <span className="arch__frame"><img src={img(p.imageTall)} alt="" width="1000" height="1000" fetchPriority={k === 1 ? 'high' : undefined} /></span>
                <span className="arch__tag"><strong>{p.brand}</strong></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="brands" aria-label="Nos marques">
        <BrandMarquee brands={BRANDS_KBEAUTY} label="Marques coréennes" />
      </section>

      <section className="section promises-band"><Promises /></section>

      <section className="section" aria-labelledby="t-besoin">
        <div className="section__head"><h2 id="t-besoin" className="h2">Nos catégories</h2></div>
        <ul className="needs needs--cats">
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link to={`/boutique?cat=${c.slug}`}>
                <span>{c.label}</span>
                <Icon name="arrow" size={18} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="t-new">
        <div className="section__head">
          <h2 id="t-new" className="h2">Nouveautés</h2>
          <Link to="/boutique" className="more-link">Toute la boutique <Icon name="arrow" size={18} /></Link>
        </div>
        <div className="grid">
          {PRODUCTS.slice(3, 11).map((p, k) => <ProductCard key={p.slug} p={p} index={k} />)}
        </div>
      </section>

      <section className="section faq" aria-labelledby="t-faq">
        <div className="faq__side">
          <h2 id="t-faq" className="h2">Vos questions</h2>
          <p>Une autre question ? Nous répondons vite sur WhatsApp, avec un conseil adapté à votre peau.</p>
          <a className="wa-link" href={waLink('Bonjour Rzm Beauty, j’aimerais un conseil pour ma peau.')} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={22} />Demander un conseil
          </a>
        </div>
        <Accordion items={FAQ} />
      </section>
    </>
  );
}

/* ================================================================ Boutique */
export function Shop() {
  const { query } = useRoute();
  const soin = query.get('soin') || 'tous';
  const cat = findCategory(query.get('cat') || '');
  const [sort, setSort] = useState('pop');
  const [limit, setLimit] = useState(24);
  useEffect(() => { setLimit(24); }, [cat?.slug, soin, sort]);
  const label = cat ? cat.label : soin !== 'tous' && CONCERNS[soin] ? `Soins ${CONCERNS[soin].label.toLowerCase()}` : null;
  const subs = cat ? (cat.children || (cat.parents.length ? cat.parents[cat.parents.length - 1].children : null)) : CATEGORIES;
  useTitle(label || 'Boutique', 'Tous les produits Rzm Beauty : soins coréens, dermocosmétique, maquillage.');
  const list = useMemo(() => {
    const l = PRODUCTS.filter((p) => (cat ? inCategory(p, cat.slug) : true) && (soin === 'tous' || (p.concerns || []).includes(soin)));
    if (sort === 'asc') return [...l].sort((a, b) => a.price - b.price);
    if (sort === 'desc') return [...l].sort((a, b) => b.price - a.price);
    return l;
  }, [soin, sort, cat]);
  return (
    <div className="page">
      <nav className="crumbs" aria-label="Fil d’Ariane"><Link to="/">Accueil</Link><Icon name="chevron" size={14} />{cat ? <><Link to="/boutique">Boutique</Link>{cat.parents.map((x) => <span key={x.slug} className="crumbs__part"><Icon name="chevron" size={14} /><Link to={`/boutique?cat=${x.slug}`}>{x.label}</Link></span>)}<Icon name="chevron" size={14} /><span>{cat.label}</span></> : <span>Boutique</span>}</nav>
      <header className="page__head">
        <h1 className="h1">{label || 'Tous nos produits'}</h1>
        <p>Soins, dermocosmétique et maquillage originaux. Paiement à la livraison partout en Algérie.</p>
      </header>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Catégories">
          {(cat ? [{ slug: cat.parents.length ? cat.parents[cat.parents.length - 1].slug : '', label: 'Tout', all: true }, ...(subs || [])] : [{ slug: '', label: 'Tout', all: true }, ...CATEGORIES]).map((c) => {
            const on = c.all ? (cat ? false : soin === 'tous') : cat?.slug === c.slug;
            return <Link key={c.slug + c.label} to={c.slug ? `/boutique?cat=${c.slug}` : '/boutique'} className={'chip' + (on ? ' is-on' : '')} aria-current={on ? 'true' : undefined}>{c.label}</Link>;
          })}
        </div>
        <label className="sort">
          <span>Trier</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="pop">Les plus demandés</option>
            <option value="asc">Prix croissant</option>
            <option value="desc">Prix décroissant</option>
          </select>
          <Icon name="chevronDown" size={16} />
        </label>
      </div>
      <p className="count">{list.length} produit{list.length > 1 ? 's' : ''}</p>
      {list.length ? (
        <>
          <div className="grid">{list.slice(0, limit).map((p, k) => <ProductCard key={p.slug} p={p} index={k} eager={k < 4} />)}</div>
          {list.length > limit && (
            <div className="more">
              <p>{limit} sur {list.length} produits</p>
              <button type="button" className="more__btn" onClick={() => setLimit((n) => n + 24)}>Voir plus de produits</button>
            </div>
          )}
        </>
      ) : (
        <div className="empty"><h3>Bientôt disponible</h3><p>Les produits de cette catégorie arrivent très vite.</p><Link to="/boutique" className="more-link">Voir tous les produits <Icon name="arrow" size={18} /></Link></div>
      )}
      <section className="section promises-band"><Promises /></section>
    </div>
  );
}

/* ================================================================ Fiche produit */
function DeliveryEstimate() {
  const [code, setCode] = useState('16');
  const w = wilayaByCode(code);
  return (
    <div className="estimate">
      <label className="estimate__pick">
        <Icon name="truck" size={20} />
        <span>Livraison vers</span>
        <select value={code} onChange={(e) => setCode(e.target.value)} aria-label="Choisir votre wilaya">
          {WILAYAS.map((x) => <option key={x.code} value={x.code}>{pad(x.code)} · {x.name}</option>)}
        </select>
        <Icon name="chevronDown" size={16} />
      </label>
      <div className="estimate__rows">
        <span>À domicile<strong>{fmt(w.domicile)}</strong></span>
        <span>Au bureau<strong>{w.bureau ? fmt(w.bureau) : 'Indisponible'}</strong></span>
        <span>Délai<strong>{w.delay}</strong></span>
      </div>
    </div>
  );
}

function useDescription(p) {
  const [d, setD] = useState(null);
  useEffect(() => {
    setD(null);
    if (!p?.imported) return undefined;
    let live = true;
    fetch(`${BASE}catalog/${p.file}.json`).then((r) => (r.ok ? r.json() : { d: [] })).then((j) => live && setD(j.d || [])).catch(() => live && setD([]));
    return () => { live = false; };
  }, [p?.slug]);
  return d;
}

export function ProductPage({ slug }) {
  const p = findProduct(slug);
  const { add, notify } = useStore();
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const [opt, setOpt] = useState(0);
  const [stuck, setStuck] = useState(false);
  const desc = useDescription(p);
  const title = p ? `${p.brand} ${p.name}`.trim() : 'Produit introuvable';
  useTitle(title, p ? `${title}${p.volume ? ' ' + p.volume : ''} : ${fmt(p.price)}, paiement à la livraison dans les 58 wilayas.` : undefined);
  useEffect(() => { setQty(1); setView(0); setOpt(0); }, [slug]);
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
  if (!p) return <NotFound />;
  const views = p.images || [p.image, p.imageTall];
  const price = p.variants ? p.variants[opt][1] : p.price;
  const id = p.variants ? `${p.slug}~${opt}` : p.slug;
  const main = findCategory((p.categories || [])[0] || '');
  const buy = (now = false) => {
    add(id, qty, { open: !now });
    if (now) go('/commande');
    else notify(`${qty} × ${p.brand || p.name} ajouté${qty > 1 ? 's' : ''} au panier`);
  };

  return (
    <div className="page product">
      <nav className="crumbs" aria-label="Fil d’Ariane">
        <Link to="/">Accueil</Link><Icon name="chevron" size={14} />
        <Link to="/boutique">Boutique</Link><Icon name="chevron" size={14} />
        {main ? <><Link to={`/boutique?cat=${main.slug}`}>{main.label}</Link><Icon name="chevron" size={14} /></> : null}
        <span>{p.brand || p.name}</span>
      </nav>
      <div className="product__main">
        <div className="gallery">
          <div className="gallery__stage">
            {views.map((v, k) => (
              <img key={v} src={img(v)} alt={k === 0 ? title : ''} className={k === view ? 'is-on' : ''} width="1000" height="1000" fetchPriority={k === 0 ? 'high' : undefined} loading={k === 0 ? 'eager' : 'lazy'} />
            ))}
          </div>
          {views.length > 1 && (
            <div className="gallery__thumbs" role="group" aria-label="Photos du produit">
              {views.map((v, k) => (
                <button key={v} className={k === view ? 'is-on' : ''} onClick={() => setView(k)} aria-label={`Photo ${k + 1}`} aria-pressed={k === view}>
                  <img src={img(v)} alt="" width="80" height="80" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="buy" id="buy-box">
          {p.brand && <p className="buy__brand">{p.brand}</p>}
          <h1 className="buy__name">{p.name}</h1>
          {(p.short || p.volume) && <p className="buy__short">{[p.short, p.volume].filter(Boolean).join(' · ')}</p>}
          <div className="buy__price">
            <strong>{fmt(price)}</strong>
            <span className="stock"><Icon name="check" size={16} />En stock</span>
          </div>
          {p.hook && <p className="buy__hook">{p.hook}</p>}

          {p.variants && (
            <div className="options" role="radiogroup" aria-label="Choisir une option">
              <p className="options__label">Option : <strong>{p.variants[opt][0]}</strong></p>
              <div className="options__list">
                {p.variants.map(([t, pr], k) => (
                  <button key={t + k} type="button" role="radio" aria-checked={k === opt} className={'option' + (k === opt ? ' is-on' : '')} onClick={() => setOpt(k)}>
                    {t}{pr !== p.variants[0][1] ? <small>{fmt(pr)}</small> : null}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="buy__actions">
            <QtyStepper value={qty} onChange={setQty} />
            <GlassButton variant="rose" size="lg" block onClick={() => buy(false)}>Ajouter au panier · {fmt(price * qty)}</GlassButton>
          </div>
          <GlassButton variant="light" size="lg" block onClick={() => buy(true)}>Commander maintenant <Icon name="arrow" size={19} /></GlassButton>

          <DeliveryEstimate />
          <Promises compact />
        </div>
      </div>

      <section className="details" aria-label="Détails du produit">
        {p.imported ? (
          <div className="desc">
            <h2 className="h2">Description</h2>
            {desc === null ? <p className="desc__wait">Chargement…</p> : desc.length ? desc.map((t, k) => <p key={k} dir="auto">{t}</p>) : <p>Produit original, vendu dans son emballage d’origine scellé.</p>}
          </div>
        ) : (
          <Accordion
            items={[
              ['Description', <p key="d">{p.description}</p>],
              ['Bienfaits', <ul key="b" className="ticks">{p.benefits.map((b) => <li key={b}><Icon name="check" size={18} />{b}</li>)}</ul>],
              ['Actifs clés', <dl key="i" className="actives">{p.ingredients.map(([n, d]) => <div key={n}><dt>{n}</dt><dd>{d}</dd></div>)}</dl>],
              ['Utilisation', <ol key="u" className="howto">{p.usage.map((u) => <li key={u}>{u}</li>)}</ol>],
              ['Type de peau', <p key="s">{p.skin}</p>]
            ]}
          />
        )}
      </section>

      {others.length > 0 && (
        <section className="section" aria-labelledby="t-complete">
          <div className="section__head"><h2 id="t-complete" className="h2">Vous aimerez aussi</h2></div>
          <div className="grid grid--2">{others.map((x, k) => <ProductCard key={x.slug} p={x} index={k} />)}</div>
        </section>
      )}

      <div className={'sticky-buy' + (stuck ? ' is-on' : '')} aria-hidden={!stuck}>
        <span className="sticky-buy__img"><img src={img(p.image)} alt="" width="48" height="48" /></span>
        <span className="sticky-buy__txt"><strong>{p.brand || p.name}</strong>{fmt(price)}</span>
        <button className="sticky-buy__btn" onClick={() => buy(false)} tabIndex={stuck ? 0 : -1}><Icon name="bag" size={18} />Ajouter</button>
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
      <nav className="crumbs" aria-label="Fil d’Ariane"><Link to="/">Accueil</Link><Icon name="chevron" size={14} /><span>Panier</span></nav>
      <header className="page__head"><h1 className="h1">Votre panier</h1></header>
      {lines.length === 0 ? <EmptyCart /> : (
        <div className="cartpage">
          <ul className="cartpage__lines">{lines.map((l) => <CartLine key={l.slug} line={l} />)}</ul>
          <aside className="summary">
            <h2>Récapitulatif</h2>
            <div className="summary__row"><span>{count} article{count > 1 ? 's' : ''}</span><span>{fmt(subtotal)}</span></div>
            <div className="summary__row"><span>Livraison</span><span>Selon la wilaya</span></div>
            <div className="summary__row summary__total"><span>Sous-total</span><strong>{fmt(subtotal)}</strong></div>
            <GlassButton to="/commande" variant="rose" size="lg" block>Passer la commande <Icon name="arrow" size={19} /></GlassButton>
            <Link to="/boutique" className="cart__view">Continuer mes achats</Link>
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
  const [f, setF] = useState({ name: '', phone: '', wilaya: '', commune: '', mode: 'domicile', address: '', note: '' });
  const [touched, setTouched] = useState({});
  const [sending, setSending] = useState(false);
  useEffect(() => { import('./communes.json').then((m) => setCommunes(m.default)); }, []);

  const w = f.wilaya ? wilayaByCode(f.wilaya) : null;
  const mode = w && f.mode === 'bureau' && !w.bureau ? 'domicile' : f.mode;
  const fee = w ? w[mode] : 0;
  const total = subtotal + fee;
  const communeList = (communes && f.wilaya && communes[f.wilaya]?.communes) || [];

  const errors = {
    name: f.name.trim().length < 3 ? 'Indiquez votre nom et prénom.' : '',
    phone: !PHONE_RE.test(cleanPhone(f.phone)) ? 'Numéro à 10 chiffres commençant par 05, 06 ou 07.' : '',
    wilaya: !f.wilaya ? 'Choisissez votre wilaya.' : '',
    commune: !f.commune.trim() ? 'Choisissez votre commune.' : '',
    address: mode === 'domicile' && f.address.trim().length < 4 ? 'Indiquez votre adresse (quartier, rue, repère).' : ''
  };
  const valid = Object.values(errors).every((e) => !e);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const err = (k) => (touched[k] || touched.all) && errors[k];

  if (!lines.length) {
    return (
      <div className="page">
        <header className="page__head"><h1 className="h1">Commande</h1></header>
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
    const order = {
      number: newOrderNumber(),
      createdAt: new Date().toISOString(),
      customer: { name: f.name.trim(), phone: cleanPhone(f.phone) },
      delivery: { wilayaCode: pad(w.code), wilaya: w.name, commune: f.commune.trim(), mode, address: mode === 'domicile' ? f.address.trim() : '', delay: w.delay },
      note: f.note.trim(),
      items: lines.map((l) => ({ slug: l.slug, brand: l.product.brand, name: l.product.name, price: l.product.price, qty: l.qty })),
      subtotal, shippingFee: fee, total, payment: 'livraison', status: 'nouvelle'
    };
    saveOrder(order);
    setTimeout(() => { clear(); go(`/merci?n=${order.number}`); }, 500);
  };

  return (
    <div className="page">
      <nav className="crumbs" aria-label="Fil d’Ariane"><Link to="/panier">Panier</Link><Icon name="chevron" size={14} /><span>Commande</span></nav>
      <header className="page__head">
        <h1 className="h1">Finaliser la commande</h1>
        <p>Aucun paiement en ligne : vous réglez en espèces à la réception du colis.</p>
      </header>
      <form className="checkout" onSubmit={submit} noValidate>
        <div className="checkout__form">
          <fieldset className="co-step">
            <legend><span>1</span>Vos coordonnées</legend>
            <div className="field" data-field="name">
              <label className="label" htmlFor="co-name">Nom et prénom</label>
              <input id="co-name" className={'input' + (err('name') ? ' is-bad' : '')} value={f.name} onChange={set('name')} onBlur={() => setTouched((t) => ({ ...t, name: true }))} autoComplete="name" placeholder="Ex. Amina Benali" />
              {err('name') && <p className="field__err"><Icon name="alert" size={15} />{errors.name}</p>}
            </div>
            <div className="field" data-field="phone">
              <label className="label" htmlFor="co-phone">Téléphone</label>
              <input id="co-phone" className={'input' + (err('phone') ? ' is-bad' : '')} value={f.phone} onChange={set('phone')} onBlur={() => setTouched((t) => ({ ...t, phone: true }))} inputMode="tel" autoComplete="tel" placeholder="05 55 12 34 56" />
              {err('phone') ? <p className="field__err"><Icon name="alert" size={15} />{errors.phone}</p> : <p className="field__hint">Le livreur vous appellera sur ce numéro.</p>}
            </div>
          </fieldset>

          <fieldset className="co-step">
            <legend><span>2</span>Livraison</legend>
            <div className="field-row">
              <div className="field" data-field="wilaya">
                <Combobox
                  id="co-wilaya" name="wilaya" label="Wilaya" placeholder="Rechercher votre wilaya"
                  options={WILAYAS.map((x) => ({ value: String(x.code), label: x.name, hint: pad(x.code) }))}
                  value={f.wilaya}
                  onChange={(v) => { setF((s) => ({ ...s, wilaya: v, commune: '' })); setTouched((t) => ({ ...t, wilaya: true })); }}
                />
                {err('wilaya') && <p className="field__err"><Icon name="alert" size={15} />{errors.wilaya}</p>}
              </div>
              <div className="field" data-field="commune">
                {communeList.length ? (
                  <Combobox
                    key={f.wilaya}
                    id="co-commune" name="commune" label="Commune" placeholder="Rechercher votre commune"
                    options={communeList.map((c) => ({ value: c, label: c }))}
                    value={f.commune}
                    onChange={(v) => { setF((s) => ({ ...s, commune: v })); setTouched((t) => ({ ...t, commune: true })); }}
                  />
                ) : (
                  <>
                    <label className="label" htmlFor="co-commune-txt">Commune</label>
                    <input id="co-commune-txt" className={'input' + (err('commune') ? ' is-bad' : '')} value={f.commune} onChange={set('commune')} disabled={!f.wilaya} placeholder={f.wilaya ? 'Votre commune' : 'Choisissez d’abord la wilaya'} />
                  </>
                )}
                {err('commune') && <p className="field__err"><Icon name="alert" size={15} />{errors.commune}</p>}
              </div>
            </div>

            <div className="modes" role="radiogroup" aria-label="Mode de livraison">
              {Object.entries(DELIVERY_MODES).map(([k, m]) => {
                const price = w ? w[k] : null;
                const off = w && !price;
                return (
                  <label key={k} className={'mode' + (mode === k ? ' is-on' : '') + (off ? ' is-off' : '')}>
                    <input type="radio" name="mode" value={k} checked={mode === k} onChange={set('mode')} disabled={off} />
                    <Icon name={k === 'domicile' ? 'home' : 'box'} size={22} />
                    <span className="mode__txt"><strong>{m.label}</strong>{off ? 'Indisponible dans cette wilaya' : m.hint}</span>
                    <span className="mode__price">{w ? (off ? '' : fmt(price)) : 'Selon wilaya'}</span>
                  </label>
                );
              })}
            </div>

            {mode === 'domicile' && (
              <div className="field" data-field="address">
                <label className="label" htmlFor="co-address">Adresse</label>
                <input id="co-address" className={'input' + (err('address') ? ' is-bad' : '')} value={f.address} onChange={set('address')} onBlur={() => setTouched((t) => ({ ...t, address: true }))} autoComplete="street-address" placeholder="Quartier, rue, numéro, point de repère" />
                {err('address') && <p className="field__err"><Icon name="alert" size={15} />{errors.address}</p>}
              </div>
            )}
            <div className="field">
              <label className="label" htmlFor="co-note">Note pour la livraison <span className="opt">facultatif</span></label>
              <textarea id="co-note" className="input" rows="3" value={f.note} onChange={set('note')} placeholder="Horaires de disponibilité, précisions…" />
            </div>
          </fieldset>
        </div>

        <aside className="summary checkout__summary">
          <h2>Votre commande</h2>
          <ul className="mini-lines">
            {lines.map((l) => (
              <li key={l.slug}>
                <span className={`mini-lines__img tint-${l.product.tint}`}><img src={img(l.product.image)} alt="" width="56" height="56" /><b>{l.qty}</b></span>
                <span className="mini-lines__name"><strong>{l.product.brand}</strong>{l.product.name}<small>Quantité : {l.qty}</small></span>
                <span>{fmt(l.qty * l.product.price)}</span>
              </li>
            ))}
          </ul>
          <div className="summary__row"><span>Sous-total</span><span>{fmt(subtotal)}</span></div>
          <div className="summary__row"><span>Livraison{w ? ` · ${w.name}` : ''}</span><span>{w ? fmt(fee) : 'Choisissez la wilaya'}</span></div>
          {w && <div className="summary__row summary__muted"><span>Délai estimé</span><span>{w.delay}</span></div>}
          <div className="summary__row summary__total"><span>Total à payer</span><strong>{fmt(total)}</strong></div>
          <GlassButton type="submit" variant="rose" size="lg" block disabled={sending}>
            {sending ? 'Envoi…' : <>Confirmer la commande <Icon name="check" size={19} /></>}
          </GlassButton>
          <p className="summary__pay"><Icon name="cash" size={18} />Paiement en espèces à la livraison</p>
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
        <h1 className="h1">Commande introuvable</h1>
        <p>Cette commande n’existe pas sur cet appareil.</p>
        <GlassButton to="/boutique" variant="rose">Retour à la boutique</GlassButton>
      </div>
    );
  }
  const msg = [
    `Bonjour Rzm Beauty, voici ma commande ${order.number} :`,
    ...order.items.map((i) => `- ${i.qty} × ${i.brand} ${i.name} (${fmt(i.price * i.qty)})`),
    `Livraison ${DELIVERY_MODES[order.delivery.mode].label.toLowerCase()} : ${fmt(order.shippingFee)}`,
    `Total : ${fmt(order.total)}`,
    `${order.customer.name}, ${order.customer.phone}`,
    `${order.delivery.wilayaCode} ${order.delivery.wilaya}, ${order.delivery.commune}${order.delivery.address ? `, ${order.delivery.address}` : ''}`
  ].join('\n');
  return (
    <div className="page thanks">
      <span className="thanks__badge"><Icon name="check" size={34} stroke={2} /></span>
      <h1 className="h1">Merci {order.customer.name.split(' ')[0]}, votre commande est enregistrée</h1>
      <p className="thanks__lead">Commande <strong>{order.number}</strong>. Nous vous appelons au <strong>{order.customer.phone}</strong> pour la confirmer, puis votre colis est expédié.</p>
      <div className="thanks__card">
        <ul className="mini-lines">
          {order.items.map((i) => {
            const p = findProduct(i.slug);
            return (
              <li key={i.slug}>
                <span className={`mini-lines__img tint-${p?.tint}`}>{p && <img src={img(p.image)} alt="" width="56" height="56" />}<b>{i.qty}</b></span>
                <span className="mini-lines__name"><strong>{i.brand}</strong>{i.name}<small>Quantité : {i.qty}</small></span>
                <span>{fmt(i.price * i.qty)}</span>
              </li>
            );
          })}
        </ul>
        <div className="summary__row"><span>Livraison · {order.delivery.wilaya}, {order.delivery.commune}</span><span>{fmt(order.shippingFee)}</span></div>
        <div className="summary__row summary__total"><span>À payer à la livraison</span><strong>{fmt(order.total)}</strong></div>
      </div>
      <div className="thanks__ctas">
        <a className="wa-link" href={waLink(msg)} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={22} />Envoyer aussi sur WhatsApp</a>
        <GlassButton to="/boutique" variant="light">Continuer mes achats</GlassButton>
      </div>
    </div>
  );
}

/* ================================================================ Contact */
export function Contact() {
  useTitle('Contact', 'Contactez Rzm Beauty sur WhatsApp, Instagram ou par téléphone.');
  const [f, setF] = useState({ name: '', subject: 'Conseil sur un soin', message: '' });
  const [tried, setTried] = useState(false);
  const ok = f.name.trim().length > 1 && f.message.trim().length > 4;
  const send = (e) => {
    e.preventDefault();
    setTried(true);
    if (!ok) return;
    window.open(waLink(`Bonjour, je suis ${f.name.trim()}.\nSujet : ${f.subject}\n\n${f.message.trim()}`), '_blank', 'noopener');
  };
  const channels = [
    ['whatsapp', 'WhatsApp', 'Réponse rapide, conseil personnalisé', waLink('Bonjour Rzm Beauty !'), SHOP.phone],
    ['instagram', 'Instagram', 'Nouveautés et avant/après', `https://instagram.com/${SHOP.instagram}`, `@${SHOP.instagram}`],
    ['phone', 'Téléphone', SHOP.hours, `tel:${SHOP.phone.replace(/\s/g, '')}`, SHOP.phone],
    ['mail', 'E-mail', 'Pour les demandes professionnelles', `mailto:${SHOP.email}`, SHOP.email]
  ];
  return (
    <div className="page contact">
      <nav className="crumbs" aria-label="Fil d’Ariane"><Link to="/">Accueil</Link><Icon name="chevron" size={14} /><span>Contact</span></nav>
      <header className="page__head">
        <h1 className="h1">Parlons de votre peau</h1>
        <p>Une question sur un soin, une commande ou une routine ? Écrivez-nous, nous répondons du samedi au jeudi.</p>
      </header>
      <div className="contact__grid">
        <ul className="channels">
          {channels.map(([icon, t, d, href, v]) => (
            <li key={t}>
              <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                <span className="channels__icon"><Icon name={icon} size={24} /></span>
                <span className="channels__txt"><strong>{t}</strong>{d}</span>
                <span className="channels__val">{v}<Icon name="arrow" size={18} /></span>
              </a>
            </li>
          ))}
        </ul>
        <form className="contact__form" onSubmit={send} noValidate>
          <h2>Envoyer un message</h2>
          <div className="field">
            <label className="label" htmlFor="c-name">Votre prénom</label>
            <input id="c-name" className={'input' + (tried && f.name.trim().length < 2 ? ' is-bad' : '')} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="given-name" />
          </div>
          <div className="field">
            <label className="label" htmlFor="c-subject">Sujet</label>
            <div className="select">
              <select id="c-subject" className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}>
                <option>Conseil sur un soin</option>
                <option>Suivi de ma commande</option>
                <option>Livraison</option>
                <option>Autre demande</option>
              </select>
              <Icon name="chevronDown" size={16} />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="c-msg">Message</label>
            <textarea id="c-msg" rows="5" className={'input' + (tried && f.message.trim().length < 5 ? ' is-bad' : '')} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Décrivez votre peau, vos préoccupations ou votre question." />
            {tried && !ok && <p className="field__err"><Icon name="alert" size={15} />Indiquez votre prénom et un message.</p>}
          </div>
          <GlassButton type="submit" variant="rose" size="lg" block><Icon name="whatsapp" size={20} />Envoyer sur WhatsApp</GlassButton>
          <p className="field__hint">Le message s’ouvre dans WhatsApp, prêt à être envoyé.</p>
        </form>
      </div>
    </div>
  );
}

/* ================================================================ Livraison */
export function Delivery() {
  useTitle('Livraison et tarifs', 'Tarifs de livraison Rzm Beauty pour les 58 wilayas, paiement à la livraison.');
  const [q, setQ] = useState('');
  const n = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const list = WILAYAS.filter((w) => !q || n(w.name).includes(n(q)) || pad(w.code).startsWith(q.trim()));
  return (
    <div className="page">
      <nav className="crumbs" aria-label="Fil d’Ariane"><Link to="/">Accueil</Link><Icon name="chevron" size={14} /><span>Livraison</span></nav>
      <header className="page__head">
        <h1 className="h1">Livraison et tarifs</h1>
        <p>Nous livrons les 58 wilayas. Vous payez en espèces à la réception, au livreur ou au bureau de livraison.</p>
      </header>
      <Promises />
      <div className="rates">
        <label className="rates__search">
          <Icon name="search" size={20} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher votre wilaya ou son numéro" aria-label="Rechercher une wilaya" />
        </label>
        <div className="rates__table" role="table" aria-label="Tarifs par wilaya">
          <div className="rates__row rates__row--head" role="row">
            <span role="columnheader">Wilaya</span><span role="columnheader">À domicile</span><span role="columnheader">Au bureau</span><span role="columnheader">Délai</span>
          </div>
          {list.map((w) => (
            <div className="rates__row" role="row" key={w.code}>
              <span role="cell"><b>{pad(w.code)}</b>{w.name}</span>
              <span role="cell">{fmt(w.domicile)}</span>
              <span role="cell">{w.bureau ? fmt(w.bureau) : 'Indisponible'}</span>
              <span role="cell">{w.delay}</span>
            </div>
          ))}
          {!list.length && <p className="search__none">Aucune wilaya ne correspond.</p>}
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
      <nav className="crumbs" aria-label="Fil d’Ariane"><Link to="/">Accueil</Link><Icon name="chevron" size={14} /><span>Conditions de vente</span></nav>
      <h1 className="h1">Conditions générales de vente</h1>
      <h2>Commande</h2>
      <p>Toute commande passée sur le site est confirmée par un appel téléphonique de notre équipe. Sans réponse après plusieurs tentatives, la commande peut être annulée.</p>
      <h2>Prix et paiement</h2>
      <p>Les prix sont indiqués en dinars algériens, toutes taxes comprises. Les frais de livraison dépendent de la wilaya et du mode choisi, ils sont affichés avant la confirmation. Le paiement se fait en espèces à la livraison.</p>
      <h2>Livraison</h2>
      <p>Les colis sont remis à notre partenaire de livraison après confirmation téléphonique. Les délais indiqués sont des estimations et peuvent varier selon la période et la wilaya.</p>
      <h2>Réception</h2>
      <p>Vérifiez l’état du colis en présence du livreur. En cas de produit endommagé, contactez-nous le jour même avec une photo afin que nous trouvions une solution.</p>
      <h2>Produits</h2>
      <p>Nos produits sont des cosmétiques originaux vendus dans leur emballage d’origine scellé. Pour des raisons d’hygiène, un produit ouvert ne peut être ni repris ni échangé. Faites un test de tolérance avant la première utilisation d’un actif.</p>
      <h2>Contact</h2>
      <p>Pour toute question : {SHOP.phone} ou {SHOP.email}.</p>
    </div>
  );
}

/* ================================================================ 404 */
export function NotFound() {
  useTitle('Page introuvable');
  return (
    <div className="page thanks">
      <h1 className="h1">Cette page n’existe pas</h1>
      <p className="thanks__lead">Le lien est peut-être ancien. Nos produits, eux, sont toujours là.</p>
      <GlassButton to="/boutique" variant="rose">Voir la boutique <Icon name="arrow" size={18} /></GlassButton>
    </div>
  );
}
