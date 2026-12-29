// Dialoge, Aktionen und Start
'use strict';
// ---------- Dialoge ----------
const find = () => { const W = week(ui.sheet.w); return [W, W.sessions.find(s => s.id === ui.sheet.id)]; };
const head = (t, c = '') => `<header class="${c}"><h2 id="dt">${esc(t)}</h2><button data-a="close">Schließen</button></header>`;
function draftOf(s) {
  const L = s.log, tk = s.sport === 'swim' ? 1 : 1000;
  return { legs: s.type === 'str-legs', lifts: (L?.lifts || []).map(x => ({ n: x.n, kg: x.kg ? nf(x.kg) : '' })), shoe: L?.gear?.[0] || '', day: s.status === 'open' && ui.sheet.w === P.monday(today()) && s.type !== 'race' ? P.wd(today()) : s.day, carbs: L?.carbs || '', drink: L?.drink || '', belly: L?.belly || '', min: L && L.rm !== false ? L.min : '', dist: L?.dist && L.rd !== false ? nf(L.dist / tk, 2).replace(/\./g, '') : '', hrx: L?.hrx || '', up: L?.up || '', sleep: L?.sleep ? nf(L.sleep) : '', pain: L?.pain || '', more: !!(L?.hrx || L?.up || L?.sleep || L?.pain), rounds: s.sport === 'swim' && P.byTime(cfg) ? [] : L?.rounds ? clone(L.rounds) : s.blocks.flatMap((b, bi) => b.k === 'int' || b.k === 'ex' ? (b.k === 'ex' ? [{ b: bi, ok: true, v: '' }] : Array.from({ length: b.n }, (_, i) => ({ b: bi, i, ok: true, v: '' }))) : []), hr: L?.hr || '', rpe: L?.rpe || 0, note: L?.note || '', t400: L?.t400 || '', t200: L?.t200 || '', tkm: L?.tkm || '' };
}
const known = () => { const m = new Map(); entries().filter(x => x.s.sport === 'oth').forEach(x => m.set(x.s.title, x.s.body || [])); SPOTS.forEach(([n, b]) => m.has(n) || m.set(n, b)); return [...m].slice(0, 12); };
const othFields = D => `<label for="d-name">Welche Sportart?<input id="d-name" data-d="name" value="${esc(D.name)}" maxlength="40" placeholder="Name eintippen oder unten wählen"></label><div class="chips">${known().map(([n, b]) => `<button data-a="spot" data-k="${esc(n)}" data-n="${b.join('')}" aria-pressed="${D.name === n}">${esc(n)}</button>`).join('')}</div><div><p style="font-weight:600;margin-bottom:6px">Was wurde beansprucht?</p><div class="seg">${[['b', 'Beine'], ['o', 'Arme, Oberkörper']].map(([k, n]) => `<button data-a="body" data-k="${k}" aria-pressed="${D.body.includes(k)}">${n}</button>`).join('')}</div></div>`;
const setOth = (s, D, min) => Object.assign(s, { title: D.name.trim(), body: [...D.body], load: P.othLoad(min, D.rpe) });
const feel = D => `<div><p style="font-weight:600;margin-bottom:6px">Wie hart war es?</p><div class="seg" style="grid-auto-flow:row;grid-template-columns:repeat(5,minmax(0,1fr))">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button data-a="rpe" data-n="${n}" aria-pressed="${D.rpe === n}">${n}</button>`).join('')}</div><p class="soft" style="margin-top:6px">${D.rpe ? `${D.rpe}: ${P.FEEL[Math.min(5, Math.ceil(D.rpe / 2))]}` : '1 ist ganz leicht, 10 ist alles gegeben.'}</p></div>`;
const tempoTxt = (s, D) => { const m = num(D.min), k = num(D.dist); if (!m || !k) return ''; const p = pace(s, { min: m, dist: k * 1000 }); return p ? `Schnitt: ${p}` : ''; };
function sheet() {
  const q = ui.sheet; if (!q) { if (dlg.open) dlg.close(); return; }
  const top = dlg.scrollTop; let h = '';
  if (q.kind === 'open') {
    const [W, s] = find(); if (!s) { ui.sheet = null; return sheet(); }
    const d = P.add(W.start, s.day), can = canTick(s, W.start), cur = W.start >= P.monday(today());
    h = head(s.title, s.sport) + `<div class="in"><p>${s.off ? '' : `${s.status === 'open' && !s.fixed && cur ? 'Vorschlag: ' : ''}${P.LONGDAYS[s.day]}, ${dm(d)} · `}${s.dist ? (s.sport === 'bike' ? 'ca. ' : '') + dst(s.dist, s.sport) + ' · ' : ''}${hm(s.min)} · ${esc(state(s, d))}</p>${s.log ? `<p class="hint">${esc(istSoll(s))}${s.log.note ? `<br>${esc(s.log.note)}` : ''}</p>` : ''}<div>${blockList(s)}</div>${s.log ? '' : `<div><h3>Essen und Trinken</h3>${foodRows(s)}</div>`}<div class="row">${can && s.status === 'open' && canTime(s) ? '<button class="pri" data-a="timer">Timer starten</button>' : ''}${can ? `<button class="pri" data-a="log">${s.log ? 'Eintrag ändern' : 'Eintragen'}</button>` : ''}${can && s.status !== 'done' && s.status !== 'part' && s.type !== 'race' ? '<button data-a="other">Was anderes gemacht</button>' : ''}${s.status === 'open' && cur && s.type !== 'race' ? `<button data-a="move">${s.fixed ? 'Safe-Tag ändern' : 'Als Safe festlegen'}</button>${s.fixed ? '<button data-a="unsafe">Safe lösen</button>' : ''}` : ''}${s.status === 'open' && s.type !== 'race' ? '<button data-a="skip">Auslassen</button>' : ''}${s.status !== 'open' ? '<button data-a="reopen">Wieder öffnen</button>' : ''}${s.extra ? '<button data-a="delx">Löschen</button>' : ''}</div></div>`;
  }
  if (q.kind === 'move') {
    const [W, s] = find(), R = P.moves(W, s, env(W.start));
    h = head('Safe-Tag wählen', s.sport) + `<div class="in"><p>${esc(s.title)} steht dann diese Woche fest. Der Rest passt sich an.</p><div class="dayb">${P.LONGDAYS.map((n, k) => `<button data-a="moveto" data-k="${k}"${R[k] === 'vorbei' ? ' disabled' : ''}><span>${n}</span><small>${s.fixed && k === s.day ? 'jetzt hier' : R[k] === 'vorbei' ? 'vorbei' : R[k] ? 'eng: ' + esc(R[k]) : 'passt gut'}</small></button>`).join('')}</div></div>`;
  }
  if (q.kind === 'log') {
    const [, s] = find(), D = q.d; let hd = -1;
    const rounds = D.rounds.map((r, k) => { const b = s.blocks[r.b]; const t = r.b !== hd ? `<h3 style="margin-top:6px">${b.each ? 'Übungen' : esc((b.txt ? b.txt + ', ' : '') + what(b, s.sport))}</h3>` : ''; if (b.each ? hd < 0 || !s.blocks[hd].each : true) hd = r.b; const showT = b.each && k > 0 && s.blocks[D.rounds[k - 1].b].each ? '' : t; return `${showT}<div class="rd"><button data-a="round" data-k="${k}" aria-pressed="${r.ok}">${b.each ? `${esc(b.txt)} ${b.n}x ${esc(b.each)}` : `Runde ${r.i + 1}`}</button><input id="r${k}" data-d="r${k}" value="${esc(r.v)}" aria-label="${b.each ? 'Gewicht' : 'Zeit'} ${b.each ? esc(b.txt) : 'Runde ' + (r.i + 1)}" placeholder="${b.each ? 'kg' : b.m ? 'Zeit 4:30' : s.sport === 'swim' ? 'Notiz' : 'Puls'}"></div>`; }).join('');
    const F = (k, lab, o = '') => `<label for="d-${k}">${lab}<input id="d-${k}" data-d="${k}" value="${esc(D[k])}" ${o}></label>`;
    const dec = 'inputmode="decimal"';
    const test = s.type === 'run-test' ? `<div class="two">${F('tkm', 'Strecke in den 30 min (km)', dec + ' placeholder="5,8"')}${F('hr', 'Schnitt-Puls der letzten 20 min', 'inputmode="numeric" placeholder="170"')}</div>` : s.type === 'bike-test' ? F('hr', 'Schnitt-Puls der letzten 20 min', 'inputmode="numeric" placeholder="162"') : s.type === 'swim-test' ? `<div class="two">${F('t400', 'Zeit 400 m', 'placeholder="9:20"')}${F('t200', 'Zeit 200 m', 'placeholder="4:20"')}</div>` : '';
    const isT = !!test, dd = ['bike', 'run', 'race', 'oth', ...(P.byTime(cfg) ? [] : ['swim'])].includes(s.sport);
    h = head('Eintragen', s.sport) + `<div class="in"><h3>${esc(s.title)}</h3><label for="d-day">Tag<select id="d-day" data-d="day">${P.LONGDAYS.map((n, k) => P.add(ui.sheet.w, k) <= today() ? `<option value="${k}"${+D.day === k ? ' selected' : ''}>${n}, ${dm(P.add(ui.sheet.w, k))}</option>` : '').join('')}</select></label>${test ? `<p>Daraus rechnet die App deine Zielwerte aus.</p>${test}` : ''}<div class="two">${dd ? F('dist', `Strecke ${s.sport === 'swim' ? '(m)' : '(km)'}`, dec + (s.dist ? ` placeholder="Soll ${nf(s.dist / (s.sport === 'swim' ? 1 : 1000))}"` : '')) : ''}${F('min', 'Dauer (min)', `inputmode="decimal" placeholder="Soll ${Math.round(s.min)}"`)}${['run', 'bike', 'swim', 'oth'].includes(s.sport) && !isT ? F('hr', 'Puls im Schnitt', 'inputmode="numeric"') : ''}</div><p class="soft" id="tempo" role="status">${tempoTxt(s, D)}</p>${rounds ? `<div class="stackv" style="gap:8px">${rounds}</div>` : ''}${P.fuel(s).carbs ? `<div class="two">${F('carbs', 'Kohlenhydrate dabei (g)', 'inputmode="numeric" placeholder="freiwillig"')}${F('drink', 'Getrunken (l)', 'inputmode="decimal" placeholder="freiwillig"')}</div><div><p style="font-weight:600;margin-bottom:6px">Wie war der Magen?</p><div class="seg">${['gut', 'geht so', 'schlecht'].map(n => `<button data-a="belly" data-n="${n}" aria-pressed="${D.belly === n}">${n}</button>`).join('')}</div></div>` : ''}${shoePick(s.sport, D)}${s.sport === 'str' ? liftFields(D, P.add(ui.sheet.w, +D.day)) : ''}${feel(D)}${D.more ? `<div class="two">${dd ? F('hrx', 'Höchster Puls', 'inputmode="numeric"') + F('up', 'Höhenmeter', 'inputmode="numeric"') : ''}${F('sleep', 'Schlaf letzte Nacht (h)', dec)}</div><div><p style="font-weight:600;margin-bottom:6px">Beschwerden oder Schmerzen?</p><div class="seg">${['keine', 'etwas', 'deutlich'].map(n => `<button data-a="pain" data-n="${n}" aria-pressed="${D.pain === n}">${n}</button>`).join('')}</div></div>` : '<button data-a="more">Mehr eintragen: Schlaf, Beschwerden' + (dd ? ', Höhenmeter' : '') + '</button>'}<label for="d-note">Notiz (freiwillig)<textarea id="d-note" data-d="note" rows="2" maxlength="400">${esc(D.note)}</textarea></label><p class="err" id="lerr" role="alert"></p><button class="pri" data-a="savelog">Speichern</button>${s.log ? '' : '<p class="soft">Leere Felder heißen: wie geplant.</p>'}</div>`;
  }
  if (q.kind === 'safe') {
    const W = week(q.w), L = act(W), on = L.filter(s => s.fixed && s.day === q.k && s.status === 'open' && s.type !== 'race'), D = q.d;
    const O = W.sessions.filter(s => s.status === 'open' && s.type !== 'race' && !(s.fixed && s.day === q.k)).sort((a, b) => b.val - a.val);
    h = head(`Safe am ${P.LONGDAYS[q.k]}`) + `<div class="in">${on.length ? `<div>${on.map(s => `<div class="fx"><span><b>${esc(s.title)}</b><br><span class="soft">${s.fx ? 'jede Woche' : 'nur diese Woche'}${s.time ? ', ' + esc(s.time) + ' Uhr' : ''}</span></span><button data-a="unsafe" data-id="${esc(s.id)}">${s.fx ? 'Diese Woche lösen' : 'Lösen'}</button></div>`).join('')}</div>` : ''}<div class="seg"><button data-a="sw" data-n="0" aria-pressed="${!D.all}">Nur diese Woche</button><button data-a="sw" data-n="1" aria-pressed="${D.all}">Jede Woche</button></div><label for="d-time">Uhrzeit (freiwillig)<input id="d-time" data-d="time" type="time" value="${esc(D.time)}"></label><div><p style="font-weight:600;margin-bottom:6px">Was ist sicher?</p><div class="dayb">${D.all ? ['swim', 'bike', 'run', 'str', 'mob'].map(k => `<button data-a="safeall" data-k="${k}"><span>${P.SPORTS[k]}</span><small>die App wählt die Einheit</small></button>`).join('') : O.map(s => { const R = P.moves(W, s, env(q.w))[q.k]; return `<button data-a="safeok" data-id="${esc(s.id)}"><span>${esc(s.title)}</span><small>${R ? 'eng: ' + esc(R) : hm(s.min)}</small></button>`; }).join('')}</div></div></div>`;
  }
  if (More.sheet[q.kind]) h = More.sheet[q.kind](q);
  if (q.kind === 'core') {
    const W = week(q.w), i = P.info(cfg, q.w), ex = P.make('c', 'core', W.core?.min || 10, 8, cfg, Math.max(0, i.i) + coreDone(W).length, i.phase);
    h = head('Bauch und Core', 'core') + `<div class="in"><p>${ex.min} Minuten, je Übung 40 Sekunden und 20 Sekunden Pause. Bei jedem Mal wechseln die Übungen.</p><div>${ex.blocks.map(b => `<div class="fx"><b>${esc(b.txt)}</b><span>${b.n}x</span></div>`).join('')}</div>${q.w <= P.monday(today()) ? '<button class="pri" data-a="coretimer">Timer starten</button><button data-a="coreok">Erledigt</button>' : ''}<button data-a="tab" data-k="plan">Anzahl und Dauer ändern</button></div>`;
  }
  if (q.kind === 'other') {
    const D = q.d, W = week(q.w), s = q.id && W.sessions.find(x => x.id === q.id), sp = P.TYPES[D.type].s;
    h = head('Was hast du gemacht?', sp) + `<div class="in">${s ? `<p>Geplant war ${esc(s.title)}, ${hm(s.min)}.</p>` : ''}<label for="d-day">Tag<select id="d-day" data-d="day">${P.LONGDAYS.map((n, k) => P.add(q.w, k) <= today() ? `<option value="${k}"${+D.day === k ? ' selected' : ''}>${n}, ${dm(P.add(q.w, k))}</option>` : '').join('')}</select></label><div class="quick">${Object.keys(QUICK).map(k => `<button class="${k}" data-a="ospt" data-k="${k}" aria-pressed="${sp === k}">${({ str: 'Kraft', core: 'Bauch', oth: 'Andere Sportart' })[k] || P.SPORTS[k]}</button>`).join('')}</div>${sp === 'oth' ? othFields(D) : ['mob', 'core', 'str'].includes(sp) ? '' : `<label for="d-type">Art<select id="d-type" data-d="type">${Object.entries(P.TYPES).filter(([, T]) => T.s === sp && !T.test).map(([k, T]) => `<option value="${k}"${k === D.type ? ' selected' : ''}>${T.name}</option>`).join('')}</select></label>`}<div class="two"><label for="d-min">Dauer (min)<input id="d-min" data-d="min" value="${esc(D.min)}" inputmode="numeric" placeholder="45"></label>${['bike', 'run', 'oth', ...(P.byTime(cfg) ? [] : ['swim'])].includes(sp) ? `<label for="d-dist">Distanz ${sp === 'swim' ? '(m)' : '(km)'}<input id="d-dist" data-d="dist" value="${esc(D.dist)}" inputmode="decimal" placeholder="freiwillig"></label>` : ''}${['bike', 'run', 'swim', 'oth'].includes(sp) ? `<label for="d-hr">Puls im Schnitt<input id="d-hr" data-d="hr" value="${esc(D.hr)}" inputmode="numeric" placeholder="freiwillig"></label>` : ''}</div><p class="soft" id="tempo" role="status">${tempoTxt({ sport: sp }, D)}</p>${shoePick(sp, D)}${sp === 'str' ? liftFields(D, P.add(q.w, +D.day)) : ''}${feel(D)}<label for="d-note">Notiz (freiwillig)<textarea id="d-note" data-d="note" rows="2" maxlength="400">${esc(D.note)}</textarea></label><p class="err" id="lerr" role="alert"></p><button class="pri" data-a="otherok">Als erledigt speichern</button></div>`;
  }
  if (q.kind === 'short') {
    const D = q.d;
    h = head('Diese Woche weniger Zeit') + `<div class="in"><p>Ich suche dir die sinnvollsten Einheiten in normaler Länge aus. Feste Termine zählen mit und kommen zuerst.</p><div><p style="font-weight:600;margin-bottom:6px">Wie oft insgesamt?</p><div class="seg">${[1, 2, 3, 4, 5, 0].map(n => `<button data-a="sn" data-n="${n}" aria-pressed="${D.n === n}">${n ? n + 'x' : 'Alles'}</button>`).join('')}</div></div><div><p style="font-weight:600;margin-bottom:6px">An welchen Tagen kannst du?</p><div class="seg">${P.DAYS.map((d, k) => `<button data-a="sd" data-k="${k}" aria-pressed="${D.days.includes(k)}"${P.add(q.w, k) < today() ? ' disabled' : ''}>${d}</button>`).join('')}</div></div><button class="pri" data-a="shortok"${D.days.length ? '' : ' disabled'}>Einheiten auswählen</button></div>`;
  }
  if (q.kind === 'fix' || q.kind === 'extra') {
    const D = q.d, F = (k, lab, o = '') => `<label for="d-${k}">${lab}<input id="d-${k}" data-d="${k}" value="${esc(D[k])}" ${o}></label>`, fx = q.kind === 'fix';
    h = head(fx ? 'Safe-Tag jede Woche' : 'Einheit hinzufügen') + `<div class="in"><label for="d-day">Tag<select id="d-day" data-d="day">${P.LONGDAYS.map((n, k) => `<option value="${k}"${+D.day === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label for="d-type">Training<select id="d-type" data-d="type">${typeOpts(D.type)}${fx ? '' : `<option value="other"${D.type === 'other' ? ' selected' : ''}>Andere Sportart</option>`}</select></label>${D.type === 'other' ? othFields(D) + `<div><p style="font-weight:600;margin-bottom:6px">Wie anstrengend wird es?</p><div class="seg">${[[2, 'leicht'], [5, 'mittel'], [8, 'hart']].map(([n, l]) => `<button data-a="eff" data-n="${n}" aria-pressed="${D.rpe === n}">${l}</button>`).join('')}</div></div>` : ''}<div class="two">${F('time', 'Uhrzeit', 'type="time"')}${F('min', 'Dauer (min)', 'inputmode="numeric"')}</div>${F('note', 'Mit wem oder wo (freiwillig)', 'maxlength="60"')}<div${D.type === 'other' ? ' hidden' : ''}><p style="font-weight:600;margin-bottom:6px">Wer bestimmt den Inhalt?</p><div class="seg"><button data-a="own" data-n="1" aria-pressed="${!!D.own}">Trainer / Gruppe</button><button data-a="own" data-n="0" aria-pressed="${!D.own}">Die App</button></div></div><p class="err" id="lerr" role="alert"></p><button class="pri" data-a="${fx ? 'fixok' : 'extraok'}">Hinzufügen</button></div>`;
  }
  dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); dlg.scrollTop = top;
}

function render() {
  if (!ready) return;
  if (shown !== today()) { shown = today(); memo = {}; }
  if (!cfg) ui.tab = 'plan';
  $('#nav').hidden = !cfg;
  $('#nav').innerHTML = TABS.map(([k, n]) => `<button data-a="tab" data-k="${k}"${ui.tab === k ? ' aria-current="page"' : ''}>${n}</button>`).join('');
  app.innerHTML = (problem ? `<p class="hint wrap err" role="alert">${esc(problem)}</p>` : '') + ({ heute: vHeute, woche: vWoche, essen: vEssen, fortschritt: vFort, plan: vPlan })[ui.tab]();
  if (!cfg && ui.sheet?.kind !== 'fix') ui.sheet = null;
  sheet();
}

// ---------- Aktionen ----------
function editSes(fn, msg) { const [W, s] = find(), N = clone(W), n = N.sessions.find(x => x.id === s.id); const r = fn(n, N); put(r || N, msg); ui.sheet = null; }
const autoDist = (s, D) => { const base = s.blocks.reduce((a, b, bi) => { const R = D.rounds.filter(r => r.b === bi); const f = R.length && b.k === 'int' ? R.filter(r => r.ok).length / R.length : 1; return a + P.distOf(b, s.sport, T()) * f; }, 0); return Math.round(base); };
const autoMin = (s, D) => Math.round(s.blocks.reduce((a, b, bi) => { const R = D.rounds.filter(r => r.b === bi), n = R.length && b.k === 'int' ? R.filter(r => r.ok).length : b.n; return a + (n ? P.secOf({ ...b, n }, s.sport, T()) : 0); }, 0) / 60);

function saveLog() {
  const [, s] = find(), D = ui.sheet.d, bad = m => { $('#lerr').textContent = m; return false; };
  const cut = D.rounds.some(r => !r.ok), rm = String(D.min).trim() !== '', rd = String(D.dist).trim() !== '', plan = s.blocks.length ? autoDist(s, D) : 0;
  const min = rm ? num(D.min) : cut ? autoMin(s, D) : s.min, dv = num(D.dist), dist = rd ? Math.round((dv || 0) * (s.sport === 'swim' ? 1 : 1000)) : s.dist ? (cut ? plan : s.dist) : 0, hr = D.hr ? num(D.hr) : null;
  if (!min || min <= 0 || min > 1440) return bad('Trag bitte die Dauer in Minuten ein.');
  if (D.dist && (dv === null || dv < 0)) return bad('Die Distanz ist keine gültige Zahl.');
  if (hr !== null && (hr < 60 || hr > 230)) return bad('Der Puls sollte zwischen 60 und 230 liegen.');
  const T = clone(cfg.tests || {}); let txt = '';
  if (s.type === 'run-test') {
    const km = num(D.tkm); if (!km || km < 2 || km > 12) return bad('Trag die Strecke der 30 Minuten in km ein, z. B. 5,8.');
    T.run = { pace: Math.round(1800 / km), ...(hr ? { hr } : T.run?.hr ? { hr: T.run.hr } : {}) }; txt = `${P.mmss(T.run.pace)} /km${hr ? `, Puls ${hr}` : ''}`;
  }
  if (s.type === 'bike-test') { if (!hr) return bad('Trag den Schnitt-Puls der letzten 20 Minuten ein.'); T.bike = { hr }; txt = `Puls ${hr}`; }
  if (s.type === 'swim-test') {
    const a = secs(D.t400), b = secs(D.t200); if (!a || !b) return bad('Trag beide Zeiten als Minuten:Sekunden ein, z. B. 9:20.');
    const css = Math.round((a - b) / 2); if (css < 55 || css > 240 || a < 2 * b) return bad('Die Zeiten passen nicht zusammen. Die 400 m müssen langsamer sein als zweimal die 200 m.');
    T.swim = { css }; txt = `${P.mmss(css)} /100 m`;
  }
  const hrx = D.hrx ? num(D.hrx) : null, up = D.up ? num(D.up) : null, sleep = D.sleep ? num(D.sleep) : null;
  if (hrx !== null && (hrx < 60 || hrx > 240 || (hr && hrx < hr))) return bad('Der höchste Puls muss über dem Schnitt und unter 240 liegen.');
  if (up !== null && (up < 0 || up > 9000)) return bad('Prüf bitte die Höhenmeter.');
  if (sleep !== null && (sleep < 0 || sleep > 24)) return bad('Prüf bitte die Schlafstunden.');
  const ref = dist && s.dist ? dist / s.dist : min / s.min, W = ui.sheet.w, d = P.add(W, +D.day);
  const log = { min, dist, rm, rd, rounds: D.rounds, rpe: D.rpe, note: D.note.trim(), t400: D.t400, t200: D.t200, tkm: D.tkm, at: Date.now() }; if (hr) log.hr = hr; if (hrx) log.hrx = hrx; if (up) log.up = up; if (sleep) log.sleep = sleep; if (D.pain) log.pain = D.pain; const LF = readLifts(D); if (typeof LF === 'string') return bad(LF); if (LF.length) log.lifts = LF; withGear(s.sport, log, D.shoe); if (D.shoe) ui.lastShoe = D.shoe; if (num(D.carbs) > 0) log.carbs = num(D.carbs); if (num(D.drink) > 0) log.drink = num(D.drink); if (D.belly) log.belly = D.belly;
  const oldCfg = clone(cfg);
  editSes(n => { n.log = log; n.day = +D.day; n.off = false; if (n.sport === 'str') setGym(n, D); if (n.type === 'other') n.load = P.othLoad(min, D.rpe); n.status = ref < .85 || cut ? 'part' : 'done'; }, txt ? `Zielwerte aktualisiert: ${txt}` : 'Gespeichert');
  if (txt) {
    const u = undo, hist = (cfg.hist || []).filter(h => !(h.date === d && h.sport === s.sport));
    save('cfg', { ...cfg, tests: T, hist: [...hist, { date: d, sport: s.sport, txt }] });
    undo = () => { u(); save('cfg', oldCfg); };
  }
  return true;
}

function saveCfg() {
  const f = ui.form, bad = m => { $('#ferr').textContent = m; $('#ferr').scrollIntoView({ block: 'center' }); return false; };
  if (f.days.length < 2) return bad('Wähle mindestens zwei Trainingstage.');
  const tests = clone(cfg?.tests || {}); let v;
  const hrv = (x, k) => { if (x === '' || x === undefined) { if (tests[k]) delete tests[k].hr; return true; } const n = num(x); if (!n || n < 90 || n > 220) return false; tests[k] = { ...tests[k], hr: n }; return true; };
  if (f.tp) { if (!(v = secs(f.tp)) || v < 150 || v > 600) return bad('Das Lauftempo bitte als Minuten:Sekunden eintragen, z. B. 5:10.'); tests.run = { ...tests.run, pace: v }; } else if (tests.run) delete tests.run.pace;
  if (f.tc) { if (!(v = secs(f.tc)) || v < 55 || v > 240) return bad('Das Schwimmtempo bitte als Minuten:Sekunden eintragen, z. B. 2:05.'); tests.swim = { css: v }; } else delete tests.swim;
  if (!hrv(f.th, 'run') || !hrv(f.tb, 'bike')) return bad('Der Schwellenpuls sollte zwischen 90 und 220 liegen.');
  const first = !cfg, now = P.monday(today());
  if (first && !f.start) return bad('Wähle ein Startdatum.');
  const start = first ? P.monday(f.start) : cfg.start;
  if (first && start < now) return bad('Der Start darf nicht in der Vergangenheit liegen.');
  const race = { name: f.rn.trim(), date: f.rd || '' };
  if (race.date && race.date < start) return bad('Der Ironman muss nach dem Start liegen.');
  if (!first) freeze();
  save('cfg', { ...(cfg || defaults()), start, hours: +f.h, days: [...f.days].sort(), fixed: f.fixed, race, tests, goals: f.goals, core: f.core, open: f.open, swimTime: f.st });
  ui.form = null; ui.tab = first ? 'heute' : 'woche'; ui.off = 0; setHash(); scrollTo(0, 0); toast(first ? 'Dein Plan steht' : 'Plan angepasst'); return true;
}
// Etwas anderes gemacht: Plan-Einheit ersetzen, mit einer passenden tauschen oder nachtragen
// Gym zählt je nach Beinen als hart oder leicht
const setGym = (n, D) => { const t = D.legs ? 'str-legs' : 'str-core'; return Object.assign(n, { type: t, title: P.TYPES[t].name, load: P.TYPES[t].load }); };
function saveOther() {
  if (P.TYPES[ui.sheet.d.type].s === 'str') ui.sheet.d.type = ui.sheet.d.legs ? 'str-legs' : 'str-core';
  const q = ui.sheet, D = q.d, T = P.TYPES[D.type], bad = m => { $('#lerr').textContent = m; return false; };
  const min = num(D.min), dv = D.dist && ['bike', 'run', 'oth', ...(P.byTime(cfg) ? [] : ['swim'])].includes(T.s) ? num(D.dist) : 0;
  if (D.type === 'other' && !D.name.trim()) return bad('Trag ein, welche Sportart es war.');
  if (!min || min < 1 || min > 1440) return bad('Trag bitte die Dauer in Minuten ein.');
  if (dv === null || dv < 0) return bad('Die Distanz ist keine gültige Zahl.');
  const hr = D.hr ? num(D.hr) : null; if (hr !== null && (hr < 60 || hr > 230)) return bad('Der Puls sollte zwischen 60 und 230 liegen.');
  const W = clone(week(q.w)), i = P.info(cfg, q.w), day = +D.day, dist = Math.round(dv * (T.s === 'swim' ? 1 : 1000)), s = q.id && W.sessions.find(x => x.id === q.id);
  const log = { min: Math.round(min), dist, rounds: [], rm: true, rd: dist > 0, rpe: D.rpe || 0, note: D.note.trim(), at: Date.now(), ...(hr ? { hr } : {}) }; withGear(T.s, log, D.shoe);
  if (T.s === 'str') { const LF = readLifts(D); if (typeof LF === 'string') return bad(LF); if (LF.length) log.lifts = LF; }
  const free = id => Object.assign(P.make(id, D.type, Math.round(min), s ? s.val : 40, cfg, Math.max(0, i.i), i.phase), { blocks: [], free: true, min: Math.round(min), dist, day, status: 'done', log }, D.type === 'other' ? setOth({}, D, min) : {});
  // Steht genau das noch auf der Liste, wird es dort abgehakt. Der Rest ordnet sich neu.
  const list = W.sessions.filter(x => x !== s && x.status === 'open' && (!x.fixed || x.type === 'other' || x.day === day) && x.type !== 'race');
  const twin = (!s || s.type !== D.type) && (D.type === 'other' ? list.find(x => x.type === 'other' && x.title === D.name.trim()) : list.find(x => x.type === D.type) || (T.s === 'str' && list.find(x => x.sport === 'str')) || list.find(x => x.sport === T.s && x.load !== 'h' && T.load !== 'h' && !P.TYPES[x.type].test));
  let msg, n;
  if (twin) { const orig = clone(twin); n = Object.assign(twin, free(twin.id), { orig, off: false, fixed: false }); msg = `Eingetragen und „${orig.title}“ abgehakt`; }
  else if (s && s.sport === T.s) { n = Object.assign(free(s.id), { orig: s.orig || clone(s) }); W.sessions[W.sessions.indexOf(s)] = n; msg = 'Eingetragen'; }
  else { n = Object.assign(free('x-' + Date.now().toString(36)), { extra: true }); W.sessions.push(n); msg = 'Eingetragen'; }
  if (s && n.id !== s.id) { if (s.fixed && s.day === day) W.safes = { ...W.safes, [s.id]: null }; msg += `. ${s.title} bleibt auf der Liste`; }
  W.sessions.sort((a, b) => a.day - b.day); ui.sheet = null; put(W, msg); return true;
}
const setHash = () => { if (location.hash !== '#' + ui.tab) location.hash = ui.tab; };
// Vergangene Wochen festhalten, bevor sich die Grundeinstellungen ändern
const freeze = () => { const now = P.monday(today()); for (let m = cfg.start; m < now; m = P.add(m, 7)) if (!docs[m]) save(m, week(m)); };

function saveFood(f, msg) {
  const old = food, put = x => { food = x; try { localStorage.setItem(LS, JSON.stringify({ cfg, docs, food, xtra })); } catch { problem = 'Speichern ist hier nicht möglich.'; } };
  put(f); if (msg) toast(msg, () => put(old));
}
function addCore(w) {
  const W = clone(week(w)), min = W.core?.min || 10, i = P.info(cfg, w);
  W.sessions.push(Object.assign(P.make('x-' + Date.now().toString(36), 'core', min, 8, cfg, Math.max(0, i.i), i.phase), { blocks: [], free: true, extra: true, day: w === P.monday(today()) ? P.wd(today()) : 6, status: 'done', log: { min, dist: 0, rounds: [], rm: true, rd: false, rpe: 0, note: '', at: Date.now() } }));
  put(W, 'Bauch und Core abgehakt');
}
const A = {
  eatday: e => { ui.eat.off = Math.max(-6, Math.min(0, ui.eat.off + +e.n)); },
  eatmeal: e => { ui.eat.meal = e.k; },
  eatadd: () => {
    const E = ui.eat, text = E.text.trim(); if (!text) { $('#eat').focus(); return false; }
    const d = P.add(today(), E.off), L = [...(food.days[d] || []), { meal: E.meal || mealNow(), text, at: Date.now() }], O = ['Frühstück', 'Mittag', 'Snack', 'Abend'];
    L.sort((a, b) => O.indexOf(a.meal) - O.indexOf(b.meal)); ui.eat = { text: '', meal: '', off: E.off }; saveFood({ ...food, days: { ...food.days, [d]: L } }, 'Eingetragen');
  },
  eatdel: e => { const d = P.add(today(), ui.eat.off); saveFood({ ...food, days: { ...food.days, [d]: food.days[d].filter((_, k) => k !== +e.k) } }, 'Gelöscht'); },
  eatlearn: e => saveFood({ ...food, words: { ...food.words, [e.k]: e.n } }, 'Gemerkt'),
  tab: e => { ui.sheet = null; ui.tab = e.k; ui.off = 0; ui.form = null; setHash(); scrollTo(0, 0); },
  wk: e => ui.off += +e.n,
  open: e => ui.sheet = { kind: 'open', w: e.w, id: e.id },
  close: () => ui.sheet = null,
  log: e => { const w = e.w || ui.sheet.w, id = e.id || ui.sheet.id; ui.sheet = { kind: 'log', w, id }; const [, s] = find(); ui.sheet.d = draftOf(s); try { const d = JSON.parse(localStorage.getItem('ironman-draft') || 'null'); if (!s.log && d?.w === w && d.id === id && d.d.rounds.length === ui.sheet.d.rounds.length && 'pain' in d.d && 'lifts' in d.d) ui.sheet.d = d.d; } catch { } },
  quick: e => { ui.sheet = { w: e.w, id: e.id }; const [, s] = find(), D = draftOf(s); editSes((n, W) => { if (W.start === P.monday(today()) && n.type !== 'race') n.day = P.wd(today()); n.off = false; n.status = 'done'; n.log = withGear(s.sport, { min: s.min, dist: s.dist, rm: false, rd: false, rounds: D.rounds, rpe: 0, note: '', at: Date.now() }); }, 'Wie geplant eingetragen'); },
  tick: e => { ui.sheet = { w: e.w, id: e.id }; const [, s] = find(); if (P.trained(s)) A.reopen(); else if (['mob', 'core'].includes(s.sport)) A.quick(e); else { ui.sheet = null; A.log(e); } },
  other: e => { const w = e.w || ui.sheet.w, id = e.id || (e.w ? '' : ui.sheet.id), s = id && week(w).sessions.find(x => x.id === id); ui.sheet = { kind: 'other', w, id, d: { day: s && P.add(w, s.day) <= today() ? s.day : w === P.monday(today()) ? P.wd(today()) : +e.k || 0, type: e.n ? QUICK[e.n] : s && !P.TYPES[s.type].test ? s.type : 'run-easy', name: s?.sport === 'oth' ? s.title : '', body: [...(s?.body || [])], min: '', dist: '', hr: '', rpe: 0, note: '', legs: s?.type === 'str-legs', lifts: [] } }; },
  otherok: () => saveOther(),
  savelog: () => { if (!saveLog()) return false; try { localStorage.removeItem('ironman-draft'); } catch { } },
  skip: () => editSes(n => { n.status = 'skip'; }, 'Ausgelassen'),
  reopen: () => editSes((n, W) => { if (n.extra && n.free) W.sessions = W.sessions.filter(x => x !== n); else if (n.orig) W.sessions[W.sessions.indexOf(n)] = n.orig; else { n.status = 'open'; delete n.log; } }, 'Haken entfernt'),
  delx: () => editSes((n, W) => { W.sessions = W.sessions.filter(x => x !== n); }, 'Gelöscht'),
  move: () => ui.sheet.kind = 'move',
  moveto: e => editSes((n, W) => { W.safes = { ...W.safes, [n.id]: { day: +e.k, time: n.time || '' } }; }, `Safe am ${P.LONGDAYS[e.k]}. Der Rest passt sich an`),
  today: e => { ui.sheet = { w: e.w, id: e.id }; A.moveto({ k: P.wd(today()) }); scrollTo(0, 0); },
  safe: e => ui.sheet = { kind: 'safe', w: e.w, k: +e.k, d: { all: false, time: '' } },
  sw: e => ui.sheet.d.all = e.n === '1',
  safeok: e => { const q = ui.sheet, W = clone(week(q.w)); W.safes = { ...W.safes, [e.id]: { day: q.k, time: q.d.time } }; ui.sheet = null; put(W, `Safe am ${P.LONGDAYS[q.k]}. Der Rest passt sich an`); },
  safeall: e => { const q = ui.sheet, old = clone(cfg); freeze(); save('cfg', { ...cfg, fixed: [...cfg.fixed, { id: Date.now().toString(36), sport: e.k, day: q.k, time: q.d.time }] }); ui.sheet = null; toast(`${P.SPORTS[e.k]} ist jetzt jeden ${P.LONGDAYS[q.k]} safe`, () => save('cfg', old)); },
  unsafe: e => { const q = ui.sheet, id = e.id || q.id, W = clone(week(q.w)); W.safes = { ...W.safes, [id]: null }; put(W, 'Safe gelöst'); if (!e.id) ui.sheet = null; },
  n: e => { const W = clone(week(e.w)); W.n = +e.n; if (!+e.n) W.days = []; put(W, +e.n ? `Die ${e.n} sinnvollsten Einheiten stehen` : 'Wieder die ganze Woche'); },
  opn: e => ui.form.open = e.n === '1',
  cm: e => ui.form.core.min = +e.n,
  core: e => ui.sheet = { kind: 'core', w: e.w },
  coreok: () => { const w = ui.sheet.w; ui.sheet = null; addCore(w); },
  coretick: e => {
    const W = clone(week(e.w)), D = coreDone(W); if (+e.k >= D.length) return addCore(e.w);
    const x = D.sort((a, b) => a.day - b.day || (a.log.at || 0) - (b.log.at || 0)).pop(); W.sessions = W.sessions.filter(s => s !== x); put(W, 'Haken entfernt');
  },
  gm: e => ui.form.gm = nextMonth(ui.form.gm, +e.n),
  stp: e => { const f = ui.form, g = { ...fg(f) }; g[e.k] = Math.max(0, Math.min(e.k === 'core' ? 7 : 5, g[e.k] + +e.n)); f.goals[f.gm] = g; },
  foc: e => { const f = ui.form; f.goals[f.gm] = { ...fg(f), focus: e.k }; },
  editmonth: () => { A.tab({ k: 'plan' }); setTimeout(() => $('#fokus')?.scrollIntoView(), 0); },
  tip: e => { const x = advice().list.find(x => x.id === e.k); if (!x?.set) return; const old = clone(cfg), m = tipMonth(); freeze(); save('cfg', { ...cfg, goals: { ...cfg.goals, [m]: { ...P.goalsFor(cfg.goals, m), ...x.set } }, tips: { ...cfg.tips, [x.id]: m + '!' } }); toast(`Übernommen für ${monthName(m)}`, () => save('cfg', old)); },
  tiplater: e => { const old = clone(cfg); save('cfg', { ...cfg, tips: { ...cfg.tips, [e.k]: tipMonth() } }); toast('Ausgeblendet. In „Fortschritt“ steht es weiter', () => save('cfg', old)); },
  stm: e => ui.form.st = e.n === '1',
  ospt: e => ui.sheet.d.type = QUICK[e.k],
  spot: e => { ui.sheet.d.name = e.k; ui.sheet.d.body = [...(e.n || '')]; },
  body: e => { const D = ui.sheet.d; D.body = D.body.includes(e.k) ? D.body.filter(x => x !== e.k) : [...D.body, e.k]; },
  eff: e => ui.sheet.d.rpe = +e.n,
  more: () => { ui.sheet.d.more = true; keep(); },
  pain: e => { const D = ui.sheet.d; D.pain = D.pain === e.n ? '' : e.n; keep(); },
  belly: e => { const D = ui.sheet.d; D.belly = D.belly === e.n ? '' : e.n; keep(); },
  short: e => { const W = week(e.w); ui.sheet = { kind: 'short', w: e.w, d: { n: W.n || 3, days: (W.days?.length ? W.days : cfg.days).filter(k => P.add(e.w, k) >= today()) } }; },
  sn: e => ui.sheet.d.n = +e.n,
  sd: e => { const D = ui.sheet.d, k = +e.k; D.days = D.days.includes(k) ? D.days.filter(x => x !== k) : [...D.days, k].sort(); },
  shortok: () => { const q = ui.sheet, avail = cfg.days.filter(k => P.add(q.w, k) >= today()); const same = q.d.days.length === avail.length && avail.every(k => q.d.days.includes(k)); ui.sheet = null; const W = clone(week(q.w)); W.n = q.d.n; W.days = same ? [] : q.d.days; put(W, 'Woche angepasst'); ui.tab = 'woche'; const f = P.monday(today()); ui.off = Math.round(P.diff(f < cfg.start ? cfg.start : f, q.w) / 7); setHash(); },
  fixadd: () => ui.sheet = { kind: 'fix', d: { day: 1, type: 'swim-tech', time: '', min: 60, note: '', own: true } },
  extra: e => ui.sheet = { kind: 'extra', w: e.w, d: { day: P.monday(today()) === e.w ? P.wd(today()) : 0, type: 'run-easy', time: '', min: 45, note: '', own: false, name: '', body: [], rpe: 5 } },
  own: e => ui.sheet.d.own = e.n === '1',
  fixok: () => { const D = ui.sheet.d, m = num(D.min); if (!m || m < 10 || m > 600) { $('#lerr').textContent = 'Trag eine Dauer zwischen 10 und 600 Minuten ein.'; return false; } ui.form.fixed.push({ ...D, day: +D.day, min: Math.round(m), id: Date.now().toString(36) }); ui.sheet = null; if (cfg) toast('Zum Übernehmen unten speichern'); },
  fixdel: e => ui.form.fixed.splice(+e.k, 1),
  extraok: () => { const q = ui.sheet, D = q.d, m = num(D.min); if (!m || m < 5 || m > 600) { $('#lerr').textContent = 'Trag eine Dauer zwischen 5 und 600 Minuten ein.'; return false; } if (D.type === 'other' && !D.name.trim()) { $('#lerr').textContent = 'Trag ein, welche Sportart es ist.'; return false; } const W = clone(week(q.w)), i = P.info(cfg, q.w), s = P.make('x-' + Date.now().toString(36), D.type, Math.round(m), 40, cfg, i.i, i.phase); Object.assign(s, { day: +D.day, extra: true, time: D.time, note: D.note }); if (D.type === 'other') setOth(s, D, Math.round(m)).own = true; else if (D.own) Object.assign(s, { blocks: [], own: true, dist: 0, min: Math.round(m) }); const near = P.moves(W, s, env(q.w))[s.day]; W.sessions.push(s); W.sessions.sort((a, b) => a.day - b.day); ui.sheet = null; W.safes = { ...W.safes, [s.id]: { day: s.day, time: D.time } }; put(W, near && near !== 'vorbei' ? `Hinzugefügt. Achtung: ${near}` : 'Hinzugefügt'); },
  fday: e => { const f = ui.form, k = +e.k; f.days = f.days.includes(k) ? f.days.filter(x => x !== k) : [...f.days, k]; },
  savecfg: () => saveCfg(),
  round: e => { const [, s] = find(), D = ui.sheet.d, r = D.rounds[+e.k]; r.ok = !r.ok; keep(); },
  rpe: e => { ui.sheet.d.rpe = ui.sheet.d.rpe === +e.n ? 0 : +e.n; keep(); },
  undo: () => { undo?.(); undo = null; $('#toast').classList.remove('on'); }
};
App.get = () => ({ cfg, docs, food, xtra });
App.set = x => { cfg = x.cfg; docs = x.docs; food = { days: {}, words: {}, no: '', ...x.food }; xtra = okX(x.xtra); memo = {}; relearn(); problem = ''; try { localStorage.setItem(LS, JSON.stringify({ cfg, docs, food, xtra })); } catch { problem = 'Speichern ist hier nicht möglich.'; } ui = { tab: 'heute', off: 0, sheet: null, form: null }; setHash(); render(); scrollTo(0, 0); };
App.toast = toast; App.busy = () => !!(ui.sheet || ui.form || ui.eat?.text || Timer.on);
const keep = () => { const q = ui.sheet; if (q?.kind === 'log') try { localStorage.setItem('ironman-draft', JSON.stringify({ w: q.w, id: q.id, d: q.d })); } catch { } };
Object.assign(A, More.act);
addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const id = b.id || [b.dataset.a, b.dataset.k, b.dataset.n].join('|'); if (A[b.dataset.a](b.dataset) === false) return; render(); const same = [...document.querySelectorAll('[data-a]')].find(x => (x.id || [x.dataset.a, x.dataset.k, x.dataset.n].join('|')) === id); same?.focus({ preventScroll: true }); });
addEventListener('input', e => {
  const f = e.target.dataset.f, d = e.target.dataset.d, v = e.target.value;
  if (e.target.dataset.e === 'text') ui.eat.text = v;
  if (e.target.dataset.e === 'no') saveFood({ ...food, no: v });
  if (f) { ui.form[f] = v; if (f === 'h') $('#hv').textContent = v; }
  if (d && ui.sheet?.d) { const D = ui.sheet.d; if (/^r\d+$/.test(d)) D.rounds[+d.slice(1)].v = v; else if (/^l[nk]\d+$/.test(d)) { const k = +d.slice(2); D.lifts[k][d[1] === 'n' ? 'n' : 'kg'] = v; if (d[1] === 'n') $('#lh' + k).textContent = liftLast(v, e.target.dataset.date); } else D[d] = v; if ((d === 'dist' || d === 'min') && $('#tempo')) $('#tempo').textContent = tempoTxt(ui.sheet.kind === 'log' ? find()[1] : { sport: P.TYPES[D.type].s }, D); keep(); }
});
addEventListener('change', e => { if (e.target.dataset.f === 'rd' || e.target.dataset.e === 'no' || (e.target.dataset.d === 'type' && ['other', 'extra'].includes(ui.sheet?.kind))) render(); });
addEventListener('toggle', e => { const k = e.target.dataset?.det; if (k) ui.det = { ...ui.det, [k]: e.target.open }; }, true);
dlg.addEventListener('cancel', e => { e.preventDefault(); ui.sheet = null; render(); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (cfg && h !== ui.tab && TABS.some(t => t[0] === h)) { ui.tab = h; ui.form = null; render(); } });
// Neuer Tag, während die App offen ist
document.addEventListener('visibilitychange', () => { if (!document.hidden && shown !== today()) render(); });

// ---------- Start ----------
function boot(saved) {
  const h = location.hash.slice(1); if (TABS.some(t => t[0] === h)) ui.tab = h;
  if (saved?.ui) ui = saved.ui;
  window.claude?.hot?.snapshot?.(() => ({ ui }));
  const local = () => { try { const x = JSON.parse(localStorage.getItem(LS) || 'null'); if (x) { cfg = x.cfg; docs = x.docs || {}; food = { ...food, ...x.food }; xtra = okX(x.xtra); relearn(); } } catch { } if (window.claude) problem = 'Dein Konto ist gerade nicht verbunden. Einträge bleiben nur auf diesem Gerät.'; ready = true; render(); };
  if (!window.claude?.use) return local();
  const slow = setTimeout(() => { if (!ready) $('#load').textContent = 'Das Laden dauert länger als sonst. Prüfe deine Verbindung.'; }, 10000);
  Promise.all([claude.use('db'), claude.use('user')]).then(async ([d, u]) => {
    const id = d && u ? await u.id() : null; if (!id) { clearTimeout(slow); return local(); }
    base = 'data/users/' + id;
    const take = sn => {
      if (pend) { last = () => take(sn); return; } // eigene Änderungen erst fertig speichern
      last = null;
      if (!ready && sn.metadata?.fromCache && !sn.docs.length) return; // leerer Zwischenspeicher heißt nicht: nichts gespeichert
      clearTimeout(slow); db = d; const nd = {}; let c = null;
      sn.docs.forEach(x => { const v = clone(x.data()); if (x.id === 'cfg') c = v; else if (x.id.startsWith('w-')) nd[x.id.slice(2)] = v; });
      const same = ready && JSON.stringify([c, nd]) === JSON.stringify([cfg, docs]);
      cfg = c; docs = nd; memo = {}; relearn(); const was = ready; ready = true;
      const busy = document.activeElement?.matches('input,textarea,select'); // Eingaben nie überschreiben
      if (!was || (!same && !busy)) render();
    };
    d.collection(base).onSnapshot(take, () => { clearTimeout(slow); if (!ready) $('#load').textContent = 'Deine Daten konnten nicht geladen werden. Öffne die Seite bitte noch einmal.'; });
  }).catch(() => { clearTimeout(slow); if (!ready) $('#load').textContent = 'Deine Daten konnten nicht geladen werden. Öffne die Seite bitte noch einmal.'; });
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
