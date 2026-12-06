// Fills the "img" photo link of every product in products.json that has none.
// Usage: node build-images.mjs            (Node 18+)
import fs from 'node:fs';
const FILE = 'products.json';
const db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function wiki(q) {
  const u = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=500&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap');
  const j = await (await fetch(u, { headers: { 'User-Agent': 'PongMart-demo/1.0' } })).json();
  const g = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index).find(p => {
    const i = p.imageinfo?.[0]; return i && i.mime == 'image/jpeg' && i.width >= 500 && i.height >= 350 && i.thumburl;
  });
  return g ? g.imageinfo[0].thumburl : null;
}
const cache = {}; let done = 0, miss = 0;
for (const p of db.products) {
  if (p.img) continue;
  if (!(p.q in cache)) { try { cache[p.q] = await wiki(p.q); } catch { cache[p.q] = null; } await sleep(250); }
  if (cache[p.q]) { p.img = cache[p.q]; done++; } else miss++;
  if ((done + miss) % 10 == 0) fs.writeFileSync(FILE, JSON.stringify(db, null, 1));
}
fs.writeFileSync(FILE, JSON.stringify(db, null, 1));
console.log(`Photo links added: ${done}, not found: ${miss}`);
