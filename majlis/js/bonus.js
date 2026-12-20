/* جولة تكسير السيارة: رسم السيارة ومراحلها، القطع اللي تطير، الدخان والنار. (حساب الضرر في engine.js) */
(function () {
  const FW = 340, FH = 196, S = 2, BOTTOM = 192;   // مقاس إطار السيارة ببكسلاتها، ومكان أسفلها
  const PARTS = [[0, 0, 29, 19], [31, 0, 25, 17], [58, 0, 36, 23], [96, 0, 91, 68], [189, 0, 57, 81], [248, 0, 59, 75], [309, 0, 178, 27], [489, 0, 46, 62]];
  const MIRROR = 0, EMBLEM = 1, PLATE = 2, BUMPER = 3, WHEEL = 4, DOOR = 5, HOOD = 6, DOOR2 = 7;
  // أماكن على السيارة (ببكسلات الإطار)
  const AT = { mirror: [238, 60], emblem: [44, 103], bumper: [128, 128], wheel: [186, 150], wheel2: [308, 128], door: [239, 100], door2: [285, 94], hood: [101, 74], shield: [161, 46], rear: [272, 46], head: [110, 96], engine: [90, 100] };
  const img = {};
  let bits = [], puffs = [], t = 0, boomT = -1;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function load() {
    const V = '?v=' + (window.MAJLIS_BUILD || '0');
    return Object.entries({ car: 'img/bonus/car_stages.webp', parts: 'img/bonus/car_parts.webp', burst: 'img/fx/khu_fx1.webp', ring: 'img/fx/khu_fx2.webp' })
      .map(([k, src]) => new Promise(res => { let n = 0; const i = new Image(); i.onload = () => res(); i.onerror = () => { if (++n < 4) setTimeout(() => { i.src = src + V + '&n=' + n; }, 600 * n); else res(); }; i.src = src + V; img[k] = i; }));
  }
  function reset() { bits = []; puffs = []; t = 0; boomT = -1; }

  const ground = m => m.stage.floorY + 34;
  const pos = (m, key) => [m.car.x - FW * S / 2 + AT[key][0] * S, ground(m) - (BOTTOM - AT[key][1]) * S];

  function chips(m, key, n, colors, pow, size) {
    const [x, y] = pos(m, key);
    for (let i = 0; i < n; i++) bits.push({ x: x + rnd(-22, 22), y: y + rnd(-14, 14), vx: rnd(-320, 220) * pow, vy: rnd(-520, -90) * pow, c: colors[i % colors.length], s: rnd(size * 0.6, size * 1.4), rest: ground(m) + rnd(-14, 26), life: rnd(2.5, 5), rot: rnd(0, 6), vr: rnd(-12, 12) });
    if (bits.length > 150) bits = bits.filter(b => b.part != null).concat(bits.filter(b => b.part == null).slice(-120));
  }
  function fly(m, part, key, vx, vy, vr) {
    const [x, y] = pos(m, key);
    bits.push({ part, x, y, vx, vy, rot: 0, vr, rest: ground(m) + rnd(-6, 34), life: 999 });
  }
  const GLASS = ['#cfeaff', '#8fc4ea', '#ffffff', '#6aa6d6'], PAINT = ['#eef1f5', '#c9ced8', '#8b90a0'], METAL = ['#8a8e9c', '#4c505c', '#d4d7df'], RUBBER = ['#1c1b22', '#33323c'], FIRE = ['#ff5a0a', '#ff9d1e', '#ffd84a', '#fff3b0'];

  /* أحداث المحرك */
  function onEvent(m, e) {
    if (e.type === 'carhit') {
      const stage = m.car.stage, key = ['shield', 'head', 'door', 'emblem', 'hood', 'bumper'][Math.floor(Math.random() * 6)];
      chips(m, key, e.special ? 7 : 2, stage < 3 && key === 'shield' ? GLASS : PAINT, e.special ? 1 : 0.7, 5);
    } else if (e.type === 'carstage') {
      switch (e.n) {
        case 1: chips(m, 'shield', 10, GLASS, 0.6, 6); break;
        case 2: chips(m, 'shield', 14, GLASS, 0.8, 6); chips(m, 'rear', 8, GLASS, 0.6, 5); chips(m, 'head', 8, GLASS, 0.6, 5); break;
        case 3: chips(m, 'shield', 30, GLASS, 1, 9); chips(m, 'rear', 22, GLASS, 1, 8); fly(m, MIRROR, 'mirror', -260, -430, -9); break;
        case 4: fly(m, EMBLEM, 'emblem', -300, -520, 14); chips(m, 'emblem', 18, METAL, 1, 6); chips(m, 'head', 14, GLASS, 0.9, 6); break;
        case 5: chips(m, 'door', 18, PAINT, 1, 8); chips(m, 'hood', 16, PAINT, 0.9, 8); break;
        case 6: chips(m, 'wheel', 20, RUBBER, 0.8, 9); chips(m, 'wheel2', 12, RUBBER, 0.6, 8); break;
        case 7: fly(m, BUMPER, 'bumper', -190, -360, -5); chips(m, 'engine', 22, METAL, 1.1, 8); break;
        case 8: boom(m); break;
      }
    }
  }
  function boom(m) {
    boomT = 0;
    fly(m, HOOD, 'hood', -230, -760, -7); fly(m, DOOR, 'door', 130, -820, 9); fly(m, DOOR2, 'door2', 330, -620, -8);
    fly(m, WHEEL, 'wheel', -430, -560, -13); fly(m, WHEEL, 'wheel2', 260, -700, 11); fly(m, PLATE, 'emblem', -380, -640, 16);
    ['shield', 'door', 'hood', 'rear', 'bumper'].forEach(k => { chips(m, k, 16, PAINT, 1.6, 9); chips(m, k, 8, METAL, 1.5, 8); chips(m, k, 8, FIRE, 1.4, 9); });
  }

  function update(dt, m) {
    t += dt; if (boomT >= 0) boomT += dt;
    for (const b of bits) {
      b.life -= dt;
      if (b.still) continue;
      b.vy += 1900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
      if (b.y >= b.rest && b.vy > 0) {
        b.y = b.rest;
        if (b.vy > 160) { b.vy *= -0.38; b.vx *= 0.55; b.vr *= 0.5; }
        else { b.still = true; if (b.part === WHEEL) b.rot = 0; }
      }
    }
    bits = bits.filter(b => b.life > 0);
    const c = m.car;
    // دخان من المكينة لما تقرّب تخلص، ونار ودخان بعد الانفجار
    const smoky = c.broken ? 0.05 : c.stage >= 7 ? 0.14 : c.stage >= 6 ? 0.3 : 0;
    if (smoky) {
      puffs.acc = (puffs.acc || 0) + dt;
      while (puffs.acc > smoky) {
        puffs.acc -= smoky; const [x, y] = pos(m, c.broken && Math.random() < 0.5 ? 'door' : 'engine');
        puffs.push({ x: x + rnd(-60, 60), y: y + (c.broken ? rnd(10, 60) : rnd(-20, 6)), r: rnd(14, 24), vx: rnd(-18, 30), vy: rnd(-95, -55), a: 0, life: 1.7, dark: c.broken });
      }
    }
    for (const p of puffs) { p.a += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 26 * dt; }
    for (let i = puffs.length - 1; i >= 0; i--) if (puffs[i].a >= puffs[i].life) puffs.splice(i, 1);
  }

  function flames(ctx, x, y, w, h, seed) {
    for (let k = 0; k < 3; k++) {
      const wobble = Math.sin(t * (9 + k * 3) + seed + k), hh = h * (1 - k * 0.27) * (0.85 + 0.15 * wobble), ww = w * (1 - k * 0.25);
      ctx.fillStyle = FIRE[k]; ctx.beginPath(); ctx.moveTo(x - ww / 2, y);
      ctx.quadraticCurveTo(x - ww * 0.55, y - hh * 0.55, x - ww * 0.18 + wobble * 5, y - hh * 0.62);
      ctx.quadraticCurveTo(x + wobble * 9, y - hh * 0.8, x + wobble * 12, y - hh);
      ctx.quadraticCurveTo(x + ww * 0.12, y - hh * 0.7, x + ww * 0.3, y - hh * 0.55);
      ctx.quadraticCurveTo(x + ww * 0.6, y - hh * 0.35, x + ww / 2, y); ctx.fill();
    }
  }

  /* السيارة نفسها (تنرسم ورا المقاتل) */
  function draw(ctx, m, cam) {
    const c = m.car, g = ground(m), x = c.x - cam, sm = ctx.imageSmoothingEnabled;
    ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.beginPath(); ctx.ellipse(x + 10, g - 22, 320, 34, 0, 0, 7); ctx.fill();
    if (!img.car || !img.car.naturalWidth) return;
    const i = c.stage, sx = (i % 3) * FW, sy = Math.floor(i / 3) * FH;
    const jx = c.flash > 0 ? (Math.random() - 0.5) * 12 : 0, jy = c.flash > 0 ? (Math.random() - 0.5) * 5 : 0;
    const dx = x - FW * S / 2 + jx, dy = g - BOTTOM * S + jy;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img.car, sx, sy, FW, FH, dx, dy, FW * S, FH * S);
    if (c.flash > 0.04) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28; ctx.drawImage(img.car, sx, sy, FW, FH, dx, dy, FW * S, FH * S); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    ctx.imageSmoothingEnabled = sm;
    if (c.broken) [[70, 128, 62, 92], [150, 138, 90, 74], [236, 112, 70, 108], [292, 116, 44, 66]].forEach(([fx, fy, w, h], k) => flames(ctx, dx + fx * S, dy + fy * S, w, h, k * 2.1));
  }

  /* القطع والدخان والانفجار (فوق المقاتل) */
  function drawTop(ctx, m, cam) {
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    for (const b of bits) {
      ctx.save(); ctx.translate(b.x - cam, b.y); ctx.rotate(b.rot);
      if (b.part != null) {
        const [px, py, w, h] = PARTS[b.part];
        if (img.parts && img.parts.naturalWidth) ctx.drawImage(img.parts, px, py, w, h, -w, -h, w * S, h * S);
      } else { ctx.globalAlpha = Math.min(1, b.life); ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * (b.c === '#cfeaff' ? 1.8 : 1)); }
      ctx.restore();
    }
    ctx.imageSmoothingEnabled = sm;
    for (const p of puffs) {
      ctx.globalAlpha = 0.42 * Math.min(1, p.a * 4) * (1 - p.a / p.life); ctx.fillStyle = p.dark ? '#1d1a1e' : '#6d6c74';
      ctx.beginPath(); ctx.arc(p.x - cam, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (boomT >= 0 && boomT < 1.1) explosion(ctx, m, cam);
  }
  function explosion(ctx, m, cam) {
    const p = boomT / 1.1, x = m.car.x - cam, y = ground(m) - 110, fade = Math.min(1, (1 - p) * 1.8);
    ctx.save(); ctx.globalAlpha = fade;
    const strip = (im, i, cx, cy, sc, bottom) => { if (!im || !im.naturalWidth) return; const w = im.naturalWidth / 4, h = im.naturalHeight; ctx.drawImage(im, i * w, 0, w, h, cx - w * sc / 2, bottom ? cy - h * sc : cy - h * sc / 2, w * sc, h * sc); };
    strip(img.ring, p < 0.2 ? 1 : p < 0.6 ? 2 : 3, x, y + 120, 1.3 + p * 1.6);
    const f = p < 0.55 ? 2 : 3, grow = 1 + Math.sin(Math.min(1, p * 2) * 1.57);
    [[-230, 60, 1.1], [230, 40, 1.2], [-90, -20, 1.5], [110, 0, 1.4], [0, 100, 2.1]].forEach(([ox, oy, sc]) => strip(img.burst, f, x + ox * (0.8 + p * 0.5), y + oy, sc * grow * 0.85, true));
    if (p < 0.35) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - p / 0.35;
      const g = ctx.createRadialGradient(x, y, 20, x, y, 620); g.addColorStop(0, '#fff8d8'); g.addColorStop(0.35, '#ffa436'); g.addColorStop(1, '#ff4a0000');
      ctx.fillStyle = g; ctx.fillRect(x - 620, y - 620, 1240, 1240);
    }
    ctx.restore();
  }

  window.MajlisBonus = { load, reset, onEvent, update, draw, drawTop };
})();
