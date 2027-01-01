/* ربط الجوالات كأيادي تحكم (الجهة اللي على الشاشة).
   الجوال يمسح رمز QR، ويرتبط مباشرة (WebRTC)، واللعبة تشوفه يد تحكم عادية من navigator.getGamepads */
(() => {
  const BASE = new URL('.', document.currentScript.src), PRE = 'yammabox-pad-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let max = 4;
  const slots = [null, null, null, null], keep = new Map(), joinF = [], COL = ['#3d8bff', '#ff4d5e', '#39d98a', '#ffc531'];
  let peer = null, ready = false, err = '', box = null, loading = null, labels = { sq: 'إطلاق', x: 'قفز', o: 'قنبلة', tri: 'السلاح' };
  const newCode = () => Array.from({ length: 5 }, () => ABC[Math.random() * ABC.length | 0]).join('');
  let code = ''; try { code = sessionStorage.getItem('yb.pad.code') || ''; } catch (e) { /* خاص */ }
  const saved = !!code; if (!code) code = newCode();
  const load = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL(f, BASE); s.onload = ok; s.onerror = no; document.head.appendChild(s); });

  /* ——— اليد الوهمية ——— */
  const real = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [];
  function snap(s, i) {
    const now = performance.now(), quiet = !!box || s.mute;
    /* ضغطة ما انقرت بعد (اللعبة كانت مشغولة بلقطة طويلة) تبقى لين تنقرا */
    s.hold.forEach((t, n) => { if (now - t < 600) s.until[n] = Math.max(s.until[n] || 0, now + 25); }); s.hold.length = 0;
    const buttons = Array.from({ length: 17 }, (_, n) => { const on = !quiet && (!!(s.b >> n & 1) || now < (s.until[n] || 0)); return { pressed: on, touched: on, value: on ? 1 : 0 }; });
    return { index: 10 + i, id: 'YammaBox phone ' + (i + 1), connected: true, mapping: 'standard', timestamp: now, axes: quiet ? [0, 0, 0, 0] : [s.x, s.y, 0, 0], buttons };
  }
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => {
    const r = [...real()]; if (!slots.some(Boolean)) return r;
    while (r.length < 10) r.push(null);
    slots.forEach((s, i) => { r[10 + i] = s ? snap(s, i) : null; });
    return r;
  } });

  /* ——— الاتصال ——— */
  const tell = type => dispatchEvent(new Event(type));
  function drop(i) { const s = slots[i]; if (!s) return; slots[i] = null; try { s.conn.close(); } catch (e) { /* انقطع */ } tell('gamepaddisconnected'); paint(); }
  function seat(conn, id) {
    let i = slots.findIndex(s => s && s.id === id);
    if (i >= 0) { const old = slots[i]; old.conn = conn; old.seen = performance.now(); return i; }
    i = keep.has(id) && !slots[keep.get(id)] ? keep.get(id) : slots.findIndex((s, k) => !s && ![...keep.values()].includes(k));
    if (i < 0 || i >= max) i = slots.findIndex(s => !s);
    if (i < 0 || i >= max) return -1;
    for (const [k, v] of keep) if (v === i) keep.delete(k);
    keep.set(id, i); slots[i] = { id, conn, b: 0, x: 0, y: 0, until: [], hold: [], mute: false, seen: performance.now() };
    return i;
  }
  function accept(conn) {
    let me = -1;
    const mine = () => me >= 0 && slots[me] && slots[me].conn === conn ? slots[me] : null;
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hi') {
        const fresh = !slots.some(s => s && s.id === String(m.id));
        me = seat(conn, String(m.id).slice(0, 40)); if (me < 0) { conn.send({ t: 'full' }); return; }
        conn.send({ t: 'welcome', n: me + 1, color: COL[me], labels });
        if (fresh) { tell('gamepadconnected'); joinF.forEach(f => f(10 + me)); } paint(); return;
      }
      const s = mine(); if (!s) return;
      if (m.t === 'bye') { drop(me); return; }
      if (m.t !== 's') return;
      const b = m.b | 0, now = performance.now(), pressed = b & ~s.b;
      for (let n = 0; n < 17; n++) if (pressed >> n & 1) { s.until[n] = now + 90; s.hold[n] = now; } /* الضغطة السريعة ما تضيع */
      s.b = b; s.x = Math.max(-1, Math.min(1, +m.x || 0)); s.y = Math.max(-1, Math.min(1, +m.y || 0)); s.seen = now;
      if (box && pressed & (1 | 2 | 1 << 9)) { s.mute = true; close(); }
      else if (s.mute && !b) s.mute = false;
    });
    conn.on('close', () => { if (mine()) drop(me); });
    conn.on('error', () => { if (mine()) drop(me); });
  }
  /* جوال انقفل أو طلع من الصفحة */
  setInterval(() => { const now = performance.now(); slots.forEach((s, i) => { if (!s) return; try { s.conn.send({ t: 'k' }); } catch (e) { /* انقطع */ } if (!document.hidden && now - s.seen > 5000) drop(i); }); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const s of slots) if (s) s.seen = performance.now(); });

  function start() {
    if (peer || loading) return loading || Promise.resolve();
    err = '';
    loading = (window.Peer ? Promise.resolve() : load('lib/peerjs.min.js')).then(() => {
      try { sessionStorage.setItem('yb.pad.code', code); } catch (e) { /* خاص */ }
      peer = new window.Peer(PRE + code);
      peer.on('open', () => { ready = true; err = ''; paint(); });
      peer.on('connection', accept);
      peer.on('disconnected', () => setTimeout(() => { if (peer && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500));
      peer.on('error', e => {
        if (e.type === 'unavailable-id') { /* الرمز محجوز (تبويب ثاني أو تحديث سريع) */
          peer.destroy(); peer = null; ready = false; setTimeout(() => { if (!peer) { code = newCode(); start().then(paint); } }, 700);
        } else if (!ready) { err = 'ما قدرنا نجهّز الربط. تأكد من الإنترنت وجرّب مرة ثانية.'; peer.destroy(); peer = null; paint(); }
      });
    }).catch(() => { err = 'ما قدرنا نجهّز الربط. تأكد من الإنترنت وجرّب مرة ثانية.'; paint(); }).finally(() => { loading = null; });
    return loading;
  }
  addEventListener('pagehide', () => { for (const s of slots) if (s) { try { s.conn.send({ t: 'wait' }); } catch (e) { /* راح */ } } });

  /* ——— شاشة الرمز ——— */
  const CSS = '#ybp{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(8,6,16,.86);font-family:Cairo,system-ui,sans-serif;direction:rtl;color:#fff;touch-action:manipulation;overflow:auto}'
    + '#ybp .c{display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:center;max-width:720px;margin:auto;padding:18px;background:#1c1830;border:3px solid #ffc531;border-radius:18px}'
    + '#ybp .q{width:min(260px,62vmin);height:min(260px,62vmin);background:#fff;padding:12px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#222;text-align:center;font-weight:700;box-sizing:border-box}#ybp .q svg{width:100%;height:100%}'
    + '#ybp .t{max-width:300px;text-align:center}#ybp h2{margin:0 0 6px;font-size:22px;color:#ffd65a}#ybp p{margin:4px 0;font-size:15px;line-height:1.6}#ybp .code{direction:ltr;font:900 26px/1.3 ui-monospace,monospace;letter-spacing:4px}'
    + '#ybp .s{display:flex;gap:8px;justify-content:center;margin:10px 0}#ybp .s i{font-style:normal;width:52px;padding:6px 0;border-radius:10px;border:2px dashed #55506e;color:#8a84a8;font-size:13px;font-weight:700}#ybp .s i.on{border-style:solid;color:#fff}'
    + '#ybp button{font:900 18px Cairo,system-ui,sans-serif;color:#fff;background:#c23c12;border:0;border-radius:12px;padding:8px 34px;cursor:pointer}';
  function paint() {
    if (!box) return;
    const url = new URL('./?r=' + code, BASE).href, q = box.querySelector('.q');
    const key = ready && window.qrcode ? url : err || 'wait';
    if (q.dataset.k !== key) {
      q.dataset.k = key;
      if (ready && window.qrcode) { const c = window.qrcode(0, 'M'); c.addData(url); c.make(); q.innerHTML = c.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); }
      else q.textContent = err || 'لحظة نجهّز الرمز...';
    }
    box.querySelector('.code').textContent = ready ? code : '.....';
    box.querySelector('.s').innerHTML = slots.slice(0, max).map((s, i) => `<i class="${s ? 'on' : ''}" style="${s ? `background:${COL[i]};border-color:${COL[i]}` : ''}">${s ? '📱' : ''} ${'١٢٣٤'[i]}</i>`).join('');
  }
  function open() {
    if (box) return;
    if (!document.getElementById('ybp-css')) { const s = document.createElement('style'); s.id = 'ybp-css'; s.textContent = CSS; document.head.appendChild(s); }
    box = document.createElement('div'); box.id = 'ybp';
    box.innerHTML = '<div class="c"><div class="q"></div><div class="t"><h2>الجوال يصير يد تحكم</h2><p>امسح الرمز بكاميرا الجوال</p><p>الرمز</p><div class="code"></div><div class="s"></div><p>الأفضل الجوالات والشاشة على نفس الواي فاي</p><button type="button">تمام</button></div></div>';
    box.querySelector('button').onclick = e => { e.stopPropagation(); close(); };
    for (const t of ['pointerdown', 'pointerup', 'click']) box.addEventListener(t, e => e.stopPropagation());
    document.body.appendChild(box);
    (window.qrcode ? Promise.resolve() : load('lib/qrcode.js')).then(paint).catch(() => { err = 'ما قدرنا نرسم الرمز. حدّث الصفحة.'; paint(); });
    start().then(paint); paint();
  }
  function close() { if (!box) return; box.remove(); box = null; }
  /* والرمز طالع: الكيبورد ما يحرّك اللعبة اللي وراه */
  addEventListener('keydown', e => { if (!box) return; e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); close(); } }, true);

  window.YBPad = { open, close, isOpen: () => !!box, count: () => slots.filter(Boolean).length, indices: () => slots.map((s, i) => s ? 10 + i : -1).filter(i => i >= 0), onJoin: f => joinF.push(f), config: o => { if (o.labels) labels = o.labels; if (o.max) max = o.max; }, code: () => code };
  if (saved) start(); /* بعد تحديث الصفحة أو تغيير اللعبة: الجوالات ترجع من نفسها */
})();
