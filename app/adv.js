'use strict';
/* Генератор пригод: сюжет + сцени + бої під рівень групи + нагорода */

/* Досвід на одного героя: легкий, середній, важкий, смертельний бій */
const XPT = [0, [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400], [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
const XMUL = [.5, 1, 1.5, 2, 2.5, 3, 4];
const xmul = (c, n) => XMUL[(c < 2 ? 1 : c < 3 ? 2 : c < 7 ? 3 : c < 11 ? 4 : c < 15 ? 5 : 6) + (n < 3 ? 1 : n > 5 ? -1 : 0)] || 4;
const fxp = M => M.reduce((s, [id, c]) => s + MONS[id].xp * c, 0), fadj = (M, n) => fxp(M) * xmul(M.reduce((s, x) => s + x[1], 0), n);
const FDIF = ['Дуже легкий бій', 'Легкий бій', 'Середній бій', 'Важкий бій', 'Смертельно небезпечний бій'];
const fdif = (M, lv, n) => FDIF[XPT[lv].filter(x => fadj(M, n) >= x * n * .97).length];
/* Мирні істоти, яких не варто ставити ворогами */
const KIND_M = new Set('street-urchin fence commoner flumph pixie faerie-dragon galeb-duhr myconid-sprout myconid-adult myconid-sovereign rival-hero mirror-bandit con-artist noble acolyte priest druid unicorn treant blink-dog sprite satyr dryad deep-gnome-svirfneblin centaur giant-eagle giant-owl giant-elk pegasus merfolk tax-collector seahorse sea-horse frog shrieker gas-spore aarakocra githzerai-monk githzerai-zerth homunculus awakened-shrub awakened-tree shield-guardian storm-giant empyrean gold-dragon-wyrmling'.split(' '));
/* Ватажки, які бувають лише в одному екземплярі */
const SOLO = new Set('guildmaster bandit-queen cult-leader pirate-captain bounty-hunter masked-thief noble-villain hobgoblin-warlord orc-war-chief lizard-king kuo-toa-archpriest archmage lich demilich death-knight sahuagin-baron bugbear-chief goblin-boss gnoll-pack-lord pirate-witch goblin-cook mummy-lord bandit-captain vampire tarrasque kraken double-agent'.split(' '));
const foe = m => !KIND_M.has(m.id) && m.ty !== 'celestial' && m.at?.length && m.cr >= .125 && !/добрий/.test(m.al || '');
const byT = (L, ty) => L.filter(m => ty.includes(m.ty));

/* Бій: 1–8 ворогів приблизно на потрібну складність d (0 легкий … 3 смертельний) */
function genFight(ty, env, lv, n, d) {
  const B = XPT[lv][d] * n, fit = M => { const x = fadj(M, n); return x >= B * .65 && x <= B * 1.1; }, all = MON.filter(foe);
  for (const L of [byT(all, ty).filter(m => m.env.includes(env)), all.filter(m => m.env.includes(env)), byT(all, ty), all]) {
    const O = L.map(m => range(1, SOLO.has(m.id) ? 1 : 8).filter(c => fit([[m.id, c]])).map(c => [m, c])).filter(x => x.length);
    if (!O.length) continue;
    if (chance(.45)) { // ватажок і його почет
      const A = []; for (let i = 0; i < 60; i++) { const a = one(L), b = one(L); if (a !== b && !SOLO.has(b.id) && a.xp > b.xp && a.ty === b.ty) { const M = [[a.id, 1], [b.id, 2 + rnd(4)]]; if (fit(M)) A.push(M); } }
      if (A.length) return one(A);
    }
    const [m, c] = wpick(one(O), x => x[1] > 6 ? .4 : 1); return [[m.id, c]];
  }
  return [['bandit', Math.max(1, n)]];
}
/* Лиходій із почтом */
function genBoss(P, env, lv, n, no) {
  const T = XPT[lv].map(x => x * n), top = T[3] / (n < 3 ? 1.5 : 1), T0 = P.v.split(' '), okB = m => m && m.id !== no && m.at?.length && m.xp <= top && m.xp >= T[0] * .8;
  const fav = P.vi.split(' ').map(i => MONS[i]), smart = MON.filter(m => foe(m) && m.st[3] >= 8 && T0.includes(m.ty) && m.cr >= .25);
  let L = fav.filter(okB); if (!L.length || chance(.35)) { const W = smart.filter(m => okB(m) && m.xp >= T[1] * .8), E1 = W.filter(m => m.env.includes(env)); L = E1.length ? E1 : W.length ? W : L; }
  if (!L.length) L = [...fav, ...smart].filter(m => m && m.id !== no && m.xp <= top).sort((a, b) => b.xp - a.xp).slice(0, 5); // високі рівні: найсильніші з доречних
  const b = one(L.length ? L : smart.sort((a, b) => a.xp - b.xp).slice(0, 3)), M = [[b.id, 1]], mi = byT(MON.filter(foe), P.mi.split(' ')).filter(m => m.id !== b.id && (m.xp <= b.xp * .6 || b.xp < T[0]) && m.xp >= T[2] / 60);
  if (fadj(M, n) < T[2] * .9) {
    const near = mi.filter(m => m.env.includes(env)), O = [];
    for (const m of near.length > 3 ? near : mi) for (let c = 1; c <= (SOLO.has(m.id) ? 1 : 6); c++) { const x = fadj([...M, [m.id, c]], n); if (x >= T[2] * .75 && x <= T[2] * 1.2) O.push([m.id, c]); }
    if (O.length) M.push(one(O));
  }
  return M;
}

const ALEN = { 1: ['Коротка', '2–3 години'], 2: ['Звичайна', 'один вечір'], 3: ['Довга', '2–3 вечори'] };
const AFI = { 0: 'Тільки фінал', 1: 'Мало', 2: 'Середньо', 3: 'Багато' };
const blankAdv = () => ({ cfg: { lv: 1, n: 4, tone: '', env: '', len: 2, fi: 1 }, cur: null, list: [], seen: [] });
const idx = (L, no) => { let i = rnd(L.length); if (L.length > 1) while (i === no) i = rnd(L.length); return i; };
const pickR = (env, used = []) => { const L = ROADS.map((r, i) => i).filter(i => !used.includes(i) && (ROADS[i][0] === '*' || ROADS[i][0].includes(env))), own = L.filter(i => ROADS[i][0] !== '*'); return one(own.length && chance(.6) ? own : L.length ? L : [0]); };
function mkFight(A, P, d) { const m = genFight(P.mi.split(' '), A.env, A.lv, A.n, d); return { k: 'f', m, i: rnd(WANT[MONS[m[0][0]].ty].length), g: rnd(FIELD.length) }; }
const mkLoot = A => genLoot({ t: A.lv < 5 ? 1 : A.lv < 11 ? 2 : A.lv < 17 ? 3 : 4, s: [4, 6, 8][A.len - 1], loc: PLOT[A.p].loc, curse: db.loot.cfg.curse, party: db.loot.cfg.party });
const mkEx = () => { const N = []; while (N.length < 4) { const i = rnd(PEOPLE.length); if (!N.includes(i)) N.push(i); } return { t: rnd(TAVERN.length), r: rnd(RUMOR.length), w: rnd(WEATHER.length), n: N }; };
function genAdv(c) {
  const D = db.adv, K = Object.keys(PLOT), inE = k => !c.env || PLOT[k].env.includes(c.env), inT = k => !c.tone || PLOT[k].t.includes(c.tone);
  let L = K.filter(k => inE(k) && inT(k)), miss = !L.length; if (miss) L = K.filter(inE);
  const fresh = L.filter(k => !D.seen.includes(k)), p = fresh.length ? one(fresh) : L.sort((a, b) => D.seen.indexOf(a) - D.seen.indexOf(b))[0], P = PLOT[p];
  D.seen = [...D.seen.filter(x => x !== p), p].slice(-20);
  const A = { id: uid(), p, ti: rnd(P.n.length), env: c.env || one([...P.env]), lv: c.lv, n: c.n, len: c.len, tone: c.tone && !miss ? c.tone : P.t[0], s: rnd(TOWNS.length), npc: rnd(PEOPLE.length), q: rnd(QUIRK.length), w: rnd(WEAK.length), tw: rnd(P.tw.length) };
  A.boss = genBoss(P, A.env, A.lv, A.n);
  const pl = i => ({ k: 'p', i }), r1 = pickR(A.env), r2 = pickR(A.env, [r1]);
  const B = c.len === 1 ? [pl(0), { k: 'r', i: r1 }, pl(1)] : c.len === 2 ? [pl(0), { k: 'r', i: r1 }, pl(1), { k: 'q', i: rnd(PUZZ.length) }, pl(2)] : [pl(0), { k: 'r', i: r1 }, pl(1), { k: 'q', i: rnd(PUZZ.length) }, pl(2), { k: 'r', i: r2 }, pl(3)];
  // бої стають між сценами; перша сцена завжди без бою
  const pos = { 1: [[2], [2, 3], [1, 2, 3]], 2: [[3], [2, 4], [1, 3, 5]], 3: [[4], [2, 5], [2, 4, 6]] }[c.len][c.fi - 1] || [];
  for (const i of [...pos].reverse()) B.splice(i, 0, mkFight(A, P, i === pos.at(-1) && c.fi > 1 ? 2 : rnd(2)));
  A.bt = B; A.loot = mkLoot(A); A.ex = mkEx();
  return [A, miss];
}

/* ---------- Вигляд ---------- */
const monL = M => M.map(([id, c]) => `<a class="btn" href="#/monster/${id}">${c > 1 ? c + ' × ' : ''}${E(MONS[id].uk)}</a>`).join(' ');
const monT = M => M.map(([id, c]) => `${c > 1 ? c + ' × ' : ''}${MONS[id].uk}`).join(', ');
const reB = (k, t = 'Замінити') => `<button class="re" data-a="are" data-v="${k}" aria-label="${t}">↻</button>`;
const musB = (k, t = 'Музика') => `<button class="btn mus" data-a="sscene" data-v="${k}">♪ ${t}</button>`;
const fightH = (M, A) => `<div class="chips" style="margin:8px 0 4px">${monL(M)}</div><p class="mut" style="margin:0">${fdif(M, A.lv, A.n)} для вашої групи. Досвід: по ${uaN(Math.round(fxp(M) / A.n))} кожному.</p>`;
/* Сцена: [мітка, назва, текст, додаткове, колір] */
function beat(b, P) {
  if (b.k === 'p') { const s = P.s[b.i]; return ['Сюжет', s[0], s[1], '', 'h']; }
  if (b.k === 'r') { const s = ROADS[b.i]; return ['По дорозі', s[1], s[2], '', 's']; }
  if (b.k === 'q') { const s = PUZZ[b.i]; return ['Загадка', s[0], s[1], `Розгадка: ${s[2]}¶Якщо ніяк: ${s[3]}`, 'r']; }
  const w = WANT[MONS[b.m[0][0]].ty]; const x = w[b.i % w.length];
  return ['Бій', monT(b.m), `${x[0]}.`, `Місце: ${FIELD[b.g]}.¶Без бою: ${x[1]}.`, 'a'];
}
const advT = A => PLOT[A.p].n[A.ti];
const advCard = A => `<a class="pickrow" href="#/adv/${A.id}"><b>${E(advT(A))}</b><small>${TONE[A.tone][0]} · ${MENV[A.env].toLowerCase()} · ${A.lv} рівень, гравців: ${A.n}</small></a>`;
const getA = id => id === 'cur' ? db.adv.cur : db.adv.list.find(a => a.id === id) || (db.adv.cur?.id === id ? db.adv.cur : null);
const bold = t => mft(t).replace(/^([^:]{3,16}:)/, '<b>$1</b>');
const npcH = p => `<b>${E(p[0])}</b>, ${E(p[1])}`;

const ADVV = {
  adv(id) {
    const D = db.adv, c = D.cfg;
    if (id) {
      const A = getA(id); if (!A) return replace('#/adv');
      const P = PLOT[A.p], N = PEOPLE[A.npc], V0 = MONS[A.boss[0][0]], kept = D.list.includes(A), T = TOWNS[A.s];
      head(advT(A), 1);
      let no = 0;
      $('#main').innerHTML = `<div id="adv" data-id="${A.id}"></div><p style="margin:0 0 8px"><span class="tag big">${TONE[A.tone][0]}</span> <span class="tag big">${MENV[A.env]}</span> <span class="tag big">${A.lv} рівень</span> <span class="tag big">Гравців: ${A.n}</span> <span class="tag big">${ALEN[A.len][1]}</span></p>`
        + `<div class="row" style="margin-bottom:12px"><button class="btn p" style="width:100%" data-a="agen">Інша пригода</button><button class="btn g" data-a="akeep">${kept ? 'Видалити' : 'Зберегти'}</button><button class="btn g" data-a="acopy">Скопіювати</button></div>`
        + sec('Прочитай гравцям', `<p class="say">${E(P.say)}</p>${musB(A.tone === 'h' ? 'haunt' : ENV_SC[A.env], 'Увімкнути музику')}`)
        + sec('Що насправді сталося', `<p style="margin:0">${E(P.tr)}</p>`)
        + `<section><h2>Хто просить про допомогу ${reB('npc')}</h2><p>${npcH(N)}, селище ${E(T)}. ${E(N[2])}.</p><p style="margin:0"><b>Хоче:</b> ${E(N[3])}.<br><b>Таємниця:</b> ${E(N[4])}.</p></section>`
        + `<section><h2>Лиходій ${reB('boss')}</h2><p><a class="btn" href="#/monster/${V0.id}">${E(V0.uk)}</a></p><p>${E(V0.d)}</p><p style="margin:0"><b>Звичка:</b> ${E(QUIRK[A.q])}.<br><b>Слабке місце:</b> ${E(WEAK[A.w])}.</p></section>`
        + `<h2 class="grp">Сцени</h2><p class="mut">Познач зіграну галочкою. Порядок можна міняти: гравці однак підуть не туди.</p>`
        + A.bt.map((b, i) => { const [l, t, d, x, k] = beat(b, P); return `<div class="sc k-${k} ${b.ok ? 'done' : ''}"><div class="sch"><span><small>${++no}. ${l}</small><b>${E(t)}</b></span>${b.k === 'p' ? '' : reB('b' + i, 'Інша сцена')}<button class="re" data-a="aok" data-v="${i}" aria-pressed="${!!b.ok}" aria-label="Зіграно">${b.ok ? '✓' : '○'}</button></div><div class="scb"><p>${mft(d)}</p>${b.k === 'f' ? fightH(b.m, A) + musB('fight', 'Музика бою') : ''}${x ? `<ul>${x.split('¶').map(s => `<li>${bold(s)}</li>`).join('')}</ul>` : ''}</div></div>`; }).join('')
        + `<div class="sc k-a fin"><div class="sch"><span><small>Фінал</small><b>${E(P.f[0])}</b></span></div><div class="scb"><p>${mft(P.f[1])}</p>${fightH(A.boss, A)}${musB('boss', 'Музика фіналу')}<p style="margin-bottom:0"><b>Без бою:</b> ${E(P.pe)}</p></div></div>`
        + `<section><h2>Несподіваний поворот ${P.tw.length > 1 ? reB('tw') : ''}</h2><p style="margin:0">${E(P.tw[A.tw])}.</p></section>`
        + sec('Підказки, які можна знайти', `<ul style="margin:0">${P.cl.map(x => `<li>${E(x)}.</li>`).join('')}</ul><p class="mut" style="margin:8px 0 0">Якщо гравці застрягли, просто дай їм одну, хай де вони шукають.</p>`)
        + `<section><h2>Нагорода ${reB('loot')}</h2><ul style="margin:0 0 10px">${[...'cmgaho'].flatMap(k => A.loot.filter(e => e.k === k)).map(e => `<li>${e.k === 'm' ? `<a href="#/item/${e.id}">${E(titleE(e))}</a>` : E(titleE(e))}${'ga'.includes(e.k) ? ` <span class="mut">${uaN(e.val)} зм</span>` : ''}</li>`).join('')}</ul><button class="btn" data-a="aloot">Відкрити в генераторі луту</button></section>`
        + `<section><h2>Про всяк випадок ${reB('ex')}</h2><dl><dt>Погода</dt><dd>${E(WEATHER[A.ex.w])}</dd><dt>Корчма</dt><dd>${E(TAVERN[A.ex.t])}</dd><dt>Чутка</dt><dd>${E(RUMOR[A.ex.r])}</dd><dt>Перехожі</dt><dd>${A.ex.n.filter(i => i !== A.npc).slice(0, 3).map(i => `${npcH(PEOPLE[i])}. ${E(PEOPLE[i][2])}.`).join('<br>')}</dd></dl></section>`;
      return;
    }
    head('Генератор пригод', 1);
    $('#main').innerHTML = `<button class="btn p w" style="margin:0 0 12px" data-a="alucky">Здивуй мене</button><p class="mut">Програма сама обере настрій, місце й довжину. Рівень і кількість гравців візьме звідси.</p>`
      + `<section><h2>Група</h2><label class="srt"><span>Рівень</span><select data-i="alv">${opts(Object.fromEntries(range(1, 20).map(n => [n, n])), c.lv)}</select></label><h3>Скільки гравців</h3>${chips(Object.fromEntries(range(1, 8).map(n => [n, n])), [c.n], 'ac:n')}</section>`
      + `<section><h2>Настрій</h2><div class="g2">${Object.entries({ '': ['Будь-який', 'Хай буде сюрприз'], ...TONE }).map(([k, t]) => `<button class="pickrow ${c.tone === k ? 'on' : ''}" aria-pressed="${c.tone === k}" data-a="ac:tone" data-v="${k}"><b>${t[0]}</b><small>${t[1]}</small></button>`).join('')}</div></section>`
      + `<section><h2>Де</h2>${chips({ '': 'Будь-де', ...MENV }, [c.env], 'ac:env')}</section>`
      + `<section><h2>Довжина</h2><div class="g3">${Object.entries(ALEN).map(([k, t]) => `<button class="chip ${c.len == k ? 'on' : ''}" aria-pressed="${c.len == k}" data-a="ac:len" data-v="${k}"><b>${t[0]}</b><small>${t[1]}</small></button>`).join('')}</div><h3>Скільки боїв</h3>${chips(AFI, [c.fi], 'ac:fi')}<p class="mut" style="margin:8px 0 0">Кожен бій і навіть фінал можна пройти без бійки: підказка є в кожній сцені.</p></section>`
      + `<button class="btn p w" data-a="agen">Створити пригоду</button>` + (D.cur && !D.list.includes(D.cur) ? `<h3>Остання</h3>${advCard(D.cur)}` : '') + (D.list.length ? `<h3>Збережені: ${D.list.length}</h3>${D.list.map(advCard).join('')}` : '');
  }
};
const curA = () => getA(parts()[1]);
const ADVA = {
  agen() { const [A, miss] = genAdv(db.adv.cfg); db.adv.cur = A; save(); if (miss) toast('Із таким настроєм тут сюжету ще немає, тож настрій інший'); if (parts()[1]) replace('#/adv/' + A.id); else go('#/adv/' + A.id); },
  alucky() { const c = db.adv.cfg, [A] = genAdv({ lv: c.lv, n: c.n, tone: '', env: '', len: 1 + rnd(3), fi: 1 + rnd(2) }); db.adv.cur = A; save(); go('#/adv/' + A.id); },
  akeep() {
    const D = db.adv, A = curA(), i = D.list.indexOf(A);
    if (i >= 0) { if (!confirm('Видалити цю пригоду зі збережених?')) return; D.list.splice(i, 1); D.cur = A; toast('Видалено зі збережених'); } else { D.list.unshift(A); toast('Збережено в генераторі пригод'); }
    done();
  },
  aok(i) { const b = curA().bt[i]; b.ok = !b.ok; done(); },
  are(k) {
    const A = curA(), P = PLOT[A.p];
    if (k === 'npc') A.npc = idx(PEOPLE, A.npc);
    else if (k === 'boss') { A.boss = genBoss(P, A.env, A.lv, A.n, A.boss[0][0]); A.q = idx(QUIRK, A.q); A.w = idx(WEAK, A.w); }
    else if (k === 'tw') A.tw = idx(P.tw, A.tw);
    else if (k === 'loot') A.loot = mkLoot(A);
    else if (k === 'ex') A.ex = mkEx();
    else { const i = +k.slice(1), b = A.bt[i]; A.bt[i] = b.k === 'r' ? { k: 'r', i: pickR(A.env, A.bt.filter(x => x.k === 'r').map(x => x.i)) } : b.k === 'q' ? { k: 'q', i: idx(PUZZ, b.i) } : mkFight(A, P, rnd(3)); }
    done();
  },
  aloot() { const A = curA(); Object.assign(db.loot.cfg, { t: A.lv < 5 ? 1 : A.lv < 11 ? 2 : A.lv < 17 ? 3 : 4, loc: PLOT[A.p].loc, s: [4, 6, 8][A.len - 1] }); db.loot.res = structuredClone(A.loot); save(); go('#/loot/result'); },
  async acopy() {
    const A = curA(), P = PLOT[A.p], N = PEOPLE[A.npc], V0 = MONS[A.boss[0][0]];
    const t = [`${advT(A).toUpperCase()}`, `${TONE[A.tone][0]}, ${MENV[A.env].toLowerCase()}, ${A.lv} рівень, гравців: ${A.n}`, `ПРОЧИТАЙ ГРАВЦЯМ\n${P.say}`, `НАСПРАВДІ\n${P.tr}`, `ЗАМОВНИК\n${N[0]}, ${N[1]}, селище ${TOWNS[A.s]}. ${N[2]}. Хоче: ${N[3]}. Таємниця: ${N[4]}.`, `ЛИХОДІЙ\n${V0.uk}. ${QUIRK[A.q]}. Слабке місце: ${WEAK[A.w]}.`,
      ...A.bt.map((b, i) => { const [l, n, d, x] = beat(b, P); return `${i + 1}. ${l.toUpperCase()}: ${n}\n${d}${x ? '\n' + x.replace(/¶/g, '\n') : ''}`; }), `ФІНАЛ: ${P.f[0]}\n${P.f[1]}\nВороги: ${monT(A.boss)}\nБез бою: ${P.pe}`, `ПОВОРОТ\n${P.tw[A.tw]}.`, `ПІДКАЗКИ\n${P.cl.map(x => '• ' + x).join('\n')}`, `НАГОРОДА\n${A.loot.map(e => '• ' + titleE(e)).join('\n')}`].join('\n\n');
    try { await navigator.clipboard.writeText(t); toast('Скопійовано'); } catch (e) { prompt('Скопіюй текст:', t); }
  }
};
for (const k of ['n', 'tone', 'env', 'len', 'fi']) ADVA['ac:' + k] = v => { db.adv.cfg[k] = ['tone', 'env'].includes(k) ? v : +v; done(); };
document.addEventListener('change', e => { if (e.target.dataset.i === 'alv') { db.adv.cfg.lv = +e.target.value; save(); } });

/* Перевіряє збережені пригоди: усе, що не впізнали, відкидаємо */
function fixAdv(x) {
  const b = blankAdv(), c = x?.cfg || {}, has = (L, i) => Number.isInteger(i) && i >= 0 && i < L.length;
  const inN = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const mons = M => Array.isArray(M) && M.length > 0 && M.length < 5 && M.every(m => Array.isArray(m) && Object.hasOwn(MONS, m[0]) && inN(m[1], 1, 20, 0));
  const one1 = A => {
    if (!A || typeof A.id !== 'string' || !/^\w+$/.test(A.id) || !Object.hasOwn(PLOT, A.p)) return null;
    const P = PLOT[A.p], ex = A.ex || {};
    if (!has(P.n, A.ti) || !Object.hasOwn(MENV, A.env) || !Object.hasOwn(TONE, A.tone) || !inN(A.lv, 1, 20, 0) || !inN(A.n, 1, 8, 0) || !inN(A.len, 1, 3, 0) || !has(TOWNS, A.s) || !has(PEOPLE, A.npc) || !has(QUIRK, A.q) || !has(WEAK, A.w) || !has(P.tw, A.tw) || !mons(A.boss)) return null;
    if (!has(TAVERN, ex.t) || !has(RUMOR, ex.r) || !has(WEATHER, ex.w) || !Array.isArray(ex.n) || !ex.n.every(i => has(PEOPLE, i))) return null;
    const bt = (Array.isArray(A.bt) ? A.bt : []).filter(b => b && (b.k === 'p' ? has(P.s, b.i) : b.k === 'r' ? has(ROADS, b.i) : b.k === 'q' ? has(PUZZ, b.i) : b.k === 'f' && mons(b.m) && has(FIELD, b.g) && Number.isInteger(b.i) && b.i >= 0)).map(b => ({ ...b, ok: !!b.ok }));
    return { id: A.id, p: A.p, ti: A.ti, env: A.env, lv: A.lv, n: A.n, len: A.len, tone: A.tone, s: A.s, npc: A.npc, q: A.q, w: A.w, tw: A.tw, boss: A.boss, bt, ex: { t: ex.t, r: ex.r, w: ex.w, n: ex.n }, loot: fixLoot({ res: A.loot }).res };
  };
  const list = (Array.isArray(x?.list) ? x.list : []).map(one1).filter(Boolean), cur = one1(x?.cur);
  return { cfg: { lv: inN(c.lv, 1, 20, 1), n: inN(c.n, 1, 8, 4), tone: Object.hasOwn(TONE, c.tone) ? c.tone : '', env: Object.hasOwn(MENV, c.env) ? c.env : '', len: inN(c.len, 1, 3, 2), fi: inN(c.fi, 0, 3, 1) }, list, cur: cur && (list.find(a => a.id === cur.id) || cur), seen: (Array.isArray(x?.seen) ? x.seen : []).filter(k => Object.hasOwn(PLOT, k)).slice(-20) };
}
db.adv = fixAdv(db.adv);
