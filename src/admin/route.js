// Navigation du panel par l'adresse « #/page?clé=valeur » (page unique /admin/, fonctionne sur GitHub Pages).
import { useSyncExternalStore } from 'react';

const read = () => {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [page, qs = ''] = h.split('?');
  return { page: decodeURIComponent(page || ''), params: new URLSearchParams(qs) };
};
let snap = read();
let key = window.location.hash;
const subs = new Set();
window.addEventListener('hashchange', () => { key = window.location.hash; snap = read(); subs.forEach((f) => f()); });

export const useRoute = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => (key === window.location.hash ? snap : (key = window.location.hash, snap = read())));

export function go(page, params) {
  const qs = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString() : '';
  window.location.hash = `#/${page}${qs ? `?${qs}` : ''}`;
}

/** Change un paramètre de la page courante (ex. ouvrir une fiche) sans toucher au reste */
export function setParam(name, value) {
  const { page, params } = read();
  const p = Object.fromEntries(params.entries());
  if (value === null || value === undefined || value === '') delete p[name]; else p[name] = value;
  go(page, p);
}
