/* السباق: القيادة والدرفت والصناديق والأسلحة وذكاء المنافسين. ما فيه أي رسم، والرسم يقرا منه */
import { clamp, lerp, smooth, wrapA, rng } from './geo.js';
import { vstat } from './vehicles.js';
export const ITEMS = {
  pepper: { n: 'فلفل حار', d: 'سرعة صاروخية', c: '#ff3b24' }, pepper3: { n: '٣ فلافل حارّة', d: 'ثلاث دفعات', c: '#ff3b24', q: 3 }, falafel: { n: '٣ حبات فلافل', d: 'ارمها على اللي جدامك', c: '#b8792c', q: 3 }, naal: { n: 'نعال طاير', d: 'يلاحق اللي جدامك', c: '#2f8fe0' }, dallah: { n: 'دلة قهوة', d: 'تزحلق اللي وراك', c: '#e0a92e' }, dates: { n: 'تمر لزّاق', d: 'فخ على عرض الشارع', c: '#7a3a18' }, pearl: { n: 'درع اللؤلؤة', d: 'يحميك من أي ضربة', c: '#f3e8ff' }, bukhoor: { n: 'بخور', d: 'تختفي وما يصيبك شي', c: '#a08cff' }, storm: { n: 'عاصفة رملية', d: 'تبطّئ كل اللي جدامك', c: '#d8a050' }, falcon: { n: 'صقر', d: 'يشيلك ويطير فيك', c: '#8a5a2c' }
};
/* حظ الصندوق حسب المركز: الأول دفاع، والأخير أشياء قوية */
const ODDS = [{ dallah: 34, dates: 30, pearl: 20, falafel: 12, pepper: 4 }, { dallah: 14, dates: 14, pearl: 16, falafel: 24, naal: 14, pepper: 18 }, { dates: 8, pearl: 12, falafel: 20, naal: 22, pepper: 26, bukhoor: 12 }, { pearl: 8, naal: 20, pepper: 24, pepper3: 22, bukhoor: 14, storm: 12 }, { naal: 10, pepper3: 34, bukhoor: 8, storm: 22, falcon: 26 }];
const LV = [0.75, 1.75, 3.0], BT = [0, 0.75, 1.35, 2.15], G = 27, RAD = 1.05;
export class Race {
  /* who: [{id, veh, tire, human, look, name}] */
  constructor(track, who, o = {}) {
    this.t = track; this.o = o; this.laps = o.laps || track.def.laps; this.cls = o.cls ?? 1; this.skill = o.skill ?? 0.97; this.time = -(o.count ?? 4.2); this.ev = []; this.R = rng((o.seed ?? (Math.random() * 1e9)) | 0); this.proj = []; this.traps = []; this.done = 0; this.items = o.items !== false; this.L = track.len * this.laps;
    this.karts = who.map((w, n) => { const S = vstat(w.id, w.veh || 0, w.tire || 0), s = -7 - Math.floor(n / 2) * 6.4 - (n % 2) * 3.2, d = (n % 2 ? 1 : -1) * Math.min(4, track.w[0] * 0.42), p = track.at(s, d); return { n, w, id: w.id, human: !!w.human, pl: w.human ? w.human - 1 : -1, S, x: p.x, y: p.y, z: p.z, yaw: p.yaw, v: 0, lat: 0, kx: 0, kz: 0, vy: 0, gv: 0, gy: p.y, air: 0, st: 0, drift: 0, dc: 0, slip: 0, boost: 0, bp: 1, hit: 0, inv: 0, slow: 0, shield: 0, ghost: 0, falc: 0, pearls: 0, item: null, q: 0, roll: 0, next: null, i: p.i, s: track.wrap(s), prog: s, lap: 0, rank: n + 1, fin: 0, L: {}, hold: 0, trick: 0, airT: 0, slipT: 0, stuck: 0, wrong: 0, off: false, inp: { st: 0, th: 0, br: 0, dr: false, use: false }, lapT: [], lapS: 0, stat: { drift: 0, hits: 0, got: 0, pearls: 0, boosts: 0, air: 0, box: 0 }, ai: w.human ? null : this.mkAi(n), vm: 33.4 + S.sp * 6 + S.tier * 0.22 + S.spb * 3, ac: 11.5 + S.ac * 12, tr: 1.42 + S.tn * 0.55, m: 0.7 + S.wt * 0.8 }; });
    for (const k of this.karts) this.save(k); this.boxes = []; this.gems = []; if (this.items) this.place(); this.rank();
  }
  mkAi(n) { const r = this.R; return { lane: (r() - 0.5) * 1.1, lt: 2 + r() * 4, sk: this.skill * (0.965 + 0.07 * ((n * 0.37 + r() * 0.5) % 1)), ut: 0, rb: 0, dr: 0, go: 0.05 + r() * 0.35 }; }
  save(k) { k.p0x = k.x; k.p0y = k.y; k.p0z = k.z; k.p0a = k.yaw; k.p0s = k.slip; }
  /* توزيع الصناديق واللؤلؤ */
  place() {
    const t = this.t, ok = s => Math.abs(t.at(s).cv) < 0.02 && !t.rb.some(r => Math.abs(t.ds_(s, r.s)) < r.R + 8) && !t.ramps.some(r => { const q = t.ds_(s, r.s0); return q > -10 && q < 34; }), n = Math.max(4, Math.round(t.len / 300)); let last = -99;
    for (let i = 0; i < n; i++) { let s = t.len * (i + 0.55) / n, k = 0; while (!ok(s) && k++ < 30) s += 4; if (s - last < 60) continue; last = s; const w = t.at(s).w, c = w > 8.6 ? 5 : 4; for (let j = 0; j < c; j++) { const d = (j - (c - 1) / 2) * (w * 1.62 / c), p = t.at(s, d); this.boxes.push({ x: p.x, y: p.y, z: p.z, s: t.wrap(s), d, off: 0, row: i }); } }
    const m = Math.round(t.len / 150), r = this.R; for (let i = 0; i < m; i++) { const s0 = t.len * (i + 0.2) / m, w = t.at(s0).w, a = (r() - 0.5) * w * 1.1, b = (r() - 0.5) * w * 1.1; if (this.boxes.some(q => Math.abs(t.ds_(s0 + 10, q.s)) < 18)) continue; for (let j = 0; j < 6; j++) { const s = s0 + j * 4, d = lerp(a, b, j / 5); if (t.rb.some(q => Math.abs(t.ds_(s, q.s)) < q.r + 4 && Math.abs(d) < q.r + 2)) continue; const p = t.at(s, d); this.gems.push({ x: p.x, y: p.y + t.rampH(s, d), z: p.z, s: t.wrap(s), d, off: 0 }); } }
    for (const q of t.ramps) for (let j = 0; j < 4; j++) { const s = q.s0 + q.len + 4 + j * 3.4, p = t.at(s, q.d); this.gems.push({ x: p.x, y: p.y + 2.6 + Math.sin((j + 0.6) / 4 * Math.PI) * 1.1 - 0.5, z: p.z, s: t.wrap(s), d: q.d, off: 0, up: 1 }); }
  }
  emit(type, k, a, b) { this.ev.push({ type, k, a, b }); }
  /* ===== خطوة وحدة (1/60 ث) ===== */
  step(dt) {
    this.time += dt; const T0 = this.time; if (!this.go && T0 >= 0) { this.go = 1; this.emit('go'); for (const k of this.karts) { const h = k.hold; if (k.ai ? this.R() < 0.4 * this.cls : h > 0.05 && h < 1.05) { k.boost = k.ai ? 0.6 : 1.1; k.bp = 1.3; k.v = 12; this.emit('startboost', k); } else if (h > 2.6) { k.hit = 0.55; k.inv = 0; this.emit('stall', k); } } }
    for (const k of this.karts) { this.save(k); if (k.ai && this.go) this.think(k, dt); if (!this.go) { k.hold = k.inp.th > 0.5 && !k.inp.auto || k.inp.dr ? k.hold + dt : 0; k.st += (k.inp.st - k.st) * 0.2; continue; } this.drive(k, k.inp, dt); }
    if (this.go) { this.bump(dt); this.things(dt); this.rank(); }
  }
  boost(k, t, p = 1.3) { k.boost = Math.max(k.boost, t * (1 + k.S.bo)); k.bp = Math.max(k.boost > 0 ? k.bp : 1, p); k.stat.boosts++; }
  drive(k, c, dt) {
    const t = this.t, S = k.S; k.boost = Math.max(0, k.boost - dt); if (!k.boost) k.bp = 1; k.inv = Math.max(0, k.inv - dt); k.slow = Math.max(0, k.slow - dt); k.shield = Math.max(0, k.shield - dt); if (k.ghost > 0 && (k.ghost -= dt) <= 0) { k.ghost = 0; this.emit('ghostoff', k); }
    if (k.falc > 0) return this.fly(k, dt);
    if (k.roll > 0 && (k.roll -= dt) <= 0) { k.roll = 0; k.item = k.next; k.q = ITEMS[k.item].q || 1; if (k.ai) k.ai.ut = 0.6 + this.R() * 3; this.emit('item', k, k.item); }
    if (c.use && !k.pu && k.item && !k.hit && !k.fin) this.use(k); k.pu = c.use;
    const hit = k.hit > 0; if (hit) { k.hit -= dt; if (k.hit <= 0) { k.hit = 0; k.inv = Math.max(k.inv, 1.7); } }
    k.st += clamp((hit ? 0 : c.st) - k.st, -dt * 8.5, dt * 8.5); const st = k.st, L0 = k.L, off = !k.air && L0.w != null && Math.abs(L0.d) > L0.w + 0.5; k.off = off;
    /* السرعة */
    let vm = k.vm * this.cls * (1 + k.pearls * 0.006) * (k.rub || 1); if (k.boost) vm *= k.bp; else if (off) vm *= lerp(0.6, 0.86, clamp(S.off, 0, 1)); if (k.slow) vm *= 0.62; if (k.ghost) vm *= 1.06; vm *= 1 - 0.045 * Math.abs(st) * (k.drift ? 0.6 : 1); if (k.fin) vm *= 0.72;
    if (hit) k.v *= Math.exp(-2.9 * dt); else if (c.br > 0.1 && c.th < 0.5 || c.br > 0.6) { if (k.v > 0.5) k.v = Math.max(0, k.v - 36 * c.br * dt); else k.v = Math.max(-9, k.v - 16 * dt); } else if (c.th > 0.05 || k.boost) { const A = k.boost ? 58 : k.v < 0 ? 34 : k.ac * (0.35 + 0.65 * c.th); k.v += clamp((vm * (k.boost ? 1 : lerp(0.5, 1, c.th)) - k.v) * (k.boost ? 5 : 1.7), -20, A) * dt; } else k.v -= Math.sign(k.v) * Math.min(Math.abs(k.v), (4 + Math.abs(k.v) * 0.22) * dt);
    /* الدرفت */
    const press = c.dr && !k.pdr; k.pdr = c.dr; if (press && !hit) { if (!k.air && k.v > 11) { k.vy = 4.3; k.air = 1; k.hop = 1; k.airT = 0; this.emit('hop', k); } else if (k.air && !k.hop && !k.trick && k.airT < 0.9 && (k.y - k.gy) > 0.35) { k.trick = 1; k.tdir = Math.abs(st) > 0.3 ? Math.sign(st) : 0; this.emit('trick', k); } }
    if (!k.drift && c.dr && !k.air && !hit && k.v > 12 && Math.abs(st) > 0.25) { k.drift = Math.sign(st); k.dc = 0; k.lv = 0; this.emit('drift', k); }
    let rate, turn = clamp(k.v / 9, -1, 1) * lerp(1, 0.84, clamp((k.v - 20) / 25, 0, 1));
    if (k.drift) {
      const q = st * k.drift; if (!k.air) { k.dc += dt * (0.72 + 0.55 * Math.max(0, q)) * (1 + S.dr) * (off ? 0.45 : 1); k.stat.drift += dt; } const lv = k.dc > LV[2] ? 3 : k.dc > LV[1] ? 2 : k.dc > LV[0] ? 1 : 0; if (lv > k.lv) { k.lv = lv; this.emit('spark', k, lv); }
      rate = k.drift * (1.0 + 0.8 * q + 0.22 * S.tn) * clamp(k.v / 16, 0, 1); if (!c.dr || k.v < 9 || hit) { if (!hit && k.v >= 9 && k.lv) { this.boost(k, BT[k.lv], 1.24 + k.lv * 0.035); this.emit('mini', k, k.lv); } k.drift = 0; k.lv = 0; k.dc = 0; }
    } else rate = st * k.tr * turn * (off ? 0.88 : 1); if (k.air) rate *= k.hop ? 0.9 : 0.45; if (hit) rate = 0; k.yaw = wrapA(k.yaw - rate * dt);
    k.slip += ((k.drift ? k.drift * (0.4 + 0.2 * st * k.drift) : st * 0.09 * clamp(k.v / 20, 0, 1)) - k.slip) * Math.min(1, dt * 7.5); k.lat += ((k.drift ? -k.drift * 3.1 * clamp(k.v / 34, 0, 1.2) : 0) - k.lat) * Math.min(1, dt * 5);
    const e = Math.exp(-4.2 * dt); k.kx *= e; k.kz *= e; const sn = Math.sin(k.yaw), cs = Math.cos(k.yaw); k.x += (sn * k.v - cs * k.lat + k.kx) * dt; k.z += (cs * k.v + sn * k.lat + k.kz) * dt;
    this.ground(k, c, dt);
  }
  ground(k, c, dt) {
    const t = this.t; let L = t.locate(k.x, k.z, k.i, k.L); k.i = L.i; const sg = Math.sign(L.d) || 1, lim = L.w + (sg > 0 ? L.sr : L.sl) - RAD;
    if (Math.abs(L.d) > lim) { const o = Math.abs(L.d) - lim, nx = -L.tz * sg, nz = L.tx * sg; k.x -= nx * o; k.z -= nz * o; this.wall(k, nx, nz, Math.atan2(L.tx, L.tz), dt); L = t.locate(k.x, k.z, k.i, k.L); k.i = L.i; }
    for (const r of t.rb) { const dx = k.x - r.x, dz = k.z - r.z, q = Math.hypot(dx, dz), m = r.r + RAD; if (q < m && Math.abs(k.y - r.y) < 5) { const nx = -dx / (q || 1), nz = -dz / (q || 1); k.x -= nx * (m - q); k.z -= nz * (m - q); let a = Math.atan2(-nz, nx); if (Math.cos(a - k.yaw) < 0) a += Math.PI; this.wall(k, nx, nz, a, dt); } }
    /* فوق وتحت */
    const gy = L.y + t.rampH(L.s, L.d), need = (gy - k.gy) / dt; if (!k.air && (need - k.gv < -1.7) && k.v > 9) { k.air = 1; k.hop = 0; k.airT = 0; k.vy = clamp(k.gv, 0, 13) + (k.gv > 3 ? 1.6 : 0); k.y = k.gy; if (k.vy > 3) this.emit('jump', k); }
    if (k.air) { k.airT += dt; k.vy -= G * dt; k.y += k.vy * dt; if (k.y <= gy && k.vy < need + 0.5) { const big = !k.hop && k.airT > 0.35; k.y = gy; k.air = 0; k.gv = 0; if (big) { k.stat.air += k.airT; this.emit('land', k, k.airT); } if (k.trick) { k.trick = 0; this.boost(k, 0.85, 1.28); this.emit('trickboost', k); } k.hop = 0; } } else { k.y = gy; k.gv = clamp(need, -16, 16); } k.gy = gy;
    /* التقدم واللفات */
    const dp = t.ds_(L.s, k.s); k.s = L.s; k.prog += dp; const lap = Math.floor(k.prog / t.len); if (lap > k.lap && !k.fin) { k.lapT.push(this.time - k.lapS); k.lapS = this.time; k.lap = lap; if (lap >= this.laps) { k.fin = this.time; k.place = ++this.done; if (k.human) { k.wasHuman = 1; k.ai = this.mkAi(0); k.ai.sk = 0.9; k.item = null; k.roll = 0; } this.emit('finish', k, k.place); } else this.emit('lap', k, lap); }
    const fd = Math.sin(k.yaw) * L.tx + Math.cos(k.yaw) * L.tz; k.wrong = fd < -0.35 && k.v > 4 ? k.wrong + dt : 0; k.stuck = !k.hit && k.inp.th > 0.4 && Math.abs(k.v) < 3.2 ? k.stuck + dt : 0; if (k.stuck > 2.2 || k.wrong > (k.ai ? 1.2 : 4)) this.respawn(k);
    if (!k.air && t.pads.length) { const p = t.padAt(L.s, L.d); if (p && k.lastPad !== p) { this.boost(k, 1.05, 1.36); this.emit('pad', k); } k.lastPad = p; }
    this.pick(k, L);
  }
  wall(k, nx, nz, ta, dt) { const vn = Math.sin(k.yaw) * nx + Math.cos(k.yaw) * nz, hard = Math.max(0, vn) * Math.abs(k.v) + Math.max(0, k.kx * nx + k.kz * nz); if (hard > 5 && !(k.wt > this.time)) { this.emit('wall', k, hard); k.wt = this.time + 0.28; } let a = ta; if (Math.cos(a - k.yaw) < 0) a += Math.PI; if (vn > 0) { k.v *= 1 - clamp(vn * 1.2, 0, 1) * (hard > 14 ? 0.32 : 0.09); k.yaw = wrapA(k.yaw + wrapA(a - k.yaw) * (vn > 0.75 ? 0.12 : 0.24)); } const kn = k.kx * nx + k.kz * nz; k.kx -= nx * (Math.max(0, kn) * 1.3 + 2.4); k.kz -= nz * (Math.max(0, kn) * 1.3 + 2.4); k.v *= Math.exp(-0.9 * dt); if (k.drift && hard > 12) { k.drift = 0; k.lv = 0; k.dc = 0; } }
  respawn(k) { const p = this.t.at(k.s + 3, clamp(k.L.d || 0, -3, 3)); let d = 0; for (const r of this.t.rb) if (Math.abs(this.t.ds_(k.s + 3, r.s)) < r.R) d = r.r + 4; const q = this.t.at(k.s + 3, d || clamp(k.L.d || 0, -3, 3)); k.x = q.x; k.z = q.z; k.y = q.y + 1.5; k.gy = q.y; k.yaw = p.yaw; k.v = 6; k.air = 1; k.vy = 0; k.kx = k.kz = k.lat = 0; k.stuck = k.wrong = 0; k.inv = 1.5; k.i = q.i; k.drift = 0; this.save(k); this.emit('respawn', k); }
  fly(k, dt) { const t = this.t; k.falc -= dt; const v = 54 * Math.min(1.08, this.cls), L = k.L, s = k.s + v * dt; let d = lerp(L.d || 0, 0, Math.min(1, dt * 2)); for (const r of t.rb) { const q = t.ds_(r.s, s); if (Math.abs(q) < r.R + 14) d = lerp(d, (k.fs || (k.fs = d < 0 ? -1 : 1)) * (r.r + 4), Math.min(1, dt * 4)); } const p = t.at(s, d); k.v = v; k.x = p.x; k.z = p.z; k.yaw = wrapA(k.yaw + wrapA(p.yaw - k.yaw) * Math.min(1, dt * 7)); k.y += (p.y + 3.4 - k.y) * Math.min(1, dt * 4); k.air = 1; k.vy = 0; k.gy = p.y; k.slip *= 0.9; k.inv = 1; k.drift = 0; k.hit = 0; k.st *= 0.8; const y = k.y, vy = 0; this.ground(k, k.inp, dt); if (k.air) { k.y = y; k.vy = vy; } else { k.air = 1; k.y = y; } if (k.falc <= 0) { k.falc = 0; k.fs = 0; k.boost = 0.8; k.bp = 1.2; k.hop = 1; this.emit('falcoff', k); } }
  pick(k, L) {
    if (!this.items || k.fin) return; const t = this.t;
    for (const b of this.boxes) if (!b.off && Math.abs(t.ds_(b.s, L.s)) < 2.4 && Math.hypot(b.x - k.x, b.z - k.z) < 2.15 && k.y - b.y < 3) { b.off = 3.6; k.stat.box++; this.emit('box', k, b); if (!k.item && !k.roll && !k.falc) { k.roll = 1.15; k.next = this.draw(k); } }
    for (const g of this.gems) if (!g.off && Math.abs(t.ds_(g.s, L.s)) < 2 && Math.hypot(g.x - k.x, g.z - k.z) < 1.75 && Math.abs(k.y - g.y) < 2.4) { g.off = 9; if (k.pearls < 10) k.pearls++; k.stat.pearls++; this.emit('pearl', k, g); }
  }
  draw(k) { const n = this.karts.length, f = n > 1 ? (k.rank - 1) / (n - 1) : 0, o = ODDS[n === 1 ? 0 : k.rank === 1 ? 0 : f < 0.35 ? 1 : f < 0.6 ? 2 : f < 0.88 ? 3 : 4]; let sum = 0; for (const a in o) sum += o[a]; let r = this.R() * sum; for (const a in o) if ((r -= o[a]) <= 0) { if (a === 'falcon' && (k.ai ? 0.5 : 0) > this.R()) return 'pepper3'; return a; } return 'pepper'; }
  /* استخدام السلاح */
  use(k) {
    const t = this.t, id = k.item, sn = Math.sin(k.yaw), cs = Math.cos(k.yaw); this.emit('use', k, id); k.stat.used = (k.stat.used || 0) + 1; if (--k.q <= 0) k.item = null; const drop = (type, b, d) => { const p = { type, x: k.x - sn * b - cs * d, z: k.z - cs * b + sn * d, y: k.y, own: k, life: 45, arm: 0.35, i: k.i }; const L = t.locate(p.x, p.z, k.i, {}); if (Math.abs(L.d) > L.w + (L.d > 0 ? L.sr : L.sl) - 0.8) return; p.y = L.y + t.rampH(L.s, L.d); p.s = L.s; p.d = L.d; p.by = k.y; this.traps.push(p); if (this.traps.length > 26) this.traps.shift().life = 0; };
    if (id === 'pepper' || id === 'pepper3') this.boost(k, 1.55, 1.42); else if (id === 'falafel') this.proj.push({ type: 'falafel', own: k, x: k.x + sn * 2.4, z: k.z + cs * 2.4, y: k.y + 0.7, yaw: k.yaw, v: Math.max(56, k.v + 26), life: 3.2, i: k.i, b: 4, L: {} });
    else if (id === 'naal') { const tg = this.karts.find(q => q.rank === k.rank - 1 && !q.fin); this.proj.push({ type: 'naal', own: k, tg, x: k.x + sn * 2.4, z: k.z + cs * 2.4, y: k.y + 0.8, s: k.s + 2.4, d: k.L.d || 0, yaw: k.yaw, v: 58 * Math.max(1, this.cls), life: 9, i: k.i, L: {} }); if (tg) this.emit('warn', tg, 'naal'); }
    else if (id === 'dallah') { drop('dallah', 3.2, 0); } else if (id === 'dates') { for (const d of [-2.3, 0, 2.3]) drop('dates', 3.2, d); } else if (id === 'pearl') k.shield = 9; else if (id === 'bukhoor') k.ghost = 5.5; else if (id === 'falcon') { k.falc = 5.2; k.fs = 0; } else if (id === 'storm') { for (const q of this.karts) if (q !== k && q.prog > k.prog && !q.fin && !q.falc && !q.ghost) { if (q.shield) { q.shield = 0; this.emit('block', q); } else { q.slow = 3.4; q.pearls = Math.max(0, q.pearls - 1); this.emit('sand', q); } } }
  }
  strike(k, by, kind) { if (k.inv || k.ghost || k.falc || k.hit || k.fin) return false; if (k.shield) { k.shield = 0; k.inv = 0.6; this.emit('block', k, by); return true; } k.hit = kind === 'dates' ? 0.8 : 1.1; k.drift = 0; k.lv = 0; k.dc = 0; k.boost = 0; k.trick = 0; const n = Math.min(3, k.pearls); k.pearls -= n; k.stat.got++; if (by && by !== k) by.stat.hits++; if (kind !== 'dates' && kind !== 'dallah') { k.vy = 6.4; k.air = 1; k.hop = 1; } this.emit('hit', k, by, kind); this.ev[this.ev.length - 1].kind = kind; return true; }
  bump(dt) {
    const K = this.karts; for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) {
      const A = K[a], Z = K[b]; if (Math.abs(A.y - Z.y) > 1.9 || A.ghost || Z.ghost) continue; const dx = Z.x - A.x, dz = Z.z - A.z, q = Math.hypot(dx, dz), m = RAD * 2 + 0.12; if (q > m || q < 1e-4) continue; const nx = dx / q, nz = dz / q, o = m - q, wa = Z.m / (A.m + Z.m), wb = 1 - wa; if (!A.falc) { A.x -= nx * o * wa; A.z -= nz * o * wa; } if (!Z.falc) { Z.x += nx * o * wb; Z.z += nz * o * wb; }
      const va = (Math.sin(A.yaw) * A.v + A.kx) * nx + (Math.cos(A.yaw) * A.v + A.kz) * nz, vb = (Math.sin(Z.yaw) * Z.v + Z.kx) * nx + (Math.cos(Z.yaw) * Z.v + Z.kz) * nz, rel = va - vb; if (rel > 0) { const j = rel * 0.75 + 1.6; A.kx -= nx * j * wa; A.kz -= nz * j * wa; Z.kx += nx * j * wb; Z.kz += nz * j * wb; if (rel > 3 && !(A.bt > this.time)) { A.bt = Z.bt = this.time + 0.3; this.emit('bump', A, Z, rel); } }
      if (A.falc || (A.shield && !Z.shield && rel > 2)) this.strike(Z, A, 'ram'); if (Z.falc || (Z.shield && !A.shield && rel > 2)) this.strike(A, Z, 'ram');
    }
    /* السحب: تمشي ورا واحد تاخذ سرعة */
    for (const k of K) { let on = 0; if (k.v > 24 && !k.air && !k.boost) for (const q of K) if (q !== k) { const dx = q.x - k.x, dz = q.z - k.z, f = dx * Math.sin(k.yaw) + dz * Math.cos(k.yaw), s = Math.abs(-dx * Math.cos(k.yaw) + dz * Math.sin(k.yaw)); if (f > 3 && f < 13 && s < 1.3 && Math.abs(q.y - k.y) < 2) on = 1; } k.slipT = on ? k.slipT + dt : Math.max(0, k.slipT - dt * 2); if (k.slipT > 1.15) { k.slipT = 0; this.boost(k, 0.9, 1.2); this.emit('slip', k); } }
  }
  things(dt) {
    const t = this.t; for (const b of this.boxes) if (b.off) b.off = Math.max(0, b.off - dt); for (const g of this.gems) if (g.off) g.off = Math.max(0, g.off - dt);
    for (const p of this.traps) { p.life -= dt; p.arm -= dt; if (p.life <= 0) continue; for (const k of this.karts) if ((k !== p.own || p.arm < -0.6) && p.arm < 0 && Math.abs(k.y - p.y) < 1.3 && Math.hypot(k.x - p.x, k.z - p.z) < (p.type === 'dallah' ? 2.1 : 1.6)) { if (this.strike(k, p.own, p.type)) { p.life = 0; this.emit('trap', k, p); } else if (k.falc) { p.life = 0; } break; } } this.traps = this.traps.filter(p => p.life > 0);
    for (const p of this.proj) {
      p.life -= dt; p.spin = (p.spin || 0) + dt * 14; if (p.life <= 0) { this.emit('poof', null, p); continue; }
      if (p.type === 'falafel') { p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; const L = t.locate(p.x, p.z, p.i, p.L); p.i = L.i; const gy = L.y + t.rampH(L.s, L.d) + 0.55; p.hv = (p.hv || 0) - 24 * dt; p.y += p.hv * dt; if (p.y < gy) { p.y = gy; p.hv = 5; } if (p.y > gy + 3) p.y = gy + 3; const sg = Math.sign(L.d) || 1, lim = L.w + (sg > 0 ? L.sr : L.sl) - 0.5; let nx = 0, nz = 0, o = 0; if (Math.abs(L.d) > lim) { nx = -L.tz * sg; nz = L.tx * sg; o = Math.abs(L.d) - lim; } for (const r of t.rb) { const q = Math.hypot(p.x - r.x, p.z - r.z); if (q < r.r + 0.5) { nx = -(p.x - r.x) / q; nz = -(p.z - r.z) / q; o = r.r + 0.5 - q; } } if (o) { p.x -= nx * o; p.z -= nz * o; const vx = Math.sin(p.yaw), vz = Math.cos(p.yaw), q = vx * nx + vz * nz; p.yaw = Math.atan2(vx - 2 * q * nx, vz - 2 * q * nz); this.emit('ping', null, p); if (--p.b < 0) p.life = 0; } }
      else { const g = p.tg && !p.tg.fin ? p.tg : null; p.s += p.v * dt; const far = g ? t.ds_(g.s, p.s) : 99; let d = g && far < 34 ? g.L.d : 0; if (far > 14 || !g) for (const r of t.rb) { const q = t.ds_(r.s, p.s); if (q > -r.R - 4 && q < 34) d = (p.d < 0 ? -1 : 1) * (r.r + 2.4); } p.d += clamp(d - p.d, -dt * 22, dt * 22); const q = t.at(p.s, p.d); p.i = q.i; p.x = q.x; p.z = q.z; p.y += (q.y + t.rampH(p.s, p.d) + 0.9 - p.y) * Math.min(1, dt * 12); if (g && far < -6) p.tg = null; if (!g) p.life = Math.min(p.life, 1.6); }
      for (const k of this.karts) if (k !== p.own && p.life > 0 && Math.abs(k.y - p.y + 0.6) < 2.2 && Math.hypot(k.x - p.x, k.z - p.z) < 1.95) { if (this.strike(k, p.own, p.type)) { p.life = 0; this.emit('boom', k, p); } }
      for (const q of this.traps) if (p.life > 0 && q.arm < 0 && Math.hypot(q.x - p.x, q.z - p.z) < 1.4) { q.life = p.life = 0; this.emit('boom', null, p); }
    } this.proj = this.proj.filter(p => p.life > 0);
  }
  rank() { const K = this.karts.slice().sort((a, b) => (a.fin && b.fin ? a.place - b.place : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog)); K.forEach((k, i) => { if (this.go && k.rank !== i + 1 && !k.fin && this.time > 2) this.emit('rank', k, k.rank, i + 1); k.rank = i + 1; }); this.order = K; }
  /* ===== ذكاء المنافسين ===== */
  think(k, dt) {
    const t = this.t, a = k.ai, c = k.inp, L = k.L; if (L.w == null) { t.locate(k.x, k.z, k.i, L); } const s = k.s, v = Math.max(8, k.v); if (this.time < a.go) { c.th = 0; return; }
    if ((a.lt -= dt) < 0) { a.lt = 2.5 + this.R() * 4; a.lane = (this.R() - 0.5) * 1.15; }
    const hs = this.karts.filter(q => q.human && !q.fin), lead = hs.length ? Math.max(...hs.map(q => q.prog)) : null; k.rub = a.sk * (lead == null ? 1 : 1 + clamp((lead - k.prog) / 900, -0.075, 0.085)); if (k.wasHuman) k.rub = 0.85;
    /* الانحناء الجاي */
    let cv = 0, mx = 0; for (let q = 6; q < 12 + v * 0.95; q += 4) { const e = t.cv[Math.floor(t.wrap(s + q) / t.ds) % t.n]; cv += e; if (Math.abs(e) > Math.abs(mx)) mx = e; } const inside = clamp(mx * 24, -0.72, 0.72); let d = (Math.abs(mx) > 0.012 ? inside + a.lane * 0.25 : a.lane * 0.62) * (L.w - 1.5);
    /* صناديق ولؤلؤ */
    if (!k.item && !k.roll && this.items) { let bs = 1e9, bd = 0; for (const b of this.boxes) { const q = t.ds_(b.s, s); if (q > 3 && q < 42 && !b.off) { const m = Math.abs(b.d - L.d) + q * 0.02 + ((b.d * 7 + k.n * 3) % 3) * 0.6; if (m < bs) { bs = m; bd = b.d; } } } if (bs < 1e9) d = bd; }
    for (const p of t.pads) { const q = t.ds_(p.s, s); if (q > 2 && q < 36 && a.lane * p.d >= -0.4) d = p.d; }
    let av = 0; for (const p of this.traps) { const q = t.ds_(p.s, s); if (q > 1 && q < 24 && Math.abs(p.d - d) < 2.4 && a.sk > 0.9 - this.R() * 0.02) { d = p.d + (p.d > 0 ? -2.9 : 2.9); av = 1; } }
    for (const q of this.karts) if (q !== k) { const f = t.ds_(q.s, s); if (f > 1.5 && f < 11 && Math.abs((q.L.d || 0) - d) < 1.9 && q.v < k.v + 1) { d += (q.L.d || 0) > d || ((q.L.d || 0) === d && k.n % 2) ? -2.4 : 2.4; } }
    d = clamp(d, -(L.w - 1.4), L.w - 1.4); let look = 6 + v * 0.36, slow = 0;
    for (const r of t.rb) { const q = t.ds_(r.s, s); if (q > -r.R && q < r.R + 34) { if (!a.rb) a.rb = Math.abs(L.d) > 1 ? Math.sign(L.d) : a.lane > 0 ? 1 : -1; const e = Math.abs(q), pass = r.r + 3.3 + Math.abs(a.lane) * 2.2; d = a.rb * (e < r.R + 6 ? Math.max(pass * Math.sqrt(Math.max(0, 1 - (q > 0 ? 0 : 1) * (e / (r.R + 8)) ** 2)), 2) : Math.min(pass, L.w - 1.4)); look = q > 0 ? Math.min(look, 15) : 12; slow = 1; } else if (a.rb && q < -r.R && q > -r.R - 8) a.rb = 0; }
    const p = t.at(s + look, d), e = wrapA(Math.atan2(p.x - k.x, p.z - k.z) - k.yaw); c.st = clamp(-e * (k.drift ? 2.2 : 3.1), -1, 1); c.th = 1; c.br = 0; const sharp = Math.abs(mx), sk = a.sk; if (sharp > 0.03 && v * sharp > 1.62) { c.th = v * sharp > 1.95 ? 0 : 0.5; if (v * sharp > 2.1) c.br = 0.55; } if (slow && v > 33 && !k.boost) c.th = 0.7; if (Math.abs(e) > 1.1) { c.th = 0.35; if (v > 20) c.br = 0.4; }
    /* درفت */
    if (k.drift) { const near = Math.abs(t.cv[Math.floor(t.wrap(s + 5) / t.ds) % t.n]); c.dr = near > 0.011 && Math.sign(-e) !== -k.drift * (Math.abs(e) > 0.1 ? 1 : 2) && a.dt < 3.6; a.dt += dt; if (!c.dr) a.cd = 0.8; } else { a.cd = Math.max(0, (a.cd || 0) - dt); if (sharp > 0.017 && v > 21 && !k.air && !a.cd && !slow && Math.abs(c.st) > 0.3 && Math.sign(c.st) === Math.sign(mx) && !av) { c.dr = true; a.dt = 0; } else if (!k.air) c.dr = false; if (k.air && !k.hop && !k.trick) c.dr = k.airT > 0.12 && this.R() < 0.2; }
    /* متى يستخدم السلاح */
    c.use = false; if (k.item && (a.ut -= dt) < 0) { const K = this.karts, ah = K.find(q => q.rank === k.rank - 1), bh = K.find(q => q.rank === k.rank + 1), fa = ah ? t.ds_(ah.s, s) : 999, fb = bh ? t.ds_(s, bh.s) : 999, id = k.item; let y = false; if (id[0] === 'p' && id !== 'pearl') y = sharp < 0.014 && !k.boost && !slow; else if (id === 'falafel') y = ah && fa < 26 && fa > 2 && Math.abs((ah.L.d || 0) - L.d) < 1.8 && sharp < 0.012; else if (id === 'naal') y = !!ah && fa < 160; else if (id === 'dallah' || id === 'dates') y = bh && fb < 16 && fb > 2; else if (id === 'storm') y = k.rank > 2; else y = true; if (y || a.ut < -9) { c.use = true; a.ut = 0.7 + this.R() * 2.2; } }
  }
}
