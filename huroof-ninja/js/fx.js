/* الخلفية، اللطخات، خط السكين، الرذاذ، والكلام الطاير */
const R = (a, b) => a + Math.random() * (b - a);
let bg, st, fx, W = 1, H = 1, k = 1, fade = 0, stains = 0;
export const parts = [], texts = [], trails = new Map();
let flash = null;
export function init(a, b, c) { bg = a; st = b; fx = c; }
export function resize(w, h, dpr) { W = w; H = h; k = dpr; for (const c of [bg, st, fx]) { c.width = w * dpr | 0; c.height = h * dpr | 0; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); } wall(); }
/* جدار خشب دوجو مع سدو بحريني */
function wall() {
  const q = bg.getContext('2d'), pw = Math.max(90, Math.min(170, W / 7));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let x = 0, i = 0; x < W; x += pw, i++) {
    const g = q.createLinearGradient(x, 0, x + pw, 0), l = 24 + (i % 3) * 3 + rnd() * 3;
    g.addColorStop(0, `hsl(22,48%,${l - 4}%)`); g.addColorStop(.45, `hsl(25,52%,${l + 3}%)`); g.addColorStop(1, `hsl(22,48%,${l - 3}%)`);
    q.fillStyle = g; q.fillRect(x, 0, pw + 1, H);
    q.strokeStyle = 'rgba(40,14,4,.28)'; q.lineWidth = 1.5;
    for (let n = 0; n < 9; n++) { const gx = x + rnd() * pw; q.beginPath(); q.moveTo(gx, -20); for (let y = 0; y <= H + 60; y += 60) q.lineTo(gx + Math.sin(y * .012 + n * 3 + i) * (3 + rnd() * 5), y); q.stroke(); }
    const ky = rnd() * H; q.fillStyle = 'rgba(40,14,4,.35)'; q.beginPath(); q.ellipse(x + pw * (.25 + rnd() * .5), ky, 5 + rnd() * 5, 11 + rnd() * 9, 0, 0, 7); q.fill();
    q.fillStyle = 'rgba(0,0,0,.45)'; q.fillRect(x, 0, 2.5, H); q.fillStyle = 'rgba(255,220,170,.12)'; q.fillRect(x + 2.5, 0, 1.5, H);
  }
  const sadu = (y, hh) => { q.fillStyle = '#8f1420'; q.fillRect(0, y, W, hh); q.fillStyle = '#f4ead2'; const s = hh * .5; for (let x = 0; x < W + s; x += s * 2) { q.beginPath(); q.moveTo(x, y + hh * .5); q.lineTo(x + s * .5, y + hh * .2); q.lineTo(x + s, y + hh * .5); q.lineTo(x + s * .5, y + hh * .8); q.fill(); q.fillRect(x + s * 1.35, y + hh * .38, s * .3, hh * .24); } q.fillStyle = '#15100c'; q.fillRect(0, y, W, hh * .09); q.fillRect(0, y + hh * .91, W, hh * .09); };
  const hh = Math.max(12, Math.min(W, H) * .03); sadu(H - hh, hh);
  const v = q.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .2, W / 2, H / 2, Math.max(W, H) * .75); v.addColorStop(0, 'rgba(255,190,110,.10)'); v.addColorStop(1, 'rgba(10,3,0,.55)'); q.fillStyle = v; q.fillRect(0, 0, W, H);
}
export function splat(x, y, c, dx, dy, S) {
  const q = st.getContext('2d'); q.fillStyle = c; q.globalAlpha = .5;
  const blob = (x, y, r) => { q.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * 7, rr = r * R(.65, 1.3); q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } q.fill(); };
  blob(x, y, S * .22); for (let i = 0; i < 12; i++) { const d = R(-1, 1) * S * .9; blob(x + dx * d + R(-S, S) * .18, y + dy * d + R(-S, S) * .18, R(.015, .065) * S); }
  q.globalAlpha = 1; stains = 6;
}
export function juice(x, y, c, dx, dy, S, n = 26) {
  for (let i = 0; i < n; i++) { const a = R(0, 7), v = R(.6, 4.2) * S, side = i & 1 ? 1 : -1; parts.push({ x, y, vx: dx * side * R(1, 5) * S + Math.cos(a) * v, vy: dy * side * R(1, 5) * S + Math.sin(a) * v - S, r: R(.015, .06) * S, c, t: 0, l: R(.4, .9), g: 9 * S }); }
  parts.push({ kind: 'slash', x, y, dx, dy, t: 0, l: .22, r: S, c: '#fff' });
}
export function stars(x, y, S, n = 9) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.3, .3); parts.push({ kind: 'star', x, y, vx: Math.cos(a) * S * R(2, 4), vy: Math.sin(a) * S * R(2, 4) - S, r: R(.06, .12) * S, c: i & 1 ? '#fff6a8' : '#fff', t: 0, l: .8, g: 3 * S, a: R(0, 7) }); } }
export function spark(x, y, S) { parts.push({ x, y, vx: R(-.7, .7) * S, vy: R(-1.1, .3) * S, r: R(.012, .032) * S, c: Math.random() < .5 ? '#ffe36b' : '#ff7a1a', t: 0, l: R(.2, .45), g: 3 * S }); }
export function boom(x, y, S) { flash = { c: '255,240,210', t: 0, l: .55 }; for (let i = 0; i < 70; i++) { const a = R(0, 7), v = R(1, 9) * S; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: R(.03, .13) * S, c: ['#ffdd55', '#ff8a1a', '#ff3b1a', '#57504c'][i % 4], t: 0, l: R(.4, 1), g: 2 * S }); } parts.push({ kind: 'ring', x, y, t: 0, l: .5, r: S * 3.2, c: '#ffd27a' }); }
export function blink(c = '255,40,60', l = .35) { flash = { c, t: 0, l }; }
export function say(txt, x, y, color = '#fff', size = 30, l = 1) { texts.push({ txt, x: Math.max(size * txt.length * .25, Math.min(W - size * txt.length * .25, x)), y, color, size, t: 0, l }); }
export function trailAdd(id, x, y) { let t = trails.get(id); if (!t) trails.set(id, t = { p: [], tint: trails.size % 8 }); t.p.push({ x, y, t: performance.now() }); }
const TINT = ['190,235,255', '255,215,240', '215,255,200', '255,240,180', '220,210,255', '200,255,245', '255,220,200', '235,245,255'];
export function clearAll() { parts.length = texts.length = 0; trails.clear(); flash = null; st.getContext('2d').clearRect(0, 0, W, H); }
export function draw(dt) {
  fade += dt; if (fade > .12 && stains > 0) { const q = st.getContext('2d'); q.globalCompositeOperation = 'destination-out'; q.fillStyle = 'rgba(0,0,0,.06)'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'source-over'; stains -= fade; fade = 0; if (stains <= 0) q.clearRect(0, 0, W, H); }
  const q = fx.getContext('2d'); q.clearRect(0, 0, W, H);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; if (p.t >= p.l) { parts.splice(i, 1); continue; }
    const f = 1 - p.t / p.l;
    if (p.kind === 'slash') { q.strokeStyle = '#fff'; q.lineCap = 'round'; const L = p.r * (1.1 - f * .5); q.globalAlpha = f * .35; q.lineWidth = p.r * .2 * f; q.beginPath(); q.moveTo(p.x - p.dx * L, p.y - p.dy * L); q.lineTo(p.x + p.dx * L, p.y + p.dy * L); q.stroke(); q.globalAlpha = 1; q.lineWidth = p.r * .05 * f + 1; q.stroke(); continue; }
    if (p.kind === 'ring') { q.strokeStyle = p.c; q.globalAlpha = f; q.lineWidth = 18 * f; q.beginPath(); q.arc(p.x, p.y, p.r * (1 - f * f), 0, 7); q.stroke(); q.globalAlpha = 1; continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.6; q.globalAlpha = Math.min(1, f * 2); q.fillStyle = p.c;
    if (p.kind === 'star') { q.beginPath(); for (let j = 0; j < 10; j++) { const a = p.a + p.t * 4 + j * Math.PI / 5, r = j & 1 ? p.r * .42 : p.r; q.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } q.fill(); }
    else { q.beginPath(); q.arc(p.x, p.y, p.r * (.4 + f * .6), 0, 7); q.fill(); }
    q.globalAlpha = 1;
  }
  /* السكين */
  const now = performance.now();
  for (const [id, tr] of trails) {
    const p = tr.p; while (p.length && now - p[0].t > 150) p.shift();
    if (!p.length) { trails.delete(id); continue; }
    if (p.length < 2) continue;
    const blade = (wd, col) => { const L = [], Rr = []; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let nx = -(b.y - a.y), ny = b.x - a.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const w = wd * Math.pow(i / (p.length - 1), .8) * (i === p.length - 1 ? .15 : 1); L.push([p[i].x + nx * w, p[i].y + ny * w]); Rr.push([p[i].x - nx * w, p[i].y - ny * w]); } q.fillStyle = col; q.beginPath(); for (const [x, y] of L) q.lineTo(x, y); for (let i = Rr.length - 1; i >= 0; i--) q.lineTo(Rr[i][0], Rr[i][1]); q.fill(); };
    const T = TINT[tr.tint]; blade(17, `rgba(${T},.22)`); blade(9, `rgba(${T},.75)`); blade(3.6, '#fff');
  }
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i]; t.t += dt; if (t.t >= t.l) { texts.splice(i, 1); continue; }
    const e = Math.min(1, t.t / .18), s = t.size * (.5 + .5 * e + Math.sin(e * Math.PI) * .25), y = t.y - t.t * 38;
    q.globalAlpha = Math.min(1, (t.l - t.t) / .25); q.font = `900 ${s}px HN, Cairo, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.direction = 'rtl'; q.lineJoin = 'round'; q.lineWidth = s * .22; q.strokeStyle = '#2a0a18'; q.strokeText(t.txt, t.x, y); q.fillStyle = t.color; q.fillText(t.txt, t.x, y); q.globalAlpha = 1;
  }
  if (flash) { flash.t += dt; const f = 1 - flash.t / flash.l; if (f <= 0) flash = null; else { q.fillStyle = `rgba(${flash.c},${f * .75})`; q.fillRect(0, 0, W, H); } }
}
