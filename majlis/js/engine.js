/* المجلس فايتر — محرك القتال (بدون أي اعتماد خارجي، يعمل في المتصفح وفي Node للاختبار)
   خطوة ثابتة 1/60 ثانية. كل مقاتل يستقبل «إدخال» بنفس الشكل سواء كان لاعباً أو كمبيوتر. */
(function (root) {
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WORLD = 1664, VIEW = 1280, STEP = 1 / 60;
const MAX_GAP = 1000, EDGE = 140;   // أبعد مسافة بين المقاتلين، وأقل بُعد عن حافة الشاشة (محد يطلع برا الصورة)
// سرعة البوكس والرفسة على سرعة الضغط: TAP_REF ÷ الوقت بين ضغطتين (من 1 العادي إلى TAP_MAX)
const TAP_REF = 0.34, TAP_MAX = 2.5, TAP_GAP = 0.5;
const COMBO_WINDOW = 0.8;   // المهلة بين □ و ✕ عشان يطلع الكومبو
const EDGES = ['pcross', 'pcircle', 'psquare', 'ptriangle', 'pcombo', 'pup', 'pleft', 'pright'];

/* ---------- جولة تكسير السيارة ---------- */
// السيارة بنص الساحة، واللاعب يضربها من اليمين واليسار، ويقدر يقفز فوقها ويمشي عليها.
// zoom: المشهد يصغر بهالجولة (السيارة أطول من اللاعبين). edge: حدود مشي اللاعب فيها.
// scale: تكبير رسمة السيارة (إطارها 384×256). anchor: نقطة التثبيت (نص الإطار، وسطر العجلات). drop: نزول العجلات تحت خط الأرض.
// stages: نسبة الضرر اللي يطلع عندها كل رسم (من 1 إلى 13)، و100% = الانفجار (14) وبعده الهيكل المحروق (15).
// sideNeed: لازم تنضرب كل جهة بهالنسبة بالأول، بعدين أي مكان يحسب.
// profile: أعلى السيارة (مكان بالإطار، ارتفاعه) عشان اللاعب يوقف عليها.
const CAR = { hp: 1800, center: 832, scale: 2.5, anchorX: 192, anchorY: 239, drop: 36, margin: 46, zoom: 0.75, edge: [20, 1644], time: 180, special: 1.25, sideNeed: 0.15,
  stages: [0.07, 0.14, 0.21, 0.28, 0.35, 0.42, 0.49, 0.56, 0.63, 0.70, 0.77, 0.84, 0.91],
  jumpVy: 1750, topJumpVy: 800, airSpeed: 500,
  profile: [[20, 139], [30, 119], [60, 108], [90, 102], [120, 84], [150, 60], [170, 48], [190, 44], [300, 44], [330, 53], [350, 85], [362, 100]],
  flat: [[20, 146], [60, 117], [100, 104], [140, 84], [170, 74], [300, 72], [340, 92], [362, 106]] };   // بعد ما يطيح السقف
// كل سيارة (js/cars.js) تاخذ القيم العامة فوق ومعها مقاسها وشكل سقفها؛ الناقص منها = السيارة الأولى
const carDefs = {};
function carDef(id) {
  const all = (root.MAJLIS_CARS && root.MAJLIS_CARS.list) || {}, key = all[id] ? id : 'tiggo';
  if (!carDefs[key]) {
    const d = Object.assign({}, CAR, all[key] || {}, { id: key, hp: (all[key] && all[key].hp) || CAR.hp });
    d.left = d.center + (d.profile[0][0] - d.anchorX) * d.scale; d.right = d.center + (d.profile[d.profile.length - 1][0] - d.anchorX) * d.scale;
    carDefs[key] = d;
  }
  return carDefs[key];
}
CAR.left = CAR.center + (CAR.profile[0][0] - CAR.anchorX) * CAR.scale;
CAR.right = CAR.center + (CAR.profile[CAR.profile.length - 1][0] - CAR.anchorX) * CAR.scale;
// ارتفاع سطح السيارة فوق خط الأرض عند x (صفر = برّا السيارة)
function carTop(x, stage, C) {
  C = C || CAR;
  if (x < C.left - C.margin || x > C.right + C.margin) return 0;
  const P = stage >= 13 ? C.flat : C.profile;
  const cx = clamp((x - C.center) / C.scale + C.anchorX, P[0][0], P[P.length - 1][0]);
  let i = 1; while (i < P.length - 1 && P[i][0] < cx) i++;
  const a = P[i - 1], b = P[i], y = a[1] + (b[1] - a[1]) * (cx - a[0]) / (b[0] - a[0]);
  return (C.anchorY - y) * C.scale - C.drop;
}

/* ---------- الضربات العادية (الأزمنة من ملف Animation Bible) ---------- */
const BASIC = {
  light: { anim: 'jab',         speed: 1, hit: [0.19], dmg: [6],  reach: 150, stun: 0.30, push: 24, hs: 0.03, gain: 8 },
  heavy: { anim: 'heavy_punch', speed: 1, hit: [0.36], dmg: [11], reach: 180, stun: 0.42, push: 52, hs: 0.065, gain: 10 },
  kick:  { anim: 'kick',        speed: 1, hit: [0.23], dmg: [9],  reach: 190, stun: 0.36, push: 40, hs: 0.045, gain: 9 },
  low:   { anim: 'low_kick',    speed: 1, hit: [0.23], dmg: [8],  reach: 195, stun: 0.36, push: 34, hs: 0.04, gain: 9 }
};
const AIR = {
  punch: { anim: 'air_punch', speed: 1.4, dmg: [8], reach: 140, from: 0.12, to: 0.36, stun: 0.34, push: 36, hs: 0.04, gain: 8 },
  kick:  { anim: 'air_kick',  speed: 1.4, dmg: [9], reach: 160, from: 0.12, to: 0.36, stun: 0.36, push: 40, hs: 0.045, gain: 8 }
};
// ضربات خاصة بمقاتل بدل العادية: سيف أسامة أطول وأقوى شوي
const OWN = { osama: { light: { anim: 'jab', speed: 1, hit: [0.19], dmg: [8], reach: 190, stun: 0.30, push: 24, hs: 0.035, gain: 8, blade: true } } };
/* ---------- الكومبو والسوبر لكل مقاتل (آخر إصابة فيها تطيّح الخصم) ---------- */
const FLAME_SPEED = 3200, FLAME_HOLD = 0.2, FLAME_JUMP = 110;
const stream = (fx, dmg, t, push, half, life) => ({ fx, reach: 1800, hit: [t], dmg: [dmg], stun: 0.45, push, stream: { half, life } });
const beam = (fx, reach, dmg, t, push) => ({ fx, reach, hit: [t], dmg: [dmg], stun: 0.45, push });
const shot = (kind, reach, dmg, speed, extra) => ({ fx: kind, reach, hit: [0.41], dmg: [dmg], stun: 0.42, push: 55, proj: Object.assign({ speed, kind }, extra || {}) });
const SPECIAL = {
  solar: { combo: shot('wave', 1800, 21, 1100), super: Object.assign(beam('bigbeam', 1800, 37, 0.60, 90), { full: true, hold: 0.8 }) },
  flash: { combo: beam('flash', 420, 19, 0.41, 50), super: beam('storm', 850, 38, 0.60, 80) },
  gamer: {
    combo: { fx: 'meteor', reach: 1000, hit: [0.32], dmg: [21], stun: 0.45, push: 40, meteor: true },
    super: { fx: 'meteor', reach: 1100, hit: [0.43, 0.70, 0.97], dmg: [12, 12, 12], stun: 0.42, push: 6, meteor: true }
  },
  ember: {
    combo: shot('orange', 1800, 20, 1600),           // سريعة وتوصل لآخر الساحة
    super: { fx: 'filament', reach: 1800, full: true, hit: [0.56, 0.66, 0.76, 0.86, 0.96], dmg: [7, 7, 7, 7, 7], stun: 0.3, push: 14 }
  },
  gale: {
    combo: shot('green', 580, 20, 980),
    super: { fx: 'wind', reach: 630, hit: [0.56, 0.72, 0.87], dmg: [12, 12, 13], stun: 0.34, push: 30, rush: [0.42, 0.80, 760] }
  },
  pixl: {
    combo: shot('glasses', 640, 20, 940),
    super: { fx: 'dash', reach: 720, hit: [], dmg: [30], stun: 0.5, push: 120, launch: 1.45, dash: { from: 0.43, to: 0.98, speed: 1200, range: 150 } }
  },
  alba: {
    combo: shot('ingot', 660, 22, 900),
    super: { fx: 'slab', reach: 900, hit: [0.72], dmg: [36], stun: 0.5, push: 100, proj: { speed: 1050, kind: 'slab', w: 95, top: 210 } }
  },
  ai: {
    combo: shot('bolt', 780, 20, 860, { ground: true }),
    super: { fx: 'aiburst', reach: 950, hit: [0.60], dmg: [36], stun: 0.5, push: 60, lock: 0.55 }
  },
  rose: { combo: shot('petals', 600, 20, 860), super: beam('pinkbeam', 770, 35, 0.60, 90) },
  // لهيب يمشي خط مستقيم لآخر الساحة: لازم تقفز أو تنزل راسك (الدفاع الواقف ما ينفع)
  feast: { combo: stream('fire', 21, 0.41, 60, 32, 0.46), super: stream('feastfire', 36, 0.60, 100, 46, 0.66) },
  // عمار: يقفز بالعجلة الأمامية / يدعس بالدراجة ويعبر الخصم
  ammar: {
    combo: { fx: 'wheel', reach: 250, min: 120, hit: [0.53], dmg: [22], stun: 0.45, push: 60, launch: 1.15, rush: [0.21, 0.52, 620] },
    super: { fx: 'bike', reach: 800, hit: [], dmg: [35], stun: 0.5, push: 110, launch: 1.4, dash: { from: 0.32, to: 0.74, speed: 1700, range: 175, through: true } }
  },
  // محمد بابكو: يرمي المرساة قوس / ناقلة بابكو تعبر الساحة (تنقفز)
  boku: {
    combo: { fx: 'anchor', reach: 900, hit: [0.43], dmg: [23], stun: 0.45, push: 60, proj: { speed: 0, kind: 'anchor', w: 85, top: 210, arc: { time: 0.8, g: 2200 } } },
    super: { fx: 'tanker', reach: 1800, hit: [0.46], dmg: [37], stun: 0.5, push: 130, launch: 1.35, armor: 0.6, proj: { speed: 760, kind: 'tanker', w: 260, top: 420, floor: true, pierce: true, back: 200 } }
  },
  // أسامة: ضربتين بالكاتانا / هلال برق يوصل لآخر الساحة
  osama: {
    combo: { fx: 'slash', reach: 240, min: 90, hit: [0.19, 0.44], dmg: [11, 12], stun: 0.45, push: 18, blade: true, rush: [0.02, 0.40, 520] },
    super: { fx: 'crescent', reach: 1800, hit: [0.39], dmg: [39], stun: 0.5, push: 110, launch: 1.3, proj: { speed: 1150, kind: 'crescent', w: 80, top: 230 } }
  },
  // بو شافع: أقلام من بوابة الآيباد / ليزر بنفسجي لآخر الساحة
  bushafi: { combo: shot('pencil', 1800, 20, 1300), super: Object.assign(beam('vlaser', 1800, 36, 0.64, 90), { full: true, hold: 0.7 }) },
  // ===== الأشرار =====
  aftan: { combo: shot('slashwave', 760, 17, 1150), super: { fx: 'hurricane', reach: 1800, hit: [0.55], dmg: [30], stun: 0.5, push: 110, launch: 1.3, proj: { speed: 900, kind: 'hurricane', w: 110, top: 260 } } },
  tokhm: {
    // يرمي غرشة «تخم شربتي»: تنكسر قدامه وتطلع منها موجة شربت سريعة
    combo: { fx: 'bottle', reach: 900, hit: [0.30], dmg: [21], stun: 0.46, push: 60, proj: { speed: 900, kind: 'sherbet', w: 60, top: 65, jar: { dist: 190, time: 0.2 } } },
    super: { fx: 'mahyawa', reach: 1800, hit: [0.46], dmg: [34], stun: 0.5, push: 120, launch: 1.3, proj: { speed: 1000, kind: 'mahyawa', w: 100, top: 230 } }
  },
  // الكومبو: انفجارات تمشي بالأرض لين توصل تحت الخصم. السوبر: زلزال يهز المكان، واللي على الأرض يروح ¾ دمه (fixed = ما تتغير بقوة الزعيم)
  khu: {
    combo: { fx: 'trail', reach: 1800, hit: [0.40], dmg: [25], stun: 0.48, push: 80, launch: 1.2, trail: { step: 105, every: 0.075, warn: 0.25 } },
    super: { fx: 'quake', reach: 1800, hit: [0.92], dmg: [75], fixed: true, stun: 0.55, push: 90, launch: 1.45, quake: true, armor: 0.9 }
  }
};
/* نقطة خروج الطاقة من اليد/الفم (بيكسل داخل الإطار 384×384 نسبةً لمرجع القدمين) */
const MUZZLE = { solar: [60, -118], flash: [55, -150], gamer: [55, -110], ember: [70, -118], gale: [70, -118],
  pixl: [65, -135], alba: [70, -150], ai: [75, -120], rose: [65, -100], feast: [30, -205], ammar: [70, -110], boku: [30, -180], osama: [90, -112],
  bushafi: [100, -170], aftan: [85, -140], tokhm: [135, -150], khu: [70, -80] };

const IN0 = { left: 0, right: 0, up: 0, down: 0, cross: 0, circle: 0, square: 0, triangle: 0, pcross: 0, pcircle: 0, psquare: 0, ptriangle: 0, pup: 0, pcombo: 0, pleft: 0, pright: 0, run: 0, analog: 0, lean: 0 };
// صوب النطة: ميلان العصا وهي مرفوعة (حتى لو خفيف)، وإلا السهم
const jumpDir = inp => inp.lean || (inp.right ? 1 : 0) - (inp.left ? 1 : 0);

class Fighter {
  constructor(slot, charId, x, face, human) {
    this.slot = slot; this.id = charId; this.human = human;
    this.x = x; this.y = 0; this.vy = 0; this.vx = 0; this.face = face;
    this.hp = 100; this.energy = 0;
    this.state = 'idle'; this.t = 0;           // t = زمن داخل الحالة
    this.action = null; this.stun = 0; this.guard = false; this.invuln = 0;
    this.flash = 0; this.rot = 0; this.buffer = null; this.hits = 0; this.hitTimer = 0;
    this.pending = null; this.walkDir = 0; this.tapAt = -9; this.tapRate = 1;
    this.airAtk = null; this.jumpVx = 0; this.comboShown = 0;
    this.animT = 0; this.chain = 0; this.hard = false; this.guardT = 0; this.tapDir = 0; this.tapT = -9;
    this.power = 1; this.tough = 1;
    this.base = 0;   // ارتفاع اللي واقف عليه (سطح السيارة)، و y فوقه
  }
  get air() { return this.y > 2; }
}

class Match {
  /* opts: {data, p1:{id,human}, p2:{id,human}, stage:idx, training, difficulty, roundsToWin, roundTime, superCost, rand} */
  constructor(opts) {
    this.data = opts.data; this.rand = opts.rand || Math.random;
    this.training = !!opts.training; this.difficulty = opts.difficulty || 'normal';
    this.winsNeeded = opts.roundsToWin || 2; this.roundTime = opts.roundTime || 99; this.superCost = opts.superCost || 75;
    this.kdHits = opts.knockdownHits || 5;
    this.stage = this.data.stages[opts.stage || 0];
    this.slots = [opts.p1, opts.p2];
    this.score = [0, 0]; this.round = 0; this.draws = 0; this.matchWinner = -1;
    this.events = []; this.fx = []; this.proj = []; this.meteors = []; this.locks = []; this.streams = []; this.trails = [];
    this.now = 0; this.held = [{}, {}]; this.hitstop = 0; this.freeze = 0; this.shake = 0; this.quakeT = 0; this.camera = (WORLD - VIEW) / 2;
    this.ai = [{ t: 0, hold: 0, guard: 0, plan: null }, { t: 0, hold: 0, guard: 0, plan: null }];
    // car: true = السيارة الأولى بجولة الدوري، أو اسم سيارة. coop: لاعبين يكسرون مع بعض. carHp/carTime/carPunish لحرب تحدي السيارات
    this.car = opts.car ? {} : null; this.coop = !!(this.car && opts.coop); this.dummy = null;
    if (this.car) {
      this.cd = carDef(opts.car === true ? 'tiggo' : opts.car); this.carHpMax = opts.carHp || CAR.hp; this.carPunish = !!opts.carPunish;
      this.roundTime = opts.carTime || CAR.time;
    }
    this.startRound();
  }
  emit(type, o) { this.events.push(Object.assign({ type }, o || {})); }
  get left() { return this.car ? CAR.edge[0] : this.stage.left; } get right() { return this.car ? CAR.edge[1] : this.stage.right; }

  startRound() {
    this.round++; const sp = this.stage.spawn;
    const keepE = this.f ? [this.f[0].energy, this.f[1].energy] : [0, 0];
    this.f = [new Fighter(0, this.slots[0].id, sp[0], 1, this.slots[0].human), new Fighter(1, this.slots[1].id, sp[1], -1, this.slots[1].human)];
    this.f[0].energy = keepE[0]; this.f[1].energy = keepE[1];
    if (this.car) { this.dummy = this.coop ? new Fighter(1, this.slots[1].id, sp[1], -1, false) : this.f[1]; }
    this.f.forEach((f, i) => { f.power = this.slots[i].power || 1; f.tough = this.slots[i].tough || 1; f.red = !!this.slots[i].red; f.aura = this.slots[i].aura || 0; });
    if (this.training) { this.f[0].energy = 100; }
    this.fx = []; this.proj = []; this.meteors = []; this.locks = []; this.streams = []; this.trails = []; this.koStage = null;
    this.time = this.roundTime; this.phase = 'intro'; this.phaseT = 0; this.announced = 0;
    this.camera = clamp((sp[0] + sp[1]) / 2 - VIEW / 2, 0, WORLD - VIEW);
    if (this.car) {
      const C = this.cd, hp = this.carHpMax;
      Object.assign(this.car, { id: C.id, hp, max: hp, hits: 0, stage: 0, flash: 0, x: C.center, broken: false, timeLeft: 0, ended: false, side: [0, 0], open: false, need: Math.round(hp * C.sideNeed), punished: false });
      this.f[0].x = Math.max(this.left + 40, C.left - 190); this.f[0].face = 1;
      if (this.coop) { this.f[1].x = Math.min(this.right - 40, C.right + 190); this.f[1].face = -1; }
      this.camera = (WORLD - VIEW) / 2; this.placeTarget(this.f[0]);
    }
    this.emit('round', { n: this.round });
  }

  /* ---------- مدخلات الأزرار → حركة ---------- */
  anim(f, name) { return this.data.chars[f.id].anims[name]; }
  animLen(f, name) { return this.anim(f, name).ms.reduce((s, n) => s + n, 0) / 1000; }
  rule(f, name) {
    if (name === 'combo' || name === 'super') return Object.assign({ anim: name, speed: 1, gain: 7 }, SPECIAL[f.id][name]);
    return OWN[f.id] && OWN[f.id][name] || BASIC[name];
  }
  busy(f) { return f.state === 'attack' || f.state === 'hit' || f.state === 'blockstun' || f.state === 'fall' || f.state === 'down' || f.state === 'getup' || f.state === 'ko' || f.state === 'land' || f.state === 'win' || f.state === 'backdash'; }

  begin(f, name, force) {
    if (this.phase !== 'fight' && !this.training) return false;
    if (f.hp <= 0) return false;
    if (f.air) return this.airAttack(f, name);
    if (!force && this.busy(f)) return false;
    if (name === 'super' && f.energy < this.superCost) { if (f.human && (f.slot === 0 || this.coop)) this.emit('noenergy'); return false; }
    const r = this.rule(f, name); if (!r) return false;
    if (name === 'super') { f.energy -= this.superCost; this.freeze = 0.55; this.superBy = f.slot; this.emit('super', { slot: f.slot }); }
    else if (name === 'combo') { f.energy = clamp(f.energy + 10, 0, 100); this.emit('combo', { slot: f.slot }); }
    else f.energy = clamp(f.energy + 3, 0, 100);
    const dur = this.animLen(f, r.anim) / r.speed;
    f.state = 'attack'; f.t = 0; f.vx = 0; f.guard = false; f.buffer = null;
    if (r.armor) f.invuln = r.armor;
    f.action = { name, r, t: 0, dur, hi: 0, face: f.face, rushed: 0, rate: name === 'combo' || name === 'super' ? 1 : this.rateOf(f) };
    this.emit('swing', { slot: f.slot, name });
    return true;
  }
  // توقف الضربة يقصر مع السرعة، وإلا يبطّئ الضغط السريع
  quickOf(f, r) { return f.action && f.action.r === r && f.action.rate || f.airAtk && f.airAtk.r === r && f.airAtk.rate || 1; }
  rateOf(f) { return this.now - f.tapAt < TAP_GAP ? f.tapRate : 1; }
  // كل ضغطة بوكس/رفسة: نحسب سرعة الضغط ونمشّي الضربة الحالية (واللي بعدها) عليها
  tap(f) {
    f.tapRate = f.human ? clamp(TAP_REF / Math.max(0.01, this.now - f.tapAt), 1, TAP_MAX) : 1; f.tapAt = this.now;
    if (f.state === 'attack' && f.action && f.action.name !== 'combo' && f.action.name !== 'super') f.action.rate = f.tapRate;
    if (f.airAtk) f.airAtk.rate = f.tapRate;
  }
  airAttack(f, name) {
    if (f.airAtk || f.state !== 'jump') return false;
    if (name === 'super' || name === 'combo') return false;
    const r = name === 'kick' || name === 'low' ? AIR.kick : AIR.punch;
    f.airAtk = { t: 0, r, dur: this.animLen(f, r.anim) / r.speed, kick: r === AIR.kick, done: false, face: f.face, rate: this.rateOf(f) };
    this.emit('swing', { slot: f.slot, name: 'air' });
    return true;
  }
  jump(f, dir) {
    if (this.busy(f) || f.air) return false;
    const sp = f.state === 'run' ? 450 : 330;
    const vy = !this.car ? 1040 / Math.sqrt(this.sizeOf(f)) : f.base > 60 ? CAR.topJumpVy : CAR.jumpVy;
    f.state = 'jump'; f.t = 0; f.vy = -vy; f.jumpVx = dir * (this.car ? Math.max(sp, CAR.airSpeed) : sp); f.airAtk = null; f.guard = false; f.buffer = null;
    this.emit('jump', { slot: f.slot });
    return true;
  }

  /* منطق الأزرار: ✕ و ○ رفسة (مع تحت = رفسة أرضية) | □ بوكس (مع تحت = بوكس قوي) | △ سوبر | □ بعدها ✕ كومبو | النط لفوق */
  handlePress(f, inp) {
    if (this.freeze > 0) return;
    // الكومبو والسوبر إذا انطلقوا يكملون للآخر: أي زر ينضغط وقتها ما يحسب (بس ضربة الخصم توقفهم)
    const a = f.state === 'attack' && f.action;
    if (a && (a.name === 'combo' || a.name === 'super')) { f.pending = null; return; }
    if (inp.pcombo) { this.begin(f, 'combo', true); return; }
    if (inp.ptriangle) { this.begin(f, 'super', true); return; }
    if (inp.pup) { const dir = jumpDir(inp); if (!this.jump(f, dir) && this.busy(f)) f.buffer = { name: 'jump', t: f.human ? 0.3 : 0.18, dir }; }
    const press = move => { if (!this.begin(f, move)) { if (this.busy(f) || f.air) f.buffer = { name: move, t: f.human ? 0.3 : 0.18 }; } };
    if (inp.psquare || inp.pcircle || inp.pcross) this.tap(f);
    if (inp.psquare) f.pending = this.now;
    if (inp.pcross && f.pending != null) {
      const ok = this.now - f.pending <= COMBO_WINDOW && !f.air; f.pending = null;
      if (ok) { this.begin(f, 'combo', true); return; }
    }
    if (inp.psquare) press(inp.down ? 'heavy' : 'light');
    if (inp.pcircle || inp.pcross) press(inp.down ? 'low' : 'kick');
  }

  /* ---------- الإصابات ---------- */
  inFront(a, b, face) { const d = b.x - a.x; return (d === 0 ? 1 : Math.sign(d)) === face; }
  isBlocking(t) {
    if (!t.guard || t.air || t.state === 'attack' || t.state === 'hit' || t.state === 'fall') return false;
    return true;
  }
  strike(att, tgt, r, k, meta) {
    meta = meta || {};
    if (this.car && tgt === this.dummy) return this.carHit(att, r, k, meta);
    if (tgt.hp <= 0 || tgt.invuln > 0 || tgt.state === 'fall') return false;
    if (tgt.state === 'down' || tgt.state === 'getup' || tgt.state === 'ko') return false;
    const dir = Math.sign(tgt.x - att.x) || att.face;
    const blocked = this.isBlocking(tgt) && !meta.unblockable;
    let dmg = r.dmg[k % r.dmg.length]; const scale = r.fixed ? 1 : att.power * tgt.tough; if (scale !== 1) dmg = Math.max(1, Math.round(dmg * scale));
    if (blocked) dmg = Math.max(1, Math.round(dmg * 0.25));
    const special = !!meta.special;
    tgt.hp = Math.max(0, tgt.hp - dmg); tgt.flash = 0.10; tgt.lastHit = this.now;
    if (!(att.action && att.action.name === 'super')) att.energy = clamp(att.energy + (special ? 6 : r.gain || 8), 0, 100);
    tgt.energy = clamp(tgt.energy + (blocked ? 8 : 5), 0, 100);
    const pushAmt = r.push || 24;
    let kd = false;
    if (blocked) {
      tgt.chain = 0; tgt.state = 'blockstun'; tgt.t = 0; tgt.stun = special ? 0.3 : 0.18; tgt.vx = dir * pushAmt * 5; tgt.action = null;
      this.emit('block', { slot: tgt.slot, x: tgt.x, dmg, blade: !!r.blade });
    } else {
      tgt.hits++; tgt.hitTimer = 1.2; if (tgt.hits >= 2) this.emit('hits', { slot: att.slot, n: tgt.hits });
      tgt.action = null; tgt.airAtk = null; tgt.buffer = null;
      // الضربة العادية: لا تطيّح إلا الخامسة المتتالية. الكومبو والسوبر: آخر إصابة فقط.
      if (!special) { tgt.chain++; kd = tgt.chain >= this.kdHits || tgt.air; } else kd = k >= r.dmg.length - 1;
      tgt.hard = dmg >= 9 || tgt.chain >= 3;
      if (tgt.hp <= 0) kd = true;
      if (kd) this.knockdown(tgt, dir, r.launch || (tgt.hp <= 0 ? 1.2 : 1));
      else { tgt.state = 'hit'; tgt.t = 0; tgt.stun = r.stun || 0.3; tgt.y = 0; tgt.face = -dir; tgt.vx = dir * pushAmt * 6; }
      this.emit('hit', { slot: tgt.slot, x: tgt.x, dmg, kd, heavy: dmg >= 11, special, blade: !!r.blade });
    }
    // دفع المهاجم إذا كان الخصم بالزاوية
    const lim = (tgt.x <= this.left + 2 && dir < 0) || (tgt.x >= this.right - 2 && dir > 0);
    if (lim && att.state !== 'jump') att.vx = -dir * pushAmt * 4;
    this.hitstop = Math.max(this.hitstop, blocked ? 0.02 : (r.hs || 0.05) / this.quickOf(att, r) + (special ? 0.02 : 0));
    this.shake = Math.max(this.shake, blocked ? 2 : special ? 9 : 4);
    if (tgt.hp <= 0) this.koStart(tgt, att);
    return true;
  }
  /* السيارة ما تطيح ولا تدافع: كل ضربة تنقص من قوتها، والكومبو والسوبر أقوى */
  carHit(att, r, k, meta) {
    const c = this.car, C = this.cd; if (c.hp <= 0 || this.phase !== 'fight') return false;
    const special = !!meta.special;
    const dmg = Math.max(1, Math.round(r.dmg[k % r.dmg.length] * att.power * (special ? C.special : 1)));
    // بالأول لازم تنكسر الجهتين: اللي زاد على حصة جهته ما يحسب لين تخلص الثانية
    const side = att.x < c.x ? 0 : 1;
    let took = c.open ? dmg : Math.min(dmg, c.need - c.side[side]);
    took = Math.max(0, Math.min(took, c.hp));
    c.side[side] += took; c.hp -= took; c.hits++; c.flash = 0.09;
    if (!(att.action && att.action.name === 'super')) att.energy = clamp(att.energy + (special ? 6 : r.gain || 8), 0, 100);
    this.hitstop = Math.max(this.hitstop, (r.hs || 0.05) / this.quickOf(att, r) + (special ? 0.02 : 0));
    this.shake = Math.max(this.shake, special ? 9 : 4);
    // مكان الشرار: على حافة السيارة من صوب اللاعب، أو تحته إذا واقف عليها
    const onTop = att.x >= C.left - 4 && att.x <= C.right + 4;
    const x = onTop ? clamp(att.x + att.face * 60, C.left, C.right) : side ? C.right - 10 - this.rand() * 90 : C.left + 10 + this.rand() * 90;
    const top = carTop(x, c.stage, C), y = onTop ? top - this.rand() * 30 : Math.max(20, Math.min(top - 10, att.base + att.y + 50 + this.rand() * 130));
    this.emit('carhit', { slot: att.slot, dmg: took, special, heavy: dmg >= 11, blade: !!r.blade, n: c.hits, x, y, side, wasted: !took });
    if (!c.open && c.side[0] >= c.need && c.side[1] >= c.need) { c.open = true; this.emit('caropen'); }
    const done = 1 - c.hp / c.max;
    let stage = 0; C.stages.forEach((v, i) => { if (done >= v - 1e-9) stage = i + 1; });
    if (c.hp <= 0) stage = C.stages.length + 1;   // الانفجار (وبعده الهيكل المحروق)
    if (stage > c.stage) { c.stage = stage; this.emit('carstage', { n: stage }); }
    if (c.hp <= 0) {
      c.broken = true; c.timeLeft = this.time; this.phase = 'bonusover'; this.phaseT = 0; this.shake = 24; this.quakeT = 0.9;
      this.proj = []; this.meteors = []; this.locks = []; this.streams = []; this.trails = [];
      // الانفجار يطيّر اللي واقف فوقها
      for (const p of this.players()) if (p.base > 0 || p === att && onTop) { p.y += p.base; p.base = 0; p.state = 'jump'; p.t = 0; p.vy = -620; p.jumpVx = p.x < c.x ? -520 : 520; p.action = null; p.airAtk = null; p.buffer = null; }
      this.emit('carboom');
    }
    return true;
  }
  /* اللاعبين الحقيقيين: بجولة السيارة واحد (أو اثنين)، وغيرها الاثنين */
  players() { return this.car && !this.coop ? [this.f[0]] : this.f; }
  /* خصم صاحب الضربة: بجولة السيارة هو الهدف المخفي (نحطه قدامه أول) */
  foeOf(slot) { if (!this.car) return this.f[1 - slot]; this.placeTarget(this.f[slot]); return this.dummy; }
  /* الهدف بالجولة الإضافية: «مقاتل» مخفي نحطه قدام اللاعب على السيارة، فكل الحركات تضربها */
  placeTarget(p) {
    const C = this.cd, t = this.dummy;
    t.x = p.x < C.left - 20 ? C.left : p.x > C.right + 20 ? C.right : p.x + p.face * 110;
    t.y = 0; t.base = p.base; t.hp = 100; t.state = 'idle'; t.action = null;
  }
  /* اللاعب والسيارة: ما يدخل داخلها، وإذا طلع فوقها يوقف عليها، وإذا طلع من طرفها يطيح */
  carPhysics(f, px, pbase) {
    const c = this.car, live = !c.broken, H = pbase + f.y;   // H = ارتفاعه الحقيقي فوق الأرض
    const C = this.cd; let top = live ? carTop(f.x, c.stage, C) : 0;
    if (f.x !== px && top > H + 34 && (live ? carTop(px, c.stage, C) : 0) <= H + 34) { f.x = px; top = live ? carTop(px, c.stage, C) : 0; }
    const air = f.state === 'jump' || f.state === 'fall';
    if (air) {
      f.base = top; f.y = H - top;
      if (f.y <= 0) { if (f.vy > 0) f.y = 0; else f.y = 1; }
      if (f.y === 0) { f.vy = 0; f.airAtk = null; f.state = 'land'; f.t = 0; this.emit('land', { slot: f.slot }); }
    } else if (H - top > 34) {
      f.base = top; f.y = H - top; f.state = 'jump'; f.t = 0; f.vy = 0; f.jumpVx = (f.x >= px ? 1 : -1) * 120; f.action = null; f.airAtk = null;
    } else { f.base = top; f.y = 0; }
  }
  /* بعد الانفجار أو خلاص الوقت: اللاعب يوقف، وبعدها تطلع النتيجة */
  bonusStep(dt) {
    const c = this.car;
    // حرب تحدي السيارات: إذا خلص الوقت والسيارة صامدة، تضرب فلاش واللاعب يطيح
    if (this.carPunish && !c.broken && !c.punished && this.phaseT > 0.9) {
      c.punished = true; this.shake = 20; this.emit('carflash');
      for (const f of this.players()) { f.y += f.base; f.base = 0; f.hp = 0; f.invuln = 0; this.knockdown(f, f.x < c.x ? -1 : 1, 1.3); }
    }
    for (const f of this.players()) {
      const px = f.x, pbase = f.base;
      this.updateFighter(f, this.dummy, IN0, dt);
      if (!c.punished) this.carPhysics(f, px, pbase);
      if (c.broken && this.phaseT > 1.2 && f.state === 'idle') { f.state = 'win'; f.t = 0; f.animT = 0; f.action = null; }
    }
    if (!c.ended && this.phaseT > (c.broken ? 4 : c.punished ? 4.2 : 2.2)) { c.ended = true; this.matchWinner = 0; this.emit('matchend', { slot: 0 }); }
  }
  knockdown(t, dir, power) {
    t.state = 'fall'; t.t = 0; t.vy = -430 * power; t.vx = dir * 270 * power; t.y = Math.max(t.y, 1); t.fallDir = dir; t.face = -dir; t.stun = 0; t.guard = false; t.chain = 0;
    t.airAtk = null; t.action = null; t.buffer = null;
  }
  /* الضربة القاضية: تجميد قصير ← سقوط بطيء ← البقاء على الأرض ← إعلان الفائز */
  koStart(t, att) {
    if (this.training) { t.hp = 0; t.refill = 1.6; return; }
    if (this.phase === 'ko' || this.phase === 'roundend') return;
    this.phase = 'ko'; this.koStage = 'freeze'; this.phaseT = 0; this.koSlot = t.slot; this.hitstop = 0; this.freeze = 0;
    this.proj = []; this.meteors = []; this.locks = []; this.streams = []; this.trails = [];
    this.emit('ko', { slot: t.slot });
  }
  koStep(dt) {
    const l = this.f[this.koSlot], w = this.f[1 - this.koSlot];
    if (this.koStage === 'freeze') { if (this.phaseT >= 0.12) { this.koStage = 'fall'; this.phaseT = 0; } return; }
    const d = this.koStage === 'fall' ? dt * 0.25 : dt;
    this.updateFighter(l, w, IN0, d);
    if (w.y > 0 || w.state === 'jump') { w.vy += 2700 * d; w.y = Math.max(0, w.y - w.vy * d); if (w.y === 0) { w.state = 'idle'; w.airAtk = null; w.animT = 0; } }
    if (this.koStage === 'fall') { if (l.state !== 'fall') { this.koStage = 'down'; this.phaseT = 0; } return; }
    if (this.phaseT > 1.6) {
      const n = 1 - this.koSlot; this.score[n]++; w.state = 'win'; w.action = null; w.y = 0; w.t = 0; w.animT = 0; l.lost = true; this.phase = 'roundend'; this.phaseT = 0; this.roundWinner = n;
      this.emit('roundwin', { slot: n, perfect: w.hp >= 100 });
      if (this.score[n] >= this.winsNeeded) this.matchWinner = n;
    }
  }

  /* المقاتل الضخم: ضربته توصل أبعد، وجسمه أعرض فيتصاب من أبعد */
  sizeOf(f) { return this.data.chars[f.id].size || 1; }
  reachOf(f, o, reach) { return reach > 600 ? reach : reach * (1 + (this.sizeOf(f) - 1) * 0.6) + (this.sizeOf(o) - 1) * 60; }
  /* خط الضربة عند لحظة التأثير */
  resolveHit(f, o, a, k) {
    if (!f.base) return this.doHit(f, o, a, k);
    const n = [this.proj.length, this.streams.length, this.fx.length];
    this.doHit(f, o, a, k);
    for (const [list, from] of [[this.proj, n[0]], [this.streams, n[1]], [this.fx, n[2]]])
      for (let i = from; i < list.length; i++) { const q = list[i]; if (!q.ground && q.y > 0) q.y += f.base; }
  }
  doHit(f, o, a, k) {
    const r = a.r, name = a.name, S = root.MAJLIS_SCALE || 1.25;
    const mz = MUZZLE[f.id], k2 = S * this.sizeOf(f), cy = -mz[1] * k2, mx = f.x + a.face * mz[0] * k2;
    if (BASIC[name]) {
      const dist = Math.abs(o.x - f.x);
      const ok = dist <= this.reachOf(f, o, r.reach) && this.inFront(f, o, a.face) && o.y < (name === 'low' ? 60 : 110);
      if (ok) this.strike(f, o, r, k, {});
      else this.emit('whiff', { slot: f.slot });
      return;
    }
    const dist = Math.abs(o.x - f.x);
    if (k === 0) this.emit('release', { slot: f.slot, name });
    if (r.meteor) {
      // نيزك مستقل: يثبّت موقع الخصم لحظة التوهج وينزل من فوق خلال 0.32 ثانية
      const near = dist <= r.reach;
      const tx = clamp(near ? o.x : f.x + a.face * 320, this.left, this.right);
      this.meteors.push({ x: tx, t: 0, warn: 0.32, life: 0.72, struck: false, owner: f.slot, r, k, big: name === 'super', face: a.face });
      this.emit('meteor', { slot: f.slot });
      return;
    }
    if (r.trail) {
      this.trails.push({ owner: f.slot, r, k, dir: a.face, x: clamp(f.x + a.face * 110, this.left, this.right), t: 0, next: 0, warn: -1 });
      this.shake = Math.max(this.shake, 9); this.emit('quake', { slot: f.slot });
      return;
    }
    if (r.quake) {
      const near = dist <= this.reachOf(f, o, r.reach) && (r.reach > WORLD || this.inFront(f, o, a.face));
      this.fx.push({ kind: r.fx, x: f.x + a.face * 60, y: 0, tx: o.x, t: 0, life: name === 'super' ? 0.8 : 0.5, face: a.face });
      this.shake = Math.max(this.shake, name === 'super' ? 16 : 9); if (name === 'super') this.quakeT = 1.1; this.emit('quake', { slot: f.slot });
      if (near && o.y < 40) this.strike(f, o, r, k, { special: true, unblockable: name === 'super' });
      return;
    }
    if (r.proj) {
      const P = r.proj;
      const p = { x: P.back ? f.x - a.face * P.back : mx, y: P.ground ? 26 : P.floor ? 0 : cy, vx: a.face * P.speed, owner: f.slot, r, k, kind: P.kind, w: P.w || 55, top: P.ground ? 30 : P.top || 120, ground: !!P.ground, pierce: !!P.pierce, t: 0, life: r.reach / P.speed + 0.2, face: a.face };
      if (P.jar) {   // الغرشة تطير مسافة قصيرة وتنكسر، ومنها تبدأ الموجة (إذا الخصم قريب تنكسر عنده)
        const ahead = (o.x - f.x) * a.face, d = ahead > 0 ? Math.min(P.jar.dist, Math.max(40, ahead - 30)) : P.jar.dist;
        p.jar = { t: 0, time: P.jar.time, x0: mx, y0: cy, x1: clamp(f.x + a.face * d, 0, WORLD) };
      }
      if (P.arc) {   // ترتفع وتنزل على مكان الخصم لحظة الرمي
        const T = P.arc.time, tx = clamp(dist <= r.reach && this.inFront(f, o, a.face) ? o.x : f.x + a.face * 520, this.left, this.right);
        p.vx = (tx - mx) / T; p.g = P.arc.g; p.vy = (60 - cy + P.arc.g * T * T / 2) / T; p.life = 2;
      }
      this.proj.push(p);
      return;
    }
    if (r.lock) {
      const near = dist <= r.reach;
      this.fx.push({ kind: r.fx, x: mx, y: cy, tx: near ? o.x : f.x + a.face * 300, follow: near ? o.slot : -1, t: 0, life: r.lock + 0.45, face: a.face });
      if (near) this.locks.push({ t: 0, at: r.lock, owner: f.slot, r, k });
      return;
    }
    if (r.stream) {
      this.streams.push({ kind: r.fx, owner: f.slot, face: a.face, x: mx, y: cy, t: 0, life: r.stream.life, half: r.stream.half, front: 0, arrived: -1, done: false, r, k });
      return;
    }
    const hit = dist <= this.reachOf(f, o, r.reach) && this.inFront(f, o, a.face) && o.y < 100;
    const endX = r.full ? (a.face > 0 ? WORLD + 60 : -60) : hit ? o.x : f.x + a.face * r.reach;
    this.fx.push({ kind: r.fx, x: mx, y: cy, tx: endX, t: 0, life: r.hold || (name === 'super' ? 0.5 : 0.34), face: a.face, hit, hx: hit ? o.x : null });
    if (hit) this.strike(f, o, r, k, { special: true });
  }

  /* ---------- تحديث مقاتل واحد ---------- */
  updateFighter(f, o, inp, dt) {
    f.flash = Math.max(0, f.flash - dt); f.invuln = Math.max(0, f.invuln - dt);
    f.animT += dt; f.t += dt;
    if (f.hitTimer > 0) { f.hitTimer -= dt; if (f.hitTimer <= 0 && f.state !== 'hit') { f.hits = 0; f.chain = 0; } }
    if (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch') { if (f.hits && f.hitTimer <= 0) f.hits = 0; }
    if (f.buffer) { f.buffer.t -= dt; if (f.buffer.t <= 0) f.buffer = null; }
    if (f.state === 'ko' || f.state === 'win') { f.guard = false; this.applyVx(f, dt, 9); return; }
    if (f.hp <= 0 && f.state !== 'fall' && f.state !== 'ko' && f.state !== 'down') { this.knockdown(f, -f.face, 1.2); }

    // ملاحظة التهديد للدفاع بالرجوع للخلف
    const away = f.face === 1 ? inp.left : inp.right;
    const threat = o.state === 'attack' && Math.abs(o.x - f.x) < 360 || this.proj.some(p => p.owner !== f.slot && Math.abs(p.x - f.x) < 420) || this.meteors.some(p => p.owner !== f.slot && !p.struck && Math.abs(p.x - f.x) < 200);
    const canGuard = !this.busy(f) && !f.air && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch');
    f.guard = canGuard && (!!inp.down || (!!away && threat));
    f.low = f.guard && !!inp.down && (threat || !!away);
    f.guardT = f.guard ? f.guardT + dt : 0;

    switch (f.state) {
      case 'idle': case 'walk': case 'crouch': case 'run': {
        if (this.car && f.base > 0) { const d = (inp.right ? 1 : 0) - (inp.left ? 1 : 0); if (d) { f.face = d; o.x = f.x + d * 110; } }
        else f.face = o.x >= f.x ? 1 : -1;
        // نقرتان على السهم: للأمام ركض، للخلف اندفاعة خلفية
        if (inp.pleft || inp.pright) {
          const d = inp.pright ? 1 : -1;
          if (f.tapDir === d && this.now - f.tapT < 0.28 && !inp.down && (this.phase === 'fight' || this.training)) {
            f.tapDir = 0;
            if (d === f.face) { f.state = 'run'; f.animT = 0; }
            else if (!inp.analog) { f.state = 'backdash'; f.t = 0; f.invuln = 0.16; f.guard = false; this.emit('dash', { slot: f.slot }); break; }   // الأنالوج يرتج بسهولة، فما يسوي نطّة ورا
          } else { f.tapDir = d; f.tapT = this.now; }
        }
        if (this.freeze <= 0) this.handlePress(f, inp);
        if (this.freeze <= 0 && inp.up && !inp.down && f.state !== 'attack' && f.state !== 'jump') this.jump(f, jumpDir(inp));
        if (f.state === 'attack' || f.state === 'jump') break;
        const dx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        if (inp.run && f.state !== 'run' && dx === f.face) { f.state = 'run'; f.animT = 0; }
        if (inp.down) { if (f.state !== 'crouch') f.animT = 0; f.state = 'crouch'; f.walkDir = 0; this.applyVx(f, dt, 18); }
        else if (f.state === 'run' && dx === f.face) { if (Math.abs(o.x - f.x) > 100) f.x = clamp(f.x + dx * 560 * dt, this.left, this.right); else { f.state = 'idle'; f.animT = 0; } }
        else if (dx) {
          const fwd = dx === f.face; const sp = fwd ? 275 : 225;
          const nx = clamp(f.x + dx * sp * dt, this.left, this.right);
          if (Math.abs(nx - o.x) <= MAX_GAP || Math.abs(nx - o.x) < Math.abs(f.x - o.x)) f.x = nx;
          if (f.state !== 'walk' || f.walkDir !== (fwd ? 1 : -1)) f.animT = 0; f.state = 'walk'; f.walkDir = fwd ? 1 : -1;
        } else { if (f.state !== 'idle') f.animT = 0; f.state = 'idle'; f.walkDir = 0; this.applyVx(f, dt, 18); }
        break;
      }
      case 'backdash': {
        if (f.t < 0.40) { const nx = clamp(f.x - f.face * 520 * dt, this.left, this.right); if (Math.abs(nx - o.x) <= MAX_GAP) f.x = nx; }
        if (f.t >= 0.52) { f.state = 'idle'; f.animT = 0; }
        break;
      }
      case 'attack': {
        const a = f.action; a.t += dt * a.rate;
        if (this.freeze <= 0) this.handlePress(f, inp);
        const r = a.r;
        if (r.rush && !a.started && a.t >= r.rush[0]) { a.started = true; this.emit('rush', { slot: f.slot }); }
        if (r.rush && a.t >= r.rush[0] && a.t <= r.rush[1] && Math.abs(o.x - f.x) > 100) f.x = clamp(f.x + a.face * r.rush[2] * dt, this.left, this.right);
        if (r.dash && (!a.dashed || r.dash.through && !a.stopped) && a.t >= r.dash.from && a.t <= r.dash.to) {
          if (!a.started) { a.started = true; this.emit('rush', { slot: f.slot }); }
          if (r.dash.through || Math.abs(o.x - f.x) > 90) f.x = clamp(f.x + a.face * r.dash.speed * dt, this.left, this.right);
          if (!a.dashed && Math.abs(o.x - f.x) <= r.dash.range && this.inFront(f, o, a.face) && o.y < 110) { a.dashed = true; this.strike(f, o, r, 0, { special: true }); if (o.state === 'blockstun') a.stopped = true; }
          this.fx.push({ kind: 'dash', x: f.x - a.face * 40, y: 120, tx: f.x, t: 0, life: 0.16, face: a.face });
        }
        while (a.hi < r.hit.length && a.t >= r.hit[a.hi]) { const k = a.hi++; this.resolveHit(f, o, a, k); if (f.state !== 'attack') break; }
        if (f.state === 'attack' && a.t >= a.dur) {
          f.state = 'idle'; f.action = null; f.animT = 0;
          if (f.buffer) { const b = f.buffer; f.buffer = null; if (b.name === 'jump') this.jump(f, b.dir); else this.begin(f, b.name); }
        } else if (f.state === 'attack' && a.t > a.dur * 0.62 && f.buffer && (a.name === 'light' || a.name === 'kick' || a.name === 'low')) {
          const b = f.buffer; f.buffer = null; if (b.name !== 'jump') { f.state = 'idle'; f.action = null; this.begin(f, b.name); } else f.buffer = b;
        }
        this.applyVx(f, dt, 14);
        break;
      }
      case 'jump': {
        if (this.freeze <= 0) this.handlePress(f, inp);
        if (this.car && f.t > dt) { const dx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0); if (dx) f.jumpVx = dx * CAR.airSpeed; }
        f.vy += 2700 * dt; f.y -= f.vy * dt;     // y موجب = فوق الأرض
        f.x = clamp(f.x + f.jumpVx * dt, this.left, this.right);
        if (Math.abs(f.x - o.x) > MAX_GAP && Math.abs(f.x - o.x) > Math.abs(f.x - dt * f.jumpVx - o.x)) f.x -= f.jumpVx * dt;
        if (f.airAtk) {
          const A = f.airAtk, r = A.r; A.t += dt * A.rate;
          if (!A.done && A.t >= r.from && A.t <= r.to) {
            const dist = Math.abs(o.x - f.x), dy = f.y - o.y;
            if (dist <= this.reachOf(f, o, r.reach) && this.inFront(f, o, A.face) && dy < 210 && dy > -60) { A.done = true; this.strike(f, o, r, 0, {}); }
          }
          if (f.airAtk && A.t >= A.dur) f.airAtk = null;
        }
        if (f.y <= 0 && f.vy > 0) {
          f.y = 0; f.vy = 0; f.airAtk = null; f.state = 'land'; f.t = 0; this.emit('land', { slot: f.slot });
        }
        break;
      }
      case 'land': {
        if (f.t >= 0.13) { f.state = 'idle'; f.animT = 0; if (f.buffer) { const b = f.buffer; f.buffer = null; if (b.name === 'jump') this.jump(f, b.dir); else this.begin(f, b.name); } }
        this.applyVx(f, dt, 20); if (!(this.car && f.base > 0)) f.face = o.x >= f.x ? 1 : -1;
        if (this.freeze <= 0) this.handlePress(f, inp);
        break;
      }
      case 'hit': case 'blockstun': {
        f.stun -= dt; if (f.state === 'blockstun') f.guardT += dt; this.applyVx(f, dt, 10);
        if (f.state === 'blockstun' && inp.down) f.guard = true;
        if (f.human && f.state === 'hit') { const b = inp.pup ? 'jump' : inp.pcircle || inp.pcross ? (inp.down ? 'low' : 'kick') : inp.psquare ? (inp.down ? 'heavy' : 'light') : null; if (b) f.buffer = { name: b, t: 0.25, dir: jumpDir(inp) }; }
        if (f.stun <= 0) { f.state = 'idle'; f.animT = 0; if (f.buffer) { const b = f.buffer; f.buffer = null; if (b.name === 'jump') this.jump(f, b.dir); else this.begin(f, b.name); } }
        break;
      }
      case 'fall': {
        f.vy += 2200 * dt; f.y -= f.vy * dt; f.x = clamp(f.x + f.vx * dt, this.left, this.right);
        if (f.y <= 0 && f.vy > 0) { f.y = 0; f.vy = 0; f.vx *= 0.3; f.state = f.hp <= 0 ? 'ko' : 'down'; f.t = 0; this.shake = Math.max(this.shake, 6); this.emit('thud', { slot: f.slot }); }
        break;
      }
      case 'down': {
        this.applyVx(f, dt, 12);
        if (f.t >= 0.7) { f.state = 'getup'; f.t = 0; f.invuln = 0.45; }
        break;
      }
      case 'getup': {
        if (f.t >= 0.42) { f.state = 'idle'; f.animT = 0; f.hits = 0; f.chain = 0; }
        break;
      }
    }
  }
  applyVx(f, dt, damp) {
    if (!f.vx) return;
    f.x = clamp(f.x + f.vx * dt, this.left, this.right);
    f.vx *= Math.exp(-damp * dt); if (Math.abs(f.vx) < 8) f.vx = 0;
  }

  /* ---------- الكمبيوتر ---------- */
  aiInput(f, o, st, dt) {
    const D = { easy: { react: 0.55, aggr: 0.45, block: 0.28, comboP: 0.15, superP: 0.35 }, normal: { react: 0.32, aggr: 0.7, block: 0.5, comboP: 0.26, superP: 0.6 }, hard: { react: 0.16, aggr: 0.95, block: 0.72, comboP: 0.34, superP: 0.85 } }[this.difficulty];
    const inp = Object.assign({}, IN0);
    if (this.training) return inp;
    const dist = Math.abs(o.x - f.x), dir = o.x >= f.x ? 1 : -1;
    const walk = (d) => { if (d > 0) inp.right = 1; else inp.left = 1; };
    st.t -= dt; st.guard -= dt;
    // رد الفعل: إذا الخصم يهاجم قريب → دفاع
    if (st.guard <= 0 && o.state === 'attack' && dist < 330 && this.rand() < D.block * dt * 6) st.guard = 0.35 + this.rand() * 0.3;
    const flame = this.streams.some(s => s.owner !== f.slot) || (o.id === 'feast' && o.state === 'attack' && o.action && (o.action.name === 'combo' || o.action.name === 'super'));
    if (st.guard <= 0 && flame && this.rand() < D.block * dt * 7) st.guard = 0.9;   // ينزل راسه عن اللهيب
    const qa = o.state === 'attack' && o.action && o.action.r.quake && o.action.t > o.action.r.hit[0] - 0.22 && o.action.t < o.action.r.hit[0];
    if (qa && !this.busy(f) && !f.air && dist < o.action.r.reach && this.rand() < D.block * dt * 14) { inp.up = 1; inp.pup = 1; return inp; }
    if (st.guard > 0 && !f.air) { inp.down = 1; return inp; }
    if (this.trails.some(q => q.owner !== f.slot && q.warn >= 0 && Math.abs(q.x - f.x) < 150) && !f.air && this.rand() < D.block * dt * 14) { inp.up = 1; inp.pup = 1; return inp; }
    if (this.proj.some(p => (p.ground || p.top <= 80) && p.owner !== f.slot && Math.abs(p.x - f.x) < 230) && this.rand() < D.block * dt * 12) { inp.up = 1; inp.pup = 1; return inp; }
    if (this.busy(f) || f.air) return inp;
    if (st.hold > 0) { st.hold -= dt; if (st.plan === 'run') { walk(dir); inp.run = 1; if (dist < 200) st.hold = 0; } else if (st.plan === 'in') walk(dir); else if (st.plan === 'out') walk(-dir); return inp; }
    if (st.t > 0) return inp;
    st.t = D.react * (0.6 + this.rand() * 0.8);
    const r = this.rand(); const sp = SPECIAL[f.id];
    if (f.energy >= this.superCost && dist < sp.super.reach * 0.9 && this.rand() < D.superP) { inp.ptriangle = 1; return inp; }
    if (dist < sp.combo.reach && dist > (sp.combo.min || 230) && r < D.comboP) { inp.pcombo = 1; return inp; }
    if (dist < 185) {
      if (r < D.aggr * 0.75) { const v = this.rand(); if (v < 0.4) inp.psquare = 1; else if (v < 0.62) inp.pcircle = 1; else if (v < 0.76) { inp.down = 1; inp.pcircle = 1; } else { inp.down = 1; inp.psquare = 1; } }
      else if (r < 0.9) { st.plan = 'out'; st.hold = 0.25 + this.rand() * 0.3; }
      else { inp.up = 1; inp.pup = 1; if (this.rand() < 0.5) inp.right = 1; }
      return inp;
    }
    if (dist < 330 && r < 0.18) { inp.pup = 1; if (dir > 0) inp.right = 1; else inp.left = 1; return inp; }
    if (dist > 520 && r < D.aggr * 0.45) { st.plan = 'run'; st.hold = 0.4; return inp; }
    if (r < D.aggr) { st.plan = 'in'; st.hold = 0.2 + this.rand() * 0.45; } else { st.plan = 'out'; st.hold = 0.15 + this.rand() * 0.2; }
    return inp;
  }

  /* ---------- الخطوة الرئيسية ---------- */
  step(dt, inputs) {
    dt = clamp(dt, 0, 0.05); this.events = [];
    this.now += dt; this.shake = Math.max(0, this.shake - dt * 30); this.quakeT = Math.max(0, this.quakeT - dt);
    this.fx = this.fx.filter(f => (f.t += dt) < f.life);
    if (this.car) this.car.flash = Math.max(0, this.car.flash - dt);
    this.phaseT += dt;
    // وقت حركة النصر/الخسارة بعد ما تخلص الجولة
    if (this.phase === 'roundend' || this.phase === 'matchend' || this.phase === 'bonusover') this.f.forEach(x => { if (x.state === 'win' || x.state === 'ko' || x.lost) x.resT = (x.resT || 0) + dt; });
    const ins = [inputs && inputs[0] || IN0, inputs && inputs[1] || IN0];
    // مؤقتات التوقف (ضربة / سوبر)
    if (this.freeze > 0 || this.hitstop > 0) {
      // ضغطة وقت توقف الضربة ما تضيع: تنحفظ وتنفذ أول ما يكمل
      ins.forEach((inp, i) => EDGES.forEach(k => { if (inp[k]) this.held[i][k] = 1; }));
      if (this.freeze > 0) this.freeze -= dt; else this.hitstop -= dt;
      return this.afterStep(dt);
    }
    ins.forEach((inp, i) => { ins[i] = Object.assign({}, inp, this.held[i]); this.held[i] = {}; });

    // مراحل الجولة
    if (this.phase === 'intro') {
      if (this.phaseT > 1.45 && this.announced < 1) { this.announced = 1; this.emit('ready'); }
      if (this.phaseT > 2.45) { this.phase = 'fight'; this.phaseT = 0; this.emit('fight'); }
      this.f.forEach(x => { x.animT += dt; });
      return this.afterStep(dt);
    }
    if (this.phase === 'ko') { this.koStep(dt); return this.afterStep(dt); }
    if (this.phase === 'bonusover') { this.bonusStep(dt); return this.afterStep(dt); }
    const run = this.phase === 'fight' || this.training;
    if (this.phase === 'fight' && !this.training) {
      this.time = Math.max(0, this.time - dt);
      if (this.time <= 0) this.timeUp();
    }
    const d2 = dt;
    if (run) {
      // الهدف بالجولة الإضافية: «مقاتل» ثابت مخفي واقف على حافة السيارة، فكل الحركات تضربها
      for (let i = 0; i < (this.car && !this.coop ? 1 : 2); i++) {
        const f = this.f[i], o = this.foeOf(i), px = f.x, pbase = f.base;
        let inp = ins[i];
        if (!this.slots[i].human) { inp = this.aiInput(f, o, this.ai[i], d2); }
        this.updateFighter(f, o, inp, d2);
        if (this.car) this.carPhysics(f, px, pbase);
      }
      this.updateProjectiles(d2);
      this.updateStreams(d2);
      this.updateTrails(d2);
      // فصل المقاتلين
      const a = this.f[0], b = this.f[1];
      if (!this.car && (!a.air && !b.air || (Math.abs(a.y - b.y) < 60))) {
        const d = b.x - a.x, side = Math.sign(d) || 1;
        const lying = x => x.state === 'fall' || x.state === 'ko' || x.state === 'down' || x.state === 'getup';
        const min = 74 * (this.sizeOf(a) + this.sizeOf(b)) / 2;
        if (Math.abs(d) < min && !lying(a) && !lying(b)) {
          const push = (min - Math.abs(d)) / 2;
          a.x = clamp(a.x - side * push, this.left, this.right); b.x = clamp(b.x + side * push, this.left, this.right);
          if (Math.abs(b.x - a.x) < min) { if (b.x >= this.right - 1) a.x = b.x - side * min; else if (a.x <= this.left + 1) b.x = a.x + min; }
        }
      }
      // تدريب
      if (this.training) {
        const dm = this.f[1]; const pl = this.f[0];
        if (dm.hp <= 0) { if (dm.state === 'ko') { dm.refill -= dt; if (dm.refill <= 0) { dm.hp = 100; dm.state = 'getup'; dm.t = 0; dm.invuln = 0.5; } } }
        else if (dm.state === 'idle' && dm.hp < 100 && this.now - (dm.lastHit || 0) > 2) dm.hp = Math.min(100, dm.hp + 30 * dt);
        if (pl.energy < 100 && pl.state === 'idle') pl.energy = Math.min(100, pl.energy + 40 * dt);
        if (pl.hp < 100 && this.now - (pl.lastHit || 0) > 2) pl.hp = Math.min(100, pl.hp + 40 * dt);
      }
    }
    if (this.phase === 'roundend' && this.phaseT > 3.2) {
      if (this.matchWinner >= 0) { this.phase = 'matchend'; this.phaseT = 0; this.emit('matchend', { slot: this.matchWinner }); }
      else this.startRound();
    } else if (this.phase === 'draw' && this.phaseT > 2.2) { this.startRound(); }
    return this.afterStep(dt);
  }
  timeUp() {
    if (this.car) { this.phase = 'bonusover'; this.phaseT = 0; this.proj = []; this.meteors = []; this.locks = []; this.streams = []; this.trails = []; this.emit('bonustime'); return; }
    const a = this.f[0].hp, b = this.f[1].hp;
    this.emit('timeup');
    if (a === b) { this.phase = 'draw'; this.phaseT = 0; this.draws++; this.emit('draw'); this.round--; return; }
    const loser = a > b ? 1 : 0; this.koSlot = loser; this.phase = 'ko'; this.koStage = 'down'; this.phaseT = 0; this.proj = []; this.meteors = []; this.locks = []; this.streams = []; this.trails = []; this.emit('ko', { slot: loser, time: true });
    this.f.forEach(x => { if (x.state !== 'jump') { x.state = 'idle'; x.action = null; } x.guard = false; });
  }
  /* سلسلة الانفجارات: تمشي خطوة خطوة صوب الخصم، ولما توصله تعلّم مكانه لحظة وبعدين تنفجر (ينقفز) */
  updateTrails(dt) {
    for (const q of this.trails) {
      const T = q.r.trail, tgt = this.foeOf(q.owner), att = this.f[q.owner]; q.t += dt;
      if (q.warn < 0) {
        if ((q.next -= dt) > 0) continue; q.next = T.every;
        if ((tgt.x - q.x) * q.dir <= T.step * 0.6 || q.t > 2.5) { q.x = tgt.x; q.warn = T.warn; continue; }
        this.fx.push({ kind: 'erupt', x: q.x, y: 0, tx: q.x, t: 0, life: 0.42, face: q.dir });
        q.x += q.dir * T.step; this.shake = Math.max(this.shake, 5); this.emit('thud', { slot: q.owner });
      } else if ((q.warn -= dt) <= 0) {
        q.done = true;
        this.fx.push({ kind: 'blast', x: q.x, y: 0, tx: q.x, t: 0, life: 0.7, face: q.dir });
        this.shake = Math.max(this.shake, 16); this.quakeT = Math.max(this.quakeT, 0.35); this.emit('blast', { slot: q.owner });
        if (Math.abs(tgt.x - q.x) < 110 + (this.sizeOf(tgt) - 1) * 60 && tgt.y < 70) this.strike(att, tgt, q.r, q.k, { special: true });
      }
    }
    this.trails = this.trails.filter(q => !q.done);
  }
  updateProjectiles(dt) {
    for (const p of this.proj) {
      if (p.jar) {
        const J = p.jar; J.t += dt; const u = Math.min(1, J.t / J.time);
        p.x = J.x0 + (J.x1 - J.x0) * u; p.y = J.y0 + (30 - J.y0) * u * u + Math.sin(u * Math.PI) * 40;
        if (u < 1) continue;
        p.jar = null; p.y = 0; p.t = 0; this.shake = Math.max(this.shake, 7); this.emit('clang', { slot: p.owner });
        this.fx.push({ kind: 'shatter', x: p.x, y: 0, tx: p.x, t: 0, life: 0.36, face: p.face });
      }
      p.t += dt; p.x += p.vx * dt;
      if (p.g) { p.vy -= p.g * dt; p.y += p.vy * dt; }
      const tgt = this.foeOf(p.owner), att = this.f[p.owner];
      const level = p.g ? p.y - tgt.y < 250 && p.y - tgt.y > -20 : tgt.y < p.top;
      if (!p.dead && !p.struck && (this.car ? p.x + p.w >= this.cd.left && p.x - p.w <= this.cd.right && (!p.g || p.y <= carTop(p.x, this.car.stage, this.cd) + 70) : Math.abs(tgt.x - p.x) < p.w + (this.sizeOf(tgt) - 1) * 60 && level) && tgt.state !== 'fall' && tgt.state !== 'down' && tgt.state !== 'ko' && tgt.state !== 'getup' && tgt.invuln <= 0) {
        if (p.pierce) p.struck = true; else p.dead = true;
        this.strike(att, tgt, p.r, p.k, { special: true });
        this.fx.push({ kind: 'burst-' + p.kind, x: p.pierce ? tgt.x : p.x, y: p.pierce ? 110 : p.y, tx: p.x, t: 0, life: 0.28, face: p.face });
      }
      if (p.g && p.y <= 20 && p.vy < 0 && !p.dead) { p.dead = true; this.shake = Math.max(this.shake, 6); this.emit('clang', { slot: p.owner }); this.fx.push({ kind: 'anchorland', x: p.x, y: 0, tx: p.x, t: 0, life: 0.35, face: p.face }); }
      const out = p.pierce ? 520 : 0;
      if (p.x < -out || p.x > WORLD + out || p.t > p.life) p.dead = true;
    }
    this.proj = this.proj.filter(p => !p.dead);
    for (const q of this.meteors) {
      q.t += dt;
      if (!q.struck && q.t >= q.warn) {
        q.struck = true; this.shake = Math.max(this.shake, q.big ? 10 : 6); this.emit('thud', { slot: q.owner });
        const tgt = this.foeOf(q.owner), att = this.f[q.owner];
        if (Math.abs(tgt.x - q.x) < 105 && tgt.y < 90) this.strike(att, tgt, q.r, q.k, { special: true });
      }
    }
    this.meteors = this.meteors.filter(q => q.t < q.life);
    for (const l of this.locks) {
      l.t += dt;
      if (l.t >= l.at) { l.done = true; this.strike(this.f[l.owner], this.foeOf(l.owner), l.r, l.k, { special: true }); }
    }
    this.locks = this.locks.filter(l => !l.done);
  }
  /* اللهيب: يتقدم لآخر الساحة، ويصيب من يكون واقف لما يوصله */
  updateStreams(dt) {
    for (const s of this.streams) {
      s.t += dt;
      const att = this.f[s.owner], tgt = this.foeOf(s.owner);
      if (att.state === 'hit' || att.state === 'fall' || att.state === 'down') { s.t = s.life; continue; }
      const end = s.face > 0 ? WORLD + 60 : -60;
      s.front = Math.min(Math.abs(end - s.x), FLAME_SPEED * s.t);
      const d = (tgt.x - att.x) * s.face;
      if (s.done || d < -20) continue;
      if (s.arrived < 0 && s.front >= (tgt.x - s.x) * s.face - 40) s.arrived = s.t;
      if (s.arrived < 0 || s.t - s.arrived > FLAME_HOLD) continue;
      if (tgt.state === 'crouch' || tgt.y >= FLAME_JUMP) continue;   // تفاداها
      if (this.strike(att, tgt, s.r, s.k, { special: true, unblockable: true })) { s.done = true; if (this.phase === 'ko') return; }
    }
    this.streams = this.streams.filter(s => s.t < s.life);
    for (const f of this.f) f.ducking = f.state === 'crouch' && this.streams.some(s => s.owner !== f.slot);
  }
  afterStep(dt) {
    if (this.car) { this.camera = (WORLD - VIEW) / 2; return; }
    const a = this.f[0], b = this.f[1];
    // الضربات القوية كانت تطيّر واحد برا الصورة: نرجّع اللي انضرب (أو الاثنين) لين المسافة تنشاف كلها
    const gap = Math.abs(b.x - a.x) - MAX_GAP;
    if (gap > 0) {
      const L = a.x < b.x ? a : b, R = L === a ? b : a;
      const hurt = f => f.state === 'fall' || f.state === 'down' || f.state === 'ko' || f.state === 'hit' || f.state === 'getup';
      if (hurt(L) && !hurt(R)) L.x += gap; else if (hurt(R) && !hurt(L)) R.x -= gap; else { L.x += gap / 2; R.x -= gap / 2; }
    }
    const tc = clamp((a.x + b.x) / 2 - VIEW / 2, 0, WORLD - VIEW);
    this.camera += (tc - this.camera) * (1 - Math.exp(-8 * dt));
    // الكاميرا ما تتأخر لدرجة إن أحد يختفي
    this.camera = clamp(clamp(this.camera, Math.max(a.x, b.x) - (VIEW - EDGE), Math.min(a.x, b.x) - EDGE), 0, WORLD - VIEW);
  }
}

root.MajlisEngine = { Match, Fighter, CAR, carDef, carTop, BASIC, AIR, SPECIAL, MUZZLE, IN0, WORLD, VIEW, STEP, clamp };
if (typeof module !== 'undefined') module.exports = root.MajlisEngine;
})(typeof window !== 'undefined' ? window : globalThis);
