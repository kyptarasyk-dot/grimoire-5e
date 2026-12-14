'use strict';
/* Розділ Майстра: монстри. Дані: mon_data.js */

const MTY = { people: 'Люди, ельфи, гноми', humanoid: 'Орки, гобліни та інші', aberration: 'Аберація', beast: 'Звір', celestial: 'Небожитель', construct: 'Конструкт', dragon: 'Дракон', elemental: 'Елементаль', fey: 'Фея', fiend: 'Нечисть', giant: 'Велетень', monstrosity: 'Чудовисько', ooze: 'Слиз', plant: 'Рослина', undead: 'Нежить', swarm: 'Рій' };
const MSZ = { T: 'Крихітний', S: 'Малий', M: 'Середній', L: 'Великий', H: 'Величезний', G: 'Гігантський' };
const MENV = { c: 'Місто', p: 'Поля й дороги', f: 'Ліс', m: 'Гори', s: 'Болото', w: 'Вода й берег', d: 'Пустеля', a: 'Холодні краї', u: 'Підземелля', r: 'Руїни й гробниці', x: 'Інші світи' };
const MDG = { 0: ['Дрібнота', 0, .25], 1: ['Слабкі', .5, 1], 2: ['Середні', 2, 4], 3: ['Сильні', 5, 8], 4: ['Дуже сильні', 9, 13], 5: ['Легендарні', 14, 30] };
const MSRC = { SRD: 'Базові правила', MM: 'Бестіарій', OWN: 'Наші власні' };
const MSORT = { name: 'За назвою', cr: 'Спершу слабші', crd: 'Спершу сильніші', hp: 'За хітами' };
const MOVE = { walk: 'пішки', fly: 'летить', swim: 'пливе', climb: 'лазить', burrow: 'риє' };
const MONS = Object.fromEntries(MON.map(m => [m.id, m]));
const mty = m => m.pl ? 'people' : m.ty;
const crT = c => ({ .125: '1/8', .25: '1/4', .5: '1/2' })[c] || String(c);
const msrc = m => m.src || 'SRD';
const mbk = m => m.src === 'OWN' ? ' <span class="bk own" title="Вигадано для Гримуара">Наше</span>' : bk(m.src);
/* Екранує текст і дописує метри до футів та кілометри до миль */
const mft = t => E(t).replace(/(\d+)\/(\d+) фт/g, (m, a, b) => `${m} (${toM(+a)}/${toM(+b)} м)`)
  .replace(/(^|[^\d\/])(\d+) (фт|фут(?:ів|и|а)?)(?![а-яіїє]| \()/g, (m, p, n) => `${m} (${toM(+n)} м)`)
  .replace(/(^|[^\d\/])(\d+) (мил(?:ю|я|і|ь)|миль)(?![а-яіїє]| \()/g, (m, p, n) => `${m} (${Math.ceil(n * 1.6)} км)`);

let mf = { q: '', dg: [], ty: [], env: [], sz: [], src: [], sort: 'name' };
const monCard = m => `<div class="card"><a href="#/monster/${m.id}"><b>${E(m.uk)}</b>${mbk(m)}<br><small>${m.pl ? 'Людина чи інший народ' : m.ty === 'humanoid' ? 'Гуманоїд' : MTY[m.ty]} · ${MSZ[m.sz].toLowerCase()} · КБ ${m.ac} · ${m.hp} хітів</small><span class="gist">${E(m.d)}</span></a><div class="dm"><strong>${crT(m.cr)}</strong><small>небезпека</small></div></div>`;
const monFind = f => {
  const q = f.q.trim().toLowerCase();
  return MON.filter(m => (!q || (m.uk + ' ' + m.en).toLowerCase().includes(q)) && (!f.dg.length || f.dg.some(k => m.cr >= MDG[k][1] && m.cr <= MDG[k][2])) && (!f.ty.length || f.ty.includes(mty(m)))
    && (!f.env.length || f.env.some(e => m.env.includes(e))) && (!f.sz.length || f.sz.includes(m.sz)) && (!f.src.length || f.src.includes(msrc(m))))
    .sort((a, b) => (f.sort === 'cr' ? a.cr - b.cr : f.sort === 'crd' ? b.cr - a.cr : f.sort === 'hp' ? b.hp - a.hp : 0) || a.uk.localeCompare(b.uk, 'uk'));
};
function drawMon() {
  const L = monFind(mf);
  $('#ml').innerHTML = `<p class="mut">Знайдено: ${L.length}</p>` + (L.map(monCard).join('') || '<div class="empty">Нікого не знайдено.<br><button class="btn" data-a="mclr">Скинути фільтри</button></div>');
}
/* Список «назва: текст» */
const mrows = (t, L, k) => L && L.length ? `<h3 class="grp">${t}</h3>` + L.map(([n, d]) => `<div class="ab2 k-${k}"><div class="sum"><span><b>${mft(n)}</b><em>${mft(d)}</em></span></div></div>`).join('') : '';

const MASTERV = {
  master() {
    head('Майстру');
    const c = (h, t, d) => `<a class="pickrow hub" href="#/${h}"><b>${t}</b><small>${d}</small></a>`;
    $('#main').innerHTML = `<p>Усе, щоб провести гру: кого зустріли, що трапилось і що знайшли.</p>`
      + c('adv', 'Генератор пригод', `Готова пригода за хвилину: сюжет, сцени, загадки, бої під рівень і нагорода. ${Object.keys(PLOT).length} сюжетів, і щоразу складаються інакше.`)
      + c('monsters', 'Монстри й лиходії', `${MON.length} істот: від жаби до тараска. Є ${MON.filter(m => m.src === 'OWN').length} власних розбійників, піратів і шахраїв.`)
      + c('loot', 'Генератор луту', 'Що лежить у скрині, кишенях чи скарбниці.')
      + c('heroes', 'Готові герої', 'Видати новачку або ввести як знайомого персонажа.');
  },
  monsters() {
    head('Монстри', 1);
    const n = mf.dg.length + mf.ty.length + mf.env.length + mf.sz.length + mf.src.length;
    $('#main').innerHTML = `<input type="search" data-i="mq" value="${E(mf.q)}" placeholder="Назва монстра" aria-label="Пошук монстра"><div class="sel2"><label class="f">Хто<select data-i="mty1">${opts(MTY, mf.ty.length === 1 ? mf.ty[0] : '', mf.ty.length > 1 ? 'Кілька видів' : 'Усі')}</select></label><label class="f">Небезпека<select data-i="mdg1">${opts(Object.fromEntries(Object.entries(MDG).map(([k, d]) => [k, `${d[0]}, ${crT(d[1])}–${crT(d[2])}`])), mf.dg.length === 1 ? mf.dg[0] : '', mf.dg.length > 1 ? 'Кілька' : 'Будь-яка')}</select></label></div><details data-k="mf" ${openK === 'mf' ? 'open' : ''}><summary>Більше фільтрів${n ? ': ' + n : ''}</summary>`
      + `<h3>Небезпека</h3>${chips(Object.fromEntries(Object.entries(MDG).map(([k, d]) => [k, `${d[0]}, ${crT(d[1])}–${crT(d[2])}`])), mf.dg, 'm:dg')}<h3>Хто це</h3>${chips(MTY, mf.ty, 'm:ty')}<h3>Де живе</h3>${chips(MENV, mf.env, 'm:env')}<h3>Розмір</h3>${chips(MSZ, mf.sz, 'm:sz')}<h3>Звідки</h3>${chips(MSRC, mf.src, 'm:src')}`
      + `${n ? '<button class="btn w" data-a="mclr">Скинути фільтри</button>' : ''}</details><label class="srt" style="margin:8px 0"><span>Порядок</span><select data-i="msort">${opts(MSORT, mf.sort)}</select></label><div id="ml"></div>`;
    drawMon();
  },
  monster(id) {
    const m = MONS[id]; if (!m) return replace('#/monsters');
    head(m.uk, 1);
    const row = (t, v) => v ? `<dt>${t}</dt><dd>${mft(v)}</dd>` : '', lv = Math.max(1, Math.round(m.cr));
    const list = (o, N) => Object.entries(o || {}).map(([k, v]) => `${N[k] ? Array.isArray(N[k]) ? N[k][0] : N[k] : k} ${sg(v)}`).join(', ');
    const dng = m.cr > 20 ? 'Проти такого й герої 20 рівня ризикують життям.' : m.cr < 1 ? 'Один такий майже не страшний. Цікавіше, коли їх кілька.' : `Один такий дасть помірний бій чотирьом героям ${lv} рівня.`;
    $('#main').innerHTML = `<section><p class="mut" style="margin:0 0 6px">${m.en ? E(m.en) : ''}${mbk(m)}${m.src === 'MM' ? ' ' + BOOK.MM : ''}<br>${m.ty === 'humanoid' ? 'Гуманоїд' : MTY[m.ty]}, ${MSZ[m.sz].toLowerCase()} розмір${m.al ? ', ' + E(m.al) : ''}</p><p style="margin:0">${E(m.d)}</p></section>`
      + `<section><div class="stat"><div>Клас броні<b>${m.ac}</b>&nbsp;</div><div>Хіти<b>${m.hp}</b>${E(m.hd)}</div><div>Небезпека<b>${crT(m.cr)}</b>${uaN(m.xp)} досвіду</div></div><p class="mut" style="margin:8px 0 0">${dng}</p></section>`
      + `<section><div class="stat">${ABS.map((a, i) => `<div>${AB[a]}<b>${sg(amod(m.st[i]))}</b>${m.st[i]}</div>`).join('')}</div><dl style="margin-top:12px"><dt>Рух</dt><dd>${m.sp.filter(s => s[1] || m.sp.length < 2).map(([k, n]) => `${MOVE[k] || k} ${ft(n)}`).join(', ')}${m.hov ? ' (ширяє)' : ''}</dd>`
      + row('Рятунки', list(m.sv, AB)) + row('Навички', list(m.sk, SKILL)) + row('Вразливий', m.vu) + row('Опір', m.re) + row('Не шкодить', m.im) + row('Не діють стани', m.ci) + row('Чуття', m.se) + row('Пас. уважність', m.pp ? String(m.pp) : '') + row('Мови', m.la) + row('Живе', [...m.env].map(e => MENV[e].toLowerCase()).join(', ')) + '</dl></section>'
      + mrows('Особливості', m.tr, 's')
      + (m.cast || []).map(c => `<h3 class="grp">Спели</h3><section><p>${AB[c.a]}${c.l ? `, чаклує як ${c.l} рівень` : ''}. Складність рятунку ${c.dc}${c.b ? `, атака спелом ${sg(c.b)}` : ''}.</p>${c.g.map(([t, L]) => `<h3>${t[0].toUpperCase() + E(t.slice(1))}</h3><div class="chips">${L.map(s => { const x = getS(s); return x ? `<a class="btn" href="#/spell/${x.id}">${E(x.uk)}</a>` : ''; }).join('')}</div>`).join('')}</section>`).join('')
      + `<h3 class="grp">Дії</h3>` + (m.mu ? `<section class="mu"><b>Кілька атак за хід.</b> ${mft(m.mu)}</section>` : '')
      + (m.at || []).map(a => `<div class="ab2 k-a"><div class="sum"><span><b>${E(a.n)}</b><strong>${sg(a.b)}${a.d ? ' · ' + E(a.d) : ''}</strong><em>${a.x ? mft(a.x) : ''}</em><small>${mft(a.r)}${a.v > 1 ? ` · у середньому ${Math.floor(a.v)}` : ''}</small></span></div></div>`).join('')
      + (m.ax || []).map(([n, d]) => `<div class="ab2 k-a"><div class="sum"><span><b>${mft(n)}</b><em>${mft(d)}</em></span></div></div>`).join('')
      + (!m.at?.length && !m.ax?.length ? '<p class="mut">Нападати не вміє.</p>' : '')
      + mrows('Реакції', m.rx, 'r') + (m.lg && m.lg.length ? mrows('Легендарні дії', m.lg, 'h') + '<p class="mut">Три на раунд, по одній наприкінці чужих ходів.</p>' : '');
  }
};
const MASTERA = { mclr() { mf = { q: '', dg: [], ty: [], env: [], sz: [], src: [], sort: mf.sort }; render(1); } };
for (const k of ['dg', 'ty', 'env', 'sz', 'src']) MASTERA['m:' + k] = v => { mf[k] = tog(mf[k], v); render(1); };
document.addEventListener('input', e => { if (e.target.dataset.i === 'mq') { mf.q = e.target.value; drawMon(); } });
document.addEventListener('change', e => { const k = { mty1: 'ty', mdg1: 'dg' }[e.target.dataset.i]; if (k) { mf[k] = e.target.value ? [e.target.value] : []; render(1); } if (e.target.dataset.i === 'msort') { mf.sort = e.target.value; drawMon(); } });
