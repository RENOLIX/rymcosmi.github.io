/* Photos : celles du site (public/img/…) et celles téléversées depuis le panel (« m:<id> »,
   stockées compressées dans Firebase). <Img src="…"> affiche les deux. */
import { useEffect, useState } from 'react';
import { img } from './data.js';

const cache = new Map();
const pending = new Map();
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export const isMedia = (src) => typeof src === 'string' && src.startsWith('m:');

function load(id) {
  if (cache.has(id)) return Promise.resolve(cache.get(id));
  if (pending.has(id)) return pending.get(id);
  const p = import('./cloud.js').then((m) => m.getMedia(id.slice(2))).then((d) => {
    pending.delete(id);
    if (d) {
      cache.set(id, d);
      try { sessionStorage.setItem(`rzm_m_${id}`, d); } catch { /* stockage plein */ }
    }
    return d;
  }).catch(() => { pending.delete(id); return null; });
  pending.set(id, p);
  return p;
}

function fromSession(id) {
  if (cache.has(id)) return cache.get(id);
  try { const d = sessionStorage.getItem(`rzm_m_${id}`); if (d) { cache.set(id, d); return d; } } catch { /* rien */ }
  return null;
}

/** Adresse affichable tout de suite (photo du site), ou null pendant le chargement d'une photo du panel */
export function useSrc(src) {
  const [data, setData] = useState(() => (isMedia(src) ? fromSession(src) : null));
  useEffect(() => {
    if (!isMedia(src)) return undefined;
    let live = true;
    const now = fromSession(src);
    setData(now);
    if (!now) load(src).then((d) => { if (live) setData(d); });
    return () => { live = false; };
  }, [src]);
  if (!src) return BLANK;
  return isMedia(src) ? data || BLANK : img(src);
}

export function Img({ src, ...rest }) {
  const url = useSrc(src);
  return <img src={url} {...rest} />;
}
