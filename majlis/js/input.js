/* الإدخال: لوحة المفاتيح + لمس متعدد + يد التحكم → نفس شكل الإدخال لكل مقاتل
   ✕ نط | □ بوكس | ○ رفسة | △ سوبر | □ ○ □ ○ الكومبو العادي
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

  /* لمس
     على الآيباد والتلفون ممكن يضيع حدث "رفع الإصبع" (حركة من حركات الجهاز، أو الأزرار تختفي والإصبع عليها) فيعلق الزر.
     عشان جذي المرجع هو قائمة الأصابع اللي على الشاشة فعلاً (e.touches): أي زر ماله إصبع موجود ينفك مع أول لمسة بعدها. */
  const DIRS = ['left', 'right', 'up', 'down'];
  const CLASH = { left: ['right', 'down'], right: ['left', 'down'], up: ['down'], down: ['up'] };
  const owner = new Map();   // لكل إصبع: الزر اللي ضاغطه
  const sync = b => { const on = [...owner.values()].includes(b); touch[b.dataset.k] = on; b.classList.toggle('on', on); };
  const lift = id => { const b = owner.get(id); if (!b) return; owner.delete(id); sync(b); };
  const releaseTouch = () => { [...owner.keys()].forEach(lift); };
  function press(id, b) {
    const k = b.dataset.k, clash = CLASH[k] || [];
    lift(id);
    // ضغطة جديدة على نفس الزر أو على سهم يعاكسه تفك أي ضغطة قديمة عالقة
    for (const [i, x] of [...owner]) if (x === b || clash.includes(x.dataset.k)) lift(i);
    owner.set(id, b); edge[0][k] = true; sync(b);
  }
  function bindTouch(root) {
    const arrows = DIRS.map(k => root.querySelector(`button[data-k="${k}"]`)).filter(Boolean);
    const far = (b, x, y) => { const r = b.getBoundingClientRect(); return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)); };
    function move(id, x, y) {   // الأسهم بالسحب: الإصبع ينتقل من سهم لسهم بدون ما ينرفع
      const cur = owner.get(id); if (!cur || !arrows.includes(cur)) return;
      let best = cur, d = far(cur, x, y) * 0.85;   // هامش بسيط عشان ما يتذبذب بين سهمين
      arrows.forEach(b => { const v = far(b, x, y); if (b !== cur && v < d) { d = v; best = b; } });
      if (best !== cur) press(id, best);
    }
    const buttonAt = t => { const b = t && t.closest && t.closest('button[data-k]'); return b && root.contains(b) ? b : null; };
    const reconcile = e => { const live = new Set([...e.touches].map(t => 't' + t.identifier)); for (const id of [...owner.keys()]) if (id !== 'mouse' && !live.has(id)) lift(id); };
    const on = (type, fn) => document.addEventListener(type, fn, { capture: true, passive: false });
    on('touchstart', e => { reconcile(e); for (const t of e.changedTouches) { const id = 't' + t.identifier, b = buttonAt(t.target); lift(id); if (b) { e.preventDefault(); press(id, b); } } });
    on('touchmove', e => { reconcile(e); for (const t of e.changedTouches) move('t' + t.identifier, t.clientX, t.clientY); });
    const end = e => { for (const t of e.changedTouches) lift('t' + t.identifier); reconcile(e); };
    on('touchend', end); on('touchcancel', end);
    // الماوس (الكمبيوتر)
    root.addEventListener('pointerdown', e => { const b = buttonAt(e.target); if (b && e.pointerType === 'mouse') { e.preventDefault(); press('mouse', b); } });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && owner.has('mouse')) { if (e.buttons) move('mouse', e.clientX, e.clientY); else lift('mouse'); } });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') lift('mouse'); });
    root.addEventListener('contextmenu', e => e.preventDefault());
    ['blur', 'pagehide', 'orientationchange'].forEach(t => addEventListener(t, releaseTouch));
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseTouch(); });
  }

  /* يد التحكم */
  function padState(i) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads[i]; if (!p || !p.connected) return null;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = n => !!(p.buttons[n] && p.buttons[n].pressed);
    return { left: ax < -0.5 || b(14), right: ax > 0.5 || b(15), up: ay < -0.6 || b(12), down: ay > 0.6 || b(13), cross: b(0), circle: b(1), square: b(2), triangle: b(3), start: b(9) };
  }
  function connectedPads() { const pads = navigator.getGamepads ? navigator.getGamepads() : []; const r = []; for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) r.push(i); return r; }

  function sample(slot) {
    const h = {};
    for (const b of BTN) h[b] = false;
    for (const code of keysDown) { const b = keyBtn(code, slot); if (b) h[b] = true; }
    if (slot === 0) for (const b of BTN) if (touch[b]) h[b] = true;
    const pads = connectedPads();
    let pi = -1; if (twoPlayers) pi = pads[slot] !== undefined ? pads[slot] : -1; else if (slot === 0) pi = pads.length ? pads[0] : -1;
    if (pi >= 0) { const s = padState(pi); if (s) for (const b of BTN) if (s[b]) h[b] = true; }
    return h;
  }

  /* يستدعيه المحرك مرة كل خطوة ثابتة */
  function poll(slot) {
    const h = sample(slot), o = { left: +h.left, right: +h.right, up: +h.up, down: +h.down, cross: +h.cross, circle: +h.circle, square: +h.square, triangle: +h.triangle };
    const p = prev[slot], e = edge[slot];
    o.pcross = +(e.cross || (h.cross && !p.cross)); o.pcircle = +(e.circle || (h.circle && !p.circle)); o.psquare = +(e.square || (h.square && !p.square));
    o.ptriangle = +(e.triangle || (h.triangle && !p.triangle)); o.pup = +(e.up || (h.up && !p.up)); o.pcombo = 0;
    o.pleft = +(e.left || (h.left && !p.left)); o.pright = +(e.right || (h.right && !p.right));
    prev[slot] = h; edge[slot] = {};
    return o;
  }

  /* تنقّل القوائم بيد التحكم (حواف الضغط) */
  const padPrev = {};
  function menuPad() {
    const out = []; const pads = connectedPads();
    for (const i of pads) {
      const s = padState(i); if (!s) continue; const pv = padPrev[i] || {};
      const m = { left: 'left', right: 'right', up: 'up', down: 'down', cross: 'ok', circle: 'back', start: 'ok' };
      for (const k in m) if (s[k] && !pv[k]) out.push({ a: m[k], p: pads.indexOf(i) });   // p: ترتيب اليد (0 الأولى، 1 الثانية)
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
