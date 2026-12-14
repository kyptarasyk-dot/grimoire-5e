'use strict';
/* Архів магічних предметів і генератор луту */

const IT = { w: 'Зброя', a: 'Обладунок', am: 'Набої', o: 'Дивовижний предмет', p: 'Зілля', c: 'Сувій', r: 'Перстень', v: 'Паличка', s: 'Посох', d: 'Жезл' };
const RAR = { c: 'Звичайний', u: 'Незвичайний', r: 'Рідкісний', v: 'Дуже рідкісний', l: 'Легендарний', a: 'Артефакт' };
const RARO = 'curvla', PRICE = { c: '50–100 зм', u: '100–500 зм', r: '500–5 000 зм', v: '5 000–50 000 зм', l: 'від 50 000 зм', a: 'безцінний' };
const ITEM = Object.fromEntries(SRD.items.map(i => [i.id, i]));
/* Речі, які прикидаються іншими: що побачать гравці */
const FAKE = { 'bag-of-devouring': 'Торба зберігання', 'dust-of-sneezing-and-choking': 'Пил зникнення', 'potion-of-poison': 'Зілля лікування' };
const NOGEN = ['deck-of-many-things', 'orb-of-dragonkind', 'sphere-of-annihilation', 'talisman-of-the-sphere', 'teeth-of-dahlver-nar', 'mighty-servant', 'baba-yagas-mortar']; // лише вручну з архіву

/* ---------- Група гравців ---------- */
const PARTY = { ...CLS, archer: 'Воїн-лучник' };
const KL = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k])); KL.archer = 'fi';
const PREFW = { // зброя, якою клас справді користується
  barbarian: 'greataxe battleaxe handaxe greatsword warhammer maul trident javelin', bard: 'rapier shortsword dagger hand-crossbow', cleric: 'mace quarterstaff spear light-crossbow', druid: 'quarterstaff scimitar sickle spear dagger',
  fighter: 'longsword greatsword battleaxe greataxe warhammer halberd glaive maul morningstar flail trident javelin', archer: 'longbow shortbow heavy-crossbow hand-crossbow rapier shortsword scimitar dagger', monk: 'quarterstaff shortsword spear dagger dart',
  paladin: 'longsword greatsword warhammer mace battleaxe morningstar javelin', ranger: 'longbow shortbow shortsword scimitar rapier longsword', rogue: 'rapier shortsword dagger shortbow hand-crossbow', sorcerer: 'dagger quarterstaff light-crossbow', warlock: 'dagger quarterstaff light-crossbow spear', wizard: 'dagger quarterstaff light-crossbow', artificer: 'light-crossbow quarterstaff warhammer dagger spear handaxe'
};
const PREFA = { barbarian: 'ms', bard: 'l', cleric: 'ms', druid: 'ls', fighter: 'hs', archer: 'lm', monk: '', paladin: 'hs', ranger: 'lm', rogue: 'l', sorcerer: '', warlock: 'l', wizard: '', artificer: 'ms' };
const WG = { sword: 'longsword greatsword shortsword rapier scimitar', slash: 'longsword greatsword scimitar', axe: 'battleaxe greataxe handaxe', bow: 'longbow shortbow light-crossbow heavy-crossbow hand-crossbow', any: 'longsword greatsword shortsword rapier scimitar battleaxe greataxe handaxe warhammer maul mace morningstar flail halberd glaive spear quarterstaff dagger longbow shortbow light-crossbow heavy-crossbow hand-crossbow' };
const AG = { any: 'lmh', medheavy: 'mh', light: 'l', medium: 'm', heavy: 'h', shield: 's' };
const wOf = who => who.filter(x => x.startsWith('w:')).flatMap(x => (WG[x.slice(2)] || x.slice(2)).split(' '));
const aOf = who => who.filter(x => x.startsWith('a:')).map(x => AG[x.slice(2)]).join('');
/* Чи пасує предмет класу */
function fits(it, k) {
  if (it.who[0] === '*') return true;
  const w = wOf(it.who), a = aOf(it.who);
  if (it.att.length && !it.att.includes(KL[k]) && !(k === 'artificer' && it.att.includes('wi'))) return false;
  if (w.length) return PREFW[k].split(' ').some(x => w.includes(x));
  if (a) return [...PREFA[k]].some(x => a.includes(x)) && !(k === 'druid' && it.who[0] === 'a:medheavy');
  return it.who.includes(KL[k]) || k === 'artificer' && it.who.includes('wi');
}

/* ---------- Випадковість ---------- */
const rnd = n => Math.floor(Math.random() * n), one = L => L[rnd(L.length)], chance = p => Math.random() < p;
function wpick(L, w) { const W = L.map(w), s = W.reduce((a, b) => a + b, 0); if (!(s > 0)) return null; let x = Math.random() * s; for (let i = 0; i < L.length; i++) if ((x -= W[i]) < 0) return L[i]; return L.at(-1); }
const nice = n => { const k = n < 20 ? 1 : n < 100 ? 5 : n < 1000 ? 10 : n < 10000 ? 100 : 1000; return Math.max(1, Math.round(n / k) * k); };
const uaN = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

/* ---------- Рівні й щедрість ---------- */
const TIER = { 1: ['1–4', 'Початківці'], 2: ['5–10', 'Герої краю'], 3: ['11–16', 'Відомі всім'], 4: ['17–20', 'Легенди'] };
const GOLD = { 1: [5, 400], 2: [90, 5000], 3: [900, 40000], 4: [8000, 300000] }; // від кишені до скарбу боса
const RW = { 1: { c: 50, u: 45, r: 5, v: 0, l: 0 }, 2: { c: 25, u: 50, r: 23, v: 2, l: 0 }, 3: { c: 5, u: 25, r: 45, v: 23, l: 2 }, 4: { c: 2, u: 10, r: 30, v: 42, l: 16 } };
const ITEMS_N = [0, .15, .3, .5, .8, 1.2, 1.7, 2.3, 3, 3.8, 5];
const AMT = { 2: ['Кишені ворога', 'Дрібниці з одного-двох убитих'], 5: ['Схованка', 'Скриня чи тайник'], 9: ['Скарб боса', 'Винагорода за великий бій'] };
const amtName = s => s <= 3 ? 'Кишені ворога' : s <= 7 ? 'Схованка' : 'Скарб боса';
const goldOf = (t, s, L) => { const [a, b] = GOLD[t]; return a * Math.pow(b / a, (s - 1) / 8) * L.gold; };
const GEMV = [[10, 'бірюза;малахіт;смугастий агат;лазурит;гематит;тигрове око'], [50, 'онікс;місячний камінь;сердолік;халцедон;цитрин;яшма'], [100, 'бурштин;аметист;гранат;нефрит;біла перлина;корал'], [500, 'аквамарин;топаз;чорна перлина;перидот'], [1000, 'смарагд;вогняний опал;синій сапфір;зірчастий рубін'], [5000, 'діамант;чорний сапфір;великий рубін']];

/* ---------- Локації ----------
   gold/magic — щедрість, coin — частка монетами, w — які предмети частіші, like — улюблені предмети,
   art — коштовності, goods — звичайні речі [назва, ціна зм], odd — дрібнички із зачіпкою для історії */
const LOC = {
  gang: { n: 'Злочинне угруповання', d: 'Крадене, отрути, таємні листи', gold: 1.2, magic: 1, coin: .6, w: { w: 1.3, p: 1.3 }, like: 'potion-of-poison dagger-of-venom hat-of-disguise cloak-of-elvenkind boots-of-elvenkind gloves-of-swimming-and-climbing potion-of-climbing chime-of-opening slippers-of-spider-climbing',
    art: ['Крадений перстень із чужим гербом', 'Золотий кишеньковий годинник', 'Срібний портсигар', 'Намисто в зав\'язаній хустці', 'Ікла зі щирого золота', 'Колода карт зі срібним краєм'],
    goods: [['Злодійські інструменти', 25], ['Набір для грального шахрайства', 1], ['Флакон простої отрути', 100], ['Набір для підробки паперів', 15], ['Темний плащ із каптуром', 5], ['Кайдани з ключем', 2], ['Мотузка з гаком', 3], ['Три чужі гаманці', 2]],
    odd: ['Список боржників. Одне ім\'я вам знайоме', 'Лист із погрозами без підпису', 'Ключ із биркою «склад 7»', 'Половина монети. Друга в когось іншого', 'Карта каналізації з червоним хрестиком', 'Фальшива печатка міської варти', 'Портрет одного з героїв і сума під ним', 'Записка: «Сьогодні опівночі, без зброї»', 'Чек на винайм убивці, уже сплачений'] },
  beast: { n: 'Гніздо монстрів', d: 'Речі загиблих шукачів пригод, кістки, шкури', gold: .6, magic: 1.1, coin: .45, w: { w: 1.3, a: 1.5, p: 1.2, c: .6 }, like: 'potion-of-healing javelin-of-lightning bag-of-tricks potion-of-animal-friendship ring-of-animal-influence elven-chain mithral-armor',
    art: ['Погризений срібний ланцюжок', 'Перстень на кістяному пальці', 'Шолом із золотою облямівкою, пробитий іклом', 'Кубок із слідами зубів', 'Брошка, прилипла до павутини'],
    goods: [['Ціла шкура великого звіра', 5], ['Ікла й пазурі на продаж', 3], ['Рюкзак мандрівника', 2], ['Спорядження лазальника', 25], ['Аптечка лікаря', 5], ['Іржавий, але цілий ліхтар', 5], ['Отруйна залоза у банці', 20], ['Сухий пайок на 5 днів', 3]],
    odd: ['Щоденник. Останній запис обривається на півслові', 'Дитячий черевик', 'Яйце, тепле на дотик', 'Жетон гільдії шукачів пригод', 'Нашийник з ім\'ям «Сніжок»', 'Весільна обручка з гравіюванням', 'Мапа, де це гніздо позначене як «безпечне місце»', 'Кістка з видряпаними рисочками: хтось рахував дні', 'Камінець, який монстр явно беріг'] },
  tomb: { n: 'Гробниця', d: 'Старі монети, реліквії, прокляття', gold: 1.1, magic: 1.2, coin: .35, w: { a: 1.3, w: 1.2, r: 1.5, p: .4 }, like: 'sword-of-life-stealing mace-of-disruption staff-of-withering armor-of-vulnerability berserker-axe scarab-of-protection oil-of-etherealness sword-of-wounding ring-of-mind-shielding periapt-of-wound-closure',
    art: ['Поховальна маска з тонкого золота', 'Срібні монети, що лежали на очах', 'Урна з різьбленими битвами', 'Діадема забутої королеви', 'Нефритова статуетка сторожа', 'Золотий скарабей', 'Ритуальна чаша'],
    goods: [['Старовинні пахощі', 10], ['Бронзове дзеркало', 5], ['Сувій із генеалогією', 10], ['Ритуальний кинджал', 5], ['Вишитий саван', 8], ['Глиняні воїни, п\'ять штук', 15], ['Свічки, що не псуються', 3]],
    odd: ['Табличка: «Не читай уголос»', 'Чотки, у яких бракує однієї намистини', 'Лист до нащадків. Печатка ціла', 'Кільце, яке не налазить нікому з живих', 'Маленька труна. Порожня', 'Портрет, схожий на одного з героїв', 'Ключ від дверей, яких тут немає', 'Свіжа квітка на столітній плиті', 'Список похованих. Одне ім\'я закреслене'] },
  tower: { n: 'Вежа мага', d: 'Сувої, зілля, книги, дива', gold: .9, magic: 1.5, coin: .3, w: { c: 3, v: 2, s: 2, p: 1.5, d: 1.5, w: .4, a: .4 }, like: 'pearl-of-power wand-of-the-war-mage robe-of-useful-items headband-of-intellect ring-of-spell-storing bag-of-holding broom-of-flying crystal-ball helm-of-comprehending-languages deck-of-illusions',
    art: ['Срібна модель небесних сфер', 'Кришталевий глобус невідомого світу', 'Перо фенікса в оправі', 'Золота астролябія', 'Шахи з рухомими фігурами', 'Чорнильниця з цільного аметиста'],
    goods: [['Книга з історії магії', 25], ['Чорнило й пергамент для сувоїв', 15], ['Набір алхіміка', 50], ['Торбинка з компонентами', 25], ['Лінза й пінцети', 10], ['Порожня книга заклинань', 50], ['Банки з підписаними зразками', 12], ['Перли для «Розпізнання»', 100]],
    odd: ['Жаба в банці. Вона намагається щось сказати', 'Мапа зір, де бракує однієї', 'Лист від учня: «Вчителю, воно знову відчинилося»', 'Годинник, що йде назад', 'Шкарпетка, завжди тепла', 'Рецепт зілля. Останній рядок згорів', 'Камінь, який ледь чутно гуде біля магії', 'Щоденник мага. Завтрашній день уже записаний', 'Дзеркальце, що показує кімнату без вас'] },
  temple: { n: 'Храм', d: 'Реліквії, пожертви, лікування', gold: 1, magic: 1.1, coin: .4, w: { p: 1.8, c: 1.3, w: .7 }, like: 'potion-of-healing necklace-of-prayer-beads staff-of-healing periapt-of-health mace-of-disruption restorative-ointment candle-of-invocation amulet-of-health periapt-of-proof-against-poison',
    art: ['Золота чаша для жертви', 'Срібний священний символ', 'Вівтарна статуетка', 'Молитовник у коштовній оправі', 'Кадило зі срібла', 'Вітражна ікона'],
    goods: [['Свята вода, флакон', 25], ['Аптечка лікаря', 5], ['Ладан і свічки', 5], ['Святкові шати', 15], ['Священний символ із дерева', 5], ['Набір травника', 5], ['Скринька для пожертв', 3]],
    odd: ['Сповідь, записана тайкома', 'Дитячий малюнок божества', 'Список парафіян. Троє зникли цього місяця', 'Кістка святого. Бирка: «копія»', 'Записка у скриньці: «Пробачте мені за міст»', 'Молитва незнайомою мовою', 'Дзвіночок без язичка. Інколи він дзвенить', 'Сльоза зі скла, завжди волога', 'Запрошення на службу, якої немає в календарі'] },
  camp: { n: 'Військовий табір', d: 'Зброя, обладунки, накази', gold: .9, magic: 1, coin: .7, w: { w: 2, a: 2, am: 2.5, c: .5, v: .5 }, like: 'weapon armor ammunition adamantine-armor efficient-quiver potion-of-heroism horn-of-blasting cloak-of-protection bracers-of-archery potion-of-giant-strength',
    art: ['Медаль за хоробрість', 'Командирський кинджал із гравіюванням', 'Срібний штабний кубок', 'Прапор, шитий золотою ниткою', 'Перстень-печатка офіцера'],
    goods: [['20 стріл або болтів', 1], ['Щит із чужим гербом', 10], ['Намет на двох', 2], ['Намордник і сідло', 10], ['Підзорна труба', 1000], ['Точильний набір', 1], ['Аптечка лікаря', 5], ['Мундир офіцера', 15], ['Барило пива', 2]],
    odd: ['Наказ, де назва села закреслена', 'Лист додому, не надісланий', 'Мапа з позначками ваших стоянок', 'Список дезертирів', 'Гральні кості, трохи підпиляні', 'Шифр і половина ключа до нього', 'Свисток, який чують лише собаки', 'Угода про перемир\'я. Без підпису', 'Подяка від командира вже мертвому солдатові'] },
  dragon: { n: 'Лігво дракона', d: 'Гори золота й давні скарби', gold: 2, magic: 1.4, coin: .6, w: { w: 1.4, a: 1.5, p: .7 }, like: 'dragon-slayer dragon-scale-mail flame-tongue frost-brand ring-of-resistance armor-of-resistance potion-of-resistance arrow-of-slaying',
    art: ['Корона малого королівства', 'Золота арфа', 'Меч для парадів у самоцвітах', 'Обгорілий трон зі срібла', 'Статуя в повний зріст, трохи сплавлена', 'Скриня порцеляни, ціла', 'Картина відомого майстра'],
    goods: [['Луска дракона', 50], ['Розплавлений зливок срібла', 25], ['Бочка старого вина', 20], ['Гобелен, обсмалений з краю', 25], ['Сідло невідомого розміру', 15], ['Щит лицаря, що не повернувся', 10]],
    odd: ['Перелік скарбів, складений самим драконом', 'Вибачення селища і дата наступної данини', 'Дитяча монетка, покладена окремо', 'Скринька, яку дракон так і не зміг відчинити', 'Портрет дракона в людській подобі', 'Лист від іншого дракона', 'Шкаралупа яйця. Свіжа', 'Іменні запонки того, хто вас сюди послав', 'Шаховий стіл. Партія не закінчена'] },
  ship: { n: 'Піратський корабель', d: 'Контрабанда, мапи, морські дива', gold: 1.2, magic: 1, coin: .6, w: { o: 1.2, w: 1.1 }, like: 'cloak-of-the-manta-ray ring-of-swimming potion-of-water-breathing folding-boat trident-of-fish-command ring-of-water-walking necklace-of-adaptation decanter-of-endless-water feather-token wind-fan rope-of-climbing',
    art: ['Золота сережка капітана', 'Намисто з перлів', 'Срібний секстант', 'Статуетка русалки', 'Скринька з екзотичними монетами', 'Порцеляновий сервіз із іншого краю'],
    goods: [['Компас', 15], ['Мішок прянощів', 15], ['Сувій шовку', 10], ['Бочка рому', 6], ['Підзорна труба', 1000], ['Навігаційні прилади', 25], ['Рибальська сіть', 1], ['Папуга в клітці', 5]],
    odd: ['Половина мапи скарбів', 'Пляшка з листом. Дата — наступний рік', 'Чорна мітка', 'Судновий журнал без останніх сторінок', 'Дерев\'яна нога з потайною кишенькою', 'Список пасажирів. Один із них живий і багатий', 'Мушля, у якій чути не море, а голос', 'Пов\'язка на око. Крізь неї видно', 'Ключ, приклеєний під столом капітана'] },
  wild: { n: 'Ліс і дике місце', d: 'Трави, дари природи, загублені речі', gold: .5, magic: 1, coin: .4, w: { p: 1.6, s: 1.3, c: .6 }, like: 'bag-of-beans boots-of-the-winterlands staff-of-the-woodlands potion-of-growth potion-of-animal-friendship ring-of-animal-influence bracers-of-archery cloak-of-elvenkind boots-of-striding-and-springing',
    art: ['Корона з срібного листя', 'Бурштин із комахою всередині', 'Різьблений ріг із золотим обідком', 'Флейта з білого дерева', 'Камея з обличчям дріади'],
    goods: [['Рідкісні трави', 10], ['Набір травника', 5], ['Мисливська пастка', 5], ['Баночка чарівно смачного меду', 2], ['Спальник і намет', 3], ['Гарне хутро', 5], ['Набір для риболовлі', 1], ['Їстівні гриби. Майже всі', 1]],
    odd: ['Гніздо, вистелене чиїмись листами', 'Стежка з білих камінців, яка щоранку інша', 'Жолудь, що проростає за ніч', 'Капелюшок завбільшки з наперсток', 'Вирізані на корі імена. Одне свіже', 'Пташка, що повторює одне чуже речення', 'Кошик із ще теплим хлібом', 'Камінь з діркою. Крізь нього ліс виглядає інакше', 'Записка: «Не йди за вогниками»'] },
  castle: { n: 'Маєток вельможі', d: 'Коштовності, мистецтво, інтриги', gold: 1.5, magic: .9, coin: .4, w: { o: 1.3, r: 1.5, a: .8 }, like: 'eyes-of-charming ring-of-mind-shielding hat-of-disguise brooch-of-shielding medallion-of-thoughts philter-of-love glamoured-studded-leather-armor figurine-of-wondrous-power cloak-of-protection',
    art: ['Картина в позолоченій рамі', 'Срібний столовий набір', 'Діамантова шпилька', 'Ваза з далекого сходу', 'Золотий свічник', 'Музична скринька з самоцвітами', 'Парадний пояс у рубінах'],
    goods: [['Вишукане вбрання', 15], ['Пляшка старого вина', 10], ['Парфуми', 5], ['Книга віршів', 25], ['Сургуч і печатка', 5], ['Шахи зі слонової кістки', 20], ['Срібне дзеркальце', 5]],
    odd: ['Любовні листи. Не від дружини', 'Заповіт, складений учора', 'Борговий лист із підписом короля', 'Портрет із вирізаним обличчям', 'Ключ від кімнати, якої немає на плані', 'Запрошення на бал на вигадане ім\'я', 'Бухгалтерська книга. Друга, справжня', 'Флакон із биркою «для тітки»', 'Родовід, у якому закреслено цілу гілку'] },
  mine: { n: 'Дварфійські копальні', d: 'Метал, самоцвіти, майстерна робота', gold: 1.2, magic: 1, coin: .35, w: { a: 1.8, w: 1.4, c: .4 }, like: 'dwarven-plate dwarven-thrower belt-of-dwarvenkind adamantine-armor mithral-armor goggles-of-night immovable-rod gem-of-brightness lantern-of-revealing stone-of-controlling-earth-elementals giant-slayer',
    art: ['Золотий самородок незвичної форми', 'Пивний кухоль зі срібла', 'Корона підгірного короля', 'Кований обруч для бороди', 'Ланцюг старшини копалень', 'Мініатюрна кузня із золота'],
    goods: [['Зливок доброї сталі', 5], ['Ковальські інструменти', 20], ['Шахтарська лампа', 5], ['Кирка майстра', 5], ['Інструменти ювеліра', 25], ['Барильце міцного елю', 3], ['Вибуховий порох, ріжок', 35]],
    odd: ['План штольні з написом «нижче не копати»', 'Руна на камені, яка тепла на дотик', 'Обіцянка на залізній табличці', 'Борода, акуратно загорнута в тканину', 'Каска з тріщиною зсередини', 'Пісня на 40 куплетів, останній бракує', 'Ключ розміром із руку', 'Вагонетка, що рушила сама', 'Лист до брата: «Ми відкопали двері»'] },
  cult: { n: 'Лігво культу', d: 'Темні книги, жертовні речі, прокляття', gold: .9, magic: 1.2, coin: .4, w: { c: 1.6, o: 1.2, a: .8 }, like: 'armor-of-vulnerability demon-armor dagger-of-venom bag-of-devouring potion-of-poison sword-of-wounding cloak-of-the-bat mace-of-terror wand-of-fear staff-of-withering robe-of-eyes',
    art: ['Срібна маска без отворів для очей', 'Жертовна чаша з обсидіану', 'Ідол із рубіновими очима', 'Ланцюг верховного жерця', 'Чорний канделябр'],
    goods: [['Ряса з чужим символом', 5], ['Книга ритуалів', 25], ['Чорні свічки, дюжина', 3], ['Жертовний ніж', 5], ['Флакон простої отрути', 100], ['Дивний ладан', 10], ['Компоненти для ритуалу', 20]],
    odd: ['Список обраних. Ви в ньому', 'Календар, обведено завтрашній день', 'Палець у баночці. Ворушиться', 'Лист від дуже поважної людини в місті', 'Маска вашого розміру', 'Молитва, від якої болить голова', 'Портрет місцевого священника в культовій рясі', 'Карта з сімома місцями. Шість закреслено', 'Ікло з іменем, якого краще не казати'] }
};

/* ---------- Генерація ---------- */
const CONS = i => ['p', 'c', 'am'].includes(i.type) || ['bead-of-force', 'dust-of-disappearance', 'dust-of-dryness', 'dust-of-sneezing-and-choking', 'elemental-gem', 'feather-token', 'necklace-of-fireballs', 'restorative-ointment', 'universal-solvent', 'sovereign-glue'].includes(i.id);
const vars = (it, r) => it.vars.filter(v => v[1] === r);
/* Магічний предмет. cons: одноразовий чи ні, r — рідкість (якщо треба саме таку) */
function genMagic(cfg, used = [], cons, r) {
  const L = LOC[cfg.loc], ks = Object.keys(cfg.party), like = L.like.split(' ');
  if (!r) {
    const W = { ...RW[cfg.t] }, m = cfg.s <= 3 ? .35 : cfg.s >= 8 ? 1.4 : 1;
    W.r *= m; W.v *= m; W.l *= m; if (!cons) W.c = 0;
    r = wpick(Object.keys(W), k => W[k]);
  }
  const pool = SRD.items.filter(i => i.rar.includes(r) && CONS(i) === !!cons && !NOGEN.includes(i.id) && (cfg.curse || !i.secret) && (cons || !used.includes(i.id)));
  if (!pool.length) return null;
  // «Своє» значно частіше за «чуже»; вага більша, коли річ пасує кільком гравцям
  const foreign = ks.length && chance(.12), n = ks.reduce((s, k) => s + cfg.party[k], 0) || 1;
  const fitN = i => ks.length ? ks.reduce((s, k) => s + (fits(i, k) ? cfg.party[k] : 0), 0) / n : 1;
  const base = i => (L.w[i.type] ?? 1) * (like.includes(i.id) ? 5 : 1) * ({ p: 1.6, c: 3, w: 1.2, am: 3 }[i.type] || 1) * (['weapon', 'armor'].includes(i.id) ? 5 : 1) * (i.id === 'potion-of-healing' ? 7 : 1) * (i.id === 'unbreakable-arrow' ? .05 : 1) * (i.secret ? .5 : 1);
  let it = !foreign && wpick(pool, i => base(i) * (i.who[0] === '*' ? .6 : fitN(i) && .5 + fitN(i)));
  it ||= wpick(pool, base);
  return roll(it, r, cfg);
}
/* Уточнює варіант, основу й спел сувою */
function roll(it, r, cfg) {
  const e = { k: 'm', id: it.id, r }, ks = Object.keys(cfg.party), v = vars(it, r);
  if (v.length) e.v = one(v)[0];
  const w = wOf(it.who), a = aOf(it.who);
  if (w.length > 1 && it.type !== 'am' && it.id !== 'sun-blade') {
    const own = w.filter(x => ks.some(k => fits(it, k) && PREFW[k].split(' ').includes(x)));
    e.b = one(own.length ? own : w);
  } else if (a && a !== 's' && a !== 'h' || it.id === 'armor-of-resistance') {
    const c = [...a].filter(x => ks.some(k => fits(it, k) && PREFA[k].includes(x))), P = SRD.armor.filter(x => (c.length ? c.join('') : a).includes(x.cat) && !['padded', 'hide', 'ring'].includes(x.id));
    const P2 = it.id === 'dragon-scale-mail' || it.id === 'elven-chain' || it.id === 'glamoured-studded-leather-armor' ? [] : it.id === 'mithral-armor' ? P.filter(x => x.st || x.str) : P;
    if (P2.length) e.b = one(P2).id;
  }
  if (it.id === 'spell-scroll') {
    const lv = { c: [0, 1, 1], u: [2, 2, 3], r: [4, 5], v: [6, 7, 8], l: [9] }[r], cast = ks.filter(k => CASTERSK.includes(k));
    let L = []; for (let i = 0; i < 8 && !L.length; i++) { const l = one(lv), k = cast.length && one(cast); L = SRD.spells.filter(s => s.lvl === l && (!k || s.cls.includes(k))); if (!L.length && i > 5) L = SRD.spells.filter(s => s.lvl === l); }
    if (!L.length) L = SRD.spells.filter(s => lv.includes(s.lvl));
    e.sp = one(L).id;
  }
  if (it.type === 'am' && it.id === 'ammunition') e.n = 2 + rnd(4) + (r === 'u' ? 3 : 0);
  return e;
}
const CASTERSK = ['bard', 'cleric', 'druid', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard', 'artificer'];
function genArt(cfg, val, used = []) {
  const A = LOC[cfg.loc].art.filter(x => !used.includes(x));
  return { k: 'a', n: one(A.length ? A : LOC[cfg.loc].art), val: nice(val) };
}
function genGem(val) { // кілька однакових каменів приблизно на цю суму
  const G = GEMV.filter(g => g[0] <= Math.max(10, val)), g = G[Math.max(0, G.length - 1 - rnd(2))], q = Math.min(12, Math.max(1, Math.round(val / g[0])));
  return { k: 'g', n: one(g[1].split(';')), q, val: q * g[0] };
}
const genGood = (cfg, used = []) => { const A = LOC[cfg.loc].goods.filter(x => !used.includes(x[0]) && (cfg.t > 1 || x[1] <= 100)); const g = one(A.length ? A : LOC[cfg.loc].goods); return { k: 'h', n: g[0], val: g[1] }; };
const genOdd = (cfg, used = []) => { const A = LOC[cfg.loc].odd.filter(x => !used.includes(x)); return { k: 'o', n: one(A.length ? A : LOC[cfg.loc].odd) }; };
function genCoins(cfg, g) {
  const e = { k: 'c', pp: 0, gp: 0, sp: 0, cp: 0 };
  if (cfg.t === 1) { e.sp = Math.round(Math.min(g * .25, 12) * 10 * (.5 + Math.random())); e.cp = rnd(40) + 5; e.gp = Math.round(g * .75); }
  else if (cfg.t === 2) { e.sp = Math.round(Math.min(g * .08, 60) * 10); e.gp = Math.round(g * .92); }
  else { e.pp = Math.round(g * (cfg.t === 3 ? .25 : .5) / 10); e.gp = Math.round(g - e.pp * 10); }
  return e;
}
function genLoot(cfg) {
  const L = LOC[cfg.loc], G = goldOf(cfg.t, cfg.s, L) * (.7 + Math.random() * .6), out = [], names = k => out.filter(e => e.k === k).map(e => e.n);
  out.push(genCoins(cfg, G * L.coin));
  let rest = G * (1 - L.coin);
  for (let i = 0, n = cfg.s <= 3 ? +chance(.5) : cfg.s <= 7 ? 1 + rnd(2) : 2 + rnd(3); i < n && rest >= 8; i++) {
    const v = Math.max(5, rest / (n - i) * (.7 + Math.random() * .6)), e = chance(.45) ? genGem(v) : genArt(cfg, Math.max(5, v), names('a'));
    out.push(e); rest -= e.val;
  }
  const x = ITEMS_N[cfg.s] * L.magic; let n = Math.floor(x) + chance(x % 1), big = cfg.s >= 8;
  for (; n > 0; n--) { const c = !big && chance(.72 - cfg.s * .035); big = false; const e = genMagic(cfg, out.filter(e => e.k === 'm').map(e => e.id), c); if (e) out.push(e); }
  if (chance(cfg.s <= 3 ? .25 : .4)) { const e = genMagic(cfg, out.filter(e => e.k === 'm').map(e => e.id), false, 'c'); if (e) out.push(e); } // кумедна дрібничка
  for (let i = cfg.s <= 3 ? 1 + rnd(2) : 2 + rnd(2); i > 0; i--) out.push(genGood(cfg, names('h')));
  for (let i = cfg.s <= 3 ? +chance(.6) : 1 + rnd(2); i > 0; i--) out.push(genOdd(cfg, names('o')));
  return out;
}

/* ---------- Назви й описи ---------- */
const low = s => s[0].toLowerCase() + s.slice(1);
function nameM(e, player) {
  const it = ITEM[e.id], base = e.b && (getW(e.b)?.uk || SRD.armor.find(a => a.id === e.b)?.uk);
  if (player && FAKE[e.id]) return FAKE[e.id];
  if (e.id === 'weapon') return base + ' ' + e.v;
  if (e.id === 'spell-scroll') { const s = getS(e.sp); return s ? `Сувій «${s.uk}»` : it.uk; }
  if (e.id === 'arrow-of-slaying' && e.v) return `${it.uk} ${e.v}`;
  if (e.id === 'potion-of-healing' && e.v) return e.v.startsWith('звичайне') ? it.uk : `${it.uk}: ${e.v.split(',')[0]}`;
  const v = e.v && (/^\+\d$/.test(e.v) ? ' ' + e.v : ': ' + e.v);
  return it.uk + (v || '') + (base ? ` (${low(base)})` : '') + (e.n > 1 ? `, ${e.n} шт.` : '');
}
const coinT = e => [[e.pp, 'пм'], [e.gp, 'зм'], [e.sp, 'см'], [e.cp, 'мм']].filter(x => x[0]).map(x => `${uaN(x[0])} ${x[1]}`).join(', ') || '0 зм';
const worth = e => e.k === 'c' ? e.pp * 10 + e.gp + e.sp / 10 + e.cp / 100 : e.val || 0;
const titleE = (e, pl) => e.k === 'c' ? coinT(e) : e.k === 'm' ? nameM(e, pl) : e.k === 'g' ? `${e.n[0].toUpperCase() + e.n.slice(1)}${e.q > 1 ? `, ${e.q} шт.` : ''}` : e.n;
const textM = it => md(it.d) + (it.use ? `<p><b>У грі.</b> ${E(it.use)}</p>` : '') + (it.fun ? `<p class="fun"><b>Ідея.</b> ${E(it.fun)}</p>` : '') + (it.secret ? `<details class="dm-only"><summary>Секрет для Майстра</summary>${md(it.secret)}</details>` : '');
const attT = it => it.att.length ? `налаштування: ${it.att.length === 12 ? 'будь-хто' : it.att.map(k => CLS[CODE[k]].toLowerCase()).join(', ')}` : it.need ? `налаштування${it.need === 'дварф' ? ': лише дварф' : ''}` : '';
const rarH = r => `<span class="rar r-${r}">${RAR[r]}</span>`;

/* ---------- Стан ---------- */
let itf = { q: '', t: [], r: [], cls: '', att: '', src: '', sort: 'name' };
const TABS = t => `<div class="tabs">${[['weapons', 'Зброя'], ['items', 'Магічні речі'], ['loot', 'Лут']].map(([k, n]) => `<button data-a="rtab" data-v="${k}" class="${t === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
function drawIt() {
  const q = itf.q.trim().toLowerCase(), L = SRD.items.filter(i => (!q || (i.uk + ' ' + i.en + ' ' + i.vars.map(v => v[0]).join(' ')).toLowerCase().includes(q)) && (!itf.t.length || itf.t.includes(i.type)) && (!itf.r.length || itf.r.some(r => i.rar.includes(r))) && (!itf.cls || fits(i, itf.cls)) && (!itf.src || (itf.src === 'base') === !i.src) && (!itf.att || (itf.att === 'n') === !i.need));
  const o = i => RARO.indexOf(i.rar[0]);
  L.sort((a, b) => (itf.sort === 'rar' ? o(a) - o(b) : itf.sort === 'type' ? Object.keys(IT).indexOf(a.type) - Object.keys(IT).indexOf(b.type) : 0) || a.uk.localeCompare(b.uk, 'uk'));
  const G = i => itf.sort === 'rar' ? RAR[i.rar[0]] : itf.sort === 'type' ? IT[i.type] : '';
  $('#list').innerHTML = `<p class="mut" style="margin:0 0 8px">Знайдено: ${L.length}</p>` + (L.map((i, n) => (G(i) && (!n || G(L[n - 1]) !== G(i)) ? `<h3 class="grp">${G(i)}</h3>` : '') + `<div class="card"><a href="#/item/${i.id}"><b>${E(i.uk)}</b>${bk(i.src)}<br><small>${IT[i.type]}${i.need ? ' · налаштування' : ''}</small><span class="gist">${E(lead(i.d.replace(/\n[\s\S]*/, ''))[0])}</span>${i.rar.map(rarH).join(' ')}</a></div>`).join('') || '<div class="empty">Нічого не знайдено. Спробуй прибрати частину умов.</div>');
}
/* Картка знахідки */
function lootCard(e, i) {
  const cfg = db.loot.cfg, btn = `<div class="lb"><button data-a="lre" data-v="${i}" aria-label="Перекинути: ${E(titleE(e))}">↻</button><button data-a="ldel" data-v="${i}" aria-label="Прибрати: ${E(titleE(e))}">×</button></div>`;
  if (e.k !== 'm') return `<div class="lt k${e.k}"><div class="g"><b>${E(titleE(e))}</b>${e.k === 'c' || e.k === 'o' ? '' : `<small>${uaN(e.val)} зм${e.q > 1 ? ` разом` : ''}</small>`}</div>${btn}</div>`;
  const it = ITEM[e.id], ks = Object.keys(cfg.party), ok = ks.filter(k => {
    if (e.sp) return getS(e.sp)?.cls.includes(k === 'archer' ? 'fighter' : k);
    return fits(it, k) && (!e.b || (wOf(it.who).length ? PREFW[k].split(' ').includes(e.b) : PREFA[k].includes(SRD.armor.find(a => a.id === e.b)?.cat)));
  }), s = e.sp && getS(e.sp);
  const fit = !ks.length || it.who[0] === '*' ? '' : ok.length ? `Підійде: ${ok.map(k => PARTY[k]).join(', ')}` : 'Вашій групі не підійде, зате можна продати';
  return `<div class="lt km r-${e.r}"><details class="g"><summary><b>${E(nameM(e))}</b>${rarH(e.r)}${bk(it.src)}${it.secret ? ' <span class="rar sec">є секрет</span>' : ''}<small>${IT[it.type]}${attT(it) ? ' · ' + attT(it) : ''}</small><span class="gist">${E(lead(it.d.replace(/\n[\s\S]*/, ''))[0])}</span>${fit ? `<small class="${ok.length ? 'fit' : ''}">${fit}</small>` : ''}</summary>${s ? `<p><a href="#/spell/${s.id}">Спел: ${E(s.uk)}</a>, ${s.lvl ? s.lvl + ' круг' : 'замовляння'}</p>` : ''}${textM(it)}${FAKE[e.id] ? `<p class="mut">Гравцям скажи, що це ${low(FAKE[e.id])}.</p>` : ''}<p class="mut">Ціна приблизно ${PRICE[e.r]}${CONS(it) ? ', одноразові речі вдвічі дешевші' : ''}.</p></details>${btn}</div>`;
}
const LOOTV = {
  items() {
    head('Магічні речі');
    const n = itf.t.length + itf.r.length + !!itf.cls + !!itf.att + !!itf.src;
    $('#main').innerHTML = TABS('items') + `<div class="row"><input class="g" type="search" data-i="iq" value="${E(itf.q)}" placeholder="Назва предмета" aria-label="Пошук предмета"></div><div class="sel2"><label class="f">Вид<select data-i="itt1">${opts(IT, itf.t.length === 1 ? itf.t[0] : '', itf.t.length > 1 ? 'Кілька видів' : 'Усі види')}</select></label><label class="f">Рідкість<select data-i="itr1">${opts(RAR, itf.r.length === 1 ? itf.r[0] : '', itf.r.length > 1 ? 'Кілька' : 'Будь-яка')}</select></label></div><details data-k="itf" ${openK === 'itf' ? 'open' : ''}><summary>Більше фільтрів${n ? ': ' + n : ''}</summary><h3>Вид</h3>${chips(IT, itf.t, 'itt')}<h3>Рідкість</h3>${chips(RAR, itf.r, 'itr')}<h3>Кому пасує</h3>${chips(CLS, [itf.cls], 'itc')}<h3>Налаштування</h3>${chips({ y: 'Потрібне', n: 'Не потрібне' }, [itf.att], 'ita')}<h3>Книга</h3>${chips({ base: 'Базові правила', new: 'Таша, Занатар, Майстер' }, [itf.src], 'itsrc')}</details><label class="srt" style="margin:4px 0 10px"><span>Спершу</span><select data-i="isort">${opts({ name: 'за назвою', rar: 'за рідкістю', type: 'за видом' }, itf.sort)}</select></label><div id="list"></div>`;
    drawIt();
  },
  item(id) {
    const it = ITEM[id]; if (!it) return go('#/items');
    const who = it.who[0] === '*' ? 'усім' : Object.keys(CLS).filter(k => fits(it, k)).map(k => CLS[k]).join(', ');
    head(it.uk, 1);
    $('#main').innerHTML = `<section><p class="mut" style="margin:0 0 8px">${E(it.en)}${it.src ? bk(it.src) + ' ' + BOOK[it.src] : ''}</p><dl><dt>Вид</dt><dd>${IT[it.type]}</dd><dt>Рідкість</dt><dd>${it.rar.map(rarH).join(' ')}</dd><dt>Налаштування</dt><dd>${it.need ? low(attT(it)).replace(/^налаштування:? ?/, '') || 'потрібне' : 'не потрібне'}</dd><dt>Пасує</dt><dd>${who || 'за обставинами'}</dd><dt>Ціна</dt><dd>${[...new Set(it.rar.map(r => PRICE[r]))].join('; ')}<br><small class="mut">Приблизно, остаточно вирішує Майстер</small></dd></dl></section>`
      + sec('Опис', textM(it)) + (it.vars.length ? sec('Різновиди', `<ul>${it.vars.map(v => `<li>${E(v[0])}${it.rar.length > 1 ? ' ' + rarH(v[1]) : ''}</li>`).join('')}</ul>`) : '')
      + (it.sp.length ? sec('Спели з опису', `<div class="chips">${it.sp.map(s => `<a class="btn" href="#/spell/${s}">${E(getS(s).uk)}</a>`).join('')}</div>`) : '')
      + (it.need ? '<p class="mut">Налаштування: короткий відпочинок поруч із річчю. Одночасно можна мати не більше трьох налаштованих.</p>' : '');
  },
  loot(p) {
    const D = db.loot, c = D.cfg, L = LOC[c.loc];
    if (p === 'result') {
      if (!D.res.length) return replace('#/loot');
      head('Лут', 1);
      const S = [['Монети', 'c'], ['Магічні речі', 'm'], ['Коштовності', 'ga'], ['Звичайні речі', 'h'], ['Дрібнички', 'o']], sum = D.res.reduce((a, e) => a + worth(e), 0);
      $('#main').innerHTML = `<p style="margin:0 0 10px"><b>${L.n}</b> · рівні ${TIER[c.t][0]} · ${amtName(c.s).toLowerCase()}<br><small class="mut">Без магічних речей це приблизно ${uaN(Math.round(sum))} зм</small></p><button class="btn p w" data-a="lgen">Перекинути все</button>`
        + S.map(([t, k]) => { const l = D.res.map((e, i) => k.includes(e.k) ? lootCard(e, i) : '').join(''); return l || k === 'm' ? `<h2 style="margin-top:16px">${t}</h2>${k === 'o' ? '<p class="mut">Зачіпки для історії. Що вони значать, вирішуєш ти.</p>' : ''}${l || '<p class="mut">Цього разу без магії.</p>'}` : ''; }).join('')
        + `<h3>Додати ще</h3><div class="chips"><button class="btn" data-a="ladd" data-v="m">Магічну річ</button><button class="btn" data-a="ladd" data-v="p">Зілля чи сувій</button><button class="btn" data-a="ladd" data-v="a">Коштовність</button><button class="btn" data-a="ladd" data-v="o">Дрібничку</button></div><button class="btn w" style="margin-top:14px" data-a="lcopy">Скопіювати для гравців</button><p class="mut">У тексті для гравців немає секретів і проклять.</p>`;
      return;
    }
    head('Генератор луту');
    const my = Object.entries(c.party);
    $('#main').innerHTML = TABS('loot') + `<section><h2>1. Рівень групи</h2><div class="g4">${Object.entries(TIER).map(([k, t]) => `<button class="chip ${c.t == k ? 'on' : ''}" aria-pressed="${c.t == k}" data-a="lt" data-v="${k}"><b>${t[0]}</b><small>${t[1]}</small></button>`).join('')}</div></section>`
      + `<section><h2>2. Де знайшли</h2><div class="g2">${Object.entries(LOC).map(([k, l]) => `<button class="pickrow ${c.loc === k ? 'on' : ''}" aria-pressed="${c.loc === k}" data-a="lloc" data-v="${k}"><b>${l.n}</b><small>${l.d}</small></button>`).join('')}</div></section>`
      + `<section><h2>3. Скільки луту</h2><div class="g3">${Object.entries(AMT).map(([k, a]) => `<button class="chip ${amtName(c.s) === a[0] ? 'on' : ''}" data-a="ls" data-v="${k}"><b>${a[0]}</b><small>${a[1]}</small></button>`).join('')}</div><label class="f" style="margin-top:12px">Точніше: від дрібниць до скарбниці<input type="range" min="1" max="10" step="1" data-i="ls" value="${c.s}"></label><p id="lprev" style="margin:4px 0 0">${lprev()}</p></section>`
      + `<section><h2>4. Хто в групі</h2><p class="mut">Натискай стільки разів, скільки таких гравців. Речі випадатимуть переважно для них. Можна нічого не обирати.</p>${my.length ? `<div class="chips" style="margin-bottom:10px">${my.map(([k, n]) => `<button class="chip on" data-a="lpm" data-v="${k}" aria-label="Прибрати: ${PARTY[k]}">${PARTY[k]}${n > 1 ? ' ×' + n : ''} −</button>`).join('')}</div>` : ''}<div class="chips">${Object.entries(PARTY).map(([k, t]) => `<button class="chip" data-a="lpp" data-v="${k}" aria-label="Додати: ${t}">+ ${t}</button>`).join('')}</div>${db.chars.length ? '<button class="btn" style="margin-top:10px" data-a="lmy">Взяти моїх персонажів</button>' : ''}${my.length ? '<button class="btn" style="margin-top:10px" data-a="lpc">Очистити</button>' : ''}<label class="row" style="margin-top:12px"><input type="checkbox" data-i="lcurse" ${c.curse ? 'checked' : ''}><span class="g">Можуть траплятися прокляті речі</span></label></section>`
      + `<button class="btn p w" data-a="lgen">Згенерувати лут</button>${D.res.length ? '<button class="btn w" data-a="go" data-v="#/loot/result">Останній лут</button>' : ''}`;
  }
};
function lprev() {
  const c = db.loot.cfg, L = LOC[c.loc], g = goldOf(c.t, c.s, L), x = ITEMS_N[c.s] * L.magic, n = Math.floor(x);
  return `<b>${amtName(c.s)}.</b> Приблизно на ${uaN(nice(g * .7))}–${uaN(nice(g * 1.3))} зм. Магічних речей: ${x < 1 ? `шанс ${Math.round(x * 100)}%` : x % 1 < .05 ? n : `${n}–${n + 1}`}.`;
}
const ldone = () => { save(); render(1); };
document.addEventListener('change', e => { const k = { itt1: 't', itr1: 'r' }[e.target.dataset.i]; if (k) { itf[k] = e.target.value ? [e.target.value] : []; render(1); } });
const LOOTA = {
  rtab: v => replaceTab(v),
  itt(v) { itf.t = tog(itf.t, v); render(1); }, itr(v) { itf.r = tog(itf.r, v); render(1); }, itc(v) { itf.cls = itf.cls === v ? '' : v; render(1); }, ita(v) { itf.att = itf.att === v ? '' : v; render(1); }, itsrc(v) { itf.src = itf.src === v ? '' : v; render(1); },
  lt(v) { db.loot.cfg.t = +v; ldone(); }, lloc(v) { db.loot.cfg.loc = v; ldone(); }, ls(v) { db.loot.cfg.s = +v; ldone(); },
  lpp(v) { const p = db.loot.cfg.party; p[v] = Math.min(9, (p[v] || 0) + 1); ldone(); }, lpm(v) { const p = db.loot.cfg.party; if (--p[v] < 1) delete p[v]; ldone(); }, lpc() { db.loot.cfg.party = {}; ldone(); },
  lmy() { const p = {}; db.chars.forEach(c => { const k = c.cls === 'fighter' && c.opts.style.includes('Стрільба') ? 'archer' : c.cls; p[k] = Math.min(9, (p[k] || 0) + 1); }); db.loot.cfg.party = p; ldone(); },
  lgen() { db.loot.res = genLoot(db.loot.cfg); save(); if (parts()[1] === 'result') render(); else go('#/loot/result'); },
  ldel(i) { db.loot.res.splice(+i, 1); if (!db.loot.res.length) { save(); return back(); } ldone(); },
  lre(i) {
    const { res, cfg } = db.loot, e = res[i], u = k => res.filter(x => x.k === k).map(x => x.n);
    let n = null;
    if (e.k === 'c') n = genCoins(cfg, goldOf(cfg.t, cfg.s, LOC[cfg.loc]) * LOC[cfg.loc].coin * (.7 + Math.random() * .6));
    else if (e.k === 'm') for (let t = 0; t < 12; t++) { n = genMagic(cfg, res.filter(x => x.k === 'm').map(x => x.id), CONS(ITEM[e.id]), e.r); if (n && nameM(n) !== nameM(e)) break; }
    else if (e.k === 'a' || e.k === 'g') n = chance(.45) ? genGem(e.val) : genArt(cfg, e.val, u('a'));
    else n = e.k === 'h' ? genGood(cfg, u('h')) : genOdd(cfg, u('o'));
    if (n) res[i] = n; ldone();
  },
  ladd(v) {
    const { res, cfg } = db.loot, u = k => res.filter(x => x.k === k).map(x => x.n);
    const e = v === 'm' || v === 'p' ? genMagic(cfg, res.filter(x => x.k === 'm').map(x => x.id), v === 'p') : v === 'a' ? genArt(cfg, Math.max(5, goldOf(cfg.t, cfg.s, LOC[cfg.loc]) * .2), u('a')) : genOdd(cfg, u('o'));
    if (e) { res.push(e); toast('Додано: ' + titleE(e)); } ldone();
  },
  async lcopy() {
    const t = 'Ви знайшли:\n' + [...'cmgaho'].flatMap(k => db.loot.res.filter(e => e.k === k)).map(e => `• ${titleE(e, 1)}${'ga'.includes(e.k) ? ` (${uaN(e.val)} зм)` : ''}`).join('\n');
    try { await navigator.clipboard.writeText(t); toast('Скопійовано'); } catch (e) { prompt('Скопіюй текст:', t); }
  }
};
function replaceTab(v) { replace('#/' + v); }
/* Перевіряє збережений лут */
function fixLoot(x) {
  const c = x?.cfg || {}, n = v => Math.max(0, Math.min(1e7, Math.round(+v) || 0)), str = v => typeof v === 'string' ? v : '';
  const party = {}; for (const k in PARTY) { const m = Math.min(9, n(c.party?.[k])); if (m) party[k] = m; }
  const res = (Array.isArray(x?.res) ? x.res : []).map(e => {
    if (e?.k === 'c') return { k: 'c', pp: n(e.pp), gp: n(e.gp), sp: n(e.sp), cp: n(e.cp) };
    if (['a', 'g', 'h', 'o'].includes(e?.k) && str(e.n)) return { k: e.k, n: e.n, val: n(e.val), q: n(e.q) || 1 };
    if (e?.k === 'm' && Object.hasOwn(ITEM, e.id) && Object.hasOwn(RAR, e.r) && (e.id !== 'spell-scroll' || SRD.spells.some(s => s.id === e.sp)) && (e.id !== 'weapon' || SRD.weapons.some(w => w.id === e.b) && str(e.v)))
      return { k: 'm', id: e.id, r: e.r, v: str(e.v) || undefined, b: str(e.b) || undefined, sp: str(e.sp) || undefined, n: n(e.n) || undefined };
  }).filter(Boolean);
  return { cfg: { t: [1, 2, 3, 4].includes(c.t) ? c.t : 1, loc: Object.hasOwn(LOC, c.loc) ? c.loc : 'gang', s: Math.max(1, n(c.s) > 10 ? 10 : n(c.s) || 5), party, curse: c.curse !== false }, res };
}
db.loot = fixLoot(db.loot);
