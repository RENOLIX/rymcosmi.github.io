// Prépare les images du site : logo détouré (fond noir -> transparent) et photos produits.
import sharp from 'sharp';
const SRC = new URL('./src/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const OUT = new URL('../public/img/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');

// Logo : l'or est posé sur du noir pur. On transforme la luminosité en transparence
// (color-to-alpha), puis on recadre au plus près du dessin.
async function logo() {
  const { data, info } = await sharp(SRC + 'logo.jpg').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const make = (deep) => {
    const out = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const m = Math.max(r, g, b);
      let a = m < 18 ? 0 : Math.min(1, (m - 18) / 200);
      if (a > 0) {
        // couleur « dé-prémultipliée » pour retrouver l'or d'origine
        let rr = Math.min(255, r / Math.max(a, 0.05)), gg = Math.min(255, g / Math.max(a, 0.05)), bb = Math.min(255, b / Math.max(a, 0.05));
        if (deep) { rr *= 0.66; gg *= 0.6; bb *= 0.5; a = Math.min(1, a * 1.35); }
        out[i] = rr; out[i + 1] = gg; out[i + 2] = bb;
      }
      out[i + 3] = Math.round(a * 255);
    }
    return out;
  };
  for (const [name, deep] of [['logo-gold', false], ['logo', true]]) {
    const img = sharp(make(deep), { raw: { width: info.width, height: info.height, channels: 4 } }).png();
    const buf = await img.toBuffer();
    const trimmed = await sharp(buf).trim({ threshold: 1 }).toBuffer();
    await sharp(trimmed).resize({ width: 720 }).png({ compressionLevel: 9 }).toFile(OUT + name + '.png');
    await sharp(trimmed).resize({ width: 720 }).webp({ quality: 90, alphaQuality: 100 }).toFile(OUT + name + '.webp');
  }
  // Favicon : le monogramme recadré au centre
  const fav = await sharp(make(true), { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract({ left: 250, top: 250, width: 580, height: 580 }).png().toBuffer();
  await sharp({ create: { width: 256, height: 256, channels: 4, background: '#fff8f3' } })
    .composite([{ input: await sharp(fav).resize(256, 256).toBuffer() }]).png().toFile(OUT + 'favicon.png');
}

// Photos produits : fond blanc conservé (il se fond dans la carte grâce à mix-blend-mode).
async function products() {
  const jobs = [
    ['anua', { top: 30 }],        // la capture a un liseré rouge en haut
    ['numbuzin', {}],
    ['dr-althea', {}]
  ];
  for (const [name, cut] of jobs) {
    const meta = await sharp(SRC + name + '.jpg').metadata();
    let img = sharp(SRC + name + '.jpg');
    if (cut.top) img = img.extract({ left: 0, top: cut.top, width: meta.width, height: meta.height - cut.top });
    // blancs presque blancs ramenés au blanc pur : le fond disparaît dans la teinte de la carte
    const buf = await img.flatten({ background: '#ffffff' }).linear(255 / 236, 0).toBuffer();
    // carré blanc, produit centré
    const sq = await sharp(buf).trim({ background: '#ffffff', threshold: 12 }).toBuffer();
    const m2 = await sharp(sq).metadata();
    const side = Math.round(Math.max(m2.width, m2.height) * 1.12);
    await sharp({ create: { width: side, height: side, channels: 3, background: '#ffffff' } })
      .composite([{ input: sq, gravity: 'center' }])
      .resize(1000, 1000).webp({ quality: 86 }).toFile(OUT + name + '.webp');
    await sharp(buf).resize({ height: 1200, withoutEnlargement: true }).webp({ quality: 86 }).toFile(OUT + name + '-tall.webp');
  }
}

await logo();
await products();
console.log('ok');
