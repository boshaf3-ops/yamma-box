/* الحلبة: خط وسط مغلق (Catmull-Rom) نعيّن عليه العرض والارتفاع والكتف، وكل الفيزياء تمشي بإحداثيات الشارع (s على الطول، d على العرض: + يمين) */
import { clamp, lerp, smooth, rng } from './geo.js';
const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };
export const SH = { sand: 0, grass: 1, pave: 2, dirt: 3, kerb: 4 };
export function makeTrack(def) {
  const C = def.pts, m = C.length, DS = 2, st = { w: def.w || 9, sh: def.sh ?? 5, st: def.st || 'sand', wall: def.wall || 'block', env: def.env || 'none', br: 0, lamp: def.lamp || 0, tun: 0 }, P = C.map(p => { if (p[3]) Object.assign(st, p[3]); const q = { x: p[0], z: p[1], y: p[2] || 0, ...st, rb: null }; if (p[3] && p[3].rb) q.rb = p[3].rb; delete st.rb; return q; });
  // عيّنة ناعمة ثم توزيع بمسافات متساوية (Catmull-Rom centripetal تقريبي بالأوزان)
  const raw = []; const knot = (a, b) => Math.max(1e-3, Math.hypot(b.x - a.x, b.z - a.z) ** 0.5);
  for (let i = 0; i < m; i++) {
    const a = P[(i + m - 1) % m], b = P[i], c = P[(i + 1) % m], d = P[(i + 2) % m], t0 = 0, t1 = t0 + knot(a, b), t2 = t1 + knot(b, c), t3 = t2 + knot(c, d), n = Math.ceil(Math.hypot(c.x - b.x, c.z - b.z) / 0.5);
    const ev = (k, t) => { const L = (p, q, u, v) => (p * (v - t) + q * (t - u)) / (v - u), A1 = L(a[k], b[k], t0, t1), A2 = L(b[k], c[k], t1, t2), A3 = L(c[k], d[k], t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3); return L(B1, B2, t1, t2); };
    for (let j = 0; j < n; j++) { const f = j / n, t = lerp(t1, t2, f); raw.push({ x: ev('x', t), z: ev('z', t), y: lerp(b.y, c.y, smooth(0, 1, f)), w: lerp(b.w, c.w, smooth(0, 1, f)), sh: lerp(b.sh, c.sh, smooth(0, 1, f)), k: i, f }); }
  }
  let L = 0; const cum = raw.map((p, i) => { const v = L, q = raw[(i + 1) % raw.length]; L += Math.hypot(q.x - p.x, q.z - p.z); return v; }), n = Math.round(L / DS), ds = L / n;
  const F = () => new Float32Array(n), t = { def, n, ds, len: L, px: F(), py: F(), pz: F(), tx: F(), tz: F(), rx: F(), rz: F(), w: F(), sl: F(), sr: F(), cv: F(), sty: [], rb: [], ramps: [], pads: [], ctrl: P, ks: new Float32Array(m) };
  for (let i = 0, j = 0; i < n; i++) { const s = i * ds; while (j < raw.length - 1 && cum[j + 1] <= s) j++; const a = raw[j], b = raw[(j + 1) % raw.length], e = (j + 1 < raw.length ? cum[j + 1] : L) - cum[j], f = e > 0 ? (s - cum[j]) / e : 0; t.px[i] = lerp(a.x, b.x, f); t.pz[i] = lerp(a.z, b.z, f); t.py[i] = lerp(a.y, b.y, f); t.w[i] = lerp(a.w, b.w, f); t.sl[i] = t.sr[i] = lerp(a.sh, b.sh, f); t.sty[i] = P[a.k]; }
  for (let k = 0, j = 0; k < m; k++) { while (raw[j].k !== k) j++; t.ks[k] = cum[j]; }
  for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; let x = t.px[b] - t.px[a], z = t.pz[b] - t.pz[a]; const l = Math.hypot(x, z); x /= l; z /= l; t.tx[i] = x; t.tz[i] = z; t.rx[i] = -z; t.rz[i] = x; }
  // الانحناء (+ لليمين)
  for (let i = 0; i < n; i++) { const a = (i + n - 2) % n, b = (i + 2) % n; t.cv[i] = Math.asin(clamp(t.tx[a] * t.tz[b] - t.tz[a] * t.tx[b], -1, 1)) / (4 * ds); }
  // الدواوير: دائرة كاملة حول نقطة من نقاط الخط
  P.forEach((p, k) => { if (!p.rb) return; const s0 = t.ks[k], R = p.rb.R || 21; t.rb.push({ ...p.rb, s: s0, R, r: p.rb.r || 8.5, x: p.x, z: p.z, y: p.y, k }); const c = Math.round(s0 / ds); for (let o = -Math.ceil((R + 14) / ds); o <= Math.ceil((R + 14) / ds); o++) { const i = (c + o + n * 2) % n, d = Math.abs(o * ds), hw = d < R ? Math.sqrt(R * R - d * d) : 0; if (hw > t.w[i]) t.w[i] = hw; const q = smooth(R + 14, R - 2, d); t.sl[i] = lerp(t.sl[i], 2.4, q); t.sr[i] = lerp(t.sr[i], 2.4, q); } });
  // الداخل ما ينطوي على نفسه في اللفّات الضيقة
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { let k = 0; for (let o = -5; o <= 5; o++) { const c = t.cv[(i + o + n) % n]; if (Math.abs(c) > Math.abs(k)) k = c; } if (Math.abs(k) > 0.004) { const mx = 1 / Math.abs(k) - 1.6; if (k > 0) t.sr[i] = Math.max(0.6, Math.min(t.sr[i], mx - t.w[i])); else t.sl[i] = Math.max(0.6, Math.min(t.sl[i], mx - t.w[i])); } }
  const sm = a => { for (let q = 0; q < 6; q++) { const c = a.slice(); for (let i = 0; i < n; i++) a[i] = Math.min(c[i], (c[(i + n - 1) % n] + c[i] * 2 + c[(i + 1) % n]) / 4); } }; sm(t.sl); sm(t.sr);
  const syl = a => { const c = a.slice(); for (let q = 0; q < 8; q++) { for (let i = 0; i < n; i++) c[i] = (a[(i + n - 1) % n] + a[i] * 2 + a[(i + 1) % n]) / 4; a.set(c); } }; syl(t.py);
  t.S = k => t.ks[Math.floor(k)] + (k % 1) * (((t.ks[(Math.floor(k) + 1) % m] - t.ks[Math.floor(k)]) + L) % L);
  for (const r of def.ramps || []) t.ramps.push({ s0: t.S(r.k), len: r.len || 9, h: r.h || 1.7, d: r.d || 0, hw: r.hw || 4.5 });
  for (const p of def.pads || []) t.pads.push({ s: t.S(p[0]), d: p[1] || 0, hw: 1.9, len: 6 });
  return Object.assign(t, methods);
}
const methods = {
  wrap(s) { s %= this.len; return s < 0 ? s + this.len : s; },
  /* نقطة على الشارع */
  at(s, d = 0, o = {}) { s = this.wrap(s); const f = s / this.ds, i = Math.floor(f) % this.n, j = (i + 1) % this.n, u = f - Math.floor(f), g = a => a[i] + (a[j] - a[i]) * u; o.tx = g(this.tx); o.tz = g(this.tz); const l = Math.hypot(o.tx, o.tz); o.tx /= l; o.tz /= l; o.w = g(this.w); o.sl = g(this.sl); o.sr = g(this.sr); o.x = g(this.px) - o.tz * d; o.z = g(this.pz) + o.tx * d; o.y = g(this.py); o.i = i; o.yaw = Math.atan2(o.tx, o.tz); o.cv = g(this.cv); return o; },
  /* أقرب مكان: يبدي من المكان القديم عشان الجسور فوق بعض ما تخرّب */
  locate(x, z, hint, o = {}) {
    const n = this.n; let bi = hint | 0, bd = 1e18; const R = o.wide || 7;
    for (let k = -R; k <= R; k++) { const i = ((hint | 0) + k + n * 2) % n, dx = x - this.px[i], dz = z - this.pz[i], q = dx * dx + dz * dz; if (q < bd) { bd = q; bi = i; } }
    const dx = x - this.px[bi], dz = z - this.pz[bi], al = dx * this.tx[bi] + dz * this.tz[bi], i = al >= 0 ? bi : (bi + n - 1) % n, j = (i + 1) % n, ax = this.px[i], az = this.pz[i], ex = this.px[j] - ax, ez = this.pz[j] - az, L2 = ex * ex + ez * ez, u = clamp(((x - ax) * ex + (z - az) * ez) / L2, 0, 1);
    o.i = bi; o.s = (i + u) * this.ds; const tx = lerp(this.tx[i], this.tx[j], u), tz = lerp(this.tz[i], this.tz[j], u), l = Math.hypot(tx, tz); o.tx = tx / l; o.tz = tz / l; o.d = -(x - ax - ex * u) * o.tz + (z - az - ez * u) * o.tx; o.y = lerp(this.py[i], this.py[j], u); o.w = lerp(this.w[i], this.w[j], u); o.sl = lerp(this.sl[i], this.sl[j], u); o.sr = lerp(this.sr[i], this.sr[j], u); o.sty = this.sty[i]; return o;
  },
  ds_(a, b) { let d = (a - b) % this.len; if (d > this.len / 2) d -= this.len; if (d < -this.len / 2) d += this.len; return d; },
  rampH(s, d) { for (const r of this.ramps) { const q = this.ds_(s, r.s0); if (q >= 0 && q <= r.len && Math.abs(d - r.d) < r.hw) return r.h * (q / r.len) ** 1.25; } return 0; },
  padAt(s, d) { for (const p of this.pads) { const q = this.ds_(s, p.s); if (q >= -p.len / 2 && q <= p.len / 2 && Math.abs(d - p.d) < p.hw + 0.7) return p; } return null; },
  /* فحص: الشارع ما يقرب من نفسه، واللفّات مو أضيق من العرض */
  check() { const out = []; for (let i = 0; i < this.n; i++) { const r = 1 / Math.max(1e-6, Math.abs(this.cv[i])); if (r < this.w[i] + 0.8) out.push(`tight s=${(i * this.ds) | 0} r=${r.toFixed(1)} w=${this.w[i].toFixed(1)} (${this.px[i] | 0},${this.pz[i] | 0})`); for (let j = i + 30; j < this.n; j += 1) { if (this.n - j + i < 30) break; const d = Math.hypot(this.px[i] - this.px[j], this.pz[i] - this.pz[j]), need = this.w[i] + this.w[j] + Math.max(this.sl[i], this.sr[i]) + Math.max(this.sl[j], this.sr[j]) + 2; if (d < need && Math.abs(this.py[i] - this.py[j]) < 5.5) { out.push(`near s=${(i * this.ds) | 0}/${(j * this.ds) | 0} d=${d.toFixed(0)}<${need.toFixed(0)} (${this.px[i] | 0},${this.pz[i] | 0})`); break; } } } return out; }
};
/* فهرس مكاني: هل المكان فاضي من الشوارع؟ */
export function makeClear(t) {
  const G = 24, M = new Map(), key = (a, b) => a * 4096 + b; for (let i = 0; i < t.n; i++) { const k = key(Math.floor(t.px[i] / G), Math.floor(t.pz[i] / G)); (M.get(k) || M.set(k, []).get(k)).push(i); } const used = [];
  return { road(x, z, r) { const c = Math.ceil((r + 26) / G), a = Math.floor(x / G), b = Math.floor(z / G); for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) { const l = M.get(key(a + i, b + j)); if (l) for (const q of l) if (Math.hypot(x - t.px[q], z - t.pz[q]) < t.w[q] + Math.max(t.sl[q], t.sr[q]) + r) return false; } return true; }, free(x, z, r) { for (const u of used) if (Math.hypot(x - u[0], z - u[1]) < r + u[2]) return false; return this.road(x, z, r); }, take(x, z, r) { used.push([x, z, r]); }, used };
}
