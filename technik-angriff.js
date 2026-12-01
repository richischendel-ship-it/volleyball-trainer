// Technik-Animationen Angriff und Zuspiel (Rechtshänder), gebaut auf skelett.js.
// Jede Bewegung wird als Funktion der Zeit beschrieben (Becken, Rumpf, Füße, Arme) und in dichte
// Schlüsselbilder gebacken. Sprünge sind echte Wurfparabeln, stehende Füße bleiben exakt stehen.
import { G, MASSE, STAND, kurve, skelettLokal, welt, technikSzene } from './skelett.js';

const TAKT = 0.025; // Abstand der Schlüsselbilder in Sekunden
const SOHLE = 0.12; // Höhe der Fußspitze am Boden (Knöchel dann bei 0,4)
const FLACH = 11.5; // Neigung des flachen Fußes in Grad

const plus = (a, b) => a.map((v, i) => v + b[i]);
const minus = (a, b) => a.map((v, i) => v - b[i]);
const mal = (a, f) => a.map((v) => v * f);
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const eins = (a) => mal(a, 1 / (Math.hypot(...a) || 1));
const weich = (u) => u * u * (3 - 2 * u);
const bogenmass = (g) => (g * Math.PI) / 180;

/** [[t, [werte]], ...] -> t => [werte], weich und ohne Überschwingen. */
function spur(punkte) {
  const zeiten = punkte.map((p) => p[0]);
  const reihen = punkte[0][1].map((_, i) => punkte.map((p) => p[1][i]));
  return (t) => reihen.map((r) => kurve(zeiten, r, t));
}

/** Wurfparabel des Beckens: Absprung bei ab, Höchstpunkt hoch, Landung auf Höhe z1. */
function sprung(ab, z0, hoch, z1) {
  const auf = Math.sqrt((2 * (hoch - z0)) / G), runter = Math.sqrt((2 * (hoch - z1)) / G);
  const v0 = G * auf, land = ab + auf + runter;
  return { ab, z0, hoch, z1, scheitel: ab + auf, land, z: (t) => z0 + v0 * (t - ab) - (G / 2) * (t - ab) ** 2 };
}

/**
 * Becken: weg = [[t, [seite, vorn]]], hoehe = [[t, [z]]].
 * Mit Sprung: abdruck = Beginn der Streckung (Höhe dort aus hoehe), faengt = Ende des Abfederns.
 */
function becken({ weg, hoehe, j, abdruck, faengt }) {
  const flach = spur(weg);
  const vor = spur(j ? hoehe.filter((p) => p[0] <= abdruck) : hoehe);
  const nach = j && spur(hoehe.filter((p) => p[0] >= faengt));
  return (t) => {
    let [s, v] = flach(t);
    let z;
    if (!j || t <= abdruck) z = vor(t)[0];
    else if (t < j.ab) {
      const tief = vor(abdruck)[0];
      z = tief + (j.z0 - tief) * ((t - abdruck) / (j.ab - abdruck)) ** 2; // beschleunigt bis zum Absprung
    } else if (t <= j.land) {
      [s, v] = mix(flach(j.ab), flach(j.land), (t - j.ab) / (j.land - j.ab)); // waagrecht gleichförmig
      z = j.z(t);
    } else if (t < faengt) {
      const tief = nach(faengt)[0], u = (t - j.land) / (faengt - j.land);
      z = j.z1 - (j.z1 - tief) * (1 - (1 - u) ** 2); // weich abfedern
    } else z = nach(t)[0];
    return [s, v, z];
  };
}

/** Fuß aus Fußspitze, Drehung (positiv = nach rechts) und Neigung (Ferse hoch). */
function fussAus([s, v, z], dreh, neig) {
  const d = [
    Math.sin(bogenmass(dreh)) * Math.cos(bogenmass(neig)),
    Math.cos(bogenmass(dreh)) * Math.cos(bogenmass(neig)),
    -Math.sin(bogenmass(neig)),
  ];
  return { knoechel: minus([s, v, z], mal(d, MASSE.fuss)), richtung: d, dreh };
}

/**
 * Ein Fuß: start = [seite, vorn, drehung] der Fußspitze, schritte = [{ von, bis, nach: [s, v, dreh], hoch }],
 * ferse = [[t, [neigung]]], luft = { j, hip: Becken-Funktion, nach: [s,v,dreh], bahn: [[anteil, [s,v,z relativ zum Becken, neigung]]] }
 */
function fuss({ start, schritte = [], ferse = [[0, [FLACH]]], luft }) {
  const neigung = spur(ferse);
  const boden = (t) => {
    let ort = start, z = SOHLE;
    for (const s of schritte) {
      if (t >= s.bis) ort = s.nach;
      else if (t > s.von) {
        const u = (t - s.von) / (s.bis - s.von);
        ort = mix(ort, s.nach, weich(u));
        z = SOHLE + (s.hoch ?? 1.6) * Math.sin(Math.PI * u) ** 0.7;
        break;
      } else break;
    }
    return fussAus([ort[0], ort[1], z], ort[2], neigung(t)[0]);
  };
  if (!luft) return boden;
  const { j, hip, bahn } = luft;
  const vorher = boden(j.ab);
  const spitze = [luft.nach[0], luft.nach[1], SOHLE];
  const nachher = fussAus(spitze, luft.nach[2], neigung(j.land)[0]);
  const relAb = [...minus(vorher.knoechel, hip(j.ab)), neigung(j.ab)[0]];
  const relLand = [...minus(nachher.knoechel, hip(j.land)), neigung(j.land)[0]];
  const rel = spur([[0, relAb], ...bahn, [1, relLand]]);
  const danach = fuss({ start: luft.nach, schritte: schritte.filter((s) => s.von >= j.land), ferse });
  return (t) => {
    if (t <= j.ab) return boden(t);
    if (t >= j.land) return danach(t);
    const u = (t - j.ab) / (j.land - j.ab);
    const [s, v, z, neig] = rel(u);
    const dreh = vorher.dreh + (nachher.dreh - vorher.dreh) * weich(u);
    const f = fussAus([0, 0, 0], dreh, neig);
    return { knoechel: plus(hip(t), [s, v, z]), richtung: f.richtung, dreh };
  };
}

/** Arm: [[t, [richtung seite, vorn, hoch, abstand, ellbogen seite, vorn, hoch]]] ab der Schulter. */
const arm = (punkte) => spur(punkte.map(([t, hand, ell]) => [t, [...eins(hand.slice(0, 3)), hand[3], ...ell]]));

/** Rumpf: [[t, [neigung, kippen, schulterdrehung, hüftdrehung]]] */
const rumpf = (punkte) => spur(punkte);

/** Eine Bewegung zu Schlüsselbildern für skelett.js backen. */
function backen(dauer, genau, teile) {
  const zeiten = [...new Set([
    ...Array.from({ length: Math.floor(dauer / TAKT) + 1 }, (_, i) => +(i * TAKT).toFixed(4)),
    ...genau, dauer,
  ])].filter((t) => t >= 0 && t <= dauer).sort((a, b) => a - b);
  // sehr dicht liegende Zeiten zusammenfassen, die genauen bleiben
  const sauber = zeiten.filter((t) => genau.includes(t) || !genau.some((g) => Math.abs(g - t) < 0.008));
  return sauber.map((t) => {
    const [neigung, kippen, drehung, hueftDrehung] = teile.rumpf(t);
    const bild = { t, becken: teile.becken(t), neigung, kippen, drehung, hueftDrehung };
    for (const S of ['L', 'R']) {
      const f = teile[`fuss${S}`](t);
      bild[`fuss${S}`] = f.knoechel;
      bild[`zehe${S}`] = f.richtung;
      const w = bogenmass(f.dreh);
      bild[`knie${S}`] = [Math.sin(w) + (S === 'R' ? 0.08 : -0.08), Math.cos(w), 0];
    }
    const sk = skelettLokal({ ...STAND, ...bild });
    for (const S of ['L', 'R']) {
      const a = teile[`arm${S}`](t);
      bild[`hand${S}`] = plus(sk[`schulter${S}`], mal(eins(a.slice(0, 3)), a[3]));
      bild[`ell${S}`] = a.slice(4);
    }
    return bild;
  });
}

/** Arm-Schlüssel so, dass die Hand an einem lokalen Punkt liegt (Schulter aus Becken und Rumpf). */
function armZu(S, punkt, b, r, ell) {
  const [neigung, kippen, drehung, hueftDrehung] = r;
  const sk = skelettLokal({ ...STAND, becken: b, neigung, kippen, drehung, hueftDrehung });
  const weg = minus(punkt, sk[`schulter${S}`]);
  return [[...weg, Math.min(6.75, Math.hypot(...weg))], ell];
}

const versatz = (vorn, v) => welt(v, [0, 0], vorn);
const ortSo = (ziel, vorn, [s, v]) => { const d = versatz(vorn, [s, v, 0]); return [ziel[0] - d[0], ziel[1] - d[1]]; };

// ---------------------------------------------------------------------------------------------
// Angriffsanlauf mit Sprung, Schlag und Landung (3er-Anlauf links - rechts - links)
// ---------------------------------------------------------------------------------------------
function angriff(T0, k, dauer) {
  const g = (x) => +(T0 + x * k).toFixed(4); // Zeiten am Boden (k = 1: Echtzeit)
  const ab = g(1.04);
  const j = sprung(ab, 10.1, 17.6, 9.9);
  const A = (x) => +(ab + x).toFixed(4); // Zeiten in der Luft (echt)
  const L = j.land, treff = +(j.scheitel - 0.015).toFixed(4);
  const abdruck = ab - 0.13, faengt = L + 0.13;

  const hip = becken({
    j, abdruck, faengt,
    weg: [
      [0, [0, 0.4]], [g(0.04), [0, 0.5]], [g(0.2), [-0.2, 2.8]], [g(0.4), [-0.1, 6.6]], [g(0.56), [0.2, 11.2]],
      [g(0.72), [0.5, 15.4]], [g(0.86), [0.5, 19.2]], [abdruck, [0.4, 20.8]], [ab, [0.3, 22.3]], [L, [0.3, 28.4]],
      [faengt, [0.3, 29.5]], [L + 0.6, [0.2, 29.8]],
    ],
    hoehe: [
      [0, [9.3]], [g(0.04), [9.3]], [g(0.2), [9.15]], [g(0.4), [8.8]], [g(0.56), [8.9]], [g(0.72), [7.9]],
      [g(0.86), [7.35]], [abdruck, [7.35]], [faengt, [7.7]], [faengt + 0.12, [7.7]], [L + 0.75, [9.35]],
    ],
  });

  const fussL = fuss({
    start: [-1.5, 1.4, -4],
    schritte: [
      { von: g(0.06), bis: g(0.4), nach: [-1.5, 8.6, 5], hoch: 1.4 },
      { von: g(0.63), bis: g(0.86), nach: [-1.2, 24.6, 48], hoch: 1.8 },
    ],
    ferse: [
      [0, [FLACH]], [g(0.4), [FLACH]], [g(0.5), [20]], [g(0.63), [62]], [g(0.74), [35]], [g(0.86), [FLACH]],
      [abdruck, [FLACH]], [ab, [64]], [L, [42]], [L + 0.11, [FLACH]],
    ],
    luft: {
      j, hip, nach: [-2, 30.9, 8],
      bahn: [[0.18, [-0.9, -2.6, -8.2, 62]], [0.42, [-0.8, -4.9, -6.4, 60]], [0.58, [-0.8, -2.8, -7.9, 48]], [0.82, [-0.8, 0, -8.9, 45]]],
    },
  });
  const fussR = fuss({
    start: [1.5, 2.6, 4],
    schritte: [{ von: g(0.42), bis: g(0.72), nach: [2.4, 20.6, 40], hoch: 1.7 }],
    ferse: [
      [0, [FLACH]], [g(0.22), [FLACH]], [g(0.42), [62]], [g(0.58), [20]], [g(0.72), [FLACH]], [g(0.88), [FLACH]],
      [ab, [64]], [L, [42]], [L + 0.11, [FLACH]],
    ],
    luft: {
      j, hip, nach: [2.2, 30.2, 14],
      bahn: [[0.18, [1, -2.8, -8, 62]], [0.42, [1, -5.2, -6, 60]], [0.58, [1, -3, -7.6, 48]], [0.82, [1, -0.2, -8.8, 45]]],
    },
  });

  const koerper = rumpf([
    [0, [14, 0, 0, 0]], [g(0.04), [14, 0, 0, 0]], [g(0.4), [20, 0, -4, 0]], [g(0.72), [38, 0, 12, 20]],
    [g(0.86), [30, 0, 28, 32]], [ab, [8, 0, 32, 30]], [A(0.14), [-9, 0, 45, 32]], [A(0.25), [-17, -3, 55, 30]],
    [treff - 0.09, [-10, -5, 34, 6]], [treff, [5, -11, -14, -8]], [treff + 0.11, [26, -6, -30, -12]],
    [L, [20, 0, -14, -4]], [faengt + 0.05, [30, 0, -5, 0]], [L + 0.75, [12, 0, 0, 0]],
  ]);

  const armR = arm([
    [0, [0.2, 0.15, -1, 6.4], [0.5, -1, 0]],
    [g(0.04), [0.2, 0.15, -1, 6.4], [0.5, -1, 0]],
    [g(0.4), [0.25, 0.25, -1, 6.4], [0.5, -1, 0]],
    [g(0.55), [0.3, -0.55, -0.8, 6.6], [0.5, -0.8, 0.6]],
    [g(0.72), [0.28, -0.96, 0.06, 6.75], [0.6, -0.2, 1]],
    [g(0.8), [0.3, -0.95, -0.05, 6.75], [0.6, -0.4, 1]],
    [g(0.9), [0.38, -0.35, -0.9, 6.7], [0.8, -1, 0.2]],
    [ab - 0.035, [0.3, 0.55, -0.75, 6.3], [0.9, -0.7, -0.2]],
    [A(0.06), [0.2, 0.95, 0.2, 5.8], [1, -0.2, -0.4]],
    [A(0.15), [0.15, 0.3, 0.95, 4.6], [1, 0.2, 0]],
    [A(0.235), [-0.12, -0.5, 0.62, 3.7], [0.8, -0.35, 0.35]],
    [treff - 0.09, [0.02, -0.42, 0.86, 4.5], [0.85, 0.1, 0.4]],
    [treff - 0.04, [0.08, -0.05, 1, 5.9], [0.85, 0.5, 0]],
    [treff, [0.04, 0.4, 0.92, 6.75], [1, 0, -0.1]],
    [treff + 0.05, [0, 0.82, 0.55, 6.6], [1, -0.1, 0.2]],
    [treff + 0.12, [-0.2, 0.95, -0.25, 6.4], [1, -0.2, 0.2]],
    [treff + 0.23, [-0.4, 0.5, -0.76, 6.2], [1, -0.4, 0]],
    [L, [-0.05, 0.45, -0.9, 5.8], [0.8, -0.7, 0]],
    [faengt + 0.08, [0.2, 0.7, -0.7, 5.4], [0.8, -0.7, -0.1]],
    [L + 0.75, [0.2, 0.3, -0.95, 6], [0.6, -1, 0]],
  ]);
  const armL = arm([
    [0, [-0.2, 0.15, -1, 6.4], [-0.5, -1, 0]],
    [g(0.04), [-0.2, 0.15, -1, 6.4], [-0.5, -1, 0]],
    [g(0.4), [-0.25, 0.25, -1, 6.4], [-0.5, -1, 0]],
    [g(0.55), [-0.35, -0.55, -0.8, 6.6], [-0.5, -0.8, 0.6]],
    [g(0.72), [-0.35, -0.93, 0.06, 6.75], [-0.6, -0.2, 1]],
    [g(0.8), [-0.38, -0.92, -0.05, 6.75], [-0.6, -0.4, 1]],
    [g(0.9), [-0.45, -0.35, -0.85, 6.7], [-0.8, -1, 0.2]],
    [ab - 0.035, [-0.28, 0.55, -0.75, 6.4], [-0.9, -0.7, -0.2]],
    [A(0.06), [-0.1, 0.95, 0.25, 6.4], [-1, -0.2, -0.4]],
    [A(0.15), [0, 0.55, 0.84, 6.6], [-1, 0, -0.3]],
    [A(0.27), [0.04, 0.48, 0.88, 6.65], [-1, 0, -0.3]],
    [treff - 0.07, [-0.05, 0.75, 0.55, 5.8], [-1, -0.2, -0.3]],
    [treff, [-0.2, 0.7, -0.45, 3.9], [-1, -0.4, -0.2]],
    [treff + 0.12, [-0.25, 0.35, -0.9, 4], [-1, -0.7, 0]],
    [L, [-0.45, 0.4, -0.8, 5.6], [-0.8, -0.7, 0]],
    [faengt + 0.08, [-0.25, 0.7, -0.7, 5.4], [-0.8, -0.7, -0.1]],
    [L + 0.75, [-0.2, 0.3, -0.95, 6], [-0.6, -1, 0]],
  ]);

  const teile = { becken: hip, rumpf: koerper, fussL, fussR, armL, armR };
  const bilder = backen(dauer, [ab, +j.land.toFixed(4), treff], teile);
  // Stehphasen für die Prüfung: Fuß, von, bis
  const stand = [
    ['L', 0, g(0.06)], ['L', g(0.4), g(0.63)], ['L', g(0.86), ab], ['L', j.land + 0.005, dauer],
    ['R', 0, g(0.42)], ['R', g(0.72), ab], ['R', j.land + 0.005, dauer],
  ];
  return { bilder, j, ab, treff, g, stand };
}

// ---------------------------------------------------------------------------------------------
// Oberes Zuspiel: im Stand oder im Sprung. Die Figur schaut zur Position 4.
// ---------------------------------------------------------------------------------------------
const KORB = [-1.15, -0.2, 0.9]; // rechte Hand -> Ballmitte (lokal), Abstand rund 1,5

/** Arme eines Zuspiels rund um Kontakt c bis los. korb(t, hoch, vorn) liefert beide Hände über der Stirn. */
function zuspielArme(hip, koerper, { start, oben, c, los, weit, runter }) {
  const baue = (S) => {
    const s = S === 'R' ? 1 : -1;
    const unten = [[s * 0.25, 0.35, -0.9, 5.6], [s * 0.8, -0.8, 0]];
    const brust = [[s * 0.05, 0.8, -0.35, 4.6], [s, -0.3, -0.5]];
    const ell = [s, 0.25, -0.45];
    // Hände relativ zum Becken, so bewegt sich der Korb mit dem Körper mit
    const korb = (t, vor, hoch, breit = 1.15) => [t, ...armZu(S, plus(hip(t), [s * breit, vor, hoch]), hip(t), koerper(t), ell)];
    return arm([
      [0, ...unten], [start, ...unten], [start + (oben - start) * 0.5, ...brust],
      korb(oben, 2.6, 9.7),
      korb(c - 0.08, 2.5, 9.9),
      korb(c, 2.35, 9.8),
      korb((c + los) / 2, 2.15, 9.45),
      korb(los, 2.9, 10.6),
      [los + 0.1, [s * 0.02, 0.62, 0.8, 6.6], [s, 0, -0.4]],
      [los + 0.22, [s * 0.1, 0.7, 0.72, 6.75], [s, 0, -0.4]],
      [weit, [s * 0.1, 0.72, 0.68, 6.7], [s, 0, -0.4]],
      [runter, ...unten],
    ]);
  };
  return { armL: baue('L'), armR: baue('R') };
}

/** Zuspiel im Stand: zwei schnelle Schritte unter den Ball, rechts vorn, strecken. */
function zuspielStand({ lauf, c, dauer }) {
  const los = +(c + 0.13).toFixed(4);
  const hip = becken({
    weg: [[0, [-5, -4.6]], [lauf, [-5, -4.6]], [lauf + 0.24, [-3, -3]], [lauf + 0.5, [-0.4, -0.5]],
      [c - 0.12, [0, 0]], [c, [0, 0]], [los, [0, 0.5]], [los + 0.25, [0, 1.5]], [dauer, [0, 1.5]]],
    hoehe: [[0, [9.1]], [lauf, [8.9]], [lauf + 0.25, [8.7]], [lauf + 0.6, [8.7]], [c - 0.2, [8.35]],
      [c, [8.0]], [(c + los) / 2, [7.85]], [los, [8.9]], [los + 0.2, [9.75]], [los + 0.7, [9.7]], [los + 1.1, [9.2]]],
  });
  const fussR = fuss({
    start: [-3.2, -3.4, 8],
    schritte: [
      { von: lauf, bis: lauf + 0.22, nach: [-0.8, -0.6, 5], hoch: 1.1 },
      { von: lauf + 0.36, bis: lauf + 0.56, nach: [1.5, 2.9, 5], hoch: 0.9 },
    ],
  });
  const fussL = fuss({
    start: [-6.7, -3.8, -8],
    schritte: [{ von: lauf + 0.17, bis: lauf + 0.42, nach: [-1.6, -0.4, -12], hoch: 1.1 }],
    ferse: [[0, [FLACH]], [los, [FLACH]], [los + 0.22, [48]], [los + 0.8, [42]], [los + 1.1, [FLACH + 8]]],
  });
  const koerper = rumpf([
    [0, [10, 0, 0, 0]], [lauf, [14, 0, 0, 0]], [lauf + 0.6, [7, 0, 0, 0]], [c - 0.2, [2, 0, 0, 0]],
    [c, [-2, 0, 0, 0]], [los, [2, 0, 0, 0]], [los + 0.25, [10, 0, 0, 0]], [dauer, [8, 0, 0, 0]],
  ]);
  const arme = zuspielArme(hip, koerper, { start: lauf + 0.3, oben: c - 0.38, c, los, weit: los + 0.65, runter: los + 1.2 });
  const bilder = backen(dauer, [c, los], { becken: hip, rumpf: koerper, fussL, fussR, ...arme });
  const stand = [
    ['R', 0, lauf], ['R', lauf + 0.56, dauer], ['L', 0, lauf + 0.17], ['L', lauf + 0.42, dauer],
  ];
  return { bilder, c, los, stand };
}

/** Sprungzuspiel: kurzer Anlauf, beidbeinig ab, Kontakt im höchsten Punkt, weich landen. */
function zuspielSprung({ lauf, ab, dauer }) {
  const j = sprung(ab, 10.1, 15.4, 9.9);
  const c = +(j.scheitel - 0.055).toFixed(4), los = +(j.scheitel + 0.055).toFixed(4);
  const abdruck = ab - 0.14, faengt = j.land + 0.13;
  const hip = becken({
    j, abdruck, faengt,
    weg: [[0, [-3.6, -5.4]], [lauf, [-3.6, -5.4]], [lauf + 0.25, [-2, -3.4]], [abdruck, [-0.2, -0.7]], [ab, [0, -0.2]],
      [j.land, [0, 0.5]], [faengt, [0, 0.7]], [dauer, [0, 0.7]]],
    hoehe: [[0, [9.1]], [lauf, [8.9]], [lauf + 0.22, [8.7]], [abdruck, [7.4]], [faengt, [7.7]],
      [faengt + 0.15, [7.8]], [j.land + 0.75, [9.4]]],
  });
  const fussR = fuss({
    start: [-2, -4, 6],
    schritte: [{ von: lauf + 0.12, bis: abdruck - 0.06, nach: [1.5, 1.9, 2], hoch: 1.2 }],
    ferse: [[0, [FLACH]], [abdruck + 0.01, [FLACH]], [ab, [64]], [j.land, [42]], [j.land + 0.11, [FLACH]]],
    luft: { j, hip, nach: [1.6, 2.6, 4], bahn: [[0.2, [0.6, -1.2, -8.9, 60]], [0.5, [0.6, -1.9, -8.4, 50]], [0.8, [0.5, -0.2, -9, 45]]] },
  });
  const fussL = fuss({
    start: [-5.4, -4.6, -8],
    schritte: [
      { von: lauf, bis: lauf + 0.22, nach: [-3.2, -1.8, -8], hoch: 1.1 },
      { von: abdruck - 0.14, bis: abdruck + 0.01, nach: [-1.5, 0, -8], hoch: 0.9 },
    ],
    ferse: [[0, [FLACH]], [abdruck + 0.01, [FLACH]], [ab, [64]], [j.land, [42]], [j.land + 0.11, [FLACH]]],
    luft: { j, hip, nach: [-1.7, 0.4, -10], bahn: [[0.2, [-0.6, -1.4, -8.9, 60]], [0.5, [-0.6, -2.2, -8.3, 50]], [0.8, [-0.5, -0.4, -9, 45]]] },
  });
  const koerper = rumpf([
    [0, [10, 0, 0, 0]], [lauf, [15, 0, 0, 0]], [abdruck, [22, 0, 0, 0]], [ab, [3, 0, 0, 0]], [c, [-2, 0, 0, 0]],
    [los, [0, 0, 0, 0]], [j.land, [8, 0, 0, 0]], [faengt, [24, 0, 0, 0]], [j.land + 0.75, [9, 0, 0, 0]],
  ]);
  const arme = zuspielArme(hip, koerper, { start: ab - 0.08, oben: c - 0.14, c, los, weit: j.land, runter: j.land + 0.7 });
  // Armschwung: beim letzten Schritt zurück, dann explosiv mit nach oben
  const mitSchwung = (S, rest) => {
    const s = S === 'R' ? 1 : -1;
    const davor = arm([
      [0, [s * 0.25, 0.35, -0.9, 5.6], [s * 0.8, -0.8, 0]],
      [lauf, [s * 0.25, 0.35, -0.9, 5.6], [s * 0.8, -0.8, 0]],
      [abdruck - 0.03, [s * 0.35, -0.65, -0.68, 6.4], [s * 0.8, -0.8, 0.3]],
      [ab - 0.04, [s * 0.3, 0.45, -0.83, 5.6], [s, -0.7, -0.2]],
      [ab + 0.05, [s * 0.15, 0.97, 0.15, 4.6], [s, -0.2, -0.5]],
    ]);
    return (t) => {
      if (t <= ab - 0.04) return davor(t);
      if (t >= c - 0.14) return rest(t);
      const u = weich((t - (ab - 0.04)) / (c - 0.14 - (ab - 0.04)));
      const von = davor(Math.min(t, ab + 0.05)), nach = rest(c - 0.14);
      const r = mix(von, nach, u);
      // über vorn nach oben, nicht quer durch den Körper
      r[1] += 0.5 * Math.sin(Math.PI * u);
      return r;
    };
  };
  const teile = { becken: hip, rumpf: koerper, fussL, fussR, armL: mitSchwung('L', arme.armL), armR: mitSchwung('R', arme.armR) };
  const bilder = backen(dauer, [ab, c, los, +j.land.toFixed(4)], teile);
  const stand = [
    ['R', 0, lauf + 0.12], ['R', abdruck - 0.06, ab], ['R', j.land + 0.005, dauer],
    ['L', 0, lauf], ['L', lauf + 0.22, abdruck - 0.14], ['L', abdruck + 0.01, ab], ['L', j.land + 0.005, dauer],
  ];
  return { bilder, c, los, j, stand };
}

// ---------------------------------------------------------------------------------------------
// Mitspieler: werfen und fangen
// ---------------------------------------------------------------------------------------------
/** Steht in leichter Schrittstellung. armZeiten: [[t, [vor, hoch (ab Boden), breit]]] für beide Hände. */
function helfer(dauer, haende, knie = [[0, [9.1]]]) {
  const hip = becken({ weg: [[0, [0, 0]]], hoehe: knie });
  const koerper = rumpf([[0, [10, 0, 0, 0]]]);
  const baue = (S) => {
    const s = S === 'R' ? 1 : -1;
    return arm(haende.map(([t, [vor, hoch, breit], ellHoch = -0.4]) =>
      [t, ...armZu(S, [s * breit, vor, hoch], hip(t), koerper(t), [s, -0.4, ellHoch])]));
  };
  return backen(dauer, haende.map((h) => h[0]), {
    becken: hip, rumpf: koerper, armL: baue('L'), armR: baue('R'),
    fussL: fuss({ start: [-1.8, 2.6, -8] }), fussR: fuss({ start: [1.8, 0.6, 8] }),
  });
}

/** Beidhändiger Zuwurf von unten, Ball verlässt die Hände bei los. */
function werfer(dauer, los) {
  return helfer(dauer, [
    [0, [3.6, 11.4, 1.15]], [los - 0.45, [3.6, 11.4, 1.15]], [los - 0.22, [3, 8.2, 1.15]], [los, [5.2, 13, 1.15]],
    [los + 0.2, [5, 17.2, 1.3]], [los + 0.7, [4.6, 14, 1.5]], [los + 1.2, [2.6, 9.6, 2.8]],
  ], [[0, [9.1]], [los - 0.45, [9.1]], [los - 0.2, [8.1]], [los + 0.15, [9.4]], [los + 0.7, [9.1]]]);
}

/** Fängt den Ball bei t an der Höhe hoch. */
function faenger(dauer, t, hoch, vor) {
  const oben = hoch > 17;
  return helfer(dauer, [
    [0, [2.8, 10.2, 2.8]], [t - 0.5, [2.8, 10.4, 2.6]], [t - 0.12, [vor, hoch, 1.15]], [t, [vor, hoch, 1.15]],
    [t + 0.25, [vor - 0.8, hoch - (oben ? 2.2 : 1.2), 1.15]], [dauer, [vor - 0.8, hoch - (oben ? 2.4 : 1.4), 1.15]],
  ], [[0, [9.1]], [t - 0.15, [9.1]], [t + 0.2, [8.5]], [t + 0.6, [9.1]]]);
}

const FANG = [-1.15, 0.35, 0.8]; // rechte Hand -> Ball beim Halten
const WURF = [-1.15, 0.4, 0.85];
const TREFF = [-0.15, 1.25, 0.5]; // Schlaghand -> Ball: Hand hinter und über dem Ball

const halten = (id, vorn, v, t, mehr = {}) => ({ t: +t.toFixed(4), an: [id, 'handR'], versatz: versatz(vorn, v), ...mehr });

/** Ballort eines Eintrags, der an einer Hand hängt (für Flugbahnen und Nachsprünge). */
function ortAn(figuren, e) {
  const f = figuren.find((x) => x.id === e.an[0]);
  const probe = technikSzene({ figuren: [f], dauer: f.bilder.at(-1).t + 1, kamera: null });
  return plus(probe.zustand(e.t).spieler[0].skelett[e.an[1]], e.versatz);
}

const PRUEF = {};
function technik(id, name, text, punkte, daten, pruef) {
  PRUEF[id] = pruef;
  return { id, name, text, punkte, szene: technikSzene(daten) };
}

// ---------------------------------------------------------------------------------------------
// 1 Angriffsanlauf
// ---------------------------------------------------------------------------------------------
function tAnlauf() {
  const k = 1, T0 = 0.5, dauer = 3.4;
  const a = angriff(T0, k, dauer);
  const vorn = eins([0.42, -0.91]);
  const ort = ortSo([24, 99], vorn, [0.3, 29]);
  const figuren = [{ id: 'A', farbe: 'wir', buchstabe: 'A', ort, vorn, bilder: a.bilder }];
  return technik('t-anlauf', 'Angriffsanlauf',
    'Der Angreifer läuft von Position 4 schräg zum Netz an: links, langer Stemmschritt rechts, linker Fuß nach, beidbeiniger Absprung und Armzug in der Luft.',
    ['Erst langsam, dann schnell: links, rechts lang, links kurz', 'Beim Stemmschritt beide Arme gestreckt weit zurück',
      'Linker Fuß setzt schräg zum Netz nach', 'Arme explosiv nach vorn oben reißen',
      'Linker Arm zeigt zum Ball, rechter Ellbogen hoch hinter den Kopf', 'Beidbeinig und weich landen, weg vom Netz bleiben'],
    {
      figuren, dauer,
      texte: [{ t: 0, text: 'Bereit' }, { t: a.g(0.06), text: '1: links' }, { t: a.g(0.45), text: '2: rechts, lang' },
        { t: a.g(0.76), text: '3: links nach' }, { t: a.ab - 0.05, text: 'Absprung' }, { t: a.ab + 0.2, text: 'Bogenspannung' },
        { t: a.treff - 0.04, text: 'Armzug' }, { t: a.j.land, text: 'Weich landen' }],
      kamera: { ziel: [18, 110, 15], breite: 50, neigung: 0.22, winkel: 1.25 },
    },
    { stand: a.stand.map(([f, von, bis]) => ({ id: 'A', fuss: f, von, bis })), spruenge: [{ id: 'A', ab: a.ab, land: a.j.land }], kontakte: [], netz: [] });
}

// ---------------------------------------------------------------------------------------------
// 2 Angriffsschlag am Boden: aus dem Stand in den Boden zum Partner
// ---------------------------------------------------------------------------------------------
function tSchlagBoden() {
  const dauer = 4.2, los = 0.95, treff = 1.57, boden = treff + 0.2, fang = boden + 0.72;
  const hip = becken({
    weg: [[0, [0.2, 0.2]], [los - 0.3, [0.2, 0.2]], [los + 0.05, [0.4, 0]], [treff - 0.2, [0.5, -0.4]],
      [treff, [0, 1.5]], [treff + 0.22, [-0.2, 2.3]], [dauer, [-0.1, 1.8]]],
    hoehe: [[0, [9.2]], [los - 0.35, [9.2]], [los - 0.18, [8.6]], [los + 0.08, [9.3]], [treff - 0.2, [8.8]],
      [treff, [9.35]], [treff + 0.25, [8.7]], [treff + 1, [9.1]]],
  });
  const fussL = fuss({ start: [-1.5, 4, -6] });
  const fussR = fuss({
    start: [2.2, -1.2, 38],
    ferse: [[0, [FLACH]], [treff - 0.2, [FLACH]], [treff, [40]], [treff + 0.2, [58]], [treff + 1, [42]]],
  });
  const koerper = rumpf([
    [0, [12, 0, 8, 12]], [los - 0.3, [12, 0, 8, 12]], [los + 0.02, [2, 0, 25, 18]], [treff - 0.24, [-9, -3, 55, 26]],
    [treff - 0.09, [-4, -5, 34, 2]], [treff, [10, -10, -10, -10]], [treff + 0.12, [27, -5, -28, -14]],
    [treff + 0.8, [18, 0, -14, -6]], [dauer, [12, 0, 0, 0]],
  ]);
  // Wurf mit links: Ball vor der Schlagschulter hoch
  const armL = arm([
    [0, [0.45, 0.88, -0.35, 5.4], [-1, -0.4, -0.4]],
    [los - 0.35, [0.45, 0.88, -0.35, 5.4], [-1, -0.4, -0.4]],
    [los - 0.18, [0.4, 0.72, -0.62, 5.8], [-1, -0.5, -0.2]],
    [los, [0.48, 0.8, 0.3, 6.5], [-1, 0, -0.5]],
    [los + 0.2, [0.28, 0.62, 0.76, 6.65], [-1, 0, -0.4]],
    [treff - 0.17, [0.15, 0.62, 0.77, 6.6], [-1, 0, -0.4]],
    [treff, [-0.2, 0.65, -0.5, 3.9], [-1, -0.4, -0.2]],
    [treff + 0.2, [-0.3, 0.35, -0.9, 4.2], [-1, -0.7, 0]],
    [dauer, [-0.2, 0.3, -0.95, 6], [-0.6, -1, 0]],
  ]);
  const armR = arm([
    [0, [-0.1, 0.82, -0.56, 4.8], [1, -0.4, -0.3]],
    [los - 0.35, [-0.1, 0.82, -0.56, 4.8], [1, -0.4, -0.3]],
    [los - 0.05, [0.25, 0.7, -0.4, 4.8], [1, -0.5, 0]],
    [los + 0.18, [0.35, 0.1, 0.55, 3.8], [1, -0.3, 0]],
    [treff - 0.23, [-0.1, -0.55, 0.65, 3.8], [0.75, -0.45, 0.35]],
    [treff - 0.09, [0.02, -0.42, 0.86, 4.6], [0.85, 0.1, 0.4]],
    [treff - 0.04, [0.08, -0.02, 1, 5.9], [0.85, 0.5, 0]],
    [treff, [0.02, 0.5, 0.86, 6.75], [1, 0, -0.1]],
    [treff + 0.05, [-0.02, 0.9, 0.4, 6.6], [1, -0.1, 0.2]],
    [treff + 0.13, [-0.25, 0.9, -0.38, 6.4], [1, -0.2, 0.2]],
    [treff + 0.28, [-0.45, 0.45, -0.77, 6.1], [1, -0.4, 0]],
    [treff + 0.9, [-0.3, 0.45, -0.85, 5.8], [1, -0.6, 0]],
    [dauer, [0.2, 0.3, -0.95, 6], [0.6, -1, 0]],
  ]);
  const vornA = [0, -1], vornM = [0, 1];
  const figuren = [
    { id: 'A', farbe: 'wir', buchstabe: 'A', ort: [45, 150], vorn: vornA, blick: 'ball', bilder: backen(dauer, [los, treff], { becken: hip, rumpf: koerper, fussL, fussR, armL, armR }) },
    { id: 'M', farbe: 'wir', buchstabe: 'M', ort: [45, 106], vorn: vornM, blick: 'ball', bilder: faenger(dauer, fang, 12.6, 4.2) },
  ];
  const wurfHand = (t) => ({ t, an: ['A', 'handL'], versatz: versatz(vornA, [0, 0.2, 1.4]) });
  const ball = [
    wurfHand(0), wurfHand(los),
    halten('A', vornA, TREFF, treff),
    { t: boden, ort: [44.6, 131, 1.2] },
    halten('M', vornM, FANG, fang),
    halten('M', vornM, FANG, dauer),
  ];
  return technik('t-schlag-boden', 'Angriffsschlag am Boden',
    'Der Angreifer wirft sich den Ball mit links an und schlägt ihn aus dem Stand in den Boden, sodass er zum Partner springt. Der Partner fängt.',
    ['Linker Fuß vorn, Anwurf vor die Schlagschulter', 'Linker Arm zeigt zum Ball, rechter Ellbogen hoch und zurück',
      'Erst die Hüfte drehen, dann die Schulter', 'Treffpunkt hoch, vor der Schulter, Arm gestreckt',
      'Handgelenk klappt über den Ball, Arm schwingt durch'],
    {
      figuren, ball, dauer,
      texte: [{ t: 0, text: 'Schrittstellung' }, { t: los - 0.25, text: 'Anwurf' }, { t: los + 0.15, text: 'Ausholen' },
        { t: treff - 0.1, text: 'Schlag' }, { t: treff + 0.25, text: 'Durchschwung' }],
      kamera: { ziel: [45, 130, 12], breite: 58, neigung: 0.18, winkel: Math.PI / 2 },
    },
    {
      stand: [['A', 'L'], ['A', 'R'], ['M', 'L'], ['M', 'R']].map(([id, f]) => ({ id, fuss: f, von: 0, bis: dauer })),
      spruenge: [], netz: [],
      kontakte: [{ t: 0, id: 'A', hand: 'handL' }, { t: los, id: 'A', hand: 'handL' }, { t: treff, id: 'A', hand: 'handR' }, { t: fang, id: 'M', hand: 'handR' }, { t: fang, id: 'M', hand: 'handL' }],
    });
}

// ---------------------------------------------------------------------------------------------
// 3 Angriffsschlag in der Luft: Pass von hinten, Zuspiel auf Position 4, Anlauf, Schlag, Landung
// ---------------------------------------------------------------------------------------------
function tSchlagLuft() {
  const dauer = 5.4, pass = 1.45;
  const z = zuspielStand({ lauf: 0.25, c: pass, dauer });
  // Der Anlauf richtet sich nach dem Pass: Treffer 1,34 s nach dem Abspiel
  const treff = z.los + 1.34;
  const probe = angriff(0, 1, 3);
  const a = angriff(+(treff - probe.treff).toFixed(4), 1, dauer);
  const vornA = eins([0.42, -0.91]), vornZ = [-1, 0];
  const figuren = [
    { id: 'A', farbe: 'wir', buchstabe: 'A', ort: ortSo([21, 98.5], vornA, [0.3, 29]), vorn: vornA, blick: 'ball', bilder: a.bilder },
    { id: 'Z', farbe: 'wir', buchstabe: 'S', ort: [52, 97], vorn: vornZ, blick: 'ball', bilder: z.bilder },
  ];
  const schlag = halten('A', vornA, TREFF, a.treff);
  const start = ortAn(figuren, schlag);
  const ziel = [start[0] + 19, 42, 1.2];
  const ball = [
    { t: 0, ort: [58, 142, 13] }, // Annahme aus dem Hinterfeld
    halten('Z', vornZ, KORB, z.c), halten('Z', vornZ, KORB, z.los),
    schlag,
    { t: a.treff + 0.34, ort: ziel },
    { t: a.treff + 0.94, ort: [ziel[0] + 8, 28, 1.2] },
    { t: a.treff + 1.3, ort: [ziel[0] + 12, 18, 1.2], gerade: true },
    { t: dauer, ort: [ziel[0] + 15, 10, 1.2] },
  ];
  return technik('t-schlag-luft', 'Angriffsschlag in der Luft',
    'Nach der Annahme aus dem Hinterfeld passt der Zuspieler hoch auf Position 4. Der Angreifer läuft an, springt und schlägt im höchsten Punkt ins Gegenfeld.',
    ['Anlauf erst starten, wenn der Pass unterwegs ist', 'Ball immer vor der Schlagschulter halten',
      'Bogenspannung: linker Arm zum Ball, rechter Ellbogen hoch', 'Hüfte dreht vor der Schulter',
      'Mit gestrecktem Arm im höchsten Punkt treffen, Handgelenk klappt', 'Beidbeinig landen, ohne Netz oder Mittellinie'],
    {
      figuren, ball, dauer,
      texte: [{ t: 0, text: 'Annahme kommt' }, { t: z.c, text: 'Hoher Pass' }, { t: a.g(0.06), text: 'Anlauf' },
        { t: a.ab - 0.05, text: 'Absprung' }, { t: a.treff - 0.08, text: 'Schlag' }, { t: a.j.land, text: 'Weich landen' }],
      kamera: { ziel: [30, 103, 21], breite: 68, neigung: 0.2, winkel: 1.05 },
    },
    {
      stand: [...a.stand.map(([f, von, bis]) => ({ id: 'A', fuss: f, von, bis })), ...z.stand.map(([f, von, bis]) => ({ id: 'Z', fuss: f, von, bis }))],
      spruenge: [{ id: 'A', ab: a.ab, land: a.j.land }],
      kontakte: [{ t: z.c, id: 'Z', hand: 'handR' }, { t: z.c, id: 'Z', hand: 'handL' },
        { t: z.los, id: 'Z', hand: 'handR' }, { t: z.los, id: 'Z', hand: 'handL' }, { t: a.treff, id: 'A', hand: 'handR' }],
      netz: [[a.treff, a.treff + 0.34]],
    });
}

// ---------------------------------------------------------------------------------------------
// 4 und 5 Zuspiel im Stand und im Sprung
// ---------------------------------------------------------------------------------------------
function zuspielSzene({ id, name, text, punkte, dauer, wurfLos, z, ziel, fang, hoehe, texte, kamera }) {
  const vornZ = [-1, 0], vornT = eins([0.52, -0.85]), vornA = [1, 0];
  const figuren = [
    { id: 'Z', farbe: 'wir', buchstabe: 'S', ort: [52, 97], vorn: vornZ, blick: 'ball', bilder: z.bilder },
    { id: 'T', farbe: 'wir', buchstabe: 'T', ort: [35, 123], vorn: vornT, blick: 'ball', bilder: werfer(dauer, wurfLos) },
    { id: 'A', farbe: 'wir', buchstabe: 'A', ort: ziel, vorn: vornA, blick: 'ball', bilder: faenger(dauer, fang, hoehe, 3.2) },
  ];
  const ball = [
    halten('T', vornT, WURF, 0), halten('T', vornT, WURF, wurfLos),
    halten('Z', vornZ, KORB, z.c), halten('Z', vornZ, KORB, z.los),
    halten('A', vornA, FANG, fang), halten('A', vornA, FANG, dauer),
  ];
  return technik(id, name, text, punkte, { figuren, ball, dauer, texte, kamera }, {
    stand: [...z.stand.map(([f, von, bis]) => ({ id: 'Z', fuss: f, von, bis })),
      ...['T', 'A'].flatMap((p) => ['L', 'R'].map((f) => ({ id: p, fuss: f, von: 0, bis: dauer })))],
    spruenge: z.j ? [{ id: 'Z', ab: z.j.ab, land: z.j.land }] : [],
    kontakte: [{ t: wurfLos, id: 'T', hand: 'handR' }, ...[z.c, z.los].flatMap((t) => ['handR', 'handL'].map((hand) => ({ t, id: 'Z', hand }))),
      { t: fang, id: 'A', hand: 'handR' }, { t: fang, id: 'A', hand: 'handL' }],
    netz: [],
  });
}

function tSet() {
  const wurfLos = 0.55, c = wurfLos + 1.25, dauer = 4.3;
  const z = zuspielStand({ lauf: wurfLos + 0.1, c, dauer });
  return zuspielSzene({
    id: 't-set', name: 'Oberes Zuspiel',
    text: 'Der Werfer wirft hoch an. Der Zuspieler geht früh unter den Ball und passt aus dem Stand hoch auf Position 4, wo der Angreifer fängt.',
    punkte: ['Früh und schnell unter den Ball laufen', 'Schrittstellung, rechter Fuß vorn',
      'Hände als Körbchen über der Stirn', 'Ball mit allen Fingern spielen, Daumen zeigen zur Stirn',
      'Aus Beinen und Armen gemeinsam strecken', 'Schultern und Hüfte zeigen zur Position 4'],
    dauer, wurfLos, z, ziel: [13, 99], fang: z.los + 1.25, hoehe: 19.5,
    texte: [{ t: 0, text: 'Anwurf' }, { t: wurfLos + 0.1, text: 'Früh unter den Ball' }, { t: c - 0.4, text: 'Körbchen' },
      { t: c + 0.08, text: 'Strecken' }, { t: c + 0.6, text: 'Zur Position 4' }],
    kamera: { ziel: [34, 104, 20.5], breite: 60, neigung: 0.18, winkel: -0.15 },
  });
}

function tJumpset() {
  const wurfLos = 0.5, dauer = 4.2;
  const probe = zuspielSprung({ lauf: 0.2, ab: 1, dauer: 3 });
  const ab = +(wurfLos + 1.22 - (probe.c - 1)).toFixed(4);
  const z = zuspielSprung({ lauf: +(ab - 0.62).toFixed(4), ab, dauer });
  return zuspielSzene({
    id: 't-jumpset', name: 'Sprungzuspiel',
    text: 'Der Werfer wirft hoch an. Der Zuspieler springt unter den Ball, spielt ihn im höchsten Punkt auf Position 4 und landet auf beiden Beinen.',
    punkte: ['Rechtzeitig unter dem Ball abspringen', 'Hände schon beim Absprung nach oben nehmen',
      'Kontakt im höchsten Punkt über der Stirn', 'Rumpf stabil, Schultern zur Position 4',
      'Aus Armen und Handgelenken durchstrecken', 'Auf beiden Beinen weich landen'],
    dauer, wurfLos, z, ziel: [13, 99], fang: z.los + 1.2, hoehe: 19.8,
    texte: [{ t: 0, text: 'Anwurf' }, { t: z.j.ab - 0.45, text: 'Unter den Ball' }, { t: z.j.ab - 0.04, text: 'Absprung' },
      { t: z.c - 0.04, text: 'Höchster Punkt' }, { t: z.j.land, text: 'Weich landen' }],
    kamera: { ziel: [34, 104, 20.5], breite: 60, neigung: 0.18, winkel: -0.15 },
  });
}

export const TECHNIKEN = [tAnlauf(), tSchlagBoden(), tSchlagLuft(), tSet(), tJumpset()];

/** Nur für Tests: Stehphasen, Sprünge, Ballkontakte und Zeiten mit Netzüberquerung je Technik. */
export const ANGRIFF_PRUEFUNG = PRUEF;
