// Složí stránky webu: src/*.html + společná hlavička a patička -> hotové stránky v kořeni složky.
// Spuštění: node build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const header = read('./src/partials/header.html');
const footer = read('./src/partials/footer.html');

const snippets = {
  'store:gp': `<a class="store" href="index.html#stahnout" aria-label="Brzy na Google Play"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true"><rect x="7" y="2" width="14" height="24" rx="3.5" stroke="#FFF9EF" stroke-width="2.2"/><circle cx="14" cy="21.5" r="1.4" fill="#FFF9EF"/></svg><span><small>Brzy na</small><strong>Google Play</strong></span></a>`,
  'store:as': `<a class="store" href="index.html#stahnout" aria-label="Později na App Store"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true"><rect x="7" y="2" width="14" height="24" rx="3.5" stroke="#FFF9EF" stroke-width="2.2"/><circle cx="14" cy="21.5" r="1.4" fill="#FFF9EF"/></svg><span><small>Později na</small><strong>App Store</strong></span></a>`,
  'tick:green': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#556B35"/><path d="M7 12.5l3.2 3.2L17 9" stroke="#FFF9EF" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  'tick:blue': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#597E90"/><path d="M7 12.5l3.2 3.2L17 9" stroke="#FFF9EF" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  'tick:gold': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#D4A455"/><path d="M7 12.5l3.2 3.2L17 9" stroke="#FFF9EF" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  'dash': `<svg width="24" height="24" viewBox="0 0 24 24" aria-label="ne"><path d="M7 12h10" stroke="#B3A48F" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  'chevron': `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="#594332" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  'thanks-icon': `<svg width="96" height="96" viewBox="0 0 96 96" fill="none" aria-hidden="true"><circle cx="48" cy="48" r="48" fill="#E7EDD9"/><circle cx="48" cy="48" r="32" fill="#556B35"/><path d="M34 49l9 9 19-20" stroke="#FFF9EF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

for (const file of readdirSync(new URL('./src/', import.meta.url)).filter((f) => f.endsWith('.html'))) {
  const src = read(`./src/${file}`);
  const meta = src.match(/^<!--\s*page:(.*?)\|(.*?)\|(.*?)-->/s);
  if (!meta) throw new Error(`${file}: chybí první řádek <!-- page: id | titulek | popis -->`);
  const [id, title, description] = meta.slice(1).map((s) => s.trim());
  let body = src.slice(meta[0].length).trim();
  let html = `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<!-- Dokud aplikace nevyjde, vyhledávače web neukazují. Před spuštěním smazat (a robots.txt). -->
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#F5EEDF">
<link rel="icon" href="img/favicon.png">
<link rel="preload" href="fonts/Mali-Bold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="css/style.css">
</head>
<body>
${header}
<main id="obsah">
${body}
</main>
${footer}
</body>
</html>
`;
  html = html.replace(/\{\{cur:(\w+)\}\}/g, (_, p) => (p === id ? ' aria-current="page"' : ''));
  html = html.replace(/\{\{([\w:-]+)\}\}/g, (m, k) => {
    if (!(k in snippets)) throw new Error(`${file}: neznámý kousek ${m}`);
    return snippets[k];
  });
  writeFileSync(new URL(`./${file}`, import.meta.url), html);
  console.log('hotovo', file);
}
