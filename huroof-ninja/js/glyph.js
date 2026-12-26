/* يرسم الحرف على قماش 256، ويطلع منه: صورة فيها الإضاءة والحواف، وحدود الحرف للجوانب */
export const N = 256;
const cache = new Map();
function blur(a, r) {
  const b = new Float32Array(a.length), c = new Float32Array(a.length), d = 2 * r + 1;
  for (let y = 0; y < N; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * N + Math.max(0, x)]; for (let x = 0; x < N; x++) { b[y * N + x] = s / d; s += a[y * N + Math.min(N - 1, x + r + 1)] - a[y * N + Math.max(0, x - r)]; } }
  for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.max(0, y) * N + x]; for (let y = 0; y < N; y++) { c[y * N + x] = s / d; s += b[Math.min(N - 1, y + r + 1) * N + x] - b[Math.max(0, y - r) * N + x]; } }
  return c;
}
/* النقط نرسمها بيدنا: مدوّرة ومتباعدة عشان الصغير يعدّها (نقط الخط تلزق ببعض) */
export const DOTS = { 'ب': ['ٮ', 1, 1], 'ت': ['ٮ', 2], 'ث': ['ٮ', 3], 'ج': ['ح', 1, 2], 'خ': ['ح', 1], 'ذ': ['د', 1], 'ز': ['ر', 1], 'ش': ['س', 3], 'ض': ['ص', 1], 'ظ': ['ط', 1], 'غ': ['ع', 1], 'ف': ['ڡ', 1], 'ق': ['ٯ', 2], 'ن': ['ں', 1], 'ي': ['ى', 2, 1], 'ة': ['ه', 2] };
const WN = 420, BX = 90, BY = 280;
/* عائلة الجيم بخط أنحف عشان يبقى داخلها مكان للنقطة (stroke سالب = ننحّف) */
const BOWL = { 'ج': 1, 'ح': 1, 'خ': 1 };
function paint(ch, stroke) {
  const c = document.createElement('canvas'); c.width = c.height = WN; const q = c.getContext('2d', { willReadFrequently: true });
  q.font = '900 200px HN, Cairo, sans-serif'; q.fillStyle = q.strokeStyle = '#fff'; q.lineJoin = 'round'; q.textAlign = 'left'; q.textBaseline = 'alphabetic';
  q.fillText(ch, BX, BY); if (stroke) { if (stroke < 0) q.globalCompositeOperation = 'destination-out'; q.lineWidth = Math.abs(stroke); q.strokeText(ch, BX, BY); q.globalCompositeOperation = 'source-over'; }
  return [c, q, () => { const d = q.getImageData(0, 0, WN, WN).data, a = new Uint8Array(WN * WN); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 127 ? 1 : 0; return a; }];
}
/* وين مكان النقط بالخط الأصلي: الفرق بين الحرف وأصله من غير نقط */
function dotSpot(ch, base) {
  const o = paint(ch)[2](), b = paint(base)[2](); let x0 = WN, x1 = 0, y0 = WN, y1 = 0;
  for (let y = 4; y < WN - 4; y++) for (let x = 4; x < WN - 4; x++) {
    const i = y * WN + x; if (!o[i]) continue;
    if (b[i] || b[i - 3] || b[i + 3] || b[i - 3 * WN] || b[i + 3 * WN]) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 > x0 ? [(x0 + x1) / 2, (y0 + y1) / 2] : null;
}
function mask(ch) {
  const spec = DOTS[ch]; let spot = spec && dotSpot(ch, spec[0]);
  const [work, q, read] = paint(spot ? spec[0] : ch, BOWL[ch] ? -9 : 9);
  if (spot) {
    const [, n, below] = spec, inside = below === 2, r = inside ? 14 : 15, body = read(), dir = below ? 1 : -1;
    const at = () => n === 1 ? [[0, 0]] : n === 2 ? [[-r - 5, 0], [r + 5, 0]] : [[-r - 4, r * .85], [r + 4, r * .85], [0, -r * 1.05]];
    let [cx, cy] = spot;
    if (inside) { /* الجيم: مكان النقطة وسط حضن الحرف */
      let a0 = WN, a1 = 0, b0 = WN, b1 = 0; for (let i = 0; i < body.length; i++) if (body[i]) { const x = i % WN, y = i / WN | 0; a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
      cx = a0 + (a1 - a0) * .64; cy = b0 + (b1 - b0) * .6;
    }
    /* نبعّد النقط عن جسم الحرف لين يبين بينهم فراغ */
    const touch = () => at().some(([dx, dy]) => { for (let a = 0; a < 24; a++) { const x = Math.round(cx + dx + Math.cos(a / 24 * 6.283) * (r + (inside ? 6 : 9))), y = Math.round(cy + dy + Math.sin(a / 24 * 6.283) * (r + (inside ? 6 : 9))); if (body[y * WN + x]) return true; } return false; });
    if (inside) { /* الجيم: النقطة تظل داخل الحضن، ناخذ أقرب مكان فاضي */
      const [ox, oy] = [cx, cy]; search: for (let d = 0; d <= 34; d += 2) for (let a = 0; a < 16; a++) { cx = ox + Math.cos(a / 16 * 6.283) * d; cy = oy + Math.sin(a / 16 * 6.283) * d; if (!touch()) break search; }
      if (touch()) { cx = ox; cy = oy; }
    } else for (let k = 0; k < 30 && touch(); k++) cy += dir * 2;
    for (const [dx, dy] of at()) { q.beginPath(); q.arc(cx + dx, cy + dy, r, 0, 7); q.fill(); }
  }
  const all = read(); let x0 = WN, x1 = 0, y0 = WN, y1 = 0;
  for (let y = 0; y < WN; y++) for (let x = 0; x < WN; x++) if (all[y * WN + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1.06, 222 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = c.height = N; const f = c.getContext('2d', { willReadFrequently: true });
  f.drawImage(work, x0, y0, w, h, (N - w * k) / 2, (N - h * k) / 2, w * k, h * k);
  const d = f.getImageData(0, 0, N, N).data, a = new Float32Array(N * N);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
  return a;
}
export function glyph(ch) {
  let g = cache.get(ch); if (g) return g;
  const a = mask(ch), h = blur(blur(a, 4), 4), px = new Uint8Array(N * N * 4);
  let x0 = N, x1 = 0, y0 = N, y1 = 0;
  const L = [-.48, -.62, .62];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x; if (a[i] > .5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    let nx = -(h[y * N + Math.min(N - 1, x + 2)] - h[y * N + Math.max(0, x - 2)]) * 2.6, ny = -(h[Math.min(N - 1, y + 2) * N + x] - h[Math.max(0, y - 2) * N + x]) * 2.6, nz = .75;
    nx = -nx; ny = -ny; /* المنحدر يطلع لبرّا */
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    const rz = 2 * dif * nz - L[2], spec = Math.pow(Math.max(0, rz), 18);
    px[i * 4] = Math.max(0, Math.min(255, (.52 + .62 * dif) * 200));
    px[i * 4 + 1] = Math.min(255, spec * 190);
    px[i * 4 + 2] = Math.max(0, Math.min(255, (.66 - h[i]) * 3.2 * 255));
    px[i * 4 + 3] = a[i] * 255;
  }
  /* حدود الحرف (marching squares بنص الدقة)، والعمودي من تدرّج النسخة المموّهة */
  const S = 2, M = N / S, v = (x, y) => (x <= 0 || y <= 0 || x >= M - 1 || y >= M - 1) ? 0 : a[y * S * N + x * S];
  const sm = blur(a, 3), grad = (x, y) => { const X = Math.max(3, Math.min(N - 4, Math.round(x))), Y = Math.max(3, Math.min(N - 4, Math.round(y))); let gx = sm[Y * N + X - 3] - sm[Y * N + X + 3], gy = sm[(Y - 3) * N + X] - sm[(Y + 3) * N + X]; const l = Math.hypot(gx, gy) || 1; return [gx / l, gy / l]; };
  const segs = [];
  for (let y = 0; y < M - 1; y++) for (let x = 0; x < M - 1; x++) {
    const p = [v(x, y), v(x + 1, y), v(x + 1, y + 1), v(x, y + 1)], k = (p[0] > .5) | (p[1] > .5) << 1 | (p[2] > .5) << 2 | (p[3] > .5) << 3;
    if (!k || k === 15) continue;
    const t = (i, j) => (.5 - p[i]) / (p[j] - p[i]);
    const E = [() => [(x + t(0, 1)) * S, y * S], () => [(x + 1) * S, (y + t(1, 2)) * S], () => [(x + 1 - t(2, 3)) * S, (y + 1) * S], () => [x * S, (y + 1 - t(3, 0)) * S]];
    const T = { 1: [3, 0], 2: [0, 1], 3: [3, 1], 4: [1, 2], 5: [3, 0, 1, 2], 6: [0, 2], 7: [3, 2], 8: [2, 3], 9: [2, 0], 10: [0, 1, 2, 3], 11: [2, 1], 12: [1, 3], 13: [1, 0], 14: [0, 3] }[k];
    for (let i = 0; i < T.length; i += 2) { const A = E[T[i]](), B = E[T[i + 1]](); segs.push([A[0], A[1], B[0], B[1], ...grad(A[0], A[1]), ...grad(B[0], B[1])]); }
  }
  g = { ch, a, px, segs, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2 };
  cache.set(ch, g); return g;
}
