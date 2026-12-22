/* الحفظ والنقاط والفتح: كل شي ينحفظ في جهاز اللاعب */
import { PAINTS, STICKERS, TIRES, KITS, VEH } from './vehicles.js';
const KEY = 'familykart.v1', base = () => ({ v: 1, pts: 0, earned: 0, sec: 0, races: 0, wins: 0, drift: 0, pearls: 0, chars: {}, tires: { 0: 1 }, paints: { 0: 1 }, stk: { 0: 1, 1: 1 }, kits: { 0: 1 }, best: {}, cups: {}, last: { ch: 'ember', ch2: 'gale', map: 'riffa', cls: 1 }, set: { music: 7, sfx: 9, q: -1, auto: 1, sens: 5, shake: 1 } });
/* [نوع الشرط، العدد، السعر بالنقاط]: يا تكمل الشرط ينفتح ببلاش، يا تشتريه */
const VU = [null, ['race', 1, 120], [null, 0, 300], ['min', 8, 650], [null, 0, 900], ['win', 3, 2500]];
const TU = [null, ['race', 3, 150], ['race', 6, 250], [null, 0, 200], [null, 0, 450], ['drift', 90, 400], [null, 0, 600], ['pearl', 150, 500], ['race', 15, 700], ['win', 5, 900], ['win', 12, 1800]];
const PU = [null, ['race', 1, 40], ['race', 2, 40], [null, 0, 60], [null, 0, 60], [null, 0, 60], [null, 0, 80], [null, 0, 80], [null, 0, 100], [null, 0, 100], [null, 0, 100], ['race', 8, 160], [null, 0, 180], ['min', 15, 200], [null, 0, 240], [null, 0, 240], ['win', 6, 600], ['win', 10, 700], ['pearl', 200, 500], ['min', 60, 800]];
const SU = [null, null, ['min', 10, 150], ['race', 4, 120], [null, 0, 150], ['min', 20, 200], ['pearl', 60, 220], ['race', 2, 100], [null, 0, 200], ['min', 35, 300], [null, 0, 260], ['race', 12, 320], ['win', 4, 350]];
const KU = [null, [null, 0, 250], ['race', 5, 200], [null, 0, 500], [null, 0, 700], ['win', 8, 1500], [null, 0, 300], ['win', 15, 2000]];
export const RULES = { veh: VU, tire: TU, paint: PU, sticker: SU, kit: KU }, BAG = { tire: 'tires', paint: 'paints', sticker: 'stk', kit: 'kits' };
export let S = load();
function load() { const b = base(); try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) { for (const k in s) if (s[k] && typeof s[k] === 'object' && b[k]) Object.assign(b[k], s[k]); else b[k] = s[k]; } } catch (e) { /* حفظ خربان: نبدا من جديد */ } return b; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* وضع خاص */ } }
export function chr(id) { return S.chars[id] || (S.chars[id] = { races: 0, wins: 0, sec: 0, own: { 0: 1 }, veh: 0, look: {} }); }
export function look(id, i) { const c = chr(id), l = c.look[i] || (c.look[i] = { tire: 0, paint: 0, sticker: -1, kit: 0 }); return { tire: l.tire, paint: l.paint, kit: l.kit, sticker: l.sticker < 0 ? undefined : l.sticker }; }
export function setLook(id, i, k, v) { look(id, i); chr(id).look[i][k] = v; save(); }
export const has = (kind, i, id) => kind === 'veh' ? !!chr(id).own[i] : !!S[BAG[kind]][i];
const prog = (t, id, veh) => { const c = veh ? chr(id) : S; return t === 'race' ? c.races : t === 'win' ? c.wins : t === 'min' ? c.sec / 60 : t === 'drift' ? S.drift : t === 'pearl' ? S.pearls : 0; };
export const nameOf = (kind, i, id) => kind === 'veh' ? VEH[id][i][0] : kind === 'tire' ? TIRES[i].n : kind === 'paint' ? PAINTS[i][0] : kind === 'sticker' ? STICKERS[i][0] : KITS[i][0];
/* وصف الشرط ووين وصل فيه */
export function rule(kind, i, id) { const r = RULES[kind][i]; if (!r) return { price: 0, txt: '', p: 1 }; const [t, n, price] = r, v = kind === 'veh', q = t ? prog(t, id, v) : 0, w = v ? ' فيه' : ''; const txt = !t ? 'ينشرى بالنقاط' : t === 'race' ? (n === 1 ? `خلّص سباق واحد${w}` : `خلّص ${n} سباقات${w}`) : t === 'win' ? `فوز ${n} مرات${w}` : t === 'min' ? `سوق ${n} دقايق${w}` : t === 'drift' ? `درفت ${n} ثانية` : `اجمع ${n} لؤلؤة`; return { price, txt, t, n, q: Math.min(q, n), p: t ? Math.min(1, q / n) : 0 }; }
function give(kind, i, id) { if (kind === 'veh') chr(id).own[i] = 1; else S[BAG[kind]][i] = 1; }
export function buy(kind, i, id) { const r = rule(kind, i, id); if (has(kind, i, id)) return true; if (S.pts < r.price) return false; S.pts -= r.price; give(kind, i, id); save(); return true; }
/* بعد كل سباق: شنو انفتح يديد؟ */
export function check(id) { const out = []; for (const kind in RULES) RULES[kind].forEach((r, i) => { if (r && r[0] && !has(kind, i, id) && prog(r[0], id, kind === 'veh') >= r[1]) { give(kind, i, id); out.push({ kind, i, id }); } }); if (out.length) save(); return out; }
const PL = [100, 80, 65, 52, 42, 34, 28, 22];
/* نقاط السباق */
export function reward(k, o) { const st = k.stat, f = [0.9, 1, 1.25, 1.5][o.cls + 1] ?? 1, L = [[o.solo ? 'خلّصت السباق' : 'المركز', Math.round((PL[k.place - 1] || 20) * f * (o.short ? 0.6 : 1))]]; if (st.pearls) L.push(['لؤلؤ', Math.min(40, st.pearls)]); if (st.drift > 3) L.push(['درفت', Math.min(30, Math.round(st.drift * 0.7))]); if (st.hits) L.push(['إصابات', Math.min(30, st.hits * 5)]); if (st.air > 0.5) L.push(['قفزات', Math.min(15, Math.round(st.air * 3))]); return L; }
export function add(id, k, o) { const c = chr(id), L = reward(k, o), n = L.reduce((a, q) => a + q[1], 0), sec = Math.round(k.fin || 0); c.races++; S.races++; c.sec += sec; S.sec += sec; S.drift += k.stat.drift; S.pearls += k.stat.pearls; if (k.place === 1 && !o.solo) { c.wins++; S.wins++; } S.pts += n; S.earned += n; const b = S.best[o.map]; let rec = false; if (k.fin && (!b || k.fin < b.t)) { S.best[o.map] = { t: +k.fin.toFixed(2), ch: id, laps: o.laps }; rec = !!b; } save(); return { L, n, rec, un: check(id) }; }
export function wipe() { S = base(); save(); }
