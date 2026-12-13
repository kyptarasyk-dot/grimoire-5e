'use strict';
/* Бій: ресурси класів, КБ, атаки зброєю, поточні числа вмінь */

const KIND = { a: 'Дія', b: 'Бонусна дія', r: 'Реакція', h: 'При влучанні', s: 'Особливе', p: 'Завжди' };
const PROP = { fin: 'Фехтувальна', light: 'Легка', thrown: 'Метальна', two: 'Дворучна', vers: 'Універсальна', reach: 'Досяжність', heavy: 'Важка', load: 'Перезарядка', spec: 'Особлива' };
const PROPD = { fin: 'Можна бити від Спритності замість Сили.', light: 'Зручна для бою двома зброями: після атаки бонусною дією б\'єш другою легкою зброєю, без бонусу характеристики до шкоди.', thrown: 'Можна кинути. Характеристика та сама, що й для удару.', two: 'Потребує обох рук.', vers: 'Двома руками шкода більша.', reach: 'Дістає на 10 футів (3 м) замість 5.', heavy: 'Маленьким істотам (гномам, напіврослікам) важко: перешкода на атаки.', load: 'Один постріл за дію, скільки б атак не було.' };
const SPEC = { lance: 'З перешкодою, якщо ціль за 5 футів. Пішки потребує двох рук.', net: 'Влучання знерухомлює істоту до великого розміру. Вирватися: дія й перевірка Сили Сл 10 або 5 рублячої шкоди сітці (КБ 10). Лише одна атака за дію.' };
const step = (lvl, t) => { let r = 0; for (const [l, n] of t) if (lvl >= l) r = n; return r; };
const isSub = (c, s) => c.sub === s && subOk(c) && c.level >= subLvl(c.cls);
const M = (c, a) => amod(abF(c, a));

/* ---------- Ресурси: k ключ, t назва, n кількість, r відновлення (s короткий, l довгий), pool — велике число ---------- */
function resOf(c) {
  const L = c.level, R = [], add = (k, t, n, r, x) => { if (n > 0) R.push({ k, t, n, r, ...x }); }, m1 = a => Math.max(1, M(c, a));
  if (c.cls === 'barbarian') add('rage', 'Лють', L >= 20 ? 99 : step(L, [[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]]), 'l', { inf: L >= 20 });
  if (c.cls === 'bard') add('insp', 'Натхнення барда', m1('cha'), L >= 5 ? 's' : 'l');
  if (c.cls === 'cleric') add('chan', 'Божественний канал', step(L, [[2, 1], [6, 2], [18, 3]]), 's');
  if (c.cls === 'druid') add('wild', 'Дикий облік', L >= 20 ? 99 : L >= 2 ? 2 : 0, 's', { inf: L >= 20 });
  if (c.cls === 'fighter') { add('wind', 'Друге дихання', 1, 's'); add('surge', 'Сплеск дій', step(L, [[2, 1], [17, 2]]), 's'); add('indom', 'Незламність', step(L, [[9, 1], [13, 2], [17, 3]]), 'l'); }
  if (c.cls === 'monk') add('ki', 'Ці', L >= 2 ? L : 0, 's');
  if (c.cls === 'paladin') { add('lay', 'Накладання рук', 5 * L, 'l', { pool: 1 }); add('sense', 'Божественне чуття', 1 + Math.max(0, M(c, 'cha')), 'l'); add('chan', 'Божественний канал', L >= 3 ? 1 : 0, 's'); add('cleanse', 'Очищувальний дотик', L >= 14 ? m1('cha') : 0, 'l'); }
  if (c.cls === 'rogue') add('luck', 'Удача', L >= 20 ? 1 : 0, 's');
  if (c.cls === 'sorcerer') add('sorc', 'Очки чародійства', L >= 2 ? L : 0, 'l');
  if (c.cls === 'warlock') add('eld', 'Містичний майстер', L >= 20 ? 1 : 0, 'l');
  if (c.cls === 'artificer') { add('tink', 'Спалах генія', L >= 7 ? m1('int') : 0, 'l'); add('stor', 'Предмет зі спелом', L >= 11 ? 2 * m1('int') : 0, 'l'); }
  if (c.cls === 'wizard') add('arec', 'Магічне відновлення', 1, 'l');
  const pb = prof(c), psi = () => add('psi', `Кістки псі (d${step(L, [[3, 6], [5, 8], [11, 10], [17, 12]])})`, 2 * pb, 'l'), T = {
    alchemist: () => add('elix', 'Безкоштовні еліксири', step(L, [[3, 1], [6, 2], [15, 3]]), 'l'), artillerist: () => add('cann', 'Безкоштовна гармата', 1, 'l'), battlesmith: () => add('jolt', 'Магічний струс', L >= 9 ? m1('int') : 0, 'l'),
    beast: () => { add('infr', 'Заразна лють', L >= 10 ? pb : 0, 'l'); add('hunt', 'Клич полювання', L >= 14 ? pb : 0, 'l'); }, wildmagic: () => { add('aware', 'Чуття магії', pb, 'l'); add('bols', 'Підсилювальна магія', L >= 6 ? pb : 0, 'l'); },
    creation: () => { add('perf', 'Творчий виступ', 1, 'l'); add('anim', 'Оживлений виступ', L >= 6 ? 1 : 0, 'l'); }, eloquence: () => { add('univ', 'Спільна мова', L >= 6 ? 1 : 0, 'l'); add('cont', 'Заразливе натхнення', L >= 14 ? m1('cha') : 0, 'l'); },
    orderdomain: () => add('embo', 'Втілення закону', L >= 6 ? m1('wis') : 0, 'l'), peace: () => add('bond', 'Зв\'язок сміливих', pb, 'l'), twilight: () => { add('eyes', 'Поділитися очима ночі', 1, 'l'); add('nstep', 'Кроки ночі', L >= 6 ? pb : 0, 'l'); },
    spores: () => add('fung', 'Грибна зараза', L >= 6 ? m1('wis') : 0, 'l'), stars: () => { add('smap', 'Спрямований снаряд без слоту', pb, 'l'); add('omen', 'Космічне знамення', L >= 6 ? pb : 0, 'l'); }, wildfire: () => { add('caut', 'Цілюще полум\'я', L >= 10 ? pb : 0, 'l'); add('blaz', 'Полум\'яне відродження', L >= 14 ? 1 : 0, 'l'); },
    psiwarrior: psi, soulknife: psi, runeknight: () => { add('rune', 'Руни', step(L, [[3, 2], [7, 3], [10, 4], [15, 10]]), 's'); add('giant', 'Міць велетня', pb, 'l'); add('rshield', 'Рунний щит', L >= 7 ? pb : 0, 'l'); },
    mercy: () => add('umerc', 'Рука найвищого милосердя', L >= 17 ? 1 : 0, 'l'), glory: () => { add('gdef', 'Славетний захист', L >= 15 ? m1('cha') : 0, 'l'); add('leg', 'Жива легенда', L >= 20 ? 1 : 0, 'l'); }, watchers: () => add('bulw', 'Оплот смертних', L >= 20 ? 1 : 0, 'l'), oathbreaker: () => add('dread', 'Володар жаху', L >= 20 ? 1 : 0, 'l'),
    feywanderer: () => { add('reinf', 'Підкріплення фей', L >= 11 ? 1 : 0, 'l'); add('mistw', 'Туманний мандрівник', L >= 15 ? m1('wis') : 0, 'l'); }, swarmkeeper: () => { add('writ', 'Звивистий приплив', L >= 7 ? pb : 0, 'l'); add('sdis', 'Розчинення в рої', L >= 15 ? pb : 0, 'l'); },
    phantom: () => { add('wail', 'Стогін з могили', pb, 'l'); add('trin', 'Дрібнички душ', L >= 9 ? pb : 0, 'l'); }, clockwork: () => { add('bal', 'Відновлення рівноваги', pb, 'l'); add('caval', 'Механічна кавалькада', L >= 18 ? 1 : 0, 'l'); }, aberrant: () => add('warpi', 'Викривлений вибух', L >= 18 ? 1 : 0, 'l'),
    fathomless: () => { add('tent', 'Щупальце з глибин', pb, 'l'); add('grasp', 'Чіпкі щупальця', L >= 10 ? 1 : 0, 'l'); add('plunge', 'Бездонне занурення', L >= 14 ? 1 : 0, 's'); }, genie: () => { add('vess', 'Посудина джина', 1, 'l'); add('gfly', 'Політ джина', L >= 6 ? pb : 0, 'l'); },
    bladesinging: () => add('bsong', 'Пісня клинка', pb, 'l'), scribes: () => add('mmind', 'Спели через духа книги', L >= 6 ? pb : 0, 'l')
  };
  if (Object.hasOwn(T, c.sub) && isSub(c, c.sub)) T[c.sub]();
  const S = { battlemaster: () => add('sup', 'Кістки переваги', step(L, [[3, 4], [7, 5], [15, 6]]), 's'), light: () => add('flare', 'Захисний спалах', m1('wis'), 'l'), tempest: () => add('wrath', 'Гнів бурі', m1('wis'), 'l'), war: () => add('warp', 'Бойовий жрець', m1('wis'), 'l'), land: () => add('nrec', 'Природне відновлення', 1, 'l'),
    'open-hand': () => add('whole', 'Цілісність тіла', L >= 6 ? 1 : 0, 'l'), devotion: () => add('nimb', 'Священне сяйво', L >= 20 ? 1 : 0, 'l'), ancients: () => { add('undy', 'Невмирущий вартовий', L >= 15 ? 1 : 0, 'l'); add('champ', 'Древній чемпіон', L >= 20 ? 1 : 0, 'l'); }, vengeance: () => add('angel', 'Янгол помсти', L >= 20 ? 1 : 0, 'l'),
    trickster: () => add('thief', 'Викрадач заклинань', L >= 17 ? 1 : 0, 'l'), wild: () => add('tides', 'Припливи хаосу', 1, 'l'), archfey: () => { add('fey', 'Присутність фей', 1, 's'); add('misty', 'Туманна втеча', L >= 6 ? 1 : 0, 's'); add('deli', 'Темне марення', L >= 14 ? 1 : 0, 's'); },
    fiend: () => { add('dluck', 'Удача темного', L >= 6 ? 1 : 0, 's'); add('hurl', 'Крізь пекло', L >= 14 ? 1 : 0, 'l'); }, goo: () => add('ward', 'Ентропійний захист', L >= 6 ? 1 : 0, 's'), abjuration: () => add('award', 'Магічний захист', 2 * L + Math.max(0, M(c, 'int')), 'l', { pool: 1 }), conjuration: () => add('trans', 'Благодатне переміщення', L >= 6 ? 1 : 0, 'l'),
    divination: () => add('port', 'Знамення', L >= 14 ? 3 : 2, 'l'), enchantment: () => add('charm', 'Інстинктивне зачарування', L >= 6 ? 1 : 0, 'l'), illusion: () => add('iself', 'Ілюзорне «я»', L >= 10 ? 1 : 0, 's'), transmutation: () => add('shape', 'Перевертень', L >= 10 ? 1 : 0, 's') };
  if (Object.hasOwn(S, c.sub) && isSub(c, c.sub)) S[c.sub]();
  if (c.race === 'dragonborn') add('breath', 'Подих дракона', 1, 's');
  if (c.race === 'half-orc') add('relent', 'Невпинна витривалість', 1, 'l');
  if (c.race === 'tiefling') { add('rs3', 'Пекельна відсіч (раса)', L >= 3 ? 1 : 0, 'l'); add('rs5', 'Темрява (раса)', L >= 5 ? 1 : 0, 'l'); }
  if (c.race === 'drow') { add('rs3', 'Чарівний вогонь (раса)', L >= 3 ? 1 : 0, 'l'); add('rs5', 'Темрява (раса)', L >= 5 ? 1 : 0, 'l'); }
  if (c.feats.includes('Щасливчик')) add('lucky', 'Щасливчик', 3, 'l');
  return R;
}
const resLeft = (c, r) => Math.max(0, r.n - (c.res[r.k] || 0));
function doRest(c, kind) {
  for (const r of resOf(c)) if (kind === 'l' || r.r === 's') delete c.res[r.k];
  if (kind === 'l') { c.used = c.used.map(() => 0); c.hpc = null; c.hpt = 0; }
  else if (c.cls === 'warlock') c.used = c.used.map((n, i) => i <= 5 ? 0 : n);
  c.rage = false;
}

/* ---------- КБ, ініціатива, володіння ---------- */
const armorOf = c => SRD.armor.find(a => a.id === c.armor);
const hasStyle = (c, s) => c.opts.style.includes(s) && optGroups(c).some(g => g.k === 'style');
function profs(c) {
  const P = [SRD.prof[c.cls], SRD.rprof[c.race]], s = SRD.sprof[c.sub]; if (s && isSub(c, c.sub)) P.push(s);
  return { w: P.filter(Boolean).flatMap(p => p[0]), a: P.filter(Boolean).map(p => p[1]).join('') };
}
const profW = (c, w) => { const p = profs(c).w; return w.mine || p.includes('*') || p.includes(w.id) || !w.mart && p.includes('simple'); };
function acOf(c) {
  const a = armorOf(c), d = M(c, 'dex'); let n, how;
  if (a) { n = a.ac + (a.cat === 'l' ? d : a.cat === 'm' ? Math.min(2, d) : 0) + (hasStyle(c, 'Оборона') ? 1 : 0); how = a.uk; }
  else if (c.cls === 'barbarian') { n = 10 + d + M(c, 'con'); how = 'Захист без обладунків'; }
  else if (c.cls === 'monk' && !c.shield) { n = 10 + d + M(c, 'wis'); how = 'Захист без обладунків'; }
  else if (isSub(c, 'draconic')) { n = 13 + d; how = 'Драконяча стійкість'; }
  else { n = 10 + d; how = 'Без обладунку'; }
  return { n: n + (c.shield ? 2 : 0) + c.acb, how: how + (c.shield ? ' + щит' : '') };
}
function armorWarn(c) {
  const a = armorOf(c), p = profs(c).a, o = [];
  if (a && !p.includes(a.cat) || c.shield && !p.includes('s')) o.push('Немає володіння: перешкода на все від Сили та Спритності, чаклувати не можна');
  if (a && a.str > abF(c, 'str') && !c.race.endsWith('-dwarf')) o.push(`Потрібна Сила ${a.str}, інакше швидкість менша на 10 футів`);
  if (a?.st) o.push('Перешкода на Скритність');
  if (a?.cat === 'h' && c.cls === 'barbarian') o.push('У важкому обладунку лють не працює');
  return o;
}
const initOf = c => M(c, 'dex') + (c.feats.includes('Пильний') ? 5 : 0) + (c.cls === 'bard' && c.level >= 2 ? Math.floor(prof(c) / 2) : isSub(c, 'champion') && c.level >= 7 ? Math.ceil(prof(c) / 2) : 0);
function speedOf(c) {
  let s = raceOf(c)?.sp || 30; const a = armorOf(c);
  if (c.cls === 'barbarian' && c.level >= 5 && a?.cat !== 'h') s += 10;
  if (c.cls === 'monk' && !a && !c.shield) s += step(c.level, [[2, 10], [6, 15], [10, 20], [14, 25], [18, 30]]);
  if (c.feats.includes('Рухливий')) s += 10;
  return s;
}

/* ---------- Зброя й атаки ---------- */
const allW = () => SRD.weapons.concat(db.wcustom);
const getW = id => id === 'unarmed' ? UNARMED : allW().find(w => w.id === id);
const UNARMED = { id: 'unarmed', uk: 'Удар без зброї', en: 'unarmed strike', mart: 0, rng: 0, dice: '1', type: 'bludgeoning', p: [], price: '—' };
const propT = w => [...w.p.map(k => k === 'vers' ? `${PROP.vers} ${w.vers}` : k === 'thrown' && w.dist ? `${PROP.thrown} ${w.dist[0]}/${w.dist[1]} фт` : PROP[k])];
const distT = w => w.rng ? `${ft(w.dist[0])}, далі до ${ft(w.dist[1])} з перешкодою` : w.p.includes('reach') ? ft(10) : w.p.includes('thrown') && w.dist ? `${ft(5)} або кидок ${ft(w.dist[0])}` : ft(5);
const martDie = c => 'd' + step(c.level, [[1, 4], [5, 6], [11, 8], [17, 10]]);
const monkW = w => w.id === 'unarmed' || w.id === 'shortsword' || !w.mart && !w.rng && !w.p.includes('two') && !w.p.includes('heavy');
const attacksN = c => c.cls === 'fighter' ? step(c.level, [[1, 1], [5, 2], [11, 3], [20, 4]]) : ['barbarian', 'monk', 'paladin', 'ranger'].includes(c.cls) && c.level >= 5 || (isSub(c, 'valor') || isSub(c, 'bladesinging')) && c.level >= 6 || ['armorer', 'battlesmith'].some(s => isSub(c, s)) && c.level >= 5 ? 2 : 1;
const rageDmg = c => step(c.level, [[1, 2], [9, 3], [16, 4]]);
const sneakN = c => Math.ceil(c.level / 2);
const plus = (d, n) => n > 0 ? `${d}+${n}` : n < 0 ? `${d}−${-n}` : d;
const avgP = (d, n) => Math.max(0, avg(d) + n);
function attack(c, w, b = 0) {
  const monk = c.cls === 'monk' && !armorOf(c) && !c.shield && monkW(w), fin = w.p.includes('fin') || monk;
  let ab = w.rng && !w.p.includes('fin') ? 'dex' : 'str';
  if (w.rng && w.p.includes('thrown') && w.p.includes('fin') || fin) ab = M(c, 'dex') > M(c, 'str') && !(c.rage && !w.rng) ? 'dex' : 'str';
  const pr = profW(c, w), melee = !w.rng, notes = [], extra = [];
  if (isSub(c, 'battlesmith') && M(c, 'int') > M(c, ab)) { ab = 'int'; notes.push('Від Інтелекту: зброя має бути магічна'); }
  let hit = M(c, ab) + (pr ? prof(c) : 0) + b, dm = M(c, ab) + b, dice = w.dice, vers = w.vers;
  if (monk) { const md = '1' + martDie(c), up = d => avg(d) >= avg(md) ? d : md; dice = up(dice); if (vers) vers = up(vers); if (vers === dice) vers = undefined; }
  if (!pr) notes.push('Немає володіння: бонус майстерності не додається');
  if (w.rng && hasStyle(c, 'Стрільба')) { hit += 2; notes.push('Стрільба: +2 до атаки враховано'); }
  let duel = 0;
  if (melee && w.id !== 'unarmed' && !w.p.includes('two') && hasStyle(c, 'Дуель')) { duel = 2; notes.push('Дуель: +2 враховано, якщо в другій руці немає зброї'); }
  if (c.rage && melee && ab === 'str' && armorOf(c)?.cat !== 'h') { dm += rageDmg(c); notes.push(`Лють: +${rageDmg(c)} до шкоди враховано`); }
  if (hasStyle(c, 'Бій великою зброєю') && melee && (w.p.includes('two') || w.vers)) notes.push('Бій великою зброєю: 1 і 2 на кістках шкоди можна раз перекинути');
  const out = dice ? [{ t: w.vers ? 'однією рукою' : '', d: dice, n: dm + duel }] : [];
  if (dice && vers) out.push({ t: 'двома руками', d: vers, n: dm });
  if (c.cls === 'rogue' && (w.rng || w.p.includes('fin'))) extra.push(['Підступна атака, раз за хід', sneakN(c) + 'd6']);
  if (c.cls === 'paladin' && melee && w.id !== 'unarmed' && c.level >= 11) extra.push(['Покращена кара', '1d8']);
  if (c.cls === 'cleric' && c.level >= 8 && w.id !== 'unarmed' && ['life', 'nature', 'tempest', 'trickery', 'war', 'orderdomain', 'twilight', 'death'].includes(c.sub)) extra.push(['Божественний удар, раз за хід', c.level >= 14 ? '2d8' : '1d8']);
  const crit = isSub(c, 'champion') ? step(c.level, [[3, 19], [15, 18]]) : 20, die = dice.match(/d\d+/);
  if (crit < 20) notes.push(`Критичний удар на ${crit}–20`);
  const bc = melee && die ? (c.cls === 'barbarian' ? step(c.level, [[9, 1], [13, 2], [17, 3]]) : 0) + (c.race === 'half-orc' && w.id !== 'unarmed' ? 1 : 0) : 0;
  if (bc) notes.push(`При криті в ближньому бою ще +${bc}${die[0]}`);
  if (melee && w.p.includes('heavy') && pr && c.feats.includes('Майстер великої зброї') || w.rng && pr && c.feats.includes('Снайпер')) notes.push(`Ризикований удар: ${sg(hit - 5)} до атаки, але ще +10 шкоди`);
  if (w.p.includes('load') && attacksN(c) > 1 && !c.feats.includes('Експерт з арбалетів')) notes.push('Перезарядка: лише один постріл за дію');
  const one = w.p.includes('load') && !c.feats.includes('Експерт з арбалетів') || w.id === 'net';
  return { hit, ab, out, extra, notes, n: one ? 1 : attacksN(c), pr };
}

/* ---------- Що вміння дає саме зараз ---------- */
function nowOf(c, name) {
  const L = c.level, p = prof(c), dc = a => 8 + p + M(c, a), wr = n => Math.max(1, n);
  const F = {
    barbarian: { 'Лють': () => `+${rageDmg(c)} до шкоди`, 'Захист без обладунків': () => `КБ ${10 + M(c, 'dex') + M(c, 'con') + (c.shield ? 2 : 0)}`, 'Додаткова атака': () => '2 удари', 'Нищівний критичний удар': () => step(L, [[9, '+1 кістка'], [13, '+2 кістки'], [17, '+3 кістки']]), 'Незламна сила': () => `мінімум ${abF(c, 'str')}`, 'Залякувальна присутність': () => `Сл ${dc('cha')}` },
    fighter: { 'Друге дихання': () => `1d10+${L} хітів`, 'Додаткова атака': () => `${attacksN(c)} удари`, 'Живучий': () => `+${5 + M(c, 'con')} хітів щоходу`, 'Бойова перевага': () => `кістка d${step(L, [[3, 8], [10, 10], [18, 12]])}, Сл ${Math.max(dc('str'), dc('dex'))}`, 'Покращений критичний удар': () => L >= 15 ? '18–20' : '19–20' },
    rogue: { 'Підступна атака': () => `+${sneakN(c)}d6, у середньому ${num(sneakN(c) * 3.5)}`, 'Смертельний удар': () => `Сл ${dc('dex')}` },
    monk: { 'Захист без обладунків': () => `КБ ${10 + M(c, 'dex') + M(c, 'wis')}`, 'Бойові мистецтва': () => `кістка ${martDie(c)}`, 'Ці': () => `Сл ${dc('wis')}`, 'Рух без обладунків': () => { const n = step(L, [[2, 10], [6, 15], [10, 20], [14, 25], [18, 30]]); return `+${n} фт (${toM(n)} м)`; }, 'Відбивання снарядів': () => `−(1d10+${M(c, 'dex') + L})`, 'Повільне падіння': () => `−${5 * L} шкоди`, 'Додаткова атака': () => '2 удари', 'Приголомшливий удар': () => `Сл ${dc('wis')}`, 'Цілісність тіла': () => `${3 * L} хітів` },
    paladin: { 'Накладання рук': () => `${5 * L} хітів на день`, 'Аура захисту': () => `+${wr(M(c, 'cha'))} до рятунків`, 'Додаткова атака': () => '2 удари', 'Божественна кара': () => maxL(c) ? `до ${Math.min(5, maxL(c) + 1)}d8` : '', 'Покращена кара': () => '+1d8' },
    ranger: { 'Додаткова атака': () => '2 удари', 'Вбивця ворогів': () => `+${M(c, 'wis')}` },
    bard: { 'Натхнення барда': () => `кістка d${step(L, [[1, 6], [5, 8], [10, 10], [15, 12]])}`, 'Майстер на всі руки': () => `+${Math.floor(p / 2)}`, 'Пісня відпочинку': () => `+1d${step(L, [[2, 6], [9, 8], [13, 10], [17, 12]])} хітів`, 'Додаткова атака': () => '2 удари' },
    cleric: { 'Вигнання нежиті': () => `Сл ${dc('wis')}`, 'Знищення нежиті': () => `ПН до ${step(L, [[5, '1/2'], [8, 1], [11, 2], [14, 3], [17, 4]])}`, 'Божественне втручання': () => L >= 20 ? 'завжди вдається' : `шанс ${L}%`, 'Учень життя': () => '+2 і круг спелу', 'Божественний удар': () => L >= 14 ? '+2d8' : '+1d8', 'Гнів бурі': () => `2d8, Сл ${dc('wis')}`, 'Канал: сяйво світанку': () => `2d10+${L}, Сл ${dc('wis')}`, 'Канал: збереження життя': () => `${5 * L} хітів на всіх` },
    druid: { 'Дикий облік': () => isSub(c, 'moon') ? `ПН до ${Math.max(1, Math.floor(L / 3))}, ${Math.floor(L / 2)} год` : `ПН до ${step(L, [[2, '1/4'], [4, '1/2'], [8, 1]])}, ${Math.floor(L / 2)} год` },
    sorcerer: { 'Джерело магії': () => `${L} очок`, 'Стихійна спорідненість': () => `+${M(c, 'cha')}` },
    warlock: { 'Благословення темного': () => `${wr(M(c, 'cha') + L)} хітів`, 'Присутність фей': () => `Сл ${dc('cha')}` },
    wizard: { 'Магічне відновлення': () => `до ${Math.ceil(L / 2)} кругів`, 'Ліплення заклинань': () => '1 + круг союзників', 'Посилене втілення': () => `+${M(c, 'int')}`, 'Магічний захист': () => `${2 * L + Math.max(0, M(c, 'int'))} хітів` }
  }[c.cls];
  if (c.cls === 'artificer') return ({ 'Вливання': `знаєш ${step(L, [[2, 4], [6, 6], [10, 8], [14, 10], [18, 12]])}, одночасно ${step(L, [[2, 2], [6, 3], [10, 4], [14, 5], [18, 6]])}`, 'Спалах генія': `+${wr(M(c, 'int'))}`, 'Магічний струс': L >= 15 ? '4d6' : '2d6' })[name] || '';
  return F && Object.hasOwn(F, name) ? F[name]() : '';
}
/* Усі вміння персонажа на його рівні: [рівень, назва, текст, вид, джерело] */
const featsOf = c => [...SRD.cls[c.cls].f.map(f => [...f, CLS[c.cls], SRD.cls[c.cls].src]), ...(isSub(c, c.sub) ? SRD.sub[c.sub].f.map(f => [...f, SUB[c.sub], SRD.sub[c.sub].src]) : [])].filter(f => f[0] <= c.level).sort((a, b) => a[0] - b[0]);
