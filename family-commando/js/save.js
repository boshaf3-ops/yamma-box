/* الحفظ على الجهاز: الإعدادات والتقدم */
const K = 'fcommando.v1'; let d = {}; try { d = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { /* وضع خاص */ }
export const S = Object.assign({ mus: 7, sfx: 9, diff: 1, open: 1, best: {}, stars: {}, h1: 'ember', h2: 'gale', cp: null, shake: 1, camp: null, done: 0 }, d);
/* تقدم النسخة الأولى يتحول لمشوار محفوظ */
if (S.stars[8]) S.done = 1; else if (S.open > 1 && !S.camp) S.camp = { i: Math.min(8, S.open - 1), cp: S.cp && S.cp.i === S.open - 1 ? S.cp.x : 0, pick: [S.h1], diff: S.diff, keep: null }; S.open = 1; S.cp = null;
export const save = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { /* ممتلئ */ } };
