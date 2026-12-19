// Sorelia Deck — sitio web: menú, recorrido por pestañas, visor de capturas y aparición al desplazar.
(() => {
  document.documentElement.classList.add('js');

  // Barra: fondo al desplazar.
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Menú en celular.
  const toggle = document.getElementById('navToggle');
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar el menú' : 'Abrir el menú');
    menu.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Recorrido: pestañas accesibles (flechas, Inicio y Fin).
  const tabs = [...document.querySelectorAll('.tour__tabs [role="tab"]')];
  const img = document.getElementById('tourImg');
  const zoom = document.getElementById('tourZoom');
  const title = document.getElementById('tourTitle');
  const text = document.getElementById('tourText');
  const panel = document.getElementById('p-tour');
  const srcset = (n) => `assets/img/${n}-960.webp 960w, assets/img/${n}-1600.webp 1600w, assets/img/${n}-2400.webp 2400w`;
  // Precarga suave de las demás vistas cuando el recorrido se acerca.
  let preloaded = false;
  const preload = () => {
    if (preloaded) return;
    preloaded = true;
    tabs.forEach((t) => { const i = new Image(); i.src = `assets/img/${t.dataset.shot}-1600.webp`; });
  };
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    panel.setAttribute('aria-labelledby', tab.id);
    const n = tab.dataset.shot;
    img.classList.add('is-swapping');
    const next = new Image();
    next.srcset = srcset(n);
    next.sizes = img.sizes;
    next.src = `assets/img/${n}-1600.webp`;
    const swap = () => {
      img.srcset = next.srcset;
      img.src = next.src;
      img.alt = tab.dataset.title;
      img.classList.remove('is-swapping');
    };
    next.decode ? next.decode().then(swap, swap) : (next.onload = swap);
    zoom.dataset.full = `assets/img/${n}-2400.webp`;
    zoom.dataset.caption = `${tab.dataset.title}. ${tab.dataset.text}`;
    title.textContent = tab.dataset.title;
    text.textContent = tab.dataset.text;
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab, false));
    tab.addEventListener('keydown', (e) => {
      const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault();
      select(tabs[(k + tabs.length) % tabs.length], true);
    });
  });

  // Visor de capturas.
  const box = document.getElementById('lightbox');
  const boxImg = document.getElementById('lightboxImg');
  const boxCap = document.getElementById('lightboxCaption');
  document.addEventListener('click', (e) => {
    const z = e.target.closest('.zoomable');
    if (!z || typeof box.showModal !== 'function') return;
    const inner = z.querySelector('img');
    boxImg.src = z.dataset.full || inner.currentSrc || inner.src;
    boxImg.alt = inner.alt;
    boxCap.textContent = z.dataset.caption || inner.alt;
    box.showModal();
  });
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });

  // Aparición al desplazar.
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-visible');
        if (en.target.classList.contains('tour')) preload();
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-visible'));
  }

  // Cifras que cuentan hacia arriba (si el usuario no pidió menos movimiento).
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm && 'IntersectionObserver' in window) {
    const counters = document.querySelectorAll('[data-count]');
    const co = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const end = Number(el.dataset.count);
        const t0 = performance.now();
        const step = (t) => {
          const p = Math.min(1, (t - t0) / 900);
          el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        co.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => co.observe(c));
  }

  const y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());
})();
