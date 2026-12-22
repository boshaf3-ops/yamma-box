/* الصوت: كله تسجيلات سيارات وأغاني سباق من مكتبات حرة (js/sfx.js و music). ما فيه صوت مولّد */
import { S, save } from './save.js';
import { LP, engOf, HORN } from './engines.js';
const SFX = window.FK_SFX || {}, LOOP = window.FK_LOOP || {}, clips = {}, loops = {}, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const LV = { tick: 0.4, ok: 0.75, back: 0.6, pick: 0.8, no: 0.5, ding: 0.5, bell: 0.7, horn: 0.6, horn2: 0.7, start: 0.8, stall: 0.8, hop: 0.45, land: 0.7, boost: 0.42, fire: 0.45, zoom: 0.55, whoosh: 0.5, splash: 0.7, mud: 0.6, sand: 0.5, bump: 0.6, crash: 0.8, hit: 0.9, scrap: 0.6, spin: 0.7, screech: 0.7, lap: 0.6, last: 0.75, win: 0.8, cup: 0.8, lose: 0.6, crowd: 0.6 };
let ctx, master, lim, out, mus, fx, eb, player, next, cur = '', E = [], revE = null, revT = 0; const last = {};
const bin = s => { const r = atob(s), b = new Uint8Array(r.length); for (let k = 0; k < r.length; k++) b[k] = r.charCodeAt(k); return b.buffer; }, put = (b, f) => { const p = ctx.decodeAudioData(b, f, () => {}); if (p && p.catch) p.catch(() => {}); };
function init() { if (ctx) return ctx; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); master = ctx.createDynamicsCompressor(); master.threshold.value = -12; master.ratio.value = 5; lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12; const end = ctx.createGain(); end.gain.value = 0.82; master.connect(lim); lim.connect(end); end.connect(ctx.destination); out = end; mus = ctx.createGain(); fx = ctx.createGain(); eb = ctx.createGain(); mus.connect(master); fx.connect(master); eb.connect(fx); eb.gain.value = 0.8; vols(); for (const n in SFX) SFX[n].forEach((s, i) => put(bin(s), q => { (clips[n] = clips[n] || [])[i] = q; })); for (const n in LOOP) put(bin(LOOP[n][0]), q => { loops[n] = [q, LOOP[n][1]]; }); return ctx; }
const mv = () => S.set.music / 10 * 0.9; function vols() { if (!ctx) return; mus.gain.value = mv(); fx.gain.value = S.set.sfx / 10; }
/* لوب متواصل: ندوّر جزء من نص التسجيل المكرر فما تنسمع وصلة */
function lay(n, out) { const L = loops[n]; if (!L) return null; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = L[0]; s.loop = true; s.loopStart = 0.1; s.loopEnd = 0.1 + L[1]; g.gain.value = 0; s.connect(g); g.connect(out); s.start(0, 0.1 + Math.random() * L[1]); return { s, g, set(r, v, t = 0.04) { s.playbackRate.setTargetAtTime(r, ctx.currentTime, t); g.gain.setTargetAtTime(v, ctx.currentTime, t); }, end() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); try { s.stop(ctx.currentTime + 0.35); } catch (e) { /* وقف */ } } }; }
/* مكينة مركبة وحدة: دوران وغيارات وبنزين وتقحيص وريح ونتر */
class Eng {
  constructor(id, veh, me) { this.d = engOf(id, veh); this.L = LP[this.d.a]; this.me = me; this.rpm = 0.08; this.load = 0; this.gear = 0; this.cut = 0; this.idle = 0; this.wheels = !['ufo', 'hover', 'plane', 'heli', 'rocket', 'beast', 'carpet', 'board'].includes(this.d.t); this.n = null; }
  on() { const d = this.d, o = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.value = 900; f.connect(o); if (p) { o.connect(p); p.connect(eb); } else o.connect(eb); const n = { o, f, p, a: lay(d.a, f) }; if (!n.a) return false; if (this.L[3]) n.off = lay(this.L[3], f); if (d.b) n.b = lay(d.b, f); if (this.me) { n.skid = lay(d.t === 'moto' || d.t === 'kart' ? 'skid2' : 'skid', o); n.dirt = lay('gravel', o); n.air = lay('wind', o); n.nos = lay('rocket', o); } else n.skid = lay('skid', o); this.n = n; return true; }
  stop() { const n = this.n; if (!n) return; for (const k in n) if (n[k] && n[k].end) n[k].end(); this.n = null; setTimeout(() => { try { n.o.disconnect(); if (n.p) n.p.disconnect(); } catch (e) { /* مفصول */ } }, 500); }
  /* v سرعة 0..1، th بنزين 0..1 */
  set(dt, v, th, vol, q = {}) {
    if (vol < 0.012) { if (this.n && (this.idle += dt) > 0.8) this.stop(); else if (this.n) this.n.o.gain.setTargetAtTime(0, ctx.currentTime, 0.08); return; } this.idle = 0; if (!this.n && !this.on()) return; const n = this.n, L = this.L, d = this.d, G = L[2], top = g => ((g + 1) / G) ** 0.82;
    let r; if (G > 1) { if (v > top(this.gear) * 0.985 && this.gear < G - 1) { this.gear++; this.cut = 0.13; } else if (this.gear && v < top(this.gear - 1) * 0.8) this.gear--; r = clamp(v / top(this.gear), 0, 1.06); if (this.gear === 0) r = Math.max(r, th * 0.42); } else r = v; if (q.free) r = th * 0.92; if (q.air && G > 1) r = Math.min(1.12, r + 0.16 * th); if (q.boost) r = Math.min(1.18, r + 0.12); r = Math.max(0.05, r); this.cut = Math.max(0, this.cut - dt);
    this.rpm += (r - this.rpm) * (1 - Math.exp(-dt * (r > this.rpm ? 11 : 8))); this.load += (th * (this.cut ? 0.25 : 1) - this.load) * (1 - Math.exp(-dt * 14)); const R = this.rpm, ld = this.load, rate = L[0] * (L[1] / L[0]) ** R * d.p * (q.dop || 1), g = (0.42 + 0.3 * R + 0.38 * ld) * (this.cut ? 0.6 : 1);
    n.f.frequency.setTargetAtTime(clamp((650 + 6200 * R * (0.35 + 0.65 * ld)) * d.lp, 300, 14000), ctx.currentTime, 0.04); if (n.off) { n.a.set(rate, g * (0.25 + 0.75 * ld)); n.off.set(rate, g * 0.8 * (1 - ld * 0.85)); } else n.a.set(rate, g); if (n.b) n.b.set((0.75 + 0.6 * R) * d.bp, d.bv * (0.35 + 0.65 * R));
    const w = this.wheels && !q.air, sk = w && !q.off ? q.skid || 0 : 0; if (n.skid) n.skid.set(0.86 + 0.22 * v + (d.p - 1) * 0.12, sk * 1.7, 0.035); if (n.dirt) n.dirt.set(0.7 + 0.6 * v, w && q.off ? clamp(v * 1.3, 0, 0.9) : 0, 0.05); if (n.air) n.air.set(0.7 + 0.7 * v, clamp(v - 0.45, 0, 1) * 0.5 + (q.air ? 0.22 : 0) + (this.wheels ? 0 : (q.skid || 0) * 0.5), 0.09); if (n.nos) n.nos.set(0.9 + 0.3 * v, q.boost ? 0.4 : 0, 0.05);
    n.o.gain.setTargetAtTime(vol, ctx.currentTime, 0.05); if (n.p) n.p.pan.setTargetAtTime(clamp(q.pan || 0, -0.9, 0.9), ctx.currentTime, 0.06);
  }
}
const url = n => 'music/' + n + '.m4a', ready = () => ctx && ctx.state === 'running';
export const Audio2 = {
  unlock() { if (init() && ctx.state === 'suspended') ctx.resume(); if (player && player.paused && cur && !document.hidden) player.play().catch(() => {}); },
  play(n, vol = 1, rate = 0, gap = 0.04, at = 0) { if (!ready() || vol < 0.02) return; const l = (clips[n] || []).filter(Boolean), t = ctx.currentTime; if (!l.length || !at && t - (last[n] || -9) < gap) return; last[n] = t; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = l[Math.random() * l.length | 0]; s.playbackRate.value = rate || 0.96 + Math.random() * 0.08; g.gain.value = (LV[n] ?? 0.8) * vol; s.connect(g); g.connect(fx); s.start(t + at); return s; },
  /* هرن الشخصية */
  horn(id, vol = 1) { const h = HORN[id]; if (!h || !ready() || ctx.currentTime - (last['h' + id] || -9) < 0.6) return; last['h' + id] = ctx.currentTime; for (let i = 0; i < h[2]; i++) this.play(h[0], vol, h[1], 0, i * 0.2 + 0.001); },
  /* عيّنة من صوت المركبة في الكراج والاختيار */
  rev(id, veh) { if (!init()) return; if (revE) revE.stop(); revE = new Eng(id, veh, false); revT = 0; },
  tick(dt) { if (!revE || !ready()) return; revT += dt; const t = revT, th = t < 0.18 ? 0.1 : t < 0.62 ? 1 : t < 0.86 ? 0.15 : t < 1.45 ? 1 : 0.05, fly = revE.L[2] < 2; revE.set(dt, fly ? th * 0.95 : 0, th, t < 2 ? 0.55 : 0, { free: true }); if (t > 3) { revE.stop(); revE = null; } },
  music(n) { if (!init()) return; if (!n) { cur = ''; if (player) player.pause(); return; } if (!player) { player = new window.Audio(); player.loop = true; try { ctx.createMediaElementSource(player).connect(mus); } catch (e) { /* قديم */ } } if (cur !== n) { cur = n; player.src = url(n); player.playbackRate = 1; } if (!document.hidden) player.play().catch(() => {}); },
  /* نجهز النسخة السريعة من الأغنية قبل آخر لفة */
  prime(n) { next = new window.Audio(); next.preload = 'auto'; next.src = url(n); },
  rate(r) { if (player) player.playbackRate = r; }, duck(v) { if (ctx) { mus.gain.setTargetAtTime(mv() * v, ctx.currentTime, 0.15); } },
  set(k, v) { S.set[k] = Math.max(0, Math.min(10, v)); save(); vols(); },
  /* مكاين السباق: list = [[الشخصية، المركبة، لاعب؟]...] أو null */
  engines(list) { for (const e of E) e.stop(); E = []; if (revE) { revE.stop(); revE = null; } if (list && init()) E = list.map(a => new Eng(a[0], a[1], a[2])); },
  hush() { for (const e of E) if (e.n) e.n.o.gain.setTargetAtTime(0, ctx.currentTime, 0.05); },
  eng(i, dt, v, th, vol, q) { if (E[i] && ready()) E[i].set(dt, v, th, vol, q); },
  get ctx() { return ctx; }, get fx() { return fx; }, get out() { return out; }, get E() { return E; }, get cur() { return cur; }, get state() { return ctx ? ctx.state : 'none'; }, get have() { return [Object.keys(clips).length, Object.keys(loops).length]; }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ctx && ctx.state === 'running') ctx.suspend(); } else if (ctx) ctx.resume(); if (!player) return; if (document.hidden) player.pause(); else if (cur) player.play().catch(() => {}); });
for (const e of ['pointerdown', 'touchend', 'keydown', 'click']) addEventListener(e, () => Audio2.unlock(), { passive: true });
