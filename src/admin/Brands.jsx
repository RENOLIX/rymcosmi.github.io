import { useRef, useState } from 'react';
import { brandSlug, deletePhotos, saveBrands, uploadPhoto } from './data.js';
import { Btn, ConfirmBtn, Empty, Field, PageHead, SearchBox, Sheet, useToast } from './kit.jsx';
import { Icon } from './icons.jsx';
import { Photo } from './media.jsx';
import { useSession } from './session.jsx';
import { useAdminCatalog } from './store.js';

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function Brands() {
  const { brands, brandList, loading, imported } = useAdminCatalog();
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null); // null | 'new' | brand
  // Seules les marques de la bande défilante (avec logo) qui ont des produits
  const shown = brands.filter((b) => b.marquee && b.logo && b.count > 0);
  const list = shown.filter((b) => !q || norm(b.name).includes(norm(q)));

  return (
    <div className="apage">
      <PageHead title="Marques" sub={loading ? 'Chargement…' : `${shown.length} marques dans la bande défilante de l’accueil, avec leurs produits`}>
        <Btn icon="plus" onClick={() => setEdit('new')}>Nouvelle marque</Btn>
      </PageHead>
      <div className="afilters">
        <SearchBox value={q} onChange={setQ} placeholder="Rechercher une marque…" />
      </div>
      {loading ? (
        <div className="abrands" aria-busy="true">{Array.from({ length: 8 }, (_, i) => <div key={i} className="abrand abrand--skel"><span className="askel askel--photo" /></div>)}</div>
      ) : list.length === 0 ? (
        !imported && !q ? (
        <Empty icon="tag" title="Catalogue pas encore importé">Importez le catalogue depuis le tableau de bord : les marques de la bande défilante qui ont des produits s’afficheront ici.</Empty>
      ) : (
        <Empty icon="tag" title={q ? 'Aucune marque trouvée' : 'Aucune marque'} action={<Btn icon="plus" onClick={() => setEdit('new')}>Ajouter une marque</Btn>}>Ajoutez une marque avec son logo : elle s’affiche sur le site et dans la liste des produits.</Empty>
        )
      ) : (
        <ul className="abrands">
          {list.map((b) => (
            <li key={b.slug}>
              <button type="button" className="abrand" onClick={() => setEdit(b)}>
                <span className="abrand__logo">{b.logo ? <Photo src={b.logo} alt="" /> : <span className="abrand__initial" aria-hidden="true">{b.name.slice(0, 2)}</span>}</span>
                <span className="abrand__meta">
                  <b>{b.name}</b>
                  <small className="num">{b.count} produit{b.count > 1 ? 's' : ''}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {edit && <BrandSheet key={edit === 'new' ? 'new' : edit.slug} brand={edit === 'new' ? null : edit} list={brandList} onClose={() => setEdit(null)} />}
    </div>
  );
}

function BrandSheet({ brand, list, onClose }) {
  const { me } = useSession();
  const toast = useToast();
  const [name, setName] = useState(brand?.name || '');
  const [logo, setLogo] = useState(brand?.logo || '');
  const [marquee, setMarquee] = useState(brand ? Boolean(brand.marquee) : true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fresh = useRef([]);
  const input = useRef(null);

  const pick = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const id = await uploadPhoto(file, me?.uid, { square: false, max: 900 });
      fresh.current.push(id);
      setLogo(id);
    } catch {
      toast('Logo non envoyé. Essayez une autre image.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    const n = name.trim();
    if (n.length < 2) { setError('Donnez le nom de la marque.'); return; }
    const slug = brand?.slug || brandSlug(n);
    if (!brand && list.some((b) => b.slug === slug)) { setError('Cette marque existe déjà.'); return; }
    setSaving(true);
    const item = { name: brand?.count ? brand.name : n, slug, logo, hd: logo.startsWith('m:') ? logo : '', marquee };
    const next = list.some((b) => b.slug === slug) ? list.map((b) => (b.slug === slug ? { ...b, ...item } : b)) : [...list, item];
    try {
      await saveBrands(next.map(({ count, unlisted, ...b }) => b));
      const unused = fresh.current.filter((x) => x !== logo);
      if (brand?.logo && brand.logo !== logo) unused.push(brand.logo);
      deletePhotos(unused);
      toast(!brand?.count ? 'Marque ajoutée : elle apparaîtra ici dès qu’un produit lui sera associé.' : !(marquee && logo) ? 'Marque retirée de la bande défilante.' : 'Marque mise à jour.');
      onClose();
    } catch {
      toast('Enregistrement impossible. Réessayez.', 'error');
      setSaving(false);
    }
  };
  const cancel = () => { deletePhotos(fresh.current); onClose(); };
  const remove = async () => {
    setSaving(true);
    try {
      await saveBrands(list.filter((b) => b.slug !== brand.slug).map(({ count, unlisted, ...b }) => b));
      deletePhotos([brand.logo, ...fresh.current]);
      toast('Marque supprimée.');
      onClose();
    } catch { toast('Suppression impossible.', 'error'); setSaving(false); }
  };

  return (
    <Sheet open onClose={cancel} locked={saving} title={brand ? brand.name : 'Nouvelle marque'}
      sub={brand ? `${brand.count} produit${brand.count > 1 ? 's' : ''} · page /boutique?marque=${brand.slug}` : 'Elle apparaît dans la liste des marques dès l’enregistrement.'}
      footer={(
        <>
          {brand && !brand.unlisted && <ConfirmBtn onConfirm={remove} busy={saving} confirmLabel="Oui, supprimer">Supprimer</ConfirmBtn>}
          <span className="asheet__spacer" />
          <Btn variant="line" onClick={cancel} disabled={saving}>Annuler</Btn>
          <Btn icon="check" onClick={save} busy={saving} disabled={uploading}>Enregistrer</Btn>
        </>
      )}>
      <div className="aform">
        <section className="aform__block">
          <button type="button" className={`alogo-pick${logo ? '' : ' is-empty'}`} onClick={() => input.current?.click()} disabled={uploading}>
            {uploading ? <span className="aphoto__spin" aria-label="Envoi du logo" /> : logo ? <Photo src={logo} alt="" /> : (
              <span className="alogo-pick__empty"><Icon name="imagePlus" size={28} stroke={1.4} /><span>Ajouter le logo</span><small>PNG ou JPG, depuis le PC ou le téléphone</small></span>
            )}
            {logo && !uploading && <span className="alogo-pick__change"><Icon name="image" size={16} /> Changer le logo</span>}
          </button>
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
          {logo && <Btn variant="ghost-danger" size="sm" icon="trash" onClick={() => setLogo('')}>Retirer le logo</Btn>}
        </section>
        <section className="aform__block">
          <Field label="Nom de la marque" error={error} hint={brand?.count ? 'Le nom est celui écrit sur les produits : modifiez-le depuis les fiches produit.' : 'Écrit comme sur l’emballage. Ex : Beauty of Joseon'}>
            {(id) => <input id={id} className="ainput" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} disabled={Boolean(brand?.count)} />}
          </Field>
          <label className="aswitch"><input type="checkbox" checked={marquee} onChange={(e) => setMarquee(e.target.checked)} /><span className="aswitch__ui" /> Afficher le logo dans la bande défilante de l’accueil</label>
          {marquee && !logo && <p className="afield__hint">Ajoutez un logo pour qu’elle apparaisse dans la bande.</p>}
          {brand?.count > 0 && <p className="afield__hint">Supprimer la marque retire son logo du site ; ses {brand.count} produits restent en ligne.</p>}
        </section>
      </div>
    </Sheet>
  );
}
