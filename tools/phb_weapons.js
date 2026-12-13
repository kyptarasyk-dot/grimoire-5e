// Перетворює таблиці зброї та обладунків з phb_misc.js на структуровані дані для розрахунку атак і КБ
const IDS = {
  'Проста ближня': 'quarterstaff mace club dagger spear light-hammer javelin greatclub handaxe sickle',
  'Проста дальня': 'light-crossbow dart shortbow sling',
  'Військова ближня': 'halberd war-pick warhammer battleaxe glaive greatsword lance longsword whip shortsword maul morningstar pike rapier greataxe scimitar trident flail',
  'Військова дальня': 'hand-crossbow heavy-crossbow longbow blowgun net'
};
const TYPE = { 'др.': 'bludgeoning', 'кол.': 'piercing', 'руб.': 'slashing' };
const PROPS = [['fin', /фехт/], ['light', /легк/], ['thrown', /метальн/], ['two', /дворучн/], ['reach', /досяжн/], ['vers', /універс/], ['heavy', /важк/], ['load', /перезаряд/], ['spec', /особлив/]];
const weapons = ref => Object.entries(ref.weapons.g).flatMap(([g, rows]) => {
  const ids = IDS[g].split(' ');
  if (ids.length !== rows.length) throw Error(g + ': ' + ids.length + ' id на ' + rows.length + ' рядків');
  return rows.map(([uk, dmg, price, pr], i) => {
    const [dice, t] = dmg.split(' '), r = (pr || '').match(/(\d+)\/(\d+)/), v = (pr || '').match(/універсальн\S* (\d+d\d+)/);
    return { id: ids[i], uk, en: ids[i].replace(/-/g, ' '), mart: g.startsWith('Військова') ? 1 : 0, rng: g.endsWith('дальня') ? 1 : 0, dice: dice === '—' ? '' : dice, type: TYPE[t] || '', price,
      p: PROPS.filter(([, re]) => re.test(pr || '')).map(x => x[0]), vers: v ? v[1] : undefined, dist: r ? [+r[1], +r[2]] : undefined };
  });
});
const AID = ['padded leather studded', 'hide chain-shirt scale breastplate half-plate', 'ring chain-mail splint plate'];
const armor = ref => Object.entries(ref.armor.g).slice(0, 3).flatMap(([, rows], g) => rows.map(([uk, ac, , note], i) =>
  ({ id: AID[g].split(' ')[i], uk, ac: parseInt(ac, 10), cat: 'lmh'[g], str: +((note || '').match(/Сила (\d+)/) || [])[1] || 0, st: g === 2 || /Скритність/.test(note || '') ? 1 : 0 })));

const ALL = ['*'], SIMPLE = ['simple'];
// Чим володіє клас: зброя (* — уся, simple — проста) та обладунки (l легкі, m середні, h важкі, s щити)
const PROF = {
  artificer: [SIMPLE, 'lms'],
  barbarian: [ALL, 'lms'], fighter: [ALL, 'lmhs'], paladin: [ALL, 'lmhs'], ranger: [ALL, 'lms'], cleric: [SIMPLE, 'lms'], warlock: [SIMPLE, 'l'],
  bard: [['simple', 'hand-crossbow', 'longsword', 'rapier', 'shortsword'], 'l'], rogue: [['simple', 'hand-crossbow', 'longsword', 'rapier', 'shortsword'], 'l'],
  monk: [['simple', 'shortsword'], ''], druid: [['club', 'dagger', 'dart', 'javelin', 'mace', 'quarterstaff', 'scimitar', 'sickle', 'sling', 'spear'], 'lms'],
  sorcerer: [['dagger', 'dart', 'sling', 'quarterstaff', 'light-crossbow'], ''], wizard: [['dagger', 'dart', 'sling', 'quarterstaff', 'light-crossbow'], '']
};
const SPROF = { armorer: [[], 'h', 3], battlesmith: [ALL, '', 3], orderdomain: [[], 'h', 1], twilight: [ALL, 'h', 1], death: [ALL, '', 1], bladesinging: [['longsword', 'rapier', 'scimitar', 'shortsword'], 'l', 2], valor: [ALL, 'ms', 3], tempest: [ALL, 'h', 1], war: [ALL, 'h', 1], life: [[], 'h', 1], nature: [[], 'h', 1] };
const DW = ['battleaxe', 'handaxe', 'light-hammer', 'warhammer'], EL = ['longsword', 'shortsword', 'shortbow', 'longbow'];
const RPROF = { 'hill-dwarf': [DW, ''], 'mountain-dwarf': [DW, 'lm'], 'high-elf': [EL, ''], 'wood-elf': [EL, ''], drow: [['rapier', 'shortsword', 'hand-crossbow'], ''] };
module.exports = { weapons, armor, PROF, SPROF, RPROF };
