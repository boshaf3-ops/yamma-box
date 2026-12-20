/* حركات النصر والخسارة (الأرقام في js/results_data.js). نصر: 16 رسمة، وبعض المقاتلين يعيدون آخرها.
   خسارة: يحاول يوقف (1–4) ثم يقعد تعبان ويتنفس (6–8 تنعاد). */
(function () {
  const INFO = window.MAJLIS_RESULT_ANIM || {}, CW = 384, CH = 266;
  const NO_FLIP = { solar: 1, pixl: 1, alba: 1, ammar: 1, boku: 1, tokhm: 1 };   // فيها كتابة أو علامة V، ما تنعكس
  const imgs = {};
  function load(id) {
    if (imgs[id] || !INFO[id]) return;
    const V = '?v=' + (window.MAJLIS_BUILD || '0'), o = imgs[id] = {};
    ['win', 'lose'].forEach(k => {
      let n = 0; const src = `img/result/${id}_${k}.webp${V}`, i = new Image();
      i.onload = () => { if (i.decode) i.decode().catch(() => {}); };
      i.onerror = () => { if (++n < 4) setTimeout(() => { i.src = src + '&r=' + n; }, 800 * n); };
      i.src = src; o[k] = i;
    });
  }
  // صور مقاتلي المباراة بس (الأطلس كبير، ما نحمّل الكل)
  function prepare(list) { Object.keys(imgs).forEach(id => { if (!list.includes(id)) delete imgs[id]; }); list.forEach(load); }
  const ready = (id, kind) => { const i = imgs[id] && imgs[id][kind]; return !!(i && i.complete && i.naturalWidth); };
  const total = frames => frames.reduce((a, f) => a + f[0], 0) / 1000;
  function indexAt(frames, t) { let ms = t * 1000; for (let i = 0; i < frames.length; i++) { if (ms < frames[i][0]) return i; ms -= frames[i][0]; } return frames.length - 1; }
  function frameAt(id, kind, t) {
    const I = INFO[id], frames = kind === 'win' ? I.v : I.d, len = total(frames), from = kind === 'win' ? I.loop : 5;
    if (t < len || from == null) return indexAt(frames, t);
    const tail = frames.slice(from);
    return from + indexAt(tail, (t - len) % total(tail));
  }
  /* (x, gy) مكان القدمين. s: تكبير المقاتل باللعبة. opt: flip، keepIn (عرض الشاشة)، exit (يطلع من الساحة) */
  function draw(ctx, id, kind, t, x, gy, s, opt) {
    const I = INFO[id]; if (!I || !ready(id, kind)) return false;
    opt = opt || {};
    const n = opt.frame != null ? opt.frame : frameAt(id, kind, Math.max(0, t)), f = (kind === 'win' ? I.v : I.d)[n];
    const sc = s * (kind === 'win' ? I.kv : I.kd), flip = opt.flip && !NO_FLIP[id];
    if (kind === 'win') {
      if (opt.keepIn) { const a = (flip ? -I.ext[1] : I.ext[0]) * sc, b = (flip ? -I.ext[0] : I.ext[1]) * sc; x = Math.max(6 - a, Math.min(opt.keepIn - 6 - b, x)); }
      if (opt.exit && I.exit && t > total(I.v)) x += (t - total(I.v)) * 190 * s;   // الدراجة والسفينة تطلع
    }
    ctx.save(); ctx.translate(x, gy); ctx.scale(flip ? -1 : 1, 1);
    ctx.drawImage(imgs[id][kind], (n % 4) * CW, Math.floor(n / 4) * CH, CW, CH, -f[1] * sc, -f[2] * sc, CW * sc, CH * sc);
    const box = kind === 'win' && I.text && I.text[n];
    if (box) {   // «زوروا موقعنا» على فانيلة PIXL
      ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
      let px = 16 * sc; ctx.font = `900 ${px}px Cairo, system-ui, sans-serif`;
      const w = ctx.measureText('زوروا موقعنا').width, max = (box[2] - 8) * sc; if (w > max) { px *= max / w; ctx.font = `900 ${px}px Cairo, system-ui, sans-serif`; }
      ctx.fillText('زوروا موقعنا', (box[0] - f[1]) * sc, (box[1] - f[2]) * sc);
    }
    ctx.restore(); return true;
  }
  window.MajlisResults = { INFO, prepare, load, ready, frameAt, draw };
})();
