/* طور القصة: الدلة السحرية — المشاهد والحوار وتسلسل المعارك.
   كل الكلام هنا، وتقدر تغيّر أي جملة براحتك. */
(function () {
  const D = window.MAJLIS_DATA, CFG = window.MAJLIS_CONFIG, R = window.MajlisRender, A = window.MajlisAudio;
  const $ = s => document.querySelector(s);
  const nm = id => CFG.names[id].ar;

  /* ---------- المعارك بالترتيب ---------- */
  // me: اللاعب اللي تلعبه ('pick' = اللي اخترته للمعركة الأخيرة)، foe: الخصم، stage: الساحة
  const CHAPTERS = [
    { me: 'rose', foe: 'solar', stage: 'majlis',
      shout: 'هاااااه! ما أعرف أحد!', hello: 'عزوز! اصحى! أنا جوجو!.. ما يسمعني، لازم أهدّيه!',
      wake: 'آخ راسي.. جوجو؟ شنو صار؟ شنو السالفة؟', explain: 'في أشرار باقوا دلتنا السحرية، وسحروكم كلكم!', go: 'أنا ما أدري شنو صادني.. لازم ننقذ الباقي! خليهم علي!' },
    { me: 'solar', foe: 'ember', stage: 'living_room',
      shout: 'محد يمر من الصالة!', hello: 'شافع! عيونك صارت حمرا! اصحى!',
      wake: 'وين أنا؟ ليش كنت أتهاوش؟', explain: 'خو السره وربعه سحرونا بالدلة.', go: 'يا ويلهم! أنا بكمل، وانت ارتاح.' },
    { me: 'ember', foe: 'gale', stage: 'courtyard',
      shout: 'الحوش حوشي! هاااا!', hello: 'خلودي! هذا أنا شافع!',
      wake: 'أوففف.. حلمت إني صرت شرير!', explain: 'ما كان حلم! الدلة انباقت وكلنا انسحرنا.', go: 'خلاص أنا صحيت.. الدور علي!' },
    { me: 'gale', foe: 'gamer', stage: 'rooftop',
      shout: 'أنا الزعيم الأخير! ههههه!', hello: 'حمودي، هذي مو لعبة فيديو!',
      wake: 'هاه؟ خسرت؟! شنو السالفة؟', explain: 'الأشرار سحروكم. تعال نفك الباقي.', go: 'أوكي.. ليفل جديد! يلا!' },
    { me: 'gamer', foe: 'flash', stage: 'seef_mall',
      shout: 'ابتسم.. بصورك وأنت خسران!', hello: 'مصطفى! اصحى!',
      wake: 'الله! شنو كنت أسوي؟', explain: 'دلة المجلس انباقت، وانت كنت مسحور.', go: 'دلتنا؟! لا عاد.. أنا وراهم!' },
    { me: 'flash', foe: 'osama', stage: 'bahrain_fort',
      shout: 'القلعة ما يدخلها أحد!', hello: 'أسامة، نزّل السيف شوي!',
      wake: 'وين ربعنا؟ وليش سيفي طالع؟', explain: 'كلهم مسحورين.. وباقي وايد.', go: 'عيل يلا، وهالمرة السيف معاكم.' },
    { me: 'osama', foe: 'ammar', stage: 'al_salam_bank',
      shout: 'محد يقرّب من البنك!', hello: 'عمار! شقاعد تسوي بالسيكل؟!',
      wake: 'آخ.. طحت من السيكل؟', explain: 'طحت من السحر بعد! الأشرار باقوا الدلة.', go: 'خلني أدعس وراهم!' },
    { me: 'ammar', foe: 'pixl', stage: 'council_of_representatives',
      shout: 'الجلسة مرفوعة.. وانت مطرود!', hello: 'عموري، هذا أنا!',
      wake: 'وين نظارتي؟.. شصار؟', explain: 'صادك سحر الدلة.', go: 'أنا أعترض! بنرجعها يعني بنرجعها!' },
    { me: 'pixl', foe: 'alba', stage: 'alba_factory',
      shout: 'الألمنيوم حار.. مثل ضربتي!', hello: 'أحمد! اصحى يا بو حميد!',
      wake: 'خلص الشفت؟.. شنو فيني؟', explain: 'الأشرار سحرونا كلنا بالدلة.', go: 'ما عليه، دوري أنا الحين.' },
    { me: 'alba', foe: 'boku', stage: 'bapco_refinery',
      shout: 'بابكو كلها تحت أمر خو السره!', hello: 'محمد! اصحى يا خوي!',
      wake: 'هاه.. ليش الدنيا تدور؟', explain: 'كنت مسحور، والدلة عندهم.', go: 'يا ساتر! باقي منو؟ أنا لهم.' },
    { me: 'boku', foe: 'feast', stage: 'financial_harbour',
      shout: 'أنا جوعان.. وبآكلك!', hello: 'خالدن! العشا بعدين!',
      wake: 'وين العشا؟ ومنو طقني؟', explain: 'الدلة انباقت، وانت كنت مسحور.', go: 'دلتنا وقهوتنا؟! هني الموضوع كبر!' },
    { me: 'feast', foe: 'ai', stage: 'kaaf_muharraq',
      shout: 'حسبتها بالذكاء الاصطناعي.. وانت خسران!', hello: 'فهد! سكّر الجهاز واصحى!',
      wake: 'النظام رجع.. شنو صار؟', explain: 'الأشرار سحرونا. باقي بو شافع!', go: 'آخر مرة شفته رايح المعهد الديني. يلا!' },
    { me: 'ai', foe: 'bushafi', stage: 'primary_religious_institute',
      shout: 'ما أعرفكم.. الدلة تأمرني!', hello: 'بو شافع! انت كبيرنا.. اصحى!',
      wake: 'الحمد لله.. رجعت لي روحي. الله يعطيكم العافية.', explain: 'كلنا صحينا.. باقي الأشرار والدلة.', go: 'عيل خلونا نتجمع.. حان وقت الحساب!' },
    // ===== الأشرار =====
    { me: 'pick', foe: 'aftan', stage: 'kitchen', boss: { tough: 0.85, power: 1 },
      shout: 'أنا عفتان! اللي باق الدلة.. تبيها؟ تعال خذها!', hello: 'برجعها غصب عنك!' },
    { me: 'pick', foe: 'tokhm', stage: 'living_room', boss: { tough: 0.75, power: 1.05 },
      shout: 'تبي مهياوه ولا تخم شربتي؟ هاهاها!', hello: 'ولا هذا ولا هذا.. أبي الدلة!' },
    { me: 'pick', foe: 'khu', stage: 'majlis', boss: { tough: 0.65, power: 1.12 },
      shout: 'وصلت للمجلس؟ هني أنا الكبير! إذا هزّيت الأرض ما توقف على ريولك!', hello: 'هذا مجلسنا.. وبترد الدلة!' }
  ];
  const FIRST_BOSS = 13;
  const HEROES = ['bushafi', 'alba', 'feast', 'ai', 'boku', 'flash', 'osama', 'solar', 'rose', 'ember', 'gale', 'gamer', 'ammar', 'pixl'];

  /* ---------- الحفظ ---------- */
  const KEY = 'majlis.story';
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.ch >= 0 && s.ch < CHAPTERS.length) return s; } catch (e) {} return null; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ ch, hero, ph })); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

  /* ---------- الصور الخاصة بالقصة ---------- */
  const strips = {}; let dallahImg = null;
  function loadArt() {
    if (dallahImg) return;
    dallahImg = new Image(); dallahImg.src = 'img/story/dallah.webp';
    ['aftan', 'tokhm', 'khu'].forEach(id => { strips[id] = new Image(); strips[id].src = `img/story/${id}.webp`; });
  }

  /* ---------- الممثلين ---------- */
  const ACT = (k, x, o) => Object.assign({ k, id: k, x, y: 620, s: 1.05, face: x < 640 ? 1 : -1, pose: 'idle', t: Math.random() * 3 }, o || {});
  // أهل البيت قاعدين في المجلس: صف ورا وصف قدام
  function household(o) {
    const back = ['bushafi', 'alba', 'feast', 'ai', 'boku', 'flash', 'osama'], front = ['ember', 'solar', 'rose', 'gale', 'gamer', 'ammar', 'pixl'];
    const bx = [120, 250, 385, 505, 800, 935, 1100], fx = [65, 210, 350, 470, 860, 1020, 1190];
    return back.map((id, i) => ACT(id, bx[i], Object.assign({ y: 560, s: 0.8 }, o))).concat(front.map((id, i) => ACT(id, fx[i], Object.assign({ y: 668, s: 0.9 }, o))));
  }

  /* ---------- المشاهد ---------- */
  const say = (k, text) => ['say', k, text];
  const go = (list, wait) => ['go', list, wait !== false];
  const set = (keys, o) => ['set', [].concat(keys), o];

  function introScene() {
    const all = HEROES, sit = { pose: 'sit' };
    return [{
      stage: 'majlis', table: true, dallah: 'table', actors: household(sit).concat([ACT('aftan', -200, { face: 1 })]),
      beats: [
        ['title', 'الدلة السحرية', 2.2],
        say('bushafi', 'والله خوش قهوة! ☕'),
        say('alba', 'إي والله.. قهوة هالدلة ما تنمل منها.'),
        say('rose', 'صج هاي الدلة فيها سحر؟'),
        say('bushafi', 'إي يا جوجو، دلة سحرية. واللي ياخذها بالشر يقدر يتحكم بالناس.. عشان جذي ما تطلع من المجلس.'),
        say('feast', 'أنا جعت! قوموا نتعشى.'),
        say('bushafi', 'يلا نمشي!'),
        say('ember', 'يلاااا!'),
        set(all, { pose: 'idle', face: 1 }),
        go(all.map(k => [k, 1500, 460])),
        ['wait', 0.5],
        go([['aftan', 300, 170]]),
        say('aftan', 'هسسس.. راحوا كلهم.'),
        go([['aftan', 540, 150]]),
        say('aftan', 'هذي هي! الدلة السحرية اللي من زمان أبيها!'),
        set('aftan', { pose: 'st', frame: 2, face: 1 }), ['wait', 0.6], ['dallah', null], ['sfx', 'pair'], set('aftan', { frame: 3 }), ['wait', 0.5],
        say('aftan', 'صارت لي! ومحد شافني 😏'),
        set('aftan', { walkFrame: 5, face: -1 }),
        go([['aftan', -220, 430]])
      ]
    }, {
      stage: 'bahrain_fort', actors: [ACT('aftan', -200, { face: 1, s: 1.15, walkFrame: 5 }), ACT('tokhm', 800, { s: 1.2, face: -1 }), ACT('khu', 1010, { s: 1.25, face: -1 })],
      beats: [
        go([['aftan', 470, 330]]),
        say('aftan', 'يا شباب! حصلناها.. هذي هي الدلة!'),
        set('aftan', { pose: 'st', frame: 6 }), set('tokhm', { pose: 'st', frame: 1 }),
        say('tokhm', 'كفو يا عفتان! 😈'),
        set('aftan', { pose: 'idle' }), set('tokhm', { pose: 'idle' }), set('khu', { pose: 'st', frame: 2 }), ['sfx', 'pair'],
        say('khu', 'هاهاها! الحين نقدر نتحكم فيهم كلهم!'),
        set('khu', { frame: 4 }),
        say('tokhm', 'يلا نرجع المجلس.. ونخليهم خدم عندنا!')
      ]
    }, {
      stage: 'majlis', table: true, actors: household(sit).concat([ACT('aftan', 1500, { face: -1 }), ACT('tokhm', 1620, { face: -1, s: 1.1 }), ACT('khu', 1750, { face: -1, s: 1.2 })]),
      beats: [
        go([['aftan', 640, 300], ['tokhm', 800, 300], ['khu', 660, 250]], false),
        ['wait', 1.2],
        set(['solar', 'bushafi', 'rose', 'ember', 'alba', 'ai'], { pose: 'idle' }),
        ['wait', 0.9],
        set(all, { pose: 'idle' }),
        say('rose', 'منو انتو؟!'),
        say('solar', 'هييي! هذي دلتنا!'),
        say('bushafi', 'شتسوون في مجلسنا؟'),
        set('khu', { pose: 'st', frame: 2, face: -1, y: 650 }),
        say('khu', 'أخيراً.. بنقدر عليكم!'),
        set('khu', { frame: 4 }), ['wait', 0.5],
        ['strike', 'khu'],
        set(all, { stone: true, pose: 'idle' }),
        ['wait', 1],
        set('khu', { frame: 7 }),
        say('khu', 'هاهاها! وداعاً.. ما في يلسة في البيت يمّه!'),
        set(['aftan', 'tokhm', 'khu'], { pose: 'idle', face: 1 }),
        go([['aftan', 1600, 520], ['tokhm', 1700, 480], ['khu', 1760, 420]]),
        ['wait', 0.8],
        set(all.filter(k => k !== 'rose'), { stone: false, red: true }), set('rose', { stone: false }), ['sfx', 'boom'], ['shake', 0.6],
        say('bushafi', 'هااااااا!!'),
        say('feast', 'غررررر!'),
        go(all.filter(k => k !== 'rose').map((k, i) => [k, k === 'solar' ? -200 : i % 2 ? -220 : 1500, 560])),
        set('rose', { face: -1 }),
        go([['rose', 640, 200]]),
        say('rose', 'يمّه! عيونهم صارت حمرا!'),
        say('rose', 'لازم أنقذهم.. لازم أنقذ أهلي! أنا الحين شنو أسوي؟')
      ]
    }];
  }

  // قبل المعركة: اللاعب في الساحة والخصم المسحور يدخل عليه
  function meetScene(c, me) {
    const boss = !!c.boss;
    return {
      stage: c.stage, actors: [ACT(me, 360, { face: 1 }), ACT(c.foe, 1500, { face: -1, red: !boss, s: boss ? 1.15 : 1.05 })],
      beats: [
        go([[c.foe, 900, 380]]),
        say(c.foe, c.shout),
        say(me, c.hello)
      ].concat(c.foe === 'khu' ? [['title', '⚠ إذا طق الأرض.. اقفز!', 2.4]] : [])
    };
  }
  /* الزعيم الأخير: يهدد، ياخذ الدلة، ويستمد منها القوة */
  function bossScene(c, me) {
    return {
      stage: c.stage, table: true, dallah: 'table', actors: [ACT(me, 300, { face: 1 }), ACT(c.foe, 1500, { face: -1, s: 1.15 })],
      beats: [
        ['music', null],
        go([[c.foe, 920, 330]]),
        say(c.foe, 'أنت ما تقدر تهزمني!'),
        say(me, 'أنت اللي ما راح تهزمني.. وراح أسترجع دلة مجلسنا!'),
        say(c.foe, 'ما راح تقدر أبداً.. والحين بتشوف!'),
        go([[c.foe, 750, 160]]),
        set(c.foe, { face: -1, pose: 'st', frame: 3 }), ['dallah', null], ['sfx', 'pair'], ['wait', 0.8],
        set(c.foe, { frame: 4, aura: 1 }), ['sfx', 'super'], ['music', 'boss_final1'], ['wait', 1.8],
        ['title', '⚠ إذا طق الأرض.. اقفز!', 2.2]
      ]
    };
  }
  /* بعد ما تغلبه أول مرة: الدلة تسودّ وتهتز ويتحوّل لذروة قوته */
  function transformScene(c, me) {
    return {
      stage: c.stage, table: true, dallah: null, actors: [ACT(me, 340, { face: 1 }), ACT(c.foe, 860, { face: -1, s: 1.15, pose: 'hurt', frame: 4 })],
      beats: [
        ['music', null], ['wait', 1],
        set(c.foe, { pose: 'idle' }),
        say(c.foe, 'هاهاها.. تحسب إنك فزت؟'),
        set(c.foe, { pose: 'st', frame: 4 }), ['sfx', 'pair'],
        say(c.foe, 'راح تشوف شي عمرك ما شفته!'),
        set(c.foe, { pose: 'idle', orb: true }), ['sfx', 'boom'], ['shake', 1.2], ['wait', 1.8],
        set(c.foe, { aura: 2, red: true }), ['music', 'boss_final2'], ['burst', c.foe], ['wait', 1],
        say(c.foe, 'هذي قوة الدلة السودا.. الحين خلصت!'),
        say(me, 'مهما صرت قوي.. الدلة بترجع لمجلسنا!'),
        ['title', 'المرحلة الأخيرة ⚡', 2]
      ]
    };
  }

  // بعد الفوز: المسحور يصحى
  function wakeScene(c) {
    return {
      stage: c.stage, actors: [ACT(c.me, 380, { face: 1 }), ACT(c.foe, 860, { face: -1, pose: 'hurt', frame: 4 })],
      beats: [
        ['wait', 0.9],
        set(c.foe, { pose: 'sit' }), ['wait', 0.5],
        say(c.foe, c.wake),
        say(c.me, c.explain),
        set(c.foe, { pose: 'idle' }),
        say(c.foe, c.go),
        set(c.foe, { face: 1 }),
        go([[c.foe, 1500, 520]])
      ]
    };
  }
  function freeScene() {
    return {
      stage: 'primary_religious_institute', actors: household({}),
      beats: [
        ['wait', 0.6],
        say('bushafi', 'كفو عليكم كلكم! بس الدلة للحين عندهم.'),
        say('rose', 'لازم نرجعها!'),
        say('bushafi', 'راحوا يتخشّون في بيتنا.. المطبخ، والصالة، والمجلس.'),
        ['title', 'المعركة الأخيرة', 2.4]
      ]
    };
  }
  function downScene(c, me, line) {   // الشرير طاح
    return {
      stage: c.stage, actors: [ACT(me, 380, { face: 1 }), ACT(c.foe, 880, { face: -1, pose: 'hurt', frame: 4 })],
      beats: [['wait', 0.9], say(c.foe, line), say(me, 'باقي الدلة.. وما بوقف!')]
    };
  }
  function endScene(me) {
    const crowd = household({}).filter(a => a.k !== me);
    crowd.forEach(a => { a.x += a.x < 640 ? -700 : 700; });
    const home = household({});
    return {
      stage: 'majlis', table: true, dallah: null, actors: [ACT(me, 430, { face: 1, s: 1 }), ACT('khu', 880, { face: -1, pose: 'hurt', frame: 4, s: 1.15 })].concat(crowd),
      beats: [
        ['wait', 0.8],
        say('khu', 'آآخ.. خلاص! خذوا دلتكم، ما نعيدها!'),
        ['dallah', 'table'], ['sfx', 'pair'],
        set('khu', { face: 1 }), go([['khu', 1600, 340]]),
        say(me, 'رجعت الدلة!'),
        go(crowd.map(a => [a.k, home.find(h => h.k === a.k).x, 620])),
        set(HEROES.filter(k => k !== me && k !== 'rose'), { pose: 'sit' }),
        say('rose', 'أنا اللي بديت أنقذكم!'),
        say('bushafi', 'كفو يا جوجو.. انتي بطلة القصة.'),
        say('bushafi', 'والله خوش قهوة! ☕'),
        ['title', 'النهاية 🎉', 3.2], ['title', 'انفتحوا لك الأشرار الثلاثة 🔓', 3]
      ]
    };
  }

  // مشاهد قبل المعركة رقم i
  function before(i) {
    const c = CHAPTERS[i], list = [];
    if (i === 0) list.push(...introScene());
    else if (i < FIRST_BOSS) list.push(wakeScene(CHAPTERS[i - 1]));
    else if (i === FIRST_BOSS) list.push(wakeScene(CHAPTERS[i - 1]), freeScene());
    else if (i === FIRST_BOSS + 1) list.push(downScene(CHAPTERS[i - 1], hero, 'آآخ.. خلاص! بس تخم شربتي ما بيرحمك!'));
    else list.push(downScene(CHAPTERS[i - 1], hero, 'طحت!.. بس خو السره ينطرك في المجلس!'));
    return list;
  }

  /* ---------- مشغّل المشهد ---------- */
  let app = null, ch = 0, ph = 1, hero = null, queue = [], after = null;   // ph: مرحلة الزعيم الأخير
  let sc = null, bi = 0, waiting = null, fx = null, caption = null, shake = 0, clock = 0;
  const el = () => $('#s-story');

  function play(scenes, done) {
    queue = scenes.slice(); after = done; app.showStory(); nextScene();
  }
  function nextScene() {
    hideTalk(); caption = null; $('#stTitle').hidden = true; fx = null; shake = 0; waiting = null;
    const s = queue.shift();
    if (!s) { sc = null; const f = after; after = null; if (f) f(); return; }
    sc = { stage: D.stages.find(x => x.id === s.stage), actors: s.actors, beats: s.beats, table: s.table, dallah: s.dallah || null };
    bi = 0; run();
  }
  const actor = k => sc.actors.find(a => a.k === k);
  function run() {
    while (sc && !waiting) {
      const b = sc.beats[bi++];
      if (!b) { nextScene(); return; }
      apply(b, false);
    }
  }
  function apply(b, skipping) {
    switch (b[0]) {
      case 'say': if (skipping) return; showTalk(b[1], b[2]); waiting = { type: 'say', age: 0 }; break;
      case 'go': {
        b[1].forEach(([k, x, speed]) => { const a = actor(k); if (!a) return; if (skipping) { a.x = x; a.tx = undefined; return; } a.tx = x; a.speed = speed; a.face = x > a.x ? 1 : -1; a.pose = 'walk'; });
        if (b[2] && !skipping) waiting = { type: 'go', keys: b[1].map(m => m[0]) };
        break;
      }
      case 'set': b[1].forEach(k => { const a = actor(k); if (a) { Object.assign(a, b[2]); if (b[2].pose) a.tx = undefined; } }); break;
      case 'wait': if (!skipping) waiting = { type: 'wait', left: b[1] }; break;
      case 'sfx': if (!skipping) A.play(b[1]); break;
      case 'shake': if (!skipping) shake = b[1]; break;
      case 'dallah': sc.dallah = b[1]; break;
      case 'music': A.music(b[1]); break;
      case 'burst': if (!skipping) { fx = { t: 0, k: b[1], burst: true }; shake = 0.9; A.play('boom_big'); A.play('zap'); waiting = { type: 'wait', left: 1.1 }; } break;
      case 'strike': if (!skipping) { fx = { t: 0, k: b[1] }; shake = 0.7; A.play('boom_big'); A.play('crescent'); waiting = { type: 'wait', left: 1.1 }; } break;
      case 'title': if (!skipping) { $('#stTitle').textContent = b[1]; $('#stTitle').hidden = false; waiting = { type: 'title', left: b[2] }; } break;
    }
  }
  function done() { waiting = null; hideTalk(); $('#stTitle').hidden = true; run(); }
  function showTalk(k, text) {
    const a = actor(k), id = a ? a.id : k;
    $('#stFace').src = `img/chars/${id}_portrait.webp`; $('#stName').textContent = nm(id); $('#stText').textContent = text;
    el().style.setProperty('--acc', R.COL[id]); $('#stTalk').hidden = false; $('#stFace').classList.toggle('red', !!(a && a.red));
    A.play('move');
    if (a && (a.pose === 'idle' || a.pose === 'sit')) a.talk = 0.6;
  }
  function hideTalk() { const t = $('#stTalk'); if (t) t.hidden = true; }
  // لمسة / زر: يكمل الحوار، أو يسرّع الحركة
  function advance() {
    if (!sc || !waiting) return;
    if (waiting.type === 'say') { if (waiting.age < 0.25) return; done(); return; }
    if (waiting.type === 'go') { waiting.keys.forEach(k => { const a = actor(k); if (a && a.tx !== undefined) { a.x = a.tx; a.tx = undefined; a.pose = 'idle'; } }); done(); return; }
    if (waiting.type === 'title') done(); else if (waiting.type === 'wait') waiting.left = 0;
  }
  // تخطي كل المشاهد لين المعركة
  function skip() {
    if (!sc) return;
    queue = []; hideTalk(); $('#stTitle').hidden = true; waiting = null; nextScene();
  }

  /* ---------- الرسم ---------- */
  // كل رسمة نحتاجها بالمشهد ننسخها مرة وحدة بلوحة صغيرة، عشان ما تظل ١٤ صورة كبيرة بذاكرة الجوال
  let cells = {};
  function cell(id, frame, ice) {
    const key = id + ':' + frame + (ice ? ':ice' : ''); if (cells[key]) return cells[key];
    const im = R.atlas[id]; if (!im || !im.naturalWidth) return null;
    if (Math.floor(frame / 4) * 384 + 384 > im.naturalHeight) frame = 0;
    const cw = im.naturalWidth / 4, c = document.createElement('canvas'); c.width = cw; c.height = 384;
    const g = c.getContext('2d'); g.drawImage(im, (frame % 4) * cw, Math.floor(frame / 4) * 384, cw, 384, 0, 0, cw, 384);
    if (ice) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(120,200,255,.6)'; g.fillRect(0, 0, cw, 384); }   // متجمّد
    // نسخة فاضية ما نحفظها أبداً (كانت تخلي الشخصية مختفية طول القصة): نرسم من الصورة الأصلية
    if (R.isBlank(c, 0, 0, cw, 384)) return { atlas: im, width: cw, sx: (frame % 4) * cw, sy: Math.floor(frame / 4) * 384 };
    return cells[key] = c;
  }
  let blackPot = null;
  function drawOrb(ctx, a) {   // الدلة مسودّة وتهتز فوق الزعيم
    if (!dallahImg || !dallahImg.naturalWidth) return;
    if (!blackPot) {
      blackPot = document.createElement('canvas'); blackPot.width = dallahImg.naturalWidth; blackPot.height = dallahImg.naturalHeight;
      const g = blackPot.getContext('2d'); g.drawImage(dallahImg, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(14,0,26,.86)'; g.fillRect(0, 0, blackPot.width, blackPot.height);
    }
    const x = a.x + a.face * 190 * a.s + (Math.random() - 0.5) * 9, y = a.y - 270 * a.s + (Math.random() - 0.5) * 9;
    const r = 105 + Math.sin(clock * 12) * 14, g = ctx.createRadialGradient(x, y, 6, x, y, r);
    g.addColorStop(0, 'rgba(255,40,90,.95)'); g.addColorStop(0.5, 'rgba(130,20,200,.6)'); g.addColorStop(1, 'rgba(60,0,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.drawImage(blackPot, x - 48, y - 58, 96, 112);
    // خيوط الطاقة من الدلة لجسمه
    ctx.save(); ctx.strokeStyle = '#d98cff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 220, y + 90, a.x + (Math.random() - 0.5) * 70, a.y - (90 + Math.random() * 120) * a.s); ctx.stroke(); }
    ctx.restore();
  }
  function drawActor(ctx, a) {
    const s = a.s * (D.chars[a.id].size || 1);
    if (a.aura) R.drawAura(ctx, a.aura, a.x, a.y, s, false);
    drawBody(ctx, a);
    if (a.aura) R.drawAura(ctx, a.aura, a.x, a.y, s, true);
    if (a.orb) drawOrb(ctx, a);
  }
  function drawBody(ctx, a) {
    if (a.x < -180 || a.x > 1460) return;
    const s = a.s * (D.chars[a.id].size || 1), anims = D.chars[a.id].anims, moving = a.pose === 'walk';
    ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(a.x, a.y + 4, 68 * s, 12 * s, 0, 0, 7); ctx.fill(); ctx.restore();
    if (a.red) { ctx.save(); ctx.globalAlpha = 0.3 + 0.12 * Math.sin(clock * 6 + a.t); ctx.fillStyle = '#ff1a1a'; ctx.beginPath(); ctx.ellipse(a.x, a.y + 4, 90 * s, 17 * s, 0, 0, 7); ctx.fill(); ctx.restore(); }
    if (a.pose === 'hurt') {
      const im = R.hurt[a.id]; if (im && im.naturalWidth) { ctx.save(); ctx.translate(a.x, a.y + 6); ctx.scale(a.face, 1); ctx.drawImage(im, a.frame * 512, 0, 512, 384, -256 * s, -350 * s, 512 * s, 384 * s); ctx.restore(); }
      return;
    }
    const breath = a.stone ? 1 : 1 + 0.014 * Math.sin((clock + a.t) * 3.4);
    // الشرير وهو ماسك الدلة (رسمات القصة)
    const strip = strips[a.id];
    let storyFrame = a.pose === 'st' ? a.frame : moving && a.walkFrame !== undefined ? a.walkFrame : null;
    if (storyFrame !== null && strip && strip.naturalWidth) {
      ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.face, breath); ctx.drawImage(strip, (storyFrame % 4) * 512, Math.floor(storyFrame / 4) * 384, 512, 384, -168 * s, -326 * s, 512 * s, 384 * s); ctx.restore(); return;
    }
    let frame = +anims.idle.frames[0], sq = breath, bob = 0;
    if (moving) frame = +R.gait(a.id, a.speed > 420 ? 'run' : 'walk', clock + a.t).frame;
    else if (a.pose === 'sit') { frame = 14; sq = breath; }
    if (a.talk > 0) bob = Math.abs(Math.sin(a.talk * 14)) * 7;
    const c = cell(a.id, frame, a.stone); if (!c) return;
    ctx.save(); ctx.translate(a.x, a.y - bob); ctx.scale(a.face, a.stone ? 1 : sq); const dx = -(c.width === 384 ? 170 : 168) * s;
    if (c.atlas) ctx.drawImage(c.atlas, c.sx, c.sy, c.width, 384, dx, -326 * s, c.width * s, 384 * s); else ctx.drawImage(c, dx, -326 * s, c.width * s, 384 * s);
    ctx.restore();
    if (a.red && !a.stone) R.drawEyes(ctx, a.id, frame, a.x, a.y - bob, s, a.face, sq);
  }
  function drawTable(ctx) {
    const x = 640, y = 612;
    ctx.save();
    ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(x, y + 4, 70, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#4a2a14'; ctx.fillRect(x - 44, y - 34, 8, 36); ctx.fillRect(x + 36, y - 34, 8, 36);
    ctx.fillStyle = '#7a4a22'; ctx.strokeStyle = '#2c1606'; ctx.lineWidth = 3; ctx.beginPath(); ctx.rect(x - 58, y - 46, 116, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9a63c'; ctx.fillRect(x - 54, y - 42, 108, 3);
    ctx.restore();
    if (sc.dallah === 'table' && dallahImg && dallahImg.naturalWidth) {
      const g = ctx.createRadialGradient(x, y - 86, 4, x, y - 86, 80); g.addColorStop(0, `rgba(255,220,110,${0.35 + 0.15 * Math.sin(clock * 3)})`); g.addColorStop(1, 'rgba(255,200,60,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 80, y - 166, 160, 160);
      ctx.drawImage(dallahImg, x - 36, y - 128, 72, 84);
    }
  }
  function drawStrike(ctx) {
    const a = actor(fx.k); if (!a) return;
    const x = a.x + a.face * 70, y = a.y - 270 * a.s, p = Math.min(1, fx.t / 1.1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - p;
    for (let i = 0; i < 16; i++) {
      const an = i * Math.PI / 8 + fx.t * 2, len = 1500 * Math.min(1, p * 3);
      ctx.strokeStyle = fx.burst ? (i % 2 ? '#c13cff' : '#ff3355') : i % 2 ? '#8fe8ff' : '#fff'; ctx.lineWidth = i % 2 ? 22 : 9; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * len, y + Math.sin(an) * len); ctx.stroke();
    }
    for (let i = 0; i < 3; i++) { const r = Math.max(0, p - i * 0.16) * 900; ctx.strokeStyle = fx.burst ? '#ff5a7a' : '#bdf3ff'; ctx.lineWidth = 14 * (1 - p) + 2; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - fx.t * 2.4); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1280, 720); ctx.restore();
  }
  function tick(ctx, dt) {
    if (!sc) return;
    clock += dt;
    sc.actors.forEach(a => {
      if (a.talk > 0) a.talk -= dt;
      if (a.tx === undefined) return;
      const d = a.tx - a.x, step = a.speed * dt;
      if (Math.abs(d) <= step) { a.x = a.tx; a.tx = undefined; a.pose = 'idle'; } else a.x += Math.sign(d) * step;
    });
    if (waiting) {
      if (waiting.type === 'say') waiting.age += dt;
      else if (waiting.type === 'go') { if (waiting.keys.every(k => { const a = actor(k); return !a || a.tx === undefined; })) done(); }
      else { waiting.left -= dt; if (waiting.left <= 0) done(); }
      if (!sc) return;
    }
    if (fx) { fx.t += dt; if (fx.t > 1.1) fx = null; }
    shake = Math.max(0, shake - dt);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 18 * shake, (Math.random() - 0.5) * 18 * shake);
    R.drawStage(ctx, sc.stage, 192);
    if (sc.actors.some(a => a.orb || a.aura > 1)) { ctx.fillStyle = 'rgba(18,0,32,.55)'; ctx.fillRect(-20, -20, 1320, 760); }   // الدنيا تظلم وقت التحوّل
    const list = sc.actors.slice().sort((a, b) => a.y - b.y);
    let tableDrawn = !sc.table;
    for (const a of list) { if (!tableDrawn && a.y > 612) { drawTable(ctx); tableDrawn = true; } drawActor(ctx, a); }
    if (!tableDrawn) drawTable(ctx);
    if (fx) drawStrike(ctx);
    ctx.restore();
  }

  /* ---------- سير القصة ---------- */
  function enter(i) {
    ch = i; save();
    const c = CHAPTERS[i];
    if (c.foe === 'khu' && ph === 2 && hero) { play([transformScene(c, hero)], () => fight(i)); return; }
    A.music(i >= FIRST_BOSS ? 'round3' : 'select');
    play(before(i), () => {
      if (i === FIRST_BOSS || (c.boss && !hero)) { app.pickHero(); return; }
      meet(i);
    });
  }
  function meet(i) {
    const c = CHAPTERS[i], me = c.me === 'pick' ? hero : c.me;
    play([c.foe === 'khu' ? bossScene(c, me) : meetScene(c, me)], () => fight(i));
  }
  function fight(i) {
    const c = CHAPTERS[i], me = c.me === 'pick' ? hero : c.me, base = app.difficulty(), order = ['easy', 'normal', 'hard'];
    if (c.foe === 'khu') {   // الزعيم الأخير على مرحلتين، كل مرحلة جولة
      app.startFight({
        p1: { id: me, human: true },
        p2: { id: c.foe, human: false, aura: ph, red: ph === 2, tough: ph === 2 ? 0.6 : c.boss.tough, power: ph === 2 ? 1.25 : c.boss.power },
        stage: D.stages.findIndex(s => s.id === c.stage),
        difficulty: ph === 2 ? order[Math.min(2, order.indexOf(base) + 1)] : base,
        rounds: 1, music: ph === 2 ? 'boss_final2' : 'boss_final1',
        label: `القصة — الزعيم الأخير، المرحلة ${ph} من 2`
      });
      return;
    }
    app.startFight({
      p1: { id: me, human: true },
      p2: c.boss ? { id: c.foe, human: false, tough: c.boss.tough, power: c.boss.power } : { id: c.foe, human: false, red: true },
      stage: D.stages.findIndex(s => s.id === c.stage),
      difficulty: i < 3 ? order[Math.max(0, order.indexOf(base) - 1)] : base,
      rounds: c.boss ? CFG.roundsToWin : 1,
      label: c.boss ? `القصة — المعركة الأخيرة ${i - FIRST_BOSS + 1} من 3` : `القصة — المعركة ${i + 1} من ${CHAPTERS.length}`
    });
  }

  window.MajlisStory = {
    CHAPTERS,
    init(a) {
      app = a;
      // اللي قطع شوط بالقصة قبل ما يصير القفل: نفتح له اللي حرّرهم
      const s = load(); if (s) window.MajlisUnlock.add(CHAPTERS.slice(0, s.ch).filter(c => !c.boss).flatMap(c => [c.me, c.foe]));
    },
    saved: load,
    start(resume) {
      loadArt();
      const s = resume && load();
      hero = s ? s.hero : null; ph = s && s.ph === 2 ? 2 : 1;
      if (!s) clear();
      enter(s ? s.ch : 0);
    },
    picked(id) { hero = id; save(); meet(ch); },
    won() {
      const U = window.MajlisUnlock, c = CHAPTERS[ch];
      // كل معركة تكسبها تفتح اللي لعبت فيه واللي حرّرته؛ الأشرار ينفتحون بعد آخر واحد
      if (ch >= CHAPTERS.length - 1) {
        if (ph === 1) { ph = 2; save(); play([transformScene(c, hero)], () => fight(ch)); return; }
        const fresh = U.add(U.VILLAINS); clear(); A.music('result'); play([endScene(hero)], () => app.toMenu()); if (fresh.length) app.unlocked(fresh); return;
      }
      const fresh = c.boss ? [] : U.add([c.me, c.foe]);
      ph = 1; enter(ch + 1); if (fresh.length) app.unlocked(fresh);
    },
    retry() { fight(ch); },
    get chapter() { return ch; },
    advance, skip, tick,
    stop() { cells = {}; sc = null; queue = []; after = null; waiting = null; hideTalk(); const t = $('#stTitle'); if (t) t.hidden = true; }
  };
})();
