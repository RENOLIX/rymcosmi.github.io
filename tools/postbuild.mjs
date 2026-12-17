// Après la compilation : chaque page reçoit son propre index.html avec ses balises de référencement
// (titre, description, adresse canonique, partage, données structurées Google), puis sitemap.xml,
// robots.txt et 404.html.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MINE } from '../src/base-data.js';

const SITE = 'https://rzmshopping.com';
const NAME = 'Rzm Beauty Makeup';
const PHONE = '+213770663505';
const TODAY = new Date().toISOString().slice(0, 10);
const html = readFileSync('dist/index.html', 'utf8');
const catalog = JSON.parse(readFileSync('src/catalog.json', 'utf8'));
const tree = JSON.parse(readFileSync('src/categories.json', 'utf8'));
const brandsFile = JSON.parse(readFileSync('src/brands.json', 'utf8'));

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);
const fmt = (n) => `${new Intl.NumberFormat('fr-FR').format(n).replace(/\u202f|\u00a0/g, ' ')} DA`;
const slugOf = (name) => String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const flat = [];
const walk = (list, path) => list.forEach((c) => { flat.push({ ...c, path: [...path, c.label] }); walk(c.children || [], [...path, c.label]); });
walk(tree, []);
const catLabel = (slug) => flat.find((c) => c.slug === slug)?.label;

const ORG = {
  '@context': 'https://schema.org', '@type': 'OnlineStore', '@id': `${SITE}/#store`, name: NAME, alternateName: 'Rzm Beauty',
  url: `${SITE}/`, logo: `${SITE}/img/logo.png`, image: `${SITE}/img/logo.png`, telephone: PHONE,
  address: { '@type': 'PostalAddress', addressLocality: 'Alger', addressCountry: 'DZ' }, areaServed: { '@type': 'Country', name: 'Algérie' },
  currenciesAccepted: 'DZD', paymentAccepted: 'Paiement à la livraison',
  sameAs: ['https://www.instagram.com/rzm_shopping', 'https://www.facebook.com/share/1AHB1txVt5/'],
};

/** Écrit une page : balises de tête + contenu lisible sans JavaScript (remplacé par l'appli au chargement). */
function page(route, { title, desc, image = `${SITE}/img/logo.png`, type = 'website', ld = [], body = '', noindex = false, canonical = true }) {
  const url = route ? `${SITE}/${route}` : `${SITE}/`;
  let out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(desc)}" />`)
    .replace(/\s*<meta property="og:title"[^>]*>/, '')
    .replace(/\s*<meta property="og:description"[^>]*>/, '')
    .replace(/\s*<meta property="og:image"[^>]*>/, '');
  const head = [
    noindex ? '<meta name="robots" content="noindex, follow" />' : '<meta name="robots" content="index, follow, max-image-preview:large" />',
    noindex || !canonical ? '' : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:site_name" content="${NAME}" />`,
    '<meta property="og:locale" content="fr_DZ" />',
    '<meta property="og:locale:alternate" content="ar_DZ" />',
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    ...ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`),
  ].filter(Boolean).join('\n    ');
  out = out.replace('</head>', `    ${head}\n  </head>`);
  if (body) out = out.replace('<div id="root"></div>', `<div id="root"><div style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">${body}</div></div>`);
  const file = route ? `dist/${route}/index.html` : 'dist/index.html';
  if (route) mkdirSync(`dist/${route}`, { recursive: true });
  writeFileSync(file, out);
}

const crumbs = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}/${path}` })),
});

// ---------- Produits (écrits à la main + catalogue) ----------
const products = [
  ...MINE.map((m) => ({ slug: m.slug, brand: m.brand, name: m.name, vol: m.volume, price: m.price, cats: m.categories || [], img: `${SITE}/img/${m.image}`, imgs: [`${SITE}/img/${m.image}`], short: m.short, file: null })),
  ...catalog.map((x) => ({ slug: x.s, brand: x.b, name: x.n, vol: x.vol, price: x.p, cats: x.c || [], img: `${SITE}/img/p/${x.f}-0.webp`, imgs: Array.from({ length: Math.min(x.k || 1, 4) }, (_, i) => `${SITE}/img/p/${x.f}-${i}.webp`), file: x.f })),
];
const seen = new Set();
for (const p of products) {
  if (seen.has(p.slug)) continue;
  seen.add(p.slug);
  const full = `${p.brand ? `${p.brand} ` : ''}${p.name}`;
  const cat = catLabel(p.cats[0]);
  let text = '';
  if (p.file && existsSync(`dist/catalog/${p.file}.json`)) {
    try { text = (JSON.parse(readFileSync(`dist/catalog/${p.file}.json`, 'utf8')).d || []).filter((l) => !/^[-•]/.test(l)).slice(1, 3).join(' '); } catch { /* fiche sans texte */ }
  }
  const title = `${cut(`${full}${p.vol ? ` ${p.vol}` : ''}`, 55)} | Rzm Beauty`;
  const desc = cut(`${full}${p.vol ? ` (${p.vol})` : ''} à ${fmt(p.price)} : ${p.short ? `${p.short.toLowerCase()}, ` : ''}produit original${cat ? ` · ${cat}` : ''}. Paiement à la livraison dans les 69 wilayas d’Algérie.`, 158);
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'Product', name: full, sku: p.slug, image: p.imgs,
      description: text || desc, ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}), ...(cat ? { category: cat } : {}),
      offers: {
        '@type': 'Offer', url: `${SITE}/produit/${p.slug}`, priceCurrency: 'DZD', price: p.price, availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition', seller: { '@id': `${SITE}/#store` },
        shippingDetails: { '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'DZ' } },
      },
    },
    crumbs([['Accueil', ''], ['Boutique', 'boutique'], ...(cat ? [[cat, `boutique?cat=${p.cats[0]}`]] : []), [full, `produit/${p.slug}`]]),
  ];
  const body = `<main style="max-width:760px;margin:0 auto;padding:24px 16px;font-family:sans-serif"><p><a href="/">${NAME}</a> › <a href="/boutique">Boutique</a></p><h1>${esc(full)}</h1><img src="${p.img}" alt="${esc(full)}" width="600" height="600" style="max-width:100%;height:auto" /><p><strong>${fmt(p.price)}</strong>${p.vol ? ` · ${esc(p.vol)}` : ''}</p><p>${esc(text || desc)}</p></main>`;
  page(`produit/${p.slug}`, { title, desc, image: p.img, type: 'product', ld, body });
}

// ---------- Pages du site ----------
const nav = `<nav><a href="/boutique">Boutique</a> · <a href="/marques">Marques</a> · <a href="/livraison">Livraison</a> · <a href="/contact">Contact</a></nav>`;
const catLinks = tree.map((c) => `<li><a href="/boutique?cat=${c.slug}">${esc(c.label)}</a></li>`).join('');
const wrap = (h1, p, extra = '') => `<main style="max-width:760px;margin:0 auto;padding:24px 16px;font-family:sans-serif">${nav}<h1>${esc(h1)}</h1><p>${esc(p)}</p>${extra}</main>`;
const HOME_DESC = 'Rzm Beauty Makeup : soins coréens, dermocosmétique, maquillage et parfums 100 % originaux en Algérie. Paiement à la livraison dans les 69 wilayas.';
page('', {
  title: `${NAME} | Cosmétiques originaux en Algérie`, desc: HOME_DESC,
  ld: [ORG, { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: NAME, inLanguage: ['fr', 'ar'], publisher: { '@id': `${SITE}/#store` } }],
  body: wrap(`${NAME} : cosmétiques originaux en Algérie`, HOME_DESC, `<ul>${catLinks}</ul>`),
});
const pages = [
  ['boutique', 'Boutique', 'Tous les produits Rzm Beauty : soins coréens, dermocosmétique, maquillage, cheveux, corps et parfums. Originaux, livrés dans les 69 wilayas.', `<ul>${catLinks}</ul>`],
  ['marques', 'Nos marques', 'Toutes les marques Rzm Beauty de A à Z : Anua, COSRX, Beauty of Joseon, La Roche-Posay, The Ordinary et bien d’autres, 100 % originales.', ''],
  ['contact', 'Contact', 'Contactez Rzm Beauty sur WhatsApp, Instagram ou par téléphone : conseil gratuit et réponse rapide, du samedi au jeudi.', ''],
  ['livraison', 'Livraison et tarifs', 'Tarifs et délais de livraison Rzm Beauty pour les 69 wilayas d’Algérie, à domicile ou au bureau. Paiement à la livraison.', ''],
  ['conditions', 'Conditions de vente', 'Conditions générales de vente de Rzm Beauty Makeup : commande, livraison, paiement à la livraison, retours.', ''],
];
for (const [route, h1, desc, extra] of pages) {
  // la boutique sert aussi les pages catégorie et marque (?cat=, ?marque=) : l’appli pose l’adresse canonique
  page(route, { title: `${h1} | ${NAME}`, desc, ld: [crumbs([['Accueil', ''], [h1, route]])], body: wrap(h1, desc, extra), canonical: route !== 'boutique' });
}
for (const [route, h1] of [['panier', 'Panier'], ['commande', 'Commande'], ['merci', 'Commande confirmée']]) {
  page(route, { title: `${h1} | ${NAME}`, desc: HOME_DESC, noindex: true });
}
writeFileSync('dist/404.html', html.replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>'));

// ---------- sitemap.xml ----------
const brandSlugs = [...new Set([...brandsFile.map((b) => slugOf(b.name)), ...catalog.map((x) => slugOf(x.b))].filter(Boolean))]
  .filter((s) => catalog.some((x) => slugOf(x.b) === s) || MINE.some((m) => slugOf(m.brand) === s));
const urls = [
  { loc: `${SITE}/`, pri: '1.0', freq: 'daily' },
  { loc: `${SITE}/boutique`, pri: '0.9', freq: 'daily' },
  { loc: `${SITE}/marques`, pri: '0.7', freq: 'weekly' },
  ...flat.map((c) => ({ loc: `${SITE}/boutique?cat=${c.slug}`, pri: c.path.length === 1 ? '0.8' : '0.6', freq: 'weekly' })),
  ...brandSlugs.map((s) => ({ loc: `${SITE}/boutique?marque=${s}`, pri: '0.6', freq: 'weekly' })),
  ...products.filter((p, i, a) => a.findIndex((q) => q.slug === p.slug) === i).map((p) => ({ loc: `${SITE}/produit/${p.slug}`, pri: '0.8', freq: 'weekly', img: p.img, title: `${p.brand} ${p.name}`.trim() })),
  { loc: `${SITE}/livraison`, pri: '0.5', freq: 'monthly' },
  { loc: `${SITE}/contact`, pri: '0.5', freq: 'monthly' },
  { loc: `${SITE}/conditions`, pri: '0.3', freq: 'yearly' },
];
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${TODAY}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.pri}</priority>${u.img ? `<image:image><image:loc>${esc(u.img)}</image:loc><image:title>${esc(u.title)}</image:title></image:image>` : ''}</url>`).join('\n')}
</urlset>
`;
writeFileSync('dist/sitemap.xml', xml);

// ---------- robots.txt ----------
writeFileSync('dist/robots.txt', `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /panier
Disallow: /commande
Disallow: /merci

Sitemap: ${SITE}/sitemap.xml
`);
writeFileSync('dist/.nojekyll', '');
console.log(`pages : ${seen.size + pages.length + 4} · sitemap : ${urls.length} adresses`);
