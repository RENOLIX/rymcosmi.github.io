// Après la compilation : chaque page reçoit son propre index.html (liens propres, partage, référencement),
// et 404.html sert toute autre adresse.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync('dist/index.html', 'utf8');
const slugs = [...readFileSync('src/data.js', 'utf8').split('export const CATEGORIES')[0].matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);
const catalog = JSON.parse(readFileSync('src/catalog.json', 'utf8')).map((x) => x.s);
const routes = ['boutique', 'marques', 'panier', 'commande', 'merci', 'contact', 'livraison', 'conditions', ...[...slugs, ...catalog].map((s) => `produit/${s}`)];
for (const r of routes) {
  mkdirSync(`dist/${r}`, { recursive: true });
  writeFileSync(`dist/${r}/index.html`, html);
}
copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
console.log(`pages : ${routes.length + 1}`);
