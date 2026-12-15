/* Meta Pixel (1289198366962384) : le code de base est dans index.html (PageView au chargement,
   puis le pixel compte lui-même chaque changement de page). Ici : les événements de vente. */
const send = (a) => { try { if (typeof window.fbq === 'function') window.fbq(...a); } catch { /* pixel bloqué */ } };
/* File d’attente : chaque événement part un peu après le changement de page, un par un,
   pour que le pixel ait le temps de l’envoyer (sinon les événements simultanés se perdent). */
const queue = [];
let timer = 0;
const flush = () => {
  timer = 0;
  const next = queue.shift();
  if (next) send(next);
  if (queue.length) timer = setTimeout(flush, 350);
};
const fbq = (...a) => {
  queue.push(a);
  if (!timer) timer = setTimeout(flush, 400);
};

/** Changement de page : le pixel Meta le détecte tout seul (history.pushState) et envoie le PageView.
    Un PageView manuel en plus serait ignoré par le pixel ; on garde la fonction pour la lisibilité. */
export function pageView() {}

const id = (slug) => String(slug || '').split('~')[0];

export const viewContent = (p) => p && fbq('track', 'ViewContent', {
  content_ids: [id(p.page || p.slug)], content_type: 'product', content_name: `${p.brand || ''} ${p.name || ''}`.trim(),
  value: Number(p.price) || 0, currency: 'DZD',
});

export const addToCart = (p, qty = 1) => p && fbq('track', 'AddToCart', {
  content_ids: [id(p.page || p.slug)], content_type: 'product', content_name: `${p.brand || ''} ${p.name || ''}`.trim(),
  value: (Number(p.price) || 0) * qty, currency: 'DZD', contents: [{ id: id(p.page || p.slug), quantity: qty }],
});

const contentsOf = (lines) => lines.map((l) => ({ id: id(l.product?.page || l.slug), quantity: l.qty }));

export const initiateCheckout = (lines, value) => lines.length && fbq('track', 'InitiateCheckout', {
  content_ids: contentsOf(lines).map((c) => c.id), contents: contentsOf(lines), content_type: 'product',
  num_items: lines.reduce((s, l) => s + l.qty, 0), value: Number(value) || 0, currency: 'DZD',
});

/** Commande passée : eventID = numéro de commande (évite les doublons). */
export const purchase = (lines, value, orderNumber) => fbq('track', 'Purchase', {
  content_ids: contentsOf(lines).map((c) => c.id), contents: contentsOf(lines), content_type: 'product',
  num_items: lines.reduce((s, l) => s + l.qty, 0), value: Number(value) || 0, currency: 'DZD',
}, { eventID: String(orderNumber) });
