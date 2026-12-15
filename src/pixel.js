/* Meta Pixel (1289198366962384) : le code de base est dans index.html (PageView du premier chargement).
   Ici : PageView à chaque changement de page de l'appli, et les événements de vente. */
const fbq = (...a) => { try { if (typeof window.fbq === 'function') window.fbq(...a); } catch { /* pixel bloqué */ } };

let last = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '';
/** Nouvelle page affichée (navigation interne, retour arrière) : un PageView, jamais deux pour la même adresse. */
export function pageView() {
  const now = window.location.pathname + window.location.search;
  if (now === last) return;
  last = now;
  fbq('track', 'PageView');
}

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
