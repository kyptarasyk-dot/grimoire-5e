'use strict';
/* «Три картки»: наступний спел під стиль героя. Дві картки в його стилі, третя щось нове */
const ADV_SCH = { abjuration: 'захисна магія', conjuration: 'призов', divination: 'віщування', enchantment: 'очарування', evocation: 'втілення', illusion: 'ілюзії', necromancy: 'некромантія', transmutation: 'перетворення' };
const ADV_TAG = { d: 'шкода', c: 'контроль', b: 'підсилення', p: 'захист', h: 'лікування', s: 'призов', t: 'балачки', r: 'розвідка', m: 'рух', u: 'побут' };
const advSeen = {}; // що вже показали й гравець попросив інші: живе до перезапуску

/* Чого бракує: { t назва, n скільки, ok який спел підходить, prep чи готувати одразу } */
function advNeed(c) {
  for (const l of limits(c)) {
    const n = l.max - l.have; if (n < 1) continue;
    if (l.t === 'Замовляння') return { t: 'Замовляння', n, ok: s => !s.lvl };
    const m = l.t.match(/^Таїнство, (\d)/); if (m) return { t: l.t, n, ok: s => s.lvl === +m[1] };
    if (l.t === 'Підготовлені' && c.cls === 'wizard') continue; // маг готує зірочкою з книги
    const top = c.cls === 'warlock' ? Math.min(5, maxL(c)) : maxL(c);
    return { t: l.t, n, ok: s => s.lvl > 0 && s.lvl <= top, top };
  }
  return null;
}
/* Стиль: частка кожного призначення, школи й виду шкоди серед уже вибраного. Спели високих кругів важать більше */
function advStyle(c) {
  const P = { tag: {}, sch: {}, dt: {}, n: 0 }, add = (o, k, w) => { o[k] = (o[k] || 0) + w; };
  for (const id in c.spells) {
    const s = getS(id); if (!s) continue; const w = 1 + s.lvl / 3, T = [...tagsOf(s)]; P.n += w;
    T.forEach(t => add(P.tag, t, w / Math.sqrt(T.length))); add(P.sch, s.school, w); s.dmg?.types.forEach(t => add(P.dt, t, w));
  }
  for (const o of [P.tag, P.sch, P.dt]) for (const k in o) o[k] /= P.n;
  return P;
}
const advTop = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(x => x[0]);
function advPick(c) {
  const need = advNeed(c); if (!need) return null;
  const P = advStyle(c), R = recOf(c.cls, subOk(c) ? c.sub : ''), auto = autoS(c), top = need.top || 1;
  const seen = advSeen[c.id] ||= [], own = s => c.spells[s.id] || auto.includes(s.id);
  let L = all().filter(s => need.ok(s) && avail(c, s) && !own(s)), F = L.filter(s => !seen.includes(s.id)); if (F.length < 3) { seen.length = 0; F = L; }
  const good = s => (R.sub.includes(s.id) ? 1 : R.L.includes(s.id) ? .7 : 0) + (FUNNY[s.id] ? .25 : 0) + (s.lvl ? 1.4 * s.lvl / top : 0);
  const like = s => { const T = [...tagsOf(s)]; return T.reduce((x, t) => x + (P.tag[t] || 0), 0) / Math.sqrt(T.length || 1) * 2 + (P.sch[s.school] || 0) * 2 + (s.dmg?.types || []).reduce((x, t) => Math.max(x, P.dt[t] || 0), 0); };
  const by = f => (a, b) => f(b) - f(a) || a.uk.localeCompare(b.uk, 'uk');
  const style = [...F].sort(by(s => good(s) + like(s))), out = style.slice(0, 1);
  const two = style.find(s => s !== out[0] && s.school !== out[0].school) || style[1]; if (two) out.push(two);
  const fresh = F.filter(s => !out.includes(s)).sort(by(s => good(s) - like(s) * 1.5)), three = fresh[0]; if (three) out.push(three);
  return { need, P, L: out.map((s, i) => [s, i === 2 ? 'new' : P.n ? 'my' : 'pop']) };
}
const advWhy = (s, k, P) => {
  const T = [...tagsOf(s)].sort((a, b) => (P.tag[b] || 0) - (P.tag[a] || 0));
  if (k === 'pop') return 'Гравці люблять';
  if (k === 'new') return 'Щось нове: ' + (ADV_TAG[T.sort((a, b) => (P.tag[a] || 0) - (P.tag[b] || 0))[0]] || ADV_SCH[s.school]);
  return 'Твій стиль: ' + ((P.sch[s.school] || 0) >= (P.tag[T[0]] || 0) ? ADV_SCH[s.school] : ADV_TAG[T[0]] || ADV_SCH[s.school]);
};
function advH(c) {
  const A = advPick(c); if (!A || !A.L.length) return '';
  const st = [advTop(A.P.tag)[0], advTop(A.P.sch)[0]], mine = A.P.n ? `Поки що твій стиль: <b>${[ADV_TAG[st[0]], ADV_SCH[st[1]]].filter(Boolean).join(', ')}</b>.` : 'Почнімо з найулюбленішого.';
  return `<section class="adv3" id="adv3"><h2>Вибери один із трьох${bang(1)}</h2><p class="mut">${A.need.t}: лишилось ${A.need.n}. ${mine}</p>${A.L.map(([s, k], i) => `<div class="a3 ${k} pop" style="--i:${i}"><small class="why">${k === 'new' ? '🌱' : '⭐'} ${advWhy(s, k, A.P)}</small><b>${E(s.uk)}</b>${bk(s.src)}<small>${lvlT(s.lvl)} · ${SCHOOL[s.school]}</small><p>${E(s.desc.split('\n')[0].replace(/:$/, '.'))}</p>${FUNNY[s.id] ? `<p><i>${E(FUNNY[s.id])}</i></p>` : ''}<div class="row"><button class="btn p g" data-a="a3take" data-v="${E(s.id)}">Беру</button><a class="btn" href="#/spell/${E(s.id)}/${E(c.id)}">Детальніше</a></div></div>`).join('')}<div class="row"><button class="btn g" data-a="a3more">Інші три</button><a class="btn g" href="#/pick/${E(c.id)}">Показати всі</a></div></section>`;
}

/* ---------- Новий рівень ---------- */
const lvUp = (c, l) => ({ ...structuredClone(c), level: l });
GV.lvl = () => {
  const c = getC(gd.k), l = c.level + 1, n = lvUp(c, l), s0 = slots(c), s1 = slots(n), N = limits(n).reduce((t, x) => t + (x.soft || c.cls !== 'wizard' || x.t === 'Замовляння' ? Math.max(0, x.max - x.have) : 0), 0);
  const F = [...SRD.cls[c.cls].f, ...(subOk(c) ? SRD.sub[c.sub].f : [])].filter(f => f[0] === l), asi = asiMax(n) - asiMax(c), top = maxL(n) > maxL(c);
  const sl = s1.map((x, i) => x > s0[i] ? `${i + 1} круг: ${x}` : '').filter(Boolean);
  const L = [`❤️ Хіти: ${hp(c)} → <b>${hp(n)}</b>`, prof(n) > prof(c) && `🎯 Майстерність: <b>+${prof(n)}</b>`, top && `🔓 Відкрився <b>${maxL(n)} круг</b> спелів`, sl.length && `🔋 Слоти, ${sl.join(', ')}`, N && `✨ Нових спелів: <b>${N}</b>`, asi && `💪 Підвищення характеристик: <b>${asi} очки</b> або риса`, l >= subLvl(c.cls) && !c.sub && '🧭 Час вибрати <b>підклас</b>'].filter(Boolean);
  return `<span class="gico" aria-hidden="true" style="text-align:center">🎉</span><h2 style="text-align:center">${E(c.name)}: рівень ${l}</h2><ul class="lvl">${L.map((x, i) => `<li class="pop" style="--i:${i + 1}">${x}</li>`).join('')}</ul>${F.length ? `<h3>Нові вміння</h3>${F.map(f => featCard(f)).join('')}` : ''}<div class="gact"><button class="btn p" data-a="lvtake" data-v="${E(c.id)}">Беру рівень ${l}</button></div>`;
};
const ADV3A = {
  a3take(id) {
    const c = curC(), need = advNeed(c), w = limits(c).find(l => l.t === 'Підготовлені'); if (!need) return;
    c.spells[id] = { prep: !!getS(id).lvl && !!w && w.have < w.max, free: false };
    save(); render(1); toast(advNeed(c) ? 'Взято: ' + getS(id).uk : 'Готово, усі спели вибрано!'); $('#adv3')?.scrollIntoView({ block: 'start' });
  },
  a3more() { const c = curC(); advSeen[c.id].push(...advPick(c).L.map(x => x[0].id)); render(1); },
  lvlup(id) { gShow({ m: 'lvl', k: id }); },
  lvtake(id) { const c = getC(id); if (c.level < 20) c.level++; $('#guide').close(); if (advNeed(c)) ctab = 'spells'; save(); render(); toast('Рівень ' + c.level + '!'); }
};
