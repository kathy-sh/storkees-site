// Složí stránky webu: src/*.html + společná hlavička a patička -> hotové stránky v kořeni složky.
// Spuštění: node build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// Kde web na serveru leží: chybové stránky se ukazují na jakékoli adrese, proto mají <base>.
// Na vlastní doméně změnit na '/'.
const SITE_BASE = process.env.SITE_BASE ?? '/storkees-site/';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const header = read('./src/partials/header.html');
const footer = read('./src/partials/footer.html');

const snippets = {
  // Oficiální odznaky obchodů (česky, od Googlu a Applu). Do vydání aplikace nikam nevedou.
  'store:gp': `<span class="badge"><img src="img/odznak_google_play.png" alt="Google Play" width="188" height="56"></span>`,
  'store:as': `<span class="badge"><img src="img/odznak_app_store.svg" alt="App Store" width="168" height="56"></span>`,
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
${id === 'chyba' ? '<base href="' + SITE_BASE + '">' : ''}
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
  html = nbsp(html);
  writeFileSync(new URL(`./${file}`, import.meta.url), html);
  console.log('hotovo', file);
}

/**
 * Pevné mezery podle české typografie, jen v textu (ne ve značkách, atributech
 * ani skriptech): za jednopísmennými předložkami a spojkami, mezi číslem a
 * slovem za ním (49 Kč, 10 minut), v tisících (1 390) a za „cca“.
 */
function nbsp(html) {
  const NB = ' ';
  const one = /(^|[\s(„ ])([ksvzouaiKSVZOUAI]) +/g;
  return html.replace(/(<(script|style)[\s\S]*?<\/\2>)|(<[^>]*>)|([^<]+)/g, (m, block, _t, tag, text) => {
    if (!text) return m;
    return text
      .replace(one, (_, a, w) => a + w + NB)
      .replace(one, (_, a, w) => a + w + NB) // dvakrát kvůli „a v lese“
      .replace(/\bcca +/g, 'cca' + NB)
      .replace(/(\d) +(?=\d{3}(?!\d))/g, '$1' + NB)
      .replace(/(\d) +(?=[A-Za-zÁ-ž%])/g, '$1' + NB);
  });
}
