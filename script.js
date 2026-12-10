/* =====================================================================
   LEEROSS RESORTS TEQUES · script.js
   Una sola fuente de verdad para el scroll, las escenas y las animaciones.
   Todo está envuelto en safe(): si algo falla, el resto sigue funcionando
   y el contenido nunca queda oculto.
   ===================================================================== */

/* ---------- ÚNICO lugar con el número de WhatsApp (formato 52 + 10 dígitos) ---------- */
const WHATSAPP_NUMBER = "527341557766";

(function () {
  'use strict';
  window.__ok = true;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const safe = (fn) => { try { fn(); } catch (e) { if (window.console) console.warn('[leeross]', e); } };

  const WA = String(WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const waLink = (texto) => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(texto);

  let pinned = false;
  let lenis = null;

  /* ---------- Modo de escenas fijadas (solo sin movimiento reducido) ---------- */
  if (!reduce) { pinned = true; root.classList.add('pin'); }

  /* ---------- WhatsApp, teléfono y respaldo sin número ---------- */
  safe(function initContacto() {
    const tel10 = WA.slice(-10);
    const telTxt = tel10 ? tel10.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3') : '';
    $$('[data-phone-text]').forEach((el) => { if (telTxt) el.textContent = telTxt; });
    $$('[data-phone-link]').forEach((el) => {
      if (tel10) { el.setAttribute('href', 'tel:+52' + tel10); } else { el.hidden = true; }
    });
    if (WA) {
      $$('[data-wa]').forEach((el) => {
        el.setAttribute('href', waLink(el.getAttribute('data-wa')));
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener');
      });
    } else {
      $$('[data-wa], [data-needs-wa]').forEach((el) => { el.hidden = true; });
      const wf = $('#waFloat'); if (wf) wf.hidden = true;
      const mail = $('#formMail'); if (mail) mail.hidden = false;
    }
  });

  /* ---------- Utilidad: dividir texto en palabras conservando <b>/<em> ---------- */
  function splitWords(el, cls) {
    let i = 0;
    (function walk(n) {
      Array.from(n.childNodes).forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
            const s = document.createElement('span');
            s.className = cls; s.style.setProperty('--i', i++); s.textContent = t;
            frag.appendChild(s);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1) { walk(c); }
      });
    })(el);
    return i;
  }
  safe(function () { $$('[data-reveal="words"]').forEach((h) => splitWords(h, 'rw')); });

  /* ---------- Scroll suave con inercia (Lenis, opcional) ---------- */
  function startLenis() {
    if (reduce || !window.Lenis || lenis) return;
    lenis = new window.Lenis({ lerp: .085, smoothWheel: true });
    lenis.on('scroll', schedule);
    const loop = (t) => { lenis.raf(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    if (root.classList.contains('is-loading')) lenis.stop();
  }

  /* ---------- Reveal con IntersectionObserver + respaldo por geometría ---------- */
  const revealEls = $$('[data-reveal]');
  const revealIt = (el) => el.classList.add('is-in');
  let io = null;
  safe(function initReveal() {
    if (reduce) { revealEls.forEach(revealIt); return; }
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { revealIt(e.target); io.unobserve(e.target); } });
      }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach((el) => io.observe(el));
    }
  });
  function geoReveal() {
    const H = window.innerHeight, W = window.innerWidth;
    revealEls.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      const inY = r.top < H * .92 && r.bottom > 0;
      const inX = el.getAttribute('data-reveal') === 'fan' ? true : (r.left < W && r.right > 0);
      if (inY && inX) revealIt(el);
    });
  }

  /* ---------- Cabecera, progreso, menú ---------- */
  const header = $('#header');
  const burger = $('#burger');
  const menu = $('#menu');
  function setMenu(open) {
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (lenis) { open ? lenis.stop() : lenis.start(); }
    else { root.style.overflow = open ? 'hidden' : ''; }
    if (open) { const f = $('.menu__nav a', menu); if (f) setTimeout(() => f.focus(), 300); } else { burger.focus({ preventScroll: true }); }
  }
  safe(function initMenu() {
    burger.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (!header.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key === 'Tab') {
        const f = $$('a,button', header).filter((x) => x.offsetParent !== null || x === burger);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  });

  /* ---------- Anclas con scroll suave ---------- */
  safe(function initAnchors() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const t = document.getElementById(id.slice(1));
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { offset: -70, duration: 1.6 });
      else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
    const up = $('#toTop');
    if (up) up.addEventListener('click', () => { if (lenis) lenis.scrollTo(0, { duration: 1.8 }); else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  });

  /* ---------- Escenas ---------- */
  const scenes = $$('[data-scene]');
  scenes.forEach((s) => { s._p = -1; });
  const el = {
    tunnelWrap: $('#tunnelWrap'), heroCopy: $('#heroCopy'), portal: $('#portal'),
    sun: $('.hero__sun'), halo: $('.hero__halo'), heroVisual: $('.hero__visual'),
    mtRect: $('#mtRect'), manCta: $('.manifest__cta'),
    stages: $$('.stage'), lagoCta: $('#lagoCta'), zoomOver: $('#zoomOver'),
    church: $$('.church__g path')
  };
  let words = [];
  safe(function () {
    const mt = $('#manifestText');
    if (mt) { splitWords(mt, 'w'); words = $$('.w', mt); }
  });

  const sceneFx = {
    inicio(s, p) {
      if (el.tunnelWrap) el.tunnelWrap.style.transform = 'scale(' + (1 + 4.5 * p).toFixed(3) + ') rotate(' + (p * 40).toFixed(2) + 'deg)';
      if (el.heroCopy) {
        el.heroCopy.style.transform = 'translateY(' + (-14 * p).toFixed(2) + 'vh)';
        el.heroCopy.style.opacity = clamp(1 - 1.7 * p).toFixed(3);
        el.heroCopy.style.pointerEvents = p > .5 ? 'none' : '';
      }
      if (el.sun) el.sun.style.translate = '0 ' + (p * 30).toFixed(2) + 'vh';
      if (el.portal && el.tunnelWrap) {
        const r = el.tunnelWrap.getBoundingClientRect();
        const pr = el.portal.getBoundingClientRect();
        const cx = r.left + r.width / 2 - pr.left, cy = r.top + r.height / 2 - pr.top;
        const W = pr.width, H = pr.height;
        const q = ease(clamp((p - .55) / .45));
        const rad = q * 2.1 * Math.hypot(W, H);
        el.portal.style.clipPath = 'polygon(' + cx.toFixed(1) + 'px ' + (cy - rad).toFixed(1) + 'px,' +
          (cx - .866 * rad).toFixed(1) + 'px ' + (cy + .5 * rad).toFixed(1) + 'px,' +
          (cx + .866 * rad).toFixed(1) + 'px ' + (cy + .5 * rad).toFixed(1) + 'px)';
      }
    },
    experiencia(s, p) {
      const N = words.length;
      words.forEach((w, i) => {
        const a = clamp(p * 1.15 * N - i);
        w.style.opacity = (.16 + .84 * a).toFixed(3);
      });
      if (el.mtRect) el.mtRect.setAttribute('y', (120 * (1 - p)).toFixed(1));
      if (el.manCta) el.manCta.classList.toggle('on', p > .9);
    },
    lago(s, p) {
      el.stages.forEach((st, k) => {
        const c = (k + .5) / 3, d = p - c;
        const o = clamp(2.2 - Math.abs(d) * 12);
        st.style.opacity = o.toFixed(3);
        st.style.transform = 'translateY(' + (-d * 140).toFixed(1) + 'px)';
        st.style.pointerEvents = o > .5 ? 'auto' : 'none';
      });
      const q = clamp((p - .6) / .25);
      el.church.forEach((pa, i) => { pa.style.strokeDashoffset = (1 - clamp(q * 1.4 - i * .08)).toFixed(3); });
      if (el.lagoCta) el.lagoCta.classList.toggle('on', p > .92);
    },
    galeria(s, p) {
      if (el.zoomOver) el.zoomOver.classList.toggle('on', p > .65);
    }
  };

  function updateScenes() {
    if (!pinned) return;
    const H = window.innerHeight;
    scenes.forEach((s) => {
      const r = s.getBoundingClientRect();
      const total = r.height - H;
      const p = total > 0 ? clamp(-r.top / total) : 0;
      if (Math.abs(p - s._p) < .0004 && s._p !== -1) return;
      s._p = p;
      s.style.setProperty('--p', p.toFixed(4));
      const fx = sceneFx[s.id];
      if (fx) safe(() => fx(s, p));
    });
  }

  /* ---------- Camino: pista horizontal (escritorio) y tarjetas apiladas (móvil) ---------- */
  const hs = $('#hscene'), track = $('#track'), route = $('#route');
  const routeSvg = $('#routeSvg'), routeBase = $('#routeBase'), routeFill = $('#routeFill'), routeDot = $('#routeDot');
  const pasos = $$('.paso');
  let isH = false, routeLen = 0;
  function layoutH() {
    if (!hs || !track) return;
    const on = pinned && window.innerWidth >= 1024;
    isH = on;
    hs.classList.toggle('is-h', on);
    if (!on) {
      hs.style.height = ''; track.style.transform = ''; if (route) route.style.transform = '';
      return;
    }
    const Wv = window.innerWidth, Hv = window.innerHeight;
    hs.style.height = 'auto';
    const sw = track.scrollWidth;
    hs.style.height = (Hv + (sw - Wv)) + 'px';
    if (routeSvg && routeBase) {
      routeSvg.setAttribute('width', sw); routeSvg.setAttribute('height', Hv);
      routeSvg.setAttribute('viewBox', '0 0 ' + sw + ' ' + Hv);
      const d = 'M ' + (.02 * sw) + ' ' + (.85 * Hv) + ' C ' + (.15 * sw) + ' ' + (.85 * Hv) + ' ' + (.2 * sw) + ' ' + (.3 * Hv) + ' ' + (.35 * sw) + ' ' + (.4 * Hv) +
        ' S ' + (.55 * sw) + ' ' + (.85 * Hv) + ' ' + (.68 * sw) + ' ' + (.55 * Hv) + ' S ' + (.88 * sw) + ' ' + (.15 * Hv) + ' ' + (.98 * sw) + ' ' + (.25 * Hv);
      routeBase.setAttribute('d', d); routeFill.setAttribute('d', d);
      routeLen = routeFill.getTotalLength();
      routeFill.style.strokeDasharray = routeLen;
    }
    hs._p = -1;
  }
  function updateH() {
    if (!hs || !track) return;
    const H = window.innerHeight, W = window.innerWidth;
    if (isH) {
      const r = hs.getBoundingClientRect();
      const total = r.height - H;
      const p = total > 0 ? clamp(-r.top / total) : 0;
      const sw = track.scrollWidth;
      const x = -p * (sw - W);
      const tr = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
      track.style.transform = tr; if (route) route.style.transform = tr;
      if (routeLen) {
        routeFill.style.strokeDashoffset = (routeLen * (1 - p)).toFixed(1);
        const pt = routeFill.getPointAtLength(routeLen * p);
        routeDot.style.transform = 'translate(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px)';
      }
      $$('[data-par] ', track).forEach((img) => { img.style.translate = ((p - .5) * -8).toFixed(2) + '% 0'; });
      pasos.forEach((c) => { c.style.transform = ''; });
    } else {
      pasos.forEach((c, i) => {
        const nx = pasos[i + 1];
        if (!nx) return;
        const a = c.getBoundingClientRect(), b = nx.getBoundingClientRect();
        const d = b.top - a.top;
        const t = clamp(1 - (d - 16) / Math.max(1, a.height + 28 - 16));
        c.style.transform = 'scale(' + (1 - .04 * t).toFixed(4) + ')';
      });
    }
  }

  /* ---------- Ticker reactivo a la velocidad de scroll ---------- */
  const tickerSkew = $('#tickerSkew');
  const tickerAnims = [];
  let lastY = window.scrollY, vel = 0, decaying = false;
  safe(function () {
    $$('.ticker__track').forEach((t) => { if (t.getAnimations) { const a = t.getAnimations()[0]; if (a) tickerAnims.push(a); } });
  });
  function applyVel() {
    if (tickerSkew) tickerSkew.style.setProperty('--skew', clamp(vel * .12, -6, 6).toFixed(2) + 'deg');
    const rate = 1 + Math.min(Math.abs(vel) * .08, 5);
    tickerAnims.forEach((a) => { try { a.updatePlaybackRate(rate); } catch (e) { a.playbackRate = rate; } });
  }
  function decay() {
    vel *= .9;
    if (Math.abs(vel) < .05) { vel = 0; applyVel(); decaying = false; return; }
    applyVel(); requestAnimationFrame(decay);
  }
  function velTick() {
    const y = window.scrollY;
    vel = lerp(vel, y - lastY, .25); lastY = y;
    applyVel();
    if (!decaying) { decaying = true; requestAnimationFrame(decay); }
  }

  /* ---------- Tick global de scroll (una sola pasada por frame) ---------- */
  let ticking = false;
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
  function tick() {
    ticking = false;
    const y = window.scrollY, doc = root.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('is-solid', y > 40);
    root.style.setProperty('--sp', doc > 0 ? clamp(y / doc).toFixed(4) : 0);
    safe(updateScenes); safe(updateH); safe(geoReveal);
    if (!reduce && tickerAnims.length) safe(velTick);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => { safe(layoutH); safe(resizeCanvases); scenes.forEach((s) => { s._p = -1; }); schedule(); });

  /* ---------- Canvas: lago del hero (agua, brillos, luciérnagas) ---------- */
  let resizeCanvases = function () {};
  safe(function initLake() {
    const cv = $('#lago-canvas');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, vis = true, running = false;
    let px = 0, py = 0, tx = 0, ty = 0;
    const small = window.innerWidth < 700;
    const N = small ? 18 : 26, FF = small ? 28 : 48;
    const mk = (init) => ({ x: Math.random(), y: init ? Math.random() : 1.05, r: .6 + Math.random() * 1.6, s: .02 + Math.random() * .05, ph: Math.random() * 6.28, c: Math.random() < .65 ? '242,197,124' : '56,194,207' });
    const ff = Array.from({ length: FF }, () => mk(true));
    const t0 = performance.now();
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce) draw(performance.now());
    }
    function draw(now) {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      px = lerp(px, tx, .05); py = lerp(py, ty, .05);
      ctx.save(); ctx.translate(px * 12, py * 6);
      const hz = H * .58, sx = W * .5;
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < N; i++) {
        const f = (i + 1) / N, y0 = hz + (H - hz) * f * f;
        const amp = .8 + f * f * 9, fr = .008 / (.35 + f), v = .5 + f * 1.4;
        const a = .1 + .3 * f;
        const g = ctx.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, 'rgba(242,197,124,' + (a * .12).toFixed(3) + ')');
        g.addColorStop(.5, 'rgba(242,197,124,' + a.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(242,197,124,' + (a * .12).toFixed(3) + ')');
        ctx.strokeStyle = g; ctx.beginPath();
        for (let x = -10; x <= W + 10; x += 9) {
          const y = y0 + Math.sin(x * fr + t * v + i) * amp;
          if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      /* camino de brillos bajo el sol */
      for (let j = 0; j < 34; j++) {
        const f = (j + 1) / 34, y = hz + (H - hz) * f * f;
        const w = 6 + f * 90, x = sx + Math.sin(t * .7 + j * 3.1) * f * 46;
        const al = clamp(.18 + .4 * Math.sin(t * 2 + j * 1.7) * .5 + .2);
        ctx.fillStyle = 'rgba(255,227,176,' + (al * (.35 + f * .5)).toFixed(3) + ')';
        ctx.fillRect(x - w / 2, y, w, 1.6 + f * 2);
      }
      /* luciérnagas */
      ctx.globalCompositeOperation = 'lighter';
      ff.forEach((p) => {
        p.y -= p.s * .016; p.x += Math.sin(t * .8 + p.ph) * .0004;
        if (p.y < -.05) { Object.assign(p, mk(false)); }
        const al = .35 + .5 * Math.sin(t * 1.6 + p.ph) * .5 + .15;
        const X = p.x * W, Y = p.y * H;
        const gr = ctx.createRadialGradient(X, Y, 0, X, Y, p.r * 5);
        gr.addColorStop(0, 'rgba(' + p.c + ',' + clamp(al).toFixed(2) + ')');
        gr.addColorStop(1, 'rgba(' + p.c + ',0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X, Y, p.r * 5, 0, 6.2832); ctx.fill();
      });
      ctx.restore();
    }
    function loop(now) {
      if (!vis || document.hidden) { running = false; return; }
      draw(now); requestAnimationFrame(loop);
    }
    function start() { if (reduce || running) return; running = true; requestAnimationFrame(loop); }
    size(); if (reduce) draw(performance.now()); else start();
    const hero = $('#inicio');
    if ('IntersectionObserver' in window && hero) {
      new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) start(); }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    if (fine && !reduce) {
      window.addEventListener('pointermove', (e) => { tx = (e.clientX / window.innerWidth - .5) * 2; ty = (e.clientY / window.innerHeight - .5) * 2; }, { passive: true });
    }
    const prev = resizeCanvases;
    resizeCanvases = function () { prev(); size(); };
  });

  /* ---------- Canvas: burbujas de la inmersión ---------- */
  safe(function initBubbles() {
    const cv = $('#burbujas');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, vis = false, running = false, dpr = 1;
    const mk = (init) => ({ x: Math.random(), y: init ? Math.random() : 1.05, r: 1.5 + Math.random() * 5, s: .03 + Math.random() * .08, ph: Math.random() * 6.28 });
    const bs = Array.from({ length: 40 }, () => mk(true));
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce) draw(0);
    }
    function draw(now) {
      const t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      bs.forEach((b) => {
        if (!reduce) { b.y -= b.s * .016; b.x += Math.sin(t + b.ph) * .0006; if (b.y < -.05) Object.assign(b, mk(false)); }
        const X = b.x * W, Y = b.y * H;
        ctx.beginPath(); ctx.arc(X, Y, b.r, 0, 6.2832);
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
        ctx.beginPath(); ctx.arc(X - b.r * .3, Y - b.r * .3, b.r * .25, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
      });
    }
    function loop(now) { if (!vis || document.hidden) { running = false; return; } draw(now); requestAnimationFrame(loop); }
    function start() { if (reduce || running) return; running = true; requestAnimationFrame(loop); }
    size();
    const sec = $('#lago');
    if ('IntersectionObserver' in window && sec) {
      new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) start(); }, { threshold: 0 }).observe(sec);
    } else { vis = true; start(); }
    const prev = resizeCanvases;
    resizeCanvases = function () { prev(); size(); };
  });

  /* ---------- Tilt 3D y foco de luz que sigue al puntero ---------- */
  safe(function initTilt() {
    if (!fine || reduce) return;
    $$('[data-tilt],[data-spot]').forEach((n) => {
      const max = parseFloat(n.getAttribute('data-tilt')) || 0;
      n.addEventListener('pointermove', (e) => {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        const r = n.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        n.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        n.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        if (max) n.style.transform = 'perspective(900px) rotateX(' + ((.5 - y) * 2 * max).toFixed(2) + 'deg) rotateY(' + ((x - .5) * 2 * max).toFixed(2) + 'deg)';
      });
      n.addEventListener('pointerleave', () => { n.style.transform = ''; });
    });
    /* inclinación de la placa del logo */
    const hero = $('#inicio'), plate = $('#plate');
    if (hero && plate) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        plate.style.setProperty('--ry', (x * 20).toFixed(2) + 'deg');
        plate.style.setProperty('--rx', (-y * 20).toFixed(2) + 'deg');
      });
      hero.addEventListener('pointerleave', () => { plate.style.setProperty('--rx', '0deg'); plate.style.setProperty('--ry', '0deg'); });
    }
  });

  /* ---------- Cursor prisma ---------- */
  safe(function initCursor() {
    const c = $('#cursor');
    if (!c || !fine || reduce) return;
    let x = -50, y = -50, cx = -50, cy = -50, seen = false;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      if (!seen) { seen = true; cx = x; cy = y; root.classList.add('has-cursor'); }
      c.classList.toggle('is-hot', !!(e.target.closest && e.target.closest('a,button,summary,label,input')));
    }, { passive: true });
    (function loop() {
      cx = lerp(cx, x, .2); cy = lerp(cy, y, .2);
      c.style.transform = 'translate(' + (cx + 12).toFixed(1) + 'px,' + (cy + 12).toFixed(1) + 'px)';
      requestAnimationFrame(loop);
    })();
  });

  /* ---------- Bento: anillo 24 h ---------- */
  safe(function initRing() {
    const g = $('#ticks');
    if (!g) return;
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 24; i++) {
      const l = document.createElementNS(ns, 'line');
      const a = (i / 24) * Math.PI * 2, r1 = i % 6 === 0 ? 46 : 49, r2 = 54;
      l.setAttribute('x1', (Math.cos(a) * r1).toFixed(2)); l.setAttribute('y1', (Math.sin(a) * r1).toFixed(2));
      l.setAttribute('x2', (Math.cos(a) * r2).toFixed(2)); l.setAttribute('y2', (Math.sin(a) * r2).toFixed(2));
      g.appendChild(l);
    }
  });

  /* ---------- Catálogo: filtros con FLIP ---------- */
  safe(function initFilters() {
    const items = $$('.casa');
    const chips = $$('.fchip');
    chips.forEach((ch) => ch.addEventListener('click', () => {
      const f = ch.getAttribute('data-f');
      chips.forEach((o) => o.setAttribute('aria-pressed', o === ch ? 'true' : 'false'));
      const first = new Map();
      items.forEach((i) => { if (!i.hidden) first.set(i, i.getBoundingClientRect()); });
      items.forEach((i) => {
        const show = f === 'all' || i.getAttribute('data-t') === f;
        i.hidden = !show;
        if (show) i.classList.add('is-in');
      });
      if (reduce) return;
      items.forEach((i) => {
        if (i.hidden) return;
        const a = first.get(i), b = i.getBoundingClientRect();
        if (a) {
          const dx = a.left - b.left, dy = a.top - b.top;
          if (dx || dy) i.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' });
        } else {
          i.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'ease-out' });
        }
      });
    }));
  });

  /* ---------- Camino: palomitas con anime.js (si carga) ---------- */
  let animeOn = false;
  function initAnime() {
    if (!window.anime || reduce || animeOn) return;
    animeOn = true;
    safe(function () {
      const cks = $$('.checks .ck');
      if (!cks.length) return;
      cks.forEach((p) => { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; });
      window.anime({ targets: cks, strokeDashoffset: [1, 0], easing: 'easeInOutSine', duration: 700, delay: window.anime.stagger(550), loop: true, endDelay: 3000 });
    });
  }

  /* ---------- Formulario → WhatsApp ---------- */
  safe(function initForm() {
    const form = $('#form');
    if (!form) return;
    const rng = $('#f-personas'), out = $('#f-out'), nombre = $('#f-nombre'), err = $('#err-nombre');
    const fill = $('#pgFill'), ok = $('#formOk');
    let touchedN = false;
    function progress() {
      let c = 0;
      if (nombre.value.trim().length >= 2) c++;
      if (touchedN) c++;
      if ($('input[name="ocasion"]:checked', form)) c++;
      if ($('input[name="late"]:checked', form)) c++;
      if (fill) fill.setAttribute('y', (90 - 84 * (c / 4)).toFixed(1));
    }
    rng.addEventListener('input', () => { out.textContent = rng.value; touchedN = true; progress(); });
    form.addEventListener('input', progress);
    form.addEventListener('change', progress);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nom = nombre.value.trim();
      if (nom.length < 2) { err.textContent = 'Cuéntanos tu nombre para saludarte.'; nombre.setAttribute('aria-invalid', 'true'); nombre.focus(); return; }
      err.textContent = ''; nombre.removeAttribute('aria-invalid');
      const oc = $('input[name="ocasion"]:checked', form);
      const late = $$('input[name="late"]:checked', form).map((x) => x.value);
      const fecha = $('#f-fecha').value, msg = $('#f-msg').value.trim();
      const L = [
        'Hola LeeRoss Resorts 👋 Soy ' + nom + '. Quiero armar mi fin de semana todo incluido en Tequesquitengo.',
        'Somos ' + rng.value + ' personas.'
      ];
      if (oc) L.push('Ocasión: ' + oc.value + '.');
      if (late.length) L.push('Nos late: ' + late.join(', ') + '.');
      if (fecha) { const p = fecha.split('-'); L.push('Fecha aproximada: ' + (p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : fecha) + '.'); }
      if (msg) L.push('Notas: ' + msg);
      L.push('¿Qué casa me recomiendan?');
      const texto = L.join('\n');
      if (WA) {
        window.open(waLink(texto), '_blank', 'noopener');
        if (ok) { ok.hidden = false; }
      } else {
        window.location.href = 'mailto:leerossresorts@gmail.com?subject=' + encodeURIComponent('Quiero armar mi fin de semana') + '&body=' + encodeURIComponent(texto);
      }
    });
    progress();
  });

  /* ---------- FAQ: acordeón con altura animada ---------- */
  safe(function initFaq() {
    const all = $$('.faq details');
    const open = (d) => {
      d.open = true;
      const a = $('.faq__a', d), h = a.scrollHeight;
      if (!reduce && a.animate) a.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' });
    };
    const close = (d) => {
      const a = $('.faq__a', d);
      if (reduce || !a.animate) { d.open = false; return; }
      const an = a.animate([{ height: a.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 350, easing: 'cubic-bezier(.2,.7,.2,1)' });
      an.onfinish = () => { d.open = false; };
    };
    all.forEach((d) => {
      $('summary', d).addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open) close(d);
        else { all.filter((o) => o !== d && o.open).forEach(close); open(d); }
      });
    });
  });

  /* ---------- Botón flotante: etiqueta temporal ---------- */
  safe(function initFloat() {
    const wf = $('#waFloat');
    if (!wf || wf.hidden) return;
    setTimeout(() => wf.classList.add('show-tip'), 5000);
    setTimeout(() => wf.classList.remove('show-tip'), 11000);
  });

  /* ---------- Propiedad CSS animable para el borde cónico del formulario ---------- */
  safe(function () {
    if (window.CSS && CSS.registerProperty && !reduce) {
      try { CSS.registerProperty({ name: '--ang', syntax: '<angle>', inherits: false, initialValue: '0deg' }); } catch (e) { /* ya registrada */ }
      root.classList.add('ang');
    }
  });

  /* ---------- Cargador ---------- */
  safe(function initLoader() {
    const loader = $('#loader');
    const pct = $('#loaderPct'), bar = $('#loaderBar');
    const t0 = performance.now();
    const DUR = reduce ? 400 : 1100;
    let done = false;
    function step(now) {
      const k = clamp((now - t0) / DUR), e = 1 - Math.pow(1 - k, 2.2);
      if (pct) pct.textContent = Math.round(e * 100);
      if (bar) bar.style.transform = 'scaleX(' + e.toFixed(3) + ')';
      if (k < 1 && !done) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    function finish() {
      if (done) return; done = true;
      if (pct) pct.textContent = '100';
      if (bar) bar.style.transform = 'scaleX(1)';
      if (loader) loader.classList.add('is-out');
      root.classList.remove('is-loading');
      if (lenis) lenis.start();
      setTimeout(() => { root.classList.add('is-ready'); schedule(); }, reduce ? 0 : 450);
      setTimeout(() => { if (loader) loader.style.display = 'none'; }, 1300);
    }
    const MIN = reduce ? 500 : 1200, CAP = reduce ? 700 : 1400;
    setTimeout(finish, CAP);
    const onLoad = () => setTimeout(finish, Math.max(0, MIN - (performance.now() - t0)));
    if (document.readyState === 'complete') onLoad(); else window.addEventListener('load', onLoad, { once: true });
  });

  /* ---------- Arranque ---------- */
  function boot() {
    safe(startLenis);
    safe(initAnime);
    safe(layoutH);
    safe(resizeCanvases);
    scenes.forEach((s) => { s._p = -1; });
    tick();
    /* respaldos: revela lo que ya esté en pantalla aunque el observador falle */
    setTimeout(() => { safe(geoReveal); schedule(); }, 2000);
    setTimeout(() => { safe(layoutH); schedule(); }, 3000);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { safe(layoutH); schedule(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.addEventListener('load', () => { safe(startLenis); safe(initAnime); safe(layoutH); schedule(); });
  tick();
})();
