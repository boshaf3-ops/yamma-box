/* رقم نسخة اللعبة: غيّره مع كل رفع على الموقع.
   إذا الصفحة المفتوحة أقدم من اللي على الموقع، تتحدّث من نفسها وهي بالقائمة. */
window.MAJLIS_BUILD = '44';
(function () {
  let busy = false;
  async function check(canReload) {
    if (busy || !/^https?:/.test(location.protocol)) return;
    busy = true;
    try {
      const text = await (await fetch('js/version.js?t=' + Date.now(), { cache: 'no-store' })).text();
      const m = text.match(/MAJLIS_BUILD = '([^']+)'/);
      if (m && m[1] !== window.MAJLIS_BUILD && sessionStorage.getItem('majlis.updated') !== m[1] && canReload()) {
        sessionStorage.setItem('majlis.updated', m[1]);
        // نجدّد الملفات اللي المتصفح حافظها (الرسومات والكود) وبعدين نعيد التحميل
        const base = location.href.split(/[?#]/)[0].replace(/[^/]*$/, '');
        const urls = [location.href, ...performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(base) && /\.(js|css|webp|png|jpg|m4a)$/.test(u))];
        await Promise.all([...new Set(urls)].map(u => fetch(u, { cache: 'reload' }).catch(() => {})));
        location.reload();
      }
    } catch (e) { /* بدون نت: نكمل على النسخة الموجودة */ }
    busy = false;
  }
  window.MajlisUpdate = { check };
})();
