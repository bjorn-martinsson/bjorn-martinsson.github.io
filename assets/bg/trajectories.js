// Rocket jumping page background: an abstract side view of rocket-jump arcs.
// Like in TF2, there is no friction in the air: only gravity (sv_gravity 800 units/s²) changes the
// vertical speed, and the only thing a player can do mid-air is strafe, which changes the horizontal
// speed. Some jumpers chain several rocket jumps, firing again the moment they land.
(function () {
  'use strict';

  const G = 800;               // units / s²
  const SCALE = 0.42;          // pixels per unit at 1000 px screen height
  const MAX_JUMPERS = 5;
  const AIR_ACCEL = 320;       // units / s², how fast strafing changes the horizontal speed

  startBackground(api => {
    const { ctx } = api;
    let jumpers = [], spawnT = 0;

    const ground = () => { const a = api.free(); return a.y + a.h - api.rem; };
    function spawn() {
      const a = api.free(), s = SCALE * api.height / 1000;
      const x = a.x + Math.random() * Math.max(100, a.w * 0.45);
      jumpers.push({
        boomX: x, x, y: 0,
        vx: 220 + Math.random() * 260, vy: 650 + Math.random() * 450,   // units/s after the rocket
        s, trail: [], boom: 0, wish: 0, wishT: 0,
        chain: Math.random() < 0.6 ? 1 + Math.floor(Math.random() * 3) : 0,   // more rocket jumps after this one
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
          // strafing: now and then the player changes which way they strafe; it only affects vx
          j.wishT -= dt;
          if (j.wishT <= 0) { j.wish = Math.random() * 2 - 1; j.wishT = 300 + Math.random() * 700; }
          j.vx = Math.max(80, Math.min(1100, j.vx + j.wish * AIR_ACCEL * sec));
          j.x += j.vx * sec * j.s;
          j.y += j.vy * sec - G * sec * sec / 2; j.vy -= G * sec;   // exact for constant gravity
          if (j.y < 0) {
            j.y = 0;
            if (j.chain > 0 && j.x < a.x + a.w * 0.85) {   // another rocket the moment they land
              j.chain--; j.boom = 0; j.boomX = j.x;
              j.vy = 600 + Math.random() * 400; j.vx += 80 + Math.random() * 220;
            } else j.landed = true;
          }
          if (j.x > a.x + a.w) j.landed = true;
          j.trail.push({ x: j.x, y: gy - j.y * j.s, a: 1 });
        }
        for (const p of j.trail) p.a -= (j.landed ? 0.9 : 0.25) * sec;
        j.trail = j.trail.filter(p => p.a > 0);
        if (j.boom < 600) {   // explosion where the rocket hit
          const r = j.boom / 600;
          ctx.strokeStyle = `rgba(217,140,90,${0.6 * (1 - r)})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(j.boomX, gy, 6 + 40 * r, Math.PI, 0); ctx.stroke();
        }
        // the trail is a connected line, so a slow frame (or a high speed setting) can't leave gaps in it
        ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        for (let i = 1; i < j.trail.length; i++) {
          const p = j.trail[i - 1], q = j.trail[i];
          ctx.strokeStyle = `rgba(217,178,106,${0.55 * q.a})`;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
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
