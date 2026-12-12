// Compression des photos dans le navigateur avant envoi : la photo entière est posée au centre
// d'un carré blanc (rien n'est coupé), 1200 px maximum, WebP (JPEG si le téléphone ne sait pas
// écrire le WebP), sous ~650 Ko pour tenir dans un document Firestore.

const LIMIT = 650_000;

async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function encode(canvas, q) {
  const webp = canvas.toDataURL('image/webp', q);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', q);
}

/** square : true pour les photos produit (carré blanc), false pour les logos (format d'origine) */
export async function compressImage(file, { square = true, max: start = 1200 } = {}) {
  if (!file.type.startsWith('image/') && !/\.(heic|heif)$/i.test(file.name)) throw new Error('not-image');
  const src = await decode(file);
  const sw = src.width;
  const sh = src.height;
  let max = start;
  for (let round = 0; round < 4; round += 1) {
    const scale = Math.min(1, max / Math.max(sw, sh));
    const w = Math.round(sw * scale);
    const h = Math.round(sh * scale);
    const cw = square ? Math.max(w, h) : w;
    const ch = square ? Math.max(w, h) : h;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, Math.round((cw - w) / 2), Math.round((ch - h) / 2), w, h);
    for (let q = 0.86; q >= 0.5; q -= 0.08) {
      const data = encode(canvas, q);
      if (data.length <= LIMIT) {
        src.close?.();
        return { data, w: cw, h: ch };
      }
    }
    max = Math.round(max * 0.8);
  }
  src.close?.();
  throw new Error('too-big');
}
