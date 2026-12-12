import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { adminDb as db } from './fb.js';

// Photos du panel : « m:<id> » = photo téléversée (document « media »), sinon chemin d'une photo du site.
const BASE = import.meta.env.BASE_URL;
const cache = new Map();
const pending = new Map();

export const isMedia = (src) => typeof src === 'string' && src.startsWith('m:');
export const siteUrl = (path) => `${BASE}img/${path}`;
export const primeMedia = (id, data) => cache.set(id, data);

export function loadMedia(id) {
  if (cache.has(id)) return Promise.resolve(cache.get(id));
  if (pending.has(id)) return pending.get(id);
  const p = getDoc(doc(db, 'media', id.slice(2))).then((s) => {
    pending.delete(id);
    const d = s.exists() ? s.data().data : null;
    if (d) cache.set(id, d);
    return d;
  }).catch(() => { pending.delete(id); return null; });
  pending.set(id, p);
  return p;
}

export function useMediaSrc(src) {
  const [data, setData] = useState(() => (isMedia(src) ? cache.get(src) || null : null));
  useEffect(() => {
    if (!isMedia(src)) return undefined;
    let live = true;
    if (cache.has(src)) setData(cache.get(src));
    else { setData(null); loadMedia(src).then((d) => { if (live) setData(d); }); }
    return () => { live = false; };
  }, [src]);
  if (!src) return null;
  return isMedia(src) ? data : siteUrl(src);
}

/** Photo entière dans un carré blanc (jamais coupée) */
export function Photo({ src, alt = '', className = '', fit = 'contain' }) {
  const url = useMediaSrc(src);
  return (
    <span className={`aphoto-box ${className}`.trim()} data-fit={fit}>
      {url ? <img src={url} alt={alt} loading="lazy" decoding="async" /> : <span className="aphoto-box__wait" aria-hidden="true" />}
    </span>
  );
}
