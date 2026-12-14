'use strict';
/* Вкладка «Новачкам»: опитник, підбір класу, готовий герой 1 рівня, пояснення простими словами */

/* Класи: who — хто це, play — як грати, plus/minus, diff 1–3, sub — підклас, з якого легко почати */
const NC = {
  barbarian: { who: 'Дикий воїн, який б\'ється в люті', play: 'Біжиш на ворога, впадаєш у лють і рубаєш. У люті ти б\'єш сильніше, а звичайна зброя ранить тебе вдвічі слабше.', plus: 'Дуже живучий, майже нема чого забувати', minus: 'Мало що вміє здалеку та поза боєм', diff: 1, sub: 'totem', role: 'Живий щит' },
  bard: { who: 'Артист, чия музика й слова стають магією', play: 'Підбадьорюєш друзів, дуриш ворогів, лікуєш і маєш що сказати в будь-якій розмові. Б\'єш слабше за інших, зате команда з тобою стає сильнішою.', plus: 'Корисний завжди й усюди', minus: 'Треба вибирати з багатьох варіантів', diff: 3, sub: 'lore', role: 'Підтримка й балачки' },
  cleric: { who: 'Обранець божества', play: 'Лікуєш і захищаєш своїх, а ворогів караєш святою магією. Можеш носити обладунок і щит, тому не мусиш ховатися позаду.', plus: 'Команда завжди тобі рада', minus: 'Спели треба обирати щодня', diff: 2, sub: 'life', role: 'Лікар у броні' },
  druid: { who: 'Чаклун природи, який стає звіром', play: 'Обплутуєш ворогів корінням, викликаєш грозу, лікуєш. З 2 рівня перетворюєшся на тварину.', plus: 'Найбільше різних можливостей', minus: 'Треба читати і спели, і звірів', diff: 3, sub: 'moon', role: 'На всі випадки' },
  fighter: { who: 'Майстер зброї', play: 'Обираєш улюблену зброю і б\'єш нею краще за всіх. Сам себе трохи лікуєш, а з 2 рівня раз на бій дієш двічі за хід.', plus: 'Найпростіший для першої гри', minus: 'Поза боєм мало особливих умінь', diff: 1, sub: 'champion', role: 'Надійний боєць' },
  monk: { who: 'Боєць, якому не потрібна зброя', play: 'Швидко бігаєш і засипаєш ворога ударами. З 2 рівня маєш енергію ці для особливих прийомів.', plus: 'Найшвидший, багато ударів', minus: 'Не такий міцний, як здається', diff: 2, sub: 'open-hand', role: 'Швидкий боєць' },
  paladin: { who: 'Святий лицар із клятвою', play: 'Стоїш попереду в латах, лікуєш дотиком, а з 2 рівня вкладаєш магію у власні удари.', plus: 'Міцний, сильний і лікує', minus: 'Мало що вміє здалеку', diff: 2, sub: 'devotion', role: 'Захисник' },
  ranger: { who: 'Мисливець і слідопит', play: 'Стріляєш з лука, вистежуєш ворогів і не губишся в дикій місцевості. З 2 рівня маєш трохи магії природи.', plus: 'Добрий здалеку й у мандрах', minus: 'Деякі вміння залежать від місцевості', diff: 2, sub: 'hunter', role: 'Стрілець' },
  rogue: { who: 'Злодій, шпигун або шукач пригод', play: 'Підкрадаєшся і раз за хід б\'єш у слабке місце. Найкраще бити того, з ким уже б\'ється твій друг. Поза боєм відчиняєш замки та обходиш пастки.', plus: 'Багато навичок, сильний удар', minus: 'Крихкий, не варто лишатися самому', diff: 1, sub: 'thief', role: 'Хитрун' },
  sorcerer: { who: 'Той, хто народився з магією', play: 'Знаєш небагато спелів, але накладаєш їх часто. З 3 рівня можеш їх змінювати, наприклад подвоювати.', plus: 'Потужна магія, короткий список', minus: 'Крихкий, помилку у виборі спелу видно довго', diff: 2, sub: 'draconic', role: 'Бойовий чаклун' },
  warlock: { who: 'Чаклун, який уклав угоду з могутньою істотою', play: 'Щоходу стріляєш містичним вибухом, а сильні спели бережеш для важливої миті. Вони повертаються вже після короткого відпочинку.', plus: 'Просто чаклувати, крута історія', minus: 'Сильних спелів мало', diff: 2, sub: 'fiend', role: 'Темний стрілець' },
  wizard: { who: 'Вчений, який вивчає магію за книгами', play: 'Стоїш позаду й маєш спел на кожен випадок: вогонь, сон, щит, ілюзії. Нові записуєш у свою книгу.', plus: 'Найбільше спелів у грі', minus: 'Найкрихкіший, треба багато читати', diff: 3, sub: 'evocation', role: 'Знавець магії' },
  artificer: { who: 'Винахідник, який майструє магічні речі', play: 'Чаклуєш через свої винаходи, роздаєш друзям магічну зброю й обладунки, а поруч гупає твоя гармата, механічний пес або ходить костюм, як у Залізної людини.', plus: 'Купа корисних речей для всієї групи й власний механічний друг', minus: 'Багато дрібниць, які треба пам\'ятати, і мало слотів', diff: 3, sub: 'battlesmith', role: 'Майстер на всі руки' }
};
const DIFF = ['', 'Легко', 'Середньо', 'Складніше'];
const CODE = { ba: 'barbarian', br: 'bard', cl: 'cleric', dr: 'druid', fi: 'fighter', mo: 'monk', pa: 'paladin', ra: 'ranger', ro: 'rogue', so: 'sorcerer', wa: 'warlock', wi: 'wizard', ar: 'artificer' };

/* Питання: [текст відповіді, бали класам, чому (для результату), підказки підкласів] */
const QZ = [
  { k: 'fight', q: 'Почався бій. Що тобі найцікавіше?', a: [
    ['Рубати ворогів зблизька', 'ba3 fi3 pa3 mo2 cl1', 'б\'ється зблизька, як ти хотів'],
    ['Стріляти здалеку', 'ra4 fi2 ro2 wa1', 'воює здалеку', 'hunter'],
    ['Кидати вогонь і блискавки', 'so3 wi3 wa3 dr1 cl1', 'має руйнівну магію', 'evocation draconic light tempest fiend'],
    ['Лікувати й підсилювати своїх', 'cl4 br3 dr2 pa2', 'допомагає команді', 'life devotion land'],
    ['Плутати ворогів: приспати, обдурити', 'br3 wi3 dr2 wa1 so1', 'заважає ворогам замість просто бити', 'enchantment illusion lore archfey trickery'],
    ['Підкрастися й ударити зі спини', 'ro4 mo2 ra2', 'нападає з тіні', 'assassin shadow']] },
  { k: 'magic', q: 'Скільки тобі треба магії?', a: [
    ['Багато! Заради неї я тут', 'wi3 so3 dr2 cl2 br2 wa2', 'має багато магії', 'land'],
    ['Магія та зброя порівну', 'br2 cl2 wa2 pa2 dr1 ra1', 'поєднує магію та бій', 'war valor moon'],
    ['Зброя головна, магії трохи', 'pa3 ra3 mo1 fi1 ro1', 'б\'ється зброєю і має трохи магії', 'eldritchknight trickster'],
    ['Без магії, дайте меч', 'fi3 ba3 ro3 mo2', 'обходиться без магії']] },
  { k: 'hard', q: 'Наскільки хочеш розбиратися в правилах?', sub: 'Чесно: будь-яка відповідь нормальна.', a: [
    ['Якнайменше, хочу просто грати', 'ba3 fi3 ro2 pa1 wa1', 'простий для першої гри', 'champion'],
    ['Трохи почитаю', 'pa2 ra2 ro2 mo2 cl2 so2 wa2', 'не надто складний'],
    ['Люблю багато варіантів і деталей', 'wi3 dr3 br3 cl1 so1', 'дає багато варіантів', 'battlemaster']] },
  { k: 'tough', q: 'Яким хочеш бути в бою?', a: [
    ['Міцним: мене важко вбити', 'ba3 pa3 fi2 cl2 dr1', 'дуже витривалий', 'moon life'],
    ['Посередині', 'ra2 mo2 cl1 dr1 fi1 br1 wa1', 'і не крихкий, і не повільний'],
    ['Спритним: спершу влучте', 'mo3 ro3 ra2 br1', 'швидкий і спритний', 'shadow'],
    ['Крихким, але дуже небезпечним', 'so3 wi3 wa2 ro1', 'крихкий, зате небезпечний']] },
  { k: 'win', q: 'Яка перемога найприємніша?', a: [
    ['Один величезний удар', 'ro3 pa3 ba2 wa1', 'вміє бити дуже сильно одним ударом', 'assassin vengeance'],
    ['Засипати ворога швидкими ударами', 'mo3 fi3 ra2 ba1', 'б\'є часто', 'open-hand'],
    ['Накрити всіх одразу', 'so3 wi3 dr2 cl1', 'б\'є по багатьох ворогах одразу', 'light evocation tempest'],
    ['Перехитрити, щоб вони й не зрозуміли', 'br3 wi2 ro2 wa2 dr1', 'перемагає хитрістю', 'illusion trickery archfey'],
    ['Витримати все й нікого не втратити', 'cl3 pa3 ba2 fi1', 'береже команду', 'life abjuration']] },
  { k: 'friend', q: 'Твій друг упав у бою. Ти…', a: [
    ['біжу його рятувати', 'cl3 pa2 dr2 br2', 'вміє рятувати друзів', 'life'],
    ['стаю між ним і ворогом', 'pa3 fi3 ba2 mo1', 'може прикрити собою'],
    ['добиваю ворога, поки не пізно', 'ro2 so2 ra2 ba2 wa2 fi1', 'швидко прибирає ворогів'],
    ['відволікаю або зупиняю ворога', 'wi3 br2 mo2 dr2 wa1', 'вміє зупинити ворога', 'enchantment open-hand']] },
  { k: 'out', q: 'А коли немає бою, що цікавіше?', a: [
    ['Балакати, дурити, домовлятися', 'br4 wa2 so2 pa1 ro1', 'добре говорить з людьми', 'archfey lore'],
    ['Крастися, відмикати замки', 'ro4 mo2 ra1', 'майстер скритності', 'thief shadow'],
    ['Розгадувати таємниці', 'wi4 cl1 br1 wa1 dr1', 'багато знає', 'knowledge divination goo'],
    ['Мандрувати, вистежувати, бути в лісі', 'ra4 dr3 ba2', 'свій у дикій природі', 'totem'],
    ['Ламати двері й лякати людей', 'ba3 fi3 so1', 'розв\'язує проблеми силою', 'berserker'],
    ['Допомагати тим, кому погано', 'cl3 pa3 mo1 dr1', 'допомагає іншим', 'life devotion']] },
  { k: 'look', q: 'Який образ тобі найближчий?', a: [
    ['Лицар в обладунках', 'fi3 pa3 cl1', 'схожий на лицаря', 'devotion'],
    ['Дикун із великою сокирою', 'ba5 fi1', 'дикий воїн, як ти уявляв'],
    ['Тінь у каптурі', 'ro4 ra2 wa1 mo1', 'загадкова постать у тіні', 'assassin shadow'],
    ['Мудрець із книгою', 'wi5 cl1', 'вчений, як ти уявляв'],
    ['Святий цілитель', 'cl5 pa2', 'служить світлу', 'life light'],
    ['Друг звірів і дерев', 'dr4 ra3', 'близький до природи', 'beastmaster land'],
    ['Той, хто продав душу', 'wa5 so1', 'має темну угоду', 'fiend'],
    ['Майстер бойових мистецтв', 'mo5 fi1', 'майстер бойових мистецтв'],
    ['Зірка сцени', 'br5 ro1', 'артист, як ти уявляв'],
    ['Народжений із магією в крові', 'so5 wa1', 'має магію від народження', 'draconic wild']] },
  { k: 'weapon', q: 'Що візьмеш у руки?', a: [
    ['Величезну сокиру чи меч', 'ba3 fi3 pa1', 'вміє битися важкою зброєю', 'vengeance'],
    ['Меч і щит', 'fi3 pa3 cl2', 'б\'ється з мечем чи булавою та щитом', 'devotion war'],
    ['Лук', 'ra4 fi2 ro2', 'добре стріляє'],
    ['Кинджал або тонку рапіру', 'ro4 br2', 'любить легку зброю'],
    ['Нічого, вистачить кулаків', 'mo5 ba1', 'б\'ється голіруч', 'open-hand'],
    ['Чарівний посох', 'wi3 so3 dr3 wa2', 'воює магією, а не залізом'],
    ['Музичний інструмент', 'br5', 'чаклує музикою']] },
  { k: 'mood', q: 'Яким буде твій герой?', a: [
    ['Спершу б\'ю, потім думаю', 'ba3 so3 fi2', 'діє рішуче', 'berserker wild'],
    ['Завжди маю план', 'wi3 ro2 ra2 fi1', 'винагороджує за план', 'battlemaster divination'],
    ['Жартун і душа компанії', 'br4 ro2 wa1 so1', 'душа компанії'],
    ['Чесний захисник слабких', 'pa4 cl3 fi1', 'захищає слабких', 'devotion'],
    ['Похмурий одинак із таємницею', 'wa4 ra2 ro2', 'має свою таємницю', 'goo assassin'],
    ['Спокійний і мудрий', 'mo4 dr3 cl2', 'спокійний і мудрий', 'land open-hand']] },
  { k: 'cool', q: 'Яка суперсила найкрутіша?', sub: 'Деякі відкриються не одразу, а на вищих рівнях.', a: [
    ['Перетворитися на ведмедя', 'dr4 ba1', 'стає звіром', 'moon'],
    ['Бігати по стінах і воді', 'mo4', 'з часом бігає по стінах'],
    ['Мати вірного звіра поруч', 'ra4 dr1', 'може мати звіра-напарника', 'beastmaster'],
    ['Повертати людей з того світу', 'cl4', 'з часом повертає до життя', 'life'],
    ['Зникнути в тіні за секунду', 'ro4 mo1', 'ховається посеред бою', 'trickster shadow'],
    ['Спалити все одним рухом', 'so4 wi2 wa1', 'палить усе навколо', 'draconic evocation light'],
    ['Зачарувати короля одним словом', 'br4 wa2', 'чарує словами', 'enchantment archfey'],
    ['Не падати навіть без сил', 'ba4 pa1', 'тримається до останнього'],
    ['Удар, що сяє святим світлом', 'pa4 cl1', 'б\'є святим світлом'],
    ['Зробити за мить удвічі більше', 'fi4', 'може діяти двічі за хід'],
    ['Знати заклинання на кожен випадок', 'wi4 dr1', 'має спел на кожен випадок'],
    ['Дістати силу від темної істоти', 'wa4', 'черпає силу від покровителя', 'fiend goo']] },
  { k: 'race', q: 'Ким будеш на вигляд?', sub: 'Це раса героя. На вибір класу не впливає.', a: [
    ['Звичайною людиною', 'human'], ['Невисоким і міцним бородачем (дварф)', 'dwarf'], ['Витонченим і гостровухим (ельф)', 'elf'],
    ['Наполовину ельфом, наполовину людиною', 'half-elf'], ['Маленьким і везучим (напіврослик)', 'halfling'], ['Маленьким винахідником (гном)', 'gnome'],
    ['Великим з іклами (напіворк)', 'half-orc'], ['Нащадком драконів у лусці', 'dragonborn'], ['З рогами й хвостом (тифлінг)', 'tiefling']] }
];

/* ---------- Відповіді й підрахунок ---------- */
const QKEY = 'grimoire5e.quiz';
let qa = (() => { try { const a = JSON.parse(sessionStorage.getItem(QKEY)); return Array.isArray(a) ? a.slice(0, QZ.length).map(x => Number.isInteger(x) ? x : -1) : []; } catch (e) { return []; } })();
const qSave = () => { try { sessionStorage.setItem(QKEY, JSON.stringify(qa)); } catch (e) { /* приватний режим */ } };
const qAns = k => { const i = QZ.findIndex(q => q.k === k); return qa[i] >= 0 ? QZ[i].a[qa[i]] : null; };
const EASY = ['fighter', 'rogue', 'cleric', 'barbarian', 'paladin', 'ranger', 'warlock', 'sorcerer', 'monk', 'bard', 'druid', 'wizard'];
function quizTop(ans = qa) {
  const S = Object.fromEntries(Object.keys(NC).filter(k => k !== 'artificer').map(k => [k, { k, n: 0, why: [], sub: {} }]));
  QZ.forEach((q, i) => {
    const a = ans[i] >= 0 && q.k !== 'race' && q.a[ans[i]]; if (!a) return;
    for (const w of a[1].split(' ')) { const s = S[CODE[w.slice(0, 2)]], n = +w.slice(2); s.n += n; if (n > 1) s.why.push([n, a[2]]); }
    for (const x of (a[3] || '').split(' ')) if (x) { const s = S[SRD.sub[x].cls]; s.sub[x] = (s.sub[x] || 0) + 1; }
  });
  return Object.values(S).sort((a, b) => b.n - a.n || EASY.indexOf(a.k) - EASY.indexOf(b.k)).map(s => ({
    k: s.k, n: s.n, why: s.why.sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]),
    sub: Object.entries(s.sub).sort((a, b) => b[1] - a[1] || (b[0] === NC[s.k].sub) - (a[0] === NC[s.k].sub))[0]?.[0] || NC[s.k].sub
  }));
}

/* ---------- Готовий герой 1 рівня ---------- */
const RACE4 = { barbarian: 'half-orc', bard: 'half-elf', cleric: 'hill-dwarf', druid: 'wood-elf', fighter: 'human', monk: 'wood-elf', paladin: 'human', ranger: 'wood-elf', rogue: 'lightfoot', sorcerer: 'dragonborn', warlock: 'tiefling', wizard: 'high-elf', artificer: 'rock-gnome' };
/* Різновид раси, який краще пасує класу */
const subRace = (r, cls) => ({ dwarf: ['barbarian', 'fighter', 'paladin'].includes(cls) ? 'mountain-dwarf' : 'hill-dwarf', elf: cls === 'wizard' || cls === 'fighter' ? 'high-elf' : ['bard', 'sorcerer', 'warlock', 'paladin'].includes(cls) ? 'drow' : 'wood-elf',
  halfling: ['bard', 'sorcerer', 'warlock', 'paladin', 'rogue'].includes(cls) ? 'lightfoot' : 'stout', gnome: ['rogue', 'ranger', 'monk', 'bard'].includes(cls) ? 'forest-gnome' : 'rock-gnome' })[r] || r;
const BG4 = { barbarian: 'outlander', bard: 'entertainer', cleric: 'acolyte', druid: 'hermit', fighter: 'soldier', monk: 'hermit', paladin: 'noble', ranger: 'outlander', rogue: 'criminal', sorcerer: 'charlatan', warlock: 'charlatan', wizard: 'sage', artificer: 'guild-artisan' };
const GEAR = {
  barbarian: { w: 'greataxe handaxe javelin' }, bard: { w: 'rapier dagger', a: 'leather' }, cleric: { w: 'mace light-crossbow', a: 'scale', s: 1 }, druid: { w: 'scimitar', a: 'leather', s: 1 },
  fighter: { w: 'longsword light-crossbow', a: 'chain-mail', s: 1, st: 'Оборона' }, monk: { w: 'shortsword dart' }, paladin: { w: 'longsword javelin', a: 'chain-mail', s: 1 }, ranger: { w: 'longbow shortsword', a: 'leather' },
  rogue: { w: 'rapier shortbow dagger', a: 'leather' }, sorcerer: { w: 'light-crossbow dagger' }, warlock: { w: 'light-crossbow dagger', a: 'leather' }, wizard: { w: 'quarterstaff' }, artificer: { w: 'light-crossbow quarterstaff', a: 'scale', s: 1 }
};
const START = {
  bard: 'vicious-mockery minor-illusion mage-hand healing-word sleep charm-person faerie-fire', cleric: 'sacred-flame guidance thaumaturgy light spare-the-dying healing-word bless guiding-bolt cure-wounds shield-of-faith sanctuary command',
  druid: 'produce-flame guidance druidcraft healing-word entangle goodberry faerie-fire thunderwave', sorcerer: 'fire-bolt ray-of-frost light prestidigitation mage-hand magic-missile shield sleep',
  warlock: 'eldritch-blast minor-illusion hex armor-of-agathys', wizard: 'fire-bolt mage-hand light magic-missile shield sleep mage-armor detect-magic find-familiar',
  artificer: 'fire-bolt mending message cure-wounds grease faerie-fire'
};
const SMALL = { greataxe: 'battleaxe', greatsword: 'longsword', longbow: 'shortbow', maul: 'warhammer' }; // важка зброя незручна малим расам
/* o — вибір із «Створити героя»: { race, gear, sp }. Тоді відповіді довгого опитника не враховуються */
function hero(cls, sub, name = '', o = null) {
  const c = clean({ chars: [{ id: uid(), name: name || 'Герой', cls, sub, level: 1, method: 'std', ab: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 }, bg: BG4[cls] }] }).chars[0];
  const ans = k => !o && qAns(k)?.[1], look = ans('race'), weapon = ans('weapon') || '', fight = ans('fight') || '';
  applyBest(c);
  c.race = o?.race || (look ? subRace(look, cls) : RACE4[cls]);
  const R = raceOf(c); let g = { ...(o?.gear || GEAR[cls]) }; if (g.ab) g.ab.split(' ').forEach((a, i) => c.ab[a] = STD[i]);
  if (cls === 'fighter' && (weapon.startsWith('ra') || !weapon && fight.startsWith('ra'))) { // стрілець
    g = { w: 'longbow shortsword', a: 'leather', st: 'Стрільба' }; ['dex', 'con', 'wis', 'str', 'cha', 'int'].forEach((a, i) => c.ab[a] = STD[i]);
  } else if (weapon.startsWith('ba') && (cls === 'fighter' || cls === 'paladin')) g = { ...g, w: 'greatsword ' + g.w.split(' ')[1], s: 0, st: g.st && 'Бій великою зброєю' };
  if (['life', 'nature', 'tempest', 'war'].includes(c.sub)) g.a = 'chain-mail'; // ці домени вміють носити важкий обладунок
  const little = ['halfling', 'gnome'].includes(baseR(c.race));
  c.weps = g.w.split(' ').map(id => ({ id: little && SMALL[id] || id, b: 0 })); c.armor = g.a || ''; c.shield = !!g.s; if (g.st) c.opts.style = [g.st];
  if (R.any) c.rch = [...SRD.cls[cls].best[0]].filter(a => !R.ab[a]).slice(0, R.any);
  const au = autoSk(c), L = [...SRD.cls[cls].best[1], ...SRD.cls[cls].skills]; // навички класу, потім вільні від раси
  c.skills = [...new Set(L)].filter(k => !au.includes(k)).slice(0, SRD.cls[cls].skillN);
  for (const k of ['perception', 'persuasion', 'insight', 'stealth', 'investigation', 'survival']) if (c.skills.length < skillMax(c) && !au.includes(k) && !c.skills.includes(k)) c.skills.push(k);
  const auto = autoS(c);
  for (const id of [...(o?.sp || []), ...(START[cls] || '').split(' ')]) if (id && !auto.includes(id) && !c.spells[id]) {
    c.spells[id] = { prep: true, free: false };
    const over = limits(c).filter(l => l.have > l.max);
    if (over.some(l => l.t !== 'Підготовлені' || cls !== 'wizard')) delete c.spells[id]; else if (over.length) c.spells[id].prep = false;
  }
  if (c.race === 'high-elf') c.spells[['light', 'mage-hand', 'prestidigitation', 'message'].find(i => !c.spells[i] && !auto.includes(i))] = { prep: false, free: true };
  return c;
}

/* ---------- Пояснення ---------- */
const TOPIC = {
  what: ['Що таке D&D', 'За одну хвилину', `Це гра, у якій ви разом розповідаєте пригоду. Один із вас — Майстер: він описує світ, грає за ворогів і всіх зустрічних. Решта грає за героїв, кожен за свого.¶**Як усе відбувається.** Майстер каже, що ви бачите. Ти кажеш, що робить твій герой. Якщо може не вийти, кидаєш кубик.¶**Перемоги тут немає.** Ви граєте разом, а не одне проти одного. Мета — цікава історія.¶**Правила вчити не треба.** Просто кажи, що хочеш зробити, а Майстер підкаже, що кидати.`],
  dice: ['Кубики й d20', 'Головний кидок гри', `d20 — це кубик на 20 граней, d6 — на 6. Запис 2d6+3 означає: кинь два d6, склади й додай 3.¶**Майже все вирішує d20.** Кидаєш його, додаєш своє число і порівнюєш зі складністю. Вийшло стільки ж або більше — вдалося.¶**Три види кидків:**¶- **Перевірка** — щось зробити: видертися, збрехати, помітити¶- **Атака** — влучити у ворога. Треба набрати не менше за його КБ¶- **Рятунок** — уникнути біди: отрути, вогню, чарів¶**Перевага:** кидаєш d20 двічі й береш більше. **Перешкода:** двічі й береш менше.¶**В атаці 20** — критичний удар: кісток шкоди вдвічі більше. **1** — завжди промах.`],
  sheet: ['Що означають числа героя', 'КБ, хіти й характеристики', `**Хіти** — скільки шкоди витримаєш. На 0 герой падає, але друзі ще можуть врятувати.¶**КБ** (клас броні) — наскільки важко в тебе влучити.¶**Ініціатива** — хто в бою ходить раніше.¶**Шість характеристик:**¶- **Сила** — бити, піднімати, ламати¶- **Спритність** — стріляти, ухилятися, крастися¶- **Статура** — витривалість і хіти¶- **Інтелект** — знання й кмітливість¶- **Мудрість** — уважність та інтуїція¶- **Харизма** — переконати, збрехати, налякати¶Для гри важливе маленьке число поруч, наприклад **+3**. Саме його додаєш до кидка. Програма рахує все сама.`],
  turn: ['Що робити у свій хід', 'Бій крок за кроком', `У бою всі ходять по черзі. У свій хід можеш:¶- **Пройти** свою швидкість, зазвичай 30 футів. Можна частинами, до і після удару¶- Зробити **одну дію**¶- Зробити **одну бонусну дію**, якщо маєш уміння чи спел, який її дає¶**Що може бути дією:** атакувати, накласти спел, пробігти ще раз (ривок), відійти без удару в спину, ухилятися, допомогти другові, сховатися, випити зілля.¶**Реакція** — раз на раунд навіть у чужий хід. Найчастіше це удар по ворогові, який від тебе тікає.¶**Розгубився?** Підійди до найближчого ворога та вдар. Це завжди нормальний хід.`],
  class: ['Клас, підклас, раса, рівень', 'З чого складається герой', `**Клас** — це професія героя: воїн, маг, розбійник. Від нього залежить майже все, що ти вмієш.¶**Підклас** — спеціалізація всередині класу. Наприклад, маг може стати майстром ілюзій або вогню. Обирається на 1, 2 або 3 рівні, залежно від класу.¶**Раса** — ким герой народився: людина, ельф, дварф. Дає невеликі бонуси й вигляд.¶**Передісторія** — ким був до пригод: солдат, злочинець, мудрець. Дає дві навички.¶**Рівень** — наскільки герой досвідчений, від 1 до 20. Новачки починають з 1. З рівнем більшає хітів і вмінь.`],
  magic: ['Як працює магія', 'Замовляння, круги, слоти', `**Спел** — це заклинання.¶**Замовляння** — прості спели. Накладай скільки завгодно.¶**Круг** — сила спелу, від 1 до 9. Круг і рівень героя — різні речі: спели 2 круга з'являються зазвичай на 3 рівні.¶**Слот** — «заряд» для спелу. Наклав спел 1 круга — витратив один слот 1 круга або вищого. Після довгого відпочинку слоти повертаються.¶**Концентрація** — деякі спели треба тримати. Одночасно лише один такий, і від удару можна його втратити.¶**Рятунок від спелу** кидає ворог, а не ти. Його складність написана в тебе як Сл.¶У програмі слоти — це кружечки: натиснув, і слот витрачено.`],
  rest: ['Відпочинок і смерть', 'Як відновитися й що буває на 0 хітів', `**Короткий відпочинок** — близько години. Можна трохи підлікуватися, і деякі вміння повертаються.¶**Довгий відпочинок** — 8 годин, як сон. Повертаються всі хіти, слоти й майже всі вміння.¶**На 0 хітів** герой непритомний. Щоходу кидаєш d20: 10 і більше — успіх, менше — провал. Три успіхи — вижив, три провали — загинув.¶Будь-яке лікування одразу піднімає на ноги, тому друзі мають час.`],
  first: ['Поради на першу гру', 'Щоб не хвилюватися', `- Візьми кубики та цю програму з героєм. Більше нічого не треба¶- Кажи словами, що робиш: «Я ховаюся за бочкою». Правила підберете разом¶- Не знаєш, що можна, — запитай Майстра¶- Придумай герою одну мрію й один страх. Цього вистачить, щоб його грати¶- Говорити смішним голосом не обов'язково¶- Помилятися нормально, часто від цього найвеселіше¶- Дай іншим теж побути в центрі уваги`]
};

/* ---------- Екрани ---------- */
const diffH = n => `<span class="tag big d${n}">Складність: ${DIFF[n].toLowerCase()}</span>`;
const classCard = k => { const n = NC[k]; return `<details class="ab2 nc"><summary><span><b>${CLS[k]}</b><em>${n.who}</em><small>${n.role} · ${DIFF[n.diff].toLowerCase()}</small></span></summary>${classInfo(k)}<p><button class="btn" data-a="go" data-v="#/new/hero/${k}">Створити такого героя</button> <button class="btn" data-a="go" data-v="#/ref/class/${k}">Усі вміння</button></p></details>`; };
const classInfo = k => `<p>${NC[k].play}</p><p><b>Добре:</b> ${NC[k].plus.toLowerCase()}.<br><b>Зваж:</b> ${NC[k].minus.toLowerCase()}.</p>`;
/* Коротко про зібраного героя: числа, спорядження, спели */
function heroSum(c) {
  const A = armorOf(c), top = ABS.filter(a => abF(c, a) >= 14).sort((a, b) => abF(c, b) - abF(c, a)), sp = [...new Set([...Object.keys(c.spells), ...autoS(c)])].map(getS).filter(Boolean);
  return sec('Що він має', `<div class="stat"><div>Хіти<b>${hp(c)}</b></div><div>КБ<b>${acOf(c).n}</b></div><div>Швидкість<b>${speedOf(c)} фт</b>${toM(speedOf(c))} м</div></div><dl><dt>Сильні сторони</dt><dd>${top.map(a => AB[a]).join(', ')}</dd><dt>Навички</dt><dd>${skillsOf(c).map(s => SKILL[s][0]).join(', ')}</dd><dt>Зброя</dt><dd>${c.weps.map(w => getW(w.id).uk).join(', ')}</dd><dt>Захист</dt><dd>${A ? A.uk : 'без обладунку'}${c.shield ? ', щит' : ''}</dd><dt>Передісторія</dt><dd>${SRD.bgs[c.bg].uk}</dd><dt>Підклас</dt><dd>${subT(c)}</dd></dl>`)
      + (sp.length ? sec(c.level > 1 ? `Спели: ${sp.length}` : 'Стартові спели', sp.sort((a, b) => a.lvl - b.lvl).map(s => `<p class="ft"><b>${s.uk}</b> <small>${s.lvl ? s.lvl + ' круг' : 'замовляння'}</small></p>`).join('')) : '');
}
const NEWV = {
  home() {
    head('Новачкам');
    const some = qa.some(x => x != null), full = qa.length >= QZ.length;
    $('#main').innerHTML = mkBtn('Перша гра? Почни звідси: 5 питань, і герой твій') + `<section class="hello"><h2>Довгий опитник</h2><p>Дай відповідь на ${QZ.length} простих питань, і програма запропонує трьох героїв на вибір. Знати правила не треба.</p><button class="btn w" data-a="qstart">${some ? 'Пройти заново' : 'Підібрати героя'}</button>${some ? `<button class="btn w" data-a="go" data-v="#/new/${full ? 'result' : 'quiz/' + qa.length}">${full ? 'Мій результат' : 'Продовжити опитник'}</button>` : ''}</section><a class="pickrow" style="margin-bottom:14px" href="#/heroes"><b>Готові герої</b><small>Не хочеш опитника? Обери когось із ${HERO.length} готових</small></a>`
      + `<h2>Пояснення простими словами</h2>${Object.entries(TOPIC).map(([k, t]) => `<a class="pickrow" href="#/new/topic/${k}"><b>${t[0]}</b><small>${t[1]}</small></a>`).join('')}`
      + `<h2 style="margin-top:18px">Класи коротко</h2><p class="mut">Від простіших до складніших.</p>${Object.keys(NC).sort((a, b) => NC[a].diff - NC[b].diff).map(classCard).join('')}`;
  },
  quiz(n) {
    n = int(n, 0, QZ.length - 1, 0); if (n > qa.length) return replace('#/new/quiz/' + qa.length);
    const q = QZ[n];
    head('Підбір героя', 1);
    $('#main').innerHTML = `<p class="mut" style="margin:0 0 4px">Питання ${n + 1} з ${QZ.length}</p><div class="meter big"><i style="width:${(n + 1) / QZ.length * 100}%"></i></div><h2 class="qq">${q.q}</h2>${q.sub ? `<p class="mut">${q.sub}</p>` : ''}${q.a.map((a, i) => `<button type="button" class="pickrow ans ${qa[n] === i ? 'on' : ''}" aria-pressed="${qa[n] === i}" data-a="qpick" data-v="${n}:${i}"><b>${a[0]}</b></button>`).join('')}<button type="button" class="btn w" data-a="qpick" data-v="${n}:-1">Не знаю, далі</button>`;
  },
  result() {
    if (qa.length < QZ.length) return replace('#/new/quiz/' + qa.length);
    const top = quizTop().slice(0, 3), T = ['Підходить найбільше', 'Теж підходить', 'І цей норм'], none = !top[0].n;
    head('Твої герої', 1);
    $('#main').innerHTML = `<p>${none ? 'Ти нічого не обрав, тому ось три класи, з яких найлегше почати.' : 'Обирай того, хто сподобався. Перший не обов\'язково найкращий.'}</p>${top.map((t, i) => {
      const n = NC[t.k];
      return `<section class="res3 r${i}"><small class="rank">${none ? 'Легко почати' : T[i]}</small><h2>${CLS[t.k]}</h2><p><b>${n.who}.</b> ${n.play}</p>${t.why.length ? `<h3>Чому він</h3><ul>${t.why.map(w => `<li>${w}</li>`).join('')}</ul>` : ''}<p><b>Добре:</b> ${n.plus.toLowerCase()}.<br><b>Зваж:</b> ${n.minus.toLowerCase()}.</p><p class="mut">Підклас для тебе: ${SUB[t.sub]}${subLvl(t.k) > 1 ? ` (з ${subLvl(t.k)} рівня)` : ''}. ${SRD.sub[t.sub].sum}.</p><p>${diffH(n.diff)}</p><button class="btn w ${i ? '' : 'p'}" data-a="go" data-v="#/new/hero/${t.k}/${t.sub}">Хочу такого</button></section>`;
    }).join('')}<button class="btn w" data-a="qstart">Пройти заново</button>`;
  },
  hero(k, sub) {
    if (!Object.hasOwn(NC, k)) return go('#/new');
    if (SRD.sub[sub]?.cls !== k) sub = quizTop().find(t => t.k === k).sub;
    const c = hero(k, sub);
    head('Твій герой', 1);
    $('#main').innerHTML = `<section><h2>${CLS[k]}, ${raceOf(c).uk.toLowerCase()}</h2><label class="f">Як його звати?<input id="hn" maxlength="60" placeholder="Ім'я героя" autocomplete="off"></label><button class="btn p w" data-a="mkHero" data-v="${k}:${sub}">Створити героя</button><p class="mut" style="margin-bottom:0">Усе вже підібрано для 1 рівня. Потім можна змінити будь-що.</p></section>`
      + heroSum(c)
      + sec('Як грати', `<p style="margin:0">${NC[k].play}</p>`);
  },
  topic(k) {
    const t = TOPIC[k]; if (!t) return go('#/new');
    const K = Object.keys(TOPIC), nx = K[K.indexOf(k) + 1];
    head(t[0], 1);
    $('#main').innerHTML = `<section>${md(t[2].replace(/¶/g, '\n'))}</section>${nx ? `<button class="btn p w" data-a="go" data-v="#/new/topic/${nx}">Далі: ${TOPIC[nx][0]}</button>` : '<button class="btn p w" data-a="go" data-v="#/new">Готово</button>'}`;
  }
};
const newV = (p, ...a) => (p && Object.hasOwn(NEWV, p) ? NEWV[p] : NEWV.home)(...a);
const NEWA = {
  qstart() { qa = []; qSave(); go('#/new/quiz/0'); },
  qpick(v) { const [n, i] = v.split(':').map(Number); qa[n] = i; qSave(); go(n + 1 < QZ.length ? '#/new/quiz/' + (n + 1) : '#/new/result'); },
  mkHero(v) {
    const [k, sub] = v.split(':'), name = $('#hn').value.trim();
    if (!name) { $('#hn').focus(); return toast('Впиши ім\'я героя'); }
    const c = hero(k, sub, name); db.chars.push(c); ctab = 'fight'; save(); toast('Героя створено!'); replace('#/char/' + c.id);
  }
};
