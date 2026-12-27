// Inhalte: Teller, Essensideen und bekannte Sportarten
const Data = (() => {
  // Teller je Trainingstag: Gemüse/Obst, Kohlenhydrate, Eiweiß in Prozent
  const PLATE = { ruhe: ['Ruhetag', [50, 25, 25]], normal: ['Lockerer Trainingstag', [40, 35, 25]], hart: ['Harter oder langer Tag', [25, 50, 25]] };
  const MEALS = { ruhe: [['Quark mit Beeren und Nüssen', 'Vollkornbrot mit Ei und Gemüsesticks', 'Ofengemüse mit Lachs und kleinen Kartoffeln'], ['Rührei mit Tomaten und Vollkornbrot', 'Linsensalat mit Feta', 'Hähnchenpfanne mit viel Gemüse und etwas Reis'], ['Joghurt mit Apfel und Haferflocken', 'Wrap mit Hähnchen und Salat', 'Chili mit Bohnen und Salat']], normal: [['Haferflocken mit Milch und Banane', 'Vollkornbrot mit Käse und Putenbrust, Apfel', 'Nudeln mit Tomatensoße, Hackfleisch und Salat'], ['Müsli mit Joghurt und Obst', 'Reissalat mit Thunfisch', 'Kartoffeln mit Kräuterquark und Gemüse'], ['Brot mit Ei und Obst', 'Wrap mit Bohnen und Hähnchen', 'Reis mit Gemüse und Rindfleisch']], hart: [['Große Portion Haferflocken mit Banane und Honig', 'Nudelsalat mit Hähnchen, dazu Obst', 'Reis mit Hähnchen und Gemüse, danach Quark mit Obst'], ['Brot mit Honig und Quark, Banane', 'Zwei belegte Brote und Müsliriegel', 'Große Portion Nudeln mit Hackfleischsoße'], ['Milchreis mit Obst', 'Reis mit Linsen und Ei', 'Kartoffeln mit Lachs, dazu Brot und Joghurt']] };
  function plate(v) {
    let a = -90, o = '';
    [['#2f7d46', 'Gemüse, Obst'], ['#f4c222', 'Kohlenhydrate'], ['#c4361f', 'Eiweiß']].forEach(([c, n], k) => {
      const e = a + v[k] * 3.6, q = (g, r) => `${(110 + r * Math.cos(g * Math.PI / 180)).toFixed(1)} ${(110 + r * Math.sin(g * Math.PI / 180)).toFixed(1)}`, m = (a + e) / 2;
      o += `<path d="M110 110L${q(a, 88)}A88 88 0 ${v[k] > 50 ? 1 : 0} 1 ${q(e, 88)}Z" fill="${c}" stroke="#fff" stroke-width="3"/><text x="${q(m, 54).split(' ')[0]}" y="${q(m, 54).split(' ')[1]}" text-anchor="middle" dominant-baseline="middle" font-size="22" font-weight="700" fill="${k === 1 ? '#191715' : '#fff'}">${v[k]}%</text>`; a = e;
    });
    return `<svg viewBox="0 0 220 220" role="img" aria-label="Teller: ${v[0]} Prozent Gemüse und Obst, ${v[1]} Prozent Kohlenhydrate, ${v[2]} Prozent Eiweiß"><circle cx="110" cy="110" r="106" fill="#fff"/><circle cx="110" cy="110" r="97" fill="#ece7de"/>${o}</svg>`;
  }
  const SPOTS = [['Stand Up Paddle', ['o']], ['Wandern', ['b']], ['Klettern', ['o']], ['Skifahren', ['b']], ['Langlauf', ['b', 'o']], ['Rudern', ['b', 'o']], ['Fußball', ['b']], ['Yoga', []]];
  return { PLATE, MEALS, plate, SPOTS };
})();
