/* الصوت: تسجيلات من مكتبات حرة (js/sfx.js) وموسيقى من music. ما فيه صوت مولّد بالكود */
import { S } from './save.js';
const SFX = window.HN_SFX || {}, clips = {}, last = {}; let live = 0;
const LV = { slash: .8, swing: .35, squish: .7, splash: .45, pop: .5, boomb: 1, food: .7, check: .85, empty: .6, back: .6, win: .9, lose: .8, cup: .9, ok: .7, tick: .5, go: .7, life: .8, free: .8 };
const GAP = { swing: 200, slash: 45, squish: 45, splash: 90, food: 60 };
let ctx, out, el, cur = '', want = '';
const bin = s => { const r = atob(s), b = new Uint8Array(r.length); for (let k = 0; k < r.length; k++) b[k] = r.charCodeAt(k); return b.buffer; };
function init() {
  if (ctx) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ctx = new C(); out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.connect(ctx.destination);
  for (const n in SFX) SFX[n].forEach((s, i) => { const p = ctx.decodeAudioData(bin(s), q => { (clips[n] = clips[n] || [])[i] = q; }, () => {}); if (p && p.catch) p.catch(() => {}); });
  el = new Audio(); el.loop = true; el.preload = 'auto'; el.setAttribute('playsinline', ''); try { const g = ctx.createGain(); g.gain.value = .38; ctx.createMediaElementSource(el).connect(g); g.connect(ctx.destination); } catch { el.volume = .38; }
}
export function wake() { init(); if (!ctx) return; if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (S.mus && want && (cur !== want || el.paused)) music(want); }
for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { el.pause(); ctx.suspend().catch(() => {}); } else { ctx.resume().catch(() => {}); if (cur && S.mus) el.play().catch(() => {}); } });
export function music(n, once) {
  want = n; if (!ctx) return; if (!S.mus || !n) { el.pause(); return; } if (cur === n && !el.paused) return;
  if (cur !== n) { cur = n; el.src = 'music/' + n + '.m4a'; } el.loop = !once; const p = el.play(); if (p && p.catch) p.catch(() => { cur = ''; });
}
export function sfx(n, rate = 1) {
  if (!ctx || ctx.state !== 'running' || !S.sfx) return; const c = clips[n]; if (!c || !c.length || live > 24) return;
  const t = performance.now(); if (t - (last[n] || 0) < (GAP[n] || 30)) return; last[n] = t;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = c[Math.random() * c.length | 0] || c[0]; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = LV[n] ?? .6; s.connect(g); g.connect(out); live++; s.onended = () => live--; s.start();
}
