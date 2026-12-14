'use strict';
/* Екрани та дії користувача. Правила й дані — в rules.js */

const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = n => String(n).replace('.', ',');
const sg = n => n >= 0 ? '+' + n : '−' + -n;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const only = (o, fn) => Object.fromEntries(Object.entries(o).filter(([k]) => fn(k)));
const CASTERS = only(CLS, k => SRD.cls[k].lv);
const subsOf = c => only(SUB, k => SRD.sub[k].cls === c);
const ABS = Object.keys(AB);
const subT = ch => { const t = ch.sub === 'other' ? ch.subName : SUB[ch.sub] || ''; return t && ch.level < subLvl(ch.cls) ? `${t} (з ${subLvl(ch.cls)} рівня)` : t; };
let tt;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }

/* ---------- Стан екранів ---------- */
let pf = blankF(), pfFor = '', draft = null, tagEdit = false, ctab = 'fight', wf = { q: '', k: [], p: [], sort: 'grp' };
const ctxF = c => { if (c === 'main') return db.f; if (pfFor !== c) { pf = blankF(); pfFor = c; } return pf; };
const go = h => { location.hash = h; };

/* ---------- Шматочки розмітки ---------- */
const head = (t, back, extra = '') => {
  $('#top').innerHTML = `<div class="bar">${back ? '<button data-a="back" aria-label="Назад">←</button>' : ''}<h1>${E(t)}</h1>${extra}</div>`;
  document.title = t + ' · Гримуар 5e';
};
const opts = (o, v, first) => (first != null ? `<option value="">${first}</option>` : '')
  + Object.entries(o).map(([k, t]) => `<option value="${E(k)}"${k === String(v) ? ' selected' : ''}>${E(t)}</option>`).join('');
const chip = (a, v, t, on, cls = '') => `<button type="button" class="chip ${on ? 'on' : ''} ${cls}" aria-pressed="${!!on}" data-a="${a}" data-v="${E(v)}">${E(t)}</button>`;
const chips = (o, sel, a, cls = () => '') => `<div class="chips">${Object.entries(o).map(([k, t]) => chip(a, k, t, sel.map(String).includes(k), cls(k))).join('')}</div>`;
const bang = on => on ? '<i class="bang" role="img" aria-label="Треба вибрати">!</i>' : '';
const sec = (t, h) => `<section><h2>${t}</h2>${h}</section>`;

/* Простий markdown для описів + метри в дужках */
function md(t) {
  t = E(t).replace(/(\d[\d,]*)(?:-foot(?:-(?:radius|diameter|long|wide|tall|high|deep|thick|square))*| feet| foot)\b/g, (m, n) => `${m} (${toM(+n.replace(/,/g, ''))} м)`)
    .replace(/(\d+) на (\d+) (фут(?:и|ів|а)?)(?![а-яіїє]| ?\()/g, (m, a, b) => `${m} (${toM(+a)} на ${toM(+b)} м)`)
    .replace(/(\d+) (фут(?:и|ів|а)?)(?![а-яіїє]| ?\()/g, (m, n) => `${m} (${toM(+n)} м)`)
    .replace(/(\d+) (мил(?:ю|я|і|ь)|миль)(?![а-яіїє]| ?\(|, \d+ км)/g, (m, n) => `${m} (${Math.ceil(n * 1.6)} км)`);
  const inl = s => s.replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const out = [];
  let tb = [];
  const flush = () => {
    if (!tb.length) return;
    const rows = tb.filter(r => !/^\|[\s:|-]+\|?$/.test(r)).map(r => r.replace(/^\||\|$/g, '').split('|').map(c => inl(c.trim())));
    out.push('<div class="scroll"><table>' + rows.map((r, i) => '<tr>' + r.map(c => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('') + '</tr>').join('') + '</table></div>');
    tb = [];
  };
  for (const l of t.split(/\n+/)) {
    const s = l.trim();
    if (s.startsWith('|')) { tb.push(s); continue; }
    flush();
    if (!s) continue;
    out.push(/^#+ /.test(s) ? `<h3>${inl(s.replace(/^#+ /, ''))}</h3>` : /^[-*] /.test(s) ? `<p>• ${inl(s.slice(2))}</p>` : `<p>${inl(s)}</p>`);
  }
  flush();
  return out.join('');
}
const limH = ch => limits(ch).map(l => {
  const over = l.have > l.max && !l.soft;
  const tail = l.have > l.max ? l.soft ? `${l.have}, з них із сувоїв ${l.have - l.max}` : `забагато: ${l.have} з ${l.max}` : l.have === l.max ? `вибрано всі ${l.max}` : l.have ? `вибрано ${l.have}, лишилось ${l.max - l.have}` : `вибери ${l.max}`;
  return `<div class="lim"><div><span>${l.t}${bang(l.have < l.max)}</span><span class="${over ? 'over' : ''}">${tail}</span></div><div class="meter"><i style="width:${l.max ? Math.min(100, l.have / l.max * 100) : l.have ? 100 : 0}%"></i></div></div>`;
}).join('');

/* Картка спелу. mode: pick — вибір для персонажа, folder — у папці, char — на сторінці персонажа */
function card(s, f, ch, mode, star = '') {
  const heal = f?.sort === 'heal' || !s.dmg, dice = at(heal ? s.heal : s.dmg.at, s, f?.slot, ch?.level);
  const auto = ch && autoS(ch).includes(s.id), b = (a, on, label, icon, dis) => `<button class="${on ? 'on' : ''}" data-a="${a}" data-v="${E(s.id)}" ${dis ? 'disabled' : ''} aria-pressed="${!!on}" aria-label="${label}: ${E(s.uk)}">${icon}</button>`;
  let btn = '';
  if (mode === 'pick') { const on = auto || ch.spells[s.id]; btn = b('pick', on, on ? 'Прибрати' : 'Додати', on ? '✓' : '+', auto); }
  if (mode === 'folder') btn = b('unfold', 0, 'Прибрати з папки', '×');
  if (mode === 'char' && ch.cls === 'wizard' && s.lvl && !auto) { const on = ch.spells[s.id].prep; btn = b('prep', on, 'Підготувати', on ? '★' : '☆'); }
  return `<div class="card"><a href="#/spell/${encodeURIComponent(s.id)}${ch ? '/' + encodeURIComponent(ch.id) : ''}"><b>${star}${E(s.uk)}</b>${bk(s.src)}<br><small>${E(s.en)}${s.en ? ' · ' : ''}${lvlT(s.lvl)} · ${SCHOOL[s.school]}${s.conc ? ' · конц.' : ''}${s.rit ? ' · ритуал' : ''}</small><br>${[...tagsOf(s)].map(t => TAG[t] ? `<span class="tag">${TAG[t]}</span>` : '').join('')}${s.area ? `<span class="tag">${E(areaT(s.area))}</span>` : ''}</a>${dice ? `<div class="dm"><strong>${heal ? '+' : ''}${num(avg(dice, ch ? cmod(ch) : 0))}</strong><small>${E(dice)}</small></div>` : ''}${btn}</div>`;
}
const fCount = f => ['lvl', 'src', 'school', 'tags', 'sit', 'dt', 'time', 'misc', 'save'].reduce((n, k) => n + f[k].length, 0) + (f.cls ? 1 : 0);
function toolbar(f, c) {
  const n = fCount(f), bySlot = ['dmg', 'heal'].includes(f.sort);
  return `<div class="row"><input class="g" type="search" data-i="q" data-c="${E(c)}" value="${E(f.q)}" placeholder="Назва спелу" aria-label="Пошук"><a class="btn fl ${n ? 'p' : ''}" href="#/filter/${E(c)}">Фільтри${n ? ': ' + n : ''}</a></div>
  <div class="row tools"><label class="srt g"><span>Спершу</span><select data-i="sort" data-c="${E(c)}">${opts(SORT, f.sort)}</select></label>${bySlot ? `<label class="srt g"><span>Слот</span><select data-i="slot" data-c="${E(c)}"><option value="0">звичайний</option>${range(1, 9).map(n => `<option value="${n}"${f.slot === n ? ' selected' : ''}>${n} круг</option>`).join('')}</select></label>` : ''}</div>${recT(f, c)}<div id="list"></div>`;
}
/* Вкладки «Усі / Радимо»: коли відомо, для кого вибираємо */
function recT(f, c) {
  const ch = c === 'main' ? null : getC(c), R = recF(f, ch);
  if (!R.L.length) return '';
  const sb = ch ? subOk(ch) && ch.sub : WSUB[f.cls] ? f.cls : f.sub;
  return `<div class="tabs" role="tablist" style="margin:0 0 10px">${[['', 'Усі спели'], ['1', '★ Радимо'], ['2', 'веселі']].map(([k, t]) => `<button role="tab" aria-selected="${f.rec === +k}" class="${f.rec === +k ? 'on' : ''}${k === '2' ? ' shy' : ''}" data-a="rec" data-v="${E(c)}:${k}">${t}</button>`).join('')}</div>`
    + (f.rec === 2 ? '<p class="mut">Рідко беруть, довго згадують.</p>' : f.rec ? `<p class="mut">${R.why ? `<b>${E(SUB[sb] || '')}.</b> ${E(R.why)} Такі спели позначено ★.<br>` : ''}Найулюбленіше серед гравців. Це порада, а не правило.</p>` : '');
}
function drawList(c) {
  const ch = c === 'main' ? null : getC(c), f = ctxF(c), L = filterS(f, ch), R = recF(f, ch);
  const miss = f.src.length && !all().some(s => f.src.includes(s.src));
  $('#list').innerHTML = `<p class="mut">Знайдено: ${L.length}</p>` + (L.map((s, i) => (f.sort === 'name' && L[i - 1]?.lvl !== s.lvl ? `<h3 class="grp">${s.lvl ? s.lvl + ' круг' : 'Замовляння'}</h3>` : '') + card(s, f, ch, ch && 'pick', R.sub.includes(s.id) ? '★ ' : '') + (f.rec === 2 && FUNNY[s.id] ? `<p class="joke">${E(FUNNY[s.id])}</p>` : '')).join('')
    || `<div class="empty">${miss ? 'Спелів із цієї книги в базі ще немає: їхні тексти не входять у відкриту ліцензію. Потрібні можна додати вручну.' : 'Нічого не знайдено. Спробуй прибрати частину фільтрів.'}<br>${miss ? '<a class="btn p" href="#/edit/new">Додати спел</a> ' : ''}<button class="btn" data-a="reset" data-v="${E(c)}">Скинути фільтри</button></div>`) + (f.rec === 2 ? '<a class="shh" href="#/secret">секретні спели</a>' : '');
}
function drawW(c) {
  const q = wf.q.trim().toLowerCase(), k = wf.k, one = (a, b, x, y) => !(k.includes(a) !== k.includes(b)) || (k.includes(a) ? x : y);
  const L = allW().filter(w => (!q || (w.uk + ' ' + w.en).toLowerCase().includes(q)) && one('mart', 'simple', w.mart, !w.mart) && one('rng', 'melee', w.rng, !w.rng) && wf.p.every(p => w.p.includes(p)));
  const G = w => `${w.mart ? 'Військова' : 'Проста'} ${w.rng ? 'дальня' : 'ближня'}`, o = w => w.mart * 2 + w.rng, v = w => { if (!c) return avg(w.vers || w.dice); const a = attack(c, w, 0).out.at(-1); return a ? avgP(a.d, a.n) : 0; };
  L.sort((a, b) => (wf.sort === 'grp' ? o(a) - o(b) : wf.sort === 'dmg' ? v(b) - v(a) : 0) || a.uk.localeCompare(b.uk, 'uk'));
  $('#list').innerHTML = L.map((w, i) => {
    const A = c && attack(c, w, 0), m = A?.out.at(-1), on = c?.weps.some(x => x.id === w.id);
    return (wf.sort === 'grp' && (!i || G(L[i - 1]) !== G(w)) ? `<h3 class="grp">${G(w)}</h3>` : '') + `<div class="card"><a href="#/weapon/${encodeURIComponent(w.id)}${c ? '/' + encodeURIComponent(c.id) : ''}"><b>${E(w.uk)}</b><br><small>${w.type ? DT[w.type] + ' · ' : ''}${E(w.price)}${A ? ` · атака ${sg(A.hit)}` : ''}</small>${A && !A.pr ? ' <small class="over">немає володіння</small>' : ''}<br>${propT(w).map(p => `<span class="tag">${p}</span>`).join('')}</a>${w.dice ? `<div class="dm"><strong>${num(m ? avgP(m.d, m.n) : avg(w.vers || w.dice))}</strong><small>${m ? plus(m.d, m.n) : w.vers ? `${w.dice} / ${w.vers}` : w.dice}</small></div>` : ''}${c ? `<button class="${on ? 'on' : ''}" data-a="wpick" data-v="${E(w.id)}" aria-pressed="${!!on}" aria-label="${on ? 'Прибрати' : 'Додати'}: ${E(w.uk)}">${on ? '✓' : '+'}</button>` : ''}</div>`;
  }).join('') || '<div class="empty">Такої зброї немає. Спробуй прибрати частину умов.</div>';
}
const sorted = L => L.filter(Boolean).sort((a, b) => a.lvl - b.lvl || a.uk.localeCompare(b.uk, 'uk'));

/* ---------- Шматки персонажа ---------- */
const RB = { dwarf: ['Дварф', ['hill-dwarf', 'mountain-dwarf']], elf: ['Ельф', ['high-elf', 'wood-elf', 'drow']], halfling: ['Напіврослик', ['lightfoot', 'stout']], human: ['Людина', ['human', 'human-variant']], dragonborn: ['Драконороджений', ['dragonborn']], gnome: ['Гном', ['forest-gnome', 'rock-gnome']], 'half-elf': ['Напівельф', ['half-elf']], 'half-orc': ['Напіворк', ['half-orc']], tiefling: ['Тифлінг', ['tiefling']] };
const baseR = id => Object.keys(RB).find(k => RB[k][1].includes(id)) || '';
const raceLine = r => `${ABS.filter(a => r.ab[a]).map(a => `${AB[a]} +${r.ab[a]}`).join(', ')}${r.any ? `${Object.keys(r.ab).length ? ', ' : ''}+1 до ${r.any} на вибір` : ''}. Швидкість ${ft(r.sp)}${r.dv ? `, темний зір ${ft(r.dv)}` : ''}.`;
/* Текст уміння: «¶» — пункти списку */
const addM = t => t.replace(/(^|[^\d\/])(\d+) (фт|фут(?:ів|и|а)?)(?![а-яіїє]| \()/g, (m, p, n) => `${m} (${toM(+n)} м)`);
const ftx = d => { const [h, ...li] = d.split('¶'); return `${h ? `<p>${E(h)}</p>` : ''}${li.length ? `<ul>${li.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : ''}`; };
/* Картка вміння: суть видно одразу, подробиці відкриваються натиском. kind — показати вид дії (коли список не згруповано) */
const lead = d => { const [h, ...li] = d.split('¶'); let i = -1; const re = /[.!?]\s+(?=[А-ЯІЇЄҐ«])/g; for (let m; (m = re.exec(h));) if (m.index >= 45) { i = m.index + 1; break; } return i < 0 ? [h, li.join('¶') ? '¶' + li.join('¶') : ''] : [h.slice(0, i), h.slice(i).trim() + (li.length ? '¶' + li.join('¶') : '')]; };
/* Повний опис, приклад і спели, згадані в умінні: усе розгортається всередині картки */
const FX = new Map();
{ const put = (k, n, d) => { const x = FULL[k]?.[n]; if (x) FX.set(n + '|' + d, x); };
  for (const k in SRD.cls) [...SRD.cls[k].f, ...(SRD.cls[k].of || [])].forEach(f => put(k, f[1], f[2]));
  for (const k in SRD.sub) SRD.sub[k].f.forEach(f => put(k, f[1], f[2]));
  for (const k in SRD.opts) SRD.opts[k].l.forEach(o => put(k, o[0], o[1]));
  SRD.feats.forEach(o => put('feats', o[0], o[1])); Object.values(SRD.races).forEach(r => put('races', r.uk, r.d)); Object.values(SRD.bgs).forEach(r => put('bgs', r.uk, r.d)); }
const spKey = t => t.toLowerCase().split(' ').map(w => w.slice(0, Math.max(3, w.length - 2))).join(' '); // щоб «Вогняну кулю» теж знайшло
const spName = new Map(SRD.spells.map(s => [spKey(s.uk), s]));
const spIn = t => [...new Set([...t.matchAll(/«([^»!?.,]+)»/g)].map(m => spName.get(spKey(m[1]))).filter(Boolean))].slice(0, 6)
  .map(s => `<details class="ex"><summary>Що таке «${E(s.uk)}»</summary><p><small>${lvlT(s.lvl)} · ${E(timeT(s.time))} · ${E(rangeT(s.range))} · ${E(durT(s.dur))}${s.conc ? ', концентрація' : ''}</small></p>${md(s.desc)}<p><a href="#/spell/${s.id}">Відкрити спел</a></p></details>`).join('');
const moreH = (n, d) => { const x = FX.get(n + '|' + d), sp = spIn(d + (x ? x[0] : '')); return (x ? `<p>${mft(x[0])}</p>` : '') + (x ? `<details class="ex"><summary>Приклад</summary><p>${mft(x[1])}</p></details>` : '') + sp; };
const moreD = (n, d) => { const h = moreH(n, d); return h ? `<details class="mo"><summary>Детальніше</summary>${h}</details>` : ''; };
const featCard = ([l, n, d, k = 'p', src, bs], c, kind) => {
  const now = c ? nowOf(c, n) : '', [a, rest] = lead(d), sub = [kind && KIND[k], l && `${l} рівень`].filter(Boolean).join(' · ');
  const head = `<span><b>${E(n)}</b>${bk(bs)}${now ? `<strong>${E(now)}</strong>` : ''}<em>${E(a)}</em>${sub ? `<small>${sub}</small>` : ''}</span>`;
  const more = moreH(n, d);
  return rest || more ? `<details class="ab2 k-${k}"><summary>${head}</summary>${ftx(rest).replace(/<(p|li)>([^<]*)/g, (m, t, x) => `<${t}>${addM(x)}`)}${more}</details>` : `<div class="ab2 k-${k}"><div class="sum">${head}</div></div>`;
};
const featH = (L, c, kind) => L.map(f => featCard(f, c, kind)).join('');
/* Вміння групами за тим, коли ними користуються */
const GRP = [['a', 'Дії', 'Одна за хід, замість атаки.'], ['b', 'Бонусні дії', 'Одна за хід, окремо від дії.'], ['r', 'Реакції', 'Одна за раунд, навіть у чужий хід.'], ['h', 'При влучанні', ''], ['s', 'Особливі', 'Коли саме, написано в умінні.'], ['p', 'Працюють завжди', 'Нічого робити не треба.']];
const featG = (L, c) => GRP.map(([k, t, hint]) => { const l = L.filter(f => (f[3] || 'p') === k); return l.length ? `<h3 class="grp">${t}</h3>${hint ? `<p class="mut">${hint}</p>` : ''}${featH(l, c)}` : ''; }).join('');
/* Шкала ресурсу: кружечки, як слоти; великі запаси — числом */
function resH(c, r) {
  const left = resLeft(c, r), rest = r.r === 's' ? 'короткий відпочинок' : 'довгий відпочинок';
  const body = r.inf ? '<strong>без обмежень</strong>' : r.pool ? `<div class="cnt"><button data-a="res" data-v="${r.k}:5" aria-label="Витратити 5">−5</button><button data-a="res" data-v="${r.k}:1" aria-label="Витратити 1">−1</button><strong>${left} / ${r.n}</strong><button data-a="res" data-v="${r.k}:-1" aria-label="Повернути 1">+1</button></div>`
    : `<div class="dots">${range(0, r.n - 1).map(i => `<button class="pip ${i >= left ? 'used' : ''}" data-a="res" data-v="${r.k}:${i >= left ? -1 : 1}" aria-label="${E(r.t)} ${i + 1}: ${i >= left ? 'витрачено' : 'є'}"><i></i></button>`).join('')}</div>`;
  return `<div class="res"><div><b>${E(r.t)}</b><small>${r.inf ? '' : 'повертає ' + rest}</small></div>${body}</div>`;
}
/* Картка атаки: виглядає як картка спелу */
function atkCard(c, w, b) {
  const A = attack(c, w, b), main = A.out[A.out.length - 1];
  return `<div class="card atk"><a href="#/weapon/${encodeURIComponent(w.id)}/${encodeURIComponent(c.id)}"><b>${E(w.uk)}${b ? ' +' + b : ''}</b><br><small>${A.n > 1 ? `${A.n} удари за дію · ` : ''}${w.type ? DT[w.type].toLowerCase() + ' · ' : ''}${E(distT(w))}</small>${A.out.length > 1 ? A.out.map(o => `<br><small>${o.t}: ${plus(o.d, o.n)} (≈${num(avgP(o.d, o.n))})</small>`).join('') : ''}${A.extra.map(x => `<br><small>+ ${x[1]} ${E(x[0].toLowerCase())}</small>`).join('')}${A.pr ? '' : '<br><small class="over">немає володіння</small>'}</a><div class="hit"><strong>${sg(A.hit)}</strong><small>атака</small></div>${main ? `<div class="dm"><strong>${num(avgP(main.d, main.n))}</strong><small>${plus(main.d, main.n)}</small></div>` : ''}</div>`;
}
const subSpH = k => { const by = {}; SRD.sub[k].spells.forEach(([i, l]) => (by[l] ??= []).push(i)); return Object.entries(by).map(([l, a]) => `<p class="ft"><small>${l} рівень</small><br>${a.map(i => `<a href="#/spell/${i}">${E(getS(i).uk)}</a>`).join(', ')}</p>`).join(''); };
/* Одним рядком: що можна взяти саме зараз */
function nowH(c) {
  const r = row(c), top = maxL(c), s = slots(c);
  if (!r || !top && !r.c) return `<p>${SRD.cls[c.cls].lv ? 'На цьому рівні спелів ще немає, вони з\'являться з 2-го.' : 'Цей клас не чаклує.'}</p>`;
  const wl = c.cls === 'warlock', n = PREP.includes(c.cls) ? prepMax(c) : r.k, reg = wl ? Math.min(5, top) : top;
  return `<p style="margin:0"><b>На ${c.level} рівні можна взяти:</b></p><ul>${cantMax(c) ? `<li>замовлянь: <b>${cantMax(c)}</b></li>` : ''}${c.cls === 'wizard' ? `<li>у книгу заклинань: <b>${6 + 2 * (c.level - 1)}</b></li>` : ''}<li>${PREP.includes(c.cls) ? 'підготувати' : 'вивчити'} спелів: <b>${n}</b>, будь-якого ${reg > 1 ? `круга від 1 до ${reg}` : '1 круга'}</li>${wl ? range(6, 9).filter(l => s[l - 1]).map(l => `<li>таїнство ${l} круга: <b>1</b></li>`).join('') : ''}</ul><p>Слоти: ${s.map((x, i) => x && (!wl || i < 5) ? `${i + 1} круг — <b>${x}</b>` : '').filter(Boolean).join(', ')}.</p>`;
}
function progH(c, open) {
  const P = progress(c), top = Math.max(...P.map(p => p.s.reduce((m, n, i) => n ? i + 1 : m, 0)));
  if (!top) return '';
  const can = P.some(p => p.c), pr = PREP.includes(c.cls);
  const t = `<div class="scroll"><table class="num prog"><tr><th>Рів.</th>${can ? '<th>Зам.</th>' : ''}${c.cls === 'wizard' ? '<th>Книга</th>' : ''}<th>${pr ? 'Підгот.' : 'Відомі'}</th>${range(1, top).map(i => `<th>${i}</th>`).join('')}</tr>${P.map(p => `<tr class="${p.l === c.level && !open ? 'now' : ''}"><td>${p.l}</td>${can ? `<td>${p.c || '—'}</td>` : ''}${c.cls === 'wizard' ? `<td>${p.book}</td>` : ''}<td>${p.n || '—'}</td>${range(1, top).map(i => `<td>${p.s[i - 1] || ''}</td>`).join('')}</tr>`).join('')}</table></div><p class="mut">Числа 1–${top} у заголовку — круги спелів, під ними кількість слотів.${c.cls === 'warlock' ? ' Круги 6–9 у чорнокнижника — таїнства.' : ''}</p>`;
  return open ? t : `<details><summary>Таблиця на всі 20 рівнів</summary>${t}</details>`;
}
function applyBest(c) { SRD.cls[c.cls].best[0].forEach((a, i) => c.ab[a] = STD[i]); }
/* Вкладки сторінки персонажа */
let openK = ''; // який список вибору розгорнуто, щоб він не закривався після натиску
document.addEventListener('toggle', e => { const k = e.target.dataset?.k; if (k) openK = e.target.open ? k : openK === k ? '' : openK; }, true);
const CT = {
  fight(c) {
    const max = hp(c), cur = c.hpc == null ? max : Math.min(max, c.hpc), ac = acOf(c), warn = armorWarn(c), R = resOf(c), F = featsOf(c), weps = c.weps.map((w, i) => [getW(w.id), w.b, i]).filter(x => x[0]);
    const grp = k => F.filter(f => f[3] === k), man = c.opts.man.length && isSub(c, 'battlemaster') ? SRD.opts.man.l.filter(o => c.opts.man.includes(o[0])) : [];
    const G = (k, t, hint) => { const L = grp(k); return L.length ? `<h3 class="grp">${t}</h3>${hint ? `<p class="mut">${hint}</p>` : ''}${featH(L, c)}` : ''; };
    const rage = R.find(r => r.k === 'rage');
    return `<section><div class="hp"><button data-a="hp" data-v="-1">Шкода</button><div><strong>${cur}${c.hpt ? `<em>+${c.hpt}</em>` : ''}</strong><small>з ${max} хітів</small></div><button data-a="hp" data-v="1">Лікування</button></div><div class="meter big"><i style="width:${max ? Math.max(0, cur / max * 100) : 0}%"></i></div><div class="row" style="margin-top:8px"><input class="g" id="hpn" type="number" inputmode="numeric" min="1" placeholder="Скільки хітів" aria-label="Скільки хітів"><button class="btn" data-a="hp" data-v="t">Тимчасові</button></div>
      <div class="stat" style="margin-top:10px"><div>КБ<b>${ac.n}</b>${E(ac.how)}</div><div>Ініціатива<b>${sg(initOf(c))}</b>&nbsp;</div><div>Швидкість<b>${speedOf(c)} фт</b>${toM(speedOf(c))} м</div></div>
      <details><summary>Обладунок і щит</summary><select data-i="armor" aria-label="Обладунок">${opts(Object.fromEntries(SRD.armor.map(a => [a.id, `${a.uk} (КБ ${a.ac}${a.cat === 'l' ? ' + Спр' : a.cat === 'm' ? ' + Спр до 2' : ''})`])), c.armor, 'Без обладунку')}</select><label class="row" style="margin:10px 0"><input type="checkbox" data-i="shield" ${c.shield ? 'checked' : ''}><span class="g">Щит (+2)</span></label><div class="row"><span class="g">Інший бонус до КБ: ${sg(c.acb)}</span><button class="btn" data-a="acb" data-v="-1">−</button><button class="btn" data-a="acb" data-v="1">+</button></div></details>${warn.map(x => `<p class="over" style="margin:6px 0 0">${E(x)}</p>`).join('')}</section>`
      + (R.length || maxL(c) ? `<section><h2>Ресурси</h2>${rage ? `<button class="btn w ${c.rage ? 'p' : ''}" data-a="rage" aria-pressed="${c.rage}">${c.rage ? 'Ти в люті! Натисни, щоб заспокоїтись' : 'Впасти в лють'}</button>` : ''}${R.map(r => resH(c, r)).join('')}<div class="row rests"><button class="btn g" data-a="rest" data-v="s">Короткий відпочинок</button><button class="btn g" data-a="rest" data-v="l">Довгий відпочинок</button></div>${maxL(c) ? '<p class="mut" style="margin-bottom:0">Слоти заклинань — на вкладці «Спели».</p>' : ''}</section>` : '<section class="row"><span class="g">Відпочинок</span><button class="btn" data-a="rest" data-v="l">Довгий відпочинок</button></section>')
      + `<div class="row"><h2 class="g" style="margin:6px 0">Атаки</h2><a class="btn p" href="#/weapons/${E(c.id)}">+ Зброя</a></div>${weps.map(([w, b]) => atkCard(c, w, b)).join('')}${atkCard(c, UNARMED, 0)}${weps.length ? '' : '<p class="mut">Додай свою зброю, і програма порахує бонус атаки та шкоду.</p>'}`
      + (man.length ? `<h3 class="grp">Бойові прийоми</h3><p class="mut">Кожен коштує 1 кістку переваги.</p>${featH(man.map(m => [0, m[0], m[1], 'h']), null)}` : '') + G('h', 'При влучанні') + G('a', 'Дії', 'Замість атаки. Одна дія за хід.') + G('b', 'Бонусні дії', 'Одна за хід, окремо від дії.') + G('r', 'Реакції', 'Одна за раунд, навіть у чужий хід.') + G('s', 'Особливе');
  },
  main(c) {
    const K = SRD.cls[c.cls], p = prof(c), auto = autoSk(c), all = skillsOf(c), own = c.skills.filter(k => !auto.includes(k)), max = skillMax(c);
    return `<section><div class="stat">${ABS.map(a => `<div>${AB[a]}<b>${sg(amod(abF(c, a)))}</b>${abF(c, a)}</div>`).join('')}</div><div class="stat" style="margin-top:8px"><div>Макс. хітів<b>${hp(c)}</b>${c.level}d${K.hd}</div><div>Майстерність<b>${sg(p)}</b>&nbsp;</div><div>Швидкість<b>${speedOf(c)} фт</b>${toM(speedOf(c))} м</div></div></section>`
      + sec('Навички' + bang(own.length < max), `<p class="${own.length > max ? 'over' : 'mut'}">${auto.length ? `● — від раси й передісторії, додано автоматично. ` : ''}На вибір: ${own.length} з ${max}. Пунктир — навичка поза списком класу.</p><div class="chips">${Object.entries(SKILL).map(([k, [t, a]]) => { const on = all.includes(k), au = auto.includes(k); return chip(au ? 'skauto' : 'skill', k, `${au ? '● ' : ''}${t} ${sg(amod(abF(c, a)) + (on ? p : 0))}`, on, K.skills.includes(k) || au ? '' : 'dim'); }).join('')}</div>`)
      + sec('Рятунки', `<div class="chips">${ABS.map(a => { const on = K.saves.includes(a); return `<span class="tag big">${on ? '● ' : ''}${AB[a]} ${sg(amod(abF(c, a)) + (on ? p : 0))}</span>`; }).join('')}</div><p class="mut">● — рятунок, яким володіє клас.</p>`);
  },
  spells(c) {
    const r = row(c), p = prof(c), m = cmod(c), sl = slots(c), auto = autoS(c), top = maxL(c), rs = raceS(c);
    const mine = sorted(Object.keys(c.spells).filter(i => !auto.includes(i)).map(getS)), bad = badSp(c), by = {};
    mine.forEach(s => (by[s.lvl] ??= []).push(s));
    const left = limits(c).some(l => l.have < l.max);
    return advH(c) + (!r ? sec('Магія', `<p style="margin:0">${CLS[c.cls]} не має власних заклинань${SRD.cls[c.cls].lv ? ' на цьому рівні' : ''}. Спели від раси чи риси можна додати зі сторінки спелу.</p>`)
      : sec('Магія', `<div class="stat"><div>Складність рятунку<b>${8 + p + m}</b></div><div>Атака закляттям<b>${sg(p + m)}</b></div><div>Найвищий круг<b>${top || '—'}</b></div></div>` + (top || r.c ? limH(c) : '') + nowH(c) + progH(c)
        + (bad.length ? `<p class="over">Недоступні на цьому рівні чи класі: ${bad.map(s => E(s.uk)).join(', ')}</p>` : '') + (top || r.c ? `<a class="btn ${left ? 'p' : ''} w" href="#/pick/${E(c.id)}">Вибрати спели${bang(left)}</a>` : ''))
        + (top ? `<section><div class="row"><h2 class="g">Слоти</h2>${c.cls === 'warlock' ? '<button class="btn" data-a="rest" data-v="s">Короткий відпочинок</button>' : ''}<button class="btn" data-a="rest" data-v="l">Довгий відпочинок</button></div>${c.cls === 'warlock' && top > 1 ? `<p class="mut">У чорнокнижника всі слоти одразу найвищого круга, тому нижчих тут нема. Це так задумано: слабші спели теж накладаєш ними, і багато з них стають сильнішими.${top > 5 ? ' Круги 6–9 це таїнства: кожне раз на довгий відпочинок.' : ''}</p>` : ''}${sl.map((n, i) => n ? `<div class="pips"><span>${i + 1} круг</span>${range(0, n - 1).map(k => { const x = k >= n - c.used[i + 1]; return `<button class="pip ${x ? 'used' : ''}" data-a="slot" data-v="${i + 1}:${x ? -1 : 1}" aria-label="${i + 1} круг, слот ${k + 1}: ${x ? 'витрачений' : 'вільний'}"><i></i></button>`; }).join('')}</div>` : '').join('')}</section>` : ''))
      + (mine.length ? `<h2>Обрані спели</h2>${c.cls === 'wizard' ? '<p class="mut">Зірочка позначає підготовлені на сьогодні.</p>' : ''}${Object.keys(by).map(l => `<h3>${lvlT(+l)}: ${by[l].length}</h3>${by[l].map(s => card(s, null, c, 'char')).join('')}`).join('')}` : '')
      + (auto.length ? `<h2>Отримані автоматично</h2><p class="mut">Їх дає ${[subS(c).length && `підклас «${E(subT(c))}»`, rs.length && `раса «${raceOf(c).uk}»`].filter(Boolean).join(' і ')}. Вони завжди готові й не займають ліміт.</p>${sorted(auto.map(getS)).map(s => card(s, null, c, 'char')).join('')}` : '');
  },
  feat(c) {
    const K = SRD.cls[c.cls], S = subOk(c) ? SRD.sub[c.sub] : null, R = raceOf(c), B = SRD.bgs[c.bg], next = [...K.f, ...(S?.f || [])].filter(f => f[0] > c.level).sort((a, b) => a[0] - b[0]);
    const optH = (title, n, list, sel, act, v) => `<section><h2>${title}${bang(sel.length < n && act !== 'feat' || act === 'feat' && c.race === 'human-variant' && !sel.length)}</h2>${sel.length > n ? `<p class="over">Забагато: ${sel.length} з ${n}</p>` : ''}${sel.map(x => { const o = list.find(i => i[0] === x); return o ? featCard([0, o[0], o[1], 'o', '', o[3]]) : ''; }).join('')}<details data-k="${act}${v}" ${openK === act + v ? 'open' : ''}><summary>${sel.length < n ? `Вибрати ще ${n - sel.length}` : 'Змінити вибір'}</summary>${list.filter(o => !o[2] || o[2] <= c.level).map(o => `<button type="button" class="pickrow ${sel.includes(o[0]) ? 'on' : ''}" aria-pressed="${sel.includes(o[0])}" data-a="${act}" data-v="${E(v + o[0])}"><b>${E(o[0])}</b>${bk(o[3])}<small>${E(o[1])}</small></button>${moreD(o[0], o[1])}`).join('')}</details></section>`;
    return featG(featsOf(c), c) + (c.level >= subLvl(c.cls) && !c.sub ? `<section><p style="margin:0">${bang(1)} Час обрати підклас. <a href="#/charedit/${E(c.id)}">Обрати</a></p></section>` : '')
      + optGroups(c).map(g => optH(g.o.uk, g.n, g.o.l, c.opts[g.k], 'opt', g.k + ':')).join('')
      + (R ? sec('Раса: ' + R.uk, `<p>${raceLine(R)} ${E(R.d)}</p>${moreD(R.uk, R.d)}`) : '') + (B ? sec('Передісторія: ' + B.uk, `<p>${E(B.t)}. ${E(B.d)}</p>${moreD(B.uk, B.d)}`) : '')
      + (asiMax(c) - Object.values(c.up).reduce((a, b) => a + b, 0) > 1 || c.race === 'human-variant' || c.feats.length ? optH('Риси', (c.race === 'human-variant' ? 1 : 0) + Math.floor((asiMax(c) - Object.values(c.up).reduce((a, b) => a + b, 0)) / 2), SRD.feats, c.feats, 'feat', '') : '')
      + (next.length ? `<details class="det"><summary><b>Що буде далі</b> <small>${next.length} умінь</small></summary>${featH(next, null, 1)}</details>` : '');
  },
  note: c => sec('Нотатки', `<textarea data-i="note" aria-label="Нотатки" placeholder="Спорядження, історія, цілі" style="min-height:260px">${E(c.note)}</textarea>`)
};

/* ---------- Екрани ---------- */
const V = {
  new: (...a) => newV(...a),
  ...LOOTV, ...HEROV, ...MASTERV, ...ADVV, ...SECRETV, ...MAKEV,
  spells() {
    head('Спели', 0, '<button data-a="go" data-v="#/edit/new" aria-label="Додати свій спел">+</button>');
    $('#main').innerHTML = (db.chars.length ? '' : mkBtn('Вперше тут? 5 питань, і герой готовий')) + toolbar(db.f, 'main');
    drawList('main');
  },

  filter(c = 'main') {
    const ch = c === 'main' ? null : getC(c);
    if (c !== 'main' && !ch) return go('#/chars');
    const f = ctxF(c), have = new Set(all().map(s => s.src)), srcs = only(SRC, k => have.has(k) || f.src.includes(k));
    db.custom.forEach(s => srcs[s.src] = s.src);
    const g = (t, o, k, cl) => sec(t, chips(o, f[k], 'f:' + k, cl));
    head('Фільтри', 1);
    $('#main').innerHTML = `<div data-c="${E(c)}" id="fl">`
      + (ch ? sec('Доступність', `<label class="row"><input type="checkbox" data-i="all" data-c="${E(c)}" ${f.all ? 'checked' : ''}><span class="g">Показувати спели інших класів і вищих кругів</span></label>`)
        : sec('Клас', chips({ ...CASTERS, ...only(SUB, k => WSUB[k]) }, [f.cls], 'fcls') + (WSUB[f.cls] ? `<p class="mut" style="margin:8px 0 0">${WSUB[f.cls]} бере спели зі списку мага, до 4 круга.</p>` : '') + (f.cls && Object.keys(subsOf(f.cls)).some(k => SRD.sub[k].spells.length) ? `<h3>Разом зі спелами підкласу</h3>${chips(only(subsOf(f.cls), k => SRD.sub[k].spells.length), [f.sub], 'fsub')}` : '')))
      + g('Круг', Object.fromEntries(range(0, 9).map(n => [n, n])), 'lvl') + g('Призначення', TAG, 'tags') + g('Де допоможе', SIT, 'sit')
      + g('Джерело', srcs, 'src') + g('Школа', SCHOOL, 'school') + g('Тип шкоди', DT, 'dt')
      + g('Час накладання', TIME, 'time') + g('Рятунок', AB, 'save') + g('Інше', MISC, 'misc')
      + `</div><div class="sticky"><button class="btn" data-a="reset" data-v="${E(c)}">Скинути</button><button class="btn p" data-a="back">Показати: ${filterS(f, ch).length}</button></div>`;
  },

  spell(id, cid) {
    const s = getS(id);
    if (!s) return go('#/spells');
    const ch = cid && getC(cid), mod = ch ? cmod(ch) : 0, T = [...tagsOf(s)], S = [...sitOf(s)];
    const names = (a, o) => a.map(t => o[t]).filter(Boolean).join(', ') || 'Не вказано';
    const d = (t, v) => v ? `<dt>${t}</dt><dd>${v}</dd>` : '';
    const tbl = (t, x) => {
      const k = Object.keys(x);
      return `<h3>${t}</h3><div class="scroll"><table class="num"><tr><th>${s.lvl ? 'Слот' : 'Рівень'}</th>${k.map(i => `<th>${i}</th>`).join('')}</tr><tr><td>Кістки</td>${k.map(i => `<td>${E(x[i])}</td>`).join('')}</tr><tr><td>Середнє</td>${k.map(i => `<td><b>${num(avg(x[i], mod))}</b></td>`).join('')}</tr></table></div>`;
    };
    const dn = [s.dmg?.note, s.dmg?.rep && 'Може завдавати шкоди повторно'].filter(Boolean).join('. ');
    const hasMod = [s.dmg?.at, s.heal].some(x => x && Object.values(x).some(v => v.includes('МОД')));
    head(s.uk, 1, s.mine ? `<button data-a="go" data-v="#/edit/${E(s.id)}" aria-label="Редагувати">✎</button>` : '');
    $('#main').innerHTML = `<section><p class="mut" style="margin-top:0">${E(s.en)}${s.en ? ' · ' : ''}${s.ru ? E(s.ru) + ' · ' : ''}${lvlT(s.lvl)} · ${SCHOOL[s.school]} · ${BOOK[s.src] ? bk(s.src) + ' ' + BOOK[s.src] : E(s.src)}</p><dl>`
      + d('Час', E(timeT(s.time)) + (s.rit ? ' (можна ритуалом)' : '')) + d('Дистанція', E(rangeT(s.range))) + d('Зона', E(areaT(s.area)))
      + d('Компоненти', [...s.comp].map(c => ({ V: 'голос', S: 'жест', M: 'матеріал' })[c]).join(', ') + (s.mat ? ` <span class="mut">(${E(s.mat)})</span>` : ''))
      + d('Тривалість', E(durT(s.dur)) + (s.conc ? ', <b>концентрація</b>' : '')) + d('Рятунок', s.save ? AB[s.save] + (s.half ? ' (успіх: половина шкоди)' : '') : '')
      + d('Атака', s.atk ? s.atk === 'melee' ? 'Ближня атака закляттям' : 'Дальня атака закляттям' : '') + d('Класи', s.cls.map(c => CLS[c]).join(', ')) + d('Підкласи', s.lvl < 5 && s.cls.includes('wizard') ? Object.keys(WSUB).map(k => `${SUB[k]} (${WSUB[k].toLowerCase()})`).join(', ') : '') + '</dl></section>'
      + (s.dmg || s.heal ? sec('Числа', (s.dmg ? tbl('Шкода' + (s.dmg.types.length ? ': ' + s.dmg.types.map(t => DT[t].toLowerCase()).join(', ') : ''), s.dmg.at) + (dn ? `<p class="mut">${E(dn)}.</p>` : '') : '')
        + (s.heal ? tbl(['aid', 'false-life'].includes(s.id) ? 'Додаткові хіти' : 'Лікування', s.heal) : '')
        + (hasMod && !ch ? '<p class="mut">МОД — твій модифікатор. Тут середнє пораховане без нього. Відкрий спел зі сторінки персонажа, щоб він врахувався.</p>' : '')) : '')
      + sec('Опис', md(s.desc) + (s.hi ? `<h3>На вищих кругах</h3>${md(s.hi)}` : '') + termRow(s.desc + ' ' + (s.hi || '')) + (s.mine || s.own ? '' : `<button class="btn" data-a="en" data-v="${E(s.id)}">Оригінал англійською</button><div id="en"></div>`))
      + `<section><div class="row"><h2 class="g">Призначення</h2><button class="btn" data-a="tagedit">${tagEdit ? 'Готово' : 'Змінити'}</button></div>${tagEdit ? chips(TAG, T, 'tag') : `<p style="margin:0">${names(T, TAG)}</p>`}<h3>Де допоможе</h3>${tagEdit ? chips(SIT, S, 'sit') : `<p style="margin:0">${names(S, SIT)}</p>`}</section>`
      + (ch?.spells[s.id] ? sec(E(ch.name), `<label class="row"><input type="checkbox" data-i="free" ${ch.spells[s.id].free ? 'checked' : ''}><span class="g">Не рахувати в ліміт <span class="mut">(спел від раси, риси, предмета чи підкласу)</span></span></label>`) : '')
      + sec('Додати до', db.chars.length || db.folders.length ? `<div class="chips">${db.chars.map(c => chip('toChar', c.id, c.name, c.spells[s.id])).join('')}${db.folders.map(x => chip('toFolder', x.id, 'Папка: ' + x.name, x.ids.includes(s.id))).join('')}</div>` : '<p class="mut">Спершу створи <a href="#/charedit/new">персонажа</a> або <a href="#/folders">папку</a>.</p>');
  },

  chars() {
    head('Персонажі', 0, '<button data-a="go" data-v="#/charedit/new" aria-label="Новий персонаж">+</button>');
    $('#main').innerHTML = mkBtn('Тест сам підбере клас, расу й магію') + `<a class="pickrow" style="margin:0 0 12px" href="#/heroes"><b>Готові герої</b><small>${HERO.length} героїв на будь-який рівень і готові групи</small></a>` + (db.chars.map(c => `<div class="card"><a href="#/char/${E(c.id)}"><b>${E(c.name)}</b>${bang(todo(c).length)}<br><small>${CLS[c.cls]}, рівень ${c.level}${subT(c) ? ' · ' + E(subT(c)) : ''}</small></a></div>`).join('')
      || '<div class="empty">Створи персонажа, і програма порахує, скільки спелів він може мати та які йому доступні.<br><a class="btn" href="#/charedit/new">Створити вручну, без тесту</a></div>');
  },

  char(id) {
    const c = getC(id);
    if (!c) return go('#/chars');
    const R = raceOf(c);
    head(c.name, 1, `<button data-a="go" data-v="#/charedit/${E(id)}" aria-label="Редагувати персонажа">✎</button>`);
    const magic = row(c) || autoS(c).length || Object.keys(c.spells).length;
    if (!magic && ctab === 'spells') ctab = 'fight';
    const td = todo(c);
    $('#main').innerHTML = `${c.level < 20 ? `<button class="btn lvb" data-a="lvlup" data-v="${E(id)}">⬆ Новий рівень</button>` : ''}<p style="margin:0 0 10px">${[R?.uk, `${CLS[c.cls]}, рівень ${c.level}`, E(subT(c)), c.sub === 'land' && LAND[c.land], SRD.bgs[c.bg]?.uk].filter(Boolean).join(' · ')}</p>
    ${td.some(x => x[0] === 'edit') ? `<a class="todo" href="#/charedit/${E(id)}">${bang(1)}<span>Ще не вибрано: ${td.filter(x => x[0] === 'edit').map(x => E(x[1])).join(', ')}</span></a>` : ''}<div class="tabs" role="tablist">${[['fight', 'Бій'], ['spells', 'Спели'], ['feat', 'Уміння'], ['main', 'Лист'], ['note', 'Нотатки']].filter(([k]) => k !== 'spells' || magic).map(([k, t]) => `<button role="tab" aria-selected="${ctab === k}" class="${ctab === k ? 'on' : ''}" data-a="ctab" data-v="${k}">${t}${bang(td.some(x => x[0] === k))}</button>`).join('')}</div>` + CT[ctab](c);
  },

  charedit(id) {
    const isNew = id === 'new';
    if (!draft || draft.for !== id) {
      const c = getC(id);
      if (!isNew && !c) return go('#/chars');
      draft = { for: id, ...(c ? structuredClone(c) : { ...clean({ chars: [{ id: 'x' }] }).chars[0], id: uid(), name: '', method: 'std' }) };
      if (isNew) applyBest(draft);
    }
    const c = draft, K = SRD.cls[c.cls], key = castAb(c), sl = subLvl(c.cls), R = raceOf(c), B = SRD.bgs[c.bg], spent = ABS.reduce((t, a) => t + (COST[c.ab[a]] ?? 0), 0);
    head(isNew ? 'Новий персонаж' : 'Редагування', 1);
    const radio = (a, v, on, t, d, bg = '') => `<button type="button" class="pickrow ${on ? 'on' : ''}" aria-pressed="${on}" data-a="${a}" data-v="${v}"><b>${t}</b>${bg}${d ? `<small>${d}</small>` : ''}</button>`;
    const abIn = a => c.method === 'std' ? `<select data-ab="${a}" aria-label="${AB[a]}">${STD.map(n => `<option${c.ab[a] === n ? ' selected' : ''}>${n}</option>`).join('')}</select>`
      : c.method === 'buy' ? `<div class="step"><button data-a="buy" data-v="${a}:-1" ${c.ab[a] <= 8 ? 'disabled' : ''} aria-label="${AB[a]} менше">−</button><span>${c.ab[a]}</span><button data-a="buy" data-v="${a}:1" ${c.ab[a] >= 15 || spent - COST[c.ab[a]] + COST[c.ab[a] + 1] > 27 ? 'disabled' : ''} aria-label="${AB[a]} більше">+</button></div>`
        : `<input type="number" inputmode="numeric" min="1" max="30" data-ab="${a}" value="${c.ab[a]}" aria-label="${AB[a]}">`;
    const asi = asiMax(c), used = asiUsed(c);
    $('#main').innerHTML = `<section><label class="f">Ім'я<input data-d="name" value="${E(c.name)}" maxlength="60"></label><label class="f">Рівень<select data-d="level">${opts(Object.fromEntries(range(1, 20).map(n => [n, n])), c.level)}</select></label></section>`
      + sec('Клас', '<button class="btn fl w gask" data-a="gquiz">🎲 Не знаю, ким бути. Міні-тест</button><p class="mut">Торкни клас, і він розкаже про себе.</p>' + chips(CLS, [c.cls], 'ecls')
        + `<h3>Підклас${bang(c.level >= sl && !c.sub)}</h3>${c.level < sl ? `<p class="mut">Почне діяти з ${sl} рівня. Можеш обрати вже зараз або потім.</p>` : ''}${Object.keys(subsOf(c.cls)).map(k => radio('esub', k, c.sub === k, SUB[k], SRD.sub[k].sum, bk(SRD.sub[k].src))).join('')}${radio('esub', 'other', c.sub === 'other', 'Інший', 'Впишу назву сам')}${c.sub === 'other' ? `<label class="f">Назва підкласу<input data-d="subName" value="${E(c.subName)}" maxlength="60"></label>` : ''}${c.sub === 'land' ? `<h3>Місцевість${bang(!c.land)}</h3>${chips(LAND, [c.land], 'eland')}` : ''}${termRow(Object.keys(subsOf(c.cls)).map(k => SUB[k] + ' ' + SRD.sub[k].sum).join(' '))}`)
      + sec('Раса' + bang(!R), `<p class="mut">Ким ти народився. Дає бонуси до характеристик і кілька особливих штук, а характер вигадуєш сам.</p>${chips(Object.fromEntries(Object.entries(RB).map(([k, r]) => [k, r[0]])), [baseR(c.race)], 'erace')}${c.race && RB[baseR(c.race)][1].length > 1 ? `<h3>Різновид</h3>${RB[baseR(c.race)][1].map(k => radio('esubr', k, c.race === k, SRD.races[k].uk, raceLine(SRD.races[k]))).join('')}` : ''}${R ? `<p><b>${MR[baseR(c.race)][0]} ${E(MR[baseR(c.race)][2])}</b></p><p class="mut">${raceLine(R)}<br>${E(R.d)}</p>${moreD(R.uk, R.d)}${termRow(R.d)}` : ''}${R?.any ? `<h3>+1 до ${R.any} характеристик${bang((c.rch?.length || 0) < R.any)}</h3>${chips(only(AB, a => !R.ab[a]), c.rch, 'erch')}` : ''}`)
      + sec('Передісторія' + bang(!B), `<select data-d="bg" aria-label="Передісторія">${opts(Object.fromEntries(Object.entries(SRD.bgs).map(([k, r]) => [k, r.uk])), c.bg, 'Не обрано')}</select>${B ? `<p class="mut">Навички: ${B.sk.map(k => SKILL[k][0]).join(', ')}. ${E(B.t)}.<br>${E(B.d)}</p>${moreD(B.uk, B.d)}` : ''}`)
      + sec('Характеристики', chips({ std: '15 14 13 12 10 8', buy: '27 очок', man: 'Вручну' }, [c.method], 'method') + '<button class="btn fl w gask" data-a="gaq">🎲 Розстав за мене. Міні-тест</button>'
        + `<p class="mut">${{ std: 'Стандартний набір: розстав шість чисел. Якщо обрати зайняте число, характеристики поміняються місцями.', buy: `Купівля очок: від 8 до 15, витрачено ${spent} з 27.`, man: 'Впиши свої числа, наприклад після кидків 4d6.' }[c.method]}</p>`
        + '<p class="mut">Торкни назву, щоб дізнатися, навіщо вона.</p>' + `<div class="abs"><span></span><small>База</small><small>Раса</small><small>${asi ? 'Рівні' : ''}</small><small>Разом</small>${ABS.map(a => `<button class="abq" data-a="gab" data-v="${a}" aria-label="${AB[a]}: що це"><b>${AB[a]}${key === a ? ' ✦' : ''}</b><small class="${gImp(c.cls, a) < 2 ? 'top' : ''}">${GI[gImp(c.cls, a)]}</small></button>${abIn(a)}<span>${raceBon(c, a) ? '+' + raceBon(c, a) : ''}</span>${asi ? `<button class="upb" data-a="up" data-v="${a}" aria-label="Підвищення: ${AB[a]}">+${c.up[a]}</button>` : '<span></span>'}<strong>${abF(c, a)} <small>(${sg(amod(abF(c, a)))})</small></strong>`).join('')}</div>`
        + (key ? '<p class="mut">✦ — від цієї характеристики залежить магія.</p>' : '') + (asi ? `<p class="${used > asi ? 'over' : 'mut'}">${bang(used < asi)} Підвищення за рівні: ${used} з ${asi} очок (риса коштує 2). Натискай числа у стовпці «Рівні», щоб додати. Коли очки скінчаться, натиск скидає число до нуля.</p>` : '')
        + (c.method !== 'man' ? `<button class="btn" data-a="best">Розставити для класу «${CLS[c.cls]}»</button>` : ''))
      + (row(c) || K.lv ? sec('Магія', nowH(c) + progH(c)) : '')
      + `<button class="btn p w" data-a="saveChar">Зберегти</button>${!isNew ? '<button class="btn bad w" data-a="delChar">Видалити персонажа</button>' : ''}`;
  },

  ref(kind, id) {
    const X = SRD.ref[kind];
    if (kind === 'class' && Object.hasOwn(SRD.cls, id || '')) {
      const K = SRD.cls[id], ch = { ...clean({ chars: [{ id: 'x', cls: id }] }).chars[0], level: 20 };
      ch.ab = Object.fromEntries(ABS.map(a => [a, 16]));
      head(CLS[id], 1);
      $('#main').innerHTML = sec('Основне', `<p style="margin:0">Кістка хітів d${K.hd}. Рятунки: ${K.saves.map(a => AB[a]).join(', ')}. Навичок на вибір: ${K.skillN}. Підвищення характеристик на рівнях: ${K.asi.join(', ')}.</p>`)
        + (K.lv ? sec('Спели за рівнями', progH(ch, 1) + (PREP.includes(id) ? '<p class="mut">Підготовлені пораховано для характеристики 16 (+3).</p>' : '')) : '') + `<h2>Уміння класу</h2>${featH(K.f, null, 1)}${K.of ? `<details class="det"><summary><b>Додаткові вміння</b>${bk('TCE')} <small>Необов'язкові, лише з дозволу Майстра</small></summary>${featH(K.of, null, 1)}</details>` : ''}`
        + `<h2>Підкласи</h2>` + Object.keys(subsOf(id)).map(k => `<details class="det"><summary><b>${SUB[k]}</b>${bk(SRD.sub[k].src)} <small>${SRD.sub[k].en}<br>${SRD.sub[k].sum}</small></summary>${featH(SRD.sub[k].f, null, 1)}${SRD.sub[k].spells.length && k !== 'land' ? `<h3>Спели підкласу</h3>${subSpH(k)}` : ''}</details>`).join('');
      return;
    }
    const titles = { classes: 'Класи', races: 'Раси', bgs: 'Передісторії', feats: 'Риси', opts: 'Варіанти вмінь' };
    if (!X && !titles[kind]) return go('#/more');
    head(X?.uk || titles[kind], 1);
    const L = a => kind === 'feats' || kind === 'opts' ? a.map(([n, d, lv, bs]) => featCard([lv || 0, n, d, 'o', '', bs])).join('') : `<section>${a.map(([n, d, lv, bs, o]) => `<p class="ft"><b>${E(n)}</b>${bk(bs)}${lv ? ` <small>з ${lv} рівня</small>` : ''}<br>${E(d)}</p>${moreD(n, o || d)}`).join('')}</section>`;
    $('#main').innerHTML = kind === 'classes' ? Object.entries(CLS).map(([k, t]) => `<div class="card"><a href="#/ref/class/${k}"><b>${t}</b>${bk(SRD.cls[k].src)}<br><small>${Object.keys(subsOf(k)).map(x => SUB[x]).join(', ')}</small></a></div>`).join('')
      : kind === 'races' ? L(Object.values(SRD.races).map(r => [r.uk, raceLine(r) + ' ' + r.d, 0, '', r.d])) : kind === 'feats' ? L(SRD.feats)
        : kind === 'bgs' ? L(Object.values(SRD.bgs).map(b => [b.uk, `${b.sk.map(k => SKILL[k][0]).join(', ')}. ${b.t}. ${b.d}`, 0, '', b.d]))
          : kind === 'opts' ? Object.values(SRD.opts).map(o => `<h2>${o.uk}</h2>${L(o.l)}`).join('')
            : X.l ? L(X.l) : Object.entries(X.g).map(([t, r]) => sec(t, `<div class="scroll"><table><tr>${X.h.map(h => `<th>${h}</th>`).join('')}</tr>${r.map(x => `<tr>${x.map(v => `<td>${E(v)}</td>`).join('')}</tr>`).join('')}</table></div>`)).join('');
  },

  pick(id) {
    const c = getC(id);
    if (!c) return go('#/chars');
    head('Спели: ' + c.name, 1);
    $('#main').innerHTML = `<section>${limH(c) || 'У цього класу немає власних заклинань.'}</section>` + toolbar(ctxF(id), id);
    drawList(id);
  },

  weapons(cid = '') {
    const c = getC(cid);
    if (cid && !c) return go('#/chars');
    head(c ? 'Зброя: ' + c.name : 'Зброя', !!c, '<button data-a="go" data-v="#/wedit/new" aria-label="Додати свою зброю">+</button>');
    $('#main').innerHTML = (c ? '' : TABS('weapons')) + `<div class="row"><input class="g" type="search" data-i="wq" value="${E(wf.q)}" placeholder="Назва зброї" aria-label="Пошук зброї"></div><div style="margin:8px 0">${chips({ simple: 'Проста', mart: 'Військова', melee: 'Ближня', rng: 'Дальня' }, wf.k, 'wk')}</div><details ${wf.p.length ? 'open' : ''}><summary>Властивості${wf.p.length ? ': ' + wf.p.length : ''}</summary>${chips(only(PROP, k => k !== 'spec'), wf.p, 'wp')}</details><label class="srt" style="margin:4px 0 10px"><span>Спершу</span><select data-i="wsort">${opts({ grp: 'за групами', dmg: 'найбільша шкода', name: 'за назвою' }, wf.sort)}</select></label><div id="list"></div>`;
    drawW(c);
  },
  weapon(id, cid) {
    const w = getW(id), c = cid && getC(cid);
    if (!w) return go('#/weapons');
    const own = c?.weps.find(x => x.id === id), A = c && attack(c, w, own?.b || 0), d = (t, v) => v ? `<dt>${t}</dt><dd>${v}</dd>` : '';
    head(w.uk, 1, w.mine ? `<button data-a="go" data-v="#/wedit/${E(id)}" aria-label="Редагувати">✎</button>` : '');
    $('#main').innerHTML = (A ? sec(E(c.name), `<div class="stat"><div>Атака d20<b>${sg(A.hit)}</b>${AB[A.ab]}</div>${A.out.map(o => `<div>Шкода${o.t ? ' ' + o.t : ''}<b>${plus(o.d, o.n)}</b>≈ ${num(avgP(o.d, o.n))}</div>`).join('')}</div><p>${A.n > 1 ? `Дією «Атака» б'єш ${A.n} рази. ` : ''}Кидаєш d20 ${sg(A.hit)}. Якщо вийшло не менше за КБ ворога, влучив і кидаєш шкоду.</p>${A.extra.map(x => `<p><b>${E(x[0])}:</b> ще +${x[1]} (≈${num(avg(x[1]))})</p>`).join('')}${A.notes.length ? `<ul>${A.notes.map(n => `<li>${E(n)}</li>`).join('')}</ul>` : ''}${own ? `<h3>Магічний бонус</h3>${chips({ 0: 'Немає', 1: '+1', 2: '+2', 3: '+3' }, [own.b], 'wb')}` : ''}`) : '')
      + sec('Зброя', `<dl>${d('Вид', id === 'unarmed' ? 'Удар кулаком, ногою чи головою' : `${w.mart ? 'Військова' : 'Проста'}, ${w.rng ? 'дальня' : 'ближня'}`)}${d('Шкода', w.dice ? `${w.dice}${w.vers ? ` (двома руками ${w.vers})` : ''} ${w.type ? DT[w.type].toLowerCase() : ''}` : 'Немає')}${d('Дистанція', distT(w))}${d('Ціна', E(w.price))}</dl>${w.p.length ? `<h3>Властивості</h3>${w.p.map(k => `<p class="ft"><b>${PROP[k]}</b><br>${k === 'spec' ? SPEC[id] || '' : PROPD[k]}</p>`).join('')}` : ''}${w.note ? `<p>${E(w.note)}</p>` : ''}`)
      + (id === 'unarmed' ? '' : db.chars.length ? sec('Хто носить', `<div class="chips">${db.chars.map(x => chip('toWep', x.id, x.name, x.weps.some(y => y.id === id))).join('')}</div>`) : '');
  },
  wedit(id) {
    if (!draft || draft.for !== 'w:' + id) {
      const w = db.wcustom.find(x => x.id === id);
      if (id !== 'new' && !w) return go('#/weapons');
      draft = { for: 'w:' + id, ...(w ? structuredClone(w) : { id: 'w-' + uid(), uk: '', mart: 1, rng: 0, dice: '1d8', type: 'slashing', p: [], note: '' }) };
    }
    const w = draft, dist = w.rng || w.p.includes('thrown');
    if (dist && !w.dist) w.dist = [20, 60];
    head(id === 'new' ? 'Нова зброя' : 'Редагування зброї', 1);
    $('#main').innerHTML = `<section><label class="f">Назва<input data-d="uk" value="${E(w.uk)}" maxlength="60"></label><div class="grid"><label class="f">Шкода<input data-d="dice" value="${E(w.dice)}" placeholder="1d8"></label><label class="f">Тип шкоди<select data-d="type">${opts(only(DT, k => k !== 'weapon'), w.type)}</select></label></div><h3>Вид</h3>${chips({ 0: 'Ближня', 1: 'Дальня' }, [w.rng], 'wrng')}<h3>Властивості</h3>${chips(only(PROP, k => k !== 'spec' && k !== 'vers'), w.p, 'd:p')}${dist ? `<div class="grid" style="margin-top:10px"><label class="f">Звичайна дистанція, футів<input type="number" inputmode="numeric" data-x="w0" value="${w.dist[0]}"></label><label class="f">Найбільша, футів<input type="number" inputmode="numeric" data-x="w1" value="${w.dist[1]}"></label></div>` : ''}<label class="f" style="margin-top:10px">Опис<textarea class="sm" data-d="note">${E(w.note)}</textarea></label><p class="mut">Магічний бонус +1…+3 обирається на сторінці зброї персонажа.</p></section><button class="btn p w" data-a="saveW">Зберегти</button>${id !== 'new' ? '<button class="btn bad w" data-a="delW">Видалити зброю</button>' : ''}`;
  },

  folders() {
    head('Папки');
    $('#main').innerHTML = '<section><div class="row"><input class="g" id="fn" maxlength="60" placeholder="Назва папки" aria-label="Назва нової папки"><button class="btn p" data-a="addFolder">Створити</button></div></section>'
      + (db.folders.map(f => `<div class="card"><a href="#/folder/${E(f.id)}"><b>${E(f.name)}</b><br><small>Спелів: ${f.ids.filter(getS).length}</small></a></div>`).join('') || '<div class="empty">Папки зручні для добірок: «Спели на боса», «Для переговорів», «Сувої».</div>');
  },

  folder(id) {
    const f = db.folders.find(x => x.id === id);
    if (!f) return go('#/folders');
    head(f.name, 1, '<button data-a="renFolder" aria-label="Перейменувати">✎</button>');
    $('#main').innerHTML = (sorted(f.ids.map(getS)).map(s => card(s, null, null, 'folder')).join('') || '<div class="empty">Папка порожня. Відкрий спел і натисни назву папки внизу сторінки.<br><a class="btn p" href="#/spells">До спелів</a></div>')
      + '<button class="btn bad w" data-a="delFolder">Видалити папку</button>';
  },

  edit(id) {
    if (!draft || draft.for !== 's:' + id) {
      const s = db.custom.find(x => x.id === id);
      if (id !== 'new' && !s) return go('#/spells');
      draft = { for: 's:' + id, ...(s ? structuredClone(s) : { id: 'my-' + uid(), uk: '', en: '', lvl: 1, school: 'evocation', src: 'XGTE', cls: [], time: '1 action', range: '60 feet', area: undefined, comp: 'VS', mat: '', dur: 'Instantaneous', conc: 0, rit: 0, save: '', dice: '', inc: '', types: [], rep: 0, healDice: '', healInc: '', tags: '', sit: '', desc: '', hi: '' }) };
    }
    const s = draft, rm = s.range.match(/^(\d+) feet$/), map = (a, fn) => Object.fromEntries(a.map(t => [t, fn(t)]));
    const inp = (t, k, x = '') => `<label class="f">${t}<input data-d="${k}" value="${E(s[k])}" ${x}></label>`;
    const sel = (t, k, o, first) => `<label class="f">${t}<select data-d="${k}">${opts(o, s[k], first)}</select></label>`;
    head(id === 'new' ? 'Новий спел' : 'Редагування спелу', 1);
    $('#main').innerHTML = `<section>${inp('Назва', 'uk', 'maxlength="80"')}${inp('Назва англійською (не обов’язково)', 'en', 'maxlength="80"')}<div class="grid">${sel('Круг', 'lvl', map(range(0, 9), n => n || '0 (замовляння)'))}${sel('Школа', 'school', SCHOOL)}${inp('Джерело', 'src', 'list="srcs" maxlength="20"')}<datalist id="srcs">${[...Object.keys(SRC), 'Своє'].map(x => `<option>${x}</option>`).join('')}</datalist></div><h3>Класи</h3>${chips(CASTERS, s.cls, 'd:cls')}</section>`
      + sec('Накладання', `<div class="grid">${sel('Час', 'time', map(['1 action', '1 bonus action', '1 reaction', '1 minute', '10 minutes', '1 hour', '8 hours', '24 hours'], timeT))}${sel('Тривалість', 'dur', map(['Instantaneous', '1 round', 'Up to 1 minute', '1 minute', 'Up to 10 minutes', '10 minutes', 'Up to 1 hour', '1 hour', 'Up to 8 hours', '8 hours', '24 hours', 'Until dispelled', 'Special'], durT))}`
        + `<label class="f">Дистанція<select data-x="rk">${opts({ feet: 'У футах', Self: 'На себе', Touch: 'Дотик', Sight: 'У межах видимості', Special: 'Особлива' }, rm ? 'feet' : s.range)}</select></label>${rm ? `<label class="f">Дистанція, футів<input type="number" min="1" inputmode="numeric" data-x="rn" value="${rm[1]}"></label>` : ''}`
        + `<label class="f">Зона<select data-x="ak">${opts({ sphere: 'Сфера', cube: 'Куб', square: 'Квадрат', cone: 'Конус', line: 'Лінія', cylinder: 'Циліндр' }, s.area?.[0] || '', 'Немає')}</select></label>${s.area ? `<label class="f">Розмір зони, футів<input type="number" min="1" inputmode="numeric" data-x="an" value="${s.area[1]}"></label>` : ''}${sel('Рятунок', 'save', AB, 'Немає')}</div>`
        + `<h3>Компоненти</h3>${chips({ V: 'Голос', S: 'Жест', M: 'Матеріал' }, [...s.comp], 'd:comp')}${s.comp.includes('M') ? `<div style="margin-top:8px">${inp('Матеріали', 'mat')}</div>` : ''}<h3>Особливості</h3>${chips({ conc: 'Концентрація', rit: 'Ритуал', rep: 'Шкода щоходу' }, ['conc', 'rit', 'rep'].filter(k => s[k]), 'd:flag')}`)
      + sec('Шкода і лікування', `<p class="mut">Формат: 8d6 або 2d8+3. ${s.lvl ? '«За слот» — скільки додається за кожен вищий круг.' : 'Замовляння саме посилюється на 5, 11 і 17 рівнях.'}</p><div class="grid">${inp('Шкода', 'dice', 'placeholder="8d6"')}${s.lvl ? inp('Шкода за слот', 'inc', 'placeholder="1d6"') : ''}${inp('Лікування', 'healDice', 'placeholder="1d8+МОД"')}${s.lvl ? inp('Лікування за слот', 'healInc', 'placeholder="1d8"') : ''}</div><h3>Тип шкоди</h3>${chips(DT, s.types, 'd:types')}`)
      + sec('Призначення', `${chips(TAG, [...s.tags], 'd:tags')}<h3>Де допоможе</h3>${chips(SIT, [...s.sit], 'd:sit')}`)
      + `<section><label class="f">Опис<textarea data-d="desc">${E(s.desc)}</textarea></label><label class="f">На вищих кругах<textarea class="sm" data-d="hi">${E(s.hi)}</textarea></label></section>`
      + `<button class="btn p w" data-a="saveSpell">Зберегти</button>${id !== 'new' ? '<button class="btn bad w" data-a="delSpell">Видалити спел</button>' : ''}`;
  },

  more() {
    head('Ще');
    $('#main').innerHTML = sec('Вигляд', `<button class="btn" data-a="theme">${db.dark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}</button>`)
      + sec('Книги', `<p><span class="bk">TCE</span> Синя плашка означає: не з Книги гравця. Там трапляються надто сильні речі, тож вирішує Майстер.</p><label class="row"><input type="checkbox" data-i="xl" ${db.xl ? 'checked' : ''}><span class="g">Розширені списки спелів із «Казана Таші» <span class="mut">(класи бачать більше звичайних спелів)</span></span></label>`)
      + sec('Папки', `<p>Складай спели в папки: для персонажа, пригоди чи просто улюблені.</p><a class="btn" href="#/folders">Мої папки${db.folders.length ? ': ' + db.folders.length : ''}</a>`)
      + sec('Резервна копія', `<p>Персонажі, папки та свої спели зберігаються лише на цьому пристрої. Збережи файл, щоб не втратити їх або перенести на інший.</p><div class="row"><button class="btn p" data-a="export">Зберегти у файл</button><label class="btn">Відновити з файлу<input type="file" id="imp" accept=".json,application/json"></label></div>${canSave ? '' : '<p class="over">Браузер не дозволяє зберігати дані. Зміни зникнуть після закриття.</p>'}`)
      + sec('Довідник', `<div class="chips">${[['classes', 'Класи й підкласи'], ['races', 'Раси'], ['bgs', 'Передісторії'], ['feats', 'Риси'], ['opts', 'Стилі, прийоми, виклики'], ['armor', 'Обладунки'], ['cond', 'Стани'], ['act', 'Дії в бою']].map(([k, t]) => `<a class="btn" href="#/ref/${k}">${t}</a>`).join('')}</div>`)
      + sec('Свої спели', `<p>Додано: ${db.custom.length}</p><a class="btn" href="#/edit/new">Додати спел</a>`)
      + sec('Метри', '<p style="margin:0">Рахуємо, як прийнято у D&amp;D: 5 футів = 1,5 м, і завжди округлюємо вгору. Тому 5 фт = 2 м, 20 фт = 6 м, 25 фт = 8 м.</p>')
      + sec('Про дані', '<p class="mut" style="margin:0">This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.<br><br>Дані взято з проєкту 5e-bits/5e-database і змінено: додано українські назви, мітки й метри, виправлено частину зон, шкоди та списків класів. Решта механіки переказана коротко власними словами. Неофіційний застосунок, не пов’язаний з Wizards of the Coast.</p>');
  }
};
const NAV = [['spells', 'Спели', 'M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14'], ['weapons', 'Речі', 'M20 4h-4L7 13l4 4 9-9zM5 12l7 7M8 16l-4 4'], ['chars', 'Герої', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7'], ['master', 'Майстру', 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 3l-4.500 8h9zM7.500 11L12 21l4.500-10'], ['new', 'Новачкам', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z'], ['more', 'Ще', 'M4 7h16M4 12h16M4 17h16']];
const PARENT = { filter: 'spells', spell: 'spells', edit: 'spells', char: 'chars', charedit: 'chars', pick: 'chars', folder: 'folders', folders: 'more', ref: 'more', weapon: 'weapons', wedit: 'weapons', items: 'weapons', item: 'weapons', loot: 'weapons', heroes: 'chars', monsters: 'master', monster: 'master', adv: 'master', secret: 'spells', make: 'chars' };

/* ---------- Маршрути ---------- */
const scrolls = {}, KEEP = ['spells', 'chars', 'char', 'pick', 'folder', 'folders', 'ref', 'weapons', 'new', 'items', 'loot', 'heroes', 'master', 'monsters', 'monster', 'adv'];
let cur = location.hash, depth = 0;
const parts = () => { try { return location.hash.replace(/^#\//, '').split('/').map(decodeURIComponent); } catch (e) { return ['spells']; } };
function render(keep) {
  const p = parts(), v = Object.hasOwn(V, p[0]) ? p[0] : 'spells', y = scrollY;
  const tab = p[0] === 'filter' && p[1] && p[1] !== 'main' || ['spell', 'weapon'].includes(p[0]) && p[2] || p[0] === 'weapons' && p[1] ? 'chars' : PARENT[v] || v;
  document.documentElement.classList.toggle('dark', db.dark);
  $('#nav').innerHTML = NAV.map(([k, t, d]) => `<a href="#/${k}" class="${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</a>`).join('');
  V[v](...p.slice(1));
  scrollTo(0, keep ? y : KEEP.includes(v) && scrolls[location.hash] || 0);
}
addEventListener('scroll', () => { if (cur === location.hash) scrolls[cur] = scrollY; }, { passive: true });
addEventListener('hashchange', () => { depth++; tagEdit = false; if (!['charedit', 'edit', 'wedit'].includes(parts()[0])) draft = null; cur = location.hash; render(); });
function back() { if (depth > 0) { depth -= 2; history.back(); } else { const [v, id] = parts(); go('#/' + (id && ['adv', 'heroes', 'loot'].includes(v) ? v : PARENT[v] || 'spells')); } }
function replace(h) { depth--; location.replace(h); }

/* ---------- Дії ---------- */
const tog = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
const togS = (s, v) => s.includes(v) ? s.replace(v, '') : s + v;
const curC = () => getC(parts()[1]), curF = () => db.folders.find(x => x.id === parts()[1]);
const done = () => { save(); render(1); };
function setTag(k, v) { const s = getS(parts()[1]), o = { tags: tagsOf(s), sit: sitOf(s) }; o[k] = togS(o[k], v); db.ov[s.id] = o; done(); }
function togSpell(c, id) { if (c.spells[id]) delete c.spells[id]; else c.spells[id] = { prep: false, free: false }; }
const ACT = {
  ...NEWA, ...LOOTA, ...HEROA, ...MASTERA, ...ADVA, ...SECRETA, ...GUIDEA, ...MAKEA, ...ADV3A, back, go,
  theme() { db.dark = !db.dark; done(); },
  reset(c) { const f = ctxF(c); Object.assign(f, blankF(), { sort: f.sort }); done(); },
  tagedit() { tagEdit = !tagEdit; render(1); },
  tag: v => setTag('tags', v),
  sit: v => setTag('sit', v),
  toChar(v) { const c = getC(v), id = parts()[1]; togSpell(c, id); toast((c.spells[id] ? 'Додано: ' : 'Прибрано: ') + c.name); done(); },
  toFolder(v) { const f = db.folders.find(x => x.id === v); f.ids = tog(f.ids, parts()[1]); done(); },
  rec(v) { const i = v.lastIndexOf(':'); ctxF(v.slice(0, i)).rec = +v.slice(i + 1); render(1); },
  pick(v) {
    const c = curC(); togSpell(c, v);
    const over = c.spells[v] && limits(c).find(l => l.have > l.max && !l.soft);
    if (over) toast(`Понад ліміт! ${over.t}: ${over.have} з ${over.max}`);
    done();
  },
  ctab(v) { ctab = v; render(); },
  fcls(v) { const f = db.f; f.cls = f.cls === v ? '' : v; f.sub = ''; done(); },
  fsub(v) { const f = db.f; f.sub = f.sub === v ? '' : v; done(); },
  ecls(v, quiet) { if (draft.cls !== v) { draft.cls = v; draft.sub = ''; if (draft.for === 'new' && draft.method === 'std') applyBest(draft); render(1); } if (!quiet) GUIDEA.gcls(v); },
  esub(v) { draft.sub = draft.sub === v ? '' : v; render(1); },
  eland(v) { draft.land = v; render(1); },
  erch(v) { draft.rch = tog(draft.rch, v).slice(-raceOf(draft).any); render(1); },
  best() { applyBest(draft); draft.method = 'std'; render(1); },
  method(v) {
    const c = draft; c.method = v;
    if (v === 'std' && ABS.map(a => c.ab[a]).sort((a, b) => b - a).join() !== STD.join()) applyBest(c);
    if (v === 'buy' && (ABS.some(a => COST[c.ab[a]] == null) || ABS.reduce((t, a) => t + COST[c.ab[a]], 0) > 27)) ABS.forEach(a => c.ab[a] = 8);
    render(1);
  },
  buy(v) { const [a, d] = v.split(':'); draft.ab[a] += +d; render(1); },
  up(a) { const c = draft; if (asiUsed(c) < asiMax(c) && abF(c, a) < 20) c.up[a]++; else c.up[a] = 0; render(1); },
  skauto() { toast('Ця навичка від раси або передісторії'); },
  opt(v) { const c = curC(), i = v.indexOf(':'), k = v.slice(0, i); c.opts[k] = tog(c.opts[k], v.slice(i + 1)); done(); },
  feat(v) { const c = curC(); c.feats = tog(c.feats, v); done(); },
  prep(v) { const s = curC().spells[v]; s.prep = !s.prep; done(); },
  skill(v) { const c = curC(); c.skills = tog(c.skills, v); done(); },
  slot(v) { const c = curC(), [l, d] = v.split(':').map(Number); c.used[l] = int(c.used[l] + d, 0, slots(c)[l - 1], 0); done(); },
  en(id) {
    const show = () => { const b = $('#en'); if (b) b.innerHTML = md(EN[id][0]) + (EN[id][1] ? `<h3>At Higher Levels</h3>${md(EN[id][1])}` : ''); };
    if ($('#en').innerHTML) return $('#en').innerHTML = '';
    if (window.enOk) return show();
    const s = document.createElement('script'); s.src = 'desc_en.js'; s.onload = () => { window.enOk = 1; show(); }; s.onerror = () => toast('Не вдалося завантажити оригінал'); document.head.append(s);
  },
  rest(v) { const c = curC(); doRest(c, v); toast(v === 'l' ? 'Довгий відпочинок: усе відновлено' : 'Короткий відпочинок'); done(); },
  res(v) { const c = curC(), [k, d] = v.split(':'), r = resOf(c).find(x => x.k === k); c.res[k] = int((c.res[k] || 0) + +d, 0, r.n, 0); done(); },
  rage() {
    const c = curC(), r = resOf(c).find(x => x.k === 'rage');
    if (c.rage) c.rage = false;
    else if (!r.inf && !resLeft(c, r)) return toast('Люті більше немає, потрібен довгий відпочинок');
    else { c.rage = true; if (!r.inf) c.res.rage = (c.res.rage || 0) + 1; toast(`Лють! +${rageDmg(c)} до шкоди, фізична шкода по тобі вдвічі менша`); }
    done();
  },
  hp(v) {
    const c = curC(), n = int($('#hpn').value, 1, 999, 1), max = hp(c), cur = c.hpc == null ? max : Math.min(max, c.hpc);
    if (v === 't') { c.hpt = Math.max(c.hpt, n); return done(); } // тимчасові хіти не складаються
    if (v === '1') c.hpc = Math.min(max, cur + n);
    else { const t = Math.min(c.hpt, n); c.hpt -= t; c.hpc = Math.max(0, cur - (n - t)); if (!c.hpc) toast('0 хітів: рятунки від смерті'); }
    if (c.hpc === max) c.hpc = null;
    done();
  },
  acb(v) { const c = curC(); c.acb = int(c.acb + +v, -5, 10, 0); done(); },
  wk(v) { wf.k = tog(wf.k, v); render(1); },
  wp(v) { wf.p = tog(wf.p, v); render(1); },
  wpick(v) { const c = curC(), i = c.weps.findIndex(w => w.id === v); if (i < 0) c.weps.push({ id: v, b: 0 }); else c.weps.splice(i, 1); done(); },
  toWep(v) { const c = getC(v), id = parts()[1], i = c.weps.findIndex(w => w.id === id); if (i < 0) c.weps.push({ id, b: 0 }); else c.weps.splice(i, 1); done(); },
  wb(v) { getC(parts()[2]).weps.find(w => w.id === parts()[1]).b = +v; done(); },
  wrng(v) { draft.rng = +v; render(1); },
  saveW() {
    const { for: f, ...w } = draft; w.uk = w.uk.trim(); w.dice = w.dice.replace(/\s/g, '').replace(/[кдkd]/gi, 'd');
    if (!w.uk) return toast('Впиши назву зброї');
    if (!DICE.test(w.dice)) return toast('Шкода має бути у форматі 1d8');
    const x = clean({ wcustom: [w] }).wcustom[0], i = db.wcustom.findIndex(y => y.id === x.id);
    if (i < 0) db.wcustom.push(x); else db.wcustom[i] = x;
    save(); if (f === 'w:new') replace('#/weapon/' + x.id); else back();
  },
  delW() { const id = parts()[1]; if (confirm('Видалити цю зброю? Вона зникне і в персонажів.')) { db.wcustom = db.wcustom.filter(x => x.id !== id); db.chars.forEach(c => c.weps = c.weps.filter(w => w.id !== id)); save(); go('#/weapons'); } },
  erace(v) { const c = draft; if (baseR(c.race) === v) c.race = ''; else c.race = RB[v][1][0]; c.rch = []; render(1); },
  esubr(v) { draft.race = v; draft.rch = []; render(1); },
  saveChar() {
    const { for: w, ...c } = draft; c.name = c.name.trim();
    if (!c.name) return toast("Впиши ім'я персонажа");
    if (c.sub !== 'other' && !subOk(c)) c.sub = '';
    if (w === 'new') { const au = autoSk(c), n = skillMax(c), L = [...SRD.cls[c.cls].best[1], ...SRD.cls[c.cls].skills]; c.skills = [...new Set(L)].filter(k => !au.includes(k)).slice(0, Math.min(n, SRD.cls[c.cls].skillN)); ctab = 'fight'; }
    const sl = slots(c); c.used = c.used.map((n, i) => i ? Math.min(n, sl[i - 1]) : 0);
    const i = db.chars.findIndex(x => x.id === c.id);
    if (i < 0) db.chars.push(c); else db.chars[i] = c;
    save(); if (w === 'new') replace('#/char/' + c.id); else back();
  },
  delChar() { const c = curC(); if (confirm(`Видалити персонажа «${c.name}»?`)) { db.chars = db.chars.filter(x => x !== c); save(); go('#/chars'); } },
  addFolder() { const n = $('#fn').value.trim(); if (!n) return toast('Впиши назву папки'); db.folders.push({ id: uid(), name: n, ids: [] }); done(); },
  renFolder() { const f = curF(), n = prompt('Нова назва', f.name)?.trim(); if (n) { f.name = n; done(); } },
  delFolder() { const f = curF(); if (confirm(`Видалити папку «${f.name}»? Самі спели залишаться.`)) { db.folders = db.folders.filter(x => x !== f); save(); go('#/folders'); } },
  unfold(v) { const f = curF(); f.ids = f.ids.filter(x => x !== v); done(); },
  saveSpell() {
    const { for: w, ...s } = draft; s.uk = s.uk.trim(); s.src = s.src.trim() || 'Своє';
    if (Object.hasOwn(SRC, s.src.toUpperCase())) s.src = s.src.toUpperCase();
    if (!s.uk) return toast('Впиши назву спелу');
    if (!s.lvl) s.inc = s.healInc = '';
    for (const k of ['dice', 'inc', 'healDice', 'healInc']) {
      const inc = /inc$/i.test(k);
      // дозволяємо писати 8к6, 8д6, 8D6, mod
      s[k] = s[k].replace(/\s/g, '').replace(/мод|mod/gi, '@').replace(/[кдkd]/gi, 'd').replace('@', 'МОД');
      if (s[k] && !(inc ? /^\d{1,3}d\d{1,3}$/ : DICE).test(s[k])) return toast(inc ? '«За слот» має бути у форматі 1d6' : 'Кістки мають бути у форматі 8d6 або 2d8+3');
    }
    if (s.dice && !s.tags.includes('d')) s.tags += 'd';
    if (s.healDice && !s.tags.includes('h')) s.tags += 'h';
    s.mine = 1; delete db.ov[s.id]; hydrate(s);
    const i = db.custom.findIndex(x => x.id === s.id);
    if (i < 0) db.custom.push(s); else db.custom[i] = s;
    save(); if (w === 's:new') replace('#/spell/' + s.id); else back();
  },
  delSpell() {
    const id = parts()[1];
    if (!confirm('Видалити цей спел? Він зникне і з персонажів та папок.')) return;
    db.custom = db.custom.filter(x => x.id !== id); delete db.ov[id];
    db.chars.forEach(c => delete c.spells[id]); db.folders.forEach(f => f.ids = f.ids.filter(x => x !== id));
    save(); go('#/spells');
  },
  export() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' }));
    a.download = `grimoire-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
};
async function importFile(t) {
  const file = t.files[0]; t.value = '';
  if (!file) return;
  try {
    const x = JSON.parse(await file.text());
    if (!Array.isArray(x.chars) || !Array.isArray(x.custom)) throw 0;
    if (!confirm('Замінити всі поточні дані тими, що у файлі?')) return;
    db = clean(x); save(); render(); toast('Дані відновлено');
  } catch (e) { toast('Це не файл резервної копії Гримуару'); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a, v = b.dataset.v, k = a.slice(2);
  if (a.startsWith('f:')) { const f = ctxF($('#fl').dataset.c); f[k] = tog(f[k], k === 'lvl' ? +v : v); return done(); }
  if (a.startsWith('d:')) {
    if (k === 'flag') draft[v] = draft[v] ? 0 : 1;
    else if (Array.isArray(draft[k])) draft[k] = tog(draft[k], v);
    else draft[k] = togS(draft[k], v);
    if (k === 'comp') draft.comp = [...'VSM'].filter(c => draft.comp.includes(c)).join('');
    return render(1);
  }
  ACT[a]?.(v);
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.i === 'q') { ctxF(d.c).q = t.value; save(); drawList(d.c); }
  if (d.i === 'wq') { wf.q = t.value; drawW(getC(parts()[1])); }
  if (d.x === 'w0' || d.x === 'w1') draft.dist[+d.x[1]] = int(t.value, 5, 9999, 20);
  if (d.i === 'iq') { itf.q = t.value; drawIt(); }
  if (d.i === 'ls') { db.loot.cfg.s = +t.value; save(); $('#lprev').innerHTML = lprev(); document.querySelectorAll('[data-a=ls]').forEach(b => b.classList.toggle('on', AMT[b.dataset.v][0] === amtName(+t.value))); }
  if (d.i === 'note') { curC().note = t.value; save(); }
  if (d.d && t.tagName !== 'SELECT') draft[d.d] = t.value;
  if (d.x === 'rn') draft.range = int(t.value, 1, 99999, 5) + ' feet';
  if (d.x === 'an') draft.area[1] = int(t.value, 1, 99999, 5);
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'imp') return importFile(t);
  if (d.i === 'free') { getC(parts()[2]).spells[parts()[1]].free = t.checked; save(); }
  if (d.i === 'xl') { db.xl = t.checked; save(); }
  if (d.i === 'hlv') { hlv = +t.value; render(1); }
  if (d.i === 'isort') { itf.sort = t.value; drawIt(); }
  if (d.i === 'lcurse') { db.loot.cfg.curse = t.checked; save(); }
  if (d.i === 'wsort') { wf.sort = t.value; drawW(getC(parts()[1])); }
  if (d.i === 'armor') { curC().armor = t.value; done(); }
  if (d.i === 'shield') { curC().shield = t.checked; done(); }
  if (d.ab) {
    const v = int(t.value, 1, 30, 10);
    if (draft.method === 'std') { const o = ABS.find(a => a !== d.ab && draft.ab[a] === v); if (o) draft.ab[o] = draft.ab[d.ab]; } // міняємо місцями
    draft.ab[d.ab] = v; return render(1);
  }
  if (['sort', 'slot', 'all'].includes(d.i)) {
    const f = ctxF(d.c);
    f[d.i] = d.i === 'slot' ? +t.value : d.i === 'all' ? t.checked : t.value;
    if (d.i === 'sort') { if (!['dmg', 'heal'].includes(t.value)) f.slot = 0; scrollTo(0, 0); }
    done();
  }
  if (d.d && t.tagName === 'SELECT') { draft[d.d] = ['level', 'lvl'].includes(d.d) ? +t.value : t.value; render(1); }
  if (d.x === 'rk') { draft.range = t.value === 'feet' ? '60 feet' : t.value; render(1); }
  if (d.x === 'ak') { draft.area = t.value ? [t.value, draft.area?.[1] || 20] : undefined; render(1); }
});

render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
