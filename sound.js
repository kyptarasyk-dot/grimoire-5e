'use strict';
/* Звуковий рушій: музика, фон і ефекти, які телефон грає сам, без файлів.
   mkSound(ac, out) працює і зі звичайним AudioContext, і з OfflineAudioContext (для перевірок). */

const SCALE = { ion: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10], aeo: [0, 2, 3, 5, 7, 8, 10], har: [0, 2, 3, 5, 7, 8, 11], phd: [0, 1, 4, 5, 7, 8, 10] };
/* bpm — кроків-вісімок за хвилину / 2, st — кроків у такті, root — основний тон (MIDI), pr — послідовності акордів (ступені) */
const MOOD = {
  tavern: { n: 'Таверна', d: 'Лютня, флейта, притупування', bpm: 116, st: 6, sc: 'mix', root: 50, pr: [[0, 6, 3, 0], [0, 0, 6, 3], [0, 3, 6, 0]] },
  road: { n: 'Дорога', d: 'Спокійна мандрівка', bpm: 88, st: 8, sc: 'dor', root: 45, pr: [[0, 6, 3, 0], [0, 2, 6, 3], [0, 3, 2, 6]] },
  fairy: { n: 'Чарівний ліс', d: 'Арфа й дзвіночки', bpm: 100, st: 6, sc: 'lyd', root: 53, pr: [[0, 1, 0, 4], [0, 5, 1, 4]] },
  sea: { n: 'Море', d: 'Матроська пісня', bpm: 104, st: 6, sc: 'aeo', root: 45, pr: [[0, 6, 5, 6], [0, 0, 6, 0], [0, 2, 6, 0]] },
  desert: { n: 'Пустеля', d: 'Бубон і сопілка', bpm: 96, st: 8, sc: 'phd', root: 50, pr: [[0, 0, 1, 0], [0, 6, 1, 0]] },
  holy: { n: 'Храм', d: 'Хор і далекий дзвін', bpm: 60, st: 8, sc: 'ion', root: 48, pr: [[0, 3, 5, 4], [0, 5, 3, 0]] },
  sad: { n: 'Прощання', d: 'Тихо й сумно', bpm: 66, st: 8, sc: 'aeo', root: 45, pr: [[0, 5, 2, 6], [0, 3, 5, 4]] },
  mystery: { n: 'Таємниця', d: 'Обережні кроки', bpm: 64, st: 8, sc: 'har', root: 47, pr: [[0, 0, 5, 4], [0, 1, 0, 4]] },
  fear: { n: 'Страх', d: 'Щось дихає поруч', bpm: 52, st: 8, sc: 'phr', root: 38, pr: [[0, 1, 0, 1], [0, 0, 1, 4]] },
  chase: { n: 'Погоня', d: 'Швидко й тривожно', bpm: 152, st: 8, sc: 'aeo', root: 45, pr: [[0, 0, 5, 6], [0, 3, 5, 6]] },
  fight: { n: 'Бій', d: 'Барабани й струнні', bpm: 132, st: 8, sc: 'aeo', root: 50, pr: [[0, 5, 2, 6], [0, 0, 5, 6], [0, 3, 5, 4]] },
  boss: { n: 'Бос', d: 'Хор, сурми, нерівний ритм', bpm: 144, st: 7, sc: 'phr', root: 48, pr: [[0, 1, 0, 6], [0, 5, 1, 1]] },
  win: { n: 'Перемога', d: 'Сурми й бенкет', bpm: 120, st: 8, sc: 'ion', root: 50, pr: [[0, 3, 4, 0], [0, 5, 3, 4]] }
};
const AMB = { fire: 'Багаття', rain: 'Дощ', storm: 'Гроза', wind: 'Вітер', forest: 'Птахи', night: 'Нічні цвіркуни', river: 'Струмок', sea: 'Хвилі', cave: 'Печера', crowd: 'Гомін людей', ship: 'Скрип корабля', heart: 'Серце' };
const FX = { door: 'Скрип дверей', knock: 'Стукіт', sword: 'Меч', hit: 'Удар', boom: 'Вибух', thunder: 'Грім', magic: 'Чари', heal: 'Світло', dark: 'Темрява', roar: 'Рев', wolf: 'Вовк', bell: 'Дзвін', horn: 'Ріг', coins: 'Монети', glass: 'Скло', fail: 'Провал', gong: 'Гонг', step: 'Кроки' };

function mkSound(ac, out) {
  const sr = ac.sampleRate, R = Math.random, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const buf = (len, fn) => { const b = ac.createBuffer(1, Math.max(1, Math.floor(len * sr)), sr); fn(b.getChannelData(0)); return b; };
  const bus = { m: G(.8, out), a: G(.8, out), f: G(.9, out) };
  // луна
  const conv = ac.createConvolver(), ir = ac.createBuffer(2, Math.floor(sr * 2.4), sr);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const x = i / d.length; lp += ((R() * 2 - 1) - lp) * (.5 - .4 * x); d[i] = lp * Math.pow(1 - x, 3); } }
  conv.buffer = ir; const revM = G(.5, bus.m), revF = G(.45, bus.f), conv2 = ac.createConvolver(); conv2.buffer = ir; conv.connect(revM); conv2.connect(revF);
  const NB = {}; // шум: білий, рожевий, коричневий. Кінець плавно переходить у початок
  const noise = k => NB[k] ||= buf(7, d => {
    let a = 0, b = 0, c = 0, l = 0; const n = d.length, X = Math.floor(sr * .5);
    for (let i = 0; i < n; i++) { const w = R() * 2 - 1; if (k === 'w') d[i] = w * .5; else if (k === 'p') { a = .997 * a + w * .03; b = .96 * b + w * .06; c = .6 * c + w * .12; d[i] = (a + b + c) * 1.1; } else { l = (l + .02 * w) / 1.02; d[i] = l * 3.2; } }
    for (let i = 0; i < X; i++) { const t = i / X; d[i] = d[i] * Math.sqrt(t) + d[n - X + i] * Math.sqrt(1 - t); }
  });
  const loopN = (k, to, rate = 1) => { const s = ac.createBufferSource(); s.buffer = noise(k); s.loop = true; s.loopEnd = 6.5; s.playbackRate.value = rate; s.connect(to); s.start(ac.currentTime, R() * 6); return s; };
  /* Короткий шум з обвідною */
  const burst = (t, k, type, f, q, v, att, dec, to, f2) => { const g = G(0, to), b = filt(type, f, q, g), s = ac.createBufferSource(); s.buffer = noise(k); s.loop = true; s.connect(b); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0005, t + att + dec); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + att + dec); s.start(t, R() * 5); s.stop(t + att + dec + .05); };
  const tone = (t, type, f, v, att, dec, to, f2, hold = 0) => { const o = ac.createOscillator(), g = G(0, to); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + att + hold + dec); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); if (hold) g.gain.setValueAtTime(v, t + att + hold); g.gain.exponentialRampToValueAtTime(.0005, t + att + hold + dec); o.connect(g); o.start(t); o.stop(t + att + hold + dec + .05); return o; };

  /* ---------- Інструменти ---------- */
  const KS = {};
  const string = (m, br) => KS[m + br] ||= buf(br === 'h' ? 3 : 2, d => { // щипнута струна
    const N = Math.max(2, Math.round(sr / hz(m) - .5)), damp = br === 'h' ? .998 : .9945; let p = 0;
    for (let i = 0; i < N; i++) { const w = R() * 2 - 1; p = br === 'h' ? p * .75 + w * .25 : p * .45 + w * .55; d[i] = p; }
    for (let i = N + 1; i < d.length; i++) d[i] = damp * .5 * (d[i - N] + d[i - N - 1]);
    let mx = 0; for (let i = 0; i < d.length; i++) mx = Math.max(mx, Math.abs(d[i])); const L = d.length, e = sr * .1; for (let i = 0; i < L; i++) d[i] *= .9 / mx * (i > L - e ? (L - i) / e : 1);
  });
  const pluck = (t, m, v, to, br = 'l') => { const s = ac.createBufferSource(), g = G(v, to), N = Math.max(2, Math.round(sr / hz(m) - .5)); s.buffer = string(m, br); s.playbackRate.value = hz(m) * (N + .5) / sr; s.connect(g); s.start(t + R() * .008); };
  const flute = (t, m, len, v, to) => { const g = G(0, to), lp = filt('lowpass', 2600, .5, g), o = ac.createOscillator(), o2 = ac.createOscillator(), l = ac.createOscillator(), lg = G(0, o.frequency), h = G(.18, lp), f = hz(m);
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.setValueAtTime(f * .985, t); o.frequency.linearRampToValueAtTime(f, t + .06); o2.frequency.value = f * 2; l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .006, t + Math.min(len, .5)); l.connect(lg); o.connect(lp); o2.connect(h);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + Math.max(.06, len - .05)); g.gain.linearRampToValueAtTime(0, t + len + .09); for (const x of [o, o2, l]) { x.start(t); x.stop(t + len + .12); } burst(t, 'w', 'bandpass', f * 2, 2, v * .25, .02, .07, to); };
  const bowed = (t, m, len, v, to, br = 1100, att = .25) => { const g = G(0, to), lp = filt('lowpass', br, .6, g), a = Math.min(att, len * .5); for (const c of [-6, 5]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = c + R() * 2; o.connect(lp); o.start(t); o.stop(t + len + .45); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, len - .1)); g.gain.linearRampToValueAtTime(0, t + len + .4); };
  const choir = (t, m, len, v, to) => { const g = G(0, to), a = Math.min(.7, len * .4), O = [-9, 8].map(c => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = c; o.start(t); o.stop(t + len + .8); return o; }); for (const [f, q, k] of [[650, 5, 1], [1080, 7, .55], [2650, 9, .2]]) { const b = filt('bandpass', f, q, G(k, g)); O.forEach(o => o.connect(b)); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 2.4, t + a); g.gain.setValueAtTime(v * 2.4, t + Math.max(a, len - .2)); g.gain.linearRampToValueAtTime(0, t + len + .75); };
  const horn = (t, m, len, v, to) => { const g = G(0, to), lp = filt('lowpass', 300, .8, g); for (const c of [-5, 4]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = c; o.connect(lp); o.start(t); o.stop(t + len + .3); } lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(1500, t + .12); lp.frequency.linearRampToValueAtTime(700, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .07); g.gain.setValueAtTime(v * .85, t + Math.max(.08, len - .05)); g.gain.linearRampToValueAtTime(0, t + len + .2); };
  const bellT = (t, f, v, to, len = 2) => { for (const [k, a, l] of [[1, 1, 1], [2.01, .5, .7], [2.76, .35, .5], [5.4, .15, .25]]) tone(t, 'sine', f * k, v * a, .004, len * l, to); };
  const drum = (t, k, v, to) => {
    if (k === 'K') { tone(t, 'sine', 84, v, .004, .75, to, 40); burst(t, 'p', 'lowpass', 420, .7, v * .5, .002, .16, to); } // великий барабан
    else if (k === 'b') { tone(t, 'sine', 128, v * .8, .003, .28, to, 70); burst(t, 'p', 'lowpass', 900, .7, v * .3, .002, .05, to); } // бубон
    else if (k === 't') burst(t, 'w', 'bandpass', 1500, 1.2, v * .6, .002, .07, to);
    else if (k === 's') burst(t, 'w', 'highpass', 5200, .7, v * .22, .01, .06, to);
    else if (k === 'S') { burst(t, 'w', 'bandpass', 2100, .6, v * .55, .002, .14, to); tone(t, 'triangle', 190, v * .35, .002, .1, to, 130); }
  };

  /* ---------- Музика ---------- */
  function song(id, int) {
    const M = MOOD[id], o = G(0, bus.m), w = G({ holy: 2.6, mystery: 1.9, sad: 1.7, fairy: 1.5, road: 1.4, desert: 1.2, boss: .85 }[id] || 1, o), send = G(.3, conv); w.connect(send);
    const sc = SCALE[M.sc], dt = 60 / M.bpm / 2 * (M.st === 6 ? .92 : 1), bar = dt * M.st;
    const deg = (d, base = M.root) => base + 12 * Math.floor(d / 7) + sc[(d % 7 + 7) % 7];
    const pick = L => L[Math.floor(R() * L.length)];
    let n = 0, next = 0, prog = pick(M.pr), motif = [];
    /* Мелодія: коротка фраза, що повторюється з відповіддю */
    const mkMotif = dens => { const r = []; let p = pick([7, 9, 11]); for (let s = 0; s < M.st * 2;) { const L = R() < dens ? 1 : R() < .7 ? 2 : M.st === 7 ? 3 : 4, len = Math.min(L, M.st * 2 - s); if (R() < .88) r.push([s, len, p]); p += pick([-2, -1, -1, 1, 1, 2]); p = Math.max(5, Math.min(14, p)); s += len; } return r; };
    const DENS = { tavern: .6, sea: .45, desert: .5, win: .35, fairy: .4, chase: .3, fight: .25, boss: .2, road: .25, sad: .1, mystery: .1, holy: 0, fear: 0 }[id];
    const fitC = (p, c) => { const k = [c, c + 2, c + 4, c + 7, c + 9, c + 11, c + 14]; return k.reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a); };
    /* Мелодія одного такту (такт i у фразі з 4) */
    const melody = (t, c, i, fn, v) => { const half = i % 2, end = i === 3; for (const [s0, l, p] of motif) { const s = s0 - half * M.st; if (s < 0 || s >= M.st) continue; if (end && s >= M.st - 2) continue; const len = Math.min(l, M.st - s), strong = s % (M.st === 6 ? 3 : 4) === 0, q = strong || end ? fitC(p, c) : p; fn(t + s * dt, deg(q), len * dt * .93, v); } };
    function play(t) {
      const I = eng.int, i4 = n % 4, c = prog[i4], sec = Math.floor(n / 8) % 4, last = i4 === 3, ch = [c, c + 2, c + 4], low = M.root - 12;
      if (n % 8 === 0) { motif = mkMotif(DENS); if (n) prog = pick(M.pr); }
      const D = (p, v = .5) => [...p].forEach((k, s) => k !== '.' && drum(t + s * dt + (s % 2 ? R() * .006 : 0), k, v * (s ? .8 : 1) * (.9 + R() * .2), w));
      const arp = (pat, v, br, oct = 0) => pat.forEach((k, s) => k != null && pluck(t + s * dt, deg(c + k) + oct, v * (s % 3 ? .75 : 1), w, br));
      const pad = (v, br) => ch.forEach((d, i) => bowed(t, deg(d) + (i ? 0 : -0), bar, v, w, br, .5));
      if (id === 'tavern') { arp([0, 4, 7, 2, 4, 7], .3); pluck(t, deg(c, low), .38, w); pluck(t + 3 * dt, deg(c + 4, low), .28, w); if (I > 1) D(last ? 'b.tb.t' : 'b..t.t', .42); if (I > 2) D('s.ss.s', .4); if (sec !== 0 || I > 2) melody(t, c, i4, sec === 2 ? (a, m, l, v) => pluck(a, m + 12, v * 2, w) : (a, m, l, v) => flute(a, m + 12, l, v, w), .13); }
      else if (id === 'road') { arp(i4 % 2 ? [0, 4, 7, 9, 7, 4, 2, 4] : [0, 4, 7, 4, 9, 7, 4, null], .26); pluck(t, deg(c, low), .3, w); if (I > 1) { pad(.022, 800); } if (I > 2) D('b..b..t.', .3); if (sec % 2 || I > 2) melody(t, c, i4, (a, m, l, v) => sec === 3 ? bowed(a, m, l, v * .5, w, 1500, .12) : flute(a, m + 12, l, v, w), .11); }
      else if (id === 'fairy') { arp([0, 4, 7, 9, 11, 7], .22, 'h', 12); if (i4 % 2 === 0) choir(t, deg(c + 4), bar * 2, .016 * I, w); if (sec || I > 1) melody(t, c, i4, (a, m, l, v) => bellT(a, hz(m + 24), v, w, 1.2), .05); if (I > 2) D('s..s.s', .3); pluck(t, deg(c, low) + 12, .26, w, 'h'); }
      else if (id === 'sea') { pluck(t, deg(c, low), .42, w); pluck(t + 3 * dt, deg(c + 4, low), .32, w); for (const s of [1, 2, 4, 5]) ch.forEach((d, j) => pluck(t + s * dt + j * .012, deg(d), .12, w)); if (I > 1) D('K..b..', .4); if (I > 2) D('..t..t', .5); if (sec !== 1 || I > 2) melody(t, c, i4, (a, m, l, v) => sec === 2 ? bowed(a, m, l, v * .5, w, 1400, .08) : flute(a, m + 12, l, v, w), .12); }
      else if (id === 'desert') { bowed(t, deg(0, low), bar, .06, w, 500, .4); D(['b..tb.t.', 'b.tbt.tt', 'b..tb.t.', 'b.tbtttt'][i4], .16 + .12 * I); if (I > 2) D('s.s.s.s.', .4); if (i4 % 2 === 0) arp([0, null, 4, null, 7, 4, null, 2], .24); if (sec !== 0 || I > 1) melody(t, c, i4, (a, m, l, v) => { if (l > dt * 1.5 && R() < .5) { flute(a, m + 13, dt * .35, v, w); flute(a + dt * .35, m + 12, l - dt * .35, v, w); } else flute(a, m + 12, l, v, w); }, .12); }
      else if (id === 'holy') { ch.forEach(d => choir(t, deg(d), bar, .02 + .008 * I, w)); choir(t, deg(c, low), bar, .04, w); if (i4 === 0) bellT(t, hz(deg(0)), .1, w, 5); if (I > 1 && i4 % 2) pluck(t + 4 * dt, deg(c + 7), .18, w, 'h'); if (I > 2) pad(.02, 900); }
      else if (id === 'sad') { arp([0, null, 4, null, 7, null, 4, null], .26); pluck(t, deg(c, low), .26, w); if (I > 1) bowed(t, deg(c, low), bar, .05, w, 600, .6); if (sec || I > 2) melody(t, c, i4, (a, m, l, v) => bowed(a, m, l, v, w, 1300, .15), .055); }
      else if (id === 'mystery') { bowed(t, deg(c, low), bar, .06, w, 420, .8); if (I > 1) pad(.016, 650); const s = [0, 3, 5][i4 % 3]; pluck(t + s * dt, deg(c + pick([0, 2, 4, 7])) + 12, .22, w, 'h'); if (R() < .5) pluck(t + 6 * dt, deg(c + 4), .18, w, 'h'); if (sec % 2) melody(t, c, i4, (a, m, l, v) => bellT(a, hz(m + 12), v, w, 1.8), .05); if (I > 2) D('b.....b.', .3); }
      else if (id === 'fear') { const r = deg(0, low); if (i4 % 2 === 0) { bowed(t, r, bar * 2, .13, w, 260, 1.5); bowed(t, r + 1, bar * 2, .035 * I, w, 300, 2.5); } if (R() < .35 * I) { const m = r + pick([47, 48, 53, 54]); bowed(t + R() * bar, m, bar * .8, .008, w, 3500, 1.5); bowed(t + R() * bar, m + 1, bar * .8, .007, w, 3500, 1.5); } D(last && I > 1 ? 'K.b.....' : 'K.......', .3 + .1 * I); if (R() < .3) burst(t + R() * bar, 'p', 'bandpass', 500 + R() * 700, 3, .12, 1.2, 1.4, w); if (I > 2 && R() < .4) choir(t, r + 24 + pick([0, 1, 6]), bar, .02, w); }
      else if (id === 'chase') { for (let s = 0; s < 8; s++) bowed(t + s * dt, deg(c + [0, 0, 4, 0, 2, 0, 4, 2][s]), dt * .45, .06, w, 1500, .012); pluck(t, deg(c, low), .4, w); D(last ? 'K.tKt.SS' : 'K.t.b.tt', .35 + .1 * I); if (I > 1) D('ssssssss', .4); if (sec || I > 2) melody(t, c, i4, (a, m, l, v) => bowed(a, m + 12, l, v, w, 1900, .04), .05); }
      else if (id === 'fight') { for (let s = 0; s < 8; s++) bowed(t + s * dt, deg(c + (s % 4 === 3 ? 2 : s === 6 ? 4 : 0), low + (s % 2 ? 12 : 0)), dt * .5, .085, w, 1200, .012); D(last ? 'K.KbKbSS' : 'K..bK.b.', .5 + .1 * I); if (I > 1) D('..S...S.', .4); if (I > 2) { D('tttttttt', .22); pad(.02, 1300); } if (sec || I > 1) melody(t, c, i4, (a, m, l, v) => horn(a, m, l, v, w), .085); }
      else if (id === 'boss') { for (let s = 0; s < 7; s++) bowed(t + s * dt, deg(c, low) + ([0, 0, 12, 0, 0, 12, 1][s]), dt * .5, .1, w, 900, .012); D(last ? 'KbKbKSS' : 'K.bK.bb', .6 + .1 * I); if (I > 1) { ch.forEach(d => choir(t, deg(d), bar, .03, w)); D('..S..S.', .45); } if (I > 2) D('ttttttt', .25); if (sec || I > 1) melody(t, c, i4, (a, m, l, v) => { horn(a, m - 12, l, v, w); if (I > 2) horn(a, m, l, v * .5, w); }, .1); if (n % 8 === 0) bellT(t, hz(deg(0, low)), .16, w, 4); }
      else if (id === 'win') { pluck(t, deg(c, low), .4, w); arp([0, 4, 7, 4, 9, 7, 4, 7], .2); D(last ? 'K.bKbbSS' : 'K.b.K.b.', .4); if (I > 1) D('s.sss.ss', .4); melody(t, c, i4, (a, m, l, v) => { horn(a, m, l, v, w); if (I > 2) flute(a, m + 12, l, v, w); }, .08); }
      n++;
    }
    const t0 = ac.currentTime; o.gain.setValueAtTime(0, t0); o.gain.linearRampToValueAtTime(1, t0 + 1.5); next = t0 + .12;
    return { id, tick(to) { if (next < ac.currentTime - 1) next = ac.currentTime + .1; while (next < to) { play(next); next += bar; } }, stop(s = 1.8) { const t = ac.currentTime; o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + s); setTimeout(() => { o.disconnect(); send.disconnect(); }, s * 1000 + 4500); } };
  }

  /* ---------- Фон ---------- */
  let crowdB;
  const crowdBuf = () => crowdB ||= (() => { // далекі голоси: кілька «людей» бурмочуть складами
    const f = 16000, L = 11, b = ac.createBuffer(1, f * L, f), d = b.getChannelData(0);
    for (let v = 0; v < 12; v++) { const base = 90 + R() * 130, far = .4 + R() * .6; let t = R(), ph = 0; while (t < L - .4) { if (R() < .16) { t += .3 + R() * 1.3; continue; } const len = .08 + R() * .16, p = base * (.88 + R() * .3), F1 = 280 + R() * 480, F2 = 850 + R() * 1300; let a1 = 0, a2 = 0, b1 = 0, b2 = 0; const r = .965, c1 = 2 * r * Math.cos(2 * Math.PI * F1 / f), c2 = 2 * r * Math.cos(2 * Math.PI * F2 / f), s0 = Math.floor(t * f), N = Math.floor(len * f);
        for (let i = 0; i < N; i++) { ph += p / f; if (ph > 1) ph--; const x = (ph * 2 - 1) * .5 + (R() - .5) * .25, y = x + c1 * a1 - r * r * a2, z = x + c2 * b1 - r * r * b2; a2 = a1; a1 = y; b2 = b1; b1 = z; d[s0 + i] += (y * .06 + z * .03) * far * Math.sin(Math.PI * i / N); } t += len * (.9 + R() * .5); } }
    let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] *= .8 / m; return b;
  })();
  function thunder(t, v, to) { burst(t, 'b', 'lowpass', 900, .5, v, .03, .5, to, 200); burst(t + .15, 'b', 'lowpass', 320, .5, v * 1.3, .4, 3.8, to, 60); for (let i = 0; i < 3; i++) burst(t + .5 + R() * 1.8, 'b', 'lowpass', 260, .5, v * .7 * R(), .2, 1, to, 70); }
  function amb(id, vol) {
    const o = G(0, bus.a), src = [], t0 = ac.currentTime; let ev = [], next = {};
    const N = (k, type, f, q, v, rate) => { const g = G(v, o); src.push(loopN(k, filt(type, f, q, g), rate)); return g; };
    const lfo = (p, f, a) => { const l = ac.createOscillator(), g = G(a, p); l.frequency.value = f; l.connect(g); l.start(); src.push(l); };
    /* Події: [найменша пауза, найбільша пауза, що робити] */
    const on = (a, b, fn) => { ev.push([a, b, fn]); next[ev.length - 1] = t0 + R() * b; };
    if (id === 'rain' || id === 'storm') { N('w', 'bandpass', 2600, .4, .26); N('p', 'lowpass', 700, .5, .3); on(.03, .16, t => burst(t, 'w', 'bandpass', 2500 + R() * 4000, 5, .05 + R() * .07, .001, .025, o)); if (id === 'storm') { const g = N('b', 'lowpass', 420, .7, .5); lfo(g.gain, .09, .25); on(9, 26, t => thunder(t, .35 + R() * .5, o)); } }
    else if (id === 'wind') { const g = G(.5, o), f = filt('bandpass', 480, 2.2, g); src.push(loopN('p', f)); lfo(f.frequency, .07, 220); lfo(f.frequency, .19, 90); lfo(g.gain, .11, .25); N('b', 'lowpass', 240, .5, .4); }
    else if (id === 'fire') { const g = N('b', 'lowpass', 340, .6, .55); lfo(g.gain, .6, .1); N('p', 'bandpass', 900, .5, .06); on(.03, .35, t => burst(t, 'w', 'bandpass', 1200 + R() * 3600, 2, .1 + R() * R() * .5, .001, .012 + R() * .03, o)); on(2, 7, t => { for (let i = 0; i < 5; i++) burst(t + R() * .22, 'w', 'bandpass', 900 + R() * 2000, 2, .3 * R() + .1, .001, .03, o); }); }
    else if (id === 'river') { N('p', 'bandpass', 900, .5, .35); N('w', 'bandpass', 2400, .7, .07); on(.05, .22, t => { const f = 350 + R() * 900; tone(t, 'sine', f, .03 + R() * .035, .01, .06 + R() * .05, o, f * (1.2 + R() * .7)); }); }
    else if (id === 'sea') { N('b', 'lowpass', 300, .5, .4); on(6, 9, t => { burst(t, 'p', 'lowpass', 500, .4, .5, 2.6, 4.2, o, 1600); burst(t + 1.8, 'w', 'highpass', 2200, .4, .13, 1, 3.6, o); }); on(17, 40, t => { for (let i = 0; i < 3 + R() * 3; i++) { const f = 1500 + R() * 250; tone(t + i * .34, 'triangle', f, .022, .05, .2, o, f * .68); } }); }
    else if (id === 'forest') { N('p', 'bandpass', 1500, .4, .05); const g = N('p', 'lowpass', 500, .4, .12); lfo(g.gain, .08, .06); on(.9, 3.6, t => { const f = 2300 + R() * 2300, k = Math.floor(R() * 4), n = 2 + Math.floor(R() * 6), v = .012 + R() * .035; for (let i = 0; i < n; i++) { const s = t + i * (.09 + k * .035); tone(s, 'sine', f * (k === 1 ? 1 + i * .05 : 1), v, .012, .05 + k * .03, o, f * (k === 2 ? 1.3 : k === 3 ? .75 : 1.12)); } }); on(11, 30, t => { for (const i of [0, 1]) tone(t + i * .42, 'sine', i ? 560 : 700, .035, .03, .2, o, i ? 545 : 680, .06); }); }
    else if (id === 'night') { N('p', 'lowpass', 420, .4, .13); for (const [f, r, v] of [[4300, 15, .014], [3900, 21, .010], [4800, 12, .008]]) { const c = ac.createOscillator(), a = G(0, o), p = G(v, a.gain), q = ac.createOscillator(), e = G(.5, a), sl = ac.createOscillator(), sg = G(.5, e.gain); c.frequency.value = f; q.type = 'square'; q.frequency.value = r; sl.type = 'square'; sl.frequency.value = .7 + R() * .6; a.disconnect(); const z = G(0, o); a.connect(z); z.gain.value = .5; sl.connect(G(.5, z.gain)); q.connect(p); c.connect(a); for (const x of [c, q, sl]) { x.start(); src.push(x); } } on(14, 38, t => { for (const i of [0, 1, 2]) tone(t + [0, .5, .78][i], 'sine', 330, .05, .06, .25, o, 300, i === 1 ? .05 : .15); }); }
    else if (id === 'cave') { const g = N('b', 'lowpass', 160, 1.5, .9); lfo(g.gain, .05, .3); const w = G(1, conv2); on(.8, 4.2, t => { const f = 900 + R() * 1300, v = .05 + R() * .09; tone(t, 'sine', f, v, .002, .07, o, f * 1.6); tone(t, 'sine', f, v, .002, .07, w, f * 1.6); tone(t + .24, 'sine', f, v * .3, .002, .07, o, f * 1.6); }); on(20, 50, t => burst(t, 'p', 'bandpass', 260, 4, .3, 1.8, 2.6, o, 170)); src.push({ stop() { w.disconnect(); } }); }
    else if (id === 'crowd') { for (const [r, v] of [[1, .5], [.87, .4]]) { const s = ac.createBufferSource(); s.buffer = crowdBuf(); s.loop = true; s.playbackRate.value = r; s.connect(filt('lowpass', 1900, .4, G(v, o))); s.start(t0, R() * 9); src.push(s); } on(1.2, 5, t => { const f = 2300 + R() * 1700; bellT(t, f, .02 + R() * .025, o, .25); if (R() < .4) bellT(t + .09, f * 1.07, .02, o, .2); }); on(5, 14, t => burst(t, 'b', 'lowpass', 300, 1, .5, .003, .12, o)); }
    else if (id === 'ship') { const g = N('b', 'lowpass', 260, .7, .5); lfo(g.gain, .13, .3); on(2.2, 6, t => { const f = 130 + R() * 130, len = .5 + R() * .7, q = G(0, o), b = filt('bandpass', 700, 4, q), s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * .3, t); s.frequency.linearRampToValueAtTime(f * .5, t + len * .5); s.frequency.linearRampToValueAtTime(f * .25, t + len); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(.16, t + len * .3); q.gain.linearRampToValueAtTime(0, t + len); s.connect(b); s.start(t); s.stop(t + len + .05); }); on(5, 9, t => burst(t, 'p', 'lowpass', 600, .5, .3, 1.2, 2.2, o)); }
    else if (id === 'heart') on(.98, .98, t => { tone(t, 'sine', 62, .8, .012, .18, o, 42); tone(t + .28, 'sine', 54, .55, .012, .2, o, 38); });
    o.gain.setValueAtTime(0, t0); o.gain.linearRampToValueAtTime(vol, t0 + 1.5);
    return { id, vol(v) { o.gain.cancelScheduledValues(ac.currentTime); o.gain.setTargetAtTime(v, ac.currentTime, .1); }, tick(to) { ev.forEach(([a, b, fn], i) => { if (next[i] < ac.currentTime - 1) next[i] = ac.currentTime + .05; for (let k = 0; next[i] < to && k < 90; k++) { fn(next[i]); next[i] += a + R() * (b - a); } }); }, stop(s = 1.5) { const t = ac.currentTime; o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + s); setTimeout(() => { src.forEach(x => { try { x.stop(); } catch (e) {} }); o.disconnect(); }, s * 1000 + 100); } };
  }

  /* ---------- Ефекти ---------- */
  function fx(id, t = ac.currentTime + .02) {
    const o = G({ boom: .6, roar: .75, coins: 1.5, glass: 1.4, sword: 1.4 }[id] || 1, bus.f), s = G(.5, conv2); o.connect(s);
    if (id === 'door') { const b = filt('bandpass', 900, 5, G(.5, o)), x = ac.createOscillator(), g = G(0, b); x.type = 'sawtooth'; x.frequency.setValueAtTime(38, t); x.frequency.linearRampToValueAtTime(88, t + .7); x.frequency.linearRampToValueAtTime(52, t + 1.2); x.frequency.linearRampToValueAtTime(115, t + 1.7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .15); g.gain.setValueAtTime(.8, t + 1.5); g.gain.linearRampToValueAtTime(0, t + 1.75); x.connect(g); x.start(t); x.stop(t + 1.8); burst(t + 1.95, 'b', 'lowpass', 400, 1, 1.2, .003, .25, o); }
    else if (id === 'knock') for (const i of [0, .28, .56]) { tone(t + i, 'sine', 170, .7, .002, .11, o, 95); burst(t + i, 'p', 'bandpass', 600, 1, .6, .001, .05, o); }
    else if (id === 'sword') { burst(t, 'w', 'bandpass', 3200, 2, .35, .05, .18, o, 7000); for (const f of [2100, 3370, 4630, 6120]) tone(t + .12, 'triangle', f * (1 + R() * .03), .11, .002, .5 + R() * .5, o); burst(t + .12, 'w', 'highpass', 3500, .7, .4, .001, .05, o); }
    else if (id === 'hit') { tone(t, 'sine', 150, .9, .002, .2, o, 48); burst(t, 'p', 'lowpass', 1300, .7, .9, .001, .09, o); }
    else if (id === 'boom') { tone(t, 'sine', 95, 1, .004, 1.3, o, 26); burst(t, 'p', 'lowpass', 2600, .4, 1.1, .004, 1.6, o, 90); burst(t, 'w', 'bandpass', 1500, .5, .4, .001, .2, o); for (let i = 0; i < 9; i++) burst(t + .4 + R() * 1.2, 'w', 'bandpass', 800 + R() * 2500, 2, .12, .001, .04, o); }
    else if (id === 'thunder') thunder(t, .9, o);
    else if (id === 'magic') { for (let i = 0; i < 16; i++) { const f = hz(72 + [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 5)); tone(t + i * .055, 'sine', f, .13, .004, .5, o); } burst(t, 'w', 'bandpass', 1500, 3, .18, .5, .8, o, 6500); }
    else if (id === 'heal') { for (const [i, m] of [60, 64, 67, 72, 76].entries()) { bellT(t + i * .12, hz(m + 12), .12, o, 2.2); choir(t, m, 1.6, .025, o); } }
    else if (id === 'dark') { for (const m of [36, 37, 42]) bowed(t, m, 2.2, .16, o, 500, .7); burst(t, 'p', 'bandpass', 900, 3, .5, 1.5, .9, o, 180); }
    else if (id === 'roar') { const b = filt('lowpass', 900, 1, G(.9, o)), g = G(0, b); for (const f of [62, 66, 93]) { const x = ac.createOscillator(), l = ac.createOscillator(), lg = G(f * .25, x.frequency); x.type = 'sawtooth'; x.frequency.setValueAtTime(f, t); x.frequency.linearRampToValueAtTime(f * 1.7, t + .5); x.frequency.linearRampToValueAtTime(f * .7, t + 1.9); l.frequency.value = 23 + R() * 9; l.connect(lg); x.connect(g); x.start(t); l.start(t); x.stop(t + 2); l.stop(t + 2); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.45, t + .25); g.gain.setValueAtTime(.45, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.95); burst(t, 'p', 'bandpass', 420, 1, .9, .3, 1.6, o); }
    else if (id === 'wolf') { const g = G(0, filt('lowpass', 1400, .6, o)), x = ac.createOscillator(), y = ac.createOscillator(), yg = G(.25, g); x.type = 'triangle'; for (const [q, k] of [[x, 1], [y, 2]]) { q.frequency.setValueAtTime(290 * k, t); q.frequency.linearRampToValueAtTime(520 * k, t + .6); q.frequency.linearRampToValueAtTime(545 * k, t + 1.7); q.frequency.linearRampToValueAtTime(330 * k, t + 2.7); q.start(t); q.stop(t + 2.8); } x.connect(g); y.connect(yg); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .4); g.gain.setValueAtTime(.35, t + 1.8); g.gain.linearRampToValueAtTime(0, t + 2.75); }
    else if (id === 'bell') bellT(t, 196, .45, o, 5);
    else if (id === 'gong') { for (const k of [1, 1.48, 2.1, 2.63, 3.4, 4.2]) tone(t, 'sine', 82 * k, .3 / k, .03, 5 / Math.sqrt(k), o); burst(t, 'w', 'bandpass', 2200, .6, .14, .2, 2.2, o); }
    else if (id === 'horn') { horn(t, 50, .5, .3, o); horn(t + .55, 57, 1.6, .32, o); horn(t + .55, 50, 1.6, .2, o); }
    else if (id === 'coins') for (let i = 0; i < 11; i++) { const q = t + i * .06 + R() * .05; for (const f of [3900, 5300, 7200]) tone(q, 'sine', f * (1 + R() * .12), .07, .001, .1 + R() * .15, o); }
    else if (id === 'glass') { burst(t, 'w', 'highpass', 3000, .7, .7, .001, .14, o); for (let i = 0; i < 18; i++) tone(t + R() * R() * .7, 'sine', 2500 + R() * 5500, .09, .001, .06 + R() * .22, o); }
    else if (id === 'fail') for (const [i, m] of [55, 54, 53, 52].entries()) { const L = i === 3 ? 1.3 : .33; horn(t + i * .38, m, L, .3, o); }
    else if (id === 'step') for (let i = 0; i < 6; i++) { burst(t + i * .52 + R() * .03, 'p', 'lowpass', i % 2 ? 420 : 520, 1, .7, .004, .1, o); burst(t + i * .52 + .09, 'w', 'bandpass', 1700, 1, .06, .01, .06, o); }
    setTimeout(() => { o.disconnect(); s.disconnect(); }, 9000);
  }
  const eng = { ac, bus, int: 2, song, amb, fx, string };
  return eng;
}
