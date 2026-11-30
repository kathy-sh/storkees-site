# Web Storkees (storkees.cz)

Web podle návrhu ve Figmě (soubor Unikovka, stránka „web“, uzel 2737:3447).
Čisté HTML, CSS a trochu JavaScriptu, bez balíčků a bez sestavovacích nástrojů.

## Jak upravit text
1. Texty stránek jsou ve složce `src/` (`index.html`, `pro-rodice.html`, `cenik.html`, `podpora.html`, `ochrana-soukromi.html`, `o-storkees.html`).
2. Hlavička a patička jsou jen jednou v `src/partials/`.
3. Po úpravě spusť `node build.mjs`. Hotové stránky se uloží do kořene složky (ty se zveřejňují).

Hotové stránky v kořeni se ručně neupravují, přepíše je `build.mjs`.

## Co je kde
- `css/style.css`: barvy, písma, mezery (mřížka 8), rozložení pro počítač, tablet (do 1023 px) a mobil (do 639 px).
- `js/main.js`: menu na tabletu a mobilu, ukázkové odeslání formulářů.
- `fonts/`: Mali (nadpisy, tlačítka) a Nunito (text), obě s licencí OFL (licence vedle písem).
- `img/`: obálky z aplikace, obrázky z Figmy.

## Před zveřejněním
- Formuláře zatím nic neodesílají, jen ukážou poděkování. Odesílání přijde se serverem (plán: Cloudflare Pages + Worker).
- Web je skrytý před vyhledávači (`robots.txt` a `<meta name="robots">` v `build.mjs`). Při spuštění obojí smazat.
- Doplnit provozovatele (jméno, IČO, sídlo) do patičky a do Ochrany soukromí, e-mail podpora@storkees.cz, ověřit ceny.
- Text Ochrany soukromí nechat zkontrolovat.
- Tlačítka obchodů vyměnit za oficiální odznaky, až bude aplikace v obchodě.
