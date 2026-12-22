/* شخصيات المجلس فايتر بالـ3D: راس كبير (ستايل لعبة)، وجه مرسوم على خامة، وشعر/لحية/غترة/خوذة مجسّمة */
import { T, B, lin, shade, clamp, lerp, smooth, carMat } from './geo.js';

const R = 0.4, PI = Math.PI;
export const NAMES = {
  solar: 'عزوز', ember: 'شافع', gale: 'خلودي', rose: 'جوجو', gamer: 'حمودي', feast: 'خالدن', flash: 'مصطفى', pixl: 'عموري', alba: 'أحمد ألبا', ai: 'فهد',
  ammar: 'عمار', boku: 'محمد بابكو', osama: 'أسامة', bushafi: 'بو شافع', aftan: 'عفتان', tokhm: 'تخم شربتي', khu: 'خو السره'
};
export const IDS = Object.keys(NAMES);
export const charK = id => S[id].k || 1;

/* نقطة على الراس: a الزاوية من الوجه، e الارتفاع، o البعد عن الجلد */
let jaw = 0;
function hp(a, e, o = 0) {
  const r = R + o, y = Math.sin(e), c = Math.cos(e), d = y < 0 ? 1 + jaw * y * y * 1.6 : 1;
  return [r * c * Math.sin(a) * d * 0.98, r * y * 1.02, r * c * Math.cos(a) * 0.97 * (y < 0 ? lerp(1, d, 0.6) : 1)];
}
/* غطا على الراس من خط الشعر لفوق */
function shell(b, lo, th, c, mt = 'hair', { nu = 36, nv = 8, top = PI / 2, wob } = {}) {
  b.surf(nu, nv, (u, v) => { const a = (u - 0.5) * PI * 2, e = lerp(lo(a), top, v), t = th * smooth(-0.02, 0.22, v) + (wob ? wob(a, e) * smooth(0, 0.3, v) : 0); return hp(a, e, 0.004 + t); }, c, mt, { wrap: true });
}
const A = Math.abs;
const line = (front, side, back) => a => { const k = A(a); return k < 0.85 ? front : k < 1.25 ? lerp(front, side, smooth(0.85, 1.25, k)) : k < 1.75 ? lerp(side, side + 0.12, smooth(1.25, 1.75, k)) : lerp(side + 0.12, back, smooth(1.75, 2.3, k)); };
/* خصلة: مخروط معقوف من القاعدة للطرف */
function spike(b, p0, p1, r, c, bend = [0, 0, 0], mt = 'hair', seg = 6) {
  const a = new T.Vector3(...p0), z = new T.Vector3(...p1), m = a.clone().lerp(z, 0.5).add(new T.Vector3(...bend)), d = z.clone().sub(a).normalize(), x = new T.Vector3(0, 1, 0).cross(d); if (x.lengthSq() < 0.01) x.set(1, 0, 0); x.normalize(); const y = d.clone().cross(x);
  b.surf(seg, 5, (u, v) => { const t = v, q = a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(m, 2 * t * (1 - t)).addScaledVector(z, t * t), k = r * (1 - t) ** 0.75, an = u * PI * 2; return q.addScaledVector(x, Math.cos(an) * k).addScaledVector(y, Math.sin(an) * k).toArray(); }, c, mt, { wrap: true });
}
/* لحية مجسّمة: من تحت الفم للذقن */
function beard(b, c, th = 0.045, up = -0.05, long = 0) {
  b.surf(26, 8, (u, v) => {
    const a = lerp(-1.62, 1.62, u), k = A(a), top = k > 1.15 ? lerp(up - 0.12, 0.18, smooth(1.15, 1.6, k)) : lerp(-0.72, up - 0.12, smooth(0.42, 1.0, k)), e = lerp(-1.35, top, v), t = th * smooth(0, 0.25, 1 - v) * (1 - 0.6 * smooth(1.2, 1.62, k)) + 0.004;
    const p = hp(a, e, t); p[1] -= long * smooth(0, 0.9, 1 - v) * Math.cos(clamp(a, -1.5, 1.5)); return p;
  }, c, 'hair');
}
function ghutra(b, colors, agal = '#111', { len = 0.34, open = 0.95 } = {}) {
  shell(b, a => A(a) < 1 ? 0.42 : 0.25, 0.05, colors, 'cloth', { nu: 48, nv: 10 });
  const col = typeof colors === 'function' ? colors : () => colors;
  const dr = (u, v) => {
    const a = lerp(open, PI * 2 - open, u), back = smooth(0.7, 2.2, A(a > PI ? a - 2 * PI : a)), y = lerp(0.2, -R - len * (0.72 + 0.4 * back), v), e = Math.asin(clamp(y / R, -1, 1)), fl = v * v * 0.17 + 0.05 + Math.sin(a * 11) * 0.012 * v;
    const r = y > -0.1 ? Math.max(R * Math.cos(e), 0.36) + fl : 0.375 + fl; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.95 - 0.02 * v];
  };
  b.surf(54, 14, dr, (u, v) => col(u * 1.4, v), 'cloth', { flip: true }); b.surf(27, 7, dr, (u, v) => col(u * 1.4, v), 'cloth');
  if (agal) for (const k of [0, 1]) b.tor(R * 0.93, 0.03, agal, 'cloth', 0, 0.2 + k * 0.055, -0.01, PI / 2 - 0.12, 0, 0, PI * 2, 28, 7);
}
const wave = (c1, c2, n = 26) => (u, v) => (Math.floor(u * n * 2) + Math.floor(v * 13)) % 2 ? c1 : c2;

/* ---------- الوجه (كانفس): الوحدة = نصف قطر الراس، y لتحت ---------- */
function face(g, s) {
  g.save(); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.fillStyle = s.skin; g.fillRect(0, 0, 512, 512);
  g.translate(256, 256); g.scale(170.67, 256);
  const ell = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const blur = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const dk = shade(s.skin, 0.72), kid = s.kid, E = s.eye || {}, ey = kid ? 0.06 : 0.0, ex = kid ? 0.37 : 0.35, es = (E.s || 1) * (kid ? 1 : 0.84);
  blur(-0.62, 0.34, 0.34, kid ? '#ff6a5a55' : '#d0584022'); blur(0.62, 0.34, 0.34, kid ? '#ff6a5a55' : '#d0584022');
  blur(0, 0.95, 0.6, dk + '66'); blur(0, 0.2, 0.2, dk + '30');
  // لحية مرسومة
  const bd = s.beard;
  if (bd) {
    const c = bd.c || s.hair; g.fillStyle = bd.t === 'stubble' ? c + '88' : c;
    if (bd.t !== 'stache') {
      g.beginPath(); g.moveTo(-1.36, -0.25); g.lineTo(-1.18, -0.2); g.quadraticCurveTo(-1.05, 0.22, -0.72, 0.27); g.quadraticCurveTo(-0.42, 0.24, -0.27, 0.3); g.quadraticCurveTo(0, 0.24, 0.27, 0.3); g.quadraticCurveTo(0.42, 0.24, 0.72, 0.27); g.quadraticCurveTo(1.05, 0.22, 1.18, -0.2); g.lineTo(1.36, -0.25); g.lineTo(1.36, 0.35); g.lineTo(1.2, 1.1); g.lineTo(-1.2, 1.1); g.lineTo(-1.36, 0.35); g.fill();
    }
    g.strokeStyle = shade(c, 0.7) + '88'; g.lineWidth = 0.012;
    if (bd.t !== 'stache') for (let i = 0; i < 90; i++) { const x = -1.2 + (i * 0.618 % 1) * 2.4, y = 0.42 + (i * 0.377 % 1) * 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + x * 0.05, y + 0.08); g.stroke(); }
    if (bd.t === 'stache' || bd.st) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0.24); g.quadraticCurveTo(0.2, 0.2, 0.42, 0.42); g.quadraticCurveTo(0.2, 0.42, 0, 0.35); g.quadraticCurveTo(-0.2, 0.42, -0.42, 0.42); g.quadraticCurveTo(-0.2, 0.2, 0, 0.24); g.fill(); }
  }
  // عيون
  for (const k of [-1, 1]) {
    const x = ex * k, rx = 0.155 * es, ry = (kid ? 0.195 : 0.125) * es, open = E.open ?? 1;
    ell(x, ey + 0.012, rx * 1.12, ry * open * 1.12, shade(s.skin, 0.6)); ell(x, ey, rx, ry * open, '#fff');
    g.save(); g.beginPath(); g.ellipse(x, ey, rx, ry * open, 0, 0, 7); g.clip();
    const ix = x - k * 0.018, iy = ey + 0.008, ir = kid ? 0.115 * es : 0.088 * es; const q = g.createRadialGradient(ix, iy + ir * 0.5, 0, ix, iy, ir * 1.5); q.addColorStop(0, E.iris || '#7a4a22'); q.addColorStop(1, '#1c0d06'); ell(ix, iy, ir, ir * 1.35, q); ell(ix, iy, ir * 0.5, ir * 0.7, '#0a0504');
    ell(ix + 0.035, iy - ir * 0.62, ir * 0.36, ir * 0.42, '#fff'); ell(ix - 0.035, iy + ir * 0.55, ir * 0.17, ir * 0.2, '#ffffffcc');
    g.fillStyle = '#00000030'; g.fillRect(x - rx, ey - ry, rx * 2, ry * 0.42); g.restore();
    g.strokeStyle = '#1a0c07'; g.lineWidth = kid ? 0.036 : 0.03; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, ey, rx * 1.05, ry * open * 1.06, 0, PI * 1.06, PI * 1.94); g.stroke();
    if (E.lash) for (let i = 0; i < 3; i++) { g.lineWidth = 0.022; g.beginPath(); g.moveTo(x + k * rx * (0.65 + i * 0.16), ey - ry * (0.8 - i * 0.3)); g.lineTo(x + k * rx * (1.05 + i * 0.2), ey - ry * (1.25 - i * 0.42)); g.stroke(); }
    // حاجب
    const w = s.brow || {}, th = (w.t || 0.05), ang = w.a ?? 0.1, by = ey - ry - 0.1 - (w.y || 0); g.fillStyle = w.c || s.hair; g.beginPath(); g.moveTo(x - k * 0.17, by + ang * 0.9); g.quadraticCurveTo(x, by - 0.05, x + k * 0.21, by - ang * 0.25); g.quadraticCurveTo(x, by - 0.05 + th * 1.9, x - k * 0.16, by + ang * 0.9 + th * 1.5); g.fill();
  }
  // فم
  const my = kid ? 0.46 : 0.47; g.lineCap = 'round'; g.strokeStyle = '#4a1a12'; g.lineWidth = 0.028;
  const mouth = s.mouth || 'smile';
  if (mouth === 'smile') { g.beginPath(); g.moveTo(-0.2, my - 0.03); g.quadraticCurveTo(0, my + 0.11, 0.2, my - 0.03); g.stroke(); }
  else if (mouth === 'grin' || mouth === 'laugh') { const h = mouth === 'laugh' ? 0.24 : 0.14, w = mouth === 'laugh' ? 0.27 : 0.25; g.fillStyle = '#5a1512'; g.beginPath(); g.moveTo(-w, my - 0.05); g.quadraticCurveTo(0, my + 0.0, w, my - 0.05); g.quadraticCurveTo(w * 0.7, my + h, 0, my + h); g.quadraticCurveTo(-w * 0.7, my + h, -w, my - 0.05); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(-1, my - 0.1, 2, mouth === 'laugh' ? 0.15 : 0.17); if (mouth === 'laugh') ell(0, my + h, 0.15, 0.07, '#e0605a'); g.restore(); g.lineWidth = 0.02; g.stroke(); }
  else if (mouth === 'smirk') { g.beginPath(); g.moveTo(-0.15, my + 0.02); g.quadraticCurveTo(0.05, my + 0.07, 0.21, my - 0.05); g.stroke(); }
  else if (mouth === 'flat') { g.beginPath(); g.moveTo(-0.15, my + 0.01); g.lineTo(0.15, my + 0.01); g.stroke(); }
  else if (mouth === 'frown') { g.beginPath(); g.moveTo(-0.18, my + 0.06); g.quadraticCurveTo(0, my - 0.03, 0.18, my + 0.06); g.stroke(); }
  if (s.faceFn) s.faceFn(g, ell, blur);
  g.restore();
}

/* ---------- الملابس (كانفس 512×512: النص = الصدر، الأطراف = الظهر) ---------- */
const both = (g, f) => { for (const x of [0, 512]) { g.save(); g.translate(x, 0); f(g); g.restore(); } };
const txt = (g, t, x, y, px, c, st, font = 'Cairo') => { g.font = `900 ${px}px ${font}, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (st) { g.strokeStyle = st; g.lineWidth = px * 0.16; g.lineJoin = 'round'; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); };
const back = (g, name, c, st) => both(g, q => txt(q, name, 0, 190, name.length > 6 ? 62 : 80, c, st));
const folds = (g, c = '#00000018') => { g.strokeStyle = c; g.lineWidth = 7; for (let i = 0; i < 12; i++) { const x = i * 43 + 10; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + 12, 380, x - 4, 300); g.stroke(); } };
const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, 512, 512); };
const collar = (g, c, w = 46, d = 90) => { g.fillStyle = c; g.beginPath(); g.moveTo(256 - w, 0); g.lineTo(256, d); g.lineTo(256 + w, 0); g.fill(); };
const stripes = (g, c1, c2) => { fill(g, c1); g.fillStyle = c2; for (let i = 0; i < 4; i++) g.fillRect(0, 70 + i * 118, 512, 58); };
const cover = (g, c, hi, name) => { fill(g, c); g.fillStyle = hi; g.fillRect(0, 0, 512, 150); g.fillStyle = '#cfd6df'; g.fillRect(0, 300, 512, 34); g.strokeStyle = '#0006'; g.lineWidth = 5; g.beginPath(); g.moveTo(256, 40); g.lineTo(256, 512); g.stroke(); g.fillStyle = '#0003'; for (const x of [165, 292]) { g.fillRect(x, 170, 58, 66); } g.fillStyle = shade(c, 0.75); collar(g, shade(c, 0.7), 50, 62); };
const thobe = (g, name) => { fill(g, '#f4f2ee'); folds(g, '#8a93a522'); g.strokeStyle = '#b9bfca'; g.lineWidth = 5; g.beginPath(); g.moveTo(256, 20); g.lineTo(256, 230); g.stroke(); g.fillStyle = '#dfe3ea'; g.fillRect(196, 0, 120, 26); g.fillStyle = '#c3c9d4'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(256, 58 + i * 46, 6, 0, 7); g.fill(); } g.strokeRect(300, 130, 62, 70); };

const S = {
  solar: { kid: 1, k: 0.9, skin: '#f1bb8e', hair: '#3f2214', brow: { t: 0.06, a: 0.13 }, mouth: 'smirk', w: 0.95,
    torso(g) { fill(g, '#f6f2ea'); g.fillStyle = '#e2a91f'; g.beginPath(); g.moveTo(170, 0); g.lineTo(300, 330); g.lineTo(340, 330); g.lineTo(216, 0); g.fill(); g.beginPath(); g.moveTo(342, 0); g.lineTo(212, 330); g.lineTo(172, 330); g.lineTo(296, 0); g.fill(); g.fillStyle = '#f1bb8e'; g.beginPath(); g.moveTo(216, 0); g.lineTo(256, 100); g.lineTo(296, 0); g.fill(); g.fillStyle = '#e2a91f'; g.fillRect(0, 380, 512, 62); g.fillStyle = '#b9820e'; g.fillRect(0, 436, 512, 8); g.fillStyle = '#25409a'; g.fillRect(0, 444, 512, 70); both(g, q => { q.strokeStyle = '#e2a91f'; q.lineWidth = 20; q.beginPath(); q.arc(0, 190, 64, 0.4, 5.4); q.stroke(); q.beginPath(); q.arc(0, 190, 26, 2, 7); q.stroke(); }); },
    arm: ['none', '#f1bb8e', '#f1bb8e'], legs: ['#25409a', '#e2b12f'],
    head(b, c) { shell(b, line(0.5, -0.25, -0.75), 0.085, c); for (let i = -4; i <= 4; i++) { const a = i * 0.21, p = hp(a, 0.72, 0.07); spike(b, p, hp(a * 1.12, 0.2 + (i % 2 ? 0.02 : 0.12), 0.07), 0.085, c, [0, 0.02, 0.06]); } for (let i = 0; i < 9; i++) { const a = 1.5 + i * 0.41; spike(b, hp(a, 0.1, 0.05), hp(a, -0.75, 0.13), 0.1, c, [0, 0, 0]); } for (let i = 0; i < 7; i++) { const a = i * 0.9; spike(b, hp(a, 1.1, 0.06), hp(a + 0.5, 0.75, 0.17), 0.09, c); } },
    acc(b) { b.mir(s => { b.cyl(0.082, 0.082, 0.05, '#25409a', 'cloth', s * 0.25, 0.32, 0.36, 1.2, 0, 0, 12); }); } },
  ember: { kid: 1, k: 0.86, skin: '#efb58a', hair: '#4a2a18', brow: { t: 0.055, a: 0.05 }, mouth: 'smile', w: 0.92,
    torso(g) { stripes(g, '#f0893a', '#414a63'); collar(g, '#fff', 60, 80); g.fillStyle = '#efb58a'; g.beginPath(); g.moveTo(232, 0); g.lineTo(256, 44); g.lineTo(280, 0); g.fill(); back(g, 'شافع', '#fff', '#2a3044'); }, arm: ['short', '#f0893a', '#efb58a', '#414a63'], legs: ['#38415c', '#f0893a', 1],
    head(b, c) { shell(b, line(0.55, 0.1, -0.35), 0.07, c); let n = 0; for (let j = 0; j < 6; j++) { const e = -0.25 + j * 0.31, m = Math.max(1, Math.round(15 * Math.cos(Math.max(e, 0)))); for (let i = 0; i < m; i++) { const a = (i + (j % 2) * 0.5) / m * PI * 2, k = A(((a + PI) % (2 * PI)) - PI), lo = k < 1 ? 0.52 : k < 1.6 ? 0.12 : -0.4; if (e < lo) continue; n++; b.ico(0.088 + (n * 7 % 5) * 0.006, n % 3 ? c : shade(c, 1.18), 'hair', ...hp(a, e, 0.085)); } } } },
  gale: { kid: 1, k: 0.86, skin: '#f0b98e', hair: '#4b2817', brow: { t: 0.055, a: 0.12 }, mouth: 'grin', w: 0.92,
    torso(g) { stripes(g, '#1f8f4d', '#2c4460'); collar(g, '#fff', 60, 80); g.fillStyle = '#f0b98e'; g.beginPath(); g.moveTo(232, 0); g.lineTo(256, 44); g.lineTo(280, 0); g.fill(); back(g, 'خلودي', '#fff', '#12351f'); }, arm: ['short', '#1f8f4d', '#f0b98e', '#2c4460'], legs: ['#2f3a58', '#1f8f4d', 1],
    head(b, c) { shell(b, line(0.52, 0.0, -0.55), 0.075, c); for (let i = -4; i <= 4; i++) { const a = i * 0.2; spike(b, hp(a - 0.15, 0.85, 0.07), hp(a + 0.18, 0.28 + (i % 2) * 0.08, 0.08), 0.085, c, [0, 0.03, 0.06]); } for (let i = 0; i < 6; i++) spike(b, hp(PI + (i - 2.5) * 0.5, 0.95, 0.05), hp(PI + (i - 2.5) * 0.62, 0.95 + (i % 2) * 0.3, 0.2), 0.08, c); for (let i = 0; i < 8; i++) { const a = 1.7 + i * 0.41; spike(b, hp(a, 0, 0.05), hp(a, -0.6, 0.09), 0.09, c); } } },
  rose: { kid: 1, k: 0.82, skin: '#f7c6a2', hair: '#7a4527', eye: { s: 1.12, lash: 1, iris: '#8a5a30' }, brow: { t: 0.03, a: 0.0 }, mouth: 'smile', w: 0.86,
    torso(g) { fill(g, '#f9b7cb'); folds(g, '#e07a9c55'); g.fillStyle = '#ef8cab'; g.fillRect(0, 300, 512, 34); g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(i * 20, 8, 12, 0, 7); g.fill(); } for (let i = 0; i < 16; i++) { const x = i * 34 + 8, y = 430 + (i % 2) * 40; g.fillStyle = '#e8557f'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 9, y + Math.sin(k * 1.26) * 9, 7, 0, 7); g.fill(); } g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }, arm: ['puff', '#f9b7cb', '#f7c6a2'], legs: ['#f9b7cb', '#ee7fa0', 1],
    faceFn(g, ell) { ell(0, 0.5, 0.09, 0.03, '#e8708088'); },
    head(b, c) { shell(b, line(0.5, 0.02, -0.5), 0.07, c); const lt = shade(c, 1.2); b.mir(s => { spike(b, hp(s * 0.12, 0.95, 0.07), hp(s * 1.12, 0.05, 0.07), 0.12, c, [s * 0.04, 0.05, 0.13]); spike(b, hp(s * 1.15, 0.25, 0.05), [s * 0.44, -0.52, 0.1], 0.07, lt, [s * 0.09, 0, 0.05]); });
      const pt = [[0, 0.3, -0.36, 0.13], [0, 0.26, -0.56, 0.17], [0.02, 0.05, -0.7, 0.19], [-0.03, -0.2, -0.72, 0.18], [0.03, -0.42, -0.68, 0.15], [-0.02, -0.6, -0.62, 0.1], [0.02, -0.72, -0.6, 0.04]]; for (let i = 0; i < pt.length - 1; i++) { const p = pt[i], q = pt[i + 1]; b.limb(p.slice(0, 3), q.slice(0, 3), p[3], q[3], i % 2 ? lt : c, 'hair', 10); } for (let i = 0; i < 6; i++) spike(b, [Math.sin(i) * 0.1, 0.1 - i * 0.1, -0.72], [Math.sin(i * 2.1) * 0.26, -0.1 - i * 0.13, -0.78], 0.07, i % 2 ? c : lt, [0.06 * Math.cos(i), 0, -0.06]);
      const pk = '#f487ae', dp = '#d85c88'; b.mir(s => { b.sph(0.17, pk, 'cloth', s * 0.17, 0.42, -0.34, 1.15, 0.72, 0.4); b.sph(0.1, dp, 'cloth', s * 0.12, 0.42, -0.29, 0.9, 0.5, 0.4); spike(b, [s * 0.03, 0.38, -0.38], [s * 0.2, 0.05, -0.62], 0.07, pk, [s * 0.08, 0, 0]); }); b.sph(0.07, dp, 'cloth', 0, 0.42, -0.35); } },
  gamer: { kid: 1, k: 0.95, skin: '#eeb58b', hair: '#1d1a1c', brow: { t: 0.07, a: 0.13 }, mouth: 'flat', w: 1.12,
    torso(g) { fill(g, '#6a6a70'); folds(g); g.fillStyle = '#5a5a60'; g.fillRect(190, 0, 132, 18); both(g, q => { q.fillStyle = '#f2f2f2'; q.fillRect(-34, 160, 68, 20); q.fillRect(-10, 136, 20, 68); q.fillStyle = '#e24b4b'; q.beginPath(); q.arc(74, 150, 13, 0, 7); q.fill(); q.fillStyle = '#4bb0e2'; q.beginPath(); q.arc(98, 178, 13, 0, 7); q.fill(); }); }, arm: ['short', '#6a6a70', '#eeb58b'], legs: ['#4a4246', '#33405e'],
    head(b, c) { shell(b, line(0.55, 0.05, -0.55), 0.085, c); for (let i = 0; i < 46; i++) { const a = i * 2.399, e = 1.45 - i * 0.045, k = A(((a + PI) % (2 * PI)) - PI); if (e < (k < 1.4 ? 0.62 : -0.2)) continue; spike(b, hp(a, e, 0.06), hp(a + 0.35, e - 0.12, 0.17), 0.075, i % 3 ? c : '#38343a', [0, 0.03, 0]); } for (let i = -3; i <= 3; i++) spike(b, hp(i * 0.25, 0.7, 0.07), hp(i * 0.25 + 0.1, 0.33, 0.09), 0.08, c, [0, 0.02, 0.05]); } },
  feast: { k: 1.0, skin: '#d99a6c', hair: '#3a3436', brow: { t: 0.05, a: -0.02 }, mouth: 'laugh', beard: { t: 'short' }, w: 1.02,
    torso(g) { fill(g, '#33343c'); g.fillStyle = '#c98a35'; g.beginPath(); g.moveTo(0, 0); g.lineTo(300, 0); g.lineTo(120, 260); g.lineTo(0, 260); g.fill(); g.fillStyle = '#ececec'; g.beginPath(); g.moveTo(300, 0); g.lineTo(400, 0); g.lineTo(250, 512); g.lineTo(0, 512); g.lineTo(0, 260); g.lineTo(120, 260); g.fill(); back(g, 'خالدن', '#fff', '#8a5a18'); }, arm: ['short', '#c98a35', '#d99a6c', '#c98a35', '#33343c'], legs: ['#3c4468', '#2b3860', 1],
    head(b, c) { shell(b, line(0.62, 0.05, -0.3), 0.045, c); for (let i = -3; i <= 3; i++) spike(b, hp(i * 0.2, 0.66, 0.04), hp(i * 0.24, 1.25, 0.11), 0.09, i % 2 ? c : '#57504f', [0, 0.05, 0.03]); beard(b, c, 0.03); } },
  flash: { k: 1.0, skin: '#d4986c', hair: '#3b241a', brow: { t: 0.05, a: 0.02 }, mouth: 'smile', beard: { t: 'full', st: 1 }, w: 1.12,
    torso(g) { fill(g, '#2c3656'); folds(g); g.strokeStyle = '#1b2340'; g.lineWidth = 8; g.beginPath(); g.moveTo(256, 60); g.lineTo(256, 512); g.stroke(); g.fillStyle = '#23191a'; g.beginPath(); g.moveTo(206, 0); g.lineTo(256, 90); g.lineTo(306, 0); g.fill(); both(g, q => { q.strokeStyle = '#e9edf5'; q.lineWidth = 12; q.strokeRect(-56, 140, 112, 78); q.beginPath(); q.arc(0, 180, 26, 0, 7); q.stroke(); q.fillStyle = '#3ed0d0'; q.beginPath(); q.arc(0, 180, 14, 0, 7); q.fill(); }); }, arm: ['long', '#2c3656', '#2c3656'], legs: ['#4b4042', '#2c3656'],
    head(b, c) { shell(b, line(0.6, 0.05, -0.35), 0.03, c); beard(b, c, 0.05); b.mir(s => { b.tor(0.115, 0.014, '#c9c4bd', 'chrome', s * 0.15, 0.03, 0.385, 0, s * 0.3, 0, PI * 2, 18, 5); b.sph(0.112, '#2a2f3c', 'glass', s * 0.15, 0.025, 0.375, 1, 0.92, 0.22); b.limb([s * 0.26, 0.05, 0.33], [s * 0.4, 0.04, 0.02], 0.012, 0.012, '#c9c4bd', 'chrome', 5); }); b.box(0.09, 0.016, 0.02, '#c9c4bd', 'chrome', 0, 0.07, 0.41); },
    acc(b) { b.tor(0.2, 0.05, '#36426a', 'cloth', 0, 0.56, -0.06, PI / 2 - 0.25, 0, 0, PI * 2, 18, 8); b.sph(0.15, '#2c3656', 'cloth', 0, 0.5, -0.22, 1.2, 0.9, 0.55); b.box(0.2, 0.13, 0.07, '#b9bec6', 'steel', 0, 0.27, 0.27); b.box(0.2, 0.04, 0.075, '#23262e', 'plastic', 0, 0.3, 0.27); b.cyl(0.05, 0.055, 0.08, '#23262e', 'plastic', 0, 0.26, 0.33, PI / 2); b.sph(0.042, '#39c8c8', 'glass', 0, 0.26, 0.365, 1, 1, 0.4); b.mir(s => b.limb([s * 0.09, 0.33, 0.25], [s * 0.13, 0.58, 0.06], 0.012, 0.012, '#b06a2c', 'cloth', 5)); } },
  pixl: { k: 1.05, skin: '#d99a70', hair: '#251c1c', brow: { t: 0.06, a: 0.14 }, mouth: 'flat', beard: { t: 'full', st: 1 }, w: 1.32,
    torso(g) { fill(g, '#f58a1d'); folds(g, '#00000014'); g.fillStyle = '#d96f0c'; g.fillRect(190, 0, 132, 16); txt(g, 'PIXL', 256, 190, 74, '#161616', 0, 'Arial Black'); both(g, q => txt(q, 'PIXL', 0, 190, 84, '#161616', 0, 'Arial Black')); }, arm: ['short', '#f58a1d', '#d99a70'], legs: ['#3e3638', '#2b3350'],
    faceFn(g, ell, blur) { blur(-1.15, -0.45, 0.4, '#2a1c1c55'); blur(1.15, -0.45, 0.4, '#2a1c1c55'); },
    head(b, c) { beard(b, c, 0.07, 0.0, 0.03); b.mir(s => { const x = s * 0.15; b.box(0.23, 0.02, 0.02, '#111', 'plastic', x, 0.09, 0.39, 0, s * 0.28); b.box(0.2, 0.014, 0.018, '#111', 'plastic', x, -0.05, 0.39, 0, s * 0.28); b.box(0.016, 0.15, 0.018, '#111', 'plastic', x + s * 0.105, 0.02, 0.36, 0, s * 0.28); b.box(0.016, 0.15, 0.018, '#111', 'plastic', x - s * 0.1, 0.02, 0.415); b.limb([s * 0.26, 0.07, 0.35], [s * 0.4, 0.05, 0.02], 0.013, 0.013, '#111', 'plastic', 5); }); } },
  alba: { k: 1.02, skin: '#cf9468', hair: '#231c1c', brow: { t: 0.06, a: 0.12 }, mouth: 'flat', beard: { t: 'short', st: 1 }, w: 1.1,
    torso(g) { cover(g, '#46506e', '#ea6a25'); g.fillStyle = '#fff'; txt(g, 'ALBA', 182, 112, 34, '#fff'); both(g, q => txt(q, 'ALBA', 0, 88, 70, '#fff')); }, arm: ['long', '#46506e', '#46506e', '#cfd6df'], legs: ['#46506e', '#33343a'],
    head(b, c) { shell(b, line(0.62, 0.08, -0.3), 0.03, c); beard(b, c, 0.032); }, acc(b) { b.tor(0.035, 0.01, '#cfd6df', 'chrome', -0.17, 0.42, 0.21, 0.3, 0, 0, PI * 2, 12, 5); b.box(0.03, 0.09, 0.015, '#cfd6df', 'chrome', -0.17, 0.34, 0.235); } },
  ai: { k: 1.05, skin: '#d99c6e', hair: '#33303a', brow: { t: 0.065, a: 0.13 }, mouth: 'frown', beard: { t: 'full', st: 1 }, w: 1.18, torso: g => thobe(g), arm: ['long', '#f4f2ee', '#f4f2ee'], legs: ['#f4f2ee', '#5a5662', 2],
    head(b, c) { shell(b, line(0.55, 0.05, -0.4), 0.07, c, 'hair', { wob: (a, e) => Math.sin(a * 9 + e * 6) * 0.014 }); for (let i = -4; i <= 4; i++) spike(b, hp(i * 0.2 - 0.1, 0.62, 0.05), hp(i * 0.22 + 0.16, 1.1, 0.12), 0.1, i % 2 ? c : '#4c4856', [0.03, 0.03, 0.05]); beard(b, c, 0.065, 0, 0.03); } },
  ammar: { k: 0.98, skin: '#c98d60', hair: '#241a18', brow: { t: 0.05, a: 0.03 }, mouth: 'grin', beard: { t: 'full', st: 1 }, w: 1.0,
    torso(g) { fill(g, '#f7f7f5'); txt(g, 'Bahrain', 256, 150, 54, '#1b1b1b'); for (let i = 0; i < 9; i++) { const x = i * 64; g.fillStyle = i % 2 ? '#c98f1f' : '#22201f'; g.beginPath(); g.moveTo(x, 210); g.lineTo(x + 32, 262); g.lineTo(x, 314); g.lineTo(x - 32, 262); g.fill(); } both(g, q => { txt(q, 'BAHRAIN', 0, 130, 50, '#c8102e'); }); g.fillStyle = '#22201f'; g.fillRect(0, 410, 512, 110); }, arm: ['short', '#f7f7f5', '#c98d60', '#c98f1f', '', '#2a2629'], legs: ['#2a2629', '#f0f0f0', 1],
    head(b, c) { beard(b, c, 0.04); shell(b, line(0.6, 0.1, -0.3), 0.02, c); shell(b, a => A(a) < 1 ? 0.55 : A(a) < 1.9 ? 0.4 : 0.08, 0.12, '#f4f4f2', 'plastic'); for (const x of [-2, -1, 0, 1, 2]) for (const e of [0.75, 1.15, 1.62, 2.1]) { const p = hp(x * 0.05 / Math.max(0.2, 1), e, 0.105), q = [x * 0.115, p[1], p[2]]; q[1] -= x * x * 0.012; b.in([...q, e > 1.57 ? -(e - 1.57) - 0.1 : (1.57 - e), 0, 0], k => k.sph(0.045, '#1c1c22', 'plastic', 0, 0, 0, 0.75, 0.5, 1.7, 8)); } b.mir(s => { b.limb(hp(s * 1.35, 0.35, 0.02), hp(s * 0.5, -1.0, 0.05), 0.012, 0.012, '#1c1c22', 'cloth', 5); }); } },
  boku: { k: 1.02, skin: '#d29667', hair: '#231b1a', brow: { t: 0.06, a: 0.11 }, mouth: 'flat', beard: { t: 'stubble', st: 1 }, w: 1.1,
    torso(g) { cover(g, '#2b3856', '#2b3856'); g.fillStyle = '#dfe5ec'; g.fillRect(150, 0, 30, 300); g.fillRect(332, 0, 30, 300); g.fillStyle = '#fff'; g.fillRect(300, 180, 52, 34); g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(318, 180); for (let i = 0; i < 5; i++) { g.lineTo(326, 183.4 + i * 6.8); g.lineTo(318, 186.8 + i * 6.8); } g.lineTo(352, 214); g.lineTo(352, 180); g.fill(); g.fillStyle = '#fff'; g.fillRect(166, 182, 60, 28); txt(g, 'BAPCO', 196, 197, 17, '#1b2b55'); both(g, q => { q.fillStyle = '#dfe5ec'; q.fillRect(-90, 0, 26, 300); q.fillRect(64, 0, 26, 300); txt(q, 'BAPCO', 0, 170, 44, '#fff'); }); }, arm: ['long', '#2b3856', '#2b3856', '#dfe5ec'], legs: ['#2b3856', '#333'],
    head(b, c) { shell(b, line(0.6, 0.05, -0.35), 0.025, c); beard(b, c, 0.014); shell(b, a => A(a) < 1.2 ? 0.52 : 0.38, 0.1, '#f3f4f4', 'plastic'); b.surf(30, 2, (u, v) => { const a = (u - 0.5) * PI * 2, fr = smooth(1.5, 0.2, A(a)), r = lerp(0.36, 0.45 + fr * 0.13, v); return [Math.sin(a) * r * 0.97, 0.19 - v * 0.03 * (1 + fr), Math.cos(a) * r]; }, '#f3f4f4', 'plastic', { wrap: true, flip: true }); b.surf(30, 2, (u, v) => { const a = (u - 0.5) * PI * 2, fr = smooth(1.5, 0.2, A(a)), r = lerp(0.36, 0.45 + fr * 0.13, v); return [Math.sin(a) * r * 0.97, 0.175 - v * 0.03 * (1 + fr), Math.cos(a) * r]; }, '#d3d6da', 'plastic', { wrap: true }); b.box(0.07, 0.03, 0.62, '#f3f4f4', 'plastic', 0, 0.5, -0.02, 0, 0, 0, 0.015); b.box(0.14, 0.075, 0.02, '#1b7a4a', 'plastic', 0, 0.3, 0.42, -0.35); } },
  osama: { k: 1.04, skin: '#dca074', hair: '#2a2427', brow: { t: 0.065, a: 0.14 }, mouth: 'flat', beard: { t: 'full', st: 1 }, w: 1.12, torso(g) { thobe(g); g.fillStyle = '#3a2a20'; g.fillRect(0, 400, 512, 46); g.fillStyle = '#d9b04a'; g.fillRect(226, 392, 60, 60); }, arm: ['long', '#f4f2ee', '#f4f2ee'], legs: ['#f4f2ee', '#4a4444', 2],
    head(b, c) { shell(b, line(0.6, 0.05, -0.4), 0.05, c); for (let i = -4; i <= 4; i++) spike(b, hp(i * 0.17, 0.6, 0.03), hp(i * 0.2 + 0.12, 1.18, 0.24 - A(i) * 0.018), 0.12, i % 2 ? c : '#453c40', [0, 0.1, 0.1]); beard(b, c, 0.055); }, acc(b) { b.in([0.02, 0.28, -0.25, 0, 0, 0.75], k => { k.box(0.05, 0.85, 0.045, '#16161c', 'plastic', 0, -0.12, 0, 0, 0, 0, 0.02); k.cyl(0.07, 0.07, 0.02, '#d9b04a', 'gold', 0, 0.32, 0); k.cyl(0.027, 0.027, 0.27, '#2c4a8a', 'cloth', 0, 0.47, 0); for (let i = 0; i < 4; i++) k.tor(0.028, 0.008, '#d9b04a', 'gold', 0, 0.38 + i * 0.06, 0, PI / 2 + 0.4, 0, 0, PI * 2, 8, 4); }); } },
  bushafi: { k: 1.04, skin: '#cf925f', hair: '#2c2120', brow: { t: 0.05, a: 0.02 }, mouth: 'grin', beard: { t: 'full', st: 1 }, w: 1.08, torso: g => thobe(g), arm: ['long', '#f7f5f1', '#f7f5f1'], legs: ['#f7f5f1', '#9a5a2c', 2],
    head(b, c) { beard(b, c, 0.045); ghutra(b, wave('#c4262e', '#f7f1ee')); } },
  aftan: { k: 1.0, skin: '#d9996c', hair: '#1f1718', brow: { t: 0.06, a: 0.14 }, mouth: 'smirk', beard: { t: 'short', st: 1 }, w: 1.05, torso(g) { fill(g, '#2b2a30'); g.fillStyle = '#d9996c'; g.fillRect(0, 0, 190, 70); g.fillRect(322, 0, 190, 70); g.beginPath(); g.moveTo(190, 0); g.quadraticCurveTo(256, 150, 322, 0); g.fill(); g.fillStyle = '#7a1c22'; g.fillRect(0, 400, 512, 36); both(g, q => txt(q, 'عفتان', 0, 210, 74, '#c8232c')); }, arm: ['none', '#d9996c', '#d9996c', '', '', '#eee9e2'], legs: ['#46404a', '#e8e4dc'],
    head(b, c) { shell(b, line(0.5, 0.05, -0.5), 0.06, c); for (let i = 0; i < 44; i++) { const a = i * 2.399, e = 1.5 - i * 0.042, k = A(((a + PI) % (2 * PI)) - PI); if (e < (k < 1.1 ? 0.6 : -0.25)) continue; const l = 0.26 + (i * 37 % 10) * 0.012; spike(b, hp(a, e, 0.03), hp(a + 0.25, e + 0.12, l), 0.105, i % 4 ? c : '#372b2d', [0, 0.02, 0]); } beard(b, c, 0.02); const r = '#c1202a'; b.tor(R * 0.945, 0.042, r, 'cloth', 0, 0.16, 0, PI / 2 - 0.1, 0, 0, PI * 2, 28, 6); b.sph(0.06, r, 'cloth', 0.05, 0.13, -0.4); b.surf(3, 8, (u, v) => [0.05 + v * 0.16 + (u - 0.5) * 0.09, 0.13 - v * 0.26 + Math.sin(v * 7) * 0.03 + (u - 0.5) * 0.06, -0.42 - v * 0.34], r, 'cloth'); b.surf(3, 8, (u, v) => [0.05 + v * 0.05 + (u - 0.5) * 0.09, 0.13 - v * 0.36 + (u - 0.5) * 0.06, -0.42 - v * 0.26 + Math.sin(v * 6) * 0.03], shade(r, 0.8), 'cloth'); b.surf(3, 8, (u, v) => [0.05 + v * 0.16 + (u - 0.5) * 0.09, 0.13 - v * 0.26 + Math.sin(v * 7) * 0.03 + (u - 0.5) * 0.06, -0.425 - v * 0.34], r, 'cloth', { flip: true }); } },
  tokhm: { k: 1.16, skin: '#c98c5c', hair: '#1d1718', brow: { t: 0.08, a: 0.18 }, mouth: 'frown', beard: { t: 'stache' }, w: 1.3,
    torso(g) { fill(g, '#2c3350'); g.fillStyle = '#4a5474'; g.fillRect(150, 60, 212, 250); g.strokeStyle = '#9aa6c0'; g.lineWidth = 6; g.strokeRect(150, 60, 212, 250); g.fillStyle = '#c98c5c'; g.beginPath(); g.moveTo(206, 0); g.lineTo(256, 70); g.lineTo(306, 0); g.fill(); g.strokeStyle = '#6d3d1f'; g.lineWidth = 34; g.beginPath(); g.moveTo(130, 20); g.lineTo(390, 380); g.stroke(); g.fillStyle = '#5a3a24'; g.fillRect(0, 390, 512, 54); g.fillStyle = '#aab4c8'; g.fillRect(214, 382, 84, 70); both(g, q => { q.fillStyle = '#4a5474'; q.fillRect(-90, 70, 180, 240); txt(q, 'تخم', 0, 190, 90, '#d9e0ee', '#1a2036'); }); }, arm: ['none', '#c98c5c', '#7f8aa6', '', '', '#2a2c38'], legs: ['#2a2f48', '#3b3e4c'],
    head(b, c) { ghutra(b, (u, v) => '#f1eef4', '#15151a', { len: 0.4 }); b.mir(s => { spike(b, [0, -0.095, 0.4], [s * 0.2, -0.17, 0.35], 0.055, c, [s * 0.03, 0.05, 0.03]); }); },
    acc(b) { b.mir(s => { b.hemi(0.19, '#6f7b98', 'steel', s * 0.4, 0.47, 0, 0, 0, -s * 0.5, 1.05, 0.8, 1.05); b.tor(0.185, 0.02, '#c8d0e0', 'steel', s * 0.4, 0.47, 0, PI / 2, -s * 0.5, 0, PI * 2, 18, 5); b.sph(0.03, '#e2c25c', 'gold', s * 0.47, 0.61, 0.02); }); bottle(b, -0.2, 0.3, 0.3, 0.75); } },
  khu: { k: 1.3, skin: '#c68650', hair: '#1d1613', brow: { t: 0.08, a: 0.2 }, mouth: 'frown', beard: { t: 'full', st: 1 }, w: 1.55,
    torso(g) { fill(g, '#c68650'); g.strokeStyle = '#8a532a'; g.lineWidth = 7; g.beginPath(); g.moveTo(256, 60); g.lineTo(256, 360); g.moveTo(170, 150); g.quadraticCurveTo(215, 190, 256, 160); g.quadraticCurveTo(297, 190, 342, 150); for (let i = 0; i < 3; i++) { g.moveTo(208, 215 + i * 50); g.lineTo(304, 215 + i * 50); } g.stroke(); g.fillStyle = '#25211f'; g.fillRect(0, 0, 150, 512); g.fillRect(362, 0, 150, 512); g.fillStyle = '#d8a02a'; g.fillRect(146, 0, 24, 512); g.fillRect(342, 0, 24, 512); g.fillStyle = '#8a6010'; for (let i = 0; i < 16; i++) { g.fillRect(152, i * 34, 12, 14); g.fillRect(348, i * 34, 12, 14); } g.fillStyle = '#d8a02a'; g.fillRect(0, 380, 512, 74); g.fillStyle = '#8a6010'; g.fillRect(0, 390, 512, 6); g.fillRect(0, 438, 512, 6); both(g, q => { q.strokeStyle = '#d8a02a'; q.lineWidth = 12; q.beginPath(); q.arc(0, 190, 74, 0, 7); q.stroke(); q.beginPath(); for (let i = 0; i < 9; i++) { const a = i * 2.5133; q.lineTo(Math.sin(a) * 70, 190 - Math.cos(a) * 70); } q.stroke(); }); }, arm: ['none', '#c68650', '#c68650', '', '', '#c68650'], legs: ['#2a2422', '#2f2a26'],
    head(b, c) { beard(b, c, 0.085, -0.02, 0.05); b.mir(s => { spike(b, [0, -0.1, 0.41], [s * 0.24, -0.04, 0.36], 0.045, c, [s * 0.05, -0.1, 0.05]); }); },
    acc(b) { const gd = '#dba62f'; b.mir(s => { b.sph(0.2, '#25211f', 'cloth', s * 0.47, 0.44, -0.02, 1.1, 0.95, 1.1); b.tor(0.19, 0.022, gd, 'gold', s * 0.52, 0.38, 0, 0, PI / 2, 0, PI * 2, 18, 5); }); b.cyl(0.1, 0.1, 0.04, gd, 'gold', 0, 0.08, 0.36, PI / 2, 0, 0, 8); b.sph(0.045, '#c8202a', 'glass', 0, 0.08, 0.39); } }
};
function bottle(b, x, y, z, s = 1, c = '#2c1b14') { b.in([x, y, z, 0, 0, 0.25, s], k => { k.lathe([[0, -0.17], [0.075, -0.17], [0.08, -0.15], [0.08, 0.05], [0.032, 0.13], [0.032, 0.2], [0, 0.2]], c, 'glass', 0, 0, 0, 0, 0, 0, 14); k.cyl(0.082, 0.082, 0.11, '#efe3c2', 'cloth', 0, -0.05, 0); k.cyl(0.036, 0.036, 0.04, '#c79a5a', 'matte', 0, 0.21, 0); }); }

/* ---------- الجسم ---------- */
const HT = 0.56;
const torsoW = v => v < 0.35 ? lerp(0.225, 0.215, v / 0.35) : v < 0.78 ? lerp(0.215, 0.265, smooth(0.35, 0.78, v)) : lerp(0.265, 0.1, smooth(0.78, 1, v) ** 1.5);
function texGeo(nu, nv, f, uv) {
  const g = new T.BufferGeometry(), P = [], U = [], I = [], W = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); P.push(...p); U.push(...uv(u, v, p)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; I.push(a, b, c, b, d, c); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu; for (let k = 0; k < 3; k++) { const m = (n.array[a * 3 + k] + n.array[b * 3 + k]) / 2; n.array[a * 3 + k] = n.array[b * 3 + k] = m; } } return g;
}
const POSE = { sit: { el: [0.36, 0.28, 0.2], ha: [0.17, 0.33, 0.47], kn: [0.17, 0.1, 0.4], ft: [0.16, -0.2, 0.6], lean: 0 }, ride: { el: [0.42, 0.3, 0.2], ha: [0.33, 0.24, 0.5], kn: [0.27, 0.0, 0.34], ft: [0.25, -0.36, 0.06], lean: 0.32 }, stand: { el: [0.4, 0.22, 0.02], ha: [0.36, 0.05, 0.16], kn: [0.13, -0.26, 0.04], ft: [0.14, -0.54, 0.02], lean: 0 }, cross: { el: [0.37, 0.24, 0.1], ha: [0.2, 0.08, 0.34], kn: [0.38, 0.03, 0.26], ft: [0.05, 0.02, 0.4], lean: 0 } };
function arms(b, s, P, mode) {
  const [kind, c1, c2, band, right, glove] = s.arm, w = s.w || 1, k = w > 1.25 ? 1.35 : w > 1.05 ? 1.12 : s.kid ? 0.92 : 1, sx = 0.255 * w;
  b.mir(sd => {
    const up = mode === 'cheer' || (mode === 'throw' && sd < 0), sh = [sd * sx, HT * 0.8, 0];
    const el = up ? [sd * (sx + 0.2), 0.62, 0.05] : [sd * P.el[0] * (0.7 + 0.3 * w), P.el[1], P.el[2]], ha = up ? [sd * (sx + 0.16), 0.97, 0.06] : [sd * P.ha[0], P.ha[1], P.ha[2] + (w > 1.25 ? 0.03 : 0)];
    const slv = sd < 0 && right ? right : c1, upc = kind === 'none' ? s.skin : slv, lowc = kind === 'long' ? c2 : s.skin;
    b.limb(sh, el, 0.092 * k, 0.076 * k, upc, kind === 'none' ? 'skin' : 'cloth', 10);
    if (kind === 'puff') { b.sph(0.13, c1, 'cloth', sd * (sx + 0.02), HT * 0.78, 0, 1, 0.9, 1); b.limb(lerp3(sh, el, 0.45), el, 0.07, 0.065, s.skin, 'skin', 8); }
    if (kind === 'short') { const m = lerp3(sh, el, 0.72); b.limb(sh, m, 0.105 * k, 0.1 * k, slv, 'cloth', 10); if (band) b.limb(lerp3(sh, el, 0.35), lerp3(sh, el, 0.5), 0.109 * k, 0.106 * k, band, 'cloth', 10, 0); }
    b.limb(el, ha, 0.074 * k, 0.06 * k, lowc, kind === 'long' ? 'cloth' : 'skin', 10);
    if (kind === 'long' && band) b.limb(lerp3(el, ha, 0.3), lerp3(el, ha, 0.5), 0.076 * k, 0.073 * k, band, 'satin', 10, 0);
    if (kind === 'long') b.limb(lerp3(el, ha, 0.82), lerp3(el, ha, 0.95), 0.07 * k, 0.07 * k, shade(c2, 0.88), 'cloth', 10, 0);
    if (glove) b.limb(lerp3(el, ha, 0.45), lerp3(el, ha, 0.9), 0.078 * k, 0.07 * k, s === S.khu ? '#dba62f' : glove, s === S.khu ? 'gold' : 'cloth', 10);
    b.sph(0.088 * k, glove && s !== S.khu ? glove : s.skin, 'skin', ...ha, 1, 0.95, 1.1, 10); b.sph(0.034 * k, glove && s !== S.khu ? glove : s.skin, 'skin', ha[0] - sd * 0.05 * k, ha[1] + 0.055 * k, ha[2] + 0.03, 1, 1, 1, 7);
  });
}
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function legs(b, s, P, pose) {
  const [c, shoe, kind] = s.legs, k = (s.w || 1) > 1.25 ? 1.3 : s.kid ? 0.95 : 1.08;
  b.mir(sd => {
    const hip = [sd * 0.12 * (s.w || 1), 0.02, 0.0], kn = [sd * P.kn[0], P.kn[1], P.kn[2]], ft = [sd * P.ft[0], P.ft[1], P.ft[2]];
    b.limb(hip, kn, 0.125 * k, 0.1 * k, c, 'cloth', 10); if (kind === 1) { b.limb(kn, ft, 0.07 * k, 0.062 * k, s === S.rose ? '#f9b7cb' : s.skin, 'skin', 9); b.limb(lerp3(kn, ft, 0.7), ft, 0.074 * k, 0.074 * k, '#fff', 'cloth', 9); } else b.limb(kn, ft, 0.1 * k, 0.09 * k, c, 'cloth', 10);
    b.box(0.13 * k, 0.1, 0.25, shoe, 'satin', ft[0], ft[1] - 0.05, ft[2] + 0.05, pose === 'sit' ? -0.35 : 0, 0, 0, 0.045, 2); b.box(0.135 * k, 0.03, 0.26, '#f1efec', 'matte', ft[0], ft[1] - 0.1, ft[2] + 0.05, pose === 'sit' ? -0.35 : 0, 0, 0, 0.012);
  });
  if (kind === 2) { if (pose === 'stand') b.surf(24, 5, (u, v) => { const a = u * PI * 2, r = lerp(0.24, 0.33, v) * (s.w || 1); return [Math.sin(a) * r, 0.05 - v * 0.52, Math.cos(a) * r * 0.85]; }, c, 'cloth', { wrap: true, flip: true }); else b.surf(10, 6, (u, v) => { const x = (u - 0.5) * 2, z = lerp(-0.05, P.kn[2] + 0.06, Math.min(1, v * 1.4)), y = v > 0.7 ? P.kn[1] + 0.09 - (v - 0.7) * 1.0 : 0.14 - 0.02 * x * x; return [x * 0.27 * (s.w || 1), y - x * x * x * x * 0.12, z]; }, c, 'cloth', { flip: true }); }
  if (s === S.rose) b.surf(26, 5, (u, v) => { const a = u * PI * 2, r = lerp(0.2, pose === 'stand' ? 0.4 : 0.42, v); return [Math.sin(a) * r, 0.12 - v * (pose === 'stand' ? 0.3 : 0.13) + Math.sin(a * 9) * 0.02 * v, Math.cos(a) * r + (pose === 'stand' ? 0 : 0.1 * v)]; }, (u, v) => v > 0.85 ? '#e8557f' : '#f9b7cb', 'cloth', { wrap: true, flip: true });
}
const cache = new Map(), texCache = new Map();
export function charTexture(id) {
  let t = texCache.get(id); if (t) return t; const s = S[id], cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
  face(g, s); g.save(); g.translate(512, 0); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); s.torso(g); g.restore();
  t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; texCache.set(id, t); return t;
}
/* بيانات الأشكال (بدون كرت شاشة، عشان تنفحص بالاختبارات) */
export function charGeo(id, pose = 'sit') {
  const key = id + pose; let o = cache.get(key); if (o) return o;
  const s = S[id], P = POSE[pose], w = s.w || 1; jaw = s.kid ? -0.1 : w > 1.1 ? 0.05 : -0.02;
  const face = texGeo(34, 24, (u, v) => hp((u - 0.5) * PI * 2, (v - 0.5) * PI), (u, v, p) => [clamp((u - 0.5) * PI * 2 / 3 + 0.5, 0.004, 0.996) * 0.5, clamp(Math.sin((v - 0.5) * PI) * 0.5 + 0.5, 0.004, 0.996)]);
  const e = 2 / 2.5, tors = texGeo(28, 14, (u, v) => { const a = (u - 0.5) * PI * 2, r = torsoW(v) * w, sn = Math.sin(a), cs = Math.cos(a), belly = w > 1.15 ? 1 + 0.12 * Math.sin(clamp(v * 1.4, 0, 1) * PI) : 1; return [Math.sign(sn) * A(sn) ** e * r, v * HT, Math.sign(cs) * A(cs) ** e * r * 0.76 * (cs > 0 ? belly : 1)]; }, (u, v) => [0.5 + clamp(u, 0.002, 0.998) * 0.5, clamp(v, 0.004, 0.996)]);
  const h = new B(), dk = s.skin; h.mir(k => { h.sph(0.085, dk, 'skin', k * 0.395, -0.01, -0.01, 0.42, 1, 0.75, 10); h.sph(0.05, shade(dk, 0.75), 'skin', k * 0.415, -0.01, 0.015, 0.4, 1, 0.7, 8); }); h.sph(s.kid ? 0.032 : 0.05, shade(dk, 0.95), 'skin', 0, s.kid ? -0.06 : -0.05, 0.395, 1, s.kid ? 0.85 : 1.15, 1, 10); s.head(h, s.hair);
  const b = new B(); b.cyl(0.1, 0.12, 0.14, dk, 'skin', 0, HT + 0.01, 0); if (s.acc) s.acc(b);
  const lg = new B(); legs(lg, s, P, pose);
  const mk = m => { const q = new B(); arms(q, s, P, m); return q; };
  const merged = m => { const q = new B(); q.P = b.P.slice(); q.N = b.N.slice(); q.C = b.C.slice(); q.M = b.M.slice(); q.I = b.I.slice(); arms(q, s, P, m); return q; };
  o = { face, tors, head: h.build(), up: merged('drive').build(), cheer: merged('cheer').build(), thr: merged('throw').build(), legs: lg.build(), k: s.k || 1, lean: P.lean, w, neck: HT + 0.37 }; cache.set(key, o); return o;
}
/* الشخصية جاهزة للركوب: الأصل (0,0,0) عند الحوض، والوجه صوب +z */
export function makeChar(id, pose = 'sit') {
  const o = charGeo(id, pose), root = new T.Group(), up = new T.Group(), head = new T.Group(), vm = carMat(), tm = new T.MeshStandardMaterial({ map: charTexture(id), roughness: 0.68, metalness: 0 });
  const M = (g, m, p) => { const q = new T.Mesh(g, m); q.castShadow = true; p.add(q); return q; };
  M(o.legs, vm, root); root.add(up); up.rotation.x = o.lean; M(o.tors, tm, up); const arm = { drive: M(o.up, vm, up), cheer: M(o.cheer, vm, up), throw: M(o.thr, vm, up) }; arm.cheer.visible = arm.throw.visible = false;
  up.add(head); head.position.set(0, o.neck, o.lean ? 0.06 : 0.01); head.rotation.x = -o.lean * 0.9; M(o.face, tm, head); M(o.head, vm, head); root.scale.setScalar(o.k);
  let cur = 'drive'; return { root, up, head, lean: o.lean, k: o.k, setArms(m) { if (m === cur) return; arm[cur].visible = false; arm[m].visible = true; cur = m; }, dispose() { tm.dispose(); } };
}
export { spike, bottle };
