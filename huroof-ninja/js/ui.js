/* الشاشات وشريط اللعب */
import { ABC, NAMES, STAGES, COLORS, css } from './data.js';
import { abu } from './abu.js';
import { S } from './save.js';
import { G } from './game.js';
let root, hudEl, ban, timers = [];
export function init(act) {
  root = document.getElementById('ui'); hudEl = document.getElementById('hud'); ban = document.getElementById('ban');
  addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a, b.dataset.v); });
}
const later = (f, ms) => timers.push(setTimeout(f, ms));
export function clear() { timers.forEach(clearTimeout); timers = []; root.innerHTML = ''; ban.innerHTML = ''; }
const screen = (cls, html) => { clear(); root.innerHTML = `<div class="scr ${cls}">${html}</div>`; return root.firstChild; };
const tog = () => `<div class="row tog"><button class="btn mini ${S.mus ? '' : 'off'}" data-a="mus">🎵 الموسيقى</button><button class="btn mini ${S.sfx ? '' : 'off'}" data-a="sfx">🔊 الأصوات</button><button class="btn mini ${S.calm ? '' : 'off'}" data-a="calm">🐢 هادي</button></div>`;
const logo = () => '<h1 class="logo"><span data-t="حروف">حروف</span> <em data-t="نينجا">نينجا</em></h1>';
export function title() {
  screen('title', `${logo()}<div class="stagerow">${abu('ok')}<div class="menu"><button class="btn big" data-a="play">يلا نلعب</button><button class="btn" data-a="practice">تعلّم الحروف</button><button class="btn ghost" data-a="site">🏠 يما بوكس</button></div></div>${tog()}`);
}
/* كلام أبو الحروف: ينكتب حرف حرف، واللمسة تعدّي */
export function intro(done) {
  const lines = ['أنا أبو الحروف! 👋', 'اليوم بنتحدّاكم يا أبطال… تقدرون تقصّون الحروف وتجمعون الكلمات؟', 'اشخطوا على الحرف المطلوب، وابعدوا عن القنابل 💣', 'يلا وروني شطارتكم!'];
  const el = screen('hit sol-soft', `<div class="talk">${abu('ok')}<div class="bubble"><p id="say"></p><small>اضغط عشان تكمل</small></div></div><button class="btn mini skip" id="skip">تخطّي</button>`);
  const say = el.querySelector('#say'); let n = 0, k = 0, iv;
  const type = () => { clearInterval(iv); k = 0; say.textContent = ''; const t = [...lines[n]]; iv = setInterval(() => { say.textContent = t.slice(0, ++k).join(''); if (k >= t.length) clearInterval(iv); }, 45); timers.push(iv); };
  const end = () => { clearInterval(iv); done(); };
  el.addEventListener('click', e => { e.stopPropagation(); if (e.target.closest('#skip')) return end(); if (k < [...lines[n]].length) { clearInterval(iv); k = 999; say.textContent = lines[n]; return; } if (++n >= lines.length) return end(); type(); });
  type();
}
export function map() {
  const open = i => i === 0 || S.stars[i - 1] > 0;
  screen('sol-soft', `<div class="head"><button class="btn mini" data-a="title">رجوع</button><h2>اختار التحدّي</h2><span></span></div><div class="map">${STAGES.map((s, i) => `<button class="lv ${open(i) ? '' : 'lock'}" style="--c:${css(COLORS[i % 8])}" data-a="stage" data-v="${i}" ${open(i) ? '' : 'disabled'}><i>${open(i) ? s.ic : '🔒'}</i><b>${i + 1}. ${s.n}</b><small>${s.d}</small><u>${[1, 2, 3].map(k => `<s class="${(S.stars[i] || 0) >= k ? 'on' : ''}">★</s>`).join('')}</u></button>`).join('')}</div>`);
}
export function practicePick() {
  screen('sol-soft', `<div class="head"><button class="btn mini" data-a="title">رجوع</button><h2>أي حرف تبي تتعلّم؟</h2><span></span></div><div class="abc">${ABC.map((c, i) => `<button style="--c:${css(COLORS[i % 8])}" data-a="letter" data-v="${c}">${c}</button>`).join('')}</div>`);
}
const chips = arr => `<div class="letters">${arr.map((c, i) => `<span style="--c:${css(COLORS[(i * 3 + 4) % 8])}">${c}</span>`).join('')}</div>`;
export function card(r, first, go) {
  const st = G.stage; let text, show;
  if (st.mode === 'word') { text = `${first ? (st.ordered ? 'بالترتيب وبسرعة! ' : '') : 'الكلمة الجاية… '}اجمعوا حروف كلمة «${r.word}»`; show = `<div class="word"><i>${r.pic}</i><b>${r.word}</b></div>${chips([...r.word])}`; }
  else { text = r.letters.length > 1 ? `قصّوا حرف ${NAMES[r.letters[0]]} وحرف ${NAMES[r.letters[1]]}` : `قصّوا حرف ${NAMES[r.letters[0]]}`; show = chips(r.letters); }
  screen('dim', `<div class="talk">${abu('ok')}<div class="bubble"><small>${first ? `التحدّي ${G.si + 1}: ${st.n}` : `الجولة ${G.ri + 1} من ${G.rounds.length}`}</small><p>${text}</p>${show}<button class="btn big" data-a="go">يلا!</button></div></div>`);
  if (!first) later(go, 3200);
}
export function hud() {
  if (G.mode !== 'play' && G.mode !== 'practice') { hudEl.hidden = true; return; }
  hudEl.hidden = false; let goal = '';
  if (G.mode === 'play' && G.stage.mode === 'word') {
    const next = G.slots.findIndex(s => !s.done);
    goal = `<i>${G.rounds[G.ri].pic}</i>` + G.slots.map((s, i) => `<span class="slot ${s.done ? 'done' : ''} ${G.stage.ordered && i === next ? 'next' : ''}">${s.ch}</span>`).join('');
  } else goal = G.targets.map(t => `<span class="slot next">${t.ch}</span><b>${G.mode === 'practice' ? G.total : `${t.got}/${t.reps}`}</b>`).join('');
  const play = G.mode === 'play';
  hudEl.innerHTML = `<div class="hearts">${play ? [1, 2, 3].map(i => { const ago = G.t - G.lostT; return G.hearts >= i ? '<s>❤</s>' : i === G.hearts + 1 && ago >= 0 && ago < .7 ? `<s class="pop" style="animation-delay:-${ago.toFixed(2)}s">❤</s>` : '<s class="gone">❤</s>'; }).join('') : ''}</div><div class="goal">${goal}</div><div class="side">${play ? '<div class="clock"><b id="clk"></b><i><u id="bar"></u></i></div>' : ''}<button class="pause" data-a="pause" aria-label="إيقاف">❚❚</button></div>`;
  tick();
}
export function tick() {
  if (G.mode !== 'play') return; const c = document.getElementById('clk'); if (!c) return;
  const s = Math.ceil(G.time); if (c.textContent !== String(s)) { c.textContent = s; c.parentNode.classList.toggle('low', s <= 10); }
  document.getElementById('bar').style.width = Math.min(100, G.time / G.stage.time * 100) + '%';
}
export function banner(r) {
  const word = G.stage.mode === 'word';
  ban.innerHTML = word ? `<div class="ban"><i>${r.pic}</i><b>${r.word}</b><small>برافو عليكم! ${[...r.word].join(' ـ ')}</small></div>` : '<div class="ban"><i>🌟</i><b>أحسنتوا!</b></div>';
  later(() => { ban.innerHTML = ''; }, word ? 2700 : 1700);
}
export function pause() {
  screen('dim', `<h2>وقفة</h2><button class="btn big" data-a="resume">نكمّل</button>${G.mode === 'play' ? '<button class="btn" data-a="retry">من الأول</button><button class="btn" data-a="map">التحدّيات</button>' : '<button class="btn" data-a="practice">حرف ثاني</button>'}<button class="btn ghost" data-a="title">الرئيسية</button>${tog()}`);
}
export function win(n) {
  const last = G.si === STAGES.length - 1;
  screen('dim', `<div class="talk">${abu('happy')}<div class="bubble"><p>${last ? 'ما شاء الله! غلبتوا أبو الحروف! 🏆' : n === 3 ? 'ممتاز! ولا أروع!' : 'أحسنتوا، فزتوا!'}</p><div class="stars">${[1, 2, 3].map(i => `<s class="${n >= i ? 'on' : ''}" style="animation-delay:${i * .25}s">★</s>`).join('')}</div><div class="row">${last ? '' : `<button class="btn big" data-a="stage" data-v="${G.si + 1}">التحدّي الجاي</button>`}<button class="btn" data-a="retry">مرة ثانية</button><button class="btn ghost" data-a="map">التحدّيات</button></div></div></div>`);
}
export function lose(why) {
  screen('dim', `<div class="talk">${abu('sad')}<div class="bubble"><p>${why === 'time' ? 'خلص الوقت! قرّبتوا… جرّبوا مرة ثانية' : why === 'bomb' ? 'القنابل غلبتكم! خلصت القلوب، جرّبوا مرة ثانية' : 'خلصت القلوب الثلاثة! ركّزوا وجرّبوا مرة ثانية'}</p><div class="row"><button class="btn big" data-a="retry">مرة ثانية</button><button class="btn ghost" data-a="map">التحدّيات</button></div></div></div>`);
}
