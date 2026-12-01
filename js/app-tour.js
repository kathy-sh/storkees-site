// Ukázka aplikace v předním telefonu v úvodu Domů: skutečné obrazovky
// z aplikace (img/ukazka/, vyrábí je tool/snapshots/web_ukazka_test.dart
// v repozitáři storkees). Domů → Příběhy → Muzeum → předčítání první strany
// → Hádanky → Pohádky s poličkami → profil s trofejemi a zase Domů. Žádný prst: klepnutí
// je vidět jen na promáčknutém tlačítku, jako v aplikaci.
(() => {
  const phone = document.querySelector('[data-app-tour]');
  if (!phone) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const screen = phone.querySelector('.tour-screen');
  const dir = 'img/ukazka/';

  // obrázky: celé obrazovky a výřezy předčítání (slovo 1 až 11 nad 4_cteni)
  const names = ['1_domu', '2_pribehy', '2_pribehy_muzeum', '3_detail', '3_detail_stisk',
    '4_strana', '4_cteni', '5_hadanky', '6_pohadky', '6_pohadky_dole', '6_pohadky_dole_stisk', '7_profil_cely'];
  const words = Array.from({ length: 11 }, (_, i) => `4_slovo_${i + 1}`);
  const img = {};
  img['1_domu'] = screen.querySelector('img');

  const make = (name, cls) => {
    const el = new Image();
    el.src = `${dir}${name}.webp`;
    el.alt = '';
    el.decoding = 'async';
    el.className = cls;
    screen.appendChild(el);
    img[name] = el;
    return el.decode ? el.decode().catch(() => {}) : Promise.resolve();
  };

  let current = img['1_domu'];
  let z = 1;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let visible = false;
  let running = false;
  // počká, dokud je úvod vidět a karta prohlížeče aktivní
  const ready = async () => { while (!visible || document.hidden) await sleep(400); };

  /** Přepne na obrazovku [name]: prolnutím, nebo vysunutím zprava (nová stránka). */
  const show = async (name, how = 'fade') => {
    const next = img[name];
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

  /** Zobrazí výřez se slovem [i] (null = žádný). */
  let word = null;
  const showWord = (i) => {
    if (word) word.classList.remove('is-on');
    word = i == null ? null : img[words[i]];
    if (word) word.classList.add('is-on');
  };

  const loop = async () => {
    for (;;) {
      await ready();
      await sleep(2600);                       // Domů
      await show('2_pribehy');                 // klepnutí na Příběhy v liště
      await sleep(1300);
      await show('2_pribehy_muzeum', 'scroll'); // posun k Muzeu
      await sleep(1300);
      await show('3_detail', 'push');          // detail Muzea
      await sleep(2200);
      await show('3_detail_stisk', 'cut');     // stisk Hrát
      await sleep(260);
      await show('4_strana', 'push');          // první strana příběhu
      await sleep(1400);
      await show('4_cteni', 'cut');            // zapnuté předčítání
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
      await sleep(2000);
      await show('6_pohadky_dole', 'scroll');   // posun k poličkám
      await sleep(2200);
      await show('6_pohadky_dole_stisk', 'cut'); // stisk avatara
      await sleep(260);
      const profile = img['7_profil_cely'];
      await show('7_profil_cely', 'push');
      await sleep(1400);
      profile.classList.add('scrolling');      // posun k trofejím
      await sleep(3600);
      await sleep(1600);
      await show('1_domu');
      profile.classList.remove('scrolling');
    }
  };

  const start = async () => {
    if (running) return;
    running = true;
    const loads = [];
    for (const n of names.slice(1)) loads.push(make(n, `tour-frame${n === '7_profil_cely' ? ' tour-tall' : ''}`));
    for (const n of words) loads.push(make(n, 'tour-word'));
    await Promise.all(loads);
    loop();
  };

  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) start();
  }, { threshold: 0.3 }).observe(phone);
})();
