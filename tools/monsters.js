/* Збирає монстрів: SRD (механіка) + українські назви й короткі перекази. Викликає build.js. */
const fs = require('fs'), path = require('path');
const { SPEC, BREATH, BRX, ATK, MULTI, RIDER, DRAGON, AGE, DM, DN, COND, LANG } = require('./mon_terms');
const lines = f => fs.readFileSync(path.join(__dirname, f), 'utf8').trim().split(/\r?\n/).filter(l => l && l[0] !== '#');
const SZ = { Tiny: 'T', Small: 'S', Medium: 'M', Large: 'L', Huge: 'H', Gargantuan: 'G' };
const ABU = { str: 'Сили', dex: 'Спритності', con: 'Статури', int: 'Інтелекту', wis: 'Мудрості', cha: 'Харизми' };
const ABE = { strength: 'str', dexterity: 'dex', constitution: 'con', intelligence: 'int', wisdom: 'wis', charisma: 'cha' };
const DT = 'acid|cold|fire|force|lightning|necrotic|poison|psychic|radiant|thunder|bludgeoning|piercing|slashing';
const dice = s => s.replace(/\s+/g, '').replace('−', '-');
const avg = d => { const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(d); return m ? Math.floor(m[1] * (+m[2] + 1) / 2 + +(m[3] || 0)) : +d || 0; };
const warn = [];

function fill(t, desc, m) {
  const dc = /DC (\d+)/.exec(desc), D = [...desc.matchAll(/(\d+d\d+(?:\s*[+−-]\s*\d+)?)/g)].map(x => dice(x[1])), F = [...desc.matchAll(/(\d+)[- ]?(?:ft|feet|foot)/g)].map(x => x[1]);
  const T = { dc: dc && dc[1], d: D[0], d2: D[1], ft: F[0], ft2: F[1], ft3: F[2],
    prone: /prone/.test(desc) && dc ? `, рятунок Сили Сл ${dc[1]}, або ціль падає` : '',
    time: (/(\d+) (minute|hour)/.exec(desc) || []).slice(1).join(' ').replace(/(\d+) minute/, 'Не дихає до $1 хвилин.').replace(/(\d+) hour/, 'Не дихає до $1 годин.') || 'Поза водою може затримати подих.',
    heal: (/regains (\d+)/.exec(desc) || [])[1], n: (/takes (\d+) damage/.exec(desc) || [])[1],
    acid: D[0] && `${D[0]} кислотою`, ac: (/adds (\d+) to its AC/.exec(desc) || [])[1],
    burst: D[0] ? `, ${D[0]} ${DM[(new RegExp(`(${DT}) damage`).exec(desc) || [])[1]] || ''}, половина при успіху` : /blind/.test(desc) ? ', або сліпий хвилину' : /heavily/.test(desc) ? '' : '' };
  return t.replace(/\{(\w+)\}/g, (x, k) => { if (T[k] === undefined || T[k] === null) { warn.push(`${m}: {${k}} у «${t.slice(0, 40)}»`); return '?'; } return T[k]; });
}
/* Просте правило для наслідків влучання */
function rider(key, name, rest) {
  const r = RIDER[key + '/' + name] || RIDER[key + '/' + name.replace(/ \(.*/, '')]; if (r) return r[0];
  if (!rest || rest.length < 5) return '';
  const o = [], esc = /escape DC (\d+)/.exec(rest), sv = /DC (\d+) (\w+) saving throw/.exec(rest), lyc = /lycanthropy/.test(rest);
  if (esc) o.push(`Хапає (вирватися Сл ${esc[1]})${/restrained/.test(rest) ? ' і знерухомлює' : ''}.`);
  if (sv && ABE[sv[2].toLowerCase()]) {
    const d = /(\d+d\d+(?:\s*[+-]\s*\d+)?)/.exec(rest), ty = new RegExp(`(${DT}) damage`).exec(rest), half = /half as much/.test(rest);
    const eff = lyc ? 'або прокляття лікантропії' : /prone/.test(rest) ? (/pushed up to (\d+)/.test(rest) ? `або відлітаєш на ${/pushed up to (\d+)/.exec(rest)[1]} футів і падаєш` : 'або падаєш') : half && d && ty ? `ще ${dice(d[1])} ${DM[ty[1]]}, половина при успіху` : /paralyzed/.test(rest) ? 'або паралізований хвилину' : /poisoned for (\d+) (minute|hour)/.test(rest) ? `або отруєний ${/hour/.test(rest) ? 'годину' : 'хвилину'}` : d && ty ? `або ще ${dice(d[1])} ${DM[ty[1]]}` : '';
    if (eff) o.push(`${lyc ? 'Людина: р' : 'Р'}ятунок ${ABU[ABE[sv[2].toLowerCase()]]} Сл ${sv[1]}${half || /^ще/.test(eff) ? ': ' : ', '}${eff}.`);
    else warn.push(key + '/' + name + ': ' + rest.slice(0, 120));
  }
  return o.join(' ');
}
function attack(key, a) {
  const t = a.desc.replace(/\s+/g, ' '), hit = t.replace(/^.*?Hit:\s*/, ''), b = /([+-]\d+) to hit/.exec(t);
  const re = /reach (\d+)/.exec(t), ra = /range (\d+(?:\/\d+)?)/.exec(t), m = [];
  const cut = hit.search(/saving throw|must (make|succeed)|grappled|\. /), H = cut > 0 ? hit.slice(0, cut) : hit, first = H.split(/,? or (?=\d)/);
  const dm = s => [...s.matchAll(new RegExp(`(\\d+)(?: \\(([^)]+)\\))? (?:(?:${DT})(?:,? (?:or )?(?:${DT}))* )?(${DT}) damage`, 'g'))].map(x => [x[2] ? dice(x[2]) : x[1], x[3]]);
  const D = dm(first[0]), plus = first.slice(1).join(' ').match(/plus .*/), P = plus && !/plus/.test(first[0]) ? dm(plus[0].replace('plus ', '')) : [], D2 = /two hands/.test(first[1] || '') ? dm(first[1].split('plus')[0]) : [];
  const all = [...D, ...P], rest = hit.replace(/^[^.]*?damage(?:,? (?:plus|or) [^.]*?damage)*/, '');
  return { n: ATK[a.name.replace(/ \(.*/, '')] || (warn.push('атака ' + a.name), a.name), b: b ? +b[1] : 0, r: [re && `${re[1]} фт`, ra && `${ra[1]} фт`].filter(Boolean).join(' або '), d: all.map(([x, y]) => `${x} ${DM[y]}`).join(' + ') + (D2[0] ? `, двома руками ${D2[0][0]}` : ''), v: all.reduce((s, x) => s + avg(x[0]), 0), x: rider(key, a.name, rest) || undefined };
}
const usage = a => { const u = a.usage, n = /Costs (\d)/.exec(a.name); if (n) return ` (${n[1]} дії)`; if (!u) { const r = /Recharge (\d)(?:-(\d))?/.exec(a.name), d = /(\d)\/Day/i.exec(a.name); return r ? ` (перезарядка ${r[1]}${r[2] ? '–6' : ''})` : /Recharges? after/.test(a.name) ? ' (раз на відпочинок)' : d ? ` (${d[1]}/день)` : ''; } return u.type === 'per day' ? ` (${u.times}/день)` : u.type === 'recharge on roll' ? ` (перезарядка ${u.min_value < 6 ? u.min_value + '–6' : '6'})` : u.type === 'recharge after rest' ? ' (раз на відпочинок)' : ''; };
const damList = L => [...new Set(L.flatMap(x => /nonmagical/.test(x) ? ['звичайна зброя' + (/silvered/.test(x) ? ' (крім срібла)' : /adamantine/.test(x) ? ' (крім адамантину)' : '')] : /good creatures/.test(x) ? ['магічний колючий удар від доброго героя'] : /from spells/.test(x) ? ['шкода від спелів'] : [DN[x] || (warn.push('шкода ' + x), x)]))].join(', ');
function lang(s) {
  if (!s) return '';
  const o = [], tp = /telepathy (\d+)/.exec(s), nospeak = /(can't|doesn't) speak/.test(s) && /understands/.test(s);
  for (const [k, v] of Object.entries(LANG).sort((a, b) => b[0].length - a[0].length)) if (new RegExp(`\\b${k}\\b`, 'i').test(s)) { if (!(k === 'Common' && /Undercommon/.test(s) && !/Common,|, Common|^Common/.test(s))) o.push(v); s = s.replace(k, ''); }
  const any = /any (one|two|four|six)|up to five/.exec(s); if (any) o.push({ one: 'будь-яка мова', two: 'дві будь-які мови', four: 'чотири мови', six: 'шість мов' }[any[1]] || 'ще до п\'яти мов');
  if (/^all/.test(s)) o.push('усі мови'); if (/creator/.test(s)) o.push('мова творця'); if (/in life|knew/.test(s)) o.push('мови з минулого життя'); if (/any language but/.test(s)) o.push('накази будь-якою мовою');
  return (nospeak ? 'лише розуміє: ' : '') + o.join(', ') + (tp ? `${o.length ? '; ' : ''}телепатія ${tp[1]} фт` : '');
}
function spells(a, SP) {
  const s = a.spellcasting; if (!s) return null; const G = {};
  for (const x of s.spells) { const id = x.url.split('/').pop(); if (!SP.has(id)) { warn.push('спел ' + id); continue; } const k = s.slots ? (x.level ? `${x.level} круг (${s.slots[x.level] || 0})` : 'замовляння') : x.usage ? (x.usage.type === 'at will' ? 'без обмежень' : `${x.usage.times}/день`) : 'без обмежень'; (G[k] ||= []).push(id); }
  return { l: s.level || 0, a: s.ability.index, dc: s.dc || 0, b: s.modifier || (/([+]\d+) to hit/.exec(a.desc) || [])[1] * 1 || 0, g: Object.entries(G) };
}
const ALI = [['lawful good', 'законно-добрий'], ['neutral good', 'нейтрально-добрий'], ['chaotic good', 'хаотично-добрий'], ['lawful neutral', 'законно-нейтральний'], ['chaotic neutral', 'хаотично-нейтральний'], ['lawful evil', 'законно-злий'], ['neutral evil', 'нейтрально-злий'], ['chaotic evil', 'хаотично-злий'], ['unaligned', 'без світогляду'], ['neutral', 'нейтральний']];

const XP = { 0: 10, .125: 25, .25: 50, .5: 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000, 22: 41000, 23: 50000, 24: 62000, 30: 155000 };
/* Вміння з текстових файлів: T риса, A дія, R реакція, L легендарна, M мультиатака, X наслідок, C чари, + атака */
function extra(o, txt, SP, at) {
  const L = { T: 'tr', A: 'ax', R: 'rx', L: 'lg' };
  for (const x of (txt || '').split('¦').filter(Boolean)) {
    if (x[0] === '+') { const [n, b, r, d] = x.slice(1).split(';'); o.at.push({ n, b: +b, r, d: d.split(' + ').map(q => { const [a, t] = q.split(' '); if (!DM[t]) throw Error(o.id + ': ' + x); return `${a} ${DM[t]}`; }).join(' + '), v: d.split(' + ').reduce((s, q) => s + avg(q.split(' ')[0]), 0) }); continue; }
    const k = x[0], t = x.slice(2).trim(); if (x[1] !== '.') throw Error(o.id + ': ' + x);
    if (k === 'M') o.mu = t;
    else if (k === 'X') { const i = t.indexOf('='), n = t.slice(0, i), a = (at || o.at).find(a => a.ru === n || a.n === n) || (at ? 0 : (o.late ||= []).push([n, t.slice(i + 1)])); if (at && !a) throw Error(o.id + ': нема атаки ' + n); if (a && a.n) a.x = t.slice(i + 1); }
    else if (k === 'C') { const [a, dc, b, ...g] = t.split(';'); o.cast = [{ l: 0, a, dc: +dc, b: +b, g: g.map(q => { const i = q.lastIndexOf(':'), ids = q.slice(i + 1).split(' '); ids.forEach(s => { if (!SP.has(s)) throw Error(o.id + ': спел ' + s); }); return [q.slice(0, i), ids]; }) }]; }
    else { const m = /^(.+?[.!?»])(?!\s*\()\s+(.*)$/s.exec(t); if (!m) throw Error(o.id + ': ' + x); (o[L[k]] ||= []).push([m[1].replace(/\.$/, ''), m[2]]); }
  }
  for (const [n, s] of o.late || []) { const a = o.at.find(a => a.n === n); if (!a) throw Error(o.id + ': нема атаки ' + n); a.x = s; } delete o.late;
}
const RU = Object.fromEntries('Коготь:Пазур;Метательное копьё:Метальний спис;Разлагающее касание:Гнилий дотик;Жвалы:Жвала;Сжимание:Стискання;Укус:Укус;Размашистый удар:Удар;Кулак:Кулак;Молот:Молот;Трезубец:Тризуб;Безоружный удар:Удар без зброї;Серебряный двуручный меч:Срібний дворучний меч;Двуручный меч:Дворучний меч;Глефа:Глефа;Длинный лук:Довгий лук;Скимитар:Скімітар;Щупальца:Щупальця;Клюв:Дзьоб;Касание:Дотик;Хвост:Хвіст;Копыто:Копито;Бодание:Роги;Когти:Пазурі;Хоботок:Хоботок;Вилы:Вила;Игла на хвосте:Голка з хвоста;Копьё:Спис;Короткий меч:Короткий меч;Короткий лук:Короткий лук;Кинжал:Кинджал;Брошенный камень:Кинутий камінь;Крюк:Гак;Сеть:Сітка;Скипетр:Скіпетр;Клешнепосох:Клешнепосох;Моргенштерн:Моргенштерн;Кулаки:Кулаки;Рука:Рука;Боевой топор:Бойова сокира;Секира:Велика сокира;Падение:Падіння;Длинный меч:Довгий меч;Извлечение мозга:Виймання мозку;Посох:Посох;Гитка:Ґітка;Чаткча:Чаткча;Щупальце:Щупальце;Усики:Вусики;Палица:Палиця;Удар щитом:Удар щитом;Камень:Камінь;Плеть:Батіг;Ручной арбалет:Ручний арбалет;Иглы:Голки'.split(';').map(x => x.split(':')));

module.exports = function (SPELLIDS) {
  const M = require('./srd/Monsters.json'), UK = {}; for (const l of lines('monsters_uk.txt')) { const [id, uk, env, d] = l.split('|'); UK[id] = { uk, env, d }; }
  const multi = {}; let mi = 0; // порядок перших появ опису мультиатаки
  for (const m of M) for (const a of m.actions || []) if (a.name === 'Multiattack') { const k = a.desc.replace(/^The .{3,40}? (makes|can|uses|attacks)/, '$1').replace(/^the .*? makes/, 'makes'); if (!(k in multi)) multi[k] = MULTI[mi++]; a.k = k; }
  if (mi !== MULTI.length) throw Error(`мультиатак ${mi}, перекладів ${MULTI.length}`);
  const out = [];
  for (const m of M) {
    const dr = /^(?:(adult|ancient|young)-)?(black|blue|brass|bronze|copper|gold|green|red|silver|white)-dragon(-wyrmling)?$/.exec(m.index);
    let U = UK[m.index];
    if (dr) { const [, age, c, w] = dr, [n, env, d] = DRAGON[c], A = AGE[w ? 'wyrmling' : age]; U = { uk: `${n} ${w ? 'дракончик' : 'дракон'}${w ? '' : ', ' + A[1]}`, env: env + 'r', d }; }
    if (!U) continue;
    const key = m.index, o = { id: key.replace('vampire-vampire', 'vampire').replace('-hybrid', ''), uk: U.uk, en: m.name.replace(/, (Vampire|Hybrid)( Form)?$/, ''), sz: SZ[m.size], ty: m.type.startsWith('swarm') ? 'swarm' : m.type, al: /\(50%\)/.test(m.alignment) ? 'добрий або злий' : /^any/.test(m.alignment) ? 'будь-який' + (/evil/.test(m.alignment) ? ' злий' : /non-good/.test(m.alignment) ? ', крім доброго' : /non-lawful/.test(m.alignment) ? ', крім законного' : /chaotic/.test(m.alignment) ? ' хаотичний' : '') : (ALI.find(x => x[0] === m.alignment) || ['', ''])[1],
      ac: m.armor_class[0].value, hp: m.hit_points, hd: m.hit_points_roll, sp: Object.entries(m.speed).filter(([k]) => k !== 'hover').map(([k, v]) => [k, parseInt(v)]), hov: m.speed.hover ? 1 : undefined,
      st: ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].map(k => m[k]), cr: m.challenge_rating, xp: m.xp, env: U.env, d: U.d };
    const sv = {}, sk = {}; for (const p of m.proficiencies) { const i = p.proficiency.index; if (i.startsWith('saving-throw-')) sv[i.slice(13)] = p.value; else if (i.startsWith('skill-')) sk[i.slice(6)] = p.value; }
    if (Object.keys(sv).length) o.sv = sv; if (Object.keys(sk).length) o.sk = sk;
    for (const [k, f] of [['vu', 'damage_vulnerabilities'], ['re', 'damage_resistances'], ['im', 'damage_immunities']]) if (m[f].length) o[k] = damList(m[f]);
    if (m.condition_immunities.length) o.ci = m.condition_immunities.map(c => COND[c.index] || c.index).join(', ');
    const se = m.senses; o.se = [se.darkvision && `темнозір ${parseInt(se.darkvision)} фт`, se.blindsight && `сліпий зір ${parseInt(se.blindsight)} фт`, se.tremorsense && `чує землю ${parseInt(se.tremorsense)} фт`, se.truesight && `істинний зір ${parseInt(se.truesight)} фт`].filter(Boolean).join(', ') || undefined; o.pp = se.passive_perception;
    o.la = lang(m.languages) || undefined;
    const spec = a => {
      const nm = a.name.replace(/ \(.*/, ''), S = SPEC[key + '/' + nm] || SPEC[nm], d = a.desc || '';
      if (BREATH[nm] && !S) return [breath(nm, a)];
      if (nm === 'Breath Weapons') return d.split(/(?=(?:Fire|Lightning|Acid|Cold|Sleep|Repulsion|Slowing|Weakening|Poison|Paralyzing) Breath\.)/).slice(1).map(x => breath(x.match(/^\w+ Breath/)[0], { ...a, desc: x }));
      if (S && /^The \w+ uses (Light|its)/.test(d) && /\{/.test(S[1])) return [[S[0] + usage(a), 'Те саме, що в діях.']];
      if (!S) { warn.push(`немає «${a.name}» (${key})`); return []; }
      return [[S[0] + usage(a), fill(S[1], d, key + '/' + nm)]];
    };
    const breath = (nm, a) => { const d = a.desc, f = /(\d+)[- ](?:foot|ft\.?|feet)[- ](cone|line)/.exec(d) || /(line|cone)\D*(\d+)/.exec(d).slice(0).reduce((r, x, i) => i ? [...r, x] : [x], []), n = /\d/.test(f[1]) ? f[1] : f[2], sh = /cone/.test(f[0]) ? 'Конус' : 'Лінія', dc = /DC (\d+) (\w+)/.exec(d), D = /(\d+d\d+)/.exec(d); return [BREATH[nm][0] + usage(a), `${sh} ${n} фт: рятунок ${ABU[ABE[dc[2].toLowerCase()]]} Сл ${dc[1]}, ` + (BRX[nm] ? BRX[nm].replace('{far}', (/pushed (\d+)/.exec(d) || [])[1]) : `${D[1]} ${DM[BREATH[nm][1]]}, половина при успіху`) + '.']; };
    o.tr = []; for (const a of m.special_abilities || []) { if (a.spellcasting) { o.cast = [...(o.cast || []), spells(a, SPELLIDS)]; continue; } if (/pellcasting/.test(a.name)) { warn.push('чари без списку ' + key); continue; } o.tr.push(...spec(a)); }
    o.at = []; o.ax = [];
    for (const a of m.actions || []) {
      if (a.name === 'Multiattack') { o.mu = multi[a.k]; continue; }
      if (/to hit/.test(a.desc)) { const t = attack(key, a); if (/Net|Web/.test(a.name)) t.d = t.d || ''; o.at.push(t); } else o.ax.push(...spec(a));
    }
    o.rx = (m.reactions || []).flatMap(spec); o.lg = (m.legendary_actions || []).flatMap(spec);
    for (const k of ['tr', 'at', 'ax', 'rx', 'lg']) if (!o[k].length) delete o[k];
    out.push(o);
  }
  const F = Object.fromEntries(require('./mm_facts.json').map(x => [x.ru, x]));
  for (const l of lines('monsters_mm.txt')) {
    const [ru, id, uk, en, env, d, sp] = l.split('|'), f = F[ru]; if (!f) throw Error('mm: нема чисел для ' + ru); delete F[ru];
    const { ru: _, at, ...q } = f, o = { id, uk, en, src: 'MM', ...q, xp: XP[f.cr], env, d };
    o.at = at.filter(a => a.d.length || a.n === 'Сеть').map(a => ({ ru: a.n, n: RU[a.n] || (warn.push('mm атака ' + a.n), a.n), b: a.b, r: a.r, d: a.d.map(([x, y]) => `${x} ${DM[y]}`).join(' + ') + (a.two ? `, двома руками ${a.two}` : ''), v: a.d.reduce((s, x) => s + avg(x[0]), 0) }));
    extra(o, sp, SPELLIDS, o.at); o.sz = { 4: 'T', 6: 'S', 8: 'M', 10: 'L', 12: 'H', 20: 'G' }[/d(\d+)/.exec(o.hd)[1]]; o.at.forEach(a => delete a.ru); { const seen = new Set(), bare = new Set(o.at.filter(a => a.d.includes(' + ')).map(a => a.n + a.r)); o.at = o.at.filter(a => { const k = a.n + a.r; if (seen.has(k + a.d) || !a.d.includes(' + ') && bare.has(k)) return 0; seen.add(k + a.d); return 1; }); } if (!o.at.length) delete o.at; if (!o.xp) warn.push('xp ' + id);
    out.push(o);
  }
  if (Object.keys(F).length) throw Error('mm: без тексту ' + Object.keys(F).join());
  for (const l of lines('monsters_own.txt')) {
    const [id, uk, env, d, cr, ac, hp, hd, sp, st, sk, x] = l.split('|'), o = { id, uk, en: '', src: 'OWN', sz: 'M', ty: 'humanoid', ac: +ac, hp: hp === '-' ? Math.floor(avg(hd)) : +hp, hd, sp: [['walk', +sp]], st: st.split(' ').map(Number), cr: cr.includes('/') ? 1 / cr.split('/')[1] : +cr, env, d };
    if (sk !== '-') o.sk = Object.fromEntries(sk.split(', ').map(s => { const i = s.lastIndexOf(' '); return [s.slice(0, i), +s.slice(i + 1)]; }));
    o.xp = XP[o.cr]; o.pp = o.sk && o.sk.perception ? 10 + o.sk.perception : 10 + Math.floor((o.st[4] - 10) / 2); if (id === 'clockwork-thug') { o.ty = 'construct'; o.im = 'отрута'; } if (id === 'ghost-pirate') { o.ty = 'undead'; o.re = 'вогонь'; }
    if (/goblin|halfling|urchin|gnome|astronomer|god-child/.test(id)) o.sz = 'S'; if (o.st.length !== 6 || avg(hd) !== o.hp && Math.abs(avg(hd) - o.hp) > 1) warn.push(`${id}: ${hd} = ${avg(hd)}, а не ${hp}`);
    o.at = []; extra(o, x, SPELLIDS); out.push(o);
  }
  // «Люди та інші народи» окремо від орків, гоблінів і подібних
  const PEOPLE = new Set('acolyte archmage assassin bandit bandit-captain berserker commoner cult-fanatic cultist druid gladiator guard knight mage noble priest scout spy thug tribal-warrior veteran half-red-dragon-veteran drow deep-gnome-svirfneblin duergar drow-priestess drow-mage drow-elite githzerai-zerth githzerai-monk githyanki-knight githyanki-warrior'.split(' '));
  for (const o of out) if (o.ty === 'humanoid' && (PEOPLE.has(o.id) || o.src === 'OWN' && !/^goblin/.test(o.id))) o.pl = 1;
  for (const o of out) if (o.src === 'OWN' && o.cr >= 9) o.solo = 1;
  const ids = new Set(); for (const o of out) { if (ids.has(o.id)) throw Error('двічі ' + o.id); ids.add(o.id); }
  out.warn = [...new Set(warn)];
  return out;
};
