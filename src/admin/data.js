import { useEffect, useMemo, useState } from 'react';
import {
  addDoc, arrayUnion, collection, deleteDoc, deleteField, doc, FieldPath, getDoc, onSnapshot, runTransaction,
  serverTimestamp, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore';
import { adminDb as db } from './fb.js';
import { primeMedia } from './media.jsx';
import { compressImage } from './image.js';

const BASE = import.meta.env.BASE_URL;
const PUB = () => doc(db, 'pub', 'catalog');

// ---------- Lecture en direct ----------
export function useCollection(path) {
  const [state, setState] = useState({ items: [], loading: true, error: null });
  useEffect(() => onSnapshot(collection(db, path),
    (snap) => setState({ items: snap.docs.map((d) => ({ id: d.id, ...d.data() })), loading: false, error: null }),
    (error) => setState((s) => ({ ...s, loading: false, error }))), [path]);
  return state;
}

export function useDocument(path) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => onSnapshot(doc(db, path), (snap) => {
    // réponse vide venant du cache juste après l'ouverture : on attend celle du serveur
    if (!snap.exists() && snap.metadata.fromCache) return;
    setState({ data: snap.exists() ? snap.data() : null, loading: false, error: null });
  }, (error) => setState((s) => ({ ...s, loading: false, error }))), [path]);
  return state;
}

export const millis = (t) => (t?.toMillis ? t.toMillis() : typeof t === 'string' ? Date.parse(t) : typeof t === 'number' ? t : 0);
export const fmtDA = (n) => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(n) || 0).replace(/[  ]/g, ' ')} DA`;
export const slugify = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/&/g, ' et ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export const brandSlug = (name) => String(name || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// ---------- Catalogue (un seul document lu : pub/catalog) ----------
/** Résumé publié pour le site : tout sauf les descriptions (lues sur la fiche produit). */
export function summaryOf(p) {
  const variants = (p.variants || []).filter((v) => v.label);
  return JSON.stringify({
    n: p.name, b: p.brand || '', p: Number(p.price) || 0, o: Number(p.oldPrice) || undefined,
    vol: volumeOf(p) || undefined, c: p.categories || [],
    v: variants.length ? variants.map((v) => [v.label, Number(v.price) || 0, v.stock === null || v.stock === undefined || v.stock === '' ? null : Number(v.stock)]) : undefined,
    pk: p.format?.type === 'pack' && p.format.items?.length ? p.format.items : undefined,
    i: p.images || [], st: variants.length ? null : (p.stock === null || p.stock === undefined || p.stock === '' ? null : Number(p.stock)),
    f: p.file || undefined, nw: p.isNew ? 1 : undefined, bs: p.best ? 1 : undefined, r: Number(p.rank) || 0, a: p.active === false ? 0 : undefined,
  });
}

export function volumeOf(p) {
  const f = p.format || {};
  if (f.type === 'ml' && f.value) return `${f.value} ml`;
  if (f.type === 'g' && f.value) return `${f.value} g`;
  if (f.type === 'pack') return f.items?.length ? `Pack de ${f.items.length}` : 'Pack';
  if (f.type === 'text') return (f.text || '').trim();
  return '';
}

/** Catalogue de l'admin, en direct : [{ id, name, brand, price, … }] */
export function useCatalog() {
  const { data, loading, error } = useDocument('pub/catalog');
  const items = useMemo(() => {
    if (!data?.items) return [];
    const out = [];
    for (const [id, raw] of Object.entries(data.items)) {
      try {
        const x = JSON.parse(raw);
        out.push({
          id, name: x.n, brand: x.b, price: x.p, oldPrice: x.o || null, volume: x.vol || '', categories: x.c || [],
          variants: (x.v || []).map(([label, price, stock]) => ({ label, price, stock })), stock: x.st ?? null,
          images: x.i || [], isNew: Boolean(x.nw), best: Boolean(x.bs), rank: x.r || 0, active: x.a !== 0, pack: x.pk || null,
        });
      } catch { /* fiche illisible */ }
    }
    return out.sort((a, b) => a.rank - b.rank);
  }, [data]);
  return { products: items, loading, error, imported: Boolean(data?.items) };
}

/** Stock total d'un produit ; null = non suivi (toujours en vente) */
export function stockOf(p) {
  if (p.variants?.length) {
    const tracked = p.variants.filter((v) => v.stock !== null && v.stock !== undefined);
    return tracked.length ? tracked.reduce((n, v) => n + (Number(v.stock) || 0), 0) : null;
  }
  return p.stock ?? null;
}

// ---------- Photos ----------
/** Compresse et enregistre une photo ; renvoie l'identifiant « m:<id> » utilisé dans les produits. */
export async function uploadPhoto(file, uid, opts) {
  const { data, w, h } = await compressImage(file, opts);
  const ref = await addDoc(collection(db, 'media'), { data, w, h, by: uid || null, createdAt: serverTimestamp() });
  const id = `m:${ref.id}`;
  primeMedia(id, data);
  return id;
}

export async function deletePhotos(ids) {
  await Promise.all((ids || []).filter((id) => id?.startsWith('m:')).map((id) => deleteDoc(doc(db, 'media', id.slice(2))).catch(() => {})));
}

// ---------- Produits ----------
export const getProduct = (id) => getDoc(doc(db, 'products', id)).then((s) => (s.exists() ? { id, ...s.data() } : null));

export async function saveProduct(id, data, user, isNew) {
  const b = writeBatch(db);
  const full = { ...data, updatedAt: serverTimestamp(), updatedBy: user?.name || user?.email || null };
  if (isNew) full.createdAt = serverTimestamp();
  b.set(doc(db, 'products', id), full, { merge: true });
  b.set(PUB(), { items: { [id]: summaryOf(data) }, updatedAt: serverTimestamp() }, { merge: true });
  await b.commit();
}

export async function deleteProduct(id, images) {
  const b = writeBatch(db);
  b.delete(doc(db, 'products', id));
  b.update(PUB(), new FieldPath('items', id), deleteField());
  await b.commit();
  await deletePhotos(images);
}

/** Modifie une fiche (transaction) et republie son résumé. */
async function mutateProduct(id, change) {
  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'products', id);
    const s = await tx.get(ref);
    if (!s.exists()) throw new Error('missing');
    const p = change({ ...s.data() });
    tx.set(ref, { ...p, updatedAt: serverTimestamp() });
    tx.set(PUB(), { items: { [id]: summaryOf(p) } }, { merge: true });
  });
}

/** idx = numéro de l'option, ou null pour un produit sans option. qty null = stock non suivi */
export const setStock = (id, idx, qty) => mutateProduct(id, (p) => {
  const value = qty === null || qty === '' ? null : Math.max(0, Math.round(Number(qty) || 0));
  if (idx === null || idx === undefined) return { ...p, stock: value };
  const variants = [...(p.variants || [])];
  if (variants[idx]) variants[idx] = { ...variants[idx], stock: value };
  return { ...p, variants };
});

export const setActive = (id, active) => mutateProduct(id, (p) => ({ ...p, active }));

// ---------- Commandes ----------
export const STATUSES = [
  { id: 'nouvelle', label: 'Nouvelle', hint: 'À appeler pour confirmer' },
  { id: 'confirmée', label: 'Confirmée', hint: 'Cliente jointe, à préparer' },
  { id: 'expédiée', label: 'Expédiée', hint: 'Chez le livreur' },
  { id: 'livrée', label: 'Livrée', hint: 'Payée à la livraison' },
  { id: 'retournée', label: 'Retournée', hint: 'Refusée ou revenue' },
  { id: 'annulée', label: 'Annulée', hint: 'Annulée avant envoi' },
];
export const statusLabel = (id) => STATUSES.find((s) => s.id === id)?.label || id;
const HOLDS_STOCK = new Set(['confirmée', 'expédiée', 'livrée']);

/** Change le statut ; à la confirmation le stock est retiré, à l'annulation ou au retour il est remis. */
export async function setOrderStatus(orderId, status, user) {
  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'orders', orderId);
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('missing');
    const o = snap.data();
    const take = HOLDS_STOCK.has(status) && !o.stockApplied;
    const give = !HOLDS_STOCK.has(status) && o.stockApplied;
    const items = Array.isArray(o.items) ? o.items : [];
    const prods = new Map();
    if (take || give) {
      for (const id of [...new Set(items.map((i) => i.productId).filter(Boolean))]) {
        const ps = await tx.get(doc(db, 'products', id));
        if (ps.exists()) prods.set(id, { ...ps.data() });
      }
      const sign = take ? -1 : 1;
      const touched = new Set();
      for (const it of items) {
        const p = prods.get(it.productId);
        if (!p) continue;
        const q = Number(it.qty) || 0;
        if (it.optionIndex !== null && it.optionIndex !== undefined && p.variants?.[it.optionIndex]) {
          const v = p.variants[it.optionIndex];
          if (v.stock === null || v.stock === undefined) continue;
          p.variants = p.variants.map((x, k) => (k === it.optionIndex ? { ...x, stock: Math.max(0, (Number(x.stock) || 0) + sign * q) } : x));
        } else {
          if (p.stock === null || p.stock === undefined) continue;
          p.stock = Math.max(0, (Number(p.stock) || 0) + sign * q);
        }
        touched.add(it.productId);
      }
      for (const id of touched) {
        const p = prods.get(id);
        tx.update(doc(db, 'products', id), { stock: p.stock ?? null, variants: p.variants || [], updatedAt: serverTimestamp() });
        tx.set(PUB(), { items: { [id]: summaryOf(p) } }, { merge: true });
      }
    }
    tx.update(ref, {
      status,
      stockApplied: take ? true : give ? false : Boolean(o.stockApplied),
      updatedAt: serverTimestamp(),
      history: arrayUnion({ status, at: new Date().toISOString(), by: user?.name || user?.email || 'admin' }),
    });
  });
}

/** Note sur chaque commande qu’elle est partie dans un fichier d’importation Yalidine. */
/** Note sur chaque commande son envoi à Yalidine (suivi yal-… si créé par l’API, sinon fichier d’import). */
export async function markYalidine(list, user) {
  const batch = writeBatch(db);
  const by = user?.name || user?.email || 'admin';
  for (const { id, deskId, open, tracking, label } of list) {
    batch.update(doc(db, 'orders', id), { yalidine: { at: serverTimestamp(), by, deskId: deskId || null, open, tracking: tracking || null, label: label || null }, updatedAt: serverTimestamp() });
  }
  await batch.commit();
}
/** Le colis a été supprimé chez Yalidine : la commande n’y est plus. */
export const clearYalidine = (orderId) => updateDoc(doc(db, 'orders', orderId), { yalidine: deleteField(), updatedAt: serverTimestamp() });
/** Paniers abandonnés (déposés par le site) */
export const setCartState = (id, state, user) => updateDoc(doc(db, 'carts', id), { state, by: user?.name || user?.email || 'admin' });
export const deleteCart = (id) => deleteDoc(doc(db, 'carts', id));
export const setOrderNote = (orderId, adminNote) => updateDoc(doc(db, 'orders', orderId), { adminNote, updatedAt: serverTimestamp() });
export const deleteOrder = (orderId) => deleteDoc(doc(db, 'orders', orderId));

// ---------- Réglages : catégories, marques, livraison ----------
export const saveCategories = (tree) => setDoc(doc(db, 'settings', 'categories'), { tree, updatedAt: serverTimestamp() });
export const saveBrands = (list) => setDoc(doc(db, 'settings', 'brands'), { list, updatedAt: serverTimestamp() });
export const saveShipping = (rates) => setDoc(doc(db, 'settings', 'shipping'), { rates, updatedAt: serverTimestamp() });

/** Liste à plat des catégories, avec leur chemin (« Soins visage › Sérums ») */
export function flattenTree(tree) {
  const out = [];
  const walk = (list, path, depth) => (list || []).forEach((c) => {
    const p = [...path, c.label];
    out.push({ slug: c.slug, label: c.label, ar: c.ar || '', path: p.join(' › '), depth, hasChildren: Boolean(c.children?.length) });
    walk(c.children, p, depth + 1);
  });
  walk(tree, [], 0);
  return out;
}

// ---------- Données de départ (premier lancement) ----------
const ARABIC = /[؀-ۿ]/;

export async function defaultSettings() {
  const [{ default: tree }, { default: logos }, { default: AR }, { ZONES, W }, { default: CATALOG }] = await Promise.all([
    import('../categories.json'), import('../brands.json'), import('../ar.js'), import('../base-data.js'), import('../catalog.json'),
  ]);
  const withAr = (list) => list.map((c) => ({ slug: c.slug, label: c.label, ar: AR[c.label] || '', ...(c.children ? { children: withAr(c.children) } : {}) }));
  const brands = new Map();
  logos.forEach((b) => brands.set(brandSlug(b.name), { name: b.name, slug: brandSlug(b.name), logo: `brands/${b.file}`, marquee: true }));
  const cut = logos.findIndex((b) => b.name === 'ADVANCED CLS');
  logos.slice(cut).forEach((b) => { const x = brands.get(brandSlug(b.name)); if (x) x.marquee = false; });
  CATALOG.forEach((p) => { const k = brandSlug(p.b); if (k && !brands.has(k)) brands.set(k, { name: p.b, slug: k, logo: '', marquee: false }); });
  const rates = {};
  W.forEach(([code, , zone]) => { const z = ZONES[zone]; rates[code] = { domicile: z.domicile, bureau: z.bureau, delay: z.delay }; });
  return { tree: withAr(tree), brands: [...brands.values()], rates };
}

export async function seedSettings() {
  const { tree, brands, rates } = await defaultSettings();
  const b = writeBatch(db);
  b.set(doc(db, 'settings', 'categories'), { tree, updatedAt: serverTimestamp() });
  b.set(doc(db, 'settings', 'brands'), { list: brands, updatedAt: serverTimestamp() });
  b.set(doc(db, 'settings', 'shipping'), { rates, updatedAt: serverTimestamp() });
  await b.commit();
}

const formatFrom = (vol) => {
  const m = /^\s*([\d.,]+)\s*(ml|g)\s*$/i.exec(vol || '');
  if (m) return { type: m[2].toLowerCase(), value: m[1].replace(',', '.') };
  return vol ? { type: 'text', text: vol } : { type: 'none' };
};

/** Copie le catalogue actuel du site (1 000+ produits, photos, descriptions FR/AR) dans Firebase. */
export async function importCatalog(onProgress) {
  const [{ default: CATALOG }, { MINE }, { default: AR }] = await Promise.all([import('../catalog.json'), import('../base-data.js'), import('../ar.js')]);
  const list = [
    ...MINE.map((p, i) => ({
      id: p.slug, name: p.name, brand: p.brand, categories: p.categories, price: p.price, oldPrice: null,
      format: formatFrom(p.volume), variants: [], stock: null, images: [p.image, p.imageTall].filter(Boolean),
      descFr: p.description || '', descAr: AR[p.description] || '', file: null, rank: i,
    })),
    ...CATALOG.map((x, i) => ({
      id: x.s, name: x.n, brand: x.b || '', categories: x.c || [], price: x.p, oldPrice: null,
      format: x.v ? { type: 'none' } : formatFrom(x.vol), variants: (x.v || []).map(([label, price]) => ({ label, price, stock: null })),
      stock: null, images: Array.from({ length: x.k || 1 }, (_, k) => `p/${x.f}-${k}.webp`), file: x.f, rank: MINE.length + i,
    })),
  ];
  const total = list.length;
  let done = 0;
  // descriptions : fichiers du site, paragraphes séparés en français / arabe
  const queue = list.filter((p) => p.file);
  const worker = async () => {
    while (queue.length) {
      const p = queue.shift();
      try {
        const r = await fetch(`${BASE}catalog/${p.file}.json`);
        const j = r.ok ? await r.json() : { d: [] };
        const d = (j.d || []).map((x) => String(x).trim()).filter(Boolean);
        p.descFr = d.filter((x) => !ARABIC.test(x)).join('\n\n');
        p.descAr = d.filter((x) => ARABIC.test(x)).join('\n\n');
      } catch { p.descFr = p.descFr || ''; p.descAr = p.descAr || ''; }
      done += 1;
      onProgress?.({ step: 'desc', done, total });
    }
  };
  done = list.length - queue.length;
  await Promise.all(Array.from({ length: 10 }, worker));
  // écriture par paquets
  const items = {};
  let written = 0;
  for (let i = 0; i < list.length; i += 150) {
    const b = writeBatch(db);
    for (const p of list.slice(i, i + 150)) {
      const { id, ...data } = p;
      const full = { ...data, brandSlug: brandSlug(p.brand), active: true, isNew: false, descFr: p.descFr || '', descAr: p.descAr || '' };
      b.set(doc(db, 'products', id), { ...full, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      items[id] = summaryOf(full);
    }
    let tries = 0;
    for (;;) {
      try { await b.commit(); break; } catch (e) { tries += 1; if (tries > 3) throw e; await new Promise((r) => setTimeout(r, 1500 * tries)); }
    }
    written = Math.min(list.length, i + 150);
    onProgress?.({ step: 'write', done: written, total });
  }
  await setDoc(PUB(), { items, updatedAt: serverTimestamp() });
  return total;
}
