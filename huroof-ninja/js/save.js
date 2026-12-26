const KEY = 'huroof_ninja_1';
export const S = { stars: {}, mus: true, sfx: true, calm: false };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* تخزين مقفول */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* تخزين مقفول */ } };
