// Pictures for the glasses game. Each one hides a small joke that can only be read once the
// patient's glasses are right. Every function returns { canvas, pixAng } where pixAng is the
// angle one pixel covers in the eye (the real size of the thing, divided by its distance).
// The road sign comes from PhysicsOfSight's targets.js; the rest are drawn here.
const SightTargets = (() => {
  'use strict';
  const SANS = 'Helvetica, Arial, sans-serif';
  const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', 'Chalkboard SE', cursive";
  const SERIF = "Georgia, 'Times New Roman', serif";
  const blank = (w, h, color) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, w, h); return [c, g];
  };
  const pick = a => a[(Math.random() * a.length) | 0];

  // A lecture-hall whiteboard, 1.2 m tall, with a science joke on it.
  function board(dist) {
    const W = 900, H = 450, u = H / 120;   // u = 1 cm
    const [c, g] = blank(W, H, '#b9bdc2');
    const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, '#fbfbfa'); grad.addColorStop(1, '#eeefee');
    g.fillStyle = grad; g.fillRect(2.5 * u, 2.5 * u, W - 5 * u, H - 9 * u);
    g.fillStyle = '#9aa0a6'; g.fillRect(2 * u, H - 6.5 * u, W - 4 * u, 4 * u);
    [['#1f4fb4', 30], ['#c62828', 45], ['#222', 58]].forEach(([col, x]) => { g.fillStyle = col; g.fillRect(x * u, H - 7.5 * u, 11 * u, 1.6 * u); });
    const write = (t, x, y, capCm, col) => { g.font = `${capCm * u / 0.72}px ${HAND}`; g.fillStyle = col; g.fillText(t, x * u, y * u); };
    const [q, a] = pick([
      ['Why don’t photons ever check any luggage?', 'Because they’re travelling light.'],
      ['There are 10 kinds of people: those who', 'understand binary, and those who don’t.'],
      ['Parallel lines have so much in common.', 'It’s a shame they’ll never meet.'],
      ['I’d tell you a joke about UDP,', 'but you might not get it.'],
      ['A neutron walks into a bar: “How much for a beer?”', 'Bartender: “For you? No charge.”'],
    ]);
    write('Lecture 7: Optics', 10, 20, 7, '#1f4fb4');
    g.strokeStyle = '#1f4fb4'; g.lineWidth = 0.6 * u; g.beginPath(); g.moveTo(10 * u, 23 * u); g.lineTo(105 * u, 23 * u); g.stroke();
    write(q, 10, 46, 4.5, '#222');
    write(a, 10, 64, 4.5, '#c62828');
    write('Exam: Friday 13:15', 10, 100, 4, '#1f4fb4');
    return { canvas: c, pixAng: 1.2 / H / dist };
  }

  // A green road sign with 20 cm letters (drawn by PhysicsOfSight).
  function sign(dist) {
    const t = Targets.sign(pick(['Watches\nare handy', 'Velcro is\na rip-off', 'Optometrists:\nsee you soon']), 560);
    return { canvas: t.canvas, pixAng: 0.2 / t.pxPerLetter / dist };
  }

  // A birthday card, 10.5 cm tall.
  function card(dist) {
    const W = 900, H = 630, u = H / 105;   // u = 1 mm
    const [c, g] = blank(W, H, '#fbf6ea');
    g.strokeStyle = '#c9a25a'; g.lineWidth = 1.2 * u; g.strokeRect(5 * u, 5 * u, W - 10 * u, H - 10 * u);
    g.fillStyle = '#e8c9c3';
    for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((12 + i * 10.5) * u, 13 * u, 2 * u, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.fillStyle = '#5b2a2a';
    g.font = `italic ${9 / 0.7 * u}px ${SERIF}`; g.fillText('Happy birthday, Margit!', W / 2, 40 * u);
    g.fillStyle = '#2a2723';
    const [l1, l2] = pick([['You’re not old.', 'You’re vintage.'], ['Age is just a number.', 'Yours is just very big.'], ['Don’t count the candles.', 'Just call the fire brigade.']]);
    g.font = `${5.5 / 0.7 * u}px ${SERIF}`; g.fillText(l1, W / 2, 62 * u); g.fillText(l2, W / 2, 74 * u);
    g.font = `italic ${3.5 / 0.7 * u}px ${SERIF}`; g.fillText('Love, the grandchildren', W / 2, 92 * u);
    return { canvas: c, pixAng: 0.105 / H / dist };
  }

  // A supermarket shelf label, 4.5 cm tall.
  function price(dist) {
    const W = 720, H = 360, u = H / 45;    // u = 1 mm
    const [c, g] = blank(W, H, '#c4c7ca');
    g.fillStyle = '#fffdf4'; g.fillRect(3 * u, 3 * u, W - 6 * u, H - 6 * u);
    g.fillStyle = '#ffd21f'; g.fillRect(3 * u, 3 * u, W - 6 * u, 7 * u);
    const font = (mm, w = 'bold') => `${w} ${mm * u / 0.72}px ${SANS}`;
    const [name, l1, l2, p] = pick([
      ['ESPRESSO  Decaf, 250 g', 'Also sold as: Depresso.', 'Strength: 0 of 5. Mostly sadness.', '4,99'],
      ['GLASSES CLEANER  100 ml', 'Makes everything clearer.', 'Except your future.', '2,49'],
      ['INVISIBLE INK  Refill', 'Out of stock?', 'Hard to tell, really.', '3,29'],
    ]);
    g.fillStyle = '#222'; g.font = font(3.2); g.fillText(name, 6 * u, 8.6 * u);
    g.font = font(2.1, 'normal'); g.fillStyle = '#333';
    g.fillText(l1, 6 * u, 15.5 * u); g.fillText(l2, 6 * u, 19.5 * u);
    g.font = font(14); g.fillStyle = '#111'; g.textAlign = 'right'; g.fillText(p, W - 12 * u, 38 * u);
    g.font = font(5); g.fillText('€', W - 6 * u, 38 * u);
    g.textAlign = 'left';
    for (let i = 0, x = 6 * u; i < 34; i++) { const w = (1 + ((i * 7) % 3)) * 0.25 * u; if (i % 2 === 0) { g.fillStyle = '#111'; g.fillRect(x, 25 * u, w, 11 * u); } x += w + 0.3 * u; }
    return { canvas: c, pixAng: 0.045 / H / dist };
  }

  // An eye chart, 90 cm tall, with letter sizes like a real chart (20/200 down to 20/20).
  function chart(dist) {
    const W = 600, H = 900, mm = H / 900;  // 1 mm per pixel
    const [c, g] = blank(W, H, '#fdfdfb');
    const rows = pick([
      ['I', 'SEE', 'WHAT', 'YOU', 'DID', 'THERE', 'LOL'],
      ['OH', 'NO', 'NOT', 'THIS', 'AGAIN', 'BLINK', 'TWICE'],
      ['YOU', 'ARE', 'DOING', 'GREAT', 'JUST', 'READ', 'ON'],
    ]);
    const caps = [87, 44, 30, 22, 17, 13, 8.7];    // letter heights in mm: 20/200 ... 20/20
    g.textAlign = 'center'; g.fillStyle = '#111';
    let y = 60 * mm;
    rows.forEach((t, i) => {
      const h = caps[i] * mm;
      y += h;
      g.font = `bold ${h / 0.72}px ${SANS}`;
      g.save(); g.translate(W / 2, y); g.scale(1.15, 1); g.fillText(t.split('').join(' '), 0, 0); g.restore();
      if (i === 5) { g.fillStyle = '#21b33b'; g.fillRect(W * 0.25, y + h * 0.6, W * 0.5, 3); g.fillStyle = '#111'; }
      if (i === 6) { g.fillStyle = '#cf3533'; g.fillRect(W * 0.25, y + h * 0.9, W * 0.5, 3); g.fillStyle = '#111'; }
      y += Math.max(h * 0.9, 34 * mm);
    });
    return { canvas: c, pixAng: 0.9 / H / dist };
  }

  // The Monroe / Einstein hybrid image (hybrid_photo.js), loaded once in advance. If it isn't
  // there or not decoded yet, the drawn hybrid below is used instead.
  let photo = null;
  if (typeof HYBRID_PHOTO === 'string') { const im = new Image(); im.onload = () => { photo = im; }; im.src = HYBRID_PHOTO; }
  function poster(dist) {
    if (!photo) return hybrid(dist);
    const [c, g] = blank(photo.width, photo.height, '#888');
    g.drawImage(photo, 0, 0);
    return { canvas: c, pixAng: 0.6 / photo.height / dist };   // a poster 60 cm tall
  }

  // A drawn hybrid image (same idea as the Monroe / Einstein picture, but with two
  // drawn faces): the blurry, low-frequency part is a grumpy face, the sharp, high-frequency part a
  // happy one. Blurry eyes see the grumpy face; with the right glasses the happy one takes over.
  // A poster 80 cm tall.
  function hybrid(dist) {
    const W = 600, H = 800;
    const draw = (fn, color) => { const [c, g] = blank(W, H, color); fn(g); return c; };
    const grumpy = draw(g => {
      g.fillStyle = '#8a8f96'; g.beginPath(); g.arc(W / 2, H * 0.45, 230, 0, 7); g.fill();
      g.fillStyle = '#2b2d31';
      g.beginPath(); g.ellipse(W / 2 - 85, H * 0.4, 38, 30, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(W / 2 + 85, H * 0.4, 38, 30, 0, 0, 7); g.fill();
      g.lineWidth = 34; g.strokeStyle = '#2b2d31'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(W / 2 - 135, H * 0.33); g.lineTo(W / 2 - 40, H * 0.36); g.stroke();   // angry brows
      g.beginPath(); g.moveTo(W / 2 + 135, H * 0.33); g.lineTo(W / 2 + 40, H * 0.36); g.stroke();
      g.beginPath(); g.arc(W / 2, H * 0.66, 110, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();        // frown
    }, '#d6d8dc');
    const happy = draw(g => {
      g.strokeStyle = '#111'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.arc(W / 2, H * 0.45, 230, 0, 7); g.stroke();
      g.beginPath(); g.arc(W / 2 - 85, H * 0.43, 30, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke();      // ^ ^ eyes
      g.beginPath(); g.arc(W / 2 + 85, H * 0.43, 30, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke();
      g.beginPath(); g.arc(W / 2, H * 0.47, 130, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();        // smile
      g.font = `bold 46px ${SANS}`; g.fillStyle = '#111'; g.textAlign = 'center';
      g.fillText('Thanks for the glasses!', W / 2, H * 0.9);
    }, '#ffffff');
    const pixels = (c, blurPx) => {
      const [t, g] = blank(W, H, '#fff'); if (blurPx) g.filter = `blur(${blurPx}px)`;
      g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data;
    };
    const low = pixels(grumpy, 22), hi = pixels(happy, 0), hiBlur = pixels(happy, 3.5);
    const [c, g] = blank(W, H, '#fff'), out = g.createImageData(W, H);
    for (let i = 0; i < out.data.length; i += 4) {
      for (let k = 0; k < 3; k++) out.data[i + k] = low[i + k] + 1.5 * (hi[i + k] - hiBlur[i + k]);
      out.data[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    return { canvas: c, pixAng: 0.8 / H / dist };
  }

  return { board, sign, card, price, chart, hybrid, poster };
})();
