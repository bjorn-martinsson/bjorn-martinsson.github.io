// Projects page: the glasses game, built on PhysicsOfSight (assets/sight/*.js).
// A random patient looks at something through blurry eyes; the visitor turns three dials
// (sphere, cylinder, axis) until the picture is sharp. The blur is the real simulation:
// a point-spread function from the pupil and the focus error, convolved with the picture.
//
// Forward (→): first shows the answer, then goes to the next patient. Back (←): previous patient.
// To add a patient, add an entry to PATIENTS (and a picture to sight_targets.js if needed).
// Prescriptions are random within the given ranges.
(function () {
  'use strict';

  const P = eyePhysicsFactory();
  const step = (lo, hi, s) => lo + s * Math.floor(Math.random() * (Math.round((hi - lo) / s) + 1));
  const AXIS = () => step(5, 180, 5);

  // who, what they look at (a picture in sight_targets.js), how far away, how much they can still
  // focus (D), pupil (mm), whether they have astigmatism (if not, only the sphere dial is shown),
  // and the range their glasses prescription is drawn from. The first patient always comes first.
  const PATIENTS = [
    { who: 'Leo, 16', he: 'he', want: 'can’t read the whiteboard from the back of the lecture hall', target: 'board', dist: 8, acc: 10, pupil: 5,
      astig: false, rx: () => [step(-3.5, -1.75, 0.25), 0, 180] },
    { who: 'Margit, 72', he: 'she', want: 'got a birthday card but can’t read it', target: 'card', dist: 0.4, acc: 0.5, pupil: 3,
      astig: true, rx: () => [step(-0.5, 2, 0.25), step(-1.5, -0.5, 0.25), AXIS()] },
    { who: 'Amira, 34', he: 'she', want: 'can’t read the road signs when she drives at night', target: 'sign', dist: 45, acc: 6, pupil: 6.5,
      astig: true, rx: () => [step(-1.5, 0.25, 0.25), step(-2.5, -0.75, 0.25), AXIS()] },
    { who: 'Karl, 58', he: 'he', want: 'can’t read the price tags at the supermarket', target: 'price', dist: 0.5, acc: 0.75, pupil: 4,
      astig: true, rx: () => [step(0.5, 1.75, 0.25), step(-1.5, -0.5, 0.25), AXIS()] },
    { who: 'Sofia, 25', he: 'she', want: 'is reading the eye chart at the optician', target: 'chart', dist: 6, acc: 9, pupil: 4,
      astig: true, rx: () => [step(-2, 0.5, 0.25), step(-3, -1, 0.25), AXIS()] },
    { who: 'Nils, 41', he: 'he', want: 'is squinting at a poster across the waiting room', target: 'poster', dist: 4, acc: 3, pupil: 5,
      astig: true, rx: () => [step(-4, -2.75, 0.25), step(-1.5, -0.5, 0.25), AXIS()] },
  ];

  const makeTarget = pt => SightTargets[pt.target](pt.dist);

  const fmtD = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(2);
  const rxText = ([s, c, a]) => Math.abs(c) < 0.005 ? fmtD(s) : `${fmtD(s)} ${fmtD(c)} × ${Math.round(a)}°`;

  startBackground(api => {
    const { ctx } = api;
    const worker = new Worker(URL.createObjectURL(new Blob(
      [`(${workerMain})((${eyePhysicsFactory})());`], { type: 'text/javascript' })));

    /* ---------- the panel with the dials ---------- */
    const panel = document.createElement('div');
    panel.className = 'sight-panel';
    panel.innerHTML = `
      <div class="sight-head"><p class="sight-who"></p><button type="button" class="sight-info" aria-expanded="false" title="About this game">i</button></div>
      <div class="sight-more" hidden>
        <p><b>The glasses game</b>: a game based on my project <a href="https://bjorn-martinsson.github.io/PhysicsOfSight/">PhysicsOfSight</a>. Find the right correction for each patient.</p>
        <p>Your goal is to make the picture sharp.</p>
        <p><b>Sphere</b> fixes near- and far-sightedness. <b>Cylinder</b> and <b>axis</b> fix astigmatism.</p>
      </div>
      <label class="sight-row"><span>Sphere</span><input type="range" data-k="s" min="-6" max="6" step="0.25" value="0"><output></output></label>
      <label class="sight-row astig"><span>Cylinder</span><input type="range" data-k="c" min="-4" max="0" step="0.25" value="0"><output></output></label>
      <label class="sight-row astig"><span>Axis</span><input type="range" data-k="a" min="0" max="180" step="5" value="90"><output></output></label>
      <div class="sight-actions"><button type="button" data-act="answer">Show answer</button><button type="button" data-act="next">Next patient</button></div>
      <p class="sight-status" aria-live="polite"></p>`;
    document.body.appendChild(panel);
    const $ = s => panel.querySelector(s);
    const inputs = { s: $('[data-k="s"]'), c: $('[data-k="c"]'), a: $('[data-k="a"]') };

    /* ---------- state ---------- */
    const history = []; let pos = -1;
    const order = api.playlist(PATIENTS.length, 0);   // Leo first, then shuffled, no repeats until all have been seen
    let cur = null;           // { pt, rx, target, answer, solved, shown }
    let img = null;           // canvas with the latest simulated picture
    let busy = false, pending = null, reqId = 0, minId = 0, sharpT = 0;

    function params() {
      const [sph, cyl, axis] = cur.rx;
      return {
        sph, cyl, axis, rxVertex: 0.012, axial: 0, model: 'reduced', dist: cur.pt.dist, acc: cur.pt.acc,
        gon: true, gsph: +inputs.s.value, gcyl: +inputs.c.value, gaxis: +inputs.a.value, vertex: 12,
        pupil: cur.pt.pupil, squint: false, slit: cur.pt.pupil, slitang: 0, sa: 0, chroma: false, quality: 1000,
      };
    }
    // sharp enough? (the worst direction's focus error, judged relative to the pupil size)
    function isSharp() {
      const d = P.residual(params()).delta, [m1, m2] = P.meridians(d);
      const tol = Math.max(0.18, Math.min(0.35, 0.25 * 4 / cur.pt.pupil));
      return Math.max(Math.abs(m1.power), Math.abs(m2.power)) <= tol;
    }

    function request(level) {
      const msg = { type: 'render', id: ++reqId, p: { ...params(), pixAng: cur.target.pixAng, level, psfHi: false } };
      if (busy) { pending = msg; return; }
      busy = true; worker.postMessage(msg);
    }
    worker.onmessage = e => {
      const r = e.data;
      if (r.type === 'result' && r.id >= minId) {
        const c = document.createElement('canvas'); c.width = r.w; c.height = r.h;
        c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.out.buffer), r.w, r.h), 0, 0);
        img = c;
      }
      busy = false;
      if (pending) { const m = pending; pending = null; busy = true; worker.postMessage(m); }
    };

    function showValues() {
      inputs.s.nextElementSibling.textContent = fmtD(+inputs.s.value);
      inputs.c.nextElementSibling.textContent = fmtD(+inputs.c.value);
      inputs.a.nextElementSibling.textContent = `${inputs.a.value}°`;
    }

    // what was wrong with the patient's eyes, in plain words
    function diagnosis() {
      const [S, C, A] = cur.rx, pt = cur.pt, name = pt.who.split(',')[0], age = pt.who.split(', ')[1];
      const He = pt.he[0].toUpperCase() + pt.he.slice(1), his = pt.he === 'he' ? 'his' : 'her';
      const how = v => Math.abs(v) <= 1 ? 'slightly' : Math.abs(v) <= 3 ? 'moderately' : 'strongly';
      const out = [];
      if (S < -0.12) out.push(`${name} is ${how(S)} near-sighted (myopia, ${fmtD(S)}): ${his} eye focuses too strongly, so things far away are blurry.`);
      else if (S > 0.12) out.push(`${name} is ${how(S)} far-sighted (hyperopia, ${fmtD(S)}): ${his} eye focuses too weakly${pt.acc > 3 ? `. At ${age} ${pt.he} can make up for it by focusing harder, but it is tiring` : ''}.`);
      else out.push(`${name} is neither near- nor far-sighted.`);
      if (Math.abs(C) > 0.12) out.push(`${He} also has astigmatism (${fmtD(C)} at ${Math.round(A)}°): ${his} eye focuses more strongly in one direction than in the other, which the cylinder lens evens out.`);
      const need = 1 / pt.dist, add = need - pt.acc;
      if (pt.dist < 1 && add > 0.12) out.push(`And at ${age} the lens inside ${his} eye has stiffened (presbyopia): it can only refocus about ${pt.acc.toFixed(2)} D, but seeing clearly at ${Math.round(pt.dist * 100)} cm takes ${need.toFixed(2)} D. Reading glasses add the missing ${add.toFixed(2)} D.`);
      if (pt.pupil >= 6) out.push(`At night ${his} pupils open to ${pt.pupil} mm, which makes every error in the eye look much blurrier.`);
      if (pt.target === 'poster') out.push('And the poster? It is a hybrid image: blurry eyes only see its coarse shapes, which form Marilyn Monroe, while sharp eyes see the fine lines, which form Albert Einstein. <span class="sight-credit">(Hybrid image: public domain, from Wikimedia Commons.)</span>');
      return out.join(' ');
    }

    function status() {
      const st = $('.sight-status'), name = cur.pt.who.split(',')[0];
      if (cur.shown) {
        st.innerHTML = `The right glasses for ${name}: <b>${rxText(cur.answer)}</b><span class="sight-why">${diagnosis()}</span>`;
      } else if (cur.solved) {
        const mine = [+inputs.s.value, +inputs.c.value, +inputs.a.value];
        let extra = '';
        if (mine[0] < cur.answer[0] - 0.2) extra = ` Sharp, but ${name} has to strain to see through it. An optician would choose the weakest lens that works: <b>${fmtD(cur.answer[0])}</b>.`;
        st.innerHTML = `<b>Sharp!</b> You chose ${rxText(mine)}. The right glasses for ${name}: <b>${rxText(cur.answer)}</b>.${extra}<span class="sight-why">${diagnosis()}</span>`;
      } else st.textContent = '';
      panel.classList.toggle('won', cur.solved || cur.shown);
      if (R) fitPanel();   // the text may have grown: the picture stays put, the panel scrolls if needed
    }

    // when the picture turns sharp, the dials stop for a moment, so a slider that is still being
    // dragged doesn't run past the sharp spot before you notice
    let lockT = 0;
    function lockDials(ms) {
      clearTimeout(lockT);
      for (const k in inputs) inputs[k].disabled = true;
      panel.classList.add('locked');
      lockT = setTimeout(() => { for (const k in inputs) inputs[k].disabled = false; panel.classList.remove('locked'); }, ms);
    }

    function check() {
      if (!cur.solved && !cur.shown && isSharp()) { cur.solved = true; sharpT = 0; lockDials(1500); request(0); }
      status();
    }

    function open(entry) {
      cur = entry; img = null; minId = reqId + 1;
      $(".sight-who").innerHTML = `<b>${cur.pt.who}</b>, ${cur.pt.want}.`;
      inputs.s.value = cur.dials[0]; inputs.c.value = cur.dials[1]; inputs.a.value = cur.dials[2];
      panel.classList.toggle('no-astig', !cur.pt.astig);   // the first patient only needs the sphere dial
      showValues();
      const c = cur.target.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      worker.postMessage({ type: 'image', w: c.width, h: c.height, rgba: d.data, previewMax: 420 }, [d.data.buffer]);
      request(0); status(); layout();
    }
    function newPatient() {
      const pt = PATIENTS[order.next()];
      const e = { pt, rx: pt.rx(), dials: [0, 0, 90], solved: false, shown: false };
      e.target = makeTarget(pt);
      cur = e;
      e.answer = P.perfectGlasses(params(), false, pt.dist).map((v, i) => i === 2 ? v : Math.round(v * 4) / 4);
      history.splice(pos + 1); history.push(e); pos = history.length - 1;
      open(e);
    }
    function saveDials() { if (cur) cur.dials = [+inputs.s.value, +inputs.c.value, +inputs.a.value]; }
    function reveal() {
      cur.shown = true; sharpT = 0;
      inputs.s.value = cur.answer[0]; inputs.c.value = cur.answer[1]; inputs.a.value = Math.round(cur.answer[2] / 5) * 5 % 180 || 180;
      showValues(); request(0); status();
    }
    function next() { saveDials(); if (pos < history.length - 1) open(history[++pos]); else newPatient(); }

    for (const k in inputs) {
      inputs[k].addEventListener('input', () => { showValues(); request(1); check(); });
      inputs[k].addEventListener('change', () => { request(0); check(); });
    }
    panel.addEventListener('click', e => {
      if (e.target.closest('.sight-info')) {
        const more = $('.sight-more'), open = more.hidden;
        more.hidden = !open; e.target.closest('.sight-info').setAttribute('aria-expanded', open); layout(); return;
      }
      const act = e.target.dataset && e.target.dataset.act;
      if (act === 'answer') reveal();
      if (act === 'next') next();
    });

    /* ---------- layout: picture above, panel below, inside the free area ---------- */
    let R = null;   // where the picture goes
    // the picture's size depends only on the dials part of the panel, never on the text that appears
    // when a patient is solved, so the picture doesn't shrink when that text shows up
    function layout() {
      const A = api.free(), show = !api.narrow || api.full;
      if (panel.parentNode !== api.host) api.host.appendChild(panel);   // on top of the canvas, wherever it is
      panel.classList.toggle('hidden', !show);
      const pw = Math.min(A.w, api.rem * 30);
      panel.style.width = pw + 'px';
      const st = $('.sight-status'), mo = $('.sight-more'), moHidden = mo.hidden;
      st.style.display = 'none'; mo.hidden = true; panel.style.maxHeight = '';
      const ph = show ? panel.offsetHeight : 0, gap = api.rem;
      st.style.display = ''; mo.hidden = moHidden;
      const c = cur && cur.target.canvas, ar = c ? c.width / c.height : 1.5;
      // leave some room under the dials for the text that appears when solved (it scrolls if longer)
      const room = show ? Math.min(ph + api.rem * 7, Math.max(ph, A.h * 0.45)) : 0;
      const hMax = A.h - room - gap, w = Math.min(A.w, hMax * ar), h = w / ar;
      R = { x: A.x + (A.w - w) / 2, y: A.y + Math.max(0, (A.h - (h + gap + room)) / 2), w, h };   // picture and panel centred together
      panel.style.left = (A.x + (A.w - pw) / 2) + 'px';
      panel.style.top = (R.y + h + gap) + 'px';
      fitPanel();
    }
    // the panel may grow below the picture down to the bottom of the area, and scrolls beyond that
    function fitPanel() {
      const A = api.free(), top = parseFloat(panel.style.top) || 0;
      panel.style.maxHeight = Math.max(api.rem * 8, A.y + A.h - top) + 'px';
    }

    newPatient();

    return {
      resize: layout,
      forward() { if (!cur.solved && !cur.shown) reveal(); else next(); },
      back() { if (pos > 0) { saveDials(); open(history[--pos]); } },
      frame(dt) {
        sharpT += dt;
        ctx.fillStyle = '#0b0c0a'; ctx.fillRect(0, 0, api.width, api.height);
        if (!R) return;
        ctx.save();
        if (api.narrow && !api.full) ctx.globalAlpha = 0.35;
        if (img) {   // nothing is shown until the first simulated (blurred) picture has arrived
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, R.x, R.y, R.w, R.h);
        }
        if ((cur.solved || cur.shown) && sharpT < 1200) {   // a soft flash when it snaps into focus
          ctx.strokeStyle = `rgba(156,197,138,${0.8 * (1 - sharpT / 1200)})`; ctx.lineWidth = 3;
          ctx.strokeRect(R.x - 4, R.y - 4, R.w + 8, R.h + 8);
        }
        ctx.restore();
      },
    };
  }, { play: false, speed: false, tall: true });
})();
