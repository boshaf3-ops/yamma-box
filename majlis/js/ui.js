/* الواجهة: القوائم، اختيار المقاتلين والساحات، شاشة VS، القتال، النتيجة */
(function () {
  const D = window.MAJLIS_DATA, E = window.MajlisEngine, CFG = window.MAJLIS_CONFIG, R = window.MajlisRender, A = window.MajlisAudio, I = window.MajlisInput, SET = window.MajlisSettings;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  // الأشرار ما يطلعون بشاشة الاختيار، يطلعون في القصة بس
  const UNLOCK = window.MajlisUnlock;
  const IDS = [...Object.keys(D.chars).filter(id => !UNLOCK.VILLAINS.includes(id)), ...UNLOCK.VILLAINS];
  const STORY = window.MajlisStory, BONUS = window.MajlisBonus, CARS = window.MAJLIS_CARS;
  const COL = R.COL;
  // خانات الاختيار: الأشرار يضيفون عمود جديد بعد ما ينغلبون بالقصة
  const BASE_ROWS = [['solar', 'flash', 'gamer', 'ember', 'gale'], ['pixl', 'alba', '?', 'ai', 'rose'], ['feast', 'ammar', 'boku', 'osama', 'bushafi']];
  const TILES = [], ROWS = [];
  function layout() {
    const extra = S.mode !== 'storypick' && UNLOCK.villainsOpen() ? UNLOCK.VILLAINS : [];
    const rows = BASE_ROWS.map((r, i) => extra[i] ? r.concat(extra[i]) : r);
    TILES.splice(0, TILES.length, ...rows.flat()); ROWS.splice(0, ROWS.length, ...rows.map(r => r.length));
  }
  const isOpen = id => id === '?' || S.mode === 'storypick' || UNLOCK.has(id);
  const openIds = () => TILES.filter(id => id !== '?' && isOpen(id));
  const sealedMsg = () => { A.play('noenergy'); toast('مقفول 🔒 حرّره في القصة عشان تقدر تختاره'); };
  const tileOf = fi => TILES.indexOf(IDS[fi]);
  const TITLE = window.MajlisTitle;
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const SCREENS = ['s-title', 's-select', 's-stage', 's-vs', 's-result', 's-pause', 's-help', 's-settings', 's-story', 's-tower', 's-lose'];

  /* ---------- الأسماء (ثابتة من config) ---------- */
  const nm = (id, k) => CFG.names[id][k || 'ar'];

  /* ---------- الحالة ---------- */
  const S = { screen: 'title', step: 'press', titleT0: 0, lockUntil: 0, mode: null, sel: { phase: 'p1', p1: 0, p2: 1, cur: 0, cur2: 1, lock: [false, false] }, stage: 0, stageFocus: 0, match: null, vfx: [], paused: false, backdropStage: 'majlis',
    arcade: null, diff: localStorage.getItem('majlis.diff') || CFG.difficulty || 'normal', helpFrom: 'menu', usedTouch: false, matchEndTimer: 0, resultShown: false, shownHits: [0, 0], lastDmg: 0, move: ['', ''] };
  let focusIdx = 0, focusList = [];

  /* ---------- أدوات الشاشات ---------- */
  function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms || 1800); }
  function show(id) {
    SCREENS.forEach(s => { const el = document.getElementById(s); if (el) el.hidden = s !== id; });
    S.screen = id.replace('s-', ''); R.clearPreviews(); refreshFocus(); updateTouch();
  }
  function hideAll() { SCREENS.forEach(s => document.getElementById(s).hidden = true); S.screen = 'fight'; focusList = []; }
  function screenEl() { return document.getElementById('s-' + S.screen); }
  function itemsOf(scr) {
    switch (scr) {
      case 'title': return S.step === 'menu' ? $$('#tMenu button') : S.step === 'mode' ? $$('#tMode button') : S.step === 'story' ? $$('#tStory button') : S.step === 'league' ? $$('#tLeague button') : S.step === 'smash' ? $$('#tSmash button') : [];
      case 'select': return duo() ? [] : [...$$('#charGrid .card'), $('#selGo')];
      case 'stage': return $$('#stageGrid .sc');
      case 'result': return $$('#resMenu button');
      case 'tower': return $$('#s-tower button');
      case 'lose': return S.lose && S.lose.phase === 'count' ? $$('#s-lose button') : [];
      case 'pause': return $$('#pauseMenu button');
      case 'help': return $$('#s-help [data-back]');
      case 'settings': return [...$$('#s-settings .setbody button'), $('#s-settings [data-back]')];
      default: return [];
    }
  }
  function refreshFocus(keep) {
    focusList = itemsOf(S.screen).filter(e => e && !e.hidden);
    if (S.screen === 'select') focusIdx = S.sel.cur;
    else if (S.screen === 'stage') focusIdx = S.stageFocus;
    else if (!keep) focusIdx = 0;
    focusIdx = Math.max(0, Math.min(focusIdx, focusList.length - 1)); applyFocus();
  }
  function applyFocus() {
    if (duo()) { updateDuo(); return; }
    $$('.focus').forEach(e => e.classList.remove('focus'));
    const el = focusList[focusIdx]; if (el) el.classList.add('focus');
    if (S.screen === 'select' && focusIdx < TILES.length) { S.sel.cur = focusIdx; updateSelect(); }
    if (S.screen === 'stage' && el) { S.stageFocus = focusIdx; const st = D.stages[focusIdx]; S.backdropStage = st ? st.id : S.backdropStage; }
  }
  function moveFocus(dir) {
    if (!focusList.length) return; const cur = focusList[focusIdx]; if (!cur) return;
    if (S.screen === 'select' && dir !== 'down' && dir !== 'up' && focusIdx < TILES.length) { focusIdx = (focusIdx + (dir === 'right' ? 1 : -1) + TILES.length) % TILES.length; applyFocus(); A.play('move'); return; }
    const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = -1, bd = 1e9;
    focusList.forEach((e, i) => {
      if (i === focusIdx) return; const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, dx = x - cx, dy = y - cy;
      const ok = dir === 'left' ? dx < -2 : dir === 'right' ? dx > 2 : dir === 'up' ? dy < -2 : dy > 2; if (!ok) return;
      const main = dir === 'left' || dir === 'right' ? Math.abs(dx) : Math.abs(dy), side = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      const d = main + side * 2.2; if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) { focusIdx = best; applyFocus(); A.play('move'); }
  }
  function activate() {
    const el = focusList[focusIdx]; if (!el) return;
    el.click();
  }
  function goBack() {
    if (S.screen === 'lose') return;   // الاختيار بالزرين بس
    A.play('back');
    switch (S.screen) {
      case 'title': if (S.step === 'story' || S.step === 'league' || S.step === 'smash') titleStep('mode'); else if (S.step === 'mode') titleStep('menu'); else if (S.step === 'menu') titleStep('press'); break;
      case 'select': if (duo() && (S.sel.lock[0] || S.sel.lock[1])) { S.sel.lock = [false, false]; clearTimeout(S.duoT); updateDuo(); } else if (S.sel.phase === 'p2') { S.sel.phase = 'p1'; S.sel.cur = tileOf(S.sel.p1); setupSelect(); } else if (S.mode === 'vscpu' || S.mode === 'vs2p') { toMenu(); titleStep('mode'); } else if (isSmash()) { toMenu(); titleStep('smash'); } else toMenu(); break;
      case 'stage': S.sel.phase = S.mode === 'vs2p' ? 'p1' : 'p2'; S.sel.lock = [false, false]; show('s-select'); setupSelect(); break;
      case 'help': if (S.helpFrom === 'pause') { show('s-pause'); } else toMenu(); break;
      case 'settings': if (S.helpFrom === 'pause') show('s-pause'); else toMenu(); break;
      case 'pause': resume(); break;
      case 'result': toMenu(); break;
      case 'tower': toMenu(); break;
    }
  }

  /* ---------- المقدمة (البوستر) والقائمة ---------- */
  function titleStep(step) {
    S.step = step; $('#pressAny').hidden = step !== 'press'; $('#tMenu').hidden = step !== 'menu'; $('#tMode').hidden = step !== 'mode'; $('#tStory').hidden = step !== 'story'; $('#tLeague').hidden = step !== 'league'; $('#tSmash').hidden = step !== 'smash';
    if (step === 'smash') { const b = smashBest(); $('#smBest').textContent = b ? `أبعد وصول: ${b} من ${CARS.order.length}` : 'من أصغر سيارة لأكبرها'; }
    if (step === 'mode') { const b = $('#leagueBtn'), open = leagueOpen(); b.classList.toggle('sealed', !open); b.querySelector('small').textContent = open ? 'قاتل الكل لين خو السره' : '🔒 خلّص القصة عشان ينفتح'; }
    if (S.screen === 'title') refreshFocus();
  }
  const INTRO = window.MajlisIntro;
  function pressAny() {
    if (S.step === 'intro') { if (performance.now() - S.introT0 > 450) endIntro(); return; }
    if (S.step !== 'press') return;
    A.unlock(); S.lockUntil = performance.now() + 250;
    if (!S.introDone) { S.introT0 = performance.now(); INTRO.start(); A.music('title'); titleStep('intro'); return; }   // أول مرة: المقدمة والأغنية
    A.play('select'); S.titleT0 = Math.min(S.titleT0, performance.now() - 2000); titleStep('menu'); tryCar();
  }
  // بعد الانفجار (أو إذا ضغط يتخطى): الواجهة تنزل وبعدها الأزرار
  function endIntro() {
    if (S.introDone) return;
    S.introDone = true; S.titleT0 = performance.now(); S.lockUntil = performance.now() + 900;
    setTimeout(() => { if (S.screen === 'title' && S.step === 'intro') { titleStep('menu'); tryCar(); } }, 800);
  }
  function toMenu() {
    setTimeout(checkUpdate, 300);
    STORY.stop(); endMatch(); A.music('title'); S.introDone = true; S.titleT0 = performance.now() - 2000; show('s-title'); titleStep('menu'); I.setTwoPlayers(false);
  }
  function openSelect(mode) {
    S.mode = mode; layout();
    const ok = fi => TILES.includes(IDS[fi]) && isOpen(IDS[fi]), list = openIds();
    const a = ok(S.sel.p1 || 0) ? S.sel.p1 || 0 : IDS.indexOf(list[0]);
    const b = IDS.indexOf(list[(list.indexOf(IDS[a]) + 1) % list.length]);
    clearTimeout(S.duoT); S.sel = { phase: 'p1', p1: a, p2: b, cur: tileOf(a), cur2: tileOf(b), lock: [false, false] }; show('s-select'); setupSelect(); A.music('select'); A.play('choose');
  }
  $('#s-title').addEventListener('click', e => {
    if (S.step === 'press' || S.step === 'intro') { pressAny(); return; }
    const b = e.target.closest('button[data-act]'); if (!b || performance.now() < S.lockUntil) return; A.unlock(); A.play('select');
    const a = b.dataset.act;
    if (a === 'new') titleStep('mode');
    else if (a === 'story') { const s = STORY.saved(); if (s && s.ch > 0) { $('#stContinue small').textContent = `المعركة ${s.ch + 1} من ${STORY.CHAPTERS.length}`; titleStep('story'); } else STORY.start(false); }
    else if (a === 'storyContinue') STORY.start(true);
    else if (a === 'storyNew') STORY.start(false);
    else if (a === 'storyBack') titleStep('mode');
    else if (a === 'single') openSelect('vscpu');
    else if (a === 'duo') openSelect('vs2p');
    else if (a === 'tback') titleStep('menu');
    else if (a === 'league') {
      if (!leagueOpen()) { A.play('noenergy'); toast('الدوري يبي لك تخلّص القصة أول 🔒', 2600); return; }
      const L = loadLeague(); if (L && L.i > 0) { $('#lgContinue small').textContent = `${nm(L.hero)} • المباراة ${L.i + 1} من ${L.order.length} • ${L.score} نقطة`; titleStep('league'); } else openSelect('league');
    }
    else if (a === 'leagueContinue') { const L = loadLeague(); if (!L) { openSelect('league'); return; } S.mode = 'league'; S.league = L; ensureCar(L); showTower({}); }
    else if (a === 'leagueNew') openSelect('league');
    else if (a === 'arcade' || a === 'training') openSelect(a);
    else if (a === 'smash') titleStep('smash');
    else if (a === 'smash1') openSelect('smash');
    else if (a === 'smash2') openSelect('smash2');
    else if (a === 'help') { S.helpFrom = 'menu'; buildHelp(); show('s-help'); }
    else if (a === 'settings') openSettings('menu');
    else if (a === 'phone') window.YBPad?.open();
    else if (a === 'full') { toggleFull(); }
    else if (a === 'site') { location.href = location.protocol === 'https:' ? '../' : 'https://boshaf3-ops.github.io/yamma-box/'; }
  });
  function toggleFull() {
    const el = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('المتصفح ما يسمح بملء الشاشة هنا')); else toast('ملء الشاشة غير مدعوم في هذا المتصفح');
  }
  document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { A.unlock(); goBack(); }));

  /* ---------- اختيار المقاتل (وجه كبير لكل جهة) ---------- */
  const needsP2 = () => !['arcade', 'storypick', 'league', 'smash'].includes(S.mode);
  const duoMode = () => S.mode === 'vs2p' || S.mode === 'smash2';   // اثنين يختارون مع بعض
  const isSmash = () => S.mode === 'smash' || S.mode === 'smash2';
  const who2 = () => S.mode === 'vs2p' ? 'P2' : S.mode === 'training' ? 'دمية التدريب' : 'CPU';
  function buildGrid() {
    const g = $('#charGrid'); g.innerHTML = ''; let i = 0; g.classList.toggle('six', ROWS[0] > 5);
    ROWS.forEach(n => {
      const row = document.createElement('div'); row.className = 'grow';
      for (let k = 0; k < n; k++, i++) {
        const idx = i, id = TILES[i], c = document.createElement('div'); c.className = 'card' + (id === '?' ? ' rand' : '') + (isOpen(id) ? '' : ' sealed'); c.style.setProperty('--acc', id === '?' ? '#ffd25a' : COL[id]);
        c.innerHTML = (id === '?' ? '<em>؟</em><b>عشوائي</b>' : `<img src="img/chars/${id}_portrait.webp" alt=""><b>${nm(id)}</b>`) + '<span class="mark m1">1P</span><span class="mark m2">2P</span>' + (isOpen(id) ? '' : '<span class="seal">🔒</span>');
        c.addEventListener('click', () => { A.unlock(); if (S.screen !== 'select') return; if (duo()) { duoTap(idx); if (!isOpen(TILES[idx])) sealedMsg(); return; } if (focusIdx === idx) confirmSelect(); else { focusIdx = idx; applyFocus(); A.play('move'); if (!isOpen(TILES[idx])) sealedMsg(); } });
        row.appendChild(c);
      }
      g.appendChild(row);
    });
  }
  function setupSelect() {
    buildGrid();
    const hasDiff = (S.mode === 'arcade' || S.mode === 'vscpu' || S.mode === 'league'); let d = $('#diffBtn');
    if (!d) { d = document.createElement('button'); d.id = 'diffBtn'; d.className = 'sm'; $('#s-select').appendChild(d); d.addEventListener('click', () => { const o = ['easy', 'normal', 'hard']; S.diff = o[(o.indexOf(S.diff) + 1) % 3]; localStorage.setItem('majlis.diff', S.diff); updateDiff(); A.play('move'); }); }
    d.hidden = !hasDiff; updateDiff();
    let h = $('#duoHint'); if (!h) { h = document.createElement('p'); h.id = 'duoHint'; $('#s-select').appendChild(h); }
    h.hidden = !duoMode();
    if (duoMode()) { updateDuo(); return; }
    $$('#prevL, #prevR').forEach(e => e.classList.remove('locked'));
    S.sel.cur = tileOf(S.sel.phase === 'p1' ? S.sel.p1 : S.sel.p2); refreshFocus(); focusIdx = S.sel.cur; applyFocus(); updateSelect();
  }
  function updateDiff() { const d = $('#diffBtn'); if (d) d.textContent = 'الصعوبة: ' + ({ easy: 'سهل', normal: 'عادي', hard: 'صعب' }[S.diff]); }
  /* id: اسم المقاتل، '?' عشوائي، أو null (ما اختار بعد) */
  function fillPrev(el, id, who, tag) {
    const real = id && id !== '?', img = el.querySelector('.bust img'), cvp = el.querySelector('canvas');
    el.querySelector('.who').textContent = who; el.style.setProperty('--tag', tag);
    const sealed = real && !isOpen(id);
    el.style.setProperty('--acc', real && !sealed ? COL[id] : '#8a93b8'); el.classList.toggle('empty', !real); el.classList.toggle('sealed', !!sealed);
    el.querySelector('.nm').textContent = real ? nm(id) : id === '?' ? 'عشوائي' : '؟'; el.querySelector('.en').textContent = real ? nm(id, 'en') : '';
    el.querySelector('.mv').innerHTML = sealed ? '<b>🔒 مقفول</b><br>حرّره في القصة عشان ينفتح' : real ? `<b>كومبو:</b> ${CFG.moves[id].combo}<br><b>سوبر:</b> ${CFG.moves[id].super}` : '';
    if (real) {
      const src = `img/chars/${id}_portrait.webp`;
      if (img.getAttribute('src') !== src) { img.src = src; img.classList.remove('in'); void img.offsetWidth; img.classList.add('in'); }
      R.addPreview(cvp, id);
    } else img.removeAttribute('src');
    img.style.visibility = cvp.style.visibility = real ? 'visible' : 'hidden';
  }
  function updateSelect() {
    if (S.screen !== 'select') return;
    if (duoMode()) { updateDuo(); return; }
    const p1 = S.sel.phase === 'p1', hover = TILES[S.sel.cur], l = $('#prevL'), r = $('#prevR');
    const t = ((hover === '?' ? 'عشوائي' : nm(hover)) + '  •  SELECT PLAYER  •  ').repeat(4), tk = $('#s-select .ticker span'); if (tk.textContent !== t + t) tk.textContent = t + t;
    R.clearPreviews();
    fillPrev(l, p1 ? hover : IDS[S.sel.p1], 'P1', '#2f8cff');
    fillPrev(r, p1 ? null : hover, who2(), '#e8414f'); r.style.visibility = needsP2() ? 'visible' : 'hidden';
    $('#selTitle').textContent = S.mode === 'storypick' ? 'المعركة الأخيرة!' : S.mode === 'arcade' ? 'أركيد — اختر مقاتلك' : S.mode === 'league' ? 'الدوري — اختر مقاتلك' : S.mode === 'smash' ? 'حرب تحدي السيارات — اختر مقاتلك' : p1 ? (S.mode === 'vs2p' ? 'اللاعب 1: اختر مقاتلك' : 'اختر مقاتلك') : (S.mode === 'vs2p' ? 'اللاعب 2: اختر مقاتلك' : S.mode === 'training' ? 'اختر دمية التدريب' : 'اختر خصمك');
    const g = $('#charGrid'); g.classList.toggle('second', !p1);
    $$('#charGrid .card').forEach((c, i) => { c.classList.toggle('p1', !p1 && TILES[i] === IDS[S.sel.p1]); const m = c.querySelector('.m1'); if (m) m.textContent = '1P'; });
    $('#selGo').textContent = (p1 && needsP2()) ? 'اختيار ◀' : (S.mode === 'league' ? 'ابدأ الدوري' : S.mode === 'smash' ? 'للسيارات ◀' : S.mode === 'arcade' ? 'ابدأ الأركيد' : S.mode === 'storypick' ? 'للمعركة ◀' : 'التالي ◀');
  }
  function confirmSelect() {
    A.play('select');
    const tile = TILES[S.sel.cur];
    if (!isOpen(tile)) { sealedMsg(); return; }
    const taken = S.sel.phase === 'p2' ? IDS[S.sel.p1] : null;
    if (tile === '?') { const pool = openIds().filter(x => x !== taken); S.sel.cur = TILES.indexOf(pool[Math.floor(Math.random() * pool.length)]); focusIdx = S.sel.cur; applyFocus(); }
    const fi = IDS.indexOf(TILES[S.sel.cur]);
    if (S.sel.phase === 'p1') {
      S.sel.p1 = fi;
      if (S.mode === 'storypick') { STORY.picked(IDS[fi]); return; }
      if (S.mode === 'league') { startLeague(); return; }
      if (S.mode === 'smash') { startSmash(); return; }
      if (!needsP2()) { startArcade(); return; }
      const list = openIds(); S.sel.phase = 'p2'; S.sel.p2 = IDS.indexOf(list[(list.indexOf(IDS[fi]) + 1) % list.length]); S.sel.cur = tileOf(S.sel.p2); focusIdx = S.sel.cur; applyFocus(); updateSelect();
    } else { if (fi === S.sel.p1) { A.play('noenergy'); toast('هذا المقاتل مأخوذ، اختر غيره'); return; } S.sel.p2 = fi; openStages(); }
  }
  $('#selGo').addEventListener('click', () => { A.unlock(); if (duo()) { if (!S.sel.lock[0]) duoLock(0); else if (!S.sel.lock[1]) duoLock(1); return; } confirmSelect(); });

  /* ---------- لعب ثنائي: اللاعبين يختارون بنفس اللحظة وبدون تكرار ---------- */
  function duo() { return S.screen === 'select' && duoMode(); }
  const curKey = p => p ? 'cur2' : 'cur';
  function updateDuo() {
    if (!duo()) return;
    const lk = S.sel.lock, cur = [S.sel.cur, S.sel.cur2];
    const tk = $('#s-select .ticker span'), t = `${S.mode === 'smash2' ? 'تحدي تكسير السيارات سوا' : 'لاعب ضد لاعب'}  •  SELECT PLAYER  •  `.repeat(4); if (tk.textContent !== t + t) tk.textContent = t + t;
    R.clearPreviews();
    ['#prevL', '#prevR'].forEach((sel, p) => { const el = $(sel); el.style.visibility = 'visible'; fillPrev(el, TILES[cur[p]], 'P' + (p + 1), p ? '#e8414f' : '#2f8cff'); el.classList.toggle('locked', lk[p]); });
    $('#selTitle').textContent = lk[0] && lk[1] ? 'جاهزين!' : 'كل لاعب يختار مقاتله';
    $('#charGrid').classList.remove('second');
    $$('#charGrid .card').forEach((c, i) => {
      c.classList.remove('p1'); c.classList.toggle('focus', i === cur[0]); c.classList.toggle('focus2', i === cur[1]);
      c.classList.toggle('lk1', lk[0] && i === cur[0]); c.classList.toggle('lk2', lk[1] && i === cur[1]);
    });
    $('#selGo').textContent = !lk[0] ? 'تثبيت اللاعب 1 ◀' : !lk[1] ? 'تثبيت اللاعب 2 ◀' : 'جاهزين';
    const n = I.connectedPads().length, h = $('#duoHint');
    if (h) h.textContent = n >= 2 ? '🎮 يد اللاعب 1 ✔   🎮 يد اللاعب 2 ✔' : n === 1 ? '🎮 يد وحدة متصلة — اضغط أي زر باليد الثانية' : isTouchDevice() ? '🎮 وصّلوا يدين التحكم واضغطوا أي زر فيهم' : 'لاعب 1: WASD و F — لاعب 2: الأسهم و J — أو وصّلوا يدين تحكم';
  }
  function duoLock(p) {
    if (S.sel.lock[p]) return;
    const other = p ? 0 : 1, taken = S.sel.lock[other] ? TILES[S.sel[curKey(other)]] : null;
    let id = TILES[S.sel[curKey(p)]];
    if (!isOpen(id)) { sealedMsg(); return; }
    if (id === '?') { const pool = openIds().filter(x => x !== taken); id = pool[Math.floor(Math.random() * pool.length)]; S.sel[curKey(p)] = TILES.indexOf(id); }
    if (id === taken) { A.play('noenergy'); toast('هذا المقاتل أخذه اللاعب ' + (other + 1) + '، اختر غيره'); return; }
    S.sel.lock[p] = true; S.sel[p ? 'p2' : 'p1'] = IDS.indexOf(id); A.play('select'); updateDuo();
    if (S.sel.lock[0] && S.sel.lock[1]) { clearTimeout(S.duoT); S.duoT = setTimeout(() => { if (duo() && S.sel.lock[0] && S.sel.lock[1]) { if (S.mode === 'smash2') startSmash(); else openStages(); } }, 800); }
  }
  function duoTap(idx) {   // لمس أو ماوس: للاعب اللي ما ثبّت بعد (الأول ثم الثاني)
    const p = S.sel.lock[0] ? 1 : 0; if (S.sel.lock[p]) return;
    if (S.sel[curKey(p)] === idx) duoLock(p); else { S.sel[curKey(p)] = idx; A.play('move'); updateDuo(); }
  }
  function duoStep(i, dir) {
    if (dir === 'left' || dir === 'right') return (i + (dir === 'right' ? 1 : -1) + TILES.length) % TILES.length;
    const q = $$('#charGrid .card').map(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; });
    let best = i, bd = 1e9;
    q.forEach((c, k) => { const dy = c.y - q[i].y; if (dir === 'up' ? dy > -c.h / 2 : dy < c.h / 2) return; const d = Math.abs(dy) + Math.abs(c.x - q[i].x) * 2.2; if (d < bd) { bd = d; best = k; } });
    return best;
  }
  function duoAct(p, a) {
    if (a === 'back') {
      if (S.sel.lock[p]) { S.sel.lock[p] = false; clearTimeout(S.duoT); A.play('back'); updateDuo(); } else if (!S.sel.lock[0] && !S.sel.lock[1]) goBack();
      return;
    }
    if (S.sel.lock[p]) return;
    if (a === 'ok') { duoLock(p); return; }
    S.sel[curKey(p)] = duoStep(S.sel[curKey(p)], a); A.play('move'); updateDuo();
  }
  // أي لاعب تتحكم فيه هاليد؟ مع يد وحدة تختار للأول ثم للثاني
  function padOwner(p, a) {
    if (I.connectedPads().length >= 2) return Math.min(p, 1);
    if (a === 'back') return S.sel.lock[1] ? 1 : 0;
    return S.sel.lock[0] ? 1 : 0;
  }

  /* ---------- اختيار الساحة ---------- */
  function openStages() {
    const g = $('#stageGrid'); g.innerHTML = '';
    D.stages.forEach((s, i) => {
      const d = document.createElement('div'); d.className = 'sc'; d.innerHTML = `<img src="img/stages/${s.id}_thumb.webp" alt=""><b>${s.ar}</b>`;
      d.addEventListener('click', () => { A.unlock(); if (S.screen !== 'stage') return; if (focusIdx === i) { chooseStage(i); } else { focusIdx = i; applyFocus(); A.play('move'); } }); g.appendChild(d);
    });
    const r = document.createElement('div'); r.className = 'sc rnd'; r.innerHTML = '🎲<b>عشوائي</b>'; r.addEventListener('click', () => { A.unlock(); if (focusIdx === D.stages.length) chooseStage(-1); else { focusIdx = D.stages.length; applyFocus(); } }); g.appendChild(r);
    S.stageFocus = S.stage; show('s-stage'); S.stageFocus = S.stage; refreshFocus();
  }
  function chooseStage(i) {   // أي يد تختار الساحة
    A.play('select'); S.stage = i < 0 ? Math.floor(Math.random() * D.stages.length) : i; startMatch(); }

  /* ---------- أركيد ---------- */
  function startArcade() {
    const opp = IDS.filter((id, i) => i !== S.sel.p1 && (!UNLOCK.VILLAINS.includes(id) || UNLOCK.has(id))).sort(() => Math.random() - 0.5);
    const stages = D.stages.map((_, i) => i).sort(() => Math.random() - 0.5);
    S.arcade = { opp, stages, idx: 0, won: 0 }; startMatch();
  }

  /* ---------- الدوري: تقاتل الكل واحد واحد، وآخرهم خو السره. بالنص جولة تكسير السيارة ---------- */
  const LEAGUE_KEY = 'majlis.league';
  const leagueOpen = () => UNLOCK.villainsOpen();   // الأشرار ما ينفتحون إلا إذا خلصت القصة
  function loadLeague() { try { const L = JSON.parse(localStorage.getItem(LEAGUE_KEY)); return L && D.chars[L.hero] && L.order.every(id => D.chars[id]) && L.i < L.order.length ? L : null; } catch (e) { return null; } }
  function saveLeague() { try { if (S.league && S.league.i < S.league.order.length) localStorage.setItem(LEAGUE_KEY, JSON.stringify(S.league)); else localStorage.removeItem(LEAGUE_KEY); } catch (e) {} }
  const bonusDue = L => !L.bonusDone && L.i >= Math.floor(L.order.length / 2);
  function startLeague() {
    const hero = IDS[S.sel.p1];
    const order = IDS.filter(id => id !== hero && !UNLOCK.VILLAINS.includes(id)).sort(() => Math.random() - 0.5).concat(UNLOCK.VILLAINS.filter(id => id !== hero));
    S.league = { hero, order, i: 0, score: 0, bonusDone: false }; ensureCar(S.league); showTower({ intro: true });
  }
  function ensureCar(L) { if (!CARS.list[L.car]) L.car = CARS.order[Math.floor(Math.random() * CARS.order.length)]; saveLeague(); }

  /* ---------- حرب تحدي السيارات: من أصغر سيارة لأكبرها، دقيقتين لكل وحدة ---------- */
  const smashBest = () => +localStorage.getItem('majlis.smashBest') || 0;
  function startSmash() {
    const heroes = S.mode === 'smash2' ? [IDS[S.sel.p1], IDS[S.sel.p2]] : [IDS[S.sel.p1]];
    S.smash = { level: 0, heroes }; showTower({ intro: true });
  }

  /* ---------- جولة السيارة (بالدوري أو بطور التكسير) ---------- */
  const isCarRound = () => isSmash() || S.mode === 'league' && bonusDue(S.league);
  function startCar() {
    const smash = isSmash(), heroes = smash ? S.smash.heroes : [S.league.hero], coop = heroes.length > 1;
    const id = smash ? CARS.order[S.smash.level] : S.league.car, def = E.carDef(id);
    const stage = Math.max(0, D.stages.findIndex(s => s.id === 'courtyard'));
    I.setTwoPlayers(coop); I.clear();
    S.match = new E.Match({ data: D, p1: { id: heroes[0], human: true }, p2: { id: coop ? heroes[1] : 'solar', human: true }, stage, car: def.id, coop,
      carHp: smash ? Math.round(def.hp * (coop ? CARS.coopHp : 1)) : E.CAR.hp, carTime: smash ? CARS.smashTime : E.CAR.time, carPunish: smash });
    R.prepare(heroes); BONUS.use(S.match.cd); BONUS.reset(); S.vfx = []; S.resultShown = false; S.paused = false; S.backdropStage = D.stages[stage].id;
    $('#carFlash').className = '';
    vsScreen(heroes, null, def, D.stages[stage].ar, smash ? `حرب تحدي السيارات — السيارة ${S.smash.level + 1} من ${CARS.order.length}` : 'الدوري — جولة السيارة', 3000);
  }

  /* شاشة التصادم: مقاتل (أو اثنين) ضد مقاتل أو سيارة */
  function vsScreen(left, right, car, stageName, label, ms, red) {
    show('s-vs'); const vs = $('#s-vs'); R.clearPreviews();
    const fill = (sel, id, c) => {
      const e = vs.querySelector('.vside' + sel), face = e.querySelector('.bigface'), cv = e.querySelector('canvas'), col = c ? '#ffd25a' : COL[id];
      face.src = c ? c.face : `img/chars/${id}_portrait.webp`; e.style.setProperty('--acc', col); e.querySelector('b').textContent = c ? c.name : nm(id); e.querySelector('b').style.color = col; e.querySelector('i').textContent = c ? 'CAR' : nm(id, 'en');
      cv.style.display = c ? 'none' : ''; e.classList.toggle('car', !!c); if (!c) R.addPreview(cv, id);
    };
    fill('.l', left[0]); fill('.r', right, car);
    const two = vs.querySelector('.bigface.two'); two.hidden = left.length < 2; vs.querySelector('.vside.l').classList.toggle('duo', left.length > 1);
    if (left.length > 1) { two.src = `img/chars/${left[1]}_portrait.webp`; vs.querySelector('.vside.l b').textContent = `${nm(left[0])} و ${nm(left[1])}`; }
    $('#vsStage').textContent = stageName; $('#vsRound').textContent = label;
    vs.querySelector('.vside.r').classList.toggle('red', !!red); $('#face2').classList.toggle('red', !!red);
    clearTimeout(S.vsT); S.vsOn = true; A.music((S.mode === 'story' && S.story && S.story.music) || null);   // سكوت لحظة التصادم
    S.vsT = setTimeout(beginFight, ms);
    // اندفاع من الصوبين، ولحظة التصادم (0.42 ثانية) يطلع صوت الضربة
    clearTimeout(S.clashT); A.play('swing'); S.clashT = setTimeout(() => { A.play('clash'); A.play('vs'); }, 420);
  }

  /* ---------- البرج (مثل مورتال كومبات): الأخير فوق، وصورتك تطلع معه مرحلة مرحلة ---------- */
  const towerIndex = L => { const mid = Math.floor(L.order.length / 2); return bonusDue(L) ? mid : L.i < mid ? L.i : L.i + 1; };
  function towerData() {
    if (isSmash()) return { title: 'حرب تحدي السيارات', list: CARS.order.map(car => ({ car })), cur: S.smash.level, heroes: S.smash.heroes };
    const L = S.league, list = L.order.map(id => ({ id })); list.splice(Math.floor(L.order.length / 2), 0, { car: L.car });
    return { title: 'الدوري', list, cur: towerIndex(L), heroes: [L.hero] };
  }
  function showTower(o) {
    endMatch(); $('#superBanner').className = ''; $('#hits2').classList.remove('on'); I.setTwoPlayers(false);
    (S.towT || []).forEach(clearTimeout); S.towT = []; const later = (ms, fn) => S.towT.push(setTimeout(() => { if (S.screen === 'tower') fn(); }, ms));
    const t = towerData(), n = t.list.length, col = $('#towCol'), rows = [];
    col.innerHTML = '';
    const from = o.from != null && o.from < t.cur ? o.from : null, shown = from != null ? from : t.cur;
    for (let i = n - 1; i >= 0; i--) {
      const e = t.list[i], car = e.car && E.carDef(e.car), row = document.createElement('div');
      row.className = 'towrow' + (i < shown ? ' done' : '') + (i === shown ? ' cur' : '') + (i === n - 1 ? ' boss' : '') + (car ? ' car' : '');
      row.style.setProperty('--acc', car ? '#ffd25a' : COL[e.id]);
      row.innerHTML = `<em>${i + 1}</em><div class="foe"><img src="${car ? car.face : `img/chars/${e.id}_portrait.webp`}" alt=""><b>${car ? car.name : nm(e.id)}</b></div><i>✖</i>`;
      col.appendChild(row); rows[i] = row;
    }
    const tag = document.createElement('div'); tag.className = 'towtag';
    tag.innerHTML = t.heroes.map(id => `<figure style="--acc:${COL[id]}"><img src="img/chars/${id}_portrait.webp" alt=""><figcaption>${nm(id)}</figcaption></figure>`).join('') + '<strong>VS</strong>';
    col.appendChild(tag);
    const at = i => n - 1 - i, view = i => col.style.setProperty('--at', at(i)), put = i => tag.style.setProperty('--tag', at(i));
    $('#towTitle').innerHTML = `${t.title}<small>المرحلة ${t.cur + 1} من ${n}</small>`;
    col.classList.add('still'); put(shown); view(o.intro ? n - 1 : shown);
    show('s-tower'); S.backdropStage = 'courtyard'; A.music('select');
    void col.offsetWidth; col.classList.remove('still');
    if (o.intro) { tag.classList.add('off'); later(900, () => { col.classList.add('slow'); view(t.cur); A.play('swing'); }); later(3000, () => { col.classList.remove('slow'); tag.classList.remove('off'); A.play('select'); }); }
    else if (from != null) {
      later(500, () => { rows[from].classList.add('done', 'stamp'); rows[from].classList.remove('cur'); A.play('iron_slam'); });
      later(1300, () => { put(t.cur); view(t.cur); A.play('jump'); });
      later(2100, () => { rows[t.cur].classList.add('cur'); A.play('select'); });
    }
  }
  $('#towGo').addEventListener('click', () => { A.unlock(); if (S.screen !== 'tower') return; A.play('select'); startMatch(); });
  $('#towMenu').addEventListener('click', () => { A.unlock(); A.play('back'); toMenu(); });
  function tryCar() { if (/[?&]car\b/.test(location.search) && !S.carTried) { S.carTried = true; openSelect('smash'); } }

  /* ---------- بدء المباراة ---------- */
  // موسيقى الجولات: لكل جولة مجموعتها، وكل مباراة جديدة تاخذ المقطوعة اللي بعدها
  const TRACKS = { 1: ['round1', 'round1b', 'round1c', 'round1d'], 2: ['round2', 'round2b', 'round2c', 'round2d'], 3: ['round3', 'round3b', 'round3c'] };
  let matchNo = Number(localStorage.getItem('majlis.matchNo')) || 0;
  const track = n => TRACKS[n][Math.max(0, matchNo - 1) % TRACKS[n].length];
  function startMatch() {
    localStorage.setItem('majlis.matchNo', ++matchNo);
    if (isCarRound()) { startCar(); return; }
    const mode = S.mode; let p1 = IDS[S.sel.p1], p2 = IDS[S.sel.p2], stage = S.stage;
    if (mode === 'league') { const L = S.league; p1 = L.hero; p2 = L.order[L.i]; stage = p2 === 'khu' ? D.stages.findIndex(s => s.id === 'majlis') : (L.i * 4 + 2) % D.stages.length; }
    if (mode === 'arcade') { p2 = S.arcade.opp[S.arcade.idx]; stage = S.arcade.stages[S.arcade.idx]; }
    const story = mode === 'story' ? S.story : null; if (story) { p1 = story.p1.id; p2 = story.p2.id; stage = story.stage; }
    I.setTwoPlayers(mode === 'vs2p'); I.clear();
    S.match = new E.Match({ data: D, p1: story ? story.p1 : { id: p1, human: true }, p2: story ? story.p2 : { id: p2, human: mode === 'vs2p' }, stage, training: mode === 'training', difficulty: story ? story.difficulty : S.diff, roundsToWin: story ? story.rounds : CFG.roundsToWin, roundTime: CFG.roundTime, superCost: CFG.superCost, knockdownHits: CFG.knockdownHits });
    R.prepare([p1, p2]); S.vfx = []; S.resultShown = false; S.paused = false; S.shownHits = [0, 0]; S.backdropStage = D.stages[stage].id;
    // VS
    vsScreen([p1], p2, null, D.stages[stage].ar, story ? story.label : mode === 'league' ? (p2 === 'khu' ? 'الدوري — المباراة الأخيرة!' : `الدوري — المباراة ${S.league.i + 1} من ${S.league.order.length}`) : mode === 'arcade' ? `الأركيد — المعركة ${S.arcade.idx + 1} من ${S.arcade.opp.length}` : mode === 'training' ? 'وضع التدريب' : mode === 'vs2p' ? 'لاعب ضد لاعب' : 'قتال ضد الكمبيوتر', mode === 'training' ? 1400 : 3000, !!(story && story.p2.red));
  }
  $('#s-vs').addEventListener('click', () => { if (S.vsOn) { clearTimeout(S.vsT); beginFight(); } });
  function beginFight() {
    if (!S.vsOn) return; S.vsOn = false; const m = S.match; if (!m) return;
    hideAll(); R.clearPreviews(); setupHud(); $('#hud').hidden = false; S.screen = 'fight'; updateTouch(); I.clear(); acc = 0; onEvents(m);
  }
  function setupHud() {
    const m = S.match;
    [0, 1].forEach(i => {
      const id = m.slots[i].id, n = i + 1;
      $('#name' + n).textContent = nm(id); $('#name' + n).style.color = COL[id]; $('#face' + n).src = `img/chars/${id}_portrait.webp`; $('#face' + n).style.setProperty('--acc', COL[id]);
    });
    $('#tag1').textContent = 'P1'; $('#tag2').textContent = S.mode === 'vs2p' ? 'P2' : S.mode === 'training' ? 'دمية' : 'CPU';
    $('#hud1b').hidden = !m.coop;
    if (m.coop) { const id = m.slots[1].id; $('#face1b').src = `img/chars/${id}_portrait.webp`; $('#face1b').style.setProperty('--acc', COL[id]); $('#name1b').textContent = nm(id) + ' • P2'; $('#name1b').style.color = COL[id]; }
    const pips = n => { const el = $('#pips' + n); el.innerHTML = ''; if (m.training || m.car) return; for (let k = 0; k < m.winsNeeded; k++) { const s = document.createElement('i'); s.className = 'pip'; el.appendChild(s); } };
    pips(1); pips(2);
    $('#hud2').classList.toggle('car', !!m.car);
    if (m.car) { $('#name2').textContent = m.cd.name || 'السيارة'; $('#name2').style.color = '#ffd25a'; $('#face2').src = m.cd.face; $('#face2').style.setProperty('--acc', '#ffd25a'); $('#face2').classList.remove('red'); $('#tag2').textContent = 'كسّرها'; }
    $('#trainInfo').hidden = !m.training; $('#trainInfo').textContent = isTouchDevice() ? 'تدريب' : 'تدريب • R إعادة المواقع • Esc قائمة'; $('#timer').style.visibility = m.training ? 'hidden' : 'visible';
    $('#hits1').classList.remove('on'); $('#hits2').classList.remove('on');
  }
  function endMatch() { S.match = null; S.vsOn = false; clearTimeout(S.vsT); clearTimeout(S.clashT); $('#hud').hidden = true; $('#banner').className = ''; $('#banner').style.opacity = 0; S.paused = false; updateTouch(); }

  /* ---------- لافتات ---------- */
  function banner(html, hold) {
    const b = $('#banner'); b.className = ''; void b.offsetWidth; b.innerHTML = html; b.style.opacity = ''; b.classList.add(hold === 'pop' ? 'pop' : hold ? 'hold' : 'show'); if (hold === 'top') b.classList.add('top');   // pop: فوق، تنفجر بسرعة وتختفي
  }
  function superBanner(text, col) { const b = $('#superBanner'); b.style.setProperty('--acc', col); b.className = ''; void b.offsetWidth; b.textContent = text; b.classList.add('show'); }

  /* ---------- أصوات الحركات الخاصة لكل مقاتل ---------- */
  // charge: وهو يجمع الطاقة، fire: لحظة الإطلاق، hit: لما تصيب، super*: نفسها للسوبر
  const WAVE = { charge: 'kame_charge', fire: 'kame_fire', hit: 'boom', superHit: 'boom_big' };
  const FIRE = { fire: 'flame', superFire: 'flame' };
  const KIT = {
    solar: WAVE, rose: WAVE,
    flash: { fire: 'zap_fire', superFire: 'zap_fire', hit: 'boom', superHit: 'boom_big' },
    alba: { fire: 'iron_throw', superCharge: 'iron_lift', superFire: 'iron_throw', hit: 'iron_hit', superHit: 'iron_slam' },
    ai: { charge: 'robot', fire: 'zap_fire', hit: 'boom', superVoice: 'bot_lock', superHit: 'boom_big', superHitVoice: 'bot_done' },
    gamer: {}, ember: FIRE, gale: FIRE, pixl: { fire: 'flame', superCharge: 'flame' }, feast: { fire: 'flame', superFire: 'khaldan_super' },
    ammar: { silent: true, charge: 'bike_bell', rush: 'bike_dash', hit: 'bike_hit', superHit: 'iron_slam' },
    boku: { silent: true, fire: 'anchor_throw', superCharge: 'ship_horn', superFire: 'ship_wake', clang: 'anchor_impact', hit: 'anchor_impact', superHit: 'boom_big' },
    bushafi: { fire: 'zap_fire', superCharge: 'iron_lift', superFire: 'zap_fire', hit: 'boom', superHit: 'boom_big' },
    aftan: { silent: true, fire: 'sword_swing', superCharge: 'sword_draw', superFire: 'crescent', hit: 'boom', superHit: 'boom_big' },
    tokhm: { silent: true, fire: 'anchor_throw', clang: 'boom', superCharge: 'iron_lift', superFire: 'anchor_throw', hit: 'iron_hit', superHit: 'boom_big' },
    khu: { silent: true, charge: 'iron_lift', superCharge: 'kame_charge', hit: 'iron_slam', superHit: 'boom_big' },
    osama: { silent: true, swing: 'sword_swing', charge: 'sword_draw', fire: 'sword_swing', superCharge: 'sword_charge', superFire: 'crescent', hit: 'sword_hit', superHit: 'sword_big' }
  };
  // مدة الشحن = من بداية الحركة إلى الإطلاق (السوبر يسبقه توقف 0.55 ثانية)
  const CHARGE = { combo: 0.42, super: 1.15 };

  const WIN_SFX = { osama: 'sword_swing', ammar: 'bike_bell', boku: 'ship_horn', khu: 'thud', rose: 'jump', gale: 'jump' };   // صوت مع حركة النصر

  /* ---------- أحداث المحرك ---------- */
  const say = (m, slot, kind) => A.voice(slot, m.f[slot].id, kind);   // صوت اللاعب نفسه
  function onEvents(m) {
    const floor = m.stage.floorY, sc = R.scale;
    for (const e of m.events) {
      switch (e.type) {
        case 'round': { if (m.car) { A.music(track(2)); banner(isSmash() ? `السيارة ${S.smash.level + 1} من ${CARS.order.length}<small>${m.cd.name} • عندك دقيقتين!</small>` : 'جولة إضافية<small>كسّر السيارة من الصوبين خلال ثلاث دقايق!</small>', true); break; } const last = m.winsNeeded > 1 && m.score[0] === m.winsNeeded - 1 && m.score[1] === m.winsNeeded - 1; A.music((S.mode === 'story' && S.story && S.story.music) || track(last ? 3 : Math.min(3, m.round))); if (m.training) break; banner(last ? 'الجولة الحاسمة' : m.winsNeeded === 1 && m.round === 1 ? 'استعد' : `الجولة ${m.round}`, true); A.play(last ? 'final_round' : 'round' + Math.min(5, m.round)); break; }
        case 'ready': if (!m.training) { banner('استعد!', true); A.play('ready'); } break;
        case 'fight': banner('قتال!'); A.play('fight'); break;
        case 'swing': { const kit = KIT[m.f[e.slot].id] || {}; if (e.name === 'light' && kit.swing) A.play(kit.swing); else if (e.name !== 'combo') A.play('swing'); else if (!kit.fire && !kit.silent) A.play('beam'); if (e.name !== 'combo' && e.name !== 'super') say(m, e.slot, 'atk'); break; }
        case 'hit': {
          R.spark(S.vfx, m.f[e.slot].x, floor - 120 * sc, e.kd || e.special ? 'bigspark' : 'spark'); if (e.special) {
            const by = 1 - e.slot, kit = KIT[m.f[by].id] || {}, sup = S.move[by] === 'super';
            A.play((sup ? kit.superHit : kit.hit) || 'big'); if (sup && kit.superHitVoice) A.play(kit.superHitVoice);
          } else A.play(e.blade ? 'sword_hit' : e.heavy ? 'heavy' : 'light');
          say(m, e.slot, 'hurt');
          S.lastDmg = e.dmg; if (m.training) $('#trainInfo').textContent = isTouchDevice() ? `تدريب • آخر إصابة: ${e.dmg}` : `تدريب • آخر إصابة: ${e.dmg} • R إعادة المواقع • Esc قائمة`;
          break;
        }
        case 'block': R.spark(S.vfx, m.f[e.slot].x, floor - 110 * sc, 'blockspark'); A.play(e.blade ? 'sword_clash' : 'block'); break;
        case 'super': { const id = m.f[e.slot].id; superBanner('سوبر • ' + nm(id), COL[id]); S.move[e.slot] = 'super';
          const kit = KIT[id] || {}, ch = kit.superCharge || kit.charge;
          if (ch === 'kame_charge') A.play(ch, { charge: CHARGE.super }); else { A.play('super'); if (ch) A.play(ch); }
          if (kit.superVoice) A.play(kit.superVoice); say(m, e.slot, 'big'); break; }
        case 'combo': { const id = m.f[e.slot].id; superBanner('كومبو!', COL[id]); S.move[e.slot] = 'combo';
          const ch = (KIT[id] || {}).charge; if (ch) A.play(ch, ch === 'kame_charge' ? { charge: CHARGE.combo } : null); else if (!(KIT[id] || {}).silent) A.play('zap');
          A.play('combo_v'); say(m, e.slot, 'big'); break; }
        case 'release': { const kit = KIT[m.f[e.slot].id] || {}, fx = e.name === 'super' ? kit.superFire || kit.fire : kit.fire; if (fx) A.play(fx); break; }
        case 'rush': { const fx = (KIT[m.f[e.slot].id] || {}).rush; if (fx) A.play(fx); break; }
        case 'clang': { const fx = (KIT[m.f[e.slot].id] || {}).clang; if (fx) A.play(fx); break; }
        case 'pair': A.play('pair'); break;
        case 'quake': A.play('iron_slam'); A.play('thud'); break;
        case 'blast': A.play('boom_big'); break;
        case 'carhit': {
          R.spark(S.vfx, e.x, floor - e.y, e.special || e.heavy ? 'bigspark' : 'spark');
          A.play(e.special ? 'boom' : e.blade ? 'sword_hit' : e.heavy ? 'heavy' : 'light'); BONUS.onEvent(m, e);
          const el = $('#hits2'); el.innerHTML = `${e.n}<small>ضربات</small>`; el.classList.add('on'); clearTimeout(el._t); break; }
        case 'carstage': {   // صوت مع كل رسمة جديدة: شرخ زجاج، تكسّر، صدام وتواير، أو ضربة حديد
          const n = e.n, SND = { 1: ['glass_crack'], 2: ['glass_crack'], 3: ['glass_crack'], 4: ['glass_break'], 5: ['thud', 'glass_chips'], 9: ['thud', 'iron_slam'], 10: ['iron_slam', 'glass_chips'], 11: ['thud', 'iron_slam'], 12: ['thud', 'iron_slam'], 13: ['iron_slam', 'glass_break'], 14: ['glass_chips'] };
          (SND[n] || ['iron_slam']).forEach(s => A.play(s)); BONUS.onEvent(m, e); break; }
        case 'caropen': banner('اضرب وين ما تبي!', 'pop'); A.play('boom'); break;
        case 'carboom': A.play('boom_big'); A.play('ko'); banner('تكسّرت!', true); break;
        case 'bonustime': banner('انتهى الوقت', true); A.play('time'); break;
        case 'carflash': {   // السيارة تضرب اللاعب بفلاش ويطيح
          const fl = $('#carFlash'); fl.className = ''; void fl.offsetWidth; fl.className = 'go'; banner('السيارة ضربتك!', true); A.play('boom_big'); A.play('zap_fire');
          m.players().forEach(f => say(m, f.slot, 'die')); BONUS.onEvent(m, e); break; }
        case 'noenergy': A.play('noenergy'); toast('الطاقة أقل من 75%'); break;
        case 'hits': { const el = $('#hits' + (e.slot + 1)); el.innerHTML = `${e.n}<small>ضربات</small>`; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1300); break; }
        case 'jump': case 'dash': A.play('jump'); break; case 'meteor': A.play('zap'); break; case 'land': A.play('land'); break; case 'thud': A.play('thud'); break;
        case 'ko': banner(e.time ? 'انتهى الوقت' : 'KO!', true); A.play('ko'); if (!e.time) say(m, e.slot, 'die'); if (e.time) A.play('time'); break;
        case 'draw': banner('تعادل!', true); A.play('tie'); break;
        case 'roundwin': { const id = m.f[e.slot].id; banner(`${nm(id)}<small>${e.perfect ? 'فوز مثالي!' : 'يفوز بالجولة'}</small>`, 'top'); A.play('win'); if (e.perfect) A.play('flawless'); if (WIN_SFX[id]) A.play(WIN_SFX[id]); break; }
        case 'matchend': S.matchEndTimer = isLoss(m) ? 1.4 : 2.2; break;   // وقت تبين حركة النصر
      }
    }
  }

  /* ---------- HUD ---------- */
  function updateHud(m) {
    [0, 1].forEach(i => {
      const f = m.f[i], n = i + 1, hp = m.car && i === 1 ? m.car.hp / m.car.max * 100 : Math.max(0, f.hp);
      $('#hp' + n).style.width = hp + '%'; $('#hpghost' + n).style.width = hp + '%';
      const en = $('#en' + n); en.style.width = f.energy + '%'; en.parentElement.classList.toggle('full', f.energy >= CFG.superCost);
      const sp = $('#pips' + n).children; for (let k = 0; k < sp.length; k++) sp[k].classList.toggle('on', k < m.score[i]);
      const cm = $('#cm' + n).children; for (let k = 0; k < cm.length; k++) cm[k].classList.toggle('on', f.pending != null && m.now - f.pending <= 0.8);
    });
    if (m.coop) { const e = $('#en1b'); e.style.width = m.f[1].energy + '%'; e.parentElement.classList.toggle('full', m.f[1].energy >= CFG.superCost); }
    const t = Math.ceil(m.time); const te = $('#timer'); if (te.textContent != t) te.textContent = t; te.classList.toggle('low', t <= 10 && m.phase === 'fight');
  }

  /* ---------- إيقاف / استئناف ---------- */
  function pause() { if (S.screen !== 'fight' || !S.match) return; S.paused = true; show('s-pause'); A.play('select'); }
  function resume() { S.paused = false; hideAll(); S.screen = 'fight'; I.clear(); updateTouch(); }
  $('#pauseBtn').addEventListener('click', () => { A.unlock(); pause(); });
  $('#pauseMenu').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return; A.play('select');
    const a = b.dataset.act;
    if (a === 'resume') resume(); else if (a === 'restart') { S.paused = false; if (S.mode === 'arcade') S.arcade.idx = Math.min(S.arcade.idx, S.arcade.opp.length - 1); startMatch(); }
    else if (a === 'moves') { S.helpFrom = 'pause'; buildHelp(); show('s-help'); }
    else if (a === 'settings') openSettings('pause');
    else if (a === 'phone') window.YBPad?.open();
    else if (a === 'quit') toMenu();
  });

  /* ---------- نهاية المباراة ---------- */
  function showResult() {
    const m = S.match; if (!m) return; S.resultShown = true; const w = m.matchWinner, id = m.slots[w].id;
    if (isLoss(m)) { showLose(m); return; }
    if (m.car) { showCarResult(m); return; }
    if (S.mode === 'story' && w === 0) { endMatch(); $('#superBanner').className = ''; STORY.won(); return; }
    A.music('result');
    const names = nm(id);
    A.play(S.mode === 'vs2p' ? 'winner' : 'you_win');
    $('#resTag').textContent = S.mode === 'vs2p' ? (w === 0 ? 'اللاعب 1 يفوز' : 'اللاعب 2 يفوز') : 'فوز!';
    $('#resName').textContent = names; $('#resName').style.color = COL[id]; $('#resSub').textContent = `الجولات ${m.score[0]} - ${m.score[1]}`;
    const menu = $('#resMenu'); menu.innerHTML = ''; const add = (t, act) => { const b = document.createElement('button'); b.className = 'sm'; b.style.fontSize = '2.3cqw'; b.textContent = t; b.dataset.act = act; menu.appendChild(b); };
    if (S.mode === 'league') {
      const L = S.league, total = L.order.length;
        S.towerFrom = towerIndex(L); const pts = 1000 + Math.round(m.f[0].hp) * 10; L.score += pts; L.i++; saveLeague();
        if (L.i >= total) {
          const best = Math.max(L.score, +localStorage.getItem('majlis.leagueBest') || 0); localStorage.setItem('majlis.leagueBest', best);
          $('#resTag').textContent = '🏆 بطل الدوري!'; $('#resSub').textContent = `هزمت الكل وآخرهم ${nm(L.order[total - 1])} • ${L.score} نقطة (أعلى نتيجة ${best})`; add('دوري جديد', 'leagueAgain'); add('القائمة الرئيسية', 'menu');
        } else {
          $('#resSub').textContent = `فزت ${L.i} من ${total} • ${L.score} نقطة • الجاي: ${bonusDue(L) ? 'تكسير ' + E.carDef(L.car).name + ' 🚗' : nm(L.order[L.i])}`; add('التالي ◀', 'next'); add('القائمة الرئيسية', 'menu');
        }
    }
    else if (S.mode === 'arcade') {
      S.arcade.won++; if (S.arcade.idx >= S.arcade.opp.length - 1) { $('#resTag').textContent = '🏆 بطل المجلس!'; $('#resSub').textContent = `هزمت كل المقاتلين — ${nm(IDS[S.sel.p1])} هو الأقوى!`; add('أركيد من جديد', 'arcadeAgain'); add('القائمة الرئيسية', 'menu'); }
      else { $('#resSub').textContent = `الخصم التالي: ${nm(S.arcade.opp[S.arcade.idx + 1])}`; add('التالي ◀', 'next'); add('القائمة الرئيسية', 'menu'); }
    } else { add('إعادة المباراة', 'again'); add('اختيار المقاتلين', 'select'); add('القائمة الرئيسية', 'menu'); }
    $('#hud').hidden = true; $('#banner').className = ''; $('#banner').style.opacity = 0; $('#superBanner').className = ''; show('s-result'); R.addPreview($('#s-result canvas'), id, 'win'); I.setTwoPlayers(false); updateTouch();
  }
  function showCarResult(m) {
    const c = m.car, hero = m.slots[0].id, L = S.mode === 'league' ? S.league : null;
    const pts = (c.max - c.hp) * 5 + (c.broken ? 5000 + Math.floor(c.timeLeft) * 100 : 0);
    if (L) { S.towerFrom = towerIndex(L); L.score += pts; L.bonusDone = true; saveLeague(); }
    if (isSmash()) { showSmashResult(m); return; }
    A.music('result'); A.play(c.broken ? 'winner' : 'you_lose');
    $('#resTag').textContent = 'الجولة الإضافية'; $('#resName').textContent = c.broken ? 'كسّرت السيارة!' : 'السيارة صمدت'; $('#resName').style.color = c.broken ? '#ffd25a' : '#cfe0ff';
    $('#resSub').textContent = `${c.hits} ضربة • +${pts} نقطة` + (L ? ` • المجموع ${L.score}` : '');
    const menu = $('#resMenu'); menu.innerHTML = ''; const add = (t, act) => { const b = document.createElement('button'); b.className = 'sm'; b.style.fontSize = '2.3cqw'; b.textContent = t; b.dataset.act = act; menu.appendChild(b); };
    if (L) add('كمّل الدوري ◀', 'next'); else add('مرة ثانية', 'again'); add('القائمة الرئيسية', 'menu');
    $('#hud').hidden = true; $('#banner').className = ''; $('#banner').style.opacity = 0; $('#superBanner').className = ''; $('#hits2').classList.remove('on'); show('s-result'); R.addPreview($('#s-result canvas'), hero, c.broken ? 'win' : 'lose'); updateTouch();
  }
  function showSmashResult(m) {
    const c = m.car, total = CARS.order.length, level = S.smash.level, heroes = S.smash.heroes, done = level + 1;
    if (done > smashBest()) localStorage.setItem('majlis.smashBest', done);
    A.music('result'); A.play(heroes.length > 1 ? 'winner' : 'you_win');
    const champ = done >= total;
    $('#resTag').textContent = champ ? '🏆 بطل التكسير!' : 'فزت!';
    $('#resName').textContent = champ ? 'كسّرت كل السيارات!' : 'كسّرت السيارة!'; $('#resName').style.color = '#ffd25a';
    $('#resSub').textContent = `${c.hits} ضربة • ${done} من ${total}` + (champ ? '' : ` • الجاية: ${E.carDef(CARS.order[done]).name}`);
    const menu = $('#resMenu'); menu.innerHTML = ''; const add = (t, act) => { const b = document.createElement('button'); b.className = 'sm'; b.style.fontSize = '2.3cqw'; b.textContent = t; b.dataset.act = act; menu.appendChild(b); };
    if (!champ) { S.smash.level++; S.towerFrom = level; add('التالي ◀', 'next'); } else add('من أول سيارة', 'smashAgain');
    add('القائمة الرئيسية', 'menu');
    $('#hud').hidden = true; $('#banner').className = ''; $('#banner').style.opacity = 0; $('#superBanner').className = ''; $('#hits2').classList.remove('on'); show('s-result'); R.addPreview($('#s-result canvas'), heroes[0], 'win'); I.setTwoPlayers(false); updateTouch();
  }

  /* ---------- «خسرت»: عد تنازلي، إعادة أو انسحاب ---------- */
  const isLoss = m => !m.training && (m.car ? isSmash() && !m.car.broken : m.matchWinner === 1 && !m.slots[1].human);
  const loseCv = $('#loseCv'), loseG = loseCv.getContext('2d');
  function showLose(m) {
    const heroes = m.car ? m.players().map(f => f.id) : [m.slots[0].id];
    let sub = '';
    if (isSmash()) { const lv = S.smash.level; if (lv > smashBest()) localStorage.setItem('majlis.smashBest', lv); sub = `وصلت للسيارة ${lv + 1} من ${CARS.order.length} (${m.cd.name})`; }
    else if (S.mode === 'league') sub = `تقدمك بالدوري محفوظ: ${S.league.i} من ${S.league.order.length}`;
    else if (S.mode === 'arcade') sub = `الخصم: ${nm(m.slots[1].id)}`;
    else if (S.mode === 'story') sub = 'القصة ما تخلص هني..';
    S.lose = { heroes, t: 0, at: 0, n: 10, next: 1.7, phase: 'count' };
    A.music(null); A.play('you_lose');
    $('#hud').hidden = true; $('#banner').className = ''; $('#banner').style.opacity = 0; $('#superBanner').className = ''; $('#hits2').classList.remove('on');
    $('#s-lose').className = 'screen'; $('#loseSub').textContent = sub; $('#loseNum').textContent = '10'; $('#loseNum').className = '';
    show('s-lose'); I.setTwoPlayers(false); I.clear(); updateTouch(); focusIdx = 1; applyFocus();   // التحديد على «إعادة المباراة»
    loseDraw();
  }
  function loseTick(dt) {
    const L = S.lose; if (!L) return; L.t += dt; L.at += dt;
    if (L.phase === 'count' && L.t >= L.next) {
      if (L.n === 0) giveUp();
      else { const el = $('#loseNum'); el.textContent = L.n; el.className = ''; void el.offsetWidth; el.className = 'pop'; A.play('cd' + L.n); L.n--; L.next += 1; }
    } else if (L.phase === 'retry') {
      if (!L.said && L.at > 1.35) { L.said = true; A.play('ready'); }
      if (L.at > 2.5) { const story = S.mode === 'story'; S.lose = null; if (story) STORY.retry(); else startMatch(); return; }
    } else if (L.phase === 'over' && L.at > 3.8) { S.lose = null; toMenu(); return; }
    loseDraw();
  }
  function loseDraw() {
    const L = S.lose, RS = window.MajlisResults, g = loseG, W = loseCv.width; g.clearRect(0, 0, W, loseCv.height);
    L.heroes.forEach((id, k) => {
      const two = L.heroes.length > 1, x = two ? W * (k ? 0.72 : 0.28) : W / 2, gy = loseCv.height - 24, s = 1.55 * (D.chars[id].size > 1.2 ? 1.15 : D.chars[id].size || 1);
      g.save(); g.globalAlpha = 0.4; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, gy + 3, 105, 16, 0, 0, 7); g.fill(); g.restore();
      if (L.phase !== 'retry') { RS.draw(g, id, 'lose', L.t, x, gy, s); return; }
      const t = L.at, A2 = D.chars[id].anims;
      if (t < 0.35) RS.draw(g, id, 'lose', 0, x + (Math.random() - 0.5) * 14 * (0.35 - t) / 0.35, gy, s, { frame: 5 });
      else if (t < 1.25) RS.draw(g, id, 'lose', 0, x, gy, s, { frame: Math.min(3, Math.floor((t - 0.35) / 0.22)) });   // يقوم
      else if (t < 1.75) R.drawCell(g, id, A2.idle.frames[0], x, gy, s, 1, 0, 1 - 0.12 * Math.max(0, 1 - (t - 1.25) / 0.22));
      else R.drawCell(g, id, A2.guard.frames[Math.min(3, Math.floor((t - 1.75) / 0.09))], x, gy, s, 1);   // وضعية القتال
    });
  }
  function retryFight() {
    const L = S.lose; if (S.screen !== 'lose' || !L || L.phase !== 'count' || L.t < 0.9) return;   // عشان ضغطات القتال ما تختار من نفسها
    L.phase = 'retry'; L.at = 0; $('#s-lose').classList.add('retry'); A.play('gong'); refreshFocus();
  }
  function giveUp() {
    const L = S.lose; if (!L || L.phase !== 'count') return;
    L.phase = 'over'; L.at = 0; $('#s-lose').classList.add('over'); A.play('game_over'); refreshFocus();
  }
  $('#loseRetry').addEventListener('click', () => { A.unlock(); retryFight(); });
  $('#loseQuit').addEventListener('click', () => { A.unlock(); const L = S.lose; if (L && L.t >= 0.9) giveUp(); });

  $('#resMenu').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return; A.unlock(); A.play('select'); const a = b.dataset.act;
    if (a === 'again') startMatch(); else if (a === 'next') { if (S.mode === 'league' || isSmash()) showTower({ from: S.towerFrom }); else { if (S.mode === 'arcade') S.arcade.idx++; startMatch(); } } else if (a === 'smashAgain') { S.smash.level = 0; showTower({ intro: true }); } else if (a === 'leagueAgain') { endMatch(); openSelect('league'); } else if (a === 'arcadeAgain') startArcade();
    else if (a === 'select') { endMatch(); S.sel.phase = 'p1'; show('s-select'); setupSelect(); } else toMenu();
  });

  /* ---------- المساعدة ---------- */
  function buildHelp() {
    const k = I.KEYMAP;
    $('#helpBody').innerHTML = `
    <section><h3>الأزرار الأربعة</h3><table>
      <tr><td>□ بوكس</td><td>سريع — يبني الطاقة. مع ▼ = بوكس قوي</td></tr>
      <tr><td>✕ أو ○ رفسة</td><td>مدى أطول. مع ▼ = رفسة أرضية</td></tr>
      <tr><td>△ سوبر</td><td>تحتاج طاقة 75% (تستهلكها)</td></tr>
      <tr><td>□ ✕</td><td><b>الكومبو العادي</b> (مربع وبعدها إكس)</td></tr>
      <tr><td>الطيحة</td><td>5 ضربات متتالية أو آخر إصابة بالكومبو والسوبر</td></tr></table></section>
    <section><h3>الحركة</h3><table>
      <tr><td>◀ ▶</td><td>مشي. <b>نقرتين للأمام = ركض</b>، نقرتين للخلف = نطّة ورا</td></tr>
      <tr><td>▲ لفوق</td><td>قفز (ومع ◀ ▶ ينط بالاتجاه). □ أو ✕ أو ○ بالهواء = ضربة جوية</td></tr>
      <tr><td>▼</td><td>انحناء ودفاع (الضرر يصير الربع)</td></tr>
      <tr><td>◀ للخلف</td><td>وهو يهاجمك = دفاع واقف</td></tr>
      <tr><td>انتبه</td><td>البرق الأرضي: اقفز. الشهاب: تحرّك من مكانك. <b>لهيب خالدن: اقفز أو نزّل راسك ▼</b></td></tr></table></section>
    ${isTouchDevice() ? `<section><h3>اللعب باللمس</h3><table>
      <tr><td>يسار الشاشة</td><td>الأنالوج: حط إصبعك ولفّه لأي اتجاه. لفوق = نط، لتحت = دفاع</td></tr>
      <tr><td>يمين الشاشة</td><td>✕ ○ □ △</td></tr>
      <tr><td>أماكن الأزرار</td><td>من <b>الإعدادات</b> ← تعديل أماكن الأزرار</td></tr></table></section>` : `
    <section><h3>لوحة المفاتيح — لاعب واحد</h3><table>
      <tr><td><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd></td><td>الحركة</td></tr>
      <tr><td><kbd>J</kbd> ✕ <kbd>K</kbd> ○ <kbd>L</kbd> □ <kbd>I</kbd> △</td><td>رفسة، رفسة، بوكس، سوبر (النط بالسهم ↑)</td></tr>
      <tr><td><kbd>Z</kbd> <kbd>X</kbd> <kbd>A</kbd> <kbd>S</kbd></td><td>نفس الأزرار بالترتيب</td></tr>
      <tr><td><kbd>Esc</kbd> / <kbd>P</kbd></td><td>إيقاف مؤقت</td></tr>
      <tr><td><kbd>R</kbd></td><td>إعادة المواقع (في التدريب)</td></tr></table></section>
    <section><h3>لاعبان على جهاز واحد</h3><table>
      <tr><td>اللاعب 1</td><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> حركة • <kbd>F</kbd> ✕ <kbd>G</kbd> ○ <kbd>H</kbd> □ <kbd>T</kbd> △</td></tr>
      <tr><td>اللاعب 2</td><td>الأسهم حركة • <kbd>J</kbd> ✕ <kbd>K</kbd> ○ <kbd>L</kbd> □ <kbd>I</kbd> △</td></tr>
      <tr><td>يد التحكم</td><td>اليد الأولى = لاعب 1 والثانية = لاعب 2 (✕ ○ □ △ والأنالوج أو الأسهم)</td></tr>
      <tr><td>اختيار المقاتلين</td><td>كل لاعب يختار بيده بنفس الوقت، و✕ يثبّت و○ يلغي. ما يتكرر المقاتل</td></tr>
      <tr><td>الجوال</td><td>أزرار اللمس على الشاشة: يسار الأنالوج، يمين ✕ ○ □ △</td></tr></table></section>`}
      <section><h3>الموسيقى</h3><p>أغنية الواجهة: «Arcade Title» من wyver9 (رخصة CC BY-SA 3.0) — OpenGameArt.<br>أغاني الزعيم الأخير: «Boss Battle #3» من nene و«8bit Action Boss Battle» من MintoDog (CC0).</p></section>`;
  }

  /* ---------- الإعدادات ---------- */
  function openSettings(from) { S.helpFrom = from; SET.refresh(); show('s-settings'); }
  $('#layoutBtn').addEventListener('click', () => {
    A.play('select'); const st = D.stages.find(x => x.id === S.backdropStage) || D.stages[1];
    SET.openEditor(`img/stages/${st.id}.webp`, () => { updateTouch(); toast('انحفظت أماكن الأزرار ✔'); });
  });

  /* ---------- اللمس ---------- */
  I.bindTouch($('#touch'));
  addEventListener('touchstart', () => { if (!S.usedTouch) { S.usedTouch = true; updateTouch(); } }, { passive: true });
  function isTouchDevice() { return S.usedTouch || SET.isTouch(); }
  function updateTouch() {
    const on = S.screen === 'fight' && isTouchDevice() && !S.paused && I.connectedPads().length < (S.mode === 'vs2p' || S.match && S.match.coop ? 2 : 1); $('#touch').hidden = !on; if (on) SET.applyLayout(); else I.releaseTouch();
    SET.setTouch(isTouchDevice());
    $('#pressAny').textContent = isTouchDevice() ? 'المس الشاشة للبدء' : 'اضغط أي زر للبدء';
    const portrait = innerHeight > innerWidth && isTouchDevice() && !S.rotDismiss; $('#rotate').hidden = !portrait;
  }
  $('#rotateX').addEventListener('click', () => { S.rotDismiss = true; updateTouch(); });
  addEventListener('resize', updateTouch);
  addEventListener('gamepadconnected', () => { const n = I.connectedPads().length; toast(n >= 2 && S.screen === 'title' ? '🎮 يدين تحكم متصلة — من «لعبة جديدة» اختاروا «لعب ثنائي»' : `🎮 تم توصيل يد التحكم ${n}`, n >= 2 ? 3600 : undefined); updateTouch(); updateDuo(); });
  addEventListener('gamepaddisconnected', () => { toast('🎮 انفصلت يد التحكم'); pause(); updateTouch(); updateDuo(); });
  window.YBPad?.config({ max: 2, labels: { sq: 'بوكس', x: 'رفسة', o: 'رفسة', tri: 'سوبر' } });
  $('#touch').addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- لوحة المفاتيح للقوائم ---------- */
  addEventListener('keydown', e => {
    A.unlock();
    if (SET.editing) { if (e.code === 'Escape') SET.closeEditor(false); return; }
    if (e.target && e.target.tagName === 'INPUT') { if (e.code === 'Enter' || e.code === 'Escape') { e.target.blur(); } return; }
    if (S.screen === 'title' && (S.step === 'press' || S.step === 'intro')) { e.preventDefault(); if (!e.repeat) pressAny(); return; }
    if (S.screen === 'fight') {
      if (e.code === 'Escape' || e.code === 'KeyP') { pause(); e.preventDefault(); }
      if (e.code === 'KeyR' && S.match && S.match.training) { const m = S.match; m.startRound(); m.phase = 'fight'; m.f[0].energy = 100; }
      return;
    }
    if (S.screen === 'story') { if (e.repeat) return; if (['Enter', 'Space', 'KeyJ', 'KeyZ', 'KeyF', 'ArrowLeft'].includes(e.code)) { e.preventDefault(); STORY.advance(); } else if (e.code === 'Escape') { e.preventDefault(); STORY.skip(); } return; }
    if (S.vsOn) { if (e.code === 'Enter' || e.code === 'Space') { clearTimeout(S.vsT); beginFight(); } return; }
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) return;
    if (duo()) {
      const d = { KeyA: [0, 'left'], KeyD: [0, 'right'], KeyW: [0, 'up'], KeyS: [0, 'down'], KeyF: [0, 'ok'], Space: [0, 'ok'], KeyG: [0, 'back'],
        ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], KeyJ: [1, 'ok'], Enter: [1, 'ok'], KeyK: [1, 'back'] }[e.code];
      if (d) { e.preventDefault(); if (!(e.repeat && d[1] === 'ok')) duoAct(d[0], d[1]); } else if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); goBack(); }
      return;
    }
    const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Enter: 'ok', Space: 'ok', KeyZ: 'ok', KeyJ: 'ok', KeyF: 'ok', Escape: 'back', Backspace: 'back', KeyX: 'back', KeyK: 'back' }[e.code];
    if (!m) return; e.preventDefault(); menuAction(m);
  });
  function menuAction(m) {
    if (m === 'ok') activate(); else if (m === 'back') goBack(); else moveFocus(m);
  }
  addEventListener('pointerdown', () => A.unlock(), { once: false });

  // إذا انرفع تحديث والصفحة مفتوحة من قبل، تتحدّث وهي بالقائمة (مو وقت القتال)
  function checkUpdate() { if (window.MajlisUpdate) window.MajlisUpdate.check(() => S.screen === 'title' || S.screen === 'loading'); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
  setTimeout(checkUpdate, 2500);

  /* ---------- الحلقة الرئيسية ---------- */
  let last = performance.now(), acc = 0;
  S.bgT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (Math.abs(dt - E.STEP) < 0.004) dt = E.STEP;   // تذبذب بسيط بالمتصفح ما يخلي لقطة بدون حركة
    let stepped = 0;
    const m = S.match;
    // يد التحكم في القوائم
    if (S.screen === 'title' && (S.step === 'press' || S.step === 'intro')) { if (I.anyPadButton()) { I.menuPad(); pressAny(); } }
    else if (S.screen !== 'fight') { for (const { a, p } of I.menuPad()) { if (S.vsOn) { clearTimeout(S.vsT); beginFight(); break; } if (S.screen === 'story') { if (a === 'ok') STORY.advance(); else if (a === 'back') STORY.skip(); } else if (duo()) duoAct(padOwner(p, a), a); else menuAction(a); } }
    else { I.menuPad(); if (I.anyPadStart() && !S.padStartHeld) { S.padStartHeld = true; pause(); } }   // نتابع اليد وقت القتال عشان ضغطة الإيقاف ما تنحسب مرتين
    if (!I.anyPadStart()) S.padStartHeld = false;

    if (m && S.screen === 'fight' && !S.paused) {
      acc += dt;
      while (acc >= E.STEP - 1e-6) {
        stepped++;
        const in0 = I.poll(0), in1 = S.mode === 'vs2p' || m.coop ? I.poll(1) : E.IN0;
        m.step(E.STEP, [in0, in1]); onEvents(m); acc -= E.STEP;
      }
      S.vfx.forEach(v => v.t += dt); S.vfx = S.vfx.filter(v => v.t < v.life).slice(-4);
      if (m.car) BONUS.update(dt, m);
      updateHud(m);
      if (S.matchEndTimer > 0) { S.matchEndTimer -= dt; if (S.matchEndTimer <= 0 && !S.resultShown) showResult(); }
    } else acc = 0;
    if (S.screen === 'lose') loseTick(dt);

    // رسم
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;   // كل لقطة تبدأ نظيفة
    if (S.screen === 'story') STORY.tick(ctx, dt);
    else if (m && (S.screen === 'fight' || S.screen === 'pause')) { if (stepped || S.paused) R.drawMatch(ctx, m, S.vfx); }   // شاشات 120 ما نعيد رسم نفس اللقطة
    else if (m && (S.screen === 'vs' || S.screen === 'result' || S.screen === 'lose')) { R.drawStage(ctx, m.stage, m.camera); ctx.fillStyle = '#04060fb0'; ctx.fillRect(0, 0, 1280, 720); }
    else if (S.screen === 'title') {
      if (!S.introDone && S.step === 'press') INTRO.waiting(ctx, now / 1000);
      else if (!S.introDone && S.step === 'intro') { const t = (now - S.introT0) / 1000; INTRO.frame(ctx, t); if (t >= INTRO.LEN) endIntro(); }
      else { TITLE.draw(ctx, (now - S.titleT0) / 1000, S.step === 'mode' ? 285 : S.step === 'story' || S.step === 'league' || S.step === 'smash' ? 170 : S.step === 'menu' ? 50 : 0); INTRO.after(ctx, (now - S.titleT0) / 1000); }
    }
    else if (S.screen !== 'select' && now - S.bgT > 32) { S.bgT = now; R.drawBackdrop(ctx, now / 1000, S.backdropStage); }   // شاشة الاختيار تغطي الخلفية كلها فما نرسمها
    R.tickPreviews(now);
  }

  /* ---------- الإقلاع ---------- */
  function boot() {
    $('#app').style.opacity = 0; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1280, 720);
    R.load().then(() => {
      A.music('title');   // تبدأ مع أول لمسة إذا المتصفح منعها
      $('#app').style.transition = 'opacity .4s'; $('#app').style.opacity = 1; S.titleT0 = performance.now(); show('s-title'); titleStep('press'); requestAnimationFrame(frame); updateTouch(); if (!(document.documentElement.requestFullscreen)) $('#fullBtn').hidden = true;
      if (document.fonts) document.fonts.load('1000 100px Cairo', 'المجلس');
    });
  }
  /* للاختبار: تقديم المباراة يدوياً بدون الاعتماد على rAF */
  function sim(sec) { const m = S.match; if (!m) return; for (let t = 0; t < sec; t += E.STEP) { m.step(E.STEP, [I.poll(0), S.mode === 'vs2p' || m.coop ? I.poll(1) : E.IN0]); onEvents(m); S.vfx.forEach(v => v.t += E.STEP); S.vfx = S.vfx.filter(v => v.t < v.life); } updateHud(m); R.drawMatch(ctx, m, S.vfx); }
  /* ---------- طور القصة ---------- */
  STORY.init({
    unlocked: ids => toast('🔓 انفتح لك: ' + ids.map(i => nm(i)).join(' و ') + (ids.includes('khu') ? ' — وانفتح 🏆 الدوري!' : ' — تقدر تختاره بالفردي والثنائي'), 4200),
    showStory() { endMatch(); $('#superBanner').className = ''; I.setTwoPlayers(false); show('s-story'); },
    startFight(spec) { S.mode = 'story'; S.story = spec; startMatch(); },
    pickHero() { openSelect('storypick'); toast('اختر اللاعب اللي بتقاتل معه'); },
    difficulty: () => S.diff,
    toMenu
  });
  $('#s-story').addEventListener('click', e => { A.unlock(); if (e.target.closest('#stSkip')) { A.play('select'); STORY.skip(); } else if (e.target.closest('#stMenu')) { A.play('back'); toMenu(); } else STORY.advance(); });
  window.MajlisApp = { S, TILES, toMenu, openSelect, startMatch, show, pause, resume, nm, sim };
  boot();
})();
