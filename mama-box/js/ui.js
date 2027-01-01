'use strict';
/* ===== الشاشات والواجهة واللمس وحلقة اللعب ===== */
let lastTime = 0;

function showScreen(id) {
  for (const x of ['title', 'select', 'map', 'ending']) $(x).classList.toggle('hidden', x !== id);
  for (const x of ['pause', 'clear', 'over', 'question', 'help']) $(x).classList.add('hidden');
  $('hud').classList.toggle('hidden', id !== null);
  $('touch').classList.toggle('hidden', id !== null);
}
function modalOpen(id) {
  $(id).classList.remove('hidden'); $('touch').classList.add('hidden');
  held.clear(); pressed.clear();
  for (const t of touchData) { t.x = t.y = 0; t.pressed.clear(); }
  for (const t of padData) { t.x = t.y = 0; t.pressed.clear(); }
}
function unmodal(id) { $(id).classList.add('hidden'); $('touch').classList.remove('hidden'); }
function toTitle() { phase = 'menu'; showScreen('title'); $('notice').classList.add('hidden'); }
function toMap() {
  phase = 'menu'; showScreen('map'); $('notice').classList.add('hidden');
  const grid = $('mapGrid'); grid.innerHTML = '';
  const pos = [[34.5, 68], [57.7, 68], [61.5, 49.2], [85.6, 49.3], [59.0, 29.8], [86.6, 29.4], [31.8, 29.3], [31.2, 47.4], [51.8, 14.6]];
  LEVELS.forEach((l, i) => {
    const n = i + 1, b = document.createElement('button');
    b.className = 'room' + (n > progress.unlocked ? ' lock' : n === progress.unlocked ? ' next' : '');
    b.disabled = n > progress.unlocked; b.style.left = pos[i][0] + '%'; b.style.top = pos[i][1] + '%';
    b.setAttribute('aria-label', l.n + (n > progress.unlocked ? ' مغلقة' : '')); b.title = l.n + (l.bossName ? ' • ' + l.bossName : '');
    b.innerHTML = '<span class="num">' + n + '</span><small>' + (n > progress.unlocked ? '🔒' : progress.stars[n] ? '★'.repeat(progress.stars[n]) : '▶') + '</small>';
    b.onclick = () => startLevel(n); grid.append(b);
  });
  $('keyList').innerHTML = KEYICONS.map((k, i) => '<span class="key ' + (progress.keys.includes(i) ? '' : 'locked') + '" title="مفتاح ' + (i + 1) + '">' + k + '</span>').join('');
  $('mapHint').textContent = progress.finished ? 'تم فتح صندوق ماما!' : 'اختر المرحلة المفتوحة';
}
function selectHero(name) { selected = name; $('selectShafi').classList.toggle('selected', name === 'shafi'); $('selectKhaled').classList.toggle('selected', name === 'khaled'); }
function finishEnding() { phase = 'ending'; showScreen('ending'); $('notice').classList.add('hidden'); beep(760, 0.3); }
function togglePause() { if (phase === 'play') { phase = 'pause'; modalOpen('pause'); } else if (phase === 'pause') { phase = 'play'; unmodal('pause'); } }
function setMute() { muted = !muted; $('soundBtn').textContent = $('pauseSound').textContent = muted ? '🔇 الصوت صامت' : '🔊 الصوت'; if (!muted) beep(500); }
function fillClear(stars, awarded) {
  $('clearTitle').textContent = players.length === 2 ? 'أحسنتما!' : 'أحسنت!';
  $('clearStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('clearScore').textContent = score; $('clearCoins').textContent = coins; $('clearCombo').textContent = bestCombo;
  $('keyAward').textContent = awarded; $('clearNext').textContent = level === 9 ? 'افتح صندوق ماما' : 'التالي';
  modalOpen('clear');
}

/* ---------- الواجهة العلوية ---------- */
function buildHUD() {
  for (let i = 0; i < 2; i++) {
    const node = $('hud' + (i + 1)), p = players[i];
    if (!p) { node.classList.add('hidden'); continue; }
    node.classList.remove('hidden');
    node.innerHTML = '<img class="portrait" alt="" src="' + (UI_IMG[HEROES[p.who].portrait] ? UI_IMG[HEROES[p.who].portrait].src : '') + '"><div class="hud-info"><span class="hud-name">' + HEROES[p.who].name + '</span><span class="hearts" id="hearts' + i + '"></span><div class="life" id="life' + i + '"></div><div class="energy"><i id="energy' + i + '"></i></div><div class="ultbar" id="ultbar' + i + '" title="نبضة النجوم"><i id="ult' + i + '"></i></div></div><div class="ring hidden" id="ring' + i + '"><b></b></div>';
  }
  $('joinBtn').classList.toggle('hidden', players.length === 2); setupTouch();
}
function updateHUD() {
  players.forEach((p, i) => {
    const h = $('hearts' + i); if (!h) return;
    h.textContent = '❤️'.repeat(Math.max(0, Math.ceil(p.hp))) + '♡'.repeat(Math.max(0, TUNE.hearts - Math.ceil(p.hp)));
    $('life' + i).textContent = '👤 ' + p.lives + '   ⚡'; $('energy' + i).style.width = p.energy + '%';
    $('ult' + i).style.width = (100 * p.charge) / TUNE.ultCoins + '%'; $('ultbar' + i).classList.toggle('ready', p.charge >= TUNE.ultCoins);
    const r = $('ring' + i); r.classList.toggle('hidden', !p.form);
    if (p.form) { r.style.setProperty('--ring', Math.round((p.formTime / TUNE.formSeconds) * 360) + 'deg'); r.querySelector('b').textContent = Math.ceil(p.formTime); }
  });
  document.querySelectorAll('.act.ult').forEach((b) => { const p = players[+b.dataset.slot]; b.classList.toggle('ready', !!p && p.charge >= TUNE.ultCoins); });
  $('score').textContent = '🏆 ' + score; $('coins').textContent = '⭐ ' + coins;
  $('roomLabel').textContent = LEVELS[level - 1].n + ' • ' + wave + '/3';
  const c = Math.max(0, ...players.map((p) => p.combo)); $('combo').classList.toggle('hidden', c < 2); $('combo').textContent = c + ' ضربات';
  $('bossHud').classList.toggle('hidden', !boss || boss.hp <= 0);
  if (boss) {
    $('bossName').textContent = LEVELS[level - 1].bossName || ''; $('bossHp').style.width = (100 * boss.hp) / boss.maxHp + '%';
    $('bossCaption').textContent = boss.shield ? '🛡️' : boss.st === 'stun' ? '★ فرصة الهجوم!' : boss.st === 'windup' ? '⚠️ انتبه!' : '';
  }
}

/* ---------- اللمس ---------- */
function setupTouch() {
  const host = $('touch'); host.innerHTML = ''; const count = players.length;
  const ICON = { ult: '<svg viewBox="0 0 24 24"><path d="M12 3.5 21 19.5H3z"/></svg>', jump: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg>', attack: '<svg viewBox="0 0 24 24"><rect x="4.5" y="4.5" width="15" height="15" rx="1"/></svg>', roll: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>' };
  for (let i = 0; i < count; i++) {
    const pad = document.createElement('div'); pad.className = 'pad ' + (count === 1 ? 'one' : i === 0 ? 'p1' : 'p2');
    const btn = (m, name, label) => '<button class="act ' + m + '" data-m="' + (m === 'attack' ? 'attack' : m === 'ult' ? 'ult' : m) + '"' + (m === 'ult' ? ' data-slot="' + i + '"' : '') + ' aria-label="' + label + '">' + ICON[m] + '</button>';
    pad.innerHTML = '<div class="dpad" aria-label="الحركة"><i class="u">▲</i><i class="d">▼</i><i class="l">◀</i><i class="r">▶</i></div><div class="moves">' + btn('ult', '', 'الضربة الخارقة') + btn('attack', '', 'ضرب') + btn('roll', '', 'تدحرج') + btn('jump', '', 'قفز') + '</div>';
    host.append(pad);
    const dp = pad.querySelector('.dpad'), t = touchData[i]; let pointer = null;
    const arrows = { u: dp.querySelector('.u'), d: dp.querySelector('.d'), l: dp.querySelector('.l'), r: dp.querySelector('.r') };
    const show = () => { arrows.u.classList.toggle('on', t.y < 0); arrows.d.classList.toggle('on', t.y > 0); arrows.l.classList.toggle('on', t.x < 0); arrows.r.classList.toggle('on', t.x > 0); };
    const move = (e) => {
      if (pointer !== e.pointerId) return;
      const r = dp.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2), th = 0.3;
      t.x = Math.abs(dx) > th ? Math.sign(dx) : 0; t.y = Math.abs(dy) > th ? Math.sign(dy) : 0; show();
    };
    dp.addEventListener('pointerdown', (e) => { e.preventDefault(); pointer = e.pointerId; try { dp.setPointerCapture(pointer); } catch (_) {} move(e); });
    dp.addEventListener('pointermove', move);
    const up = (e) => { if (pointer !== e.pointerId) return; pointer = null; t.x = t.y = 0; show(); };
    dp.addEventListener('pointerup', up); dp.addEventListener('pointercancel', up);
    pad.querySelectorAll('.act').forEach((b) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (phase === 'play') t.pressed.add(b.dataset.m); }); b.addEventListener('contextmenu', (e) => e.preventDefault()); });
  }
}

/* ---------- الأزرار ---------- */
$('siteBtn').onclick = () => { location.href = location.protocol === 'https:' ? '../' : 'https://boshaf3-ops.github.io/yamma-box/'; };
$('solo').onclick = () => { mode = 1; showScreen('select'); selectHero(selected); };
$('duo').onclick = () => { mode = 2; selected = 'shafi'; toMap(); };
$('selectBack').onclick = toTitle; $('mapBack').onclick = toTitle;
$('selectShafi').onclick = () => selectHero('shafi'); $('selectKhaled').onclick = () => selectHero('khaled');
$('startMap').onclick = toMap; $('joinBtn').onclick = join; $('pauseBtn').onclick = togglePause; $('resume').onclick = togglePause;
$('restart').onclick = () => startLevel(level); $('pauseMap').onclick = toMap; $('retry').onclick = () => startLevel(level); $('overMap').onclick = toMap; $('clearMap').onclick = toMap;
$('clearNext').onclick = () => (level === 9 ? finishEnding() : startLevel(level + 1)); $('endBtn').onclick = toTitle;
$('guideBtn').onclick = () => modalOpen('help'); $('closeHelp').onclick = () => $('help').classList.add('hidden');
$('soundBtn').onclick = $('pauseSound').onclick = setMute;
$('now').onclick = () => {
  if (!boss) return; boss.shield = false; boss.asked = true; boss.st = 'stun'; boss.stT = 5.5; boss.cd = 3; shieldQ = false; phase = 'play'; unmodal('question');
  burst(boss.x, boss.y - 50, '#ffe87e', 45); notify('انكسر الدرع!', 1.8); beep(880, 0.2);
};
$('later').onclick = () => { if (!boss) return; phase = 'play'; shieldQ = false; qRetry = sim + 2; unmodal('question'); notify('بعدين؟ فكّر مرة ثانية!', 1.6); };
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Escape'].includes(e.code)) e.preventDefault();
  if (e.code === 'Escape') { if (!e.repeat) togglePause(); return; }
  if (!held.has(e.code)) pressed.add(e.code); held.add(e.code);
});
window.addEventListener('keyup', (e) => held.delete(e.code));
window.addEventListener('blur', () => { held.clear(); pressed.clear(); if (phase === 'play') { phase = 'pause'; modalOpen('pause'); } });

/* ---------- شاشة التحضير بين المراحل ---------- */
let prepEl = null;
function showPrep(on) {
  if (!prepEl) { prepEl = document.createElement('div'); prepEl.id = 'prep'; prepEl.innerHTML = '<h1>جاري التحضير…</h1><div class="bar"><i></i></div>'; prepEl.style.cssText = 'position:absolute;inset:0;z-index:19;display:none;flex-direction:column;align-items:center;justify-content:center;gap:2cqh;background:#0e1d36;color:#ffe9a8;font-weight:900'; prepEl.querySelector('.bar').style.cssText = 'width:40%;height:1.4cqh;border:2px solid #ffd478;border-radius:999px;overflow:hidden'; prepEl.querySelector('i').style.cssText = 'display:block;height:100%;width:0;background:#ffd478'; canvas.parentNode.appendChild(prepEl); }
  prepEl.style.display = on ? 'flex' : 'none'; if (on) { showScreen(null); $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); }
}
const prepProgress = (u) => { if (prepEl) prepEl.querySelector('i').style.width = Math.round(u * 100) + '%'; };

/* ---------- الحلقة ---------- */
function tick(t) {
  const raw = Math.min(0.1, Math.max(0, (t - lastTime) / 1000 || 0)); lastTime = t; // سرعة اللعب تبقى حقيقية حتى لو نزلت الإطارات
  window.padPoll?.();
  if (phase === 'play') {
    const n = Math.max(1, Math.ceil(raw / 0.0175)), dt = raw / n;
    for (let i = 0; i < n; i++) { if (freeze > 0) freeze -= dt; else update(dt); if (i === 0) { pressed.clear(); for (const q of [...touchData, ...padData]) q.pressed.clear(); } if (phase !== 'play') break; }
  }
  render(); pressed.clear(); for (const q of [...touchData, ...padData]) q.pressed.clear();
  requestAnimationFrame(tick);
}

/* ---------- الإقلاع ---------- */
loadAll((u) => { $('loadBar').style.width = Math.round(u * 100) + '%'; }).then(() => {
  $('map').style.backgroundImage = 'url(img/ui/house.webp)';
  $('titleArt').src = 'img/ui/cover.webp'; $('endArt').src = 'img/ui/end.webp';
  $('selShafiImg').src = 'img/ui/shafi.webp'; $('selKhaledImg').src = 'img/ui/khaled.webp';
  $('loading').remove(); toTitle(); requestAnimationFrame(tick);
});
