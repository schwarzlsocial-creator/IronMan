// Trainingslogik ohne Oberfläche: Einheiten, Blöcke, Wochenplanung, Umplanen.
const Plan = (() => {
  const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const LONGDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const SPORTS = { swim: 'Schwimmen', bike: 'Rad', run: 'Laufen', str: 'Kraft (Gym)', mob: 'Dehnen', core: 'Bauch und Core', oth: 'Andere', race: 'Wettkampf' };
  // load: l = leicht, m = mittel, h = hart
  const TYPES = {
    'run-long': { s: 'run', name: 'Long Run', load: 'h' },
    'run-int': { s: 'run', name: 'Lauf-Intervalle', load: 'h' },
    'run-tempo': { s: 'run', name: 'Tempolauf', load: 'h' },
    'run-easy': { s: 'run', name: 'Lockerer Lauf', load: 'l' },
    'run-test': { s: 'run', name: 'Lauf-Test', load: 'h', test: 1 },
    'bike-long': { s: 'bike', name: 'Long Ride', load: 'h' },
    'bike-brick': { s: 'bike', name: 'Koppeltraining Rad + Lauf', load: 'h' },
    'bike-base': { s: 'bike', name: 'Rad Grundlage', load: 'm' },
    'bike-ss': { s: 'bike', name: 'Sweet-Spot-Intervalle', load: 'h' },
    'bike-vo2': { s: 'bike', name: 'VO2max-Intervalle', load: 'h' },
    'bike-cad': { s: 'bike', name: 'Trittfrequenz', load: 'l' },
    'bike-test': { s: 'bike', name: 'Rad-Test', load: 'h', test: 1 },
    'swim-tech': { s: 'swim', name: 'Schwimmtechnik', load: 'l' },
    'swim-end': { s: 'swim', name: 'Schwimmen Ausdauer', load: 'm' },
    'swim-int': { s: 'swim', name: 'Schwimm-Intervalle', load: 'm' },
    'swim-test': { s: 'swim', name: 'Schwimm-Test', load: 'm', test: 1 },
    'swim-open': { s: 'swim', name: 'Freiwasser mit Neo', load: 'm' },
    'str-legs': { s: 'str', name: 'Kraft Beine', load: 'h' },
    'str-core': { s: 'str', name: 'Kraft Rumpf und Oberkörper', load: 'l' },
    'mob': { s: 'mob', name: 'Dehnen und Mobilität', load: 'l' },
    'core': { s: 'core', name: 'Bauch und Core', load: 'l' },
    'other': { s: 'oth', name: 'Andere Sportart', load: 'm' },
    'race': { s: 'race', name: 'Ironman', load: 'h' }
  };
  const VAL = { bike: 100, run: 95, swim: 85 };

  // ---------- Datum (immer lokal) ----------
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const add = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
  const diff = (a, b) => Math.round((date(b) - date(a)) / 864e5);
  const wd = s => (date(s).getDay() + 6) % 7;
  const monday = s => add(s, -wd(s));

  // ---------- Zielwerte ----------
  const RUN = { 1: [1.29, 1.4], 2: [1.14, 1.29], 3: [1.06, 1.13], 4: [.99, 1.05], 5: [.93, .98] };
  const SWIM = { 1: [12, 20], 2: [6, 12], 3: [3, 6], 4: [0, 3], 5: [-4, 0] };
  const HR = { run: { 1: [0, .84], 2: [.85, .89], 3: [.9, .94], 4: [.95, .99], 5: [1, 1.05] }, bike: { 1: [0, .8], 2: [.81, .89], 3: [.9, .93], 4: [.94, .99], 5: [1, 1.05] } };
  const KMH = { 1: 23, 2: 26, 3: 29, 4: 31, 5: 32 };
  const FEEL = { 1: 'sehr locker', 2: 'locker, du kannst reden', 3: 'zügig, kurze Sätze', 4: 'hart, nur einzelne Worte', 5: 'sehr hart' };
  const RPE = { 1: '2', 2: '3–4', 3: '5–6', 4: '7–8', 5: '9' };
  const mmss = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${p2(s % 60)}`; };
  // Sekunden pro Meter
  const spm = (sport, z, t) => {
    if (sport === 'swim') { const r = SWIM[z]; return ((t.swim?.css || 130) + (r[0] + r[1]) / 2) / 100; }
    if (sport === 'bike') return 3.6 / (KMH[z] * (t.bike?.kmh || 26) / 26);
    const r = RUN[z]; return (t.run?.pace || 330) * (r[0] + r[1]) / 2000;
  };
  function target(sport, z, t) {
    const out = [];
    if (!z) return out;
    if (sport === 'run' && t.run?.pace) out.push(`${mmss(t.run.pace * RUN[z][0])}–${mmss(t.run.pace * RUN[z][1])} /km`);
    if (sport === 'swim' && t.swim?.css) out.push(`${mmss(t.swim.css + SWIM[z][0])}–${mmss(t.swim.css + SWIM[z][1])} /100 m`);
    const hr = t[sport]?.hr;
    if (hr && HR[sport]) { const [a, b] = HR[sport][z]; out.push(a ? `Puls ${Math.round(hr * a)}–${Math.round(hr * b)}` : `Puls unter ${Math.round(hr * b)}`); }
    out.push(`Gefühl ${RPE[z]} von 10`);
    return out;
  }

  // ---------- Blöcke ----------
  // k: warm|int|main|cool, n Wiederholungen, m Meter oder s Sekunden, z Zone, rest Sekunden, rk Pausenart, sp abweichende Sportart
  const secOf = (b, sport, t) => b.n * (b.s || (b.m || 0) * spm(b.sp || sport, b.z || 2, t)) + Math.max(0, b.n - 1) * (b.rest || 0);
  const distOf = (b, sport, t) => ['str', 'mob', 'core'].includes(sport) ? 0 : b.n * (b.m || (b.s || 0) / spm(b.sp || sport, b.z || 2, t));
  const B = (k, o) => ({ k, n: 1, ...o });
  const r5 = x => Math.max(5, Math.round(x / 5) * 5);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function blocks(type, min, t, i, phase) {
    const M = 60;
    const runM = (mins, z) => Math.round(mins * M / spm('run', z, t) / 500) * 500;
    switch (type) {
      case 'run-long': {
        const tot = Math.max(6000, runM(min, 2));
        if (phase === 'Aufbau' || phase === 'Spitze') { const f = Math.round(tot * .25 / 500) * 500; return [B('main', { m: tot - f, z: 2, txt: 'Ruhig laufen' }), B('main', { m: f, z: 3, txt: 'Marathon-Tempo' })]; }
        return [B('main', { m: tot, z: 2, txt: 'Ruhig durchlaufen' })];
      }
      case 'run-int': {
        const m = [1000, 800, 1200][Math.floor(i / 4) % 3], one = m * spm('run', 4, t) + 120;
        return [B('warm', { s: 15 * M, z: 1 }), B('int', { n: clamp(Math.round((min - 25) * M / one), 3, 8), m, z: 4, rest: 120, rk: 'Gehpause' }), B('cool', { s: 10 * M, z: 1 })];
      }
      case 'run-tempo': return [B('warm', { s: 15 * M, z: 1 }), B('main', { m: Math.max(3000, runM(min - 25, 3)), z: 3, txt: 'Marathon-Tempo' }), B('cool', { s: 10 * M, z: 1 })];
      case 'run-easy': return [B('main', { m: Math.max(3000, runM(min, 1)), z: 1, txt: 'Locker laufen' })];
      case 'run-test': return [B('warm', { s: 15 * M, z: 1 }), B('main', { s: 30 * M, z: 4, txt: '30 min so schnell, wie du gleichmäßig durchhältst' }), B('cool', { s: 10 * M, z: 1 })];
      case 'bike-long': return [B('main', { s: min * M, z: 2, txt: 'Gleichmäßig fahren, Essen und Trinken üben' })];
      case 'bike-brick': { const run = min > 200 ? 30 : 20; return [B('main', { s: (min - run) * M, z: 2, txt: 'Rad gleichmäßig' }), B('main', { s: run * M, z: 2, sp: 'run', txt: 'Direkt danach laufen' })]; }
      case 'bike-base': return [B('main', { s: min * M, z: 2, txt: 'Gleichmäßig fahren' })];
      case 'bike-ss': return [B('warm', { s: 15 * M, z: 1 }), B('int', { n: clamp(Math.round((min - 25) / 16), 2, 5), s: 12 * M, z: 3, rest: 240, rk: 'locker rollen' }), B('cool', { s: 10 * M, z: 1 })];
      case 'bike-vo2': return [B('warm', { s: 15 * M, z: 1 }), B('int', { n: clamp(Math.round((min - 25) / 6), 4, 7), s: 180, z: 5, rest: 180, rk: 'locker rollen' }), B('cool', { s: 10 * M, z: 1 })];
      case 'bike-cad': return [B('warm', { s: 10 * M, z: 1 }), B('int', { n: clamp(Math.round((min - 20) / 5), 4, 10), s: 180, z: 2, rest: 120, rk: 'locker rollen', txt: '95–105 Umdrehungen pro Minute' }), B('cool', { s: 10 * M, z: 1 })];
      case 'bike-test': return [B('warm', { s: 20 * M, z: 1 }), B('main', { s: 30 * M, z: 4, txt: '30 min so hart, wie du gleichmäßig durchhältst' }), B('cool', { s: 10 * M, z: 1 })];
      case 'swim-tech': return [B('warm', { m: 200, z: 1 }), B('int', { n: 8, m: 50, z: 1, rest: 20, rk: 'Pause', txt: 'Technikübungen im Wechsel' }), B('int', { n: clamp(Math.round((min * M / spm('swim', 2, t) - 800) / 115), 3, 12), m: 100, z: 2, rest: 20, rk: 'Pause', txt: 'Sauber schwimmen' }), B('cool', { m: 100, z: 1 })];
      case 'swim-open': return swimBlocks(type, min);
      case 'swim-end': return [B('warm', { m: 200, z: 1 }), B('int', { n: clamp(Math.round((min * M / spm('swim', 2, t) - 300) / 430), 2, 9), m: 400, z: 2, rest: 30, rk: 'Pause' }), B('cool', { m: 100, z: 1 })];
      case 'swim-int': return [B('warm', { m: 300, z: 1 }), B('int', { n: clamp(Math.round((min * M / spm('swim', 2, t) - 500) / 115), 6, 20), m: 100, z: 4, rest: 20, rk: 'Pause' }), B('cool', { m: 200, z: 1 })];
      case 'swim-test': return [B('warm', { m: 300, z: 1 }), B('main', { m: 400, z: 5, txt: '400 m auf Zeit' }), B('main', { m: 200, z: 1, txt: 'Locker erholen' }), B('main', { m: 200, z: 5, txt: '200 m auf Zeit' }), B('cool', { m: 200, z: 1 })];
      case 'str-legs': return [B('warm', { s: 480, txt: 'Mobilisieren, leichte Sätze' }), ...[['Kniebeuge', 4, '6 Wdh.', 150], ['Rumänisches Kreuzheben', 3, '8 Wdh.', 120], ['Ausfallschritte', 3, '8 je Seite', 90], ['Wadenheben', 3, '12 Wdh.', 60]].map(([txt, n, each, rest]) => B('ex', { txt, n, each, rest, s: 40 }))];
      case 'str-core': return [B('warm', { s: 300, txt: 'Mobilisieren' }), ...[['Unterarmstütz', 3, '45 s', 45], ['Rudern', 3, '10 Wdh.', 75], ['Liegestütze', 3, '10 Wdh.', 75], ['Seitstütz', 3, '30 s je Seite', 45]].map(([txt, n, each, rest]) => B('ex', { txt, n, each, rest, s: 45 }))];
      case 'core': {
        const L = [['Unterarmstütz', 'Käfer (Dead Bug)', 'Seitstütz links', 'Seitstütz rechts', 'Schulterbrücke'], ['Crunches', 'Vierfüßler diagonal strecken', 'Bergsteiger langsam', 'Beinheben', 'Unterarmstütz'], ['Hohlhalte (Hollow Hold)', 'Seitstütz links', 'Seitstütz rechts', 'Russian Twist', 'Rückenstrecker am Boden']][i % 3];
        return L.map(txt => B('ex', { txt, n: Math.max(1, Math.round(min / 5)), each: '40 s', s: 40, rest: 20 }));
      }
      case 'mob': return ['Hüftbeuger', 'Oberschenkel vorn und hinten', 'Waden', 'Brust und Schultern', 'Brustwirbelsäule drehen'].map(txt => B('ex', { txt, n: 2, each: '60 s', s: Math.max(60, min * 6) }));
      default: return [];
    }
  }

  // Schwimmen ohne Streckenmessung: alles in Minuten und nach Gefühl
  const byTime = cfg => cfg.swimTime !== false;
  // Von Hand eingetragene Werte gehen vor, sonst zählt die Schätzung aus den Einträgen
  let est = {};
  const eff = cfg => { const t = cfg.tests || {}; return { run: { ...est.run, ...t.run }, bike: { ...est.bike, ...t.bike }, swim: byTime(cfg) ? undefined : t.swim }; };
  const med = a => { a = [...a].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  const zoneOf = rpe => Math.min(5, Math.ceil(rpe / 2));
  const HRMID = { 1: .8, 2: .87, 3: .92, 4: .97, 5: 1.02 };
  const even = s => !s.blocks.some(b => b.k === 'int' || b.sp);
  // Geschätztes Schwellentempo (s/km) aus einem Lauf
  function runT(s) {
    const g = s.log, z = g?.rpe ? zoneOf(g.rpe) : 0; if (s.sport !== 'run' || !z) return 0;
    // Intervalle: die Rundenzeiten sagen mehr als der Schnitt der ganzen Einheit
    const ts = (g.rounds || []).filter(x => x.ok && s.blocks[x.b]?.m).map(x => { const m = String(x.v).match(/^(\d+)[:.,](\d\d)$/); return m ? (+m[1] * 60 + +m[2]) / s.blocks[x.b].m * 1000 : 0; }).filter(Boolean);
    const pace = ts.length ? med(ts) : even(s) && g.rd && g.rm && g.dist ? g.min * 60 / (g.dist / 1000) : 0, T = pace / ((RUN[z][0] + RUN[z][1]) / 2);
    return T >= 150 && T <= 600 ? T : 0;
  }
  const bikeV = s => { const g = s.log, v = s.sport === 'bike' && even(s) && g?.rd && g.rm && g.dist ? g.dist / 1000 / (g.min / 60) : 0; return v > 8 && v < 50 ? v : 0; };
  // Lernt aus den letzten 6 brauchbaren Einträgen (ab 3). L: [{s, d}] in beliebiger Reihenfolge
  function learn(L) {
    const run = [], rhr = [], bhr = [], kmh = [], S = L.filter(x => x.s.log).sort((a, b) => a.d < b.d ? 1 : -1);
    for (const { s } of S) {
      const g = s.log, z = g.rpe ? zoneOf(g.rpe) : 0, T = runT(s);
      if (T) run.push(T);
      if (g.hr && z && even(s) && ['run', 'bike'].includes(s.sport)) { const h = g.hr / HRMID[z]; if (h >= 100 && h <= 215) (s.sport === 'run' ? rhr : bhr).push(h); }
      if (bikeV(s)) kmh.push(bikeV(s));
    }
    const v = a => a.length >= 3 ? Math.round(med(a.slice(0, 6)) * 10) / 10 : 0, o = { run: {}, bike: {} };
    if (v(run)) o.run.pace = Math.round(v(run)); if (v(rhr)) o.run.hr = Math.round(v(rhr)); if (v(bhr)) o.bike.hr = Math.round(v(bhr)); if (v(kmh)) o.bike.kmh = v(kmh);
    est = o; return { ...o, n: { pace: run.length, rhr: rhr.length, bhr: bhr.length } };
  }
  function swimBlocks(type, min) {
    const M = 60, w = k => B(k, { s: 5 * M, z: 1 });
    if (type === 'swim-open') return [B('warm', { s: 5 * M, z: 1, txt: 'Am Ufer entlang einschwimmen, an Neo und Kälte gewöhnen' }), B('int', { n: clamp(Math.round((min - 12) / 6), 3, 10), s: 5 * M, z: 2, rest: 60, rk: 'Pause', txt: 'Alle 6 bis 8 Züge kurz nach vorn schauen und die Richtung prüfen' }), B('cool', { s: 5 * M, z: 1, txt: 'Danach das schnelle Ausziehen vom Neo üben' })];
    if (type === 'swim-int') return [w('warm'), B('int', { n: clamp(Math.round((min - 10) / 2.6), 6, 20), s: 2 * M, z: 4, rest: 40, rk: 'Pause' }), w('cool')];
    if (type === 'swim-end') return [w('warm'), B('int', { n: clamp(Math.round((min - 10) / 9), 2, 8), s: 8 * M, z: 2, rest: 60, rk: 'Pause' }), w('cool')];
    return [w('warm'), B('int', { n: 6, s: 90, z: 1, rest: 30, rk: 'Pause', txt: 'Technikübungen im Wechsel' }), B('int', { n: clamp(Math.round((min - 22) / 3.5), 3, 14), s: 3 * M, z: 2, rest: 30, rk: 'Pause', txt: 'Sauber schwimmen' }), w('cool')];
  }
  function make(id, type, min, val, cfg, i, phase) {
    const swT = byTime(cfg) && TYPES[type].s === 'swim', t = eff(cfg), T = TYPES[type], bl = swT ? swimBlocks(type, min) : blocks(type, min, t, i, phase);
    const s = { id, type, sport: T.s, title: T.name, load: T.load, val, blocks: bl, day: 0, status: 'open' };
    s.min = bl.length ? Math.round(bl.reduce((a, b) => a + secOf(b, T.s, t), 0) / 60) : min;
    if (['str', 'core'].includes(T.s)) s.min = min; // mit Umbauen und Wegen im Gym
    s.dist = swT ? 0 : Math.round(bl.reduce((a, b) => a + distOf(b, T.s, t), 0));
    if (type === 'bike-long' && s.min < 150) s.load = 'm';
    return s;
  }

  // ---------- Fokus je Monat ----------
  // goals: {'2027-01': {swim, bike, run, str, mob, focus}}. Ein Monat ohne Eintrag übernimmt den letzten davor.
  const GOALS = { swim: 2, bike: 2, run: 3, str: 2, mob: 2, core: 3, focus: '' };
  const month = d => d.slice(0, 7);
  const goalsFor = (G, key) => {
    const k = Object.keys(G || {}).filter(x => /^\d{4}-\d{2}$/.test(x) && x <= key).sort().pop();
    const old = G?.[+key.slice(5) >= 10 || +key.slice(5) <= 3 ? 'w' : 's']; // frühere Winter-/Sommer-Einstellung
    return { ...GOALS, ...(k ? G[k] : old) };
  };
  const goals = (cfg, mon) => goalsFor(cfg.goals, month(add(mon, 3)));
  const FILL = { swim: ['swim-tech', 45], bike: ['bike-base', 60], run: ['run-easy', 35], str: ['str-core', 40], mob: ['mob', 20] };

  // ---------- Pausen: {from, to, kind: krank | urlaub | locker} ----------
  const pause = (cfg, d) => (cfg.breaks || []).find(b => d >= b.from && d <= b.to) || null;
  const idle = (cfg, d) => { const b = pause(cfg, d); return !!b && b.kind !== 'locker'; };
  const offDays = (cfg, mon) => [0, 1, 2, 3, 4, 5, 6].filter(k => idle(cfg, add(mon, k))).length;
  // Nur Lockeres: im aktiven Urlaub und zwei Tage nach einer Krankheit
  const softDay = (cfg, d) => pause(cfg, d)?.kind === 'locker' || (cfg.breaks || []).some(b => b.kind === 'krank' && diff(b.to, d) >= 1 && diff(b.to, d) <= 2);

  // ---------- Wochenvorlage ----------
  function info(cfg, mon) {
    const i = diff(cfg.start, mon) / 7, to = cfg.race?.date ? diff(mon, monday(cfg.race.date)) / 7 : null;
    let phase = 'Grundlage', f = Math.min(1, .7 + .05 * (i - Math.floor(i / 4) - 1));
    const rest = i % 4 === 0;
    if (rest) f *= i ? .7 : 1;
    if (to !== null) {
      if (to < 0 && to > -4) { phase = 'Erholung'; f = .35; }
      else if (to === 0) { phase = 'Rennwoche'; f = .3; }
      else if (to > 0 && to <= 2) { phase = 'Tapering'; f *= to === 2 ? .7 : .5; }
      else if (to > 2 && to <= 6) phase = 'Spitze';
      else if (to > 6 && to <= 14) phase = 'Aufbau';
    }
    const test = false;
    if (!i && phase !== 'Rennwoche' && phase !== 'Tapering' && phase !== 'Erholung') f = .65;
    // Nach einer Pause langsam wieder einsteigen
    const d0 = offDays(cfg, mon), d1 = offDays(cfg, add(mon, -7)), d2 = offDays(cfg, add(mon, -14)), back = phase !== 'Rennwoche' && (d1 >= 4 || d0 >= 4);
    if (back) f *= d0 + d1 + d2 >= 10 ? .55 : .7; else if (d2 >= 4) f *= .85;
    if (d0) f *= 1 - d0 / 14;
    if (back) return { i, to, phase, f, test, pause: d0, back, easy: true, label: d0 >= 4 ? 'Pause' : 'Wiedereinstieg' };
    return { i, to, phase, f, test, pause: d0, back, easy: rest && !test, label: !i && !['Tapering', 'Rennwoche', 'Erholung'].includes(phase) ? 'Startwoche' : rest && phase !== 'Tapering' && phase !== 'Rennwoche' && phase !== 'Erholung' ? 'Entlastung' : phase };
  }

  function template(cfg, mon) {
    const w = info(cfg, mon), H = (cfg.hours || 11) * 60 * w.f, { i, phase } = w;
    let L;
    if (phase === 'Rennwoche') L = [['swimA', 'swim-tech', 35, 80], ['second', 'bike-cad', 45, 70], ['easy', 'run-easy', 25, 60], ['mobA', 'mob', 20, 10]];
    else if (phase === 'Erholung') L = [['swimA', 'swim-tech', 40, 80], ['second', 'bike-base', 60, 70], ['easy', 'run-easy', 30, 60], ['mobA', 'mob', 20, 30], ['mobB', 'mob', 20, 10]];
    else {
      const big = phase === 'Aufbau' || phase === 'Spitze' ? 1 : 0, c = i % 4;
      // Die harte Schlüsseleinheit wechselt wöchentlich: Lauf-Intervalle, Rad-Intervalle, Tempolauf
      const key = w.easy || phase === 'Tapering' ? null : c === 1 ? 'run-int' : c === 2 ? (big ? 'bike-vo2' : 'bike-ss') : 'run-tempo';
      const kb = key?.startsWith('bike');
      L = [
        ['longRide', big && phase !== 'Tapering' ? 'bike-brick' : 'bike-long', Math.min(330, H * (big ? .36 : .29)), 100],
        ['longRun', 'run-long', Math.min(165, H * .15), 95],
        ['swimA', 'swim-end', clamp(H * .1, 40, 90), 85],
        key ? ['key', key, clamp(H * .11, 60, 85), 90] : ['key', 'run-easy', H * .08, 60],
        ['str', w.easy || phase === 'Tapering' || phase === 'Spitze' ? 'str-core' : 'str-legs', 45, 50],
        ['swimB', c === 2 || big ? 'swim-int' : 'swim-tech', clamp(H * .09, 35, 75), 60],
        kb ? ['second', 'run-easy', H * .08, 48] : ['second', c === 3 ? 'bike-base' : 'bike-cad', clamp(H * .1, 45, 100), 48],
        ['easy', kb ? 'bike-cad' : 'run-easy', clamp(H * .065, 30, 60), 42],
        ['mobA', 'mob', 20, 12], ['mobB', 'mob', 20, 10]];
    }
    if (w.pause === 7) L = [];
    // Freiwasser: von Mai bis September eine Schwimmeinheit draußen
    const mo = +month(add(mon, 3)).slice(5);
    if (cfg.open !== false && mo >= 5 && mo <= 9 && !['Rennwoche', 'Erholung'].includes(phase) && !w.back) L = L.map(x => x[0] === 'swimB' ? ['swimB', 'swim-open', Math.max(40, x[2]), x[3]] : x);
    // Häufigkeit und Fokus aus den Einstellungen
    const g = goals(cfg, mon), light = w.easy || w.pause > 0 || w.test || ['Tapering', 'Rennwoche', 'Erholung'].includes(phase);
    for (const sp of Object.keys(FILL)) {
      const mine = L.filter(x => TYPES[x[1]].s === sp).sort((a, b) => b[3] - a[3]);
      L = L.filter(x => !mine.slice(g[sp]).includes(x));
      if (!light) for (let k = mine.length; k < g[sp]; k++) {
        const ty = sp === 'swim' && k === 2 ? 'swim-int' : sp === 'bike' && k % 2 ? 'bike-cad' : FILL[sp][0];
        L.push([`${sp}X${k}`, ty, FILL[sp][1] * Math.max(.75, w.f), 46 - k * 2]);
      }
    }
    if (g.focus) L = L.map(([id, ty, m, v]) => TYPES[ty].s === g.focus ? [id, ty, light || ty === 'run-long' ? m : m * 1.15, v + 16] : [id, ty, m, v]);
    const S = L.map(([id, ty, m, v]) => make(id, ty, r5(m), v, cfg, i, phase));
    // Feste Termine übernehmen einen passenden Platz im Plan
    for (const f of cfg.fixed || []) {
      if (f.sport) { // Safe-Tag jede Woche für eine Sportart: die App wählt die passende Einheit
        const near = [0, 4, 5, 6].includes(f.day);
        const rank = s => s.val - (/^(run|bike)-(long|brick)$/.test(s.type) && f.day < 5 ? 200 : 0) - (legs(s) && near ? 200 : 0) - (s.type === 'swim-open' ? 100 : 0);
        let hit = S.filter(s => !s.fixed && s.sport === f.sport).sort((a, b) => rank(b) - rank(a))[0];
        if (!hit) { hit = make('f-' + f.id, ...FILL[f.sport], 45, cfg, i, phase); S.push(hit); }
        else if (legs(hit) && near) Object.assign(hit, make(hit.id, 'str-core', 40, hit.val, cfg, i, phase));
        Object.assign(hit, { fixed: true, day: f.day, time: f.time || '', note: f.note || '', fx: f.id });
        continue;
      }
      const T = TYPES[f.type], open = S.filter(s => !s.fixed && s.sport === T.s);
      const hit = open.find(s => s.type === f.type) || open.filter(s => s.load !== 'h' || T.load === 'h').sort((a, b) => a.val - b.val)[0];
      const n = make('f-' + f.id, f.type, f.min, hit ? hit.val : 45, cfg, i, phase);
      Object.assign(n, { fixed: true, day: f.day, time: f.time || '', note: f.note || '', fx: f.id });
      if (f.own) Object.assign(n, { blocks: [], min: f.min, dist: 0, own: true });
      if (hit) S.splice(S.indexOf(hit), 1);
      S.push(n);
    }
    if (w.to === 0) { const d = wd(cfg.race.date); S.push({ ...make('race', 'race', 720, 999, cfg, i, phase), title: cfg.race.name || 'Ironman', fixed: true, day: d, own: true }); }
    return { w, S };
  }

  // Andere Sportarten: Belastung aus Gefühl und Dauer. body: b = Beine, o = Oberkörper
  const othLoad = (min, rpe) => rpe >= 7 || (min >= 180 && (!rpe || rpe >= 4)) ? 'h' : rpe >= 4 || min >= 90 || !rpe ? 'm' : 'l';
  const uses = (s, k) => (s.body || []).includes(k);

  // Kleine Zusätze zählen nicht als eigene Einheit
  const small = s => ['mob', 'core'].includes(s.sport);

  // ---------- Regeln ----------
  const hardEnd = s => s.load === 'h' && !['str', 'oth'].includes(s.sport);
  const legs = s => s.type === 'str-legs';
  function conflict(a, b, d) {
    d = Math.abs(d);
    if (a.sport === 'race' || b.sport === 'race') return d < 3 && (a.load === 'h' && b.load === 'h') ? 'zu nah am Wettkampf' : null;
    if (a.sport === 'oth' || b.sport === 'oth') {
      const [o, x] = a.sport === 'oth' ? [a, b] : [b, a];
      if (x.sport === 'oth') return null;
      if (o.load === 'h' && x.load === 'h' && (d === 0 || (d < 2 && uses(o, 'b')))) return `zu nah an ${o === a ? x.title : o.title}`;
      if (d === 0 && o.load === 'm' && uses(o, 'b') && legs(x)) return `am selben Tag wie ${o === a ? x.title : o.title}`;
      if (d < 2 && o.load !== 'l' && uses(o, 'o') && x.type === 'str-core') return `zu nah an ${o === a ? x.title : o.title}`;
      return null;
    }
    if ((legs(a) && hardEnd(b)) || (legs(b) && hardEnd(a))) return d < 2 ? `zu nah an ${legs(a) ? b.title : a.title}` : null;
    if (legs(a) && legs(b)) return d < 2 ? 'zu nah am anderen Beintraining' : null;
    if (hardEnd(a) && hardEnd(b)) {
      if (d === 0) return `am selben Tag wie ${b.title}`;
      if (a.sport === b.sport && d < 2) return `zu nah an ${b.title}`;
    }
    return null;
  }
  const CAP = d => d > 4 ? 330 : 150;
  // Passt s auf den Tag? null = ja, sonst Grund
  function why(s, day, placed) {
    for (const o of placed) { if (o.id === s.id && o.day > -7 && !o.ext) continue; const c = conflict(s, o, day - o.day); if (c) return c; }
    const race = placed.find(o => o.sport === 'race' && !o.ext); if (race && day >= race.day) return 'Wettkampf';
    if (small(s)) return placed.some(o => o.day === day && o.sport === s.sport && o.id !== s.id && !o.ext) ? `schon ${SPORTS[s.sport]} geplant` : null;
    const on = placed.filter(o => o.day === day && !small(o) && o.id !== s.id && !o.ext);
    if (on.length >= 2) return 'schon zwei Einheiten';
    if (on.length && on.reduce((a, o) => a + o.min, 0) + s.min > CAP(day)) return 'Tag ist schon voll';
    return null;
  }
  const PREF = { longRide: 5, longRun: 6, key: 1, str: 3, swimA: 0, swimB: 2, second: 2, easy: 4, mobA: 4, mobB: 1 };
  function cost(s, day, placed, testweek) {
    const p = testweek && s.id === 'longRun' ? 1 : PREF[s.id] ?? day;
    let c = Math.abs(p - day) * .5;
    if ((s.min > 150 || s.id === 'longRide') && day < 5) c += 6;
    for (const o of placed) {
      const d = Math.abs(o.day - day);
      if (s.load === 'h' && o.load === 'h' && d === 1) c += 1.5;
      if (d < 2 && ((legs(s) && o.id === 'longRide') || (legs(o) && s.id === 'longRide'))) c += 3;
      if (o.sport === s.sport && d === 0) c += 6;
      if (o.sport === s.sport && d === 1) c += .7;
      if (d === 0 && !small(s)) c += small(o) ? .2 : 1.5 + (o.min + s.min) / 100;
    }
    return c;
  }

  function place(pool, locked, days, ext, testweek, soft = []) {
    const out = [], notes = [], ctx = [...locked, ...ext.map(o => ({ ...o, ext: 1 }))];
    let H = pool.filter(s => s.load === 'h').sort((a, b) => b.val - a.val);
    const L = pool.filter(s => s.load !== 'h').sort((a, b) => b.val - a.val);
    for (;;) {
      let best = null, bc = 1e9;
      const go = (k, acc, c) => {
        if (c >= bc) return;
        if (k === H.length) { best = acc; bc = c; return; }
        for (const d of days) { if (soft.includes(d)) continue; const pl = [...ctx, ...acc]; if (!why(H[k], d, pl)) go(k + 1, [...acc, { ...H[k], day: d }], c + cost(H[k], d, pl, testweek)); }
      };
      go(0, [], 0);
      if (best) { ctx.push(...best); out.push(...best); break; }
      // Es geht nicht auf: zuerst Beintraining entschärfen, sonst die unwichtigste harte Einheit weglassen
      const x = H.find(legs) || H[H.length - 1];
      H = H.filter(s => s !== x);
      if (legs(x)) L.push({ ...x, swap: true });
      else { out.push({ ...x, off: true }); notes.push(`${x.title} fällt weg, weil sonst der Abstand zu anderen harten Einheiten fehlt.`); }
    }
    for (const s of L) {
      let q = s;
      if (s.swap) { const b = blocks('str-core', 40, {}, 0, ''); q = { ...s, type: 'str-core', title: TYPES['str-core'].name, load: 'l', blocks: b, min: 40 }; delete q.swap; }
      const o = days.filter(d => !(soft.includes(d) && (q.load !== 'l' || q.min > 60)) && !why(q, d, ctx)).map(d => [cost(q, d, ctx, testweek), d]).sort((a, b) => a[0] - b[0])[0];
      if (o) { const n = { ...q, day: o[1] }; ctx.push(n); out.push(n); if (s.swap) notes.push('Statt schwerem Beintraining steht Rumpf und Oberkörper im Plan, damit die Beine Pause haben.'); }
      else { out.push({ ...q, off: true }); if (q.sport !== 'mob') notes.push(`${q.title} hat in dieser Woche keinen Platz mehr.`); }
    }
    return { out, notes };
  }

  // Wählt die n sinnvollsten Einheiten. Feste Termine zuerst, dann Vielfalt der Sportarten.
  function choose(pool, n, had, boost) {
    const cnt = {}; had.forEach(s => cnt[s.sport] = (cnt[s.sport] || 0) + 1);
    const pick = []; pool = [...pool];
    while (pick.length < n && pool.length) {
      const v = s => (s.fixed ? 1000 : 0) + (s.val + (boost.includes(s.sport) && !cnt[s.sport] ? 16 : 0)) * Math.pow(.6, cnt[s.sport] || 0);
      pool.sort((a, b) => v(b) - v(a));
      const s = pool.shift(); cnt[s.sport] = (cnt[s.sport] || 0) + 1; pick.push(s);
    }
    return pick;
  }

  const logged = s => ['done', 'part', 'skip'].includes(s.status);
  const trained = s => s.status === 'done' || s.status === 'part';
  const shift = (W, by, today) => (W?.sessions || []).filter(s => !s.off && s.status !== 'skip' && (!today || trained(s) || add(W.start, s.day) >= today)).map(s => ({ ...s, day: s.day + by }));

  // Safe-Tage nur für diese Woche: {Einheit: {day, time}} oder null = gelöst
  const applySafes = (L, safes) => L.map(s => !safes || !(s.id in safes) || s.type === 'race' ? s : safes[s.id] ? { ...s, fixed: true, day: safes[s.id].day, time: safes[s.id].time || '' } : { ...s, fixed: false, time: '' });

  // Baut eine Woche. o: {prev, next, cur, n, days, safes, today}
  function build(cfg, mon, o = {}) {
    const { w, S } = template(cfg, mon), cur = o.cur?.sessions || [];
    const from = o.today && o.today > mon ? diff(mon, o.today) : 0;
    const keep = cur.filter(logged), ids = new Set(keep.map(s => s.id));
    const all = o.days?.length ? o.days : (cfg.days || [0, 1, 2, 3, 4, 5, 6]), days = all.filter(d => d >= from && !idle(cfg, add(mon, d))), soft = [0, 1, 2, 3, 4, 5, 6].filter(d => softDay(cfg, add(mon, d)) || (o.soft || []).includes(d));
    // Alles Offene bleibt auf der Liste. Ein verpasster Safe-Termin wird wieder frei eingeplant.
    let pool = applySafes([...S, ...cur.filter(s => s.extra && !logged(s)).map(s => ({ ...s, off: false }))].filter(s => !ids.has(s.id)), o.safes)
      .map(s => s.fixed && s.type !== 'race' && (s.day < from || idle(cfg, add(mon, s.day)) || (o.days?.length && !o.days.includes(s.day))) ? { ...s, fixed: false, late: true } : s);
    const nx = add(mon, 7), ext = [...shift(o.prev, -7, o.today), ...applySafes(template(cfg, nx).S, o.next?.safes).filter(s => s.fixed).map(s => ({ ...s, day: s.day + 7 }))], notes = [];
    // Andere Sportarten zählen mit: ab 45 min ersetzen sie eine lockere Einheit, ab 3 h zwei
    const swapped = [];
    if (!o.n) for (const x of [...keep.filter(trained), ...pool].filter(x => x.sport === 'oth' && x.min >= 45)) for (let k = 0; k < (x.min >= 180 ? 2 : 1); k++) {
      const want = uses(x, 'o') && !uses(x, 'b') ? ['str', 'swim'] : ['run', 'bike'];
      const y = pool.filter(s => want.includes(s.sport) && s.load === 'l' && !s.fixed && !s.extra).sort((a, b) => a.val - b.val)[0];
      if (y) { pool = pool.filter(s => s !== y); swapped.push({ ...y, off: true }); notes.push(`${y.title} entfällt, weil ${x.title} dafür zählt.`); }
    }
    const had = keep.filter(s => trained(s) && !small(s));
    const boost = o.prev && o.today && o.prev.sessions.some(trained) ? ['swim', 'bike', 'run'].filter(sp => !o.prev.sessions.some(s => s.sport === sp && trained(s))) : [];
    const run = P => { const lock = [...keep.filter(s => s.status !== 'skip'), ...P.filter(s => s.fixed)]; const r = place(P.filter(s => !s.fixed), lock, days, ext, w.test, soft); return { ...r, out: [...P.filter(s => s.fixed), ...r.out] }; };
    let res;
    if (o.n) {
      const need = Math.max(0, o.n - had.length); let ban = [];
      const cand = pool.filter(s => s.sport !== 'mob');
      for (let k = 0; k < 8; k++) {
        const P = choose(cand.filter(s => !ban.includes(s.id)), need, had, boost); res = run(P);
        const bad = res.out.filter(s => s.off).map(s => s.id); if (!bad.length) break; ban.push(...bad);
      }
      const on = new Set(res.out.filter(s => !s.off).map(s => s.id));
      res.out = [...res.out.filter(s => !s.off), ...pool.filter(s => !on.has(s.id)).map(s => ({ ...s, off: true }))];
      res.notes = res.notes.filter(x => !/fällt weg|keinen Platz/.test(x));
      const bs = boost.filter(b => res.out.some(s => !s.off && s.sport === b));
      if (bs.length) notes.push(`${bs.map(b => SPORTS[b]).join(' und ')} ${bs.length > 1 ? 'kamen' : 'kam'} letzte Woche zu kurz und ${bs.length > 1 ? 'haben' : 'hat'} deshalb Vorrang.`);
    } else res = run(pool);
    const sessions = [...keep, ...res.out, ...swapped].sort((a, b) => a.day - b.day || (a.time || '~').localeCompare(b.time || '~') || b.val - a.val);
    const fx = sessions.filter(s => s.fixed && !s.off && s.load === 'h');
    fx.forEach((a, x) => fx.slice(x + 1).forEach(b => { if (conflict(a, b, a.day - b.day)) notes.push(`Deine Safe-Tage ${a.title} (${DAYS[a.day]}) und ${b.title} (${DAYS[b.day]}) liegen sehr eng beieinander.`); }));
    if (w.pause) { res.notes = ['Wegen deiner Pause fallen Einheiten weg. Du musst nichts nachholen.']; notes.length = 0; }
    else if (soft.some(d => pause(cfg, add(mon, d))?.kind === 'locker')) res.notes = ['Lockerer Urlaub: nur kurze, leichte Einheiten. Du musst nichts nachholen.'];
    else if (w.back) notes.push('Langsamer Wiedereinstieg nach der Pause: kürzer und ohne Intervalle.');
    // Bauch und Core hat keinen festen Tag, nur eine Anzahl pro Woche
    const core = { want: w.phase === 'Rennwoche' || w.pause === 7 ? 0 : goals(cfg, mon).core, min: cfg.core?.min || 10 };
    return { start: mon, label: w.label, core, n: o.n || 0, days: o.days || [], safes: o.safes || {}, soft: o.soft || [], softDays: soft, notes: [...new Set([...notes, ...res.notes])], sessions };
  }

  // Nur was feststeht oder erledigt ist, zählt. Vorschläge weichen aus.
  const solid = (W, s, o) => [...W.sessions.filter(x => !x.off && x.id !== s.id && (trained(x) || (x.fixed && x.status === 'open'))), ...shift(o.prev, -7, o.today).filter(x => trained(x) || x.fixed).map(x => ({ ...x, ext: 1 }))];
  const moves = (W, s, o) => DAYS.map((_, d) => add(W.start, d) < o.today ? 'vorbei' : why(s, d, solid(W, s, o)));
  // Was heute sonst noch sinnvoll wäre, das Wichtigste zuerst
  const options = (W, d, o) => W.sessions.filter(s => !(W.softDays?.includes(d) && s.load !== 'l') && s.status === 'open' && !s.fixed && (s.off || s.day !== d) && !why(s, d, solid(W, s, o))).sort((a, b) => b.val - a.val).slice(0, 3);
  function reason(W, s, o) {
    if (s.type === 'race') return 'Heute zählt es.';
    if (s.fixed) return W.softDays?.includes(s.day) && s.load !== 'l' ? 'Dein Safe-Termin. Mach ihn heute locker und kürzer.' : 'Das ist dein Safe-Termin.';
    if (W.softDays?.includes(s.day)) return 'Heute bewusst locker, damit du dich erholst.';
    const L = [...W.sessions, ...(o.prev?.sessions || []).map(x => ({ ...x, day: x.day - 7 }))].filter(x => !x.off && x.id !== s.id && x.load === 'h' && (trained(x) || (x.status === 'open' && x.day >= s.day)));
    const y = L.find(x => x.day === s.day - 1 && trained(x)), m = L.find(x => x.day === s.day + 1);
    const done = W.sessions.filter(x => trained(x) && x.sport === s.sport).length;
    if (s.load !== 'h' && y) return `Gestern war ${y.title} hart, deshalb passt heute etwas Leichteres.`;
    if (s.load !== 'h' && m) return `Morgen steht ${m.title} an, deshalb heute nichts Hartes.`;
    if (s.load === 'h') return 'Eine der wichtigsten Einheiten der Woche, und der Abstand zu den anderen harten Einheiten passt.';
    return done ? 'Passt am besten zu dem, was diese Woche noch offen ist.' : `${SPORTS[s.sport]} war diese Woche noch nicht dran.`;
  }

  // ---------- Essen und Trinken ----------
  // DGE 2019: ab 1,5 h Getränk mit 4–8 % Kohlenhydraten und 400–1100 mg Natrium je Liter, sonst nach Durst.
  // Kohlenhydrate: 30–60 g/h bei längeren Einheiten, bis 90 g/h ab etwa 2,5 h.
  function fuel(s) {
    const h = s.min / 60, gym = ['str', 'mob', 'core'].includes(s.sport), long = !gym && s.min >= 90, very = !gym && s.min > 150;
    const r = (x, k) => Math.round(x / k) * k, rate = very ? [60, 90] : long ? [30, 60] : null;
    const f = { rate, carbs: rate && rate.map(x => r(x * h, 5)), ml: long ? [r(400 * h, 50), r(800 * h, 50)] : null };
    f.before = small(s) ? 'Nichts Besonderes nötig.' : long ? '2 bis 3 Stunden vorher eine Mahlzeit mit vielen Kohlenhydraten und wenig Fett, z. B. Haferflocken mit Banane oder Brot mit Honig.' : s.load === 'h' ? '1 bis 2 Stunden vorher ein kleiner Snack mit Kohlenhydraten, z. B. Banane oder Brot mit Marmelade.' : 'Normal essen reicht. Bei Hunger ein kleiner Snack, z. B. eine Banane.';
    f.during = long ? '' : small(s) ? 'Wasser nach Durst.' : s.min < 40 ? 'Nichts nötig, Wasser nach Durst.' : 'Wasser nach Durst reicht. Elektrolyte brauchst du nur, wenn es heiß ist oder du stark schwitzt.';
    f.after = small(s) ? 'Nichts Besonderes nötig.' : gym ? 'In den nächsten 2 Stunden 20 bis 40 g Eiweiß, z. B. 250 g Magerquark.' : long || s.load === 'h' ? 'In den nächsten 2 Stunden 20 bis 40 g Eiweiß und reichlich Kohlenhydrate, z. B. Reis mit Hähnchen oder Quark mit Haferflocken und Obst. Dazu trinken und etwas Salziges.' : 'Die nächste normale Mahlzeit mit Eiweiß genügt.';
    return f;
  }
  const dayKind = L => { const x = L.filter(s => !small(s)), m = x.reduce((a, s) => a + s.min, 0); return !x.length ? 'ruhe' : m >= 90 || x.some(s => s.load === 'h') ? 'hart' : 'normal'; };

  return { pause, idle, offDays, othLoad, learn, eff, byTime, GOALS, month, goalsFor, goals, med, runT, bikeV, zoneOf, KMH, options, reason, fuel, dayKind, DAYS, LONGDAYS, SPORTS, TYPES, FEEL, RPE, RUN, SWIM, HR, iso, date, add, diff, wd, monday, mmss, target, secOf, distOf, spm, make, info, template, conflict, build, moves, logged, trained, hardEnd, legs };
})();
if (typeof module !== 'undefined') module.exports = Plan;
