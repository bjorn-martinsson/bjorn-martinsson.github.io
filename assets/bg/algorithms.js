// Competitive programming page background: classic algorithms, animated smoothly.
// The name of each algorithm appears only when its animation finishes, so visitors can guess.
//
// A scene is  (rect) => { name, duration, draw(ctx, t, dt) }  where t is the time in ms since the
// scene started (it keeps being drawn after `duration` while the name is shown). To add one,
// write a scene function and add it to SCENES. Ideas for more: treap
// split/merge, Eulerian tour, suffix array, FFT butterflies.
(function () {
  'use strict';

  const STEP = 800;          // ms per algorithm step
  const REVEAL_MS = 6000;    // how long the finished picture + name stay up
  const FADE_MS = 700;
  const C = {
    bg: '#0b0c0a',
    faint: 'rgba(236,235,228,.13)',
    node: 'rgba(236,235,228,.42)',
    blue: [127, 184, 216],
    warm: [228, 186, 110],
    red: [222, 112, 92],
  };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  // scenes are built with a seeded random generator, so a resize can rebuild the same picture
  let rand = Math.random;
  const ri = n => (rand() * n) | 0;
  const seeded = a => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const pop = age => 1 + 0.7 * Math.exp(-age / 140) * (age > 0 ? 1 : 0);   // node "pop" when it lights up

  function glow(ctx, x, y, r, c, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function dot(ctx, x, y, r, fill, stroke, lw = 1.5) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }
  function line(ctx, a, b, color, w) {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
  }
  // cubic S-curve from parent to child; draw only the first `f` fraction of it
  function curve(ctx, a, b, f, color, w) {
    if (f <= 0) return null;
    const my = (a[1] + b[1]) / 2, N = 24;
    const P = s => { const u = 1 - s;
      return [u*u*u*a[0] + 3*u*u*s*a[0] + 3*u*s*s*b[0] + s*s*s*b[0],
              u*u*u*a[1] + 3*u*u*s*my + 3*u*s*s*my + s*s*s*b[1]]; };
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    let p = a;
    for (let i = 1; i <= N * f; i++) { p = P(i / N); ctx.lineTo(p[0], p[1]); }
    p = P(f); ctx.lineTo(p[0], p[1]);
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
    return p;
  }

  /* ---------------- trees: BFS and DFS ---------------- */
  function randomTree(n) {
    const par = [-1], depth = [0], kids = [[]];
    for (let v = 1; v < n; v++) {
      let p, tries = 0;
      do { p = ri(v); } while ((depth[p] >= 3 || kids[p].length >= 3) && ++tries < 200);
      par.push(p); depth.push(depth[p] + 1); kids.push([]); kids[p].push(v);
    }
    return { n, par, depth, kids };
  }
  function layoutTree(t, r) {
    const x = new Array(t.n), maxD = Math.max(...t.depth);
    let slot = 0;
    (function place(v) {
      if (!t.kids[v].length) { x[v] = slot++; return; }
      t.kids[v].forEach(place);
      x[v] = (x[t.kids[v][0]] + x[t.kids[v][t.kids[v].length - 1]]) / 2;
    })(0);
    return t.kids.map((_, v) => [r.x + r.w * (slot > 1 ? x[v] / (slot - 1) : .5), r.y + r.h * (maxD ? t.depth[v] / maxD : .5)]);
  }
  function treeSearch(kind) {
    return r => {
      const t = randomTree(14 + ri(6)), pos = layoutTree(t, r), n = t.n;
      const visit = new Array(n).fill(Infinity), leave = new Array(n).fill(Infinity), queued = new Array(n).fill(Infinity);
      let s = 0;
      if (kind === 'bfs') {
        const q = [0]; queued[0] = -1;
        while (q.length) { const v = q.shift(); visit[v] = s++; for (const c of t.kids[v]) { queued[c] = visit[v]; q.push(c); } }
      } else {
        (function dfs(v) { visit[v] = s++; t.kids[v].forEach(dfs); leave[v] = s++; })(0);
      }
      const steps = s, rad = Math.max(5, Math.min(9, r.w / 70));
      return {
        name: kind === 'bfs' ? 'Breadth-first search' : 'Depth-first search',
        duration: (steps + 1) * STEP,
        draw(ctx, T) {
          const k = T / STEP;   // continuous step counter
          for (let v = 1; v < n; v++) curve(ctx, pos[t.par[v]], pos[v], 1, C.faint, 1.2);
          for (let v = 1; v < n; v++) {   // traversed edges grow along the curve
            const f = ease(k - visit[v]);
            const done = kind === 'dfs' && k > leave[v];
            const col = kind === 'dfs' && !done ? rgba(C.warm, .85) : rgba(C.blue, .75);
            const head = curve(ctx, pos[t.par[v]], pos[v], f, col, 2.4);
            if (head && f < 1) glow(ctx, head[0], head[1], rad * 3, kind === 'dfs' ? C.warm : C.blue, .8);
          }
          for (let v = 0; v < n; v++) {
            const [x, y] = pos[v], age = (k - visit[v] - 1) * STEP;
            if (age >= 0) {
              const active = kind === 'dfs' && k < leave[v];
              const c = active ? C.warm : C.blue;
              glow(ctx, x, y, rad * 3.2, c, active ? .35 : .18);
              dot(ctx, x, y, rad * pop(age), rgba(c, active ? .95 : .8));
            } else if (k > queued[v] + 1) {
              const ph = 0.5 + 0.5 * Math.sin(T / 180 + v);
              dot(ctx, x, y, rad * (1 + 0.15 * ph), C.bg, rgba(C.blue, .6 + .3 * ph), 2);
            } else dot(ctx, x, y, rad * 0.8, C.bg, C.node, 1.2);
          }
        },
      };
    };
  }

  /* ---------------- graphs: BFS and DFS from a node near the middle ---------------- */
  function graphSearch(kind) {
    return r => {
      // DFS gets a sparser graph, so that it has to backtrack and branch
      const { pts, edges } = pointSet(r, 16, kind === 'dfs' ? 2 : 4), n = pts.length;
      const adj = pts.map(() => []);
      for (const [, i, j] of edges) { adj[i].push(j); adj[j].push(i); }
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      let s0 = 0;
      pts.forEach((p, i) => { if (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(pts[s0][0] - cx, pts[s0][1] - cy)) s0 = i; });
      // neighbours in angular order, so the search sweeps around nicely
      adj.forEach((l, u) => l.sort((a, b) => Math.atan2(pts[a][1] - pts[u][1], pts[a][0] - pts[u][0]) - Math.atan2(pts[b][1] - pts[u][1], pts[b][0] - pts[u][0])));
      const visit = new Array(n).fill(Infinity), leave = new Array(n).fill(Infinity), queued = new Array(n).fill(Infinity), par = new Array(n).fill(-1);
      let s = 0;
      if (kind === 'bfs') {
        const q = [s0]; queued[s0] = -1;
        const seen = new Array(n).fill(false); seen[s0] = true;
        while (q.length) {
          const v = q.shift(); visit[v] = s++;
          for (const c of adj[v]) if (!seen[c]) { seen[c] = true; par[c] = v; queued[c] = visit[v]; q.push(c); }
        }
      } else {
        const seen = new Array(n).fill(false);
        (function dfs(v) { seen[v] = true; visit[v] = s++; for (const c of adj[v]) if (!seen[c]) { par[c] = v; dfs(c); } leave[v] = s++; })(s0);
      }
      const rad = Math.max(5, Math.min(9, r.w / 70));
      return {
        name: kind === 'bfs' ? 'Breadth-first search' : 'Depth-first search',
        duration: (s + 1) * STEP,
        draw(ctx, T) {
          const k = T / STEP;
          for (const [, i, j] of edges) line(ctx, pts[i], pts[j], C.faint, 1.2);
          for (let v = 0; v < n; v++) {   // tree edges grow from parent to child
            if (par[v] < 0) continue;
            const f = ease(k - visit[v]);
            if (f <= 0) continue;
            const a = pts[par[v]], b = pts[v], head = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
            const warm = kind === 'dfs' && k < leave[v];
            line(ctx, a, head, warm ? rgba(C.warm, .85) : rgba(C.blue, .75), 2.6);
            if (f < 1) glow(ctx, head[0], head[1], rad * 3, warm ? C.warm : C.blue, .8);
          }
          for (let v = 0; v < n; v++) {
            const [x, y] = pts[v], age = (k - visit[v] - (par[v] < 0 ? 0 : 1)) * STEP;
            if (age >= 0) {
              const active = kind === 'dfs' && k < leave[v], c = active ? C.warm : C.blue;
              glow(ctx, x, y, rad * 3.2, c, active ? .35 : .18);
              dot(ctx, x, y, rad * pop(age), rgba(c, active ? .95 : .8));
              if (v === s0) dot(ctx, x, y, rad * 1.9, null, rgba(c, .5), 1.5);   // mark the start
            } else if (k > queued[v] + 1) {
              const ph = 0.5 + 0.5 * Math.sin(T / 220 + v);
              dot(ctx, x, y, rad * (1 + 0.15 * ph), C.bg, rgba(C.blue, .6 + .3 * ph), 2);
            } else dot(ctx, x, y, rad * 0.8, C.bg, C.node, 1.2);
          }
        },
      };
    };
  }

  /* ---------------- merge sort ---------------- */
  function mergeSort(r) {
    const n = 16, val = Array.from({ length: n }, () => 0.1 + rand() * 0.9);
    let ord = val.map((_, i) => i);   // ord[position] = element id
    const frames = [{ ord: ord.slice(), lo: -1, mid: -1, hi: -1, w: -1, width: 1 }];
    for (let width = 1; width < n; width *= 2) {
      for (let lo = 0; lo < n; lo += 2 * width) {
        const mid = Math.min(lo + width, n), hi = Math.min(lo + 2 * width, n);
        if (mid >= hi) continue;
        const L = ord.slice(lo, mid), R = ord.slice(mid, hi), out = [];
        while (L.length || R.length) out.push(!R.length || (L.length && val[L[0]] <= val[R[0]]) ? L.shift() : R.shift());
        frames.push({ ord: ord.slice(), lo, mid, hi, w: -1, width });   // show the two halves
        for (let k = 0; k < out.length; k++) {
          // move element out[k] into position lo+k, shifting the others right
          const cur = ord.indexOf(out[k]);
          ord.splice(cur, 1); ord.splice(lo + k, 0, out[k]);
          frames.push({ ord: ord.slice(), lo, mid, hi, w: lo + k, width });
        }
      }
    }
    const bw = r.w / n, xs = new Float64Array(n), ys = new Float64Array(n);
    frames[0].ord.forEach((id, p) => { xs[id] = p * bw; });
    const per = STEP * 0.55;
    return {
      name: 'Merge sort',
      duration: (frames.length + 2) * per,
      draw(ctx, T, dt) {
        const fi = Math.min(frames.length - 1, Math.floor(T / per)), f = frames[fi];
        const finished = T > frames.length * per;
        const a = 1 - Math.exp(-dt / 55);
        f.ord.forEach((id, p) => {
          const lift = (!finished && p >= f.lo && p < f.hi) ? -r.h * 0.06 : 0;
          xs[id] += (p * bw - xs[id]) * a; ys[id] += (lift - ys[id]) * a;
        });
        // underline every sorted run: runs of length 1, then 2, 4, 8, ... The two runs being merged
        // right now are highlighted; runs already merged in this pass are twice as long.
        {
          const yb = r.y + r.h + 9, W = finished ? n : f.width, cuts = [0];
          for (let q = 1; q < n; q++) {
            if (!finished && f.lo >= 0 && q > f.lo && q < f.hi) { if (q === f.mid && f.w < 0) cuts.push(q); continue; }
            const unit = !finished && f.lo >= 0 && q < f.lo ? 2 * W : W;
            if (q % unit === 0) cuts.push(q);
          }
          cuts.push(n);
          for (let c = 0; c + 1 < cuts.length; c++) {
            const s0 = cuts[c], e0 = cuts[c + 1], active = !finished && f.lo >= 0 && s0 >= f.lo && e0 <= f.hi;
            ctx.strokeStyle = active ? rgba(C.warm, .8) : rgba(C.blue, .4); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(r.x + s0 * bw + 4, yb); ctx.lineTo(r.x + e0 * bw - 4, yb); ctx.stroke();
          }
        }
        const wave = (T - frames.length * per) / 900;   // celebration sweep at the end
        f.ord.forEach((id, p) => {
          const h = val[id] * r.h * 0.9, x = r.x + xs[id] + bw * 0.12, y = r.y + r.h - h + ys[id];
          let c = C.node, inRange = p >= f.lo && p < f.hi;
          if (finished) { const d = clamp01(1 - Math.abs(wave - p / n) * 4); c = rgba(C.blue, .55 + .45 * d); }
          else if (p === f.w) c = rgba(C.warm, .95);
          else if (inRange) c = rgba(C.blue, p < f.w ? .9 : .55);
          ctx.fillStyle = c;
          const w = bw * 0.76, rr = Math.min(4, w / 3);
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, [rr, rr, 0, 0]) : ctx.rect(x, y, w, h); ctx.fill();
          if (p === f.w && !finished) glow(ctx, x + w / 2, y, w * 1.6, C.warm, .5);
        });
      },
    };
  }

  /* ---------------- minimum spanning trees ---------------- */
  function pointSet(r, n, near = 4) {
    const pts = [], minD = Math.sqrt(r.w * r.h / n) * 0.6;
    for (let tries = 0; pts.length < n && tries < 5000; tries++) {
      const p = [r.x + rand() * r.w, r.y + rand() * r.h];
      if (pts.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > minD)) pts.push(p);
    }
    const edges = [], seen = new Set();
    pts.forEach((p, i) => {
      pts.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1]), j]).sort((a, b) => a[0] - b[0]).slice(1, near + 1)
        .forEach(([d, j]) => { const key = Math.min(i, j) + ',' + Math.max(i, j); if (!seen.has(key)) { seen.add(key); edges.push([d, Math.min(i, j), Math.max(i, j)]); } });
    });
    // make sure the graph is connected: add the edges of a Euclidean spanning tree too
    const inT = pts.map((_, i) => i === 0), best = pts.map(p => [Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]), 0]);
    for (let it = 1; it < pts.length; it++) {
      let v = -1;
      for (let i = 0; i < pts.length; i++) if (!inT[i] && (v < 0 || best[i][0] < best[v][0])) v = i;
      inT[v] = true;
      const u = best[v][1], key = Math.min(u, v) + ',' + Math.max(u, v);
      if (!seen.has(key)) { seen.add(key); edges.push([best[v][0], Math.min(u, v), Math.max(u, v)]); }
      for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[v][0], pts[i][1] - pts[v][1]); if (!inT[i] && d < best[i][0]) best[i] = [d, v]; }
    }
    return { pts, edges };
  }
  // shared drawing: steps = [{ i, j, ok }]; an accepted edge grows out from its middle
  function mstDraw(name, pts, edges, steps, extra) {
    const rad = 6;
    return {
      name, duration: (steps.length + 1) * STEP,
      draw(ctx, T) {
        const k = T / STEP;
        for (const [, i, j] of edges) line(ctx, pts[i], pts[j], C.faint, 1);
        if (extra) extra(ctx, k);
        const lit = new Array(pts.length).fill(Infinity);
        steps.forEach((s, idx) => {
          const f = k - idx;
          if (f <= 0) return;
          const a = pts[s.i], b = pts[s.j], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          if (s.ok) {
            const g = ease(f * 1.6);
            line(ctx, [m[0] + (a[0] - m[0]) * g, m[1] + (a[1] - m[1]) * g], [m[0] + (b[0] - m[0]) * g, m[1] + (b[1] - m[1]) * g], rgba(C.blue, .85), 3);
            if (f < 1) glow(ctx, m[0], m[1], 30, C.warm, .45 * (1 - f));
            lit[s.i] = Math.min(lit[s.i], idx + .6); lit[s.j] = Math.min(lit[s.j], idx + .6);
          } else if (f < 1.2) {
            line(ctx, a, b, rgba(C.red, .8 * clamp01(1.2 - f)), 2.5);
          }
        });
        pts.forEach((p, v) => {
          const age = (k - lit[v]) * STEP;
          if (age >= 0) { glow(ctx, p[0], p[1], rad * 4, C.blue, .2); dot(ctx, p[0], p[1], rad * pop(age), rgba(C.blue, .9)); }
          else dot(ctx, p[0], p[1], rad * .8, C.bg, C.node, 1.2);
        });
      },
    };
  }
  function kruskal(r) {
    const { pts, edges } = pointSet(r, 14), sorted = edges.slice().sort((a, b) => a[0] - b[0]);
    const dsu = pts.map((_, i) => i), find = x => dsu[x] === x ? x : (dsu[x] = find(dsu[x]));
    const steps = [];
    let joined = 0;
    for (const [, i, j] of sorted) {
      if (joined === pts.length - 1) break;
      const ok = find(i) !== find(j);
      if (ok) { dsu[find(i)] = find(j); joined++; }
      steps.push({ i, j, ok });
    }
    return mstDraw("Kruskal's algorithm: minimum spanning tree", pts, edges, steps);
  }
  function prim(r) {
    const { pts, edges } = pointSet(r, 14), n = pts.length, inTree = new Array(n).fill(false);
    const adj = pts.map(() => []);
    for (const [d, i, j] of edges) { adj[i].push([d, j]); adj[j].push([d, i]); }
    const steps = [], frontierAt = [];   // frontier edges known at each step, for the dashed preview
    inTree[0] = true;
    for (let it = 1; it < n; it++) {
      let best = null;
      const fr = [];
      for (let u = 0; u < n; u++) if (inTree[u]) for (const [d, v] of adj[u]) if (!inTree[v]) { fr.push([u, v]); if (!best || d < best[0]) best = [d, u, v]; }
      if (!best) break;   // graph not connected (rare): stop
      frontierAt.push(fr);
      steps.push({ i: best[1], j: best[2], ok: true });
      inTree[best[2]] = true;
    }
    return mstDraw("Prim's algorithm: minimum spanning tree", pts, edges, steps, (ctx, k) => {
      const fr = frontierAt[Math.min(frontierAt.length - 1, Math.floor(k))];
      if (!fr || k > frontierAt.length) return;
      ctx.setLineDash([4, 5]);
      for (const [u, v] of fr) line(ctx, pts[u], pts[v], rgba(C.warm, .35), 1.5);
      ctx.setLineDash([]);
    });
  }


  /* ---------------- Dijkstra: a fire that spreads along the edges at the speed of distance ---------------- */
  function dijkstra(r) {
    const { pts, edges } = pointSet(r, 16), n = pts.length;
    const adj = pts.map(() => []);
    for (const [d, i, j] of edges) { adj[i].push([d, j]); adj[j].push([d, i]); }
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    let s0 = 0;
    pts.forEach((p, i) => { if (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(pts[s0][0] - cx, pts[s0][1] - cy)) s0 = i; });
    const dist = new Array(n).fill(Infinity), par = new Array(n).fill(-1), done = new Array(n).fill(false);
    dist[s0] = 0;
    for (let it = 0; it < n; it++) {
      let u = -1;
      for (let v = 0; v < n; v++) if (!done[v] && (u < 0 || dist[v] < dist[u])) u = v;
      if (u < 0 || dist[u] === Infinity) break;
      done[u] = true;
      for (const [d, v] of adj[u]) if (dist[u] + d < dist[v]) { dist[v] = dist[u] + d; par[v] = u; }
    }
    const maxD = Math.max(...dist.filter(isFinite)), total = n * STEP * 2.2, sp = maxD / total;
    const burn = maxD * 0.12, rad = Math.max(5, Math.min(9, r.w / 70));
    return {
      name: "Dijkstra's algorithm: shortest paths",
      duration: total + STEP,
      draw(ctx, T) {
        const D = T * sp, out = clamp01(1 - (T - total) / STEP);   // the leftover fire dies out at the end
        for (const [, i, j] of edges) line(ctx, pts[i], pts[j], C.faint, 1.2);
        for (const [len, i, j] of edges) {
          for (const [a, b] of [[i, j], [j, i]]) {
            if (!(D > dist[a])) continue;
            const f = Math.min(1, (D - dist[a]) / len), A = pts[a], B = pts[b];
            const head = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
            if (par[b] === a) {   // this edge carries the shortest path to b
              line(ctx, A, head, rgba(C.blue, .8), 2.8);
              if (f < 1) glow(ctx, head[0], head[1], rad * 3, C.blue, .8);
            } else {               // the fire also runs here, but something else got there first
              const fade = (f < 1 ? 1 : clamp01(1 - (D - dist[a] - len) / burn)) * out;
              if (fade <= 0) continue;
              line(ctx, A, head, rgba(C.warm, .55 * fade), 2);
              if (f < 1) glow(ctx, head[0], head[1], rad * 1.8, C.warm, .4 * fade);
            }
          }
        }
        pts.forEach(([x, y], v) => {
          const age = (D - dist[v]) / sp;
          if (age >= 0) {
            glow(ctx, x, y, rad * 3.2, C.blue, .2);
            dot(ctx, x, y, rad * pop(age), rgba(C.blue, .85));
            if (v === s0) dot(ctx, x, y, rad * 1.9, null, rgba(C.blue, .5), 1.5);
          } else if (adj[v].some(([, u]) => D > dist[u])) {   // has a tentative distance
            const ph = 0.5 + 0.5 * Math.sin(T / 200 + v);
            dot(ctx, x, y, rad * (1 + 0.15 * ph), C.bg, rgba(C.warm, .55 + .35 * ph), 2);
          } else dot(ctx, x, y, rad * 0.8, C.bg, C.node, 1.2);
        });
      },
    };
  }

  /* ---------------- quicksort (Lomuto partition, last element as pivot) ---------------- */
  function quickSort(r) {
    const n = 16, val = Array.from({ length: n }, () => 0.1 + rand() * 0.9);
    const ord = val.map((_, i) => i), placed = new Array(n).fill(false), frames = [];
    const F = o => frames.push(Object.assign({ ord: ord.slice(), placed: placed.slice(), lo: -1, hi: -1, pivot: -1, i: -1, j: -1, swap: null }, o));
    F({});
    (function qs(lo, hi) {
      if (lo > hi) return;
      if (lo === hi) { placed[ord[lo]] = true; return; }
      const pid = ord[hi];
      let i = lo;
      F({ lo, hi, pivot: pid, i });
      for (let j = lo; j < hi; j++) {
        F({ lo, hi, pivot: pid, i, j });
        if (val[ord[j]] < val[pid]) {
          if (i !== j) { [ord[i], ord[j]] = [ord[j], ord[i]]; F({ lo, hi, pivot: pid, i: i + 1, j, swap: [ord[i], ord[j]] }); }
          i++;
        }
      }
      if (i !== hi) [ord[i], ord[hi]] = [ord[hi], ord[i]];
      placed[pid] = true;
      F({ lo, hi, pivot: pid, i, swap: i !== hi ? [ord[i], ord[hi]] : null });
      qs(lo, i - 1); qs(i + 1, hi);
    })(0, n - 1);
    ord.forEach(id => { placed[id] = true; });
    F({});
    const bw = r.w / n, xs = new Float64Array(n), ys = new Float64Array(n), per = STEP * 0.33;
    frames[0].ord.forEach((id, p) => { xs[id] = p * bw; });
    return {
      name: 'Quicksort',
      duration: (frames.length + 2) * per,
      draw(ctx, T, dt) {
        const fi = Math.min(frames.length - 1, Math.floor(T / per)), f = frames[fi];
        const finished = T > frames.length * per, inFrame = T / per - fi;
        const a = 1 - Math.exp(-dt / 45);
        f.ord.forEach((id, p) => {
          const lift = f.swap && f.swap.includes(id) && inFrame < 0.5 && !finished ? -r.h * 0.12 : 0;
          xs[id] += (p * bw - xs[id]) * a; ys[id] += (lift - ys[id]) * a;
        });
        if (!finished && f.lo >= 0) {   // the part being partitioned, and the boundary of the "smaller" side
          const yb = r.y + r.h + 9;
          ctx.strokeStyle = rgba(C.warm, .7); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(r.x + f.lo * bw + 4, yb); ctx.lineTo(r.x + (f.hi + 1) * bw - 4, yb); ctx.stroke();
          if (f.i >= 0) { const xi = r.x + f.i * bw; line(ctx, [xi, yb - 7], [xi, yb + 7], rgba(C.blue, .9), 2); }
        }
        const wave = (T - frames.length * per) / 900;
        f.ord.forEach((id, p) => {
          const h = val[id] * r.h * 0.9, x = r.x + xs[id] + bw * 0.12, y = r.y + r.h - h + ys[id];
          let c;
          if (finished) { const d = clamp01(1 - Math.abs(wave - p / n) * 4); c = rgba(C.blue, .55 + .45 * d); }
          else if (id === f.pivot) c = rgba(C.warm, .95);
          else if (f.placed[id]) c = rgba(C.blue, .85);
          else if (p >= f.lo && p <= f.hi) c = p === f.j ? 'rgba(236,235,228,.85)' : p < f.i ? rgba(C.blue, .5) : C.node;
          else c = 'rgba(236,235,228,.2)';
          ctx.fillStyle = c;
          const w = bw * 0.76, rr = Math.min(4, w / 3);
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, [rr, rr, 0, 0]) : ctx.rect(x, y, w, h); ctx.fill();
          if (id === f.pivot && !finished) glow(ctx, x + w / 2, y, w * 1.6, C.warm, .45);
        });
        if (!finished && f.pivot >= 0) {   // the pivot's value as a dashed line across the range
          const yv = r.y + r.h - val[f.pivot] * r.h * 0.9;
          ctx.setLineDash([4, 5]);
          line(ctx, [r.x + f.lo * bw, yv], [r.x + (f.hi + 1) * bw, yv], rgba(C.warm, .45), 1.5);
          ctx.setLineDash([]);
        }
      },
    };
  }

  /* ---------------- convex hull: Andrew's monotone chain ---------------- */
  function convexHull(r) {
    const n = 18, pts = [], minD = Math.sqrt(r.w * r.h / n) * 0.5;
    for (let tries = 0; pts.length < n && tries < 5000; tries++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand());
      const p = [r.x + r.w / 2 + Math.cos(a) * d * r.w / 2, r.y + r.h / 2 + Math.sin(a) * d * r.h / 2];
      if (pts.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > minD)) pts.push(p);
    }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    // y grows downwards on screen, so "turns the wrong way" is cross >= 0 here
    const cross = (o, a, b) => (pts[a][0] - pts[o][0]) * (pts[b][1] - pts[o][1]) - (pts[a][1] - pts[o][1]) * (pts[b][0] - pts[o][0]);
    const st = [], steps = [];
    const run = (idx, base) => {
      for (const p of idx) {
        while (st.length >= base + 2 && cross(st[st.length - 2], st[st.length - 1], p) >= 0) {
          const q = st.pop(); steps.push({ stack: st.slice(), pop: [st[st.length - 1], q, p], at: p });
        }
        st.push(p); steps.push({ stack: st.slice(), at: p });
      }
    };
    const order = pts.map((_, i) => i);
    run(order, 0);
    run(order.slice(0, -1).reverse(), st.length - 1);
    const per = STEP * 0.55, hull = st.slice(0, -1), rad = 5.5;
    return {
      name: 'Monotone chain: convex hull',
      duration: (steps.length + 1.5) * per,
      draw(ctx, T) {
        const k = T / per, si = Math.min(steps.length - 1, Math.floor(k)), s = steps[si], f = k - si;
        const finished = k >= steps.length;
        if (finished) {
          const g = ease((k - steps.length) * 1.5);
          ctx.beginPath(); hull.forEach((v, i) => ctx[i ? 'lineTo' : 'moveTo'](pts[v][0], pts[v][1])); ctx.closePath();
          ctx.fillStyle = rgba(C.blue, .1 * g); ctx.fill();
          ctx.strokeStyle = rgba(C.blue, .85); ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
        } else {
          const xs = pts[s.at][0];   // the sweep line
          line(ctx, [xs, r.y - 10], [xs, r.y + r.h + 10], rgba(C.warm, .18), 1.5);
          const chain = s.stack;
          for (let q = 0; q + 1 < chain.length; q++) {
            const last = q + 2 === chain.length && !s.pop;
            const A = pts[chain[q]], B = pts[chain[q + 1]];
            if (last) {
              const g = ease(f * 1.8), head = [A[0] + (B[0] - A[0]) * g, A[1] + (B[1] - A[1]) * g];
              line(ctx, A, head, rgba(C.warm, .9), 2.6);
              if (g < 1) glow(ctx, head[0], head[1], 22, C.warm, .6);
            } else line(ctx, A, B, rgba(C.blue, .8), 2.6);
          }
          if (s.pop) {   // the point that made a wrong turn is thrown off the stack
            const [a, q, b] = s.pop, fade = clamp01(1 - f * 1.3);
            line(ctx, pts[a], pts[q], rgba(C.red, .85 * fade), 2.4);
            line(ctx, pts[q], pts[b], rgba(C.red, .6 * fade), 1.8);
            glow(ctx, pts[q][0], pts[q][1], 20, C.red, .5 * fade);
          }
        }
        const onStack = new Set(finished ? hull : s.stack);
        pts.forEach(([x, y], v) => {
          if (onStack.has(v)) { glow(ctx, x, y, rad * 3.5, C.blue, .2); dot(ctx, x, y, rad, rgba(C.blue, .9)); }
          else dot(ctx, x, y, rad * .8, C.bg, finished ? 'rgba(236,235,228,.3)' : C.node, 1.2);
        });
        if (!finished) dot(ctx, pts[s.at][0], pts[s.at][1], rad * 1.9, null, rgba(C.warm, .7), 1.5);
      },
    };
  }

  /* ---------------- sieve of Eratosthenes ---------------- */
  function sieve(r) {
    const cols = 12, rows = 10, N = cols * rows + 1;   // the numbers 2 .. 121
    const cs = Math.min(r.w / cols, r.h / rows), ox = r.x + (r.w - cs * cols) / 2, oy = r.y + (r.h - cs * rows) / 2;
    const pos = x => [ox + ((x - 2) % cols) * cs, oy + Math.floor((x - 2) / cols) * cs];
    const primeAt = new Array(N + 1).fill(Infinity), crossAt = new Array(N + 1).fill(Infinity), visits = [];
    let t = STEP * 0.5;
    for (let p = 2; p <= N; p++) {
      if (crossAt[p] < Infinity) continue;
      primeAt[p] = t;
      if (p * p <= N) {
        t += STEP;
        for (let m = p * p; m <= N; m += p) { visits.push([m, t]); crossAt[m] = Math.min(crossAt[m], t); t += 110; }
        t += STEP * 0.5;
      } else t += 70;
    }
    return {
      name: 'Sieve of Eratosthenes: prime numbers',
      duration: t + STEP,
      draw(ctx, T) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `${Math.round(cs * 0.36)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        for (const [m, tm] of visits) {   // a flash where the current prime crosses something out
          const age = T - tm;
          if (age >= 0 && age < 500) { const [x, y] = pos(m); glow(ctx, x + cs / 2, y + cs / 2, cs * .7, C.warm, .5 * (1 - age / 500)); }
        }
        for (let x = 2; x <= N; x++) {
          const [px, py] = pos(x), cx = px + cs / 2, cy = py + cs / 2;
          if (T >= primeAt[x]) {
            const age = T - primeAt[x], s = cs * 0.84 * Math.min(1.12, pop(age) * 0.9);
            ctx.fillStyle = rgba(C.blue, .22); ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(cx - s / 2, cy - s / 2, s, s, 5) : ctx.rect(cx - s / 2, cy - s / 2, s, s); ctx.fill();
            ctx.fillStyle = rgba(C.blue, .95); ctx.fillText(x, cx, cy);
          } else if (T >= crossAt[x]) {
            const g = ease((T - crossAt[x]) / 250);
            ctx.fillStyle = 'rgba(236,235,228,.2)'; ctx.fillText(x, cx, cy);
            line(ctx, [cx - cs * .3, cy + cs * .3], [cx - cs * .3 + cs * .6 * g, cy + cs * .3 - cs * .6 * g], rgba(C.warm, .5), 1.5);
          } else { ctx.fillStyle = 'rgba(236,235,228,.55)'; ctx.fillText(x, cx, cy); }
        }
      },
    };
  }

  /* ================= more scenes ================= */
  const C2 = { green: [150, 204, 140], purple: [186, 156, 226], teal: [110, 200, 190] };
  const PAL = [C.blue, C.warm, C2.green, C2.purple, C2.teal];
  const last = (evs, T) => { let k = -1; for (let i = 0; i < evs.length && evs[i].t <= T; i++) k = i; return k; };
  const lerp2 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const mono = px => `${Math.round(px)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function arrowHead(ctx, tip, ang, s, color) {
    ctx.beginPath(); ctx.moveTo(tip[0], tip[1]);
    ctx.lineTo(tip[0] - s * Math.cos(ang - .45), tip[1] - s * Math.sin(ang - .45));
    ctx.lineTo(tip[0] - s * Math.cos(ang + .45), tip[1] - s * Math.sin(ang + .45));
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function box(ctx, x, y, w, h, rr) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, rr) : ctx.rect(x, y, w, h); }
  function nodeAt(r, pts) {   // the point closest to the middle
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    let s0 = 0;
    pts.forEach((p, i) => { if (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(pts[s0][0] - cx, pts[s0][1] - cy)) s0 = i; });
    return s0;
  }

  /* ---------------- bipartite matching with augmenting paths (Kuhn) ---------------- */
  function matching(r) {
    const n = 6, L = [], R = [];
    for (let i = 0; i < n; i++) { const y = r.y + r.h * (i + .5) / n; L.push([r.x + r.w * .3, y]); R.push([r.x + r.w * .7, y]); }
    const perm = shuffle(Array.from({ length: n }, (_, i) => i));
    // a hidden perfect matching, tried last, so that the greedy choices clash and paths get long
    const adj = perm.map(v => { const s = new Set(); const extra = 1 + ri(2); while (s.size < extra) { const w = ri(n); if (w !== v) s.add(w); } return [...shuffle([...s]), v]; });
    const edges = []; adj.forEach((l, u) => l.forEach(v => edges.push([u, v])));
    const matchR = new Array(n).fill(-1), evs = [], seg = STEP * .5;
    let t = STEP * .4;
    for (let u = 0; u < n; u++) {
      const seen = new Array(n).fill(false);
      const aug = x => { for (const v of adj[x]) { if (seen[v]) continue; seen[v] = true; if (matchR[v] < 0) return [x, v]; const p = aug(matchR[v]); if (p) return [x, v, ...p]; } return null; };
      const before = matchR.slice(), p = aug(u);
      if (!p) continue;
      for (let k = 0; k < p.length; k += 2) matchR[p[k + 1]] = p[k];
      const tf = t + (p.length - 1) * seg + STEP * .3;
      evs.push({ t, tf, path: p, before, after: matchR.slice() });
      t = tf + STEP * .9;
    }
    const P = (v, idx) => idx % 2 === 0 ? L[v] : R[v], rad = 7;
    return {
      name: "Kuhn's algorithm: bipartite matching with augmenting paths",
      duration: t,
      draw(ctx, T) {
        for (const [u, v] of edges) line(ctx, L[u], R[v], C.faint, 1.3);
        const e = evs[last(evs, T)];
        const m = !e ? new Array(n).fill(-1) : T >= e.tf ? e.after : e.before;
        m.forEach((u, v) => { if (u >= 0) line(ctx, L[u], R[v], rgba(C.blue, .85), 3.2); });
        if (e && T < e.tf) {   // the augmenting path: new edges (warm) alternate with matched edges to drop (red)
          const p = e.path;
          for (let k = 0; k + 1 < p.length; k++) {
            const f = ease((T - e.t - k * seg) / seg);
            if (f <= 0) break;
            const a = P(p[k], k), b = P(p[k + 1], k + 1), h = lerp2(a, b, f);
            if (k % 2) { ctx.setLineDash([5, 5]); line(ctx, a, h, rgba(C.red, .95), 3.2); ctx.setLineDash([]); }
            else line(ctx, a, h, rgba(C.warm, .95), 3.2);
            if (f < 1) glow(ctx, h[0], h[1], 22, k % 2 ? C.red : C.warm, .7);
          }
        } else if (e && T < e.tf + STEP * .9) {
          const g = 1 - clamp01((T - e.tf) / (STEP * .9));
          for (let k = 0; k + 1 < e.path.length; k += 2) line(ctx, L[e.path[k]], R[e.path[k + 1]], rgba(C.warm, .7 * g), 6);
        }
        const mL = new Array(n).fill(false); m.forEach(u => { if (u >= 0) mL[u] = true; });
        const nd = (p, on) => { if (on) { glow(ctx, p[0], p[1], rad * 3.2, C.blue, .2); dot(ctx, p[0], p[1], rad, rgba(C.blue, .9)); } else dot(ctx, p[0], p[1], rad * .85, C.bg, C.node, 1.4); };
        for (let i = 0; i < n; i++) { nd(L[i], mL[i]); nd(R[i], m[i] >= 0); }
        if (e && T < e.tf) dot(ctx, L[e.path[0]][0], L[e.path[0]][1], rad * 1.9, null, rgba(C.warm, .8), 1.6);
      },
    };
  }

  /* ---------------- Manacher's algorithm (odd palindromes) ---------------- */
  function manacher(r) {
    const n = 17, s = Array.from({ length: n }, () => 'abc'[ri(3)]);
    const c = 5 + ri(7), rad = Math.min(c, n - 1 - c, 4 + ri(3));
    for (let k = 1; k <= rad; k++) s[c + k] = s[c - k];
    const c2 = ri(n);
    if (c2 - 2 > c + rad || c2 + 2 < c - rad) for (let k = 1; k <= 2 && c2 + k < n && c2 - k >= 0; k++) s[c2 + k] = s[c2 - k];
    const d1 = new Array(n).fill(0), evs = [];
    let l = 0, rr = -1, t = STEP * .3;
    const ev = (dt, o) => { evs.push(Object.assign({ t, l, r: rr }, o)); t += dt; };
    for (let i = 0; i < n; i++) {
      let k = i > rr ? 1 : Math.min(d1[l + rr - i], rr - i + 1);
      ev(i <= rr ? STEP * 1.0 : STEP * .4, { i, k, mirror: i <= rr ? l + rr - i : -1 });
      while (i - k >= 0 && i + k < n) { const ok = s[i - k] === s[i + k]; ev(STEP * .45, { i, k, cmp: [i - k, i + k, ok] }); if (!ok) break; k++; }
      d1[i] = k;
      if (i + k - 1 > rr) { l = i - k + 1; rr = i + k - 1; }
      ev(STEP * .18, { i, k });
    }
    let best = 0; d1.forEach((d, i) => { if (d > d1[best]) best = i; });
    const cs = Math.min(r.w / n, r.h * .12), ox = r.x + (r.w - cs * n) / 2, yl = r.y + r.h * .36;
    const X = i => ox + (i + .5) * cs, bh = r.h * .42 / Math.max(...d1);
    return {
      name: "Manacher's algorithm: longest palindromic substring",
      duration: t + STEP * .3,
      draw(ctx, T) {
        const fin = T >= t, e = evs[Math.max(0, last(evs, T))];
        for (let i = 0; i < n; i++) {   // the palindrome radius found at each centre, as bars
          const d = fin || i < e.i ? d1[i] : i === e.i ? e.k : 0;
          if (!d) continue;
          ctx.fillStyle = !fin && i === e.i ? rgba(C.warm, .8) : fin && i === best ? rgba(C.blue, .9) : rgba(C.blue, .5);
          box(ctx, X(i) - cs * .28, yl + cs * .95, cs * .56, d * bh, [0, 0, 3, 3]); ctx.fill();
        }
        if (!fin) {
          if (e.r >= e.l) {   // the palindrome reaching furthest to the right
            ctx.strokeStyle = rgba(C.blue, .7); ctx.lineWidth = 2;
            box(ctx, ox + e.l * cs + 1, yl - cs * .62, (e.r - e.l + 1) * cs - 2, cs * 1.24, 6); ctx.stroke();
          }
          const kk = Math.max(1, e.k);
          ctx.fillStyle = rgba(C.warm, .14);
          box(ctx, ox + (e.i - kk + 1) * cs + 3, yl - cs * .5, (2 * kk - 1) * cs - 6, cs, 5); ctx.fill();
          if (e.cmp) {
            const [a, b, ok] = e.cmp, c0 = ok ? C.blue : C.red;
            for (const q of [a, b]) { ctx.fillStyle = rgba(c0, .3); box(ctx, ox + q * cs + 3, yl - cs * .5, cs - 6, cs, 5); ctx.fill(); }
          }
          if (e.mirror >= 0 && e.mirror !== e.i) {   // reuse the answer from the mirrored centre
            const a = [X(e.mirror), yl - cs * .7], b = [X(e.i), yl - cs * .7], cy = yl - cs * (1.3 + Math.abs(e.i - e.mirror) * .22);
            const g = ease((T - e.t) / (STEP * .65)), q = s2 => { const u = 1 - s2; return [u * u * a[0] + 2 * u * s2 * (a[0] + b[0]) / 2 + s2 * s2 * b[0], u * u * a[1] + 2 * u * s2 * cy + s2 * s2 * b[1]]; };
            ctx.beginPath(); ctx.moveTo(a[0], a[1]);
            for (let z = 1; z <= 20 * g; z++) { const p = q(z / 20); ctx.lineTo(p[0], p[1]); }
            ctx.strokeStyle = rgba(C.warm, .75); ctx.lineWidth = 2; ctx.stroke();
            if (g >= 1) arrowHead(ctx, b, Math.atan2(b[1] - cy, b[0] - (a[0] + b[0]) / 2), 8, rgba(C.warm, .85));
          }
        } else {
          const g = ease((T - t) / 500), k = d1[best];
          ctx.strokeStyle = rgba(C.blue, .85 * g); ctx.lineWidth = 2.2;
          box(ctx, ox + (best - k + 1) * cs + 1, yl - cs * .62, (2 * k - 1) * cs - 2, cs * 1.24, 6); ctx.stroke();
        }
        ctx.font = mono(cs * .62); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let i = 0; i < n; i++) {
          const inPal = !fin && Math.abs(i - e.i) < Math.max(1, e.k);
          ctx.fillStyle = !fin && i === e.i ? rgba(C.warm, 1) : inPal ? 'rgba(236,235,228,.95)' : 'rgba(236,235,228,.68)';
          ctx.fillText(s[i], X(i), yl);
        }
      },
    };
  }

  /* ---------------- Mo's algorithm ---------------- */
  function mos(r) {
    const n = 16, B = 4, val = Array.from({ length: n }, () => ri(4)), qs = [];
    while (qs.length < 8) { const a = ri(n), b = ri(n), lo = Math.min(a, b), hi = Math.max(a, b); if (hi - lo >= 2) qs.push([lo, hi]); }
    const ord = qs.map((_, i) => i).sort((x, y) => Math.floor(qs[x][0] / B) - Math.floor(qs[y][0] / B) || qs[x][1] - qs[y][1]);
    const evs = [], mv = 380, done = new Array(qs.length).fill(Infinity);
    let L = 0, R = -1, t = STEP * .4;
    ord.forEach((q, row) => {
      const [ql, qr] = qs[q];
      evs.push({ t, L, R, row });
      while (R < qr) { R++; t += mv; evs.push({ t, L, R, row, add: R }); }
      while (L > ql) { L--; t += mv; evs.push({ t, L, R, row, add: L }); }
      while (R > qr) { t += mv; R--; evs.push({ t, L, R, row, rem: R + 1 }); }
      while (L < ql) { t += mv; L++; evs.push({ t, L, R, row, rem: L - 1 }); }
      t += STEP * .5; done[row] = t; t += STEP * 1.1;
    });
    const bw = r.w / n, rowH = r.h * .62 / ord.length, ya = r.y + r.h * .86, cs = Math.min(bw * .8, r.h * .1);
    let wl = 0, wr = -1;
    return {
      name: "Mo's algorithm: offline range queries",
      duration: t + STEP * .2,
      draw(ctx, T, dt) {
        const e = evs[Math.max(0, last(evs, T))], fin = T >= t;
        ctx.setLineDash([3, 6]);
        for (let b = B; b < n; b += B) line(ctx, [r.x + b * bw, r.y], [r.x + b * bw, ya + cs], 'rgba(236,235,228,.12)', 1);
        ctx.setLineDash([]);
        ord.forEach((q, row) => {   // the queries, sorted by (block of left end, right end)
          const [ql, qr] = qs[q], y = r.y + (row + .5) * rowH;
          const cur = !fin && row === e.row && T < done[row] + STEP * 1.1, ans = T >= done[row];
          const col = cur ? rgba(C.warm, .9) : ans ? rgba(C.blue, .75) : 'rgba(236,235,228,.22)';
          line(ctx, [r.x + ql * bw + bw * .2, y], [r.x + (qr + 1) * bw - bw * .2, y], col, cur ? 4 : 3);
          if (cur) glow(ctx, r.x + (ql + qr + 1) / 2 * bw, y, 26, C.warm, .25);
        });
        if (e.R >= e.L && !fin) {   // the current window, sliding one step at a time
          const a = 1 - Math.exp(-dt / 90);
          if (wr < wl) { wl = e.L; wr = e.R; }
          wl += (e.L - wl) * a; wr += (e.R - wr) * a;
          ctx.strokeStyle = rgba(C.warm, .85); ctx.lineWidth = 2.2;
          box(ctx, r.x + wl * bw + 2, ya - cs * .7, (wr - wl + 1) * bw - 4, cs * 1.4, 6); ctx.stroke();
        }
        for (let i = 0; i < n; i++) {
          const inW = !fin && i >= e.L && i <= e.R, x = r.x + (i + .5) * bw;
          dot(ctx, x, ya, cs * .28, rgba(PAL[val[i]], inW || fin ? .9 : .3));
          if (e.add === i && T - e.t < 300) glow(ctx, x, ya, cs, C.blue, .6 * (1 - (T - e.t) / 300));
          if (e.rem === i && T - e.t < 300) glow(ctx, x, ya, cs, C.red, .6 * (1 - (T - e.t) / 300));
        }
      },
    };
  }

  /* ---------------- biconnected components (Tarjan) ---------------- */
  function biconnected(r) {
    const { pts, edges } = pointSet(r, 15, 0), n = pts.length;   // a spanning tree ...
    const has = new Set(edges.map(([, i, j]) => i + ',' + j));
    for (let tries = 0, added = 0; added < 4 && tries < 200; tries++) {   // ... plus a few short extra edges, making cycles
      const i = ri(n), near = pts.map((q, j) => [Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), j]).sort((a, b) => a[0] - b[0]);
      const [d, j] = near[2 + ri(2)], key = Math.min(i, j) + ',' + Math.max(i, j);
      if (!has.has(key)) { has.add(key); edges.push([d, Math.min(i, j), Math.max(i, j)]); added++; }
    }
    const m = edges.length;
    const adj = pts.map(() => []);
    edges.forEach(([, i, j], e) => { adj[i].push([j, e]); adj[j].push([i, e]); });
    const s0 = nodeAt(r, pts);
    const disc = new Array(n).fill(-1), low = new Array(n).fill(0), visit = new Array(n).fill(Infinity), leave = new Array(n).fill(Infinity);
    const par = new Array(n).fill(-1), ap = new Array(n).fill(false), compAt = new Array(m).fill(Infinity), compCol = new Array(m).fill(null), st = [];
    let s = 0, timer = 0, nc = 0;
    (function dfs(u, pe) {
      disc[u] = low[u] = timer++; visit[u] = s++;
      let kids = 0;
      for (const [v, e] of adj[u]) {
        if (e === pe) continue;
        if (disc[v] < 0) {
          st.push(e); par[v] = u; kids++;
          dfs(v, e);
          low[u] = Math.min(low[u], low[v]);
          if (low[v] >= disc[u]) {   // everything above e on the stack is one component
            if (pe >= 0 || kids > 1) ap[u] = true;
            const comp = []; let x;
            do { x = st.pop(); comp.push(x); } while (x !== e);
            const col = comp.length === 1 ? null : PAL[nc++ % PAL.length];
            for (const x2 of comp) { compAt[x2] = s; compCol[x2] = col; }
            s++;
          }
        } else if (disc[v] < disc[u]) { st.push(e); low[u] = Math.min(low[u], disc[v]); }
      }
      leave[u] = s++;
    })(s0, -1);
    const per = STEP * .8, rad = Math.max(5, Math.min(8, r.w / 75));
    return {
      name: "Tarjan's algorithm: biconnected components",
      duration: (s + 1) * per,
      draw(ctx, T) {
        const k = T / per, fin = k >= s;
        edges.forEach(([, i, j], e) => {
          if (k >= compAt[e]) {
            const g = ease((k - compAt[e]) * 1.5);
            line(ctx, pts[i], pts[j], compCol[e] ? rgba(compCol[e], .3 + .55 * g) : `rgba(236,235,228,${.2 + .35 * g})`, compCol[e] ? 3 : 2);
            if (g < 1 && compCol[e]) glow(ctx, (pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2, 20, compCol[e], .4 * (1 - g));
            return;
          }
          line(ctx, pts[i], pts[j], C.faint, 1.2);
          const [a, b] = par[j] === i ? [i, j] : par[i] === j ? [j, i] : [-1, -1];
          if (a < 0) return;
          const f = ease(k - visit[b]);
          if (f <= 0) return;
          const h = lerp2(pts[a], pts[b], f), active = k < leave[b];
          line(ctx, pts[a], h, active ? rgba(C.warm, .8) : 'rgba(236,235,228,.4)', 2.2);
          if (f < 1) glow(ctx, h[0], h[1], rad * 3, C.warm, .7);
        });
        pts.forEach(([x, y], v) => {
          if (k >= visit[v] + (v === s0 ? 0 : 1)) {
            const active = k < leave[v];
            dot(ctx, x, y, rad * pop((k - visit[v] - 1) * per), active ? rgba(C.warm, .95) : 'rgba(236,235,228,.75)');
            if (fin && ap[v]) {   // articulation points: removing one disconnects the graph
              const g = ease((k - s) * 2);
              glow(ctx, x, y, rad * 4, C.red, .35 * g);
              dot(ctx, x, y, rad * 1.9, null, rgba(C.red, .85 * g), 2);
            }
          } else dot(ctx, x, y, rad * .8, C.bg, C.node, 1.2);
        });
      },
    };
  }

  /* ---------------- Knuth–Morris–Pratt ---------------- */
  function kmp(r) {
    const pat = ['abab', 'aabaa', 'abaab', 'ababa'][ri(4)].split(''), m = pat.length, n = 20;
    const txt = Array.from({ length: n }, () => 'ab'[ri(2)]);
    for (let c = 0; c < 2; c++) { const p = ri(n - m + 1); for (let k = 0; k < m; k++) txt[p + k] = pat[k]; }
    const pi = new Array(m).fill(0);
    for (let i = 1, k = 0; i < m; i++) { while (k && pat[i] !== pat[k]) k = pi[k - 1]; if (pat[i] === pat[k]) k++; pi[i] = k; }
    const evs = [], found = [];
    let t = STEP * .4, i = 0, j = 0;
    while (i < n) {
      const ok = txt[i] === pat[j];
      evs.push({ t, shift: i - j, i, j, ok, matched: j }); t += STEP * .8;
      if (ok) {
        i++; j++;
        if (j === m) { found.push([i - m, t]); j = pi[m - 1]; evs.push({ t, shift: i - j, i: -1, matched: j }); t += STEP * 1.1; }
      } else if (j > 0) { j = pi[j - 1]; evs.push({ t, shift: i - j, i: -1, matched: j }); t += STEP * 1.1; }
      else i++;
    }
    const cs = Math.min(r.w / n, r.h * .11), ox = r.x + (r.w - cs * n) / 2, yt = r.y + r.h * .35, yp = yt + cs * 1.7;
    let px = 0;
    return {
      name: 'Knuth–Morris–Pratt: string matching',
      duration: t + STEP * .5,
      draw(ctx, T, dt) {
        const e = evs[Math.max(0, last(evs, T))], fin = T >= t;
        px += (e.shift - px) * (1 - Math.exp(-dt / 120));
        for (const [at, tf] of found) if (T >= tf) {   // occurrences found so far
          const g = ease((T - tf) / 400);
          line(ctx, [ox + at * cs + 3, yt + cs * .62], [ox + at * cs + 3 + (m * cs - 6) * g, yt + cs * .62], rgba(C.blue, .85), 3);
        }
        ctx.font = mono(cs * .62); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (!fin) {
          for (let k = 0; k < m; k++) {   // the pattern, its matched prefix, and the comparison
            const x = ox + (px + k) * cs;
            let fill = null;
            if (k < e.matched) fill = rgba(C.blue, .22);
            if (e.i >= 0 && k === e.j) fill = rgba(e.ok ? C.blue : C.red, .4);
            if (fill) { ctx.fillStyle = fill; box(ctx, x + 3, yp - cs * .5, cs - 6, cs, 5); ctx.fill(); }
            ctx.fillStyle = 'rgba(236,235,228,.9)'; ctx.fillText(pat[k], x + cs / 2, yp);
            ctx.font = mono(cs * .3); ctx.fillStyle = 'rgba(236,235,228,.35)'; ctx.fillText(pi[k], x + cs / 2, yp + cs * .75);
            ctx.font = mono(cs * .62);
          }
          if (e.i >= 0) { ctx.fillStyle = rgba(e.ok ? C.blue : C.red, .4); box(ctx, ox + e.i * cs + 3, yt - cs * .5, cs - 6, cs, 5); ctx.fill(); }
        }
        for (let k = 0; k < n; k++) {
          const lit = !fin && k >= e.shift && k < e.shift + e.matched;
          ctx.fillStyle = lit ? 'rgba(236,235,228,.95)' : 'rgba(236,235,228,.68)';
          ctx.fillText(txt[k], ox + (k + .5) * cs, yt);
        }
      },
    };
  }

  /* ---------------- topological sort (Kahn) ---------------- */
  function topoSort(r) {
    const top = { x: r.x, y: r.y, w: r.w, h: r.h * .64 };
    const { pts, edges } = pointSet(top, 11, 3), n = pts.length;
    const rank = shuffle(pts.map((_, i) => i));
    const E = edges.map(([, i, j]) => rank[i] < rank[j] ? [i, j] : [j, i]);
    const deg = new Array(n).fill(0); E.forEach(([, b]) => deg[b]++);
    const q = pts.map((_, i) => i).filter(v => !deg[v]).sort((a, b) => pts[a][0] - pts[b][0]);
    const order = [], freeAt = new Array(n).fill(Infinity);
    q.forEach(v => { freeAt[v] = 0; });
    const per = STEP * 1.1, fly = STEP * .75, t0 = STEP * .5, outAt = new Array(n);
    while (q.length) {
      const u = q.shift(); outAt[u] = t0 + order.length * per; order.push(u);
      for (const [a, b] of E) if (a === u && --deg[b] === 0) { q.push(b); freeAt[b] = outAt[u] + fly * .6; }
    }
    const slot = new Array(n); order.forEach((v, k) => { slot[v] = [r.x + r.w * (k + .5) / n, r.y + r.h * .95]; });
    const rad = 6.5;
    return {
      name: "Kahn's algorithm: topological sort",
      duration: t0 + n * per + STEP * .3,
      draw(ctx, T) {
        const F = pts.map((_, v) => ease((T - outAt[v]) / fly)), P = pts.map((p, v) => lerp2(p, slot[v], F[v]));
        for (const [a, b] of E) {
          const A = P[a], B = P[b], bend = Math.min(F[a], F[b]) * Math.abs(B[0] - A[0]) * .32;
          const cp = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - bend];
          const used = T >= outAt[a], col = used ? rgba(C.blue, .5) : 'rgba(236,235,228,.3)';
          const ang = Math.atan2(B[1] - cp[1], B[0] - cp[0]), tip = [B[0] - Math.cos(ang) * rad * 1.5, B[1] - Math.sin(ang) * rad * 1.5];
          ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(cp[0], cp[1], tip[0], tip[1]);
          ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
          arrowHead(ctx, tip, ang, 8, col);
        }
        P.forEach(([x, y], v) => {
          if (T >= outAt[v]) { glow(ctx, x, y, rad * 3, C.blue, .2); dot(ctx, x, y, rad * pop(T - outAt[v]), rgba(C.blue, .9)); }
          else if (T >= freeAt[v]) {   // no incoming edges left: ready to be output
            const ph = .5 + .5 * Math.sin(T / 200 + v);
            dot(ctx, x, y, rad * (1 + .15 * ph), C.bg, rgba(C.warm, .6 + .35 * ph), 2);
          } else dot(ctx, x, y, rad * .85, C.bg, C.node, 1.3);
        });
      },
    };
  }

  /* ---------------- Karger's randomized min cut ---------------- */
  function karger(r) {
    const { pts, edges } = pointSet(r, 10, 3), n = pts.length;
    // one run of Karger finds a minimum cut only with some probability, so it is repeated;
    // we show the best of 40 runs
    let snaps, picks, bestCut = Infinity;
    for (let run = 0; run < 40; run++) {
      let grp = pts.map((_, i) => i);
      const sn = [grp.slice()], pk = [];
      for (let groups = n; groups > 2; groups--) {
        const cand = edges.filter(([, i, j]) => grp[i] !== grp[j]), [, i, j] = cand[ri(cand.length)];
        pk.push([i, j]);
        const a = grp[i], b = grp[j];
        grp = grp.map(g => g === b ? a : g); sn.push(grp.slice());
      }
      const cut = edges.filter(([, i, j]) => grp[i] !== grp[j]).length;
      if (cut < bestCut) { bestCut = cut; snaps = sn; picks = pk; }
    }
    const cents = snaps.map(sn => pts.map((_, v) => {
      let x = 0, y = 0, c = 0;
      sn.forEach((g, u) => { if (g === sn[v]) { x += pts[u][0]; y += pts[u][1]; c++; } });
      return [x / c, y / c];
    }));
    const per = STEP * 1.6, t0 = STEP * .4, tEnd = t0 + picks.length * per, back = tEnd + STEP * .9, K = picks.length;
    const fin = snaps[K], side0 = fin[0];
    return {
      name: "Karger's algorithm: minimum cut",
      duration: back + STEP * 1.3,
      draw(ctx, T) {
        let P, sk, flash = -1;
        if (T >= back) { const f = ease((T - back) / STEP); P = pts.map((p, v) => lerp2(cents[K][v], p, f)); sk = K; }
        else if (T < t0) { P = pts; sk = 0; }
        else {
          const x = (T - t0) / per, k = Math.min(K, Math.floor(x)), fr = x - k;
          if (k >= K) { P = cents[K]; sk = K; }
          else {
            const f = ease((fr - .35) / .6);
            P = pts.map((_, v) => lerp2(cents[k][v], cents[k + 1][v], f));
            sk = fr > .35 ? k + 1 : k; if (fr <= .35) flash = k;
          }
        }
        const sn = snaps[sk], expanded = T >= back, par = new Map();
        edges.forEach(([, i, j], e) => {
          if (!expanded && sn[i] === sn[j]) {   // edges inside a merged vertex disappear
            if (flash >= 0 || sk === 0) return;
            if (snaps[sk - 1][i] !== snaps[sk - 1][j] && T - (t0 + (sk - 1) * per) < per) {
              const g = 1 - clamp01(((T - t0) / per - (sk - 1) - .35) / .4);
              if (g > 0) line(ctx, P[i], P[j], rgba(C.warm, .7 * g), 3);
            }
            return;
          }
          const key = Math.min(sn[i], sn[j]) + ',' + Math.max(sn[i], sn[j]);
          const idx = par.get(key) || 0; par.set(key, idx + 1);
          const cnt = edges.filter(([, a, b]) => Math.min(sn[a], sn[b]) + ',' + Math.max(sn[a], sn[b]) === key).length;
          const A = P[i], B = P[j], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
          const off = expanded ? 0 : (idx - (cnt - 1) / 2) * 9, cp = [(A[0] + B[0]) / 2 - dy / L * off * 2, (A[1] + B[1]) / 2 + dx / L * off * 2];
          const cut = fin[i] !== fin[j];
          let col = 'rgba(236,235,228,.32)', w = 1.5;
          if (expanded) { const g = ease((T - back) / STEP); col = cut ? rgba(C.red, .4 + .5 * g) : `rgba(236,235,228,${.32 - .15 * g})`; w = cut ? 2.6 : 1.4; }
          if (e === edges.findIndex(([, a, b]) => flash >= 0 && ((a === picks[flash][0] && b === picks[flash][1]) || (a === picks[flash][1] && b === picks[flash][0])))) { col = rgba(C.warm, .95); w = 3.5; glow(ctx, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 28, C.warm, .5); }
          ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(cp[0], cp[1], B[0], B[1]);
          ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
        });
        const seen = new Set();
        P.forEach(([x, y], v) => {
          if (expanded) {
            const c = fin[v] === side0 ? C.blue : C.warm;
            glow(ctx, x, y, 20, c, .2); dot(ctx, x, y, 6.5, rgba(c, .9)); return;
          }
          if (seen.has(sn[v])) return;
          seen.add(sn[v]);
          const size = sn.filter(g => g === sn[v]).length, rr = 5 + 3.2 * Math.sqrt(size);
          glow(ctx, x, y, rr * 2.8, C.blue, .2);
          dot(ctx, x, y, rr, rgba(C.blue, size > 1 ? .75 : .9));
        });
      },
    };
  }

  /* ---------------- max flow: a small network shared by Edmonds–Karp and push–relabel ---------------- */
  function flowNet() {
    const E = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 4], [2, 5], [2, 6], [3, 5], [3, 6], [4, 7], [5, 7], [6, 7], [1, 2]];
    return E.map(([u, v]) => ({ u, v, c: 1 + ri(4) }));
  }
  function residual(net, f, u) {   // [edge, direction, other end, residual capacity]
    const out = [];
    net.forEach((e, i) => {
      if (e.u === u && f[i] < e.c) out.push([i, 1, e.v, e.c - f[i]]);
      if (e.v === u && f[i] > 0) out.push([i, -1, e.u, f[i]]);
    });
    return out;
  }
  function pipe(ctx, A, B, c, fl, glowCol) {   // an edge as a pipe: width = capacity, blue fill = flow
    line(ctx, A, B, 'rgba(236,235,228,.09)', 2 + c * 2.4);
    if (fl > 0) line(ctx, A, B, rgba(C.blue, .8), fl * 2.4);
    const m = lerp2(A, B, .55), ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    arrowHead(ctx, [m[0] + Math.cos(ang) * 5, m[1] + Math.sin(ang) * 5], ang, 7, glowCol || 'rgba(236,235,228,.35)');
  }

  function edmondsKarp(r) {
    const net = flowNet(), X = [.03, .35, .35, .35, .67, .67, .67, .97], Y = [.5, .1, .5, .9, .1, .5, .9, .5];
    const pos = X.map((x, i) => [r.x + r.w * x, r.y + r.h * Y[i]]), f = new Array(net.length).fill(0), augs = [];
    for (;;) {
      const prev = new Array(8).fill(null); prev[0] = [-1]; const q = [0];
      while (q.length && !prev[7]) { const u = q.shift(); for (const [e, d, v] of residual(net, f, u)) if (!prev[v]) { prev[v] = [e, d, u]; q.push(v); } }
      if (!prev[7]) break;
      const path = []; let v = 7, b = Infinity;
      while (v) { const [e, d, u] = prev[v]; path.unshift([e, d, u, v]); b = Math.min(b, d > 0 ? net[e].c - f[e] : f[e]); v = u; }
      const before = f.slice();
      for (const [e, d] of path) f[e] += d * b;
      augs.push({ path, before, after: f.slice() });
    }
    const reach = new Array(8).fill(false); reach[0] = true;
    for (const q = [0]; q.length;) { const u = q.shift(); for (const [, , v] of residual(net, f, u)) if (!reach[v]) { reach[v] = true; q.push(v); } }
    const travel = STEP * 1.3, fill = STEP * .6, gap = STEP * .5, per = travel + fill + gap, t0 = STEP * .4, end = t0 + augs.length * per;
    return {
      name: 'Edmonds–Karp: maximum flow',
      duration: end + STEP * .4,
      draw(ctx, T) {
        const k = Math.floor((T - t0) / per), a = augs[Math.max(0, Math.min(k, augs.length - 1))], into = T - t0 - k * per;
        let fl;
        if (T < t0 || !augs.length) fl = new Array(net.length).fill(0);
        else if (k >= augs.length) fl = f;
        else { const g = ease((into - travel) / fill); fl = a.before.map((x, i) => x + (a.after[i] - x) * g); }
        const doneAll = T >= end;
        net.forEach((e, i) => {
          const cut = doneAll && reach[e.u] && !reach[e.v];
          if (cut) glow(ctx, (pos[e.u][0] + pos[e.v][0]) / 2, (pos[e.u][1] + pos[e.v][1]) / 2, 30, C.red, .35 * ease((T - end) / 500));
          pipe(ctx, pos[e.u], pos[e.v], e.c, fl[i], cut ? rgba(C.red, .9) : null);
        });
        if (T >= t0 && k < augs.length && into < travel + fill) {   // the augmenting path found by BFS
          const g = into / travel, segs = a.path.length, upto = g * segs;
          a.path.forEach(([, d, u, v], s) => {
            const f2 = clamp01(upto - s);
            if (f2 <= 0) return;
            const h = lerp2(pos[u], pos[v], f2), col = d > 0 ? C.warm : C.red;
            if (d < 0) ctx.setLineDash([5, 5]);
            line(ctx, pos[u], h, rgba(col, .9 * (1 - clamp01((into - travel) / fill))), 2.6);
            ctx.setLineDash([]);
            if (f2 < 1) glow(ctx, h[0], h[1], 24, col, .8);
          });
        }
        pos.forEach(([x, y], v) => {
          const c = doneAll ? (reach[v] ? C.blue : C.warm) : v === 0 || v === 7 ? C.blue : null;
          if (c) { glow(ctx, x, y, 26, c, .22); dot(ctx, x, y, v === 0 || v === 7 ? 9 : 7, rgba(c, .9)); }
          else dot(ctx, x, y, 7, C.bg, C.node, 1.4);
        });
      },
    };
  }

  function pushRelabel(r) {
    const n = 6, X = [.05, .3, .42, .6, .72, .95];
    // the sink side is the bottleneck, so some excess has to climb back up to the source
    const net = [[0, 1], [0, 2], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 5], [4, 5]].map(([u, v]) => ({ u, v, c: u === 0 ? 3 + ri(2) : v === 5 ? 1 + ri(2) : 1 + ri(3) }));
    const h = new Array(n).fill(0), ex = new Array(n).fill(0), f = new Array(net.length).fill(0), ops = [];
    let t = STEP * .4;
    const snap = (o, dt) => { ops.push(Object.assign({ t, h: h.slice(), ex: ex.slice(), f: f.slice() }, o)); t += dt; };
    snap({ type: 'init' }, STEP * .8);
    h[0] = n; snap({ type: 'relabel', u: 0 }, STEP * 1.2);
    net.forEach((e, i) => { if (e.u === 0) { f[i] = e.c; ex[e.v] += e.c; ex[0] -= e.c; snap({ type: 'push', e: i, u: 0, v: e.v, amt: e.c }, STEP * 1.0); } });
    const q = [1, 2].filter(v => ex[v] > 0);
    while (q.length && ops.length < 70) {
      const u = q[0];
      for (const [e, d, v] of residual(net, f, u)) {
        if (ex[u] === 0) break;
        if (h[u] !== h[v] + 1) continue;
        const amt = Math.min(ex[u], d > 0 ? net[e].c - f[e] : f[e]), was = ex[v];
        f[e] += d * amt; ex[u] -= amt; ex[v] += amt;
        if (v !== 0 && v !== n - 1 && was === 0) q.push(v);
        snap({ type: 'push', e, u, v, amt }, STEP * .8);
      }
      if (ex[u] === 0) { q.shift(); continue; }
      h[u] = 1 + Math.min(...residual(net, f, u).map(([, , v]) => h[v]));
      snap({ type: 'relabel', u }, STEP * 1.0);
    }
    const H = Math.max(...ops.map(o => Math.max(...o.h))), Xp = X.map(x => r.x + r.w * x);
    const ground = r.y + r.h, Yh = hh => ground - hh / H * r.h * .9;
    return {
      name: 'Push–relabel: maximum flow',
      duration: t + STEP * .5,
      draw(ctx, T) {
        const k = Math.max(0, last(ops, T)), o = ops[k], p = ops[Math.max(0, k - 1)], fin = T >= t;
        const g = fin ? 1 : ease((T - o.t) / ((ops[k + 1] ? ops[k + 1].t : t) - o.t) * 1.3), mix = (a, b) => a.map((x, i) => x + (b[i] - x) * g);
        const hh = mix(p.h, o.h), ee = mix(p.ex, o.ex), ff = mix(p.f, o.f);
        // height levels, numbered on the left
        ctx.font = mono(11); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (let lv = 0; lv <= H; lv++) {
          const y = Yh(lv);
          ctx.setLineDash(lv ? [2, 7] : []);
          line(ctx, [r.x + 8, y], [r.x + r.w, y], lv ? 'rgba(236,235,228,.07)' : 'rgba(236,235,228,.25)', 1);
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(236,235,228,.3)'; ctx.fillText(lv, r.x - 4, y);
        }
        const P = hh.map((y, v) => [Xp[v], Yh(y)]);
        ctx.setLineDash([2, 4]);
        P.forEach(([x, y]) => line(ctx, [x, y], [x, ground], 'rgba(236,235,228,.14)', 1));   // stems: a node's height
        ctx.setLineDash([]);
        net.forEach((e, i) => pipe(ctx, P[e.u], P[e.v], e.c, ff[i]));
        if (!fin && o.type === 'push') {   // excess flows downhill along the edge
          line(ctx, P[o.u], P[o.v], rgba(C.warm, .35), 6);
          if (g < 1) { const d = lerp2(P[o.u], P[o.v], g); glow(ctx, d[0], d[1], 24, C.warm, .9); dot(ctx, d[0], d[1], 4.5, rgba(C.warm, 1)); }
        }
        if (!fin && o.type === 'relabel' && g < 1) {   // no edge goes downhill: the node is lifted
          glow(ctx, P[o.u][0], P[o.u][1], 36, C.warm, .5 * (1 - g));
          arrowHead(ctx, [P[o.u][0], P[o.u][1] - 16], -Math.PI / 2, 9, rgba(C.warm, .8 * (1 - g)));
        }
        ctx.font = mono(12); ctx.textAlign = 'left';
        P.forEach(([x, y], v) => {
          const st = v === 0 || v === n - 1, e = st ? 0 : Math.max(0, ee[v]);
          if (st) { glow(ctx, x, y, 26, C.blue, .22); dot(ctx, x, y, 9, rgba(C.blue, .9)); }
          else if (e > 0.05) { glow(ctx, x, y, 26, C.warm, .3); dot(ctx, x, y, 8, rgba(C.warm, .9)); ctx.fillStyle = rgba(C.warm, .9); ctx.fillText(Math.round(e), x + 12, y - 10); }
          else dot(ctx, x, y, 7, 'rgba(236,235,228,.75)');
        });
      },
    };
  }

  /* ---------------- centroid decomposition ---------------- */
  // In every component: start at a leaf and keep walking towards the side with more than half of
  // the nodes. Where no side has more than half, we are at the centroid: remove it, and repeat in
  // the pieces that are left (all pieces of one level at the same time).
  function centroidDecomp(r) {
    const { pts, edges } = pointSet(r, 19, 0), n = pts.length;   // near = 0: just a spanning tree
    const adj = pts.map(() => []);
    for (const [, i, j] of edges) { adj[i].push(j); adj[j].push(i); }
    const removed = new Array(n).fill(false), lvl = new Array(n).fill(-1), at = new Array(n).fill(Infinity), walks = [];
    const MOVE = STEP * 1.2, PAUSE = STEP * 1.6;
    const side = (u, v) => {   // the nodes on v's side when u is removed
      const s = new Set([v]), st = [v];
      while (st.length) { const x = st.pop(); for (const y of adj[x]) if (y !== u && !removed[y] && !s.has(y)) { s.add(y); st.push(y); } }
      return s;
    };
    let comps = [new Set(pts.map((_, i) => i))], t = STEP * .5, lv = 0;
    while (comps.length) {
      let longest = 0;
      const found = [];
      for (const comp of comps) {
        const leaves = [...comp].filter(v => adj[v].filter(w => !removed[w]).length <= 1);
        let u = leaves[ri(leaves.length)];
        const path = [u], heavy = [];
        for (;;) {
          let next = -1, big = null;
          for (const v of adj[u]) if (!removed[v] && v !== path[path.length - 2]) { const s = side(u, v); if (s.size * 2 > comp.size) { next = v; big = s; } }
          if (next < 0) break;
          heavy.push(big); u = next; path.push(u);
        }
        walks.push({ t0: t, comp, path, heavy, lv });
        found.push(u); longest = Math.max(longest, path.length - 1);
      }
      const tc = t + longest * MOVE + PAUSE * .35;
      const next = [];
      for (const c of found) { removed[c] = true; lvl[c] = lv; at[c] = tc; }
      for (const c of found) for (const v of adj[c]) if (!removed[v]) { const s = side(c, v); if (![...next].some(x => x.has(v))) next.push(s); }
      t = tc + PAUSE; comps = next; lv++;
    }
    const LV = [C.warm, C.blue, C2.green, C2.purple, C2.teal, C.red];
    return {
      name: 'Centroid decomposition',
      duration: t,
      draw(ctx, T) {
        const live = walks.filter(w => T >= w.t0 && T < at[w.path[w.path.length - 1]]);
        const inLive = new Map(); live.forEach(w => w.comp.forEach(v => inLive.set(v, w)));
        for (const [, i, j] of edges) {
          if (T >= at[i] || T >= at[j]) { ctx.setLineDash([3, 6]); line(ctx, pts[i], pts[j], 'rgba(236,235,228,.12)', 1.2); ctx.setLineDash([]); }
          else if (inLive.has(i)) line(ctx, pts[i], pts[j], rgba(LV[inLive.get(i).lv % LV.length], .4), 2.2);
          else line(ctx, pts[i], pts[j], 'rgba(236,235,228,.3)', 1.5);
        }
        const marks = [];
        for (const w of live) {   // where the walk is, and the heavy side it is heading into
          const s = (T - w.t0) / MOVE, idx = Math.min(w.path.length - 1, Math.floor(s));
          const pos = idx >= w.path.length - 1 ? pts[w.path[idx]] : lerp2(pts[w.path[idx]], pts[w.path[idx + 1]], ease((s - idx - .35) / .65));
          marks.push([pos, w, idx < w.heavy.length ? w.heavy[idx] : null]);
        }
        pts.forEach(([x, y], v) => {
          if (T >= at[v]) {
            const c = LV[lvl[v] % LV.length], rr = Math.max(4.5, 10 - 1.8 * lvl[v]);
            glow(ctx, x, y, rr * 3, c, .25); dot(ctx, x, y, rr * pop(T - at[v]), rgba(c, .92));
          } else if (inLive.has(v)) {
            const w = inLive.get(v), m = marks.find(mk => mk[1] === w), hv = m && m[2] && m[2].has(v);
            dot(ctx, x, y, hv ? 5.5 : 4.5, rgba(LV[w.lv % LV.length], hv ? .9 : .35));
          } else dot(ctx, x, y, 4.5, 'rgba(236,235,228,.5)');
        });
        for (const [[x, y]] of marks) { glow(ctx, x, y, 30, C.warm, .35); dot(ctx, x, y, 11, null, rgba(C.warm, .95), 2.2); }
      },
    };
  }

  const SCENES = [graphSearch('bfs'), graphSearch('dfs'), mergeSort, kruskal, prim, dijkstra, quickSort, convexHull, sieve,
    matching, manacher, mos, biconnected, kmp, topoSort, karger, edmondsKarp, pushRelabel, centroidDecomp];
  void treeSearch;   // tree versions kept for later (e.g. for a rooted-tree algorithm)

  /* ---------------- the background ---------------- */
  const FIRST = [SCENES.indexOf(mergeSort), SCENES.indexOf(convexHull)];   // these play first; the rest in a random order

  startBackground(api => {
    const { ctx } = api;
    const pl = api.playlist(SCENES.length, FIRST);
    const p = { rect: null, idx: -1, seed: 1, scene: null, t: 0 };

    function inner(rect) {   // drawing area: a moderate size, centred, with room for the label underneath
      const lab = api.rem * 2.6;
      const w = Math.min(rect.w * 0.9, api.rem * 54), h = Math.min((rect.h - lab) * 0.84, api.rem * 38);
      return { x: rect.x + (rect.w - w) / 2, y: rect.y + (rect.h - lab - h) / 2, w, h };
    }
    function build() { rand = seeded(p.seed); p.scene = SCENES[p.idx](inner(p.rect)); rand = Math.random; }
    function start(idx) {
      p.idx = idx; p.seed = (Math.random() * 2 ** 31) | 0; build();
      p.t = api.reducedMotion ? p.scene.duration : 0;
    }
    p.rect = api.panels(0, 1)[0];
    start(pl.next());

    return {
      resize() { p.rect = api.panels(0, 1)[0]; build(); },   // same scene, same seed: keeps its place
      forward() { if (p.t < p.scene.duration) p.t = p.scene.duration; else start(pl.next()); },
      back() { start(pl.prev()); },
      frame(dt) {
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, api.width, api.height);
        p.t += dt;
        if (p.t > p.scene.duration + REVEAL_MS + FADE_MS && !api.reducedMotion) start(pl.next());
        const sc = p.scene, tt = Math.max(0, p.t), end = sc.duration + REVEAL_MS;
        ctx.save();
        ctx.globalAlpha = Math.min(clamp01((p.t + FADE_MS) / FADE_MS), clamp01((end + FADE_MS - p.t) / FADE_MS));
        if (api.narrow) ctx.globalAlpha *= 0.6;
        sc.draw(ctx, tt, dt);
        ctx.restore();
        const ir = inner(p.rect), shown = clamp01((p.t - sc.duration) / 600) * clamp01((end + FADE_MS - p.t) / FADE_MS);
        api.label(sc.name, ir.x + ir.w / 2, ir.y + ir.h + api.rem * 2.2, shown, 1.2);
      },
    };
  });
})();
