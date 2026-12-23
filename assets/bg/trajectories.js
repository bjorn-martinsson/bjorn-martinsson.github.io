// Rocket jumping page background: an abstract side view of rocket-jump arcs.
// Simple ballistic motion with TF2's default gravity (sv_gravity 800 units/s²).
(function () {
  'use strict';

  const G = 800;               // units / s²
  const SCALE = 0.42;          // pixels per unit at 1000 px screen height
  const MAX_JUMPERS = 5;

  startBackground(api => {
    const { ctx } = api;
    let jumpers = [], spawnT = 0;

    const ground = () => { const a = api.free(); return a.y + a.h - api.rem; };
    function spawn() {
      const a = api.free(), s = SCALE * api.height / 1000;
      jumpers.push({
        x: a.x + Math.random() * Math.max(100, a.w * 0.45), y: 0,
        vx: 220 + Math.random() * 260, vy: 650 + Math.random() * 450,   // units/s after the rocket
        s, trail: [], boom: 0,
      });
    }

    function frame(dt) {
      const sec = dt / 1000, a = api.free();
      spawnT -= dt;
      if (spawnT <= 0 && jumpers.length < MAX_JUMPERS) {
        spawn(); spawnT = (1400 + Math.random() * 1800) * Math.min(1, 1400 / Math.max(400, a.w));
      }

      ctx.fillStyle = '#0b0c0a'; ctx.fillRect(0, 0, api.width, api.height);
      const gy = ground();
      // faint grid like a dev texture, and the ground
      ctx.strokeStyle = 'rgba(236,235,228,.05)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = a.x; x < a.x + a.w; x += 64) { ctx.moveTo(x, a.y); ctx.lineTo(x, gy); }
      for (let y = gy; y > a.y; y -= 64) { ctx.moveTo(a.x, y); ctx.lineTo(a.x + a.w, y); }
      ctx.stroke();
      ctx.fillStyle = 'rgba(236,235,228,.18)'; ctx.fillRect(a.x, gy, a.w, 2);

      ctx.font = `${Math.round(api.rem * 0.6)}px ui-monospace, Menlo, Consolas, monospace`;
      jumpers = jumpers.filter(j => !j.landed || j.trail.length);
      for (const j of jumpers) {
        if (!j.landed) {
          j.boom += dt;
          j.x += j.vx * sec * j.s; j.vy -= G * sec; j.y += j.vy * sec;
          if (j.y < 0) { j.y = 0; j.landed = true; }
          if (j.x > a.x + a.w) j.landed = true;
          j.trail.push({ x: j.x, y: gy - j.y * j.s, a: 1 });
        }
        for (const p of j.trail) p.a -= (j.landed ? 0.9 : 0.25) * sec;
        j.trail = j.trail.filter(p => p.a > 0);
        if (j.boom < 600 && j.trail[0]) {   // explosion at the start
          const r = j.boom / 600;
          ctx.strokeStyle = `rgba(217,140,90,${0.6 * (1 - r)})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(j.trail[0].x, gy, 6 + 40 * r, Math.PI, 0); ctx.stroke();
        }
        for (const p of j.trail) { ctx.fillStyle = `rgba(217,178,106,${0.55 * p.a})`; ctx.fillRect(p.x - 1, p.y - 1, 2.5, 2.5); }
        if (!j.landed) {
          const Y = gy - j.y * j.s;
          ctx.fillStyle = 'rgba(236,235,228,.55)'; ctx.fillRect(j.x - 3, Y - 8, 6, 8);
          ctx.fillStyle = 'rgba(236,235,228,.35)'; ctx.fillText(`${Math.hypot(j.vx, j.vy) | 0} u/s`, j.x + 8, Y - 10);
        }
      }
    }
    return { resize() {}, frame };
  });
})();
