/* محرك الحروف ثلاثي الأبعاد: وجه منقوش + جوانب حقيقية + مقاطع القص (القطعة تنقص مرات) */
import { N, glyph } from './glyph.js';
export const DEPTH = 24;
export const MAXCUT = 10; // أكثر خطوط قص للقطعة الوحدة
const VS = `attribute vec3 p; attribute vec3 n; attribute vec2 uv; attribute float k;
uniform vec2 res, ctr, piv; uniform mat3 R; uniform float s;
varying vec2 vUv; varying vec3 vL; varying vec3 vN; varying float vK;
void main(){
  vec3 w = R * (vec3(p.xy - piv, p.z) * s); float D = 560. * s + 300.; float f = (D - w.z) / D;
  vec2 q = ctr + w.xy / f;
  vec2 ndc = vec2(q.x / res.x * 2. - 1., 1. - q.y / res.y * 2.);
  gl_Position = vec4(ndc * f, -w.z / 2000. * f, f);
  vUv = uv; vL = p; vK = k;
  vN = R * n;
}`;
const FS = `precision mediump float;
uniform sampler2D tex; uniform vec3 color; uniform vec3 pl[${MAXCUT}]; uniform float npl, shadow, glint, time;
varying vec2 vUv; varying vec3 vL; varying vec3 vN; varying float vK;
void main(){
  if (vK < 1.5) for (int i = 0; i < ${MAXCUT}; i++) { if (float(i) >= npl) break; if (dot(vL.xy, pl[i].xy) < pl[i].z) discard; }
  vec3 L = normalize(vec3(-.48, -.62, .62)); vec3 Nn = normalize(vN); float d = max(dot(Nn, L), 0.);
  float sp = pow(max(reflect(-L, Nn).z, 0.), 14.);
  vec3 c; float a = 1.;
  if (vK < .5) {
    vec4 t = texture2D(tex, vUv); a = smoothstep(.36, .64, t.a); if (a < .02) discard;
    vec3 base = color * mix(1.16, .84, vUv.y);
    c = base * t.r * 1.27 + vec3(t.g) * .85;
    c = mix(c, color * .36, clamp(t.b, 0., 1.));
    c *= .86 + .2 * d;
    c += vec3(.4) * smoothstep(.09, 0., abs(vUv.x + vUv.y - glint));
  } else if (vK < 1.5) {
    c = color * (.3 + .5 * d) + vec3(sp * .35);
  } else if (vK < 2.5) {
    vec3 pale = mix(color, vec3(1.), .42);
    float ring = .5 + .5 * sin(length(vL.xy) * .35 + vL.z * .25);
    c = mix(pale, mix(color, vec3(1.), .3), ring * .5) * (.82 + .2 * d);
  } else if (vK < 3.5) {
    c = vec3(.13, .12, .17) * (.5 + .9 * d) + vec3(sp * .8) + vec3(.25, .3, .55) * pow(1. - max(Nn.z, 0.), 2.);
    float band = smoothstep(15., 11., abs(vL.y - 8.));
    c = mix(c, vec3(.95, .16, .2) * (.55 + .6 * d) * (.8 + .3 * sin(time * 9.)) + sp * .4, band);
  } else {
    c = vec3(.55, .56, .62) * (.4 + .7 * d) + vec3(sp * .5);
  }
  if (shadow > 0.) { gl_FragColor = vec4(0., 0., 0., a * shadow); return; }
  gl_FragColor = vec4(c * a, a);
}`;
const push = (o, x, y, z, nx, ny, nz, u, v, k) => o.push(x, y, z, nx, ny, nz, u, v, k);
function quad(o, P, n, uv, k) { for (const i of [0, 1, 2, 0, 2, 3]) push(o, P[i][0], P[i][1], P[i][2], ...(Array.isArray(n[0]) ? n[i] : n), uv[i][0], uv[i][1], k); }
export function renderer(cv) {
  const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const A = ['p', 'n', 'uv', 'k'].map(n => gl.getAttribLocation(pr, n)), U = {};
  for (const n of ['res', 'ctr', 'piv', 'R', 's', 'npl', 'tex', 'color', 'shadow', 'glint', 'time']) U[n] = gl.getUniformLocation(pr, n);
  U.pl = gl.getUniformLocation(pr, 'pl[0]'); const planes = new Float32Array(MAXCUT * 3);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const buf = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { b, n: data.length / 9 }; };
  const bind = m => { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 1, 32]].forEach(([i, sz, off]) => { gl.enableVertexAttribArray(A[i]); gl.vertexAttribPointer(A[i], sz, gl.FLOAT, false, 36, off); }); };
  const meshes = new Map(), D = DEPTH, H = N / 2;
  const face = (z, nz, o) => quad(o, [[-H, -H, z], [H, -H, z], [H, H, z], [-H, H, z]], [0, 0, nz], [[0, 0], [1, 0], [1, 1], [0, 1]], 0);
  function mesh(ch) {
    let m = meshes.get(ch); if (m) return m;
    const g = glyph(ch), o = [];
    face(-D, -1, o);
    for (const s of g.segs) { const [ax, ay, bx, by, n1, m1, n2, m2] = s; quad(o, [[ax - H, ay - H, D], [bx - H, by - H, D], [bx - H, by - H, -D], [ax - H, ay - H, -D]], [[n1, m1, 0], [n2, m2, 0], [n2, m2, 0], [n1, m1, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], 1); }
    face(D, 1, o);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, g.px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D);
    m = { ...buf(o), tex, g }; meshes.set(ch, m); return m;
  }
  /* القنبلة: كرة + غطاء */
  const bomb = (() => {
    const o = [], R = 78, sph = (i, j) => { const t = i / 16 * Math.PI, f = j / 24 * Math.PI * 2; return [Math.sin(t) * Math.cos(f), -Math.cos(t), Math.sin(t) * Math.sin(f)]; };
    for (let i = 0; i < 16; i++) for (let j = 0; j < 24; j++) { const n = [sph(i, j), sph(i + 1, j), sph(i + 1, j + 1), sph(i, j + 1)]; quad(o, n.map(v => [v[0] * R, v[1] * R + 8, v[2] * R]), n, [[0, 0], [0, 0], [0, 0], [0, 0]], 3); }
    for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2, b = (j + 1) / 16 * Math.PI * 2, r = 24, y0 = -88, y1 = -62, c = t => [Math.cos(t), 0, Math.sin(t)];
      quad(o, [[Math.cos(a) * r, y0, Math.sin(a) * r], [Math.cos(b) * r, y0, Math.sin(b) * r], [Math.cos(b) * r, y1, Math.sin(b) * r], [Math.cos(a) * r, y1, Math.sin(a) * r]], [c(a), c(b), c(b), c(a)], [[0, 0], [0, 0], [0, 0], [0, 0]], 4);
      quad(o, [[0, y0, 0], [Math.cos(a) * r, y0, Math.sin(a) * r], [Math.cos(b) * r, y0, Math.sin(b) * r], [0, y0, 0]], [0, -1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], 4); }
    return buf(o);
  })();
  /* مجسم قطعة: ظهرها، جوانبها، مقاطع القص، ووجهها */
  function piece(ch, cuts, box) {
    const g = glyph(ch), o = [], [x0, y0, x1, y1] = box;
    const inside = (x, y, skip, m) => cuts.every((c, i) => i === skip || c[0] * x + c[1] * y >= c[2] - m);
    const flat = (z, nz) => quad(o, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, nz], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [(x + H) / N, (y + H) / N]), 0);
    flat(-D, -1);
    for (const [ax, ay, bx, by, n1, m1, n2, m2] of g.segs) if (inside((ax + bx) / 2 - H, (ay + by) / 2 - H, -1, 3)) quad(o, [[ax - H, ay - H, D], [bx - H, by - H, D], [bx - H, by - H, -D], [ax - H, ay - H, -D]], [[n1, m1, 0], [n2, m2, 0], [n2, m2, 0], [n1, m1, 0]], [[0, 0], [0, 0], [0, 0], [0, 0]], 1);
    cuts.forEach(([nx, ny, d], i) => {
      const px = nx * d, py = ny * d, dx = -ny, dy = nx; let start = null;
      for (let t = -190; t <= 190; t += 2) {
        const lx = px + dx * t, ly = py + dy * t, x = Math.round(lx + H), y = Math.round(ly + H);
        const on = x >= 0 && y >= 0 && x < N && y < N && g.a[y * N + x] > .5 && inside(lx, ly, i, 0);
        if (on && start === null) start = t;
        else if (!on && start !== null) { const a = [px + dx * start, py + dy * start], b = [px + dx * (t - 1), py + dy * (t - 1)]; quad(o, [[a[0], a[1], D], [b[0], b[1], D], [b[0], b[1], -D], [a[0], a[1], -D]], [-nx, -ny, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], 2); start = null; }
      }
    });
    flat(D, 1);
    return buf(o);
  }
  let W = 1, Hh = 1, tick = 0; const held = new Set();
  return {
    resize(w, h, dpr) { W = w; Hh = h; cv.width = w * dpr | 0; cv.height = h * dpr | 0; gl.viewport(0, 0, cv.width, cv.height); },
    clear() {
      /* نمسح مجسمات القطع اللي ما عادت تنرسم */
      for (const m of held) if (m.seen < tick) { gl.deleteBuffer(m.b); held.delete(m); }
      tick++; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    },
    mesh,
    /* o: {x,y,R,s,ch|bomb,color,cuts,box,piv,glint,time} */
    draw(o) {
      gl.uniform2f(U.res, W, Hh); gl.uniformMatrix3fv(U.R, false, o.R); gl.uniform1f(U.s, o.s); gl.uniform1f(U.time, o.time || 0); gl.uniform1f(U.glint, o.glint == null ? -1 : o.glint);
      gl.uniform1i(U.tex, 0); gl.uniform3fv(U.color, o.color || [1, 1, 1]);
      gl.uniform2fv(U.piv, o.piv || [0, 0]);
      const cuts = o.cuts || []; planes.fill(0); cuts.forEach((c, i) => planes.set(c, i * 3)); gl.uniform3fv(U.pl, planes); gl.uniform1f(U.npl, cuts.length);
      let m = o.bomb ? bomb : mesh(o.ch); if (!o.bomb) gl.bindTexture(gl.TEXTURE_2D, m.tex);
      if (o.cuts) { if (!o.gm) { o.gm = piece(o.ch, o.cuts, o.box); held.add(o.gm); } o.gm.seen = tick; m = o.gm; }
      bind(m);
      /* الظل */
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(false);
      gl.uniform1f(U.shadow, .3); gl.uniform2f(U.ctr, o.x + 14 * o.s + 4, o.y + 22 * o.s + 6);
      if (o.bomb) gl.drawArrays(gl.TRIANGLES, 0, 16 * 24 * 6); else gl.drawArrays(gl.TRIANGLES, m.n - 6, 6);
      gl.depthMask(true); gl.uniform1f(U.shadow, 0); gl.uniform2f(U.ctr, o.x, o.y);
      if (o.bomb || o.cuts) gl.drawArrays(gl.TRIANGLES, 0, m.n);
      else gl.drawArrays(gl.TRIANGLES, 6, m.n - 6);
    },
  };
}
/* مصفوفة 3×3 (أعمدة) */
export const rot = (yaw, pitch, roll) => mul(rz(roll), mul(rx(pitch), ry(yaw)));
const ry = a => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)];
const rx = a => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)];
const rz = a => [Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1];
export function mul(a, b) { const o = new Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o; }
export function axisRot(x, y, z, a) { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; }
