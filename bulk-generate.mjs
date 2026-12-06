// Generates many products through your worker's /bulk route (falls back to /products on an older worker) and merges them into products.json.
// Usage: node bulk-generate.mjs "https://pong.YOURNAME.workers.dev" [perCategory=100] [category ...]
//   e.g. node bulk-generate.mjs https://pong.me.workers.dev 150
//        node bulk-generate.mjs https://pong.me.workers.dev 60 "Pets" "Beauty"
// New items go to products.new.json for review; add --merge to append them straight into products.json.
import fs from 'node:fs';
const args = process.argv.slice(2), merge = args.includes('--merge');
const [worker, per = '100', ...cats] = args.filter(a => a != '--merge');
if (!worker) { console.log('Usage: node bulk-generate.mjs <worker-url> [perCategory] [categories...] [--merge]'); process.exit(1); }
const FILE = 'products.json', db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const known = new Set(db.products.map(p => p.n.toLowerCase()));
const categories = cats.length ? cats : [...new Set(db.products.map(p => p.c))];
const fresh = []; let useBulk = true;
for (const c of categories) {
  let got = 0, fails = 0;
  while (got < +per && fails < 3) {
    const exclude = [...db.products, ...fresh].filter(p => p.c == c).map(p => p.n).slice(-100);
    try {
      const call = path => fetch(worker.replace(/\/$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category: c, count: path == '/bulk' ? 16 : 10, batches: 4, lang: 'en', exclude }) });
      let r = useBulk ? await call('/bulk') : await call('/products');
      if (r.status == 404 && useBulk) { useBulk = false; console.log('\n/bulk not found, using /products (deploy the new worker for faster runs)'); r = await call('/products'); }
      const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
      let added = 0;
      for (const x of j.products || []) {
        const k = String(x.n || '').toLowerCase(); if (!x.n || !x.b || !(+x.p > 0) || known.has(k)) continue;
        known.add(k); fresh.push({ b: x.b, n: x.n, c, p: +x.p, q: x.q || x.n, ...(x.d ? { d: x.d } : {}) }); added++; got++;
      }
      fails = added ? 0 : fails + 1; process.stdout.write(`\r${c}: ${got}/${per}   `);
    } catch (e) { fails++; console.error('\n' + c + ': ' + e.message); await new Promise(r => setTimeout(r, 1500)); }
  }
  console.log();
}
if (merge) { db.products.push(...fresh); fs.writeFileSync(FILE, JSON.stringify(db, null, 1)); console.log(`Merged ${fresh.length} products into ${FILE}. Now run: node build-images.mjs`); }
else { fs.writeFileSync('products.new.json', JSON.stringify({ products: fresh }, null, 1)); console.log(`Saved ${fresh.length} products to products.new.json. Review, then paste into products.json (or re-run with --merge), then run: node build-images.mjs`); }
