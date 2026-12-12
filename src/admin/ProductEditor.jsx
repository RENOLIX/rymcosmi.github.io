import { useCallback, useEffect, useRef, useState } from 'react';
import {
  brandSlug, deletePhotos, deleteProduct, getProduct, saveBrands, saveProduct, slugify, uploadPhoto, volumeOf,
} from './data.js';
import { Btn, ConfirmBtn, Field, IconBtn, Sheet, useToast } from './kit.jsx';
import { Icon } from './icons.jsx';
import { Photo } from './media.jsx';
import { useSession } from './session.jsx';
import Combo from './Combo.jsx';

const FORMATS = [
  { id: 'ml', label: 'Contenance (ml)' },
  { id: 'g', label: 'Poids (g)' },
  { id: 'pack', label: 'Pack' },
  { id: 'text', label: 'Texte libre' },
  { id: 'none', label: 'Aucun' },
];

const num = (v) => String(v ?? '').replace(/[^\d]/g, '');
const blank = () => ({
  name: '', brand: '', categories: [], price: '', oldPrice: '', format: { type: 'ml', value: '', text: '', items: [] },
  variants: [], track: false, stock: '', images: [], descFr: '', descAr: '', active: true, isNew: true, best: false,
});

function fromDoc(d) {
  const f = d.format || { type: 'none' };
  return {
    name: d.name || '', brand: d.brand || '', categories: [...(d.categories || [])],
    price: String(d.price ?? ''), oldPrice: d.oldPrice ? String(d.oldPrice) : '',
    format: { type: f.type || 'none', value: f.value || '', text: f.text || '', items: [...(f.items || [])] },
    variants: (d.variants || []).map((v) => ({ label: v.label || '', price: String(v.price ?? ''), stock: v.stock === null || v.stock === undefined ? '' : String(v.stock) })),
    track: d.stock !== null && d.stock !== undefined, stock: d.stock === null || d.stock === undefined ? '' : String(d.stock),
    images: [...(d.images || [])], descFr: d.descFr || '', descAr: d.descAr || '',
    active: d.active !== false, isNew: Boolean(d.isNew), best: Boolean(d.best),
  };
}

export default function ProductEditor({ productId, catalog, onClose }) {
  const isNew = productId === 'nouveau';
  const [doc, setDoc] = useState(isNew ? null : undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (isNew) return undefined;
    let live = true;
    let tries = 0;
    const load = () => getProduct(productId).then((d) => { if (live) setDoc(d || null); }).catch(() => {
      if (!live) return;
      if (tries < 3) { tries += 1; setTimeout(load, 900 * tries); } else setFailed(true);
    });
    setFailed(false);
    load();
    return () => { live = false; };
  }, [productId, attempt]);

  if (!isNew && doc === undefined) {
    return (
      <Sheet open title="Produit" onClose={onClose} wide>
        {failed ? (
          <div className="aeditor-wait">
            <p>La fiche n’a pas pu être chargée (connexion lente).</p>
            <Btn icon="check" onClick={() => setAttempt((n) => n + 1)}>Réessayer</Btn>
          </div>
        ) : <div className="aeditor-wait" aria-busy="true"><span className="askel askel--photo" /><span className="askel askel--line" /><span className="askel askel--short" /></div>}
      </Sheet>
    );
  }
  if (!isNew && doc === null) {
    return (
      <Sheet open title="Produit introuvable" onClose={onClose}>
        <div className="aeditor-wait"><p>Ce produit a été supprimé.</p><Btn variant="line" onClick={onClose}>Fermer</Btn></div>
      </Sheet>
    );
  }
  return <EditorForm id={isNew ? null : productId} doc={doc} catalog={catalog} onClose={onClose} />;
}

function EditorForm({ id, doc, catalog, onClose }) {
  const { me } = useSession();
  const toast = useToast();
  const { products, flat, brands, brandList } = catalog;
  const [f, setF] = useState(() => (doc ? fromDoc(doc) : blank()));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploads, setUploads] = useState([]); // { key, name, state: 'busy'|'error' }
  const [dirty, setDirty] = useState(false);
  const fresh = useRef([]); // photos envoyées pendant cette édition (supprimées si on annule)
  const removed = useRef([]); // photos retirées (supprimées à l'enregistrement)
  const fileInput = useRef(null);
  const [packLine, setPackLine] = useState('');

  const set = useCallback((patch) => { setF((v) => ({ ...v, ...(typeof patch === 'function' ? patch(v) : patch) })); setDirty(true); }, []);
  const setFormat = (patch) => set((v) => ({ format: { ...v.format, ...patch } }));

  // ---------- Photos ----------
  const addFiles = async (files) => {
    const list = [...files].slice(0, 12);
    for (const file of list) {
      const key = `${file.name}-${Math.random()}`;
      setUploads((u) => [...u, { key, name: file.name, state: 'busy' }]);
      try {
        const mid = await uploadPhoto(file, me?.uid);
        fresh.current.push(mid);
        set((v) => ({ images: [...v.images, mid] }));
        setUploads((u) => u.filter((x) => x.key !== key));
      } catch (e) {
        setUploads((u) => u.map((x) => (x.key === key ? { ...x, state: 'error', why: e?.message === 'not-image' ? 'Pas une image' : e?.message === 'too-big' ? 'Image trop lourde' : 'Envoi échoué' } : x)));
      }
    }
  };
  const movePhoto = (i, d) => set((v) => {
    const images = [...v.images];
    const j = i + d;
    if (j < 0 || j >= images.length) return {};
    [images[i], images[j]] = [images[j], images[i]];
    return { images };
  });
  const removePhoto = (pid) => {
    if (fresh.current.includes(pid)) { deletePhotos([pid]); fresh.current = fresh.current.filter((x) => x !== pid); } else removed.current.push(pid);
    set((v) => ({ images: v.images.filter((x) => x !== pid) }));
  };

  // ---------- Catégories ----------
  const catOptions = flat.map((c) => ({ value: c.slug, label: c.label, sub: c.depth ? c.path.split(' › ').slice(0, -1).join(' › ') : 'Catégorie principale' }));
  const setMain = (slug) => set((v) => ({ categories: [slug, ...v.categories.slice(1).filter((x) => x !== slug)] }));
  const addCat = (slug) => set((v) => (v.categories.includes(slug) ? {} : { categories: [...v.categories, slug] }));
  const dropCat = (slug) => set((v) => ({ categories: v.categories.filter((x) => x !== slug) }));
  const catLabel = (slug) => flat.find((c) => c.slug === slug)?.path || slug;

  // ---------- Options ----------
  const addVariant = () => set((v) => ({ variants: [...v.variants, { label: '', price: v.price || '', stock: '' }] }));
  const setVariant = (i, patch) => set((v) => ({ variants: v.variants.map((x, k) => (k === i ? { ...x, ...patch } : x)) }));
  const dropVariant = (i) => set((v) => ({ variants: v.variants.filter((_, k) => k !== i) }));
  const moveVariant = (i, d) => set((v) => {
    const list = [...v.variants];
    const j = i + d;
    if (j < 0 || j >= list.length) return {};
    [list[i], list[j]] = [list[j], list[i]];
    return { variants: list };
  });

  const addPackItem = () => {
    const t = packLine.trim();
    if (!t) return;
    setFormat({ items: [...f.format.items, t] });
    setPackLine('');
  };

  // ---------- Enregistrer ----------
  const hasVariants = f.variants.length > 0;
  const validate = () => {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Donnez un nom au produit.';
    if (!hasVariants && !(Number(f.price) > 0)) e.price = 'Indiquez un prix en DA.';
    if (f.oldPrice && Number(f.oldPrice) <= Number(f.price)) e.oldPrice = 'L’ancien prix doit être plus élevé que le prix.';
    if (!f.categories.length) e.categories = 'Choisissez au moins une catégorie.';
    if (hasVariants && f.variants.some((v) => !v.label.trim() || !(Number(v.price) > 0))) e.variants = 'Chaque option a besoin d’un nom et d’un prix.';
    if (f.format.type === 'ml' || f.format.type === 'g') { if (!f.format.value) e.format = 'Indiquez la quantité.'; }
    if (f.format.type === 'pack' && !f.format.items.length) e.format = 'Ajoutez au moins un produit contenu dans le pack.';
    if (f.format.type === 'text' && !f.format.text.trim()) e.format = 'Écrivez le texte à afficher.';
    if (uploads.some((u) => u.state === 'busy')) e.images = 'Attendez la fin de l’envoi des photos.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) { toast('Il manque des informations : voir les champs en rouge.', 'error'); return; }
    setSaving(true);
    let pid = id;
    if (!pid) {
      const base = slugify(`${f.brand} ${f.name}`) || 'produit';
      pid = base;
      let n = 2;
      const taken = new Set(products.map((p) => p.id));
      while (taken.has(pid)) { pid = `${base}-${n}`; n += 1; }
    }
    const variants = f.variants.map((v) => ({ label: v.label.trim(), price: Math.round(Number(v.price)), stock: v.stock === '' ? null : Math.max(0, Math.round(Number(v.stock))) }));
    const format = f.format.type === 'pack' ? { type: 'pack', items: f.format.items }
      : f.format.type === 'text' ? { type: 'text', text: f.format.text.trim() }
        : f.format.type === 'none' ? { type: 'none' } : { type: f.format.type, value: f.format.value.replace(',', '.') };
    const price = hasVariants ? Math.min(...variants.map((v) => v.price)) : Math.round(Number(f.price));
    const data = {
      name: f.name.trim(), brand: f.brand.trim(), brandSlug: brandSlug(f.brand), categories: f.categories,
      price, oldPrice: f.oldPrice && !hasVariants ? Math.round(Number(f.oldPrice)) : null, format, volume: volumeOf({ format }),
      variants, stock: hasVariants || !f.track ? null : Math.max(0, Math.round(Number(f.stock) || 0)),
      images: f.images, descFr: f.descFr.trim(), descAr: f.descAr.trim(), active: f.active, isNew: f.isNew, best: f.best,
      file: doc?.file || null, rank: doc ? doc.rank ?? 0 : -Math.round(Date.now() / 1000),
    };
    try {
      await saveProduct(pid, data, me, !id);
      // marque nouvelle : ajoutée à la liste des marques
      const bs = brandSlug(data.brand);
      if (bs && !brandList.some((b) => b.slug === bs)) {
        await saveBrands([...brandList, { name: data.brand, slug: bs, logo: '', marquee: false }]).catch(() => {});
      }
      await deletePhotos(removed.current);
      fresh.current = [];
      toast(id ? 'Produit mis à jour.' : 'Produit ajouté : il est en ligne.');
      onClose();
    } catch {
      toast('Enregistrement impossible. Vérifiez la connexion et réessayez.', 'error');
      setSaving(false);
    }
  };

  const cancel = () => {
    if (saving) return;
    if (fresh.current.length) deletePhotos(fresh.current);
    onClose();
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteProduct(id, doc?.images || []);
      toast('Produit supprimé.');
      onClose();
    } catch {
      toast('Suppression impossible. Réessayez.', 'error');
      setDeleting(false);
    }
  };

  const brandOptions = brands.map((b) => ({ value: b.name, label: b.name, sub: b.count ? `${b.count} produit${b.count > 1 ? 's' : ''}` : undefined }));
  const unit = f.format.type === 'g' ? 'g' : 'ml';

  return (
    <Sheet open wide onClose={cancel} locked={saving}
      title={doc ? doc.name : 'Nouveau produit'}
      sub={doc ? `${doc.brand || 'Sans marque'} · les changements s’affichent sur le site dès l’enregistrement` : 'Il apparaît sur le site dès l’enregistrement.'}
      footer={(
        <>
          {id && <ConfirmBtn onConfirm={remove} busy={deleting} confirmLabel="Oui, supprimer">Supprimer</ConfirmBtn>}
          <span className="asheet__spacer" />
          <Btn variant="line" onClick={cancel} disabled={saving}>Annuler</Btn>
          <Btn icon="check" onClick={save} busy={saving}>{id ? 'Enregistrer' : 'Ajouter le produit'}</Btn>
        </>
      )}>
      <div className="aform">
        {/* Photos */}
        <section className="aform__block" aria-labelledby="ph-t">
          <header className="aform__head">
            <h3 id="ph-t">Photos</h3>
            <p>La première est la photo principale. Depuis un téléphone, vous pouvez choisir dans la galerie ou prendre la photo.</p>
          </header>
          <div className="aphotos">
            {f.images.map((pid, i) => (
              <figure key={pid} className="aphoto">
                <Photo src={pid} alt={`Photo ${i + 1}`} />
                {i === 0 && <span className="aphoto__main">Principale</span>}
                <span className="aphoto__tools">
                  <IconBtn icon="chevronLeft" label="Avancer la photo" onClick={() => movePhoto(i, -1)} disabled={i === 0} />
                  <IconBtn icon="chevronRight" label="Reculer la photo" onClick={() => movePhoto(i, 1)} disabled={i === f.images.length - 1} />
                  <IconBtn icon="trash" label="Supprimer la photo" className="aicon--danger" onClick={() => removePhoto(pid)} />
                </span>
              </figure>
            ))}
            {uploads.map((u) => (
              <figure key={u.key} className={`aphoto aphoto--up${u.state === 'error' ? ' is-error' : ''}`}>
                {u.state === 'busy' ? <span className="aphoto__spin" aria-label={`Envoi de ${u.name}`} /> : (
                  <span className="aphoto__err">
                    <Icon name="alert" size={20} /><small>{u.why}</small>
                    <button type="button" className="alink" onClick={() => setUploads((x) => x.filter((y) => y.key !== u.key))}>Fermer</button>
                  </span>
                )}
              </figure>
            ))}
            <button type="button" className="aphoto aphoto--add" onClick={() => fileInput.current?.click()}>
              <Icon name="imagePlus" size={26} stroke={1.4} />
              <span>Ajouter des photos</span>
              <small>Plusieurs à la fois. Affichées en entier, sur fond blanc carré.</small>
            </button>
            <input ref={fileInput} type="file" accept="image/*" multiple hidden
              onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          </div>
          {errors.images && <p className="afield__error" role="alert">{errors.images}</p>}
        </section>

        {/* Infos */}
        <section className="aform__block" aria-labelledby="in-t">
          <header className="aform__head"><h3 id="in-t">Informations</h3></header>
          <div className="agrid2">
            <Field label="Nom du produit" error={errors.name} className="span2">
              {(fid) => <input id={fid} className="ainput" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex : Relief Sun Rice + Probiotics SPF50+" />}
            </Field>
            <Field label="Marque" optional hint="Tapez les premières lettres. Une marque absente de la liste est ajoutée.">
              {(fid) => <Combo id={fid} value={f.brand} onChange={(brand) => set({ brand })} options={brandOptions} free placeholder="Choisir une marque" />}
            </Field>
            <Field label="Catégorie" error={errors.categories} hint="La catégorie principale du produit.">
              {(fid) => <Combo id={fid} value={f.categories[0] || ''} onChange={setMain} options={catOptions} placeholder="Choisir une catégorie" emptyText="Aucune catégorie ne correspond." />}
            </Field>
            <Field label="Autres catégories" optional className="span2" hint="Ex : un sérum peut aussi aller dans « Anti-taches » et « Peau sensible ».">
              {(fid) => (
                <div className="achips-field">
                  {f.categories.length > 1 && (
                    <ul className="achips">
                      {f.categories.slice(1).map((c) => (
                        <li key={c} className="achip">{catLabel(c)}<button type="button" onClick={() => dropCat(c)} aria-label={`Retirer ${catLabel(c)}`}><Icon name="x" size={14} /></button></li>
                      ))}
                    </ul>
                  )}
                  <Combo id={fid} value="" onChange={addCat} options={catOptions.filter((o) => !f.categories.includes(o.value))} placeholder="Ajouter une catégorie" />
                </div>
              )}
            </Field>
            {!hasVariants && (
              <>
                <Field label="Prix" error={errors.price}>
                  {(fid) => (
                    <span className="ainput-unit">
                      <input id={fid} className="ainput num" inputMode="numeric" value={f.price} onChange={(e) => set({ price: num(e.target.value) })} placeholder="0" />
                      <span>DA</span>
                    </span>
                  )}
                </Field>
                <Field label="Ancien prix" optional error={errors.oldPrice} hint="Affiché barré, pour une promotion.">
                  {(fid) => (
                    <span className="ainput-unit">
                      <input id={fid} className="ainput num" inputMode="numeric" value={f.oldPrice} onChange={(e) => set({ oldPrice: num(e.target.value) })} placeholder="—" />
                      <span>DA</span>
                    </span>
                  )}
                </Field>
              </>
            )}
            <div className="aswitches span2">
              <label className="aswitch"><input type="checkbox" checked={f.active} onChange={(e) => set({ active: e.target.checked })} /><span className="aswitch__ui" /> Visible sur le site</label>
              <label className="aswitch"><input type="checkbox" checked={f.isNew} onChange={(e) => set({ isNew: e.target.checked })} /><span className="aswitch__ui" /> Nouveauté</label>
              <label className="aswitch"><input type="checkbox" checked={f.best} onChange={(e) => set({ best: e.target.checked })} /><span className="aswitch__ui" /> Best-seller (section « Best-sellers » de l’accueil)</label>
            </div>
          </div>
        </section>

        {/* Format */}
        <section className="aform__block" aria-labelledby="fo-t">
          <header className="aform__head">
            <h3 id="fo-t">Format</h3>
            <p>Ce qui s’affiche à côté du nom : contenance, poids, contenu d’un pack ou un texte de votre choix.</p>
          </header>
          <div className="aseg aseg--wrap" role="radiogroup" aria-label="Type de format">
            {FORMATS.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={f.format.type === o.id} className={`aseg__btn${f.format.type === o.id ? ' is-on' : ''}`} onClick={() => setFormat({ type: o.id })}>{o.label}</button>
            ))}
          </div>
          {(f.format.type === 'ml' || f.format.type === 'g') && (
            <Field label={f.format.type === 'ml' ? 'Contenance' : 'Poids'} error={errors.format}>
              {(fid) => (
                <span className="ainput-unit ainput-unit--sm">
                  <input id={fid} className="ainput num" inputMode="decimal" value={f.format.value} onChange={(e) => setFormat({ value: e.target.value.replace(/[^\d.,]/g, '') })} placeholder="50" />
                  <span>{unit}</span>
                </span>
              )}
            </Field>
          )}
          {f.format.type === 'pack' && (
            <Field label="Contenu du pack" error={errors.format} hint="Un produit par ligne. Ex : Mousse nettoyante 150 ml.">
              {(fid) => (
                <div className="apack">
                  {f.format.items.length > 0 && (
                    <ol className="apack__list">
                      {f.format.items.map((it, i) => (
                        <li key={`${it}${i}`}>
                          <span>{it}</span>
                          <IconBtn icon="x" label={`Retirer ${it}`} onClick={() => setFormat({ items: f.format.items.filter((_, k) => k !== i) })} />
                        </li>
                      ))}
                    </ol>
                  )}
                  <span className="apack__add">
                    <input id={fid} className="ainput" value={packLine} onChange={(e) => setPackLine(e.target.value)} placeholder="Ajouter un produit du pack"
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPackItem(); } }} />
                    <Btn variant="line" icon="plus" onClick={addPackItem} disabled={!packLine.trim()}>Ajouter</Btn>
                  </span>
                </div>
              )}
            </Field>
          )}
          {f.format.type === 'text' && (
            <Field label="Texte affiché" error={errors.format} hint="Ex : Lot de 10 masques, Taille unique, 3 × 25 ml.">
              {(fid) => <input id={fid} className="ainput" value={f.format.text} onChange={(e) => setFormat({ text: e.target.value })} maxLength={60} />}
            </Field>
          )}
        </section>

        {/* Options et stock */}
        <section className="aform__block" aria-labelledby="op-t">
          <header className="aform__head">
            <h3 id="op-t">Options et stock</h3>
            <p>{hasVariants ? 'Chaque option a son prix et son stock. Stock vide = non suivi (toujours en vente), 0 = épuisé.' : 'Ajoutez des options si le produit existe en plusieurs contenances ou teintes (ex : 50 ml et 100 ml).'}</p>
          </header>
          {hasVariants ? (
            <div className="avariants">
              <div className="avariants__head" aria-hidden="true"><span>Option</span><span>Prix</span><span>Stock</span><span /></div>
              {f.variants.map((v, i) => (
                <div key={i} className="avariant">
                  <input className="ainput" value={v.label} onChange={(e) => setVariant(i, { label: e.target.value })} placeholder="Ex : 100 ml, Teinte 21" aria-label={`Nom de l’option ${i + 1}`} />
                  <span className="ainput-unit">
                    <input className="ainput num" inputMode="numeric" value={v.price} onChange={(e) => setVariant(i, { price: num(e.target.value) })} placeholder="0" aria-label={`Prix de l’option ${i + 1}`} />
                    <span>DA</span>
                  </span>
                  <input className={`ainput num${v.stock === '0' ? ' is-zero' : ''}`} inputMode="numeric" value={v.stock} onChange={(e) => setVariant(i, { stock: num(e.target.value) })} placeholder="libre" aria-label={`Stock de l’option ${i + 1}`} />
                  <span className="avariant__tools">
                    <IconBtn icon="arrowUp" label="Monter" onClick={() => moveVariant(i, -1)} disabled={i === 0} />
                    <IconBtn icon="trash" label="Supprimer l’option" className="aicon--danger" onClick={() => dropVariant(i)} />
                  </span>
                </div>
              ))}
              {errors.variants && <p className="afield__error" role="alert">{errors.variants}</p>}
              <Btn variant="line" icon="plus" onClick={addVariant}>Ajouter une option</Btn>
            </div>
          ) : (
            <div className="astock-simple">
              <label className="aswitch"><input type="checkbox" checked={f.track} onChange={(e) => set({ track: e.target.checked, stock: e.target.checked && f.stock === '' ? '0' : f.stock })} /><span className="aswitch__ui" /> Suivre le stock de ce produit</label>
              {f.track ? (
                <Field label="Quantité en stock" hint={Number(f.stock) === 0 ? 'À 0, le produit s’affiche « Épuisé » sur le site.' : 'Le stock baisse tout seul quand vous confirmez une commande.'}>
                  {(fid) => <input id={fid} className={`ainput num astock-qty${Number(f.stock) === 0 ? ' is-zero' : ''}`} inputMode="numeric" value={f.stock} onChange={(e) => set({ stock: num(e.target.value) })} onFocus={(e) => e.target.select()} />}
                </Field>
              ) : <p className="afield__hint">Stock non suivi : le produit reste toujours disponible à la commande.</p>}
              <Btn variant="line" icon="plus" onClick={addVariant}>Ajouter des options (contenances, teintes…)</Btn>
            </div>
          )}
        </section>

        {/* Descriptions */}
        <section className="aform__block" aria-labelledby="de-t">
          <header className="aform__head">
            <h3 id="de-t">Descriptions</h3>
            <p>Le site affiche la description française ou arabe selon la langue choisie par la cliente. Laissez une ligne vide entre deux paragraphes.</p>
          </header>
          <Field label="Description en français" optional>
            {(fid) => <textarea id={fid} className="ainput" rows={6} value={f.descFr} onChange={(e) => set({ descFr: e.target.value })} placeholder="Bienfaits, actifs, type de peau, utilisation…" />}
          </Field>
          <Field label="الوصف بالعربية · Description en arabe" optional>
            {(fid) => <textarea id={fid} className="ainput ainput--ar" rows={6} dir="rtl" lang="ar" value={f.descAr} onChange={(e) => set({ descAr: e.target.value })} placeholder="الفوائد، المكونات، نوع البشرة، طريقة الاستعمال…" />}
          </Field>
        </section>
        {dirty && <p className="aform__dirty">Modifications non enregistrées</p>}
      </div>
    </Sheet>
  );
}
