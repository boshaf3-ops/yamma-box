/* جولة تكسير السيارة: رسم مراحل التكسير (16 رسمة)، الشرار والقطع الصغيرة، الدخان والانفجار، ومؤشر الجهتين.
   حساب الضرر ومكان السيارة والوقوف عليها في engine.js (CAR). */
(function () {
  const FW = 384, FH = 256;                 // مقاس إطار الرسمة
  const BOOM_FRAME = 0.35;                  // رسمة الانفجار تطلع مرة وحدة هالمدة وبعدها الهيكل المحروق
  const img = {};
  let bits = [], puffs = [], t = 0, boomT = -1, jolt = 0, warn = 0, warnSide = 0, zoom = 0, flashT = -1;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function load() {
    const V = '?v=' + (window.MAJLIS_BUILD || '0');
    return Object.entries({ ring: 'img/fx/khu_fx2.webp' })
      .map(([k, src]) => new Promise(res => { let n = 0; const i = new Image(); i.onload = () => res(); i.onerror = () => { if (++n < 4) setTimeout(() => { i.src = src + V + '&n=' + n; }, 600 * n); else res(); }; i.src = src + V; img[k] = i; }));
  }
  function reset() { bits = []; puffs = []; t = 0; boomT = -1; jolt = 0; warn = 0; zoom = 0; flashT = -1; }

  let cd = null;                                                          // السيارة الحالية (مقاسها وشكلها)
  const C = () => cd || window.MajlisEngine.carDef('tiggo');
  const sheets = {};
  // رسمة كل سيارة تنحمّل أول ما نحتاجها
  function use(def) {
    cd = def; const V = '?v=' + (window.MAJLIS_BUILD || '0');
    if (!sheets[def.sheet]) { let n = 0; const i = sheets[def.sheet] = new Image(); i.onerror = () => { if (++n < 4) setTimeout(() => { i.src = def.sheet + V + '&n=' + n; }, 600 * n); else delete sheets[def.sheet]; }; i.src = def.sheet + V; }
    img.car = sheets[def.sheet];
  }
  const wheels = m => m.stage.floorY + C().drop;                          // سطر العجلات على الأرض
  const pos = (m, x, y) => [m.car.x + (x - C().anchorX) * C().scale, wheels(m) + (y - C().anchorY) * C().scale];   // مكان بالإطار ← بالساحة

  const GLASS = ['#e8f7ff', '#9fd0f2', '#ffffff', '#5f9fd0'], PAINT = ['#eef1f5', '#c9ced8', '#8b90a0'], METAL = ['#8a8e9c', '#4c505c', '#d4d7df'],
    RUBBER = ['#1c1b22', '#33323c'], FIRE = ['#ff5a0a', '#ff9d1e', '#ffd84a', '#fff3b0'], SPARK = ['#ffffff', '#ffe27a', '#ffb02e'];

  /* قطع صغيرة تطير وتطيح على الأرض */
  function chips(m, x, y, n, colors, pow, size, spread) {
    const [wx, wy] = pos(m, x, y), s = spread || 26;
    for (let i = 0; i < n; i++) bits.push({ x: wx + rnd(-s, s), y: wy + rnd(-s * 0.6, s * 0.6), vx: rnd(-300, 300) * pow, vy: rnd(-520, -80) * pow, c: colors[i % colors.length], s: rnd(size * 0.6, size * 1.4), rest: wheels(m) + rnd(-18, 22), life: colors === FIRE ? rnd(0.3, 0.9) : rnd(1.1, 2.6), rot: rnd(0, 6), vr: rnd(-12, 12), long: colors === GLASS });
    if (bits.length > 160) bits = bits.slice(-160);
  }

  // مكان وشكل القطع اللي تطلع مع كل رسمة جديدة (بمقاس الإطار)
  const STAGE_FX = {
    1: [[152, 74, 14, GLASS, 0.6, 6]],
    2: [[283, 80, 14, GLASS, 0.7, 6]],
    3: [[115, 128, 14, GLASS, 0.7, 5]],
    4: [[165, 74, 26, GLASS, 1, 8], [250, 80, 14, GLASS, 0.9, 7], [295, 80, 12, GLASS, 0.9, 7]],
    5: [[232, 96, 14, PAINT, 0.9, 8], [232, 96, 8, GLASS, 0.8, 5]],
    6: [[255, 135, 16, PAINT, 0.9, 7]],
    7: [[140, 108, 14, PAINT, 0.9, 7], [290, 140, 12, PAINT, 0.9, 7]],
    8: [[100, 118, 14, METAL, 1, 7], [260, 135, 16, PAINT, 1, 8]],
    9: [[348, 185, 18, METAL, 1, 8]],
    10: [[75, 165, 26, METAL, 1.1, 8], [110, 135, 10, GLASS, 0.9, 6]],
    11: [[150, 205, 16, RUBBER, 0.6, 9], [330, 190, 12, RUBBER, 0.6, 8]],
    12: [[165, 200, 16, METAL, 1, 7], [320, 190, 14, RUBBER, 0.9, 9]],
    13: [[240, 60, 22, METAL, 1.1, 8], [200, 70, 18, GLASS, 1, 7]]
  };

  /* أحداث المحرك */
  function onEvent(m, e) {
    if (e.type === 'carflash') { flashT = 0; jolt = 0.5; }
    else if (e.type === 'carhit') {
      const n = e.special ? 9 : e.wasted ? 2 : 4;
      for (let i = 0; i < n; i++) bits.push({ x: e.x, y: m.stage.floorY - e.y, vx: rnd(-260, 260), vy: rnd(-380, 40), c: SPARK[i % 3], s: rnd(3, 6), rest: wheels(m) + 20, life: rnd(0.18, 0.42), rot: rnd(0, 6), vr: 0 });
      if (e.wasted) { warn = 1.3; warnSide = 1 - e.side; }
      else if (m.car.stage > 0 && m.car.stage < 6 && Math.random() < 0.3) chips(m, e.side ? 270 : 150, 80, 3, GLASS, 0.5, 4);
    } else if (e.type === 'carstage') {
      jolt = 0.28;
      if (e.n >= C().stages.length + 1) return boom(m);
      (STAGE_FX[e.n] || []).forEach(a => chips(m, ...a));
    }
  }
  function boom(m) {
    boomT = 0; jolt = 0.6;
    [[90, 140], [190, 90], [260, 120], [330, 150], [150, 190]].forEach(([x, y]) => { chips(m, x, y, 4, PAINT, 1.7, 8, 40); chips(m, x, y, 6, METAL, 1.6, 9, 40); chips(m, x, y, 9, FIRE, 1.6, 9, 40); });
    for (let i = 0; i < 14; i++) { const [x, y] = pos(m, rnd(80, 320), rnd(80, 150)); puffs.push({ x, y, r: rnd(20, 36), vx: rnd(-150, 150), vy: rnd(-190, -40), a: 0, life: rnd(1.2, 2), dark: true }); }
  }

  function update(dt, m) {
    t += dt; if (boomT >= 0) boomT += dt; if (flashT >= 0) flashT += dt;
    // المقاتل الضخم إذا وقف فوق السيارة: الكاميرا تبعد شوي عشان ما ينقص راسه
    const tall = Math.max(...m.players().map(f => f.base + 305 * (window.MAJLIS_DATA.chars[f.id].size || 1))), want = Math.min(C().zoom, Math.max(0.55, 590 / tall));
    zoom = zoom ? zoom + (want - zoom) * Math.min(1, dt * 4) : want;
    jolt = Math.max(0, jolt - dt); warn = Math.max(0, warn - dt);
    for (const b of bits) {
      b.life -= dt;
      if (b.still) continue;
      b.vy += 1900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
      if (b.y >= b.rest && b.vy > 0) {
        b.y = b.rest;
        if (b.vy > 160) { b.vy *= -0.38; b.vx *= 0.55; b.vr *= 0.5; } else b.still = true;
      }
    }
    bits = bits.filter(b => b.life > 0);
    const c = m.car;
    // دخان من المكينة لما تقرّب تخلص، ودخان فوق الهيكل بعد الانفجار
    const smoky = c.broken ? 0.11 : c.stage >= 13 ? 0.14 : c.stage >= 11 ? 0.34 : 0;
    if (smoky) {
      puffs.acc = (puffs.acc || 0) + dt;
      while (puffs.acc > smoky) {
        puffs.acc -= smoky; const [x, y] = c.broken ? pos(m, rnd(70, 330), rnd(90, 150)) : pos(m, rnd(80, 130), rnd(110, 125));
        puffs.push({ x, y, r: rnd(10, 18), vx: rnd(-18, 30), vy: rnd(-95, -55), a: 0, life: 1.6, dark: c.broken });
      }
    }
    for (const p of puffs) { p.a += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 24 * dt; }
    for (let i = puffs.length - 1; i >= 0; i--) if (puffs[i].a >= puffs[i].life) puffs.splice(i, 1);
  }

  // رقم الرسمة: آخر مرحلة وصلت لها. عند 100% رسمة الانفجار مرة وحدة وبعدها الهيكل
  const frameOf = c => c.broken ? (boomT >= 0 && boomT < BOOM_FRAME ? 14 : 15) : c.stage;

  /* السيارة نفسها (تنرسم ورا المقاتل) */
  function draw(ctx, m, cam) {
    const c = m.car, K = C(), S = K.scale, g = wheels(m), x = c.x - cam;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 6, g - 20, 176 * S, 22 * S, 0, 0, 7); ctx.fill();
    if (!img.car || !img.car.naturalWidth) return;
    const i = frameOf(c), sx = (i % 4) * FW, sy = Math.floor(i / 4) * FH;
    const a = Math.min(1, jolt * 4), jx = (c.flash > 0 ? (Math.random() - 0.5) * 8 : 0) + Math.sin(t * 70) * 9 * a, jy = c.flash > 0 ? (Math.random() - 0.5) * 4 : 0;
    const dx = x - K.anchorX * S + jx, dy = g - K.anchorY * S + jy, sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img.car, sx, sy, FW, FH, dx, dy, FW * S, FH * S);
    if (c.flash > 0.04) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; ctx.drawImage(img.car, sx, sy, FW, FH, dx, dy, FW * S, FH * S); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    ctx.imageSmoothingEnabled = sm;
  }

  /* القطع والدخان والانفجار ومؤشر الجهتين (فوق المقاتل) */
  function drawTop(ctx, m, cam) {
    for (const b of bits) {
      ctx.save(); ctx.translate(b.x - cam, b.y); ctx.rotate(b.rot); ctx.globalAlpha = Math.min(1, b.life * 3); ctx.fillStyle = b.c;
      ctx.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * (b.long ? 1.8 : 1)); ctx.restore();
    }
    for (const p of puffs) {
      ctx.globalAlpha = 0.4 * Math.min(1, p.a * 4) * (1 - p.a / p.life); ctx.fillStyle = p.dark ? '#1d1a1e' : '#6d6c74';
      ctx.beginPath(); ctx.arc(p.x - cam, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (boomT >= 0 && boomT < 0.9) explosion(ctx, m, cam);
    if (flashT >= 0 && flashT < 1.3) headlights(ctx, m, cam);
    if (!m.car.open && !m.car.broken && m.phase !== 'bonusover') sides(ctx, m, cam);
  }
  // السيارة تضرب بفلاش الليت على كل لاعب
  function headlights(ctx, m, cam) {
    const k = 1 - flashT / 1.3, [hx, hy] = pos(m, 112, 128), x = hx - cam;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.75 * k;
    for (const f of m.players()) {
      const px = f.x - cam, py = m.stage.floorY - 130;
      ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.moveTo(x, hy - 12); ctx.lineTo(px, py - 150); ctx.lineTo(px, py + 130); ctx.lineTo(x, hy + 12); ctx.closePath(); ctx.fill();
    }
    const g = ctx.createRadialGradient(x, hy, 6, x, hy, 340); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#fff1a0'); g.addColorStop(1, '#ffd25a00');
    ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(x - 340, hy - 340, 680, 680); ctx.restore();
  }
  function explosion(ctx, m, cam) {
    const p = boomT / 0.9, x = m.car.x - cam, y = wheels(m) - 260, big = C().scale / 1.5;
    ctx.save();
    const im = img.ring;
    if (im && im.naturalWidth) { const w = im.naturalWidth / 4, h = im.naturalHeight, i = p < 0.25 ? 1 : p < 0.65 ? 2 : 3, sc = (1.1 + p * 1.5) * big; ctx.globalAlpha = 1 - p; ctx.drawImage(im, i * w, 0, w, h, x - w * sc / 2, y + 90 - h * sc / 2, w * sc, h * sc); }
    if (p < 0.4) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85 * (1 - p / 0.4);
      const g = ctx.createRadialGradient(x, y, 20, x, y, 900); g.addColorStop(0, '#fff8d8'); g.addColorStop(0.35, '#ffa436'); g.addColorStop(1, '#ff4a0000');
      ctx.fillStyle = g; ctx.fillRect(x - 900, y - 900, 1800, 1800);
    }
    ctx.restore();
  }
  // بالأول: عدّاد صغير لكل جهة، وسهم ينط على الجهة اللي باقي عليها
  function sides(ctx, m, cam) {
    const c = m.car, K = C();
    ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (let s = 0; s < 2; s++) {
      const x = (s ? K.right + 70 : K.left - 70) - cam, y = m.stage.floorY + 52, done = c.side[s] >= c.need, w = 120;
      ctx.fillStyle = 'rgba(8,10,20,.78)'; ctx.fillRect(x - w / 2 - 4, y - 4, w + 8, 20);
      ctx.fillStyle = done ? '#39d66a' : '#ffb02e'; ctx.fillRect(x - w / 2, y, w * Math.min(1, c.side[s] / c.need), 12);
      ctx.font = '900 24px Cairo, system-ui'; ctx.lineWidth = 6; ctx.strokeStyle = '#090b16'; ctx.fillStyle = done ? '#7dff9f' : '#fff';
      const label = done ? '✓ تمام' : s ? 'الصوب اليمين' : 'الصوب اليسار';
      ctx.strokeText(label, x, y + 40); ctx.fillText(label, x, y + 40);
    }
    const lack = c.side[0] >= c.need ? 1 : c.side[1] >= c.need ? 0 : -1;
    if (lack >= 0) {
      const x = (lack ? K.right + 70 : K.left - 70) - cam, y = m.stage.floorY - 440 + Math.sin(t * 9) * 12;
      ctx.fillStyle = '#ffd25a'; ctx.strokeStyle = '#090b16'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 18, y - 36); ctx.lineTo(x + 18, y - 36); ctx.lineTo(x + 18, y - 8); ctx.lineTo(x + 34, y - 8); ctx.lineTo(x, y + 30); ctx.lineTo(x - 34, y - 8); ctx.lineTo(x - 18, y - 8); ctx.closePath(); ctx.stroke(); ctx.fill();
      if (warn > 0 && warnSide === lack) { ctx.font = '900 34px Cairo, system-ui'; ctx.lineWidth = 8; ctx.fillStyle = '#ffd25a'; ctx.strokeText('اكسر هالصوب!', x, y - 56); ctx.fillText('اكسر هالصوب!', x, y - 56); }
    }
    ctx.restore();
  }

  window.MajlisBonus = { load, use, reset, onEvent, update, draw, drawTop, frameOf, zoom: () => zoom || C().zoom };
})();
