// Grundlagen und Ansichten: Heute, Woche, Essen, Fortschritt, Optionen
'use strict';
const { PLATE, MEALS, plate, SPOTS } = Data;
const P = Plan, $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = x => JSON.parse(JSON.stringify(x));
const today = () => P.iso(new Date());
const nf = (x, d = 1) => Number(x || 0).toLocaleString('de-DE', { maximumFractionDigits: d });
const num = s => { const x = parseFloat(String(s ?? '').trim().replace(',', '.')); return isFinite(x) ? x : null; };
const secs = s => { const m = String(s ?? '').trim().match(/^(\d{1,3})[:.,](\d{2})$/); return m && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
const hm = m => m < 60 ? `${Math.round(m)} min` : `${Math.floor(Math.round(m) / 60)}:${String(Math.round(m) % 60).padStart(2, '0')} h`;
const dst = (m, sp) => sp === 'swim' ? `${nf(m, 0)} m` : `${nf(m / 1000)} km`;
const dm = s => { const d = P.date(s); return `${d.getDate()}.${d.getMonth() + 1}.`; };
const TABS = [['heute', 'Heute'], ['woche', 'Woche'], ['essen', 'Essen'], ['fortschritt', 'Fortschritt'], ['plan', 'Optionen']];

let food = { days: {}, words: {}, no: '' };
let db = null, base = '', cfg = null, docs = {}, ready = false, problem = '', memo = {}, undo = null, tmr, shown = today();
let ui = { tab: 'heute', off: 0, sheet: null, form: null };
const defaults = () => { const t = today(), m = P.monday(t); return { start: P.wd(t) ? P.add(m, 7) : m, hours: 11, days: [0, 1, 2, 3, 4, 5, 6], fixed: [], race: { name: '', date: '' }, tests: {}, hist: [] }; };

// ---------- Speichern: ein Dokument je Woche, eins für die Einstellungen ----------
const queue = {}; let pend = 0, last = null, lt;
const LS = 'ironman-plan';
function save(key, val) {
  if (key === 'cfg') cfg = val; else docs[key] = val;
  memo = {}; relearn();
  if (!db) { try { localStorage.setItem(LS, JSON.stringify({ cfg, docs, food, xtra })); } catch { problem = 'Speichern ist hier nicht möglich.'; } return; }
  const v = clone(val);
  pend++;
  queue[key] = (queue[key] || Promise.resolve()).then(() => db.doc(`${base}/${key === 'cfg' ? 'cfg' : 'w-' + key}`).set(v)).catch(() => { problem = 'Die letzte Änderung wurde nicht gespeichert. Prüfe deine Verbindung und trage sie noch einmal ein.'; render(); }).finally(() => { pend--; clearTimeout(lt); lt = setTimeout(() => { if (!pend && last) { const f = last; last = null; f(); } }, 1500); });
}
const T = () => P.eff(cfg);
let know = { n: {} };
const entries = () => Object.values(docs).flatMap(w => w.sessions.filter(s => s.log && P.trained(s)).map(s => ({ s, d: P.add(w.start, s.day), w: w.start })));
const relearn = () => { know = P.learn(entries()); };
const week = mon => {
  // Vor dem Planstart gibt es keinen Plan, aber eintragen geht schon
  if (mon < cfg.start) return docs[mon] || (mon >= P.monday(today()) ? { start: mon, label: 'Vor dem Start', sessions: [], notes: [], safes: {}, n: 0, days: [] } : null);
  const now = P.monday(today()), prev = () => week(P.add(mon, -7)), D = docs[mon];
  if (mon < now) return memo[mon] ||= D || P.build(cfg, mon, { prev: prev() });
  // Laufende und kommende Wochen passen sich bei jedem Aufruf neu an
  return memo[mon] ||= P.build(cfg, mon, { prev: prev(), next: docs[P.add(mon, 7)], cur: D, n: D?.n, days: D?.days, safes: D?.safes, soft: D?.soft, today: today() });
};
const env = mon => ({ prev: week(P.add(mon, -7)), next: docs[P.add(mon, 7)], today: today() });
function toast(msg, back) {
  undo = back || null; const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${back ? '<button data-a="undo">Rückgängig</button>' : ''}`; t.classList.add('on');
  clearTimeout(tmr); tmr = setTimeout(() => t.classList.remove('on'), 7000);
}
function put(W, msg) { const old = docs[W.start]; const prev = clone(old || week(W.start)); save(W.start, W); toast(msg, () => save(W.start, prev)); }

// ---------- Bausteine ----------
const KN = { warm: 'Aufwärmen', int: 'Serie', main: 'Hauptteil', cool: 'Ausklang', ex: 'Übung' };
const what = (b, sp) => b.each ? `${b.n}x ${b.each}` : `${b.n > 1 ? b.n + 'x ' : ''}${b.m ? ((b.sp || sp) === 'swim' || b.k === 'int' ? nf(b.m, 0) + ' m' : dst(b.m, 'run')) : hm(b.s / 60)}`;
const restT = b => b.rest && b.n > 1 ? `${b.rest >= 60 ? nf(b.rest / 60) + ' min' : b.rest + ' s'} ${b.rk || 'Pause'}` : '';
const label = (b, sp) => b.k === 'cool' ? (sp === 'run' ? 'Auslaufen' : sp === 'swim' ? 'Ausschwimmen' : 'Ausrollen') : KN[b.k];
function blockList(s) {
  if (s.free) return '';
  if (s.sport === 'oth') return '';
  if (s.sport === 'str' && !s.blocks.length) return `<p class="hint">Übungen machst du frei. ${s.type === 'str-legs' ? 'Heute passen schwere Beine gut in die Woche.' : 'Schwere Beine lass heute lieber weg, damit sie für die harten Einheiten frisch sind.'} Beim Eintragen kannst du Gewichte notieren.</p>`;
  const lake = s.type === 'swim-open' ? '<p class="hint">Schwimm im Freiwasser nie allein, nimm eine Boje und eine bunte Badekappe und geh nur, wo Schwimmen erlaubt ist. Bei Kälte kurz bleiben, bei Gewitter sofort raus.</p>' : '';
  if (!s.blocks.length) return `<p class="hint">${s.sport === 'race' ? 'Dein Wettkampftag. Viel Spaß!' : 'Den Inhalt gibt dein Trainer oder eure Gruppe vor. Trag danach ein, was ihr gemacht habt.'}</p>`;
  return lake + s.blocks.map(b => {
    const t = b.z ? P.target(b.sp || s.sport, b.z, T()).join(' · ') + ` (${P.FEEL[b.z]})` : '';
    return `<div class="blk"><b>${label(b, s.sport)}</b><div><div class="v">${b.each ? esc(b.txt) + ' ' : ''}${what(b, s.sport)}</div>${[!b.each && b.txt, t, restT(b)].filter(Boolean).map(x => `<small>${esc(x)}</small>`).join('')}</div></div>`;
  }).join('');
}
function profile(s) {
  const out = [];
  for (const b of s.blocks) for (let k = 0; k < b.n; k++) {
    const w = P.secOf({ ...b, n: 1 }, s.sport, T()), h = b.z ? 14 + b.z * 17 : b.k === 'ex' ? 70 : 30;
    out.push(`<i style="flex:${Math.round(w)} 1 0;height:${h}%"></i>`);
    if (b.rest && k < b.n - 1) out.push(`<i class="p" style="flex:${b.rest} 1 0;height:14%"></i>`);
  }
  return out.length ? `<div class="prof" role="img" aria-label="Belastung im Verlauf: je höher, desto härter">${out.join('')}</div>` : '';
}
const state = (s, d) => s.status === 'done' ? 'erledigt' : s.status === 'part' ? 'teilweise' : s.status === 'skip' ? 'ausgelassen' : P.add(P.monday(d), 6) < today() ? 'offen geblieben' : s.off ? 'nicht eingeplant' : s.fixed ? `Safe ${P.DAYS[s.day]}${s.time ? ' ' + s.time : ''}` : s.extra ? 'zusätzlich' : ({ l: 'leicht', m: 'mittel', h: 'hart' })[s.load];
const pace = (s, L) => !(L.dist && L.min) || L.rd === false || L.rm === false ? '' : s.sport === 'run' ? P.mmss(L.min * 60 / (L.dist / 1000)) + ' /km' : s.sport === 'bike' ? nf(L.dist / 1000 / (L.min / 60)) + ' km/h' : '';
const istSoll = s => {
  const L = s.log; if (!L) return '';
  const o = [];
  if (s.orig && s.orig.type !== s.type) o.push(`statt ${s.orig.title}`);
  const one = (soll, ist, f) => { const d = ist - soll; return s.free || Math.abs(d) < Math.max(1, soll * .01) ? f(ist) : `${f(ist)} (Soll ${f(soll)})`; };
  if (L.lifts?.length) o.push(liftText(L.lifts)); if (L.dist) o.push(one(s.dist, L.dist, x => dst(x, s.sport))); o.push(one(s.min, L.min, hm));
  if (pace(s, L)) o.push(pace(s, L)); if (L.hr) o.push(`Puls ${L.hr}${L.hrx ? `, max. ${L.hrx}` : ''}`); if (L.up) o.push(`${nf(L.up, 0)} Höhenmeter`);
  if (L.rpe) o.push(`Gefühl ${L.rpe}/10`); if (L.sleep) o.push(`${nf(L.sleep)} h Schlaf`); if (L.pain && L.pain !== 'keine') o.push(`Beschwerden: ${L.pain}`);
  return o.join(' · ');
};
const act = W => W.sessions.filter(s => !s.off);

// ---------- Ansichten ----------
const QUICK = { swim: 'swim-tech', bike: 'bike-base', run: 'run-easy', str: 'str-core', core: 'core', mob: 'mob', oth: 'other' };
const fold = (k, title, body) => `<details data-det="${k}"${ui.det?.[k] ? ' open' : ''}><summary>${title}</summary><div>${body}</div></details>`;
function vHeute() {
  const t = today(), m = P.monday(t), pre = t < cfg.start, W = week(m), d = P.wd(t), S = act(W).filter(s => s.day === d);
  const open = pre ? [] : S.filter(s => s.status === 'open').sort((a, b) => !!b.fixed - !!a.fixed || b.val - a.val), n = open[0], did = S.filter(P.trained);
  const sore = entries().find(x => x.s.log.pain === 'deutlich' && P.diff(x.d, t) <= 3);
  let nx = null, nd; if (!n) for (let k = 1; k < 15 && !nx; k++) { nd = P.add(t, k); if (nd < cfg.start) continue; nx = act(week(P.monday(nd))).filter(s => s.day === P.wd(nd) && s.status === 'open').sort((a, b) => b.val - a.val)[0]; }
  const top = `Heute, ${P.LONGDAYS[d]} ${dm(t)}`;
  const off = P.pause(cfg, t), h = off && off.kind !== 'locker' ? pauseHero(off) : n ? hero(n, t, top, W, P.reason(W, n, env(m)))
    : `<div class="hero rest"><div class="wrap"><div class="top"><span>${top}</span></div><h1>${did.length ? 'Für heute fertig' : pre ? 'Noch kein Training geplant' : 'Heute Ruhetag'}</h1><p style="margin:10px 0 0">${pre ? `Dein Plan startet am ${dm(cfg.start)} ` : 'Als Nächstes: '}${nx ? `${pre ? 'mit ' : ''}${esc(nx.title)}${pre ? '' : ` am ${P.LONGDAYS[P.wd(nd)]}`}, ${hm(nx.min)}.` : ''}</p>${nx ? `<button style="margin-top:14px" data-a="open" data-w="${P.monday(nd)}" data-id="${esc(nx.id)}">Ansehen</button>` : ''}</div></div>`;
  const field = `<section class="wrap"><div class="today"><h2>Heute gemacht</h2>${did.length ? `<div style="margin-top:10px">${did.map(s => card(s, m)).join('')}</div>` : ''}<p class="soft" style="margin:6px 0 10px">${did.length ? 'Noch etwas gemacht?' : n ? 'Etwas anderes als geplant? Tippe es an.' : 'Tippe an, was du gemacht hast.'}</p><div class="quick">${Object.keys(QUICK).map(k => `<button class="${k}" data-a="other" data-w="${m}" data-k="${d}" data-n="${k}">${({ str: 'Kraft', core: 'Bauch', oth: 'Andere Sportart' })[k] || P.SPORTS[k]}</button>`).join('')}</div></div></section>`;
  const warn = sore ? `<section class="wrap"><p class="hint"><b>Du hattest deutliche Beschwerden (${dm(sore.d)}, ${esc(sore.s.title)}).</b> Lass Hartes weg, bis es besser ist, und nimm lieber eine lockere Einheit oder einen Ruhetag. Wenn es bleibt oder schlimmer wird, geh zum Arzt. Bei Schmerzen in der Brust, Atemnot oder Schwindel hör sofort auf und ruf den Notruf 112.</p></section>` : '';
  const more = open.slice(1), O = pre ? [] : P.options(W, d, env(m));
  const worn = gearWarn();
  return App.hint() + h + checkCard(W, n) + field + (pre || !coreCard(W) ? '' : `<section class="wrap">${coreCard(W)}</section>`) + warn + (worn.length ? `<section class="wrap"><div class="hint stackv"><p><b>${esc(worn.map(g => g.name).join(', '))}</b>: Kilometergrenze erreicht, prüf mal, ob ein Wechsel fällig ist.</p><button data-a="tab" data-k="fortschritt">Zum Material</button></div></section>` : '') + (() => { const x = cfg.start <= t && advice().list.find(x => x.id !== 'ok' && !x.have && !cfg.tips?.[x.id]?.startsWith(tipMonth())); return x ? `<section class="wrap">${tipCard(x, true)}</section>` : ''; })() + (more.length ? `<section class="wrap"><h2 style="margin-bottom:10px">Heute außerdem geplant</h2>${more.map(s => card(s, m, 1)).join('')}</section>` : '')
    + `<section class="wrap">${n ? fold('ablauf', 'Ablauf und Zielwerte', `<div class="${n.sport}" style="color:var(--ink)">${profile(n)}</div>${n.note ? `<p style="margin-top:8px">${esc(n.note)}</p>` : ''}${blockList(n)}`) + fold('essen', 'Essen und Trinken dazu', foodRows(n)) : ''}${O.length ? fold('alt', n ? 'Lieber etwas anderes trainieren' : 'Trotzdem trainieren', `<p class="soft" style="margin-bottom:10px">Tippe eine an, dann steht sie für heute fest und der Rest passt sich an.</p><div class="dayb">${O.map(s => `<button data-a="today" data-w="${m}" data-id="${esc(s.id)}"><span>${esc(s.title)}</span><small>${hm(s.min)}</small></button>`).join('')}</div>`) : ''}</section>`
    + (pre ? `<section class="wrap"><p class="hint">Die erste Woche ist locker. Trag nach jeder Einheit deine Werte ein. Ab drei Einträgen berechnet die App daraus dein Zieltempo und deine Pulsbereiche. Nach langer Pause oder bei Beschwerden lass dich vorher ärztlich durchchecken.</p></section>` : '');
}
const hero = (s, d, top, W, why) => `<div class="hero ${s.sport}"><div class="wrap"><div class="top"><span>${esc(top)}</span><span>${esc(s.time || '')}</span></div><h1>${esc(s.title)}</h1><p style="margin-top:8px">${esc(why)}</p><div class="nums">${s.dist ? `<div class="big">${s.sport === 'bike' ? 'ca. ' : ''}${dst(s.dist, s.sport)}<span>Strecke</span></div>` : ''}<div class="big">${s.own ? '' : 'ca. '}${hm(s.min)}<span>Dauer</span></div></div><div class="row" style="margin-top:18px"><button data-a="log" data-w="${W.start}" data-id="${esc(s.id)}">✓ Erledigt, Werte eintragen</button><button class="sec" data-a="quick" data-w="${W.start}" data-id="${esc(s.id)}">Nur abhaken</button>${canTime(s) ? `<button class="sec" data-a="timer" data-w="${W.start}" data-id="${esc(s.id)}">Timer starten</button>` : ''}</div></div></div>`;
const canTick = (s, w) => s.type === 'race' ? P.add(w, s.day) <= today() : w <= P.monday(today());
const card = (s, w, sug) => { const ok = P.trained(s), D = P.add(w, s.day), st = ok ? `${P.DAYS[s.day]}, ${state(s, D)}` : s.status === 'open' && !s.off && !s.fixed && sug ? `Vorschlag ${D === today() ? 'heute' : P.DAYS[s.day]}` : state(s, D); return `<div class="card">${canTick(s, w) ? `<button class="tick" data-a="tick" data-w="${w}" data-id="${esc(s.id)}" aria-pressed="${ok}" aria-label="${esc(s.title)} ${ok ? 'wieder öffnen' : 'abhaken'}">${ok ? '✓' : ''}</button>` : ''}<button class="ses ${s.sport} ${s.off || s.status === 'skip' ? 'skip' : ''}" data-a="open" data-w="${w}" data-id="${esc(s.id)}"><b>${esc(s.title)}</b><span>${hm(s.log?.min || s.min)}</span><span>${s.log?.dist || s.dist ? dst(s.log?.dist || s.dist, s.sport) : P.SPORTS[s.sport]}</span><span>${esc(st)}</span></button></div>`; };
const foodRows = s => { const f = P.fuel(s); for (const k of ['before', 'during', 'after']) f[k] = Food.strip(f[k], food.no); return `<div class="blk"><b>Vorher</b><div>${esc(f.before)}</div></div><div class="blk"><b>Dabei</b><div>${f.carbs ? `<div class="v">${f.carbs[0]}–${f.carbs[1]} g Kohlenhydrate</div><small>${f.rate[0]} bis ${f.rate[1]} g pro Stunde, zusammen etwa ${Math.max(1, Math.round(f.carbs[0] / 25))} bis ${Math.round(f.carbs[1] / 25)} Gels zu 25 g. Taste dich langsam heran.</small><div class="v" style="margin-top:8px">${nf(f.ml[0] / 1000)}–${nf(f.ml[1] / 1000)} l Elektrolytgetränk</div><small>Nach Durst trinken, mit 400 bis 1100 mg Natrium pro Liter</small>` : esc(f.during)}</div></div><div class="blk"><b>Danach</b><div>${esc(f.after)}</div></div>`; };
// Kästchen für Bauch und Core: so viele wie eingestellt, ohne festen Tag
const coreDone = W => W.sessions.filter(s => s.sport === 'core' && P.trained(s));
const coreCard = W => {
  const n = coreDone(W).length, all = Math.max(n, W.core?.want || 0); if (!all) return '';
  const can = W.start <= P.monday(today());
  return `<div class="corebox core"><button class="corehead" data-a="core" data-w="${W.start}"><b>Bauch und Core</b><span>${W.core?.min || 10} min, ${n} von ${W.core?.want || 0} erledigt</span></button>${can ? `<div class="boxes">${Array.from({ length: all }, (_, k) => `<button data-a="coretick" data-w="${W.start}" data-k="${k}" aria-pressed="${k < n}" aria-label="Bauch und Core ${k + 1}${k < n ? ', erledigt' : ' abhaken'}">${k < n ? '✓' : ''}</button>`).join('')}</div>` : ''}</div>`;
};
function vWoche() {
  const now = P.monday(today()), first = now < cfg.start ? cfg.start : now, w = P.add(first, 7 * ui.off), W = week(w), A = act(W), i = P.info(cfg, w), past = w < now, pre = w < cfg.start;
  const soll = A.reduce((a, s) => a + s.min, 0) + Math.max(0, (W.core?.want || 0) - coreDone(W).length) * (W.core?.min || 0), ist = A.reduce((a, s) => a + (s.log?.min || 0), 0);
  const open = A.filter(s => s.status === 'open').sort((a, b) => a.day - b.day || b.val - a.val), done = W.sessions.filter(s => P.trained(s) && s.sport !== 'core'), skip = W.sessions.filter(s => s.status === 'skip'), off = W.sessions.filter(s => s.off && s.status === 'open');
  return `<div class="wrap" style="padding-top:24px"><div class="row" style="flex-wrap:nowrap;align-items:center"><button style="flex:none" data-a="wk" data-n="-1" aria-label="Vorige Woche"${w <= [cfg.start, now, ...Object.keys(docs)].sort()[0] ? ' disabled' : ''}>←</button><div style="flex:1;text-align:center"><h1 style="font-size:36px">${esc(W.label)}</h1><p class="soft">${dm(w)} bis ${dm(P.add(w, 6))}${i.i < 0 ? '' : `, Woche ${i.i + 1}`}${i.to > 0 ? `, noch ${i.to} bis zum Rennen` : ''}</p></div><button style="flex:none" data-a="wk" data-n="1" aria-label="Nächste Woche"${ui.off > 40 ? ' disabled' : ''}>→</button></div>
  <div class="bar" style="grid-template-columns:minmax(0,1fr) auto;margin-top:14px"><div class="trk run"><i style="width:${soll ? Math.min(100, ist / soll * 100) : 0}%"></i></div><span>${hm(ist)} von ${hm(soll)}</span></div>
  ${past || pre ? '' : `<h2 style="margin-top:16px">Safe-Tage</h2><p class="soft">Tippe auf einen Tag und leg fest, was sicher ist.</p><div class="safes">${P.DAYS.map((d, k) => { const D = P.add(w, k), L = A.filter(s => s.day === k && s.fixed && s.status === 'open'); return `<button data-a="safe" data-w="${w}" data-k="${k}"${D < today() ? ' disabled' : ''} class="${D === today() ? 'now' : ''}" aria-label="${P.LONGDAYS[k]}: ${L.length ? esc(L.map(s => P.SPORTS[s.sport]).join(', ')) : 'frei'}"><b>${d}</b>${L.map(s => `<i class="${s.sport}">${({ swim: 'Swim', bike: 'Rad', run: 'Lauf', str: 'Gym', mob: 'Dehn', core: 'Core', oth: 'Extra', race: 'Race' })[s.sport]}</i>`).join('') || '<u>+</u>'}</button>`; }).join('')}</div>
  <p style="margin:16px 0 6px;font-weight:600">Wie oft schaffst du es diese Woche?</p><div class="seg">${[2, 3, 4, 0].map(n => `<button data-a="n" data-w="${w}" data-n="${n}" aria-pressed="${(W.n || 0) === n && !(W.days?.length && !n)}">${n ? n + 'x' : 'Alles'}</button>`).join('')}</div>`}
  ${W.notes.length && !past ? `<div class="hint" style="margin-top:14px">${W.notes.map(n => `<p>${esc(n)}</p>`).join('')}</div>` : ''}
  ${pre && !open.length ? `<section><p class="hint">Dein Plan startet am ${dm(cfg.start)} Was du vorher trainierst, kannst du hier schon eintragen.</p></section>` : `<section><h2 style="margin-bottom:10px">${past ? 'Offen geblieben' : 'Noch zu tun'} (${open.length})</h2>${open.length ? open.map(s => card(s, w, !past)).join('') : '<p class="hint">Alles geschafft.</p>'}</section>`}
  ${coreCard(W) ? `<section>${coreCard(W)}</section>` : ''}
${done.length ? `<section><h2 style="margin-bottom:10px">Erledigt (${done.length})</h2>${done.map(s => card(s, w)).join('')}</section>` : ''}
  ${off.length || skip.length ? `<section><h2>Nicht eingeplant</h2><p class="soft" style="margin:4px 0 10px">Wenn du es doch machst, hak es einfach ab.</p>${[...off, ...skip].map(s => card(s, w)).join('')}</section>` : ''}
  <div class="row" style="margin-top:18px">${w <= now ? `<button data-a="other" data-w="${w}" data-k="${past ? 0 : P.wd(today())}">Training nachtragen</button>` : ''}${past || pre ? '' : `<button data-a="extra" data-w="${w}">Einheit hinzufügen</button><button data-a="short" data-w="${w}">Nur an bestimmten Tagen</button>`}</div></div>`;
}

const mealNow = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 10.5 ? 'Frühstück' : h < 14.5 ? 'Mittag' : h < 17.5 ? 'Snack' : 'Abend'; };
function eatBox() {
  const E = ui.eat ||= { text: '', meal: '', off: 0 }, t = today(), D = P.add(t, E.off), L = food.days[D] || [], past = E.off < 0;
  const on = d => { const W = d < cfg.start ? docs[P.monday(d)] : week(P.monday(d)); return W ? act(W).filter(s => s.day === P.wd(d) && s.status !== 'skip') : []; };
  const S = on(D), J = Food.judge({ entries: L, words: food.words, no: food.no, hour: new Date().getHours(), day: P.diff('2026-01-01', D), kind: P.dayKind(S), open: S.filter(s => s.status === 'open'), done: S.filter(P.trained), next: past ? [] : on(P.add(D, 1)).filter(s => s.status === 'open'), past });
  const W3 = past ? ['war wenig', 'fast genug', 'gut dabei'] : ['da geht noch was', 'fast genug', 'gut dabei'];
  return `<div class="row" style="flex-wrap:nowrap;align-items:center;margin-bottom:12px"><button style="flex:none" data-a="eatday" data-n="-1" aria-label="Vorheriger Tag"${E.off <= -6 ? ' disabled' : ''}>←</button><h2 style="flex:1;text-align:center">${E.off === 0 ? 'Heute' : E.off === -1 ? 'Gestern' : `${P.LONGDAYS[P.wd(D)]} ${dm(D)}`}</h2><button style="flex:none" data-a="eatday" data-n="1" aria-label="Nächster Tag"${E.off >= 0 ? ' disabled' : ''}>→</button></div>
  <div class="today stackv"><label for="eat">Was hast du gegessen?<textarea id="eat" data-e="text" rows="2" maxlength="300" placeholder="z. B. Leberkassemmel, Apfel und Kaffee">${esc(E.text)}</textarea></label><div class="seg">${['Frühstück', 'Mittag', 'Snack', 'Abend'].map(m => `<button data-a="eatmeal" data-k="${m}" aria-pressed="${(E.meal || mealNow()) === m}">${m === 'Frühstück' ? 'Früh' : m}</button>`).join('')}</div><button class="pri" data-a="eatadd">Eintragen</button>
  ${L.length ? `<div>${L.map((x, k) => `<div class="fx"><span><b>${esc(x.meal)}</b><br>${esc(x.text)}</span><button data-a="eatdel" data-k="${k}" aria-label="${esc(x.meal)} löschen">Löschen</button></div>`).join('')}</div>` : ''}</div>
  ${J.unknown.slice(0, 2).map(u => `<div class="hint stackv" style="margin-top:14px"><p>„${esc(u)}“ kenne ich nicht. Was steckt vor allem drin?</p><div class="chips">${[['e', 'Eiweiß'], ['k', 'Kohlenhydrate'], ['ek', 'Beides'], ['v', 'Obst, Gemüse'], ['b', 'Ballaststoffe'], ['', 'Nichts davon']].map(([g, n]) => `<button data-a="eatlearn" data-k="${esc(u)}" data-n="${g}">${n}</button>`).join('')}</div></div>`).join('')}
  ${J.any ? `<section><h2 style="margin-bottom:8px">So sieht es aus</h2>${Food.KEYS.map(k => `<div class="lev"><b>${Food.NAME[k]}</b><span class="dots" aria-hidden="true">${[0, 1, 2].map(n => `<i class="${n <= J.lev[k] ? 'on' : ''}"></i>`).join('')}</span><span>${W3[J.lev[k]]}</span></div>`).join('')}</section>` : ''}
  <section class="stackv">${J.tips.length || J.good ? `<h2>${past ? 'Was gefehlt hat' : 'Das wäre jetzt gut'}</h2>` : ''}${J.good ? `<p class="hint">${past ? 'Von allem war genug dabei.' : 'Von allem etwas dabei, passt so.'} </p>` : ''}${J.tips.map(x => `<div class="tip"><h3>${esc(x.t)}</h3><p>${esc(x.x)}</p>${x.ex.length ? `<p><b>Zum Beispiel:</b> ${esc(x.ex.join(', '))}</p>` : ''}</div>`).join('')}${!J.any ? `<p class="soft">${past ? 'Für diesen Tag ist nichts eingetragen.' : 'Trag ein, was du gegessen hast, dann siehst du hier, was noch gut wäre.'}</p>` : '<p class="soft">Grobe Einschätzung anhand der Lebensmittel, ohne Mengen und Kalorien. Iss dich satt.</p>'}</section>`;
}
function vEssen() {
  const t = today(), pre = t < cfg.start, d0 = pre ? cfg.start : t, m = P.monday(d0), W = week(m), L = act(W).filter(s => s.day === P.wd(d0) && s.status !== 'skip'), k = P.dayKind(L), [name, v] = PLATE[k], M = MEALS[k][P.diff('2026-01-01', d0) % 3];
  const long = act(W).filter(s => s.status === 'open' && P.fuel(s).carbs), logs = Object.values(docs).flatMap(w => w.sessions.filter(s => s.log?.carbs).map(s => ({ s, d: P.add(w.start, s.day) }))).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 8);
  const morgen = P.add(d0, 1), big = act(week(P.monday(morgen))).find(s => s.day === P.wd(morgen) && P.fuel(s).carbs);
  const bad = Food.ban(food.no), pick = i => { const x = MEALS[k].map(m => m[i]), o = P.diff('2026-01-01', d0) % 3; return [0, 1, 2].map(n => x[(o + n) % 3]).find(m => !bad(m)) || 'Passt hier leider nichts aus meiner Liste.'; };
  return `<div class="wrap" style="padding-top:24px">${eatBox()}
  <section>${fold('teller', `Teller für heute: ${name}`, `<div class="food"><div class="plate">${plate(v)}<ul><li><i style="background:#2f7d46"></i>Gemüse und Obst</li><li><i style="background:#f4c222"></i>Reis, Nudeln, Kartoffeln, Brot</li><li><i style="background:#c4361f"></i>Fleisch, Fisch, Ei, Quark, Hülsenfrüchte</li></ul></div></div>`)}
  ${fold('ideen', 'Ideen für den Tag', ['Frühstück', 'Mitnehmen', 'Abends'].map((n, i) => `<div class="blk"><b>${n}</b><div>${esc(pick(i))}</div></div>`).join(''))}
  ${fold('lang', 'Für deine langen Einheiten', long.length ? long.map(s => `<h3 style="margin-top:14px">${esc(s.title)}, ${s.fixed ? '' : 'Vorschlag '}${P.LONGDAYS[s.day]}</h3>${foodRows(s)}`).join('') : '<p class="soft">Diese Woche ist keine Einheit über 90 Minuten mehr offen. Wasser und normale Mahlzeiten reichen.</p>')}
  ${fold('elektro', 'Elektrolyte', `<h3>Getränk selbst mischen</h3><div class="nums mix"><div class="big">1 l<span>Wasser</span></div><div class="big">60 g<span>Zucker</span></div><div class="big">1,5 g<span>Salz, ¼ Teelöffel</span></div></div><p style="margin:12px 0">Das ergibt rund 600 mg Natrium und 6 Prozent Kohlenhydrate. Ein Schuss Saft gibt Geschmack.</p><div class="blk"><b>Bis 90 min</b><div>Wasser reicht meistens.</div></div><div class="blk"><b>Ab 90 min</b><div>Getränk mit Natrium und Kohlenhydraten.</div></div><div class="blk"><b>Bei Hitze</b><div>Auch bei kürzeren Einheiten sinnvoll, vor allem wenn du viel schwitzt.</div></div><p class="hint" style="margin-top:12px">Trink nach Durst und nicht auf Vorrat. Zu viel Wasser ohne Salz kann bei langen Belastungen gefährlich werden. Bei Bluthochdruck, Herz- oder Nierenproblemen oder Medikamenten frag vorher deinen Arzt, wie viel Salz und Flüssigkeit für dich passt.</p>`)}
  ${logs.length ? fold('magen', 'So hast du dich verpflegt', logs.map(x => `<div class="fx"><span>${dm(x.d)} ${esc(x.s.title)}${x.s.log.belly ? `<br><span class="soft">Magen: ${esc(x.s.log.belly)}</span>` : ''}</span><b>${Math.round(x.s.log.carbs / x.s.log.min * 60)} g/h</b></div>`).join('')) : ''}
  ${fold('nicht', 'Das esse ich nicht', `<label for="nofood">Mit Komma trennen<input id="nofood" data-e="no" value="${esc(food.no)}" maxlength="200" placeholder="z. B. Fisch, Nüsse oder vegetarisch"></label><p class="soft" style="margin-top:8px">Diese Sachen schlägt die App nicht mehr vor. Bei einer Allergie prüf trotzdem immer die Zutaten.</p>`)}</section>
  <p class="soft" style="margin-top:24px">Richtwerte zu Training und Getränken nach der Deutschen Gesellschaft für Ernährung (Flüssigkeit im Sport, 2019) und internationalen Empfehlungen für Ausdauersport. Tipps, Teller und Ideen sind grobe Orientierung und ersetzen keine Ernährungsberatung.</p></div>`;
}

function vFort() {
  const t = T(), now = P.monday(today()), W = [];
  for (let k = 7; k >= 0; k--) { const m = P.add(now, -7 * k); if (m >= cfg.start) W.push(week(m)); }
  const rows = W.map(w => ({ w, so: act(w).reduce((a, s) => a + s.min, 0), is: act(w).reduce((a, s) => a + (s.log?.min || 0), 0) })), mx = Math.max(1, ...rows.map(r => Math.max(r.so, r.is)));
  const all = entries().sort((a, b) => a.d < b.d ? 1 : -1);
  const tm = sp => all.filter(x => x.s.sport === sp).reduce((a, x) => a + x.s.log.min, 0), sum = sp => all.filter(x => x.s.sport === sp).reduce((a, x) => a + (x.s.log.dist || 0), 0);
  const own = cfg.tests || {}, src = (hand, n) => hand ? 'von dir eingetragen' : n >= 3 ? `geschätzt aus ${Math.min(6, n)} Einträgen` : `noch ${3 - (n || 0)} ${3 - (n || 0) === 1 ? 'Eintrag' : 'Einträge'} nötig`;
  const val = [['Laufen, Schwellentempo', t.run?.pace ? P.mmss(t.run.pace) + ' /km' : '', src(own.run?.pace, know.n.pace)], ['Laufen, Schwellenpuls', t.run?.hr || '', src(own.run?.hr, know.n.rhr)], ['Rad, Schwellenpuls', t.bike?.hr || '', src(own.bike?.hr, know.n.bhr)], ...(P.byTime(cfg) ? [] : [['Schwimmen, Schwellentempo', t.swim?.css ? P.mmss(t.swim.css) + ' /100 m' : '', own.swim?.css ? 'von dir eingetragen' : 'in den Optionen eintragen']])];
  return `<div class="wrap" style="padding-top:24px"><h1>Fortschritt</h1>
${(() => { const a = advice(), m = P.month(today() < cfg.start ? cfg.start : today()), g = P.goalsFor(cfg.goals, m); return `<section class="stackv"><h2>Dein ${monthName(m).split(' ')[0]}</h2><p>${g.focus ? `Fokus: <b>${P.SPORTS[g.focus]}</b>. ` : 'Kein Fokus gesetzt. '}Pro Woche ${['swim', 'bike', 'run', 'str', 'core'].filter(k => g[k]).map(k => `${g[k]}x ${P.SPORTS[k]}`).join(', ')}.</p>${a.list.map(x => tipCard(x)).join('')}${a.need ? '<p class="hint">Nach zwei vollen Wochen mit mindestens 6 Einträgen siehst du hier, was du mehr oder weniger machen solltest.</p>' : ''}<button data-a="editmonth">Monatsfokus ändern</button></section>`; })()}
  <section><h2>Trainingszeit pro Woche</h2>${rows.length ? rows.map(r => `<div class="bar run"><span>${dm(r.w.start)}</span><div class="trk" style="width:${Math.max(8, Math.max(r.so, r.is) / mx * 100)}%"><i style="width:${Math.min(100, r.is / Math.max(r.so, r.is, 1) * 100)}%"></i></div><span>${nf(r.is / 60)} / ${nf(r.so / 60)} h</span></div>`).join('') : `<p class="hint" style="margin-top:10px">Ab dem ${dm(cfg.start)} siehst du hier geplante und trainierte Stunden.</p>`}</section>
  ${curve()}
<section><h2>Bisher trainiert</h2><div class="nums" style="display:flex;flex-wrap:wrap;gap:24px;margin-top:10px">${['swim', 'bike', 'run'].map(x => `<div><div class="big" style="font-size:34px">${x === 'swim' && P.byTime(cfg) ? hm(tm(x)) : dst(sum(x), x === 'swim' ? 'run' : x)}</div>${P.SPORTS[x]}</div>`).join('')}${tm('oth') ? `<div><div class="big" style="font-size:34px">${hm(tm('oth'))}</div>Andere</div>` : ''}</div></section>
  <section><h2>Deine Werte</h2>${val.map(([n, v, q]) => `<div class="fx"><span>${n}<br><span class="soft">${q}</span></span><b>${v ? esc(v) : 'offen'}</b></div>`).join('')}<p class="soft" style="margin-top:10px">Die Schwelle ist das Tempo, das du etwa eine Stunde am Limit halten könntest. Die App schätzt sie aus Strecke, Dauer, Puls und Gefühl. Je ehrlicher das Gefühl, desto besser passt es.</p></section>
  <section><details data-det="zonen"${ui.det?.zonen ? ' open' : ''}><summary>Deine Tempo- und Pulsbereiche</summary><div><table><thead><tr><th>Bereich</th><th>Laufen</th><th>Rad</th><th>Schwimmen</th></tr></thead><tbody>${[1, 2, 3, 4, 5].map(z => `<tr><td><b>${z}</b><br>${P.FEEL[z].split(',')[0]}</td>${['run', 'bike', 'swim'].map(sp => `<td>${P.target(sp, z, t).filter((x, k, a) => a.length === 1 || !x.startsWith('Gefühl')).map(esc).join('<br>')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></section>
  ${(() => { const M = [...lifts()]; return M.length ? `<section><h2>Gym-Gewichte</h2>${M.map(([n, L]) => { const a = L[L.length - 1], top = Math.max(...L.map(x => x.v)); return `<div class="fx"><span>${esc(n)}<br><span class="soft">zuletzt am ${dm(a.d)}${top > a.v ? `, Bestwert ${nf(top)} kg` : ''}${L.length > 1 ? `, angefangen mit ${nf(L[0].v)} kg` : ''}</span></span><b>${nf(a.v)} kg</b></div>`; }).join('')}</section>` : ''; })()}
${gearBox()}
<section class="stackv"><h2>Rennplan</h2><p class="soft">Geschätzte Zielzeit, Verpflegung und Packliste für den Ironman.</p><button data-a="raceplan">Rennplan öffnen</button></section>
${cfg.hist?.length ? `<section><h2>Frühere Tests</h2>${[...cfg.hist].reverse().slice(0, 12).map(h => `<div class="fx"><span>${dm(h.date)}${h.date.slice(0, 4)} ${esc(P.SPORTS[h.sport])}</span><b>${esc(h.txt)}</b></div>`).join('')}</section>` : ''}
  <section><h2 style="margin-bottom:10px">Tagebuch</h2>${all.length ? all.slice(0, 40).map(x => `<div class="fx"><div><b>${esc(x.s.title)}</b><br><span class="soft">${dm(x.d)} ${esc(istSoll(x.s))}${x.s.log.note ? `<br>${esc(x.s.log.note)}` : ''}</span></div><button data-a="log" data-w="${x.w}" data-id="${esc(x.s.id)}">Ändern</button></div>`).join('') : '<p class="hint">Noch nichts eingetragen.</p>'}</section></div>`;
}

const inp = (id, lab, v, o = '') => `<label for="${id}">${lab}<input id="${id}" data-f="${id}" value="${esc(v)}" ${o}></label>`;
const typeOpts = (sel, skip = []) => ['swim', 'bike', 'run', 'str', 'core', 'mob'].map(sp => `<optgroup label="${P.SPORTS[sp]}">${Object.entries(P.TYPES).filter(([k, T]) => T.s === sp && !T.test && !skip.includes(k)).map(([k, T]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${T.name}</option>`).join('')}</optgroup>`).join('');
const monthName = k => new Date(+k.slice(0, 4), +k.slice(5) - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
const nextMonth = (k, n = 1) => { const d = new Date(+k.slice(0, 4), +k.slice(5) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const fg = f => P.goalsFor(f.goals, f.gm);
// Empfehlungen gelten für den laufenden Monat, ab dem 25. für den nächsten
const tipMonth = () => { const t = today() < cfg.start ? cfg.start : today(); return +t.slice(8) >= 25 ? nextMonth(P.month(t)) : P.month(t); };
const advice = () => { const a = Coach.advise(cfg, entries(), today(), P.goalsFor(cfg.goals, tipMonth()), xtra.check, tired); a.list.forEach(x => { if (cfg.tips?.[x.id] === tipMonth() + '!') { delete x.set; x.have = true; } }); return a; };
const setText = x => Object.entries(x).map(([k, v]) => k === 'focus' ? (v ? `Fokus ${P.SPORTS[v]}` : 'kein Fokus') : `${P.SPORTS[k]} ${v}x`).join(', ');
const tipCard = (x, later) => `<div class="tip"><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${x.set || later ? `<div class="row">${x.set ? `<button class="pri" data-a="tip" data-k="${x.id}">Für ${monthName(tipMonth()).split(' ')[0]} übernehmen</button>` : ''}${later ? `<button data-a="tiplater" data-k="${x.id}">${x.set ? 'Nicht jetzt' : 'Verstanden'}</button>` : ''}</div>` : ''}${x.have ? '<p class="soft">Ist schon eingestellt. Bleib dran.</p>' : ''}${x.set ? `<p class="soft">Ändert: ${esc(setText(x.set))}</p>` : ''}</div>`;
function formOf(c) { const t = c.tests || {}; return { open: c.open !== false, core: { min: c.core?.min || 10 }, gm: P.month(today()), goals: clone(c.goals || {}), st: P.byTime(c), rn: c.race?.name || '', rd: c.race?.date || '', h: c.hours, start: c.start, days: [...c.days], fixed: clone(c.fixed), tp: t.run?.pace ? P.mmss(t.run.pace) : '', th: t.run?.hr || '', tb: t.bike?.hr || '', tc: t.swim?.css ? P.mmss(t.swim.css) : '' }; }
function vPlan() {
  const first = !cfg, f = ui.form ||= formOf(cfg || defaults());
  const to = f.rd ? Math.round(P.diff(today(), f.rd) / 7) : null;
  return `${first ? `<div class="hero swim"><div class="wrap"><h1>Dein Weg zum Ironman</h1><p style="margin-top:12px">Stell kurz ein, was fest ist. Du kannst alles später ändern. Deine Einträge siehst nur du.</p></div></div>` : ''}<div class="wrap" style="padding-top:24px">${first ? '' : '<h1>Optionen</h1>'}
  <section class="stackv"${first ? ' style="padding-top:0"' : ''}><h2>Dein Ironman</h2>${inp('rn', 'Name des Rennens', f.rn, 'placeholder="noch offen" maxlength="60"')}${inp('rd', 'Datum', f.rd, 'type="date"')}<p class="soft">${to === null ? 'Ohne Datum baut der Plan deine Grundlage auf. Mit Datum teilt er die Zeit in Grundlage, Aufbau, Spitze und Tapering ein.' : to < 0 ? 'Dieses Datum liegt in der Vergangenheit.' : `Noch etwa ${to} Wochen.${to < 16 ? ' Das ist knapp für einen ganzen Ironman. Sprich den Einstieg am besten mit deinem Trainer ab.' : ''}`}</p></section>
  ${first ? '' : breakList()}
  <section class="stackv" id="fokus"><h2>Fokus im Monat</h2><div class="row" style="flex-wrap:nowrap;align-items:center"><button style="flex:none" data-a="gm" data-n="-1" aria-label="Voriger Monat"${f.gm <= P.month(today()) ? ' disabled' : ''}>←</button><b style="flex:1;text-align:center;font-size:20px">${monthName(f.gm)}</b><button style="flex:none" data-a="gm" data-n="1" aria-label="Nächster Monat">→</button></div><p class="soft">${f.goals[f.gm] ? 'Eigene Einstellung für diesen Monat.' : 'Übernommen vom Monat davor.'} So oft kommt jede Sportart pro Woche dran.</p><div>${['swim', 'bike', 'run', 'str', 'core', 'mob'].map(k => `<div class="fx"><b>${P.SPORTS[k]}</b><div class="stp"><button data-a="stp" data-k="${k}" data-n="-1" aria-label="${P.SPORTS[k]} seltener">−</button><span>${fg(f)[k]}x</span><button data-a="stp" data-k="${k}" data-n="1" aria-label="${P.SPORTS[k]} öfter">+</button></div></div>`).join('')}</div><div><p style="font-weight:600;margin-bottom:6px">Fokus: wird länger und hat Vorrang, wenn die Zeit knapp ist</p><div class="seg" style="grid-auto-flow:row;grid-template-columns:repeat(3,minmax(0,1fr))">${[['', 'Keiner'], ['swim', 'Schwimmen'], ['bike', 'Rad'], ['run', 'Laufen'], ['str', 'Kraft']].map(([k, n]) => `<button data-a="foc" data-k="${k}" aria-pressed="${fg(f).focus === k}">${n}</button>`).join('')}</div></div><div class="stackv"><h3>Bauch und Core</h3><p class="soft">Wie oft pro Woche, stellst du oben ein. Du machst es, wann es dir passt, und hakst es ab.</p><div><p style="font-weight:600;margin-bottom:6px">Wie lange?</p><div class="seg">${[5, 10, 15, 20].map(n => `<button data-a="cm" data-n="${n}" aria-pressed="${f.core.min === n}">${n} min</button>`).join('')}</div></div></div><div><p style="font-weight:600;margin-bottom:6px">Schwimmen planen nach</p><div class="seg"><button data-a="stm" data-n="1" aria-pressed="${f.st}">Zeit</button><button data-a="stm" data-n="0" aria-pressed="${!f.st}">Metern</button></div></div><div><p style="font-weight:600;margin-bottom:6px">Freiwasser mit Neo, von Mai bis September</p><div class="seg"><button data-a="opn" data-n="1" aria-pressed="${f.open}">1x pro Woche</button><button data-a="opn" data-n="0" aria-pressed="${!f.open}">Nur Hallenbad</button></div></div></section>
  <section class="stackv"><h2>Safe-Tage jede Woche</h2><p class="soft">Zum Beispiel Schwimmen mit Freunden oder Training mit Trainer. Safe-Tage für nur eine Woche vergibst du direkt in „Woche“.</p><div>${f.fixed.length ? f.fixed.map((x, k) => `<div class="fx"><span><b>${P.LONGDAYS[x.day]}${x.time ? ', ' + esc(x.time) + ' Uhr' : ''}</b><br>${x.sport ? P.SPORTS[x.sport] : `${esc(P.TYPES[x.type]?.name)}, ${hm(x.min)}`}${x.note ? ', ' + esc(x.note) : ''}</span><button data-a="fixdel" data-k="${k}">Entfernen</button></div>`).join('') : '<p class="hint">Noch keine Safe-Tage.</p>'}</div><button data-a="fixadd">Safe-Tag hinzufügen</button></section>
  <section class="stackv"><h2>Deine Woche</h2><label for="h">Stunden pro Woche, wenn du voll im Training bist: <b id="hv">${f.h}</b><input id="h" data-f="h" type="range" min="4" max="18" value="${f.h}" style="padding:0;border:0"></label><p class="soft">Der Plan startet mit rund 70 Prozent davon und steigert sich. Jede vierte Woche ist leichter.</p><div><p style="font-weight:600;margin-bottom:6px">Tage, an denen du trainieren kannst</p><div class="seg">${P.DAYS.map((d, k) => `<button data-a="fday" data-k="${k}" aria-pressed="${f.days.includes(k)}">${d}</button>`).join('')}</div></div>${first ? inp('start', 'Start (immer ein Montag)', f.start, 'type="date"') : ''}</section>
  <section class="stackv"><h2>Messwerte</h2><p class="soft">Nur ausfüllen, wenn du sie kennst, z. B. von deiner Uhr. Sonst schätzt die App sie aus deinen Einträgen.</p><div class="two">${inp('tp', 'Laufen, Schwelle (min/km)', f.tp, 'inputmode="text" placeholder="5:10"')}${inp('th', 'Laufen, Schwellenpuls', f.th, 'inputmode="numeric" placeholder="170"')}${f.st ? '' : inp('tc', 'Schwimmen, Schwelle (min/100 m)', f.tc, 'placeholder="2:05"')}${inp('tb', 'Rad, Schwellenpuls', f.tb, 'inputmode="numeric" placeholder="162"')}</div></section>
  <section class="stackv"><p class="err" id="ferr" role="alert"></p><button class="pri" data-a="savecfg">${first ? 'Plan erstellen' : 'Speichern und Plan anpassen'}</button></section>${App.backup(first)}</div>`;
}

