// Sorelia Deck — sitio. © Kevin Gonzalez Maas y Kerin Gonzalez Maas. Todos los derechos reservados.
// Introducción, animaciones al desplazar, videos, puntos interactivos, crossfader entre modos y rueda armónica.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---------- Introducción (solo la primera vez en la sesión) ----------
  const intro = $('#intro');
  let seen = false;
  try { seen = sessionStorage.getItem('sd-intro') === '1'; } catch (_) { /* sin almacenamiento */ }
  const ready = () => root.classList.add('ready');
  if (!intro || seen || reduced) {
    intro && intro.classList.add('skip-now');
    requestAnimationFrame(ready);
  } else {
    try { sessionStorage.setItem('sd-intro', '1'); } catch (_) { /* nada */ }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      intro.classList.add('out');
      setTimeout(ready, 120);
    };
    setTimeout(finish, 1750);
    intro.addEventListener('click', finish);
  }

  // ---------- Barra, progreso y menú ----------
  const nav = $('#nav');
  const bar = $('#progressBar');
  const toggle = $('#navToggle');
  const menu = $('#menu');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 10);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (!nav.classList.contains('open')) {
      if (goingDown && y > 700) nav.classList.add('hidden');
      else if (goingUp || y < 700) nav.classList.remove('hidden');
    }
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    heroTilt();
  };
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    if (open) nav.classList.remove('hidden');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar el menú' : 'Abrir el menú');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false); });

  // Enlace activo según la sección visible.
  const links = new Map($$('.nav__links a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a]));
  const secObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.classList.remove('active'));
      const a = links.get(en.target.id);
      a && a.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); s && secObs.observe(s); });

  // ---------- Aparición al desplazar ----------
  const animObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); animObs.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  // Escalonar los hermanos que aparecen juntos (tarjetas, cifras, laboratorio).
  $$('.bento, .numbers__grid, .labs, .steps').forEach((g) => $$('[data-anim]', g).forEach((el, i) => el.style.setProperty('--d', `${(i % 4) * 0.08}s`)));
  $$('.hero [data-anim]').forEach((el, i) => el.style.setProperty('--d', `${0.25 + i * 0.1}s`));
  $$('[data-anim]').forEach((el) => {
    if (el.closest('.hero')) {
      // La portada aparece cuando termina la introducción.
      const go = () => el.classList.add('in');
      if (root.classList.contains('ready')) go();
      else new MutationObserver((_, o) => { if (root.classList.contains('ready')) { go(); o.disconnect(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });
    } else animObs.observe(el);
  });

  // ---------- Cifras que cuentan ----------
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      countObs.unobserve(en.target);
      const el = en.target;
      const to = Number(el.dataset.count);
      if (reduced) { el.textContent = to; return; }
      const t0 = performance.now();
      const dur = 1400;
      const step = (t) => {
        const k = clamp((t - t0) / dur, 0, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('.count').forEach((el) => countObs.observe(el));

  // ---------- Portada: pantalla que se endereza, tarjetas flotantes, botón magnético ----------
  const device = $('#heroDevice');
  function heroTilt() {
    if (!device || reduced) return;
    const t = clamp(1 - scrollY / (innerHeight * 0.55), 0, 1);
    device.style.setProperty('--tilt', t.toFixed(3));
  }
  heroTilt();

  const hero = $('.hero');
  if (finePointer && !reduced) {
    const floats = $$('.float');
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      floats.forEach((f) => {
        const d = Number(f.dataset.depth || 10);
        f.style.setProperty('--fx', `${(nx * d).toFixed(1)}px`);
        f.style.setProperty('--fy', `${(ny * d).toFixed(1)}px`);
      });
    });
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.3;
        b.style.transform = `translate(${x}px, ${y}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  // ---------- Portada: ondas de DJ dibujadas detrás del título ----------
  const cv = $('#heroWaves');
  if (cv) {
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, raf = 0, visible = true, offset = 0;
    // Amplitudes pseudoaleatorias con forma de bombo (siempre las mismas).
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const N = 1024;
    const ampA = new Float32Array(N), ampB = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const beat = Math.exp(-((i % 16) / 16) * 3.2);
      const sec = 0.55 + 0.45 * Math.sin(i / 90);
      ampA[i] = clamp((0.25 + 0.75 * beat) * sec * (0.55 + 0.45 * rnd()), 0.05, 1);
      ampB[i] = clamp((0.25 + 0.75 * Math.exp(-(((i + 6) % 16) / 16) * 3.2)) * (0.6 + 0.4 * Math.cos(i / 70)) * (0.55 + 0.45 * rnd()), 0.05, 1);
    }
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const band = (amp, cy, height, color, speed) => {
      const stepX = w < 700 ? 4 : 5;
      const count = Math.ceil(w / stepX) + 2;
      const start = Math.floor(offset * speed);
      const frac = (offset * speed) % 1;
      const grd = ctx.createLinearGradient(0, cy - height, 0, cy + height);
      grd.addColorStop(0, color[0]); grd.addColorStop(0.5, color[1]); grd.addColorStop(1, color[0]);
      ctx.fillStyle = grd;
      for (let i = 0; i < count; i++) {
        const a = amp[(start + i) % N];
        const x = (i - frac) * stepX;
        const bh = a * height;
        ctx.fillRect(x, cy - bh, stepX - 2, bh * 2);
      }
    };
    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = w < 700 ? 0.16 : 0.2;
      band(ampA, h * 0.30, Math.min(70, h * 0.07), ['rgba(34,211,238,0.15)', 'rgba(34,211,238,0.9)'], 1);
      band(ampB, h * 0.56, Math.min(60, h * 0.06), ['rgba(255,166,61,0.12)', 'rgba(255,166,61,0.85)'], 1.04);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(Math.round(w / 2), 0, 1, h * 0.75);
      ctx.globalAlpha = 1;
    }
    let last = 0;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 33) return; // ~30 cuadros por segundo bastan para el fondo
      offset += (t - last) / 1000 * 9 * (124 / 60) / 2;
      last = t;
      draw();
    };
    const start = () => { if (!raf && visible && !reduced && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(cv);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    addEventListener('resize', resize, { passive: true });
    resize();
    start();
  }

  // ---------- Video de la portada: solo corre cuando se ve ----------
  const heroVideo = $('#heroVideo');
  if (heroVideo) {
    if (reduced) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
    else {
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting) heroVideo.play().catch(() => {});
        else heroVideo.pause();
      }, { threshold: 0.15 }).observe(heroVideo);
    }
  }

  // ---------- Reproductor por capítulos ----------
  const player = $('#player');
  if (player) {
    const video = $('#playerVideo');
    const tabs = $$('[role="tab"]', player);
    const caption = $('#playerCaption');
    const btn = $('#playerToggle');
    let current = 0, inView = false, userPaused = reduced;
    const size = () => (innerWidth <= 760 ? 960 : 1600);
    const load = (i, autoplay) => {
      current = i;
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('.ch__bar i', t).style.setProperty('--v', k < i ? 1 : 0);
      });
      const name = tabs[i].dataset.video;
      video.poster = `assets/video/${name}-poster.webp`;
      video.src = `assets/video/${name}-${size()}.mp4`;
      caption.textContent = tabs[i].dataset.caption;
      if (autoplay && inView && !userPaused) video.play().catch(() => {});
      sync();
    };
    const sync = () => {
      player.classList.toggle('paused', video.paused);
      btn.setAttribute('aria-label', video.paused ? 'Reproducir el video' : 'Pausar el video');
    };
    video.addEventListener('timeupdate', () => {
      if (!video.duration) return;
      $('.ch__bar i', tabs[current]).style.setProperty('--v', (video.currentTime / video.duration).toFixed(3));
    });
    video.addEventListener('ended', () => load((current + 1) % tabs.length, true));
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { userPaused = false; load(i, true); });
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = (i + d + tabs.length) % tabs.length;
        tabs[n].focus();
        userPaused = false;
        load(n, true);
      });
    });
    btn.addEventListener('click', () => {
      if (video.paused) { userPaused = false; video.play().catch(() => {}); }
      else { userPaused = true; video.pause(); }
    });
    video.addEventListener('click', () => btn.click());
    new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (!video.src) load(0, false);
      if (inView && !userPaused) video.play().catch(() => {});
      else if (!inView) video.pause();
    }, { threshold: 0.35 }).observe(video);
  }

  // ---------- Puntos interactivos sobre la captura ----------
  const SPOTS = [
    { x: 66, y: 8.2, t: 'Ondas con letra', d: 'Graves, medios y agudos en color, la rejilla de compases y cada palabra de la letra en el momento en que se canta.' },
    { x: 32.4, y: 26.5, t: 'Tempo y tonalidad', d: 'BPM con dos decimales, tonalidad en notación armónica y el tiempo restante. El color del deck te dice cuál es cuál.' },
    { x: 10.8, y: 42, t: 'Plato con portada', d: 'Gira con la pista. Arrástralo con el ratón para hacer scratch o para empujar la mezcla cuando no está en sync.' },
    { x: 2.8, y: 51.5, t: 'SYNC y líder', d: 'Un toque y el deck se empareja al compás del líder. Con cuantizado, cada cue y loop cae exacto en el tiempo.' },
    { x: 27.5, y: 54, t: 'Hot cues y loops', d: 'Ocho puntos de salto con color y tiempo, loops de ½ a 32 tiempos, loop roll y SLIP para volver donde iba la canción.' },
    { x: 50, y: 44, t: 'Mezclador y master', d: 'Trim, EQ de 3 bandas, filtro y medidores por canal. En medio, el master con limitador y su medidor LUFS.' },
    { x: 54.2, y: 23.4, t: 'Pestaña SCRATCH', d: 'Cambia el mezclador por dos ondas verticales que bajan hacia la aguja, como en un tornamesa.' },
    { x: 10.5, y: 69.2, t: 'Efectos al ritmo', d: '4 unidades con 44 efectos. Eco, reverb y flanger se acomodan solos al tempo de la pista.' },
    { x: 33, y: 83, t: 'Biblioteca', d: 'Busca por título, artista o BPM, filtra con COMPATIBLES o CON LETRA y carga con doble clic en el deck que quieras.' },
  ];
  const hsWrap = $('#hotspots');
  if (hsWrap) {
    const title = $('#spotTitle'), text = $('#spotText'), idx = $('#spotIndex'), card = $('#spotCard');
    $('#spotTotal').textContent = String(SPOTS.length).padStart(2, '0');
    let active = 0, auto = null, touched = false;
    const btns = SPOTS.map((s, i) => {
      const b = document.createElement('button');
      b.className = 'hotspot';
      b.style.setProperty('--x', `${s.x}%`);
      b.style.setProperty('--y', `${s.y}%`);
      b.style.setProperty('--delay', `${(i % 5) * 0.35}s`);
      b.setAttribute('aria-label', s.t);
      b.innerHTML = '<span></span>';
      b.addEventListener('click', () => { touched = true; stopAuto(); show(i); });
      hsWrap.appendChild(b);
      return b;
    });
    const show = (i) => {
      active = (i + SPOTS.length) % SPOTS.length;
      btns.forEach((b, k) => { b.classList.toggle('active', k === active); b.setAttribute('aria-pressed', String(k === active)); });
      title.textContent = SPOTS[active].t;
      text.textContent = SPOTS[active].d;
      idx.textContent = String(active + 1).padStart(2, '0');
      card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
    };
    const stopAuto = () => { clearInterval(auto); auto = null; };
    $('#spotPrev').addEventListener('click', () => { touched = true; stopAuto(); show(active - 1); });
    $('#spotNext').addEventListener('click', () => { touched = true; stopAuto(); show(active + 1); });
    show(0);
    if (!reduced) {
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting && !touched && !auto) auto = setInterval(() => show(active + 1), 4200);
        else if (!en.isIntersecting) stopAuto();
      }, { threshold: 0.5 }).observe(hsWrap);
    }
  }

  // ---------- Crossfader entre el modo Club y el modo Biblioteca ----------
  const cmp = $('#compare');
  if (cmp) {
    const range = $('#compareRange');
    const frame = $('.compare__frame', cmp);
    const set = (v) => { v = clamp(v, 0, 100); cmp.style.setProperty('--pos', `${v}%`); range.value = v; };
    range.addEventListener('input', () => set(Number(range.value)));
    let drag = false;
    const fromEvent = (e) => { const r = frame.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    frame.addEventListener('pointerdown', (e) => { drag = true; frame.setPointerCapture(e.pointerId); fromEvent(e); });
    frame.addEventListener('pointermove', (e) => { if (drag) fromEvent(e); });
    frame.addEventListener('pointerup', () => { drag = false; });
    frame.addEventListener('pointercancel', () => { drag = false; });
    // Una pista al entrar: el crossfader va y viene una vez.
    if (!reduced) {
      const o = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        o.disconnect();
        const t0 = performance.now();
        const step = (t) => {
          if (drag) return;
          const k = clamp((t - t0) / 2200, 0, 1);
          set(50 + Math.sin(k * Math.PI * 2) * 28 * (1 - k * 0.2) * (k < 1 ? 1 : 0));
          if (k < 1) requestAnimationFrame(step);
        };
        setTimeout(() => requestAnimationFrame(step), 500);
      }, { threshold: 0.6 });
      o.observe(frame);
    }
  }

  // ---------- Inclinación y foco de luz que siguen al puntero ----------
  if (finePointer && !reduced) {
    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--rx', `${((px - 0.5) * 7).toFixed(2)}deg`);
        el.style.setProperty('--ry', `${((0.5 - py) * 6).toFixed(2)}deg`);
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    $$('.spot').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // ---------- Rueda armónica ----------
  const wheel = $('#wheel');
  if (wheel) {
    const NAMES = {
      A: ['La♭ menor', 'Mi♭ menor', 'Si♭ menor', 'Fa menor', 'Do menor', 'Sol menor', 'Re menor', 'La menor', 'Mi menor', 'Si menor', 'Fa♯ menor', 'Re♭ menor'],
      B: ['Si mayor', 'Fa♯ mayor', 'Re♭ mayor', 'La♭ mayor', 'Mi♭ mayor', 'Si♭ mayor', 'Fa mayor', 'Do mayor', 'Sol mayor', 'Re mayor', 'La mayor', 'Mi mayor'],
    };
    const color = (n, l) => `hsl(${(170 + (n - 1) * 30) % 360} ${l === 'B' ? 78 : 70}% ${l === 'B' ? 62 : 54}%)`;
    // Biblioteca de demostración: títulos y artistas inventados.
    const TITLES = ['Arena Fina', 'Sal y Limón', 'Cometa', 'Horizonte', 'Neón Lento', 'Agua Viva', 'Medianoche', 'Volcán', 'Espejo', 'Satélite', 'Selva', 'Cristal',
      'Ruta 9', 'Papel y Tinta', 'Camino al Mar', 'Carretera Sola', 'Esquina Caliente', 'Te Busco', 'Ventana Abierta', 'Río de Noche', 'La Luna Azul', 'Mi Pueblo Querido', 'Calor de Verano', 'Ola Grande'];
    const ARTISTS = ['Aurora Sur', 'Ciudad Norte', 'Kora', 'Vértice', 'DJ Marea', 'Mar de Fondo', 'Los Faroles'];
    const TRACKS = [
      ['Luces del Centro', 'Ciudad Norte', 6, 'A', 124], ['Noche Clara', 'Aurora Sur', 6, 'A', 125], ['Kilómetro 12', 'Aurora Sur', 6, 'A', 127],
      ['Brisa', 'Ciudad Norte', 6, 'B', 126], ['Pulso Dorado', 'Ciudad Norte', 6, 'B', 126], ['Faro', 'Vértice', 7, 'A', 123], ['Antena', 'Kora', 5, 'A', 121], ['Marea Alta', 'DJ Marea', 5, 'A', 122],
    ];
    TITLES.forEach((t, i) => TRACKS.push([t, ARTISTS[i % ARTISTS.length], (i % 12) + 1, i < 12 ? 'A' : 'B', 112 + ((i * 7) % 17)]));

    const NS = 'http://www.w3.org/2000/svg';
    const arc = (r1, r2, a0, a1) => {
      const p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
      return `M${p(r2, a0)} A${r2} ${r2} 0 0 1 ${p(r2, a1)} L${p(r1, a1)} A${r1} ${r1} 0 0 0 ${p(r1, a0)} Z`;
    };
    const segs = [];
    ['B', 'A'].forEach((l) => {
      const [r1, r2] = l === 'B' ? [104, 154] : [52, 102];
      for (let n = 1; n <= 12; n++) {
        const mid = ((n - 1) * 30 - 90) * Math.PI / 180;
        const a0 = mid - Math.PI / 12, a1 = mid + Math.PI / 12;
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'seg');
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', `${n}${l}, ${NAMES[l][n - 1]}`);
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('d', arc(r1, r2, a0, a1));
        path.setAttribute('fill', color(n, l));
        const tx = document.createElementNS(NS, 'text');
        const rm = (r1 + r2) / 2;
        tx.setAttribute('x', (rm * Math.cos(mid)).toFixed(1));
        tx.setAttribute('y', (rm * Math.sin(mid)).toFixed(1));
        tx.textContent = `${n}${l}`;
        g.append(path, tx);
        wheel.appendChild(g);
        const seg = { n, l, g };
        segs.push(seg);
        g.addEventListener('click', () => pick(n, l));
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n, l); } });
      }
    });
    const wrap = (n) => ((n - 1 + 12) % 12) + 1;
    const list = $('#matches');
    function pick(n, l) {
      const other = l === 'A' ? 'B' : 'A';
      const rel = [
        [n, l, 'Misma tonalidad'], [wrap(n + 1), l, 'Sube la energía'], [wrap(n - 1), l, 'Baja la energía'],
        [n, other, l === 'A' ? 'Relativa mayor' : 'Relativa menor'],
      ];
      segs.forEach((s) => {
        s.g.classList.toggle('sel', s.n === n && s.l === l);
        s.g.classList.toggle('on', rel.some(([rn, rl]) => rn === s.n && rl === s.l));
        s.g.setAttribute('aria-pressed', String(s.n === n && s.l === l));
      });
      $('#wheelKey').textContent = `${n}${l}`;
      $('#wheelName').textContent = NAMES[l][n - 1];
      // Una de cada relación primero, luego el resto: así se ven todas las opciones.
      const groups = rel.map(([rn, rl, why]) => TRACKS.filter((t) => t[2] === rn && t[3] === rl).map((t) => [t, why]));
      const found = [];
      for (let k = 0; found.length < 5 && k < 4; k++) groups.forEach((g) => { if (g[k] && found.length < 5) found.push(g[k]); });
      list.innerHTML = '';
      found.forEach(([t, why]) => {
        const li = document.createElement('li');
        li.innerHTML = `<span class="k" style="background:${color(t[2], t[3])}">${t[2]}${t[3]}</span><span class="t">${t[0]}<small>${t[1]} · ${t[4]} BPM</small></span><span class="r">${why}</span>`;
        list.appendChild(li);
      });
    }
    pick(6, 'A');
  }

  // ---------- Aro de 7 días: un segmento por día que se enciende en orden ----------
  const ring = $('#daysRing');
  if (ring) {
    const NS = 'http://www.w3.org/2000/svg';
    ring.innerHTML = '';
    // Un color sólido por día: de cian (día 1) a ámbar (día 7), pasando por el verde y el dorado de la app.
    const STOPS = [[34, 211, 238], [46, 229, 157], [255, 208, 138], [255, 166, 61]];
    const dayColor = (k) => {
      const x = k * (STOPS.length - 1), i = Math.min(Math.floor(x), STOPS.length - 2), f = x - i;
      return STOPS[i].map((c, n) => Math.round(c + (STOPS[i + 1][n] - c) * f)).join(',');
    };
    const R = 108, gap = 0.16, segs = [];
    const track = document.createElementNS(NS, 'circle');
    track.setAttribute('r', R); track.setAttribute('class', 'track');
    ring.appendChild(track);
    for (let d = 0; d < 7; d++) {
      const a0 = (d / 7) * Math.PI * 2 + gap / 2, a1 = ((d + 1) / 7) * Math.PI * 2 - gap / 2;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${(R * Math.cos(a0)).toFixed(2)} ${(R * Math.sin(a0)).toFixed(2)} A${R} ${R} 0 0 1 ${(R * Math.cos(a1)).toFixed(2)} ${(R * Math.sin(a1)).toFixed(2)}`);
      p.setAttribute('class', 'seg');
      p.style.transitionDelay = `${0.15 + d * 0.16}s`;
      const rgb = dayColor(d / 6);
      p.style.setProperty('--sc', `rgb(${rgb})`);
      p.style.setProperty('--sg', `rgba(${rgb},0.6)`);
      p.style.setProperty('--pd', `${d * 0.14}s`);
      ring.appendChild(p);
      segs.push(p);
      const am = (a0 + a1) / 2, t = document.createElementNS(NS, 'text');
      t.setAttribute('class', 'tick');
      t.setAttribute('x', ((R + 22) * Math.cos(am)).toFixed(1));
      t.setAttribute('y', ((R + 22) * Math.sin(am)).toFixed(1));
      t.setAttribute('transform', `rotate(90 ${((R + 22) * Math.cos(am)).toFixed(1)} ${((R + 22) * Math.sin(am)).toFixed(1)})`);
      t.textContent = `D${d + 1}`;
      ring.appendChild(t);
    }
    const light = () => segs.forEach((p) => p.classList.add('on'));
    // Una luz recorre D1 → D7: la primera justo después de encender los días (o al volver a la
    // sección), luego cada 4.5 s; solo mientras el aro se ve.
    let timer = 0, first = 0, lit = false;
    const pulse = () => {
      segs.forEach((p) => p.classList.remove('pulse'));
      void ring.getBoundingClientRect();
      segs.forEach((p) => p.classList.add('pulse'));
    };
    if (reduced) light();
    else {
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting) {
          if (timer || first) return;
          const wait = lit ? 250 : 1700;
          if (!lit) { lit = true; light(); }
          first = setTimeout(() => { first = 0; pulse(); timer = setInterval(pulse, 4500); }, wait);
        } else { clearTimeout(first); clearInterval(timer); first = 0; timer = 0; }
      }, { threshold: 0.4 }).observe(ring);
    }
  }

  // ---------- Varios ----------
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', heroTilt, { passive: true });
  onScroll();
})();
