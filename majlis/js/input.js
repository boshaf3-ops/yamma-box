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
  addEventListener('blur', () => { keysDown.clear(); for (const k in touch) touch[k] = false; });

  /* لمس */
  const DIRS = ['left', 'right', 'up', 'down'];
  function bindDpad(root) {   // الأسهم بالسحب: الإصبع ينتقل من سهم لسهم بدون ما ينرفع
    const keys = DIRS.map(k => root.querySelector(`button[data-k="${k}"]`)).filter(Boolean);
    const now = new Map();   // لكل إصبع: السهم اللي عليه الحين
    const far = (b, e) => { const r = b.getBoundingClientRect(); return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); };
    const press = (id, b) => { now.set(id, b); touch[b.dataset.k] = true; edge[0][b.dataset.k] = true; b.classList.add('on'); };
    const lift = id => { const b = now.get(id); if (!b) return; now.delete(id); if (![...now.values()].includes(b)) { touch[b.dataset.k] = false; b.classList.remove('on'); } };
    keys.forEach(origin => {
      origin.addEventListener('pointerdown', e => { e.preventDefault(); try { origin.setPointerCapture(e.pointerId); } catch (_) {} lift(e.pointerId); press(e.pointerId, origin); });
      origin.addEventListener('pointermove', e => {
        const cur = now.get(e.pointerId); if (!cur) return;
        let best = cur, d = far(cur, e) * 0.85;   // هامش بسيط عشان ما يتذبذب بين سهمين
        keys.forEach(b => { const x = far(b, e); if (b !== cur && x < d) { d = x; best = b; } });
        if (best !== cur) { lift(e.pointerId); press(e.pointerId, best); }
      });
      const off = e => { e.preventDefault(); lift(e.pointerId); };
      origin.addEventListener('pointerup', off); origin.addEventListener('pointercancel', off); origin.addEventListener('lostpointercapture', off);
      origin.addEventListener('contextmenu', e => e.preventDefault());
    });
    addEventListener('blur', () => { [...now.keys()].forEach(lift); });
  }
  function bindTouch(root) {
    bindDpad(root);
    root.querySelectorAll('button[data-k]').forEach(b => {
      const k = b.dataset.k; if (DIRS.includes(k)) return;
      const on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} touch[k] = true; edge[0][k] = true; b.classList.add('on'); };
      const off = e => { e.preventDefault(); touch[k] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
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
    poll, menuPad, bindTouch, anyPadStart, anyPadButton, connectedPads,
    setTwoPlayers(v) { twoPlayers = !!v; edge[0] = {}; edge[1] = {}; },
    get twoPlayers() { return twoPlayers; },
    clear() { edge[0] = {}; edge[1] = {}; prev[0] = {}; prev[1] = {}; },
    KEYMAP
  };
})();
