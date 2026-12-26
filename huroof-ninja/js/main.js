import * as game from './game.js';
import * as fx from './fx.js';
import * as ui from './ui.js';
import { renderer } from './gl.js';
import { music, sfx, wake } from './audio.js';
import { S, save } from './save.js';
import { ABC } from './data.js';
const { G } = game, $ = s => document.querySelector(s);
const stage = $('#stage'), pad = $('#fx'), P = new Map();
let screenName = 'title', W = 0, H = 0, last = 0, first = true;
function resize() {
  W = stage.clientWidth; H = stage.clientHeight; const dpr = Math.min(window.devicePixelRatio || 1, 2);
  game.size(W, H); G.R.resize(W, H, dpr); fx.resize(W, H, dpr);
  document.documentElement.style.setProperty('--u', Math.max(.7, Math.min(1.5, H > W ? W / 420 : W / 800, H > W ? H / 720 : H / 540)) + 'px');
}
function home() { screenName = 'title'; G.on = on; game.attract(); ui.hud(); ui.title(); music('menu'); }
function play(i) { screenName = 'play'; music(i % 2 ? 'cool' : 'sky'); first = true; game.start(i); }
function on(ev, v) {
  if (ev === 'hud') ui.hud();
  else if (ev === 'card') { ui.card(v, first, () => act('go')); first = false; }
  else if (ev === 'round') ui.banner(v);
  else if (ev === 'win') { setTimeout(() => { if (G.phase === 'over' && screenName === 'play') { ui.hud(); ui.win(v); music('win', true); sfx('cup'); } }, 1400); }
  else if (ev === 'lose') { setTimeout(() => { if (G.phase === 'over' && screenName === 'play') { ui.lose(v); music('lose', true); } }, 1200); }
}
function act(a, v) {
  wake();
  if (a !== 'go') sfx('ok');
  if (a === 'play') { screenName = 'intro'; ui.intro(() => { screenName = 'map'; ui.map(); }); }
  else if (a === 'map') { screenName = 'map'; game.attract(); ui.hud(); ui.map(); music('menu'); }
  else if (a === 'title') home();
  else if (a === 'stage') play(+v);
  else if (a === 'retry') play(G.si);
  else if (a === 'go') { if (G.phase === 'card') { ui.clear(); game.go(); sfx('go', 1.2); } }
  else if (a === 'practice') { screenName = 'abc'; game.attract(); ui.hud(); ui.practicePick(); music('menu'); }
  else if (a === 'letter') { screenName = 'practice'; ui.clear(); music('sky'); game.practice(v); }
  else if (a === 'pause') { if (G.phase !== 'over') { G.paused = true; P.clear(); ui.pause(); } }
  else if (a === 'resume') { G.paused = false; ui.clear(); if (G.phase === 'card') on('card', G.rounds[G.ri]); }
  else if (a === 'site') location.href = '../';
  else if (a === 'mus' || a === 'sfx' || a === 'calm') {
    S[a] = !S[a]; save(); if (a === 'mus') music(S.mus ? (screenName === 'play' ? 'sky' : 'menu') : null);
    document.querySelectorAll(`[data-a="${a}"]`).forEach(b => b.classList.toggle('off', !S[a]));
  }
}
/* ——— اللمس والماوس: لين 8 أصابع مع بعض ——— */
const at = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
pad.addEventListener('pointerdown', e => {
  e.preventDefault(); wake(); if (P.size >= 8 || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const [x, y] = at(e), p = { x, y, t: e.timeStamp, hits: 0 }; P.set(e.pointerId, p); fx.trailAdd(e.pointerId, x, y);
  try { pad.setPointerCapture(e.pointerId); } catch { /* ما يهم */ }
  if (e.pointerType === 'mouse') p.hits += game.hit(x, y, x, y);
});
pad.addEventListener('pointermove', e => {
  const p = P.get(e.pointerId); if (!p) return;
  const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of list.length ? list : [e]) {
    const [x, y] = at(ev), d = Math.hypot(x - p.x, y - p.y), ms = Math.max(1, ev.timeStamp - p.t);
    if (d < 2) continue;
    fx.trailAdd(e.pointerId, x, y);
    /* الإصبع الواقف ما يقص: لازم يتحرك */
    if (d / ms > .1 || d > 12) { const n = game.hit(p.x, p.y, x, y); p.hits += n; if (d / ms > 1.2) sfx('swing', 1.25); }
    p.x = x; p.y = y; p.t = ev.timeStamp;
  }
});
const up = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); if (p.hits >= 3 && G.mode !== 'attract') game.combo(p.hits, p.x, p.y); };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, up);
/* آيباد: لا تكبير ولا سحب ولا قائمة */
for (const t of ['touchstart', 'touchmove']) pad.addEventListener(t, e => e.preventDefault(), { passive: false });
for (const t of ['gesturestart', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { if (e.code === 'Escape' && (G.mode === 'play' || G.mode === 'practice') && screenName !== 'title') act(G.paused ? 'resume' : 'pause'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (screenName === 'play' || screenName === 'practice') && !G.paused && G.phase === 'play') act('pause'); });
export function frame(now) {
  const dt = Math.min(.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
  if (stage.clientWidth !== W || stage.clientHeight !== H) resize();
  game.update(dt); if (!G.paused) fx.draw(dt); else return;
  game.draw(now); ui.tick();
  stage.style.transform = G.shake > 0 ? `translate(${(Math.random() - .5) * G.shake * 22}px,${(Math.random() - .5) * G.shake * 22}px)` : '';
}
async function boot() {
  try { const f = new FontFace('HN', 'url(fonts/cairo.ttf)', { weight: '200 1000' }); document.fonts.add(await f.load()); } catch { /* نكمل بخط الجهاز */ }
  G.R = renderer($('#gl')); if (!G.R) { $('#load').textContent = 'جهازك ما يدعم الرسم ثلاثي الأبعاد'; return; }
  fx.init($('#bg'), $('#stain'), pad); G.fxq = pad.getContext('2d'); ui.init(act); resize();
  $('#load').hidden = true; home();
  /* نجهّز الحروف كلها بهدوء عشان ما يعلق أول رمي */
  const todo = [...ABC, 'أ', 'ة']; const warm = () => { const c = todo.pop(); if (c) { G.R.mesh(c); setTimeout(warm, 30); } }; setTimeout(warm, 200);
  const loop = t => { frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.HN = { G, act, game, fx, frame, P };
}
boot();
