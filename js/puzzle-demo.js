// Ukázka hádanek v telefonu: prst postupně dořeší všech 7 denních hádanek, pořád dokola.
// Zadání a řešení jsou skutečné hádanky z aplikace (první lehká z každé zásoby).
// Rozměry podle obrazovky hádanky v aplikaci (369 × 800, puzzle_screen.dart).
(function () {
  const root = document.querySelector('[data-puzzle-demo]');
  if (!root) return;
  const A = 'img/hadanky/';
  const C = {
    sand: '#F5EEDF', sandDark: '#E8DCC7', shade: '#D9CDBB', card: '#FFF9EF',
    blue: '#597E90', blueDark: '#456778', brown: '#594332', brownDeep: '#403024', pale: '#B3A48F',
    gold: '#D4A455', red: '#AF4432',
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- obrazovka ----------
  const viewport = root.querySelector('.pd-viewport');
  const screen = document.createElement('div');
  screen.className = 'pd-screen';
  screen.innerHTML = `
    <div class="pd-head"><img src="${A}btn_back.svg" alt=""><div class="pd-title"></div><img src="${A}btn_restart.svg" alt=""></div>
    <div class="pd-clock">0:00</div>
    <div class="pd-stage"><div class="pd-board"></div><div class="pd-keys"></div></div>
    <div class="pd-bottom"><img src="${A}btn_rules.svg" alt=""><div class="pd-tools"></div><img src="${A}btn_hint.svg" alt=""></div>
    <div class="pd-finger"></div>`;
  viewport.appendChild(screen);
  const $ = (s) => screen.querySelector(s);
  const title = $('.pd-title'), clock = $('.pd-clock'), board = $('.pd-board'), keys = $('.pd-keys'), tools = $('.pd-tools'), finger = $('.pd-finger'), stage = $('.pd-stage');
  const fit = () => { screen.style.transform = `scale(${viewport.clientWidth / 369})`; };
  new ResizeObserver(fit).observe(viewport); fit();

  // ---------- čas běží, jen když je ukázka vidět ----------
  let visible = false;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0.2 }).observe(root);
  const active = () => visible && !document.hidden;
  let fast = false; // klidný režim: hádanka se vyřeší neviditelně a hned
  // Klepnutí na náhled hádanky přeruší ukázku: čekání skončí výjimkou Jump a smyčka ukáže vybranou hádanku.
  let jumpTo = null;
  class Jump extends Error {}
  const wait = (ms) => fast ? Promise.resolve() : new Promise((res, rej) => {
    let left = ms, last = performance.now();
    const tick = (now) => {
      if (jumpTo !== null) return rej(new Jump());
      if (active()) left -= now - last; last = now; left <= 0 ? res() : requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  let seconds = 0, ticking = false; // časomíra stojí, jakmile je hádanka vyřešená
  const stopClock = () => { ticking = false; }; // volá ji poslední tah každé hádanky
  setInterval(() => { if (ticking && active()) { seconds++; clock.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'); } }, 1000);

  // ---------- prst ----------
  const BX = 24, BY = 184; // levý horní roh desky na obrazovce
  async function fingerTo(x, y, ms = 420) {
    finger.style.transition = `transform ${ms}ms cubic-bezier(.45,0,.25,1), opacity .25s`;
    finger.style.transform = `translate(${BX + x - 22}px, ${BY + y - 22}px)`;
    finger.style.opacity = '1';
    await wait(ms);
  }
  async function tap(x, y, apply) {
    await fingerTo(x, y);
    finger.classList.add('down'); await wait(110);
    if (apply) apply();
    await wait(120); finger.classList.remove('down'); await wait(140);
  }
  async function drag(points, step = 140) {
    await fingerTo(points[0][0], points[0][1]);
    finger.classList.add('down'); if (points[0][2]) points[0][2](); await wait(140);
    for (const [x, y, cb] of points.slice(1)) { await fingerTo(x, y, step); if (cb) cb(); }
    await wait(120); finger.classList.remove('down'); await wait(160);
  }
  const hideFinger = () => { finger.style.opacity = '0'; };

  // ---------- pomocníci ----------
  const el = (tag, cls, css, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) Object.assign(e.style, css); if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = (w, h, parent, css) => { const s = document.createElementNS(svgNS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', '100%'); s.setAttribute('height', '100%'); Object.assign(s.style, css || {}); parent.appendChild(s); return s; };
  const frame = (x, y, size) => el('div', 'pd-frame', { left: x + 'px', top: y + 'px', width: size + 'px', height: size + 'px' }, board);
  const parseMoves = (s) => s.trim().split(/\s+/).map((m) => { const r = m.match(/r(\d)c(\d)=(\w)/); return { r: +r[1] - 1, c: +r[2] - 1, v: r[3] }; });
  function setTools(list, activeTool) {
    tools.innerHTML = '';
    for (const t of list) { const b = el('span', 'pd-tool' + (t === activeTool ? ' is-on' : ''), null, tools); el('img', null, null, b).src = A + 'btn_' + t + '.svg'; }
  }
  function setKeys(n) {
    keys.innerHTML = ''; keys.style.display = n ? 'flex' : 'none';
    const size = (321 - (n - 1) * 8) / n;
    const list = [];
    for (let i = 1; i <= n; i++) list.push(el('span', 'pd-key', { width: size + 'px', height: size + 'px' }, keys, String(i)));
    return { list, size, y: 321 + 24 };
  }
  async function pressKey(k, n, apply) {
    const size = (321 - (n - 1) * 8) / n;
    const x = (k - 1) * (size + 8) + size / 2;
    const y = 321 + 24 + size / 2;
    await tap(x, y, () => { const key = keys.children[k - 1]; key.classList.add('down'); setTimeout(() => key.classList.remove('down'), 160); apply(); });
  }

  // =====================================================================
  // 1. Klíčkovka (pondělí)
  const klickovka = {
    title: 'Klíčkovka', tools: [], keys: 0,
    async play() {
      const start = ['KK....', '..L..L', '..K.K.', 'K..L..', 'L.KK..', '..K.LK'];
      const moves = parseMoves('r1c3=L r3c4=L r5c2=L r5c5=L r4c3=L r4c2=K r4c5=K r2c4=K r2c5=L r2c1=K r3c1=L r2c2=K r3c2=L r3c6=K r4c6=L r5c6=K r6c1=L r6c2=L r6c4=K r1c4=L r1c5=K r1c6=L');
      const g = start.map((r) => r.split(''));
      const given = start.map((r) => r.split('').map((x) => x !== '.'));
      frame(0, 0, 321);
      const inner = el('div', null, { position: 'absolute', left: '10px', top: '10px', width: '301px', height: '301px', background: C.shade, borderRadius: '16px' }, board);
      const cs = (301 - 16 - 20) / 6;
      const cells = [];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
        cells.push(el('div', 'pd-kk', { left: 8 + c * (cs + 4) + 'px', top: 8 + r * (cs + 4) + 'px', width: cs + 'px', height: cs + 'px', background: given[r][c] ? C.sandDark : C.card }, inner));
      }
      const draw = () => cells.forEach((cell, i) => { const v = g[Math.floor(i / 6)][i % 6]; cell.innerHTML = v === '.' ? '' : `<img src="${A}${v === 'K' ? 'key' : 'lock'}.webp" alt="">`; });
      moves.slice(0, 14).forEach((m) => { g[m.r][m.c] = m.v; }); draw();
      const center = (m) => [10 + 8 + m.c * (cs + 4) + cs / 2, 10 + 8 + m.r * (cs + 4) + cs / 2];
      for (const m of moves.slice(14)) {
        await tap(...center(m), () => { g[m.r][m.c] = 'K'; draw(); if (m.v === 'K' && m === moves[moves.length - 1]) stopClock(); });
        if (m.v === 'L') await tap(...center(m), () => { g[m.r][m.c] = 'L'; draw(); if (m === moves[moves.length - 1]) stopClock(); });
      }
    },
  };

  // 2. Sudoku (úterý)
  const sudoku = {
    title: 'Sudoku', tools: ['erase', 'pencil'], keys: 6,
    async play() {
      const start = ['.....5', '354..1', '4....3', '2.15..', '....52', '5.6...'];
      const moves = parseMoves('r1c3=2 r3c2=6 r1c2=1 r1c1=6 r3c3=5 r4c2=3 r5c1=1 r5c2=4 r5c3=3 r5c4=6 r2c4=2 r2c5=6 r3c4=1 r3c5=2 r4c5=4 r1c5=3 r1c4=4 r4c6=6 r6c2=2 r6c4=3 r6c5=1 r6c6=4');
      const g = start.map((r) => r.split(''));
      frame(0, 0, 321);
      const inner = el('div', null, { position: 'absolute', left: '10px', top: '10px', width: '301px', height: '301px', background: C.brown, borderRadius: '4px' }, board);
      const bw = (301 - 1.5 * 3) / 2, bh = (301 - 1.5 * 4) / 3;
      const cw = (bw - 2) / 3, ch = (bh - 1) / 2;
      const pos = (r, c) => { const bx = Math.floor(c / 3), by = Math.floor(r / 2); return [1.5 + bx * (bw + 1.5) + (c % 3) * (cw + 1), 1.5 + by * (bh + 1.5) + (r % 2) * (ch + 1)]; };
      for (let by = 0; by < 3; by++) for (let bx = 0; bx < 2; bx++) el('div', null, { position: 'absolute', left: 1.5 + bx * (bw + 1.5) + 'px', top: 1.5 + by * (bh + 1.5) + 'px', width: bw + 'px', height: bh + 'px', background: C.shade }, inner);
      const cells = {};
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const [x, y] = pos(r, c); cells[r + ',' + c] = el('div', 'pd-num', { left: x + 'px', top: y + 'px', width: cw + 'px', height: ch + 'px', borderRadius: '4px', background: g[r][c] !== '.' ? C.sandDark : C.card, color: C.brown, fontSize: ch * 0.6 + 'px' }, inner); }
      const draw = () => { for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const e = cells[r + ',' + c]; e.textContent = g[r][c] === '.' ? '' : g[r][c]; if (start[r][c] === '.') e.style.color = C.blueDark; } };
      moves.slice(0, 16).forEach((m) => { g[m.r][m.c] = m.v; }); draw();
      for (const m of moves.slice(16)) {
        const [x, y] = pos(m.r, m.c);
        await tap(10 + x + cw / 2, 10 + y + ch / 2, () => { Object.values(cells).forEach((e) => e.classList.remove('sel')); cells[m.r + ',' + m.c].classList.add('sel'); });
        await pressKey(+m.v, 6, () => { g[m.r][m.c] = m.v; draw(); if (m === moves[moves.length - 1]) stopClock(); });
      }
      Object.values(cells).forEach((e) => e.classList.remove('sel'));
    },
  };

  // 3. Mozaika (středa)
  const mozaika = {
    title: 'Mozaika', tools: ['fill', 'cross', 'erase'], activeTool: 'fill', keys: 0,
    async play() {
      const sol = ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........'];
      const rowClues = [[2, 2], [8], [8], [8], [6], [4], [2], [0]], colClues = [[3], [5], [6], [6], [6], [6], [5], [3]];
      const g = sol.map(() => Array(8).fill(false));
      const L = 48, T = 32, G = 256, cs = G / 8, oy = (321 - (T + G + 20)) / 2;
      frame(L, oy + T, G + 20);
      const gx = L + 10, gy = oy + T + 10;
      const grid = el('div', null, { position: 'absolute', left: gx + 'px', top: gy + 'px', width: G + 'px', height: G + 'px', background: C.card }, board);
      const s = svg(G, G, grid);
      const clueEls = [];
      colClues.forEach((cl, c) => clueEls.push({ line: 'c', i: c, e: el('div', 'pd-clue', { left: gx + c * cs + 'px', top: oy + 4 + 'px', width: cs + 'px', textAlign: 'center' }, board, cl.join(' ')) }));
      rowClues.forEach((cl, r) => clueEls.push({ line: 'r', i: r, e: el('div', 'pd-clue', { left: '0px', top: gy + r * cs + cs / 2 - 11 + 'px', width: L - 4 + 'px', textAlign: 'right', paddingRight: '6px' }, board, cl.join(' ')) }));
      let solved = false;
      const draw = () => {
        let h = '';
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (g[r][c]) h += `<rect x="${c * cs}" y="${r * cs}" width="${cs}" height="${cs}" fill="${solved ? C.red : C.brown}"/>`;
        if (!solved) { for (let i = 1; i < 8; i++) { const w = i % 4 === 0 ? 1.5 : 0.67, col = i % 4 === 0 ? C.brown : C.shade; h += `<line x1="${i * cs}" y1="0" x2="${i * cs}" y2="${G}" stroke="${col}" stroke-width="${w}"/><line x1="0" y1="${i * cs}" x2="${G}" y2="${i * cs}" stroke="${col}" stroke-width="${w}"/>`; } h += `<rect x="0.75" y="0.75" width="${G - 1.5}" height="${G - 1.5}" fill="none" stroke="${C.brown}" stroke-width="1.5"/>`; }
        s.innerHTML = h;
        for (const { line, i, e } of clueEls) { const done = line === 'r' ? g[i].every((v, c) => v === (sol[i][c] === '#')) : g.every((row, r) => row[i] === (sol[r][i] === '#')); e.style.color = done ? C.pale : C.brown; }
      };
      [1, 2, 3].forEach((r) => g[r].fill(true)); draw();
      const runs = [[4, 1, 6], [5, 2, 5], [6, 3, 4], [0, 1, 2], [0, 5, 6]];
      for (const [r, a, b] of runs) {
        const pts = [];
        for (let c = a; c <= b; c++) pts.push([gx + c * cs + cs / 2, gy + r * cs + cs / 2, () => { g[r][c] = true; draw(); if (sol.every((row, rr) => [...row].every((ch, cc) => (ch === '#') === g[rr][cc]))) stopClock(); }]);
        await drag(pts, 130);
      }
      hideFinger(); await wait(300);
      solved = true; draw(); board.classList.add('pd-fade-frame');
    },
  };

  // 4. Tahovka (čtvrtek)
  const tahovka = {
    title: 'Tahovka', tools: ['erase'], keys: 0,
    async play() {
      const nums = { '11': 9, '15': 10, '22': 12, '24': 11, '31': 8, '33': 6, '35': 1, '43': 5, '44': 2, '52': 7, '53': 4, '54': 3 };
      const path = '35 34 44 45 55 54 53 43 33 32 42 52 51 41 31 21 11 12 13 14 15 25 24 23 22'.split(' ');
      frame(0, 0, 321);
      const wrap = el('div', null, { position: 'absolute', left: '10px', top: '10px', width: '301px', height: '301px' }, board);
      const s = svg(500, 500, wrap); const k = 301 / 500;
      const cxy = (id) => [(+id[1] - 0.5) * 100, (+id[0] - 0.5) * 100];
      let n = 9;
      const draw = () => {
        const on = new Set(path.slice(0, n));
        let h = `<rect width="500" height="500" fill="${C.shade}"/>`;
        for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) { const id = '' + r + c; h += `<rect x="${(c - 1) * 100 + 1}" y="${(r - 1) * 100 + 1}" width="98" height="98" rx="8" fill="${C.card}"/>`; if (on.has(id)) h += `<rect x="${(c - 1) * 100 + 1}" y="${(r - 1) * 100 + 1}" width="98" height="98" rx="8" fill="${C.blue}" fill-opacity=".25"/>`; }
        const pts = path.slice(0, n).map((id) => cxy(id).join(',')).join(' ');
        h += `<polyline points="${pts}" fill="none" stroke="${C.blue}" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>`;
        const [ex, ey] = cxy(path[n - 1]); h += `<circle cx="${ex}" cy="${ey}" r="26" fill="${C.blueDark}"/>`;
        for (const [id, v] of Object.entries(nums)) { const [x, y] = cxy(id); h += `<circle cx="${x}" cy="${y}" r="33" fill="${C.brown}"/><text x="${x}" y="${y + 14}" text-anchor="middle" font-family="Mali" font-weight="700" font-size="40" fill="${C.card}">${v}</text>`; }
        h += `<rect x=".75" y=".75" width="498.5" height="498.5" fill="none" stroke="${C.brown}" stroke-width="1.5"/>`;
        s.innerHTML = h;
      };
      draw();
      const to = (id) => { const [x, y] = cxy(id); return [10 + x * k, 10 + y * k]; };
      // jeden tah prstem od konce cesty k dalšímu číslu, cesta roste během tažení
      while (n < path.length) {
        const pts = [[...to(path[n - 1])]];
        let j = n;
        do { const idx = j; pts.push([...to(path[idx]), () => { n = idx + 1; draw(); if (n === path.length) stopClock(); }]); j++; } while (j < path.length && !nums[path[j - 1]]);
        await drag(pts, 150);
      }
    },
  };

  // 5. Knihovka (pátek)
  const knihovka = {
    title: 'Knihovka', tools: ['undo'], keys: 0,
    async play() {
      const code = 'h221v214h352h213v251h303v220h234v301v232';
      const books = []; for (let i = 0; i < code.length; i += 4) books.push({ h: code[i] === 'h', len: +code[i + 1], line: +code[i + 2], pos: +code[i + 3] });
      const k = 321 / 1300, ux = (1229 - 69) / 6, uy = (1224 - 83) / 6;
      el('img', null, { position: 'absolute', left: 0, top: 0, width: '321px', height: '321px' }, board).src = A + 'board.webp';
      const rect = (b) => b.h ? [(69 + b.pos * ux) * k, (83 + b.line * uy) * k, b.len * ux * k, uy * k] : [(69 + b.line * ux) * k, (83 + b.pos * uy) * k, ux * k, b.len * uy * k];
      const els = books.map((b, i) => { const im = el('img', 'pd-book', null, board); im.src = A + (i === 0 ? 'golden' : `book_${['red', 'green', 'blue'][i % 3]}_${b.h ? 'h' : 'v'}${b.len}`) + '.webp'; return im; });
      const place = () => books.forEach((b, i) => { const [x, y, w, h] = rect(b); Object.assign(els[i].style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); });
      place();
      const mid = (b) => { const [x, y, w, h] = rect(b); return [x + w / 2, y + h / 2]; };
      for (const [i, to] of [[1, 3], [2, 0], [9, 4], [7, 3], [4, 3], [0, 4]]) {
        const b = books[i]; const from = mid(b); const old = b.pos; b.pos = to; const end = mid(b); b.pos = old;
        await fingerTo(...from); finger.classList.add('down'); await wait(120);
        b.pos = to; place(); if (i === 0) stopClock(); await fingerTo(...end, 260); await wait(100); finger.classList.remove('down'); await wait(150);
      }
      hideFinger(); await wait(200);
      books[0].pos = 6.5; place(); els[0].style.opacity = '0';
    },
  };

  // 6. Zobáčky (sobota)
  const zobacky = {
    title: 'Zobáčky', tools: ['erase', 'pencil'], keys: 4,
    async play() {
      const start = ['..4.', '.4..', '....', '...4'];
      const beaks = [[0, 1], [0, 4], [4, 8], [9, 13], [11, 15], [13, 12]]; // [menší, větší]
      const moves = parseMoves('r1c1=1 r2c1=2 r3c1=4 r4c1=3 r1c2=3 r1c4=2 r2c3=3 r2c4=1 r3c2=1 r3c3=2 r3c4=3 r4c2=2 r4c3=1');
      const g = start.map((r) => r.split(''));
      frame(0, 0, 321);
      const inner = el('div', null, { position: 'absolute', left: '10px', top: '10px', width: '301px', height: '301px', background: C.sandDark, borderRadius: '16px' }, board);
      const cs = (301 - 16 - 72) / 4;
      const p = (r, c) => [8 + c * (cs + 24), 8 + r * (cs + 24)];
      const cells = {};
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const [x, y] = p(r, c); const given = start[r][c] !== '.'; cells[r + ',' + c] = el('div', 'pd-num', { left: x + 'px', top: y + 'px', width: cs + 'px', height: cs + 'px', borderRadius: '8px', background: given ? C.sand : C.card, boxShadow: given ? 'none' : `0 3px 0 ${C.shade}`, color: given ? C.brown : C.blueDark, fontSize: '26px' }, inner); }
      for (const [a, b] of beaks) {
        const ra = Math.floor(a / 4), ca = a % 4, rb = Math.floor(b / 4), cb = b % 4;
        const [xa, ya] = p(ra, ca), [xb, yb] = p(rb, cb);
        const x = ra === rb ? Math.min(xa, xb) + cs : xa + cs / 2 - 12, y = ra === rb ? ya + cs / 2 - 12 : Math.min(ya, yb) + cs;
        const rot = ra === rb ? (ca < cb ? 0 : 180) : (ra < rb ? 90 : -90);
        el('div', null, { position: 'absolute', left: x + 'px', top: y + 'px', width: '24px', height: '24px', transform: `rotate(${rot}deg)` }, inner, `<svg viewBox="0 0 24 24" width="24" height="24"><path d="M15 5L8 12L15 19" fill="none" stroke="${C.brown}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
      }
      const draw = () => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) cells[r + ',' + c].textContent = g[r][c] === '.' ? '' : g[r][c]; };
      moves.slice(0, 7).forEach((m) => { g[m.r][m.c] = m.v; }); draw();
      for (const m of moves.slice(7)) {
        const [x, y] = p(m.r, m.c);
        await tap(10 + x + cs / 2, 10 + y + cs / 2, () => { Object.values(cells).forEach((e) => e.classList.remove('sel')); cells[m.r + ',' + m.c].classList.add('sel'); });
        await pressKey(+m.v, 4, () => { g[m.r][m.c] = m.v; draw(); if (m === moves[moves.length - 1]) stopClock(); });
      }
      Object.values(cells).forEach((e) => e.classList.remove('sel'));
    },
  };

  // 7. Truhlovka (neděle)
  const truhlovka = {
    title: 'Truhlovka', tools: ['undo'], keys: 0,
    async play() {
      const chests = ['....#.', '#.#...', '.#....', '....#.', '..#..#', '......'];
      const rowN = [2, 1, 0, 3, 0, 1], colN = [1, 1, 2, 1, 1, 1];
      const m = chests.map((r) => r.split('').map((x) => (x === '#' ? 'chest' : '')));
      const U = 672, k = 321 / U, M = 64;
      const s = svg(U, U, el('div', null, { position: 'absolute', left: 0, top: 0, width: '321px', height: '321px' }, board));
      let solved = false;
      const lit = (r, c) => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => m[a] && m[a][b] === 'candle');
      const draw = () => {
        let h = `<defs><clipPath id="pdfl"><rect x="${M}" y="${M}" width="600" height="600" rx="14"/></clipPath></defs>`;
        h += `<g clip-path="url(#pdfl)"><image href="${A}floor.webp" x="${M}" y="${M}" width="600" height="600" preserveAspectRatio="xMidYMid slice"/><rect x="${M}" y="${M}" width="600" height="600" fill="#F7E6C2" fill-opacity=".4"/>`;
        for (let i = 1; i < 6; i++) h += `<line x1="${M + i * 100}" y1="${M}" x2="${M + i * 100}" y2="${M + 600}" stroke="${C.brownDeep}" stroke-opacity=".45" stroke-width="3"/><line x1="${M}" y1="${M + i * 100}" x2="${M + 600}" y2="${M + i * 100}" stroke="${C.brownDeep}" stroke-opacity=".45" stroke-width="3"/>`;
        h += `</g><rect x="${M}" y="${M}" width="600" height="600" rx="14" fill="none" stroke="${C.brownDeep}" stroke-width="7"/>`;
        for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
          const v = m[r][c]; if (!v || (v === 'dot' && solved)) continue;
          const src = v === 'chest' ? (lit(r, c) ? 'chest_lit' : 'chest_dark') : v;
          h += `<image href="${A}${src}.webp" x="${M + c * 100}" y="${M + r * 100}" width="100" height="100"/>`;
        }
        const count = (arr) => arr.filter((x) => x === 'candle').length;
        rowN.forEach((n, r) => { const have = count(m[r]); h += `<text x="${M / 2}" y="${M + r * 100 + 68}" text-anchor="middle" font-family="Mali" font-weight="700" font-size="50" fill="${have > n ? C.red : have === n ? C.pale : C.brown}">${n}</text>`; });
        colN.forEach((n, c) => { const have = count(m.map((row) => row[c])); h += `<text x="${M + c * 100 + 50}" y="${M / 2 + 18}" text-anchor="middle" font-family="Mali" font-weight="700" font-size="50" fill="${have > n ? C.red : have === n ? C.pale : C.brown}">${n}</text>`; });
        s.innerHTML = h;
      };
      for (const c of [0, 1, 2, 3, 4, 5]) if (!m[4][c]) m[4][c] = 'dot';
      for (const [r, c] of [[5, 2], [1, 4], [3, 1]]) m[r][c] = 'candle';
      draw();
      const at = (r, c) => [(M + c * 100 + 50) * k, (M + r * 100 + 50) * k];
      const pts = [];
      for (let c = 0; c < 6; c++) pts.push([...at(2, c), () => { if (!m[2][c]) { m[2][c] = 'dot'; draw(); } }]);
      await drag(pts, 120);
      for (const [r, c] of [[3, 3], [3, 5], [0, 0], [0, 2]]) await tap(...at(r, c), () => { m[r][c] = 'candle'; draw(); if (r === 0 && c === 2) stopClock(); });
      hideFinger(); await wait(250);
      solved = true; draw();
    },
  };

  const puzzles = [klickovka, sudoku, mozaika, tahovka, knihovka, zobacky, truhlovka];

  // náhledy hádanek pod textem: klepnutí ukáže tu hádanku v telefonu
  const tiles = [...document.querySelectorAll('[data-puzzle-index]')];
  tiles.forEach((t) => t.addEventListener('click', () => {
    jumpTo = +t.dataset.puzzleIndex;
    const r = root.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) root.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  }));
  const markTile = (i) => tiles.forEach((t, j) => { t.classList.toggle('is-active', j === i); t.setAttribute('aria-pressed', String(j === i)); });

  async function show(p) {
    board.innerHTML = ''; board.className = 'pd-board';
    finger.classList.remove('down'); hideFinger();
    title.style.opacity = '1';
    title.textContent = p.title;
    setTools(p.tools, p.activeTool);
    setKeys(p.keys);
    stage.style.opacity = '1';
    seconds = 20 + Math.floor(Math.random() * 40); ticking = true;
    clock.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  async function loop() {
    let i = 0;
    for (;;) {
      const p = puzzles[i % puzzles.length];
      markTile(i % puzzles.length);
      await show(p);
      try {
        if (reduced) {
          // Kdo má vypnuté animace: žádný prst ani pohyb, jen vyřešené hádanky se pomalu střídají.
          fast = true; await p.play(); fast = false; ticking = false;
          await wait(4000);
        } else {
          await p.play();
          ticking = false;
          hideFinger();
          board.classList.add('pd-solved');
          await wait(1600);
          stage.style.opacity = '0'; title.style.opacity = '0';
          await wait(350);
          title.style.opacity = '1';
        }
        i++;
      } catch (e) {
        if (!(e instanceof Jump)) throw e;
        fast = false;
      }
      if (jumpTo !== null) { i = jumpTo; jumpTo = null; }
    }
  }

  if (reduced) finger.style.display = 'none';
  document.fonts.ready.then(loop);
})();
