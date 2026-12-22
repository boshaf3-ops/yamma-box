/* أدوات النحت: كل سيارة وشخصية تنبني من أشكال تندمج في قطعة وحدة بألوان وخامات على الرؤوس (رسمة وحدة على كرت الشاشة) */
import * as T from './three.module.min.js';
/* تدرّج الألوان: سينمائي بس بدون ما تبهت الألوان */
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { vec3 c = color * toneMappingExposure * 0.66; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return clamp(mix(vec3(l), c, 1.2), 0.0, 1.0); }');
export { T };

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* [معدني، خشونة، إضاءة ذاتية] */
export const MAT = {
  paint: [0.25, 0.26, -1], gloss: [0.25, 0.26, 0], satin: [0.1, 0.5, 0], matte: [0, 0.86, 0], rubber: [0, 0.94, 0], chrome: [1, 0.14, 0], steel: [0.85, 0.38, 0],
  plastic: [0, 0.4, 0], glass: [0.5, 0.05, 0], glow: [0, 1, 1], glow2: [0, 1, 2.6], skin: [0, 0.6, 0], cloth: [0, 0.92, 0], gold: [1, 0.24, 0], hair: [0, 0.55, 0]
};
const _c = new T.Color(), cc = new Map();
export function lin(hex) { let c = cc.get(hex); if (!c) { _c.set(hex); c = [_c.r, _c.g, _c.b]; cc.set(hex, c); } return c; }
export function shade(hex, k) { _c.set(hex); const h = {}; _c.getHSL(h); _c.setHSL(h.h, h.s, clamp(h.l * k, 0, 1)); return '#' + _c.getHexString(); }

const V = (x, y, z) => new T.Vector3(x, y, z);
const _q = new T.Quaternion(), _e = new T.Euler(), _p = V(0, 0, 0), _s = V(1, 1, 1), _v = V(0, 0, 0), UP = V(0, 1, 0);
export function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
}
const prims = new Map();
const prim = (k, f) => { let g = prims.get(k); if (!g) { g = f(); prims.set(k, g); } return g; };

/* صندوق بحواف مدوّرة */
function roundBox(w, h, d, r, s) {
  r = Math.min(r, w / 2, h / 2, d / 2); const n = 2 * s + 1, P = [], N = [], I = [], half = [w / 2, h / 2, d / 2];
  const co = (k, H) => k <= s ? [-(H - r), -1 + k / s] : [H - r, (k - s - 1) / s];
  for (const [ax, u, v, sg] of [[0, 1, 2, 1], [0, 2, 1, -1], [1, 2, 0, 1], [1, 0, 2, -1], [2, 0, 1, 1], [2, 1, 0, -1]]) {
    const base = P.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const [iu, ou] = co(i, half[u]), [iv, ov] = co(j, half[v]), dir = [0, 0, 0], q = [0, 0, 0];
      dir[ax] = sg; dir[u] = Math.tan(ou * Math.PI / 4); dir[v] = Math.tan(ov * Math.PI / 4); const L = Math.hypot(...dir);
      q[ax] = sg * (half[ax] - r); q[u] = iu; q[v] = iv;
      for (let a = 0; a < 3; a++) { P.push(q[a] + dir[a] / L * r); N.push(dir[a] / L); }
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1; I.push(a, b, e, a, e, c); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

export class B {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.I = []; this.st = [new T.Matrix4()]; }
  get m() { return this.st[this.st.length - 1]; }
  push(...a) { this.st.push(this.m.clone().multiply(mat4(...a))); return this; }
  pop() { this.st.pop(); return this; }
  in(a, f) { this.push(...a); f(this); return this.pop(); }
  mir(f) { f(1); f(-1); return this; }
  geo(g, color, mt, local) {
    const m = local ? this.m.clone().multiply(local) : this.m, nm = new T.Matrix3().getNormalMatrix(m), pa = g.attributes.position, na = g.attributes.normal, base = this.P.length / 3, M = MAT[mt] || mt || MAT.plastic, c = lin(color);
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(m); this.P.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); this.N.push(_v.x, _v.y, _v.z);
      this.C.push(c[0], c[1], c[2]); this.M.push(M[0], M[1], M[2]);
    }
    const flip = m.determinant() < 0, ix = g.index, n = ix ? ix.count : pa.count;
    for (let i = 0; i < n; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2; flip ? this.I.push(base + a, base + d, base + b) : this.I.push(base + a, base + b, base + d); }
    return this;
  }
  /* r = تدوير الحواف */
  box(w, h, d, c, mt, x, y, z, rx, ry, rz, r = 0.05, s = 1) { const k = [w, h, d, r, s].map(v => +v.toFixed(3)).join(); return this.geo(prim('b' + k, () => roundBox(w, h, d, r, s)), c, mt, mat4(x, y, z, rx, ry, rz)); }
  cyl(r1, r2, h, c, mt, x, y, z, rx, ry, rz, seg = 14) { return this.geo(prim(`c${r1},${r2},${h},${seg}`, () => new T.CylinderGeometry(r1, r2, h, seg)), c, mt, mat4(x, y, z, rx, ry, rz)); }
  sph(r, c, mt, x, y, z, sx = 1, sy = sx, sz = sx, seg = 14) { return this.geo(prim('s' + seg, () => new T.SphereGeometry(1, seg, Math.max(6, seg * 0.7 | 0))), c, mt, mat4(x, y, z, 0, 0, 0, r * sx, r * sy, r * sz)); }
  ico(r, c, mt, x, y, z) { return this.geo(prim('i1', () => { const g = new T.IcosahedronGeometry(1, 1); const n = g.attributes.position.clone(); g.setAttribute('normal', n); return g; }), c, mt, mat4(x, y, z, 0, 0, 0, r)); }
  hemi(r, c, mt, x, y, z, rx, ry, rz, sx = 1, sy = sx, sz = sx) { return this.geo(prim('h', () => new T.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2)), c, mt, mat4(x, y, z, rx, ry, rz, r * sx, r * sy, r * sz)); }
  tor(R, r, c, mt, x, y, z, rx, ry, rz, arc = Math.PI * 2, seg = 18, ts = 6) { return this.geo(prim(`t${R},${r},${arc.toFixed(2)},${seg},${ts}`, () => new T.TorusGeometry(R, r, ts, seg, arc)), c, mt, mat4(x, y, z, rx, ry, rz)); }
  cone(r, h, c, mt, x, y, z, rx, ry, rz, seg = 10) { return this.geo(prim(`k${r},${h},${seg}`, () => new T.ConeGeometry(r, h, seg)), c, mt, mat4(x, y, z, rx, ry, rz)); }
  /* عظم بين نقطتين: أسطوانة مستدقة بطرفين مدوّرين */
  limb(a, b, r1, r2, c, mt, seg = 9, ends = 3) {
    const A = V(...a), D = V(...b).sub(A), L = D.length(), q = new T.Quaternion().setFromUnitVectors(UP, D.clone().normalize());
    const g = new T.CylinderGeometry(r2, r1, L, seg, 1, true); this.geo(g, c, mt, new T.Matrix4().compose(A.clone().addScaledVector(D, 0.5), q, V(1, 1, 1)));
    if (ends & 1) this.sph(r1, c, mt, ...a, 1, 1, 1, seg); if (ends & 2) this.sph(r2, c, mt, ...b, 1, 1, 1, seg); return this;
  }
  tube(pts, r, c, mt, seg = 14, rs = 6, closed = false) { return this.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), closed), seg, r, rs, closed), c, mt); }
  lathe(prof, c, mt, x, y, z, rx, ry, rz, seg = 18) { const g = new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), seg); return this.geo(g, c, mt, mat4(x, y, z, rx, ry, rz)); }
  /* سطح من معادلة f(u,v)→[x,y,z] ، اللون ثابت أو دالة */
  surf(nu, nv, f, color, mt, { wrap = false, flip = false } = {}) {
    const g = new T.BufferGeometry(), P = [], I = [], cols = [], W = nu + (wrap ? 0 : 1);
    for (let j = 0; j <= nv; j++) for (let i = 0; i < W; i++) { const u = i / nu, v = j / nv; P.push(...f(u, v)); if (typeof color === 'function') cols.push(color(u, v)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = j * W + (i + 1) % (wrap ? nu : W), c = a + W, d = b + W; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const base = this.C.length; this.geo(g, typeof color === 'function' ? '#fff' : color, mt);
    if (cols.length) cols.forEach((h, k) => { const c = lin(h); this.C[base + k * 3] = c[0]; this.C[base + k * 3 + 1] = c[1]; this.C[base + k * 3 + 2] = c[2]; });
    return this;
  }
  /* جسم انسيابي: مقاطع على طول z ، كل مقطع [z, عرض/2, فوق, تحت, مركزY, تربيع] ويتنعّم بينها */
  loft(sec, c, mt, { seg = 22, sub = 4, cap = true, color } = {}) {
    const n = sec.length, at = t => {
      const f = t * (n - 1), i = Math.min(n - 2, Math.floor(f)), u = f - i, g = k => sec[clamp(k, 0, n - 1)];
      return sec[0].map((_, k) => { const a = g(i - 1)[k], b = g(i)[k], d = g(i + 1)[k], e = g(i + 2)[k]; const m1 = (d - a) / 2, m2 = (e - b) / 2, u2 = u * u, u3 = u2 * u; let v = (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * d + (u3 - u2) * m2; return k >= 1 && k <= 3 ? Math.max(0.002, v) : v; });
    };
    const nv = (n - 1) * sub;
    this.surf(seg, nv, (u, v) => {
      const [z, w, ht, hb, cy, e] = at(v), a = u * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), p = 2 / e;
      return [w * Math.sign(cs) * Math.abs(cs) ** p, cy + (sn > 0 ? ht : hb) * Math.sign(sn) * Math.abs(sn) ** p, z];
    }, color ? (u, v) => color(u, v) : c, mt, { wrap: true });
    if (cap) for (const e of [0, 1]) {
      const [z, w, ht, hb, cy, ex] = at(e), P = [0, cy, z], N = [0, 0, e ? 1 : -1], I = [], g = new T.BufferGeometry(), p = 2 / ex;
      for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a); P.push(w * Math.sign(cs) * Math.abs(cs) ** p, cy + (sn > 0 ? ht : hb) * Math.sign(sn) * Math.abs(sn) ** p, z); N.push(0, 0, e ? 1 : -1); const a1 = i + 1, b1 = (i + 1) % seg + 1; e ? I.push(0, a1, b1) : I.push(0, b1, a1); }
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); this.geo(g, c, mt);
    }
    return this;
  }
  /* شكل مسطّح مبثوق (نجوم، أجنحة، زعانف) */
  ext(pts, depth, c, mt, x, y, z, rx, ry, rz, s = 1, bevel = 0.012) {
    const sh = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), g = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -depth / 2);
    return this.geo(g, c, mt, mat4(x, y, z, rx, ry, rz, s));
  }
  get tris() { return this.I.length / 3; }
  build() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3)); g.setAttribute('mre', new T.Float32BufferAttribute(this.M, 3)); g.setIndex(this.I); g.computeBoundingSphere(); return g;
  }
}
export const star = (n, r1, r2) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r2 : r1; return [Math.cos(a) * r, Math.sin(a) * r]; });

/* الخامة المشتركة: معدني/خشونة/إضاءة من الرؤوس. الأجزاء المعلّمة «paint» تاخذ لون السيارة وستيكرها من uniforms (يتغيّرون فوراً بدون إعادة بناء) */
const PAINT_GLSL = `
uniform vec3 uPaint; uniform vec3 uStkA; uniform vec3 uStkB; uniform int uStk; uniform vec2 uFin; uniform float uPearl;
varying vec3 vMre; varying vec3 vOp; varying vec3 vOn;
float tri1(float x) { return abs(fract(x) - 0.5) * 2.0; }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 stkMask(vec3 p, vec3 n) {
  vec3 a = abs(n); vec2 q = a.y > 0.62 ? vec2(p.x, p.z) : a.z > 0.72 ? vec2(p.x, p.y) : vec2(p.y, p.z); float s = q.x, z = q.y, w = 0.012;
  if (uStk == 1) { float d = abs(abs(p.x) - 0.1); return vec2(1.0 - smoothstep(0.055, 0.055 + w, d), 0.0); }
  if (uStk == 2) { float t = 1.2 - p.z, k = s * 5.0 + 0.5, f = 0.42 + 0.7 * pow(tri1(k), 1.6) + 0.18 * sin(k * 2.3); float m = 1.0 - smoothstep(f, f + 0.03, t), i = 1.0 - smoothstep(f * 0.52 - 0.08, f * 0.52 - 0.05, t); return vec2(m, i); }
  if (uStk == 3) { float c = mod(floor(q.x / 0.13) + floor(q.y / 0.13), 2.0); return vec2(c * step(p.z, 0.0) + 0.0, 0.0); }
  if (uStk == 4) { vec2 g = q / 0.34, c = floor(g), f = fract(g) - 0.5; f.x += 0.0; if (mod(c.x + c.y, 2.0) > 0.5) return vec2(0.0); float an = atan(f.x, f.y), r = length(f), sg = 6.28318 / 5.0; an = abs(mod(an + sg * 0.5, sg) - sg * 0.5); float e = 0.17 / mix(cos(an) , 1.0, 0.0) * (1.0 - an * 0.95) * 2.05; return vec2(1.0 - smoothstep(e, e + 0.03, r), 0.0); }
  if (uStk == 5) { float y0 = (a.y > 0.62 ? p.x : p.y - 0.36) - (tri1(p.z * 1.7) - 0.5) * 0.26; float d = abs(y0); return vec2(1.0 - smoothstep(0.05, 0.062, d), 1.0 - smoothstep(0.02, 0.03, d)); }
  if (uStk == 6) { vec2 g = q / 0.2, c = floor(g); g.x += mod(c.y, 2.0) * 0.5; vec2 f = fract(g) - 0.5; return vec2(1.0 - smoothstep(0.24, 0.28, length(f)), 0.0); }
  if (uStk == 7) { float e = 0.02 + tri1(s * 3.2) * 0.2; return vec2(smoothstep(e, e + 0.01, p.z), 0.0); }
  if (uStk == 8) { float v = sin(p.x * 9.0 + sin(p.z * 6.0) * 2.0) + sin(p.z * 8.0 + p.y * 7.0 + 1.7) + sin(p.y * 11.0 + p.x * 5.0); return vec2(smoothstep(0.35, 0.42, v), smoothstep(-0.9, -0.83, -v) * 0.0 + smoothstep(1.35, 1.42, v)); }
  if (uStk == 9) { float b = fract(p.z / 0.5), r = tri1(s * 5.0) * 0.2; float d = abs(b - 0.5); float m = (1.0 - smoothstep(r, r + 0.015, d)) ; float l = step(0.4, d) * step(d, 0.445); float m2 = 1.0 - smoothstep(r * 0.5, r * 0.5 + 0.015, d); return vec2(max(m, l), m2); }
  if (uStk == 10) { float v = tri1(p.z * 3.2 + sin(s * 7.0) * 0.18 + s * 0.6), e = 0.62 + 0.5 * abs(s - 0.1); return vec2(smoothstep(e, e + 0.03, v), 0.0); }
  if (uStk == 11) { vec2 g = q * 9.0; g.x *= 1.1547; g.y += mod(floor(g.x), 2.0) * 0.5; vec2 f = abs(fract(g) - 0.5); float e = abs(max(f.x * 1.5 + f.y, f.y * 2.0) - 1.0); return vec2((1.0 - smoothstep(0.08, 0.14, e)) * 0.9, 0.0); }
  if (uStk == 12) { return vec2(smoothstep(0.55, -0.6, p.z), 0.0); }
  return vec2(0.0);
}`;
export function makeCarMat() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1 });
  m.userData.u = { uPaint: { value: new T.Color(1, 1, 1) }, uStkA: { value: new T.Color(1, 1, 1) }, uStkB: { value: new T.Color(1, 1, 1) }, uStk: { value: 0 }, uFin: { value: new T.Vector2(0.25, 0.26) }, uPearl: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mre; varying vec3 vMre; varying vec3 vOp; varying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMre = mre; vOp = position; vOn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PAINT_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
      bool isP = vMre.z < -0.5; vec2 rm = vMre.yx;
      if (isP) { vec3 pc = uPaint; if (uPearl > 0.0) { float fr = 1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))); pc = mix(pc, pc.brg, fr * uPearl) + 0.06 * fr; } vec2 sm = uStk > 0 ? stkMask(vOp, normalize(vOn)) : vec2(0.0); pc = mix(pc, uStkA, sm.x); pc = mix(pc, uStkB, sm.y); diffuseColor.rgb = vColor.rgb * pc; rm = uFin.yx; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = rm.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * max(vMre.z, 0.0);')
      .replace('#include <opaque_fragment>', 'outgoingLight += (diffuseColor.rgb * 0.5 + 0.08) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * 0.45;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'fk-car'; return m;
}
let shared; export const carMat = () => shared || (shared = makeCarMat());
