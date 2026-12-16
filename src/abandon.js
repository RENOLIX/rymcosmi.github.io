/* Paniers abandonnés : dès que la cliente a saisi un numéro valide dans le formulaire de commande,
   son panier est déposé (sans attendre) sur le relais Rzm (Google Apps Script). S'il commande,
   le panier est marqué « converti ». L'équipe les voit dans le panel : Paniers abandonnés. */
const RELAY = 'https://script.google.com/macros/s/AKfycbwdR3QbGmwjkr4I0iAqXFDMLyxOI-E2Rwt1DEL2AUiuloYQwdUphSo2_0HInrFxnElR/exec';
const KEY = 'rzm_checkout_id';

function cartId() {
  try {
    let id = sessionStorage.getItem(KEY);
    if (!id) { id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); sessionStorage.setItem(KEY, id); }
    return /^[a-z0-9]{8,32}$/.test(id) ? id : null;
  } catch { return null; }
}

const post = (body) => {
  try {
    // text/plain + no-cors : envoi simple, sans attendre de réponse (même si la page se ferme)
    fetch(RELAY, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).catch(() => {});
  } catch { /* hors ligne */ }
};

let last = '';
/** Dépose (ou met à jour) le panier en cours. N'envoie rien si rien n'a changé. */
export function saveCart(data) {
  const id = cartId();
  if (!id) return;
  const s = JSON.stringify(data);
  if (s === last) return;
  last = s;
  post({ action: 'cart', cart: { ...data, id } });
}

/** Commande passée : le panier n'est plus abandonné. */
export function cartDone(order) {
  const id = cartId();
  if (id && last) post({ action: 'cartDone', id, order });
  last = '';
  try { sessionStorage.removeItem(KEY); } catch { /* stockage bloqué */ }
}
