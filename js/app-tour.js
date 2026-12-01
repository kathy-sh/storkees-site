// Ukázka aplikace v předním telefonu v úvodu Domů: skutečné obrazovky
// z aplikace (img/ukazka/, vyrábí je tool/snapshots/web_ukazka_test.dart
// v repozitáři storkees). Domů → Příběhy (posun k Muzeu) → detail Muzea →
// předčítání první strany → Hádanky → Pohádky (posun k poličkám) → profil
// s trofejemi a zase Domů. Žádný prst: klepnutí je vidět jen na promáčknutém
// tlačítku, jako v aplikaci.
//
// Posouvání seznamu je složené jako v aplikaci: pozadí stojí, pás s kartami
// (`*_obsah`) jede pod hlavičkou a spodní lištou. Míry jsou z nástroje
// (`*_vrstvy.json`): seznam začíná 76 px pod horním okrajem obrazovky 369 × 800.
(() => {
  const phone = document.querySelector('[data-app-tour]');
  if (!phone) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const screen = phone.querySelector('.tour-screen');
  const dir = 'img/ukazka/';

  const frames = ['2_pribehy', '2_pribehy_dole', '3_detail', '3_detail_stisk', '4_strana',
    '4_cteni', '5_hadanky', '6_pohadky', '6_pohadky_dole', '6_pohadky_dole_stisk', '7_profil_cely'];
  const words = Array.from({ length: 11 }, (_, i) => `4_slovo_${i + 1}`);
  // posouvané seznamy: jak dlouhý je pás s kartami a o kolik se posune (body)
  const scrolls = {
    s_pribehy: { strip: '2_pribehy_obsah', head: '2_pribehy_hlavicka', bar: 'lista_stories', height: 1571, by: 967 },
    s_pohadky: { strip: '6_pohadky_obsah', head: '6_pohadky_hlavicka', bar: 'lista_tales', height: 1030.33, by: 426.33 },
  };
  const el = {};
  el['1_domu'] = screen.querySelector('img');
  const loads = [];

  const picture = (name, cls, parent = screen) => {
    const img = new Image();
    img.src = `${dir}${name}.webp`;
    img.alt = '';
    img.decoding = 'async';
    img.className = cls;
    parent.appendChild(img);
    loads.push(img.decode ? img.decode().catch(() => {}) : Promise.resolve());
    return img;
  };

  const build = () => {
    for (const n of frames) el[n] = picture(n, `tour-frame${n === '7_profil_cely' ? ' tour-tall' : ''}`);
    for (const n of words) el[n] = picture(n, 'tour-word');
    for (const [name, s] of Object.entries(scrolls)) {
      const scene = document.createElement('div');
      scene.className = 'tour-frame tour-scene';
      picture('pozadi', 'tour-layer', scene);
      const win = document.createElement('div');
      win.className = 'tour-window';
      const strip = picture(s.strip, 'tour-strip', win);
      strip.style.setProperty('--by', `${(-s.by / s.height) * 100}%`);
      scene.appendChild(win);
      picture(s.head, 'tour-head', scene);
      picture(s.bar, 'tour-layer', scene);
      screen.appendChild(scene);
      el[name] = scene;
    }
  };

  let current = el['1_domu'];
  let z = 1;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let visible = false;
  let running = false;
  // počká, dokud je úvod vidět a karta prohlížeče aktivní
  const ready = async () => { while (!visible || document.hidden) await sleep(400); };

  /** Přepne na obrazovku [name]: prolnutím, střihem, nebo vysunutím zprava (nová stránka). */
  const show = async (name, how = 'fade') => {
    const next = el[name];
    if (next === current) return;
    next.classList.remove('slide-in', 'is-on');
    next.style.zIndex = String(++z);
    if (how === 'cut') {
      next.classList.add('is-on', 'no-anim');
      current.classList.remove('is-on');
      await sleep(30);
      next.classList.remove('no-anim');
    } else {
      if (how === 'push') next.classList.add('slide-in');
      void next.offsetWidth;
      next.classList.add('is-on');
      await sleep(how === 'push' ? 420 : 360);
      current.classList.remove('is-on');
    }
    current = next;
  };

  /** Posune seznam [name] jako prstem po displeji a skončí na snímku [end]. */
  const scroll = async (name, end, ms) => {
    const scene = el[name];
    scene.classList.remove('go');
    await show(name, 'cut');
    await sleep(60);
    scene.style.setProperty('--ms', `${ms}ms`);
    scene.classList.add('go');
    await sleep(ms + 150);
    await show(end, 'cut');
    scene.classList.remove('go');
  };

  let word = null;
  const showWord = (i) => {
    if (word) word.classList.remove('is-on');
    word = i == null ? null : el[words[i]];
    if (word) word.classList.add('is-on');
  };

  const loop = async () => {
    for (;;) {
      await ready();
      await sleep(2600);                        // Domů
      await show('2_pribehy');                  // klepnutí na Příběhy v liště
      await sleep(1100);
      await scroll('s_pribehy', '2_pribehy_dole', 1900); // posun k Muzeu
      await sleep(900);
      await show('3_detail', 'push');           // klepnutí na Muzeum: detail
      await sleep(2200);
      await show('3_detail_stisk', 'cut');      // stisk Hrát
      await sleep(260);
      await show('4_strana', 'push');           // první strana příběhu
      await sleep(1400);
      await show('4_cteni', 'cut');             // zapnuté předčítání
      for (let i = 0; i < words.length; i++) {
        await sleep(330);
        showWord(i);
      }
      await sleep(500);
      showWord(null);
      await ready();
      await show('5_hadanky');
      await sleep(2000);
      await show('6_pohadky');
      await sleep(1300);
      await scroll('s_pohadky', '6_pohadky_dole', 1300); // posun k poličkám
      await sleep(1600);
      await show('6_pohadky_dole_stisk', 'cut'); // stisk avatara
      await sleep(260);
      const profile = el['7_profil_cely'];
      await show('7_profil_cely', 'push');
      await sleep(1400);
      profile.classList.add('scrolling');       // posun k trofejím
      await sleep(5000);
      await show('1_domu');
      profile.classList.remove('scrolling');
    }
  };

  const start = async () => {
    if (running) return;
    running = true;
    build();
    await Promise.all(loads);
    loop();
  };

  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) start();
  }, { threshold: 0.3 }).observe(phone);
})();
