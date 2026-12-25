// Shared behaviour for every page:
//  - marks the current page in the nav
//  - video-player style controls under the animation: back, play/pause, forward, speed, fullscreen
//    (keyboard: ← / → back and forward, K or space play/pause, F fullscreen)
//  - the background runner: a full-screen canvas that a page's background module draws on
//  - a shuffled playlist helper for backgrounds
//  - the "show email" button (assembles the address only when clicked)
//
// A background module calls startBackground(factory). The factory gets an `api` object and returns
// { resize(), frame(dt), forward?(), back?() }. frame is called every animation frame with dt in ms
// (already multiplied by the speed setting) and must draw the whole canvas. If forward/back exist,
// the skip buttons are shown: forward should first jump to the finished animation, and on the next
// press go to the next one; back goes to the previous one.
// api.free() is the area to draw in. On wide screens that is the empty part of the screen right of the
// text, below the header; in fullscreen mode the whole screen. When there is no room beside the text
// (phones, half a screen), the canvas moves into a box of its own in the page, after the first card
// (api.stage is then true), so it is never hidden behind the text. api.panels() splits the area into
// equal panels. api.host is the element that holds the canvas, for any HTML a background puts on top.
(function () {
  'use strict';

  /* ---------- nav: highlight the current page ---------- */
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a').forEach(a => {
    if ((a.getAttribute('href') || '').split('#')[0] === here) a.setAttribute('aria-current', 'page');
  });

  /* ---------- show email ---------- */
  // <button class="link email" data-u="(user reversed)" data-d="(domain reversed)">show email</button>
  document.querySelectorAll('button.email').forEach(b => {
    b.addEventListener('click', () => {
      const rev = s => s.split('').reverse().join('');
      const addr = rev(b.dataset.u) + '@' + rev(b.dataset.d);
      const a = document.createElement('a');
      a.href = 'mailto:' + addr; a.textContent = addr;
      b.replaceWith(a);
    });
  });

  /* ---------- icons for the controls ---------- */
  const svg = d => `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  const ICON = {
    play: svg('M7 4.5v15l13-7.5z'),
    pause: svg('M6 4.5h4v15H6zM14 4.5h4v15h-4z'),
    back: svg('M5 5h2.5v14H5zM19 5v14L8.5 12z'),
    forward: svg('M16.5 5H19v14h-2.5zM5 5v14l10.5-7z'),
    full: svg('M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z'),
    exit: svg('M8 4h2v6H4V8h4zM14 4h2v4h4v2h-6zM4 14h6v6H8v-4H4zM14 14h6v2h-4v4h-2z'),
  };

  /* ---------- background runner ---------- */
  // options: { play: false } hides play/pause, { speed: false } hides the speed button
  window.startBackground = function (factory, opts = {}) {
    const canvas = document.createElement('canvas');
    canvas.id = 'bg'; canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const api = {
      canvas, ctx, width: 0, height: 0, dpr: 1, rem: 16, reducedMotion, area: null, narrow: false, full: false,
      stage: false, host: document.body,
      free() { return api.area; },
      // split the free area into n equal panels side by side, n as large as fits (<= maxN)
      panels(minW, maxN = 1, gap = 2 * api.rem) {
        const a = api.area;
        const n = api.narrow ? 1 : Math.max(1, Math.min(maxN, Math.floor((a.w + gap) / (minW + gap))));
        const w = (a.w - gap * (n - 1)) / n;
        return Array.from({ length: n }, (_, i) => ({ x: a.x + i * (w + gap), y: a.y, w, h: a.h }));
      },
      // centred italic label, used for the names under the backgrounds
      label(text, cx, y, alpha = 1, size = 1) {
        if (alpha <= 0 || !text) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `italic ${(api.rem * 1.05 * size).toFixed(1)}px ui-serif, Georgia, "Times New Roman", serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = '#c9c7bb';
        // too wide for the screen: break after "name:" into two lines, then shrink if still needed
        const maxW = api.width - api.rem * 2, fs = api.rem * 1.05 * size;
        let lines = [text];
        if (ctx.measureText(text).width > maxW && text.includes(': ')) { const k = text.indexOf(': '); lines = [text.slice(0, k + 1), text.slice(k + 2)]; }
        const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
        if (widest > maxW) ctx.font = ctx.font.replace(/[\d.]+px/, (fs * maxW / widest).toFixed(1) + 'px');
        lines.forEach((l, i) => ctx.fillText(l, cx, y + i * fs * 1.3));
        ctx.restore();
      },
      // shuffled order without repeats until everything has been shown; `first` (if given) plays
      // first; back/forward walk through the history
      playlist(n, first = -1) {
        const hist = [], firsts = [].concat(first).filter(x => x >= 0 && x < n); let pos = -1, queue = [];   // first: an index, or a list of indices that always play first, in order
        const refill = () => {
          queue = Array.from({ length: n }, (_, i) => i);
          for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [queue[i], queue[j]] = [queue[j], queue[i]]; }
          if (n > 1 && hist.length && queue[0] === hist[hist.length - 1]) queue.push(queue.shift());
        };
        return {
          next() {
            if (pos < hist.length - 1) return hist[++pos];
            if (!queue.length) refill();
            let v;
            if (hist.length < firsts.length) { v = firsts[hist.length]; queue = queue.filter(x => x !== v); }
            else v = queue.shift();
            hist.push(v); pos++;
            return v;
          },
          prev() { if (pos > 0) pos--; return hist[pos]; },
          current() { return hist[pos]; },
        };
      },
    };
    let bg = null, paused = reducedMotion, speed = 1;
    const isFull = () => document.body.classList.contains('peek');

    // the box the canvas moves into when there is no room beside the text: after the first card (or the
    // card marked data-stage-after), outside any two-column grid
    let controls = null;   // made further down, once the background is known
    const stageBox = document.createElement('div');
    stageBox.className = 'stage' + (opts.tall ? ' tall' : '');
    stageBox.hidden = true;
    {
      const cards = [...document.querySelectorAll('main .card')];
      let after = document.querySelector('main [data-stage-after]') || cards[0];   // a page can pick the card
      if (after) {
        const grid = after.closest('.grid'); if (grid) after = grid;
        after.after(stageBox);
      } else (document.querySelector('main') || document.body).appendChild(stageBox);
    }
    let onScreen = true;
    if ('IntersectionObserver' in window)
      new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; }, { rootMargin: '100px' }).observe(stageBox);

    // decide where the canvas goes: 'full' (fullscreen), 'side' (beside the text) or 'stage'
    function chooseMode() {
      if (isFull()) return 'full';
      const content = document.querySelector('main > :not(.stage)');
      const right = content ? content.getBoundingClientRect().right : 0;
      const pad = Math.max(18, Math.min(64, innerWidth * 0.03));
      const room = innerWidth - pad - (right + 2.5 * api.rem);
      return room >= Math.max(400, innerWidth * 0.3) ? 'side' : 'stage';
    }

    function place(mode) {
      api.stage = mode === 'stage';
      stageBox.hidden = !api.stage;
      const host = api.stage ? stageBox : document.body;
      if (canvas.parentNode !== host) host.prepend(canvas);
      if (controls && controls.parentNode !== host) host.appendChild(controls);
      api.host = host;
    }

    function measure() {
      const pad = Math.max(18, Math.min(64, api.width * 0.03));
      api.full = isFull(); api.narrow = false;
      if (controls) { controls.classList.remove('dock'); controls.style.left = controls.style.top = ''; }
      if (api.full) {   // fullscreen: the whole screen, leaving room for the control bar
        api.area = { x: pad, y: pad, w: api.width - 2 * pad, h: api.height - 2 * pad - api.rem * 3 };
        return;
      }
      if (api.stage) {   // its own box: all of it, with a small margin and the controls at the bottom
        const m = api.rem * 1.1;
        api.area = { x: m, y: m, w: api.width - 2 * m, h: api.height - 2 * m };
        dock();
        return;
      }
      const nav = document.querySelector('.nav');
      // the header scrolls with the page but the background is fixed: measure from the top of the
      // page, so a reload while scrolled down gives the same layout
      const top = (nav ? nav.getBoundingClientRect().bottom + scrollY : 0) + api.rem * 0.8;
      const content = document.querySelector('main > :not(.stage)');
      const right = content ? content.getBoundingClientRect().right : 0;
      const x0 = right + 2.5 * api.rem, x1 = api.width - pad;
      api.area = { x: x0, y: top, w: x1 - x0, h: Math.max(200, api.height - pad - top) };
      dock();
    }

    // the controls sit in a strip at the bottom of the area, centred under the animation
    function dock() {
      if (!controls) return;
      const a = api.area, strip = api.rem * 3.2;
      a.h -= strip;
      controls.classList.add('dock');
      controls.style.left = (a.x + a.w / 2) + 'px';
      controls.style.top = (a.y + a.h + strip - api.rem * 2.7) + 'px';
    }

    function resize() {
      api.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      place(chooseMode());
      api.dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (api.stage) { api.width = stageBox.clientWidth; api.height = stageBox.clientHeight; }
      else { api.width = innerWidth; api.height = innerHeight; }
      canvas.width = Math.round(api.width * api.dpr);
      canvas.height = Math.round(api.height * api.dpr);
      ctx.setTransform(api.dpr, 0, 0, api.dpr, 0, 0);
      measure();
      if (bg) { bg.resize && bg.resize(); bg.frame(0); }
    }

    addEventListener('resize', resize);
    resize();
    bg = factory(api);
    bg.resize && bg.resize();
    bg.frame(0);

    /* ---------- controls ---------- */
    controls = document.createElement('div');
    controls.className = 'controls';
    const mk = (html, title, onClick, cls = '') => {
      const b = document.createElement('button');
      b.type = 'button'; b.innerHTML = html; b.title = title; b.setAttribute('aria-label', title);
      if (cls) b.className = cls;
      b.addEventListener('click', () => onClick(b));
      controls.appendChild(b); return b;
    };
    const skip = typeof bg.forward === 'function';
    const doBack = () => { if (bg.back) { bg.back(); bg.frame(0); } };
    const doForward = () => { if (bg.forward) { bg.forward(); bg.frame(0); } };
    if (skip) mk(ICON.back, 'Previous (←)', doBack);
    const playBtn = opts.play === false ? null : mk(paused ? ICON.play : ICON.pause, 'Play / pause (K)', () => togglePlay());
    if (skip) mk(ICON.forward, 'Skip to the end, then next (→)', doForward);
    const speeds = [0.5, 1, 2, 4];
    const speedBtn = opts.speed === false ? null : mk('1×', 'Speed', b => {
      speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
      b.textContent = `${speed}×`;
    }, 'speed');
    const fullBtn = mk(ICON.full, 'Fullscreen (F)', () => toggleFull());
    void speedBtn;
    api.host.appendChild(controls); resize();

    function togglePlay() { if (!playBtn) return; paused = !paused; playBtn.innerHTML = paused ? ICON.play : ICON.pause; }
    function setFull(on) {
      document.body.classList.toggle('peek', on);
      fullBtn.innerHTML = on ? ICON.exit : ICON.full;
      fullBtn.title = on ? 'Exit fullscreen (F)' : 'Fullscreen (F)';
      resize(); poke();
    }
    function toggleFull() {
      const on = !isFull();
      const de = document.documentElement;
      if (on && de.requestFullscreen) de.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      setFull(on);
    }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && isFull()) setFull(false); });

    // in fullscreen the control bar fades out when the mouse is still
    let idle = 0;
    function poke() { controls.classList.remove('idle'); clearTimeout(idle); if (isFull()) idle = setTimeout(() => controls.classList.add('idle'), 2500); }
    addEventListener('mousemove', poke); addEventListener('touchstart', poke);

    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight' && skip) { doForward(); poke(); }
      else if (e.key === 'ArrowLeft' && skip) { doBack(); poke(); }
      else if (e.key === 'k' || e.key === 'K' || (e.key === ' ' && isFull())) { e.preventDefault(); togglePlay(); poke(); }
      else if (e.key === 'f' || e.key === 'F') toggleFull();
      else if (e.key === 'Escape' && isFull()) setFull(false);
    });

    // fonts can change the text width after load; re-measure once everything is in
    addEventListener('load', resize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);

    let last = performance.now();
    function loop(now) {
      const dt = Math.max(0, Math.min(100, now - last)); last = now;
      if (!paused && !document.hidden && (onScreen || !api.stage)) bg.frame(dt * speed);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    return api;
  };
})();
