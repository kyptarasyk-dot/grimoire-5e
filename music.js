'use strict';
/* Екран «Музика й звуки»: сцени одним дотиком, фон, ефекти, власні файли */

/* Готові сцени: [назва, музика, сила музики, фон {звук: гучність}] */
const SCENE = {
  tavern: ['Таверна', 'tavern', 2, { crowd: .7, fire: .5 }], road: ['У дорозі', 'road', 2, { forest: .5, wind: .25 }], camp: ['Нічна стоянка', 'road', 1, { fire: .8, night: .6 }], forest: ['Чарівний ліс', 'fairy', 2, { forest: .6 }],
  city: ['Місто й ринок', 'tavern', 1, { crowd: .8 }], ship: ['На кораблі', 'sea', 2, { sea: .7, ship: .6 }], desert: ['Пустеля', 'desert', 2, { wind: .5 }], snow: ['Завірюха', 'mystery', 1, { wind: .9 }],
  cave: ['Підземелля', 'mystery', 2, { cave: .9 }], temple: ['Храм', 'holy', 2, { wind: .15 }], swamp: ['Болото', 'fear', 1, { night: .8, river: .2 }], haunt: ['Моторошно', 'fear', 2, { wind: .4, heart: .35 }],
  storm: ['Буря', 'chase', 1, { storm: .9, wind: .4 }], fight: ['Бій', 'fight', 2, {}], boss: ['Фінальний бій', 'boss', 3, {}], win: ['Бенкет', 'win', 2, { crowd: .6 }]
};
const ENV_SC = { c: 'city', p: 'road', f: 'road', m: 'snow', s: 'swamp', w: 'ship', d: 'desert', a: 'snow', u: 'cave', r: 'cave', x: 'forest' };
const blankSnd = () => ({ v: { m: .7, a: .7, f: .8 }, my: [] });

const SN = { eng: null, song: null, amb: {}, int: 2, now: '', timer: 0, trk: null, el: null, files: null, quiet: null };
const sndOn = () => !!(SN.song || SN.trk || Object.keys(SN.amb).length);
function sndEng() {
  if (!SN.eng) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { toast('Цей браузер не вміє грати звук'); return null; }
    const ac = new AC({ latencyHint: 'playback' }), c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.connect(ac.destination);
    SN.eng = mkSound(ac, c); sndVol();
  }
  SN.eng.ac.resume?.(); SN.eng.int = SN.int; return SN.eng;
}
function sndVol() { const v = db.snd.v; if (SN.eng) for (const k of ['m', 'a', 'f']) SN.eng.bus[k].gain.setTargetAtTime(v[k] * v[k] * 1.4, SN.eng.ac.currentTime, .05); if (SN.el) SN.el.volume = v.m; }
/* Тихий файл не дає телефону приспати програму з вимкненим екраном і показує кнопку «Пауза» у шторці */
function keepAwake(on) {
  if (!SN.quiet) { const n = 8000 * 12, b = new ArrayBuffer(44 + n), d = new DataView(b), w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); new Uint8Array(b, 44).fill(128); SN.quiet = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); SN.quiet.loop = true; }
  if (on) SN.quiet.play().catch(() => {}); else SN.quiet.pause();
  if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = on ? new MediaMetadata({ title: SN.now || 'Музика й звуки', artist: 'Гримуар 5e' }) : null; navigator.mediaSession.setActionHandler('pause', () => { sndStop(); render(1); }); navigator.mediaSession.setActionHandler('stop', () => { sndStop(); render(1); }); } catch (e) {} }
}
function sndTick() { const e = SN.eng; if (!e) return; const to = e.ac.currentTime + 2.6; SN.song?.tick(to); for (const k in SN.amb) SN.amb[k].s.tick(to); }
function sndSync() { const on = sndOn(); clearInterval(SN.timer); SN.timer = 0; if (on) { sndTick(); SN.timer = setInterval(sndTick, 700); } else SN.now = ''; keepAwake(on); }
function setSong(id) { trkStop(); SN.song?.stop(); SN.song = null; if (id) { const e = sndEng(); if (e) SN.song = e.song(id); } }
function setAmb(id, v) { if (SN.amb[id]) { if (v) { SN.amb[id].v = v; SN.amb[id].s.vol(v); } else { SN.amb[id].s.stop(); delete SN.amb[id]; } } else if (v) { const e = sndEng(); if (e) SN.amb[id] = { v, s: e.amb(id, v) }; } }
function sndStop() { setSong(''); Object.keys(SN.amb).forEach(k => setAmb(k, 0)); SN.now = ''; sndSync(); }
function trkStop() { const a = SN.el; SN.trk = null; SN.el = null; if (!a) return; const v0 = a.volume; let i = 0; const t = setInterval(() => { a.volume = Math.max(0, v0 * (1 - ++i / 12)); if (i >= 12) { clearInterval(t); a.pause(); URL.revokeObjectURL(a.src); } }, 100); }
async function trkPlay(id) {
  const f = await fileDb('get', id).catch(() => null); if (!f) { toast('Файл не знайдено'); return false; }
  SN.song?.stop(); SN.song = null; trkStop();
  const a = new Audio(URL.createObjectURL(f.blob)); a.loop = true; a.volume = db.snd.v.m; SN.el = a; SN.trk = id;
  try { await a.play(); } catch (e) { SN.el = null; SN.trk = null; toast('Телефон не може відтворити цей файл'); return false; }
  return true;
}
async function playScene(n, m, int, A, trk) {
  SN.int = int; if (SN.eng) SN.eng.int = int;
  Object.keys(SN.amb).filter(k => !A[k]).forEach(k => setAmb(k, 0)); Object.entries(A).forEach(([k, v]) => setAmb(k, v));
  if (trk) await trkPlay(trk); else if (!m || SN.song?.id !== m) setSong(m);
  SN.now = n; sndSync(); render(1);
}

/* Власні файли лежать у пам'яті браузера (IndexedDB) і нікуди не надсилаються */
let fdb;
const openF = () => fdb ||= new Promise((ok, no) => { const r = indexedDB.open('grimoire5e-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('f', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { fdb = null; no(r.error); }; });
async function fileDb(op, x) { const d = await openF(); return new Promise((ok, no) => { const t = d.transaction('f', ['put', 'delete'].includes(op) ? 'readwrite' : 'readonly'), q = t.objectStore('f')[op](x); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error || q.error); }); }
async function loadFiles() { try { SN.files = (await fileDb('getAll')).map(f => ({ id: f.id, n: f.n, s: f.blob.size })).sort((a, b) => a.n.localeCompare(b.n, 'uk')); } catch (e) { SN.files = []; } }
async function addFiles(t) {
  const L = [...t.files]; t.value = ''; let n = 0;
  for (const f of L) { if (!/^audio\/|^video\/(mp4|webm|ogg)/.test(f.type) && !/\.(mp3|ogg|m4a|wav|flac|opus|aac)$/i.test(f.name)) { toast('Це не музика: ' + f.name); continue; } try { await fileDb('put', { id: uid(), n: f.name.replace(/\.[^.]+$/, '').slice(0, 80), blob: f }); n++; } catch (e) { toast('Не вистачило місця для «' + f.name + '»'); break; } }
  if (n) { navigator.storage?.persist?.().catch(() => {}); toast(`Додано файлів: ${n}`); } await loadFiles(); if (parts()[0] === 'music') render(1);
}

const slider = (k, v, t) => `<input type="range" min="0" max="100" step="1" data-i="${k}" value="${Math.round(v * 100)}" aria-label="${t}">`;
const tiles = (o, on, a) => `<div class="tiles">${Object.entries(o).map(([k, t]) => `<button class="chip ${on(k) ? 'on' : ''}" aria-pressed="${!!on(k)}" data-a="${a}" data-v="${E(k)}">${E(t)}</button>`).join('')}</div>`;
const MUSICV = {
  music() {
    head('Музика й звуки', 1);
    const S = db.snd;
    if (!SN.files) loadFiles().then(() => { if (parts()[0] === 'music') render(1); });
    $('#main').innerHTML = `<section><h2>Сцени</h2><p class="mut">Один дотик вмикає музику разом зі звуками місця. Попередня сцена плавно стихає.</p>${tiles(Object.fromEntries(Object.entries(SCENE).map(([k, s]) => [k, s[0]])), k => SN.now === SCENE[k][0], 'sscene')}`
      + (S.my.length ? `<h3>Мої сцени</h3>${S.my.map((s, i) => `<div class="row" style="margin-bottom:7px"><button class="chip g ${SN.now === s.n ? 'on' : ''}" data-a="smy" data-v="${i}">${E(s.n)}</button><button class="btn" data-a="smydel" data-v="${i}" aria-label="Видалити сцену ${E(s.n)}">✕</button></div>`).join('')}` : '')
      + (sndOn() ? `<button class="btn p w" data-a="sstop">Зупинити все</button><button class="btn w" data-a="ssave">Зберегти те, що грає, як свою сцену</button>` : '') + `</section>`
      + `<section><h2>Музика</h2>${tiles(Object.fromEntries(Object.entries(MOOD).map(([k, m]) => [k, m.n])), k => SN.song?.id === k, 'ssong')}<p class="mut" style="margin:8px 0">${SN.song ? MOOD[SN.song.id].d + '. ' : ''}Мелодія щоразу складається наново, тому не набридає.</p><h3>Напруга</h3><div class="g3">${[['1', 'Тихо'], ['2', 'Звичайно'], ['3', 'Гаряче']].map(([k, t]) => `<button class="chip ${SN.int == k ? 'on' : ''}" aria-pressed="${SN.int == k}" data-a="sint" data-v="${k}">${t}</button>`).join('')}</div><label class="f" style="margin-top:12px">Гучність музики${slider('sv-m', S.v.m, 'Гучність музики')}</label></section>`
      + `<section><h2>Звуки місця</h2>${tiles(AMB, k => SN.amb[k], 'samb')}${Object.entries(SN.amb).map(([k, a]) => `<label class="f" style="margin-top:10px">${AMB[k]}${slider('sa-' + k, a.v, AMB[k])}</label>`).join('')}<label class="f" style="margin-top:12px">Гучність усіх звуків місця${slider('sv-a', S.v.a, 'Гучність звуків місця')}</label></section>`
      + `<section><h2>Ефекти</h2><p class="mut">Лунають поверх музики, один раз.</p>${tiles(FX, () => 0, 'sfx')}<label class="f" style="margin-top:12px">Гучність ефектів${slider('sv-f', S.v.f, 'Гучність ефектів')}</label></section>`
      + `<section><h2>Моя музика</h2><p>Додай файли з телефону: саундтреки з ігор, що завгодно. Вони лишаються тільки на цьому пристрої й грають по колу.</p><label class="btn p">Додати файли<input type="file" id="sfile" accept="audio/*" multiple></label>${(SN.files || []).map(f => `<div class="row" style="margin-top:8px"><button class="chip g ${SN.trk === f.id ? 'on' : ''}" style="text-align:left" data-a="strk" data-v="${f.id}">${SN.trk === f.id ? '■ ' : '▶ '}${E(f.n)}<small class="sz">${Math.max(.1, f.s / 1e6).toFixed(1).replace('.', ',')} МБ</small></button><button class="btn" data-a="strkdel" data-v="${f.id}" aria-label="Видалити ${E(f.n)}">✕</button></div>`).join('')}<p class="mut" style="margin:10px 0 0">У резервну копію музика не входить, бо важить забагато.</p></section>`;
  }
};
const MUSICA = {
  sscene(k) { const s = SCENE[k]; if (SN.now === s[0] && parts()[0] === 'music') { sndStop(); return render(1); } playScene(s[0], s[1], s[2], s[3]); if (parts()[0] !== 'music') toast('Грає: ' + s[0]); },
  smy(i) { const s = db.snd.my[i]; if (SN.now === s.n) { sndStop(); return render(1); } playScene(s.n, s.m, s.int, s.a, s.trk); },
  smydel(i) { if (confirm('Видалити цю сцену?')) { db.snd.my.splice(i, 1); done(); } },
  sstop() { sndStop(); render(1); },
  ssong(k) { setSong(SN.song?.id === k ? '' : k); SN.now = ''; if (SN.song) SN.now = 'Музика: ' + MOOD[k].n; sndSync(); render(1); },
  samb(k) { setAmb(k, SN.amb[k] ? 0 : .6); sndSync(); render(1); },
  sfx(k) { sndEng()?.fx(k); },
  sint(v) { SN.int = +v; if (SN.eng) SN.eng.int = SN.int; render(1); },
  ssave() { const n = prompt('Назва сцени', SN.now && !SN.now.startsWith('Музика') ? SN.now + ' 2' : '')?.trim().slice(0, 40); if (!n) return; db.snd.my.push({ n, m: SN.song?.id || '', int: SN.int, a: Object.fromEntries(Object.entries(SN.amb).map(([k, a]) => [k, a.v])), trk: SN.trk || '' }); SN.now = n; toast('Збережено: ' + n); done(); },
  async strk(id) { if (SN.trk === id) trkStop(); else if (await trkPlay(id)) SN.now = SN.files.find(f => f.id === id)?.n || 'Моя музика'; sndSync(); render(1); },
  async strkdel(id) { if (!confirm('Видалити цей файл із програми? У телефоні він залишиться.')) return; if (SN.trk === id) { trkStop(); sndSync(); } await fileDb('delete', id).catch(() => {}); await loadFiles(); render(1); }
};
document.addEventListener('input', e => {
  const k = e.target.dataset.i || '', v = +e.target.value / 100;
  if (k.startsWith('sv-')) { db.snd.v[k.slice(3)] = v; save(); sndVol(); }
  if (k.startsWith('sa-') && SN.amb[k.slice(3)]) setAmb(k.slice(3), Math.max(.01, v));
});
document.addEventListener('change', e => { if (e.target.id === 'sfile') addFiles(e.target); });
document.addEventListener('visibilitychange', sndTick);

function fixSnd(x) {
  const b = blankSnd(), v01 = (v, d) => Number.isFinite(v) && v >= 0 && v <= 1 ? v : d;
  return { v: { m: v01(x?.v?.m, b.v.m), a: v01(x?.v?.a, b.v.a), f: v01(x?.v?.f, b.v.f) }, my: (Array.isArray(x?.my) ? x.my : []).filter(s => s && typeof s.n === 'string' && s.n).map(s => ({ n: s.n.slice(0, 40), m: Object.hasOwn(MOOD, s.m) ? s.m : '', int: [1, 2, 3].includes(s.int) ? s.int : 2, a: Object.fromEntries(Object.entries(s.a || {}).filter(([k, v]) => Object.hasOwn(AMB, k) && v01(v, 0))), trk: typeof s.trk === 'string' && /^\w*$/.test(s.trk) ? s.trk : '' })) };
}
db.snd = fixSnd(db.snd);
