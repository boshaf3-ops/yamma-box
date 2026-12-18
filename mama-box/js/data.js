'use strict';
/* ===== بيانات اللعبة: المراحل والأعداء والبوسات والضبط ===== */
const W = 1280, H = 720, YMIN = 455, YMAX = 630;

// ضبط عام سهل التعديل
const TUNE = {
  heroHeight: 200,        // ارتفاع البطل على الشاشة بالبكسل (الوقوف)
  giantScale: 1.2,        // تكبير العملاق
  walkSpeed: 330, runSpeed: 1.35, giantSpeed: 200,
  jumpV: 430, gravity: 1120,
  hearts: 4, lives: 3,
  formSeconds: 25, formHits: 3,
  ultCoins: 20,
  ultSpeed: 0.8,         // سرعة تسلسل نبضة النجوم (أقل = أسرع)
  atkSpeed: 0.85,        // سرعة الضربات (أقل = أسرع)           // عملات الشحن لنبضة النجوم
  comboWindow: 0.9,
  maxAttackersSolo: 2, maxAttackersDuo: 3,
  bossArmor: 0.6,         // البوس يستقبل ٦٠٪ من الضرر خارج وقت التعب
};

const LEVELS = [
  { n: 'غرفة النوم', boss: null, props: ['laundry', 'toybox', 'crate'],
    waves: [['dust', 'dust'], ['dust', 'dust', 'dust'], ['dust', 'dust', 'sock', 'dust']] },
  { n: 'الحمّام', boss: 'slimeBoss', bossName: 'أبو وسخ', habit: '🧼 رذاذ الصابون', props: ['laundry', 'vase', 'crate'],
    waves: [['slime', 'slime', 'dust'], ['slime', 'slime', 'slime', 'sock'], ['slime', 'slime']] },
  { n: 'المطبخ', boss: null, props: ['fruitbasket', 'crate', 'vase'],
    waves: [['pan', 'pan'], ['pan', 'pan', 'cat'], ['pan', 'pan', 'sock', 'cat']] },
  { n: 'داخل الثلاجة', boss: 'wormBoss', bossName: 'الدودة الطماعة', habit: '🪥 ضربة فرشاة الأسنان', props: ['crate', 'toybox', 'crate'],
    waves: [['ice', 'ice', 'ice'], ['ice', 'ice', 'ice', 'cat'], ['ice', 'ice']] },
  { n: 'غرفة المعيشة', boss: null, props: ['pillow', 'vase', 'crate'],
    waves: [['dust', 'dust', 'dust', 'sock'], ['dust', 'dust', 'dust', 'dust'], ['sock', 'sock', 'dust', 'dust', 'cat']] },
  { n: 'داخل التلفاز', boss: 'tvBoss', bossName: 'شاشوش', habit: '⏹️ زر التجميد', props: ['crate', 'toybox', 'crate'],
    waves: [['pixel', 'pixel', 'pixel'], ['pixel', 'pixel', 'pixel', 'sock'], ['pixel', 'pixel']] },
  { n: 'الدرج', boss: null, props: ['vase', 'crate', 'pillow'],
    waves: [['sock', 'sock', 'sock'], ['sock', 'sock', 'cat', 'dust'], ['sock', 'sock', 'sock', 'cat', 'cat']] },
  { n: 'الحوش', boss: 'angerBoss', bossName: 'زعلان', habit: '💬 درع الكلمات الطيبة', props: ['vase', 'laundry', 'crate'],
    waves: [['thorn', 'thorn', 'thorn'], ['thorn', 'thorn', 'thorn', 'cat'], ['thorn', 'thorn']] },
  { n: 'سطح المنزل', boss: 'king', bossName: 'الملك بعدين', habit: '', props: ['crate', 'vase', 'toybox'],
    waves: [['pixel', 'pixel', 'thorn', 'thorn'], ['sock', 'cat', 'dust', 'slime', 'ice'], ['dust', 'pixel']] },
];
const KEYICONS = ['🧼', '🪥', '⏹️', '💬'];
const HABIT_NAMES = ['رذاذ الصابون', 'ضربة فرشاة الأسنان', 'زر التجميد', 'درع الكلمات الطيبة'];

// أنواع الأعداء. h = ارتفاعهم بالشاشة، wind = زمن التجهيز قبل الضربة (يظهر للاعب)، reach = مدى الضربة
const ENEMY = {
  dust:  { h: 112, hp: 3, spd: 70,  reach: 86,  wind: 0.55, rec: 0.35, kind: 'melee' },
  sock:  { h: 135, hp: 4, spd: 90,  reach: 104, wind: 0.50, rec: 0.35, kind: 'melee' },
  cat:   { h: 117, hp: 5, spd: 108, reach: 150, wind: 0.42, rec: 0.45, kind: 'lunge' },
  slime: { h: 104, hp: 4, spd: 55,  reach: 92,  wind: 0.60, rec: 0.40, kind: 'melee' },
  pan:   { h: 120, hp: 4, spd: 66,  reach: 104, wind: 0.55, rec: 0.40, kind: 'swing' },
  ice:   { h: 110, hp: 3, spd: 60,  reach: 380, wind: 0.60, rec: 0.50, kind: 'shard' },
  pixel: { h: 119, hp: 3, spd: 78,  reach: 92,  wind: 0.50, rec: 0.35, kind: 'blink' },
  thorn: { h: 123, hp: 4, spd: 62,  reach: 100, wind: 0.65, rec: 0.45, kind: 'burst' },
};

// البوسات: ثلاث ضربات تتكرر، والصورة تبدّل بين attack و attack2
const BOSS = {
  slimeBoss: { h: 277, moves: ['slam', 'fan', 'traps'], fan: { n: 3, col: '#8a5a32', col2: '#c89a62' } },
  wormBoss:  { h: 261, moves: ['slam', 'fan', 'summon'], fan: { n: 5, col: '#ff6fa8', col2: '#ffd1e4' } },
  tvBoss:    { h: 298, moves: ['beam', 'traps', 'fan'], fan: { n: 4, col: '#58f4ff', col2: '#d9ffff' } },
  angerBoss: { h: 283, moves: ['traps', 'slam', 'fan'], fan: { n: 4, col: '#ff6a3a', col2: '#ffd17a' } },
  king:      { h: 305, moves: ['slam', 'traps', 'summon', 'fan'], fan: { n: 5, col: '#b377ff', col2: '#f0dcff' } },
};

const HEROES = {
  shafi:  { name: 'شافع', fx: 'red',   portrait: 'shafi' },
  khaled: { name: 'خالد', fx: 'green', portrait: 'khaled' },
};

// مفاتيح اللعب
const KEYS = [
  { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', attack: 'KeyA', jump: 'KeyS', roll: 'KeyD', special: 'KeyF', ult: 'KeyG' },
  { left: 'KeyJ', right: 'KeyL', up: 'KeyI', down: 'KeyK', attack: 'KeyU', jump: 'KeyO', roll: 'KeyP', special: 'KeyY', ult: 'KeyH' },
];

// أماكن الصناديق في كل غرفة (x, y)، موزعة على خط الجدار وعلى الأرض الأمامية بعيداً عن مداخل الأعداء
const PROP_SPOTS = [
  [[300, 478], [560, 612], [820, 480], [1010, 600]],
  [[240, 606], [470, 480], [720, 614], [960, 484], [1120, 596]],
  [[330, 484], [610, 610], [880, 486], [1040, 612]],
];
