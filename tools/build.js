// Збирає app/data.js з відкритих даних SRD 5.1 + наших назв, міток і виправлень.
// Запуск: node tools/build.js
const fs = require('fs'), path = require('path');
const rd = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'srd', f + '.json'), 'utf8'));
const ru = JSON.parse(fs.readFileSync(path.join(__dirname, 'spells_ru.json'), 'utf8'));
const PC = require('./phb_classes.js'), PM = require('./phb_misc.js'), PW = require('./phb_weapons.js');
require('./phb_text.js')(PC.CF, PC.SF);
const spells = rd('spells'), levels = rd('Levels'), classes = rd('Classes'), subs = rd('Subclasses');
const uk = {};
for (const l of fs.readFileSync(path.join(__dirname, 'spells_uk.txt'), 'utf8').trim().split(/\r?\n/)) {
  const [id, name, p, s] = l.split('|'); uk[id] = { name, p, s };
}
// Зони, які в базі записані неправильно або відсутні. null = зони немає.
const AREA = {
  'flame-strike': ['cylinder', 10, 40], 'ice-storm': ['cylinder', 20, 40], 'moonbeam': ['cylinder', 5, 40],
  'sleet-storm': ['cylinder', 40, 20], 'reverse-gravity': ['cylinder', 50, 100], 'magic-circle': ['cylinder', 10, 20],
  'guardian-of-faith': ['sphere', 10], 'spike-growth': ['sphere', 20], 'sunburst': ['sphere', 60], 'symbol': ['sphere', 60],
  'glyph-of-warding': ['sphere', 20], 'spirit-guardians': ['sphere', 15], 'hypnotic-pattern': ['cube', 30],
  'major-image': ['cube', 20], 'plant-growth': ['sphere', 100], 'pass-without-trace': ['sphere', 30],
  'entangle': ['square', 20], 'grease': ['square', 10], 'black-tentacles': ['square', 20], 'move-earth': ['square', 40],
  'fire-storm': ['cube', 10],
  'forbiddance': null, 'guards-and-wards': null, 'word-of-recall': null, 'telekinesis': null, 'teleport': null,
  'disintegrate': null, 'conjure-elemental': null, 'arcane-eye': null, 'magnificent-mansion': null, 'fire-shield': null,
  'wall-of-ice': null, 'mirage-arcane': null, 'teleportation-circle': null,
};
// Дамаг: [кістки, додається за кожен вищий слот, тип(и), примітка]
const DMG = {
  'acid-arrow': ['4d4+2d4', '2d4', ['acid'], '4d4 одразу і 2d4 наприкінці наступного ходу цілі'],
  'scorching-ray': ['6d6', '2d6', ['fire'], '3 промені по 2d6; +1 промінь за кожен вищий слот'],
  'flame-strike': ['8d6', '1d6', ['fire', 'radiant']],
  'ice-storm': ['2d8+4d6', '1d8', ['bludgeoning', 'cold']],
  'meteor-swarm': ['40d6', '', ['fire', 'bludgeoning']],
  'phantasmal-killer': ['4d10', '1d10', ['psychic']],
  'wall-of-fire': ['5d8', '1d8', ['fire']],
  'freezing-sphere': ['10d6', '1d6', ['cold']],
  'disintegrate': ['10d6+40', '3d6', ['force']],
  'storm-of-vengeance': ['10d6', '', ['lightning', 'thunder', 'acid', 'bludgeoning', 'cold'], 'Найсильніший раунд (3-й, блискавки); інші раунди слабші'],
  'spirit-guardians': ['3d8', '1d8', ['radiant', 'necrotic']],
  'arcane-hand': ['4d8', '2d8', ['force'], 'Удар кулаком'],
  'spike-growth': ['2d4', '', ['piercing'], 'За кожні 5 футів руху'],
  'hunters-mark': ['1d6', '', ['weapon'], 'Додатково до кожного влучання зброєю'],
  'divine-favor': ['1d4', '', ['radiant'], 'Додатково до кожного влучання зброєю'],
  'weird': ['4d10', '', ['psychic']],
  'glyph-of-warding': ['5d8', '1d8', ['acid', 'cold', 'fire', 'lightning', 'thunder'], 'Вибухові руни'],
  'bestow-curse': ['1d8', '', ['necrotic'], 'Один із варіантів прокляття'],
  'prismatic-spray': ['10d6', '', ['fire', 'acid', 'lightning', 'poison', 'cold']],
  'prismatic-wall': ['10d6', '', ['fire', 'acid', 'lightning', 'poison', 'cold'], 'За кожен шкідливий шар стіни'],
  'symbol': ['10d10', '', ['necrotic'], 'Варіант «Смерть»'],
  'forbiddance': ['5d10', '', ['radiant', 'necrotic']],
  'alter-self': ['1d6', '', ['bludgeoning', 'piercing', 'slashing'], 'Природна зброя'],
  'power-word-kill': null, 'sleep': null, 'dimension-door': null,
};
const CANTRIP = { 'eldritch-blast': { 1: '1d10', 5: '2d10', 11: '3d10', 17: '4d10' } };
const REPEAT = new Set(('arcane-sword black-tentacles blade-barrier call-lightning cloudkill control-water faithful-hound flame-blade ' +
  'flaming-sphere heat-metal incendiary-cloud insect-plague moonbeam phantasmal-killer spiritual-weapon sunbeam vampiric-touch ' +
  'wall-of-fire wall-of-thorns spirit-guardians arcane-hand spike-growth hunters-mark divine-favor weird storm-of-vengeance ' +
  'forbiddance alter-self guardian-of-faith fire-shield acid-arrow wall-of-ice bestow-curse').split(' '));
const NOTE = { 'eldritch-blast': 'Кілька променів по 1d10', 'magic-missile': '3 стріли по 1d4+1; +1 стріла за кожен вищий слот',
  'guardian-of-faith': 'Фіксовано 20 (10 при вдалому рятунку), разом до 60' };

const norm = d => String(d).split(' OR ')[0].replace(/\s+/g, '').replace(/MOD/g, 'МОД');
function addDice(base, inc, n) {           // 2d8+4d6 , 1d8 , 2 -> 4d8+4d6
  if (!inc || !n) return base;
  const [c, f] = inc.split('d').map(Number); let done = false;
  const out = base.split('+').map(t => { const m = t.match(/^(\d+)d(\d+)$/);
    if (!done && m && +m[2] === f) { done = true; return (+m[1] + c * n) + 'd' + f; } return t; });
  return done ? out.join('+') : base + '+' + c * n + 'd' + f;
}
function dmg(x) {
  if (x.index in DMG) {
    const o = DMG[x.index]; if (!o) return null; const at = {};
    at[x.level] = o[0];
    if (o[1]) for (let l = x.level + 1; l <= 9; l++) at[l] = addDice(o[0], o[1], l - x.level);
    return { at, types: o[2], note: o[3] };
  }
  if (!x.damage) return null;
  const d = x.damage[0], src = CANTRIP[x.index] || d.damage_at_slot_level || d.damage_at_character_level; if (!src) return null;
  const at = {}; for (const k in src) at[k] = norm(src[k]);
  return { at, types: d.damage_type ? [d.damage_type.index] : [] };
}
const isLand = p => p.prerequisites.find(q => q.index.startsWith('circle-of-the-land-'));
// Помилки бази у списках класів, виправлено за Книгою гравця
const ADD = { 'faerie-fire': 'bard', 'meld-into-stone': 'druid', divination: 'cleric' };
const DEL = { 'create-food-and-water': 'druid', divination: 'druid', 'arcane-eye': 'cleric' };
const clsOf = x => { const a = x.classes.map(c => c.index).filter(c => c !== DEL[x.index]); if (ADD[x.index] && !a.includes(ADD[x.index])) a.push(ADD[x.index]); return a; };
const sitOf = s => [...new Set(s.replace(/[DWR]/g, 'O'))].join(''); // підземелля, подорож і привал зведено в «поза боєм»
const scale = (base, inc, lvl) => {
  const at = {};
  if (!lvl) [1, 5, 11, 17].forEach((l, i) => at[l] = base.replace(/(\d+)d/g, (_, n) => n * (i + 1) + 'd'));
  else for (let l = lvl; l <= 9; l++) { if (l > lvl && !inc) break; at[l] = addDice(base, inc, l - lvl); }
  return at;
};
const out = spells.map(x => {
  const a = x.index in AREA ? AREA[x.index] : x.area_of_effect ? [x.area_of_effect.type, x.area_of_effect.size] : null;
  const d = dmg(x); if (d) { if (REPEAT.has(x.index)) d.rep = 1; if (!d.note) d.note = NOTE[x.index]; }
  const h = {}; for (const k in x.heal_at_slot_level || {}) h[k] = norm(x.heal_at_slot_level[k]);
  return { id: x.index, uk: uk[x.index].name, en: x.name, lvl: x.level, school: x.school.index, src: 'PHB',
    cls: clsOf(x), time: x.casting_time, range: x.range, area: a || undefined, comp: x.components.join(''),
    mat: x.material, dur: x.duration, conc: x.concentration ? 1 : 0, rit: x.ritual ? 1 : 0,
    save: x.dc ? x.dc.dc_type.index : undefined, half: x.dc && x.dc.dc_success === 'half' ? 1 : undefined, atk: x.attack_type,
    dmg: d || undefined, heal: Object.keys(h).length ? h : undefined, tags: uk[x.index].p, sit: sitOf(uk[x.index].s),
    desc: x.desc.join('\n\n'), hi: (x.higher_level || []).join('\n\n') || undefined };
});
const TCE = require('./tce.js');
out.push(...require('./phb_spells.js')(scale), ...require('./phb_spells.js')(scale, TCE.RAW, 'TCE', TCE.MATS));
Object.assign(ru, TCE.RU);
for (const s of out) { s.desc = s.desc.replace(/¶/g, '\n'); if (TCE.ART.includes(s.id) && !s.cls.includes('artificer')) s.cls.push('artificer'); const x = Object.keys(TCE.XL).filter(c => TCE.XL[c].split(' ').includes(s.id) && !s.cls.includes(c)); if (x.length) s.xl = x; }
for (const i of [...TCE.ART, ...Object.values(TCE.XL).join(' ').split(' ')]) if (!out.some(s => s.id === i)) throw Error('tce: немає ' + i);
for (const s of out) { s.ru = ru[s.id]; if (!s.ru) throw Error('немає рос. назви ' + s.id); }
const ids = new Set(out.map(s => s.id));
// Українські описи й компоненти. Англійський оригінал іде окремим файлом, який відкривається за кнопкою.
const nl = t => t.replace(/¶/g, '\n'), tr = {}, mats = {}, en = {};
for (const f of fs.readdirSync(path.join(__dirname, 'desc_uk'))) for (const l of fs.readFileSync(path.join(__dirname, 'desc_uk', f), 'utf8').trim().split(/\r?\n/)) {
  const p = l.split('|'); if (p.length < 2 || p.length > 3 || tr[p[0]]) throw Error('опис: ' + l.slice(0, 60)); tr[p[0]] = p;
}
for (const l of fs.readFileSync(path.join(__dirname, 'mats_uk.txt'), 'utf8').trim().split(/\r?\n/)) { const [i, t] = l.split('|'); mats[i] = t; }
const byId = Object.fromEntries(out.map(s => [s.id, s]));
const link = t => nl(t).replace(/\{([\w-]+)\}/g, (_, i) => { if (!byId[i]) throw Error('немає спелу ' + i); return byId[i].uk; });
for (const s of out) {
  if (!s.own) {
    const d = tr[s.id]; if (!d) throw Error('немає опису ' + s.id);
    if (!!d[2] !== !!s.hi && s.id !== 'dominate-beast') console.log('УВАГА, вищі круги:', s.id);
    en[s.id] = [s.desc, s.hi]; s.desc = link(d[1]); s.hi = d[2] ? link(d[2]) : undefined; delete tr[s.id];
  }
  if (/[A-Za-z]{3}/.test(s.mat || '')) { if (!mats[s.id]) throw Error('немає компонента ' + s.id); s.mat = mats[s.id]; }
}
if (Object.keys(tr).length) throw Error('зайві описи: ' + Object.keys(tr));
fs.writeFileSync(path.join(__dirname, '..', 'app', 'desc_en.js'), '// Згенеровано tools/build.js. SRD 5.1, CC-BY 4.0.\nconst EN=' + JSON.stringify(en) + ';\n');
// Магічні предмети: назви й описи в items_uk/*.txt, англійські назви зі SRD
const items = [], miEn = Object.fromEntries(rd('MagicItems').filter(x => !x.variant).map(x => [x.index, x.name])), ALLK = 'ba br cl dr fi mo pa ra ro so wa wi ar'.split(' ');
const lines = f => fs.readFileSync(path.join(__dirname, f), 'utf8').trim().split(/\r?\n/).filter(l => l && l[0] !== '#');
for (const f of fs.readdirSync(path.join(__dirname, 'items_uk'))) for (const l of fs.readFileSync(path.join(__dirname, 'items_uk', f), 'utf8').trim().split(/\r?\n/)) {
  if (l[0] === '#') continue;
  const [id, name, type, rar, att, who, d, v] = l.split('|'); if (!miEn[id] || !d) throw Error('предмет: ' + l.slice(0, 60));
  const [open, secret] = d.split('¶!'), ac = att.split(' ').filter(x => ALLK.includes(x));
  items.push({ id, uk: name, en: miEn[id], type, rar: rar.split(' '), need: att === '0' ? 0 : att === 'дварф' ? att : 1, att: ac, who: who.split(' '), d: link(open), secret: secret && link(secret),
    vars: v ? v.split(';').map(x => x.split('=')) : [], sp: [...new Set([...d.matchAll(/\{([\w-]+)\}/g)].map(m => m[1]))] });
  delete miEn[id];
}
for (const l of lines('items_new.txt')) {
  const [id, name, en, src, type, rar, att, who, d, v, use, fun] = l.split('|'); if (!d || items.some(x => x.id === id)) throw Error('новий предмет: ' + l.slice(0, 60));
  const [open, secret] = d.split('¶!');
  items.push({ id, uk: name, en, src, type, rar: rar.split(' '), need: att === '0' ? 0 : 1, att: att.split(' ').filter(x => ALLK.includes(x)), who: who.split(' '), d: link(open), secret: secret && link(secret), vars: v ? v.split(';').map(x => x.split('=')) : [], sp: [...new Set([...d.matchAll(/\{([\w-]+)\}/g)].map(m => m[1]))], use: use || undefined, fun: fun || undefined });
}
for (const l of lines('items_plus.txt')) { const [id, use, fun] = l.split('|'), it = items.find(x => x.id === id); if (!it) throw Error('пояснення без предмета ' + id); it.use = use; it.fun = fun || undefined; }
if (Object.keys(miEn).length) throw Error('немає предметів: ' + Object.keys(miEn));
const cls = {};
for (const c of classes) {
  const ch = c.proficiency_choices.find(p => JSON.stringify(p).includes('"skill-'));
  const rows = levels.filter(l => l.class.index === c.index && !l.subclass).sort((a, b) => a.level - b.level);
  const caster = rows.some(r => r.spellcasting);
  cls[c.index] = { hd: c.hit_die, saves: c.saving_throws.map(s => s.index), skillN: ch.choose,
    f: PC.CF[c.index], asi: PC.ASI[c.index] || [4, 8, 12, 16, 19], best: PM.BEST[c.index],
    skills: ch.from.options.map(o => o.item.index.replace('skill-', '')),
    ability: caster ? c.spellcasting.spellcasting_ability.index : undefined,
    lv: caster ? rows.map(r => { const s = r.spellcasting || {}; return { c: s.cantrips_known || 0, k: s.spells_known || 0,
      s: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => s['spell_slots_level_' + n] || 0) }; }) : undefined };
}
const mod = PM.BEST && levels.filter(l => l.class.index === 'paladin' && !l.subclass).sort((a, b) => a.level - b.level);
cls.artificer = { ...TCE.ARTCLS, f: TCE.CF.artificer, lv: mod.map((r, i) => ({ c: i >= 13 ? 4 : i >= 9 ? 3 : 2, k: 0, s: i ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => r.spellcasting?.['spell_slots_level_' + n] || 0) : [2, 0, 0, 0, 0, 0, 0, 0, 0] })) };
for (const c in TCE.OPTF) cls[c].of = TCE.OPTF[c];
Object.assign(PC.SF, TCE.SF); Object.assign(PC.SS, TCE.SS);
for (const k in TCE.MORE) PM.OPTS[k].l.push(...TCE.MORE[k].map(t => { const [n, d, l] = t.split('|'); return [n, d, l ? +l : undefined, 'TCE']; }));
PM.OPTS.infu = { uk: 'Вливання', who: [['artificer', '', { 2: 4, 6: 6, 10: 8, 14: 10, 18: 12 }]], l: TCE.INFU.map(x => [x[0], x[1], x[2], 'TCE']) };
PM.FEATS.push(...TCE.FEATS);
const sub = {};
for (const k in PC.SF) sub[k] = { ...PC.SF[k], spells: PC.SS[k] || [] };
for (const s of subs) {
  if (PC.SS[s.index]) continue;
  sub[s.index].spells = (s.spells || []).map(p => {
    const land = isLand(p); return [p.spell.index, +p.prerequisites[0].index.split('-').pop(), land ? land.index.replace('circle-of-the-land-', '') : undefined];
  });
}
sub.land.spells.push(...PC.UNDERDARK.map(p => [...p, 'underdark']));
for (const k in sub) for (const [i] of sub[k].spells) if (!ids.has(i)) throw Error(k + ': немає спелу ' + i);
for (const r of Object.values(PM.RACES)) for (const [i] of r.spells) if (!ids.has(i)) throw Error('раса: немає спелу ' + i);
fs.writeFileSync(path.join(__dirname, '..', 'app', 'data.js'),
  '// Згенеровано tools/build.js. Не редагуй вручну.\nconst SRD=' + JSON.stringify({ spells: out, cls, sub, races: PM.RACES, bgs: PM.BGS, opts: PM.OPTS, feats: PM.FEATS, ref: PM.REF,
    weapons: PW.weapons(PM.REF), armor: PW.armor(PM.REF), prof: PW.PROF, sprof: PW.SPROF, rprof: PW.RPROF, items }) + ';\n');
console.log(Object.keys(sub).length, 'підкласів,', Object.keys(PM.RACES).length, 'рас,', Object.keys(PM.BGS).length, 'передісторій,', PM.FEATS.length, 'рис,', Object.entries(PM.OPTS).map(([k, o]) => k + ' ' + o.l.length).join(', '));
console.log(out.length, 'спелів,', out.filter(s => s.dmg).length, 'з дамагом');
for (const c in cls) if (cls[c].lv) console.log(c, cls[c].ability, 'L5', JSON.stringify(cls[c].lv[4]), 'L20', JSON.stringify(cls[c].lv[19]));
for (const i of ['scorching-ray', 'ice-storm', 'flame-strike', 'eldritch-blast', 'disintegrate']) console.log(i, JSON.stringify(out.find(s => s.id === i).dmg));

/* Поради щодо спелів і повні описи вмінь із прикладами: теж окремий файл */
const rec = { cls: {}, sub: {} }, full = {};
{ let m = 'sub'; for (const l of fs.readFileSync(path.join(__dirname, 'rec.txt'), 'utf8').split(/\r?\n/)) { if (l === '## cls') m = 'cls'; if (!l || l[0] === '#') continue; const [k, w, s] = l.split('|'), L = s.split(' '); if (!(m === 'sub' ? sub : cls)[k]) throw Error('поради: ' + k); L.forEach(i => { if (!ids.has(i)) throw Error('поради ' + k + ': ' + i); }); rec[m][k] = m === 'sub' ? [w, L] : L; } }
for (const f of fs.readdirSync(path.join(__dirname, 'full'))) { let k = ''; for (const l of fs.readFileSync(path.join(__dirname, 'full', f), 'utf8').split(/\r?\n/)) { if (l.startsWith('## ')) { k = l.slice(3); full[k] ??= {}; continue; } if (!l || l[0] === '#') continue; const p = l.split('|'); if (p.length !== 3) throw Error(f + ': ' + l.slice(0, 60)); full[k][p[0]] = [p[1], p[2]]; } }
{ const miss = [], use = new Set(), chk = (k, n, w) => { const s = /^Знавець (огородження|призову|віщування|очарування|втілення|ілюзії|некромантії|перетворення)$/.test(n) ? 'Знавець школи' : n, x = full[k]?.[n] ? k + '|' + n : full['*']?.[s] ? '*|' + s : ''; x ? use.add(x) : miss.push(w + ' ' + n); if (x[0] === '*') (full[k] ??= {})[n] = full['*'][s]; };
  for (const c in cls) [...cls[c].f, ...(cls[c].of || [])].forEach(f => chk(c, f[1], c)); for (const s in sub) sub[s].f.forEach(f => chk(s, f[1], s));
  for (const o in PM.OPTS) PM.OPTS[o].l.forEach(f => chk(o, f[0], o)); PM.FEATS.forEach(f => chk('feats', f[0], 'риса')); for (const r of Object.values(PM.RACES)) chk('races', r.uk, 'раса'); for (const r of Object.values(PM.BGS)) chk('bgs', r.uk, 'передісторія');
  for (const k in full) for (const n in full[k]) if (!use.has(k + '|' + n) && !use.has('*|' + n) && !/^Знавець /.test(n)) console.log('опис без уміння:', k, n);
  console.log('без повного опису:', miss.length, miss.slice(0, process.env.MISS ? 999 : 5).join('; ')); delete full['*']; }
fs.writeFileSync(path.join(__dirname, '..', 'app', 'full_data.js'), '// Згенеровано tools/build.js. Описи й поради власні.\nconst FULL=' + JSON.stringify(full) + ';\nconst REC=' + JSON.stringify(rec) + ';\n');

/* Монстри: окремий файл, щоб основні дані не розросталися */
const MON = require('./monsters.js')(new Set(out.map(s => s.id)));
MON.warn.forEach(w => console.log('монстри:', w));
fs.writeFileSync(path.join(__dirname, '..', 'app', 'mon_data.js'), '// Згенеровано tools/build.js. Частина чисел із SRD 5.1, CC-BY 4.0. Описи власні.\nconst MON=[\n' + MON.map(m => JSON.stringify(m).replace(/темнозір/g, 'темний зір')).join(',\n') + '\n];\n');
console.log('монстрів:', MON.length);
