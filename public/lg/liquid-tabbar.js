/* Barre d'onglets en verre liquide (effet de DZ FLY), version réutilisable.
 * Dépend de glass-surface.js (window.DZGlass) chargé AVANT ce fichier, et de liquid-tabbar.css.
 *
 *   const bar = LiquidTabbar.create({
 *     tabs: [{ id: 'home', label: 'Explorer', icon: '<path d="…"/>' }, …],   // icônes : chemins SVG 24×24 (Lucide)
 *     active: 'home',
 *     onSelect: (id) => { … },          // appelé au tap ou à la fin d'un glissé
 *     mount: document.body              // facultatif
 *   });
 *   bar.select('trips'); bar.hide(true); bar.badge('trips', 3); bar.setLabels({ home: 'Home' });
 *
 * Comportement (ne pas retoucher les réglages sans raison, ils ont été ajustés à l'œil sur téléphone) :
 * - au repos : pilule grise plate sous l'onglet actif ;
 * - au toucher : la pilule se change en lentille de verre qui gonfle et déborde de la barre, courbe
 *   le contour et la page derrière (réfraction SVG sur Chrome / Android, verre dépoli sur Safari) ;
 * - glisser le doigt : la lentille suit le doigt (ressort raide) puis se pose sur l'onglet le plus proche ;
 * - tap : glissé souple avec un léger rebond, étirement selon la vitesse ;
 * - uniquement transform et opacity animés, une seule boucle requestAnimationFrame qui s'arrête au repos. */
(() => {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* Réglages de la lentille, tels que dans DZ FLY */
  const LENS = { depth: 4.6, depthX: 3.4, bevel: 16, power: 2, dispersion: 0.06 };
  const GLASS = { borderRadius: 999, displace: 0.2, backgroundOpacity: 0, saturation: 1.4 };
  const PILL_GAP = 2;

  function create(opts) {
    const o = Object.assign({ tabs: [], active: null, onSelect: null, mount: document.body, label: 'Navigation' }, opts);
    const bar = document.createElement('nav');
    bar.className = 'lg-tabbar';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', o.label);
    bar.innerHTML =
      '<div class="lg-lens-pos" aria-hidden="true">' +
        '<div class="lg-pill"></div>' +
        '<div class="lg-glass"><span class="lg-glass-tint"></span><span class="lg-glass-spec"></span></div>' +
      '</div>' +
      o.tabs.map((t) =>
        `<button class="lg-tab" type="button" role="tab" data-tab="${esc(t.id)}" aria-selected="false" aria-label="${esc(t.label)}">${svg(t.icon)}<span>${esc(t.label)}</span><b class="lg-badge" hidden></b></button>`
      ).join('');
    o.mount.appendChild(bar);

    const pos = bar.querySelector('.lg-lens-pos');
    const pill = bar.querySelector('.lg-pill');
    const glassEl = bar.querySelector('.lg-glass');
    const glass = window.DZGlass ? window.DZGlass.create(glassEl, Object.assign({}, GLASS, { lens: LENS })) : null;
    const tabs = [...bar.querySelectorAll('.lg-tab')];
    const tabEl = (id) => tabs.find((b) => b.dataset.tab === id);

    /* ---------- Moteur à ressort ---------- */
    const S = { x: 0, v: 0, target: 0, g: 0, gv: 0, holding: false, dragging: false, pulseUntil: 0, raf: 0, last: 0, width: 0, visible: false, gw: 1, gh: 1, ph: 1 };
    const geom = (b) => {
      const br = bar.getBoundingClientRect();
      const tr = b.getBoundingClientRect();
      return { w: tr.width - PILL_GAP * 2, x: tr.left - br.left - bar.clientLeft + PILL_GAP };
    };
    function render() {
      const stretch = clamp(Math.abs(S.v) / 1500, 0, 0.42);
      const dir = Math.sign(S.v) || 1;
      pos.style.transform = `translate3d(${S.x}px,0,0)`;
      const g = clamp(S.g, -0.2, 1.25);
      pill.style.opacity = String(clamp(1 - g * 2.2, 0, 1));
      pill.style.transform = `scale(${1 + stretch * 0.6}, ${1 - stretch * 0.25})`;
      const sx0 = S.width / (S.gw || 1), sy0 = (S.ph || 1) / (S.gh || 1);
      const sx = sx0 + (1 - sx0) * g, sy = sy0 + (1 - sy0) * g;
      glassEl.style.visibility = g > 0.01 ? 'visible' : 'hidden';
      glassEl.style.opacity = String(clamp(g * 2.2, 0, 1));
      glassEl.style.transform = `translateX(${-dir * stretch * 10}px) scale(${sx * (1 + stretch)}, ${sy * (1 - stretch * 0.38)})`;
      bar.classList.toggle('is-liquid', g > 0.08);
    }
    function step(t) {
      const dt = Math.min(0.034, (t - (S.last || t)) / 1000) || 0.016;
      S.last = t;
      const k = S.dragging ? 900 : 260, c = 2 * Math.sqrt(k) * (S.dragging ? 0.85 : 0.62);
      S.v += (k * (S.target - S.x) - c * S.v) * dt;
      S.x += S.v * dt;
      const moving = Math.abs(S.target - S.x) > 3 || Math.abs(S.v) > 40;
      const want = S.holding || moving || t < S.pulseUntil ? 1 : 0;
      const kg = want ? 420 : 260, cg = 2 * Math.sqrt(kg) * (want ? 0.52 : 0.8);
      S.gv += (kg * (want - S.g) - cg * S.gv) * dt;
      S.g += S.gv * dt;
      render();
      const settled = !moving && !S.holding && t >= S.pulseUntil && Math.abs(S.g) < 0.004 && Math.abs(S.gv) < 0.02;
      if (settled) { S.x = S.target; S.v = 0; S.g = 0; S.gv = 0; render(); S.raf = 0; S.last = 0; return; }
      S.raf = requestAnimationFrame(step);
    }
    const kick = () => { if (!S.raf) { S.last = 0; S.raf = requestAnimationFrame(step); } };
    function sizeLens() {
      const w = geom(tabs[0]).w;
      if (w !== S.width) { S.width = w; pos.style.width = w + 'px'; }
      S.gw = glassEl.offsetWidth; S.gh = glassEl.offsetHeight; S.ph = pos.offsetHeight;
    }
    function moveLens(id, animate = true) {
      const b = tabEl(id);
      if (!b) { pos.style.opacity = '0'; S.visible = false; return; }
      sizeLens();
      const { x } = geom(b);
      S.target = x;
      if (!S.visible || !animate || reduce) { S.visible = true; pos.style.opacity = '1'; S.x = x; S.v = 0; render(); return; }
      S.pulseUntil = performance.now() + 260;
      kick();
    }
    let current = null;
    function select(id, animate = true) {
      if (current === id) return;
      current = id;
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
      moveLens(id, animate);
    }
    const activate = (id) => { select(id); o.onSelect && o.onSelect(id); };

    /* ---------- Toucher et glissé ---------- */
    let drag = null;
    const nearest = (clientX) => {
      let best = tabs[0], dist = Infinity;
      tabs.forEach((b) => { const r = b.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - clientX); if (d < dist) { dist = d; best = b; } });
      return best;
    };
    bar.addEventListener('pointerdown', (e) => {
      drag = { id: e.pointerId, startX: e.clientX, moved: false, tab: e.target.closest('.lg-tab') };
      if (S.visible) { S.holding = true; kick(); }
      try { bar.setPointerCapture(e.pointerId); } catch (err) {}
    });
    bar.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved && Math.abs(e.clientX - drag.startX) < 8) return;
      if (!drag.moved) { drag.moved = true; S.dragging = true; bar.classList.add('is-dragging'); }
      if (!S.visible) { S.visible = true; pos.style.opacity = '1'; sizeLens(); }
      S.holding = true;
      const left = bar.getBoundingClientRect().left + bar.clientLeft;
      S.target = clamp(e.clientX - left - S.width / 2, geom(tabs[0]).x, geom(tabs[tabs.length - 1]).x);
      const near = nearest(e.clientX);
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b === near)));
      kick();
    });
    const release = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const target = drag.moved ? nearest(e.clientX) : drag.tab;
      const wasDrag = drag.moved;
      drag = null;
      bar.classList.remove('is-dragging');
      S.holding = false; S.dragging = false;
      S.pulseUntil = performance.now() + 180;
      kick();
      if (!target) { if (current) moveLens(current); return; }
      if (wasDrag) current = null;
      activate(target.dataset.tab);
    };
    bar.addEventListener('pointerup', release);
    bar.addEventListener('pointercancel', () => {
      if (!drag) return;
      drag = null; S.holding = false; S.dragging = false; bar.classList.remove('is-dragging');
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === current)));
      if (current) moveLens(current);
      kick();
    });
    bar.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { const t = e.target.closest('.lg-tab'); if (t) { e.preventDefault(); activate(t.dataset.tab); } }
    });

    const resync = () => { if (current) { S.visible = false; moveLens(current, false); } };
    addEventListener('resize', resync);
    if (o.active) select(o.active, false);
    requestAnimationFrame(resync);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resync);

    return {
      el: bar,
      glass,
      select: (id) => { if (id && id !== current) select(id); },
      hide: (v) => bar.classList.toggle('lg-tabbar--hidden', Boolean(v)),
      badge: (id, n) => { const b = tabEl(id)?.querySelector('.lg-badge'); if (b) { b.textContent = String(n); b.hidden = !n; } },
      setLabels: (map) => { tabs.forEach((b) => { const l = map[b.dataset.tab]; if (l) { b.querySelector('span').textContent = l; b.setAttribute('aria-label', l); } }); resync(); },
      get current() { return current; }
    };
  }

  window.LiquidTabbar = { create, LENS, GLASS };
})();
