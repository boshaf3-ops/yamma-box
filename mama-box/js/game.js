'use strict';
/* ===== منطق اللعبة: اللاعبون، الأعداء، البوسات، الضرب، الصناديق، القوى ===== */
const $ = (id) => document.getElementById(id);
const C = $('canvas'), ctx = C.getContext('2d');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rand = (a, b) => a + Math.random() * (b - a);
const choose = (a) => a[(Math.random() * a.length) | 0];
const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.4);
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/* ---------- الحفظ ---------- */
let progress = { unlocked: 1, keys: [], stars: {}, finished: false };
try { const d = JSON.parse(localStorage.getItem('mamasBox.v2') || 'null'); if (d && Number.isInteger(d.unlocked)) progress = { ...progress, ...d }; } catch (e) { /* بدون حفظ */ }
const save = () => { try { localStorage.setItem('mamasBox.v2', JSON.stringify(progress)); } catch (e) { /* بدون حفظ */ } };

/* ---------- الحالة ---------- */
let selected = 'shafi', mode = 1, level = 1, wave = 1, phase = 'menu';
let players = [], enemies = [], props = [], items = [], particles = [], floaters = [], shots = [], zones = [], beams = [];
let roomClear = false, score = 0, coins = 0, bestCombo = 0, boss = null, shieldQ = false, qRetry = 0;
let noticeUntil = 0, sceneShift = 0, shake = 0, sim = 0, freeze = 0, robotRide = false, muted = false;
let held = new Set(), pressed = new Set();
const touchData = [{ x: 0, y: 0, pressed: new Set() }, { x: 0, y: 0, pressed: new Set() }];
const padData = [{ x: 0, y: 0, pressed: new Set() }, { x: 0, y: 0, pressed: new Set() }]; // يد التحكم والجوال (pad.js)

/* ---------- الصوت (مؤثرات مولّدة بالكود) ---------- */
let audioCtx = null;
function ac() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); return audioCtx; } catch (e) { return null; } }
function beep(freq = 440, len = 0.07, type = 'sine', vol = 0.04, slide = 0.72) {
  if (muted) return; const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(a.destination); o.start(); o.stop(t + len);
}
function noise(len = 0.06, vol = 0.05, freq = 1800) {
  if (muted) return; const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * len), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
const sfx = {
  swing() { noise(0.05, 0.02, 2600); },
  hit() { noise(0.07, 0.06, 1500); beep(210, 0.07, 'square', 0.03); },
  heavy() { noise(0.12, 0.09, 700); beep(120, 0.14, 'square', 0.05); },
  crate() { noise(0.12, 0.06, 900); beep(180, 0.1, 'triangle', 0.04); },
  hurt() { beep(160, 0.16, 'sawtooth', 0.045); },
  coin() { beep(880, 0.06, 'square', 0.025, 1.4); setTimeout(() => beep(1320, 0.08, 'square', 0.02, 1), 55); },
  power() { [520, 660, 780, 1040].forEach((f, i) => setTimeout(() => beep(f, 0.1, 'triangle', 0.04, 1.1), i * 70)); },
  jump() { beep(380, 0.1, 'triangle', 0.025, 1.5); },
  roll() { noise(0.1, 0.03, 900); },
  ult() { [330, 440, 660, 990, 1320].forEach((f, i) => setTimeout(() => beep(f, 0.18, 'sawtooth', 0.04, 1.2), i * 90)); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.05, 1), i * 110)); },
};

/* ---------- الإدخال ---------- */
function movement(p) {
  const k = KEYS[p.slot], t = touchData[p.slot];
  const x = (held.has(k.right) ? 1 : 0) - (held.has(k.left) ? 1 : 0) + t.x + padData[p.slot].x;
  const y = (held.has(k.down) ? 1 : 0) - (held.has(k.up) ? 1 : 0) + t.y + padData[p.slot].y;
  const l = Math.max(1, Math.hypot(x, y));
  return { x: x / l, y: y / l };
}
function action(p, type) { return pressed.has(KEYS[p.slot][type]) || touchData[p.slot].pressed.has(type) || padData[p.slot].pressed.has(type); }

/* ---------- مؤثرات ---------- */
function burst(x, y, color, n = 12) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(35, 220);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 70, life: rand(0.27, 0.8), max: 0.8, color, size: rand(3, 9), kind: i % 4 === 0 ? 'star' : 'circle' });
  }
}
function chips(x, y, n = 10) { // شظايا خشب
  for (let i = 0; i < n; i++) particles.push({ x, y, vx: rand(-200, 200), vy: rand(-260, -60), life: rand(0.5, 0.9), max: 0.9, color: choose(['#c58a52', '#a56a3a', '#e5b27a']), size: rand(3, 7), kind: 'chip' });
}
function popText(x, y, t, color = '#ffdf70') { floaters.push({ x, y, t, color, life: 0.9 }); }
function notify(s, secs = 1.6) { $('notice').textContent = s; $('notice').classList.remove('hidden'); noticeUntil = sim + secs; }
function hitstop(t) { freeze = Math.max(freeze, t); }

/* ---------- اللاعب ---------- */
function makePlayer(who, slot) {
  return {
    who, slot, x: 900 - slot * 115, y: 540 + slot * 36, z: 0, vz: 0, facing: -1,
    hp: TUNE.hearts, maxHp: TUNE.hearts, lives: TUNE.lives, energy: 0, charge: 0,
    form: null, formTime: 0, formHits: 0,
    atk: null, chain: 0, chainT: 0, buffer: false,
    walkPh: 0, moving: false, moveT: 0, hurtT: 0, inv: 0,
    rollT: 0, rollCD: 0, rollDx: 0, rollDy: 0,
    combo: 0, comboT: 0, dead: false, downT: 0, revive: 0,
    jump2: false, swing: null, slam: false, ult: null, landT: 0,
    heldProp: null, habitCD: 0, specialPending: 0,
  };
}
/* نبضة النجوم: مراحل متتابعة، كل مرحلة تسلسل رسم جاهز (الشحن ← تغير الشعر ← الصعود ← قبض الكف ← الإطلاق ← فتح الكف ← عودة الشعر ← الهبوط) */
const ULT_DEF = [['ultimate_charge'], ['ultimate_hair_transform'], ['ultimate_rise'], ['ultimate_hand_clench'], ['ultimate_fire'], ['ultimate_hold', 0.62, 'ultimate_hand_clench'], ['ultimate_hair_return'], ['ultimate_land']];
const ULT_T = (() => { let t = 0; return ULT_DEF.map(([n, fixed, seq]) => { const d = fixed || seqDur('shafi_' + n, TUNE.ultSpeed); const o = { n, seq: seq || n, t0: t, d }; t += d; return o; }); })();
const ULT_TOTAL = ULT_T[ULT_T.length - 1].t0 + ULT_T[ULT_T.length - 1].d;
const ULT_I = Object.fromEntries(ULT_T.map((x, i) => [x.n, i]));
const ultPhase = (t) => { let i = 0; while (i < ULT_T.length - 1 && t >= ULT_T[i].t0 + ULT_T[i].d) i++; const ph = ULT_T[i]; return { i, n: ph.n, seq: ph.seq, u: clamp((t - ph.t0) / ph.d, 0, 1), t: t - ph.t0 }; };

function addHit(p) {
  p.combo++; p.comboT = 1.8; bestCombo = Math.max(bestCombo, p.combo);
  score += 25 + Math.min(150, p.combo * 5); p.energy = clamp(p.energy + 13, 0, 100);
}
function removeForm(p) { if (p.form) { if (p.form === 'web') p.webOut = sim; burst(p.x, p.y - 55, '#e5f0ff', 18); p.form = null; p.formTime = 0; p.formHits = 0; } }
function hurt(p, dmg = 1, fromX = null) {
  if (p.dead || p.inv > 0 || p.rollT > 0 || p.ult) return;
  p.hp = Math.max(0, p.hp - dmg); p.inv = 1.25; p.hurtT = 0.34; p.atk = null; p.buffer = false; p.swing = null; p.slam = false;
  p.combo = 0; p.chain = 0; p.specialPending = 0; shake = 0.2; hitstop(0.06);
  if (fromX !== null) { p.knock = (p.x >= fromX ? 1 : -1) * 190; }
  burst(p.x, p.y - 35, '#fff', 10); sfx.hurt();
  if (p.form) { p.formHits++; if (p.formHits >= TUNE.formHits) removeForm(p); }
  if (p.hp <= 0) {
    p.dead = true; p.downT = 0; p.revive = 0; p.z = 0; p.vz = 0; removeForm(p);
    notify(players.length > 1 ? 'ساعد أخاك!' : 'حاول مجددًا', 1.7);
  }
}
function pickup(p, it) {
  const t = it.type;
  if (t === 'coin') { coins++; p.charge = Math.min(TUNE.ultCoins, p.charge + 1); score += 35; popText(p.x, p.y - 60, '+35'); sfx.coin(); if (p.charge === TUNE.ultCoins) notify('نبضة النجوم جاهزة! ⭐', 1.8); }
  else if (t === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 1); popText(p.x, p.y - 60, '♥', '#ff8580'); beep(620, 0.12); }
  else if (t === 'key') { score += 300; popText(p.x, p.y - 70, '+300'); beep(880, 0.15); }
  else {
    p.form = t; p.formTime = TUNE.formSeconds; p.formHits = 0; p.formAt = sim; p.webOut = 0;
    burst(p.x, p.y - 45, t === 'pizza' ? '#ff9345' : t === 'web' ? '#9eefff' : '#ffe160', 35);
    notify(t === 'pizza' ? 'قوة البيتزا! 🔥' : t === 'web' ? 'قوة الخيوط! 🕸' : 'القبضة العملاقة! ✊', 1.6); sfx.power();
  }
  burst(it.x, it.y - 18, '#ffdf80', 10); spawnFx('pickup_sparkle', it.x, it.y - 30, 80); it.used = true;
}

/* ---------- الهجوم: تجهيز، ثم لحظة الضربة، ثم استعادة ---------- */
const STRIKE_AT = { jab: 3, cross: 3, kick: 3, dash_attack: 2, air_kick: 2, throw: 2, ground_slam: 3 };
/* وصف الهجوم: التسلسل، نطاق الإطارات، وإطار الضربة (si) */
function atkSpec(p, type, chain, thrown) {
  const w = p.who + '_';
  if (p.form === 'web') {
    if (type === 'dash') return { seq: w + 'web_air_dash_shot', f0: 0, f1: 4, si: 2 };
    if (type === 'jump') return { seq: w + 'web_air_dash_shot', f0: 4, f1: 8, si: 6 };
    return { seq: w + 'web_web_shot', f0: 0, f1: 8, si: 3 };
  }
  if (p.form === 'pizza' && type === 'normal' && !thrown) return { seq: w + 'pizza_fire_fist', f0: 0, f1: 8, si: 3 };
  const base = thrown ? 'throw' : type === 'jump' ? 'air_kick' : type === 'dash' ? 'dash_attack' : ['jab', 'cross', 'kick'][chain - 1];
  const n = w + (p.form ? p.form + '_' : '') + base, seq = SEQ[n] ? n : w + base;
  return { seq, f0: 0, f1: SEQ[seq].frames.length, si: STRIKE_AT[base] || 3 };
}
function attackTimes(p, type, chain, thrown) {
  const sp = atkSpec(p, type, chain, thrown), fr = SEQ[sp.seq].frames;
  const k = TUNE.atkSpeed * (p.form === 'giant' ? 1.25 : 1) / 1000, sum = (a, b) => fr.slice(a, b).reduce((x, f) => x + f.d, 0) * k;
  return { wind: sum(sp.f0, sp.si), strike: sum(sp.si, Math.min(sp.f1, sp.si + 2)), rec: sum(Math.min(sp.f1, sp.si + 2), sp.f1), ...sp };
}
function startAttack(p) {
  if (p.dead || p.rollT > 0 || p.hurtT > 0.1 || p.swing || p.ult) return;
  if (p.atk) { if (p.atk.t > (p.atk.wind + p.atk.strike) * 0.5) p.buffer = true; return; }
  p.buffer = false;
  p.chain = p.chainT > 0 ? (p.chain % 3) + 1 : 1;
  const type = p.z > 15 ? 'jump' : p.moveT > 0.5 ? 'dash' : 'normal';
  const thrown = !!(p.heldProp && p.form === 'giant');
  const tm = attackTimes(p, type, p.chain, thrown);
  p.atk = { chain: p.chain, type, thrown, ...tm, dur: tm.wind + tm.strike + tm.rec, t: 0, done: false };
  p.chainT = p.atk.dur + TUNE.comboWindow;
  sfx.swing();
}
function reachOf(p, a) { return p.form === 'giant' ? 153 : p.form === 'pizza' && a.type === 'normal' ? 128 : a.type === 'dash' ? 137 : a.type === 'jump' ? 125 : a.chain === 3 ? 118 : 108; }
function resolveStrike(p) {
  const a = p.atk; a.done = true;
  if (p.heldProp) { p.heldProp = null; shots.push({ x: p.x + p.facing * 65, y: p.y, vx: p.facing * 720, life: 0.9, type: 'crate', owner: p }); sfx.heavy(); return; }
  if (p.form === 'giant' && p.z < 8) {
    const pr = props.find((b) => b.hp > 0 && dist(p, b) < 90 && p.facing * (b.x - p.x) > -15);
    if (pr) { p.heldProp = pr.type; pr.hp = 0; chips(pr.x, pr.y - 30, 10); notify('ارمِ الصندوق بالهجوم!', 1.2); return; }
  }
  if (p.form === 'web') { // قذف كرة الخيوط: قذيفة واحدة من المعصم
    const hp = ultPalm(p);
    shots.push({ x: hp.x, y: hp.y, gy: p.y, vx: p.facing * 760, life: 920 / 760, type: 'web', owner: p, born: sim }); sfx.swing(); return;
  }
  const heavy = a.chain === 3 || a.type !== 'normal' || p.form === 'giant';
  const fire = p.form === 'pizza' && a.type === 'normal';
  let dmg = p.form === 'giant' ? 5 : heavy ? 3 : 2; if (p.form === 'pizza') dmg += 1;
  const reach = reachOf(p, a); let hit = false;
  for (const e of enemies) {
    if (e.hp <= 0 || e.st === 'wait' || e.st === 'enter') continue;
    const dx = (e.x - p.x) * p.facing;
    if (dx > -24 && dx < reach + (e.boss ? 65 : 0) && Math.abs(e.y - p.y) < 51 + (e.boss ? 28 : 0)) {
      if (hitEnemy(e, p, fire ? (e.boss ? 5 : 999) : dmg, { launch: (heavy || fire) && !e.boss, knock: heavy || fire ? 255 : 85, pull: false, force: fire && !e.boss })) {
        if (fire) spawnFx('fire_impact', e.x - p.facing * 10, e.y - (e.boss ? 90 : 55), 120);
        hit = true; burst(p.x + p.facing * Math.min(reach, Math.max(48, dx)), p.y - (p.form === 'giant' ? 100 : 76) - p.z, heavy ? '#ffe76e' : '#fff2b9', heavy ? 15 : 8);
      }
    }
  }
  for (const b of props) if (b.hp > 0 && (b.x - p.x) * p.facing > -24 && (b.x - p.x) * p.facing < reach + 22 && Math.abs(p.y - b.y) < 50) { breakProp(b); hit = true; }
  if (hit) { shake = Math.max(shake, heavy ? 0.16 : 0.07); hitstop(heavy ? 0.085 : 0.045); heavy ? sfx.heavy() : sfx.hit(); }
}
function updateAttack(p, dt) {
  const a = p.atk; if (!a) return;
  a.t += dt;
  if (a.type === 'dash' && a.t < a.wind + a.strike) p.x = clamp(p.x + p.facing * 330 * dt, 55, W - 55);
  if (!a.done && a.t >= a.wind) resolveStrike(p);
  if (a.t >= a.dur) {
    p.atk = null;
    if (p.buffer) { p.buffer = false; startAttack(p); }
  }
}

/* ---------- القفز والمراوغة والقوى ---------- */
function jump(p) {
  if (p.dead || p.rollT > 0 || p.ult || p.hurtT > 0.1) return;
  if (p.swing) return;
  if (p.z <= 0 && p.vz <= 0) { p.vz = p.form === 'giant' ? 360 : TUNE.jumpV; p.jump2 = false; p.air2 = 0; p.atk = null; p.buffer = false; sfx.jump(); return; }
  if (p.jump2) return;
  if (p.form === 'web') { // تأرجح بخيط مثبت في نقطة ثابتة من الغرفة (لا تتحرك مع اللاعب)
    p.jump2 = true; p.atk = null; p.vz = 0;
    const dir = p.facing, z0 = Math.max(p.z, 20), ax = clamp(p.x + dir * 150, 40, W - 40), az = z0 + 170, L = Math.hypot(p.x - ax, az - z0);
    p.swing = { t: 0, dur: 0.78, ax, az, y0: p.y, L, th: Math.atan2(p.x - ax, az - z0), om: dir * 1.6, dir, hit: new Set() };
    p.inv = Math.max(p.inv, 0.8); spawnFx('silk_anchor_latch', ax, p.y - az, 80, 1, { ground: false }); beep(700, 0.12, 'triangle', 0.03, 1.4);
  } else if (p.form === 'giant') { p.jump2 = true; p.slam = true; p.vz = -760; p.atk = null; p.slamAt = sim; }
  else { // قفزة ثانية في الهواء: شقلبة للبطل العادي
    p.jump2 = true; p.air2 = sim; p.atk = null; p.buffer = false; p.vz = TUNE.jumpV * 0.9; sfx.jump(); spawnFx('air_ring', p.x, p.y - p.z - 20, 70);
  }
}
function updateSwing(p, dt) {
  const s = p.swing; s.t += dt;
  const sub = 3; for (let i = 0; i < sub; i++) { s.om += -(3000 / s.L) * Math.sin(s.th) * (dt / sub); s.th += s.om * (dt / sub); }
  p.x = clamp(s.ax + s.L * Math.sin(s.th), 50, W - 50); p.z = Math.max(0, s.az - s.L * Math.cos(s.th)); p.vz = 0; p.facing = s.dir;
  for (const e of enemies) {
    if (e.hp <= 0 || s.hit.has(e) || e.st === 'wait' || e.st === 'enter' || e.st === 'cocoon') continue;
    if (Math.abs(e.x - p.x) < 62 && Math.abs(e.y - p.y) < 58) { s.hit.add(e); hitEnemy(e, p, 4, { launch: !e.boss, knock: 230 }); }
  }
  if (s.t >= s.dur || p.z <= 0) { // إفلات بسرعة مماسية
    const vx = s.L * s.om * Math.cos(s.th), vz = s.L * s.om * Math.sin(s.th);
    p.knock = vx * 0.8; p.vz = clamp(vz, -150, 380); p.swing = null;
  }
}
function roll(p, m) {
  if (p.dead || p.rollCD > 0 || p.z > 5 || p.ult || p.swing || p.hurtT > 0.1) return;
  let x = m.x, y = m.y; if (Math.hypot(x, y) < 0.2) { x = p.facing; y = 0; }
  p.rollT = 0.4; p.rollCD = 0.8; p.inv = Math.max(p.inv, 0.42); p.rollDx = x; p.rollDy = y; p.atk = null; p.buffer = false;
  burst(p.x, p.y - 12, '#e4e9ed', 9); sfx.roll(); spawnFx('run_dust', p.x - p.facing * 20, p.y, 70, p.facing);
}

/* ---------- نبضة النجوم: شعاع يعبر الغرفة بعد جمع ٢٠ نجمة ---------- */
function startUlt(p) {
  if (p.dead || p.ult || p.charge < TUNE.ultCoins || p.rollT > 0 || p.hurtT > 0.1 || phase !== 'play') return;
  p.charge = 0; p.ult = { t: 0, fired: false, z0: p.z }; p.atk = null; p.buffer = false; p.swing = null; p.slam = false; p.vz = 0;
  p.inv = Math.max(p.inv, ULT_TOTAL + 0.3); sfx.ult(); shake = 0.12;
}
function updateUlt(p, dt) {
  const u = p.ult; u.t += dt;
  const ph = ultPhase(u.t);
  if (ph.i < ULT_I.ultimate_rise) p.z = u.z0;
  else if (ph.i === ULT_I.ultimate_rise) p.z = u.z0 + (85 - u.z0) * ease(ph.u);
  else if (ph.i < ULT_I.ultimate_hair_return) p.z = 85;
  else if (ph.i === ULT_I.ultimate_hair_return) p.z = 85 * (1 - ease(ph.u));
  else p.z = 0;
  if (!u.fired && (ph.i > ULT_I.ultimate_fire || (ph.i === ULT_I.ultimate_fire && ph.t >= 0.07 * TUNE.ultSpeed))) { u.fired = true; ultFire(p); }
  if (u.t >= ULT_TOTAL) { p.ult = null; p.z = 0; p.vz = 0; p.inv = Math.max(p.inv, 0.6); }
}
function ultFire(p) {
  const fxName = HEROES[p.who].fx, palm = ultPalm(p);
  beams.push({ x: palm.x, y: palm.y, dir: p.facing, born: sim, life: 0.9, fx: fxName, owner: p });
  shake = 0.35; hitstop(0.08);
  let count = 0;
  for (const e of enemies) {
    if (e.hp <= 0 || e.st === 'wait' || e.st === 'enter') continue;
    if ((e.x - p.x) * p.facing < -20) continue;
    if (e.boss) {
      if (e.shield) { popText(e.x, e.y - 160, '🛡️'); continue; }
      hitEnemy(e, p, 16, { ult: true }); e.stT = Math.max(e.stT, 0.8); count++;
    } else { hitEnemy(e, p, 10, { launch: true, knock: 320, ult: true }); count++; }
  }
  for (const b of props) if (b.hp > 0 && (b.x - p.x) * p.facing > -20) { breakProp(b); breakProp(b); }
  if (count) notify('نبضة النجوم! ' + count + ' ✨', 1.4);
}

/* ---------- القوة الأخوية والعادات ---------- */
function queueSpecial(p) {
  if (p.dead || p.energy < 99) return;
  p.specialPending = sim + 0.26;
  const q = players.find((x) => x !== p && !x.dead && x.energy >= 99 && x.specialPending > sim);
  if (q) { p.specialPending = q.specialPending = 0; p.energy = q.energy = 0; notify('القوة الأخوية!', 1.5); specialEffect(p, true, q); }
}
function specialEffect(p, combined = false, q = null) {
  const rad = combined ? 560 : 265;
  if (combined) burst((p.x + q.x) / 2, (p.y + q.y) / 2 - 45, '#fff0a0', 55);
  burst(p.x, p.y - 45, '#ffdb5c', 45);
  zones.push({ x: p.x, y: p.y, r: rad, ttl: 0.5, kind: 'special' });
  p.inv = Math.max(p.inv, 0.9); shake = 0.4; sfx.power();
  for (const e of enemies) {
    if (e.hp > 0 && e.st !== 'wait' && e.st !== 'enter' && (combined || dist(p, e) < rad)) {
      if (!e.boss) hitEnemy(e, p, 999, { launch: true, knock: 240, force: true });
      else { hitEnemy(e, p, combined ? 24 : 13, { force: true }); e.stT = Math.max(e.stT, 1.4); e.st = 'stun'; }
    }
  }
  for (const b of props) if (b.hp > 0 && (combined || dist(p, b) < rad)) { breakProp(b); breakProp(b); }
  p.energy = 0;
}
function habitAid(p) {
  if (!boss || boss.hp <= 0 || boss.shield) return;
  boss.stT = Math.max(boss.stT, 2.6); boss.st = 'stun'; hitEnemy(boss, p, 7, { force: true });
  burst(boss.x, boss.y - 65, ['#d8faff', '#d6f9ff', '#b5d2ff', '#ffa9dc'][level / 2 - 1] || '#fff', 30);
  notify(LEVELS[level - 1].habit, 1.3); p.habitCD = 7;
}

/* ---------- تحديث اللاعب ---------- */
function updatePlayer(p, dt) {
  p.inv = Math.max(0, p.inv - dt); p.hurtT = Math.max(0, p.hurtT - dt); p.rollCD = Math.max(0, p.rollCD - dt);
  p.chainT = Math.max(0, p.chainT - dt); p.habitCD = Math.max(0, p.habitCD - dt); p.landT = Math.max(0, p.landT - dt);
  p.comboT -= dt; if (p.comboT <= 0) p.combo = 0;
  if (p.knock) { p.x = clamp(p.x + p.knock * dt, 48, W - 48); p.knock *= Math.pow(0.002, dt); if (Math.abs(p.knock) < 8) p.knock = 0; }
  if (p.dead) { reviveLogic(p, dt); return; }
  if (p.ult) { updateUlt(p, dt); return; }
  if (p.form) { p.formTime -= dt; if (p.formTime <= 0) removeForm(p); }
  const m = movement(p), moving = Math.hypot(m.x, m.y) > 0.1;
  p.moving = moving && p.hurtT <= 0; p.moveT = p.moving ? p.moveT + dt : 0;
  const locked = p.atk || p.rollT > 0 || p.swing || p.hurtT > 0.12;
  if (!locked && Math.abs(m.x) > 0.12) p.facing = Math.sign(m.x);
  let speed = (p.form === 'giant' ? TUNE.giantSpeed : TUNE.walkSpeed) * (p.moveT > 0.5 ? TUNE.runSpeed : 1);
  if (robotRide) speed *= 1.28;
  if (p.rollT > 0) { p.rollT -= dt; p.x += p.rollDx * 490 * dt; p.y += p.rollDy * 360 * dt; }
  else if (p.swing) updateSwing(p, dt);
  else if (p.hurtT <= 0.1) {
    const k = p.atk ? 0.22 : 1;
    p.x += m.x * speed * dt * k; p.y += m.y * speed * 0.95 * dt * k;
    if (p.moving && p.z <= 0) p.walkPh += (speed * k * dt) / (p.form === 'giant' ? 46 : 34);
  }
  updateAttack(p, dt);
  if (action(p, 'jump')) jump(p);
  if (action(p, 'roll')) roll(p, m);
  if (action(p, 'attack')) startAttack(p);
  if (action(p, 'ult')) startUlt(p);
  if (action(p, 'special')) {
    if (p.energy >= 99) queueSpecial(p);
    else if (boss && boss.st === 'stun' && !p.habitCD && dist(p, boss) < 225) habitAid(p);
    else if (progress.keys.length && p.energy >= 35) {
      p.energy -= 35; const k = progress.keys[(wave - 1) % progress.keys.length];
      burst(p.x, p.y - 45, ['#d4f6ff', '#baffff', '#b4bbff', '#ffaada'][k], 24); notify(HABIT_NAMES[k], 1.1);
      for (const e of enemies) if (e.hp > 0 && dist(p, e) < 135) { hitEnemy(e, p, k === 1 ? 7 : 4, { knock: 80 }); if (k === 2 && !e.boss) { e.st = 'hurt'; e.stT = 2; } }
      if (k === 3) p.inv = 3;
    }
  }
  if (p.specialPending && p.specialPending <= sim) { p.specialPending = 0; specialEffect(p); }
  // الفيزياء العمودية
  if (!p.swing && (p.z > 0 || p.vz !== 0)) {
    p.z += p.vz * dt; p.vz -= TUNE.gravity * dt;
    if (p.z <= 0) {
      p.z = 0;
      if (p.vz < -200) { p.landT = 0.09; spawnFx('landing_dust', p.x, p.y, 70); }
      p.vz = 0;
      if (p.slam) {
        p.slam = false; p.slamLand = sim; spawnFx('giant_shockwave', p.x, p.y, 150); shake = 0.3; hitstop(0.07); zones.push({ x: p.x, y: p.y, r: 185, ttl: 0.42, kind: 'special' }); burst(p.x, p.y - 8, '#ffdc6a', 24);
        for (const e of enemies) if (e.hp > 0 && e.st !== 'wait' && e.st !== 'enter' && dist(p, e) < 185) hitEnemy(e, p, 7, { launch: !e.boss, knock: 200 });
        for (const b of props) if (b.hp > 0 && dist(p, b) < 160) { breakProp(b); breakProp(b); }
      }
    }
  }
  p.x = clamp(p.x, roomClear ? 18 : 48, W - 48); p.y = clamp(p.y, YMIN, YMAX);
  for (const it of items) if (!it.used && it.t > 0.25 && dist(p, it) < 52 && p.z < 45) pickup(p, it);
}
function reviveLogic(p, dt) {
  p.downT += dt;
  const helper = players.find((q) => q !== p && !q.dead && dist(p, q) < 74);
  if (helper && p.downT < 8) {
    p.revive += dt;
    if (p.revive >= 3) { p.dead = false; p.hp = 2; p.inv = 2; p.revive = 0; p.downT = 0; burst(p.x, p.y - 40, '#ecff98', 20); notify('معًا أقوى!'); beep(760, 0.12); }
  } else p.revive = Math.max(0, p.revive - dt * 0.4);
  if (p.dead && p.lives > 0 && p.downT > (helper ? 8 : players.length > 1 ? 7 : 1.7)) {
    p.lives--;
    if (p.lives > 0) { p.dead = false; p.hp = p.maxHp; p.inv = 2.5; p.downT = 0; p.x = clamp(p.x, 140, W - 140); notify('فرصة جديدة!'); }
    else { p.hp = 0; p.downT = 8; }
  }
}

/* ---------- الأعداء ---------- */
function spawnEnemy(kind, i, total) {
  const d = ENEMY[kind], side = i % 2 === 0 ? -1 : 1;
  const hp = d.hp + Math.floor(level / 4) + (players.length > 1 ? 1 : 0);
  enemies.push({
    kind, boss: false, hp, maxHp: hp, x: side < 0 ? -70 : W + 70, y: rand(YMIN + 20, YMAX - 10), z: 0, vx: 0, vy: 0, vz: 0,
    st: 'wait', stT: i * 0.5 + 0.2, cd: rand(0.8, 2), flash: 0, facing: side < 0 ? 1 : -1, slot: side, slotDx: 95 + rand(0, 55), slotDy: rand(-35, 35),
    walkPh: rand(0, 6), burn: 0, burnT: 0, alpha: 1, lungeT: 0, hurtAnim: 0, struck: false,
  });
}
function makeBoss(kind) {
  const hp = Math.round((38 + level * 7) * (players.length > 1 ? 1.5 : 1));
  return {
    kind, boss: true, hp, maxHp: hp, x: 220, y: 545, z: 0, vx: 0, vy: 0, vz: 0, st: 'move', stT: 0, cd: 2.2, flash: 0, facing: 1,
    pi: 0, round: 1, cnt: 0, an: 1, move: null, shield: false, asked: false, walkPh: 0, burn: 0, burnT: 0, alpha: 1, hurtAnim: 0,
  };
}
const tokensUsed = () => enemies.filter((e) => !e.boss && e.hp > 0 && (e.st === 'windup' || e.st === 'attack')).length;
const tokenMax = () => (players.length > 1 ? TUNE.maxAttackersDuo : TUNE.maxAttackersSolo);

function hitEnemy(e, p, dmg, o = {}) {
  if (e.hp <= 0) return false;
  if (e.st === 'cocoon' || e.st === 'transform') return false;
  if (!o.force && (e.st === 'down' || e.st === 'getup')) return false;
  if (e.boss) {
    if (e.shield) return false;
    dmg *= e.st === 'stun' ? 1.3 : TUNE.bossArmor;
  }
  e.hp = Math.max(0, e.hp - dmg); e.flash = 0.14;
  if (e.boss && level === 9 && e.round === 2 && !e.asked && e.hp < e.maxHp * 0.27) { e.hp = e.maxHp * 0.27; e.shield = true; e.st = 'stun'; e.stT = 0; }
  const dir = e.x >= p.x ? 1 : -1;
  burst(e.x, e.y - (e.boss ? 75 : 35), '#fff3a0', 8); addHit(p); spawnFx('hit_sparks', e.x - (e.x >= p.x ? 14 : -14), e.y - (e.boss ? 90 : 55) - rand(0, 14), o.launch || o.ult ? 120 : 82);
  if (p.form === 'pizza') { e.burn = Math.max(e.burn, 2.7); e.burnT = 0.5; }
  if (e.hp <= 0) { if (e.boss && e.round === 1) startPhase2(e); else killEnemy(e, p); return true; }
  if (!e.boss) {
    e.struck = true; e.atkFx = false;
    if (o.launch) { e.st = 'down'; e.stT = 0; e.vz = 340; e.vx = dir * (o.knock || 240); e.vy = rand(-30, 30); e.landed = false; }
    else { e.st = 'hurt'; e.stT = 0.24; e.vx = dir * (o.knock || 85); e.lungeT = 0; }
  } else { e.vx = dir * 30; }
  return true;
}
function killEnemy(e, p) {
  burst(e.x, e.y - (e.boss ? 60 : 28), e.boss ? '#ffe062' : '#bdeafa', e.boss ? 45 : 21);
  score += e.boss ? 1300 : 150; popText(e.x, e.y - 55, e.boss ? '+1300' : '+150');
  e.dying = e.boss ? 1.15 : 0.62; e.st = 'dead'; if (!e.boss) spawnFx('enemy_smoke', e.x, e.y - 10, 90);
  if (e.boss) { shake = 0.5; hitstop(0.18); sfx.win(); if ([2, 4, 6, 8].includes(level)) dropItem(e.x, e.y, 'key'); for (const m of enemies) if (!m.boss && m.hp > 0) { m.hp = 0; m.dying = 0.5; m.st = 'dead'; spawnFx('enemy_smoke', m.x, m.y - 10, 90); } }
  else { dropItem(e.x, e.y, Math.random() < 0.16 ? 'heart' : 'coin'); sfx.heavy(); }
}
function dropItem(x, y, type) { items.push({ x: clamp(x, 55, W - 55), y: clamp(y, YMIN + 5, YMAX - 5), type, age: 0, t: 0, z: 40, vz: 220 }); }

function updateEnemy(e, dt) {
  if (e.st === 'dead') { e.dying -= dt; return; }
  if (e.hp <= 0) return;
  e.flash = Math.max(0, e.flash - dt);
  if (e.burn > 0) { e.burn -= dt; e.burnT -= dt; if (e.burnT <= 0) { e.burnT = 0.65; e.hp = Math.max(e.boss ? 1 : 0, e.hp - 0.6); e.flash = 0.08; burst(e.x, e.y - 30, '#ff9d58', 2); if (e.hp <= 0) { killEnemy(e, players[0]); return; } } }
  const active = players.filter((q) => !q.dead);
  const target = active.reduce((a, b) => (!a || dist(e, b) < dist(e, a) ? b : a), null);
  if (e.boss) { updateBoss(e, target, dt); return; }
  // حركة الدفع
  e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= Math.pow(0.06, dt); e.vy *= Math.pow(0.06, dt);
  const d = ENEMY[e.kind];
  switch (e.st) {
    case 'wait': e.stT -= dt; if (e.stT <= 0) e.st = 'enter'; return;
    case 'enter': { const to = e.x < W / 2 ? 1 : -1; e.x += to * 230 * dt; e.walkPh += dt * 6; if (e.x > 45 && e.x < W - 45) e.st = 'move'; return; }
    case 'hurt': e.stT -= dt; if (e.stT <= 0) { e.st = 'move'; e.cd = Math.min(e.cd, rand(0.3, 0.9)); } bumpOthers(e, dt); return;
    case 'down':
      e.z += e.vz * dt; e.vz -= 1300 * dt;
      if (e.z <= 0) {
        e.z = 0;
        if (!e.landed) { e.landed = true; e.vz = 0; e.vx *= 0.35; shake = Math.max(shake, 0.06); // ضربة السقوط تصيب من حوله
          for (const q of enemies) if (q !== e && !q.boss && q.hp > 0 && q.st !== 'down' && q.st !== 'getup' && q.st !== 'wait' && q.st !== 'enter' && dist(e, q) < 52) { q.hp = Math.max(0, q.hp - 1); q.st = 'hurt'; q.stT = 0.3; q.vx = (q.x > e.x ? 1 : -1) * 140; if (q.hp <= 0) killEnemy(q, players[0]); } }
        e.stT += dt; if (e.stT > 0.75) { e.st = 'getup'; e.stT = 0.4; }
      }
      e.x = clamp(e.x, 20, W - 20); e.y = clamp(e.y, YMIN, YMAX); return;
    case 'getup': e.stT -= dt; if (e.stT <= 0) { e.st = 'move'; e.cd = rand(0.4, 1.2); } return;
    case 'cocoon': e.cocT += dt; if (e.cocT >= 3) { e.st = 'move'; e.web = 0; e.cd = rand(0.5, 1.1); burst(e.x, e.y - 40, '#e8f6ff', 12); } return;
    default: break;
  }
  if (!target) return;
  e.x = clamp(e.x, 38, W - 38); e.y = clamp(e.y, YMIN, YMAX);
  const dx = target.x - e.x, dy = target.y - e.y, ax = Math.abs(dx);
  if (e.st === 'windup') {
    e.stT -= dt;
    if (d.kind === 'blink') e.alpha = 0.35 + 0.35 * Math.abs(Math.sin(sim * 30));
    if (e.stT <= 0) enemyStrike(e, d, target);
    return;
  }
  if (e.st === 'attack') {
    e.stT -= dt;
    if (e.lungeT > 0) { e.lungeT -= dt; e.x = clamp(e.x + e.facing * 380 * dt, 45, W - 45); for (const q of active) if (dist(e, q) < 74 && q.z < 30) hurt(q, 1, e.x); }
    if (e.stT <= 0) { e.st = 'recover'; e.stT = d.rec; e.alpha = 1; }
    return;
  }
  if (e.st === 'recover') { e.stT -= dt; if (e.stT <= 0) { e.st = 'move'; e.cd = rand(1.3, 2.5); } return; }
  // st === 'move'
  e.cd -= dt; e.facing = dx >= 0 ? 1 : -1;
  const wantAttack = e.cd <= 0 && tokensUsed() < tokenMax();
  let tx, ty;
  if (d.kind === 'shard') { tx = target.x - Math.sign(dx || 1) * 300; ty = target.y + e.slotDy; }
  else if (wantAttack) { tx = target.x - Math.sign(dx || e.slot) * d.reach * 0.7; ty = target.y; }
  else { tx = target.x + e.slot * (e.slotDx + 40); ty = target.y + e.slotDy; }
  tx = clamp(tx, 50, W - 50); ty = clamp(ty, YMIN, YMAX);
  const mx = tx - e.x, my = ty - e.y, md = Math.hypot(mx, my * 1.3);
  const lvlSpeed = d.spd + level * 4;
  if (md > 10) { e.x += (mx / md) * lvlSpeed * dt; e.y += (my / md) * lvlSpeed * 0.8 * dt; e.walkPh += dt * 7; }
  bumpOthers(e, dt);
  const inReach = d.kind === 'shard' ? (ax > 150 && ax < 420 && Math.abs(dy) < 70) : (ax < d.reach * 0.95 && Math.abs(dy) < 44);
  if (wantAttack && inReach && target.z < 40) {
    if (d.kind === 'lunge' && ax > d.reach) return;
    e.st = 'windup'; e.stT = d.wind; e.facing = dx >= 0 ? 1 : -1;
  }
}
function bumpOthers(e, dt) {
  for (const q of enemies) {
    if (q !== e && q.hp > 0 && q.st !== 'wait' && q.st !== 'enter' && q.st !== 'down' && q.st !== 'dead' && dist(e, q) < 40) {
      const dd = Math.max(1, Math.hypot(e.x - q.x, e.y - q.y));
      e.x += ((e.x - q.x) / dd) * 30 * dt; e.y += ((e.y - q.y) / dd) * 20 * dt;
    }
  }
}
function enemyStrike(e, d, target) {
  const active = players.filter((q) => !q.dead);
  e.st = 'attack'; e.alpha = 1; e.stT = 0.22; e.cd = rand(1.4, 2.6);
  const front = (q) => (q.x - e.x) * e.facing > -18 && Math.abs(q.y - e.y) < 46 && q.z < 32;
  if (d.kind === 'melee' || d.kind === 'swing') {
    const reach = d.reach + (d.kind === 'swing' ? 10 : 0);
    for (const q of active) if (front(q) && Math.abs(q.x - e.x) < reach) hurt(q, 1, e.x);
    burst(e.x + e.facing * 55, e.y - 40, '#eccc9d', 6);
  } else if (d.kind === 'lunge') { e.lungeT = 0.3; e.stT = 0.32; sfx.swing(); }
  else if (d.kind === 'shard') { shots.push({ x: e.x + e.facing * 40, y: e.y, vx: e.facing * 330, life: 2.2, type: 'shard', owner: e }); beep(900, 0.1, 'triangle', 0.03, 0.6); }
  else if (d.kind === 'blink') {
    e.x = clamp(target.x - target.facing * 78, 50, W - 50); e.y = clamp(target.y + rand(-12, 12), YMIN, YMAX); e.facing = target.x >= e.x ? 1 : -1;
    burst(e.x, e.y - 40, '#58f4ff', 14);
    for (const q of active) if (front(q) && Math.abs(q.x - e.x) < d.reach + 14) hurt(q, 1, e.x);
  } else if (d.kind === 'burst') {
    zones.push({ x: e.x, y: e.y, r: 95, ttl: 0.4, kind: 'burst' });
    for (const q of active) if (dist(q, e) < 95 && q.z < 32) hurt(q, 1, e.x);
    burst(e.x, e.y - 30, '#9bd86a', 14); shake = Math.max(shake, 0.06);
  }
}

/* ---------- البوسات ---------- */
const bossDmg = (b) => (b.round === 2 ? 2 : 1);
function startPhase2(b) {
  b.round = 2; b.hp = b.maxHp = Math.round(b.maxHp * 1.35); b.st = 'transform'; b.stT = b._trDur = seqDur(b.kind + '_p2_transform');
  b.cnt = 0; b.pi = 0; b.move = null; b.shield = false; b.flash = 0.2; zones = []; shots = shots.filter((s) => s.type !== 'boss');
  shake = 0.5; hitstop(0.12); burst(b.x, b.y - 80, '#ffe062', 40); sfx.win(); notify('الراوند الثاني! 🔥', 2);
}
function bossSuper(b) {
  const T = 1.45, d = bossDmg(b), k = b.kind, def = BOSS[k];
  const trap = (x, y, r, delay = 0) => zones.push({ x, y, r, ttl: T + delay + 0.35, damageAt: 0.35, kind: 'trap', hit: false, dmg: d });
  if (k === 'slimeBoss' || k === 'king') { // أعمدة فخاخ وبينها مسار آمن
    const cols = [150, 310, 470, 630, 790, 950, 1110], safe = Math.floor(rand(0, cols.length));
    cols.forEach((x, i) => { if (i !== safe) [490, 555, 620].forEach((y) => trap(x, y, 80, k === 'king' ? (i % 2) * 0.55 : 0)); });
    notify('مسار آمن!', 1.2);
  } else if (k === 'wormBoss') { for (let i = 0; i < 10; i++) trap(rand(120, 1160), rand(470, 625), 68, i * 0.1); notify('مطر الحلوى!', 1.2); }
  else if (k === 'tvBoss') { const ys = [480, 545, 610], safe = Math.floor(rand(0, 3)); ys.forEach((y, i) => { if (i !== safe) zones.push({ x: 0, y, dir: 1, ttl: T + 0.4, damageAt: 0.4, kind: 'beam', hit: false, col: def.fan.col, dmg: d }); }); notify('اختر المسار المضيء!', 1.2); }
  else { for (let i = 0; i < 3; i++) trap(b.x, b.y, 170 + i * 130, i * 0.65); notify('اقفز أو تدحرج!', 1.2); }
  sfx.power();
}
function updateBoss(b, p, dt) {
  b.flash = Math.max(0, b.flash - dt);
  b.x += b.vx * dt; b.vx *= Math.pow(0.02, dt);
  if (!p) return;
  b.facing = p.x >= b.x ? 1 : -1;
  const def = BOSS[b.kind], r2 = b.round === 2;
  if (b.st === 'transform') { b.stT -= dt; if (b.stT <= 0) { b.st = 'move'; b.cd = 1.5; } return; }
  if (b.shield) { if (!shieldQ && sim >= qRetry) { shieldQ = true; phase = 'question'; modalOpen('question'); } return; }
  switch (b.st) {
    case 'stun': b.stT -= dt; if (b.stT <= 0) { b.st = 'move'; b.cd = r2 ? 0.9 : 1.3; } return;
    case 'windup': b.stT -= dt; if (b.stT <= 0) { if (b.move !== 'super') bossExecute(b, def, p); b.st = 'attack'; b.stT = b.move === 'super' ? 1.1 : 0.6; b.atkAt = sim; } return;
    case 'attack': b.stT -= dt; if (b.stT <= 0) { const sup = b.move === 'super'; b.st = 'stun'; b.stT = sup ? 3.8 : r2 ? 2.3 : 2.9; if (sup) b.cnt = 0; else b.cnt++; b.pi++; } return;
    default: break;
  }
  b.cd -= dt;
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy * 1.5), sp = r2 ? 1.35 : 1;
  if (d > 140) { b.x += (dx / d) * 56 * sp * dt; b.y += (dy / d) * 34 * sp * dt; b.walkPh += dt * 4 * sp; }
  b.x = clamp(b.x, 100, W - 100); b.y = clamp(b.y, YMIN + 45, YMAX);
  if (b.cd <= 0) {
    b.tgt = { x: p.x, y: p.y }; b.st = 'windup'; b.an = (b.pi % 3) + 1;
    if (b.cnt >= 5) { b.move = 'super'; b.stT = 1.45; b.an = 0; bossSuper(b); }
    else { b.move = def.moves[b.pi % 3]; b.stT = r2 ? 0.8 : 0.95; }
  }
}
function bossExecute(b, def, p) {
  const hurtIn = (q, r) => !q.dead && q.z < 35 && dist(q, b) < r;
  switch (b.move) {
    case 'slam':
      for (const q of players) if (hurtIn(q, 170)) hurt(q, bossDmg(b), b.x);
      zones.push({ x: b.x, y: b.y, r: 170, ttl: 0.5, kind: 'boss' }); burst(b.x, b.y - 25, '#f5b18e', 22); shake = 0.3; break;
    case 'fan': {
      const dir = p.x > b.x ? 1 : -1;
      for (let i = 0; i < def.fan.n; i++) shots.push({ x: b.x + dir * 60, y: clamp(b.y + (i - (def.fan.n - 1) / 2) * 30, YMIN, YMAX), vx: dir * (220 + i * 26), life: 2.4, type: 'boss', col: def.fan.col, col2: def.fan.col2, owner: b, dmg: bossDmg(b) });
      break;
    }
    case 'traps':
      for (const q of players) if (!q.dead) zones.push({ x: q.x, y: q.y, r: 78, ttl: 1.05, damageAt: 0.5, kind: 'trap', hit: false, dmg: bossDmg(b) });
      break;
    case 'beam': {
      const dir = p.x > b.x ? 1 : -1;
      zones.push({ x: b.x, y: b.tgt ? b.tgt.y : p.y, dir, ttl: 0.7, damageAt: 0.45, kind: 'beam', hit: false, col: def.fan.col, dmg: bossDmg(b) });
      break;
    }
    case 'summon': {
      const foes = LEVELS[level - 1].waves[0].filter((k) => k !== 'cat');
      const alive = enemies.filter((e) => !e.boss && e.hp > 0).length;
      for (let i = 0; i < 2 && alive + i < 4; i++) spawnEnemy(choose(foes), i, 2);
      notify('النجدة!', 1);
      break;
    }
    default: break;
  }
  sfx.heavy();
}

/* ---------- الطلقات والمناطق ---------- */
function webHit(e, s) {
  s.hitDone = true; spawnFx('web_projectile', e.x, s.y, 80, 1, { from: 5, ground: false });
  if (e.boss) { popText(e.x, e.y - 170, '🚫', '#bfefff'); return; }
  e.web = (e.web || 0) + 1; sfx.hit();
  if (e.web >= 3) { e.st = 'cocoon'; e.cocT = 0; e.atkFx = false; e.alpha = 1; e.vx = 0; e.vy = 0; e.stT = 0; popText(e.x, e.y - 130, 'مقيّد! 🕸', '#bfefff'); }
}
function updateShots(dt) {
  for (const s of shots) {
    s.life -= dt; s.x += s.vx * dt;
    if (s.type === 'boss' || s.type === 'shard') {
      for (const p of players) if (!p.dead && p.z < 35 && dist(p, s) < 38) { hurt(p, s.dmg || 1, s.x); s.life = 0; }
    } else if (s.type === 'web') {
      for (const e of enemies) {
        if (e.hp > 0 && e.st !== 'wait' && e.st !== 'enter' && e.st !== 'cocoon' && e.st !== 'dead' && Math.abs(e.x - s.x) < (e.boss ? 80 : 46) && Math.abs(e.y - s.gy) < (e.boss ? 75 : 44) && e.z < 40) { webHit(e, s); s.life = 0; break; }
      }
      if (s.life <= 0 || s.x < 20 || s.x > W - 20) { if (s.life > 0) s.life = 0; if (!s.hitDone) spawnFx('web_projectile', clamp(s.x, 20, W - 20), s.y, 70, 1, { from: 5, ground: false }); }
    } else {
      for (const e of enemies) {
        if (e.hp > 0 && e.st !== 'wait' && e.st !== 'enter' && dist(e, s) < (e.boss ? 82 : 48)) {
          hitEnemy(e, s.owner, s.type === 'crate' ? 9 : 4, { launch: s.type === 'crate' && !e.boss, knock: 235 });
          if (s.type === 'net' && !e.boss) { e.x = s.owner.x + s.owner.facing * 60; e.y = s.owner.y; }
          if (s.type === 'crate') { chips(s.x, s.y - 20, 12); sfx.crate(); }
          s.life = 0; break;
        }
      }
      if (s.type === 'crate') for (const b of props) if (b.hp > 0 && dist(b, s) < 50) { breakProp(b); }
    }
  }
  shots = shots.filter((s) => s.life > 0 && s.x > -100 && s.x < W + 100);
  for (const z of zones) {
    z.ttl -= dt;
    if (z.kind === 'trap' && !z.hit && z.ttl <= z.damageAt) {
      z.hit = true; for (const p of players) if (!p.dead && p.z < 35 && dist(z, p) < z.r) hurt(p, z.dmg || 1, z.x);
      burst(z.x, z.y - 10, '#ffb876', 15); shake = Math.max(shake, 0.08);
    }
    if (z.kind === 'beam' && !z.hit && z.ttl <= z.damageAt) {
      z.hit = true; for (const p of players) if (!p.dead && p.z < 40 && Math.abs(p.y - z.y) < 42 && (p.x - z.x) * z.dir > -40) hurt(p, z.dmg || 1, z.x);
      shake = Math.max(shake, 0.12);
    }
  }
  zones = zones.filter((z) => z.ttl > 0);
  for (const b of beams) b.life -= dt;
  beams = beams.filter((b) => b.life > 0);
}

/* ---------- الصناديق ---------- */
function breakProp(b) {
  if (b.hp <= 0) return;
  b.hp--; b.flash = 0.15; chips(b.x, b.y - 29, 6); sfx.crate();
  if (b.hp <= 0) {
    spawnBreak(b);
    score += 60; chips(b.x, b.y - 30, 14);
    dropItem(b.x, b.y, b.loot);
    if (b.loot === 'coin') { dropItem(b.x + 26, b.y + 8, 'coin'); dropItem(b.x - 26, b.y + 6, 'coin'); }
    else if (Math.random() < 0.5) dropItem(b.x + 22, b.y + 10, 'coin');
  }
}
const POWERS = ['pizza', 'web', 'giant'];
function makeProps() {
  const L = LEVELS[level - 1], spots = PROP_SPOTS[wave - 1];
  props = spots.map(([x, y], i) => ({ x: x + rand(-14, 14), y, type: L.props[i % L.props.length], hp: 2, flash: 0, loot: choose(['coin', 'coin', 'coin', 'heart']), seed: i }));
  // توزيع مضمون: قوة في الغرفة الثانية (وفي الأولى بعد المرحلة ٣)، وقلب في الثالثة
  if (wave === 2) props[1].loot = POWERS[(level - 1) % 3];
  if (wave === 1 && level >= 3) props[2].loot = POWERS[level % 3];
  if (wave === 3) props[0].loot = 'heart';
  props[0].loot = wave === 3 ? 'heart' : 'coin';
}

/* ---------- المراحل ---------- */
/* المجموعات المطلوبة للمرحلة: الأبطال + أنواع الأعداء + الزعيم */
function wantGroups(n) {
  const L = LEVELS[n - 1], s = new Set([selected]);
  if (mode === 2) s.add(selected === 'shafi' ? 'khaled' : 'shafi');
  for (const w of L.waves) for (const k of w) s.add(k);
  if (L.boss) s.add(L.boss);
  return s;
}
function startLevel(n) {
  const pr = prepareAssets(wantGroups(n), (u) => prepProgress(u));
  if (!pr) { startLevelNow(n); return Promise.resolve(); }
  phase = 'loading'; showPrep(true); prepProgress(0);
  return pr.then(() => { showPrep(false); startLevelNow(n); });
}
function startLevelNow(n) {
  level = n; wave = 1; score = 0; coins = 0; bestCombo = 0;
  players = [makePlayer(selected, 0)];
  if (mode === 2) players.push(makePlayer(selected === 'shafi' ? 'khaled' : 'shafi', 1));
  particles = []; floaters = []; shots = []; zones = []; beams = [];
  boss = null; shieldQ = false; qRetry = 0; sceneShift = 0; shake = 0; freeze = 0;
  phase = 'play'; showScreen(null); buildHUD(); loadWave(); beep(620, 0.1);
}
function loadWave() {
  roomClear = false; boss = null; enemies = []; items = []; shots = []; zones = []; beams = [];
  robotRide = level === 5 && wave === 2;
  const L = LEVELS[level - 1], list = L.waves[wave - 1];
  list.forEach((k, i) => spawnEnemy(k, i, list.length));
  if (wave === 3 && L.boss) { boss = makeBoss(L.boss); enemies.push(boss); }
  makeProps();
  players.forEach((p, i) => { if (!p.dead) { p.x = 1050 - i * 95; p.y = 510 + i * 42; p.inv = 1.4; p.facing = -1; p.knock = 0; } });
  notify(robotRide ? 'المكنسة الهاربة!' : wave === 3 && boss ? 'واجه الزعيم!' : 'الموجة ' + wave, 1.5);
  updateHUD();
}
function advance() { if (wave < 3) { wave++; sceneShift = 1; loadWave(); } else finishLevel(); }
function finishLevel() {
  phase = 'clear';
  const stars = players.some((p) => p.lives === 3) ? 3 : players.some((p) => p.lives >= 2) ? 2 : 1;
  progress.stars[level] = Math.max(stars, progress.stars[level] || 0);
  progress.unlocked = Math.min(9, Math.max(progress.unlocked, level + 1));
  let awarded = '';
  if ([2, 4, 6, 8].includes(level)) { const k = level / 2 - 1; if (!progress.keys.includes(k)) progress.keys.push(k); awarded = 'حصلت على ' + LEVELS[level - 1].habit + ' 🔑'; }
  if (level === 9) progress.finished = true;
  save(); sfx.win();
  fillClear(stars, awarded);
}
function join() {
  if (phase !== 'play' || players.length >= 2) return;
  mode = 2; const p = makePlayer(players[0].who === 'shafi' ? 'khaled' : 'shafi', 1);
  p.x = clamp(players[0].x + 85, 120, W - 100); p.y = clamp(players[0].y + 35, YMIN, YMAX); players.push(p);
  buildHUD(); notify('انضم ' + HEROES[p.who].name + '!'); beep(660, 0.12); prepareAssets(wantGroups(level));
}

/* ---------- الحلقة ---------- */
function update(dt) {
  sim += dt; shake = Math.max(0, shake - dt); sceneShift = Math.max(0, sceneShift - dt * 2.5);
  if (sim >= noticeUntil) $('notice').classList.add('hidden');
  for (const p of players) updatePlayer(p, dt);
  for (const e of enemies) updateEnemy(e, dt);
  enemies = enemies.filter((e) => !(e.st === 'dead' && e.dying <= 0 && !e.boss));
  updateShots(dt);
  for (const b of props) b.flash = Math.max(0, b.flash - dt);
  for (const it of items) { it.age += dt; it.t += dt; if (it.z > 0 || it.vz > 0) { it.z += it.vz * dt; it.vz -= 900 * dt; if (it.z < 0) { it.z = 0; it.vz = 0; } } }
  items = items.filter((i) => !i.used);
  for (const f of floaters) { f.y -= 50 * dt; f.life -= dt; }
  floaters = floaters.filter((f) => f.life > 0);
  for (const a of particles) { a.x += a.vx * dt; a.y += a.vy * dt; a.vy += (a.kind === 'chip' ? 700 : 300) * dt; a.life -= dt; }
  particles = particles.filter((a) => a.life > 0);
  if (phase !== 'play') return;
  if (players.every((p) => p.dead && p.lives <= 0)) { phase = 'over'; modalOpen('over'); return; }
  if (!roomClear && enemies.every((e) => e.hp <= 0)) { roomClear = true; score += 200; notify('امشِ ←', 1.7); beep(820, 0.18); }
  if (roomClear && players.some((p) => !p.dead && p.x < 42)) advance();
  updateHUD();
}

window.__game = () => ({ phase, level, wave, score, coins, roomClear, players, enemies, props, items, boss, progress });
