import { useMemo } from 'react';
import { brandSlug, flattenTree, stockOf, useCatalog, useDocument } from './data.js';

/** Catalogue + catégories + marques, lus en direct (3 documents seulement). */
export function useAdminCatalog() {
  const { products, loading, error, imported } = useCatalog();
  const cats = useDocument('settings/categories');
  const br = useDocument('settings/brands');
  const tree = useMemo(() => cats.data?.tree || [], [cats.data]);
  const flat = useMemo(() => flattenTree(tree), [tree]);
  const brands = useMemo(() => {
    const map = new Map();
    (br.data?.list || []).forEach((b) => map.set(b.slug, { ...b, count: 0 }));
    products.forEach((p) => {
      const k = brandSlug(p.brand);
      if (!k) return;
      const b = map.get(k) || { name: p.brand, slug: k, logo: '', marquee: false, count: 0, unlisted: true };
      b.count += 1;
      map.set(k, b);
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
  }, [br.data, products]);
  return {
    products, tree, flat, brands, brandList: br.data?.list || [], imported,
    loading: loading || cats.loading || br.loading, error,
    catName: (slug) => flat.find((c) => c.slug === slug)?.path || 'Sans catégorie',
  };
}

export function stockState(p) {
  const total = stockOf(p);
  if (total === null) return null;
  if (p.variants?.length) {
    const tracked = p.variants.filter((v) => v.stock !== null && v.stock !== undefined);
    if (tracked.length && tracked.every((v) => Number(v.stock) === 0) && tracked.length === p.variants.length) return { label: 'Rupture', tone: 'brick' };
    if (tracked.some((v) => Number(v.stock) <= 2)) return { label: 'Stock bas', tone: 'amber' };
    return null;
  }
  if (total === 0) return { label: 'Rupture', tone: 'brick' };
  if (total <= 2) return { label: 'Stock bas', tone: 'amber' };
  return null;
}
