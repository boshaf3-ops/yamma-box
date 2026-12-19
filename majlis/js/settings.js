/* الإعدادات: التعرف على الجهاز، الصوت، وأماكن وأحجام أزرار اللمس (تنحفظ على نفس الجهاز) */
(function () {
  const A = window.MajlisAudio;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const html = document.documentElement;

  /* ---------- الجهاز: كمبيوتر / جوال / آيباد ---------- */
  const ua = navigator.userAgent;
  const forced = new URLSearchParams(location.search).has('touch');
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const touch = forced || ipad || /Android|iPhone|iPod/.test(ua) || (matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0);
  const short = () => forced ? Math.min(innerWidth, innerHeight) : Math.min(screen.width, screen.height);
  const device = !touch ? 'pc' : (ipad || short() >= 600) ? 'tablet' : 'phone';
  const NAMES = { pc: 'كمبيوتر', phone: 'جوال', tablet: 'آيباد / تابلت' };
  html.dataset.device = device;

  /* ---------- أماكن الأزرار ---------- */
  const KEYS = ['stick', 'triangle', 'square', 'circle', 'cross'];
  const UNIT = { stick: 2.4 };   // الأنالوج أكبر من باقي الأزرار
  const FADES = [0.3, 0.55, 0.75, 0.95];
  let saved = { land: {}, port: {}, op: 0.55 };
  try { Object.assign(saved, JSON.parse(localStorage.getItem('majlis.touch') || '{}')); } catch (e) {}
  const orient = (W, H) => W >= H ? 'land' : 'port';

  /* الترتيب الأصلي حسب حجم الشاشة: الأنالوج يسار، والضربات يمين */
  function defaults(W, H) {
    const b = W >= H ? Math.min(W * 0.115, H * 0.19, 120) : Math.min(W * 0.15, H * 0.09, 120);
    const x0 = W * 0.012, y0 = H - H * 0.015 - 3 * b, x1 = W - W * 0.012 - 2.6 * b, y1 = H - H * 0.015 - 2.6 * b;
    const P = {
      stick: [x0 + 1.6 * b, y0 + 1.6 * b],
      triangle: [x1 + 1.3 * b, y1 + 0.5 * b], square: [x1 + 0.5 * b, y1 + 1.3 * b], circle: [x1 + 2.1 * b, y1 + 1.3 * b], cross: [x1 + 1.3 * b, y1 + 2.1 * b]
    };
    const out = {}; KEYS.forEach(k => out[k] = { x: P[k][0] / W, y: P[k][1] / H, s: 1 });
    return { b, items: out };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function place(box, attr, layout, op) {
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return null;
    const d = defaults(W, H), o = orient(W, H), mine = layout[o] || {};
    KEYS.forEach(k => {
      const el = box.querySelector(`[${attr}="${k}"]`); if (!el) return;
      const it = mine[k] || d.items[k], size = d.b * (UNIT[k] || 1) * it.s;
      const cx = clamp(it.x * W, size / 2, W - size / 2), cy = clamp(it.y * H, size / 2, H - size / 2);
      el.style.left = (cx - size / 2) + 'px'; el.style.top = (cy - size / 2) + 'px';
      el.style.width = el.style.height = size + 'px'; el.style.fontSize = size * 0.42 + 'px';
    });
    box.style.setProperty('--op', op);
    return { W, H, o, d };
  }
  function applyLayout() { place($('#touch'), 'data-k', saved, saved.op); }

  /* ---------- محرر الأزرار ---------- */
  let draft = null, sel = 'cross', drag = null, doneCb = null, pads = null, geo = null;
  const item = k => (draft[geo.o][k] = draft[geo.o][k] || Object.assign({}, geo.d.items[k]));
  function render() {
    geo = place(pads, 'data-e', draft, draft.op);
    pads.querySelectorAll('.tb').forEach(b => b.classList.toggle('sel', b.dataset.e === sel));
  }
  function openEditor(bg, done) {
    const ed = $('#editor'); doneCb = done; draft = JSON.parse(JSON.stringify(saved)); sel = 'cross';
    ed.style.backgroundImage = bg ? `linear-gradient(#05081877,#05081877),url(${bg})` : '';
    if (pads) pads.remove();
    pads = document.createElement('div'); pads.className = 'pads'; ed.appendChild(pads);
    $$('#touch button[data-k]').forEach(src => {
      const b = document.createElement('button'); b.className = 'tb ' + src.className.replace('on', ''); b.innerHTML = src.innerHTML; b.dataset.e = src.dataset.k;
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {}
        sel = b.dataset.e; const r = b.getBoundingClientRect(); drag = { id: e.pointerId, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2) }; render();
      });
      b.addEventListener('pointermove', e => {
        if (!drag || drag.id !== e.pointerId || sel !== b.dataset.e) return;
        const r = pads.getBoundingClientRect(), it = item(sel), half = geo.d.b * (UNIT[sel] || 1) * it.s / 2;
        it.x = clamp(e.clientX - drag.dx - r.left, half, r.width - half) / r.width;
        it.y = clamp(e.clientY - drag.dy - r.top, half, r.height - half) / r.height; render();
      });
      const end = () => { drag = null; }; b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
      pads.appendChild(b);
    });
    ed.hidden = false; render();
  }
  function closeEditor(save) {
    if (!draft) return;
    if (save) { saved = draft; localStorage.setItem('majlis.touch', JSON.stringify(saved)); }
    draft = null; $('#editor').hidden = true; if (save && doneCb) doneCb();
  }
  $$('#editor [data-ed]').forEach(btn => btn.addEventListener('click', () => {
    if (!draft) return; const a = btn.dataset.ed; A.play('move');
    const grow = (k, f) => { const it = item(k); it.s = clamp(it.s * f, 0.55, 2); };
    if (a === 'plus') grow(sel, 1.12); else if (a === 'minus') grow(sel, 1 / 1.12);
    else if (a === 'allplus') KEYS.forEach(k => grow(k, 1.08)); else if (a === 'allminus') KEYS.forEach(k => grow(k, 1 / 1.08));
    else if (a === 'fade') draft.op = FADES[(FADES.indexOf(draft.op) + 1) % FADES.length];
    else if (a === 'reset') { draft[geo.o] = {}; draft.op = 0.55; }
    else if (a === 'save') return closeEditor(true); else if (a === 'cancel') return closeEditor(false);
    render();
  }));
  addEventListener('resize', () => { if (draft) render(); else if (!$('#touch').hidden) applyLayout(); });

  /* ---------- شاشة الإعدادات ---------- */
  function refresh() {
    $('#muteBtn').textContent = A.muted ? '🔇 مطفي' : '🔊 شغال';
    $$('#s-settings [data-vol]').forEach(row => { const v = A.volume(row.dataset.vol); row.querySelector('.meter i').style.width = v * 10 + '%'; row.querySelector('b').textContent = v * 10 + '%'; });
    const t = html.dataset.input === 'touch';
    $('#devLine').textContent = 'الجهاز: ' + NAMES[device] + (t ? ' — التحكم باللمس' : ' — التحكم بالكيبورد أو يد التحكم');
    $('#layoutBtn').textContent = t ? 'تعديل أماكن الأزرار' : 'معاينة أزرار الجوال';
    $('#keysInfo').innerHTML = t ? '' : '<kbd>←</kbd><kbd>→</kbd><kbd>↓</kbd> حركة <kbd>↑</kbd> نط &nbsp; <kbd>J</kbd><kbd>K</kbd> رفسة <kbd>L</kbd> بوكس <kbd>I</kbd> سوبر &nbsp; <kbd>L</kbd> ثم <kbd>J</kbd> كومبو';
  }
  $('#muteBtn').addEventListener('click', () => { A.unlock(); A.setMuted(!A.muted); A.play('select'); refresh(); });
  $$('#s-settings [data-vol] [data-d]').forEach(b => b.addEventListener('click', () => {
    const k = b.closest('[data-vol]').dataset.vol; A.unlock(); A.setVolume(k, A.volume(k) + +b.dataset.d); A.play(k === 'hits' ? 'heavy' : 'select'); refresh();
  }));

  window.MajlisSettings = {
    device, isTouch: () => touch, setTouch(v) { html.dataset.input = v ? 'touch' : 'keys'; },
    applyLayout, openEditor, closeEditor, refresh, get editing() { return !!draft; }
  };
  html.dataset.input = touch ? 'touch' : 'keys';
})();
