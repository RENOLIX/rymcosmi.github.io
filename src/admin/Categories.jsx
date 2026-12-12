import { useMemo, useRef, useState } from 'react';
import { deletePhotos, saveCategories, slugify, uploadPhoto } from './data.js';
import { Icon } from './icons.jsx';
import { Photo } from './media.jsx';
import { useSession } from './session.jsx';
import { Btn, ConfirmBtn, Empty, Field, IconBtn, PageHead, Sheet, useToast } from './kit.jsx';
import { SkeletonRows } from './Dashboard.jsx';
import { useAdminCatalog } from './store.js';

// Arbre : [{ slug, label, ar, img?, children? }] (img : photo de la carte sur l’accueil, catégories principales)
// (3 niveaux au plus), enregistré dans settings/categories.
const clone = (t) => JSON.parse(JSON.stringify(t || []));
function findPath(tree, slug, path = []) {
  for (let i = 0; i < tree.length; i += 1) {
    if (tree[i].slug === slug) return [...path, i];
    const sub = tree[i].children ? findPath(tree[i].children, slug, [...path, i]) : null;
    if (sub) return sub;
  }
  return null;
}
const listAt = (tree, path) => path.slice(0, -1).reduce((l, i) => l[i].children, tree);
const allSlugs = (tree) => tree.flatMap((c) => [c.slug, ...allSlugs(c.children || [])]);
const below = (c) => [c.slug, ...(c.children || []).flatMap(below)];

export default function Categories() {
  const { tree, products, loading } = useAdminCatalog();
  const toast = useToast();
  const [edit, setEdit] = useState(null); // { node?, parent? }
  const [busy, setBusy] = useState(false);

  const count = useMemo(() => {
    const map = new Map();
    const walk = (list) => list.forEach((c) => {
      const set = new Set(below(c));
      map.set(c.slug, products.filter((p) => p.categories.some((x) => set.has(x))).length);
      walk(c.children || []);
    });
    walk(tree);
    return map;
  }, [tree, products]);

  const commit = async (next, msg) => {
    setBusy(true);
    try { await saveCategories(next); if (msg) toast(msg); return true; } catch { toast('Non enregistré. Vérifiez la connexion et réessayez.', 'error'); return false; } finally { setBusy(false); }
  };

  const move = (slug, d) => {
    const next = clone(tree);
    const path = findPath(next, slug);
    const list = listAt(next, path);
    const i = path[path.length - 1];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    commit(next);
  };

  const Node = ({ c, depth, i, n }) => (
    <li className={`acatnode acatnode--d${depth}`}>
      <div className="acatnode__row">
        <button type="button" className="acatnode__name" onClick={() => setEdit({ node: c })}>
          <b>{c.label}</b>
          {c.ar ? <small lang="ar" dir="rtl">{c.ar}</small> : <small className="is-missing">Nom arabe manquant</small>}
        </button>
        <span className="acatnode__count num">{count.get(c.slug) || 0} produit{(count.get(c.slug) || 0) > 1 ? 's' : ''}</span>
        <span className="acatnode__tools">
          <IconBtn icon="arrowUp" label="Monter" onClick={() => move(c.slug, -1)} disabled={busy || i === 0} />
          <IconBtn icon="arrowDown" label="Descendre" onClick={() => move(c.slug, 1)} disabled={busy || i === n - 1} />
          {depth < 2 && <IconBtn icon="plus" label={`Ajouter une sous-catégorie à ${c.label}`} onClick={() => setEdit({ parent: c })} />}
          <IconBtn icon="pencil" label={`Modifier ${c.label}`} onClick={() => setEdit({ node: c })} />
        </span>
      </div>
      {c.children?.length > 0 && (
        <ul className="acatnode__kids">
          {c.children.map((k, ki) => <Node key={k.slug} c={k} depth={depth + 1} i={ki} n={c.children.length} />)}
        </ul>
      )}
    </li>
  );

  return (
    <div className="apage">
      <PageHead title="Catégories" sub="Le menu du site, dans cet ordre. Chaque catégorie peut avoir des sous-catégories ; les changements s’appliquent aussitôt sur le site.">
        <Btn icon="plus" onClick={() => setEdit({})}>Nouvelle catégorie</Btn>
      </PageHead>
      {loading ? <SkeletonRows n={6} /> : tree.length === 0 ? (
        <Empty icon="layers" title="Aucune catégorie" action={<Btn icon="plus" onClick={() => setEdit({})}>Créer une catégorie</Btn>}>Sans catégorie dans le panel, le site garde ses catégories de départ.</Empty>
      ) : (
        <ul className="acattree">
          {tree.map((c, i) => <Node key={c.slug} c={c} depth={0} i={i} n={tree.length} />)}
        </ul>
      )}
      {edit && (
        <CategorySheet key={edit.node?.slug || `new-${edit.parent?.slug || 'top'}`} edit={edit} tree={tree} count={count} busy={busy}
          commit={commit} onClose={() => setEdit(null)} />
      )}
    </div>
  );
}

function CategorySheet({ edit, tree, count, busy, commit, onClose }) {
  const node = edit.node || null;
  const [label, setLabel] = useState(node?.label || '');
  const [ar, setAr] = useState(node?.ar || '');
  const [photo, setPhoto] = useState(node?.img || '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const { me } = useSession();
  const toast = useToast();
  const fresh = useRef([]);
  const input = useRef(null);
  const top = node ? findPath(tree, node.slug).length === 1 : !edit.parent;
  const pick = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const id = await uploadPhoto(file, me?.uid, { square: false, max: 1000 });
      fresh.current.push(id);
      setPhoto(id);
    } catch {
      toast('Photo non envoyée. Essayez une autre image.', 'error');
    } finally {
      setUploading(false);
    }
  };
  const close = () => { deletePhotos(fresh.current); onClose(); };
  const parentPath = node ? findPath(tree, node.slug).slice(0, -1) : null;
  const parentName = edit.parent?.label || (parentPath?.length ? parentPath.reduce((acc, i, k) => (k === 0 ? tree[i] : acc.children[i]), null)?.label : '');
  const used = node ? count.get(node.slug) || 0 : 0;
  const kids = node?.children?.length || 0;

  const save = async () => {
    if (label.trim().length < 2) { setError('Donnez un nom à la catégorie.'); return; }
    const next = clone(tree);
    if (node) {
      const path = findPath(next, node.slug);
      const list = listAt(next, path);
      const c = list[path[path.length - 1]];
      c.label = label.trim();
      c.ar = ar.trim();
      if (top && photo) c.img = photo; else delete c.img;
    } else {
      const taken = new Set(allSlugs(next));
      const base = slugify(edit.parent ? `${edit.parent.slug}-${label}` : label) || 'categorie';
      let slug = base;
      let n = 2;
      while (taken.has(slug)) { slug = `${base}-${n}`; n += 1; }
      const item = { slug, label: label.trim(), ar: ar.trim(), ...(top && photo ? { img: photo } : {}) };
      if (edit.parent) {
        const path = findPath(next, edit.parent.slug);
        const list = listAt(next, path);
        const p = list[path[path.length - 1]];
        p.children = [...(p.children || []), item];
      } else next.push(item);
    }
    if (await commit(next, node ? 'Catégorie mise à jour.' : 'Catégorie ajoutée au menu du site.')) {
      const unused = fresh.current.filter((x) => x !== photo);
      if (node?.img && node.img !== photo) unused.push(node.img);
      deletePhotos(unused);
      onClose();
    }
  };

  const remove = async () => {
    const next = clone(tree);
    const path = findPath(next, node.slug);
    listAt(next, path).splice(path[path.length - 1], 1);
    if (await commit(next, 'Catégorie supprimée.')) { deletePhotos([node.img, ...fresh.current]); onClose(); }
  };

  return (
    <Sheet open onClose={close} locked={busy || uploading}
      title={node ? node.label : edit.parent ? `Sous-catégorie de ${edit.parent.label}` : 'Nouvelle catégorie'}
      sub={node ? (parentName ? `Dans ${parentName}` : 'Catégorie principale du menu') : 'Elle apparaît dans le menu du site dès l’enregistrement.'}
      footer={(
        <>
          {node && <ConfirmBtn onConfirm={remove} busy={busy} confirmLabel={kids ? `Supprimer avec ses ${kids} sous-catégories` : 'Oui, supprimer'}>Supprimer</ConfirmBtn>}
          <span className="asheet__spacer" />
          <Btn variant="line" onClick={close} disabled={busy}>Annuler</Btn>
          <Btn icon="check" onClick={save} busy={busy} disabled={uploading}>Enregistrer</Btn>
        </>
      )}>
      <div className="aform">
        <section className="aform__block">
          <Field label="Nom en français" error={error} hint="Affiché dans le menu. Ex : Sérums">
            {(id) => <input id={id} className="ainput" value={label} onChange={(e) => { setLabel(e.target.value); setError(''); }} autoFocus={!node} />}
          </Field>
          <Field label="الاسم بالعربية · Nom en arabe" optional hint="Affiché quand le site est en arabe. Sans nom arabe, le nom français s’affiche.">
            {(id) => <input id={id} className="ainput ainput--ar" dir="rtl" lang="ar" value={ar} onChange={(e) => setAr(e.target.value)} placeholder="مثال: سيروم" />}
          </Field>
          {top && (
            <div className="afield">
              <span className="afield__label">Photo de la carte sur l’accueil <span className="afield__opt">· facultatif</span></span>
              <button type="button" className={`acat-pick${photo ? '' : ' is-empty'}`} onClick={() => input.current?.click()} disabled={uploading}>
                {uploading ? <span className="aphoto__spin" aria-label="Envoi de la photo" /> : photo ? <Photo src={photo} alt="" fit="cover" /> : (
                  <span className="alogo-pick__empty"><Icon name="imagePlus" size={28} stroke={1.4} /><span>Ajouter une photo</span><small>Depuis le PC ou le téléphone. Sans photo, la carte montre des produits de la catégorie.</small></span>
                )}
                {photo && !uploading && <span className="alogo-pick__change"><Icon name="image" size={16} /> Changer la photo</span>}
              </button>
              <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
              {photo && <Btn variant="ghost-danger" size="sm" icon="trash" onClick={() => setPhoto('')}>Retirer la photo</Btn>}
            </div>
          )}
          {node && used > 0 && <p className="afield__hint">{used} produit{used > 1 ? 's sont' : ' est'} rangé{used > 1 ? 's' : ''} ici. Si vous supprimez la catégorie, ils restent en ligne dans leurs autres catégories.</p>}
        </section>
      </div>
    </Sheet>
  );
}
