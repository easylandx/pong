// Copies products.json INTO index.html so the page also opens by double-click (file://).
// Usage: node embed-catalog.mjs      (run it whenever products.json changes, then upload index.html)
import fs from 'node:fs';
const db = JSON.parse(fs.readFileSync('products.json', 'utf8'));
let html = fs.readFileSync('index.html', 'utf8');
const json = JSON.stringify(db).replace(/</g, '\\u003c');
const re = /(<script id="pmdata" type="application\/json">)[\s\S]*?(<\/script>)/;
if (!re.test(html)) { console.error('index.html has no pmdata block (use the latest index.html).'); process.exit(1); }
fs.writeFileSync('index.html', html.replace(re, (_, a, b) => a + json + b));
console.log(`Embedded ${db.products.length} products into index.html`);
