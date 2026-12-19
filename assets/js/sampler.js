// Sorelia Deck — sitio. © Kevin Gonzalez Maas y Kerin Gonzalez Maas. Todos los derechos reservados.
// Sampler de demostración: los 8 sonidos se sintetizan al momento con Web Audio. No suena nada hasta tocar un pad.
(() => {
  'use strict';
  const pads = document.getElementById('pads');
  const scope = document.getElementById('scope');
  if (!pads || !scope) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { pads.closest('.lab').querySelector('.lab__note').textContent = 'Tu navegador no permite audio en esta página.'; return; }

  let ctx = null, master = null, analyser = null, noiseBuf = null, raf = 0;
  const sctx = scope.getContext('2d');

  function init() {
    if (ctx) return;
    ctx = new AC();
    // Cadena del master: compresor suave como protección y medidor para el osciloscopio.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 6; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
    master = ctx.createGain();
    master.gain.value = 0.55;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    master.connect(comp).connect(analyser).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const env = (g, t, a, peak, dec, sus = 0.0001) => {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(sus, t + a + dec);
  };
  const osc = (type, f, t, dur, out) => {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(out); o.start(t); o.stop(t + dur + 0.05);
    return o;
  };
  const noise = (t, dur, out) => {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.connect(out); s.start(t); s.stop(t + dur + 0.05);
    return s;
  };
  const gain = (to = master) => { const g = ctx.createGain(); g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };

  const SOUNDS = {
    bocina(t) { // tres pulsos de un acorde metálico
      [0, 0.16, 0.32].forEach((o, k) => {
        const g = gain(); const len = k === 2 ? 0.55 : 0.12;
        const f = filter('lowpass', 2600, 1.2, g);
        env(g, t + o, 0.01, 0.32, len);
        [466, 470, 587, 698].forEach((fr) => osc('sawtooth', fr, t + o, len + 0.05, f));
      });
    },
    sirena(t) { // barrido que sube y baja
      const g = gain(); env(g, t, 0.05, 0.22, 1.5);
      const o = osc('square', 700, t, 1.6, filter('lowpass', 3000, 0.8, g));
      for (let i = 0; i < 4; i++) { o.frequency.linearRampToValueAtTime(1300, t + i * 0.4 + 0.2); o.frequency.linearRampToValueAtTime(700, t + i * 0.4 + 0.4); }
    },
    laser(t) {
      [0, 0.12].forEach((o) => {
        const g = gain(); env(g, t + o, 0.003, 0.28, 0.28);
        const s = osc('square', 2400, t + o, 0.3, filter('lowpass', 5000, 3, g));
        s.frequency.exponentialRampToValueAtTime(120, t + o + 0.28);
      });
    },
    impacto(t) {
      const g = gain(); env(g, t, 0.002, 0.9, 1.1);
      const s = osc('sine', 140, t, 1.2, g); s.frequency.exponentialRampToValueAtTime(32, t + 1);
      const gn = gain(); env(gn, t, 0.002, 0.5, 0.7);
      noise(t, 0.8, filter('lowpass', 1800, 0.7, gn));
    },
    subida(t) { // ruido que sube de tono durante dos segundos
      const g = gain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.05);
      const bp = filter('bandpass', 300, 4, g); bp.frequency.exponentialRampToValueAtTime(7000, t + 1.9);
      noise(t, 2.1, bp);
      const go = gain(); go.gain.setValueAtTime(0.0001, t); go.gain.exponentialRampToValueAtTime(0.08, t + 1.8); go.gain.exponentialRampToValueAtTime(0.0001, t + 2.05);
      const o = osc('sawtooth', 110, t, 2.1, filter('lowpass', 2500, 1, go)); o.frequency.exponentialRampToValueAtTime(880, t + 1.9);
    },
    bombo(t) {
      const g = gain(); env(g, t, 0.002, 1, 0.45);
      const s = osc('sine', 160, t, 0.5, g); s.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      const c = gain(); env(c, t, 0.001, 0.25, 0.02);
      noise(t, 0.03, filter('highpass', 3000, 0.7, c));
    },
    palmada(t) {
      [0, 0.012, 0.024].forEach((o, k) => {
        const g = gain(); env(g, t + o, 0.001, 0.5, k === 2 ? 0.18 : 0.012);
        noise(t + o, 0.22, filter('bandpass', 1300, 1.4, g));
      });
    },
    platillo(t) {
      const g = gain(); env(g, t, 0.002, 0.32, 1.6);
      noise(t, 1.7, filter('highpass', 7000, 0.6, g));
      const g2 = gain(); env(g2, t, 0.002, 0.12, 0.9);
      [3150, 4720, 6300].forEach((f) => osc('square', f, t, 1, filter('highpass', 6000, 0.5, g2)));
    },
  };

  function drawScope() {
    const w = scope.clientWidth, h = scope.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (scope.width !== Math.round(w * dpr)) { scope.width = Math.round(w * dpr); scope.height = Math.round(h * dpr); }
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, w, h);
    const data = new Uint8Array(analyser ? analyser.fftSize : 2);
    let energy = 0;
    if (analyser) analyser.getByteTimeDomainData(data); else data.fill(128);
    const grd = sctx.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, '#22d3ee'); grd.addColorStop(0.6, '#ffd08a'); grd.addColorStop(1, '#ffa63d');
    sctx.strokeStyle = grd; sctx.lineWidth = 2; sctx.shadowColor = 'rgba(34,211,238,.7)'; sctx.shadowBlur = 8;
    sctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] - 128) / 128; energy += v * v;
      const x = (i / (data.length - 1)) * w, y = h / 2 + v * h * 0.42;
      i ? sctx.lineTo(x, y) : sctx.moveTo(x, y);
    }
    sctx.stroke();
    return energy / data.length;
  }
  let quiet = 0;
  const loop = () => {
    const e = drawScope();
    quiet = e < 0.00002 ? quiet + 1 : 0;
    if (quiet > 90) { raf = 0; drawScope(); return; } // se apaga solo tras ~1.5 s de silencio
    raf = requestAnimationFrame(loop);
  };

  function hit(pad) {
    init();
    if (ctx.state === 'suspended') ctx.resume();
    const fn = SOUNDS[pad.dataset.sound];
    if (fn) fn(ctx.currentTime + 0.005);
    pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit');
    clearTimeout(pad._t); pad._t = setTimeout(() => pad.classList.remove('hit'), 160);
    if (!raf) { quiet = 0; raf = requestAnimationFrame(loop); }
  }

  const list = [...pads.querySelectorAll('.pad')];
  list.forEach((p) => p.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(p); }));
  list.forEach((p) => p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(p); } }));
  // Teclas 1 a 8 cuando el laboratorio está a la vista y no se escribe en un campo.
  let labVisible = false;
  new IntersectionObserver(([en]) => { labVisible = en.isIntersecting; }, { threshold: 0.3 }).observe(pads);
  addEventListener('keydown', (e) => {
    if (!labVisible || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 8) hit(list[n - 1]);
  });
  addEventListener('resize', () => { if (!raf) drawScope(); }, { passive: true });
  drawScope();
})();
