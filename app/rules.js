'use strict';
/* Словники, збереження даних, фільтри спелів і правила персонажа. Екрани — в ui.js */

/* ---------- Словники ---------- */
const CLS = { barbarian: 'Варвар', bard: 'Бард', cleric: 'Клірик', druid: 'Друїд', fighter: 'Воїн', monk: 'Монах', paladin: 'Паладин', ranger: 'Слідопит', rogue: 'Розбійник', sorcerer: 'Чародій', warlock: 'Чорнокнижник', wizard: 'Маг', artificer: 'Винахідник' };
const SUB = Object.fromEntries(Object.entries(SRD.sub).map(([k, v]) => [k, v.uk]));
const SUBLVL = { cleric: 1, sorcerer: 1, warlock: 1, druid: 2, wizard: 2 }; // решта обирає підклас на 3 рівні
const LAND = { arctic: 'Арктика', coast: 'Узбережжя', desert: 'Пустеля', forest: 'Ліс', grassland: 'Рівнина', mountain: 'Гори', swamp: 'Болото', underdark: "Підзем'я" };
const SCHOOL = { evocation: 'Втілення', illusion: 'Ілюзія', necromancy: 'Некромантія', abjuration: 'Огородження', enchantment: 'Очарування', transmutation: 'Перетворення', conjuration: 'Призов', divination: 'Віщування' };
const SRC = { PHB: 'PHB', DMG: 'DMG', TCE: 'TCE', XGTE: 'XGTE', TOEE: 'TOEE', SCAG: 'SCAG', SC: 'SC' };
const TAG = { d: 'Шкода', c: 'Контроль', b: 'Підсилення', p: 'Захист', h: 'Лікування', s: 'Призов', t: 'Спілкування', r: 'Розвідка', m: 'Пересування', u: 'Побут і творення' };
const SIT = { B: 'Бій', O: 'Поза боєм', S: 'Соціалка', H: 'Скритність' };
const DT = { acid: 'Кислота', bludgeoning: 'Дробильна', cold: 'Холод', fire: 'Вогонь', force: 'Силове поле', lightning: 'Блискавка', necrotic: 'Некротична', piercing: 'Колюча', poison: 'Отрута', psychic: 'Психічна', radiant: 'Променева', slashing: 'Рубляча', thunder: 'Грім', weapon: 'Як у зброї' };
const AB = { str: 'Сила', dex: 'Спритність', con: 'Статура', int: 'Інтелект', wis: 'Мудрість', cha: 'Харизма' };
const SKILL = { acrobatics: ['Акробатика', 'dex'], 'animal-handling': ['Поводження з тваринами', 'wis'], arcana: ['Магія', 'int'], athletics: ['Атлетика', 'str'], deception: ['Обман', 'cha'], history: ['Історія', 'int'], insight: ['Проникливість', 'wis'], intimidation: ['Залякування', 'cha'], investigation: ['Розслідування', 'int'], medicine: ['Медицина', 'wis'], nature: ['Природа', 'int'], perception: ['Уважність', 'wis'], performance: ['Виступ', 'cha'], persuasion: ['Переконання', 'cha'], religion: ['Релігія', 'int'], 'sleight-of-hand': ['Спритність рук', 'dex'], stealth: ['Скритність', 'dex'], survival: ['Виживання', 'wis'] };
const TIME = { a: 'Дія', b: 'Бонусна дія', r: 'Реакція', l: 'Довше' };
const AREA = { sphere: 'сфера, радіус', cube: 'куб', square: 'квадрат', cone: 'конус', line: 'лінія', cylinder: 'циліндр, радіус' };
const MISC = { conc: 'Концентрація', noconc: 'Без концентрації', rit: 'Ритуал', nomat: 'Без матеріалів', nov: 'Без голосу', aoe: 'По області', rep: 'Шкода щоходу', atk: 'Кидок атаки', mine: 'Мої спели' };
const SORT = { name: 'за назвою', dmg: 'найбільша шкода', heal: 'найбільше лікування', area: 'найбільша зона', range: 'найдальша дистанція' };

/* ---------- Сховище ---------- */
const KEY = 'grimoire5e.v1';
const int = (v, lo, hi, d) => { v = parseInt(v, 10); return isNaN(v) ? d : Math.min(hi, Math.max(lo, v)); };
const fixSit = s => [...new Set(s.replace(/[DWR]/g, 'O'))].filter(c => SIT[c]).join(''); // старі мітки «підземелля, подорож, привал»
const blankF = () => ({ q: '', cls: '', sub: '', lvl: [], src: [], school: [], tags: [], sit: [], dt: [], time: [], misc: [], save: [], sort: 'name', slot: 0, all: false, rec: 0 });
const blankDb = () => ({ chars: [], folders: [], custom: [], wcustom: [], ov: {}, loot: typeof fixLoot === 'function' ? fixLoot() : null, adv: typeof fixAdv === 'function' ? fixAdv() : null, sec: typeof fixSec === 'function' ? fixSec() : null, dark: matchMedia('(prefers-color-scheme:dark)').matches, xl: false, f: blankF() });

/* Приводить збережені чи імпортовані дані до правильної форми */
function clean(x) {
  const b = blankDb();
  if (!x || typeof x !== 'object') return b;
  const arr = v => Array.isArray(v) ? v : [], str = v => typeof v === 'string' ? v : '';
  const strs = v => arr(v).filter(i => typeof i === 'string');
  const pick = (v, d, def) => Object.hasOwn(d, v) ? v : def;
  const f = { ...b.f };
  if (x.f) for (const k in f) if (typeof x.f[k] === typeof f[k] && Array.isArray(x.f[k]) === Array.isArray(f[k])) f[k] = x.f[k];
  f.sort = pick(f.sort, SORT, 'name'); f.sit = [...fixSit(f.sit.join(''))];
  return {
    dark: typeof x.dark === 'boolean' ? x.dark : b.dark, xl: !!x.xl, f,
    loot: typeof fixLoot === 'function' ? fixLoot(x.loot) : x.loot, // loot.js вантажиться пізніше й перевірить сам
    adv: typeof fixAdv === 'function' ? fixAdv(x.adv) : x.adv, sec: typeof fixSec === 'function' ? fixSec(x.sec) : x.sec,
    chars: arr(x.chars).filter(c => c && c.id).map(c => ({
      id: str(c.id), name: str(c.name) || 'Без імені', cls: pick(c.cls, CLS, 'wizard'), sub: str(c.sub), subName: str(c.subName),
      land: pick(c.land, LAND, 'forest'), level: int(c.level, 1, 20, 1),
      ab: Object.fromEntries(Object.keys(AB).map(k => [k, int(c.ab?.[k], 1, 30, 10)])),
      method: ['std', 'buy', 'man'].includes(c.method) ? c.method : 'man', race: pick(c.race, SRD.races, ''), bg: pick(c.bg, SRD.bgs, ''),
      rch: strs(c.rch).filter(a => Object.hasOwn(AB, a)), up: Object.fromEntries(Object.keys(AB).map(k => [k, int(c.up?.[k], 0, 20, 0)])),
      weps: arr(c.weps).filter(w => w && typeof w.id === 'string').map(w => ({ id: w.id, b: int(w.b, 0, 3, 0) })), res: Object.fromEntries(Object.entries(c.res || {}).map(([k, n]) => [k, int(n, 0, 999, 0)])),
      hpc: Number.isFinite(c.hpc) ? c.hpc : null, hpt: int(c.hpt, 0, 999, 0), rage: !!c.rage, armor: str(c.armor), shield: !!c.shield, acb: int(c.acb, -5, 10, 0),
      opts: Object.fromEntries(Object.keys(SRD.opts).map(k => [k, strs(c.opts?.[k])])), feats: strs(c.feats),
      skills: strs(c.skills).filter(s => Object.hasOwn(SKILL, s)),
      spells: Object.fromEntries(Object.entries(c.spells || {}).map(([k, v]) => [k, { prep: !!v?.prep, free: !!v?.free }])),
      used: Array.from({ length: 10 }, (_, i) => int(c.used?.[i], 0, 9, 0)), note: str(c.note)
    })),
    folders: arr(x.folders).filter(c => c && c.id).map(c => ({ id: str(c.id), name: str(c.name) || 'Папка', ids: strs(c.ids) })),
    custom: arr(x.custom).filter(s => s && s.id).map(s => hydrate({
      id: str(s.id), mine: 1, uk: str(s.uk) || 'Без назви', en: str(s.en), lvl: int(s.lvl, 0, 9, 0), school: pick(s.school, SCHOOL, 'evocation'),
      src: str(s.src) || 'Своє', cls: strs(s.cls).filter(c => Object.hasOwn(CLS, c)), time: str(s.time) || '1 action', range: str(s.range) || 'Self',
      area: Array.isArray(s.area) && Object.hasOwn(AREA, s.area[0]) ? [s.area[0], int(s.area[1], 1, 99999, 5)] : undefined,
      comp: str(s.comp).replace(/[^VSM]/g, ''), mat: str(s.mat), dur: str(s.dur), conc: s.conc ? 1 : 0, rit: s.rit ? 1 : 0,
      save: pick(s.save, AB, ''), dice: str(s.dice), inc: str(s.inc), types: strs(s.types).filter(t => Object.hasOwn(DT, t)), rep: s.rep ? 1 : 0,
      healDice: str(s.healDice), healInc: str(s.healInc), tags: str(s.tags), sit: fixSit(str(s.sit)), desc: str(s.desc), hi: str(s.hi)
    })),
    wcustom: arr(x.wcustom).filter(w => w && w.id).map(w => ({ id: str(w.id), mine: 1, uk: str(w.uk) || 'Зброя', en: '', mart: w.mart ? 1 : 0, rng: w.rng ? 1 : 0, dice: DICE.test(str(w.dice)) ? w.dice : '1d6', type: pick(w.type, DT, 'slashing'), price: '—',
      p: strs(w.p).filter(p => ['fin', 'light', 'thrown', 'two', 'reach', 'heavy', 'load'].includes(p)), dist: w.rng || strs(w.p).includes('thrown') ? [int(w.dist?.[0], 5, 9999, 20), int(w.dist?.[1], 5, 9999, 60)] : undefined, note: str(w.note) })),
    ov: Object.fromEntries(Object.entries(x.ov || {}).filter(([, v]) => v && typeof v === 'object').map(([k, v]) => [k, { tags: str(v.tags), sit: fixSit(str(v.sit)) }]))
  };
}

/* ---------- Кістки ---------- */
const DICE = /^\d{1,3}(d\d{1,3})?(\+\d{1,3}(d\d{1,3})?)*(\+МОД)?$/;
/* Середнє значення: 8d6 -> 28 */
const avg = (d, mod = 0) => !d ? 0 : d.split('+').reduce((t, p) => {
  const m = p.match(/^(\d+)d(\d+)$/);
  return t + (m ? m[1] * (+m[2] + 1) / 2 : p === 'МОД' ? mod : +p || 0);
}, 0);
function addDice(base, inc, n) {
  const i = inc && inc.match(/^(\d+)d(\d+)$/);
  if (!i || !n) return base;
  let done = false;
  const o = base.split('+').map(t => {
    const m = t.match(/^(\d+)d(\d+)$/);
    if (!done && m && m[2] === i[2]) { done = true; return (+m[1] + i[1] * n) + 'd' + i[2]; }
    return t;
  });
  return done ? o.join('+') : i[1] * n + 'd' + i[2] + '+' + base;
}
/* Таблиця кісток за кругом слота, а для замовлянь — за рівнем персонажа */
function scale(base, inc, lvl) {
  const at = {};
  if (lvl === 0) [1, 5, 11, 17].forEach((l, i) => at[l] = base.replace(/(\d+)d/g, (_, n) => n * (i + 1) + 'd'));
  else for (let l = lvl; l <= 9; l++) { if (l > lvl && !inc) break; at[l] = addDice(base, inc, l - lvl); }
  return at;
}
function hydrate(s) {
  s.dmg = DICE.test(s.dice) ? { at: scale(s.dice, s.inc, s.lvl), types: s.types, rep: s.rep } : undefined;
  s.heal = DICE.test(s.healDice) ? scale(s.healDice, s.healInc, s.lvl) : undefined;
  return s;
}

/* ---------- Фути, метри, час ---------- */
const toM = n => Math.ceil(n * 3 / 10); // 5 фт = 1,5 м, округлення завжди вгору
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const mile = n => `${n} ${plural(n, 'миля', 'милі', 'миль')} (${Math.ceil(n * 16 / 10)} км)`;
const ft = n => `${n} фт (${toM(n)} м)`;
function rangeT(r) {
  const m = r.match(/^(\d+) (feet|miles?)$/);
  if (m) return m[2] === 'feet' ? ft(+m[1]) : mile(+m[1]);
  return ({ Touch: 'Дотик', Self: 'На себе', Sight: 'У межах видимості', Special: 'Особлива', Unlimited: 'Необмежена' })[r] || r;
}
const rangeN = r => { const m = r.match(/^(\d+) (feet|mile)/); return m ? m[1] * (m[2] === 'feet' ? 1 : 5280) : ({ Touch: 1, Sight: 1e8, Unlimited: 1e9 })[r] || 0; };
const areaT = a => !a ? '' : `${AREA[a[0]]} ${ft(a[1])}` + (a[2] ? `, висота ${ft(a[2])}` : '');
function durT(d) {
  const U = { round: ['раунд', 'раунди', 'раундів', 'раунду'], minute: ['хвилина', 'хвилини', 'хвилин', 'хвилини'], hour: ['година', 'години', 'годин', 'години'], day: ['день', 'дні', 'днів', 'дня'] };
  const m = d.match(/^(Up to )?(\d+) (round|minute|hour|day)s?$/);
  if (m) { const n = +m[2], u = U[m[3]]; return m[1] ? `до ${n} ${n === 1 ? u[3] : u[2]}` : `${n} ${plural(n, u[0], u[1], u[2])}`; }
  return ({ Instantaneous: 'Миттєво', 'Until dispelled': 'Поки не розсіють', Special: 'Особлива' })[d] || d;
}
const timeT = t => ({ '1 action': '1 дія', '1 bonus action': '1 бонусна дія', '1 reaction': '1 реакція' })[t] || durT(t);
const timeK = t => ({ '1 action': 'a', '1 bonus action': 'b', '1 reaction': 'r' })[t] || 'l';
const lvlT = l => l ? `${l} круг` : 'Замовляння';

/* ---------- Завантаження ---------- */
let db = blankDb(), canSave = true;
try { const r = localStorage.getItem(KEY); if (r) db = clean(JSON.parse(r)); } catch (e) { canSave = false; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { canSave = false; toast('Не вдалося зберегти дані в браузері'); } }

/* ---------- Спели ---------- */
const all = () => SRD.spells.concat(db.custom);
const byId = new Map(SRD.spells.map(s => [s.id, s]));
const getS = id => byId.get(id) || db.custom.find(s => s.id === id);
const tagsOf = s => db.ov[s.id]?.tags ?? s.tags;
const sitOf = s => db.ov[s.id]?.sit ?? s.sit;
/* Кістки спелу на слоті slot (для замовлянь — на рівні персонажа clv) */
function at(tbl, s, slot, clv) {
  if (!tbl) return '';
  const top = s.lvl ? Math.max(slot || 0, s.lvl) : clv || 1;
  let r = '';
  for (const k of Object.keys(tbl).map(Number).sort((a, b) => a - b)) if (k <= top || !r) r = tbl[k];
  return r;
}
const subSpells = (sub, land, lvl = 20) => (SRD.sub[sub]?.spells || []).filter(p => p[1] <= lvl && (!p[2] || !land || p[2] === land)).map(p => p[0]);

/* Підкласи без власного списку: беруть спели мага до 4 круга */
const WSUB = { eldritchknight: 'Воїн', trickster: 'Розбійник' };

/* Радимо: що хвалять поширені гайди спільноти, плюс добірка під підклас */
const recOf = (cls, sub) => { const s = REC.sub[sub], w = WSUB[cls] ? cls : WSUB[sub] ? sub : ''; return w ? { why: REC.sub[w][0], sub: REC.sub[w][1], L: REC.sub[w][1] } : { why: s?.[0], sub: s?.[1] || [], L: [...new Set([...(s?.[1] || []), ...(REC.cls[cls] || [])])] }; };
const recF = (f, ch) => f.rec === 2 ? { sub: [], L: Object.keys(FUNNY) } : ch ? recOf(ch.cls, subOk(ch) ? ch.sub : '') : recOf(f.cls, f.sub);

/* Усередині однієї групи фільтрів діє «або», між групами — «і» */
function filterS(f, ch) {
  const q = f.q.trim().toLowerCase();
  const has = (a, v) => !a.length || a.includes(v), any = (a, str) => !a.length || a.some(v => str.includes(v));
  const extra = new Set(f.sub ? subSpells(f.sub) : []), mod = ch ? cmod(ch) : 0, clv = ch?.level;
  const rc = f.rec ? recF(f, ch).L : null, misc = { conc: s => s.conc, noconc: s => !s.conc, rit: s => s.rit, nomat: s => !s.comp.includes('M'), nov: s => !s.comp.includes('V'), aoe: s => s.area, rep: s => s.dmg?.rep, atk: s => s.atk, mine: s => s.mine };
  const L = all().filter(s => (!rc || rc.includes(s.id)) && (!q || (s.uk + ' ' + s.en + ' ' + (s.ru || '')).toLowerCase().includes(q))
    && (ch ? f.all || avail(ch, s) : !f.cls || (WSUB[f.cls] ? s.lvl < 5 && s.cls.includes('wizard') : s.cls.includes(f.cls)) || db.xl && s.xl?.includes(f.cls) || extra.has(s.id))
    && has(f.lvl, s.lvl) && has(f.src, s.src) && has(f.school, s.school) && any(f.tags, tagsOf(s)) && any(f.sit, sitOf(s))
    && (!f.dt.length || f.dt.some(t => s.dmg?.types.includes(t))) && has(f.time, timeK(s.time)) && has(f.save, s.save)
    && f.misc.every(m => misc[m]?.(s)) && (!f.slot || s.lvl <= f.slot));
  const key = { name: s => -s.lvl, dmg: s => avg(at(s.dmg?.at, s, f.slot, clv), mod), heal: s => avg(at(s.heal, s, f.slot, clv), mod), area: s => s.area ? s.area[1] : 0, range: s => rangeN(s.range) }[f.sort];
  const K = new Map(L.map(s => [s, key(s)])); // найбільше зверху; за назвою — групами за кругом
  return L.sort((a, b) => K.get(b) - K.get(a) || a.lvl - b.lvl || a.uk.localeCompare(b.uk, 'uk'));
}

/* ---------- Персонаж ---------- */
const PREP = ['cleric', 'druid', 'paladin', 'wizard', 'artificer'];
const HALF = ['paladin', 'artificer']; // готують половину рівня
/* Плашка джерела: усе, що не з Книги гравця, синє */
const BOOK = { TCE: 'Казан Таші', DMG: 'Настанови Майстра', XGTE: 'Путівник Занатара', MM: 'Бестіарій', SCAG: 'SCAG' };
const bk = s => s && s !== 'PHB' && BOOK[s] ? ` <span class="bk" title="${BOOK[s]}">${s}</span>` : '';
const STD = [15, 14, 13, 12, 10, 8], COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
const getC = id => db.chars.find(c => c.id === id);
const amod = v => Math.floor((v - 10) / 2);
const prof = ch => 2 + Math.floor((ch.level - 1) / 4);
/* Підсумкова характеристика: база + раса + підвищення від рівнів */
const raceOf = ch => SRD.races[ch.race];
const raceBon = (ch, a) => { const r = raceOf(ch); return r ? (r.ab[a] || 0) + (r.any && ch.rch?.slice(0, r.any).includes(a) ? 1 : 0) : 0; };
const abF = (ch, a) => Math.min(30, ch.ab[a] + raceBon(ch, a) + (ch.up?.[a] || 0));
const subLvl = cls => SUBLVL[cls] || 3;
const asiMax = ch => 2 * SRD.cls[ch.cls].asi.filter(l => l <= ch.level).length;
const asiUsed = ch => Object.values(ch.up || {}).reduce((a, b) => a + b, 0) + 2 * Math.max(0, (ch.feats?.length || 0) - (ch.race === 'human-variant' ? 1 : 0));
function hp(ch) {
  const d = SRD.cls[ch.cls].hd, n = ch.level, extra = (ch.race === 'hill-dwarf') + (ch.sub === 'draconic') + 2 * !!ch.feats?.includes('Міцний');
  return Math.max(n, d + (n - 1) * (d / 2 + 1) + n * (amod(abF(ch, 'con')) + extra));
}

/* Містичний лицар і містичний шахрай чаклують спелами мага */
const THIRD_K = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
const THIRD_S = [[], [], [2], [3], [3], [3], [4, 2], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1]];
const third = ch => ['eldritchknight', 'trickster'].includes(ch.sub) && subOk(ch) && ch.level >= 3;
const listCls = ch => third(ch) ? 'wizard' : ch.cls;
const castAb = ch => third(ch) ? 'int' : SRD.cls[ch.cls].ability;
const cmod = ch => { const a = castAb(ch); return a ? amod(abF(ch, a)) : 0; };
function row(ch) {
  if (third(ch)) { const n = ch.level - 1; return { c: ch.level >= 10 ? 3 : 2, k: THIRD_K[n], s: Array.from({ length: 9 }, (_, i) => THIRD_S[n][i] || 0) }; }
  return SRD.cls[ch.cls].lv?.[ch.level - 1];
}
function slots(ch) {
  const r = row(ch);
  if (!r) return Array(9).fill(0);
  const s = r.s.slice();
  if (ch.cls === 'warlock') [[11, 6], [13, 7], [15, 8], [17, 9]].forEach(([l, n]) => { if (ch.level >= l) s[n - 1] = 1; }); // таїнства
  return s;
}
const maxL = ch => slots(ch).reduce((m, n, i) => n ? i + 1 : m, 0);
const subOk = ch => SRD.sub[ch.sub]?.cls === ch.cls;
/* Спели, які персонаж має автоматично. У чорнокнижника спели покровителя лише розширюють список. */
const subS = ch => ch.cls === 'warlock' || !subOk(ch) ? [] : subSpells(ch.sub, ch.land, ch.level);
const raceS = ch => (raceOf(ch)?.spells || []).filter(p => p[1] <= ch.level).map(p => p[0]);
const autoS = ch => [...new Set([...subS(ch), ...raceS(ch)])];
const onList = (ch, s) => s.cls.includes(listCls(ch)) || db.xl && s.xl?.includes(listCls(ch)) || subOk(ch) && subSpells(ch.sub, ch.land, ch.level).includes(s.id);
const avail = (ch, s) => onList(ch, s) && (s.lvl ? s.lvl <= maxL(ch) : (row(ch)?.c || 0) > 0);
/* Спели з порушенням: чужі для класу або зависокого круга. Барду «Таємниці магії» дозволяють 2, 4, 6 чужих спелів з 10, 14, 18 рівня */
const badSp = ch => {
  if (!row(ch)) return [];
  let left = ch.cls === 'bard' ? [10, 14, 18].filter(l => ch.level >= l).length * 2 : 0;
  return ownSp(ch).map(x => x[0]).filter(s => !avail(ch, s) && !(s.lvl <= maxL(ch) && left-- > 0));
};
const cantMax = ch => row(ch).c + (ch.cls === 'druid' && ch.sub === 'land' && ch.level >= 2 ? 1 : 0);
const prepMax = ch => maxL(ch) ? Math.max(1, cmod(ch) + (HALF.includes(ch.cls) ? Math.floor(ch.level / 2) : ch.level)) : 0;
const ownSp = ch => { const a = new Set(autoS(ch)); return Object.entries(ch.spells).map(([id, v]) => [getS(id), v]).filter(([s, v]) => s && !v.free && !a.has(s.id)); };
function limits(ch) {
  const r = row(ch);
  if (!r) return [];
  const out = [], sp = ownSp(ch), cnt = fn => sp.filter(([s, v]) => fn(s, v)).length, can = cantMax(ch);
  if (can || cnt(s => !s.lvl)) out.push({ t: 'Замовляння', have: cnt(s => !s.lvl), max: can });
  if (PREP.includes(ch.cls)) {
    const max = prepMax(ch);
    if (ch.cls === 'wizard') out.push({ t: 'Книга заклинань', have: cnt(s => s.lvl), max: 6 + 2 * (ch.level - 1), soft: 1 }, { t: 'Підготовлені', have: cnt((s, v) => s.lvl && v.prep), max });
    else out.push({ t: 'Підготовлені', have: cnt(s => s.lvl), max });
  } else {
    const wl = ch.cls === 'warlock';
    out.push({ t: 'Відомі спели', have: cnt(s => s.lvl && (!wl || s.lvl < 6)), max: r.k });
    if (wl) for (let l = 6; l <= 9; l++) { const have = cnt(s => s.lvl === l), max = slots(ch)[l - 1]; if (have || max) out.push({ t: `Таїнство, ${l} круг`, have, max }); }
  }
  return out;
}
/* Таблиця 1–20 рівнів: замовляння, скільки спелів, слоти за кругами */
function progress(ch) {
  return Array.from({ length: 20 }, (_, i) => {
    const c = { ...ch, level: i + 1 }, r = row(c);
    return { l: i + 1, c: r ? cantMax(c) : 0, n: !r ? 0 : PREP.includes(ch.cls) ? prepMax(c) : r.k, book: ch.cls === 'wizard' ? 6 + 2 * i : 0, s: slots(c) };
  });
}

/* Навички: від раси й передісторії додаються самі */
const autoSk = ch => [...new Set([...(raceOf(ch)?.sk || []), ...(SRD.bgs[ch.bg]?.sk || [])])];
const skillsOf = ch => [...new Set([...autoSk(ch), ...ch.skills])];
const skillMax = ch => SRD.cls[ch.cls].skillN + (raceOf(ch)?.skN || 0) + (ch.bg ? 0 : 2) + (ch.sub === 'lore' && ch.level >= 3 ? 3 : 0);
/* Групи варіантів (стилі, прийоми, виклики), доступні персонажу зараз */
const optGroups = ch => Object.entries(SRD.opts).map(([k, o]) => {
  let n = 0;
  for (const [cls, sub, by] of o.who) if (cls === ch.cls && (!sub || sub === ch.sub)) for (const l in by) if (+l <= ch.level) n = Math.max(n, by[l]);
  return { k, n, o };
}).filter(g => g.n);
/* Що персонаж ще не вибрав: [куди вести, що саме, скільки]. Куди: вкладка або edit */
function todo(c) {
  const T = [], put = (w, t, n = 1) => { if (n > 0) T.push([w, t, n]); }, R = raceOf(c), own = c.skills.filter(k => !autoSk(c).includes(k)).length;
  if (!R) put('edit', 'раса'); else if (R.any) put('edit', 'бонус раси', R.any - (c.rch?.length || 0));
  if (!SRD.bgs[c.bg]) put('edit', 'передісторія');
  if (c.level >= subLvl(c.cls) && !c.sub) put('edit', 'підклас');
  if (c.sub === 'land' && !c.land) put('edit', 'місцевість');
  put('edit', 'підвищення характеристик', asiMax(c) - asiUsed(c));
  const book = limits(c).find(l => l.soft);
  for (const l of limits(c)) put('spells', l.t.toLowerCase(), (book && l.t === 'Підготовлені' ? Math.min(l.max, book.have) : l.max) - l.have);
  for (const g of optGroups(c)) put('feat', g.o.uk.toLowerCase(), Math.min(g.n, g.o.l.filter(o => !o[2] || o[2] <= c.level).length) - c.opts[g.k].length);
  if (c.race === 'human-variant') put('feat', 'риса', 1 - c.feats.length);
  put('main', 'навички', skillMax(c) - own);
  return T;
}
