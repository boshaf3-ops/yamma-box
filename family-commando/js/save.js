/* الحفظ على الجهاز: الإعدادات والتقدم */
const K = 'fcommando.v1'; let d = {}; try { d = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { /* وضع خاص */ }
export const S = Object.assign({ mus: 7, sfx: 9, diff: 1, open: 1, best: {}, stars: {}, h1: 'ember', h2: 'gale', cp: null, seen: 0, shake: 1 }, d);
export const save = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { /* ممتلئ */ } };
