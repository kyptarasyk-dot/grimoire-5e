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
const subT = ch => ch.sub === 'other' ? ch.subName : SUB[ch.sub] || '';
let tt;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }

/* ---------- Стан екранів ---------- */
let pf = blankF(), pfFor = '', draft = null, tagEdit = false;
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
const sec = (t, h) => `<section><h2>${t}</h2>${h}</section>`;

/* Простий markdown для описів + метри в дужках */
function md(t) {
  t = E(t).replace(/(\d[\d,]*)(?:-foot(?:-(?:radius|diameter|long|wide|tall|high|deep|thick|square))*| feet| foot)\b/g, (m, n) => `${m} (${toM(+n.replace(/,/g, ''))} м)`);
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
  const tail = l.have > l.max ? l.soft ? ' (зайві — із сувоїв)' : `, зайвих: ${l.have - l.max}` : l.have < l.max ? `, ще можна ${l.max - l.have}` : '';
  return `<div class="lim"><div><span>${l.t}</span><span class="${over ? 'over' : ''}">${l.have} з ${l.max}${tail}</span></div><div class="meter"><i style="width:${l.max ? Math.min(100, l.have / l.max * 100) : l.have ? 100 : 0}%"></i></div></div>`;
}).join('');

/* Картка спелу. mode: pick — вибір для персонажа, folder — у папці, char — на сторінці персонажа */
function card(s, f, ch, mode) {
  const heal = f?.sort === 'heal' || !s.dmg, dice = at(heal ? s.heal : s.dmg.at, s, f?.slot, ch?.level);
  const auto = ch && autoS(ch).includes(s.id), b = (a, on, label, icon, dis) => `<button class="${on ? 'on' : ''}" data-a="${a}" data-v="${E(s.id)}" ${dis ? 'disabled' : ''} aria-pressed="${!!on}" aria-label="${label}: ${E(s.uk)}">${icon}</button>`;
  let btn = '';
  if (mode === 'pick') { const on = auto || ch.spells[s.id]; btn = b('pick', on, on ? 'Прибрати' : 'Додати', on ? '✓' : '+', auto); }
  if (mode === 'folder') btn = b('unfold', 0, 'Прибрати з папки', '×');
  if (mode === 'char' && ch.cls === 'wizard' && s.lvl && !auto) { const on = ch.spells[s.id].prep; btn = b('prep', on, 'Підготувати', on ? '★' : '☆'); }
  return `<div class="card"><a href="#/spell/${encodeURIComponent(s.id)}${ch ? '/' + encodeURIComponent(ch.id) : ''}"><b>${E(s.uk)}</b><br><small>${E(s.en)}${s.en ? ' · ' : ''}${lvlT(s.lvl)} · ${SCHOOL[s.school]}${s.conc ? ' · конц.' : ''}${s.rit ? ' · ритуал' : ''}</small><br>${[...tagsOf(s)].map(t => TAG[t] ? `<span class="tag">${TAG[t]}</span>` : '').join('')}${s.area ? `<span class="tag">${E(areaT(s.area))}</span>` : ''}</a>${dice ? `<div class="dm"><strong>${heal ? '+' : ''}${num(avg(dice, ch ? cmod(ch) : 0))}</strong><small>${E(dice)}</small></div>` : ''}${btn}</div>`;
}
const fCount = f => ['lvl', 'src', 'school', 'tags', 'sit', 'dt', 'time', 'misc', 'save'].reduce((n, k) => n + f[k].length, 0) + (f.cls ? 1 : 0);
function toolbar(f, c) {
  const n = fCount(f), bySlot = ['dmg', 'heal'].includes(f.sort);
  return `<div class="row"><input class="g" type="search" data-i="q" data-c="${E(c)}" value="${E(f.q)}" placeholder="Назва українською чи англійською" aria-label="Пошук"><a class="btn ${n ? 'p' : ''}" href="#/filter/${E(c)}">Фільтри${n ? ': ' + n : ''}</a></div>
  <div class="row tools"><select class="g" data-i="sort" data-c="${E(c)}" aria-label="Сортування">${Object.entries(SORT).map(([k, t]) => `<option value="${k}"${f.sort === k ? ' selected' : ''}>Сортувати: ${t.toLowerCase()}</option>`).join('')}</select><button class="btn" data-a="dir" data-v="${E(c)}" aria-label="Напрямок: ${f.desc ? 'за спаданням' : 'за зростанням'}">${f.desc ? '↓' : '↑'}</button>${bySlot ? `<select class="g" data-i="slot" data-c="${E(c)}" aria-label="Рахувати для слота"><option value="0">Базовий слот</option>${range(1, 9).map(n => `<option value="${n}"${f.slot === n ? ' selected' : ''}>На слоті ${n} кругу</option>`).join('')}</select>` : ''}</div><div id="list"></div>`;
}
function drawList(c) {
  const ch = c === 'main' ? null : getC(c), f = ctxF(c), L = filterS(f, ch);
  const miss = f.src.length && !all().some(s => f.src.includes(s.src));
  $('#list').innerHTML = `<p class="mut">Знайдено: ${L.length}</p>` + (L.map(s => card(s, f, ch, ch && 'pick')).join('')
    || `<div class="empty">${miss ? 'Спелів із цієї книги в базі ще немає: їхні тексти не входять у відкриту ліцензію. Потрібні можна додати вручну.' : 'Нічого не знайдено. Спробуй прибрати частину фільтрів.'}<br>${miss ? '<a class="btn p" href="#/edit/new">Додати спел</a> ' : ''}<button class="btn" data-a="reset" data-v="${E(c)}">Скинути фільтри</button></div>`);
}
const sorted = L => L.filter(Boolean).sort((a, b) => a.lvl - b.lvl || a.uk.localeCompare(b.uk, 'uk'));

/* ---------- Екрани ---------- */
const V = {
  spells() {
    head('Спели', 0, '<button data-a="go" data-v="#/edit/new" aria-label="Додати свій спел">+</button>');
    $('#main').innerHTML = toolbar(db.f, 'main');
    drawList('main');
  },

  filter(c = 'main') {
    const ch = c === 'main' ? null : getC(c);
    if (c !== 'main' && !ch) return go('#/chars');
    const f = ctxF(c), srcs = { ...SRC }, have = new Set(all().map(s => s.src));
    db.custom.forEach(s => srcs[s.src] = s.src);
    const g = (t, o, k, cl) => sec(t, chips(o, f[k], 'f:' + k, cl));
    head('Фільтри', 1);
    $('#main').innerHTML = `<div data-c="${E(c)}" id="fl">`
      + (ch ? sec('Доступність', `<label class="row"><input type="checkbox" data-i="all" data-c="${E(c)}" ${f.all ? 'checked' : ''}><span class="g">Показувати спели інших класів і вищих кругів</span></label>`)
        : sec('Клас', `<div class="grid"><label class="f">Клас<select data-i="cls" data-c="main">${opts(CASTERS, f.cls, 'Усі класи')}</select></label><label class="f">Підклас<select data-i="sub" data-c="main" ${f.cls ? '' : 'disabled'}>${opts(subsOf(f.cls), f.sub, 'Без підкласу')}</select></label></div>`))
      + g('Круг', Object.fromEntries(range(0, 9).map(n => [n, n])), 'lvl') + g('Призначення', TAG, 'tags') + g('Де допоможе', SIT, 'sit')
      + g('Джерело', srcs, 'src', k => have.has(k) ? '' : 'dim') + g('Школа', SCHOOL, 'school') + g('Тип шкоди', DT, 'dt')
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
    $('#main').innerHTML = `<section><p class="mut" style="margin-top:0">${E(s.en)}${s.en ? ' · ' : ''}${lvlT(s.lvl)} · ${SCHOOL[s.school]} · ${E(s.src)}</p><dl>`
      + d('Час', E(timeT(s.time)) + (s.rit ? ' (можна ритуалом)' : '')) + d('Дистанція', E(rangeT(s.range))) + d('Зона', E(areaT(s.area)))
      + d('Компоненти', [...s.comp].map(c => ({ V: 'голос', S: 'жест', M: 'матеріал' })[c]).join(', ') + (s.mat ? ` <span class="mut">(${E(s.mat)})</span>` : ''))
      + d('Тривалість', E(durT(s.dur)) + (s.conc ? ', <b>концентрація</b>' : '')) + d('Рятунок', s.save ? AB[s.save] + (s.half ? ' (успіх: половина шкоди)' : '') : '')
      + d('Атака', s.atk ? s.atk === 'melee' ? 'Ближня атака закляттям' : 'Дальня атака закляттям' : '') + d('Класи', s.cls.map(c => CLS[c]).join(', ')) + '</dl></section>'
      + (s.dmg || s.heal ? sec('Числа', (s.dmg ? tbl('Шкода' + (s.dmg.types.length ? ': ' + s.dmg.types.map(t => DT[t].toLowerCase()).join(', ') : ''), s.dmg.at) + (dn ? `<p class="mut">${E(dn)}.</p>` : '') : '')
        + (s.heal ? tbl(['aid', 'false-life'].includes(s.id) ? 'Додаткові хіти' : 'Лікування', s.heal) : '')
        + (hasMod && !ch ? '<p class="mut">МОД — твій модифікатор. Тут середнє пораховане без нього. Відкрий спел зі сторінки персонажа, щоб він врахувався.</p>' : '')) : '')
      + sec('Опис', md(s.desc) + (s.hi ? `<h3>На вищих кругах</h3>${md(s.hi)}` : ''))
      + `<section><div class="row"><h2 class="g">Призначення</h2><button class="btn" data-a="tagedit">${tagEdit ? 'Готово' : 'Змінити'}</button></div>${tagEdit ? chips(TAG, T, 'tag') : `<p style="margin:0">${names(T, TAG)}</p>`}<h3>Де допоможе</h3>${tagEdit ? chips(SIT, S, 'sit') : `<p style="margin:0">${names(S, SIT)}</p>`}</section>`
      + (ch?.spells[s.id] ? sec(E(ch.name), `<label class="row"><input type="checkbox" data-i="free" ${ch.spells[s.id].free ? 'checked' : ''}><span class="g">Не рахувати в ліміт <span class="mut">(спел від раси, риси, предмета чи підкласу)</span></span></label>`) : '')
      + sec('Додати до', db.chars.length || db.folders.length ? `<div class="chips">${db.chars.map(c => chip('toChar', c.id, c.name, c.spells[s.id])).join('')}${db.folders.map(x => chip('toFolder', x.id, 'Папка: ' + x.name, x.ids.includes(s.id))).join('')}</div>` : '<p class="mut">Спершу створи <a href="#/charedit/new">персонажа</a> або <a href="#/folders">папку</a>.</p>');
  },

  chars() {
    head('Персонажі', 0, '<button data-a="go" data-v="#/charedit/new" aria-label="Новий персонаж">+</button>');
    $('#main').innerHTML = db.chars.map(c => `<div class="card"><a href="#/char/${E(c.id)}"><b>${E(c.name)}</b><br><small>${CLS[c.cls]}, рівень ${c.level}${subT(c) ? ' · ' + E(subT(c)) : ''}</small></a></div>`).join('')
      || '<div class="empty">Створи персонажа, і програма порахує, скільки спелів він може мати та які йому доступні.<br><a class="btn p" href="#/charedit/new">Новий персонаж</a></div>';
  },

  char(id) {
    const c = getC(id);
    if (!c) return go('#/chars');
    const K = SRD.cls[c.cls], r = row(c), p = prof(c), m = cmod(c), sl = slots(c), auto = autoS(c), top = maxL(c), maxSk = skillMax(c);
    const mine = sorted([...new Set([...auto, ...Object.keys(c.spells)])].map(getS));
    const bad = mine.filter(s => !auto.includes(s.id) && !c.spells[s.id].free && !avail(c, s)), by = {};
    mine.forEach(s => (by[s.lvl] ??= []).push(s));
    head(c.name, 1, `<button data-a="go" data-v="#/charedit/${E(id)}" aria-label="Редагувати персонажа">✎</button>`);
    $('#main').innerHTML = `<section><p style="margin:0 0 10px">${CLS[c.cls]}, рівень ${c.level}${subT(c) ? ' · ' + E(subT(c)) : ''}${c.sub === 'land' ? ` (${LAND[c.land].toLowerCase()})` : ''}</p><div class="stat">${Object.keys(AB).map(a => `<div>${AB[a]}<b>${sg(amod(c.ab[a]))}</b>${c.ab[a]}</div>`).join('')}</div></section>`
      + (!r ? sec('Магія', `<p style="margin:0">У класу «${CLS[c.cls]}» немає власних заклинань. Спели від раси чи риси можна додати зі сторінки спелу.</p>`)
        : sec('Магія', `<div class="stat"><div>Складність рятунку<b>${8 + p + m}</b></div><div>Атака закляттям<b>${sg(p + m)}</b></div><div>Найвищий круг<b>${top || '—'}</b></div></div>`
          + (top || r.c ? limH(c) : `<p class="mut">${CLS[c.cls]} отримує заклинання з 2 рівня.</p>`)
          + (bad.length ? `<p class="over">Недоступні на цьому рівні чи класі: ${bad.map(s => E(s.uk)).join(', ')}</p>` : '')
          + `<a class="btn p w" href="#/pick/${E(id)}">Вибрати спели</a>`)
        + (top ? `<section><div class="row"><h2 class="g">Слоти</h2>${c.cls === 'warlock' ? '<button class="btn" data-a="rest" data-v="s">Короткий відпочинок</button>' : ''}<button class="btn" data-a="rest" data-v="l">Довгий відпочинок</button></div>${sl.map((n, i) => n ? `<div class="pips"><span>${i + 1} круг</span>${range(0, n - 1).map(k => { const u = k >= n - c.used[i + 1]; return `<button class="pip ${u ? 'used' : ''}" data-a="slot" data-v="${i + 1}:${u ? -1 : 1}" aria-label="${i + 1} круг, слот ${k + 1}: ${u ? 'витрачений' : 'вільний'}"><i></i></button>`; }).join('')}</div>` : '').join('')}</section>` : ''))
      + (mine.length ? `<h2>Мої спели</h2>${c.cls === 'wizard' ? '<p class="mut">Зірочка позначає підготовлені на сьогодні.</p>' : ''}${auto.length ? `<p class="mut">Від підкласу, поза лімітом: ${auto.map(i => E(getS(i).uk)).join(', ')}</p>` : ''}${Object.keys(by).map(l => `<h3>${lvlT(+l)}</h3>${by[l].map(s => card(s, null, c, 'char')).join('')}`).join('')}` : '')
      + sec('Навички', `<p class="${c.skills.length > maxSk ? 'over' : 'mut'}">Обрано ${c.skills.length} з ${maxSk}: ${K.skillN} від класу${maxSk > K.skillN + 2 ? ', 3 від Колегії знань' : ''} і 2 від передісторії. Пунктиром позначені навички поза списком класу.</p><div class="chips">${Object.entries(SKILL).map(([k, [t, a]]) => { const on = c.skills.includes(k); return chip('skill', k, `${t} ${sg(amod(c.ab[a]) + (on ? p : 0))}`, on, K.skills.includes(k) ? '' : 'dim'); }).join('')}</div>`)
      + sec('Рятунки', `<div class="chips">${Object.keys(AB).map(a => { const on = K.saves.includes(a); return `<span class="tag big">${on ? '● ' : ''}${AB[a]} ${sg(amod(c.ab[a]) + (on ? p : 0))}</span>`; }).join('')}</div><p class="mut">● — рятунок, яким володіє клас. Бонус майстерності ${sg(p)}, кістка хітів d${K.hd}.</p>`)
      + sec('Нотатки', `<textarea data-i="note" aria-label="Нотатки" placeholder="Уміння, спорядження, історія">${E(c.note)}</textarea>`);
  },

  charedit(id) {
    if (!draft || draft.for !== id) {
      const c = getC(id);
      if (id !== 'new' && !c) return go('#/chars');
      draft = { for: id, ...(c ? structuredClone(c) : { id: uid(), name: '', cls: 'wizard', sub: '', subName: '', land: 'forest', level: 1, ab: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, skills: [], spells: {}, used: Array(10).fill(0), note: '' }) };
    }
    const c = draft, sl = SUBLVL[c.cls] || 3, key = SRD.cls[c.cls].ability;
    head(id === 'new' ? 'Новий персонаж' : 'Редагування', 1);
    $('#main').innerHTML = `<section><label class="f">Ім'я<input data-d="name" value="${E(c.name)}" maxlength="60"></label><div class="grid"><label class="f">Клас<select data-d="cls">${opts(CLS, c.cls)}</select></label><label class="f">Рівень<select data-d="level">${opts(Object.fromEntries(range(1, 20).map(n => [n, n])), c.level)}</select></label></div>`
      + (c.level >= sl ? `<label class="f">Підклас<select data-d="sub">${opts({ ...subsOf(c.cls), other: 'Інший (впишу сам)' }, c.sub, 'Не обрано')}</select></label>${c.sub === 'other' ? `<label class="f">Назва підкласу<input data-d="subName" value="${E(c.subName)}" maxlength="60"></label>` : ''}${c.sub === 'land' ? `<label class="f">Місцевість<select data-d="land">${opts(LAND, c.land)}</select></label>` : ''}` : `<p class="mut">Підклас цей клас обирає на ${sl} рівні.</p>`) + '</section>'
      + sec('Характеристики', `<div class="ab">${Object.keys(AB).map(a => `<label>${AB[a]}${key === a ? ' ✦' : ''}<input type="number" inputmode="numeric" min="1" max="30" data-d="ab.${a}" value="${c.ab[a]}"></label>`).join('')}</div>${key ? '<p class="mut">✦ — від цієї характеристики залежить магія.</p>' : ''}`)
      + `<button class="btn p w" data-a="saveChar">Зберегти</button>${id !== 'new' ? '<button class="btn bad w" data-a="delChar">Видалити персонажа</button>' : ''}`;
  },

  pick(id) {
    const c = getC(id);
    if (!c) return go('#/chars');
    head('Спели: ' + c.name, 1);
    $('#main').innerHTML = `<section>${limH(c) || 'У цього класу немає власних заклинань.'}</section>` + toolbar(ctxF(id), id);
    drawList(id);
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
      + sec('Резервна копія', `<p>Персонажі, папки та свої спели зберігаються лише на цьому пристрої. Збережи файл, щоб не втратити їх або перенести на інший.</p><div class="row"><button class="btn p" data-a="export">Зберегти у файл</button><label class="btn">Відновити з файлу<input type="file" id="imp" accept=".json,application/json"></label></div>${canSave ? '' : '<p class="over">Браузер не дозволяє зберігати дані. Зміни зникнуть після закриття.</p>'}`)
      + sec('Свої спели', `<p>Додано: ${db.custom.length}</p><a class="btn" href="#/edit/new">Додати спел</a>`)
      + sec('Метри', '<p style="margin:0">Рахуємо, як прийнято у D&amp;D: 5 футів = 1,5 м, і завжди округлюємо вгору. Тому 5 фт = 2 м, 20 фт = 6 м, 25 фт = 8 м.</p>')
      + sec('Про дані', '<p class="mut" style="margin:0">This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.<br><br>Дані взято з проєкту 5e-bits/5e-database і змінено: додано українські назви, мітки й метри, виправлено частину зон і шкоди. Неофіційний застосунок.</p>');
  }
};
const NAV = [['spells', 'Спели', 'M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14'], ['chars', 'Персонажі', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7'], ['folders', 'Папки', 'M3 6h6l2 3h10v11H3z'], ['more', 'Ще', 'M4 7h16M4 12h16M4 17h16']];
const PARENT = { filter: 'spells', spell: 'spells', edit: 'spells', char: 'chars', charedit: 'chars', pick: 'chars', folder: 'folders' };

/* ---------- Маршрути ---------- */
const scrolls = {}, KEEP = ['spells', 'chars', 'char', 'pick', 'folder', 'folders'];
let cur = location.hash, depth = 0;
const parts = () => { try { return location.hash.replace(/^#\//, '').split('/').map(decodeURIComponent); } catch (e) { return ['spells']; } };
function render(keep) {
  const p = parts(), v = Object.hasOwn(V, p[0]) ? p[0] : 'spells', y = scrollY;
  const tab = p[0] === 'filter' && p[1] && p[1] !== 'main' || p[0] === 'spell' && p[2] ? 'chars' : PARENT[v] || v;
  document.documentElement.classList.toggle('dark', db.dark);
  $('#nav').innerHTML = NAV.map(([k, t, d]) => `<a href="#/${k}" class="${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</a>`).join('');
  V[v](...p.slice(1));
  scrollTo(0, keep ? y : KEEP.includes(v) && scrolls[location.hash] || 0);
}
addEventListener('scroll', () => { if (cur === location.hash) scrolls[cur] = scrollY; }, { passive: true });
addEventListener('hashchange', () => { depth++; tagEdit = false; if (!['charedit', 'edit'].includes(parts()[0])) draft = null; cur = location.hash; render(); });
function back() { if (depth > 0) { depth -= 2; history.back(); } else go('#/' + (PARENT[parts()[0]] || 'spells')); }
function replace(h) { depth--; location.replace(h); }

/* ---------- Дії ---------- */
const tog = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
const togS = (s, v) => s.includes(v) ? s.replace(v, '') : s + v;
const curC = () => getC(parts()[1]), curF = () => db.folders.find(x => x.id === parts()[1]);
const done = () => { save(); render(1); };
function setTag(k, v) { const s = getS(parts()[1]), o = { tags: tagsOf(s), sit: sitOf(s) }; o[k] = togS(o[k], v); db.ov[s.id] = o; done(); }
function togSpell(c, id) { if (c.spells[id]) delete c.spells[id]; else c.spells[id] = { prep: false, free: false }; }
const ACT = {
  back, go,
  theme() { db.dark = !db.dark; done(); },
  dir(c) { ctxF(c).desc = !ctxF(c).desc; done(); },
  reset(c) { const f = ctxF(c); Object.assign(f, blankF(), { sort: f.sort, desc: f.desc }); done(); },
  tagedit() { tagEdit = !tagEdit; render(1); },
  tag: v => setTag('tags', v),
  sit: v => setTag('sit', v),
  toChar(v) { const c = getC(v), id = parts()[1]; togSpell(c, id); toast((c.spells[id] ? 'Додано: ' : 'Прибрано: ') + c.name); done(); },
  toFolder(v) { const f = db.folders.find(x => x.id === v); f.ids = tog(f.ids, parts()[1]); done(); },
  pick(v) {
    const c = curC(); togSpell(c, v);
    const over = c.spells[v] && limits(c).find(l => l.have > l.max && !l.soft);
    if (over) toast(`Понад ліміт! ${over.t}: ${over.have} з ${over.max}`);
    done();
  },
  prep(v) { const s = curC().spells[v]; s.prep = !s.prep; done(); },
  skill(v) { const c = curC(); c.skills = tog(c.skills, v); done(); },
  slot(v) { const c = curC(), [l, d] = v.split(':').map(Number); c.used[l] = int(c.used[l] + d, 0, slots(c)[l - 1], 0); done(); },
  rest(v) { const c = curC(); c.used = c.used.map((n, i) => v === 'l' || i <= 5 ? 0 : n); toast('Слоти відновлено'); done(); },
  saveChar() {
    const { for: w, ...c } = draft; c.name = c.name.trim();
    if (!c.name) return toast("Впиши ім'я персонажа");
    if (c.level < (SUBLVL[c.cls] || 3)) c.sub = '';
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
  if (d.i === 'note') { curC().note = t.value; save(); }
  if (d.d && t.tagName !== 'SELECT') { if (d.d.startsWith('ab.')) draft.ab[d.d.slice(3)] = int(t.value, 1, 30, 10); else draft[d.d] = t.value; }
  if (d.x === 'rn') draft.range = int(t.value, 1, 99999, 5) + ' feet';
  if (d.x === 'an') draft.area[1] = int(t.value, 1, 99999, 5);
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'imp') return importFile(t);
  if (d.i === 'free') { getC(parts()[2]).spells[parts()[1]].free = t.checked; save(); }
  if (['sort', 'slot', 'cls', 'sub', 'all'].includes(d.i)) {
    const f = ctxF(d.c);
    f[d.i] = d.i === 'slot' ? +t.value : d.i === 'all' ? t.checked : t.value;
    if (d.i === 'cls') f.sub = '';
    if (d.i === 'sort') { f.desc = ['dmg', 'heal', 'area', 'range'].includes(t.value); if (!['dmg', 'heal'].includes(t.value)) f.slot = 0; }
    done();
  }
  if (d.d && t.tagName === 'SELECT') { draft[d.d] = ['level', 'lvl'].includes(d.d) ? +t.value : t.value; if (d.d === 'cls') draft.sub = ''; render(1); }
  if (d.x === 'rk') { draft.range = t.value === 'feet' ? '60 feet' : t.value; render(1); }
  if (d.x === 'ak') { draft.area = t.value ? [t.value, draft.area?.[1] || 20] : undefined; render(1); }
});

render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
