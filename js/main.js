// Storkees web: menu na tabletu a mobilu, stín hlavičky při posunu, ukázkové odeslání formulářů.
(function () {
  const header = document.querySelector('.site-header');
  const drawer = document.getElementById('menu');
  const openBtn = document.querySelector('[data-menu-open]');
  const closeBtn = document.querySelector('[data-menu-close]');

  function setMenu(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    if (openBtn) openBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('no-scroll', open);
    if (open && closeBtn) closeBtn.focus();
    if (!open && openBtn) openBtn.focus();
  }
  if (openBtn) openBtn.addEventListener('click', () => setMenu(true));
  if (closeBtn) closeBtn.addEventListener('click', () => setMenu(false));
  if (drawer) drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) setMenu(false); });

  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Formuláře zatím nic neodesílají (není server). Jen ukážou poděkování.
  document.querySelectorAll('form[data-demo]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const card = form.closest('.form-card');
      card.classList.add('is-sent');
      const thanks = card.querySelector('.thanks');
      if (thanks) { thanks.setAttribute('tabindex', '-1'); thanks.focus(); }
    });
  });
})();

// Chybová stránka: nápověda se ukáže po klepnutí na otazník, jako v aplikaci.
document.querySelectorAll('[data-error-hint]').forEach((box) => {
  const btn = box.querySelector('button');
  const bubble = box.querySelector('p');
  btn.addEventListener('click', () => {
    const open = bubble.hidden;
    bubble.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  });
});
