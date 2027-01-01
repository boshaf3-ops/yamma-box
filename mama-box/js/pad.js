'use strict';
/* ===== يد التحكم والجوال: الحركة والأزرار داخل اللعب، والتنقل بالقوائم =====
   ✕ قفز · ○ تدحرج · □ ضرب · △ الضربة الخارقة · وقفة · (يد عادية: R1/L1 قوة) */
(function () {
  const ACT = { 0: 'jump', 1: 'roll', 2: 'attack', 3: 'ult', 4: 'special', 5: 'special' };
  const list = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((p) => p && p.connected && p.buttons.length > 5);
  /* مين يتحكم بمين: الأيادي الموصولة بالترتيب، وجوال «لاعب ٢» يبقى للاعب الثاني */
  function seats() {
    const s = [null, null];
    for (const p of list().sort((a, b) => a.index - b.index)) {
      let i = p.index >= 10 ? p.index - 10 : s.indexOf(null);
      if (p.index >= 10 && s[i] !== null) i = s.indexOf(null);
      if (i === 0 || i === 1) s[i] = p;
    }
    return s;
  }
  const before = new Map();
  function read(p) {
    const b = (n) => !!(p.buttons[n] && p.buttons[n].pressed), ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const x = b(14) ? -1 : b(15) ? 1 : Math.abs(ax) > 0.3 ? Math.sign(ax) : 0, y = b(12) ? -1 : b(13) ? 1 : Math.abs(ay) > 0.4 ? Math.sign(ay) : 0;
    const old = before.get(p.index) || { down: new Set(), x: 0, y: 0 }, down = new Set(), edge = new Set();
    for (let n = 0; n < p.buttons.length; n++) if (b(n)) { down.add(n); if (!old.down.has(n)) edge.add(n); }
    const dir = x !== old.x && x ? (x < 0 ? 'l' : 'r') : y !== old.y && y ? (y < 0 ? 'u' : 'd') : null;
    before.set(p.index, { down, x, y });
    return { x, y, edge, dir };
  }

  /* ——— التنقل بالقوائم ——— */
  let cur = null, sig = '', since = 0, using = false;
  const css = document.createElement('style');
  css.textContent = '.padfocus{outline:4px solid #fff!important;outline-offset:3px;filter:brightness(1.18) drop-shadow(0 0 10px #ffe87e)}.pad.byhand{display:none!important}';
  document.head.appendChild(css);
  function view() {
    for (const id of ['help', 'question', 'pause', 'clear', 'over', 'title', 'select', 'map', 'ending']) { const e = $(id); if (e && !e.classList.contains('hidden')) return e; }
    return null;
  }
  const buttons = (v) => [...v.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null);
  function mark(b) { if (cur === b) return; if (cur) cur.classList.remove('padfocus'); cur = b; if (b) b.classList.add('padfocus'); }
  const first = (v, all) => (v.id === 'map' ? v.querySelector('.room.next') || all[all.length - 1] : v.id === 'select' ? $('startMap') : v.querySelector('button.primary')) || all[0];
  function move(all, dir) {
    const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [x, y] = c(cur); let best = null, bd = 1e9;
    for (const b of all) {
      if (b === cur) continue;
      const [bx, by] = c(b), ax = bx - x, ay = by - y;
      const main = dir === 'l' ? -ax : dir === 'r' ? ax : dir === 'u' ? -ay : ay, side = dir === 'l' || dir === 'r' ? Math.abs(ay) : Math.abs(ax);
      /* يمين ويسار بنفس الصف بس، وفوق وتحت لأقرب صف */
      const flat = dir === 'l' || dir === 'r', score = flat ? main : main * 3 + side;
      if (main > (flat ? 4 : cur.offsetHeight * 0.5) && (!flat || side < cur.offsetHeight * 0.8) && score < bd) { bd = score; best = b; }
    }
    if (best) { mark(best); beep(520, 0.05); }
  }
  const BACK = { help: 'closeHelp', question: 'later', pause: 'resume', over: 'overMap', select: 'selectBack', map: 'mapBack' };
  function menus(ev, now) {
    const v = view(); if (!v) { mark(null); sig = ''; return; }
    if (v.id !== sig) { sig = v.id; since = now; mark(null); }
    const all = buttons(v); if (!all.length || !using) return mark(null);
    if (!cur || !all.includes(cur)) mark(first(v, all));
    if (now - since < 450) return; /* عشان ضغطة من اللعب ما تختار بالغلط */
    for (const e of ev) {
      if (view() !== v) return;
      if (e.dir) {
        if (v.id === 'select' && (e.dir === 'l' || e.dir === 'r')) { selectHero(selected === 'shafi' ? 'khaled' : 'shafi'); beep(520, 0.05); }
        else move(all, e.dir);
      }
      if (e.edge.has(0)) { if (cur) cur.click(); }
      else if (e.edge.has(1)) { if (BACK[v.id]) $(BACK[v.id]).click(); }
      else if (e.edge.has(9)) { if (v.id === 'pause') togglePause(); else if (cur) cur.click(); }
    }
  }

  let owned = '';
  window.padPoll = function () {
    const now = performance.now(), s = seats(), got = s.map((p) => (p ? read(p) : null));
    let woke = false; /* أول ضغطة بعد الماوس بس تبيّن المؤشر */
    if (!using && got.some((g) => g && (g.edge.size || g.dir))) { using = true; woke = true; }
    for (let i = 0; i < 2; i++) {
      const g = got[i], d = padData[i];
      d.x = g ? g.x : 0; d.y = g ? g.y : 0;
      if (g && phase === 'play') for (const n of g.edge) if (ACT[n]) d.pressed.add(ACT[n]);
    }
    /* اللي يلعب بيد أو جوال تختفي أزرار اللمس حقته */
    const pads = document.querySelectorAll('#touch .pad'), key = pads.length + ':' + !!s[0] + !!s[1];
    if (key !== owned || (pads[0] && !pads[0].dataset.s)) { owned = key; pads.forEach((e, i) => { e.dataset.s = '1'; e.classList.toggle('byhand', !!s[i]); }); }
    if (phase === 'play') {
      mark(null); sig = '';
      if (got.some((g) => g && g.edge.has(9))) togglePause();
      else if (players.length < 2 && got[1] && (got[1].edge.has(0) || got[1].edge.has(2))) { got[1].edge.clear(); padData[1].pressed.clear(); join(); }
    } else if (phase !== 'loading') menus(woke ? [] : got.filter(Boolean), now);
  };
  addEventListener('pointerdown', () => { using = false; mark(null); }, true);
  addEventListener('gamepadconnected', () => { using = true; });
  addEventListener('gamepaddisconnected', () => { if (phase === 'play') togglePause(); });

  /* ——— ربط الجوال ——— */
  if (window.YBPad) {
    window.YBPad.config({ max: 2, labels: { sq: 'ضرب', x: 'قفز', o: 'تدحرج', tri: 'الخارقة' } });
    const add = (where, before_, cls) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = '📱 ربط الجوال';
      b.onclick = () => { ac(); window.YBPad.open(); }; where.insertBefore(b, before_);
    };
    add($('title').querySelectorAll('.action-row')[1], $('siteBtn'), 'small');
    add($('pause').querySelector('.panel'), $('pauseSound'), 'small');
  }
})();
