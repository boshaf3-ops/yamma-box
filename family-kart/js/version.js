/* رقم نسخة اللعبة: غيّره مع كل رفع. الصفحة المفتوحة تتحدّث من نفسها وهي بالقائمة */
window.FK_BUILD = '1';
window.FKUpdate = { busy: false, async check(can) {
  if (this.busy || !/^https?:/.test(location.protocol)) return; this.busy = true;
  try { const m = (await (await fetch('js/version.js?t=' + Date.now(), { cache: 'no-store' })).text()).match(/FK_BUILD = '([^']+)'/);
    if (m && m[1] !== window.FK_BUILD && sessionStorage.getItem('fk.updated') !== m[1] && can()) { sessionStorage.setItem('fk.updated', m[1]); const base = location.href.split(/[?#]/)[0].replace(/[^/]*$/, ''), urls = [location.href, ...performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(base) && /\.(js|css|webp|png|jpg|m4a|ttf)$/.test(u))]; await Promise.all([...new Set(urls)].map(u => fetch(u, { cache: 'reload' }).catch(() => {}))); location.reload(); }
  } catch (e) { /* بدون نت نكمل على الموجود */ } this.busy = false; } };
