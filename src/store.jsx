/* Routeur léger (liens propres sous le sous-dossier GitHub Pages) et panier persistant. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { BASE, findProduct, useCatalog } from './data.js';
import { addToCart } from './pixel.js';

/* ================= Routeur ================= */
const root = BASE.replace(/\/$/, '');
const listeners = new Set();
const currentPath = () => {
  let p = window.location.pathname;
  if (root && p.startsWith(root)) p = p.slice(root.length);
  p = p.replace(/\/index\.html$/, '/').replace(/\/+$/, '');
  return p || '/';
};

export const href = (to) => root + (to === '/' ? '/' : to);

/* Position de défilement de chaque page de l’historique : le retour arrière ramène au bon endroit,
   une fois la page redessinée (le navigateur le ferait trop tôt, sur une page encore vide). */
if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
const saveScroll = () => {
  try { window.history.replaceState({ ...(window.history.state || {}), y: window.scrollY }, ''); } catch { /* navigateur restreint */ }
};
let restoreRun = 0;
function restoreScroll(y) {
  const run = ++restoreRun;
  let tries = 0;
  const step = () => {
    if (run !== restoreRun) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.min(y, Math.max(0, max)));
    // la page s’allonge quand le catalogue et les images arrivent : on réessaie un court moment
    if (max < y && tries++ < 40) setTimeout(step, 50);
  };
  requestAnimationFrame(step);
}
// Fondu entre les pages seulement sur ordinateur : sur téléphone (Safari, Instagram…), il peut laisser l’écran blanc
const smooth = () => document.startViewTransition && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function go(to, { replace = false } = {}) {
  const url = href(to);
  if (url === window.location.pathname + window.location.search) return;
  if (!replace) saveScroll();
  const swap = () => {
    restoreRun++;
    window.history[replace ? 'replaceState' : 'pushState']({ y: 0 }, '', url);
    listeners.forEach((l) => l());
    window.scrollTo(0, 0);
  };
  if (smooth()) {
    try { document.startViewTransition(swap); } catch { swap(); }
  } else swap();
}

window.addEventListener('popstate', (e) => {
  listeners.forEach((l) => l());
  restoreScroll(Number(e.state?.y) || 0);
});
// défilement mémorisé aussi quand on quitte le site (WhatsApp, Instagram) puis qu’on revient
window.addEventListener('pagehide', saveScroll);
let scrollTimer = 0;
window.addEventListener('scroll', () => { clearTimeout(scrollTimer); scrollTimer = setTimeout(saveScroll, 250); }, { passive: true });
// page reprise depuis le cache du téléphone : on la redessine
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  listeners.forEach((l) => l());
  if (!document.getElementById('root')?.childElementCount) window.location.reload();
});

export function useRoute() {
  const full = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => currentPath() + window.location.search
  );
  const [path, search = ''] = full.split('?');
  return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(search) };
}

export function Link({ to, children, onClick, ...rest }) {
  return (
    <a
      href={href(to)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        go(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

/* ================= Panier ================= */
const CART_KEY = 'rzm_cart_v1';
const ORDERS_KEY = 'rzm_orders_v1';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [items, setItems] = useState(() => read(CART_KEY, []).filter((i) => i && i.slug));
  const cv = useCatalog();
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => { localStorage.setItem(CART_KEY, JSON.stringify(items)); }, [items]);
  // Panier synchronisé entre onglets
  useEffect(() => {
    const on = (e) => e.key === CART_KEY && setItems(read(CART_KEY, []));
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);

  const add = useCallback((slug, qty = 1, { open = true } = {}) => {
    addToCart(findProduct(slug), qty);
    setItems((list) => {
      const found = list.find((i) => i.slug === slug);
      if (found) return list.map((i) => (i.slug === slug ? { ...i, qty: Math.min(10, i.qty + qty) } : i));
      return [...list, { slug, qty: Math.min(10, qty) }];
    });
    if (open) setDrawer(true);
  }, []);
  const setQty = useCallback((slug, qty) => {
    setItems((list) => (qty <= 0 ? list.filter((i) => i.slug !== slug) : list.map((i) => (i.slug === slug ? { ...i, qty: Math.min(10, qty) } : i))));
  }, []);
  const remove = useCallback((slug) => setItems((list) => list.filter((i) => i.slug !== slug)), []);
  const clear = useCallback(() => setItems([]), []);

  const lines = useMemo(() => items.map((i) => ({ ...i, product: findProduct(i.slug) })).filter((l) => l.product), [items, cv]);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.product.price, 0);

  const notify = useCallback((msg) => {
    setToast({ msg, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const value = { lines, count, subtotal, add, setQty, remove, clear, drawer, setDrawer, toast, notify };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => useContext(StoreCtx);

/* ================= Commandes (enregistrées sur l'appareil en attendant l'administration) ================= */
export function saveOrder(order) {
  const all = read(ORDERS_KEY, []);
  all.unshift(order);
  localStorage.setItem(ORDERS_KEY, JSON.stringify(all.slice(0, 50)));
}
export const getOrder = (number) => read(ORDERS_KEY, []).find((o) => o.number === number);
export const newOrderNumber = () => {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `RZM-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
};
