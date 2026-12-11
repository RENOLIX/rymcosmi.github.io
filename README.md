# Rzm Beauty Makeup

Boutique de soins coréens (React + Vite), publiée sur GitHub Pages.

## Modifier la boutique

Tout se règle dans `src/data.js` :

- `SHOP` : téléphone, WhatsApp, Instagram, e-mail, horaires (valeurs d'exemple à remplacer)
- `PRODUCTS` : produits, prix, descriptions, actifs, mode d'emploi
- `ZONES` et `W` : tarifs de livraison par wilaya (bureau / domicile)
- `BRANDS_KBEAUTY`, `BRANDS_PHARMA` : marques des bandes défilantes

Les communes viennent de `src/communes.json` (relevé Yalidine).

## Commandes

Les commandes sont enregistrées dans le navigateur du client (`localStorage`, clé `rzm_orders_v1`) en attendant
l'espace d'administration. Le client peut aussi envoyer sa commande sur WhatsApp depuis la page de confirmation.

## Développement

```
npm install
npm run dev
npm run build
```

`npm run assets` régénère le logo détouré et les photos produits depuis `tools/src/`.
Chaque envoi sur `main` publie le site automatiquement (GitHub Actions).
