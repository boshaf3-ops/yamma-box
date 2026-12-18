'use strict';
/* ===== تحميل الأطالس ورسم الإطارات حسب نقطة التثبيت (pivot) ===== */
const SEQ = window.ANIM.seq, K = window.ANIM.K;
const IMG = {}, UI_IMG = {};
const ATLAS_NOW = ['img/a_hero0.webp', 'img/a_hero1.webp', 'img/a_fx0.webp', 'img/a_foes0.webp', 'img/a_foes1.webp', 'img/a_add0.webp', 'img/a_boss0.webp', 'img/a_boss1.webp'];
const ATLAS_LATER = ['img/a_pizza0.webp', 'img/a_web20.webp', 'img/a_giant0.webp']; // تُحمَّل في الخلفية بعد بدء اللعب

function loadTo(store, key, src) {
  return new Promise((resolve) => { const im = new Image(); im.onload = im.onerror = () => resolve(); im.src = src; store[key] = im; });
}
function loadAll(onProgress) {
  const jobs = [];
  for (const a of ATLAS_NOW) jobs.push(loadTo(IMG, a, a));
  for (let l = 1; l <= 9; l++) for (let v = 1; v <= 3; v++) jobs.push(loadTo(IMG, `bg${l}_${v}`, `img/bg/bg${l}_${v}.webp`));
  for (const n of ['title', 'house', 'end', 'shafi', 'khaled']) jobs.push(loadTo(UI_IMG, n, `img/ui/${n}.webp`));
  let done = 0;
  jobs.forEach((j) => j.then(() => onProgress && onProgress(++done / jobs.length)));
  for (const a of ATLAS_LATER) jobs.push(loadTo(IMG, a, a)); // كل الأطالس تُحمَّل قبل البدء حتى لا يتقطع اللعب
  return Promise.all(jobs);
}
/* ===== تجهيز الإطارات: نقص كل إطار مطلوب إلى صورة مستقلة (ImageBitmap) ويُهمَل الأطلس الضخم =====
   الأطالس الضخمة كانت تُفكّ وتُطرد من ذاكرة المتصفح باستمرار في المعارك الكبيرة فيتقطّع اللعب.
   الآن نحتفظ فقط بإطارات البطل/الأعداء/الزعيم الخاصة بالمرحلة الحالية. */
const BMAP = new Map(), SEQ_GROUPS = new Set(['shafi', 'khaled', ...Object.keys(ENEMY), ...Object.keys(BOSS)]);
let preparedKey = '', prepBusy = null;
const frameKey = (f) => `${f.f}|${f.sx}|${f.sy}|${f.w}|${f.h}`;
function prepareAssets(want, onProgress) {
  if (typeof createImageBitmap !== 'function') return null;
  const key = [...want].sort().join(','); if (key === preparedKey) return null;
  const run = async () => {
    const keep = new Map(); // مفتاح الإطار -> إطار نموذجي
    for (const [n, q] of Object.entries(SEQ)) {
      const g = n.slice(0, n.indexOf('_'));
      if (SEQ_GROUPS.has(g) && !want.has(g)) continue;
      for (const f of q.frames) { const k = frameKey(f); if (!keep.has(k)) keep.set(k, f); }
    }
    for (const q of Object.values(SEQ)) for (const f of q.frames) if (f.bm && !keep.has(frameKey(f))) f.bm = null;
    for (const [k, b] of BMAP) if (!keep.has(k)) { b.close(); BMAP.delete(k); }
    const byAtlas = {};
    for (const [k, f] of keep) if (!BMAP.has(k)) (byAtlas[f.f] = byAtlas[f.f] || []).push([k, f]);
    const atlases = Object.keys(byAtlas); let i = 0;
    for (const a of atlases) {
      const im = IMG[a];
      if (ready(im)) {
        try {
          const big = await createImageBitmap(im); // يُفكّ الأطلس مرة واحدة ثم يُقصّ منه (أسرع بمئات المرات من القص من الصورة)
          await Promise.all(byAtlas[a].map(([k, f]) => createImageBitmap(big, f.sx, f.sy, f.w, f.h).then((b) => BMAP.set(k, b)).catch(() => {})));
          big.close();
        } catch (e) { /* يبقى الرسم من الأطلس */ }
      }
      onProgress && onProgress(++i / atlases.length);
    }
    for (const q of Object.values(SEQ)) for (const f of q.frames) { const b = BMAP.get(frameKey(f)); if (b) f.bm = b; }
    preparedKey = key;
  };
  prepBusy = (prepBusy || Promise.resolve()).then(run);
  return prepBusy;
}
const ready = (im) => im && im.complete && im.naturalWidth > 0;

/* مدة تسلسل بالثواني، وفهرس الإطار حسب مدد الإطارات بالمللي ثانية */
const seqDur = (name, k = 1) => SEQ[name].frames.reduce((a, f) => a + f.d, 0) / 1000 * k;
function idxByDurs(d, t) { let i = 0; while (i < d.length - 1 && t >= d[i]) { t -= d[i]; i++; } return i; }

/* يرسم الإطار بحيث تقع نقطة التثبيت (القدمان) على (x, y). scale = بكسل الشاشة لكل بكسل من الرسم الأصلي */
function drawFrame(name, idx, x, y, scale, flip = 1, angle = 0, sx = 1, sy = 1, alpha = 1, glow = null, center = false) {
  const q = SEQ[name]; if (!q) return;
  const f = q.frames[Math.min(idx, q.frames.length - 1)], bm = f.bm, im = bm || IMG[f.f];
  if (!bm && !ready(im)) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const s = scale / (K * (f.k || 1)); ctx.scale(flip * s * sx, s * sy); ctx.globalAlpha *= alpha;
  const ox = center ? -f.w / 2 : -f.px, oy = center ? -f.h / 2 : -f.py;
  const put = () => (bm ? ctx.drawImage(bm, ox, oy, f.w, f.h) : ctx.drawImage(im, f.sx, f.sy, f.w, f.h, ox, oy, f.w, f.h));
  put();
  if (glow) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.35; put(); } // توهّج رخيص: رسمة إضافية بالإضاءة
  ctx.restore();
}
/* تقدير مكان الكف (أقصى اليمين في الإطار) على الشاشة */
function tipPoint(name, idx, x, y, scale, flip) {
  const q = SEQ[name], f = q.frames[Math.min(idx, q.frames.length - 1)], s = scale / (K * (f.k || 1)), t = f.tip || [f.px, f.py - 150];
  return { x: x + (t[0] - f.px - 6) * s * flip, y: y + (t[1] - f.py) * s };
}
/* أعلى نقطة في الإطار (اليد المرفوعة أثناء التأرجح) */
function topPoint(name, idx, x, y, scale, flip) {
  const q = SEQ[name], f = q.frames[Math.min(idx, q.frames.length - 1)], s = scale / (K * (f.k || 1)), t = f.top || [f.px, 0];
  return { x: x + (t[0] - f.px) * s * flip, y: y + (t[1] - f.py) * s };
}
