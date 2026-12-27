// Essen einschätzen: erkennt Lebensmittel in freiem Text und gibt Tipps passend zum Training. Bewusst ohne Kalorien und Gramm.
const Food = (() => {
  const norm = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  // Muster, Eiweiß, Kohlenhydrate, Ballaststoffe, Obst/Gemüse. Genaueres steht vor Allgemeinem.
  const L = [
    ['protein ?-?shake|eiweiss ?-?shake|whey|proteinpulver|eiweisspulver', 3, 0, 0, 0], ['proteinriegel|eiweissriegel', 2, 1, 0, 0], ['muesliriegel|haferriegel', 0, 1, 1, 0],
    ['reiswaffeln?', 0, 1, 0, 0], ['raclette|kaesefondue', 1, 2, 0, 0], ['eisbein|schweinshaxe?n?|haxe?n?', 2, 0, 0, 0], ['pfannkuchen|palatschinken|waffeln?|kaiserschmarrn|griessbrei', 1, 2, 0, 0], ['kaesekuchen', 1, 1, 0, 0], ['milchreis', 1, 3, 0, 0], ['obstsalat', 0, 1, 1, 2], ['wurstsalat|fleischsalat', 1, 0, 0, 0], ['eiersalat', 2, 0, 0, 0], ['kartoffelsalat', 0, 2, 1, 0], ['nudelsalat', 0, 3, 0, 0],
    ['skyr|\\w*quark|huettenkaese|koerniger frischkaese', 2, 0, 0, 0], ['haferflocken|porridge|oatmeal|haferbrei|muesli|overnight oats|granola|hafer', 1, 2, 2, 0],
    ['vollkorn(nudeln|pasta|spaghetti)', 1, 3, 2, 0], ['vollkornreis', 0, 3, 2, 0], ['vollkorn\\w*|roggenbrot|schwarzbrot|pumpernickel|knaeckebrot', 1, 2, 2, 0],
    ['suesskartoffeln?', 0, 2, 2, 1], ['pommes|kroketten|bratkartoffeln|kartoffelbrei|kartoffelpueree|kartoffeln?', 0, 2, 1, 0], ['lasagne', 2, 3, 0, 0], ['maultaschen?|tortellini|ravioli', 1, 3, 0, 0], ['nudeln?|pasta|spaghetti|penne|spaetzle|gnocchi|makkaroni|schupfnudeln', 0, 3, 0, 0],
    ['sushi', 1, 2, 0, 0], ['reis(?!\\w)|reis(?=pfanne|gericht)|basmati|risotto', 0, 3, 0, 0], ['couscous|bulgur|quinoa|hirse', 1, 3, 1, 0], ['chili', 2, 1, 2, 1], ['linsen|kichererbsen?|hummus|falafel|\\w*bohnen|erbsen', 2, 1, 3, 1],
    ['pizza', 1, 3, 0, 0], ['doener|kebap|kebab|duerum|gyros', 2, 2, 1, 1], ['burger', 2, 2, 0, 0], ['wraps?|burrito|fajitas?|tacos?', 1, 2, 1, 0], ['knoedel|kloesse', 0, 2, 0, 0], ['cornflakes|cereals', 0, 2, 0, 0],
    ['haehnchen\\w*|haenchen\\w*|hendl|huhn|huehner\\w*|chicken|puten?\\w*|truthahn', 2, 0, 0, 0], ['schnitzel|cordon bleu', 2, 1, 0, 0], ['rinder?\\w*|steak|hackfleisch\\w*|hack(?!\\w)|bolognese|gulasch|schweine?\\w*|schweins\\w*|\\w*braten|kotelett|frikadellen?|fleischpflanzerl|pflanzerl|buletten?|cevapcici|ente|wild|fleisch', 2, 0, 0, 0],
    ['lachs|thunfisch|forelle|\\w*fisch\\w*|garnelen|shrimps|hering|kabeljau|matjes', 2, 0, 0, 0], ['leberka(e)?s|leberkaese|schinken|speck|salami|\\w*wurst|\\w*wuerst\\w*|wiener', 1, 0, 0, 0], ['\\w*(ruehr|spiegel)ei(er)?|omelett\\w*|eier(?!\\w)|\\bei(?!\\w)', 2, 0, 0, 0], ['tofu|tempeh|seitan|soja\\w*|veggie\\w*', 2, 0, 0, 0],
    ['mozzarella|feta|parmesan|camembert|gouda|emmentaler|frischkaese|obatzda|kaese', 1, 0, 0, 0],
    ['sandwich|toast|\\w*semmeln?|\\w*broetchen|brez\\w*|baguette|\\w*brote?|fladenbrot|croissant|leberkassemmel', 0, 2, 0, 0],
    ['\\w*saft|\\w*schorle|cola|limo\\w*|iso\\w*|energydrink|red bull', 0, 1, 0, 0], ['buttermilch|\\w*milch|kakao|jogh?urt|kefir', 1, 0, 0, 0],
    ['bananen?', 0, 2, 1, 1], ['datteln?|rosinen|trockenobst|feigen?', 0, 1, 1, 1], ['aepfel|apfel\\w*|birnen?|orangen?|mandarinen?|clementinen?|kiwis?|\\w*beeren?|trauben|mango|ananas|melone|pfirsich\\w*|pflaumen?|zwetschgen?|kirschen|obst|smoothie|fruecht\\w*', 0, .5, 1, 1],
    ['tomaten?|gurken?|paprika|karotten?|moehren?|gelbe rueben|brokkoli|broccoli|spinat|zucchini|auberginen?|kuerbis|blumenkohl|rosenkohl|\\w*kohl|\\w*kraut|lauch|pilze|champignons|spargel|rote bete|mais|zwiebeln?|rohkost|avocado|radieschen|\\w*salat|\\w*gemuese\\w*|minestrone', 0, 0, 1, 1], ['\\w*suppe|\\w*eintopf', 0, .5, 1, 1],
    ['studentenfutter|\\w*nuesse?|\\w*nuss\\w*|mandeln?|cashews?|pistazien|chiasamen|leinsamen|\\w*kerne', 1, 0, 1, 0],
    ['honig|marmelade|nutella|sirup|zucker|\\w*schokolade|schoko\\w*|gummib\\w*|kekse?|plaetzchen|lebkuchen|stollen|\\w*kuchen|torte|eis(?!\\w)|chips|suess\\w*|riegel|gels?(?!\\w)|muffins?|donuts?|krapfen|apfelstrudel', 0, 1, 0, 0],
    ['wasser|sprudel|\\w*tee|kaffee|cappuccino|latte( macchiato)?|espresso|bier|weissbier|wein|sekt|radler|elektrolyt\\w*|butter|oel|sahne|mayo\\w*|ketchup|senf|\\w*sosse|sauce|pesto|gewuerze?|salz', 0, 0, 0, 0]
  ].map(([p, e, k, b, v]) => ({ re: new RegExp('(?<![a-z])(?:' + p + ')|(?:' + p + ')', 'g'), e, k, b, v }));
  const KEYS = ['e', 'k', 'b', 'v'], NAME = { e: 'Eiweiß', k: 'Kohlenhydrate', b: 'Ballaststoffe', v: 'Obst und Gemüse' };
  const FILLER = /\b(ein|eine|einen|einem|etwas|bisschen|kleine[rsn]?|grosse[rsn]?|viel|wenig|halbe[rsn]?|ganze[rsn]?|portion|teller|schuessel|glas|tasse|stueck|scheiben?|handvoll|noch|danach|dann|mittags|abends|morgens|frueh|gab|es|ich|hab|habe|gegessen|der|die|das|den|dem|zum|zur|im|in|von|aus|am|so|oder|paar|x|g|gr|gramm|ml|l)\b|[\d.,/]+/g;

  // words: selbst beigebrachte Lebensmittel {name: 'ek'}
  function read(text, words = {}) {
    const sum = { e: 0, k: 0, b: 0, v: 0 }, unknown = [];
    for (const raw of String(text).split(/[,;\n+&]|\bund\b|\bmit\b|\bdazu\b|\bauf\b/i)) {
      let s = ' ' + norm(raw).replace(/\bohne\s+\S+/g, ' ').replace(/\bkeine?n?\s+\S+/g, ' ') + ' ', hit = false;
      const f = /\b(viel|grosse[rsn]?|riesige[rsn]?|doppelte?|zwei|drei|[2-9])\b/.test(s) ? 1.5 : /\b(wenig|bisschen|kleine[rsn]?|halbe[rsn]?)\b/.test(s) ? .5 : 1;
      for (const [w, g] of Object.entries(words)) if (s.includes(norm(w))) { for (const x of g) sum[x] += (x === 'v' ? 1 : 2) * f; if (g.includes('v') && !g.includes('b')) sum.b += f; s = s.replace(norm(w), ' '); hit = true; }
      for (const x of L) { x.re.lastIndex = 0; if (x.re.test(s)) { KEYS.forEach(k => sum[k] += x[k] * f); s = s.replace(x.re, ' '); hit = true; } }
      const left = s.replace(FILLER, ' ').replace(/[^a-z ]/g, ' ').trim().replace(/\s+/g, ' ');
      if (!hit && left.length > 2) unknown.push(raw.trim());
    }
    return { sum, unknown };
  }

  // Grobe Ziele je Tag; k nach Training
  const GOAL = { ruhe: { e: 5, k: 5, b: 5, v: 3 }, normal: { e: 6, k: 7, b: 5, v: 3 }, hart: { e: 7, k: 10, b: 5, v: 3 } };
  const part = h => h < 11 ? .3 : h < 15 ? .55 : h < 19 ? .8 : 1;
  const level = (x, g, h) => { const r = x / (g * part(h)); return r >= 1 ? 2 : r >= .6 ? 1 : 0; };

  const EX = {
    e: ['Quark oder Skyr mit Obst', 'Rührei oder zwei gekochte Eier', 'Hähnchen oder Pute', 'Linsen oder Bohnen', 'Lachs oder Thunfisch', 'Hüttenkäse aufs Brot', 'Tofu aus der Pfanne', 'Joghurt mit Nüssen'],
    k: ['Reis', 'Nudeln', 'Kartoffeln', 'Haferflocken', 'Brot mit Honig', 'Banane', 'Couscous'],
    b: ['Vollkornbrot', 'Haferflocken', 'Linsen oder Kichererbsen', 'eine Handvoll Nüsse', 'Beeren', 'Apfel mit Schale', 'Leinsamen im Joghurt'],
    v: ['Paprika oder Gurke zum Knabbern', 'ein Apfel', 'Tomatensalat', 'Brokkoli', 'Karotten', 'Beeren', 'Gemüsesuppe'],
    pre: ['Banane', 'Brot mit Honig', 'Haferflocken mit Banane', 'Milchreis', 'Reiswaffeln mit Marmelade', 'Toast mit Marmelade'],
    post: ['Quark mit Haferflocken und Obst', 'Reis mit Hähnchen', 'Nudeln mit Hackfleischsoße', 'Brot mit Ei', 'Kartoffeln mit Kräuterquark', 'Reis mit Linsen', 'Kartoffeln mit Bohnen und Tofu'],
    eve: ['Nudeln mit Tomatensoße', 'Reis mit Gemüse', 'Kartoffeln', 'Risotto', 'Brot und Suppe']
  };
  // „Esse ich nicht“: Gruppen und einzelne Wörter
  const GROUP = { fleisch: 'haehnchen|pute|hackfleisch|rind|schwein|wurst|schinken|fleisch', fisch: 'lachs|thunfisch|fisch', milch: 'quark|skyr|joghurt|kaese|milch|feta|risotto', laktose: 'quark|skyr|joghurt|kaese|milch|feta|risotto', ei: 'ruehrei|eier|\\bei\\b', nuss: 'nuesse|nuss|mandel', gluten: 'brot|nudel|haferflocken|couscous|toast|muesli|wrap|vollkorn', soja: 'tofu|soja', huelsenfr: 'linsen|bohnen|kichererbsen' };
  const ban = no => {
    const w = norm(no || '').split(/[,;\n]|\bund\b/).map(x => x.trim()).filter(x => x.length > 1), P = [];
    for (const x of w) {
      const veg = /vegetar/.test(x), vegan = /vegan/.test(x);
      if (veg || vegan) P.push(GROUP.fleisch, GROUP.fisch); if (vegan) P.push(GROUP.milch, GROUP.ei, 'honig');
      for (const [k, v] of Object.entries(GROUP)) if (k === 'ei' ? /^eier?$/.test(x) : x.replace('nuesse', 'nuss').includes(k)) P.push(v);
      if (!veg && !vegan) P.push(x.replace(/[^a-z ]/g, '').replace(/(en|n|e|s)$/, ''));
    }
    const re = P.filter(x => x.length > 1).length ? new RegExp(P.filter(x => x.length > 1).join('|')) : null;
    return s => !!re && re.test(norm(s));
  };
  const examples = (k, day, no, n = 3) => { const L = EX[k].filter(x => !ban(no)(x)); return L.length ? Array.from({ length: Math.min(n, L.length) }, (_, i) => L[(day + i) % L.length]) : []; };
  const strip = (text, no) => ban(no)(text) ? text.replace(/,? z\. B\. [^.]*(?=\.)/g, '') : text;

  // o: {entries:[{text, at}], words, no, hour, day (Zahl), kind, open:[Einheiten heute], done:[...], next:[morgen], past}
  function judge(o) {
    const R = o.entries.map(e => ({ ...read(e.text, o.words), at: e.at })), sum = { e: 0, k: 0, b: 0, v: 0 };
    R.forEach(r => KEYS.forEach(k => sum[k] += r.sum[k]));
    const h = o.past ? 24 : o.hour, G = GOAL[o.kind], lev = Object.fromEntries(KEYS.map(k => [k, level(sum[k], G[k], h)])), tips = [], ex = (k, n) => examples(k, o.day, o.no, n);
    const big = s => s.load === 'h' || s.min >= 90, main = L => L.filter(s => !['mob', 'core'].includes(s.sport));
    const soon = main(o.open), S = soon.find(big), T = main(o.done).filter(s => s.min >= 30).sort((a, b) => (b.log?.at || 0) - (a.log?.at || 0))[0], N = main(o.next).find(big), any = R.length > 0;
    if (!o.past) {
      if (T) { const after = R.filter(r => r.at > (T.log?.at || 0)).reduce((a, r) => a + r.sum.e, 0); if (after < 2) tips.push({ t: `Nach ${T.title}: Eiweiß${big(T) ? ' und Kohlenhydrate' : ''}`, x: big(T) ? 'Das hilft den Muskeln und füllt die Speicher wieder auf. Am besten in den nächsten zwei Stunden.' : 'Deine nächste Mahlzeit sollte etwas mit Eiweiß haben.', ex: ex(big(T) ? 'post' : 'e') }); }
      if (S) tips.push({ t: `Vor ${S.title}: leichte Kohlenhydrate`, x: `${S.min >= 90 ? 'Zwei bis drei Stunden vorher eine richtige Mahlzeit, dazu einen Snack mitnehmen.' : 'Ein bis zwei Stunden vorher ein kleiner Snack.'} Direkt davor lieber wenig Fett und Ballaststoffe, das liegt sonst im Magen.`, ex: ex('pre') });
    }
    const need = [], post = tips.find(x => x.t.startsWith('Nach '));
    if (any) {
      if (lev.e < 2 && !post) need.push(['e', lev.e, 'Eiweiß brauchen deine Muskeln zum Erholen. Am besten auf mehrere Mahlzeiten verteilen.']);
      if (lev.k < 2 && !(post && post.t.includes('Kohlenhydrate'))) need.push(['k', lev.k, o.kind === 'hart' ? 'Heute ist ein harter oder langer Tag, da brauchst du deutlich mehr Energie.' : 'Kohlenhydrate sind dein Treibstoff fürs Training.']);
      if (lev.b < 2) need.push(['b', lev.b, S && !o.past ? 'Gut für Verdauung und langes Sattsein. Heb sie dir heute für nach dem Training auf.' : 'Gut für Verdauung und langes Sattsein. Dazu genug trinken.']);
      if (lev.v < 2) need.push(['v', lev.v, 'Bringt Vitamine und Mineralstoffe. Etwas Buntes zu jeder Mahlzeit reicht schon.']);
      need.sort((a, b) => a[1] - b[1]).slice(0, 2).forEach(([k, l, x]) => tips.push({ t: `${l ? 'Noch ein bisschen' : 'Etwas'} mehr ${NAME[k]}`, x, ex: ex(k) }));
    }
    if (N && !o.past && (o.hour >= 14 || !any)) tips.push({ t: `Morgen: ${N.title}`, x: 'Iss heute Abend ruhig eine größere Portion Kohlenhydrate, dann startest du mit vollen Speichern.', ex: ex('eve') });
    return { any, lev, tips, unknown: [...new Set(R.flatMap(r => r.unknown))], good: any && KEYS.every(k => lev[k] === 2) };
  }
  return { read, judge, ban, strip, NAME, KEYS };
})();
if (typeof module !== 'undefined') module.exports = Food;
