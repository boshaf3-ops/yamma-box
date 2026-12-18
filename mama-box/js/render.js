'use strict';
/* ===== الرسم والتحريك: كل حركة تُختار من إطارات ملف manifest ===== */
const depthOf = (y) => 0.92 + 0.12 * clamp((y - YMIN) / (YMAX - YMIN), 0, 1); // فرق الحجم بين البعيد والقريب ١٢٪ فقط
/* ---------- أدوات رسم بسيطة ---------- */
function rr(x, y, w, h, r = 12) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function fillR(x, y, w, h, r, c, stroke = null, lw = 2) { ctx.fillStyle = c; rr(x, y, w, h, r); ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function line(x1, y1, x2, y2, c, w = 3) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }
function ell(x, y, rx, ry, c, stroke = null, lw = 2) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function poly(pts, c, stroke = null, lw = 2) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function star(x, y, r, c) { const pts = []; for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } poly(pts, c); }
function text(t, x, y, size = 20, c = '#fff5c4', align = 'center', stroke = null) {
  ctx.font = '900 ' + size + 'px Tahoma, Arial'; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = size * 0.13; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); }
  ctx.fillStyle = c; ctx.fillText(t, x, y);
}
function iconText(t, x, y, size = 38) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = size + 'px Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif'; ctx.fillText(t, x, y); }
function shadow(x, y, w, h = 11, a = 0.3) { ctx.save(); ctx.globalAlpha = Math.max(0.05, a); ell(x, y, w, h, '#0c1626'); ctx.restore(); }

/* ---------- مؤثرات مرسومة (غبار، شرر، تكسير) ---------- */
let fxs = [];
const GROUND_FX = new Set(['run_dust', 'landing_dust', 'giant_shockwave', 'ground_shockwave', 'run_dust_general']);
const seqH = (n) => { const q = SEQ[n]; if (!q) return 1; if (!q._hmax) q._hmax = Math.max(...q.frames.map((f) => f.h / (f.k || 1))) / K; return q._hmax; };
function spawnFx(name, x, y, h = 80, flip = 1, o = {}) {
  if (!SEQ[name]) return;
  fxs.push({ name, x, y, h, flip, born: sim, from: o.from || 0, ground: o.ground !== undefined ? o.ground : GROUND_FX.has(name), rot: o.rot || 0 });
  if (fxs.length > 36) fxs.shift();
}
function drawFxs() {
  fxs = fxs.filter((f) => { const q = SEQ[f.name]; let tot = 0; for (let i = f.from; i < q.frames.length; i++) tot += q.frames[i].d; return (sim - f.born) * 1000 < tot; });
  for (const f of fxs) {
    const q = SEQ[f.name]; let ms = (sim - f.born) * 1000, i = f.from;
    while (i < q.frames.length - 1 && ms >= q.frames[i].d) { ms -= q.frames[i].d; i++; }
    drawFrame(f.name, i, f.x, f.y, f.sc || f.h / seqH(f.name), f.flip, f.rot, 1, 1, 1, null, !f.ground);
  }
}
/* تكسير الأغراض: يكمل الرسم من إطار التشقق حتى التلاشي */
const PROPDEF = {
  crate: { seq: 'crate_break', h: 94, crack: 1, from: 2 },
  vase: { seq: 'vase_break', h: 88, crack: 3, from: 4 },
  laundry: { seq: 'laundry_break', h: 72, crack: 3, from: 4 },
  toybox: { seq: 'toybox_break', h: 74, crack: 3, from: 4 },
  fruitbasket: { seq: 'fruitbasket_break', h: 80, crack: 3, from: 4 },
  pillow: { seq: 'pillow_break', h: 56, crack: 3, from: 4 },
};
function spawnBreak(b) {
  const d = PROPDEF[b.type] || PROPDEF.crate, dep = depthOf(b.y);
  spawnFx(d.seq, b.x, b.y, 0, 1, { from: d.from, ground: true });
  const f = fxs[fxs.length - 1]; if (f) { f.h = 1; f.sc = d.h * dep / SEQ[d.seq].h0; }
  if (b.type === 'crate') spawnFx('wood_shards', b.x, b.y - 40, 90, 1, { ground: false });
}

/* ---------- اختيار إطار البطل من الحالة ---------- */
const HERO_REF = 380; // ارتفاع البطل في الرسم الأصلي (بكسل)
function heroScale(p) { return (TUNE.heroHeight / HERO_REF) * depthOf(p.y) * (p.form === 'giant' ? TUNE.giantScale : 1); }
const WEBALIAS = { hurt: 'react', jab: 'web_shot', cross: 'web_shot', kick: 'web_shot' };
const hs = (p, n) => { if (p.form === 'web' && WEBALIAS[n]) n = WEBALIAS[n]; const a = p.who + (p.form ? '_' + p.form : '') + '_' + n; return SEQ[a] ? a : p.who + '_' + n; };
const stateTime = (o) => { if (o._rst !== o.st) { o._rst = o.st; o._rat = sim; } return sim - o._rat; };
function ultPalm(p) {
  const fm = heroFrame(p), sc = heroScale(p), y = p.y - p.z + fm.dy;
  return tipPoint(fm.seq, fm.idx, p.x + fm.dx, y, sc, p.facing);
}
function heroBusy(p) { return p.dead || p.ult || p.hurtT > 0 || p.rollT > 0 || p.swing || p.atk || p.z > 1 || p.vz !== 0 || p.landT > 0 || p.moving || p.heldProp || phase !== 'play'; }

function heroFrame(p) {
  const out = { seq: hs(p, 'idle'), idx: 0, dx: 0, dy: 0, sx: 1, sy: 1, rot: 0 }, f = p.form, d = (n) => SEQ[n].frames;
  if (p.dead) { if (!p._wasDead) { p._wasDead = true; p._deadAt = sim; } out.seq = hs(p, 'defeat'); out.idx = Math.min(d(out.seq).length - 1, Math.floor((sim - p._deadAt) / 0.11)); return out; }
  if (p._wasDead) { p._wasDead = false; p._revAt = sim; }
  if (heroBusy(p)) p._busyAt = sim;
  if (p._revAt && sim - p._revAt < 0.5 && SEQ[hs(p, 'revived')]) { out.seq = hs(p, 'revived'); out.idx = Math.min(4, Math.floor((sim - p._revAt) / 0.1)); return out; }
  if (p.ult) {
    const ph = ultPhase(p.ult.t), who = p.who + '_';
    out.seq = who + ph.seq; const n = d(out.seq).length;
    out.idx = ph.n === 'ultimate_hold' ? Math.floor(ph.t / 0.085) % n : Math.min(n - 1, Math.floor(ph.u * n));
    if (ph.n === 'ultimate_charge') out.dx = Math.sin(sim * 80) * 1.6;
    return out;
  }
  if (phase === 'clear' && SEQ[p.who + '_level_clear']) { if (!p._clrAt) p._clrAt = sim; out.seq = p.who + '_level_clear'; out.idx = Math.min(7, Math.floor((sim - p._clrAt) / 0.14)); return out; }
  p._clrAt = 0;
  if (f === 'web' && p.formAt && sim - p.formAt < 0.84 && SEQ[p.who + '_web_transform']) { out.seq = p.who + '_web_transform'; out.idx = idxByDurs(SEQ[out.seq].frames.map((q) => q.d), (sim - p.formAt) * 1000); return out; }
  if (!f && p.webOut && sim - p.webOut < 0.84 && SEQ[p.who + '_web_transform']) { out.seq = p.who + '_web_transform'; out.idx = 7 - idxByDurs(SEQ[out.seq].frames.map((q) => q.d), (sim - p.webOut) * 1000); return out; }
  if (p.hurtT > 0 && f === 'web') { out.seq = hs(p, 'hurt'); out.idx = Math.min(3, Math.floor((1 - p.hurtT / 0.34) * 4)); out.dx = -p.facing * 5 * (p.hurtT / 0.34); return out; }
  if (p.hurtT > 0) { out.seq = hs(p, 'hurt'); out.idx = p.hurtT > 0.17 ? 0 : 1; out.dx = -p.facing * 5 * (p.hurtT / 0.34); return out; }
  if (p.rollT > 0) { out.seq = hs(p, 'roll'); out.idx = Math.min(7, Math.floor((1 - p.rollT / 0.4) * 8)); return out; }
  if (p.swing) { out.seq = hs(p, 'swing'); const t = p.swing.t; out.idx = t < 0.1 ? 0 : t < 0.2 ? 1 : t < 0.32 ? 2 : t < 0.45 ? 3 : t < 0.58 ? 4 : t < 0.7 ? 5 : 6; return out; }
  if (p.atk) {
    const a = p.atk, fr = d(a.seq).slice(a.f0, a.f1), tot = fr.reduce((x, q) => x + q.d, 0), ms = (a.t / a.dur) * tot;
    out.seq = a.seq; out.idx = a.f0 + idxByDurs(fr.map((q) => q.d), ms);
    const strike = a.t >= a.wind && a.t < a.wind + a.strike, k = strike ? Math.sin(Math.PI * clamp((a.t - a.wind) / a.strike, 0, 1)) : 0;
    out.dx = p.facing * k * (a.type === 'dash' ? 16 : 6);
    return out;
  }
  if (p.z > 3 || p.vz > 0 || p.slam) {
    if (p.slam && f === 'giant') { out.seq = 'x'; out.seq = hs(p, 'ground_slam'); out.idx = Math.min(2, Math.floor((sim - p.slamAt) / 0.07)); return out; }
    if (p.air2 && !f && SEQ[p.who + '_air_somersault']) {
      out.seq = p.who + '_air_somersault'; const t2 = sim - p.air2;
      out.idx = t2 < 0.6 ? Math.min(9, Math.floor(t2 / 0.06)) : p.z < 24 && p.vz < 0 ? 12 : p.vz < 0 ? 11 : 10; out.dy = -0; return out;
    }
    if (p.air2 && f === 'pizza' && SEQ[hs(p, 'double_jump')]) { out.seq = hs(p, 'double_jump'); const t2 = sim - p.air2; out.idx = t2 < 0.12 ? 0 : t2 < 0.2 ? 1 : p.vz > 0 ? 2 : p.z < 24 ? 4 : 3; return out; }
    out.seq = hs(p, 'jump');
    out.idx = p.z < 14 && p.vz > 0 ? 1 : p.vz > 170 ? 2 : p.vz > -110 ? 3 : f === 'web' ? (p.z < 26 ? 6 : p.vz > -300 ? 4 : 5) : p.z < 26 ? 5 : 4;
    return out;
  }
  if (p.slamLand && sim - p.slamLand < 0.36 && SEQ[hs(p, 'ground_slam')]) { out.seq = hs(p, 'ground_slam'); out.idx = 3 + Math.min(2, Math.floor((sim - p.slamLand) / 0.12)); return out; }
  if (p.landT > 0) { out.seq = hs(p, 'jump'); out.idx = f === 'web' ? 7 : 6; return out; }
  if (p.moving) {
    if (p.heldProp && SEQ[hs(p, 'carry_walk')]) { out.seq = hs(p, 'carry_walk'); out.idx = Math.floor(p.walkPh * 1.1) % 4; return out; }
    const run = p.moveT > 0.5;
    out.seq = hs(p, run ? 'run' : 'walk'); const ph = p.walkPh * (run ? 1.7 : 1.35); out.idx = Math.floor(ph) % 8; out.next = (out.idx + 1) % 8; out.frac = run ? 0 : clamp((ph - Math.floor(ph) - 0.7) / 0.3, 0, 1) * 0.6; // الجري: بدون مزج حتى لا يظهر خيال، المشي: مزج قصير جداً
    out.dy = -Math.abs(Math.sin(ph * Math.PI / 2)) * (run ? 3 : 1.5);
    if (run && sim - (p._dustAt || 0) > 0.16) { p._dustAt = sim; spawnFx('run_dust', p.x - p.facing * 26, p.y, 46, p.facing); }
    return out;
  }
  if (p.heldProp && SEQ[hs(p, 'carry_idle')]) { out.seq = hs(p, 'carry_idle'); return out; }
  // وقوف: تنفّس، رمشة، وبعد وقت طويل تحية النصر
  const idle = sim - (p._busyAt || 0), fr = d(out.seq), loopMs = fr.reduce((x, q) => x + q.d, 0);
  out.idx = idxByDurs(fr.map((q) => q.d), (sim * 1000 + p.slot * 300) % loopMs);
  if (!f) {
    const sal = hs(p, 'wait_salute'), salT = SEQ[sal] ? SEQ[sal].frames.reduce((x, q) => x + q.d, 0) / 1000 : 0, cyc = idle - 7;
    if (cyc >= 0 && cyc % 12 < salT) { out.seq = sal; out.idx = idxByDurs(SEQ[sal].frames.map((q) => q.d), (cyc % 12) * 1000); return out; }
    const bt = (sim + p.slot * 1.3) % 3.6;
    if (bt < 0.2 && SEQ[p.who + '_blink']) { out.seq = p.who + '_blink'; out.idx = bt < 0.1 ? 0 : 1; }
  }
  return out;
}

function drawHero(p) {
  const sc = heroScale(p), fm = heroFrame(p);
  const y = p.y - p.z + fm.dy;
  shadow(p.x, p.y, (p.form === 'giant' ? 62 : 42) * (1 - Math.min(0.4, p.z / 250)), 11 * depthOf(p.y), 0.32 - Math.min(0.15, p.z / 400));
  if (p.dead) { drawFrame(fm.seq, fm.idx, p.x, p.y, sc, p.facing, 0, 1, 1, 0.97); }
  else {
    const fastMove = p.rollT > 0 || (p.atk && p.atk.type === 'dash') || (p.moveT > 0.5 && p.moving && !p.atk && p.z <= 3);
    if (fastMove) for (let i = 1; i <= 3; i++) drawFrame(fm.seq, fm.idx, p.x - p.facing * i * 22, y, sc, p.facing, fm.rot, fm.sx, fm.sy, (p.moveT > 0.5 && !p.atk && p.rollT <= 0 ? 0.08 : 0.15) / i);
    const blink = p.inv > 0 && p.hurtT <= 0 && p.rollT <= 0 && !p.ult && Math.floor(p.inv * 14) % 2 === 0;
    const glow = p.form === 'pizza' ? '#ff8f47' : p.form === 'web' ? '#a4faff' : p.form === 'giant' ? '#ffe285' : null;
    if (p.ult) { const ph = ultPhase(p.ult.t); if (ph.i <= ULT_I.ultimate_hair_transform) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; drawFrame(`${p.who}_charge_ring`, Math.floor(sim * 14) % 4, p.x, y - 95 * sc / 0.53, sc * 1.05, 1, 0, 1, 1, 1, null, true); ctx.restore(); } }
    drawFrame(fm.seq, fm.idx, p.x + fm.dx, y, sc, p.facing, fm.rot, fm.sx, fm.sy, blink ? 0.55 : 1, glow);
    if (fm.next !== undefined) drawFrame(fm.seq, fm.next, p.x + fm.dx, y, sc, p.facing, fm.rot, fm.sx, fm.sy, (blink ? 0.55 : 1) * fm.frac, glow); // مزج بين إطارين لحركة ناعمة
    if (p.swing) { // الخيط: خط أبيض مزدوج بظل أزرق بين المرساة الثابتة واليد المرفوعة
      const s = p.swing, ax = s.ax, ay = s.y0 - s.az, hp = topPoint(fm.seq, fm.idx, p.x + fm.dx, y, sc, p.facing);
      ctx.save(); ctx.lineCap = 'round';
      line(ax + 2, ay + 2, hp.x + 2, hp.y + 2, '#5aa6ff88', 5);
      line(ax - 1.5, ay, hp.x - 1.5, hp.y, '#ffffff', 2); line(ax + 1.5, ay, hp.x + 1.5, hp.y, '#f2fbff', 2);
      ctx.restore();
    }
    if (p.atk && p.form !== 'web' && p.atk.t >= p.atk.wind && p.atk.t < p.atk.wind + p.atk.strike) { // وهج الضربة
      const a = p.atk, heavy = a.chain === 3 || a.type !== 'normal' || p.form === 'giant', reach = reachOf(p, a) * 0.8;
      ctx.save(); ctx.translate(p.x + p.facing * reach, p.y - p.z - (a.type === 'jump' ? 60 : 88 * depthOf(p.y))); ctx.scale(p.facing, 1);
      ctx.globalAlpha = 0.55; ctx.strokeStyle = p.form === 'pizza' ? '#ff9d3f' : '#fff1b6'; ctx.lineWidth = heavy ? 8 : 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-14, 0, 34, -1.0, 1.1); ctx.stroke();
      if (p.form === 'pizza') { for (let i = 0; i < 3; i++) star(i * 10 - 4, Math.sin(sim * 14 + i) * 9, 13 - i * 3, '#ffbd4e'); }
      ctx.restore();
    }
    if (p.heldProp && !SEQ[hs(p, 'carry_idle')]) drawFrame('crate_break', 0, p.x, y - 205 * depthOf(p.y), 80 / SEQ.crate_break.h0, 1, 0, 1, 1, 1, null, true);
    if (p.charge >= TUNE.ultCoins && !p.ult) { ctx.save(); ctx.globalAlpha = 0.4 + 0.25 * Math.sin(sim * 8); ctx.strokeStyle = HEROES[p.who].fx === 'red' ? '#ff6b5e' : '#6dff8f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(p.x, p.y - 4, 56, 15, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    if (p.ult) { // كرة الطاقة في الكف
      const ph = ultPhase(p.ult.t), eb = `${p.who}_energy_ball`;
      if (SEQ[eb] && (ph.n === 'ultimate_hand_clench' || ph.n === 'ultimate_fire' || ph.n === 'ultimate_hold')) {
        const pm = ultPalm(p), idx = ph.n === 'ultimate_hand_clench' ? Math.min(3, Math.floor(ph.u * 4)) : 4;
        const pul = ph.n === 'ultimate_hand_clench' ? 0.26 : 0.36 + 0.05 * Math.sin(sim * 50);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawFrame(eb, idx, pm.x + p.facing * 12, pm.y, sc * pul, 1, sim * 3, 1, 1, 0.95, null, true); ctx.restore();
      }
    }
  }
  if (p.dead && p.revive > 0) { fillR(p.x - 42, p.y - 155, 84, 10, 5, '#12304c'); fillR(p.x - 42, p.y - 155, (84 * p.revive) / 3, 10, 5, '#71db87'); }
  if (p.dead && p.lives > 0) text('♥', p.x, p.y - 130, 22, '#ff9191');
  if (robotRide && !p.dead) { ell(p.x, p.y + 7, 45, 12, '#213d51'); ell(p.x, p.y + 1, 41, 10, '#e3e7e6', '#53646b', 2); ell(p.x, p.y - 1, 11, 5, '#46ccfc'); }
}

/* ---------- الأعداء ---------- */
function enemyFrame(e) {
  const k = e.kind, out = { seq: `${k}_walk`, idx: 0, dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, alpha: 1 }, face = e.facing || -1, st = stateTime(e);
  switch (e.st) {
    case 'enter': case 'move': out.idx = Math.floor(e.walkPh * 1.0) % 4; if (e.web === 1 || e.web === 2) out.seq = `${k}_web_walk_${e.web}`; break;
    case 'cocoon': { const t = e.cocT || 0; out.seq = `${k}_web_capture`; out.idx = t < 1.5 ? [2, 3, 2, 4][Math.floor(t / 0.125) % 4] : t < 2.5 ? 5 : t < 3 ? 6 : 7; if (t < 1.5 && (out.idx === 3 || out.idx === 4)) out.dx = out.idx === 3 ? -4 : 4; break; }
    case 'windup': { const d = ENEMY[k], u = clamp(1 - e.stT / d.wind, 0, 1); out.seq = `${k}_attack`; out.idx = u < 0.5 ? 0 : 1; out.sx = 1 + 0.05 * u; out.sy = 1 - 0.05 * u; out.dx = -face * 6 * u; out.alpha = e.alpha; break; }
    case 'attack': out.seq = `${k}_attack`; out.idx = st < 0.11 ? 2 : 3; out.dx = face * 8; break;
    case 'recover': out.seq = `${k}_attack`; out.idx = 4; if (e.web === 1 || e.web === 2) { out.seq = `${k}_web_walk_${e.web}`; out.idx = 0; } break;
    case 'hurt': out.seq = `${k}_hurt`; out.idx = st < 0.1 ? 0 : 1; out.dx = -face * 4; break;
    case 'down': out.seq = `${k}_knockdown`; out.idx = e.landed ? 2 : e.vz > 60 ? 0 : 1; break;
    case 'getup': out.seq = `${k}_knockdown`; out.idx = 3; break;
    case 'dead': { if (!e._dmax) e._dmax = e.dying; out.seq = `${k}_death`; out.idx = Math.min(5, Math.floor((1 - e.dying / e._dmax) * 6)); out.alpha = clamp(e.dying / 0.16, 0, 1); break; }
    default: break;
  }
  return out;
}
function bossFrame(b) {
  const k = b.kind, r2 = b.round === 2, P = r2 ? `${k}_p2_` : `${k}_`, out = { seq: `${P}idle`, idx: 0, dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, alpha: 1 }, st = stateTime(b), n = (nm) => SEQ[nm].frames.length;
  const atkName = () => (b.move === 'super' ? `${k}_${r2 ? 'p2' : 'p1'}_super` : b.an === 3 ? `${k}_${r2 ? 'p2' : 'p1'}_attack3` : `${P}attack${b.an || 1}`);
  if (b.st === 'dead') { if (!b._dmax) b._dmax = b.dying; out.seq = r2 ? `${k}_p2_defeat` : `${k}_defeat`; out.idx = Math.min(n(out.seq) - 1, Math.floor(clamp((1 - b.dying / b._dmax) / 0.62, 0, 1) * n(out.seq))); out.alpha = clamp(b.dying / 0.4, 0, 1); }
  else if (b.st === 'transform') { out.seq = `${k}_p2_transform`; out.idx = Math.min(7, Math.floor(clamp(1 - b.stT / (b._trDur || 1), 0, 0.99) * 8)); out.dx = Math.sin(sim * 70) * 2; }
  else if (b.st === 'stun' || b.shield) { out.seq = `${P}stun`; out.idx = Math.floor(sim * 8) % n(out.seq); }
  else if (b.st === 'windup') {
    if (b.move === 'super') { const u = clamp(1 - b.stT / 1.45, 0, 0.99); out.seq = atkName(); out.idx = Math.floor(u * 4); out.dx = Math.sin(sim * 60) * 2.5; }
    else if (r2) { const u = clamp(1 - b.stT / 0.8, 0, 0.99); out.seq = atkName(); out.idx = Math.floor(u * 2); out.dx = Math.sin(sim * 60) * 2; }
    else { out.seq = `${k}_windup`; const u = clamp(1 - b.stT / 0.95, 0, 0.99); out.idx = Math.floor(u * n(out.seq)); out.dx = Math.sin(sim * 60) * 2; }
  }
  else if (b.st === 'attack') { const t = sim - (b.atkAt || sim); out.seq = atkName(); out.idx = b.move === 'super' ? Math.min(n(out.seq) - 1, 4 + Math.floor(t / 0.14)) : Math.min(n(out.seq) - 1, Math.floor(t / 0.09) + (r2 ? 2 : 0)); }
  else if (b.flash > 0) { out.seq = `${P}hurt`; out.idx = b.flash > 0.07 ? 0 : 1; }
  else if (b.walkPh !== b._lastPh) { out.seq = `${P}walk`; out.idx = Math.floor(b.walkPh * 1.4) % n(out.seq); }
  else out.idx = Math.floor(sim * 7) % n(out.seq);
  b._lastPh = b.walkPh;
  if (b.flash > 0) out.dx += (Math.random() - 0.5) * 4;
  return out;
}
function drawEnemy(e) {
  const def = e.boss ? BOSS[e.kind] : ENEMY[e.kind];
  const base = SEQ[e.boss ? `${e.kind}_idle` : `${e.kind}_walk`].h0, sc = (def.h / base) * depthOf(e.y);
  const f = e.boss ? bossFrame(e) : enemyFrame(e), face = e.facing || -1;
  const flip = face > 0 ? -1 : 1; // الصور الأصلية للأعداء تنظر إلى اليسار
  const y = e.y - e.z + f.dy;
  shadow(e.x, e.y, e.boss ? 80 : e.kind === 'cat' ? 48 : 30, e.boss ? 17 : 10, 0.3 - Math.min(0.15, e.z / 300));
  ctx.save();
  drawFrame(f.seq, f.idx, e.x + f.dx, y, sc, flip, f.rot, f.sx, f.sy, f.alpha, e.burn > 0 || e.flash > 0 ? '#ff8a3a' : null);
  ctx.restore();
  if (e.st === 'windup') {
    const hh = def.h * depthOf(e.y), pulse = 1 + 0.12 * Math.sin(sim * 30);
    ctx.save(); ctx.translate(e.x, e.y - hh - 20); ctx.scale(pulse, pulse); star(0, 0, e.boss ? 20 : 13, '#ffbf62'); text('!', 0, 1, e.boss ? 22 : 16, '#633925'); ctx.restore();
  }
  if (!e.boss && e.hp > 0) {
    const hh = def.h * depthOf(e.y), w = 48;
    fillR(e.x - w / 2, e.y - hh - 12, w, 6, 3, '#142640'); fillR(e.x - w / 2, e.y - hh - 12, (w * e.hp) / e.maxHp, 6, 3, '#ff7864');
  }
  if (e.shield) {
    const hh = def.h * depthOf(e.y);
    ctx.save(); ctx.strokeStyle = '#ffe091'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(e.x, e.y - hh * 0.48, hh * 0.64, hh * 0.61, 0, 0, 7); ctx.stroke(); ell(e.x, e.y - hh * 0.48, hh * 0.64, hh * 0.61, '#ffd66b25'); ctx.restore();
  }
}

/* ---------- الصناديق والعناصر ---------- */
function drawProp(b) {
  if (b.hp <= 0) return;
  const d = PROPDEF[b.type] || PROPDEF.crate, dep = depthOf(b.y), sc = (d.h * dep) / SEQ[d.seq].h0;
  ctx.save();
  shadow(b.x, b.y, 40 * dep, 10 * dep);
  const sh = b.flash > 0 ? Math.sin(b.flash * 90) * 3 : 0;
  drawFrame(d.seq, b.hp >= 2 ? 0 : d.crack, b.x + sh, b.y, sc, 1, b.hp === 1 ? 0.03 : 0, 1, 1, b.flash > 0 ? 0.85 : 1);
  ctx.restore();
}
const KEYSEQ = { 2: 'key_soap', 4: 'key_toothbrush', 6: 'key_stop', 8: 'key_kind_words' };
const ITEMCOL = { coin: '#ffd365', heart: '#ff7478', pizza: '#ff9b3f', web: '#79faff', giant: '#f5c65d', key: '#fce384' };
function drawItem(i) {
  const bob = Math.sin(i.age * 4.5) * 6, c = ITEMCOL[i.type];
  const seq = i.type === 'coin' ? 'coin_rotate' : i.type === 'heart' ? 'heart_pulse' : i.type === 'key' ? (KEYSEQ[level] || 'key_soap') : 'pickup_' + i.type;
  const h = i.type === 'coin' ? 44 : i.type === 'heart' ? 42 : i.type === 'key' ? 66 : 60;
  const q = SEQ[seq]; if (!q) return;
  ctx.save(); shadow(i.x, i.y, 20 - Math.min(8, i.z / 8), 6);
  const fps = i.type === 'coin' ? 11 : 8, idx = Math.floor(i.age * fps + i.x * 0.05) % q.frames.length;
  drawFrame(seq, idx, i.x, i.y - 26 - i.z + bob, h / seqH(seq), 1, 0, 1, 1, 1, c, true);
  ctx.restore();
}

/* ---------- الخلفية والشعاع ---------- */
/* الخلفية تُرسم بحجمها الأصلي بدون تحجيم (التعتيم مخبوز داخل الصورة) — أسرع بكثير */
function drawBackground() {
  const im = IMG[`bg${level}_${wave}`], dx = Math.round(sceneShift * 35);
  if (ready(im)) { ctx.drawImage(im, -dx, 0); if (dx > 0) ctx.drawImage(im, W - dx, 0); }
  else { ctx.fillStyle = '#1c3253'; ctx.fillRect(0, 0, W, H); }
}
function drawBeam(b) {
  const age = sim - b.born, o = b.owner, who = o ? o.who : 'shafi', body = `${who}_beam_body`, q = SEQ[body]; if (!q) return;
  if (o && o.ult) { const pm = ultPalm(o); b.x = pm.x + o.facing * 8; b.y = pm.y; }
  const edge = b.dir > 0 ? W + 60 : -60, len = Math.abs(edge - b.x);
  const a = clamp(1 - Math.max(0, age - 0.55) / 0.35, 0, 1), grow = ease(age / 0.1);
  const L = len * grow, th = 0.62 + 0.04 * Math.sin(age * 70) + 0.2 * Math.max(0, 1 - age * 6);
  const sc = (o ? heroScale(o) : 0.5) * th, fi = Math.floor(age / 0.06);
  const tileW = (q.frames[0].w / (q.frames[0].k || 1)) * (sc / K) - 6;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  ctx.beginPath(); ctx.rect(b.dir > 0 ? b.x : b.x - L, b.y - 200, L, 400); ctx.clip();
  for (let x = 0, k = 0; x < L; x += tileW, k++) drawFrame(body, (fi + k) % q.frames.length, b.x + b.dir * (x + tileW / 2 + 2), b.y, sc, b.dir, 0, 1, 1, 1, null, true);
  ctx.restore();
  // شرارات وجسيمات نارية على طول الشعاع
  const fp = `${who}_fire_particles`;
  if (SEQ[fp]) for (let i = 0; i < 7; i++) {
    const u = (age * 1.7 + i / 7) % 1, x = b.x + b.dir * (30 + u * (L - 30)), y = b.y + Math.sin(i * 7.3 + age * 22) * 34;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (1 - Math.abs(u - 0.5) * 1.3); drawFrame(fp, (i + fi) % 6, x, y, sc * 0.5, b.dir, 0, 1, 1, 1, null, true); ctx.restore();
  }
  // كرة الطاقة الكبيرة عند الكف
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; drawFrame(`${who}_energy_ball`, 4, b.x, b.y, sc * (0.5 + 0.06 * Math.sin(age * 60)), 1, age * 4, 1, 1, 1, null, true); ctx.restore();
}
function drawParticles() {
  for (const a of particles) {
    ctx.save(); ctx.globalAlpha = clamp(a.life / a.max, 0, 1);
    if (a.kind === 'star') star(a.x, a.y, a.size, a.color);
    else if (a.kind === 'chip') { ctx.translate(a.x, a.y); ctx.rotate(a.life * 9); ctx.fillStyle = a.color; ctx.fillRect(-a.size / 2, -a.size / 3, a.size, a.size * 0.66); }
    else ell(a.x, a.y, a.size, a.size, a.color);
    ctx.restore();
  }
  for (const f of floaters) { ctx.save(); ctx.globalAlpha = clamp(f.life * 2, 0, 1); text(f.t, f.x, f.y, 24, f.color, 'center', '#4c382a'); ctx.restore(); }
}

/* ---------- المشهد كاملاً ---------- */
function render() {
  if (!['play', 'pause', 'clear', 'over', 'question'].includes(phase)) return;
  ctx.clearRect(0, 0, W, H); ctx.save();
  if (shake > 0) ctx.translate(rand(-shake * 12, shake * 12), rand(-shake * 9, shake * 9));
  drawBackground();
  if (!roomClear) {
    for (const x of [29, W - 29]) { ctx.save(); ctx.globalAlpha = 0.6; fillR(x - 11, YMIN - 45, 22, YMAX - YMIN + 100, 8, '#f9cb5780', '#ffea88', 3); ctx.restore(); }
  } else { ctx.save(); ctx.translate(110 + Math.sin(sim * 5) * 7, 285); fillR(-77, -26, 154, 52, 18, '#163352', '#ffe16d', 3); text('امشِ ←', 0, 0, 26, '#ffec9c'); ctx.restore(); }
  for (const h of zones) {
    ctx.save();
    if (h.kind === 'beam') { const x0 = h.dir > 0 ? h.x : 0, w = h.dir > 0 ? W - h.x : h.x; ctx.globalAlpha = h.hit ? clamp(h.ttl * 3, 0, 0.8) : 0.38 + 0.18 * Math.sin(sim * 24); ctx.fillStyle = h.hit ? (h.col || '#58f4ff') : '#ff4d5e'; ctx.fillRect(x0, h.y - 36, w, 72); if (!h.hit) { ctx.strokeStyle = '#fff1a8'; ctx.lineWidth = 3; ctx.setLineDash([22, 14]); ctx.strokeRect(x0 + 2, h.y - 34, w - 4, 68); } }
    else { ctx.globalAlpha = h.kind === 'trap' ? 0.7 : clamp(h.ttl * 1.8, 0, 1); ctx.strokeStyle = h.kind === 'special' ? '#ffe579' : '#fd8270'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r * 0.46, 0, 0, Math.PI * 2); ctx.stroke(); ell(h.x, h.y, h.r, h.r * 0.46, h.kind === 'special' ? '#ffd76e30' : '#ff4d5e66'); }
    ctx.restore();
  }
  for (const e of enemies) if (e.boss && e.st === 'windup') { ctx.save(); ctx.globalAlpha = 0.5; ell(e.x, e.y, 170, 66, '#ff6f4b44', '#ffb381', 3); ctx.restore(); }
  const list = [
    ...props.filter((x) => x.hp > 0).map((o) => ({ y: o.y, fn: () => drawProp(o) })),
    ...items.map((o) => ({ y: o.y - 1, fn: () => drawItem(o) })),
    ...enemies.filter((e) => (e.hp > 0 || e.st === 'dead') && e.st !== 'wait').map((o) => ({ y: o.y, fn: () => drawEnemy(o) })),
    ...players.map((o) => ({ y: o.y + (o.dead ? -50 : 0), fn: () => drawHero(o) })),
  ];
  list.sort((a, b) => a.y - b.y).forEach((d) => d.fn());
  for (const s of shots) {
    if (s.type === 'web') { drawFrame('web_projectile', 2 + (Math.floor((sim - s.born) * 22) % 3), s.x, s.y, 0.2, 1, (sim - s.born) * 14, 1, 1, 1, '#bfefff', true); }
    else if (s.type === 'net') { ell(s.x, s.y - 32, 22, 15, '#c4fff777', '#eaffff', 2); for (let i = -1; i <= 1; i++) { line(s.x - 17, s.y - 32 + i * 8, s.x + 17, s.y - 32 + i * 8, '#efffff', 1.5); line(s.x + i * 9, s.y - 45, s.x + i * 9, s.y - 19, '#efffff', 1.5); } }
    else if (s.type === 'crate') drawFrame('crate_break', 0, s.x, s.y - 40, 61 / SEQ.crate_break.h0, 1, sim * 8, 1, 1, 1, null, true);
    else if (s.type === 'shard') { const d = Math.sign(s.vx); poly([[s.x - d * 18, s.y - 30], [s.x + d * 22, s.y - 18], [s.x - d * 18, s.y - 8]], '#c8f2ff', '#79c8ff', 2); }
    else { ctx.save(); ell(s.x, s.y - 18, 22, 18, (s.col || '#c9866e') + '44'); ell(s.x, s.y - 18, 16, 13, s.col || '#c9866e', s.col2 || '#f8c38c', 3); ctx.restore(); }
  }
  for (const b of beams) drawBeam(b);
  drawFxs(); drawParticles(); ctx.restore();
}
