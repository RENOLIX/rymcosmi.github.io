/* Données de la boutique : produits, livraison, contact.
   Tout ce qui est propre à la boutique se modifie ici. */

import { isAr, ltr } from './i18n.js';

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

const MINE = [
  {
    slug: 'anua-azelaic-acid-10-hyaluron-serum-rougeurs',
    brand: 'Anua',
    name: 'Azelaic Acid 10 + Hyaluron Redness Soothing Serum',
    short: 'Sérum apaisant anti-rougeurs',
    type: 'Sérum',
    volume: '30 ml',
    price: 4000,
    tint: 'mint',
    image: 'anua.webp',
    imageTall: 'anua-tall.webp',
    categories: ['sv-serum', 'peau-acneique', 'sv-peau-sensible', 'besoin-anti-imperfections', 'besoin-pour-acne', 'besoin-peau-sensible'],
    concerns: ['rougeurs', 'imperfections', 'hydratation'],
    skin: 'Tous types de peau, en particulier les peaux sujettes aux rougeurs et aux imperfections.',
    hook: '10 % d’acide azélaïque, la douceur de l’acide hyaluronique.',
    description:
      'Un sérum léger qui associe 10 % d’acide azélaïque à trois formes d’acide hyaluronique. Il calme les rougeurs, affine l’aspect des pores et lisse le grain de peau, sans la dessécher. Sa texture fluide pénètre en quelques secondes et se superpose facilement au reste de la routine.',
    benefits: [
      'Atténue visiblement les rougeurs et les zones irritées',
      'Aide à réduire les imperfections et les marques qu’elles laissent',
      'Resserre l’aspect des pores et lisse le grain de peau',
      'Hydrate en profondeur grâce à trois acides hyaluroniques',
      'Texture légère et non grasse, idéale sous la crème'
    ],
    ingredients: [
      ['Acide azélaïque 10 %', 'Unifie le teint, apaise les rougeurs et cible les imperfections.'],
      ['Acide hyaluronique', 'Trois poids moléculaires pour hydrater en surface et en profondeur.'],
      ['Niacinamide', 'Renforce la barrière cutanée et resserre l’aspect des pores.'],
      ['Centella asiatica', 'Calme les sensations d’inconfort et soutient la réparation.']
    ],
    usage: [
      'Après le nettoyage et la lotion, déposez une à deux gouttes sur le visage.',
      'Tapotez doucement jusqu’à absorption complète.',
      'Commencez une à deux fois par semaine, puis matin et soir selon la tolérance.',
      'Terminez par une crème hydratante, et une protection solaire le matin.'
    ]
  },
  {
    slug: 'numbuzin-no9-nad-bio-lifting-sil-essence',
    brand: 'numbuzin',
    name: 'No.9 NAD+ BIO Lifting-sil Essence',
    short: 'Essence liftante anti-âge',
    type: 'Essence',
    volume: '50 ml',
    price: 4500,
    tint: 'lilac',
    image: 'numbuzin.webp',
    imageTall: 'numbuzin-tall.webp',
    categories: ['sv-lotion', 'sv-peau-mature', 'sv-tout-type-peau', 'besoin-anti-rides', 'besoin-glow'],
    concerns: ['fermete', 'eclat', 'hydratation'],
    skin: 'Tous types de peau.',
    hook: 'NAD+, peptides et niacinamide pour une peau qui se tient.',
    description:
      'L’essence anti-âge numéro 9 de numbuzin. Sa texture soyeuse et filante enveloppe la peau d’un voile élastique, chargé de NAD+, d’un complexe de peptides, de niacinamide et d’adénosine. La peau paraît plus ferme, plus lisse et plus lumineuse jour après jour. Cosmétique fonctionnel anti-rides validé en Corée.',
    benefits: [
      'Raffermit et redessine visiblement l’ovale du visage',
      'Atténue l’apparence des rides et ridules',
      'Ravive l’éclat d’un teint terne',
      'Hydrate et rend la peau plus souple',
      'Texture filante unique, absorbée sans film collant'
    ],
    ingredients: [
      ['NAD+', 'Coenzyme au cœur de l’énergie des cellules, associé au soin anti-âge.'],
      ['Complexe de peptides', 'Soutient la fermeté et l’élasticité de la peau.'],
      ['Niacinamide et adénosine', 'Deux actifs reconnus contre les rides et le teint terne.'],
      ['Glutathion et resvératrol', 'Antioxydants qui protègent l’éclat.']
    ],
    usage: [
      'Après la lotion, prélevez deux à trois gouttes d’essence.',
      'Étalez dans le sens de la peau, du centre du visage vers l’extérieur.',
      'Tapotez pour faire pénétrer. Matin et soir.',
      'Scellez avec une crème pour prolonger l’effet.'
    ]
  },
  {
    slug: 'dr-althea-345-relief-cream',
    brand: 'Dr.Althea',
    name: '345 Relief Cream',
    short: 'Gel-crème réparateur apaisant',
    type: 'Crème',
    volume: '50 ml',
    price: 4500,
    tint: 'peach',
    image: 'dr-althea.webp',
    imageTall: 'dr-althea-tall.webp',
    categories: ['sv-creme-jour', 'sv-creme-nuit', 'sv-peau-sensible', 'sv-peau-deshydratee', 'besoin-hydratant', 'besoin-peau-sensible'],
    concerns: ['apaisement', 'imperfections', 'hydratation'],
    skin: 'Tous types de peau, y compris les peaux sensibles et à imperfections.',
    hook: '3 actifs anti-imperfections, 4 nourrissants, 5 apaisants.',
    description:
      'Le gel-crème culte de Dr.Althea, pensé pour les peaux marquées et sensibilisées. Sa formule 3-4-5 réunit trois actifs anti-imperfections, quatre actifs nourrissants et cinq actifs apaisants. Il hydrate intensément, calme et renforce la barrière cutanée, avec une texture légère qui ne graisse pas. Testé non comédogène, sans parfum ni colorant artificiel.',
    benefits: [
      'Hydrate intensément dès l’application',
      'Apaise les rougeurs et les sensations d’inconfort',
      'Aide à réparer la peau après les imperfections',
      'Renforce la barrière cutanée grâce aux céramides',
      'Non comédogène, sans parfum ni colorant artificiel'
    ],
    ingredients: [
      ['Resvératrol, acide tannique, niacinamide', 'Le trio anti-imperfections qui affine le grain de peau.'],
      ['Céramide NP et bêta-glucane', 'Nourrissent et renforcent la barrière cutanée.'],
      ['Acide hyaluronique et PDRN de riz', 'Hydratent et soutiennent la régénération.'],
      ['Centella, thé vert, arbre à thé', 'Cinq extraits apaisants pour les peaux réactives.']
    ],
    usage: [
      'Matin et soir, en dernière étape de la routine de soin.',
      'Étalez une noisette sur le visage et le cou.',
      'Pressez doucement avec les paumes pour faire pénétrer.',
      'Le matin, terminez par une protection solaire.'
    ]
  }
];

/* ---------- Catalogue complet (src/catalog.json, généré par l import) ---------- */
import CATALOG from './catalog.json';
const IMPORTED = CATALOG.map((x) => ({
  slug: x.s, file: x.f, brand: x.b, name: x.n, price: x.p, volume: x.vol, categories: x.c, variants: x.v || null, concerns: [], imported: true,
  image: `p/${x.f}-0.webp`, images: Array.from({ length: x.k }, (_, i) => `p/${x.f}-${i}.webp`)
}));
export const PRODUCTS = [...MINE, ...IMPORTED];
const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));
// « slug~2 » désigne la 3e option (teinte, taille…) d un produit
export const findProduct = (id) => {
  if (!id) return undefined;
  const [slug, v] = String(id).split('~');
  const p = BY_SLUG.get(slug);
  if (!p || v === undefined) return p;
  const opt = p.variants?.[+v];
  return opt ? { ...p, slug: id, page: slug, name: `${p.name} · ${opt[0]}`, price: opt[1], option: opt[0] } : undefined;
};

/* Routine complète : sérum, essence, crème */
export const ROUTINE = ['anua-azelaic-acid-10-hyaluron-serum-rougeurs', 'numbuzin-no9-nad-bio-lifting-sil-essence', 'dr-althea-345-relief-cream'];

const dzd = new Intl.NumberFormat('fr-DZ', { maximumFractionDigits: 0 });
export const fmt = (n) => ltr(`${dzd.format(n).replace(/ | /g, ' ')} DA`);

/* ===== Livraison par wilaya (tarifs indicatifs, à ajuster) =====
   bureau : retrait au bureau du transporteur ; domicile : livraison à l'adresse.
   null = mode indisponible dans cette wilaya. */
const ZONES = {
  alger: { bureau: 300, domicile: 450, delay: '24 à 48 h' },
  centre: { bureau: 450, domicile: 650, delay: '1 à 3 jours' },
  nord: { bureau: 500, domicile: 750, delay: '2 à 4 jours' },
  sud: { bureau: 600, domicile: 950, delay: '3 à 5 jours' },
  grandSud: { bureau: 900, domicile: 1400, delay: '4 à 7 jours' },
  extreme: { bureau: null, domicile: 1600, delay: '5 à 8 jours' }
};

const W = [
  [1, 'Adrar', 'grandSud'], [2, 'Chlef', 'nord'], [3, 'Laghouat', 'sud'], [4, 'Oum El Bouaghi', 'nord'],
  [5, 'Batna', 'nord'], [6, 'Béjaïa', 'nord'], [7, 'Biskra', 'sud'], [8, 'Béchar', 'grandSud'],
  [9, 'Blida', 'centre'], [10, 'Bouira', 'centre'], [11, 'Tamanrasset', 'grandSud'], [12, 'Tébessa', 'nord'],
  [13, 'Tlemcen', 'nord'], [14, 'Tiaret', 'nord'], [15, 'Tizi Ouzou', 'centre'], [16, 'Alger', 'alger'],
  [17, 'Djelfa', 'sud'], [18, 'Jijel', 'nord'], [19, 'Sétif', 'nord'], [20, 'Saïda', 'nord'],
  [21, 'Skikda', 'nord'], [22, 'Sidi Bel Abbès', 'nord'], [23, 'Annaba', 'nord'], [24, 'Guelma', 'nord'],
  [25, 'Constantine', 'nord'], [26, 'Médéa', 'centre'], [27, 'Mostaganem', 'nord'], [28, "M'Sila", 'nord'],
  [29, 'Mascara', 'nord'], [30, 'Ouargla', 'sud'], [31, 'Oran', 'nord'], [32, 'El Bayadh', 'sud'],
  [33, 'Illizi', 'grandSud'], [34, 'Bordj Bou Arreridj', 'nord'], [35, 'Boumerdès', 'centre'], [36, 'El Tarf', 'nord'],
  [37, 'Tindouf', 'grandSud'], [38, 'Tissemsilt', 'nord'], [39, 'El Oued', 'sud'], [40, 'Khenchela', 'nord'],
  [41, 'Souk Ahras', 'nord'], [42, 'Tipaza', 'centre'], [43, 'Mila', 'nord'], [44, 'Aïn Defla', 'centre'],
  [45, 'Naâma', 'sud'], [46, 'Aïn Témouchent', 'nord'], [47, 'Ghardaïa', 'sud'], [48, 'Relizane', 'nord'],
  [49, 'Timimoun', 'grandSud'], [50, 'Bordj Badji Mokhtar', 'extreme'], [51, 'Ouled Djellal', 'sud'], [52, 'Béni Abbès', 'grandSud'],
  [53, 'In Salah', 'grandSud'], [54, 'In Guezzam', 'extreme'], [55, 'Touggourt', 'sud'], [56, 'Djanet', 'grandSud'],
  [57, "El M'Ghair", 'sud'], [58, 'El Menia', 'sud'],
  /* nouvelles wilayas (novembre 2025) */
  [59, 'Aflou', 'sud'], [60, 'El Abiodh Sidi Cheikh', 'sud'], [61, 'El Aricha', 'nord'], [62, 'El Kantara', 'sud'],
  [63, 'Barika', 'nord'], [64, 'Bou Saâda', 'nord'], [65, 'Bir El Ater', 'nord'], [66, 'Ksar El Boukhari', 'centre'],
  [67, 'Ksar Chellala', 'nord'], [68, 'Aïn Oussara', 'sud'], [69, 'Messaad', 'sud']
];

const W_AR = ["أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة","تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة","سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة","وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تندوف","تيسمسيلت","الوادي","خنشلة","سوق أهراس","تيبازة","ميلة","عين الدفلى","النعامة","عين تموشنت","غرداية","غليزان","تيميمون","برج باجي مختار","أولاد جلال","بني عباس","عين صالح","عين قزام","تقرت","جانت","المغير","المنيعة","أفلو","الأبيض سيدي الشيخ","العريشة","القنطرة","بريكة","بوسعادة","بير العاتر","قصر البخاري","قصر الشلالة","عين وسارة","مسعد"];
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
export const BRANDS_KBEAUTY = BRANDS.slice(0, cut);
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
export const CATEGORIES = CATEGORY_TREE;
const flat = [];
const walk = (list, parents) => list.forEach((c) => { flat.push({ ...c, parents }); if (c.children) walk(c.children, [...parents, c]); });
walk(CATEGORIES, []);
export const findCategory = (slug) => flat.find((c) => c.slug === slug);
const below = (c) => [c.slug, ...(c.children || []).flatMap(below)];
export const inCategory = (p, slug) => { const c = findCategory(slug); if (!c) return false; const set = below(c); return p.categories.some((x) => set.includes(x)); };

/* Liste des marques en boutique (nom, slug, nombre de produits), de A à Z */
const brandMap = new Map();
PRODUCTS.forEach((p) => {
  const k = brandSlug(p.brand);
  if (!k) return;
  const b = brandMap.get(k) || { name: p.brand, slug: k, count: 0 };
  b.count += 1;
  brandMap.set(k, b);
});
export const BRAND_LIST = [...brandMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
export const findBrand = (slug) => brandMap.get(slug);
/* Page marque d'un logo de la bande défilante (null si la marque n'a pas de produit) */
export const logoBrand = (logoName) => { const k = brandSlug(logoName); const s = BRAND_ALIAS[k] || k; return brandMap.has(s) ? s : null; };
