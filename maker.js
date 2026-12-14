'use strict';
/* «Створити героя»: тест на чотири частини (клас, підклас, раса, магія або зброя) і словничок незнайомих слів */

/* ---------- Частина 1: клас. Питання про те, як людина хоче грати, а не про правила ---------- */
const MQ = [
  { q: 'Вартовий не пускає вас у місто. Що робиш?', a: [
    ['🎭', 'Заговорюю йому зуби. За хвилину він тримає мій плащ', 'br5 wa3 so2 ro1 pa1 cl1'], ['🪓', 'Він ще стоїть? Виправляю', 'ba5 fi4 pa3 mo2'], ['🥷', 'Який вартовий? Я вже всередині', 'ro5 mo3 ra2 wa1'],
    ['✨', 'Чаклую. Він згадає про це лише завтра', 'wi4 so4 wa3 br2 dr1 ar1'], ['🌲', 'Обходжу лісом. Там і компанія приємніша', 'ra5 dr5'], ['🙏', 'Кажу правду. Мене послало небо', 'cl5 pa4'], ['🔧', 'Розбираю ворота. Вони погано зроблені', 'ar5 wi1 ro1']] },
  { q: 'Ти комусь служиш чи сам по собі?', a: [
    ['⛪', 'Служу богу, і це серйозно', 'cl7 pa4'], ['⚖️', 'Служу клятві: захищати слабких', 'pa7 fi2 cl1'], ['🍃', 'Природі. Вона хоча б не бреше', 'dr6 ra5'], ['📜', 'Щось підписав. Хто то був, не питав', 'wa8'],
    ['🧘', 'Собі: вдосконалюю тіло й дух', 'mo6 fi2'], ['😎', 'Нікому. Я сам собі начальник', 'ro4 ba3 so3 br3 fi2'], ['🔬', 'Науці', 'wi5 ar5']] },
  { q: 'Де тобі найкраще?', a: [
    ['🌳', 'У лісі біля багаття', 'dr4 ra4 ba2'], ['⛏️', 'У шахті або в майстерні', 'ar5 fi2 ba1'], ['🍺', 'У шинку на сцені. Або під нею', 'br5 ro2 ba1'], ['📚', 'У бібліотеці, де ніхто не чіпає', 'wi5 ar1 cl1'],
    ['🕯️', 'У храмі', 'cl4 pa3 mo2'], ['🌃', 'На даху вночі', 'ro4 mo2 wa2'], ['🏟️', 'На арені, де всі кричать моє ім\'я', 'fi4 ba3 pa1 so1']] },
  { q: 'Звідки твоя сила?', a: [
    ['💪', 'Тренувався, поки інші спали', 'fi5 mo4 ro2 ra2'], ['😡', 'Я просто дуже злий', 'ba8'], ['🧬', 'Таким народився', 'so7 ba1'], ['📖', 'Вивчив із книжок', 'wi6 ar3'],
    ['☀️', 'Її дають згори', 'cl5 pa3'], ['🌙', 'Нашептав дехто з темряви', 'wa6'], ['🎵', 'З пісень і чистого нахабства', 'br6 ro1'], ['🐾', 'Навчили звірі', 'dr4 ra4']] }
];
/* П'яте питання складається саме: фрази класів, які зараз попереду */
const HOOK = {
  barbarian: 'Коли я злий, мене не зупинити. А злий я часто.', bard: 'Я виберуся з будь-чого самим язиком.', cleric: 'Мій бог зі мною, і він не жартує.', druid: 'Звірів я люблю більше, ніж людей. Інколи я сам звір.',
  fighter: 'Дайте зброю. Будь-яку. Я розберуся.', monk: 'Моє тіло вже зброя. Меч лише заважає.', paladin: 'Я дав клятву і тримаю її. Разом із мечем.', ranger: 'Знайду кого завгодно і влучу здалеку.',
  rogue: 'Якщо мене помітили, щось пішло не за планом.', sorcerer: 'Магія в мені від народження. Вчитися? Навіщо?', warlock: 'Я уклав угоду з чимось дивним. Поки все добре.', wizard: 'Дайте книжку й тихий вечір, і я вивчу будь-яку магію.', artificer: 'Я це сам зібрав. Майже не вибухає.'
};
/* Чим клас відрізняється від схожих */
const DIFFC = {
  barbarian: 'Воїн б\'ється вправно, а варвар люто: менше обладунків, більше крику й хітів.', bard: 'Чарівник, якому не треба ні книг, ні бога, лише публіка. Від чародія відрізняється тим, що вміє потроху все.',
  cleric: 'Це і є жрець: церква, молитви, чудеса. Паладин теж святий, але в нього меч головніший за молитву.', druid: 'Слідопит у лісі полює, а друїд із лісом дружить і сам стає звіром.',
  fighter: 'Варвар бере люттю, паладин святістю, а воїн просто найкраще володіє зброєю.', monk: 'Увага: це не церковний монах, а майстер кунг-фу. Шукаєш церкву й молитви? Тобі до клірика.',
  paladin: 'Клірик більше чаклує, а паладин більше рубає. Обидва світлі й серйозні.', ranger: 'Воїн для поля бою, а слідопит для лісу: сліди, лук і трохи магії природи.',
  rogue: 'Б\'є рідко, але в найболючіше місце. Монах теж швидкий, тільки лізе в бійку відкрито.', sorcerer: 'Маг магію вивчив, а чародій із нею народився. Спелів знає менше, зате вміє їх змінювати на льоту.',
  warlock: 'Чародій народився з магією, маг її вивчив, а чорнокнижник позичив. У когось. Під відсоток.', wizard: 'Чародій народився з магією, а маг роками сидів над книгами. Зате й спелів у нього найбільше.', artificer: 'Маг читає заклинання, а винахідник збирає їх із дроту, зілля й надії.'
};

/* ---------- Частина 2: підклас ---------- */
const MS = {
  barbarian: ['Що з тобою робить лють?', { berserker: '😤 Нічого не бачу, рубаю вдвічі більше', totem: '🐻 У мене вселяється дух ведмедя, вовка або орла', beast: '🦷 Відростають кігті. Потім ховаю', wildmagic: '🎲 Щоразу стається якась дивина' }],
  bard: ['За що тебе пам\'ятатимуть?', { lore: '🤓 Знав усе про всіх. І розказував', valor: '⚔️ Співав просто посеред бійки', creation: '🪑 Від його пісні танцювали меблі', eloquence: '🗣️ Переконав дракона, що той ящірка' }],
  cleric: ['Який він, твій бог?', { knowledge: '📚 Усе знає і трохи цим набридає', life: '❤️ Добрий. Лікує всіх підряд', light: '🔥 Сяє так, що ворогам боляче', nature: '🌾 Пахне травою, дружить із ведмедями', tempest: '⛈️ Розмовляє громом', trickery: '🎭 Жартівник. Я й сам не завжди йому вірю', war: '⚔️ Любить, коли моляться булавою', orderdomain: '📏 Любить порядок, черги й накази', peace: '🕊️ Хоче, щоб усі обнялися', twilight: '🌙 Береже тих, хто йде вночі', death: '💀 Про нього краще не питати (зле)' }],
  druid: ['Що тобі шепоче природа?', { land: '🌄 «Бери мою магію, її багато»', moon: '🐻 «Будь ведмедем. Частіше»', spores: '🍄 «Усе згниє, і це прекрасно»', stars: '✨ «Глянь угору»', wildfire: '🔥 «Щоб виросло нове, спали старе»' }],
  fighter: ['Чому тебе бояться?', { champion: '💥 Б\'ю просто, але дуже боляче', battlemaster: '♟️ Знаю, що ти зробиш наступним ходом', eldritchknight: '✨ Меч у правій, вогняна куля в лівій', psiwarrior: '🧠 Штовхаю людей самою думкою', runeknight: '🗿 Інколи виростаю. Дуже' }],
  monk: ['Чого навчили в монастирі?', { 'open-hand': '👊 Одним ударом збивати з ніг', shadow: '🥷 Зникати в тіні', elements: '🌊 Кидатися вогнем і водою', mercy: '🩹 Лікувати. Або навпаки', astral: '👐 Відрощувати зайві сяйні руки' }],
  paladin: ['У чому ти поклявся?', { devotion: '⚖️ Бути чесним. Завжди. Навіть коли незручно', ancients: '🌳 Берегти життя, світло й добрі вечірки', vengeance: '🗡️ Знайти ЙОГО. Він знає, за що', glory: '🏆 Стати легендою, про яку співають', watchers: '👁️ Стерегти світ від того, що лізе ззовні', oathbreaker: '🖤 Уже порушив. Не питай (зле)' }],
  ranger: ['Хто твоя компанія в лісі?', { hunter: '🎯 Ніхто. Я і здобич', beastmaster: '🐺 Мій звір. Він розумніший за вас', feywanderer: '🦋 Феї. Вони кажуть робити дивне', swarmkeeper: '🐝 Бджоли. Багато бджіл' }],
  rogue: ['Твій фірмовий трюк?', { thief: '💰 Був гаманець, нема гаманця', assassin: '🗡️ Один удар. Другого не треба', trickster: '🎩 Краду магічною рукою з того кінця зали', phantom: '👻 Питаю поради в мерців', soulknife: '🧠 Дістаю ножі просто з думок' }],
  sorcerer: ['Звідки в тобі магія?', { draconic: '🐉 Прабабуся зналася з драконом', wild: '🎲 Не знаю, і ніхто не знає. Ой, я синій', aberrant: '🐙 Щось чуже торкнулося моїх думок', clockwork: '⚙️ Зі світу, де все працює як годинник' }],
  warlock: ['З ким ти підписав угоду?', { archfey: '🧚 З красивою й підступною феєю', fiend: '😈 З дияволом. Класика', goo: '🐙 Воно без імені. І без форми', fathomless: '🌊 Воно живе на дні океану', genie: '🧞 З джином. Кімната в лампі в подарунок' }],
  wizard: ['Про що твоя улюблена книга?', { abjuration: '🛡️ «Як не померти»', conjuration: '🌀 «Дістань будь-що нізвідки»', divination: '🔮 «Я знав, що ти це прочитаєш»', enchantment: '💫 «Гіпноз для початківців»', evocation: '🔥 «Вогняна куля, том перший»', illusion: '🎭 Цієї книги насправді нема', necromancy: '💀 «Друзі назавжди»', transmutation: '⚗️ «Свинець на золото за тиждень»', bladesinging: '💃 «Танці з мечами»', scribes: '📖 Книга сама вибрала мене. Вона жива' }],
  artificer: ['Що стоїть у твоїй майстерні?', { alchemist: '🧪 Зілля. Яке з них борщ, не пам\'ятаю', artillerist: '💣 Гармата. Мала, але горда', armorer: '🦾 Костюм, який б\'ється за мене', battlesmith: '🐕 Залізний пес. Хороший хлопчик' }]
};

/* ---------- Частина 3: раса [значок, відповідь, що дає] ---------- */
const MR = {
  human: ['🧑', 'Звичайна людина. Гарна, але звичайна', 'Усього потроху: +1 до кожної характеристики. Не помилишся з будь-яким класом.'],
  dwarf: ['🧔', 'Борода. За нею десь я, низький і міцний', 'Важко вбити й майже неможливо отруїти. Бачить у темряві. П\'є все.'],
  elf: ['🧝', 'Гострі вуха й вічна молодість', 'Швидкі рухи, гострий зір у темряві. Чарами не приспиш. Замість сну чотири години дивиться в стіну.'],
  'half-elf': ['🧝‍♂️', 'Вуха гострі, а борода росте', 'Найкращі балакуни: велика Харизма й дві зайві навички.'],
  halfling: ['🦶', 'Мені треба табуретка, щоб побачити дзеркало', 'Неймовірно везучий: якщо на d20 випала одиниця, кидає ще раз. Легко ховається за спинами.'],
  gnome: ['🤓', 'Окуляри, велика голова й дуже серйозний погляд', 'Розумний, і чари на розум його майже не беруть. Маленький, але не кажи йому про це.'],
  'half-orc': ['👹', 'Ікла. Дзеркало тріснуло', 'Сильний. Раз на день, коли мав би впасти, не падає.'],
  dragonborn: ['🐲', 'Луска й димок із носа', 'Дихає вогнем, холодом або чимось іще. Дуже ефектно на весіллях.'],
  tiefling: ['😈', 'Роги, хвіст і чарівна усмішка', 'Вогонь шкодить удвічі менше, і є трохи пекельної магії. Бабусі хрестяться.']
};

/* ---------- Частина 4: магія або зброя ---------- */
const MY = {
  boom: ['💥', 'Щоб бахнуло', 'fire-bolt eldritch-blast sacred-flame vicious-mockery produce-flame acid-splash chill-touch thorn-whip ray-of-frost shocking-grasp poison-spray magic-missile burning-hands guiding-bolt thunderwave dissonant-whispers arms-of-hadar chromatic-orb inflict-wounds hellish-rebuke witch-bolt hex entangle create-or-destroy-water'],
  trick: ['🎭', 'Щоб ніхто нічого не зрозумів', 'minor-illusion prestidigitation thaumaturgy druidcraft mage-hand dancing-lights mending disguise-self silent-image hideous-laughter grease sleep fog-cloud entangle color-spray illusory-script faerie-fire command bane'],
  talk: ['🗣️', 'Щоб мене слухали. Навіть коні', 'friends message thaumaturgy guidance druidcraft prestidigitation minor-illusion charm-person speak-with-animals animal-friendship command comprehend-languages heroism unseen-servant disguise-self identify'],
  help: ['❤️', 'Щоб мої друзі вижили. Бажано всі', 'guidance spare-the-dying light mending resistance message mage-hand healing-word cure-wounds bless goodberry shield-of-faith sanctuary heroism faerie-fire shield mage-armor feather-fall protection-from-evil-and-good armor-of-agathys false-life'],
  odd: ['🦆', 'Щоб було дивно, але корисно', 'prestidigitation druidcraft mage-hand thaumaturgy mending light message find-familiar unseen-servant floating-disk speak-with-animals jump goodberry grease feather-fall purify-food-and-drink illusory-script expeditious-retreat detect-magic alarm identify comprehend-languages']
};
const MW = {
  fighter: [['🪓 Меч, більший за мене', { w: 'greatsword handaxe', a: 'chain-mail', st: 'Бій великою зброєю' }], ['🛡️ Меч і щит. Класика', { w: 'longsword light-crossbow', a: 'chain-mail', s: 1, st: 'Оборона' }], ['🏹 Лук. Нехай спершу добіжать', { w: 'longbow shortsword', a: 'leather', st: 'Стрільба', ab: 'dex con wis str cha int' }]],
  barbarian: [['🪓 Велетенську сокиру', { w: 'greataxe handaxe javelin' }], ['🔨 Молот. Він не тупиться', { w: 'maul handaxe javelin' }], ['🛡️ Сокиру і щит. Я обережний варвар', { w: 'battleaxe handaxe javelin', s: 1 }]],
  monk: [['👊 Нічого. Я сам зброя', { w: 'dart' }], ['🥢 Посох, на який так зручно спиратися', { w: 'quarterstaff dart' }], ['🗡️ Короткий меч', { w: 'shortsword dart' }]],
  paladin: [['⚔️ Дворучний меч: один удар, одна проповідь', { w: 'greatsword javelin', a: 'chain-mail' }], ['🛡️ Меч і щит, як на картинці', { w: 'longsword javelin', a: 'chain-mail', s: 1 }], ['🔨 Бойовий молот і щит', { w: 'warhammer javelin', a: 'chain-mail', s: 1 }]],
  ranger: [['🏹 Довгий лук', { w: 'longbow shortsword', a: 'leather' }], ['⚔️ Два короткі мечі', { w: 'shortsword shortbow', a: 'leather' }]],
  rogue: [['🤺 Рапіру. Я злодій, але з манерами', { w: 'rapier shortbow dagger', a: 'leather' }], ['🔪 Кинджали. Багато', { w: 'dagger shortbow', a: 'leather' }], ['🏹 Лук і темний дах', { w: 'shortbow shortsword dagger', a: 'leather' }]]
};

/* ---------- Словничок: [слово, що шукати в тексті, пояснення] ---------- */
const word = s => new RegExp(`(?<![а-яіїєґ'])(?:${s})(?![а-яіїєґ'])`, 'i');
const ALLDND = ' Це із загального всесвіту D&D, а не лише з вашої гри. Але Майстер має право все змінити.';
const TERM = {
  mechanus: ['Механус', word('механус[а-яі]*'), 'Світ ідеального порядку. Усе там це величезні шестерні, а живуть у ньому модрони: істоти-механізми, які роблять усе строго за правилами.' + ALLDND],
  plane: ['План', word('план(?:и|ів|ах|ами)'), 'Окремий світ поруч зі звичайним: світ фей, пекло, світ вогню. Туди потрапляють магією або через дуже погане рішення.' + ALLDND],
  fey: ['Феї', word('фе[йїєя]|феями|феєчок|архіфе[яїйю]'), 'Чарівні істоти з Країни Фей. Гарні, веселі й небезпечні: їхній жарт може тривати сто років. Архіфея це їхня королева або король.' + ALLDND],
  fiend: ['Диявол', word('диявол[а-яі]*|пекельн[а-яії]*'), 'Істота з Дев\'яти Пекел. Обожнює договори й завжди дотримується букви угоди. Саме букви.' + ALLDND],
  goo: ['Великий Древній', word('велик[а-яі]* древн[а-яі]*|аберант[а-яії]*'), 'Щось таке давнє й чуже, що розум не вміщує. Щупальця не обов\'язкові, але ймовірні.' + ALLDND],
  undead: ['Нежить', word('нежит[а-яі]*|зомбі'), 'Мерці, які не лежать: скелети, зомбі, вампіри, привиди.'],
  astral: ['Астральний', word('астральн[а-яії]*'), 'З Астрального плану: срібна порожнеча між світами, де подорожують думкою.' + ALLDND],
  totem: ['Тотем', word('тотем[а-яі]*'), 'Дух звіра, який тебе береже й ділиться силою.'],
  dwarf: ['Дварф', word('дварф[а-яі]*'), 'Низький, міцний, бородатий, живе в горах. Російською його часто звуть «гном», але гноми тут окрема раса, дрібніша й розумніша.'],
  drow: ['Дроу', word('дроу'), 'Темні ельфи, що живуть глибоко під землею. Сонця не люблять.' + ALLDND],
  necro: ['Некротика', word('некротик[а-яі]*|некротичн[а-яії]*'), 'Шкода від магії смерті: плоть в\'яне, життя витікає.'],
  cantrip: ['Замовляння', word('замовлян[а-яі]*'), 'Прості чари, які можна робити скільки завгодно й безплатно. Російською «заговор».'],
  slot: ['Слот', word('слот[а-яі]*'), 'Заряд для спелу. Наклав спел, витратив слот. Виспався, і вони знову повні.'],
  save: ['Рятунок', word('рятун[а-яі]*'), 'Кидок d20, щоб уникнути біди: відскочити від вогню, не піддатися чарам. Російською «спасбросок».'],
  ac: ['КБ', word('КБ'), 'Клас броні: наскільки важко в тебе влучити. Більше, то краще.'],
  conc: ['Концентрація', word('концентрац[а-яії]*'), 'Спел треба тримати в голові. Одночасно лише один такий, а від удару можна його загубити.'],
  adv: ['Перевага', word('переваг[а-яі]*'), 'Кидаєш d20 двічі й береш більше число.'],
  dis: ['Перешкода', word('перешкод[а-яі]*'), 'Кидаєш d20 двічі й береш менше число. Так, обидві двадцятки ти бачив даремно.'],
  bonus: ['Бонусна дія', word('бонусн[а-яії]* ді[а-яії]*'), 'Ще одна маленька дія у твій хід. Є, лише якщо якесь уміння її дає.'],
  react: ['Реакція', word('реакці[а-яії]*'), 'Щось швидке в чужий хід: ударити того, хто тікає, або закритися щитом. Одна на раунд.'],
  resist: ['Опір', word('опір|опор[а-яі]*'), 'Шкода цього виду ділиться навпіл.'],
  temp: ['Тимчасові хіти', word('тимчасов[а-яі]* хіт[а-яі]*'), 'Запасні хіти зверху. Згорають першими, не складаються й не лікуються.'],
  prof: ['Майстерність', word('майстерн(?:ість|ості|істю)'), 'Число, яке додаєш до всього, що вмієш добре. На 1 рівні це +2, на 17 уже +6.'],
  rest: ['Відпочинок', word('відпочин[а-яі]*'), 'Короткий триває годину, довгий 8 годин, як сон. Після довгого майже все відновлюється.'],
  dice: ['Що таке 2d6', /\d?d(?:4|6|8|10|12)(?!\d)/, 'Запис кубиків: 2d6 означає «кинь два шестигранні кубики й склади». Перше число це скільки кубиків, друге скільки граней.']
};
const termRow = (t, max = 8) => { const L = Object.entries(TERM).filter(x => x[1][1].test(t)).slice(0, max); return L.length ? `<div class="terms"><span>Що це?</span>${L.map(([k, x]) => `<button type="button" data-a="term" data-v="${k}">${x[0]}</button>`).join('')}</div>` : ''; };
GV.term = () => { const t = TERM[gd.k]; return `<h2>${t[0]}</h2><p class="gterm">${E(t[2])}</p><div class="gact"><button class="btn p" data-a="gclose">Ага, ясно</button></div>`; };

/* ---------- Кроки. Кожен крок має свою адресу, тому «назад» повертає на попереднє питання ---------- */
const MKEY = 'grimoire5e.make';
let mk = (() => { try { const a = JSON.parse(sessionStorage.getItem(MKEY)); return Array.isArray(a) && a.every(x => x && typeof x.st === 'string') ? a : []; } catch (e) { return []; } })();
const mAt = () => int(parts()[1], 0, 99, 0);
const mNext = x => { const n = mAt(); mk = [...mk.slice(0, n + 1), { ...mk[n], ...x }]; try { sessionStorage.setItem(MKEY, JSON.stringify(mk)); } catch (e) { /* приватний режим */ } go('#/make/' + (n + 1)); };
function mScore(a) {
  const W = Object.fromEntries(Object.keys(CLS).map(k => [k, 0]));
  MQ.forEach((x, i) => { if (a[i] >= 0) for (const w of x.a[a[i]][2].split(' ')) W[CODE[w.slice(0, 2)]] += +w.slice(2); });
  const top = () => Object.keys(W).sort((x, y) => W[y] - W[x] || EASY.indexOf(x) - EASY.indexOf(y)), near = top().slice(0, 4).sort();
  if (a[MQ.length] >= 0 && near[a[MQ.length]]) W[near[a[MQ.length]]] += 8;
  return { near, top: top() };
}
const isCast = k => !MW[k];
const mSpells = (S, l) => { // три картки на вибір: спершу за стилем, далі улюблені класу
  const c = hero(S.cls, S.sub, '', { race: S.race, sp: [] }), au = autoS(c), L = [...MY[S.sty][2].split(' '), ...START[S.cls].split(' '), ...(FUN[S.cls]?.[l] || '').split(' ')];
  return [...new Set(L)].map(getS).filter(s => s && s.lvl === l && s.cls.includes(S.cls) && !au.includes(s.id) && !S.sp.includes(s.id)).slice(0, 3);
};
const mHero = (S, name) => hero(S.cls, S.sub, name, { race: S.race, gear: S.gear, sp: S.sp || [] });
const MSTEP = { cls: 0, clsR: 0, sub: 1, subR: 1, race: 2, raceR: 2, mag: 3, pick: 3, wep: 3, fin: 4 };
const mBar = S => `<ol class="mbar">${['Клас', 'Підклас', 'Раса', S.cls && !isCast(S.cls) ? 'Зброя' : 'Магія'].map((t, i) => `<li class="${i < MSTEP[S.st] ? 'ok' : i === MSTEP[S.st] ? 'on' : ''}">${t}</li>`).join('')}</ol>`;
const mAsk = (q, L, act, sub = '') => `<h2 class="qq">${E(q)}</h2>${sub ? `<p class="mut">${sub}</p>` : ''}${L.map((x, j) => `<button type="button" class="pickrow pop" style="--i:${j}" data-a="${act}" data-v="${E(x[0])}"><b>${E(x[1])}</b>${x[2] ? `<small>${x[2]}</small>` : ''}</button>`).join('')}`;
const mEnd = (next, t) => `<button class="btn p w" data-a="mst" data-v="${next}">${t}</button><button class="btn w" data-a="mself">Далі виберу сам</button>`;
const MV = {
  cls(S) {
    const i = S.a.length;
    if (i < MQ.length) return `<p class="mut">Питання ${i + 1} з ${MQ.length + 1}${i ? '' : '. Правила знати не треба, просто уяви себе там.'}</p>` + mAsk(MQ[i].q, MQ[i].a.map((x, j) => [j, x[0] + ' ' + x[1]]), 'ma');
    return `<p class="mut">Питання ${i + 1} з ${MQ.length + 1}. Це я склав за твоїми відповідями.</p>` + mAsk('Що з цього сказав би ти?', mScore(S.a).near.map((k, j) => [j, `«${HOOK[k]}»`]), 'ma') + '<button class="btn w" data-a="ma" data-v="-1">Нічого з цього</button>';
  },
  clsR(S) {
    const k = S.cls, n = NC[k], alt = mScore(S.a).top.filter(x => x !== k).slice(0, 3);
    return `<section class="mres"><p class="mut">Усе ясно. Ти…</p><span class="gico" aria-hidden="true">${GC[k][0]}</span><h2>${CLS[k]}</h2><p class="gwho">${E(n.who)}</p><p>${E(n.play)}</p>${GC[k].slice(1).map(([i, t, d], j) => `<div class="gab pop" style="--i:${j + 1}"><span aria-hidden="true">${i}</span><div><b>${E(t)}</b><br>${E(d)}</div></div>`).join('')}<p><b>Не плутай.</b> ${E(DIFFC[k])}</p>${mEnd('sub', 'Продовжити: підклас')}</section>`
      + `<h3>Не твоє? Ще схоже на тебе</h3>${alt.map(x => `<button class="pickrow" data-a="mcls" data-v="${x}"><b>${GC[x][0]} ${CLS[x]}</b><small>${E(NC[x].who)}</small></button>`).join('')}<details class="det"><summary><b>Усі класи</b></summary><div class="chips">${Object.keys(CLS).filter(x => x !== k && !alt.includes(x)).map(x => chip('mcls', x, CLS[x])).join('')}</div></details>`;
  },
  sub(S) { const [q, o] = MS[S.cls], l = subLvl(S.cls); return mAsk(q, Object.keys(subsOf(S.cls)).filter(k => o[k]).map(k => [k, o[k]]), 'msub', `Підклас це твій напрям усередині класу «${CLS[S.cls]}». ${l > 1 ? `Запрацює з ${l} рівня.` : 'Працює одразу.'}`); },
  subR(S) {
    const x = SRD.sub[S.sub], F = x.f.slice(0, 3), T = x.sum + ' ' + F.map(f => f[1] + ' ' + f[2]).join(' ');
    return `<section class="mres"><p class="mut">${CLS[S.cls]}, а точніше…</p><span class="gico" aria-hidden="true">${MS[S.cls][1][S.sub].split(' ')[0]}</span><h2>${E(SUB[S.sub])}${bk(x.src)}</h2><p class="gwho">${E(x.sum)}</p>${termRow(T)}<h3>Що дасть</h3>${F.map(f => featCard(f)).join('')}${mEnd('race', 'Продовжити: раса')}</section><button class="btn w" data-a="mback">Вибрати інший підклас</button>`;
  },
  race(S) {
    const a = SRD.cls[S.cls].best[0][0];
    return mAsk('Глянь у дзеркало. Хто там?', Object.entries(MR).map(([k, x]) => { const R = SRD.races[subRace(k, S.cls)]; return [k, x[0] + ' ' + x[1], RB[k][0] + (R.ab[a] || R.any ? ' · <b class="fit">пасує класу</b>' : '')]; }), 'mrace', 'Раса це ким ти народився. Дає бонуси до характеристик і кілька особливих штук. Характер вигадуєш сам.');
  },
  raceR(S) {
    const R = SRD.races[S.race], a = SRD.cls[S.cls].best[0][0], fit = R.ab[a] || R.any;
    return `<section class="mres"><p class="mut">У дзеркалі…</p><span class="gico" aria-hidden="true">${MR[baseR(S.race)][0]}</span><h2>${R.uk}</h2><p class="gwho">${E(MR[baseR(S.race)][2])}</p><p>${fit ? `Класу «${CLS[S.cls]}» пасує: є бонус до головної характеристики (${AB[a].toLowerCase()}).` : `Для класу «${CLS[S.cls]}» це незвичний вибір: бонусу до головної характеристики (${AB[a].toLowerCase()}) нема. Зате такого героя запам'ятають.`}</p><p class="mut">${raceLine(R)}<br>${E(R.d)}</p>${termRow(R.d)}${mEnd(isCast(S.cls) ? 'mag' : 'wep', 'Продовжити: ' + (isCast(S.cls) ? 'магія' : 'зброя'))}</section><button class="btn w" data-a="mback">Вибрати іншу расу</button>`;
  },
  mag() { return mAsk('Навіщо тобі магія?', Object.entries(MY).map(([k, x]) => [k, x[0] + ' ' + x[1]]), 'msty', 'Під відповідь я підберу спели, а ти вибереш із трьох.'); },
  pick(S) {
    const l = S.sp.length ? 1 : 0;
    return `<p class="mut">Спел ${S.sp.length + 1} з 3</p>` + mAsk(['Чари на кожен день', 'Перший серйозний спел', 'І ще один'][S.sp.length], mSpells(S, l).map(s => [s.id, s.uk, E(s.desc.split('\n')[0].replace(/:$/, '.')) + (FUNNY[s.id] ? `<br><i>${E(FUNNY[s.id])}</i>` : '')]), 'msp', l ? 'Такі спели витрачають заряди, тож бережи їх для важливого.' : 'Це замовляння: роби його скільки завгодно.');
  },
  wep(S) { return mAsk('Що береш у руки?', MW[S.cls].map((x, j) => [j, x[0]]), 'mwep'); },
  fin(S) {
    const c = mHero(S, '');
    return `<section class="mres"><span class="gico" aria-hidden="true">${GC[S.cls][0]}</span><h2>Герой готовий!</h2><p class="gwho">${CLS[S.cls]} · ${raceOf(c).uk}<br>${E(SUB[S.sub])}</p><label class="f">Як його звати?<input id="hn" maxlength="60" placeholder="Ім'я героя" autocomplete="off"></label><button class="btn p w" data-a="mdone">Створити</button><p class="mut">Решту я підібрав сам: числа, навички, речі${isCast(S.cls) ? ', інші спели' : ''} й минуле. Потім усе можна змінити.</p></section>` + heroSum(c);
  }
};
const MAKEV = {
  make(n) {
    if (!n) { mk = [{ st: 'cls', a: [] }]; n = 0; }
    const S = mk[+n]; if (!S || !MV[S.st]) return replace('#/make');
    head('Створити героя', 1);
    $('#main').innerHTML = mBar(S) + MV[S.st](S);
  }
};
const MAKEA = {
  ma(j) { const S = mk[mAt()], a = [...S.a, +j]; mNext(a.length > MQ.length ? { st: 'clsR', a, cls: mScore(a).top[0] } : { a }); },
  mcls(k) { mNext({ st: 'clsR', cls: k }); },
  mst(st) { mNext({ st, ...(st === 'mag' ? { sp: [] } : {}) }); },
  msub(k) { mNext({ st: 'subR', sub: k }); },
  mrace(k) { mNext({ st: 'raceR', race: subRace(k, mk[mAt()].cls) }); },
  msty(k) { mNext({ st: 'pick', sty: k, sp: [] }); },
  msp(id) { const sp = [...mk[mAt()].sp, id]; mNext({ st: sp.length > 2 ? 'fin' : 'pick', sp }); },
  mwep(j) { mNext({ st: 'fin', gear: MW[mk[mAt()].cls][j][1] }); },
  mback() { back(); },
  mself() { // далі сам: вибране лишається, решта порожня й позначена знаками оклику
    const S = mk[mAt()], c = hero(S.cls, S.sub || NC[S.cls].sub, '', { race: S.race || 'human', sp: [] });
    Object.assign(c, { name: '', sub: S.sub || '', race: S.race || '', bg: '', skills: [], spells: {}, opts: clean({ chars: [{ id: 'x' }] }).chars[0].opts });
    draft = { for: 'new', ...c }; go('#/charedit/new');
  },
  mdone() {
    const name = $('#hn').value.trim(); if (!name) { $('#hn').focus(); return toast('Впиши ім\'я героя'); }
    const c = mHero(mk[mAt()], name); db.chars.push(c); ctab = 'fight'; save(); toast('Героя створено!'); mk = []; try { sessionStorage.removeItem(MKEY); } catch (e) { /* приватний режим */ } 
    const n = mAt(), to = '#/char/' + c.id; // прибрати кроки тесту з історії, щоб «назад» вело до списку героїв
    depth -= n + 1; addEventListener('hashchange', () => replace(to), { once: true }); history.go(-n);
    setTimeout(() => { if (parts()[0] === 'make') go(to); }, 500);
  },
  term(k) { gShow({ m: 'term', k }); }
};
const mkBtn = t => `<a class="mkbtn" href="#/make"><span aria-hidden="true">🧙</span><span><b>Створити героя</b><small>${t}</small></span></a>`;
