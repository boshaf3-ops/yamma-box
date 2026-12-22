/* السما: ترسم مرة وحدة على كانفس (تدرّج، شمس، غيوم، نجوم) وتنعكس على السيارات */
import { T, rng, clamp } from './geo.js';
export function sunDir(s) { const [az, el] = s.sun; return new T.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); }
export function skyCanvas(s, W = 2048) {
  const H = W / 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), r = rng(s.seed || 7), k = W / 2048;
  const q = g.createLinearGradient(0, 0, 0, H / 2); q.addColorStop(0, s.top); q.addColorStop(0.55, s.mid); q.addColorStop(0.9, s.hor); q.addColorStop(1, s.hor); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = s.hor; g.fillRect(0, H / 2, W, 8); const gq = g.createLinearGradient(0, H / 2, 0, H * 0.75); gq.addColorStop(0, s.hor); gq.addColorStop(0.35, s.ground); gq.addColorStop(1, s.ground); g.fillStyle = gq; g.fillRect(0, H / 2, W, H / 2);
  if (s.stars) for (let i = 0; i < s.stars; i++) { const y = r() ** 1.4 * H * 0.46, a = r(); g.fillStyle = `rgba(255,255,255,${0.25 + a * 0.75})`; const z = (a > 0.93 ? 2.6 : 1.3) * k; g.fillRect(r() * W, y, z, z); }
  const [az, el] = s.sun, sx = (az / (Math.PI * 2) + 0.5) * W, sy = (0.5 - el / Math.PI) * H;
  for (const ox of [-W, 0, W]) {
    let a = g.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, 520 * k * (s.glow || 1)); a.addColorStop(0, s.sunCol + 'cc'); a.addColorStop(0.18, s.sunCol + '66'); a.addColorStop(1, s.sunCol + '00'); g.fillStyle = a; g.fillRect(0, 0, W, H / 2 + 4);
    if (!s.noSun) { g.fillStyle = s.disc || '#fffdf2'; g.beginPath(); g.arc(sx + ox, sy, (s.sunR || 26) * k, 0, 7); g.fill(); }
  }
  for (let c = 0; c < (s.clouds ?? 14); c++) {
    const cx = r() * W, cy = H * (0.2 + r() * 0.22), w = (90 + r() * 190) * k, n = 16 + r() * 16 | 0;
    for (const ox of [-W, 0, W]) for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const t = (i / n - 0.5) * 2, h = (1 - t * t) * 34 * k, seed = Math.sin(i * 12.9 + c * 78.2) * 43758.5, f = seed - Math.floor(seed), x = cx + ox + t * w, y = cy - f * h + (pass ? 0 : 10 * k), R = (16 + f * 32) * k * (1.15 - Math.abs(t) * 0.6); if (x < -80 * k || x > W + 80 * k) continue; const q = g.createRadialGradient(x, y - R * 0.2, 0, x, y, R); q.addColorStop(0, (pass ? s.cloud || '#ffffff' : s.cloudLo || '#c9d6e6') + '99'); q.addColorStop(1, (pass ? s.cloud || '#ffffff' : s.cloudLo || '#c9d6e6') + '00'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
  }
  return cv;
}
export function makeSky(renderer, s) {
  const tex = new T.CanvasTexture(skyCanvas(s)); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = T.RepeatWrapping; tex.mapping = T.EquirectangularReflectionMapping; tex.anisotropy = 4;
  const P = [], U = [], I = [], nu = 48, nv = 20, RR = 900;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, a = (u - 0.5) * Math.PI * 2, e = -0.35 + v * (Math.PI / 2 + 0.35); P.push(Math.cos(a) * Math.cos(e) * RR, Math.sin(e) * RR, Math.sin(a) * Math.cos(e) * RR); U.push(u, e / Math.PI + 0.5); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, fog: false, depthWrite: false, toneMapped: s.tone ?? true })); mesh.renderOrder = -10; mesh.frustumCulled = false;
  const pm = new T.PMREMGenerator(renderer), rt = pm.fromEquirectangular(tex), env = rt.texture; pm.dispose();
  return { mesh, env, tex, dispose() { tex.dispose(); rt.dispose(); g.dispose(); mesh.material.dispose(); } };
}
export const SHOW = { top: '#1b3a8f', mid: '#4f8fe0', hor: '#cfe6ff', ground: '#5a5f78', sun: [0.7, 0.75], sunCol: '#fff3d0', clouds: 10 };
