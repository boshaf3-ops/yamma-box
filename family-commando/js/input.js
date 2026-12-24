/* التحكم: كيبورد، يد تحكم، ولمس (عصا يسار + أزرار ✕ ○ □ △ يمين) */
import { cl } from './core.js';
export const I = { mode: 'solo', touch: false, last: 'kb', st: [mk(), mk(), mk(), mk()], dev: [], dv: 'k1', menu: [] };
function mk() { return { x: 0, y: 0, sh: 0, jp: 0, gr: 0, sw: 0, e: {} }; }
const K = new Set(), hit = new Set();
const MAP = {
  solo: { l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'], sh: ['KeyJ', 'KeyX', 'KeyF'], jp: ['KeyK', 'Space', 'KeyZ'], gr: ['KeyL', 'KeyC'], sw: ['KeyI', 'KeyQ', 'KeyV'] },
  a: { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], sh: ['KeyF'], jp: ['KeyG', 'Space'], gr: ['KeyH'], sw: ['KeyT'] },
  k3: { l: ['Numpad4'], r: ['Numpad6'], u: ['Numpad8'], d: ['Numpad5'], sh: ['NumpadEnter'], jp: ['NumpadAdd'], gr: ['NumpadSubtract'], sw: ['NumpadMultiply'] },
  b: { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], sh: ['KeyK', 'Numpad1'], jp: ['KeyL', 'Numpad2'], gr: ['Semicolon', 'Numpad3'], sw: ['KeyO', 'Numpad0'] }
};
MAP.k1 = MAP.a; MAP.k2 = MAP.b;
/* أي جهاز ضغط هالزر؟ [الجهاز، الحركة] */
export const devOf = (m, c) => { c = String(c); if (c.startsWith('pad')) return [c, m === 'key' ? 'ok' : m]; if (c === 'Enter') return ['k2', 'ok']; for (const k of ['k1', 'k2', 'k3']) for (const q of ['l', 'r', 'sh', 'jp', 'gr']) if (MAP[k][q].includes(c)) return [k, q === 'l' || q === 'r' ? q : q === 'gr' ? 'back' : 'ok']; return null; };
const GAMEK = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (GAMEK.has(e.code) && !/INPUT|SELECT/.test(e.target.tagName)) e.preventDefault(); if (!e.repeat) { hit.add(e.code); I.last = 'kb'; const dq = devOf('', e.code); I.dv = dq ? dq[0] : 'k1'; const m = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Enter: 'ok', Space: 'ok', KeyJ: 'ok', KeyK: 'ok', KeyF: 'ok', KeyX: 'ok', KeyZ: 'ok', NumpadEnter: 'ok', Escape: 'back', Backspace: 'back', KeyP: 'pause' }[e.code]; emit(m || 'key', e.code); } K.add(e.code); }, { passive: false });
addEventListener('keyup', e => K.delete(e.code)); addEventListener('blur', () => { K.clear(); hit.clear(); for (const s of I.st) Object.assign(s, { x: 0, y: 0, sh: 0, jp: 0, gr: 0, sw: 0 }); free(); });
export const onMenu = f => { I.menu = f; }; const emit = (m, c) => { if (typeof I.menu === 'function') I.menu(m, c); };
const on = L => L.some(c => K.has(c) || hit.has(c));
/* يد التحكم */
const pads = () => (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(p => p && p.connected && p.buttons.length > 5);
export const padN = () => pads().length;
const pv = {}; const b = (p, i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .4));
export function padMenu() { for (const p of pads()) { const s = pv[p.index] = pv[p.index] || {}, ax = p.axes[0] || 0, ay = p.axes[1] || 0, n = { l: b(p, 14) || ax < -.55, r: b(p, 15) || ax > .55, u: b(p, 12) || ay < -.55, d: b(p, 13) || ay > .55, ok: b(p, 0), back: b(p, 1), pause: b(p, 9), key: b(p, 2) || b(p, 3) || b(p, 5) || b(p, 7) }; for (const k in n) { if (n[k] && !s[k]) { I.last = 'pad'; I.dv = 'pad' + p.index; emit(k, I.dv); } s[k] = n[k]; } } }
function pad(p, o) { const ax = p.axes[0] || 0, ay = p.axes[1] || 0, dz = .3; if (b(p, 14) || ax < -dz) o.x = -1; if (b(p, 15) || ax > dz) o.x = 1; if (b(p, 12) || ay < -.45) o.y = -1; if (b(p, 13) || ay > .45) o.y = 1; if (Math.abs(ax) < .38 && Math.abs(ay) > .72 && !b(p, 14) && !b(p, 15)) o.x = 0; o.jp = o.jp || b(p, 0); o.sh = o.sh || b(p, 2) || b(p, 7) || b(p, 5); o.gr = o.gr || b(p, 1) || b(p, 6); o.sw = o.sw || b(p, 3) || b(p, 4); }
/* اللمس */
const T = { x: 0, y: 0, b: {} }, tp = new Map(); let box, knob, base;
/* رموز الأزرار مرسومة عشان تطلع نفسها على كل جهاز */
const SHP = { sw: 'M12 4 21 20H3Z', gr: 'M12 3a9 9 0 1 0 .01 0Z', sh: 'M4 4H20V20H4Z', jp: 'M4 4 20 20M20 4 4 20' };
const free = () => { tp.clear(); T.x = T.y = 0; T.b = {}; if (!base) return; knob.style.transform = base.style.transform = ''; base.classList.remove('on'); for (const e of box.querySelectorAll('.btns b')) e.classList.remove('on'); };
export function touchUI(root) { box = root; root.innerHTML = '<div class="stk"><i></i></div><div class="btns">' + [['sw', 'السلاح'], ['gr', 'قنبلة'], ['sh', 'إطلاق'], ['jp', 'قفز']].map(([k, t]) => `<b data-k="${k}"><svg viewBox="0 0 24 24"><path d="${SHP[k]}"/></svg><em>${t}</em></b>`).join('') + '</div>'; base = root.querySelector('.stk'); knob = base.querySelector('i');
  const btn = (x, y) => { let best = null, bd = 1e9; for (const e of root.querySelectorAll('.btns b')) { const r = e.getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) / (r.width / 2); if (d < bd) { bd = d; best = e.dataset.k; } } return bd < 1.65 ? best : null; };
  const upd = () => { T.b = {}; for (const p of tp.values()) if (p.k) T.b[p.k] = 1; for (const e of root.querySelectorAll('.btns b')) e.classList.toggle('on', !!T.b[e.dataset.k]); };
  const stick = p => { const R = base.offsetWidth / 2, dx = p.x - p.ox, dy = p.y - p.oy, d = Math.hypot(dx, dy) || 1, m = Math.min(d, R); if (d > R * 1.5) { p.ox += dx / d * (d - R * 1.5); p.oy += dy / d * (d - R * 1.5); } knob.style.transform = `translate(${dx / d * m}px,${dy / d * m}px)`; const nx = dx / d, ny = dy / d; if (d < R * .24) { T.x = T.y = 0; return; } T.x = Math.abs(nx) > .36 ? Math.sign(nx) : 0; T.y = ny < -.42 ? -1 : ny > .52 ? 1 : 0; };
  const dn = e => { if (e.pointerType === 'mouse' && !I.touch) return; e.preventDefault(); I.last = 'touch'; const x = e.clientX, y = e.clientY, p = { x, y }; if (x < innerWidth * .46) { for (const [i, q] of tp) if (q.s) tp.delete(i); base.style.transform = ''; p.s = 1; const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (Math.hypot(x - cx, y - cy) < r.width * .75) { p.ox = cx; p.oy = cy; } else { p.ox = x; p.oy = y; base.style.transform = `translate(${x - cx}px,${y - cy}px)`; } base.classList.add('on'); stick(p); } else { p.k = btn(x, y) || 'sh'; } tp.set(e.pointerId, p); upd(); };
  const mv = e => { const p = tp.get(e.pointerId); if (!p) return; e.preventDefault(); p.x = e.clientX; p.y = e.clientY; if (p.s) stick(p); else { const k = btn(p.x, p.y); if (k && k !== p.k) { p.k = k; upd(); } } };
  const up = e => { const p = tp.get(e.pointerId); if (!p) return; tp.delete(e.pointerId); if (p.s) { T.x = T.y = 0; knob.style.transform = base.style.transform = ''; base.classList.remove('on'); } upd(); };
  root.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up); root.addEventListener('contextmenu', e => e.preventDefault());
  /* آيباد: نمنع التكبير والعدسة، وإذا انشالت كل الأصابع ما يعلق شي */
  root.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { if (tp.size && !e.touches.length) free(); }); }
export function showTouch(v) { if (!box) return; if (!v) free(); box.hidden = !v; }
/* يقرا حالة اللاعبين مرة كل خطوة: e = الأزرار اللي انضغطت توها */
const read = (m, o) => { if (on(m.l)) o.x = -1; if (on(m.r)) o.x = on(m.l) && !hit.size ? 0 : 1; if (on(m.u)) o.y = -1; if (on(m.d)) o.y = 1; for (const k of ['sh', 'jp', 'gr', 'sw']) if (on(m[k])) o[k] = 1; };
export function poll(n) { const P = pads(); n = Math.max(1, n | 0); for (let i = 0; i < n; i++) { const o = { x: 0, y: 0, sh: 0, jp: 0, gr: 0, sw: 0 }, s = I.st[i], d = n > 1 ? I.dev[i] || '' : ''; const tch = () => { if (T.x) o.x = T.x; if (T.y) o.y = T.y; for (const k in T.b) o[k] = 1; }; if (n === 1) { read(MAP.solo, o); for (const p of P) pad(p, o); tch(); } else if (d === 'touch') tch(); else if (d[0] === 'k') read(MAP[d], o); else { const p = P.find(q => 'pad' + q.index === d); if (p) pad(p, o); } for (const k of ['sh', 'jp', 'gr', 'sw']) { s.e[k] = o[k] && !s[k]; s[k] = o[k] ? 1 : 0; } s.e.u = o.y < 0 && s.y >= 0; s.x = cl(o.x, -1, 1); s.y = o.y; } hit.clear(); return I.st; }
export const clearIn = () => { hit.clear(); for (const s of I.st) { s.e = {}; s.sh = s.jp = s.gr = s.sw = 1; } };
