/* Routeur léger (liens propres sous le sous-dossier GitHub Pages) et panier persistant. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { BASE, findProduct, useCatalog } from './data.js';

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

export function go(to, { replace = false } = {}) {
  const url = href(to);
  if (url === window.location.pathname + window.location.search) return;
  const swap = () => {
    window.history[replace ? 'replaceState' : 'pushState']({}, '', url);
    listeners.forEach((l) => l());
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  // Fondu enchaîné natif entre les pages quand le navigateur le permet
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap);
  else swap();
}

window.addEventListener('popstate', () => listeners.forEach((l) => l()));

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
