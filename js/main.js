/* Portfolio — Mateo Drault */
(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mulberry = (a) => () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------------------------------------------------------
     1. Texto dividido (letras y palabras que suben)
     --------------------------------------------------------- */
  function splitChars() {
    $$('[data-chars]').forEach((el) => {
      const text = el.textContent;
      el.textContent = '';
      let i = 0;
      for (const c of text) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--i', i++);
        s.textContent = c === ' ' ? ' ' : c;
        el.appendChild(s);
      }
    });
  }
  function splitWords() {
    $$('[data-split]').forEach((el) => {
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      el.setAttribute('aria-label', words.join(' '));
      words.forEach((w, i) => {
        const o = document.createElement('span'); o.className = 'w'; o.setAttribute('aria-hidden', 'true');
        const n = document.createElement('span'); n.className = 'wi'; n.style.setProperty('--i', i); n.textContent = w;
        o.appendChild(n); el.appendChild(o); el.appendChild(document.createTextNode(' '));
      });
    });
    // frase que se va "encendiendo" con el scroll
    $$('[data-scrub]').forEach((el) => {
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach((w) => {
        const s = document.createElement('span'); s.className = 'sw'; s.textContent = w;
        el.appendChild(s); el.appendChild(document.createTextNode(' '));
      });
    });
  }

  /* ---------------------------------------------------------
     2. Telarañas: redes de hebras con agujeros ovalados
        (se dibujan una vez y se mueven con CSS + parallax)
     --------------------------------------------------------- */
  function drawLattice(canvas, size, seed, theme) {
    // Forma simple y suave: una masa orgánica con unos pocos agujeros ovalados de bordes irregulares,
    // con degradado, brillo y un borde de vidrio. Se dibuja una sola vez.
    const rnd = mulberry(seed);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = canvas.height = Math.round(size * dpr);
    const g = canvas.getContext('2d');
    g.scale(dpr, dpr);
    g.lineJoin = 'round';
    const dark = theme === 'dark';
    const TAU = Math.PI * 2;
    const cx = size / 2, cy = size / 2, R0 = size * 0.4;
    const ph = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
    const R = (a) => R0 * (1 + 0.1 * Math.sin(2 * a + ph[0]) + 0.07 * Math.sin(3 * a + ph[1]) + 0.035 * Math.sin(5 * a + ph[2]));

    const body = new Path2D();
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * TAU, r = R(a);
      const X = cx + Math.cos(a) * r, Y = cy + Math.sin(a) * r;
      i ? body.lineTo(X, Y) : body.moveTo(X, Y);
    }
    body.closePath();

    // cuerpo: degradado y un brillo suave arriba a la izquierda
    const gr = g.createLinearGradient(cx - R0, cy - R0, cx + R0, cy + R0);
    if (dark) { gr.addColorStop(0, '#5C93CC'); gr.addColorStop(0.5, '#25507F'); gr.addColorStop(1, '#0C2444'); }
    else { gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.45, '#DDF2EE'); gr.addColorStop(1, '#A9D8D0'); }
    g.fillStyle = gr; g.fill(body);
    const hl = g.createRadialGradient(cx - R0 * 0.4, cy - R0 * 0.45, 0, cx, cy, R0 * 1.2);
    hl.addColorStop(0, dark ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.9)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fill(body);

    // agujeros: pocos, de distinto tamaño, con el borde un poco irregular
    const holes = [];
    const gap = size * 0.03;
    const sizes = [];
    for (let i = 0; i < 26; i++) sizes.push(size * (0.035 + Math.pow(rnd(), 1.6) * 0.1));
    sizes.sort((a, b) => b - a);
    for (const base of sizes) {
      for (let t = 0; t < 200; t++) {
        const a = rnd() * TAU, d = Math.sqrt(rnd());
        const r = R(a) * 0.9 * d;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        const rx = base * (1 + rnd() * 0.45), ry = base * (0.62 + rnd() * 0.28);
        const re = ((rx + ry) / 2) * 1.1;
        if (Math.hypot(x - cx, y - cy) + re > R(a) * 0.97) continue;
        if (holes.some((h) => Math.hypot(h.x - x, h.y - y) < h.re + re + gap)) continue;
        holes.push({ x, y, rx, ry, re, rot: rnd() * Math.PI, q0: rnd() * TAU, q1: rnd() * TAU });
        break;
      }
    }
    const holePath = (h) => {
      const p = new Path2D();
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * TAU;
        const w = 1 + 0.045 * Math.sin(2 * t + h.q0) + 0.035 * Math.sin(3 * t + h.q1);
        const px = Math.cos(t) * h.rx * w, py = Math.sin(t) * h.ry * w;
        const X = h.x + px * Math.cos(h.rot) - py * Math.sin(h.rot);
        const Y = h.y + px * Math.sin(h.rot) + py * Math.cos(h.rot);
        i ? p.lineTo(X, Y) : p.moveTo(X, Y);
      }
      p.closePath();
      return p;
    };
    const paths = holes.map(holePath);
    g.globalCompositeOperation = 'destination-out';
    for (const p of paths) g.fill(p);
    g.globalCompositeOperation = 'source-over';

    // borde de vidrio: luz arriba a la izquierda y sombra suave abajo a la derecha
    holes.forEach((h, i) => {
      const lg = g.createLinearGradient(h.x - h.rx, h.y - h.rx, h.x + h.rx, h.y + h.rx);
      lg.addColorStop(0, dark ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,1)');
      lg.addColorStop(1, dark ? 'rgba(80,200,245,.55)' : 'rgba(40,150,138,.3)');
      g.save();
      g.shadowColor = dark ? 'rgba(80,200,245,.5)' : 'rgba(30,120,115,.3)'; g.shadowBlur = size * 0.012;
      g.lineWidth = Math.max(2, Math.min(h.rx, h.ry) * 0.06);
      g.strokeStyle = lg; g.stroke(paths[i]);
      g.restore();
    });
    g.lineWidth = 2.5;
    g.strokeStyle = dark ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.95)';
    g.stroke(body);
  }

  const lattices = [];
  function initLattices() {
    $$('.lattice').forEach((el) => {
      const canvas = document.createElement('canvas');
      el.appendChild(canvas);
      const size = parseInt(el.dataset.size, 10) || 900;
      drawLattice(canvas, size, parseInt(el.dataset.seed, 10) || 1, el.dataset.lattice);
      lattices.push({ el, speed: parseFloat(el.dataset.speed) || 0 });
    });
  }

  /* ---------------------------------------------------------
     3. Trama hexagonal (fondo de los capítulos)
     --------------------------------------------------------- */
  function initHexGrid() {
    const r = 56, w = Math.sqrt(3) * r;
    let d = '';
    for (let row = 0; row * 1.5 * r < 1500 + r; row++) {
      for (let col = -1; col * w < 2400 + w; col++) {
        const cx = col * w + (row & 1 ? w / 2 : 0), cy = row * 1.5 * r;
        const p = [0, 1, 2, 3, 4, 5].map((i) => {
          const a = (Math.PI / 180) * (60 * i - 30);
          return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
        });
        d += 'M' + p.join('L') + 'Z';
      }
    }
    const svg = `<svg viewBox="0 0 2400 1500" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><path d="${d}" fill="none" stroke="#C2A15B" stroke-width="1"/></svg>`;
    $$('.hexgrid').forEach((h) => { h.innerHTML = svg; });
  }

  /* ---------------------------------------------------------
     4. Scroll suave (Lenis, si cargó) y anclas
     --------------------------------------------------------- */
  let lenis = null;
  function initSmooth() {
    if (reduced || typeof window.Lenis !== 'function') return;
    try {
      lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 0.95 });
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
      lenis.on('scroll', onScroll);
    } catch (e) { lenis = null; }
  }
  function initAnchors() {
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        const t = id.length > 1 ? $(id) : null;
        if (!t) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(t, { duration: 1.6, easing: (x) => 1 - Math.pow(1 - x, 4) });
        else t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------------------------------------------------------
     5. Bucle de scroll: progreso, tema, parallax, escenas,
        galerías horizontales, frase encendida y pasos
     --------------------------------------------------------- */
  const progress = $('#progress'), nav = $('#nav'), rail = $('#rail'), cursor = $('#cursor');
  const sysLists = $$('.systems').map((el) => ({ el, items: $$('.sys', el) }));
  const themed = $$('[data-theme]');
  const railLinks = $$('a', rail);
  const scenes = $$('[data-scene]');
  const scrubs = $$('[data-scrub]').map((el) => ({ el, words: $$('.sw', el) }));
  const stepsEls = $$('[data-steps]').map((el) => ({ el, items: $$('.step', el) }));
  const hscrolls = $$('[data-hscroll]').map((el) => ({ el, track: $('.hscroll__track', el), bar: $('.hscroll__bar span', el), dist: 0 }));

  function measureHscroll() {
    hscrolls.forEach((h) => {
      h.dist = Math.max(0, h.track.scrollWidth - window.innerWidth);
      h.el.style.height = `${h.dist + window.innerHeight * 1.05}px`;
    });
  }

  let ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function update() {
    ticking = false;
    const y = window.scrollY, vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    progress.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
    nav.classList.toggle('is-scrolled', y > 24);

    // tema (claro/oscuro) según la sección bajo la barra
    let theme = 'light', activeId = null;
    const diag = window.innerWidth * (window.innerWidth <= 980 ? 0.09 : 0.06);
    themed.forEach((s) => {
      const r = s.getBoundingClientRect();
      const top = s.classList.contains('chapter') ? r.top + diag * 0.5 : r.top;
      if (top <= 56 && r.bottom > 56) theme = s.dataset.theme;
      if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) activeId = s.id;
    });
    const dark = theme === 'dark';
    nav.classList.toggle('is-dark', dark);
    rail.classList.toggle('is-dark', dark);
    if (cursor) cursor.classList.toggle('is-dark', dark);
    railLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${activeId}`));

    // parallax de las telarañas
    lattices.forEach((l) => {
      const r = l.el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      l.el.style.transform = `translate3d(0, ${(((r.top + r.height / 2) - vh / 2) * l.speed).toFixed(1)}px, 0)`;
    });

    updateHills(vh);

    // escenas de entrada de cada capítulo
    scenes.forEach((s) => {
      const r = s.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const sp = clamp(-r.top / (r.height - vh), 0, 1);
      s.style.setProperty('--p', sp.toFixed(4));
      if (s.classList.contains('scene--slash')) {            // corte de katana
        // rápido: el tajo se dibuja casi enseguida y las mitades se separan en poco scroll
        const cut = clamp((sp - 0.16) / 0.26, 0, 1);
        s.style.setProperty('--draw', clamp((sp - 0.06) / 0.06, 0, 1).toFixed(3));
        s.style.setProperty('--cut', (cut * cut * (3 - 2 * cut)).toFixed(3));
        s.style.setProperty('--flash', (Math.max(0, 1 - Math.abs(sp - 0.135) / 0.03) * 0.85).toFixed(3));
      }
    });

    // galerías que avanzan hacia el costado
    hscrolls.forEach((h) => {
      const r = h.el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const p = clamp(-r.top / (r.height - vh), 0, 1);
      h.track.style.transform = `translate3d(${(-p * h.dist).toFixed(1)}px, 0, 0)`;
      h.bar.style.transform = `scaleX(${p.toFixed(4)})`;
    });

    // "Mi parte": se despliega el ítem que va pasando por la mitad de la pantalla
    sysLists.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      let best = 0;
      s.items.forEach((it, i) => { if (it.getBoundingClientRect().top <= vh * 0.6) best = i; });
      s.items.forEach((it, i) => it.classList.toggle('on', i === best));
    });

    // frase que se enciende palabra por palabra
    scrubs.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.25), 0, 1);
      const n = s.words.length;
      s.words.forEach((w, i) => {
        const v = clamp((p * (n + 6) - i) / 6, 0, 1);
        w.style.setProperty('--p', v.toFixed(3));
      });
    });

    // pasos de "cómo funciona"
    stepsEls.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = clamp((vh * 0.85 - r.top) / (vh * 0.55), 0, 1);
      s.el.style.setProperty('--p', p.toFixed(3));
      s.items.forEach((it, i) => it.classList.toggle('on', p > i / s.items.length + 0.05));
    });
  }

  /* ---------------------------------------------------------
     6. Aparición al entrar en pantalla (y contadores)
     --------------------------------------------------------- */
  function countUp(el) {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const fmt = (v) => v.toLocaleString('es-AR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suffix;
    if (reduced) { el.textContent = fmt(end); return; }
    const t0 = performance.now(), dur = 1800;
    const step = (now) => {
      const t = clamp((now - t0) / dur, 0, 1);
      el.textContent = fmt(end * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  let startHero = () => {};
  function initReveal() {
    const targets = $$('.reveal, [data-split], [data-chars]:not(.hero [data-chars]), .edge, .pillar, [data-lock], .wipe, .sticker');
    const counters = $$('[data-count]');
    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-in'));
      counters.forEach(countUp);
      $$('.hero [data-chars]').forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        if (en.target.matches('[data-count]')) countUp(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    targets.forEach((el) => io.observe(el));
    counters.forEach((el) => io.observe(el));
    // el título del inicio entra cuando termina la pantalla de carga
    startHero = () => $$('.hero [data-chars]').forEach((el, i) => {
      $$('.ch', el).forEach((c) => c.style.setProperty('--d', `${120 + i * 260}ms`));
      el.classList.add('is-in');
    });
  }

  /* ---------------------------------------------------------
     7. Cursor propio y botones magnéticos
     --------------------------------------------------------- */
  // recuadros de detección: la confianza va cambiando sola, como si siguiera detectando
  function initLocks() {
    const els = $$('[data-lock]');
    if (!els.length || reduced) return;
    els.forEach((el) => { el.dataset.lockName = el.dataset.lock.replace(/\s*[\d.,]+\s*%\s*$/, ''); });
    const tick = () => {
      const vh = window.innerHeight;
      els.forEach((el) => {
        if (!el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh || Math.random() < 0.35) return;
        const v = 93 + Math.random() * 6.8;
        const txt = Math.random() < 0.5 ? Math.round(v).toString() : v.toFixed(1).replace('.', ',');
        el.dataset.lock = `${el.dataset.lockName} ${txt} %`;
      });
      setTimeout(tick, 650 + Math.random() * 500);
    };
    tick();
  }
  function initCursor() {
    if (!finePointer || reduced) return;
    let tx = -100, ty = -100, x = -100, y = -100;
    window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; cursor.classList.add('is-on'); });
    document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
    const tick = () => {
      x = lerp(x, tx, 0.2); y = lerp(y, ty, 0.2);
      cursor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      requestAnimationFrame(tick);
    };
    tick();
    document.addEventListener('pointerover', (e) => {
      cursor.classList.toggle('is-hover', !!e.target.closest('a, button, [data-magnetic]'));
    });
  }
  function initMagnetic() {
    if (!finePointer || reduced) return;
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------
     8. Palabras que rotan en el inicio
     --------------------------------------------------------- */
  function initRotator() {
    const el = $('#rotator');
    if (!el || reduced) return;
    const words = ['curioso', 'técnico', 'competitivo', 'amante de las aves'];
    let i = 0;
    setInterval(() => { i = (i + 1) % words.length; scrambleTo(el, words[i]); }, 2800);
  }
  // el texto se "decodifica": letras al azar que van quedando en su lugar
  const GLYPHS = '01<>/{}[]=+*#';
  function scrambleTo(el, text, dur = 700) {
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / dur, 0, 1);
      let s = '';
      for (let k = 0; k < text.length; k++) s += text[k] === ' ' || k < text.length * p ? text[k] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      el.textContent = s;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------
     9. Visor de imágenes
     --------------------------------------------------------- */
  function initLightbox() {
    const shots = $$('.shot, .bird, .memory');
    const dlg = $('#lightbox');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    const img = $('#lightbox-img'), cap = $('#lightbox-cap');
    let group = [], idx = 0;
    const show = (i) => {
      idx = (i + group.length) % group.length;
      const s = group[idx];
      img.src = s.dataset.full;
      img.alt = $('img', s)?.alt || '';
      cap.textContent = s.dataset.caption || '';
    };
    shots.forEach((s) => s.addEventListener('click', () => {
      group = shots.filter((o) => o.dataset.group === s.dataset.group);
      show(group.indexOf(s));
      dlg.showModal();
      if (lenis) lenis.stop();
    }));
    dlg.addEventListener('close', () => { if (lenis) lenis.start(); });
    $('#lb-prev').addEventListener('click', () => show(idx - 1));
    $('#lb-next').addEventListener('click', () => show(idx + 1));
    $('#lb-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ---------------------------------------------------------
     10. Mapa de Tierra del Fuego (Leaflet + mosaicos de CARTO/OpenStreetMap)
         Arranca mostrando Sudamérica y "viaja" hasta el extremo sur al aparecer.
     --------------------------------------------------------- */
  function initMap() {
    const el = $('#map');
    if (!el || typeof window.L === 'undefined') return;
    const L = window.L;
    const map = L.map(el, {
      zoomControl: false, scrollWheelZoom: false, dragging: false, doubleClickZoom: false,
      touchZoom: false, boxZoom: false, keyboard: false, zoomSnap: 1,
    }).setView([-27, -62], 3);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16,
      attribution: 'Tiles &copy; <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> &mdash; Esri, DeLorme, NAVTEQ',
    }).addTo(map);
    const spot = [-54.4, -67.7];
    L.marker(spot, {
      interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'pin', html: '<span class="pin__ring"></span><span class="pin__dot"></span>', iconSize: [24, 24], iconAnchor: [12, 12] }),
    }).addTo(map);
    L.tooltip({ permanent: true, direction: 'right', offset: [14, 0], className: 'pin-label' })
      .setLatLng(spot).setContent('Tierra del Fuego').addTo(map);

    // recorrido de Buenos Aires a Tierra del Fuego, con un pajarito que vuela y aterriza
    const ba = [-34.6, -58.4];
    L.marker(ba, { interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: '<span class="route-dot"></span>', iconSize: [10, 10], iconAnchor: [5, 5] }) }).addTo(map);
    L.tooltip({ permanent: true, direction: 'right', offset: [8, 0], className: 'route-label' }).setLatLng(ba).setContent('Buenos Aires').addTo(map);
    const N = 80, arc = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      arc.push([lerp(ba[0], spot[0], t), lerp(ba[1], spot[1], t) - Math.sin(t * Math.PI) * 3.2]);
    }
    const line = L.polyline([], { color: '#0E8C7F', weight: 2.5, opacity: 0.9, dashArray: '1 9', lineCap: 'round', interactive: false }).addTo(map);
    const bird = L.marker(ba, {
      interactive: false, keyboard: false, zIndexOffset: 1000,
      icon: L.divIcon({ className: 'mapbird', html: '<svg viewBox="0 0 34 22"><path d="M2 13 Q9 3 17 12 Q25 3 32 13"/></svg>', iconSize: [34, 22], iconAnchor: [17, 24] }),
    });
    const land = () => {
      line.setLatLngs(arc); bird.setLatLng(spot).addTo(map);
      bird.getElement()?.classList.add('landed');
    };
    const fly = () => {
      bird.addTo(map);
      const t0 = performance.now(), dur = 3000;
      const step = (now) => {
        const t = clamp((now - t0) / dur, 0, 1), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const f = e * N, k = Math.floor(f), r = f - k;
        const a = arc[k], b = arc[Math.min(k + 1, N)];
        const head = [lerp(a[0], b[0], r), lerp(a[1], b[1], r)];
        line.setLatLngs(arc.slice(0, k + 1).concat([head]));
        bird.setLatLng(head);
        if (t < 1) requestAnimationFrame(step);
        else { land(); setTimeout(() => map.flyTo([-53.9, -67.7], 6, { duration: 2.8, easeLinearity: 0.2 }), 700); }
      };
      requestAnimationFrame(step);
    };

    new IntersectionObserver((entries, io) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      map.invalidateSize();
      const bounds = L.latLngBounds([ba, spot]).pad(0.25);
      if (reduced) { map.fitBounds(bounds); land(); return; }
      setTimeout(() => {
        map.once('moveend', fly);
        map.flyToBounds(bounds, { duration: 1.8 });
      }, 500);
    }, { threshold: 0.45 }).observe(el);
  }

  /* ---------------------------------------------------------
     Inicio
     --------------------------------------------------------- */
  /* ---------------------------------------------------------
     10b. Visor de Horus AI: reloj de grabación (el resto es CSS)
     --------------------------------------------------------- */
  function initHud() {
    const rec = $('#hud-rec');
    if (!rec) return;
    let sec = 3600 * 2 + Math.floor(Math.random() * 3000);
    const pad = (n) => String(n).padStart(2, '0');
    const draw = () => { rec.textContent = `REC ${pad(Math.floor(sec / 3600) % 24)}:${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)}`; };
    draw();
    if (!reduced) setInterval(() => { sec++; draw(); }, 1000);
  }
  /* ---------------------------------------------------------
     11. Bandada de pájaros (identidad: fotografía de aves + fin del mundo)
         Una bandada que vuela sola con reglas de "boids", se acerca al cursor
         y se dispersa cuando hacés clic.
     --------------------------------------------------------- */
  function initFlock(canvas, cfg = {}) {
    if (!canvas) return;
    const host = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const rnd = mulberry(cfg.seed || 5);
    const homeX = cfg.homeX ?? 0.7, homeY = cfg.homeY ?? 0.42;
    let W = 0, H = 0, birds = [], raf = 0, visible = false, t = 0, last = 0;
    const ptr = { x: -9999, y: -9999, on: false };

    function spawn() {
      const n = cfg.count || (W < 700 ? 16 : 34);
      birds = [];
      for (let i = 0; i < n; i++) {
        const near = rnd();
        birds.push({
          x: reduced ? rnd() * W : W + 40 + rnd() * W * 0.5, y: H * 0.05 + rnd() * H * 0.8,
          vx: -(1.6 + rnd() * 1.2), vy: (rnd() - 0.5) * 0.6, ph: rnd() * 6.283,
          s: 6 + near * near * 12, a: 0.45 + near * 0.5, dark: rnd() < 0.16,
        });
      }
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = host.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!birds.length) spawn();
      if (reduced) draw();
    }
    function step(dt) {
      const k = Math.min(dt, 0.05) * 60;
      t += dt;
      const tx = (homeX + Math.sin(t * 0.25) * 0.12) * W, ty = (homeY + Math.cos(t * 0.33) * 0.16) * H;
      for (const b of birds) {
        let cx = 0, cy = 0, avx = 0, avy = 0, n = 0, sx = 0, sy = 0;
        for (const o of birds) {
          if (o === b) continue;
          const dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < 12100) { n++; cx += o.x; cy += o.y; avx += o.vx; avy += o.vy; if (d2 < 900) { sx -= dx; sy -= dy; } }
        }
        let ax = 0, ay = 0;
        if (n) { ax += (cx / n - b.x) * 0.0008 + (avx / n - b.vx) * 0.04; ay += (cy / n - b.y) * 0.0008 + (avy / n - b.vy) * 0.04; }
        ax += sx * 0.01; ay += sy * 0.01;
        ax += (tx - b.x) * 0.00018; ay += (ty - b.y) * 0.00018;
        if (ptr.on) {
          const dx = ptr.x - b.x, dy = ptr.y - b.y, d = Math.hypot(dx, dy) || 1;
          if (d < 300) { const f = 1 - d / 300; ax += (dx / d) * f * 0.06; ay += (dy / d) * f * 0.06; if (d < 90) { ax -= (dx / d) * 0.2; ay -= (dy / d) * 0.2; } }
        }
        b.vx += ax * k; b.vy += ay * k;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 3.1) { b.vx *= 3.1 / sp; b.vy *= 3.1 / sp; } else if (sp < 1) { b.vx *= 1 / (sp || 1); b.vy *= 1 / (sp || 1); }
        b.x += b.vx * k; b.y += b.vy * k;
        b.ph += (0.16 + Math.min(sp, 3) * 0.07) * k * (0.8 + b.s * 0.01);
        if (b.y < 20) b.vy += 0.08 * k;
        if (b.y > H - 20) b.vy -= 0.08 * k;
        if (b.x < -90) b.x = W + 90;
        if (b.x > W + 200) b.x = -60;
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const b of birds) {
        const f = Math.sin(b.ph), s = b.s;
        ctx.save();
        ctx.translate(b.x, b.y); ctx.rotate(clamp(b.vy * 0.12, -0.4, 0.4));
        ctx.beginPath();
        ctx.moveTo(-s, s * (0.1 - 0.6 * f));
        ctx.quadraticCurveTo(-s * 0.45, s * (-0.45 - 0.35 * f), 0, 0);
        ctx.quadraticCurveTo(s * 0.45, s * (-0.45 - 0.35 * f), s, s * (0.1 - 0.6 * f));
        ctx.lineWidth = Math.max(1.2, s * 0.16);
        ctx.strokeStyle = b.dark ? `rgba(11,31,46,${b.a * 0.8})` : `rgba(14,140,127,${b.a})`;
        ctx.stroke();
        ctx.restore();
      }
    }
    function frame(now) {
      const dt = last ? (now - last) / 1000 : 0.016; last = now;
      step(dt); draw();
      raf = requestAnimationFrame(frame);
    }
    const start = () => { if (!raf && !reduced && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    resize();
    let rt;
    new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(resize, 120); }).observe(host);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(host);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    host.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.on = true;
    });
    host.addEventListener('pointerleave', () => { ptr.on = false; });
    host.addEventListener('pointerdown', (e) => {                // clic: la bandada se dispersa
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      for (const b of birds) {
        const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy) || 1;
        if (d < 420) { const f = 1 - d / 420; b.vx += (dx / d) * 6 * f; b.vy += (dy / d) * 6 * f; }
      }
    });
  }

  /* ---------------------------------------------------------
     12. Pantalla de carga con un pájaro que bate las alas
     --------------------------------------------------------- */
  function initLoader() {
    const el = $('#loader'), n = $('#loader-n');
    const done = () => { document.documentElement.classList.add('is-ready'); startHero(); };
    if (!el || reduced) { if (el) el.remove(); done(); return; }
    let v = 0, loaded = document.readyState === 'complete';
    const t0 = Date.now();
    window.addEventListener('load', () => { loaded = true; });
    const iv = setInterval(() => {
      const elapsed = Date.now() - t0;
      v += Math.max(1, ((loaded ? 100 : 86) - v) * 0.12);
      if (v > 99.4) v = 100;
      n.textContent = Math.round(v);
      if ((v >= 100 && elapsed > 1000) || elapsed > 3200) {
        clearInterval(iv); n.textContent = '100';
        el.classList.add('is-done'); done();
        setTimeout(() => el.remove(), 1000);
      }
    }, 40);
  }

  /* ---------------------------------------------------------
     13. Cinta de palabras: avanza sola y reacciona a la velocidad del scroll
     --------------------------------------------------------- */
  function initMarquee() {
    const track = $('.marquee__track');
    if (!track || reduced) return;
    track.style.animation = 'none';
    let x = 0, vel = 0, last = window.scrollY;
    const tick = () => {
      const dy = window.scrollY - last; last = window.scrollY;
      vel = lerp(vel, dy, 0.12);
      const dir = vel < -1 ? -1 : 1;
      x -= (0.7 + Math.min(Math.abs(vel), 60) * 0.3) * dir;
      const half = track.scrollWidth / 2;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) skewX(${clamp(-vel * 0.2, -9, 9).toFixed(2)}deg)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------
     14. El nombre se "decodifica" al pasar el cursor
     --------------------------------------------------------- */
  function initTitleScramble() {
    const title = $('.hero__title');
    if (!title || reduced || !finePointer) return;
    let busy = false;
    title.addEventListener('pointerenter', () => {
      if (busy) return;
      busy = true;
      const chars = $$('.ch', title), orig = chars.map((c) => c.textContent), t0 = performance.now();
      const total = 350 + chars.length * 70 + 40;
      const tick = (now) => {
        const e = now - t0;
        chars.forEach((c, i) => { c.textContent = e >= 350 + i * 70 ? orig[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; });
        if (e < total) requestAnimationFrame(tick);
        else { chars.forEach((c, i) => { c.textContent = orig[i]; }); busy = false; }
      };
      requestAnimationFrame(tick);
    });
  }

  /* ---------------------------------------------------------
     15. Montañas en capas (tinta en Nindō, nieve en Tierra del Fuego)
     --------------------------------------------------------- */
  const hills = [];
  function initHills() {
    $$('[data-hills]').forEach((el, gi) => {
      const ink = el.dataset.hills === 'ink';
      const rnd = mulberry(ink ? 77 : 23);
      const pal = ink
        ? [['#d8cfbf', 0.65], ['#b8ab98', 0.5], ['#8a7e6f', 0.4], ['#3f3832', 0.32]]
        : [['#e1f0f1', 1], ['#c9e4e4', 1], ['#acd6d1', 1], ['#8cc6bf', 1]];
      const layers = [];
      pal.forEach(([c, a], i) => {
        const N = 64, pts = new Array(N + 1);
        const top = (ink ? 70 : 60) + i * 62;
        pts[0] = top + rnd() * 70; pts[N] = top + rnd() * 70;
        let step = N, amp = (ink ? 170 : 190) - i * 28;
        while (step > 1) {
          const h = step / 2;
          for (let k = h; k < N; k += step) pts[k] = (pts[k - h] + pts[k + h]) / 2 + (rnd() - 0.5) * amp;
          amp *= 0.56; step = h;
        }
        let d = `M0 400 L0 ${clamp(pts[0], 8, 392).toFixed(1)}`;
        for (let k = 1; k <= N; k++) d += ` L${(k * 1600 / N).toFixed(1)} ${clamp(pts[k], 8, 392).toFixed(1)}`;
        d += ' L1600 400 Z';
        const id = `hg${gi}${i}`;
        const grad = ink
          ? `<stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".8" stop-color="${c}" stop-opacity="0"/>`
          : `<stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="${c}"/><stop offset="1" stop-color="${c}"/>`;
        const div = document.createElement('div');
        div.className = 'hills__l';
        div.innerHTML = `<svg viewBox="0 0 1600 400" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${grad}</linearGradient></defs><path d="${d}" fill="url(#${id})"/></svg>`;
        el.appendChild(div);
        layers.push({ el: div, k: (i + 1) / pal.length });
      });
      hills.push({ layers, sticky: ink, host: el.closest('section') });
    });
  }
  function updateHills(vh) {
    hills.forEach((h) => {
      const r = h.host.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      h.layers.forEach((l) => {
        const y = h.sticky
          ? clamp(-r.top / Math.max(1, r.height - vh), 0, 1) * 160 * l.k * l.k  // las de adelante se hunden más
          : -r.top * (0.32 - l.k * 0.28);                                        // las de atrás quedan rezagadas
        l.el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });
    });
  }

  /* ---------------------------------------------------------
     16. Partículas que caen: pétalos en Nindō, nieve en Tierra del Fuego
     --------------------------------------------------------- */
  function initFall(canvas, kind) {
    if (!canvas || reduced) return;
    const host = canvas.closest('section'), ctx = canvas.getContext('2d');
    const rnd = mulberry(kind === 'petal' ? 9 : 13);
    const cols = kind === 'petal' ? ['#F2B8C6', '#EFA7B8', '#F6CCD6', '#E89AAD', '#DDA588'] : null;
    let W = 0, H = 0, ps = [], raf = 0, last = 0, vis = false;
    const mk = (init) => kind === 'petal'
      ? { x: rnd() * W, y: init ? rnd() * H : -20 - rnd() * 80, s: 5 + rnd() * 6, vy: 0.45 + rnd() * 0.55, sw: rnd() * 6.28, sws: 0.012 + rnd() * 0.014, swa: 0.5 + rnd(), rot: rnd() * 6.28, vr: (rnd() - 0.5) * 0.05, fl: rnd() * 6.28, vf: 0.03 + rnd() * 0.04, c: cols[Math.floor(rnd() * cols.length)] }
      : { x: rnd() * W, y: init ? rnd() * H : -10, s: 1 + rnd() * 2.4, vy: 0.4 + rnd() * 0.8, sw: rnd() * 6.28, sws: 0.01 + rnd() * 0.02, swa: 0.3 + rnd() * 0.6, a: 0.35 + rnd() * 0.45 };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = kind === 'petal' ? (W < 700 ? 12 : 22) : (W < 700 ? 40 : 80);
      ps = Array.from({ length: n }, () => mk(true));
    };
    const frame = (now) => {
      const k = last ? Math.min((now - last) / 16.7, 3) : 1; last = now;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.sw += p.sws * k; p.y += p.vy * k; p.x += (Math.sin(p.sw) * p.swa + (kind === 'petal' ? 0.35 : 0.1)) * k;
        if (p.y > H + 20 || p.x > W + 30) Object.assign(p, mk(false));
        if (kind === 'petal') {
          p.rot += p.vr * k; p.fl += p.vf * k;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.cos(p.fl), 1);
          ctx.globalAlpha = 0.85; ctx.fillStyle = p.c;
          const s = p.s;
          ctx.beginPath(); ctx.moveTo(0, -s);
          ctx.bezierCurveTo(s * 0.95, -s * 0.55, s * 0.6, s * 0.75, 0, s);
          ctx.bezierCurveTo(-s * 0.6, s * 0.75, -s * 0.95, -s * 0.55, 0, -s);
          ctx.fill(); ctx.restore();
        } else {
          ctx.globalAlpha = p.a; ctx.fillStyle = '#7fb3bb';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && vis && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    resize();
    let rt;
    new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(resize, 150); }).observe(canvas);
    new IntersectionObserver(([en]) => { vis = en.isIntersecting; vis ? start() : stop(); }).observe(host);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  }

  /* ---------------------------------------------------------
     17. El nombre se desarma en pájaros al bajar desde el inicio
     --------------------------------------------------------- */
  function initNameBirds() {
    const canvas = $('#namebirds'), hero = $('.hero'), inner = $('.hero__inner');
    if (!canvas || reduced) return;
    const chars = $$('.hero__title .ch'), ctx = canvas.getContext('2d');
    const rnd = mulberry(31);
    const birds = chars.flatMap((_, i) => [0, 1].map(() => ({
      i, dx: 140 + rnd() * 560, dy: -(180 + rnd() * 420), bend: (rnd() - 0.5) * 260, ph: rnd() * 6.28, s: 7 + rnd() * 8, dark: rnd() < 0.4,
    })));
    let W = 0, H = 0, origins = [], raf = 0, last = 0, lastP = -1;
    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // posiciones de layout (sin transformaciones), relativas al inicio
      origins = chars.map((ch) => ({ x: inner.offsetLeft + ch.offsetLeft + ch.offsetWidth / 2, y: inner.offsetTop + ch.offsetTop + ch.offsetHeight * 0.55 }));
      lastP = -1;
    };
    const frame = (now) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now;
      raf = requestAnimationFrame(frame);
      if (!document.documentElement.classList.contains('is-ready')) return;
      const p = clamp(window.scrollY / (window.innerHeight * 0.75), 0, 1);
      if (p === 0 && lastP === 0) return;
      lastP = p;
      const q = chars.map((ch, i) => {
        const v = clamp((p - i * 0.035) / 0.45, 0, 1);
        ch.style.setProperty('--fs', clamp(1 - v * 1.9, 0, 1).toFixed(3));
        ch.style.setProperty('--fx', `${(v * 26).toFixed(1)}px`);
        ch.style.setProperty('--fy', `${(-v * 36).toFixed(1)}px`);
        ch.style.setProperty('--fr', `${(-v * 14).toFixed(1)}deg`);
        return v;
      });
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const b of birds) {
        const v = q[b.i];
        if (v <= 0.04) continue;
        const u = (v - 0.04) / 0.96, o = origins[b.i];
        b.ph += dt * 15;
        const x = o.x + b.dx * u * u + b.bend * Math.sin(u * Math.PI);
        const y = o.y + b.dy * u;
        const s = b.s * (0.35 + 0.65 * Math.min(1, u * 3));
        const f = Math.sin(b.ph);
        ctx.globalAlpha = u > 0.8 ? (1 - u) / 0.2 : 1;
        ctx.beginPath();
        ctx.moveTo(x - s, y + s * (0.1 - 0.6 * f));
        ctx.quadraticCurveTo(x - s * 0.45, y + s * (-0.45 - 0.35 * f), x, y);
        ctx.quadraticCurveTo(x + s * 0.45, y + s * (-0.45 - 0.35 * f), x + s, y + s * (0.1 - 0.6 * f));
        ctx.lineWidth = Math.max(1.4, s * 0.17);
        ctx.strokeStyle = b.dark ? '#0B1F2E' : '#0E8C7F';
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    measure();
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(measure, 150); });
    document.fonts?.ready.then(measure);
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
      else { cancelAnimationFrame(raf); raf = 0; }
    }).observe(hero);
  }

  /* ---------------------------------------------------------
     18. Títulos elásticos: las letras se estiran hacia el cursor
     --------------------------------------------------------- */
  function initElastic() {
    if (!finePointer || reduced) return;
    const heads = $$('.h2, .north__title, .contact__title, .birds__title').map((h) => {
      if (!h.hasAttribute('aria-label')) h.setAttribute('aria-label', h.textContent.trim());
      const holders = $$('.wi', h);
      const letters = [];
      (holders.length ? holders : [h]).forEach((w) => {
        const txt = w.textContent; w.textContent = '';
        for (const c of txt) {
          const s = document.createElement('span'); s.className = 'el'; s.setAttribute('aria-hidden', 'true'); s.textContent = c;
          w.appendChild(s);
          letters.push({ el: s, x: 0, y: 0, vx: 0, vy: 0, sy: 1, vs: 0, tx: 0, ty: 0, ts: 1 });
        }
      });
      return { h, letters, vis: false };
    });
    const io = new IntersectionObserver((ens) => ens.forEach((en) => { const o = heads.find((x) => x.h === en.target); if (o) o.vis = en.isIntersecting; }));
    heads.forEach((o) => io.observe(o.h));
    const ptr = { x: -9999, y: -9999 };
    let raf = 0;
    const R = 170;
    const frame = () => {
      let moving = false;
      heads.forEach((o) => {
        if (!o.vis) return;
        o.letters.forEach((l) => {
          const r = l.el.getBoundingClientRect();
          const cx = r.left + r.width / 2 - l.x, cy = r.top + r.height / 2 - l.y;
          const dx = ptr.x - cx, dy = ptr.y - cy, d = Math.hypot(dx, dy);
          if (d < R) {
            const f = (1 - d / R) ** 2;
            l.tx = dx * f * 0.28; l.ty = dy * f * 0.28; l.ts = 1 + f * 0.38;
            if (!o.h.classList.contains('el-live')) o.h.classList.add('el-live');
          } else { l.tx = 0; l.ty = 0; l.ts = 1; }
          l.vx = (l.vx + (l.tx - l.x) * 0.16) * 0.74; l.x += l.vx;
          l.vy = (l.vy + (l.ty - l.y) * 0.16) * 0.74; l.y += l.vy;
          l.vs = (l.vs + (l.ts - l.sy) * 0.16) * 0.72; l.sy += l.vs;
          const still = Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.vs) < 0.002 && Math.abs(l.x) + Math.abs(l.y) < 0.05 && Math.abs(l.sy - 1) < 0.002;
          if (still && l.tx === 0 && l.ts === 1) { if (l.el.style.transform) { l.el.style.transform = ''; l.x = l.y = 0; l.sy = 1; } return; }
          moving = true;
          l.el.style.transform = `translate(${l.x.toFixed(2)}px, ${l.y.toFixed(2)}px) scale(${(1 - (l.sy - 1) * 0.3).toFixed(3)}, ${l.sy.toFixed(3)})`;
        });
      });
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    window.addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; if (!raf) raf = requestAnimationFrame(frame); }, { passive: true });
    document.addEventListener('pointerleave', () => { ptr.x = ptr.y = -9999; if (!raf) raf = requestAnimationFrame(frame); });
  }

  /* ---------------------------------------------------------
     19. Capturas de Horus: falla de cámara de seguridad
     --------------------------------------------------------- */
  function initGlitch() {
    const shots = $$('.chapter--horus .shot');
    if (!shots.length || reduced || !('IntersectionObserver' in window)) return;
    shots.forEach((s) => { const img = $('img', s); $('.shot__inner', s).style.setProperty('--src', `url("${img.src}")`); });
    const fire = (s) => { s.classList.remove('glitch'); void s.offsetWidth; s.classList.add('glitch'); setTimeout(() => s.classList.remove('glitch'), 950); };
    const io = new IntersectionObserver((ens) => ens.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      setTimeout(() => fire(en.target), 500 + (parseInt(en.target.style.getPropertyValue('--i'), 10) || 0) * 160);
    }), { threshold: 0.35 });
    shots.forEach((s) => io.observe(s));
    const loop = () => {   // de vez en cuando la señal se corta en alguna
      const vis = shots.filter((s) => { const r = s.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; });
      if (vis.length && !document.hidden) fire(vis[Math.floor(Math.random() * vis.length)]);
      setTimeout(loop, 4000 + Math.random() * 4000);
    };
    setTimeout(loop, 7000);
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  splitChars();
  splitWords();
  initElastic();
  initHills();
  initFall($('#petals'), 'petal');
  initFall($('#snow'), 'snow');
  initNameBirds();
  initGlitch();
  initLattices();
  initHexGrid();
  initAnchors();
  initReveal();
  initLocks();
  initMagnetic();
  initRotator();
  initLightbox();
  initMap();
  initFlock($('#flock'), { seed: 5, homeX: 0.72, homeY: 0.42 });
  initFlock($('#flock-contact'), { seed: 17, count: 14, homeX: 0.5, homeY: 0.8 });
  initHud();
  initMarquee();
  initTitleScramble();
  initLoader();
  measureHscroll();

  window.addEventListener('load', () => { initSmooth(); measureHscroll(); onScroll(); });
  window.addEventListener('scroll', onScroll, { passive: true });
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measureHscroll(); onScroll(); }, 120); });
  onScroll();
})();
