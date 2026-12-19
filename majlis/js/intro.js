/* مقدمة أول ما تفتح اللعبة: عزوز وشافع يتضاربون، برق من الزوايا، انفجار، وبعدها تطلع الواجهة */
(function () {
  const W = 1280, H = 720, FLOOR = 640, S = 1.75, LEN = 3.9;
  const R = window.MajlisRender, A = window.MajlisAudio, D = window.MAJLIS_DATA;
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => 1 - Math.pow(1 - clamp(v), 3), lerp = (a, b, k) => a + (b - a) * k;

  // [الوقت, الصوت] — كل صوت ينلعب مرة وحدة
  const CUES = [[0.02, 'swing'], [0.62, 'block'], [0.92, 'light'], [1.24, 'heavy'], [1.26, 'clash'], [1.55, 'jump'],
    [2.02, 'zap'], [2.05, 'boom'], [2.34, 'zap'], [2.36, 'kame_charge'], [2.62, 'zap'], [2.64, 'boom'], [3.12, 'boom_big'], [3.16, 'clash'], [3.3, 'super']];
  let cue = 0;

  function fighter(ctx, id, frame, x, y, face, extra) {
    const im = R.atlas[id]; if (!im || !im.naturalWidth) return;
    const cw = im.naturalWidth / 4, o = extra || {};
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, FLOOR + 6, 90 - Math.min(40, (FLOOR - y) / 5), 16, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.rotate((o.lean || 0) * face); ctx.scale(face * S, S * (o.sq || 1)); ctx.globalAlpha = o.a == null ? 1 : o.a;
    ctx.drawImage(im, (frame % 4) * cw, Math.floor(frame / 4) * 384, cw, 384, -(cw === 384 ? 170 : 168), -326, cw, 384);
    ctx.restore();
  }

  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, color); g.addColorStop(1, color + '00');
    ctx.globalAlpha = a == null ? 1 : a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  function spark(ctx, x, y, k, size) {   // k من 0 إلى 1
    if (k < 0 || k > 1) return;
    glow(ctx, x, y, size * (0.5 + k), '#ffd25a', 1 - k);
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff';
    for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); const len = size * (i % 2 ? 0.8 : 1.4) * (0.5 + k); ctx.beginPath(); ctx.moveTo(size * k, -5); ctx.lineTo(len, 0); ctx.lineTo(size * k, 5); ctx.fill(); }
    ctx.restore();
  }

  /* صاعقة متعرجة من نقطة لنقطة؛ تتغير كل شوي عشان ترمش */
  function bolt(ctx, x0, y0, x1, y1, seed, a) {
    let s = seed * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const pts = [[x0, y0]], n = 11, len = Math.hypot(x1 - x0, y1 - y0) || 1, ux = -(y1 - y0) / len, uy = (x1 - x0) / len;
    for (let i = 1; i < n; i++) { const k = i / n, off = (rnd() - 0.5) * 120; pts.push([lerp(x0, x1, k) + ux * off, lerp(y0, y1, k) + uy * off]); }
    pts.push([x1, y1]);
    const path = () => { ctx.beginPath(); ctx.moveTo(x0, y0); pts.forEach(p => ctx.lineTo(p[0], p[1])); };
    ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
    [[26, '#3fa9ff', 0.28], [11, '#9fe4ff', 0.75], [4, '#ffffff', 1]].forEach(([w, c, al]) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.globalAlpha = al * a; path(); ctx.stroke(); });
    // فروع صغيرة
    ctx.lineWidth = 3; ctx.strokeStyle = '#cdefff'; ctx.globalAlpha = 0.8 * a;
    [3, 6, 8].forEach(i => { const p = pts[i]; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + (rnd() - 0.5) * 160, p[1] + rnd() * 110); ctx.lineTo(p[0] + (rnd() - 0.5) * 240, p[1] + 60 + rnd() * 140); ctx.stroke(); });
    ctx.restore();
  }

  function arena(ctx, dark) {
    const stage = D.stages.find(s => s.id === 'majlis') || D.stages[0];
    R.drawStage(ctx, stage, 192);
    ctx.fillStyle = `rgba(8,5,24,${dark})`; ctx.fillRect(-40, -40, W + 80, H + 80);
  }

  const idleFrame = t => (Math.floor(t * 2.4) % 2);

  /* قبل أول لمسة: الاثنين متقابلين ينتظرون */
  function waiting(ctx, t) {
    arena(ctx, 0.5);
    const br = 1 + 0.015 * Math.sin(t * 3.4);
    fighter(ctx, 'solar', idleFrame(t), 370, FLOOR, 1, { sq: br });
    fighter(ctx, 'ember', idleFrame(t + 0.3), 910, FLOOR, -1, { sq: 2 - br });
    const k = (t % 2.6) / 2.6;
    if (k < 0.07) bolt(ctx, k < 0.035 ? 0 : W, 0, k < 0.035 ? 300 : 980, 330, Math.floor(t * 20), 0.8);
    if (window.MajlisTitle.logo) window.MajlisTitle.logo(ctx, 1, 170);
  }

  function frame(ctx, t) {
    while (cue < CUES.length && t >= CUES[cue][0]) { A.play(CUES[cue][1]); cue++; }
    if (cue === 1 && t > 0.5) { A.voice(0, 'solar', 'atk'); }

    // اهتزاز الشاشة
    let shake = 0;
    for (const [at, amp] of [[0.62, 7], [0.92, 7], [1.24, 16], [2.05, 14], [2.64, 16], [3.12, 40]]) if (t >= at && t < at + 0.28) shake = Math.max(shake, amp * (1 - (t - at) / 0.28));
    ctx.save(); ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    arena(ctx, t < 1.6 ? 0.42 : lerp(0.42, 0.74, (t - 1.6) / 0.5));

    // خطوط السرعة وقت الهجوم الأخير
    if (t > 2.8 && t < 3.15) {
      ctx.strokeStyle = '#ffffff66';
      for (let i = 0; i < 34; i++) { const y = (i * 83) % H, x = ((i * 211 + t * 3000) % (W + 400)) - 200; ctx.lineWidth = 1 + i % 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90 + i % 5 * 40, y); ctx.stroke(); }
    }

    if (t < 0.55) {                       // يركضون لبعض
      const e = t / 0.55, a = R.gait('solar', 'run', t), b = R.gait('ember', 'run', t + 0.08);
      fighter(ctx, 'solar', +a.frame, lerp(-170, 525, e), FLOOR + a.dy, 1, { lean: a.lean, sq: a.sq });
      fighter(ctx, 'ember', +b.frame, lerp(W + 170, 765, e), FLOOR + b.dy, -1, { lean: b.lean, sq: b.sq });
    } else if (t < 1.55) {                // تبادل ضربات
      let a = 4, b = 15, ax = 525, bx = 765;
      if (t < 0.85) { a = t < 0.62 ? 5 : 6; b = 15; if (t > 0.62) bx += 18; }
      else if (t < 1.15) { a = 15; b = t < 0.92 ? 5 : 6; if (t > 0.92) ax -= 18; }
      else { a = t < 1.22 ? 8 : 9; b = t < 1.22 ? 8 : 9; if (t > 1.3) { const k = clamp((t - 1.3) / 0.25); ax -= 40 * k; bx += 40 * k; } }
      fighter(ctx, 'solar', a, ax, FLOOR, 1);
      fighter(ctx, 'ember', b, bx, FLOOR, -1);
      spark(ctx, 665, FLOOR - 215, (t - 0.62) / 0.22, 60);
      spark(ctx, 625, FLOOR - 215, (t - 0.92) / 0.22, 60);
      spark(ctx, 645, FLOOR - 190, (t - 1.24) / 0.3, 110);
    } else if (t < 2.0) {                 // ينطّون لورى
      const e = (t - 1.55) / 0.45, up = Math.sin(Math.PI * e) * 190, f = e < 0.5 ? 12 : 13;
      fighter(ctx, 'solar', f, lerp(485, 300, e), FLOOR - up, 1);
      fighter(ctx, 'ember', f, lerp(805, 980, e), FLOOR - up, -1);
    } else if (t < 2.82) {                // يشحنون الطاقة
      const a = t < 2.25 ? 16 : t < 2.5 ? 17 : 21, b = t < 2.3 ? 16 : t < 2.55 ? 17 : 20, k = (t - 2.0) / 0.82;
      glow(ctx, 300, FLOOR - 170, 90 + k * 110 + Math.sin(t * 40) * 8, '#35c8ff', 0.55);
      glow(ctx, 980, FLOOR - 170, 90 + k * 110 + Math.cos(t * 40) * 8, '#ff8a1f', 0.55);
      fighter(ctx, 'solar', a, 300 + Math.sin(t * 60) * 2, FLOOR, 1);
      fighter(ctx, 'ember', b, 980 - Math.sin(t * 60) * 2, FLOOR, -1);
    } else if (t < 3.12) {                // الهجمة الأخيرة
      const e = ease((t - 2.82) / 0.3);
      const ax = lerp(300, 515, e), bx = lerp(980, 775, e);
      fighter(ctx, 'solar', 18, lerp(300, ax - 60, 0.6), FLOOR, 1, { a: 0.3 });
      fighter(ctx, 'ember', 18, lerp(980, bx + 60, 0.6), FLOOR, -1, { a: 0.3 });
      fighter(ctx, 'solar', 18, ax, FLOOR, 1, { lean: 0.12 });
      fighter(ctx, 'ember', 18, bx, FLOOR, -1, { lean: 0.12 });
      glow(ctx, ax + 100, FLOOR - 185, 50 + e * 60, '#35c8ff');
      glow(ctx, bx - 100, FLOOR - 185, 50 + e * 60, '#ff8a1f');
    } else {                              // يطيرون من قوة الانفجار
      const e = clamp((t - 3.12) / 0.6);
      fighter(ctx, 'solar', 13, lerp(500, 150, ease(e)), FLOOR - Math.sin(Math.PI * e) * 170, 1, { lean: -0.35 });
      fighter(ctx, 'ember', 13, lerp(780, 1130, ease(e)), FLOOR - Math.sin(Math.PI * e) * 170, -1, { lean: -0.35 });
    }

    // البرق من الزوايا
    const flick = Math.floor(t * 22);
    for (const [at, x0, y0, x1, y1] of [[2.02, 0, 0, 300, FLOOR - 120], [2.34, W, 0, 980, FLOOR - 120], [2.62, 0, 0, 640, FLOOR - 200], [2.62, W, 0, 640, FLOOR - 200], [3.12, 0, H, 640, FLOOR - 200], [3.12, W, H, 640, FLOOR - 200]]) {
      const k = (t - at) / 0.34;
      if (k >= 0 && k < 1) { bolt(ctx, x0, y0, x1, y1, flick + at * 100 + x0, 1 - k * k); if (k < 0.2) { ctx.fillStyle = `rgba(190,235,255,${0.4 * (1 - k / 0.2)})`; ctx.fillRect(-40, -40, W + 80, H + 80); } glow(ctx, x1, y1, 80, '#9fe4ff', 1 - k); }
    }

    // الانفجار
    if (t >= 3.12) {
      const k = (t - 3.12) / 0.78, x = 640, y = FLOOR - 190;
      glow(ctx, x, y, 120 + ease(k) * 720, '#ffb01f', Math.max(0, 1 - k * 0.6));
      glow(ctx, x, y, 80 + ease(k) * 380, '#ff4d12', Math.max(0, 1 - k));
      ctx.strokeStyle = '#fff6da';
      for (let r = 0; r < 2; r++) { const q = clamp(k * 1.5 - r * 0.2); if (q > 0 && q < 1) { ctx.globalAlpha = 1 - q; ctx.lineWidth = 34 * (1 - q) + 2; ctx.beginPath(); ctx.ellipse(x, y, q * 900, q * (r ? 260 : 620), 0, 0, 7); ctx.stroke(); } }
      for (let i = 0; i < 46; i++) { const a = i * 2.4, sp = 300 + (i * 97) % 700, q = k * 1.1; ctx.globalAlpha = Math.max(0, 1 - q); ctx.fillStyle = ['#ffd25a', '#ff7a1f', '#fff', '#ff3b14'][i % 4]; const sz = 5 + i % 4 * 4; ctx.fillRect(x + Math.cos(a) * sp * q, y + Math.sin(a) * sp * q * 0.8 + 260 * q * q, sz, sz); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // بياض كامل قبل ما تطلع الواجهة
    if (t > 3.45) { ctx.globalAlpha = clamp((t - 3.45) / 0.4); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }

  window.MajlisIntro = {
    LEN,
    start() { cue = 0; },
    frame,
    waiting,
    /* ومضة بيضا تتلاشى فوق الواجهة بعد الانفجار */
    after(ctx, t) { if (t >= 0 && t < 0.4) { ctx.globalAlpha = 1 - t / 0.4; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } }
  };
})();
