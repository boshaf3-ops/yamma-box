/* الإدخال: لوحة المفاتيح + لمس متعدد + يد التحكم → نفس شكل الإدخال لكل مقاتل
   ✕ و ○ رفسة | □ بوكس | △ سوبر | □ بعدها ✕ الكومبو | النط: الأنالوج (أو السهم) لفوق
   لوحة المفاتيح: J أو Z = ✕ ، K أو X = ○ ، L أو A = □ ، I أو S = △ */
(function () {
  const BTN = ['left', 'right', 'up', 'down', 'cross', 'circle', 'square', 'triangle'];
  /* خرائط المفاتيح */
  const KEYMAP = {
    solo: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyZ: 'cross', KeyX: 'circle', KeyA: 'square', KeyS: 'triangle', KeyJ: 'cross', KeyK: 'circle', KeyL: 'square', KeyI: 'triangle' },
    p1:   { KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', KeyF: 'cross', KeyG: 'circle', KeyH: 'square', KeyT: 'triangle' },
    p2:   { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyJ: 'cross', KeyK: 'circle', KeyL: 'square', KeyI: 'triangle' }
  };
  const held = [{}, {}], edge = [{}, {}], prev = [{}, {}];
  const keysDown = new Set(); const touch = {};
  let twoPlayers = false; const pressedMenu = {};
  const edgeListeners = [];

  function keyBtn(code, slot) {
    const m = twoPlayers ? (slot === 0 ? KEYMAP.p1 : KEYMAP.p2) : (slot === 0 ? KEYMAP.solo : null);
    return m && m[code];
  }
  addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.repeat) { if (/^(Arrow|Key|Space|Semicolon)/.test(e.code)) e.preventDefault(); return; }
    keysDown.add(e.code);
    for (let s = 0; s < 2; s++) { const b = keyBtn(e.code, s); if (b) edge[s][b] = true; }
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', e => { keysDown.delete(e.code); });
  addEventListener('blur', () => { keysDown.clear(); });

  /* الأنالوج: يحوّل ميلان العصا (من -1 إلى 1) لثمان اتجاهات. النط يحتاج ميلان واضح لفوق عشان ما ينط بالغلط وانت تمشي،
     وفيه هامش بين التشغيل والإطفاء عشان ما يتذبذب. */
  function dirsOf(x, y, was, on = 0.3, off = 0.22) {
    const m = Math.hypot(x, y), any = was.left || was.right || was.up || was.down;
    if (m < (any ? off : on)) return { left: false, right: false, up: false, down: false, lean: 0 };
    const ux = x / m, uy = y / m, up = m > (was.up ? 0.35 : 0.45) && uy < -(was.up ? 0.5 : 0.62);
    return {
      left: ux < -(was.left ? 0.3 : 0.38), right: ux > (was.right ? 0.3 : 0.38),
      up, down: uy > (was.down ? 0.4 : 0.5),
      lean: up && Math.abs(ux) > 0.22 ? Math.sign(ux) : 0   // مرفوعة وميّالة شوي: النطة تروح صوب الميلان
    };
  }

  /* لمس
     على الآيباد والتلفون ممكن يضيع حدث "رفع الإصبع" (حركة من حركات الجهاز، أو الأزرار تختفي والإصبع عليها) فيعلق الزر.
     عشان جذي المرجع هو قائمة الأصابع اللي على الشاشة فعلاً (e.touches): أي زر أو أنالوج ماله إصبع موجود ينفك مع أول لمسة بعدها،
     وإذا ما بقى ولا إصبع على الشاشة ننفك كل شي. */
  const DIRS = ['left', 'right', 'up', 'down'];
  const owner = new Map();   // لكل إصبع: الزر اللي ضاغطه
  const sync = b => { const on = [...owner.values()].includes(b); touch[b.dataset.k] = on; b.classList.toggle('on', on); };
  const lift = id => { const b = owner.get(id); if (!b) return; owner.delete(id); sync(b); };
  const stick = { id: null, el: null, knob: null, x: 0, y: 0, r: 1, d: {} };
  function stickSet(d) {
    for (const k of DIRS) { if (d[k] && !stick.d[k]) edge[0][k] = true; touch[k] = !!d[k]; }
    stick.d = d;
  }
  function stickEnd() {
    if (stick.id === null) return;
    stick.id = null; stickSet({}); stick.el.classList.remove('on'); stick.el.style.translate = ''; stick.knob.style.translate = '';
  }
  function stickMove(x, y) {
    // المركز ثابت مكان ما نزل الإصبع: إذا رجّعت إصبعك لنفس المكان يوقف، وما يمشي لورا إلا إذا عدّيت المركز
    const dx = x - stick.x, dy = y - stick.y, d = Math.hypot(dx, dy), k = d > stick.r ? stick.r / d : 1;
    stick.knob.style.translate = `${dx * k * 0.62}px ${dy * k * 0.62}px`;
    stickSet(dirsOf(dx / stick.r, dy / stick.r, stick.d));
  }
  function stickStart(id, x, y) {
    stickEnd();
    stick.el.style.translate = '';
    const r = stick.el.getBoundingClientRect(), hx = r.left + r.width / 2, hy = r.top + r.height / 2; stick.r = r.width / 2 || 1;
    // المركز = مكان اللمسة نفسها، فما تتحرك قبل ما تحرّك إصبعك (ولو كانت على طرف الأنالوج)
    stick.x = Math.max(x, stick.r * 0.28 + 6); stick.y = y; stick.id = id; stick.el.classList.add('on');
    stick.el.style.translate = `${stick.x - hx}px ${stick.y - hy}px`;
    stickMove(x, y);
  }
  const releaseTouch = () => { [...owner.keys()].forEach(lift); stickEnd(); };
  function press(id, b) {
    lift(id);
    // ضغطة جديدة على نفس الزر تفك أي ضغطة قديمة عالقة
    for (const [i, x] of [...owner]) if (x === b) lift(i);
    owner.set(id, b); edge[0][b.dataset.k] = true; sync(b);
  }
  function bindTouch(root) {
    stick.el = root.querySelector('[data-k="stick"]'); stick.knob = stick.el.querySelector('i');
    const buttonAt = t => { const b = t && t.closest && t.closest('button[data-k]'); return b && root.contains(b) ? b : null; };
    // منطقة الأنالوج: الأنالوج نفسه، أو أي مكان فاضي بيسار الشاشة تحت أشرطة الصحة
    const stickZone = (t, x, y) => !root.hidden && (buttonAt(t) === stick.el || (!(t.closest && t.closest('button, input, a')) && x < innerWidth * 0.46 && y > innerHeight * 0.26));
    function down(id, target, x, y) {
      if (stickZone(target, x, y)) { stickStart(id, x, y); return true; }
      const b = buttonAt(target); if (b) { press(id, b); return true; }
      return false;
    }
    const up = id => { lift(id); if (stick.id === id) stickEnd(); };
    const reconcile = e => {
      const live = new Set([...e.touches].map(t => 't' + t.identifier));
      for (const id of [...owner.keys()]) if (id !== 'mouse' && !live.has(id)) lift(id);
      if (stick.id !== null && stick.id !== 'mouse' && !live.has(stick.id)) stickEnd();
    };
    const on = (type, fn) => document.addEventListener(type, fn, { capture: true, passive: false });
    on('touchstart', e => { reconcile(e); for (const t of e.changedTouches) { const id = 't' + t.identifier; up(id); if (down(id, t.target, t.clientX, t.clientY)) e.preventDefault(); } });
    on('touchmove', e => { reconcile(e); for (const t of e.changedTouches) if (stick.id === 't' + t.identifier) { e.preventDefault(); stickMove(t.clientX, t.clientY); } });
    const end = e => { for (const t of e.changedTouches) up('t' + t.identifier); reconcile(e); };
    on('touchend', end); on('touchcancel', end);
    // حماية ثانية ضد التعليق: إذا ارتفعت كل الأصابع (أحداث المؤشر) نفك كل شي حتى لو ضاع حدث اللمس
    const ptrs = new Set();
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') ptrs.add(e.pointerId); }, true);
    const gone = e => { if (e.pointerType !== 'touch') return; ptrs.delete(e.pointerId); if (!ptrs.size) setTimeout(() => { if (!ptrs.size) releaseTouch(); }, 30); };
    addEventListener('pointerup', gone, true); addEventListener('pointercancel', gone, true);
    // الماوس (الكمبيوتر)
    document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !root.hidden && down('mouse', e.target, e.clientX, e.clientY)) e.preventDefault(); }, true);
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (owner.has('mouse') || stick.id === 'mouse')) { if (!e.buttons) up('mouse'); else if (stick.id === 'mouse') stickMove(e.clientX, e.clientY); } });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') up('mouse'); });
    root.addEventListener('contextmenu', e => e.preventDefault());
    const drop = () => { releaseTouch(); keysDown.clear(); ptrs.clear(); };
    ['blur', 'pagehide', 'orientationchange'].forEach(t => addEventListener(t, drop));
    document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
  }

  /* يد التحكم */
  const padDirs = {};
  function padState(i) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads[i]; if (!p || !p.connected) return null;
    const b = n => !!(p.buttons[n] && p.buttons[n].pressed), d = padDirs[i] = dirsOf(p.axes[0] || 0, p.axes[1] || 0, padDirs[i] || {}, 0.42, 0.34);   // يد قديمة عصاها مرتخية ما تمشّي اللاعب لوحده
    return { lean: b(14) || b(15) ? 0 : d.lean, left: d.left || b(14), right: d.right || b(15), up: d.up || b(12), down: d.down || b(13), cross: b(0), circle: b(1), square: b(2), triangle: b(3), start: b(9), analog: (d.left && !b(14)) || (d.right && !b(15)), ax: p.axes[0] || 0, ay: p.axes[1] || 0 };
  }
  function connectedPads() { const pads = navigator.getGamepads ? navigator.getGamepads() : []; const r = []; for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) r.push(i); return r; }

  function sample(slot) {
    const h = {};
    for (const b of BTN) h[b] = false;
    for (const code of keysDown) { const b = keyBtn(code, slot); if (b) h[b] = true; }
    if (slot === 0) { for (const b of BTN) if (touch[b]) h[b] = true; if (stick.id !== null) { h.analog = true; h.lean = stick.d.lean || 0; } }
    const pads = connectedPads();
    let pi = -1; if (twoPlayers) pi = pads[slot] !== undefined ? pads[slot] : -1; else if (slot === 0) pi = pads.length ? pads[0] : -1;
    if (pi >= 0) { const s = padState(pi); if (s) { for (const b of BTN) if (s[b]) h[b] = true; if (s.analog) h.analog = true; if (s.lean) h.lean = s.lean; } }
    return h;
  }

  /* يستدعيه المحرك مرة كل خطوة ثابتة */
  function poll(slot) {
    const h = sample(slot), o = { left: +h.left, right: +h.right, up: +h.up, down: +h.down, cross: +h.cross, circle: +h.circle, square: +h.square, triangle: +h.triangle };
    const p = prev[slot], e = edge[slot];
    o.pcross = +(e.cross || (h.cross && !p.cross)); o.pcircle = +(e.circle || (h.circle && !p.circle)); o.psquare = +(e.square || (h.square && !p.square));
    o.ptriangle = +(e.triangle || (h.triangle && !p.triangle)); o.pup = +(e.up || (h.up && !p.up)); o.pcombo = 0;
    o.pleft = +(e.left || (h.left && !p.left)); o.pright = +(e.right || (h.right && !p.right));
    o.analog = +!!h.analog; o.lean = h.lean || 0;
    prev[slot] = h; edge[slot] = {};
    return o;
  }

  /* تنقّل القوائم بيد التحكم (حواف الضغط) */
  const padPrev = {}, padRep = {};
  const REP_FIRST = 320, REP_NEXT = 110;
  function menuPad() {
    const out = []; const pads = connectedPads(), now = performance.now();
    for (const i of pads) {
      const s = padState(i); if (!s) continue; const pv = padPrev[i] || {}, p = pads.indexOf(i);   // p: ترتيب اليد (0 الأولى، 1 الثانية)
      // العصا المائلة بالنص ما تسوي حركتين مع بعض: ناخذ الاتجاه الأقوى
      if ((s.left || s.right) && (s.up || s.down)) { if (Math.abs(s.ax) >= Math.abs(s.ay)) s.up = s.down = false; else s.left = s.right = false; }
      const m = { cross: 'ok', circle: 'back', start: 'ok' };
      for (const k in m) if (s[k] && !pv[k]) out.push({ a: m[k], p });
      const dir = ['left', 'right', 'up', 'down'].find(k => s[k]) || null, r = padRep[i];
      if (!dir) padRep[i] = null;
      else if (!r || r.dir !== dir) { if (!pv[dir]) out.push({ a: dir, p }); padRep[i] = { dir, at: now + REP_FIRST }; }
      else if (now >= r.at) { out.push({ a: dir, p }); r.at = now + REP_NEXT; }
      padPrev[i] = s;
    }
    return out;
  }
  function anyPadButton() { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected && pads[i].buttons.some(b => b.pressed)) return true; return false; }
  function anyPadStart() { for (const i of connectedPads()) { const s = padState(i); if (s && s.start) return true; } return false; }

  window.MajlisInput = {
    poll, menuPad, bindTouch, releaseTouch, anyPadStart, anyPadButton, connectedPads,
    setTwoPlayers(v) { twoPlayers = !!v; edge[0] = {}; edge[1] = {}; },
    get twoPlayers() { return twoPlayers; },
    clear() { edge[0] = {}; edge[1] = {}; prev[0] = {}; prev[1] = {}; },
    KEYMAP
  };
})();
