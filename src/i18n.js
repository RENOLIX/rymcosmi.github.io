/* Langues du site : français (par défaut) et arabe (de droite à gauche).
   t('Texte français') renvoie la traduction arabe quand l'arabe est choisi.
   Les traductions sont dans src/ar.js : la clé est le texte français exact. */
import { useSyncExternalStore } from 'react';
import AR from './ar.js';

const KEY = 'rzm_lang';
let lang = 'fr';
try { lang = localStorage.getItem(KEY) === 'ar' ? 'ar' : 'fr'; } catch { /* stockage indisponible */ }
const subs = new Set();

function apply() {
  const h = document.documentElement;
  h.lang = lang;
  // les menus fermés changent de côté avec la langue : pas d'animation à ce moment-là
  // (sinon un deuxième menu traverse l'écran)
  h.classList.add('lang-swap');
  h.dir = lang === 'ar' ? 'rtl' : 'ltr';
  setTimeout(() => h.classList.remove('lang-swap'), 120);
}
apply();

export const getLang = () => lang;
export const isAr = () => lang === 'ar';

export function setLang(l) {
  if (l === lang) return;
  lang = l;
  try { localStorage.setItem(KEY, l); } catch { /* stockage indisponible */ }
  const swap = () => { apply(); subs.forEach((f) => f()); };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap);
  else swap();
}

export const useLang = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => lang);

const missing = new Set();
const EXTRA = {};
/* Traductions ajoutées depuis le panel (ex. nom arabe d'une nouvelle catégorie) */
export const addArabic = (fr, ar) => { if (fr && ar) EXTRA[fr] = ar; };
export function t(s, vars) {
  let out = s;
  if (lang === 'ar' && s) {
    if (AR[s] !== undefined) out = AR[s];
    else if (EXTRA[s] !== undefined) out = EXTRA[s];
    else if (import.meta.env.DEV && !missing.has(s)) { missing.add(s); console.warn('[ar] traduction manquante :', s); }
  }
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return out;
}

/* Garde un morceau en sens gauche-droite dans une phrase arabe (numéros, e-mail, prix) */
export const ltr = (s) => (lang === 'ar' ? `⁦${s}⁩` : String(s));

/* Pour les descriptions importées (paragraphes en français et en arabe) : garde ceux de la langue choisie */
const ARABIC = /[؀-ۿ]/;
export const pickParagraphs = (list) => {
  if (!list?.length) return list;
  const mine = list.filter((p) => (lang === 'ar' ? ARABIC.test(p) : !ARABIC.test(p)));
  return mine.length ? mine : list;
};
