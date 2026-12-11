const fs = require('fs'), path = require('path');
const [list, outDir, sharpPath] = process.argv.slice(2);
const sharp = require(sharpPath);
const items = JSON.parse(fs.readFileSync(list)).flatMap((x) => x.urls.map((u, i) => ({ u, f: path.join(outDir, `${x.slug}-${i}.webp`) })));
fs.mkdirSync(outDir, { recursive: true });
let done = 0, fail = [];
async function one({ u, f }) {
  if (fs.existsSync(f)) { done++; return; }
  const url = (u.startsWith('//') ? 'https:' + u : u) + (u.includes('?') ? '&' : '?') + 'width=900';
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!r.ok) throw new Error(r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      await sharp(buf).rotate().resize(800, 800, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#ffffff' }).webp({ quality: 74 }).toFile(f);
      done++; return;
    } catch (e) { if (t === 2) fail.push(u + ' ' + e.message); else await new Promise((r) => setTimeout(r, 1500 * (t + 1))); }
  }
}
(async () => {
  const q = [...items]; const workers = Array.from({ length: 8 }, async () => { while (q.length) { await one(q.shift()); if (done % 200 === 0) console.log('ok', done, '/', items.length); } });
  await Promise.all(workers);
  fs.writeFileSync(list + '.fail.txt', fail.join('\n'));
  console.log('FIN', done, '/', items.length, 'échecs', fail.length);
})();
