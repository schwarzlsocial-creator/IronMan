// Empfehlungen für den Monatsfokus aus dem tatsächlichen Training der letzten Wochen
const Coach = (() => {
  const P = Plan, NAME = { swim: 'schwimmen', bike: 'Rad fahren', run: 'laufen', str: 'ins Gym gehen' }, SP = ['swim', 'bike', 'run', 'str'];
  const pc = x => Math.round(x * 100);
  const times = n => n === 1 ? '1 Mal' : `${n} Mal`;

  // L: [{s, d}] alle erledigten Einheiten. Ergebnis: wichtigste Empfehlung zuerst, set = Vorschlag zum Übernehmen
  function advise(cfg, L, today, g, checks = {}, tiredFn = () => false) {
    const now = P.monday(today), out = [], ago = n => P.add(today, -n);
    const add = (id, title, text, set) => { const have = !!set && Object.keys(set).every(k => set[k] === g[k]); out.push({ id, title, text, set: have ? undefined : set, have }); };
    // Volle Wochen seit dem Start, höchstens vier
    const W = []; for (let k = 1; k <= 4; k++) { const m = P.add(now, -7 * k); if (m >= cfg.start && P.offDays(cfg, m) < 3) W.push(m); }
    const R = W.length ? L.filter(x => W.includes(P.monday(x.d)) && !['mob', 'core'].includes(x.s.sport)) : [];

    const hurt = L.filter(x => x.s.log.pain === 'deutlich' && x.d >= ago(10)).sort((a, b) => a.d < b.d ? 1 : -1)[0];
    if (hurt) { const sp = hurt.s.sport; add('pain', 'Mach gerade etwas ruhiger', `Du hattest zuletzt deutliche Beschwerden (${hurt.s.title}). Erst wenn das weg ist, lohnt es sich, wieder mehr zu machen. Bleibt es, geh zum Arzt.`, ['run', 'bike', 'swim', 'str'].includes(sp) ? { [sp]: Math.max(1, g[sp] - 1), focus: '' } : { focus: '' }); }
    const C = Object.entries(checks).filter(([d]) => d >= ago(7) && d <= today), low7 = C.filter(([, c]) => tiredFn(c)).length;
    if (C.length >= 4 && low7 / C.length >= .5) add('tired', 'Du bist gerade oft müde', `An ${low7} von ${C.length} Tagen warst du morgens platt. Gönn dir ein paar lockere Tage und geh früher ins Bett. Hält es über Wochen an, lass es ärztlich abklären.`);
    if (W.length < 2 || R.length < 6) { return { list: out, need: true }; }

    const n = W.length, cnt = {}, want = {}, min = {};
    for (const sp of SP) { cnt[sp] = R.filter(x => x.s.sport === sp).length; want[sp] = W.reduce((a, m) => a + P.goals(cfg, m)[sp], 0); min[sp] = R.filter(x => x.s.sport === sp).reduce((a, x) => a + x.s.log.min, 0); }

    // Belastung
    const wk = m => L.filter(x => x.d >= m && x.d < P.add(m, 7)).reduce((a, x) => a + x.s.log.min, 0), last = wk(W[0]), before = W.slice(1).map(wk), avg = before.reduce((a, b) => a + b, 0) / before.length;
    const feel = L.filter(x => x.d >= ago(14) && x.s.log.rpe && !['mob', 'core'].includes(x.s.sport)).map(x => x.s.log.rpe), hard = feel.filter(x => x >= 7).length;
    if (before.length >= 2 && last > 240 && last > avg * 1.4) add('jump', 'Nicht zu schnell steigern', `Letzte Woche waren es ${(last / 60).toFixed(1).replace('.', ',')} Stunden, davor im Schnitt ${(avg / 60).toFixed(1).replace('.', ',')}. Bleib jetzt erst einmal auf diesem Stand.`);
    if (feel.length >= 5 && hard / feel.length > .5) add('hard', 'Du solltest mal mehr locker trainieren', `${hard} deiner letzten ${feel.length} Einheiten waren hart (Gefühl 7 oder mehr). Für Ausdauer sollten die meisten locker sein.`);

    // Entwicklung: letzte 4 Wochen gegen die 4 davor
    const trend = (f, a, b) => { const v = L.filter(x => x.d >= ago(a) && x.d < ago(b)).map(f).filter(Boolean); return v.length >= 3 ? { m: P.med(v), n: v.length } : null; };
    const r1 = trend(x => P.runT(x.s), 28, -1), r0 = trend(x => P.runT(x.s), 56, 28), bv = x => { const v = P.bikeV(x.s), z = x.s.log.rpe; return v && z ? v * 26 / P.KMH[P.zoneOf(z)] : 0; }, b1 = trend(bv, 28, -1), b0 = trend(bv, 56, 28);
    const dr = r1 && r0 ? (r0.m - r1.m) / r0.m : null, db = b1 && b0 ? (b1.m - b0.m) / b0.m : null, tired = !!hurt || out.some(x => ['jump', 'hard', 'tired'].includes(x.id));
    if (dr !== null && dr <= -.03) add('slow', 'Beim Laufen brauchst du vielleicht eine Pause', `Bei gleichem Gefühl bist du rund ${pc(-dr)} % langsamer als vor einem Monat. Oft steckt Müdigkeit dahinter. Lauf eine Woche nur locker und schlaf genug. Hitze, Höhenmeter oder ein Infekt können es aber auch sein.`, { run: Math.max(2, g.run - 1), focus: '' });

    // Was zu kurz kommt
    const allD = SP.reduce((a, k) => a + cnt[k], 0), allW = SP.reduce((a, k) => a + want[k], 0);
    if (allW && allD / allW < .55) {
      const set = {}; SP.forEach(k => { if (g[k]) set[k] = Math.max(1, Math.min(g[k], Math.ceil(cnt[k] / n))); });
      add('less', 'Plane lieber etwas weniger', `Du hast in ${n} Wochen ${allD} von ${allW} geplanten Einheiten geschafft. Ein kleinerer Plan, den du durchziehst, bringt mehr.`, set);
    } else if (!tired) {
      const low = SP.filter(k => want[k] >= 2 && cnt[k] / want[k] < .7).sort((a, b) => cnt[a] / want[a] - cnt[b] / want[b])[0];
      if (low) add('low-' + low, `Du solltest mal mehr ${NAME[low]}`, `In den letzten ${n} Wochen warst du ${times(cnt[low])} dabei, geplant waren ${want[low]}. Als Fokus bekommt es Vorrang.`, { focus: low });
      const to = cfg.race?.date ? Math.round(P.diff(today, cfg.race.date) / 7) : null, sum = min.swim + min.bike + min.run;
      if (g.str === 0) add('str', 'Du solltest mal mehr Kraft machen', 'Ein Mal Gym pro Woche hilft Rumpf und Beinen, die langen Einheiten besser wegzustecken.', { str: 1 });
      if (sum > 240 && min.bike / sum < .35 && !low) add('bike', 'Du solltest mal mehr Rad fahren', `Nur ${pc(min.bike / sum)} % deiner Ausdauerzeit war auf dem Rad. Beim Ironman sitzt du dort am längsten${to !== null && to > 0 ? `, und es sind noch ${to} Wochen` : ''}.`, { focus: 'bike', bike: Math.min(4, Math.max(g.bike, 2) + (g.bike < 3 ? 1 : 0)) });
      if (dr !== null && Math.abs(dr) < .01 && r1.n >= 6) add('flat', 'Beim Laufen geht es gerade nicht weiter', `Dein Tempo bei gleichem Gefühl ist seit einem Monat gleich (${P.mmss(r1.m)} /km an der Schwelle). Einen Monat Fokus aufs Laufen kann den nächsten Schritt bringen.`, { focus: 'run' });
      if (dr !== null && dr >= .02) {
        const next = ['bike', 'swim'].sort((a, b) => min[a] / (a === 'bike' ? .5 : .18) - min[b] / (b === 'bike' ? .5 : .18))[0];
        add('fast', 'Laufen wird schneller', `Bei gleichem Gefühl bist du rund ${pc(dr)} % schneller als vor einem Monat (Schwelle ${P.mmss(r0.m)} auf ${P.mmss(r1.m)} /km). Das reicht zum Halten, jetzt lohnt sich mehr ${next === 'bike' ? 'Rad' : 'Schwimmen'}.`, { focus: next });
      }
      if (db !== null && db >= .03) add('bikefast', 'Rad läuft besser', `Bei gleichem Gefühl fährst du rund ${pc(db)} % schneller als vor einem Monat. Weiter so.`);
    }
    if (!out.length) add('ok', 'Passt so', `Du hast in ${n} Wochen ${allD} von ${allW} geplanten Einheiten geschafft und alles ist gut verteilt. Behalte den Plan bei.`);
    return { list: out, need: false };
  }
  return { advise };
})();
if (typeof module !== 'undefined') module.exports = Coach;
