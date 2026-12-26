/* اللعب: الرمي، الحركة، القص، والجولات */
import { ABC, ALIKE, EASY, PAIRS, SIMILAR, WORDS, STAGES, NAMES, COLORS, css } from './data.js';
import { rot, mul, axisRot } from './gl.js';
import * as fx from './fx.js';
import { sfx } from './audio.js';
import { S as SAVE, save } from './save.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const G = { mode: 'idle', objs: [], W: 1, H: 1, S: 100, t: 0, shake: 0, paused: false, on: () => {}, R: null };
export function size(w, h) { G.W = w; G.H = h; G.S = Math.max(84, Math.min(230, Math.min(w, h) * .245)); }
const fresh = () => { G.objs.length = 0; G.spawnT = .6; G.queue = []; G.waves = 0; G.shake = 0; G.paused = false; fx.clearAll(); };
export function attract() { fresh(); G.mode = 'attract'; G.stage = null; G.phase = 'play'; }
export function practice(ch) { fresh(); G.mode = 'practice'; G.stage = { mode: 'one', bomb: 0, speed: .72, wave: [1, 2], gap: 1.4 }; G.targets = [{ ch, reps: 5, got: 0 }]; G.total = 0; G.phase = 'play'; G.hearts = 3; G.time = 0; G.on('hud'); }
/* جولات المرحلة تنختار من البداية عشان البطاقة تقول المطلوب */
function plan(st) {
  if (st.mode === 'word') return shuffle([...WORDS[st.len]]).slice(0, st.rounds).map(([w, pic]) => ({ word: w, pic }));
  if (st.mode === 'one') return shuffle([...EASY]).slice(0, st.rounds).map(c => ({ letters: [c] }));
  return shuffle([...(st.mode === 'similar' ? SIMILAR : PAIRS)]).slice(0, st.rounds).map(p => ({ letters: [...p] }));
}
export function start(i) {
  fresh(); const st = STAGES[i]; G.mode = 'play'; G.si = i; G.stage = st; G.rounds = plan(st); G.ri = 0; G.hearts = 3; G.time = st.time; G.score = 0; round();
}
function round() {
  const st = G.stage, r = G.rounds[G.ri];
  if (st.mode === 'word') G.slots = [...r.word].map(ch => ({ ch, done: false }));
  else G.targets = r.letters.map(ch => ({ ch, reps: st.reps, got: 0 }));
  G.phase = 'card'; G.objs.length = 0; G.queue = []; G.spawnT = .5; G.waves = 0; G.on('hud'); G.on('card', r);
}
export function go() { if (G.phase === 'card') G.phase = 'play'; }
/* الحروف المطلوبة الحين */
export function needed() {
  if (G.stage && G.stage.mode === 'word') { const left = G.slots.filter(s => !s.done); return G.stage.ordered ? left.slice(0, 1).map(s => s.ch) : left.map(s => s.ch); }
  return G.targets ? G.targets.filter(t => t.got < t.reps).map(t => t.ch) : [];
}
function distractor(need) {
  const st = G.stage, all = st.mode === 'word' ? G.slots.map(s => s.ch) : G.targets.map(t => t.ch);
  let pool = ABC.filter(c => !all.includes(c) && !(c === 'ا' && all.includes('أ')));
  const like = [...new Set(ALIKE.filter(g => need.some(c => g.includes(c))).join(''))].filter(c => !all.includes(c));
  if (like.length && Math.random() < (st.mode === 'similar' ? .65 : st.mode === 'word' ? .25 : .08)) pool = like;
  /* المرحلة الأولى: ما نحيّر الصغار بحروف تشبه المطلوب */
  if (st.mode === 'one') { const g = ALIKE.filter(x => need.some(c => x.includes(c))).join(''); if (G.si === 0) pool = pool.filter(c => !g.includes(c)); }
  return pick(pool);
}
function wave() {
  const st = G.stage; G.waves++;
  let list = [];
  if (G.mode === 'attract') list = Array.from({ length: 1 + (Math.random() < .6) }, () => ({ ch: pick(ABC) }));
  else {
    const need = needed(); if (!need.length) return;
    const n = Math.round(rnd(st.wave[0], st.wave[1]));
    const alive = G.objs.some(o => !o.half && !o.bomb && need.includes(o.ch) && (o.vy < 0 || o.y < G.H * .75));
    if (!alive || Math.random() < .5) list.push({ ch: pick(need) });
    if (n >= 3 && need.length > 1 && Math.random() < .35) list.push({ ch: pick(need) });
    while (list.length < n) list.push({ ch: distractor(need) });
    if (st.bomb && G.waves > 2 && Math.random() < st.bomb * 1.25) list.push({ bomb: true });
  }
  shuffle(list);
  list.forEach((it, i) => G.queue.push({ ...it, at: i * rnd(.16, .3), lane: (i + rnd(.25, .75)) / list.length }));
}
function launch(it) {
  const { W, H, S } = G, wide = W > H, x = W * (wide ? .1 : .14) + it.lane * W * (wide ? .8 : .72);
  const y = H + S * .7, g = H * .95, top = Math.max(S * .75 + (wide ? 74 : 130), H * rnd(.2, .46)), tUp = Math.sqrt(2 * Math.max(60, y - top) / g);
  const o = { x, y, vx: (W / 2 - x) / (tUp * 2) * rnd(.1, .75), vy: -g * tUp, g, s: S / 200 * rnd(.96, 1.06), t: 0, a0: rnd(-.8, .8), wa: rnd(1.1, 2.4) * (Math.random() < .5 ? -1 : 1), b0: rnd(-.5, .5), wb: rnd(.4, 1.3) * (Math.random() < .5 ? -1 : 1), r0: rnd(.12, .34), wr: rnd(.8, 1.8), ph: rnd(0, 6), R: rot(0, 0, 0) };
  if (it.bomb) { o.bomb = true; o.r = o.s * 82; }
  else { o.ch = it.ch; o.col = pick(COLORS.filter((c, i) => i !== G.lastCol)); G.lastCol = COLORS.indexOf(o.col); const gl = G.R.mesh(it.ch).g; o.r = Math.max(S * .33, o.s * (gl.hw + gl.hh) * .56); }
  orient(o); G.objs.push(o); sfx(it.bomb ? 'tick' : 'pop', rnd(1.2, 1.5));
}
/* الحرف يقلب بس وجهه المقروء دايماً لنا: لما يوصل للحافة يرجع من الجهة الثانية */
const ease = a => { const w = a - Math.PI * Math.round(a / Math.PI), x = w / (Math.PI / 2); return Math.sign(x) * Math.pow(Math.abs(x), 1.9) * 1.5; };
function orient(o) {
  if (o.bomb) o.R = rot(o.t * 1.6, Math.sin(o.t * 2) * .25, Math.sin(o.t * 3 + o.ph) * .3);
  else o.R = rot(ease(o.a0 + o.wa * o.t), ease(o.b0 + o.wb * o.t) * .62, Math.sin(o.wr * o.t * 2 + o.ph) * o.r0);
}
export function update(dt) {
  G.shake = Math.max(0, G.shake - dt * 2.2);
  if (G.paused || G.mode === 'idle') return;
  G.t += dt;
  const st = G.stage, sp = (st ? st.speed : .72) * (SAVE.calm && G.mode !== 'attract' ? .84 : 1), d = dt * sp;
  if (G.phase === 'play') {
    if (G.mode === 'play') { G.time -= dt; if (G.time <= 0) { G.time = 0; end(false, 'time'); return; } if (G.time < 10 && (G.time + dt | 0) !== (G.time | 0)) sfx('tick', 1); }
    G.spawnT -= d;
    if (G.spawnT <= 0 && !G.queue.length) { wave(); G.spawnT = G.mode === 'attract' ? 1.5 : st.gap; }
  }
  for (let i = G.queue.length - 1; i >= 0; i--) { const q = G.queue[i]; q.at -= d; if (q.at <= 0) { G.queue.splice(i, 1); launch(q); } }
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i]; o.t += d; o.vy += o.g * d; o.x += o.vx * d; o.y += o.vy * d;
    if (o.half) o.R = mul(axisRot(o.ax[0], o.ax[1], o.ax[2], o.w * o.t), o.R0);
    else {
      orient(o);
      if (o.x < o.r * .8) o.vx = Math.abs(o.vx); else if (o.x > G.W - o.r * .8) o.vx = -Math.abs(o.vx);
      if (o.bomb) { const p = bombTip(o); fx.spark(p[0], p[1], G.S); if (Math.random() < .5) fx.spark(p[0], p[1], G.S); }
    }
    if (o.y > G.H + G.S && o.vy > 0) G.objs.splice(i, 1);
  }
  if (G.phase === 'between') { G.wait -= dt; if (G.wait <= 0) { if (G.ri + 1 >= G.rounds.length) end(true); else { G.ri++; round(); } } }
}
export function bombTip(o) { const R = o.R, s = o.s, x = o.x + R[3] * -88 * s, y = o.y + R[4] * -88 * s; return [x + 16 * s, y - 26 * s, x, y]; }
function end(win, why) {
  G.phase = 'over'; G.queue = [];
  if (win) { const n = G.hearts === 3 && G.time > G.stage.time * .2 ? 3 : G.hearts >= 2 ? 2 : 1; SAVE.stars[G.si] = Math.max(n, SAVE.stars[G.si] || 0); save(); G.on('win', n); }
  else G.on('lose', why);
}
/* ——— القص ——— */
export function hit(x0, y0, x1, y1) {
  if (G.paused || G.phase === 'card' || G.mode === 'idle') return 0;
  let n = 0; const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy;
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i]; if (!o || o.half || o.y > G.H + o.r * .4) continue;
    const t = L2 ? Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.y - y0) * dy) / L2)) : 0, ex = o.x - x0 - dx * t, ey = o.y - y0 - dy * t;
    if (ex * ex + ey * ey > (o.r * (o.bomb ? .92 : 1)) ** 2) continue;
    let ux = dx, uy = dy; if (L2 < 4) { const a = rnd(-.6, .6) + (Math.random() < .5 ? Math.PI : 0); ux = Math.cos(a); uy = Math.sin(a); }
    const l = Math.hypot(ux, uy); G.objs.splice(i, 1); n++;
    if (o.bomb) { boom(o); break; }
    slice(o, ux / l, uy / l, x0 + dx * t, y0 + dy * t);
  }
  return n;
}
function boom(o) {
  fx.boom(o.x, o.y, G.S); sfx('boomb'); G.shake = 1;
  for (const p of G.objs) { const a = Math.atan2(p.y - o.y, p.x - o.x); p.vx += Math.cos(a) * G.H * .8; p.vy += Math.sin(a) * G.H * .8 - G.H * .2; }
  G.queue = []; G.spawnT = 1.6;
  if (G.mode !== 'play' || G.phase !== 'play') return;
  G.hearts--; fx.say(G.hearts ? 'انتبه! قنبلة' : 'بووم!', o.x, o.y, '#ffcf4a', G.S * .3, 1.2); G.on('hud'); G.on('hurt');
  if (G.hearts <= 0) end(false, 'bomb');
}
function slice(o, dx, dy, hx, hy) {
  const S = G.S, c = css(o.col), R = o.R, s = o.s;
  /* خط السكين بإحداثيات الحرف نفسه */
  const det = R[0] * R[4] - R[3] * R[1]; let px = 0, py = 0, lx = dx, ly = dy;
  if (Math.abs(det) > .2) { const rx = (hx - o.x) / s, ry = (hy - o.y) / s; px = (R[4] * rx - R[3] * ry) / det; py = (-R[1] * rx + R[0] * ry) / det; lx = (R[4] * dx - R[3] * dy) / det; ly = (-R[1] * dx + R[0] * dy) / det; }
  const l = Math.hypot(lx, ly) || 1, nx = -ly / l, ny = lx / l, off = Math.max(-24, Math.min(24, px * nx + py * ny)), cut = [nx * off, ny * off, nx, ny];
  let sx = R[0] * nx + R[3] * ny, sy = R[1] * nx + R[4] * ny; const sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl;
  const cutData = G.R.glyphCut(o.ch, cut);
  for (const side of [1, -1]) {
    const ax = [-sy * side + rnd(-.3, .3), sx * side + rnd(-.3, .3), side * rnd(.3, .9)], al = Math.hypot(...ax);
    G.objs.push({ half: true, ch: o.ch, col: o.col, s, x: o.x + sx * side * S * .03, y: o.y + sy * side * S * .03, vx: o.vx * .5 + sx * side * S * 1.5 + dx * S * .5, vy: Math.min(o.vy, 0) * .35 + sy * side * S * 1.5 - S * .9, g: o.g * 1.35, t: 0, R0: R, R, ax: ax.map(v => v / al), w: rnd(1.6, 3.4), side, cut, cutData, r: o.r });
  }
  fx.juice(o.x, o.y, c, dx, dy, S); fx.splat(o.x, o.y, c, dx, dy, S); sfx('slash', rnd(.95, 1.15)); sfx('squish', rnd(1, 1.3));
  judge(o);
}
function judge(o) {
  if (G.mode === 'attract' || G.phase !== 'play') return;
  const S = G.S, ch = o.ch, need = needed();
  if (need.includes(ch)) {
    fx.stars(o.x, o.y, S); G.score += 10;
    if (G.stage.mode === 'word') { const k = G.slots.findIndex(x => !x.done && x.ch === ch); G.slots[k].done = true; G.lastSlot = k; fx.say(NAMES[ch], o.x, o.y - S * .35, '#8dff9c', S * .27); sfx('food', 1 + G.slots.filter(x => x.done).length * .07); }
    else { const t = G.targets.find(x => x.ch === ch && x.got < x.reps); t.got++; fx.say(G.mode === 'practice' ? NAMES[ch] : pick(['ممتاز!', 'صح!', 'شاطر!', 'عاشوا!']), o.x, o.y - S * .35, '#8dff9c', S * .27); sfx('food', 1 + t.got * .06); }
    if (G.mode === 'practice') { G.total++; const t = G.targets[0]; if (t.got >= t.reps) { t.got = 0; fx.say('ما شاء الله عليك!', G.W / 2, G.H * .4, '#ffe45a', S * .42, 1.6); sfx('cup'); } G.on('hud'); return; }
    G.on('hud'); check();
  } else {
    sfx('back', .9); fx.blink('255,40,60', .22);
    if (G.stage.mode === 'word' && G.stage.ordered && G.slots.some(x => !x.done && x.ch === ch)) { fx.say(`بالترتيب! أول ${NAMES[need[0]]}`, o.x, o.y - S * .3, '#ffd23f', S * .24, 1.4); return; }
    fx.say(`هذا ${NAMES[ch]}`, o.x, o.y - S * .3, '#ff8f9d', S * .26, 1.3);
    if (G.mode === 'play') { G.time = Math.max(.5, G.time - 3); fx.say('−3', G.W / 2, 100, '#ff5d6c', 30); G.on('hud'); }
  }
}
function check() {
  const done = G.stage.mode === 'word' ? G.slots.every(x => x.done) : G.targets.every(t => t.got >= t.reps);
  if (!done) return;
  G.phase = 'between'; G.wait = G.stage.mode === 'word' ? 2.8 : 1.8; G.queue = []; sfx('check'); G.on('round', G.rounds[G.ri]);
}
/* كومبو لما تنقص 3 بسحبة وحدة */
export function combo(n, x, y) { fx.say(`كومبو ×${n}`, x, y - G.S * .6, '#ffe45a', G.S * .34, 1.3); sfx('free'); if (G.mode === 'play') { G.time += 2; G.on('hud'); } }
export function draw(now) {
  const R = G.R; R.clear();
  for (const o of G.objs) R.draw({ x: o.x, y: o.y, R: o.R, s: o.s, ch: o.ch, bomb: o.bomb, color: o.col, side: o.side, cut: o.cut, cutData: o.cutData, time: (now / 1000) % (Math.PI * 2), glint: o.bomb || o.half ? -1 : ((now / 900 + o.ph) % 4) - .2 });
  const q = G.fxq; /* الفتيل فوق القنبلة */
  for (const o of G.objs) if (o.bomb) { const [tx, ty, cx, cy] = bombTip(o); q.strokeStyle = '#d9b27c'; q.lineWidth = Math.max(3, o.s * 9); q.lineCap = 'round'; q.beginPath(); q.moveTo(cx, cy); q.quadraticCurveTo(cx - 6 * o.s, ty, tx, ty); q.stroke(); q.fillStyle = '#fff6b0'; q.beginPath(); q.arc(tx, ty, (8 + Math.random() * 6) * o.s, 0, 7); q.fill(); }
}
