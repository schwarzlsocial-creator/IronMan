// Morgen-Check, Pausen, Timer, Gym-Gewichte, Kurven, Material und Rennplaner
'use strict';
const emptyX = () => ({ check: {}, gear: [], race: {}, pack: {}, own: [] });
let xtra = emptyX();
const okX = x => ({ ...emptyX(), ...(x && typeof x === 'object' ? x : {}) });
function persist() { try { localStorage.setItem(LS, JSON.stringify({ cfg, docs, food, xtra })); } catch { problem = 'Speichern ist hier nicht möglich.'; } }
function saveX(x, msg) { const old = xtra; xtra = x; persist(); if (msg) toast(msg, () => { xtra = old; persist(); }); }

// ---------- Morgen-Check ----------
const CHECK = [['sleep', 'Geschlafen', ['schlecht', 'okay', 'gut']], ['fit', 'Körper', ['platt', 'okay', 'fit']], ['legs', 'Beine', ['schwer', 'okay', 'frisch']], ['work', 'Arbeit heute', ['frei', 'normal', 'schwer']]];
const full = c => c && CHECK.every(([k]) => c[k] !== undefined);
const tired = c => { if (!full(c)) return false; const s = c.sleep + c.fit + c.legs; return s <= 2 || (s === 3 && c.work === 2); };
function checkCard(W, n) {
  const t = today(), c = xtra.check[t] || {}, d = P.wd(t);
  if (P.pause(cfg, t)) return '';
  if (full(c) && !ui.recheck) {
    const soft = W?.softDays?.includes(d), hard = n && n.load !== 'l' && !soft;
    const head = tired(c) ? (n ? (hard ? 'Heute lieber locker' : soft ? 'Heute bewusst locker' : 'Müde, aber das passt so') : 'Gut, dass heute Ruhe ist') : 'Du bist fit genug, zieh deinen Plan durch';
    const text = !tired(c) ? '' : hard ? `Du bist müde und ${n.title} ist ${n.load === 'h' ? 'hart' : 'fordernd'}. ${n.fixed ? 'Dein Safe-Termin bleibt, mach ihn einfach locker und kürzer.' : 'Ich kann es auf einen anderen Tag schieben und dir für heute etwas Leichtes geben.'}` : 'Hör auf deinen Körper und mach Schluss, wenn es sich nicht gut anfühlt.';
    return `<section class="wrap"><div class="chk"><div class="fx" style="border:0;padding:0"><b>${head}</b><button data-a="recheck">Ändern</button></div>${text ? `<p>${esc(text)}</p>` : ''}${tired(c) && hard && !n.fixed ? '<div class="row"><button class="pri" data-a="softday">Heute nur Lockeres</button></div>' : ''}${c.fit === 0 ? '<button data-a="break" data-k="krank">Ich bin krank</button>' : ''}</div></section>`;
  }
  return `<section class="wrap"><div class="chk"><h2>Wie geht es dir heute?</h2>${CHECK.map(([k, n, o]) => `<div class="ck"><span>${n}</span><div class="seg">${o.map((x, i) => `<button data-a="chk" data-k="${k}" data-n="${i}" aria-pressed="${c[k] === i}">${x}</button>`).join('')}</div></div>`).join('')}</div></section>`;
}

// ---------- Pausen ----------
const KIND = { krank: 'Krank', urlaub: 'Urlaub ohne Training', locker: 'Urlaub, nur locker' };
const pauseHero = b => `<div class="hero rest"><div class="wrap"><div class="top"><span>Heute, ${P.LONGDAYS[P.wd(today())]} ${dm(today())}</span></div><h1>${b.kind === 'krank' ? 'Gute Besserung' : 'Schönen Urlaub'}</h1><p style="margin:10px 0 14px">${b.kind === 'krank' ? 'Kein Training bis ' : 'Trainingspause bis '}${dm(b.to)} ${b.kind === 'krank' ? 'Mit Fieber oder Infekt kein Sport. Steig erst wieder ein, wenn du dich ganz gesund fühlst. Nach Fieber oder wenn es länger dauert, frag vorher deinen Arzt.' : 'Danach steigt der Plan langsam wieder ein.'}</p><div class="row"><button data-a="endbreak">Pause beenden</button><button data-a="break" data-k="${b.kind}">Verlängern</button></div></div></div>`;
const breakList = () => { const L = (cfg?.breaks || []).filter(b => b.to >= P.add(today(), -30)); return `<section class="stackv"><h2>Krank oder Urlaub</h2><p class="soft">Der Plan macht in der Zeit Pause und steigt danach langsam wieder ein. Verpasstes musst du nicht nachholen.</p><div>${L.map(b => `<div class="fx"><span><b>${KIND[b.kind]}</b><br>${dm(b.from)} bis ${dm(b.to)}</span><button data-a="delbreak" data-k="${b.id}">Entfernen</button></div>`).join('')}</div><button data-a="break" data-k="urlaub">Pause eintragen</button></section>`; };

// ---------- Gym-Gewichte ----------
// Freie Einträge aus dem Gym: Übung und höchstes Gewicht. Ältere Einträge mit festen Übungen zählen mit.
function lifts() {
  const m = new Map(), put = (n, x) => { const k = [...m.keys()].find(y => y.toLowerCase() === n.toLowerCase()) || n; if (!m.has(k)) m.set(k, []); m.get(k).push(x); };
  entries().sort((a, b) => a.d < b.d ? -1 : 1).forEach(({ s, d }) => {
    (s.log.rounds || []).forEach(q => { const b = s.blocks[q.b], v = num(q.v); if (s.sport === 'str' && b?.each && v > 0) put(b.txt, { d, v }); });
    (s.log.lifts || []).forEach(x => { if (x.kg > 0) put(x.n, { d, v: x.kg }); });
  });
  return m;
}
function liftLast(name, before) {
  const k = [...lifts()].find(([n]) => n.toLowerCase() === String(name).trim().toLowerCase()), L = (k?.[1] || []).filter(x => x.d < before); if (!L.length) return '';
  const a = L[L.length - 1], top = Math.max(...L.map(x => x.v));
  return `Zuletzt ${nf(a.v)} kg (${dm(a.d)})${top > a.v ? `, Bestwert ${nf(top)} kg` : ''}`;
}
const LIFTS = ['Bankdrücken', 'Kniebeuge', 'Kreuzheben', 'Schulterdrücken', 'Klimmzüge', 'Rudern'];
function liftFields(D, date) {
  const used = D.lifts.map(x => x.n.trim().toLowerCase()), more = [...new Set([...lifts().keys(), ...LIFTS])].filter(n => !used.includes(n.toLowerCase())).slice(0, 8);
  return `<div><p style="font-weight:600;margin-bottom:6px">Waren die Beine schwer dran?</p><div class="seg"><button data-a="llegs" data-n="0" aria-pressed="${!D.legs}">Nein</button><button data-a="llegs" data-n="1" aria-pressed="${!!D.legs}">Ja</button></div><p class="soft" style="margin-top:6px">Bei Ja hält der Plan am Tag danach Abstand zu harten Läufen und Radeinheiten.</p></div>
  <div class="stackv" style="gap:10px"><p style="font-weight:600">Gewichte (freiwillig)</p>${D.lifts.map((x, k) => `<div><div class="lift"><input id="ln${k}" data-d="ln${k}" data-date="${date}" value="${esc(x.n)}" maxlength="40" aria-label="Übung" placeholder="Übung"><input id="lk${k}" data-d="lk${k}" value="${esc(x.kg)}" inputmode="decimal" aria-label="Höchstes Gewicht in kg" placeholder="max. kg"><button data-a="liftdel" data-k="${k}" aria-label="Zeile entfernen">✕</button></div><p class="soft" id="lh${k}">${esc(liftLast(x.n, date))}</p></div>`).join('')}<div class="chips">${more.map(n => `<button data-a="liftadd" data-k="${esc(n)}">+ ${esc(n)}</button>`).join('')}<button data-a="liftadd" data-k="">+ Eigene Übung</button></div></div>`;
}
// Prüft die Zeilen: gibt die Liste zurück oder einen Fehlertext
function readLifts(D) {
  const out = [];
  for (const x of D.lifts || []) {
    const n = x.n.trim(), t = String(x.kg).trim(), kg = t ? num(t) : 0; if (!n && !t) continue;
    if (!n) return 'Trag zum Gewicht noch die Übung ein.';
    if (kg === null || kg < 0 || kg > 600) return `Prüf bitte das Gewicht bei ${n}.`;
    out.push({ n, kg });
  }
  return out;
}
const liftText = L => (L || []).map(x => x.kg ? `${x.n} ${nf(x.kg)} kg` : x.n).join(', ');

// ---------- Kurven ----------
const CURVES = {
  pace: ['Tempo', 'Geschätztes Schwellentempo pro Lauf. Weiter oben ist schneller.', () => entries().map(x => ({ d: x.d, v: P.runT(x.s) })), v => P.mmss(v), true],
  puls: ['Puls', 'Durchschnittspuls bei lockeren Läufen (Gefühl bis 4). Sinkt er bei gleichem Tempo, wirst du fitter.', () => entries().filter(x => x.s.sport === 'run' && x.s.log.hr && x.s.log.rpe && x.s.log.rpe <= 4).map(x => ({ d: x.d, v: x.s.log.hr })), v => Math.round(v), false],
  rad: ['Rad', 'Durchschnitt in km/h pro Fahrt. Wind und Berge machen viel aus.', () => entries().map(x => ({ d: x.d, v: P.bikeV(x.s) })), v => nf(v), false],
  std: ['Stunden', 'Trainingszeit pro Woche.', () => { const m = {}; entries().forEach(x => { const k = P.monday(x.d); m[k] = (m[k] || 0) + x.s.log.min / 60; }); return Object.entries(m).map(([d, v]) => ({ d, v })); }, v => nf(v), false]
};
function curve() {
  const k = ui.curve || 'pace', [, text, get, f, inv] = CURVES[k], D = get().filter(p => p.v > 0 && p.d >= P.add(today(), -182)).sort((a, b) => a.d < b.d ? -1 : 1);
  let g = '<p class="hint">Noch zu wenig Einträge für eine Kurve. Ab zwei passenden Einheiten geht es los.</p>';
  if (D.length > 1 && D[0].d !== D[D.length - 1].d) {
    const X0 = 46, X1 = 344, Y0 = 14, Y1 = 150, v = D.map(p => p.v), lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo) * .12 || hi * .03, a = lo - pad, b = hi + pad, n = Math.max(1, P.diff(D[0].d, D[D.length - 1].d));
    const x = d => X0 + P.diff(D[0].d, d) / n * (X1 - X0), y = q => inv ? Y0 + (q - a) / (b - a) * (Y1 - Y0) : Y1 - (q - a) / (b - a) * (Y1 - Y0);
    const S = D.map((p, i) => ({ d: p.d, v: P.med(D.slice(Math.max(0, i - 2), i + 3).map(q => q.v)) }));
    g = `<svg viewBox="0 0 354 180" role="img" aria-label="${CURVES[k][0]}: von ${f(S[0].v)} auf ${f(S[S.length - 1].v)}">${[lo, (lo + hi) / 2, hi].map(q => `<line x1="${X0}" x2="${X1}" y1="${y(q)}" y2="${y(q)}" stroke="var(--line)"/><text x="${X0 - 6}" y="${y(q) + 4}" text-anchor="end">${f(q)}</text>`).join('')}${D.map(p => `<circle cx="${x(p.d).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3" fill="var(--soft)"/>`).join('')}<polyline points="${S.map(p => `${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="light-dark(#c4361f,#ff8a73)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><text x="${X0}" y="174">${dm(D[0].d)}</text><text x="${X1}" y="174" text-anchor="end">${dm(D[D.length - 1].d)}</text></svg>`;
  }
  return `<section><h2 style="margin-bottom:10px">Deine Entwicklung</h2><div class="seg">${Object.entries(CURVES).map(([q, c]) => `<button data-a="curve" data-k="${q}" aria-pressed="${q === k}">${c[0]}</button>`).join('')}</div><div class="curve">${g}</div><p class="soft">${text}</p></section>`;
}

// ---------- Material ----------
const gearKm = g => g.start + entries().filter(x => x.s.log.gear?.includes(g.id)).reduce((a, x) => a + (x.s.log.dist || 0), 0) / 1000;
const active = sp => xtra.gear.filter(g => g.sport === sp && g.on);
// Schuhe: einer pro Lauf. Rad: alle aktiven Teile zählen mit.
const gearFor = (sp, shoe) => sp === 'bike' ? active('bike').map(g => g.id) : sp === 'run' ? [shoe || ui.lastShoe || active('run')[0]?.id].filter(id => active('run').some(g => g.id === id)) : [];
const withGear = (sp, log, shoe) => { const g = gearFor(sp, shoe); if (g.length) log.gear = g; return log; };
const shoePick = (sp, D) => sp === 'run' && active('run').length > 1 ? `<label for="d-shoe">Welcher Schuh?<select id="d-shoe" data-d="shoe">${active('run').map(g => `<option value="${g.id}"${(D.shoe || ui.lastShoe) === g.id ? ' selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>` : '';
const gearWarn = () => xtra.gear.filter(g => g.on && gearKm(g) >= g.limit);
function gearBox() {
  return `<section class="stackv"><h2>Material</h2>${xtra.gear.length ? `<div>${xtra.gear.map(g => { const k = gearKm(g); return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="fx" style="border:0;padding:0"><span><b>${esc(g.name)}</b>${g.on ? '' : ' (ausgemustert)'}<br><span class="soft">${nf(k, 0)} von ${nf(g.limit, 0)} km${g.on && k >= g.limit ? ', Wechsel prüfen' : ''}</span></span><button data-a="gear" data-id="${g.id}">Ändern</button></div><div class="trk ${g.sport}" style="height:10px;margin-top:8px"><i style="width:${Math.min(100, k / g.limit * 100)}%"></i></div></div>`; }).join('')}</div>` : '<p class="soft">Leg deine Laufschuhe oder die Radkette an. Die App zählt die Kilometer mit und sagt Bescheid, wenn ein Wechsel fällig wird.</p>'}<button data-a="gear">Material hinzufügen</button></section>`;
}

// ---------- Rennplaner ----------
const PACK = { Schwimmen: ['Neoprenanzug', 'Schwimmbrille und Ersatzbrille', 'Badekappe', 'Zeitnahme-Chip', 'Creme gegen Scheuern'], Rad: ['Rad und Helm', 'Radschuhe', 'Startnummer mit Band', 'Flaschen gefüllt', 'Gels und Riegel', 'Ersatzschlauch, Heber, Pumpe', 'Sonnenbrille'], Laufen: ['Laufschuhe', 'Socken', 'Kappe', 'Gels für den Lauf'], Sonst: ['Ausweis und Startunterlagen', 'Sonnencreme', 'Frühstück für den Renntag', 'Wechselkleidung für danach', 'Eigene Medikamente'] };
function raceEst() {
  const t = T(), R = xtra.race, q = { sw: secs(R.sw), bk: num(R.bk), rn: secs(R.rn) };
  const sw = q.sw || (cfg.tests?.swim?.css ? cfg.tests.swim.css + 8 : 135), bk = q.bk || (t.bike?.kmh ? t.bike.kmh * .97 : 27), rn = q.rn || (t.run?.pace || 330) * 1.28;
  const S = sw * 38 / 60, B = 180 / bk * 60, L = rn * 42.195 / 60, W1 = 9, W2 = 6;
  return { sw, bk, rn, S, B, L, W1, W2, sum: S + B + L + W1 + W2, own: { sw: !!q.sw, bk: !!q.bk, rn: !!q.rn }, known: { sw: !!cfg.tests?.swim?.css, bk: !!t.bike?.kmh, rn: !!t.run?.pace } };
}
const src = (e, k) => e.own[k] ? 'von dir eingetragen' : e.known[k] ? 'aus deinem Training geschätzt' : 'nur angenommen, trag deinen Wert ein';

// ---------- Dialoge ----------
const More = {
  sheet: {
    break: q => { const D = q.d; return head('Pause eintragen') + `<div class="in"><div class="stackv" style="gap:8px">${Object.entries(KIND).map(([k, n]) => `<button data-a="bkind" data-k="${k}" aria-pressed="${D.kind === k}">${n}</button>`).join('')}</div><div class="two"><label for="d-from">Von<input id="d-from" type="date" data-d="from" value="${esc(D.from)}"></label><label for="d-to">Bis<input id="d-to" type="date" data-d="to" value="${esc(D.to)}"></label></div>${D.kind === 'krank' ? '<p class="hint">Mit Fieber oder Infekt kein Sport. Trag lieber einen Tag mehr ein, verkürzen kannst du immer.</p>' : D.kind === 'locker' ? '<p class="soft">In der Zeit plant die App nur leichte Einheiten bis etwa eine Stunde.</p>' : ''}<p class="err" id="lerr" role="alert"></p><button class="pri" data-a="breakok">Speichern</button></div>`; },
    gear: q => { const D = q.d, F = (k, l, o) => `<label for="d-${k}">${l}<input id="d-${k}" data-d="${k}" value="${esc(D[k])}" ${o}></label>`; return head(q.id ? 'Material ändern' : 'Material hinzufügen') + `<div class="in"><div class="seg">${[['run', 'Laufschuh'], ['bike', 'Rad-Teil']].map(([k, n]) => `<button data-a="gsp" data-k="${k}" aria-pressed="${D.sport === k}">${n}</button>`).join('')}</div>${F('name', 'Name', `maxlength="40" placeholder="${D.sport === 'run' ? 'z. B. Schuhe blau' : 'z. B. Kette'}"`)}<div class="two">${F('start', 'Schon gelaufen/gefahren (km)', 'inputmode="numeric"')}${F('limit', 'Wechsel prüfen ab (km)', 'inputmode="numeric"')}</div><p class="soft">${D.sport === 'run' ? 'Laufschuhe halten oft etwa 500 bis 800 km, je nach Schuh und Läufer.' : 'Eine Kette hält je nach Pflege und Wetter oft einige tausend Kilometer. Eine Kettenlehre misst es genau.'}</p><p class="err" id="lerr" role="alert"></p><button class="pri" data-a="gearok">Speichern</button>${q.id ? `<div class="row"><button data-a="gearoff">${D.on ? 'Ausmustern' : 'Wieder benutzen'}</button><button data-a="geardel">Löschen</button></div>` : ''}</div>`; },
    race: () => {
      const e = raceEst(), R = xtra.race, h = m => `${Math.floor(Math.round(m) / 60)}:${String(Math.round(m) % 60).padStart(2, '0')} h`, F = (k, l, v, p) => `<label for="rc-${k}">${l}<input id="rc-${k}" data-r="${k}" value="${esc(R[k] || '')}" placeholder="${p}"><span class="soft" style="font-weight:400">${src(e, k)}</span></label>`;
      const g = (a, m) => Math.round(a * m / 60 / 10) * 10, items = Object.entries({ ...PACK, Eigenes: xtra.own }).filter(([, L]) => L.length), all = items.flatMap(([, L]) => L), done = all.filter(i => xtra.pack[i]).length, to = cfg.race?.date ? P.diff(today(), cfg.race.date) : null;
      return head(cfg.race?.date && to >= 0 ? `Rennplan, noch ${to} Tage` : 'Rennplan', 'race') + `<div class="in"><div><div class="big" style="font-size:44px">${h(e.sum)}</div><p class="soft">grobe Schätzung für die volle Distanz, mit Wechseln</p></div><div>${[['swim', 'Schwimmen 3,8 km', e.S], ['rest', 'Wechsel 1', e.W1], ['bike', 'Rad 180 km', e.B], ['rest', 'Wechsel 2', e.W2], ['run', 'Laufen 42,2 km', e.L]].map(([c, n, m]) => `<div class="bar" style="grid-template-columns:140px minmax(0,1fr) 66px"><span>${n}</span><div class="trk ${c}"><i style="width:${Math.max(2, m / e.B * 100)}%"></i></div><span>${m < 60 ? Math.round(m) + ' min' : h(m)}</span></div>`).join('')}</div>${e.sum > 960 || e.S > 135 ? '<p class="hint">Das liegt nah an den üblichen Zeitlimits. Schau im Reglement deines Rennens nach den Grenzen für Schwimmen, Rad und Ziel.</p>' : ''}<h3>Mit deinen Werten rechnen</h3><div class="two">${F('sw', 'Schwimmen (min/100 m)', '', P.mmss(e.sw))}${F('bk', 'Rad (km/h)', '', nf(e.bk))}${F('rn', 'Laufen (min/km)', '', P.mmss(e.rn))}</div><button data-a="racecalc">Neu berechnen</button><h3>Essen und Trinken im Rennen</h3><div class="blk"><b>Rad</b><div><div class="v">${g(60, e.B)}–${g(90, e.B)} g Kohlenhydrate</div><small>60 bis 90 g pro Stunde, dazu ${nf(.4 * e.B / 60)} bis ${nf(.8 * e.B / 60)} l nach Durst</small></div></div><div class="blk"><b>Laufen</b><div><div class="v">${g(30, e.L)}–${g(60, e.L)} g Kohlenhydrate</div><small>30 bis 60 g pro Stunde, so viel dein Magen mitmacht</small></div></div><p class="soft">Nimm im Rennen nur, was du im Training getestet hast. Getränk mit 400 bis 1100 mg Natrium pro Liter.</p><h3>Packliste, ${done} von ${all.length}</h3>${items.map(([n, L]) => `<div><p style="font-weight:600;margin-bottom:6px">${n}</p>${L.map(i => `<button class="pk" data-a="pack" data-k="${esc(i)}" aria-pressed="${!!xtra.pack[i]}"><i>${xtra.pack[i] ? '✓' : ''}</i>${esc(i)}</button>`).join('')}</div>`).join('')}<label for="d-item">Eigenes hinzufügen<input id="d-item" data-d="item" value="${esc(ui.sheet.d?.item || '')}" maxlength="50"></label><div class="row"><button data-a="packadd">Hinzufügen</button><button data-a="packreset">Alle Haken löschen</button></div></div>`;
    }
  },
  act: {
    llegs: e => { ui.sheet.d.legs = e.n === '1'; keep(); },
    liftadd: e => { ui.sheet.d.lifts.push({ n: e.k, kg: '' }); keep(); },
    liftdel: e => { ui.sheet.d.lifts.splice(+e.k, 1); keep(); },
    chk: e => { const t = today(), c = { ...xtra.check[t], [e.k]: +e.n }; if (full(c)) ui.recheck = false; saveX({ ...xtra, check: { ...xtra.check, [t]: c } }); },
    recheck: () => { ui.recheck = true; },
    softday: () => { const W = clone(week(P.monday(today()))), d = P.wd(today()); W.soft = [...new Set([...(W.soft || []), d])]; put(W, 'Heute nur Lockeres. Der Rest passt sich an'); },
    break: e => { const b = P.pause(cfg, today()); ui.sheet = { kind: 'break', id: b?.id, d: b ? { ...b } : { kind: e.k, from: today(), to: P.add(today(), e.k === 'krank' ? 3 : 6) } }; },
    bkind: e => ui.sheet.d.kind = e.k,
    breakok: () => {
      const q = ui.sheet, D = q.d; if (!D.from || !D.to || D.to < D.from) { $('#lerr').textContent = 'Prüf bitte Anfang und Ende.'; return false; }
      if (P.diff(D.from, D.to) > 120) { $('#lerr').textContent = 'Höchstens 120 Tage am Stück.'; return false; }
      const old = clone(cfg); freeze(); ui.sheet = null; save('cfg', { ...cfg, breaks: [...(cfg.breaks || []).filter(b => b.id !== q.id), { id: q.id || Date.now().toString(36), kind: D.kind, from: D.from, to: D.to }] }); toast('Pause eingetragen, der Plan ist angepasst', () => save('cfg', old));
    },
    delbreak: e => { const old = clone(cfg); freeze(); save('cfg', { ...cfg, breaks: cfg.breaks.filter(b => b.id !== e.k) }); toast('Pause entfernt', () => save('cfg', old)); },
    endbreak: () => { const old = clone(cfg), t = today(), y = P.add(t, -1); freeze(); save('cfg', { ...cfg, breaks: cfg.breaks.flatMap(b => t < b.from || t > b.to ? [b] : b.from === t ? [] : [{ ...b, to: y }]) }); toast('Willkommen zurück. Es geht locker wieder los', () => save('cfg', old)); },
    curve: e => { ui.curve = e.k; },
    gear: e => { const g = xtra.gear.find(g => g.id === e.id); ui.sheet = { kind: 'gear', id: g?.id, d: g ? { ...g } : { sport: 'run', name: '', start: 0, limit: 700, on: true } }; },
    gsp: e => { const D = ui.sheet.d; if (D.sport !== e.k && [700, 3000].includes(+D.limit)) D.limit = e.k === 'run' ? 700 : 3000; D.sport = e.k; },
    gearok: () => { const q = ui.sheet, D = q.d, st = num(D.start) || 0, li = num(D.limit); if (!String(D.name).trim() || !li || li < 50 || st < 0) { $('#lerr').textContent = 'Trag einen Namen und eine Kilometergrenze ab 50 ein.'; return false; } const g = { id: q.id || Date.now().toString(36), sport: D.sport, name: D.name.trim(), start: st, limit: li, on: D.on }; ui.sheet = null; saveX({ ...xtra, gear: q.id ? xtra.gear.map(x => x.id === q.id ? g : x) : [...xtra.gear, g] }, 'Gespeichert'); },
    gearoff: () => { const id = ui.sheet.id; ui.sheet = null; saveX({ ...xtra, gear: xtra.gear.map(x => x.id === id ? { ...x, on: !x.on } : x) }, 'Geändert'); },
    geardel: () => { const id = ui.sheet.id; ui.sheet = null; saveX({ ...xtra, gear: xtra.gear.filter(x => x.id !== id) }, 'Gelöscht'); },
    raceplan: () => ui.sheet = { kind: 'race', d: { item: '' } },
    racecalc: () => {},
    pack: e => saveX({ ...xtra, pack: { ...xtra.pack, [e.k]: !xtra.pack[e.k] } }),
    packadd: () => { const i = ui.sheet.d.item.trim(); if (!i) return; ui.sheet.d.item = ''; if (![...Object.values(PACK).flat(), ...xtra.own].includes(i)) saveX({ ...xtra, own: [...xtra.own, i] }); },
    packreset: () => saveX({ ...xtra, pack: {} }),
    timer: e => { const w = e.w || ui.sheet.w, id = e.id || ui.sheet.id; Timer.start(week(w).sessions.find(s => s.id === id), w); return false; },
    coretimer: () => { const w = ui.sheet.w, W = week(w), i = P.info(cfg, w); Timer.start(P.make('c', 'core', W.core?.min || 10, 8, cfg, Math.max(0, i.i) + coreDone(W).length, i.phase), w); return false; }
  }
};
addEventListener('input', e => { const k = e.target.dataset?.r; if (k) { xtra = { ...xtra, race: { ...xtra.race, [k]: e.target.value } }; persist(); } });

// ---------- Timer ----------
const Timer = (() => {
  let S = null, iv, ctx, lock;
  const el = document.querySelector('#tm');
  function plan(s) {
    const out = [], row = (b, bi, k) => {
      const m = String(b.each || '').match(/^(\d+) s( je Seite)?/), sec = b.each ? (m ? +m[1] * (m[2] ? 2 : 1) : 0) : b.s || 0;
      out.push({ name: b.each ? b.txt : b.k === 'int' ? `Runde ${k + 1} von ${b.n}` : label(b, s.sport), sub: b.each ? `${b.each}${b.n > 1 && s.type !== 'core' ? `, Satz ${k + 1} von ${b.n}` : ''}` : [b.m ? what({ ...b, n: 1 }, s.sport) : '', b.txt, b.z ? P.target(b.sp || s.sport, b.z, T())[0] : ''].filter(Boolean).join(' · '), sec, b: bi, i: k, hard: b.k === 'int' || b.k === 'ex' });
      if (b.rest) out.push({ name: 'Pause', sub: b.rk || '', sec: b.rest, rest: true });
    };
    if (s.type === 'core') for (let k = 0; k < s.blocks[0].n; k++) s.blocks.forEach((b, bi) => row(b, bi, k));
    else s.blocks.forEach((b, bi) => { for (let k = 0; k < b.n; k++) { row(b, bi, k); if (b.k !== 'ex' && k === b.n - 1 && b.rest) out.pop(); } });
    while (out[out.length - 1]?.rest) out.pop();
    return [{ name: 'Gleich geht es los', sub: '', sec: 10, rest: true }, ...out];
  }
  const beep = (f, d = .15) => { try { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.35, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + d); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + d); } catch { } };
  const buzz = p => { try { navigator.vibrate?.(p); } catch { } };
  const awake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { } };
  const spent = () => (S.pause || Date.now()) - S.t0;
  function next(at, skip) {
    const c = S.L[S.k];
    if (!c.sec && c.b !== undefined && !c.rest) S.laps.push({ b: c.b, i: c.i, sec: Math.round((at - S.t0) / 1000) });
    S.k++; S.t0 = at; S.last = 0; if (S.pause) S.pause = at;
    if (S.k >= S.L.length) { S.end = at; beep(880, .6); buzz([300, 100, 300, 100, 500]); return draw(); }
    if (!skip) { beep(S.L[S.k].rest ? 440 : 880, .4); buzz(S.L[S.k].rest ? 200 : [150, 80, 150]); }
    draw();
  }
  function tick() {
    if (!S || S.pause || S.end) return;
    // Holt auf, falls der Bildschirm kurz aus war
    for (let g = 0; g < 200 && !S.end; g++) { const c = S.L[S.k]; if (c.sec && Date.now() - S.t0 >= c.sec * 1000) next(S.t0 + c.sec * 1000, Date.now() - S.t0 > c.sec * 1000 + 2000); else break; }
    if (S.end) return;
    const c = S.L[S.k], left = c.sec ? Math.ceil(c.sec - spent() / 1000) : 0;
    if (c.sec && left <= 3 && left > 0 && S.last !== left) { S.last = left; beep(660); }
    const t = el.querySelector('.tt'); if (t) t.textContent = P.mmss(c.sec ? left : Math.floor(spent() / 1000));
    const p = el.querySelector('.tp i'); if (p) p.style.width = c.sec ? Math.min(100, spent() / c.sec / 10) + '%' : '0';
  }
  function draw() {
    if (S.end) { el.innerHTML = `<div class="tb ${S.s.sport}"><p>Geschafft</p><h1>${hm(Math.max(1, (S.end - S.began - S.held) / 60000))}</h1><button data-t="log">${S.s.type === 'core' ? 'Abhaken' : 'Werte eintragen'}</button><button class="sec" data-t="close">Schließen</button></div>`; return; }
    const c = S.L[S.k], n = S.L.slice(S.k + 1).find(x => !x.rest);
    el.innerHTML = `<div class="tb ${c.rest ? 'rest' : S.s.sport}"><p>${esc(S.s.title)}</p><h1 id="tn">${esc(c.name)}</h1><p>${esc(c.sub)}</p><div class="tt">${P.mmss(c.sec || 0)}</div><div class="tp"><i></i></div><p>${n ? `${c.rest ? 'Gleich' : 'Danach'}: ${esc(n.name)}` : 'Letzter Abschnitt'}</p><button data-t="next">${c.sec ? 'Überspringen' : 'Fertig, weiter'}</button><div class="row"><button class="sec" data-t="pause">${S.pause ? 'Weiter' : 'Anhalten'}</button><button class="sec" data-t="stop">Beenden</button></div>${S.ask ? '<div class="hint" style="color:var(--ink)"><p>Wirklich beenden?</p><div class="row" style="margin-top:8px"><button data-t="yes" class="pri">Ja, beenden</button><button data-t="no" class="pri">Nein</button></div></div>' : ''}</div>`;
    tick();
  }
  const stop = () => { clearInterval(iv); iv = null; S = null; el.close(); lock?.release?.().catch?.(() => {}); lock = null; };
  function finish() {
    const { s, w, laps } = S, min = Math.max(1, Math.round((S.end - S.began - S.held) / 60000)); stop();
    if (s.type === 'core') { ui.sheet = null; addCore(w); return render(); }
    A.log({ w, id: s.id }); const D = ui.sheet.d; D.min = String(min);
    laps.forEach(l => { const q = D.rounds.find(x => x.b === l.b && x.i === l.i); if (q && s.blocks[l.b].m) q.v = P.mmss(l.sec); }); keep(); render();
  }
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-t]')?.dataset.t; if (!t || !S) return;
    if (t === 'next') next(S.pause || Date.now());
    if (t === 'pause') { if (S.pause) { const h = Date.now() - S.pause; S.t0 += h; S.held += h; S.pause = 0; } else S.pause = Date.now(); draw(); }
    if (t === 'stop') { S.ask = true; draw(); } if (t === 'no') { S.ask = false; draw(); }
    if (t === 'yes' || t === 'close') { stop(); render(); } if (t === 'log') finish();
  });
  el.addEventListener('cancel', e => { e.preventDefault(); if (S && !S.end) { S.ask = true; draw(); } });
  document.addEventListener('visibilitychange', () => { if (S && !document.hidden) { awake(); tick(); } });
  return {
    get on() { return !!S; },
    start(s, w) {
      if (!s?.blocks.length) return; try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch { }
      const now = Date.now(); S = { s, w, L: plan(s), k: 0, t0: now, began: now + 10000, held: 0, laps: [], pause: 0 }; awake(); if (dlg.open) dlg.close(); ui.sheet = null; el.showModal(); draw(); iv = setInterval(tick, 200);
    }
  };
})();
const canTime = s => s.blocks.length > 1;
