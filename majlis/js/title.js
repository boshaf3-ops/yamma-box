/* بوستر المقدمة — «المجلس فايتر»: حبر على ورق، مقاتلان وجهاً لوجه، وشعار يضرب في النص */
(function () {
  const W = 1280, H = 720;
  const load = src => { const o = { c: null }; const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width * 3; c.height = i.height * 3; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(i, 0, 0, c.width, c.height); o.c = c; }; i.src = src; return o; };
  const L = load('img/poster_left.webp'), R = load('img/poster_right.webp');

  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /* ضربة فرشاة: شعيرات كثيرة على منحنى واحد */
  function brush(x, p0, c, p1, width, color, alpha) {
    const nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0], len = Math.hypot(nx, ny) || 1, ux = nx / len, uy = ny / len;
    const n = Math.round(width / 3); x.strokeStyle = color; x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const off = (rnd() - 0.5) * width, t0 = rnd() * rnd() * 0.25, t1 = 1 - rnd() * rnd() * 0.45, core = 1 - Math.abs(off) / (width / 2);
      x.globalAlpha = alpha * (0.25 + 0.75 * core) * (0.5 + rnd() * 0.5);
      let px, py;
      for (let s = 0; s <= 18; s++) {
        const t = t0 + (t1 - t0) * s / 18, m = 1 - t, spread = 0.45 + t * 0.75;
        const qx = m * m * p0[0] + 2 * m * t * c[0] + t * t * p1[0] + ux * off * spread, qy = m * m * p0[1] + 2 * m * t * c[1] + t * t * p1[1] + uy * off * spread;
        if (s) { x.lineWidth = (1.5 + core * 9) * (0.35 + Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); }
        px = qx; py = qy;
      }
    }
    x.globalAlpha = 1;
  }
  function splat(x, cx, cy, r, color, n) {
    x.fillStyle = color;
    for (let i = 0; i < n; i++) { const a = rnd() * 7, d = Math.pow(rnd(), 1.6) * r; x.globalAlpha = 0.35 + rnd() * 0.6; x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.pow(rnd(), 3) * 9 + 1, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  let paper = null;
  function makePaper() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); seed = 7;
    const g = x.createRadialGradient(640, 280, 60, 640, 360, 800); g.addColorStop(0, '#fffdf7'); g.addColorStop(0.7, '#efe8da'); g.addColorStop(1, '#cfc6b4'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // حبر أسود ورمادي خلف اللاعب الأيسر
    brush(x, [-80, 90], [260, -60], [700, 190], 210, '#8a857d', 0.45);
    brush(x, [-60, 620], [40, 180], [520, -40], 230, '#17141a', 0.92);
    brush(x, [-90, 330], [220, 270], [610, 420], 130, '#2a262c', 0.7);
    brush(x, [120, 760], [200, 480], [20, 180], 90, '#111014', 0.8);
    // أحمر وبرتقالي خلف اللاعب الأيمن
    brush(x, [1380, 620], [1240, 160], [760, -40], 240, '#b3160f', 0.92);
    brush(x, [1370, 250], [1020, 250], [650, 440], 170, '#e8561a', 0.82);
    brush(x, [1140, 780], [1090, 470], [1300, 150], 110, '#6e0b08', 0.85);
    brush(x, [1380, 70], [1010, -20], [620, 210], 80, '#ff9d1e', 0.7);
    // شرطة سفلية تحت الشعار
    brush(x, [60, 640], [640, 520], [1230, 610], 150, '#141116', 0.93);
    splat(x, 190, 140, 220, '#17141a', 150); splat(x, 1110, 160, 240, '#a3140d', 170); splat(x, 640, 620, 320, '#141116', 120); splat(x, 640, 300, 170, '#d2460f', 70);
    for (let i = 0; i < 2600; i++) { x.globalAlpha = 0.05; x.fillStyle = rnd() > 0.5 ? '#000' : '#fff'; x.fillRect(rnd() * W, rnd() * H, 2, 2); }
    x.globalAlpha = 1; return c;
  }

  const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  function fighter(ctx, im, cx, top, h, face, lean) {
    if (!im.c) return; const w = im.c.width * h / im.c.height;
    ctx.save(); ctx.translate(cx, top + h); ctx.rotate(lean); ctx.scale(face, 1);
    ctx.shadowColor = '#0009'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
    ctx.drawImage(im.c, -w / 2, -h, w, h); ctx.restore();
  }
  function clash(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    const k = 1 + Math.sin(t * 9) * 0.1;
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 120 * k); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#ffe27acc'); g.addColorStop(1, '#ff7a1f00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 120 * k, 0, 7); ctx.fill();
    ctx.rotate(Math.floor(t * 10) * 0.7); ctx.fillStyle = '#fff';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); const len = (i % 2 ? 62 : 118) * k; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(len, 0); ctx.lineTo(0, 5); ctx.fill(); }
    ctx.restore();
  }
  function logo(ctx, t, y) {
    if (t < 0) return; const s = 1 + Math.pow(1 - Math.min(1, t / 0.22), 2) * 2.2;
    ctx.save(); ctx.translate(640, y); ctx.rotate(-0.045); ctx.scale(s, s); ctx.globalAlpha = Math.min(1, t * 8);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.transform(1, 0, -0.13, 1, 0, 0);
    const text = 'المجلس فايتر'; ctx.font = '1000 138px Cairo, system-ui, sans-serif';
    ctx.strokeStyle = '#150603'; ctx.lineWidth = 30; ctx.strokeText(text, 0, 10);
    ctx.strokeStyle = '#fff6da'; ctx.lineWidth = 16; ctx.strokeText(text, 0, 0);
    ctx.strokeStyle = '#5a0b05'; ctx.lineWidth = 8; ctx.strokeText(text, 0, 0);
    const g = ctx.createLinearGradient(0, -75, 0, 75); g.addColorStop(0, '#fff27a'); g.addColorStop(0.42, '#ffb01f'); g.addColorStop(0.62, '#ee4a0f'); g.addColorStop(1, '#a50f08'); ctx.fillStyle = g; ctx.fillText(text, 0, 0);
    ctx.direction = 'ltr'; ctx.font = '900 40px Cairo, system-ui, sans-serif';
    const en = 'AL  MAJLIS  FIGHTER'; ctx.strokeStyle = '#150603'; ctx.lineWidth = 12; ctx.strokeText(en, 0, 98); ctx.fillStyle = '#fff'; ctx.fillText(en, 0, 98);
    ctx.restore();
  }

  let logoY = 472;
  window.MajlisTitle = {
    logo,
    /* lift: كم يرتفع الشعار لما تطلع الأزرار تحته */
    draw(ctx, t, lift) {
      logoY += (472 - (lift || 0) - logoY) * 0.2;
      if (!paper) paper = makePaper();
      const hit = t - 0.75, shake = hit > 0 && hit < 0.3 ? (0.3 - hit) * 40 : 0;
      ctx.save(); ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      ctx.drawImage(paper, -10, -6, W + 20, H + 12);
      const e = ease(t / 0.55), br = Math.sin(t * 2.1) * 5;
      fighter(ctx, L, 372 - (1 - e) * 760, 22 + br, 790, 1, 0.055);
      fighter(ctx, R, 912 + (1 - e) * 760, 24 - br, 800, -1, -0.055);
      if (t > 0.5) clash(ctx, 642, 318, t);
      // ظل سفلي يفصل الشعار والأزرار عن الرسم
      const g = ctx.createLinearGradient(0, 470, 0, 720); g.addColorStop(0, '#0d0a1000'); g.addColorStop(1, '#0d0a10f0'); ctx.fillStyle = g; ctx.fillRect(-10, 470, W + 20, 262);
      // شرر صاعد
      for (let i = 0; i < 26; i++) { const k = (t * (0.07 + (i % 5) * 0.016) + i * 0.137) % 1; ctx.globalAlpha = (1 - k) * 0.85; ctx.fillStyle = i % 3 ? '#ff8a1f' : '#ffd25a'; ctx.fillRect((i * 197) % W + Math.sin(t * 1.7 + i) * 26, H - k * 520, 4 + (i % 3) * 2, 4 + (i % 3) * 2); }
      ctx.globalAlpha = 1;
      logo(ctx, hit, logoY);
      if (hit > 0 && hit < 0.35) { ctx.globalAlpha = (0.35 - hit) * 2.4; ctx.fillStyle = '#fff'; ctx.fillRect(-10, -10, W + 20, H + 20); ctx.globalAlpha = 1; }
      ctx.restore();
    }
  };
})();
