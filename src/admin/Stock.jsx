import { useEffect, useMemo, useRef, useState } from 'react';
import { brandSlug, setStock, stockOf } from './data.js';
import { Btn, Empty, PageHead, SearchBox, Select, useToast } from './kit.jsx';
import { Icon } from './icons.jsx';
import { Photo } from './media.jsx';
import { useRoute } from './route.js';
import { stockState, useAdminCatalog } from './store.js';

const PAGE = 50;
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function Cell({ product, idx, label, value }) {
  const toast = useToast();
  const [draft, setDraft] = useState(value === null ? '' : String(value));
  const [state, setState] = useState('idle'); // idle | saving | saved
  useEffect(() => { setDraft(value === null ? '' : String(value)); }, [value]);
  const commit = async (n) => {
    const next = n === '' ? null : Math.max(0, Math.min(99999, Math.round(Number(n) || 0)));
    setDraft(next === null ? '' : String(next));
    if (next === value) return;
    setState('saving');
    try {
      await setStock(product.id, idx, next);
      setState('saved');
      setTimeout(() => setState('idle'), 1200);
    } catch {
      setDraft(value === null ? '' : String(value));
      setState('idle');
      toast('Stock non enregistré. Vérifiez la connexion.', 'error');
    }
  };
  const n = draft === '' ? null : Number(draft);
  return (
    <div className={`acell${n === 0 ? ' is-zero' : n !== null && n <= 2 ? ' is-low' : ''}${n === null ? ' is-free' : ''}${state === 'saved' ? ' is-saved' : ''}`}>
      <span className="acell__size">{label}</span>
      <div className="acell__ctrl">
        <button type="button" onClick={() => commit(Math.max(0, (Number(draft) || 0) - 1))} aria-label={`Retirer 1 : ${label}`} disabled={n !== null && n <= 0}><Icon name="minus" size={15} /></button>
        <input className="num" inputMode="numeric" value={draft} placeholder="libre" aria-label={`Stock ${product.name} ${label}`}
          onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ''))}
          onFocus={(e) => e.target.select()}
          onBlur={() => commit(draft)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
        <button type="button" onClick={() => commit((Number(draft) || 0) + 1)} aria-label={`Ajouter 1 : ${label}`}><Icon name="plus" size={15} /></button>
      </div>
    </div>
  );
}

export default function Stock() {
  const { products, brands, loading } = useAdminCatalog();
  const { params } = useRoute();
  const [q, setQ] = useState('');
  const [brand, setBrand] = useState('');
  const [only, setOnly] = useState('tracked');
  const [shown, setShown] = useState(PAGE);
  const focusId = params.get('p');
  const focusRef = useRef(null);
  useEffect(() => { setShown(PAGE); }, [q, brand, only]);
  useEffect(() => { if (focusId) setOnly('all'); }, [focusId]);
  useEffect(() => {
    if (!loading && focusRef.current) focusRef.current.scrollIntoView({ block: 'center' });
  }, [loading, only]);

  const tracked = useMemo(() => products.filter((p) => stockOf(p) !== null), [products]);
  const words = norm(q).split(/\s+/).filter(Boolean);
  const pool = only === 'tracked' && !words.length ? tracked : products;
  const list = pool.filter((p) => {
    if (focusId && only === 'all' && !words.length && !brand) return p.id === focusId || stockOf(p) !== null;
    if (brand && brandSlug(p.brand) !== brand) return false;
    if (only === 'alert' && !stockState(p)) return false;
    if (only === 'out' && stockState(p)?.label !== 'Rupture') return false;
    if (words.length && !words.every((w) => norm(`${p.name} ${p.brand}`).includes(w))) return false;
    return true;
  });
  const units = tracked.reduce((s, p) => s + (stockOf(p) || 0), 0);
  const alerts = tracked.filter((p) => stockState(p)).length;

  return (
    <div className="apage">
      <PageHead title="Stock" sub={loading ? 'Chargement…' : `${tracked.length} produit${tracked.length > 1 ? 's' : ''} suivi${tracked.length > 1 ? 's' : ''} · ${units} article${units > 1 ? 's' : ''} · ${alerts} à surveiller`} />
      <div className="afilters">
        <SearchBox value={q} onChange={setQ} placeholder="Rechercher un produit pour régler son stock…" />
        <Select value={brand} onChange={setBrand} label="Marque">
          <option value="">Toutes les marques</option>
          {brands.filter((b) => b.count).map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
        </Select>
        <Select value={only} onChange={setOnly} label="Afficher">
          <option value="tracked">Produits suivis</option>
          <option value="all">Tous les produits</option>
          <option value="alert">Stock bas ou rupture</option>
          <option value="out">En rupture</option>
        </Select>
      </div>
      <p className="ahint-line">Touchez + ou −, ou tapez la quantité : c’est enregistré aussitôt. Case vide = stock non suivi (toujours en vente). À 0, le produit s’affiche « Épuisé ». Le stock baisse tout seul quand une commande est confirmée.</p>

      {loading ? (
        <div className="astock" aria-busy="true">{Array.from({ length: 5 }, (_, i) => <div key={i} className="astock-row astock-row--skel"><span className="askel askel--line" /></div>)}</div>
      ) : list.length === 0 ? (
        only === 'tracked' && !tracked.length
          ? <Empty icon="warehouse" title="Aucun stock suivi pour l’instant" action={<Btn variant="line" onClick={() => setOnly('all')}>Afficher tous les produits</Btn>}>Cherchez un produit ci-dessus et tapez sa quantité : son stock est alors suivi et baisse à chaque commande confirmée.</Empty>
          : <Empty icon="search" title="Aucun produit ne correspond">Changez la recherche ou le filtre.</Empty>
      ) : (
        <>
          <ul className="astock">
            {list.slice(0, shown).map((p) => {
              const st = stockState(p);
              const total = stockOf(p);
              return (
                <li key={p.id} className={`astock-row${p.id === focusId ? ' is-focus' : ''}`} ref={p.id === focusId ? focusRef : undefined}>
                  <a href={`#/produits?p=${encodeURIComponent(p.id)}`} className="astock-row__id">
                    <span className="astock-row__thumb"><Photo src={p.images[0]} /></span>
                    <span>
                      <b>{p.name}</b>
                      <small>{p.brand || 'Sans marque'} · {total === null ? 'non suivi' : <><span className="num">{total}</span> au total</>}</small>
                      {st && <span className={`apill apill--${st.tone}`}>{st.label}</span>}
                    </span>
                  </a>
                  <div className="astock-row__cells">
                    {p.variants.length
                      ? p.variants.map((v, i) => <Cell key={`${v.label}${i}`} product={p} idx={i} label={v.label} value={v.stock ?? null} />)
                      : <Cell product={p} idx={null} label={p.volume || 'Stock'} value={p.stock ?? null} />}
                  </div>
                </li>
              );
            })}
          </ul>
          {list.length > shown && <div className="amore"><Btn variant="line" onClick={() => setShown((n) => n + PAGE * 2)}>Afficher plus ({list.length - shown} restants)</Btn></div>}
        </>
      )}
    </div>
  );
}
