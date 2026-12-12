/* Données de la boutique : produits, livraison, contact.
   Tout ce qui est propre à la boutique se modifie ici. */

import { useSyncExternalStore } from 'react';
import { addArabic, isAr, ltr } from './i18n.js';

export const BASE = import.meta.env.BASE_URL;
export const img = (name) => `${BASE}img/${name}`;

/* Coordonnées de la boutique */
export const SHOP = {
  name: 'Rzm Beauty',
  fullName: 'Rzm Beauty Makeup',
  phone: '0556 63 27 95',
  phoneIntl: '213556632795',
  email: 'contact@rzmbeauty.dz',
  instagram: 'rzm_shopping',
  instagramUrl: 'https://www.instagram.com/rzm_shopping',
  facebookUrl: 'https://www.facebook.com/share/1AHB1txVt5/',
  city: 'Alger, Algérie',
  hours: 'Samedi au jeudi, 9 h à 19 h'
};

export const waLink = (text = '') => `https://wa.me/${SHOP.phoneIntl}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

/* Préoccupations (filtres de la boutique) */
export const CONCERNS = {
  rougeurs: { label: 'Rougeurs', tint: 'mint' },
  imperfections: { label: 'Imperfections', tint: 'mint' },
  fermete: { label: 'Rides et fermeté', tint: 'lilac' },
  eclat: { label: 'Éclat', tint: 'lilac' },
  apaisement: { label: 'Peau sensibilisée', tint: 'peach' },
  hydratation: { label: 'Hydratation', tint: 'peach' }
};

import { MINE, ZONES, W, W_AR } from './base-data.js';

/* ---------- Catalogue complet (src/catalog.json, généré par l import) ---------- */
import CATALOG from './catalog.json';
const IMPORTED = CATALOG.map((x) => ({
  slug: x.s, file: x.f, brand: x.b, name: x.n, price: x.p, volume: x.vol, categories: x.c, variants: x.v || null, concerns: [], imported: true,
  image: `p/${x.f}-0.webp`, images: Array.from({ length: x.k }, (_, i) => `p/${x.f}-${i}.webp`)
}));
export const PRODUCTS = [...MINE, ...IMPORTED];
export const STATIC_PRODUCTS = PRODUCTS.slice();
let BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));
/* Stock restant : null = stock non suivi (toujours disponible), 0 = épuisé */
const leftOf = (p, v) => (v === undefined ? (p.stock ?? null) : (p.vstock?.[v] ?? null));
// « slug~2 » désigne la 3e option (teinte, taille…) d un produit
export const findProduct = (id) => {
  if (!id) return undefined;
  const [slug, v] = String(id).split('~');
  const p = BY_SLUG.get(slug);
  if (!p) return undefined;
  if (v === undefined) return p.variants ? { ...p, left: null } : { ...p, left: leftOf(p) };
  const opt = p.variants?.[+v];
  return opt ? { ...p, slug: id, page: slug, name: `${p.name} · ${opt[0]}`, price: opt[1], option: opt[0], left: leftOf(p, +v) } : undefined;
};
export const isOut = (p) => p?.left === 0;
/* Produit entièrement épuisé (toutes ses options à 0) */
export const allOut = (p) => (p?.variants ? (p.vstock || []).length === p.variants.length && p.vstock.every((x) => x === 0) : p?.stock === 0);

/* Routine complète : sérum, essence, crème */
export const ROUTINE = ['anua-azelaic-acid-10-hyaluron-serum-rougeurs', 'numbuzin-no9-nad-bio-lifting-sil-essence', 'dr-althea-345-relief-cream'];

const dzd = new Intl.NumberFormat('fr-DZ', { maximumFractionDigits: 0 });
export const fmt = (n) => ltr(`${dzd.format(n).replace(/ | /g, ' ')} DA`);

/* ===== Livraison par wilaya (tarifs indicatifs, à ajuster) =====
   bureau : retrait au bureau du transporteur ; domicile : livraison à l'adresse.
   null = mode indisponible dans cette wilaya. */
export const WILAYAS = W.map(([code, name, zone]) => ({ code, name, ar: W_AR[code - 1], ...ZONES[zone] }));
/* Nom de la wilaya dans la langue choisie */
export const wName = (w) => (w ? (isAr() ? w.ar : w.name) : '');
export const wilayaByCode = (code) => WILAYAS.find((w) => w.code === Number(code));
export const pad = (n) => String(n).padStart(2, '0');

export const DELIVERY_MODES = {
  domicile: { label: 'À domicile', hint: 'Le livreur vous appelle avant de passer' },
  bureau: { label: 'Au bureau de livraison', hint: 'Retrait au bureau le plus proche, moins cher' }
};

/* Bandes défilantes : vrais logos (public/img/brands, liste dans brands.json) */
import BRANDS from './brands.json';
const cut = BRANDS.findIndex((b) => b.name === 'ADVANCED CLS');
export let BRANDS_KBEAUTY = BRANDS.slice(0, cut);
export const BRANDS_PHARMA = BRANDS.slice(cut);
/* ---------- Marques : chaque marque a sa page (/boutique?marque=slug) ---------- */
export const brandSlug = (name) => String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const BRAND_ALIAS = { advancedcls: 'advancedclinicals' };

export const FAQ = [
  ['Vos produits sont-ils originaux ?', 'Oui. Chaque soin est importé de Corée et vendu dans son emballage d’origine, scellé. Nous ne vendons ni copie ni produit reconditionné.'],
  ['Comment se passe le paiement ?', 'Vous payez en espèces à la réception de votre colis, au livreur ou au bureau de livraison. Aucune carte bancaire n’est demandée.'],
  ['En combien de temps vais-je recevoir ma commande ?', 'Comptez 24 à 48 h pour Alger et 2 à 5 jours pour les autres wilayas. Les 69 wilayas sont desservies.'],
  ['Quel soin choisir pour ma peau ?', 'Écrivez-nous sur WhatsApp ou Instagram avec une photo et vos préoccupations : nous vous conseillons gratuitement avant toute commande.'],
  ['Et si mon colis arrive abîmé ?', 'Vérifiez votre colis devant le livreur. Si un produit est endommagé, contactez-nous le jour même sur WhatsApp avec une photo : nous trouvons une solution ensemble.']
];

/* ---------- Catégories (menu + boutique), même arbre que le catalogue de référence ----------
   Dans « categories » d'un produit, mettez seulement les catégories les plus précises
   (ex. ['sv-serum', 'peau-acneique']) : les catégories parentes en profitent automatiquement. */
import CATEGORY_TREE from './categories.json';
export let CATEGORIES = CATEGORY_TREE;
let flat = [];
const walk = (list, parents) => list.forEach((c) => { flat.push({ ...c, parents }); if (c.children) walk(c.children, [...parents, c]); });
walk(CATEGORIES, []);
function rebuildCategories(tree) { CATEGORIES = tree; flat = []; walk(CATEGORIES, []); }
export const findCategory = (slug) => flat.find((c) => c.slug === slug);
const below = (c) => [c.slug, ...(c.children || []).flatMap(below)];
export const inCategory = (p, slug) => { const c = findCategory(slug); if (!c) return false; const set = below(c); return p.categories.some((x) => set.includes(x)); };

/* Liste des marques en boutique (nom, slug, nombre de produits), de A à Z */
let brandMap = new Map();
export let BRAND_LIST = [];
/* Logos des marques ajoutés depuis le panel (slug -> { logo, hd }) */
export let BRAND_LOGOS = {};
function rebuildBrands() {
  brandMap = new Map();
  PRODUCTS.forEach((p) => {
    const k = brandSlug(p.brand);
    if (!k) return;
    const b = brandMap.get(k) || { name: p.brand, slug: k, count: 0 };
    b.count += 1;
    brandMap.set(k, b);
  });
  BRAND_LIST = [...brandMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
}
rebuildBrands();
export const findBrand = (slug) => brandMap.get(slug);
/* Page marque d'un logo de la bande défilante (null si la marque n'a pas de produit) */
export const logoBrand = (logoName) => { const k = brandSlug(logoName); const s = BRAND_ALIAS[k] || k; return brandMap.has(s) ? s : null; };

/* =====================================================================
   Catalogue en ligne (panel /admin → Firebase).
   Le site démarre avec le catalogue intégré ci-dessus, puis applique la dernière version
   enregistrée dans le panel (gardée aussi sur l'appareil pour la visite suivante).
   ===================================================================== */
const MINE_BY_SLUG = new Map(MINE.map((p) => [p.slug, p]));
const CLOUD_KEY = 'rzm_cloud_v1';
let version = 0;
const subs = new Set();

function toProduct(id, x) {
  const mine = MINE_BY_SLUG.get(id);
  const images = Array.isArray(x.i) && x.i.length ? x.i : mine ? [mine.image] : [];
  const variants = Array.isArray(x.v) && x.v.length ? x.v : null;
  return {
    ...(mine || {}),
    slug: id, brand: x.b || '', name: x.n || '', price: Number(x.p) || 0, oldPrice: x.o || null, volume: x.vol || '',
    categories: Array.isArray(x.c) ? x.c : [], variants: variants ? variants.map((o) => [o[0], Number(o[1]) || 0]) : null,
    vstock: variants ? variants.map((o) => (o[2] === null || o[2] === undefined ? null : Number(o[2]))) : null,
    stock: x.st === null || x.st === undefined ? null : Number(x.st),
    images, image: images[0] || '', file: x.f || null, imported: !mine, cloud: true,
    concerns: mine?.concerns || [], isNew: Boolean(x.nw), best: Boolean(x.bs), rank: Number(x.r) || 0, pack: Array.isArray(x.pk) ? x.pk : null
  };
}

function applyCloud(d) {
  if (!d) return;
  if (d.items && typeof d.items === 'object') {
    const list = [];
    for (const [id, raw] of Object.entries(d.items)) {
      try {
        const x = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (x && x.a !== 0) list.push(toProduct(id, x)); // a: 0 = masqué depuis le panel
      } catch { /* fiche illisible : ignorée */ }
    }
    if (list.length) {
      list.sort((a, b) => a.rank - b.rank);
      PRODUCTS.splice(0, PRODUCTS.length, ...list);
      BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));
      rebuildBrands();
    }
  }
  if (Array.isArray(d.tree) && d.tree.length) {
    const reg = (l) => l.forEach((c) => { if (c.ar) addArabic(c.label, c.ar); if (c.children) reg(c.children); });
    reg(d.tree);
    rebuildCategories(d.tree);
  }
  if (Array.isArray(d.brands) && d.brands.length) {
    BRANDS_KBEAUTY = d.brands.filter((b) => b.marquee && b.logo).map((b) => ({ name: b.name, file: b.logo, slug: b.slug }));
    BRAND_LOGOS = Object.fromEntries(d.brands.filter((b) => b.hd || b.logo).map((b) => [b.slug, b]));
  }
  if (d.rates && typeof d.rates === 'object') {
    WILAYAS.forEach((w) => {
      const r = d.rates[w.code];
      if (!r) return;
      const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
      w.domicile = num(r.domicile);
      w.bureau = num(r.bureau);
      if (r.delay) w.delay = r.delay;
    });
  }
  version += 1;
  subs.forEach((fn) => fn());
}

try { applyCloud(JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null')); } catch { /* cache illisible */ }

let started = false;
let ready = false;
/** Vrai quand le catalogue en ligne a répondu (ou a échoué) : avant, un produit inconnu est peut-être tout neuf */
export const cloudReady = () => ready;
export function startCloud() {
  if (started) return;
  started = true;
  import('./cloud.js').then((m) => m.fetchAll()).then((fresh) => {
    let old = {};
    try { old = JSON.parse(localStorage.getItem(CLOUD_KEY) || '{}') || {}; } catch { old = {}; }
    const keep = (k) => (fresh[k] === undefined ? old[k] : fresh[k]);
    const d = { items: keep('items'), tree: keep('tree'), brands: keep('brands'), rates: keep('rates') };
    try { localStorage.setItem(CLOUD_KEY, JSON.stringify(d)); } catch { /* stockage plein */ }
    ready = true;
    applyCloud(d);
  }).catch(() => { ready = true; version += 1; subs.forEach((fn) => fn()); });
}

/** Redessine le composant quand le catalogue en ligne change ; renvoie un numéro de version. */
export const useCatalog = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => version);
export const catalogVersion = () => version;
