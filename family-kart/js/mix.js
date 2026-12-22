const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* أصوات المكاين كل فريم: اللاعب واضح، والباقي حسب بعدهم، مع دوبلر وتوزيع يمين ويسار */
export function raceSound(A, race, pl, dt) {
  const N = pl.length, lastS = race.snd || (race.snd = []), P = pl.map(n => race.karts[n]), side = i => N < 2 ? 0 : (N === 2 ? i : i % 2) ? 0.55 : -0.55;
  race.karts.forEach((k, n) => {
    const me = k.pl, vm = k.vm || 38, v = clamp(k.v / vm, 0, 1.25), pre = !race.go; let th = k.fin ? 0.15 : k.ai && pre ? 0 : k.inp.th || 0; if (pre && (k.ai || k.inp.auto)) th = Math.sin(race.time * 3.1 + n * 1.9) > 0.35 ? 0.85 : 0; if (k.hit || k.inp.br) th = 0;
    const turn = Math.abs(k.st || 0), sk = k.air ? 0 : k.hit ? 0.8 * clamp(v * 3, 0, 1) : k.drift ? clamp(0.35 + v * 0.55 + (k.lv || 0) * 0.06, 0, 1) : k.inp.br && k.v > 8 ? 0.6 : turn > 0.85 && v > 0.8 ? 0.16 : 0, q = { free: pre, air: !!k.air, boost: k.boost > 0 || k.falc > 0, skid: sk, off: k.off, dop: 1, pan: 0 }; let vol;
    if (me >= 0) { vol = (N < 2 ? 0.62 : N === 2 ? 0.5 : 0.36) * (k.fin ? 0.4 : 1); q.pan = side(me); }
    else { let d = 1e9, b = 0; P.forEach((p, i) => { const e = Math.hypot(k.x - p.x, k.z - p.z); if (e < d) { d = e; b = i; } }); const p = P[b], dx = k.x - p.x, dz = k.z - p.z, o = lastS[n] ?? d; vol = d > 48 ? 0 : 0.34 / (1 + (d / 9) ** 2) / Math.sqrt(N); q.dop = clamp(1 - (d - o) / Math.max(dt, 0.008) / 340 * 1.4, 0.82, 1.2); lastS[n] = d; q.pan = N < 2 ? clamp((dz * Math.sin(p.yaw) - dx * Math.cos(p.yaw)) / Math.max(4, d), -1, 1) * 0.8 : side(b); }
    A.eng(n, dt, v, clamp(th, 0, 1), vol, q);
  });
}
