/* الرسم: الساحة + المقاتلون (إطارات Pixel Art) + المؤثرات */
(function () {
  const D = window.MAJLIS_DATA, E = window.MajlisEngine, CFG = window.MAJLIS_CONFIG;
  const FW = 384, OX = 170, OY = 326;
  const atlas = {}, hurt = {}, portrait = {}, stageImg = {}, fxImg = {};
  /* صور صغيرة للقوائم (شاشة الاختيار والخلفية وشاشة المواجهة). رسمات القتال الكبيرة ما تنرسم بالقوائم أبداً:
     حجمها مفكوكة فوق 400 ميجا، والآيباد والتلفون يقعدون يفكونها ويرمونها كل لقطة فيصير الاختيار بطيء جداً. */
  const mini = {}, miniMap = {};
  const MW = 240, MH = 210;
  function miniFrame(id, frame) {
    let m = miniMap[id];
    if (!m) { const A = D.chars[id].anims; m = miniMap[id] = [...new Set([A.idle.frames[0], ...['jab', 'kick', 'combo', 'super'].flatMap(n => A[n].frames)].map(Number))]; }
    return Math.max(0, m.indexOf(+frame));
  }
  const HW = 512, HH = 384, HOX = 256, HOY = 350;
  const R = window.MajlisRender = { atlas, hurt, portrait, stageImg, scale: CFG.spriteScale || 1.2 };
  window.MAJLIS_SCALE = R.scale;
  const COL = {}; Object.keys(D.chars).forEach(id => COL[id] = D.chars[id].accent); R.COL = COL;

  // فحص سريع: هل الرسمة طلعت فاضية؟ (يصير لما ذاكرة الجهاز تمتلي)
  const probe = document.createElement('canvas'); probe.width = 24; probe.height = 18;
  const pg = probe.getContext('2d', { willReadFrequently: true });
  R.isBlank = function (src, sx, sy, sw, sh) {
    pg.clearRect(0, 0, 24, 18); pg.drawImage(src, sx, sy, sw, sh, 0, 0, 24, 18);
    const d = pg.getImageData(0, 0, 24, 18).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) return false;
    return true;
  };
  // صور مقاتلي المباراة مفكوكة وجاهزة، عشان ما يفكها المتصفح وسط الضرب
  const ready = {};
  R.prepare = function (list) {
    if (window.MajlisResults) window.MajlisResults.prepare(list);
    if (!window.createImageBitmap) return;
    Object.keys(ready).forEach(id => { if (!list.includes(id)) { const o = ready[id]; delete ready[id]; if (o.a) o.a.close(); if (o.h) o.h.close(); } });
    list.forEach(id => {
      if (atlas[id] && atlas[id].complete && !atlas[id].naturalWidth) atlas[id].src = `img/chars/${id}.webp?again=${Date.now()}`;
      if (hurt[id] && hurt[id].complete && !hurt[id].naturalWidth) hurt[id].src = `img/chars/${id}_hurt.webp?again=${Date.now()}`;
      if (ready[id]) return; const o = ready[id] = {};
      const keep = k => b => { if (ready[id] === o) o[k] = b; else b.close(); };
      createImageBitmap(atlas[id]).then(b => { if (R.isBlank(b, 0, 0, b.width / 4, 384)) b.close(); else keep('a')(b); }, () => {}); createImageBitmap(hurt[id]).then(keep('h'), () => {});
    });
  };
  // إذا صورة ما تحمّلت (نت ضعيف) نعيد المحاولة، وإلا يصير المقاتل ما يبين طول اللعب
  const loadImg = src => new Promise(res => { let n = 0; const i = new Image(); i.onload = () => res(i); i.onerror = () => { if (++n < 4) setTimeout(() => { i.src = src + (src.includes('?') ? '&' : '?') + 'r=' + n; }, 800 * n); else res(i); }; i.src = src; });
  R.load = async function (cb) {
    const jobs = []; const ids = Object.keys(D.chars), V = '?v=' + (window.MAJLIS_BUILD || '0');
    ids.forEach(id => { jobs.push(loadImg(`img/chars/${id}.webp${V}`).then(i => atlas[id] = i)); jobs.push(loadImg(`img/chars/${id}_hurt.webp${V}`).then(i => hurt[id] = i)); jobs.push(loadImg(`img/chars/${id}_portrait.webp`).then(i => portrait[id] = i)); jobs.push(loadImg(`img/chars/${id}_mini.webp${V}`).then(i => mini[id] = i)); });
    D.stages.forEach(s => jobs.push(loadImg(`img/stages/${s.id}_thumb.webp`)));
    D.stages.forEach(s => jobs.push(loadImg(`img/stages/${s.id}.webp`).then(i => stageImg[s.id] = i)));
    ['anchor', 'tanker', 'tanker_l', 'crescent', 'aftan_fx1', 'aftan_fx2', 'tokhm_fx1', 'tokhm_fx2', 'tokhm_jar', 'tokhm_wave', 'khu_fx1', 'khu_fx2', 'bushafi_portal', 'bushafi_pencil', 'bushafi_vportal', 'bushafi_beam', 'bushafi_vhit', 'feast_fire', 'feast_helix', 'feast_foods'].forEach(k => jobs.push(loadImg(`img/fx/${k}.webp${V}`).then(i => fxImg[k] = i)));
    if (window.MajlisBonus) jobs.push(...window.MajlisBonus.load());
    let n = 0; jobs.forEach(j => j.then(() => cb && cb(++n / jobs.length)));
    await Promise.all(jobs);
  };

  /* ---------- اختيار الإطار ---------- */
  const total = anim => anim.ms.reduce((a, b) => a + b, 0) / 1000;
  function indexAt(anim, t) { let ms = t * 1000; for (let i = 0; i < anim.frames.length; i++) { if (ms < anim.ms[i]) return i; ms -= anim.ms[i]; } return anim.frames.length - 1; }
  function frameAt(anim, t) { return anim.frames[indexAt(anim, t)]; }
  function loopAt(anim, t) { return frameAt(anim, t % total(anim)); }
  R.frameAt = frameAt; R.loopAt = loopAt; R.total = total;

  // إزاحة الجذر: أفقياً حيث لا تحرّك الفيزياء الجسم، وعمودياً لغير القفز (القفز من الفيزياء)
  const NO_X = { walk: 1, backwalk: 1, run: 1, backdash: 1, jump_start: 1, jump_air: 1, land: 1, air_punch: 1, air_kick: 1 };
  const NO_Y = { jump_start: 1, jump_air: 1, land: 1, air_punch: 1, air_kick: 1 };
  function pose(f, name, i) {
    const A = D.chars[f.id].anims[name], r = A.root[i] || [0, 0], o = { frame: A.frames[i], dx: 0, dy: 0, sq: 1 };
    if (!NO_X[name]) o.dx = r[0];
    if (!NO_Y[name]) { if (r[1] > 6) o.sq = 1 - r[1] / 260; else o.dy = r[1]; }
    return o;
  }
  const at = (f, name, t) => pose(f, name, indexAt(D.chars[f.id].anims[name], t));
  const loop = (f, name, t) => at(f, name, t % total(D.chars[f.id].anims[name]));
  const hold = (f, name, t) => pose(f, name, Math.min(3, indexAt(D.chars[f.id].anims[name], t)));   // يدخل الوضعية ويثبت
  const H = k => ({ hurt: k, dx: 0, dy: 0, sq: 1 });   // 0=H1 1=H2 2=K1 3=K2 4=K3
  // الوقفة: رسمة واحدة تتنفس بنعومة (التبديل بين رسمتين كان يبين اهتزاز)
  const breath = t => 1 + 0.014 * Math.sin(t * 3.4);
  const stand = (f, t) => ({ frame: D.chars[f.id].anims.idle.frames[0], dx: 0, dy: 0, sq: breath(t + f.slot * 0.9) });
  const guardPose = f => hold(f, f.low ? 'low_guard' : 'guard', f.guardT);

  // المقاتل اللي عنده رسومات تألم وسقوط ونهوض بالأطلس (مثل خالدن) نعرضها بدل رسمات التألم الخمس
  function fullPose(f) {
    const A = D.chars[f.id].anims; if (!A.knockdown) return null;
    const nth = (name, i) => ({ frame: A[name].frames[i], dx: 0, dy: 0, sq: 1, lying: name !== 'hit_reaction' && i >= 4 && name !== 'prone_dodge' });
    switch (f.state) {
      case 'hit': { const k = f.t / Math.max(0.2, f.t + Math.max(0, f.stun)); return nth('hit_reaction', Math.min(7, Math.floor(k * 8))); }
      case 'fall': return nth('knockdown', f.t < 0.012 ? 0 : f.t < 0.055 ? 1 : f.t < 0.16 ? 2 : f.vy < 0 ? 3 : 4);
      case 'down': case 'ko': return nth('knockdown', f.t < 0.135 ? 5 : f.t < 0.26 ? 6 : 7);
      case 'getup': { const i = Math.min(6, Math.floor(f.t / 0.42 * 7)); return nth('getup', i); }
      case 'crouch': return f.ducking && !f.low ? { frame: A.prone_dodge.frames[f.animT < 0.06 ? 2 : 3], dx: 0, dy: 0, sq: 1, lying: true } : null;
    }
    return null;
  }
  /* المشي والركض: الرسمات نفسها بالترتيب وبإيقاع ثابت. بدون ارتداد ولا ضغط ولا ميلان (كانت تبين قفز) */
  function gait(id, name, t) {
    const poses = [...new Set(D.chars[id].anims[name].frames)], per = name === 'run' ? 0.09 : name === 'backwalk' ? 0.16 : 0.14;
    return { frame: poses[Math.floor(t / per) % poses.length], dx: 0, dy: 0, sq: 1 };
  }
  R.gait = gait;
  function poseOf(f) {
    const full = fullPose(f); if (full) return full;
    switch (f.state) {
      case 'idle': return f.guard ? guardPose(f) : stand(f, f.animT);
      case 'walk': return f.guard ? guardPose(f) : gait(f.id, f.walkDir >= 0 ? 'walk' : 'backwalk', f.animT);
      case 'run': return gait(f.id, 'run', f.animT);
      case 'backdash': return at(f, 'backdash', f.t);
      case 'crouch': return f.low ? guardPose(f) : hold(f, 'crouch', f.animT);
      case 'attack': { const a = f.action; return at(f, a.r.anim, a.t * (a.r.speed || 1)); }
      case 'jump': {
        if (f.airAtk) return at(f, f.airAtk.r.anim, f.airAtk.t * f.airAtk.r.speed);
        if (f.t < 0.12) return pose(f, 'jump_start', Math.min(7, 2 + Math.floor(f.t / 0.03)));
        return pose(f, 'jump_air', Math.max(0, Math.min(7, Math.floor((f.vy + 1040) / 260))));
      }
      case 'land': return pose(f, 'land', Math.min(6, 2 + Math.floor(f.t / 0.026)));
      case 'blockstun': return at(f, 'guard_impact', f.guardT > 0.4 ? f.t * 2 : f.t);
      case 'hit': return H(f.t >= 0.155 && f.hard && f.t < 0.262 ? 1 : 0);
      case 'fall': return H(f.t < 0.012 ? 0 : f.t < 0.055 ? 1 : 2);
      case 'down': case 'ko': return H(f.t < 0.135 ? 3 : 4);
      case 'getup': return f.t < 0.15 ? H(3) : pose(f, 'land', f.t < 0.30 ? 2 : 6);
      case 'win': { const o = stand(f, f.animT); o.dy -= Math.abs(Math.sin(f.animT * 6)) * 22; return o; }
    }
    return stand(f, f.animT);
  }
  R.poseOf = poseOf;

  function drawCell(ctx, id, frame, x, y, s, face, glow, sq) {
    const im = ready[id] && ready[id].a || atlas[id], iw = im && (im.naturalWidth || im.width); if (!iw) return;
    const cw = iw / 4, ox = cw === FW ? OX : 168;   // المقاتلون الجدد خاناتهم 512 عرض
    if (id === 'tokhm' && face < 0 && frame >= 27 && frame <= 29) frame = +frame + 5;   // لزقة «مهياوه» تنقرا صح وهو لاف يسار
    if (Math.floor(frame / 4) * FW + FW > (im.naturalHeight || im.height)) frame = 0;
    const sx = (frame % 4) * cw, sy = Math.floor(frame / 4) * FW;
    ctx.save(); ctx.translate(x, y); ctx.scale(face, sq || 1);
    ctx.drawImage(im, sx, sy, cw, FW, -ox * s, -OY * s, cw * s, FW * s);
    if (glow > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.8, glow * 5); ctx.drawImage(im, sx, sy, cw, FW, -ox * s, -OY * s, cw * s, FW * s); }
    ctx.restore();
  }
  R.drawCell = drawCell;
  // العيون الحمرا للمسحور: توهج صغير فوق كل عين
  let glowImg = null;
  function eyeGlow() {
    if (glowImg) return glowImg;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 1, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.16, '#ff5040'); gr.addColorStop(0.34, '#ff0000ee'); gr.addColorStop(1, '#ff000000');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return glowImg = c;
  }
  R.drawEyes = function (ctx, id, frame, x, y, s, face, sq) {
    const e = window.MAJLIS_EYES && window.MAJLIS_EYES[id], p = e && e[frame]; if (!p) return;
    const im = atlas[id], cw = (im && im.naturalWidth || 2048) / 4, ox = cw === FW ? OX : 168, g = eyeGlow();
    const r = (7.5 + Math.sin(performance.now() / 130) * 1.2) * s;
    for (let i = 0; i < 4; i += 2) ctx.drawImage(g, x + (p[i] - ox) * s * face - r, y + (p[i + 1] - OY) * s * (sq || 1) - r, r * 2, r * 2);
  };
  function drawHurt(ctx, id, k, x, y, s, face, glow) {
    const im = ready[id] && ready[id].h || hurt[id]; if (!im || !(im.naturalWidth || im.width)) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
    ctx.drawImage(im, k * HW, 0, HW, HH, -HOX * s, -HOY * s, HW * s, HH * s);
    if (glow > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.8, glow * 5); ctx.drawImage(im, k * HW, 0, HW, HH, -HOX * s, -HOY * s, HW * s, HH * s); }
    ctx.restore();
  }

  /* وهج قوة الدلة: المستوى 1 وهج ذهبي خفيف، المستوى 2 ذروة قوته (أحمر وبنفسجي وشرار) */
  const auraImgs = {};
  function auraImg(color) {
    if (auraImgs[color]) return auraImgs[color];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, `rgba(${color},.95)`); gr.addColorStop(0.45, `rgba(${color},.5)`); gr.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return auraImgs[color] = c;
  }
  R.drawAura = function (ctx, level, x, y, s, front) {
    const t = performance.now() / 1000, beat = Math.sin(t * (level > 1 ? 11 : 4));
    ctx.save();   // رسم عادي مو جمع ألوان، عشان يبين حتى على خلفية المجلس الفاتحة
    if (!front) {
      if (level > 1) {
        const w = (370 + beat * 30) * s, h = (440 + beat * 40) * s;
        ctx.globalAlpha = 1; ctx.drawImage(auraImg('255,0,50'), x - w / 2, y - h * 0.82, w, h); ctx.drawImage(auraImg('150,0,60'), x - w / 2, y - h * 0.82, w, h);
        ctx.globalAlpha = 0.8; ctx.drawImage(auraImg('70,0,130'), x - w * 0.36, y - h, w * 0.72, h);
        ctx.globalAlpha = 0.9; ctx.drawImage(auraImg('255,40,20'), x - 150 * s, y - 26 * s, 300 * s, 52 * s);
      } else {
        const w = (270 + beat * 14) * s, h = (350 + beat * 18) * s;
        ctx.globalAlpha = 0.68 + beat * 0.08; ctx.drawImage(auraImg('255,165,0'), x - w / 2, y - h * 0.84, w, h);
      }
    } else {
      // شرر صاعد
      const n = level > 1 ? 16 : 6;
      for (let i = 0; i < n; i++) {
        const k = (t * (0.6 + (i % 4) * 0.17) + i * 0.173) % 1, px = x + Math.sin(i * 2.7 + t * 2) * (40 + i % 5 * 18) * s, py = y - k * (level > 1 ? 310 : 230) * s;
        ctx.globalAlpha = (1 - k) * 0.9; ctx.fillStyle = level > 1 ? (i % 2 ? '#ff2a1a' : '#8a1fd0') : (i % 2 ? '#ff9d00' : '#ffd23a');
        ctx.fillRect(px, py, (3 + i % 3) * s, (5 + i % 3 * 2) * s);
      }
      if (level > 1) {   // صواعق حول جسمه
        let q = Math.floor(t * 16) * 7 + 1; const rnd = () => (q = (q * 9301 + 49297) % 233280) / 233280;
        for (let b = 0; b < 5; b++) {
          const side = b % 2 ? 1 : -1; let px = x + side * (30 + rnd() * 70) * s, py = y - (60 + rnd() * 220) * s;
          ctx.beginPath(); ctx.moveTo(px, py);
          for (let i = 0; i < 5; i++) { px += (rnd() - 0.5 + side * 0.15) * 46 * s; py += (rnd() - 0.4) * 44 * s; ctx.lineTo(px, py); }
          ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ff2a55'; ctx.lineWidth = 10 * s; ctx.stroke();
          ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * s; ctx.stroke();
        }
      }
    }
    ctx.restore();
  };

  let roundOver = false, keepIn = 0;
  function drawFighter(ctx, f, cam, floorY) {
    const s = R.scale * (D.chars[f.id].size || 1), p = poseOf(f);
    const x = f.x - cam, gy = floorY - (f.base || 0);
    const lying = p.hurt >= 2 || p.lying;
    // ظل
    const h = Math.min(f.y, 320), sw = (lying ? 110 : 70) * s * (1 - h / 700);
    ctx.save(); ctx.globalAlpha = 0.34 * (1 - h / 500); ctx.fillStyle = '#05070f'; ctx.beginPath(); ctx.ellipse(x, gy + 4, sw, 12 * s * (1 - h / 900), 0, 0, 7); ctx.fill(); ctx.restore();
    if (f.red) { ctx.save(); ctx.globalAlpha = 0.3 + 0.12 * Math.sin(performance.now() / 180); ctx.fillStyle = '#ff1a1a'; ctx.beginPath(); ctx.ellipse(x, gy + 4, sw * 1.35, 18 * s, 0, 0, 7); ctx.fill(); ctx.restore(); }
    const jx = (f.state === 'hit' || f.state === 'blockstun') && f.t < 0.12 ? (Math.random() - 0.5) * 5 : 0;
    // انتهت الجولة: الفايز يسوي حركة نصره، والخاسر يحاول يوقف ويقعد
    const res = roundOver && (f.state === 'win' ? 'win' : f.state === 'ko' || f.lost ? 'lose' : null), wait = res === 'lose' ? 0.3 : 0;
    if (res && (f.resT || 0) > wait && window.MajlisResults && window.MajlisResults.draw(ctx, f.id, res, f.resT - wait, x, gy - f.y, s, { flip: f.face < 0, keepIn: keepIn, exit: true })) return;
    if (f.aura) R.drawAura(ctx, f.aura, x, gy - f.y, s, false);
    if (p.hurt !== undefined) drawHurt(ctx, f.id, p.hurt, x + jx, gy - f.y + (p.hurt >= 3 ? 6 : 0), s, f.face, f.flash);
    else {
      const sq = f.ducking && f.state === 'crouch' && !p.lying ? 0.6 : p.sq, px = x + p.dx * s * f.face + jx, py = gy - f.y + p.dy * s;   // ينزل راسه عن اللهيب
      ctx.save();
      drawCell(ctx, f.id, p.frame, px, py, s, f.face, f.flash, sq);
      if (f.red) R.drawEyes(ctx, f.id, +p.frame, px, py, s, f.face, sq);
      ctx.restore();
    }
    if (f.aura) R.drawAura(ctx, f.aura, x, gy - f.y, s, true);
  }

  /* ---------- الساحة ---------- */
  function drawStage(ctx, stage, cam) {
    const im = stageImg[stage.id]; ctx.fillStyle = '#10182c'; ctx.fillRect(0, 0, 1280, 720);
    if (im && im.naturalWidth) ctx.drawImage(im, Math.round(E.clamp(cam, 0, 384)), 0, 1280, 720, 0, 0, 1280, 720);
  }
  R.drawStage = drawStage;

  /* رسمات المرساة والناقلة والهلال: شريط فيه 4 لقطات */
  function strip(ctx, key, i, x, y, scale, face, bottom, rot) {
    const im = fxImg[key]; if (!im || !im.naturalWidth) return;
    const w = im.naturalWidth / 4, h = im.naturalHeight;
    ctx.save(); ctx.translate(x, y); ctx.scale(face, 1); if (rot) ctx.rotate(rot);
    ctx.drawImage(im, i * w, 0, w, h, -w * scale / 2, bottom ? -h * scale : -h * scale / 2, w * scale, h * scale);
    ctx.restore();
  }
  // شريط بعدد لقطات مختلف
  const FRAMES = { aftan_fx1: 4, aftan_fx2: 4, tokhm_fx1: 4, tokhm_fx2: 4, tokhm_jar: 1, tokhm_wave: 4, khu_fx1: 4, khu_fx2: 4, bushafi_portal: 4, bushafi_pencil: 2, bushafi_vportal: 3, bushafi_beam: 3, bushafi_vhit: 2 };
  function sprite(ctx, key, i, x, y, scale, face, bottom, sy) {
    const im = fxImg[key]; if (!im || !im.naturalWidth) return;
    const n = FRAMES[key], w = im.naturalWidth / n, h = im.naturalHeight; i = Math.max(0, Math.min(n - 1, i | 0));
    ctx.save(); ctx.translate(x, y); ctx.scale(face, sy || 1);
    ctx.drawImage(im, i * w, 0, w, h, -w * scale / 2, bottom ? -h * scale : -h * scale / 2, w * scale, h * scale);
    ctx.restore();
  }
  R.sprite = sprite; R.fxImg = fxImg;
  // البوابات اللي تطلع من الآيباد وقت الكومبو والسوبر، وتنبيه الزلزال
  function drawAura(ctx, m, f, cam, floorY) {
    const a = f.state === 'attack' && f.action; if (!a) return;
    const s = R.scale;
    if (f.id === 'bushafi' && (a.name === 'combo' || a.name === 'super')) {
      const sup = a.name === 'super', from = sup ? 0.2 : 0.15, to = sup ? 1.25 : 0.66; if (a.t < from || a.t > to) return;
      const mz = E.MUZZLE.bushafi, i = Math.floor((a.t - from) / (sup ? 0.14 : 0.07));
      sprite(ctx, sup ? 'bushafi_vportal' : 'bushafi_portal', sup ? Math.min(i, 2) : Math.min(i, 3), f.x - cam + a.face * (mz[0] + 8) * s, floorY - f.y + mz[1] * s, sup ? 1.15 : 0.95, a.face);
    } else if (a.r.quake && a.name === 'super' && a.t < a.r.hit[0]) {
      ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * Math.sin(a.t * 24); ctx.fillStyle = '#ffd25a'; ctx.strokeStyle = '#3a1200'; ctx.lineWidth = 8;
      ctx.font = '900 54px Cairo, system-ui'; ctx.textAlign = 'center'; ctx.strokeText('⚠ اقفز!', 640, floorY - 330); ctx.fillText('⚠ اقفز!', 640, floorY - 330); ctx.restore();
    }
  }
  /* ---------- المؤثرات ---------- */
  function zig(ctx, x0, y0, x1, y1, n, amp, seed) {
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < n; i++) { const t = i / n; ctx.lineTo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(seed * 31 + i * 12.9898) * amp * (i % 2 ? 1 : -1)); }
    ctx.lineTo(x1, y1);
  }
  // توهج خفيف: خط عريض شفاف وفوقه الخط نفسه (ما نستخدم shadowBlur لأنه ثقيل جداً على الجوال)
  function glowStroke(ctx, col, w) {
    const a = ctx.globalAlpha; ctx.strokeStyle = col;
    ctx.globalAlpha = a * 0.3; ctx.lineWidth = w * 2.6; ctx.stroke();
    ctx.globalAlpha = a; ctx.lineWidth = w; ctx.stroke();
  }
  function drawFx(ctx, f, cam, floorY) {
    const p = f.t / f.life, a = 1 - p, x = f.x - cam, tx = f.tx - cam;
    const cy = floorY - f.y; // f.y = ارتفاع اليد فوق الأرض
    if (f.kind === 'anchorland') { ctx.save(); ctx.globalAlpha = Math.min(1, a * 2.5); strip(ctx, 'anchor', 3, x, floorY + 14, 0.85, f.face, true); ctx.restore(); return; }
    if (f.kind === 'slash') {   // لمعة نصل السيف
      ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.7); ctx.translate(x + f.face * 40, cy); ctx.scale(f.face, 1); ctx.lineCap = 'round';
      [['#3fa9ff', 20], ['#d8f4ff', 9], ['#fff', 4]].forEach(([c, w]) => { ctx.strokeStyle = c; ctx.lineWidth = w * a + 1; ctx.beginPath(); ctx.arc(-10, 0, 86 + p * 26, -1.15 + p * 0.7, 0.75 + p * 0.55); ctx.stroke(); });
      ctx.restore(); return;
    }
    if (f.kind === 'wheel' || f.kind === 'bike') {   // غبار الإطار
      if (!f.hit) return;
      ctx.save(); ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#e9d9b4';
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(f.hx - cam - f.face * 30 + Math.cos(i * 2.3) * (14 + p * 60), floorY - 14 - Math.abs(Math.sin(i * 1.7)) * p * 46, 15 * a + 4, 0, 7); ctx.fill(); }
      ctx.restore(); return;
    }
    if (f.kind === 'shatter') {   // الغرشة تنكسر: طشار شربت وزجاج
      ctx.save(); ctx.globalAlpha = Math.min(1, a * 2.2); sprite(ctx, 'tokhm_wave', p < 0.6 ? 0 : 3, x, floorY + 8, 0.36 + p * 0.18, f.face, true); ctx.restore(); return;
    }
    if (f.kind === 'burst-sherbet') { ctx.save(); ctx.globalAlpha = Math.min(1, a * 2); sprite(ctx, 'tokhm_wave', p < 0.55 ? 2 : 3, x, cy, 0.42 + p * 0.18, f.face); ctx.restore(); return; }
    if (f.kind === 'erupt') {   // انفجار صغير من السلسلة: شق بالأرض وبعدين يطلع
      ctx.save(); ctx.globalAlpha = Math.min(1, a * 2.4);
      sprite(ctx, 'khu_fx1', 1, x, floorY + 6, 0.5, f.face);
      sprite(ctx, 'khu_fx1', p < 0.2 ? 0 : p < 0.65 ? 2 : 3, x, floorY + 16, 0.62 + Math.sin(Math.min(1, p * 2) * 1.57) * 0.22, f.face, true);
      ctx.restore(); return;
    }
    if (f.kind === 'blast') {   // الانفجار الكبير تحت الخصم
      ctx.save(); ctx.globalAlpha = Math.min(1, a * 2.2);
      sprite(ctx, 'khu_fx2', p < 0.25 ? 1 : p < 0.7 ? 2 : 3, x, floorY - 6, 0.8 + p * 0.55, 1);
      const i = p < 0.6 ? 2 : 3, big = 1.15 + Math.sin(Math.min(1, p * 2.2) * 1.57) * 0.55;
      sprite(ctx, 'khu_fx1', i, x - 92, floorY + 24, big * 0.62, -1, true); sprite(ctx, 'khu_fx1', i, x + 92, floorY + 24, big * 0.62, 1, true);
      sprite(ctx, 'khu_fx1', i, x, floorY + 24, big, f.face, true);
      if (p < 0.3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 * (1 - p / 0.3); const g = ctx.createRadialGradient(x, floorY - 70, 6, x, floorY - 70, 230); g.addColorStop(0, '#fff7d0'); g.addColorStop(0.4, '#ffa02e'); g.addColorStop(1, '#ff5a0000'); ctx.fillStyle = g; ctx.fillRect(x - 230, floorY - 300, 460, 340); }
      ctx.restore(); return;
    }
    if (f.kind === 'ground') { sprite(ctx, 'khu_fx1', [0, 2, 2, 3][Math.min(3, Math.floor(p * 4))], x + f.face * 70, floorY + 22, 0.9, f.face, true); sprite(ctx, 'khu_fx1', 1, x + f.face * 180, floorY + 4, 0.8 + p * 0.3, f.face); return; }
    if (f.kind === 'quake') {
      const i = Math.min(3, Math.floor(p * 4.4));
      ctx.save(); ctx.globalAlpha = Math.min(1, a * 2.2); sprite(ctx, 'khu_fx2', i, x, floorY - 14, 1.2 + p * 2.6, 1); ctx.restore();
      [-420, -210, 210, 420].forEach((dx, n) => sprite(ctx, 'khu_fx1', [0, 2, 2, 3][Math.min(3, Math.floor(p * 4 + (Math.abs(dx) > 300 ? -0.6 : 0)))], x + dx, floorY + 20, 0.8, n % 2 ? 1 : -1, true));
      return;
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const k = f.kind;
    if (k === 'beam' || k === 'bigbeam' || k === 'pinkbeam') {
      const big = k !== 'beam', hgt = (big ? 78 : 40) * (0.6 + 0.4 * a), x0 = Math.min(x, tx), len = Math.abs(tx - x);
      const c1 = k === 'pinkbeam' ? '#ff4fae' : big ? '#2aa8ff' : '#58d8ff', c2 = k === 'pinkbeam' ? '#ffd3ec' : '#c8f6ff';
      const g = ctx.createLinearGradient(0, cy - hgt, 0, cy + hgt); g.addColorStop(0, '#0000'); g.addColorStop(0.3, c1); g.addColorStop(0.5, '#fff'); g.addColorStop(0.7, c1); g.addColorStop(1, '#0000');
      ctx.globalAlpha = Math.min(1, a * 1.6); ctx.fillStyle = g; ctx.fillRect(x0, cy - hgt, len, hgt * 2);
      ctx.beginPath(); ctx.arc(x, cy, hgt * 0.9, 0, 7); ctx.fillStyle = c2; ctx.fill();
      if (f.hit) { ctx.beginPath(); ctx.arc(f.hx - cam, cy, hgt * 1.1 * (1 + p), 0, 7); ctx.fillStyle = c2; ctx.globalAlpha = a * 0.7; ctx.fill(); }
    } else if (k === 'vlaser') {
      const x0 = Math.min(x, tx), len = Math.abs(tx - x), hgt = 44 * (0.6 + 0.4 * a), dir = f.face;
      const g = ctx.createLinearGradient(0, cy - hgt, 0, cy + hgt); g.addColorStop(0, '#0000'); g.addColorStop(0.3, '#8a3cff'); g.addColorStop(0.5, '#fff'); g.addColorStop(0.7, '#8a3cff'); g.addColorStop(1, '#0000');
      ctx.globalAlpha = Math.min(1, a * 1.6); ctx.fillStyle = g; ctx.fillRect(x0, cy - hgt, len, hgt * 2);
      ctx.globalCompositeOperation = 'source-over';
      for (let d = 90, n = 0; d < len; d += 190, n++) sprite(ctx, 'bushafi_beam', (Math.floor(f.t * 16) + n) % 3, x + dir * d, cy, 1.05, dir);
      sprite(ctx, 'bushafi_vhit', p < 0.6 ? 0 : 1, x, cy, 0.9, dir); if (f.hit) sprite(ctx, 'bushafi_vhit', p < 0.6 ? 0 : 1, f.hx - cam, cy, 1.3, dir);
    } else if (k === 'dash') {
      ctx.globalAlpha = a;
      for (let i = 0; i < 5; i++) { const yy = cy - 60 + i * 30; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - f.face * (90 + i * 26), yy); glowStroke(ctx, i % 2 ? '#ffd25a' : '#ff6a1f', 7 - i); }
    } else if (k === 'aiburst') {
      const lockT = 0.55, grow = Math.min(1, f.t / lockT), burst = Math.max(0, (f.t - lockT) / (f.life - lockT));
      const px = tx + (f.t < lockT ? Math.sin(f.t * 90) * 7 : 0), py = floorY - 150 - (1 - grow) * 200;
      ctx.globalAlpha = 1 - burst; const sz = 40 + grow * 70 + burst * 180;
      const gr = ctx.createRadialGradient(px, py, 4, px, py, sz); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#b4ff39'); gr.addColorStop(0.7, '#9b3cffaa'); gr.addColorStop(1, '#9b3cff00');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, sz, 0, 7); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3b0a72'; ctx.lineWidth = 8; ctx.font = `900 ${Math.round(40 + grow * 50)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText('AI', px, py); ctx.fillText('AI', px, py);
    } else if (k === 'flash' || k === 'storm') {
      const big = k === 'storm', n = big ? 5 : 3; ctx.globalAlpha = Math.min(1, a * 1.8);
      for (let i = 0; i < n; i++) { zig(ctx, x, cy + (i - n / 2) * 14, tx, cy + (i - n / 2) * 20, 9, big ? 34 : 20, f.t * 40 + i); glowStroke(ctx, i % 2 ? '#fff' : '#58e6ff', big ? 7 : 4); }
      const gr = ctx.createRadialGradient(x, cy, 4, x, cy, big ? 150 : 90); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#58e6ff00'); ctx.fillStyle = gr; ctx.globalAlpha = a; ctx.fillRect(x - 160, cy - 160, 320, 320);
      if (big) { ctx.globalAlpha = a * 0.25; ctx.fillStyle = '#8ff'; ctx.fillRect(0, 0, 1280, 720); }
    } else if (k === 'filament') {
      // خيوط كاملة من اليد لآخر الساحة
      const len = Math.abs(tx - x), dir = Math.sign(tx - x) || 1, reach = len * Math.min(1, f.t / 0.11);
      ctx.globalAlpha = Math.min(1, a * 2.2);
      for (let i = 0; i < 7; i++) {
        ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, cy);
        for (let d = 24; d <= reach; d += 24) ctx.lineTo(x + dir * d, cy + (i - 3) * 10 * Math.min(1, d / 190) + Math.sin(d * 0.022 - f.t * 34 + i * 1.9) * 9 * Math.min(1, d / 120));
        glowStroke(ctx, i % 2 ? '#fff4c8' : '#ffb35a', i === 3 ? 5 : 2.6);
      }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, cy, 16 + 8 * a, 0, 7); ctx.fill();
    } else if (k === 'wind') {
      ctx.globalAlpha = Math.min(1, a * 1.8); const dir = f.face;
      for (let i = 0; i < 3; i++) { const px = x + (tx - x) * Math.min(1, p * 2 + 0.2) - dir * i * 30; ctx.beginPath(); ctx.arc(px - dir * 40, cy, 70 + i * 18 + p * 30, dir > 0 ? -1.1 : Math.PI - 1.1 + 2.2 - 2.2, dir > 0 ? 1.1 : Math.PI + 1.1); glowStroke(ctx, i ? '#9fffd8' : '#4dff9a', 9 - i * 2); }
    } else if (k.startsWith('burst-')) {
      const c = { wave: '#58e0ff', orange: '#ffa04a', green: '#7dff6a', glasses: '#ffb02e', ingot: '#ffe27a', slab: '#ffb02e', bolt: '#b4ff39', petals: '#ff7ec3', anchor: '#dfe8ff', tanker: '#7fd6ff', crescent: '#ff5a7a', pencil: '#6fd8ff', slashwave: '#ff4655', hurricane: '#ff4655', mahyawa: '#aab4c4' }[k.slice(6)] || '#fff'; ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = 8 * a + 2; ctx.beginPath(); ctx.arc(f.x - cam, cy, 20 + p * 70, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x - cam, cy, 20 * a, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  /* لهيب خالد: من الفم لآخر الساحة. رسمة الحزمة مقسومة ثلاث: بداية ووسط يتكرر ورأس */
  const FLAME_LINE = 205;
  // وسط اللهيب بحواف ناعمة عشان التكرار ما يبين (ينبني مرة وحدة)
  const tiles = {};
  function midTile(key, im, a, m) {
    if (tiles[key]) return tiles[key];
    const c = document.createElement('canvas'); c.width = m; c.height = im.naturalHeight; const g = c.getContext('2d');
    g.drawImage(im, a, 0, m, c.height, 0, 0, m, c.height); g.globalCompositeOperation = 'destination-in';
    const gr = g.createLinearGradient(0, 0, m, 0); gr.addColorStop(0, '#0000'); gr.addColorStop(0.4, '#000'); gr.addColorStop(0.6, '#000'); gr.addColorStop(1, '#0000');
    g.fillStyle = gr; g.fillRect(0, 0, m, c.height); return tiles[key] = c;
  }
  function drawStream(ctx, q, cam, floorY) {
    const x0 = q.x - cam, dir = q.face, big = q.kind === 'feastfire', len = q.front;
    const im = fxImg[big ? 'feast_helix' : 'feast_fire']; if (len < 4 || !im || !im.naturalWidth) return;
    const fade = Math.min(1, (q.life - q.t) / 0.14), y0 = floorY - q.y, y1 = floorY - FLAME_LINE;
    const mid = d => y0 + (y1 - y0) * Math.min(1, d / 170);
    const iw = im.naturalWidth, ih = im.naturalHeight, h = q.half * (big ? 4.1 : 2.7) * (0.55 + 0.45 * fade), k = (big ? 1.05 : 1.1);
    const a = Math.round(iw * (big ? 0.24 : 0.3)), c = Math.round(iw * (big ? 0.34 : 0.3)), m = iw - a - c;   // مقاطع الرسمة
    const head = Math.min(c * k, len * 0.6), tail = Math.min(a * k, len - head);
    ctx.save(); ctx.translate(x0, 0); ctx.scale(dir, 1); ctx.globalAlpha = 0.3 + 0.7 * fade;
    // البداية مايلة من الفم لخط اللهيب
    ctx.save(); ctx.translate(0, y0); ctx.transform(1, (mid(tail) - y0) / Math.max(1, tail), 0, 1, 0, 0); ctx.drawImage(im, 0, 0, a, ih, 0, -h / 2, tail + 1, h); ctx.restore();
    // الوسط يتكرر متداخل ويمشي للأمام
    const end = len - head * 0.7, step = m * k * 0.5, tile = midTile(big ? 'b' : 's', im, a, m);
    if (end > tail * 0.6) for (let d = tail * 0.6 - step + (q.t * 700) % step; d < end - step; d += step) { const dy = mid(Math.max(tail, d + step)), w = 1 + 0.06 * Math.sin(d * 0.05 - q.t * 30); ctx.drawImage(tile, d, dy - h * w / 2, step * 2, h * w); }
    ctx.drawImage(im, iw - c, 0, c, ih, len - head - 1, mid(len - head / 2) - h / 2, head + 1, h);
    // السوبر: الأكل يدور لولب حوالين النار
    const fd = fxImg.feast_foods;
    if (big && fd && fd.naturalWidth) for (let i = 0; i < 8; i++) {
      const t = q.t - i * 0.025; if (t < 0) continue;
      const d = (t * 900 + i * 140) % 1120 + 60; if (d > len) continue;
      const sz = (i === 7 ? 62 : 48), y = mid(d) + Math.sin(i * 0.785 + d / 1800 * 1.35 * 6.283 + q.t * 9) * 68;
      ctx.save(); ctx.translate(d, y); ctx.rotate(Math.sin(q.t * 8 + i) * 0.45); ctx.drawImage(fd, i * 100, 0, 100, 100, -sz / 2, -sz / 2, sz, sz); ctx.restore();
    }
    ctx.restore();
  }
  function orb(ctx, x, y, face, c, rad) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const tr = ctx.createLinearGradient(x - face * 250, 0, x, 0); tr.addColorStop(0, '#0000'); tr.addColorStop(1, c[1] + 'cc'); ctx.fillStyle = tr; ctx.beginPath(); ctx.moveTo(x - face * 250, y); ctx.lineTo(x, y - rad * 0.55); ctx.lineTo(x, y + rad * 0.55); ctx.closePath(); ctx.fill();
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad); g.addColorStop(0, c[0]); g.addColorStop(0.4, c[1]); g.addColorStop(1, c[2] + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    ctx.restore();
  }
  // كرة طاقة عزوز (مثل الهدوكن): كرة زرقا واضحة بقلب أبيض وحلقات تلف وذيل
  function wave(ctx, x, y, q) {
    const pulse = 1 + 0.08 * Math.sin(q.t * 40), r = 50 * pulse;
    ctx.save(); ctx.translate(x, y); ctx.scale(q.face, 1); ctx.lineCap = 'round';
    const tail = ctx.createLinearGradient(-230, 0, 0, 0); tail.addColorStop(0, '#1565ff00'); tail.addColorStop(1, '#1565ffd0');
    ctx.fillStyle = tail; ctx.beginPath(); ctx.moveTo(-230, 0); ctx.quadraticCurveTo(-90, -r * 0.5, 0, -r * 0.85); ctx.lineTo(0, r * 0.85); ctx.quadraticCurveTo(-90, r * 0.5, -230, 0); ctx.fill();
    for (let i = 0; i < 4; i++) { const yy = (i - 1.5) * 24, len = 55 + 40 * Math.abs(Math.sin(q.t * 23 + i * 1.7)); ctx.strokeStyle = i % 2 ? '#22b8ff' : '#0d5be0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-r * 0.8, yy); ctx.lineTo(-r * 0.8 - len, yy * 1.2); ctx.stroke(); }
    const g = ctx.createRadialGradient(8, 0, 4, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.32, '#d8fbff'); g.addColorStop(0.62, '#2fc4ff'); g.addColorStop(0.88, '#1560f0'); g.addColorStop(1, '#0a3aa800');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    for (let i = 0; i < 3; i++) { const an = q.t * 16 + i * 2.1; ctx.strokeStyle = '#0b4fd0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 0.4, an, 0.3, 2.4); ctx.stroke(); ctx.strokeStyle = '#e8feff'; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.restore();
  }
  function drawProj(ctx, q, cam, floorY) {
    const x = q.x - cam, y = floorY - q.y;
    if (q.kind === 'orange') orb(ctx, x, y, q.face, ['#fff3c8', '#ffa23a', '#e8501a'], 36);
    else if (q.kind === 'wave') wave(ctx, x, y, q);
    else if (q.kind === 'sherbet') {
      if (q.jar) {   // الغرشة وهي طايرة (ما نقلبها عشان الكتابة تنقرا صح)
        const im = fxImg.tokhm_jar; if (!im || !im.naturalWidth) return;
        ctx.save(); ctx.translate(x, y); ctx.rotate(q.jar.t * 13 * q.face); ctx.drawImage(im, -im.naturalWidth * 0.3, -im.naturalHeight * 0.3, im.naturalWidth * 0.6, im.naturalHeight * 0.6); ctx.restore();
      } else {       // موجة صغيرة سريعة
        const g = Math.min(1, 0.45 + q.t * 6), bob = Math.sin(q.t * 34);
        sprite(ctx, 'tokhm_wave', 2, x - q.face * 24, floorY + 8, 0.34 * g * (1 + bob * 0.05), q.face, true);
        sprite(ctx, 'tokhm_wave', 1, x - q.face * 16, floorY - 40 * g + bob * 3, 0.36 * g, q.face);
      }
    }
    else if (q.kind === 'anchor') strip(ctx, 'anchor', Math.floor(q.t * 9) % 3, x, y, 0.72, q.face, false, q.t * 7);
    else if (q.kind === 'tanker') {
      const rise = Math.min(1, q.t / 0.16);   // تطلع من الموج وبعدين تنطلق
      ctx.save(); ctx.globalAlpha = rise; strip(ctx, q.face > 0 ? 'tanker' : 'tanker_l', q.t < 0.1 ? 0 : 1 + Math.floor(q.t * 11) % 3, x, floorY + 34 + (1 - rise) * 90, 2.7, 1, true); ctx.restore();
    } else if (q.kind === 'crescent') strip(ctx, 'crescent', q.t < 0.05 ? 0 : q.t < 0.1 ? 1 : 2, x, y, 1.05, q.face, false);
    else if (q.kind === 'pencil') sprite(ctx, 'bushafi_pencil', 1, x, y, 1.15, q.face);
    else if (q.kind === 'slashwave') sprite(ctx, 'aftan_fx1', 1 + Math.floor(q.t * 14) % 2, x, y, 0.62, q.face);
    else if (q.kind === 'hurricane') sprite(ctx, 'aftan_fx2', q.t < 0.07 ? 0 : 1 + Math.floor(q.t * 14) % 2, x, y, 0.85, q.face);
    else if (q.kind === 'mahyawa') sprite(ctx, 'tokhm_fx2', q.t < 0.06 ? 0 : 1, x, y, 0.85, q.face);
    else if (q.kind === 'green') orb(ctx, x, y, q.face, ['#f0ffd8', '#7dff4a', '#1ea84a'], 36);
    else if (q.kind === 'glasses') {
      orb(ctx, x, y, q.face, ['#fff3c8', '#ff9a1f', '#e8401a'], 34);
      ctx.save(); ctx.translate(x, y); ctx.rotate(q.t * 14 * q.face); ctx.strokeStyle = '#2a1204'; ctx.lineWidth = 6; ctx.fillStyle = '#bfefff';
      for (const dx of [-15, 15]) { ctx.beginPath(); ctx.ellipse(dx, 0, 12, 9, 0, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(4, -2); ctx.stroke(); ctx.restore();
    } else if (q.kind === 'ingot' || q.kind === 'slab') {
      const big = q.kind === 'slab', w = big ? 190 : 84, h = big ? 56 : 28;
      orb(ctx, x, y, q.face, ['#fff7d0', '#ffb02e', '#e8501a'], big ? 92 : 40);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(q.t * 18) * 0.12); ctx.lineWidth = 4; ctx.strokeStyle = '#3c4756';
      const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#f4f8ff'); g.addColorStop(0.5, '#aab8c9'); g.addColorStop(1, '#6c7b90'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-w / 2 + 12, -h / 2); ctx.lineTo(w / 2 - 12, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (q.kind === 'bolt') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) { zig(ctx, x - q.face * 130, floorY - 8 - i * 6, x + q.face * 18, floorY - 14 - i * 22, 8, 17, q.t * 60 + i); glowStroke(ctx, i % 2 ? '#c36bff' : '#b4ff39', 5 - i); }
      ctx.restore(); orb(ctx, x, floorY - 26, q.face, ['#ffffff', '#b4ff39', '#9b3cff'], 30);
    } else if (q.kind === 'petals') {
      orb(ctx, x, y, q.face, ['#ffffff', '#ff7ec3', '#e8318a'], 34);
      ctx.save(); for (let i = 0; i < 9; i++) { const an = q.t * 11 + i * 0.7, rr = i < 4 ? 13 : 30 + (i % 3) * 9; ctx.fillStyle = i % 2 ? '#ff4fae' : '#ffc4e2'; ctx.beginPath(); ctx.ellipse(x + Math.cos(an) * rr - (i > 3 ? q.face * i * 8 : 0), y + Math.sin(an) * rr * 0.7, 9, 6, an, 0, 7); ctx.fill(); } ctx.restore();
    }
  }
  function drawMeteor(ctx, q, cam, floorY) {
    const x = q.x - cam, rad = q.big ? 52 : 38; ctx.save();
    if (q.t < q.warn) {
      const k = q.t / q.warn;
      ctx.strokeStyle = '#d6a8ff'; ctx.lineWidth = 4; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(q.t * 45); ctx.beginPath(); ctx.ellipse(x, floorY + 4, 88 - 14 * k, 17, 0, 0, 7); ctx.stroke();
      ctx.globalAlpha = 1;
      const sx = x - q.face * 190 * (1 - k), sy = -90 + (floorY - 30 + 90) * k * k;
      ctx.globalCompositeOperation = 'lighter'; const tr = ctx.createLinearGradient(sx - q.face * 110, sy - 260, sx, sy); tr.addColorStop(0, '#7b3cff00'); tr.addColorStop(1, '#c07cffcc'); ctx.strokeStyle = tr; ctx.lineWidth = rad * 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx - q.face * 110, sy - 260); ctx.lineTo(sx, sy); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over'; const g = ctx.createRadialGradient(sx + 10, sy + 10, 3, sx, sy, rad); g.addColorStop(0, '#ffe9ff'); g.addColorStop(0.3, '#b45cff'); g.addColorStop(1, '#3a1466'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, rad, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a0b50'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(sx + Math.cos(i * 1.9 + q.t * 9) * rad * 0.5, sy + Math.sin(i * 1.9 + q.t * 9) * rad * 0.5, rad * 0.14, 0, 7); ctx.fill(); }
    } else {
      const k = (q.t - q.warn) / (q.life - q.warn); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - k;
      const g = ctx.createRadialGradient(x, floorY - 30, 4, x, floorY - 30, rad * 2.4 + k * 90); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#c07cff'); g.addColorStop(1, '#7b3cff00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, floorY - 30, rad * 2.4 + k * 90, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e1c4ff'; ctx.lineWidth = 10 * (1 - k) + 2; ctx.beginPath(); ctx.ellipse(x, floorY + 4, 60 + k * 130, 14 + k * 20, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#5a24a0'; for (let i = 0; i < 8; i++) { const an = Math.PI + i * Math.PI / 7; ctx.fillRect(x + Math.cos(an) * k * 150 - 5, floorY + Math.sin(an) * k * 130 + k * k * 120 - 5, 11, 11); }
    }
    ctx.restore();
  }
  /* شرارة الإصابة (محلية في الواجهة) */
  R.spark = function (vfx, x, y, kind) { vfx.push({ kind, x, y, t: 0, life: kind === 'blockspark' ? 0.22 : kind === 'bigspark' ? 0.38 : 0.26, seed: Math.random() * 9 }); };
  function drawSpark(ctx, v, cam) {
    const p = v.t / v.life, a = 1 - p, x = v.x - cam, y = v.y;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const col = v.kind === 'blockspark' ? '#8fd8ff' : v.kind === 'bigspark' ? '#ffb347' : '#fff3b0';
    const n = v.kind === 'bigspark' ? 10 : 7, len = (v.kind === 'bigspark' ? 90 : 55) * (0.4 + p), w = (v.kind === 'bigspark' ? 7 : 4) * a + 1;
    ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < n; i++) { const an = i * Math.PI * 2 / n + v.seed, in0 = len * 0.3; ctx.moveTo(x + Math.cos(an) * in0, y + Math.sin(an) * in0); ctx.lineTo(x + Math.cos(an) * len, y + Math.sin(an) * len); }
    glowStroke(ctx, col, w);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 16 * a + 4, 0, 7); ctx.fill();
    ctx.restore();
  }

  /* ---------- مشهد القتال كامل ---------- */
  /* كل رسمة محمية لوحدها: إذا مؤثر تعطّل ما يطيّح باقي الرسم.
     (خطأ وسط رسمة متوهجة كان يترك الفرشاة على وضع الإضاءة، فتبيضّ الشاشة وتختفي الشخصيات وتظل جذي) */
  let warned = false;
  const clean = ctx => { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; };
  function safe(fn, ctx, a, b, c, d) {
    ctx.save();
    try { fn(ctx, a, b, c, d); } catch (e) { if (!warned) { warned = true; console.error('draw', e); } }
    ctx.restore(); clean(ctx);
  }
  /* علامة على الأرض قبل انفجار السلسلة */
  function drawTrailMark(ctx, q, cam, floorY) {
    if (q.warn < 0) return;
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(q.t * 40); ctx.strokeStyle = '#ffb02e'; ctx.fillStyle = 'rgba(255,90,0,.3)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(q.x - cam, floorY + 4, 105, 20, 0, 0, 7); ctx.fill(); ctx.stroke();
  }
  R.drawMatch = function (ctx, m, vfx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); clean(ctx);
    if (m.quakeT > 0) {   // الزلزال يهز المكان كله (مكبّر شوي عشان ما تبين أطراف فاضية)
      const amp = Math.min(13, m.quakeT * 16);
      ctx.setTransform(1.04, 0, 0, 1.04, -25.6 + (Math.random() - 0.5) * 2 * amp, -14.4 + (Math.random() - 0.5) * 1.4 * amp);
    }
    const floorY = m.stage.floorY, sh = m.shake > 0 ? (Math.random() - 0.5) * m.shake * 2 : 0;
    const cam = m.camera + sh;
    drawStage(ctx, m.stage, cam);
    if (m.f.some(f => f.aura > 1)) { ctx.fillStyle = 'rgba(18,0,32,.45)'; ctx.fillRect(0, 0, 1280, 720); }   // ذروة قوة الزعيم: الساحة تظلم
    // تعتيم السوبر
    if (m.freeze > 0 && m.superBy != null) {
      const o = m.f[m.superBy], col = COL[o.id] || '#fff';
      ctx.save(); ctx.fillStyle = '#02030acc'; ctx.fillRect(0, 0, 1280, 720);
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.globalAlpha = 0.5; ctx.lineWidth = 3;
      const cx = o.x - cam, cy = floorY - 130; for (let i = 0; i < 28; i++) { const an = i * Math.PI * 2 / 28 + m.now * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * 130, cy + Math.sin(an) * 130); ctx.lineTo(cx + Math.cos(an) * 900, cy + Math.sin(an) * 900); ctx.stroke(); }
      ctx.restore();
    }
    if (m.car) {   // المشهد (بدون الخلفية) يصغر حوالين خط الأرض
      const z = window.MajlisBonus.zoom(); ctx.save(); ctx.translate(640 * (1 - z), floorY * (1 - z)); ctx.scale(z, z);
      safe((c2) => window.MajlisBonus.draw(c2, m, cam), ctx);
    }
    const shown = m.car ? m.players() : m.f;   // بجولة السيارة الهدف مخفي
    // المقاتلون: الأبعد عن الكاميرا أولاً، الذي يهاجم أمام
    roundOver = m.phase === 'roundend' || m.phase === 'matchend' || m.phase === 'bonusover'; keepIn = m.car ? 0 : 1280;
    const front = f => f.state === 'attack' || f.state === 'jump' || f.state === 'win' ? 1 : 0;
    const order = shown.slice().sort((a, b) => front(a) - front(b));
    for (const q of m.trails) safe(drawTrailMark, ctx, q, cam, floorY);
    for (const f of order) safe(drawFighter, ctx, f, cam, floorY);
    for (const f of shown) safe(drawAura, ctx, m, f, cam, floorY - (f.base || 0));
    for (const q of m.meteors) safe(drawMeteor, ctx, q, cam, floorY);
    for (const f of m.fx) safe(drawFx, ctx, f, cam, floorY);
    for (const q of m.proj) safe(drawProj, ctx, q, cam, floorY);
    for (const q of m.streams) safe(drawStream, ctx, q, cam, floorY);
    if (m.car) safe((c2) => window.MajlisBonus.drawTop(c2, m, cam), ctx);
    for (const v of vfx) safe(drawSpark, ctx, v, cam);
    if (m.car) ctx.restore();
  };

  /* ---------- خلفية القائمة (عرض الشخصيات على الجانبين) ---------- */
  R.drawBackdrop = function (ctx, t, stageId) {
    const st = D.stages.find(s => s.id === stageId) || D.stages[1];
    drawStage(ctx, st, 192 + Math.sin(t * 0.25) * 192);
    const ids = Object.keys(D.chars), xs = [70, 150, 230, 310, 390, 890, 970, 1050, 1130, 1210];
    const order = [0, 9, 1, 8, 2, 7, 3, 6, 4, 5];
    order.forEach(k => {
      const id = ids[k], A = D.chars[id].anims, face = k < 5 ? 1 : -1, x = xs[k], y = 640 + (k % 2) * 34, s = 0.82;
      ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 4, 62 * s, 11 * s, 0, 0, 7); ctx.fill(); ctx.restore();
      const im = mini[id]; if (!im || !im.naturalWidth) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(face, breath(t + k * 0.37)); ctx.drawImage(im, 0, 0, MW, MH, -(OX - 30) * s, -(OY - 60) * s, 320 * s, 280 * s); ctx.restore();
    });
  };

  /* ---------- معاينة متحركة داخل عنصر canvas ---------- */
  const previews = new Set();
  const SEQ = ['idle', 'jab', 'idle', 'kick', 'idle', 'combo', 'idle', 'super'];
  R.addPreview = function (cv, id, kind) { const o = { cv, id, kind, t0: performance.now() }; if (kind && window.MajlisResults) window.MajlisResults.load(id); previews.add(o); return o; };
  R.clearPreviews = function () { previews.clear(); };
  let lastTick = 0;
  R.tickPreviews = function (now) {
    if (!previews.size || now - lastTick < 30) return; lastTick = now;   // 30 لقطة بالثانية تكفي للمعاينة
    previews.forEach(p => {
      if (!p.cv.isConnected || p.cv.offsetParent === null) return; const A = D.chars[p.id], im = mini[p.id]; if (!A || !im || !im.naturalWidth) return;
      const RS = window.MajlisResults;
      if (p.kind && RS && RS.ready(p.id, p.kind)) {   // شاشة النتيجة: حركة النصر أو الخسارة
        const I = RS.INFO[p.id], k = p.kind === 'win' ? I.kv : I.kd, s = p.kind === 'win' ? Math.min(1.05, 312 / ((I.ext[1] - I.ext[0]) * k)) : 1.05;
        const x = p.kind === 'win' ? 160 - (I.ext[0] + I.ext[1]) / 2 * k * s : 160, c = p.cv.getContext('2d');
        c.clearRect(0, 0, 320, 280); RS.draw(c, p.id, p.kind, (now - p.t0) / 1000, x, 272, s); p.key = null; return;
      }
      let t = ((now - p.t0) / 1000) % 14, fr = 0;
      const still = A.anims.idle.frames[0]; let sq = 1;
      if (t < 1.8) { fr = still; sq = breath(t); }
      else {
        let tt = t - 1.8, found = false;
        for (let i = 1; i < SEQ.length; i++) { const nm = SEQ[i]; const len = nm === 'idle' ? 0.9 : A.anims[nm].ms.reduce((a, b) => a + b, 0) / 1000; if (tt < len) { if (nm === 'idle') { fr = still; sq = breath(tt); } else fr = frameAt(A.anims[nm], tt); found = true; break; } tt -= len; }
        if (!found) { fr = still; sq = breath(t); }
      }
      const k = miniFrame(p.id, fr), key = k + ':' + sq.toFixed(3); if (p.key === key) return; p.key = key;
      const c = p.cv.getContext('2d'); c.clearRect(0, 0, 320, 280); c.imageSmoothingEnabled = true;
      c.drawImage(im, (k % 4) * MW, Math.floor(k / 4) * MH, MW, MH, 0, 264 * (1 - sq), 320, 280 * sq);
    });
  };
})();
