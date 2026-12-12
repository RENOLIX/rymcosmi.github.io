import { useEffect, useMemo, useState } from 'react';
import { brandSlug, fmtDA, stockOf } from './data.js';
import { Btn, Empty, PageHead, SearchBox, Select } from './kit.jsx';
import { Photo } from './media.jsx';
import { setParam, useRoute } from './route.js';
import { stockState, useAdminCatalog } from './store.js';
import ProductEditor from './ProductEditor.jsx';

const PAGE = 60;
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Products() {
  const cat = useAdminCatalog();
  const { products, flat, brands, loading, error, catName } = cat;
  const { params } = useRoute();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [state, setState] = useState('');
  const [shown, setShown] = useState(PAGE);
  const editing = params.get('p');
  const open = (id) => setParam('p', id);
  useEffect(() => { setShown(PAGE); }, [q, category, brand, state]);

  // Lien direct vers un produit supprimé : on referme
  useEffect(() => {
    if (!loading && editing && editing !== 'nouveau' && !products.some((p) => p.id === editing)) open(null);
  }, [loading, editing, products]);

  const under = useMemo(() => {
    if (!category) return null;
    const i = flat.findIndex((c) => c.slug === category);
    if (i < 0) return new Set([category]);
    const set = new Set([category]);
    for (let k = i + 1; k < flat.length && flat[k].depth > flat[i].depth; k += 1) set.add(flat[k].slug);
    return set;
  }, [category, flat]);

  const words = norm(q).split(/\s+/).filter(Boolean);
  const list = products.filter((p) => {
    if (under && !p.categories.some((c) => under.has(c))) return false;
    if (brand && brandSlug(p.brand) !== brand) return false;
    if (state === 'online' && !p.active) return false;
    if (state === 'offline' && p.active) return false;
    if (state === 'out' && stockState(p)?.label !== 'Rupture') return false;
    if (state === 'low' && !stockState(p)) return false;
    if (state === 'new' && !p.isNew) return false;
    if (state === 'best' && !p.best) return false;
    if (words.length) {
      const hay = norm(`${p.name} ${p.brand} ${p.volume} ${p.id}`);
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const filtered = q || category || brand || state;

  return (
    <div className="apage">
      <PageHead title="Produits" sub={loading ? 'Chargement…' : `${products.length} produit${products.length > 1 ? 's' : ''} au catalogue${filtered ? ` · ${list.length} affiché${list.length > 1 ? 's' : ''}` : ''}`}>
        <Btn icon="plus" onClick={() => open('nouveau')}>Ajouter un produit</Btn>
      </PageHead>

      <div className="afilters">
        <SearchBox value={q} onChange={setQ} placeholder="Rechercher un produit, une marque…" />
        <Select value={category} onChange={setCategory} label="Catégorie">
          <option value="">Toutes les catégories</option>
          {flat.map((c) => <option key={c.slug} value={c.slug}>{`${'  '.repeat(c.depth)}${c.depth ? '· ' : ''}${c.label}`}</option>)}
        </Select>
        <Select value={brand} onChange={setBrand} label="Marque">
          <option value="">Toutes les marques</option>
          {brands.filter((b) => b.count).map((b) => <option key={b.slug} value={b.slug}>{`${b.name} (${b.count})`}</option>)}
        </Select>
        <Select value={state} onChange={setState} label="État">
          <option value="">Tous les états</option>
          <option value="online">En ligne</option>
          <option value="offline">Masqués</option>
          <option value="new">Nouveautés</option>
          <option value="best">Best-sellers</option>
          <option value="low">Stock bas ou rupture</option>
          <option value="out">En rupture</option>
        </Select>
      </div>

      {error ? (
        <Empty icon="alert" title="Impossible de lire le catalogue">Vérifiez la connexion internet, puis rechargez la page.</Empty>
      ) : loading ? (
        <div className="avitrine" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="apiece apiece--skel"><span className="askel askel--photo" /><span className="askel askel--line" /><span className="askel askel--short" /></div>)}
        </div>
      ) : list.length === 0 ? (
        filtered
          ? <Empty icon="search" title="Aucun produit ne correspond" action={<Btn variant="line" onClick={() => { setQ(''); setCategory(''); setBrand(''); setState(''); }}>Effacer les filtres</Btn>}>Essayez une autre recherche ou un autre filtre.</Empty>
          : <Empty icon="package" title="Le catalogue est vide" action={<Btn icon="plus" onClick={() => open('nouveau')}>Ajouter le premier produit</Btn>}>Importez le catalogue du site depuis le tableau de bord, ou ajoutez un produit avec ses photos : il apparaît aussitôt sur le site.</Empty>
      ) : (
        <>
          <ul className="avitrine">
            {list.slice(0, shown).map((p) => {
              const st = stockState(p);
              const total = stockOf(p);
              return (
                <li key={p.id}>
                  <button type="button" className={`apiece${p.active ? '' : ' is-off'}`} onClick={() => open(p.id)}>
                    <span className="apiece__photo">
                      <Photo src={p.images[0]} />
                      <span className="apiece__tags">
                        {!p.active && <span className="apill apill--paper">Masqué</span>}
                        {p.best && <span className="apill apill--ink">Best-seller</span>}
                        {p.isNew && <span className="apill apill--rose">Nouveau</span>}
                        {st && <span className={`apill apill--${st.tone}`}>{st.label}</span>}
                      </span>
                      {p.images.length > 1 && <span className="apiece__count num">{p.images.length} photos</span>}
                    </span>
                    <span className="apiece__meta">
                      <small>{p.brand || 'Sans marque'} · {catName(p.categories[0]).split(' › ').pop()}</small>
                      <b>{p.name}</b>
                      <span className="apiece__line">
                        <span className="num">{p.variants.length ? 'dès ' : ''}{fmtDA(p.price)}</span>
                        <span className="apiece__stock num">{total === null ? 'Stock libre' : `${total} en stock`}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {list.length > shown && (
            <div className="amore">
              <Btn variant="line" onClick={() => setShown((n) => n + PAGE * 2)}>Afficher plus ({list.length - shown} restants)</Btn>
            </div>
          )}
        </>
      )}

      {editing && (
        <ProductEditor key={editing} productId={editing} catalog={cat} onClose={() => open(null)} />
      )}
    </div>
  );
}
