/* الصوت (WebAudio): أصوات مسجّلة من js/sfx.js للضربات والمعلّق، والباقي مولَّد بالكود */
(function () {
  let ctx = null, master = null, muted = localStorage.getItem('majlis.mute') === '1', noiseBuf = null, bus = null;
  const vol = { master: 8, hits: 10, ui: 10 };                       // من 0 إلى 10
  try { Object.assign(vol, JSON.parse(localStorage.getItem('majlis.vol') || '{}')); } catch (e) {}
  const buses = {};
  const HITS = ['swing', 'whiff', 'light', 'heavy', 'block', 'beam', 'big', 'zap', 'super', 'jump', 'land', 'thud'];
  // قوة كل صوت مسجّل؛ الضربات تتغير نبرتها شوي كل مرة عشان ما تتكرر بنفس الشكل
  const SFX = window.MAJLIS_SFX || {}, clips = {};
  const GAIN = { light: 0.6, heavy: 0.85, big: 1, block: 0.55, thud: 0.85 };
  const HIT_SAMPLES = Object.keys(GAIN);
  let lastCombo = 0;
  function load() {
    for (const n in SFX) SFX[n].forEach((b64, i) => {
      const raw = atob(b64), bytes = new Uint8Array(raw.length); for (let k = 0; k < raw.length; k++) bytes[k] = raw.charCodeAt(k);
      const p = ctx.decodeAudioData(bytes.buffer, buf => { (clips[n] = clips[n] || [])[i] = buf; }, () => {});
      if (p && p.catch) p.catch(() => {});
    });
  }
  function sample(n) {
    const list = (clips[n] || []).filter(Boolean); if (!list.length) return false;
    if (muted) return true;
    if (n === 'combo_v') { if (ctx.currentTime - lastCombo < 5) return true; lastCombo = ctx.currentTime; }   // ما يكررها كل شوي
    const s = ctx.createBufferSource(), g = ctx.createGain(), hit = HIT_SAMPLES.includes(n);
    s.buffer = list[Math.floor(Math.random() * list.length)]; if (hit) s.playbackRate.value = 0.94 + Math.random() * 0.12;
    g.gain.value = hit ? GAIN[n] : 0.9; s.connect(g); g.connect(bus); s.start(); return true;
  }
  function levels() {
    if (!master) return;
    master.gain.value = muted ? 0 : 0.7 * vol.master / 8;
    buses.hits.gain.value = vol.hits / 10; buses.ui.gain.value = vol.ui / 10;
  }
  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
    for (const k of ['hits', 'ui']) { buses[k] = ctx.createGain(); buses[k].connect(master); }
    bus = buses.ui; levels();
    load();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function tone(f, dur, type, vol, slide, delay) {
    if (!init() || muted) return; const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, q, slide, delay) {
    if (!init() || muted) return; const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq || 1500, t); f.Q.value = q || 1;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * slide), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const S = {
    move() { tone(520, 0.05, 'square', 0.08); },
    select() { tone(660, 0.07, 'square', 0.12); tone(990, 0.1, 'square', 0.12, 1, 0.06); },
    back() { tone(330, 0.09, 'square', 0.1, 0.7); },
    swing() { noise(0.12, 0.16, 2400, 0.8, 0.4); },
    whiff() { noise(0.1, 0.1, 1800, 0.8, 0.5); },
    light() { noise(0.09, 0.35, 1800, 0.7); tone(180, 0.08, 'triangle', 0.3, 0.5); },
    heavy() { noise(0.16, 0.5, 900, 0.7); tone(110, 0.16, 'triangle', 0.5, 0.5); tone(60, 0.2, 'sine', 0.5, 0.6); },
    block() { tone(900, 0.06, 'square', 0.15); noise(0.08, 0.25, 4000, 2); },
    beam() { tone(300, 0.35, 'sawtooth', 0.14, 3); noise(0.35, 0.18, 1200, 1.5, 3); },
    big() { tone(120, 0.6, 'sawtooth', 0.22, 4); noise(0.6, 0.25, 600, 1, 5); },
    zap() { noise(0.2, 0.28, 3500, 3, 0.3); tone(800, 0.15, 'sawtooth', 0.12, 0.3); },
    super() { tone(220, 0.55, 'sawtooth', 0.2, 4); tone(440, 0.55, 'square', 0.1, 4, 0.05); noise(0.5, 0.2, 800, 1, 6); },
    jump() { tone(280, 0.14, 'square', 0.1, 2); },
    land() { noise(0.07, 0.18, 400, 1); },
    thud() { tone(90, 0.22, 'sine', 0.6, 0.4); noise(0.18, 0.3, 300, 1); },
    ko() { tone(420, 0.7, 'sawtooth', 0.22, 0.25); tone(210, 0.9, 'square', 0.15, 0.3, 0.1); },
    ready() { tone(440, 0.14, 'square', 0.15); },
    vs() { tone(440, 0.14, 'square', 0.15); },
    fight() { tone(660, 0.12, 'square', 0.18); tone(880, 0.25, 'square', 0.18, 1, 0.1); tone(1320, 0.25, 'triangle', 0.14, 1, 0.1); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'square', 0.13, 1, i * 0.12)); },
    pair() { tone(880, 0.05, 'triangle', 0.1); },
    noenergy() { tone(160, 0.12, 'square', 0.12); }
  };
  window.MajlisAudio = {
    unlock() { if (init() && ctx.state === 'suspended') ctx.resume(); },
    play(n) { try { if (init()) bus = HITS.includes(n) ? buses.hits : buses.ui; if (!(init() && sample(n))) S[n] && S[n](); } catch (e) {} },
    volume(k) { return vol[k]; },
    setVolume(k, v) { vol[k] = Math.max(0, Math.min(10, Math.round(v))); localStorage.setItem('majlis.vol', JSON.stringify(vol)); levels(); },
    get muted() { return muted; },
    setMuted(v) { muted = !!v; localStorage.setItem('majlis.mute', muted ? '1' : '0'); levels(); }
  };
})();
