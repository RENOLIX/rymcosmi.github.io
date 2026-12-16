/* Paniers abandonnés : dès que la cliente a saisi un numéro valide dans le formulaire de commande,
   son panier est déposé dans Firebase (collection « carts », lisible seulement par l'équipe).
   S'il commande, le panier est marqué « commandé ». L'équipe les voit dans le panel : Paniers abandonnés. */
const KEY = 'rzm_checkout_id';
const NEW = 'rzm_checkout_new';

function cartId() {
  try {
    let id = sessionStorage.getItem(KEY);
    if (!id) { id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); sessionStorage.setItem(KEY, id); sessionStorage.setItem(NEW, '1'); }
    return /^[a-z0-9]{8,32}$/.test(id) ? id : null;
  } catch { return null; }
}

let last = '';
let queue = Promise.resolve();
const clip = (s, n) => String(s || '').slice(0, n);

/** Dépose (ou met à jour) le panier en cours. N'envoie rien si rien n'a changé. */
export function saveCart(d) {
  const id = cartId();
  if (!id) return;
  const data = {
    name: clip(d.name, 80), phone: d.phone, wilaya: clip(d.wilaya, 60), commune: clip(d.commune, 80),
    mode: d.mode === 'bureau' ? 'bureau' : 'domicile', address: clip(d.address, 200), note: clip(d.note, 300),
    lang: d.lang === 'ar' ? 'ar' : 'fr',
    items: d.items.slice(0, 30).map((i) => ({ name: clip(i.name, 120), brand: clip(i.brand, 60), qty: i.qty, price: i.price, slug: clip(i.slug, 160) })),
    subtotal: Math.round(d.subtotal || 0), total: Math.round(d.total || 0),
  };
  const s = JSON.stringify(data);
  if (s === last) return;
  last = s;
  // un envoi à la fois, dans l'ordre (le premier crée le panier)
  queue = queue.then(async () => {
    let isNew = false;
    try { isNew = sessionStorage.getItem(NEW) === '1'; } catch { /* stockage bloqué */ }
    const { saveCartDoc } = await import('./cloud.js');
    await saveCartDoc(id, data, isNew);
    try { sessionStorage.removeItem(NEW); } catch { /* stockage bloqué */ }
  }).catch(() => { last = ''; });
}

/** Commande passée : le panier n'est plus abandonné. */
export function cartDone(order) {
  const id = cartId();
  const had = Boolean(last);
  last = '';
  if (id && had) {
    queue = queue.then(async () => {
      const { saveCartDoc } = await import('./cloud.js');
      await saveCartDoc(id, { done: true, order: String(order).slice(0, 40) }, false);
    }).catch(() => {});
  }
  try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(NEW); } catch { /* stockage bloqué */ }
}
