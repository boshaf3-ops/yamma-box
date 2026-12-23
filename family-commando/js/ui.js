/* القوائم: HTML للأزرار، وكل كلمة فيها مرسومة بخط البكسلات */
import { A, V, cl } from './core.js';
import { ptext, num, numW, wrap } from './ptxt.js';
import { HERO, DIFF } from './world.js';
import { LEVELS } from './levels.js';
import { S, save } from './save.js';
import { sfx, vols } from './audio.js';
import { onMenu, I } from './input.js';
export const $ = q => document.querySelector(q); const ui = $('#ui');
export const ar = n => String(Math.round(n)).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/* كلمة بكسلات: z الحجم، st اللون */
export const T = (t, z = 12, st = 'white', c = '') => `<canvas class="pt ${c}" data-t="${esc(t)}" data-z="${z}" data-s="${st}" role="img" aria-label="${esc(t)}"></canvas>`;
/* كلام طويل ينقسم سطور على عرض w */
export const TT = (t, z, st, w) => `<div class="tt">${wrap(t, z, w).map(l => T(l, z, st)).join('')}</div>`;
export const D = (s, k = 1, st = 'white', c = '') => `<canvas class="pt ${c}" data-n="${esc(s)}" data-z="${k}" data-s="${st}"></canvas>`;
export const B = (id, t, c = '', f = '') => `<button class="b ${c}" data-b="${id}" ${f} aria-label="${esc(t)}">${T(t, c.includes('q') ? 18 : c.includes('s') ? 11 : 14)}</button>`;
const size = c => { c.style.width = `calc(var(--u) * var(--f, 1) * ${c.width * 2})`; c.style.height = `calc(var(--u) * var(--f, 1) * ${c.height * 2})`; };
/* إذا الشاشة أطول من الجهاز نصغّرها لين تدخل كلها */
const fitS = () => { const s = ui.querySelector('.scr:not(.map):not(.hit)'); if (!s) return; s.style.removeProperty('--f'); const R = s.getBoundingClientRect(); let a = 1e9, b = -1e9, m = 0; for (const e of s.children) { const r = e.getBoundingClientRect(); if (r.height) { a = Math.min(a, r.top); b = Math.max(b, r.bottom); m = Math.max(m, r.width, e.scrollWidth); } } const q = getComputedStyle(s), h = R.height - parseFloat(q.paddingTop) - parseFloat(q.paddingBottom); const k = Math.min(1, h / (b - a), (R.width - 16) / m); if (k < .995) s.style.setProperty('--f', k.toFixed(3)); };
addEventListener('resize', () => setTimeout(fitS, 60));
export function paint(root = ui) { for (const c of root.querySelectorAll('canvas.pt:not([data-ok])')) { c.dataset.ok = 1; const x = c.getContext('2d'); if (c.dataset.n != null) { const k = +c.dataset.z; c.width = numW(c.dataset.n, k); c.height = 8 * k + 3; num(x, c.dataset.n, 0, 0, k, c.dataset.s); } else { const q = ptext(c.dataset.t, +c.dataset.z, c.dataset.s); c.width = q.width; c.height = q.height; x.drawImage(q, 0, 0); } size(c); } for (const c of root.querySelectorAll('canvas.lg:not([data-ok])')) { const q = logoC(); if (!q) continue; c.dataset.ok = 1; c.width = q.width; c.height = q.height; c.getContext('2d').drawImage(q, 0, 0); size(c); } }
export const setT = (c, t) => { if (c.dataset.t === t || c.dataset.n === t) return; if (c.dataset.n != null) c.dataset.n = t; else c.dataset.t = t; delete c.dataset.ok; paint(c.parentNode); };
let LG = null; export const logoC = () => { const a = A.menu; if (LG || !a) return LG; LG = document.createElement('canvas'); LG.width = 356; LG.height = 200; const x = LG.getContext('2d'); for (const k of ['lp', 'l1', 'l2', 'lh']) { const q = a.F[k]; x.drawImage(a.im, q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]); } return LG; };
let foc = null, back = null, tick = null; const fb = () => [...ui.querySelectorAll('[data-b]:not([hidden])')];
const setF = (e, q) => { if (!e || e === foc) return; if (foc) foc.classList.remove('f'); foc = e; e.classList.add('f'); if (!q) sfx('move'); if (e.onfoc) e.onfoc(); };
export const focusEl = e => setF(e, 1);
/* شاشة: html + أزرار data-b="اسم" → acts[اسم]. key(m, code) يمسك الأزرار قبل القائمة */
export function screen(html, acts = {}, o = {}) { ui.innerHTML = html; paint(); foc = null; back = o.back || null; tick = o.tick || null; for (const e of fb()) { e.onclick = ev => { ev.stopPropagation(); setF(e, 1); const f = acts[e.dataset.b]; if (f) f(e); }; e.onpointerenter = ev => { if (ev.pointerType === 'mouse') setF(e, 1); }; } if (o.init) o.init(ui); fitS(); if (!o.nof) setF(ui.querySelector('[data-f]') || fb()[0], 1); onMenu((m, c) => { if (o.key && o.key(m, c)) return; if (m === 'ok') { if (foc && foc.isConnected) foc.click(); } else if (m === 'back' || m === 'pause' && o.pz) { if (back) { sfx('back'); back(); } } else nav(m); }); }
function nav(m) { const L = fb(); if (!L.length || !'lrud'.includes(m) || m.length > 1) return; if (!foc || !foc.isConnected) return setF(L[0]); const a = foc.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let b = null, bd = 1e9; for (const e of L) { if (e === foc) continue; const r = e.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay, f = m === 'l' ? -dx : m === 'r' ? dx : m === 'u' ? -dy : dy, s = m === 'l' || m === 'r' ? Math.abs(dy) : Math.abs(dx); if (f < 6) continue; const d = f + s * 2.2; if (d < bd) { bd = d; b = e; } } if (b) setF(b); }
export const clear = () => { ui.innerHTML = ''; foc = back = tick = null; };
export const uiTick = t => { if (tick) tick(t); };
/* رسم من الأطلس على كانفس صغير */
export function pic(c, at, k, pad = 0, top = 999) { const a = A[at], q = a && a.F[k]; if (!q) return; c.width = q[2] + pad * 2; const h = Math.min(top, q[3]); c.height = h + pad * 2; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(a.im, q[0], q[1], q[2], h, pad, pad, q[2], h); size(c); }
export const stars = (n, z = 16) => '<span class="star">' + [0, 1, 2].map(i => T('★', z, i < n ? 'gold' : 'dim')).join('') + '</span>';
/* خريطة البحرين */
export const NODE = [[318, 128], [452, 74], [190, 118], [556, 214], [398, 352], [446, 236], [276, 356], [80, 214], [322, 38]];
export const MAPSVG = `<svg viewBox="0 0 640 540" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><defs><pattern id="sea" width="40" height="24" patternUnits="userSpaceOnUse"><rect width="40" height="24" fill="#1c6296"/><path d="M4 8h8v2H4zM24 18h10v2H24z" fill="#2a7ab0"/></pattern><pattern id="snd" width="26" height="20" patternUnits="userSpaceOnUse"><rect width="26" height="20" fill="#e0b46a"/><path d="M4 5h5v2H4zM16 13h6v2h-6z" fill="#cc9a50"/></pattern></defs><rect width="640" height="540" fill="url(#sea)"/><g stroke="#f4e2b0" stroke-width="9" stroke-linejoin="round" fill="url(#snd)"><path d="M168 96L236 78L300 70L356 80L392 112L400 160L420 196L438 250L444 306L432 366L404 420L372 470L342 512L322 520L304 490L282 430L256 370L232 312L214 254L190 206L170 158L156 124Z"/><path d="M414 60L446 38L492 34L520 56L514 88L478 104L434 98Z"/><path d="M424 150L456 142L470 172L462 212L436 204Z"/><path d="M118 238L142 230L150 268L138 304L122 290Z"/><path d="M286 26L336 14L368 28L356 52L304 54Z"/></g><g fill="none" stroke-linecap="square"><path d="M392 104L426 84M400 166L430 172M346 52L346 80M0 208L60 214L160 176" stroke="#3a3040" stroke-width="13"/><path d="M392 104L426 84M400 166L430 172M346 52L346 80M0 208L60 214L160 176" stroke="#f0e6d0" stroke-width="3" stroke-dasharray="9 9"/></g><g fill="#5a8a3a"><path d="M196 140h26v12h-26zM206 170h40v14h-40zM240 100h30v12h-30zM300 150h26v12h-26zM190 128h12v8h-12z"/></g><g fill="#c08a44"><path d="M300 270l30-18 34 20-18 24-36-4zM340 420l20-14 22 14-14 16-24-2z"/></g><path d="M536 262h50l-10 18h-32z" fill="#7a4a26"/><path d="M558 200v60h-34zM562 212v48h22z" fill="#fff6e0"/></svg>`;
/* الخريطة نفسها بكسلات: نرسمها على 320×270 */
export function mapInto(c) { c.width = 320; c.height = 270; const i = new Image(); i.onload = () => { const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(i, 0, 0, 320, 270); }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MAPSVG.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="270" ')); }
export { S, save, vols, LEVELS, HERO, DIFF, I, V, cl };
