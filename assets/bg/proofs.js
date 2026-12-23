// Math page background: proofs of well-known theorems written slowly in chalk, straight on the
// dark background, surrounded by faint leftover formulas like on a well-used blackboard.
// The theorem's name appears when the proof is finished; then an eraser wipes everything,
// leaving a blurred ghost.
// Add your own to PROOFS (keep the theorem's name out of the text until the last line) and
// to SCRIBBLES (the random formulas around the proof).
(function () {
  'use strict';

  const CHAR_MS = 420, SPACE_MS = 200, NEWLINE_MS = 2200;   // writing speed (slow on purpose)
  const HOLD_MS = 12000, ERASE_MS = 2800;
  const CHALK = 'rgba(238,236,224,0.92)';
  const FONT = '"Caveat", "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';

  const PROOFS = [
    { name: 'The chain rule', text:
      'Let g be differentiable at a, and f at b = g(a).\n' +
      'Put φ(y) = (f(y) − f(b)) / (y − b) for y ≠ b,  and φ(b) = f′(b).\n' +
      'Then φ is continuous at b, and f(y) − f(b) = φ(y)·(y − b) for all y.\n' +
      'So  (f(g(x)) − f(g(a))) / (x − a)  =  φ(g(x)) · (g(x) − g(a)) / (x − a).\n' +
      'As x → a:  φ(g(x)) → f′(g(a))  and  (g(x) − g(a)) / (x − a) → g′(a).\n' +
      'Hence  (f∘g)′(a) = f′(g(a)) · g′(a).   ∎' },
    { name: 'The Cauchy–Schwarz inequality', text:
      'If y = 0 there is nothing to prove. Otherwise, for every real t,\n' +
      '0 ≤ |x + t·y|²  =  |x|² + 2t⟨x, y⟩ + t²|y|².\n' +
      'A quadratic in t that is never negative has discriminant ≤ 0:\n' +
      '4⟨x, y⟩² − 4|x|²|y|² ≤ 0.\n' +
      'So  |⟨x, y⟩| ≤ |x|·|y|.   ∎' },
    { name: 'The AM–GM inequality (two numbers)', text:
      'Let a, b ≥ 0.\n' +
      '0 ≤ (√a − √b)²  =  a − 2√(ab) + b.\n' +
      'So  √(ab) ≤ (a + b) / 2,\n' +
      'with equality exactly when a = b.   ∎' },
    { name: 'The sum 1 + 2 + … + n (Gauss)', text:
      'S  =  1  +  2  +  …  +  n\n' +
      'S  =  n  +  (n − 1)  +  …  +  1\n' +
      'Adding column by column, every column sums to n + 1:\n' +
      '2S = n(n + 1),   so   S = n(n + 1) / 2.   ∎' },
    { name: 'The geometric series', text:
      'S  =  1 + r + r² + … + rⁿ\n' +
      'rS  =  r + r² + … + rⁿ + rⁿ⁺¹\n' +
      'Subtract:   S − rS = 1 − rⁿ⁺¹.\n' +
      'So for r ≠ 1,   S = (1 − rⁿ⁺¹) / (1 − r).   ∎' },
    { name: 'There are infinitely many primes (Euclid)', text:
      'Suppose p₁, p₂, …, pₖ were all the primes.\n' +
      'Let N = p₁p₂⋯pₖ + 1. Then N > 1, so some prime q divides N.\n' +
      'q is one of the pᵢ, so q also divides N − p₁p₂⋯pₖ = 1.\n' +
      'No prime divides 1. Contradiction.   ∎' },
    { name: '√2 is irrational', text:
      'Suppose x² = 2 with x = a/b in lowest terms.\n' +
      'Then a² = 2b², so a² is even, so a is even. Write a = 2c.\n' +
      'Then 4c² = 2b², so b² = 2c², and b is even too.\n' +
      'But a/b was in lowest terms. Contradiction.   ∎' },
    { name: 'The real numbers are uncountable (Cantor)', text:
      'Suppose f : ℕ → [0, 1) is onto. Write f(n) = 0.dₙ₁ dₙ₂ dₙ₃ …\n' +
      'Let x = 0.e₁ e₂ e₃ …  where  eₙ = 5 if dₙₙ ≠ 5,  and eₙ = 4 otherwise.\n' +
      'Then x differs from f(n) in the n-th digit, for every n.\n' +
      'So x is not f(n) for any n. Contradiction.   ∎' },
    { name: 'The handshake lemma', text:
      'Count the pairs (v, e) where v is an endpoint of the edge e.\n' +
      'Counting by vertices:  Σ deg(v).    Counting by edges:  2|E|.\n' +
      'So  Σ deg(v) = 2|E|  is even,\n' +
      'and the number of vertices of odd degree is even.   ∎' },
  ];

  const SCRIBBLES = [
    'e^{iπ} + 1 = 0', '∫₀^∞ e^{−x²} dx = √π / 2', 'Σ 1/n² = π²/6', 'det(AB) = det A · det B',
    'V − E + F = 2', 'lim (1 + 1/n)ⁿ = e', 'ζ(s) = Σ n⁻ˢ', 'gcd(a, b) = ax + by',
    'a ≡ b (mod m)', 'O(n log n)', 'P(A|B) = P(B|A) P(A) / P(B)', '|G| = |H| · [G : H]',
    '∂²u/∂t² = c² Δu', 'f(x) = Σ f⁽ⁿ⁾(a)(x − a)ⁿ / n!', 'ε > 0  ∃ δ > 0', 'A = U Σ Vᵀ',
    '∀x ∃y : x < y', 'λ₁ ≥ λ₂ ≥ … ≥ λₙ', '(n choose k) = n! / (k!(n − k)!)', 'x̂(ξ) = ∫ x(t) e^{−2πiξt} dt',
    'H₀ : μ = 0', 'p ⇒ q  ≡  ¬q ⇒ ¬p', 'T(n) = 2T(n/2) + O(n)', 'χ(G) ≤ Δ(G) + 1',
    'sin²θ + cos²θ = 1', 'Ker φ ◁ G', '‖Ax‖ ≤ ‖A‖ ‖x‖', 'Pr[X ≥ a] ≤ E[X] / a',
  ];

  const jit = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; };
  const supportsFilter = (() => { const c = document.createElement('canvas').getContext('2d'); return 'filter' in c; })();

  startBackground(api => {
    const { ctx } = api;
    const chalk = document.createElement('canvas'), kctx = chalk.getContext('2d');   // everything written
    const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
    const noise = document.createElement('canvas'); noise.width = noise.height = 96;
    { const n = noise.getContext('2d'), img = n.createImageData(96, 96);
      for (let i = 0; i < img.data.length; i += 4) img.data[i + 3] = Math.random() < 0.3 ? 60 + Math.random() * 120 : 0;
      n.putImageData(img, 0, 0); }

    const pl = api.playlist(PROOFS.length);
    let A = null, B = null, cur = null, glyphs = [], t = 0, stage = 'write', next = 0, size = 24, lastEx = 0, seed = 1;

    function layout() {
      A = api.free();
      for (const c of [chalk, tmp]) { c.width = api.canvas.width; c.height = api.canvas.height; }
      kctx.setTransform(api.dpr, 0, 0, api.dpr, 0, 0);
      if (cur) { place(); scribble(); for (let i = 0; i < next; i++) commit(glyphs[i]); }
    }

    // where every character of the proof goes; B is the proof's bounding box
    function place() {
      const lines = cur.text.split('\n');
      const maxW = Math.min(A.w * 0.92, api.rem * 50);
      size = api.rem * 2.3;
      ctx.font = `${size}px ${FONT}`;
      const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
      size = Math.min(size, size * maxW / widest, A.h * 0.6 / (lines.length * 1.5));
      ctx.font = `${size}px ${FONT}`;
      const lh = size * 1.5, w = Math.max(...lines.map(l => ctx.measureText(l).width)), h = lines.length * lh;
      B = { x: A.x + (A.w - w) / 2, y: A.y + (A.h - h) / 2 - api.rem, w, h };
      glyphs = [];
      let idx = 0;
      lines.forEach((ln, li) => {
        for (let ci = 0; ci < ln.length; ci++, idx++) {
          glyphs.push({ ch: ln[ci], x: B.x + ctx.measureText(ln.slice(0, ci)).width + jit(idx, 4) * 1.2,
                        y: B.y + size + li * lh + jit(idx, 5) * size * .05, rot: jit(idx, 6) * 0.06,
                        nl: ci === ln.length - 1 });
        }
        idx++;
      });
    }

    function drawText(g, text, x, y, px, rot, alpha) {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.font = `${px}px ${FONT}`; g.globalAlpha = alpha; g.fillStyle = CHALK;
      g.shadowColor = 'rgba(238,236,224,.3)'; g.shadowBlur = px * .06;
      g.fillText(text, 0, 0); g.restore();
    }
    function chalkify(x, y, w, h) {   // knock a few speckles out of fresh chalk
      kctx.save(); kctx.globalCompositeOperation = 'destination-out'; kctx.globalAlpha = 0.3;
      kctx.fillStyle = kctx.createPattern(noise, 'repeat'); kctx.fillRect(x, y, w, h); kctx.restore();
    }
    function commit(gl) { drawText(kctx, gl.ch, gl.x, gl.y, size, gl.rot, 1); chalkify(gl.x - size * .1, gl.y - size, size * 1.2, size * 1.35); }

    // faint formulas around the proof: some readable, some blurred as if half-erased earlier
    function scribble() {
      const placed = [B && { x: B.x - api.rem * 2, y: B.y - api.rem * 2, w: B.w + api.rem * 4, h: B.h + api.rem * 5 }];
      const pool = SCRIBBLES.map((x, i) => [jit(seed, i), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
      let n = 0, pi = 0;
      for (let tries = 0; tries < 300 && n < 9 && pi < pool.length; tries++) {
        const text = pool[pi];
        const px = api.rem * (1.1 + Math.abs(jit(seed + tries, 1)) * 1.1);
        kctx.font = `${px}px ${FONT}`;
        const w = kctx.measureText(text).width, h = px * 1.3;
        const x = A.x + (Math.abs(jit(seed + tries, 2) + .5) % 1) * Math.max(1, A.w - w);
        const y = A.y + px + (Math.abs(jit(seed + tries, 3) + .5) % 1) * Math.max(1, A.h - h - api.rem * 2);
        const box = { x: x - 10, y: y - px - 10, w: w + 20, h: h + 20 };
        if (placed.some(p => p && box.x < p.x + p.w && p.x < box.x + box.w && box.y < p.y + p.h && p.y < box.y + box.h)) continue;
        placed.push(box); n++; pi++;
        const rot = jit(seed + tries, 4) * 0.12;
        if (supportsFilter && n % 3 !== 0) {
          kctx.save(); kctx.filter = `blur(${(px * .12).toFixed(1)}px)`;
          drawText(kctx, text, x, y, px, rot, 0.2); kctx.restore();
        } else {
          drawText(kctx, text, x, y, px, rot, 0.3); chalkify(x, y - px, w, h);
        }
      }
    }

    function newProof(idx) {
      cur = PROOFS[idx]; seed = (Math.random() * 1000) | 0;
      place(); scribble(); next = 0; t = 0; stage = 'write';
      if (api.reducedMotion) { glyphs.forEach(commit); next = glyphs.length; stage = 'hold'; }
    }

    // erase a vertical strip: clear it and put back a faint, blurred copy (a smudge, not a printout)
    function eraseStrip(x0, x1) {
      const d = api.dpr, sx = Math.max(0, Math.floor(x0 * d)), sw = Math.min(chalk.width, Math.ceil(x1 * d)) - sx;
      if (sw <= 0) return;
      tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, tmp.width, tmp.height);
      tctx.drawImage(chalk, sx, 0, sw, chalk.height, sx, 0, sw, chalk.height);
      kctx.save(); kctx.setTransform(1, 0, 0, 1, 0, 0);
      kctx.clearRect(sx, 0, sw, chalk.height);
      if (supportsFilter) kctx.filter = `blur(${(6 * d).toFixed(1)}px)`;
      kctx.globalAlpha = supportsFilter ? 0.22 : 0.08;
      kctx.drawImage(tmp, sx, 0, sw, chalk.height, sx + 4 * d, 0, sw, chalk.height);
      kctx.restore();
    }

    layout();
    newProof(pl.next());
    const wipe = () => eraseStrip(A.x - 40, A.x + A.w + 40);

    const delay = gl => gl.ch === ' ' ? SPACE_MS : CHAR_MS;
    return {
      resize: layout,
      // forward: finish writing the proof (and show its name), then the next proof; back: previous
      forward() {
        if (stage === 'write') { while (next < glyphs.length) commit(glyphs[next++]); stage = 'hold'; t = 0; }
        else { wipe(); newProof(pl.next()); }
      },
      back() { wipe(); newProof(pl.prev()); },
      frame(dt) {
        t += dt;
        if (stage === 'write') {
          while (next < glyphs.length) {
            const g = glyphs[next], need = delay(g) + (next > 0 && glyphs[next - 1].nl ? NEWLINE_MS : 0);
            if (t < need) break;
            t -= need; commit(g); next++;
          }
          if (next >= glyphs.length) { stage = 'hold'; t = 0; }
        } else if (stage === 'hold' && t > HOLD_MS && !api.reducedMotion) { stage = 'erase'; t = 0; lastEx = A.x; }
        else if (stage === 'erase' && t > ERASE_MS) { eraseStrip(lastEx, A.x + A.w + 20); newProof(pl.next()); }

        ctx.fillStyle = '#0b0c0a'; ctx.fillRect(0, 0, api.width, api.height);
        ctx.drawImage(chalk, 0, 0, api.width, api.height);
        if (stage === 'write' && next < glyphs.length && glyphs[next].ch !== ' ') {   // the character being written
          const gl = glyphs[next], k = Math.min(1, t / delay(gl));
          drawText(ctx, gl.ch, gl.x, gl.y, size * (0.92 + 0.08 * k), gl.rot, 0.9 * k);
        }
        if (stage === 'erase') {   // a felt eraser sweeps across, zig-zagging up and down
          const k = t / ERASE_MS, ew = api.rem * 6, eh = api.rem * 3;
          const ex = A.x - ew + (A.w + 2 * ew) * k;
          const ey = A.y + A.h * (0.5 + 0.42 * Math.sin(k * Math.PI * 9)) - eh / 2;
          if (ex + ew > lastEx + ew * 0.7) { eraseStrip(lastEx, ex + ew); lastEx = ex + ew; }   // in chunks, so the smudge has no stripes
          ctx.fillStyle = '#5a4632'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(ex, ey, ew, eh, 6) : ctx.rect(ex, ey, ew, eh); ctx.fill();
          ctx.fillStyle = '#8e897c'; ctx.fillRect(ex, ey + eh * 0.72, ew, eh * 0.28);
        }
        if (stage !== 'write') {   // the theorem's name, once the proof is done
          const a = stage === 'erase' ? Math.max(0, 1 - t / 600) : Math.min(1, t / 900);
          api.label(cur.name, B.x + B.w / 2, B.y + B.h + api.rem * 1.6, a, 1.2);
        }
      },
    };
  });
})();
