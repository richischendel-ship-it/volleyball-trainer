// 3D-Darstellung ohne Bibliothek. Feld 90 × 180 (10 Einheiten = 1 m), Netz bei y = 90, z = Höhe.
// Hier die Haltungen, Gangarten, die Kamera, das Zeichnen und die handgebaute Szene b03.
// Die anderen Szenen bauen szenen3d.js, aufwaermen3d.js und skelett.js (Technik).

const mix = (a, b, u) => a + (b - a) * u;
const mixListe = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mal = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
const skalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const eins = (a) => mal(a, 1 / (Math.hypot(...a) || 1));
const grenze = (v) => Math.min(1, Math.max(0, v));
const klemme = (v, bis) => Math.max(-bis, Math.min(bis, v));

/* ---------- Körpermodell: Punkte als [seitlich (rechts +), nach vorn, nach oben] vom Standpunkt aus ---------- */

export const GLIEDER = { arm: 4.4, bein: 4.6 }; // Länge von Oberarm/Unterarm und Ober-/Unterschenkel

/** Gelenk zwischen a und c (Knie, Ellbogen): knickt in Richtung `wohin`, die Glieder bleiben gleich lang. */
function gelenk(a, c, laenge, wohin) {
  const weg = minus(c, a);
  const d = Math.max(0.6, Math.hypot(...weg));
  const mitte = mal(plus(a, c), 0.5);
  if (d >= 2 * laenge) return mitte;
  const richtung = mal(weg, 1 / d);
  const quer = eins(minus(wohin, mal(richtung, skalar(wohin, richtung))));
  return plus(mitte, mal(quer, Math.sqrt(laenge * laenge - (d / 2) ** 2)));
}

const knieZu = (s, huefte, fuss) => gelenk(huefte, fuss, GLIEDER.bein, [s * 0.15, 1, 0.15]);

/** Stehende Haltung als Skelett. luft = 0..1: in der Luft sind die Beine gestreckter und angewinkelt. */
function skelett({ l, r, le, re, knie: k, lehnen, beuge = [2.4, 2.2], schritt = 0 }, luft = 0) {
  const knie = k * (1 - 0.8 * luft);
  const H = [0, -knie * 0.5, 9 - knie];
  const S = [0, lehnen, 15.5 - knie];
  const sk = { H, S, K: [0, lehnen + 0.4, S[2] + 3.6], AX: [2.8, 0, 0], HX: [1.4, 0, 0], blick: [0, 1, 0], boden: 0, kreis: 0 };
  for (const [n, s, hand, ell] of [['l', -1, l, le], ['r', 1, r, re]]) {
    const schulter = [s * 2.8, lehnen, S[2]];
    const ende = [s * hand[0], lehnen + hand[1], S[2] + hand[2]];
    const wohin = minus([s * ell[0], lehnen + ell[1], S[2] + ell[2]], mal(plus(schulter, ende), 0.5));
    sk[n] = ende;
    sk[`${n}e`] = gelenk(schulter, ende, GLIEDER.arm, plus(wohin, [s * 0.05, -0.05, -0.05]));
    // Je tiefer, desto breiter der Stand
    const fuss = [s * (2.3 + 0.35 * knie), s * -0.12 * knie - s * schritt - beuge[0] * luft, beuge[1] * luft];
    sk[`${n}f`] = fuss;
    sk[`${n}k`] = knieZu(s, [s * 1.4, H[1], H[2]], fuss);
  }
  return sk;
}

// Haltung: Hände (l, r) und Ellbogen-Richtung (le, re) [seitlich nach außen, nach vorn, über der Schulter],
// knie = wie tief, lehnen = Oberkörper nach vorn (+) oder Bogenspannung nach hinten (-), beuge = Beine in der Luft [zurück, hoch]
const ellbogenNormal = (h) => [(h[0] + 3.2) / 2 + 0.8, h[1] * 0.35 - 0.8, h[2] * 0.4 - 0.6];
const pose = (l, r, knie, lehnen, le = ellbogenNormal(l), re = ellbogenNormal(r), beuge) => ({ l, r, le, re, knie, lehnen, beuge: beuge ?? [2.4, 2.2] });

/** Dreht eine liegende Haltung um 90 Grad: was zur rechten Seite zeigte, zeigt dann nach vorn. */
function laengs(teile) {
  return Object.fromEntries(Object.entries(teile).map(([k, v]) => [k, Array.isArray(v) ? [-v[1], v[0], v[2]] : v]));
}

/** Frei gebaute Haltung (Dehnen, Boden): alle Punkte direkt, links negativ. Fehlende Knie und Ellbogen ergeben sich. */
function frei({ H, S, K, AX = [2.8, 0, 0], HX = [1.4, 0, 0], l, r, le, re, lf, rf, lk, rk, lw = [-1, -0.6, -0.3], rw = [1, -0.6, -0.3], blick = [0, 1, 0], boden = 0, kreis = 0 }) {
  const sk = { H, S, K, AX, HX, l, r, lf, rf, blick, boden, kreis };
  sk.le = le ?? gelenk(minus(S, AX), l, GLIEDER.arm, lw);
  sk.re = re ?? gelenk(plus(S, AX), r, GLIEDER.arm, rw);
  sk.lk = lk ?? knieZu(-1, minus(H, HX), lf);
  sk.rk = rk ?? knieZu(1, plus(H, HX), rf);
  const rel = (q, s) => [s * q[0], q[1] - S[1], q[2] - S[2]];
  return { l: rel(l, -1), r: rel(r, 1), le: rel(sk.le, -1), re: rel(sk.re, 1), knie: 9 - H[2], lehnen: S[1], beuge: [2.4, 2.2], sk };
}

export const POSEN = {
  bereit: pose([3, 4, -1.5], [3, 4, -1.5], 1.8, 0.7),
  tief: pose([2.5, 3.5, -3], [2.5, 3.5, -3], 3.5, 1.3),
  // Baggern: Arme gestreckt, Hände zusammen vor dem Körper
  baggern: pose([0.3, 6.6, -5.2], [0.3, 6.6, -5.2], 3.6, 1.2, [1.6, 3.2, -3.2], [1.6, 3.2, -3.2]),
  wurf: pose([1.5, 5, 4.5], [1.5, 5, 4.5], 0.5, 0),
  // Pritschen: Hände über der Stirn, Ellbogen nach außen
  zuspiel: pose([1.1, 2.2, 6.2], [1.1, 2.2, 6.2], 0.8, -0.3, [6, 2, 2], [6, 2, 2]),
  // Armschwung: tief in die Knie, beide Arme gestreckt weit nach hinten
  schwung: pose([3.6, -6.8, -4.6], [3.6, -6.8, -4.6], 4.2, 2.4, [4.2, -3.6, -1.6], [4.2, -3.6, -1.6]),
  // Absprung: beide Arme schwingen nach vorn oben
  hochschwung: pose([2.8, 4, 6.6], [3.2, 2.8, 6.8], 1.2, 0.2),
  // Bogenspannung: linker Arm zeigt zum Ball, rechter Ellbogen hoch und hinten, Hand hinter dem Kopf, Fersen nach hinten
  ausholen: pose([2, 4.8, 7.2], [2.4, -3.6, 4.2], 0, -1.8, [3, 2.4, 2.6], [7, -3.4, 2.2], [4.2, 3.2]),
  // Treffpunkt: Schlagarm gestreckt, hoch und leicht vor der Schulter, Gegenarm zieht herunter
  schlag: pose([1.2, 3.4, -2.2], [-0.6, 3, 9], 0, 0.3, [5, 1.5, -1], [3.4, 0.4, 4.4], [2.2, 1.8]),
  // Durchschwung: Schlagarm schwingt quer am Körper nach unten
  durchschwung: pose([3.4, 0.5, -5.4], [-3.6, 3.8, -4.6], 0.3, 1.8, [4.6, -1, -2.6], [1.6, 3.2, -1.6], [0.8, 1.2]),
  // Block: Arme gestreckt nach vorn oben, Hände über dem Netz
  block: pose([2.1, 5.4, 7.2], [2.1, 5.4, 7.2], 0, 0.3, [3.4, 2.4, 4], [3.4, 2.4, 4], [0.6, 0.5]),
  strecken: pose([2.5, 0.5, 8.6], [2.5, 0.5, 8.6], 0, -0.4),
  landung: pose([4.6, 4.5, -3.5], [4.6, 4.5, -3.5], 3.8, 1.6),

  // ---------- Schlag aus dem Stand: Ball links, anwerfen, Bogenspannung, Treffpunkt vor der Schlagschulter ----------
  anwurf: { ...pose([-1.2, 5.4, -1], [1.4, -1.4, 1.2], 1.4, 0.8, [1.4, 2, -3], [5, -2.4, 0]), schritt: 2.4 },
  standausholen: { ...pose([-0.6, 4.4, 6.8], [2.4, -3.6, 4.2], 0.9, -1.6, [1.8, 2.2, 2.6], [7, -3.4, 2.2]), schritt: 2.4 },
  standschlag: { ...pose([1.2, 3.4, -2.2], [-0.6, 3.2, 9], 0.3, 0.5, [5, 1.5, -1], [3.4, 0.4, 4.4]), schritt: 2.4 },
  standdurch: { ...pose([3.4, 0.5, -5.4], [-3.6, 3.8, -4.6], 1.2, 1.9, [4.6, -1, -2.6], [1.6, 3.2, -1.6]), schritt: 2.4 },

  // ---------- Aufwärmen und Dehnen ----------
  // Gesäß weit nach hinten und tief, Arme waagrecht nach vorn
  kniebeuge: frei({ H: [0, -3.4, 4.4], S: [0, 0.4, 10], K: [0, 1.2, 13.6], l: [-2.6, 9.2, 10], r: [2.6, 9.2, 10], lf: [-3.8, 0, 0], rf: [3.8, 0, 0], lk: [-4.2, 1.2, 4.2], rk: [4.2, 1.2, 4.2] }),
  // Großer Schritt nach vorn, hinteres Knie kurz über dem Boden, Hände an der Hüfte
  ausfallschritt: frei({ H: [0, -0.4, 5.6], S: [0, 0, 12.1], K: [0, 0.4, 15.7], l: [-1.9, 0, 6.4], r: [1.9, 0, 6.4], lw: [-1, -0.2, 0], rw: [1, -0.2, 0], lf: [-1.6, -7, 0.6], lk: [-1.6, -2.8, 1.9], rf: [2, 5, 0], rk: [1.8, 4.6, 4.7] }),
  // Hände unter den Schultern, Körper eine gerade Linie
  liegestuetz: frei({ H: [0, -1.6, 4.2], S: [0, 4.8, 6.2], K: [0, 8.4, 7.2], l: [-3.8, 5.6, 0.3], r: [3.8, 5.6, 0.3], lw: [-1, -0.7, 0], rw: [1, -0.7, 0], lf: [-1.5, -10.4, 0.8], rf: [1.5, -10.4, 0.8], lk: [-1.5, -6, 2.5], rk: [1.5, -6, 2.5], blick: [0, 0.6, -0.8], boden: 1 }),
  // Ellbogen unter den Schultern, Unterarme liegen am Boden
  unterarmstuetz: frei({ H: [0, -1.8, 3], S: [0, 4.6, 4.2], K: [0, 8.2, 4.8], le: [-3, 5, 0.5], re: [3, 5, 0.5], l: [-1.2, 9.4, 0.5], r: [1.2, 9.4, 0.5], lf: [-1.5, -10.6, 0.7], rf: [1.5, -10.6, 0.7], lk: [-1.5, -6.2, 1.8], rk: [1.5, -6.2, 1.8], blick: [0, 0.6, -0.8], boden: 1 }),
  // Auf dem rechten Unterarm, linker Arm nach oben. Körper in Blickrichtung, damit sich im Kreis niemand überschneidet.
  seitstuetz: frei(laengs({ H: [-1.2, 0, 3.6], HX: [0.2, 0, -1.4], S: [4.8, 0, 5.8], AX: [0.5, 0, -2.3], K: [8.4, 0, 7.2], le: [4, 0, 12.2], l: [3.8, 0, 16.4], re: [5.4, 0.2, 0.5], r: [5.6, 4.4, 0.5], lf: [-10.2, 0, 2], rf: [-9.8, 0.6, 0.6], lk: [-5.8, 0, 3.4], rk: [-5.6, 0.4, 1.4], blick: [0, 1, 0], boden: 1 })),
  // Arme waagrecht zur Seite, die Hände kreisen
  armkreisen: frei({ H: [0, 0, 9], S: [0, 0, 15.5], K: [0, 0.4, 19.1], le: [-7.2, 0, 15.5], re: [7.2, 0, 15.5], l: [-11.6, 0, 15.5], r: [11.6, 0, 15.5], lf: [-2.6, 0, 0], rf: [2.6, 0, 0], kreis: 1 }),
  // Rechter Arm gestreckt quer vor der Brust, linker Unterarm zieht ihn heran
  schulterdehnen: frei({ H: [0, 0, 9], S: [0, 0, 15.5], K: [0, 0.4, 19.1], re: [-1.4, 3.4, 14.4], r: [-6.4, 3.4, 14.2], le: [-3.8, 2.2, 10.8], l: [-1.4, 4.6, 14.6], lf: [-2.6, 0, 0], rf: [2.6, 0, 0] }),
  // Tiefer Ausfallschritt, hinteres Knie am Boden, Hüfte nach vorn, Arme hoch
  hueftbeuger: frei({ H: [0, 0.6, 3.8], S: [0, -0.4, 10.3], K: [0, -0.2, 13.9], l: [-2.6, -0.8, 19], r: [2.6, -0.8, 19], le: [-3.8, -0.6, 14.6], re: [3.8, -0.6, 14.6], lf: [-1.6, -8.2, 0.6], lk: [-1.6, -3.6, 0.6], rf: [2, 6.6, 0], rk: [1.8, 5.8, 4.6] }),
  // Rechtes Bein gestreckt vor, Ferse am Boden, Oberkörper darüber nach vorn
  beinrueckseite: frei({ H: [0, -2.6, 7.2], S: [0, 3.2, 10.1], K: [0, 6.6, 11], l: [-0.2, 3.8, 3.6], r: [2.2, 3.8, 3.6], lf: [-2.2, -3.8, 0], lk: [-2.2, -0.9, 3.7], rf: [1.8, 5.2, 0.4], rk: [1.7, 1.3, 3.8], lw: [-1, 0, 0], rw: [1, 0, 0], blick: [0, 0.8, -0.6] }),
  // Breite Grätsche, Gewicht auf dem rechten Bein, linkes Bein gestreckt
  adduktoren: frei({ H: [2.8, -1.6, 5], S: [2.2, 1.4, 11], K: [2.2, 2.2, 14.6], l: [3.6, 3.4, 5], r: [6.2, 2.8, 5.2], lf: [-7.4, 0, 0], lk: [-3, -0.6, 2.7], rf: [6.6, 0.4, 0], rk: [7, 2.4, 4.2], lw: [-1, 0, 0], rw: [1, 0, 0] }),
  // Schrittstellung, hinteres Bein gestreckt mit Ferse am Boden, Hände drücken nach vorn
  wade: frei({ H: [0, -0.6, 7.2], S: [0, 3, 12.6], K: [0, 4.4, 16], l: [-2.6, 10.6, 12.4], r: [2.6, 10.6, 12.4], lf: [-1.8, -6.8, 0], lk: [-1.7, -3.7, 3.6], rf: [1.8, 4.2, 0], rk: [1.9, 4.2, 4.5] }),
};

const PUNKTE = ['H', 'S', 'K', 'l', 'r', 'le', 're', 'lk', 'rk', 'lf', 'rf'];
const quer = ([s, v, h]) => [-s, v, h];

/** Linke und rechte Seite tauschen (zweite Seite beim Dehnen). */
function spiegelSkelett(sk) {
  const neu = { ...sk, AX: [sk.AX[0], -sk.AX[1], -sk.AX[2]], HX: [sk.HX[0], -sk.HX[1], -sk.HX[2]] };
  for (const k of ['H', 'S', 'K', 'blick']) neu[k] = quer(sk[k]);
  for (const [a, b] of [['l', 'r'], ['le', 're'], ['lk', 'rk'], ['lf', 'rf']]) { neu[a] = quer(sk[b]); neu[b] = quer(sk[a]); }
  return neu;
}
const gespiegelt = (p) => ({ ...p, l: p.r, r: p.l, le: p.re, re: p.le, sk: spiegelSkelett(p.sk ?? skelett(p)) });

// Je Spieler: [x, y, Sprunghöhe, Pose, extra?]. Blickrichtung zeigt ohne Vorgabe zum Netz.
const bild = (text, M, A, a, ball) => ({ text, spieler: { M, A, a }, ball });

export const SZENEN3D = {
  b03: (() => {
    // Zwei Läufe: Mitte schließt erst zu Außen (links), dann zu Dia (rechts, gespiegelt). Wer nicht dran ist, steht bereit.
    const ruhe = { A: [12, 98, 0, 'bereit'], a: [14, 66, 0, 'wurf'], D: [78, 98, 0, 'bereit'], b: [76, 66, 0, 'wurf'] };
    const spiegel = ([x, y, h, pose, extra]) => [90 - x, y, h, pose, ...(extra ? [extra] : [])];
    const links = (text, M, A, a, ball, mehr = {}) => ({ ...bild(text, M, A, a, ball), ...mehr });
    const L = [
      links('Angreifer wirft sich den Ball an', [48, 98, 0, 'bereit', { gang: 'kreuz' }], ruhe.A, ruhe.a, [14, 70, 20], { an: 'a' }),
      links('Mitte schließt, gemeinsam hoch', [23, 96, 9, 'block'], [13, 96, 9, 'block'], [15, 82, 9, 'ausholen'], [15.8, 85.3, 33.5], { an: 'a', hart: true, wer: 'a' }),
      links('Der Block nimmt das Feld weg', [23, 96, 0, 'tief'], [13, 96, 0, 'tief'], [15, 82, 0, 'landung'], [16, 90.5, 31], { frei: true, kurz: true }),
      links('Sauber landen, kein Netzkontakt', [24, 98, 0, 'tief'], [13, 98, 0, 'tief'], [14, 78, 0, 'bereit'], [24, 62, 2]),
    ];
    const mitDia = (b, M, A, a, ball, mehr) => ({ ...b, spieler: { M, A, a, D: ruhe.D, b: ruhe.b }, ...(ball ? { ball } : {}), ...mehr });
    const erste = L.map((b) => mitDia(b, b.spieler.M, b.spieler.A, b.spieler.a));
    const rechts = L.slice(0, 4).map((b) => ({
      ...b, text: b.text.replace('Außen', 'Dia').replace('Angreifer wirft', 'Zweiter Angreifer wirft'),
      spieler: { M: spiegel(b.spieler.M), A: ruhe.A, a: ruhe.a, D: spiegel(b.spieler.A), b: spiegel(b.spieler.a) },
      ball: [90 - b.ball[0], b.ball[1], b.ball[2]], ...(b.an ? { an: 'b' } : {}), ...(b.wer ? { wer: 'b' } : {}),
    }));
    rechts[0].spieler.M = [48, 98, 0, 'bereit', { gang: 'kreuz' }];
    const zurueck = { ...L[0], text: 'Mitte zurück, jetzt zu Dia', spieler: { M: [48, 98, 0, 'bereit'], A: ruhe.A, a: ruhe.a, D: ruhe.D, b: ruhe.b } };
    return {
      farben: { M: 'wir', A: 'wir', a: 'sie', D: 'wir', b: 'sie' },
      ruecksprung: true,
      voll: { mx: 45, my: 82, rx: 58, ry: 40 },
      bilder: [...erste, { ...zurueck, ball: [14, 70, 20], an: 'a' }, ...rechts, { ...erste[0], text: 'Zurück zum Start' }].map((b, i) => (i === 4 ? { ...b, ball: [76, 70, 20], an: 'b', spieler: { ...b.spieler, a: [14, 66, 0, 'bereit'], b: [76, 66, 0, 'wurf'] } } : b)),
    };
  })(),
};

/** Anteil von r zwischen von und bis, weich anfahrend und bremsend. */
const stueck = (r, von, bis) => { const x = grenze((r - von) / (bis - von)); return x * x * (3 - 2 * x); };
const NETZ = 90;
const SCHRITT = 12; // Länge eines Laufschritts (1,2 m)

const mischSkelett = (a, b, u) => Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k]) ? mixListe(a[k], b[k], u) : mix(a[k], b[k], u)]));

/** Wie läuft jemand von a nach b? Kurze Wege quer am Netz als Seitschritt, lange mit Blick in Laufrichtung. */
export function gangArt([x, y], [x2, y2]) {
  const dx = x2 - x, dy = y2 - y;
  const strecke = Math.hypot(dx, dy);
  const seit = Math.abs(y - NETZ) < 22 && Math.abs(y2 - NETZ) < 22 && Math.abs(dx) > 1.5 * Math.abs(dy);
  const v = y > NETZ ? -1 : 1;
  // Winkel gegenüber der Blickrichtung zum Netz; nur lange Wege drehen den Körper
  let dreh = 0;
  if (!seit && strecke > 24) {
    dreh = Math.atan2(dy, dx) - Math.atan2(v, 0);
    dreh = Math.atan2(Math.sin(dreh), Math.cos(dreh));
  }
  return { strecke, seit, dreh };
}

/* ---------- Gangarten ---------- */

// Länge eines Schritts und Tempo gegenüber dem normalen Lauf
export const GANGARTEN = {
  lauf: { schritt: SCHRITT, tempo: 1 },
  rueckwaerts: { schritt: 9, tempo: 0.6 },
  kniehebe: { schritt: 6.5, tempo: 0.5 },
  anfersen: { schritt: 7, tempo: 0.55 },
  hopser: { schritt: 13, tempo: 0.65 },
  seit: { schritt: 11, tempo: 0.6 },
  kreuz: { schritt: 12, tempo: 0.55 },
  sprint: { schritt: 17, tempo: 1.1 },
};
const VORWAERTS = ['lauf', 'kniehebe', 'anfersen', 'hopser', 'sprint']; // Blick in Laufrichtung

/** Hebt den ganzen Körper an. */
function heben(sk, um) {
  for (const k of PUNKTE) sk[k] = [sk[k][0], sk[k][1], sk[k][2] + um];
  return sk;
}

/**
 * Skelett in der Bewegung. phase wächst je Schritt um π, richtung = Seite, zu der es seitwärts geht (-1 oder 1).
 * haltung liefert die Arme, wenn jemand ohne Vorgabe seitwärts am Netz geht.
 */
export function gangSkelett(art, phase, richtung = 1, haltung = null) {
  const c = Math.cos(phase), si = Math.sin(phase);
  // Rumpf: Hüfthöhe, Vorlage, Hüfte nach hinten
  const rumpf = (hoehe, lehnen, zurueck = 0) => ({ H: [0, zurueck, hoehe], S: [0, lehnen, hoehe + 6.5], K: [0, lehnen + 0.4, hoehe + 10.1], AX: [2.8, 0, 0], HX: [1.4, 0, 0], blick: [0, 1, 0], boden: 0, kreis: 0 });
  // Arm mit angewinkeltem Ellbogen: schwung -1 = hinten, 1 = vorn
  const pendel = (sk, n, s, schwung, weit = 1) => {
    const w = schwung * weit;
    const vor = Math.max(0, w), hinter = Math.max(0, -w);
    sk[`${n}e`] = [s * 3.9, sk.S[1] + w * 3.2, sk.S[2] - 3.6 + Math.abs(w) * 1.2];
    sk[n] = [s * (3.4 - vor), sk.S[1] + w * 4.4 + 1.8, sk.S[2] - 3.4 + vor * 4 + hinter * 0.4];
  };
  const bein = (sk, n, s, fuss, knie) => {
    sk[`${n}f`] = fuss;
    sk[`${n}k`] = knie ?? knieZu(s, [s * 1.4, sk.H[1], sk.H[2]], fuss);
  };
  const je = (tu) => { tu('l', -1, phase); tu('r', 1, phase + Math.PI); };
  let sk;
  if (art === 'kniehebe') {
    // Knie bis auf Hüfthöhe, Oberkörper aufrecht, Arme gegengleich
    sk = rumpf(8.9 + 0.5 * Math.abs(c), -0.2);
    je((n, s, t) => {
      const oben = Math.max(0, Math.cos(t)) ** 1.2;
      bein(sk, n, s, mixListe([s * 2.2, 0, 0], [s * 2.3, 4.4, sk.H[2] - 4.4], oben), mixListe([s * 1.8, 0.5, sk.H[2] / 2], [s * 2.3, 4.7, sk.H[2] + 0.5], oben));
      pendel(sk, n, s, -Math.cos(t), 1.25);
    });
  } else if (art === 'anfersen') {
    sk = rumpf(8.8 + 0.5 * Math.abs(c), 1.2);
    je((n, s, t) => {
      const oben = Math.max(0, Math.cos(t)) ** 1.2;
      // Ferse seitlich neben das Gesäß, damit man sie auch von vorn sieht
      bein(sk, n, s, mixListe([s * 2.2, 0, 0], [s * 4.2, -3.4, sk.H[2] + 0.6], oben), mixListe([s * 1.8, 0.5, sk.H[2] / 2], [s * 1.7, -0.4, sk.H[2] - 4.5], oben));
      pendel(sk, n, s, -Math.cos(t), 0.6);
    });
  } else if (art === 'hopser') {
    sk = rumpf(8.9, 0.3);
    je((n, s, t) => {
      const oben = Math.max(0, Math.cos(t));
      bein(sk, n, s, mixListe([s * 2.2, -0.6, 0], [s * 2, 3, 4.2], oben), mixListe([s * 1.8, 0.2, 4.5], [s * 1.8, 4.5, 8.4], oben));
      // Große Armkreise mit gestreckten Armen, beide gleichzeitig
      const w = phase * 0.9;
      const dir = [s * 0.45, Math.sin(w) * 0.9, -Math.cos(w) * 0.9];
      const schulter = [s * 2.8, sk.S[1], sk.S[2]];
      sk[`${n}e`] = plus(schulter, mal(dir, 4.4));
      sk[n] = plus(schulter, mal(dir, 8.8));
    });
    sk = heben(sk, 3.4 * Math.abs(c));
  } else if (art === 'rueckwaerts') {
    sk = rumpf(7.6 + 0.4 * Math.abs(c), 2.2, -1.4);
    je((n, s, t) => {
      bein(sk, n, s, [s * 2.9, -Math.sin(t) * 3.8 - 1, Math.max(0, Math.cos(t)) * 2.2]);
      // Arme bleiben angewinkelt vor dem Körper
      sk[`${n}e`] = [s * 4.6, sk.S[1] + 0.6 + Math.sin(t) * 0.8, sk.S[2] - 3.4];
      sk[n] = [s * 4, sk.S[1] + 4.6 + Math.sin(t) * 1.6, sk.S[2] - 2.2];
    });
  } else if (art === 'sprint') {
    sk = rumpf(8.2 + 0.6 * Math.abs(c), 4.4, -0.6);
    je((n, s, t) => {
      bein(sk, n, s, [s * 2, Math.sin(t) * 6.2, Math.max(0, Math.cos(t)) * 4.8 + Math.max(0, -Math.sin(t)) * 1.2]);
      pendel(sk, n, s, -Math.sin(t), 1.5);
    });
  } else if (art === 'seit') {
    // Tief, Füße gehen weit auseinander und wieder zusammen
    const weit = 1.7 + 4.6 * Math.abs(si);
    sk = rumpf(7.8 - 1.4 * Math.abs(si), 1.6, -0.8);
    je((n, s) => {
      bein(sk, n, s, [s * weit, 0, Math.max(0, c * s * richtung * Math.sign(si || 1)) * 1.8]);
      sk[`${n}e`] = [s * 6.6, sk.S[1] + 0.6, sk.S[2] - 2.2];
      sk[n] = [s * 8.8, sk.S[1] + 2.6, sk.S[2] - 4];
    });
  } else if (art === 'kreuz') {
    // Das hintere Bein kreuzt abwechselnd vor und hinter dem vorderen
    sk = rumpf(8.1 + 0.3 * Math.abs(c), 0.8);
    je((n, s) => {
      const kreuzt = s === -richtung;
      const fuss = [(kreuzt ? -1 : 1) * richtung * 3.6 * c, (kreuzt ? 3.8 : -1.6) * si, kreuzt ? Math.abs(si) * 2.6 : 0];
      bein(sk, n, s, fuss);
      sk[`${n}e`] = [s * 7.2, sk.S[1], sk.S[2] - 0.2];
      sk[n] = [s * 11.4, sk.S[1], sk.S[2] - 0.4];
    });
    // Hüfte dreht mit dem kreuzenden Bein
    sk.HX = [1.4 * Math.cos(si * 0.7), -richtung * 1.4 * Math.sin(si * 0.7), 0];
  } else {
    sk = rumpf(8.6 + 0.9 * Math.abs(c), 1.8, -0.4);
    je((n, s, t) => {
      bein(sk, n, s, [s * 2.2, Math.sin(t) * 4.8, Math.max(0, Math.cos(t)) * 3.4]);
      pendel(sk, n, s, -Math.sin(t));
    });
  }
  if (art === 'seit' && haltung) {
    // Hände bleiben dort, wo die Haltung sie hat (z. B. Block am Netz)
    const arme = skelett(haltung);
    const versatz = minus(sk.S, arme.S);
    for (const k of ['l', 'r', 'le', 're']) sk[k] = plus(arme[k], versatz);
  }
  return sk;
}

/* ---------- Zeitleiste: jede Szene in echten Sekunden ----------
 * Ein Bild ist ein Zeitpunkt (Ballkontakt, Höchstpunkt eines Sprungs, Ankunft). Wie lange ein Schritt dauert,
 * ergibt sich aus Ballflug, Laufweg und Sprung. Ball, Sprünge und Läufe sind Funktionen der Sekunde und dürfen
 * über Schrittgrenzen hinaus weiterlaufen. t bleibt "Schritt + Anteil": t = k + r. */

export const G = 98; // Erdbeschleunigung: 9,8 m/s², 10 Einheiten = 1 m
export const SCHEITEL_MAX = 62; // höchster Punkt eines Ballbogens
const NETZ_FREI = 27.5; // Ballmitte über der Netzkante
const BODEN_BALL = 2; // Höhe des liegenden Balls
const TEMPO = 50; // Laufen: 5 m/s
const BESCHLEUNIGUNG = 80; // 8 m/s²
const RAMPE = 0.3; // Anteil der Laufzeit zum Anfahren und zum Bremsen
const DREHEN = 8; // höchstens rad/s
const TAKT = 1 / 30;
const KONTAKTHOEHE = { zuspiel: 28, baggern: 12, schlag: 32, ausholen: 32, block: 29 };

const kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));
const mischWinkel = (a, b, u) => a + kurz(b - a) * u;
const richtungZu = (von, nach) => Math.atan2(nach[1] - von[1], nach[0] - von[0]);
const netzWinkel = (y) => (y > NETZ ? -Math.PI / 2 : Math.PI / 2);
const flach = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Fahrkurve: gleichmäßig anfahren, laufen, bremsen. Anteil der Strecke bei u = 0..1. */
function fahrt(u) {
  const a = RAMPE, n = 2 * a * (1 - a);
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < a) return (u * u) / n;
  if (u > 1 - a) return 1 - ((1 - u) * (1 - u)) / n;
  return (u - a / 2) / (1 - a);
}
const fahrtTempo = (u) => (u <= 0 || u >= 1 ? 0 : Math.min(1, u / RAMPE, (1 - u) / RAMPE) / (1 - RAMPE));

/** Kürzeste Laufzeit in Sekunden für eine Strecke in der Gangart. */
export function laufZeit(strecke, art) {
  if (strecke < 0.5) return 0;
  const v = TEMPO * (GANGARTEN[art]?.tempo ?? 1);
  return Math.max(strecke / ((1 - RAMPE) * v), Math.sqrt(strecke / (RAMPE * (1 - RAMPE) * BESCHLEUNIGUNG)));
}

/** Wann im Schritt am Boden gelaufen wird: vor dem Absprung bzw. erst nach der Landung. */
function laufFenster(h0, h1) {
  const von = h0 >= 3, bis = h1 >= 3;
  if (von && bis) return [0.35, 0.65];
  if (bis) return [0, 0.6];
  if (von) return [0.45, 1];
  return [0, 0.94];
}

/**
 * Laufweg in einem Schritt von D Sekunden zum Anteil r: weg = Anteil der Strecke, tempo = Einheiten je Sekunde.
 * Gelaufen wird in natürlichem Tempo und rechtzeitig zum Ziel, davor wird gestanden.
 */
export function laufAnteil(r, D, strecke, h0 = 0, h1 = 0, art = 'lauf') {
  const [a, b] = laufFenster(h0, h1);
  const frei = (b - a) * D;
  const dauer = Math.min(frei, 1.35 * laufZeit(strecke, art)) || frei;
  const start = h0 >= 3 ? a * D : b * D - dauer;
  const u = (r * D - start) / dauer;
  return { weg: fahrt(u), tempo: (strecke * fahrtTempo(u)) / dauer };
}

/** Was jemand im Schritt i am Boden macht. */
export function abschnitt(szene, i, id) {
  if (i < 0 || i >= szene.bilder.length - 1) return null;
  const p = szene.bilder[i].spieler[id], q = szene.bilder[i + 1].spieler[id];
  // Wird je Bild sehr oft gefragt, deshalb gemerkt
  const alt = abschnitte.get(p);
  return alt?.q === q ? alt.w : merken(p, q);
}

const abschnitte = new WeakMap();
function merken(p, q) {
  const w = rechneAbschnitt(p, q);
  abschnitte.set(p, { q, w });
  return w;
}

function rechneAbschnitt(p, q) {
  const strecke = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const vorgabe = GANGARTEN[p[4]?.gang] ? p[4].gang : null;
  let art = vorgabe;
  if (!art) {
    const g = gangArt(p, q);
    const gegen = Math.cos(richtungZu(p, q) - netzWinkel(p[1])); // 1 = zum Netz
    art = g.seit ? 'seit' : g.dreh || strecke <= 3 ? 'lauf' : gegen < -0.7 ? 'rueckwaerts' : Math.abs(gegen) < 0.5 ? 'seit' : 'lauf';
  }
  return { strecke, winkel: richtungZu(p, q), art, vorgabe, boden: p[2] < 1 && q[2] < 1 };
}

/** Läuft die Bewegung ohne Halt von Schritt i in den nächsten weiter? Nur bei vorgegebener Gangart. */
function weiter(szene, i, id) {
  const a = abschnitt(szene, i, id), b = abschnitt(szene, i + 1, id);
  return !!a && !!b && !!a.vorgabe && a.vorgabe === b.vorgabe && a.boden && b.boden && a.strecke > 3 && b.strecke > 3 && Math.abs(kurz(b.winkel - a.winkel)) < 1.75;
}

/** Wo ist der Ball in einem Bild: bei einer Person (id), am Boden oder frei in der Luft (Blockberührung). */
function ballStand(bild) {
  const { ball } = bild;
  if (!ball) return null;
  if (bild.frei) return { frei: ball };
  let id = bild.an in bild.spieler ? bild.an : null;
  if (!id && ball[2] >= 8) {
    const nah = Object.entries(bild.spieler).map(([k, s]) => [flach(s, ball), k]).sort((a, b) => a[0] - b[0])[0];
    if (nah && nah[0] < 8) id = nah[1];
  }
  if (id) return { id, luft: bild.spieler[id][2] >= 3 };
  return ball[2] > 6 ? { frei: ball } : { boden: [ball[0], ball[1], BODEN_BALL] };
}

/** Wer in diesen Bildern den Ball bekommt, hält oder spielt */
export const ballHalter = (bilder) => [...new Set(bilder.map((b) => ballStand(b)?.id).filter(Boolean))];

/** Ort und Ballbesitz übertragen auf eine Parallelgruppe: { ids: { A: 'X1' }, sx, sy, dx, dy } */
function ortWie(p, g) {
  if (!p || !g) return p;
  return [(g.sx ? 90 - p[0] : p[0]) + (g.dx ?? 0), (g.sy ? 180 - p[1] : p[1]) + (g.dy ?? 0), p[2]];
}
function wieGruppe(stand, g) {
  if (!stand || !g) return stand;
  if (stand.id) return { ...stand, id: g.ids[stand.id] };
  return stand.boden ? { boden: ortWie(stand.boden, g) } : { frei: ortWie(stand.frei, g) };
}

/** Ungefährer Ballort eines Bildes, nur für die Zeitplanung und die Blickrichtung. */
function ungefaehr(bild, stand) {
  if (!stand) return null;
  if (!stand.id) return stand.boden ?? stand.frei;
  if (stand.luft) return bild.ball;
  const [x, y, , pose] = bild.spieler[stand.id];
  const v = y > NETZ ? -1 : 1;
  return [x, y + 4 * v, KONTAKTHOEHE[pose] ?? 19];
}

/** Flugzeit, mit der der Ball beim Netz über der Kante ist. 0 = geht ohnehin darüber. */
function netzZeit(p, q) {
  if ((p[1] - NETZ) * (q[1] - NETZ) >= 0) return 0;
  const c = (NETZ - p[1]) / (q[1] - p[1]);
  const fehlt = NETZ_FREI - (p[2] + (q[2] - p[2]) * c);
  return fehlt > 0 ? Math.sqrt((2 * fehlt) / (G * c * (1 - c))) : 0;
}
const steigZeit = (hoch, z) => Math.sqrt((2 * Math.max(0, hoch - z)) / G);
const laengsterFlug = (p, q) => steigZeit(SCHEITEL_MAX, p[2]) + steigZeit(SCHEITEL_MAX, q[2]);

/** Natürliche Flugzeit: Pässe im Bogen, geschlagene Bälle flach und schnell. */
export function flugDauer(p, q, hart = false) {
  const weit = flach(p, q);
  if (hart) return Math.max(0.22, weit / 175, netzZeit(p, q)); // 15 bis 20 m/s
  const oben = Math.min(SCHEITEL_MAX, Math.max(p[2], q[2]) + Math.min(28, 5 + weit * 0.2));
  return Math.min(laengsterFlug(p, q), Math.max(steigZeit(oben, p[2]) + steigZeit(oben, q[2]), netzZeit(p, q), 0.25));
}

/** Wurfparabel von p nach q in T Sekunden, s Sekunden nach dem Abflug. */
export function wurfOrt(p, q, T, s) {
  const u = grenze(s / T);
  return [mix(p[0], q[0], u), mix(p[1], q[1], u), mix(p[2], q[2], u) + (G / 2) * (T * u) * (T - T * u)];
}

/** Aufprall am Boden: gedämpft springen und ausrollen. v = Geschwindigkeit beim Aufprall, s Sekunden danach. */
function huepfen(ort, v, s) {
  let [x, y] = ort;
  // Nach dem Aufprall rollt er nur noch ein Stück weiter
  const bremse = Math.min(0.18, 9 / (Math.hypot(v[0], v[1]) || 1));
  let vx = v[0] * bremse, vy = v[1] * bremse, hoch = Math.min(55, Math.abs(v[2]) * 0.55), rest = s, z = BODEN_BALL;
  while (hoch > 7) {
    const T = (2 * hoch) / G;
    const d = Math.min(rest, T);
    x += vx * d; y += vy * d;
    if (rest <= T) { z += hoch * d - (G / 2) * d * d; rest = 0; break; }
    rest -= T; hoch *= 0.55; vx *= 0.6; vy *= 0.6;
  }
  x += vx * 0.35 * (1 - Math.exp(-rest / 0.35));
  y += vy * 0.35 * (1 - Math.exp(-rest / 0.35));
  // Der Ball rollt nicht unter dem Netz durch
  y = ort[1] > NETZ ? Math.max(NETZ + 2.5, y) : Math.min(NETZ - 2.5, y);
  return [x, y, z];
}

const istHalten = (a, b) => !!a?.id && a.id === b?.id && !(b.luft && !a.luft);

/** Was passiert mit dem Ball im Schritt von a nach b? */
function ballArt(a, b) {
  if (!a || !b) return a ? 'weg' : 'nichts';
  if (istHalten(a, b)) return 'halt';
  if (a.boden) return b.boden && flach(a.boden, b.boden) < 1 ? 'liegt' : 'neu';
  return 'flug';
}

const VORLAUF = 1.25; // Sekunden vom Bereitmachen bis zum Treffen beim Schlag aus dem Stand
const istStandschlag = (bild, stand) => !!stand?.id && !stand.luft && bild.spieler[stand.id][3] === 'schlag';
/** Anwurf zum eigenen Sprung: hinter der Grundlinie höher */
const eigenerWurf = (bild, id, p, q) => {
  const y = bild.spieler[id][1];
  return Math.max(y > 175 || y < 5 ? 1.15 : 0.95, flugDauer(p, q));
};

/** Dauer jedes Schritts in Sekunden. mindest = Nachforderungen aus der Prüfung der Flugbahnen. */
function dauern(szene, staende, orte, schleife, mindest) {
  const n = szene.bilder.length;
  return szene.bilder.map((a, k) => {
    if (k === n - 1) return schleife ? Math.max(0.6, mindest[k] ?? 0) : 0.8;
    const b = szene.bilder[k + 1];
    if (b.kurz) return Math.max(0.13, mindest[k] ?? 0);
    // Geschlagene Bälle bestimmen das Tempo selbst
    let D = a.dauer > 0 ? a.dauer : a.hart ? 0.2 : 0.5;
    for (const [id, s] of Object.entries(a.spieler)) {
      const q = b.spieler[id];
      const w = abschnitt(szene, k, id);
      const [von, bis] = weiter(szene, k, id) || weiter(szene, k - 1, id) ? [0, 1] : laufFenster(s[2], q[2]);
      if (w.strecke > 0.5) D = Math.max(D, laufZeit(w.strecke, w.art) / (bis - von));
      if (q[2] >= 3) D = Math.max(D, (s[2] >= 3 ? 1.1 : 0.55) + steigZeit(q[2], 0));
      if (s[2] >= 3 && w.strecke > 3) D = Math.max(D, steigZeit(s[2], 0) / 0.45);
    }
    const von = staende[k], nach = staende[k + 1];
    const art = ballArt(von, nach);
    if (art === 'neu') D = Math.max(D, 1.1);
    if (art === 'flug') {
      const p = orte[k], q = orte[k + 1];
      const eigen = von.id && von.id === nach.id;
      const t = eigen ? eigenerWurf(a, von.id, p, q) : flugDauer(p, q, !!a.hart);
      D = Math.max(D, a.frei ? 0.1 : t);
      // Schlag aus dem Stand: erst anwerfen und ausholen
      if (istStandschlag(a, von)) D = Math.max(D, t + VORLAUF + 0.05);
    }
    return Math.max(D, mindest[k] ?? 0);
  });
}

/** Wozu springt jemand? */
function sprungForm(pose) {
  if (pose === 'ausholen' || pose === 'schlag') return 'schlag';
  return pose === 'block' || pose === 'zuspiel' ? pose : 'strecken';
}

// Haltungen rund um einen Sprung: [Sekunden ab dem Höchstpunkt, Haltung]. tr = halbe Flugzeit
function sprungHaltungen(form, tr) {
  const ab = -tr, auf = tr;
  if (form === 'schlag') return [[ab - 0.2, 'schwung'], [ab + 0.06, 'hochschwung'], [-0.17, 'ausholen'], [0, 'schlag'], [0.17, 'durchschwung'], [auf + 0.1, 'landung']];
  if (form === 'block') return [[ab - 0.18, 'tief'], [-0.2, 'block'], [0.13, 'block'], [auf + 0.15, 'landung']];
  if (form === 'zuspiel') return [[ab - 0.18, 'tief'], [-0.16, 'zuspiel'], [0.05, 'zuspiel'], [0.24, 'strecken'], [auf + 0.1, 'landung']];
  return [[ab - 0.2, 'schwung'], [-0.18, 'strecken'], [0.18, 'strecken'], [auf + 0.1, 'landung']];
}

const BODENNAH = (pose) => (POSEN[pose].sk?.boden ?? 0) > 0.5;

/** Haltungen eines Spielers als Zeitpunkte { t, pose, spiegel }. */
function haltungsSpur(szene, id, T, D, abflug, ankunft, spruenge) {
  const n = szene.bilder.length;
  // Wer aus dem Stand schlägt, steht mit dem Ball bereit; Anwurf und Treffer kommen weiter unten dazu
  const schlaegtMitBall = abflug.flat().some((a) => a?.id === id && a.aufschlag);
  const bei = (k) => {
    const s = szene.bilder[k].spieler[id];
    const wartet = s[2] < 3 && (s[3] === 'schlag' || (s[3] === 'standschlag' && schlaegtMitBall));
    return { pose: wartet ? 'anwurf' : s[3], spiegel: !!s[4]?.spiegel };
  };
  let basis = [];
  for (let k = 0; k < n; k++) {
    const hier = bei(k), dann = bei((k + 1) % n);
    const ende = T[k] + D[k];
    const trans = BODENNAH(hier.pose) || BODENNAH(dann.pose) ? 0.9 : 0.45;
    const los = abflug[k]?.find((x) => x.id === id);
    const sendet = los ? los.t + 0.12 : T[k];
    const halt = Math.max(T[k], Math.min(ende - Math.min(0.22, D[k] / 2), Math.max(ende - trans, sendet)));
    basis.push({ t: T[k], ...hier }, { t: halt, ...hier });
    const an = ankunft[k]?.find((x) => x.id === id);
    if (an && an.t > halt + 0.05 && an.t < ende - 0.01) basis.push({ t: an.t, ...dann });
  }
  basis.push({ t: T[n - 1] + D[n - 1], ...bei(0) });
  // Standaufschlag: anwerfen, ausholen, treffen, durchschwingen
  for (const a of abflug.flat()) {
    if (a?.id !== id || !a.aufschlag) continue;
    basis = basis.filter((x) => x.t < a.t - VORLAUF - 0.2 || x.t > a.t + 0.45);
    basis.push({ t: a.t - VORLAUF, pose: 'anwurf' }, { t: a.t - 0.8, pose: 'anwurf' }, { t: a.t - 0.38, pose: 'standausholen' },
      { t: a.t - 0.17, pose: 'standausholen' }, { t: a.t, pose: 'standschlag' }, { t: a.t + 0.22, pose: 'standdurch' });
  }
  basis.sort((a, b) => a.t - b.t);
  const stand = (t) => [...basis].reverse().find((x) => x.t <= t) ?? basis[0];
  const spaeter = (t) => basis.find((x) => x.t >= t) ?? basis.at(-1);
  let keys = basis;
  spruenge.forEach((j, i) => {
    const davor = spruenge[i - 1], danach = spruenge[i + 1];
    const frueh = davor ? davor.t + davor.tr + 0.16 : 0;
    const start = Math.max(0, j.t - j.tr - 0.5, frueh);
    const ende = Math.min(j.t + j.tr + 0.6, danach ? danach.t - danach.tr - 0.26 : Infinity);
    const alt = stand(start), neu = spaeter(ende);
    keys = keys.filter((x) => x.t < start || x.t > ende);
    if (start > frueh || !davor) keys.push({ t: start, pose: alt.pose, spiegel: alt.spiegel });
    for (const [dt, pose] of sprungHaltungen(j.form, j.tr)) keys.push({ t: j.t + dt, pose });
    if (!danach || ende < danach.t - danach.tr - 0.27) keys.push({ t: Math.max(ende, j.t + j.tr + 0.35), pose: neu.pose, spiegel: neu.spiegel });
  });
  return keys.sort((a, b) => a.t - b.t);
}

const haltungsSkelett = (key, luft) => {
  const p = POSEN[key.pose];
  const q = key.spiegel ? gespiegelt(p) : p;
  return q.sk ?? skelett(q, luft);
};

/** Die beiden Haltungen rund um die Sekunde s und wie weit der Übergang ist. */
function haltungBei(keys, s) {
  let i = 0;
  while (i < keys.length - 2 && s >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1] ?? a;
  return { a, b, u: stueck(s, a.t, Math.max(b.t, a.t + 1e-6)) };
}

/** Welcher Schritt läuft zur Sekunde s? */
function schrittBei(zl, s) {
  let k = 0;
  while (k < zl.T.length - 1 && s >= zl.T[k + 1]) k++;
  return k;
}

/** Höhe eines Spielers: freier Fall um den Höchstpunkt jedes Sprungs. */
function hoeheBei(zl, id, s) {
  for (const j of zl.spruenge[id]) {
    const d = s - j.t;
    if (Math.abs(d) < j.tr) return j.h - (G / 2) * d * d;
  }
  return 0;
}

/** Ort und Tempo am Boden. */
function ortBei(zl, id, s, k = schrittBei(zl, s)) {
  const { szene, T, D } = zl;
  const n = szene.bilder.length;
  const p = szene.bilder[k].spieler[id], q = szene.bilder[Math.min(k + 1, n - 1)].spieler[id];
  const w = abschnitt(szene, k, id);
  const r = grenze((s - T[k]) / D[k]);
  if (!w || w.strecke < 0.01) return { x: q[0], y: q[1], weg: 0, tempo: 0, w, r };
  const s0 = weiter(szene, k - 1, id) ? 1 : 0, s1 = weiter(szene, k, id) ? 1 : 0;
  let lauf;
  if (s0 || s1) {
    // Durchlaufen ohne Anhalten an Zwischenpunkten
    const a = s0 + s1 - 2, b = 3 - 2 * s0 - s1;
    lauf = { weg: a * r ** 3 + b * r ** 2 + s0 * r, tempo: ((3 * a * r ** 2 + 2 * b * r + s0) * w.strecke) / D[k] };
  } else lauf = laufAnteil(r, D[k], w.strecke, p[2], q[2], w.art);
  return { x: mix(p[0], q[0], lauf.weg), y: mix(p[1], q[1], lauf.weg), weg: lauf.weg, tempo: lauf.tempo, w, r };
}

/** Wie stark hält jemand gerade den Ball (0..1)? Dann pendeln die Arme beim Laufen nicht. */
function haelt(zl, id, s) {
  let w = 0;
  for (const [von, bis] of zl.halten[id] ?? []) w = Math.max(w, grenze(1 - Math.max(von - s, s - bis, 0) / 0.25));
  return w;
}

const WACH = ['bereit', 'tief', 'wurf']; // in diesen Haltungen bleibt der Körper in Bewegung

/** Bereitschaft: Gewicht von Bein zu Bein, leicht federn. */
function wiegen(sk, phase, staerke) {
  // Ruhiges Wiegen: Gewicht verlagern und leicht in den Knien federn, nicht zittern
  const seit = 1.3 * Math.sin(phase) * staerke, tief = 0.45 * (1 - Math.cos(2 * phase)) * staerke;
  const arm = 0;
  const neu = { ...sk };
  for (const [namen, anteil] of [[['H', 'S', 'K', 'l', 'r', 'le', 're'], 1], [['lk', 'rk'], 0.5]]) {
    for (const k of namen) neu[k] = [sk[k][0] + seit * anteil, sk[k][1], sk[k][2] - tief * anteil];
  }
  for (const [k, vorz] of [['l', 1], ['r', -1], ['le', 0.5], ['re', -0.5]]) neu[k] = [neu[k][0], neu[k][1] + arm * vorz, neu[k][2]];
  return neu;
}

/** Eine Figur zur Sekunde s, mit Blickwinkel in Feldkoordinaten. */
function figurBei(zl, id, s, winkel = winkelBei(zl, id, s)) {
  const { szene } = zl;
  const k = schrittBei(zl, s);
  const o = ortBei(zl, id, s, k);
  const h = hoeheBei(zl, id, s);
  const { a, b, u } = haltungBei(zl.keys[id], s);
  const luft = grenze(h / 8);
  let sk = mischSkelett(haltungsSkelett(a, luft), haltungsSkelett(b, luft), u);
  const netzwinkel = netzWinkel(o.y);
  const laeuft = grenze(o.tempo / 14) * grenze(1 - h / 2);
  const art = o.w?.art ?? 'lauf';
  const phase = (zl.schritte[id][k] + (o.w ? (o.weg * o.w.strecke) / (GANGARTEN[art]?.schritt ?? SCHRITT) : 0)) * Math.PI;
  if (laeuft > 0) {
    const richtung = Math.cos(o.w.winkel - (netzwinkel + Math.PI / 2)) >= 0 ? 1 : -1;
    const gang = gangSkelett(art, phase, richtung);
    // Hände bleiben bei der Haltung: seitwärts am Netz (Block) und mit Ball
    const arme = Math.max(haelt(zl, id, s), art === 'seit' && !o.w.vorgabe ? 1 : 0);
    if (arme > 0) {
      const versatz = minus(gang.S, sk.S);
      for (const name of ['l', 'r', 'le', 're']) gang[name] = mixListe(gang[name], plus(sk[name], versatz), arme);
    }
    sk = mischSkelett(sk, gang, laeuft);
  }
  const wach = mix(WACH.includes(a.pose) ? 1 : 0, WACH.includes(b.pose) ? 1 : 0, u) * (1 - grenze(o.tempo / 6)) * grenze(1 - h);
  // Nur wer auf dem Feld spielt, wiegt sich leicht; Wartende neben dem Feld stehen völlig still
  const aufDemFeld = o.x > -2 && o.x < 92 && o.y > -2 && o.y < 182;
  if (wach > 0 && aufDemFeld) sk = wiegen(sk, (2 * Math.PI * zl.takte * s) / zl.gesamt + kennzahl(id), wach);
  if (sk.kreis > 0) {
    const w = o.r * Math.PI * 2 * Math.max(1, Math.round(zl.D[k] * 1.1));
    const kreisen = [0, Math.sin(w) * 2.2 * sk.kreis, (Math.cos(w) - 1) * 1.6 * sk.kreis];
    sk = { ...sk, l: plus(sk.l, kreisen), r: plus(sk.r, kreisen), le: plus(sk.le, mal(kreisen, 0.5)), re: plus(sk.re, mal(kreisen, 0.5)) };
  }
  const amNetzBlock = (a.pose === 'block' || b.pose === 'block') && Math.abs(o.y - NETZ) < 22;
  return {
    id, farbe: szene.dritte?.includes(id) ? 'dritte' : szene.farben[id], x: o.x, y: o.y, h, sk, dreh: kurz(winkel - netzwinkel), laeuft, amNetzBlock,
    haltung: u < 0.5 ? a.pose : b.pose, gang: { phase, staerke: laeuft, seit: art === 'seit', art },
  };
}

/** Wohin der Körper zur Sekunde s schauen möchte. */
function wunschWinkel(zl, id, s) {
  const { szene, T, D, orte } = zl;
  const n = szene.bilder.length;
  const k = schrittBei(zl, s);
  const j = Math.min(k + 1, n - 1);
  const o = ortBei(zl, id, s, k);
  const p = szene.bilder[k].spieler[id], q = szene.bilder[j].spieler[id];
  const ort = [o.x, o.y];
  const netzwinkel = netzWinkel(o.y);
  const zu = p[4]?.zu, zu2 = q[4]?.zu;
  let winkel = netzwinkel;
  const von = orte[k] ?? orte[j], nach = orte[j] ?? von;
  if (von) {
    const ball = mixListe(von, nach, grenze((s - T[k]) / D[k]));
    const naehe = Math.hypot(ball[0] - o.x, ball[1] - o.y);
    const liegt = BODENNAH(p[3]) || BODENNAH(q[3]);
    const block = (p[3] === 'block' || q[3] === 'block') && Math.abs(o.y - NETZ) < 22;
    if (!liegt) winkel += klemme(kurz(richtungZu(ort, ball) - netzwinkel), block ? 0.25 : 1.25) * grenze((naehe - 5) / 8);
  }
  if (zu || zu2) {
    const u = stueck((s - T[k]) / D[k], 0, 0.35);
    const dorthin = mixListe(zu ?? zu2, zu2 ?? zu, u);
    winkel = mischWinkel(winkel, richtungZu(ort, dorthin), mix(zu ? 1 : 0, zu2 ? 1 : 0, u));
  }
  // Beim Ballkontakt zum Partner schauen
  for (const c of zl.kontakte[id] ?? []) if (s > c.t - 0.8 && s < c.t + 0.15) winkel = c.winkel;
  const w = o.w;
  if (w && w.strecke > 3 && o.tempo > 6) {
    if (VORWAERTS.includes(w.vorgabe)) {
      let lauf = w.winkel;
      // Um Ecken weich herumdrehen
      if (weiter(szene, k - 1, id)) lauf = mischWinkel(mischWinkel(abschnitt(szene, k - 1, id).winkel, w.winkel, 0.5), lauf, stueck(o.r, 0, 0.3));
      if (weiter(szene, k, id)) lauf = mischWinkel(lauf, mischWinkel(w.winkel, abschnitt(szene, k + 1, id).winkel, 0.5), stueck(o.r, 0.7, 1));
      return lauf;
    }
    if (w.vorgabe === 'rueckwaerts') return zu ? richtungZu(ort, zu) : netzwinkel;
    if (w.vorgabe) {
      // Seitwärts: Brust quer zur Laufrichtung, möglichst zum Netz, sonst zur Feldmitte
      const seiten = [w.winkel - Math.PI / 2, w.winkel + Math.PI / 2];
      const wunsch = Math.abs(Math.cos(seiten[0] - netzwinkel)) > 0.2 ? netzwinkel : (o.x < 45 ? 0 : Math.PI);
      return zu ? richtungZu(ort, zu) : seiten.sort((x, y) => Math.cos(y - wunsch) - Math.cos(x - wunsch))[0];
    }
    // Lange Wege mit Blick in Laufrichtung, kurze mit Blick zum Netz
    const g = gangArt(p, q);
    if (!g.dreh) return netzwinkel;
    if (o.weg < 0.85) return netzwinkel + g.dreh;
  }
  return winkel;
}

/** Blickwinkel über die ganze Szene, mit begrenzter Drehgeschwindigkeit und ohne Sprung beim Neustart. */
function drehSpur(zl, id) {
  const anzahl = Math.ceil(zl.gesamt / TAKT) + 1;
  const wunsch = Array.from({ length: anzahl }, (_, i) => wunschWinkel(zl, id, Math.min(i * TAKT, zl.gesamt - 1e-6)));
  const spur = new Float64Array(anzahl);
  let w = wunsch[0];
  for (let runde = zl.schleife ? 0 : 1; runde < 2; runde++) {
    for (let i = 0; i < anzahl; i++) {
      // In der Luft kann man sich kaum drehen
      const hoechstens = hoeheBei(zl, id, i * TAKT) > 0 ? 3.5 : DREHEN;
      if (i || runde) w += klemme(kurz(wunsch[i] - w) * 0.44, hoechstens * TAKT);
      spur[i] = w;
    }
  }
  return spur;
}

function winkelBei(zl, id, s) {
  const spur = (zl.winkel[id] ??= drehSpur(zl, id));
  const x = Math.max(0, Math.min(spur.length - 1.001, s / TAKT));
  const i = Math.floor(x);
  return mischWinkel(spur[i], spur[i + 1] ?? spur[i], x - i);
}

/** Ballmitte an den Händen einer Figur: dort wird gehalten, geschlagen und gespielt. */
function anDenHaenden(zl, id, s) {
  const f = figurBei(zl, id, s);
  const { skelett: j, vorn } = gelenkeWelt(f, zl.gross);
  const g = zl.gross;
  const mitte = mixListe(j.handL, j.handR, 0.5);
  const um = (p, v, z) => [p[0] + vorn[0] * v, p[1] + vorn[1] * v, p[2] + z];
  const ansatz = (pose) => {
    if (['schlag', 'durchschwung', 'standschlag', 'standdurch'].includes(pose)) return um(j.handR, 1.2 * g, 1.7 * g);
    if (['ausholen', 'anwurf', 'standausholen'].includes(pose)) return um(j.handL, 0.4 * g, 2 * g);
    if (pose === 'zuspiel') return um(mitte, 0.4 * g, 2.4 * g);
    if (pose === 'baggern') return um(mitte, 0, 2.4 * g);
    if (pose === 'block') return um(mitte, 1.4 * g, 1.2 * g);
    if (pose === 'strecken') return um(mitte, 0, 1.8 * g);
    return um(mitte, 1.6 * g, 0.4 * g);
  };
  // Haltungen gehen fließend ineinander über, deshalb auch der Ansatzpunkt
  const { a, b, u } = haltungBei(zl.keys[id], s);
  const p = mixListe(ansatz(a.pose), ansatz(b.pose), u);
  p[2] = Math.max(BODEN_BALL, p[2]);
  return p;
}

/** Baut die Zeitleiste: Dauern, Sprünge, Haltungen, Blick und die Abschnitte des Balls. */
function bauen(szene, mindest) {
  const { bilder } = szene;
  const n = bilder.length;
  const ids = Object.keys(bilder[0].spieler);
  const staende = bilder.map(ballStand);
  const orte = bilder.map((b, k) => ungefaehr(b, staende[k]));
  const erst = bilder[0], letzt = bilder[n - 1];
  // Schließt die Wiederholung stetig? Sonst wird kurz abgeblendet
  const schleife = ids.every((id) => [0, 1, 2].every((i) => Math.abs(erst.spieler[id][i] - letzt.spieler[id][i]) < 0.5))
    && JSON.stringify(staende[0]) === JSON.stringify(staende[n - 1]);
  const D = dauern(szene, staende, orte, schleife, mindest);
  const T = [0];
  for (let k = 1; k < n; k++) T.push(T[k - 1] + D[k - 1]);
  const gesamt = T[n - 1] + D[n - 1];
  const zl = { szene, ids, staende, orte, schleife, D, T, gesamt, takte: Math.max(1, Math.round(gesamt / 2.4)), gross: figurGroesse(szene), winkel: {}, spruenge: {}, keys: {}, halten: {}, kontakte: {}, schritte: {}, ball: [], plan: [], weitere: [] };

  const abflug = [], ankunft = [];
  const halten = (id, von, bis) => { if (bis > von) (zl.halten[id] ??= []).push([von, bis]); };
  const kontakt = (id, t, k, gegen, luft) => {
    const [x, y] = bilder[k].spieler[id];
    const netzwinkel = netzWinkel(y);
    let winkel = flach([x, y], gegen) < 4 ? netzwinkel : richtungZu([x, y], gegen);
    if (luft) winkel = netzwinkel + klemme(kurz(winkel - netzwinkel), 2.4);
    (zl.kontakte[id] ??= []).push({ t, winkel, ziel: flach([x, y], gegen) < 4 ? null : [gegen[0], gegen[1], 18] });
  };
  // Die erste Runde ist der Ball der Übung, danach folgen Parallelgruppen mit eigenem Ball
  for (const gruppe of [null, ...(szene.gruppen ?? [])]) {
  const plan = gruppe ? [] : zl.plan;
  // Eine zeitversetzte Gruppe (zeit) spielt dieselben Schritte, aber später: ihr Ball folgt dem Kernbild k + zeit
  const L = Math.max(1, n - 1);
  const m = (i) => (gruppe?.zeit ? (i + gruppe.zeit) % L : i);
  for (let k = 0; k < n; k++) {
    const a = wieGruppe(staende[m(k)], gruppe), b = wieGruppe(staende[gruppe?.zeit ? m(k + 1) : (k + 1) % n], gruppe);
    const t0 = T[k], t1 = T[k] + D[k];
    const art = k === n - 1 && !schleife ? (a?.id ? 'halt' : a ? 'liegt' : 'nichts') : ballArt(a, b);
    const teil = { k, art, a, b, t0, t1 };
    if (art === 'halt') halten(a.id, t0, t1);
    if (art === 'neu') { teil.wechsel = t0 + D[k] * 0.55; if (b.id) halten(b.id, teil.wechsel, t1); }
    if (art === 'flug') {
      const p = ortWie(orte[m(k)], gruppe), q = ortWie(orte[gruppe?.zeit ? m(k + 1) : k + 1], gruppe);
      const hart = !!bilder[m(k)].hart;
      const eigen = a.id && a.id === b.id;
      const quelle = staende[m(k)];
      if (a.luft || a.frei) {
        // Aus dem Sprung oder vom Block: sofort weiter. Wer oben annimmt, bekommt ihn genau dann
        let F;
        if (b.luft || b.frei) F = D[k];
        else if (b.boden) F = Math.min(D[k], flugDauer(p, q, hart));
        else F = Math.min(D[k], hart ? flugDauer(p, q, true) : laengsterFlug(p, q));
        teil.ab = t0; teil.an = t0 + F;
      } else {
        teil.aufschlag = !eigen && istStandschlag(bilder[m(k)], quelle);
        let F;
        if (eigen) F = Math.min(D[k], eigenerWurf(bilder[k], quelle.id, p, q));
        else if (teil.aufschlag) F = Math.min(D[k] - VORLAUF, flugDauer(p, q, hart));
        else if (hart) F = Math.min(D[k], flugDauer(p, q, true));
        else F = Math.min(D[k], laengsterFlug(p, q));
        teil.an = t1; teil.ab = t1 - F;
      }
      if (a.id) {
        (abflug[k] ??= []).push({ id: a.id, t: teil.ab, aufschlag: teil.aufschlag });
        halten(a.id, t0, teil.aufschlag ? teil.ab - 0.8 : teil.ab);
        if (!eigen) kontakt(a.id, teil.ab, k, q, a.luft);
      }
      if (b.id) {
        (ankunft[k] ??= []).push({ id: b.id, t: teil.an });
        halten(b.id, teil.an, t1);
        if (!eigen) kontakt(b.id, teil.an, (k + 1) % n, p, b.luft);
      }
    }
    plan.push(teil);
  }
  if (gruppe) zl.weitere.push({ plan, ball: [] });
  }

  for (const id of ids) {
    const spruenge = [];
    bilder.forEach((b, k) => {
      const h = b.spieler[id][2];
      // Im ersten und letzten Bild springt niemand: dort beginnt die Wiederholung
      if (h < 3 || k === 0 || k === n - 1 || (b.kurz && bilder[k - 1].spieler[id][2] >= 3)) return;
      const form = sprungForm(b.spieler[id][3]);
      // Der Block springt einen Moment nach dem Angreifer ab
      const spaeter = form === 'block' && staende[k]?.luft && staende[k].id !== id ? 0.08 : 0;
      spruenge.push({ t: T[k] + spaeter, h, tr: steigZeit(h, 0), form });
    });
    zl.spruenge[id] = spruenge;
    zl.keys[id] = haltungsSpur(szene, id, T, D, abflug, ankunft, spruenge);
    // Schritte hängen an der Strecke, nicht an der Uhr: wer steht, steht still
    let summe = 0;
    zl.schritte[id] = bilder.map((_, k) => {
      const bisher = summe;
      const w = abschnitt(szene, k, id);
      if (w) summe += w.strecke / (GANGARTEN[w.art]?.schritt ?? SCHRITT);
      return bisher;
    });
  }
  ballAbschnitte(zl, zl.plan, zl.ball);
  for (const w of zl.weitere) ballAbschnitte(zl, w.plan, w.ball);
  for (const paar of szene.nebenpaare ?? []) zl.weitere.push({ plan: [], ball: nebenBall(zl, paar) });
  return zl;
}

/** Nebenübung am Rand: zwei pritschen sich einen eigenen Ball zu, eine ganze Zahl Pässe je Schleife. */
function nebenBall(zl, paar) {
  const m = Math.max(2, 2 * Math.round(zl.gesamt / 2.2));
  const T = zl.gesamt / m;
  const wann = (i) => (i + 0.5) * T;
  // Beim Aufschlagwurf wirft und fängt eine Person selbst, sonst geht der Ball hin und her
  const wurf = paar.art === 'wurf';
  const dran = (i) => (wurf ? 0 : i % 2);
  const [vorher, treffen, danach] = { baggern: ['tief', 'baggern', 'bereit'], abwehr: ['tief', 'baggern', 'tief'], wurf: ['anwurf', 'anwurf', 'strecken'] }[paar.art] ?? ['bereit', 'zuspiel', 'strecken'];
  paar.forEach((id, wer) => {
    const keys = [{ t: 0, pose: 'bereit' }];
    for (let i = 0; i < m; i++) {
      // Beim Selberwerfen schaut die zweite Person zu und macht die Bewegung versetzt mit
      if (wurf ? wer && i % 2 === 0 : dran(i) !== wer) continue;
      for (const [dt, pose] of [[-0.45, 'bereit'], [-0.2, vorher], [-0.04, treffen], [0.08, treffen], [0.28, danach], [0.5, 'bereit']]) keys.push({ t: wann(i) + dt * Math.min(1, T), pose });
    }
    keys.push({ t: zl.gesamt, pose: 'bereit' });
    zl.keys[id] = keys.sort((a, b) => a.t - b.t);
  });
  const orte = Array.from({ length: m }, (_, i) => anDenHaenden(zl, paar[dran(i)], wann(i)));
  return orte.flatMap((p, i) => {
    const q = orte[(i + 1) % m], von = wann(i), bis = von + T;
    const teil = (a, z, versatz) => ({ art: 'flug', von: a, bis: z, flug: 0, p, q, ort: (s) => wurfOrt(p, q, T, s + versatz - von) });
    return bis <= zl.gesamt ? [teil(von, bis, 0)] : [teil(von, zl.gesamt, 0), teil(0, bis - zl.gesamt, zl.gesamt)];
  }).sort((a, b) => a.von - b.von);
}

const ANWURF = 5; // so weit steigt der Ball über den Treffpunkt

/** Aus dem Plan werden lückenlose Abschnitte: in der Hand, im Flug, am Boden. */
function ballAbschnitte(zl, plan, liste) {
  let aufprall = null; // so ist der Ball zuletzt am Boden angekommen
  const dazu = (art, von, bis, ort, mehr) => { if (bis > von + 1e-9) liste.push({ art, von, bis, ort, flug: 0, ...mehr }); };
  const inHand = (id) => (s) => anDenHaenden(zl, id, s);
  const amBoden = (ort) => {
    const auf = aufprall && flach(aufprall.ort, ort) < 1 ? aufprall : null;
    return auf ? (s) => huepfen(ort, auf.v, s - auf.t) : () => ort;
  };
  const fliegen = (von, bis, p, q) => {
    const T = bis - von;
    dazu('flug', von, bis, (s) => wurfOrt(p, q, T, s - von), { flug: Math.hypot(...minus(q, p)), p, q });
  };
  for (const teil of plan) {
    const { art, a, b, t0, t1 } = teil;
    if (art === 'halt') dazu('hand', t0, t1, inHand(a.id), { id: a.id });
    else if (art === 'weg') dazu(a.id ? 'hand' : 'boden', t0, t1, a.id ? inHand(a.id) : amBoden(a.boden ?? a.frei), { id: a.id });
    else if (art === 'liegt') dazu('boden', t0, t1, amBoden(a.boden));
    else if (art === 'neu') {
      // Der alte Ball springt aus, der nächste kommt aus dem Ballwagen
      const w = teil.wechsel;
      dazu('boden', t0, w, amBoden(a.boden), { blendeAus: 0.25 });
      dazu(b.id ? 'hand' : 'boden', w, t1, b.id ? inHand(b.id) : () => b.boden ?? b.frei, { blendeEin: 0.25, id: b.id });
    } else if (art === 'flug') {
      const { ab, an } = teil;
      const ziel = b.id ? anDenHaenden(zl, b.id, an) : (b.boden ?? b.frei);
      let p;
      if (teil.aufschlag) {
        // Kleiner Anwurf: aus der linken Hand etwa einen halben Meter über den Treffpunkt und genau in den Schlag
        p = anDenHaenden(zl, a.id, ab);
        let los = ab - 0.8;
        for (let i = 0; i < 2; i++) {
          const z = anDenHaenden(zl, a.id, los)[2];
          los = Math.max(t0, ab - steigZeit(p[2] + ANWURF, z) - steigZeit(p[2] + ANWURF, p[2]));
        }
        const von = anDenHaenden(zl, a.id, los);
        dazu('hand', t0, los, inHand(a.id), { id: a.id });
        fliegen(los, ab, von, p);
      } else {
        p = a.id ? anDenHaenden(zl, a.id, ab) : a.frei;
        if (a.id) dazu('hand', t0, ab, inHand(a.id), { id: a.id });
        else dazu('block', t0, ab, () => p);
      }
      Object.assign(teil, { p, q: ziel });
      fliegen(ab, an, p, ziel);
      if (b.boden) {
        const F = an - ab;
        aufprall = { ort: b.boden, t: an, v: [(ziel[0] - p[0]) / F, (ziel[1] - p[1]) / F, (ziel[2] - p[2]) / F - (G / 2) * F] };
        dazu('boden', an, t1, amBoden(b.boden));
      } else if (b.id) dazu('hand', an, t1, inHand(b.id), { id: b.id });
      else dazu('block', an, t1, () => ziel);
    }
  }
}

/** Trifft eine Flugbahn einen Unbeteiligten oder das Netz? Dann braucht der Schritt mehr Zeit. */
function nachbessern(zl, mindest) {
  let neu = false;
  for (const teil of zl.plan) {
    if (teil.art !== 'flug' || teil.a.frei) continue;
    const { k, p, q, ab, an } = teil;
    const F = an - ab;
    const braucht = netzZeit(p, q);
    let schlecht = braucht > F + 0.005;
    for (let i = 1; i < 20 && !schlecht && !teil.a.luft; i++) {
      const s = (F * i) / 20;
      const o = wurfOrt(p, q, F, s);
      schlecht = zl.ids.some((id) => {
        if (id === teil.a.id || id === teil.b.id) return false;
        const f = ortBei(zl, id, ab + s);
        return Math.hypot(o[0] - f.x, o[1] - f.y) < 4.5 && o[2] < 23 * zl.gross + hoeheBei(zl, id, ab + s);
      });
    }
    if (!schlecht) continue;
    const mehr = Math.min(laengsterFlug(p, q), Math.max(braucht + 0.02, teil.a.luft ? 0 : F * 1.2)) + (teil.aufschlag ? VORLAUF : 0);
    if (mehr > zl.D[k] + 0.01) { mindest[k] = mehr; neu = true; }
  }
  return neu;
}

const zeitleisten = new WeakMap();

/** Zeitleiste einer Szene: T = Startsekunde je Bild, D = Dauer je Schritt, ball = Abschnitte des Balls. */
export function zeitleiste(szene) {
  let zl = zeitleisten.get(szene);
  if (zl) return zl;
  const mindest = [];
  zl = bauen(szene, mindest);
  for (let i = 0; i < 4 && nachbessern(zl, mindest); i++) zl = bauen(szene, mindest);
  zeitleisten.set(szene, zl);
  return zl;
}

/** Wie lange der laufende Schritt in Sekunden dauert. */
export function schrittSekunden(szene, t) {
  if (szene.technik) return 1; // dort zählt t in Sekunden
  const n = szene.bilder.length;
  return zeitleiste(szene).D[Math.floor(((t % n) + n) % n)];
}

/**
 * Zustand zum Zeitpunkt t (in Schritten, läuft endlos).
 * deckkraft = Sichtbarkeit des Balls, blende = Sichtbarkeit des Bilds (nur wo die Wiederholung nicht stetig schließt).
 * Technik-Szenen (skelett.js) liefern ihren Zustand selbst, dort ist t in Sekunden.
 */
export function zustand3d(szene, t, nurOrte = false) {
  if (szene.technik) return szene.zustand(t);
  const zl = zeitleiste(szene);
  const n = szene.bilder.length;
  const z = ((t % n) + n) % n;
  const k = Math.floor(z);
  const r = z - k;
  const s = Math.min(zl.T[k] + r * zl.D[k], zl.gesamt - 1e-6);
  let ball = null, ballArtJetzt = null, deckkraft = 1, weg = 0;
  for (const a of zl.ball) {
    if (s >= a.bis) { weg += a.flug; continue; }
    if (s < a.von - 1e-6) break;
    ball = a.ort(s);
    ballArtJetzt = a.art;
    if (a.flug) weg += a.flug * grenze((s - a.von) / (a.bis - a.von));
    if (a.blendeAus) deckkraft = grenze((a.bis - s) / a.blendeAus);
    if (a.blendeEin) deckkraft = grenze((s - a.von) / a.blendeEin);
    break;
  }
  const spieler = zl.ids.map((id) => {
    // nurOrte spart die Haltungen, wenn nur Standorte und Ball gebraucht werden (Verteilen)
    if (nurOrte) { const { x, y } = ortBei(zl, id, s); return { id, x, y, h: hoeheBei(zl, id, s) }; }
    const f = figurBei(zl, id, s);
    const zu = szene.bilder[k].spieler[id][4]?.zu ?? szene.bilder[Math.min(k + 1, n - 1)].spieler[id][4]?.zu;
    f.blick = zu ? [zu[0], zu[1], 18] : ball;
    // Kurz vor und nach dem Ballkontakt schaut die Figur dorthin, wohin der Ball geht
    const kontakt = (zl.kontakte[id] ?? []).find((c) => c.ziel && s > c.t - 0.3 && s < c.t + 0.25);
    if (kontakt) f.blick = kontakt.ziel;
    return f;
  });
  const blende = zl.schleife ? 1 : grenze(Math.min(s, zl.gesamt - s) / 0.35);
  const weitereBaelle = zl.weitere.flatMap(({ ball: liste }) => {
    const a = liste.find((x) => s >= x.von - 1e-6 && s < x.bis);
    if (!a) return [];
    return [{ ort: a.ort(s), deckkraft: a.blendeAus ? grenze((a.bis - s) / a.blendeAus) : a.blendeEin ? grenze((s - a.von) / a.blendeEin) : 1 }];
  });
  return { weitereBaelle, spieler, ball, ballArt: ballArtJetzt, deckkraft, blende, sekunde: s, dreh: weg / 6, text: szene.bilder[r < 0.5 ? k : Math.min(k + 1, n - 1)].text };
}

/** Wege im kommenden Schritt, für Spieler am Boden, für den Ball in der Luft. */
export function wege3d(szene, t) {
  if (szene.technik) return [];
  const n = szene.bilder.length;
  const k = Math.floor(((t % n) + n) % n);
  if (k >= n - (szene.ruecksprung ? 2 : 1)) return [];
  const a = szene.bilder[k], b = szene.bilder[k + 1];
  const liste = Object.entries(a.spieler).map(([id, [x, y]]) => ({ von: [x, y, 0], nach: [b.spieler[id][0], b.spieler[id][1], 0], farbe: szene.farben[id] }));
  if (a.ball) liste.push({ von: a.ball, nach: b.ball, farbe: 'ball' });
  return liste.filter((w) => Math.hypot(...w.nach.map((v, i) => v - w.von[i])) > 5);
}

const istKamera = (v) => !!v?.ziel;
const neigungVon = (voll) => (istKamera(voll) ? voll.neigung ?? 0.4 : voll ? 0.66 : 0.34);

/**
 * Perspektive: Die Kamera kreist um das Feld. Gibt Bildschirmpunkt, Maßstab und Tiefe zurück.
 * voll = ganzes Feld im Bild, sonst nah am Netz (Doppelblock),
 * oder eine Nahaufnahme { ziel: [x,y,z], breite: sichtbare Breite in Feldeinheiten, neigung }.
 */
export function projizieren([x, y, z], winkel, breite, hoehe, voll = false) {
  const nahauf = istKamera(voll);
  const aus = voll?.mx === undefined ? { mx: 45, my: 90, rx: 62, ry: 108 } : voll;
  const [mx, my, mz] = nahauf ? voll.ziel : [voll ? aus.mx : 22, voll ? aus.my : 90, 14];
  const dx = x - mx, dy = y - my, dz = z - mz;
  const cos = Math.cos(winkel), sin = Math.sin(winkel);
  const quer = dx * cos - dy * sin;
  const nah = dx * sin + dy * cos;
  const neigung = neigungVon(voll);
  const abstand = nahauf ? 260 + voll.breite : voll ? 420 : 250;
  const tiefe = Math.max(30, abstand - (nah * Math.cos(neigung) + dz * Math.sin(neigung)));
  const oben = dz * Math.cos(neigung) - nah * Math.sin(neigung);
  let zoom = breite * 2.7;
  if (nahauf) zoom = (Math.min(breite, hoehe) / voll.breite) * abstand;
  else if (voll) {
    // So groß wie möglich, dass das gedrehte Feld in Breite und Höhe passt
    const halbBreit = Math.abs(cos) * aus.rx + Math.abs(sin) * aus.ry;
    const halbHoch = (Math.abs(cos) * aus.ry + Math.abs(sin) * aus.rx) * Math.sin(neigung) + 26;
    zoom = Math.min((breite * 0.47) / halbBreit, (hoehe * 0.45) / halbHoch) * abstand * 1.12;
  }
  const s = zoom / tiefe;
  return { x: breite / 2 + quer * s, y: hoehe * (nahauf ? 0.5 : voll ? 0.53 : 0.52) - oben * s, s, tiefe };
}

// Ball in Molten-Farben, selbst gezeichnet: weißer Grund, geschwungene Felder in Grün und Rot
export const BALL = { grund: '#f6f5f0', felder: ['#17874b', '#d52f27', '#17874b'] };

/** Volleyball mit drei geschwungenen Bahnen aus je zwei Streifen, dreht sich mit dem Flug. */
export function zeichneBall(c, x, y, radius, drehung) {
  const { grund, felder } = BALL;
  c.save();
  c.translate(x, y);
  c.beginPath(); c.arc(0, 0, radius, 0, 7); c.fillStyle = grund; c.fill();
  c.clip();
  c.rotate(drehung);
  c.scale(radius, radius);
  c.lineCap = 'butt';
  const bogen = (hoehe, dicke, farbe) => {
    c.beginPath();
    c.moveTo(-0.62, hoehe + 0.72);
    c.bezierCurveTo(-0.5, hoehe, 0.25, hoehe - 0.22, 1.15, hoehe + 0.12);
    c.strokeStyle = farbe;
    c.lineWidth = dicke;
    c.stroke();
  };
  felder.forEach((farbe) => {
    c.rotate((2 * Math.PI) / felder.length);
    bogen(-0.5, 0.24, farbe);
    bogen(-0.22, 0.17, farbe);
    bogen(-0.355, 0.045, '#00000077'); // Nähte
    bogen(-0.07, 0.045, '#00000055');
  });
  c.restore();
  // Schatten am Rand, damit der Ball rund wirkt
  const licht = c.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
  licht.addColorStop(0, '#ffffff33');
  licht.addColorStop(0.65, '#ffffff00');
  licht.addColorStop(1, '#00000066');
  c.beginPath(); c.arc(x, y, radius, 0, 7); c.fillStyle = licht; c.fill();
  c.strokeStyle = '#14365c'; c.lineWidth = radius * 0.1; c.stroke();
}

/* ---------- Figuren zeichnen ---------- */

const KONTUR = '#26160c';
const FARBEN = { wir: ['#ffef08', '#fff9a8'], sie: ['#e8321f', '#ff8a7a'], dritte: ['#f4a000', '#ffd27a'] };
// Vereinstrikot (Südring): wir schwarz mit roten Details, die Gegenseite hell, Libero mit Kontrastfarbe, Zuwerfer im blauen Shirt
export const TRIKOTS = {
  wir: { trikot: '#18181d', akzent: '#e0261c', streifen: '#8f939b', zahl: '#ff3b2f', rand: '#3a0b08', hose: '#18181d', struempfe: '#18181d', schuhe: '#ffffff' },
  sie: { trikot: '#eef0f2', akzent: '#d8241a', streifen: '#b9bec6', zahl: '#c4170d', rand: '#ffffff', hose: '#8e150d', struempfe: '#eef0f2', schuhe: '#ffffff' },
  liberoWir: { trikot: '#d8241a', akzent: '#18181d', streifen: '#7e1a14', zahl: '#ffffff', rand: '#18181d', hose: '#18181d', struempfe: '#18181d', schuhe: '#ffffff' },
  dritte: { trikot: '#f4b400', akzent: '#18181d', streifen: '#c98f00', zahl: '#18181d', rand: '#5a3d00', hose: '#18181d', struempfe: '#f4b400', schuhe: '#ffffff' },
  liberoSie: { trikot: '#8f959e', akzent: '#d8241a', streifen: '#c9cdd3', zahl: '#6e0b05', rand: '#eef0f2', hose: '#8e150d', struempfe: '#eef0f2', schuhe: '#ffffff' },
  trainer: { trikot: '#1f56c4', hose: '#26262c', struempfe: '#26262c', schuhe: '#ffffff' },
};

/** Was jemand trägt, nach Mannschaft und Positionsbuchstabe. */
export function kleidung(farbe, rolle) {
  if (rolle === 'T') return TRIKOTS.trainer;
  if (farbe === 'dritte') return TRIKOTS.dritte; // drittes Team beim 6 gegen 6 zu dritt: goldgelb mit schwarzen Details
  const sie = farbe === 'sie';
  if (rolle === 'L') return sie ? TRIKOTS.liberoSie : TRIKOTS.liberoWir;
  return sie ? TRIKOTS.sie : TRIKOTS.wir;
}

/** Feste Nummer je Figur, 1 bis 30. */
export const trikotNummer = (id) => (kennzahl(id) % 30) + 1;
const HAUT = ['#f4cba6', '#eab98f', '#d49a6e'];
const HAARE = ['#2a180d', '#51301a', '#8a5322', '#17110d'];
const kreis = (x, y, rx, ry) => Array.from({ length: 13 }, (_, i) => [x + rx * Math.cos((i * Math.PI) / 6), y + ry * Math.sin((i * Math.PI) / 6), 0]);
const kennzahl = (id) => [...String(id)].reduce((n, z) => (n * 31 + z.charCodeAt(0)) % 997, 7);

/** Figurengröße: in der Gesamtansicht größer. Bei vollen Gruppen ohne Schläge etwas kleiner, damit nichts verklumpt. */
export function figurGroesse(szene) {
  if (szene.technik || !szene.voll) return 1;
  // Bei Schlägen muss die Hand zum Treffpunkt des Balls passen
  if (szene.bilder.some((b) => b.hart)) return 1.3;
  return 1.3 - 0.2 * grenze((Object.keys(szene.bilder[0].spieler).length - 8) / 8);
}

/** Gelenke einer Posen-Figur in Feldkoordinaten, mit denselben Namen wie in skelett.js. Nichts liegt unter dem Boden. */
export function gelenkeWelt(f, gross = 1) {
  const v = f.y > NETZ ? -1 : 1; // Richtung zum Netz
  const cos = Math.cos(f.dreh), sin = Math.sin(f.dreh);
  // seite > 0 ist die rechte Körperseite, für beide Mannschaften
  const dreh = ([seite, vorn, hoch]) => {
    const lx = -v * seite * gross, ly = vorn * v * gross;
    return [lx * cos - ly * sin, lx * sin + ly * cos, hoch * gross];
  };
  const o = (q) => { const [x, y, z] = dreh(q); return [f.x + x, f.y + y, Math.max(0.35, f.h + z)]; };
  const { sk } = f;
  const fussSpitze = sk.boden > 0.5 ? [0, 0.5, -0.6] : [0, 1.7, -0.1];
  const skelett = { becken: o(sk.H), brust: o(sk.S), kopf: o(sk.K) };
  for (const [S, n, s] of [['L', 'l', -1], ['R', 'r', 1]]) {
    Object.assign(skelett, {
      [`schulter${S}`]: o(plus(sk.S, mal(sk.AX, s))), [`ellbogen${S}`]: o(sk[`${n}e`]), [`hand${S}`]: o(sk[n]),
      [`huefte${S}`]: o(plus(sk.H, mal(sk.HX, s))), [`knie${S}`]: o(sk[`${n}k`]), [`fuss${S}`]: o(sk[`${n}f`]),
      [`zehe${S}`]: o(plus(sk[`${n}f`], fussSpitze)),
    });
  }
  const vorn = mal(dreh([0, 1, 0]), 1 / gross);
  return { skelett, vorn, blickRichtung: eins(dreh(sk.blick)) };
}

/** Wohin das Gesicht zeigt: zum Ziel, aber nie weiter als etwa 80° vom Körper weg. */
export function kopfRichtung(kopf, ziel, vorn, sonst = vorn) {
  const d = eins(ziel ? minus(ziel, kopf) : sonst);
  const koerper = Math.atan2(vorn[1], vorn[0]);
  const flach = Math.hypot(d[0], d[1]);
  // Liegt das Ziel fast senkrecht darüber, dreht sich der Kopf kaum zur Seite
  const w = koerper + klemme(kurz(Math.atan2(d[1], d[0]) - koerper), 1.4) * grenze((flach - 0.15) * 2);
  const hoch = klemme(Math.asin(klemme(d[2], 1)), 0.95);
  return [Math.cos(w) * Math.cos(hoch), Math.sin(w) * Math.cos(hoch), Math.sin(hoch)];
}

/** Verjüngtes Glied zwischen zwei Bildschirmpunkten. */
function kapsel(c, a, b, ra, rb, farbe) {
  c.fillStyle = farbe;
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d > 0.01) {
    const nx = -dy / d, ny = dx / d;
    c.beginPath();
    c.moveTo(a.x + nx * ra, a.y + ny * ra);
    c.lineTo(b.x + nx * rb, b.y + ny * rb);
    c.lineTo(b.x - nx * rb, b.y - ny * rb);
    c.lineTo(a.x - nx * ra, a.y - ny * ra);
    c.closePath();
    c.fill();
  }
  for (const [q, radius] of [[a, ra], [b, rb]]) { c.beginPath(); c.arc(q.x, q.y, radius, 0, 7); c.fill(); }
}

/** Konvexe Hülle von Bildschirmpunkten. */
function huelle(punkte) {
  const s = [...punkte].sort((a, b) => a.x - b.x || a.y - b.y);
  const dreht = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const halb = (liste) => {
    const h = [];
    for (const q of liste) { while (h.length > 1 && dreht(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); }
    return h.slice(0, -1);
  };
  return [...halb(s), ...halb(s.reverse())];
}

/**
 * Rumpf mit Volumen: Hals und Trikot. Alles zum Trikot (Farben, später Nummer und Wappen) passiert hier.
 * j = Gelenke in Feldkoordinaten, st = { c, p, dick }.
 */
function zeichneRumpf(st, j, kleid, haut, nummer, achsen) {
  const { c, p, dick } = st;
  const mitte = p(mixListe(j.becken, j.brust, 0.6));
  const s = mitte.s * dick;
  const kante = Math.max(1, 0.24 * s);
  const ecken = huelle([
    mixListe(j.schulterL, j.brust, 0.16), mixListe(j.schulterR, j.brust, 0.16), j.brust,
    mixListe(j.huefteL, j.brust, 0.14), mixListe(j.huefteR, j.brust, 0.14),
  ].map(p));
  const form = (dicke, farbe) => {
    c.beginPath();
    ecken.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q.x, q.y));
    c.closePath();
    c.strokeStyle = farbe; c.lineWidth = dicke; c.stroke();
    c.fillStyle = farbe; c.fill();
  };
  // Hals
  const unten = p(j.brust), oben = p(mixListe(j.brust, j.kopf, 0.75));
  kapsel(c, unten, oben, 0.75 * s + kante, 0.65 * s + kante, KONTUR);
  kapsel(c, unten, oben, 0.75 * s, 0.65 * s, haut);
  // Trikot
  form(1.9 * s + 2 * kante, KONTUR);
  form(1.9 * s, kleid.trikot);
  if (kleid.akzent) zeichneTrikot(st, j, kleid, nummer, achsen, ecken, 0.95 * s);
  // Hose um die Hüfte
  const l = p(mixListe(j.huefteL, j.becken, 0.1)), r = p(mixListe(j.huefteR, j.becken, 0.1));
  kapsel(c, l, r, 1.15 * s + kante, 1.15 * s + kante, KONTUR);
  kapsel(c, l, r, 1.15 * s, 1.15 * s, kleid.hose);
}

/**
 * Aufdruck des Vereinstrikots auf dem Rumpf. Alles liegt auf der Brust- oder Rückenfläche und dreht sich mit.
 * Je kleiner die Figur, desto weniger Einzelheiten.
 */
function zeichneTrikot({ c, p, dick, breite = 720 }, j, kleid, nummer, achsen, ecken, polster) {
  const hoch = minus(j.brust, j.becken);
  const quer = mal(minus(j.schulterR, j.schulterL), 0.5);
  const kreuz = [quer[1] * hoch[2] - quer[2] * hoch[1], quer[2] * hoch[0] - quer[0] * hoch[2], quer[0] * hoch[1] - quer[1] * hoch[0]];
  const vorn = eins(kreuz);
  const sicht = skalar(vorn, achsen[2]); // > 0: wir sehen die Brust, < 0: den Rücken
  const seite = sicht >= 0 ? 1 : -1;
  const tief = 0.55 * Math.hypot(...quer);
  // Punkt auf der zugewandten Fläche: a = -1 bis 1 quer (rechts am Körper positiv), h = 0 Hüfte bis 1 Brust
  const ort = (a, h) => p(plus(plus(j.becken, mal(hoch, h)), plus(mal(quer, a), mal(vorn, seite * tief))));
  const pfad = (punkte) => {
    c.beginPath();
    punkte.forEach(([a, h], i) => { const q = ort(a, h); c[i ? 'lineTo' : 'moveTo'](q.x, q.y); });
  };
  const flaeche = (punkte, farbe) => { pfad(punkte); c.closePath(); c.fillStyle = farbe; c.fill(); };
  const oben = p(j.brust), unten = p(j.becken);
  const gross = Math.hypot(oben.x - unten.x, oben.y - unten.y) / breite;
  const linie = Math.max(1, 0.34 * dick * oben.s);
  c.save();
  // Nur auf dem Rumpf malen
  const mx = ecken.reduce((n, q) => n + q.x, 0) / ecken.length, my = ecken.reduce((n, q) => n + q.y, 0) / ecken.length;
  c.beginPath();
  ecken.forEach((q, i) => {
    const d = Math.hypot(q.x - mx, q.y - my) || 1;
    c[i ? 'lineTo' : 'moveTo'](q.x + ((q.x - mx) / d) * polster, q.y + ((q.y - my) / d) * polster);
  });
  c.closePath();
  c.clip();
  if (Math.abs(sicht) > 0.12 && gross > 1 / 34) {
    // Graue schräge Streifen über die Brust, rote Zacken an den unteren Seiten
    for (const [h, dicke] of [[0.66, 0.07], [0.82, 0.045]]) flaeche([[-1.3, h - 0.17], [1.3, h + 0.13], [1.3, h + 0.13 + dicke], [-1.3, h - 0.17 + dicke]], kleid.streifen);
    for (const s of [-1, 1]) {
      flaeche([[s * 1.3, 0.62], [s * 0.42, 0.24], [s * 1.3, 0.3]], kleid.akzent);
      flaeche([[s * 1.3, 0.28], [s * 0.4, -0.04], [s * 1.3, 0]], kleid.akzent);
    }
  }
  // Roter Rundkragen und Schulterkanten
  c.strokeStyle = kleid.akzent; c.lineWidth = linie;
  pfad([[-0.46, 1.1], [-0.24, 0.99], [0, seite > 0 ? 0.93 : 1.02], [0.24, 0.99], [0.46, 1.1]]);
  c.stroke();
  for (const s of [-1, 1]) { pfad([[s * 0.46, 1.1], [s * 1.1, 0.98]]); c.stroke(); }
  if (Math.abs(sicht) > 0.3 && gross > 1 / 60) {
    // Große Nummer: eigene Achsen auf der Fläche, damit sie sich mitdreht
    const h = seite > 0 ? 0.47 : 0.56;
    const m = ort(0, h), r = ort(-seite * 0.5, h), o = ort(0, h + 0.25);
    const xx = (r.x - m.x) * 2, xy = (r.y - m.y) * 2, yx = (m.x - o.x) * 4, yy = (m.y - o.y) * 4;
    c.save();
    c.transform(xx / 100, xy / 100, yx / 100, yy / 100, m.x, m.y);
    c.font = `900 ${seite > 0 ? 54 : 70}px Montserrat, "Segoe UI", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 7; c.strokeStyle = kleid.rand; c.strokeText(String(nummer), 0, 0);
    c.fillStyle = kleid.zahl; c.fillText(String(nummer), 0, 0);
    c.restore();
  }
  // Vereinswappen auf der linken Brust, nur von vorn und nur wenn man es erkennen kann
  if (sicht > 0.3 && gross > 1 / 18) {
    const wappen = (g) => [[-0.5 - 0.2 * g, 0.84 + 0.1 * g], [-0.5 + 0.2 * g, 0.84 + 0.1 * g], [-0.5 + 0.2 * g, 0.83], [-0.5, 0.84 - 0.13 * g], [-0.5 - 0.2 * g, 0.83]];
    flaeche(wappen(1.25), '#111111');
    flaeche(wappen(1), '#f4c81f');
    flaeche([[-0.68, 0.93], [-0.32, 0.93], [-0.32, 0.885], [-0.68, 0.885]], '#c8190f');
    flaeche([[-0.53, 0.87], [-0.47, 0.87], [-0.47, 0.76], [-0.53, 0.76]], '#111111');
    flaeche([[-0.6, 0.845], [-0.4, 0.845], [-0.4, 0.81], [-0.6, 0.81]], '#111111');
  }
  c.restore();
}

/**
 * Kopf mit Haaren und Gesicht. d = Blickrichtung, achsen = Bildschirmachsen der Kamera.
 * Von hinten sieht man nur Haare, von vorn Augen, Nase und Mund.
 */
function zeichneKopf({ c, p }, kopf, radius, d, achsen, haut, haar) {
  const m = p(kopf);
  const R = radius * m.s;
  const [rechts, hoch, zurKamera] = achsen;
  const inKamera = (n) => [skalar(n, rechts), skalar(n, hoch), skalar(n, zurKamera)];
  const bild = ([a, b], weit = 1) => [m.x + a * R * weit, m.y - b * R * weit];
  const seite = eins([d[1], -d[0], 0]);
  const oben = eins(minus([0, 0, 1], mal(d, d[2])));
  const stelle = (s, h) => inKamera(eins(plus(d, plus(mal(seite, s), mal(oben, h)))));
  const nase = stelle(0, -0.12);
  const zeigeNase = () => {
    // Von der Seite ragt die Nase aus dem Kopf, von vorn ist sie nur ein kleiner Schatten
    const [x, y] = bild(nase, 1.06);
    const seitlich = nase[2] < 0.55;
    c.beginPath(); c.arc(x, y, R * (seitlich ? 0.18 : 0.11), 0, 7); c.fillStyle = seitlich ? haut : '#00000033'; c.fill();
    if (seitlich) { c.strokeStyle = KONTUR; c.lineWidth = Math.max(0.8, R * 0.08); c.stroke(); }
  };
  if (nase[2] < 0) zeigeNase();
  c.beginPath(); c.arc(m.x, m.y, R, 0, 7); c.fillStyle = haut; c.fill();
  c.strokeStyle = KONTUR; c.lineWidth = Math.max(1.6, R * 0.22); c.stroke();
  c.beginPath(); c.arc(m.x, m.y, R, 0, 7); c.fill();

  // Haare: eine Kappe oben und hinten
  const [hx, hy, hz] = inKamera(eins(plus(mal(d, -1), mal(oben, 0.86))));
  const SCHWELLE = 0.07;
  const flach = Math.hypot(hx, hy);
  const richtung = Math.atan2(hy, hx);
  // Wo auf dem Strahl vom Bildmittelpunkt des Kopfs die Haargrenze liegt
  const grenzeBei = (k, innenHaar) => {
    let von = 0, bis = 1;
    for (let i = 0; i < 9; i++) {
      const q = (von + bis) / 2;
      if ((q * k + Math.sqrt(1 - q * q) * hz > SCHWELLE) === innenHaar) von = q; else bis = q;
    }
    return (von + bis) / 2;
  };
  const strahl = (w, q) => bild([Math.cos(w) * q, Math.sin(w) * q]);
  const punkte = [];
  if (hz > SCHWELLE) {
    for (let i = 0; i < 30; i++) {
      const w = (i / 30) * 2 * Math.PI, k = Math.cos(w - richtung) * flach;
      punkte.push(strahl(w, k >= SCHWELLE ? 1 : grenzeBei(k, true)));
    }
  } else if (flach > SCHWELLE) {
    const halb = Math.acos(SCHWELLE / flach);
    const winkel = Array.from({ length: 19 }, (_, i) => richtung - halb + (i / 18) * 2 * halb);
    for (const w of winkel) punkte.push(strahl(w, 1));
    for (const w of winkel.reverse()) punkte.push(strahl(w, grenzeBei(Math.cos(w - richtung) * flach, false)));
  }
  if (punkte.length) {
    c.beginPath();
    punkte.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
    c.closePath(); c.fillStyle = haar; c.fill();
  }

  // Augen und Mund nur auf der zugewandten Seite
  for (const s of [-0.44, 0.44]) {
    const n = stelle(s, 0.13);
    if (n[2] < 0.15) continue;
    const [x, y] = bild(n, 0.97);
    const eng = Math.max(0.4, n[2]);
    c.beginPath(); c.ellipse(x, y, R * 0.24 * eng, R * 0.26, 0, 0, 7); c.fillStyle = '#ffffff'; c.fill();
    const [px, py] = bild(stelle(s * 0.95, 0.12), 0.99);
    c.beginPath(); c.ellipse(px, py, R * 0.15 * eng, R * 0.17, 0, 0, 7); c.fillStyle = '#111'; c.fill();
  }
  const mund = [[-0.36, -0.3], [-0.16, -0.43], [0.16, -0.43], [0.36, -0.3]].map(([s, h]) => stelle(s, h)).filter((n) => n[2] > 0.15);
  if (mund.length > 1) {
    c.beginPath();
    mund.forEach((n, i) => c[i ? 'lineTo' : 'moveTo'](...bild(n, 0.97)));
    c.strokeStyle = '#7c1f16'; c.lineWidth = Math.max(1, R * 0.14); c.stroke();
  }
  if (nase[2] >= 0) zeigeNase();
}

/**
 * Eine Figur aus Gelenken in Feldkoordinaten, zerlegt in Teile mit Kameratiefe.
 * f = { id, farbe, skelett }, dick = Stärke der Glieder, kopf = Kopfradius, gesicht = Blickrichtung.
 */
function figurTeile(st, f, gesicht, achsen) {
  const { c, p, dick } = st;
  const j = f.skelett;
  const kleid = kleidung(f.farbe, f.rolle);
  const zahl = kennzahl(f.id);
  const haut = HAUT[zahl % HAUT.length], haar = HAARE[(zahl >> 2) % HAARE.length];
  const teile = [];
  const teil = (punkte, malen, vorrang = 0) => teile.push({
    tiefe: punkte.reduce((n, q) => n + p(q).tiefe, 0) / punkte.length + vorrang,
    y: punkte.reduce((n, q) => n + q[1], 0) / punkte.length,
    malen,
  });
  // Stücke eines Glieds: [von, bis, Radius von, Radius bis, Farbe]. Erst alle Ränder, dann alle Flächen: keine Nähte.
  const glied = (stuecke) => () => {
    for (const rand of [true, false]) {
      for (const [a, b, ra, rb, farbe] of stuecke) {
        const A = p(a), B = p(b);
        const plusA = rand ? Math.max(1, 0.24 * dick * A.s) : 0, plusB = rand ? Math.max(1, 0.24 * dick * B.s) : 0;
        kapsel(c, A, B, ra * dick * A.s + plusA, rb * dick * B.s + plusB, rand ? KONTUR : farbe);
      }
    }
  };
  // Liegen beide Teile eines Glieds ähnlich tief, werden sie in einem Zug gemalt
  const paar = (punkte1, teil1, punkte2, teil2, vorrang) => {
    const mittel = (q) => q.reduce((n, x) => n + p(x).tiefe, 0) / q.length;
    if (Math.abs(mittel(punkte1) - mittel(punkte2)) < 2.2 * dick) teil([...punkte1, ...punkte2], glied([...teil1, ...teil2]), vorrang);
    else { teil(punkte1, glied(teil1), vorrang); teil(punkte2, glied(teil2), vorrang); }
  };
  for (const S of ['L', 'R']) {
    const huefte = j[`huefte${S}`], knie = j[`knie${S}`], fuss = j[`fuss${S}`], zehe = j[`zehe${S}`];
    paar(
      [huefte, knie], [[huefte, knie, 1.15, 0.82, haut], [huefte, mixListe(huefte, knie, 0.68), 1.22, 1.06, kleid.hose]],
      [knie, fuss], [[knie, fuss, 0.86, 0.55, haut], [mixListe(knie, fuss, 0.3), fuss, 0.82, 0.58, kleid.struempfe], [fuss, zehe, 0.74, 0.62, kleid.schuhe]],
      0.5,
    );
    const schulter = j[`schulter${S}`], ellbogen = j[`ellbogen${S}`], hand = j[`hand${S}`];
    const finger = plus(hand, mal(eins(minus(hand, ellbogen)), 0.75 * dick));
    paar(
      [schulter, ellbogen], [[schulter, ellbogen, 0.86, 0.64, haut], [schulter, mixListe(schulter, ellbogen, 0.62), 0.96, 0.82, kleid.trikot],
        // Ärmelbündchen
        ...(kleid.akzent ? [[mixListe(schulter, ellbogen, 0.5), mixListe(schulter, ellbogen, 0.62), 0.86, 0.82, kleid.akzent]] : [])],
      [ellbogen, hand], [[ellbogen, hand, 0.66, 0.46, haut], [hand, finger, 0.72, 0.58, haut]],
      0,
    );
  }
  teil([j.becken, j.brust], () => zeichneRumpf(st, j, kleid, haut, trikotNummer(f.id), achsen));
  teil([j.kopf], () => zeichneKopf(st, j.kopf, st.kopf, gesicht, achsen, haut, haar), -0.6 * dick);
  return teile;
}

/** Schatten am Boden entlang der Füße und des Körpers: länglich unter Liegenden, schwächer je höher der Sprung. */
function zeichneSchatten({ c, p, dick }, j) {
  const boden = ([x, y]) => [x, y, 0];
  const fuesse = mixListe(j.fussL, j.fussR, 0.5);
  const luft = grenze(Math.min(j.fussL[2], j.fussR[2]) / 9);
  const liegt = Math.hypot(j.kopf[0] - fuesse[0], j.kopf[1] - fuesse[1]) > 10 * dick;
  const weg = liegt ? [fuesse, j.becken, j.kopf] : [j.fussL, j.becken, j.fussR];
  c.beginPath();
  weg.forEach((q, i) => { const s = p(boden(q)); c[i ? 'lineTo' : 'moveTo'](s.x, s.y); });
  c.strokeStyle = `rgba(0,0,0,${0.24 - 0.1 * luft})`;
  c.lineWidth = (liegt ? 3.6 : 4.8 - 1.8 * luft) * dick * p(boden(j.becken)).s;
  c.stroke();
}

/**
 * Buchstabe einer Figur im Bild k. Bei ausgeschriebenen Wechseln wandert er mit der Aufgabe,
 * und S steht nur bei jemandem, der gerade auf dem Feld ist.
 */
export function buchstabe(szene, id, k, namen = {}, x = 45) {
  let wer = id;
  const runde = szene.runde?.[k] ?? 0;
  for (const ring of (runde ? szene.ringe : null) ?? []) {
    const i = ring.indexOf(id);
    if (i >= 0) wer = ring[(i + runde) % ring.length];
  }
  const roh = namen[wer] ?? szene.rollen?.[wer];
  const name = roh === 'Z' ? 'S' : roh;
  return name === 'S' && (x < 0 || x > 90) ? undefined : name;
}

/** Buchstaben, die über den Köpfen schweben. Sie weichen einander und den Gesichtern aus. */
export function schilderOrte(figuren, breite, hoehe) {
  const belegt = figuren.map((f) => ({ x: f.kopf.x, y: f.kopf.y, b: f.kopf.r * 2, h: f.kopf.r * 2 }));
  const frei = (q) => q.x - q.b / 2 >= 2 && q.x + q.b / 2 <= breite - 2 && q.y - q.h / 2 >= 2 && q.y + q.h / 2 <= hoehe - 2
    && !belegt.some((o) => Math.abs(o.x - q.x) < (o.b + q.b) / 2 && Math.abs(o.y - q.y) < (o.h + q.h) / 2);
  // Von oben nach unten, damit die oberen zuerst nach oben ausweichen können
  return figuren.filter((f) => f.name && f.kopf.x > 0 && f.kopf.x < breite && f.kopf.y > 0 && f.kopf.y < hoehe).sort((a, b) => a.kopf.y - b.kopf.y || a.kopf.x - b.kopf.x).map((f) => {
    const start = { x: Math.max(f.b / 2 + 2, Math.min(breite - f.b / 2 - 2, f.kopf.x)), y: Math.max(f.h / 2 + 2, f.kopf.y - f.kopf.r - f.h * 0.75), b: f.b, h: f.h };
    let ort = frei(start) ? start : null;
    // In wachsenden Ringen suchen, nach oben bevorzugt
    for (let ring = 1; ring <= 8 && !ort; ring++) {
      for (const w of [-90, -55, -125, -20, -160, 20, 160, 90]) {
        const q = { ...start, x: start.x + Math.cos((w * Math.PI) / 180) * ring * f.h * 0.65, y: start.y + Math.sin((w * Math.PI) / 180) * ring * f.h * 0.65 };
        if (frei(q)) { ort = q; break; }
      }
    }
    ort ??= start;
    belegt.push(ort);
    return { ...f, ort, versetzt: Math.hypot(ort.x - start.x, ort.y - start.y) > 2 };
  });
}

/** Zeichnet ein Bild auf die Leinwand. */
export function zeichne3d(leinwand, szene, t, winkel, warte = null, namen = {}) {
  const c = leinwand.getContext('2d');
  const B = leinwand.width, H = leinwand.height;
  const kamera = szene.technik ? szene.kamera : null;
  const blickwinkel = winkel ?? kamera?.winkel ?? 0;
  const ansicht = istKamera(kamera) ? kamera : szene.voll;
  const p = (punkt) => projizieren(punkt, blickwinkel, B, H, ansicht);
  const gross = figurGroesse(szene);
  const z = zustand3d(szene, t);
  const viele = z.spieler.length > 8;
  // Strichstärke: in Nahaufnahmen wachsen Linien mit
  const strich = (teiler, einheiten) => (kamera ? Math.max(B / teiler, einheiten * p(kamera.ziel).s) : B / teiler);
  const pfad = (punkte) => {
    c.beginPath();
    punkte.forEach((q, i) => { const s = p(q); c[i ? 'lineTo' : 'moveTo'](s.x, s.y); });
  };
  const flaeche = (punkte, farbe) => { pfad(punkte); c.closePath(); c.fillStyle = farbe; c.fill(); };
  const linie = (punkte, farbe, dicke) => { pfad(punkte); c.strokeStyle = farbe; c.lineWidth = dicke; c.stroke(); };
  const rechteck = (y1, y2, x1 = 0, x2 = 90) => [[x1, y1, 0], [x2, y1, 0], [x2, y2, 0], [x1, y2, 0]];

  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.fillStyle = '#141416';
  c.fillRect(0, 0, B, H);
  // Kariertes Gitter wie auf einer Taktiktafel
  c.strokeStyle = '#ffffff12';
  c.lineWidth = 1;
  for (let i = 0; i <= B; i += B / 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); }
  for (let i = 0; i <= H; i += B / 14) { c.beginPath(); c.moveTo(0, i); c.lineTo(B, i); c.stroke(); }

  // In Nahaufnahmen liegt um das Feld die Freizone
  if (kamera) flaeche(rechteck(-40, 220, -35, 125), '#275568');
  flaeche(rechteck(0, 60), '#f2a088');
  flaeche(rechteck(60, 120), '#d9603a');
  flaeche(rechteck(120, 180), '#f2a088');
  for (const y of [0, 60, 90, 120, 180]) linie([[0, y, 0], [90, y, 0]], '#fff', strich(300, 0.5));
  for (const x of [0, 90]) linie([[x, 0, 0], [x, 180, 0]], '#fff', strich(300, 0.5));

  for (const [x, y] of szene.matten ?? []) flaeche(rechteck(y - 6, y + 6, x - 9, x + 9), '#2f6fb5');

  // Warteplätze neben dem Feld
  if (warte) {
    c.setLineDash([B / 100, B / 130]);
    warte.punkte.slice(0, warte.anzahl).forEach(([x, y]) => linie(kreis(x, y, 5, 5), '#fff', B / 280));
    c.setLineDash([]);
  }

  // Pfeile für den nächsten Schritt, bei vielen Spielern zurückhaltender
  for (const w of wege3d(szene, t)) {
    c.globalAlpha = viele && w.farbe !== 'ball' ? 0.45 : 1;
    const farbe = w.farbe === 'ball' ? '#fff' : FARBEN[w.farbe][0];
    c.setLineDash([B / 70, B / 90]);
    linie([w.von, w.nach], farbe, B / 190);
    c.setLineDash([]);
    const a = p(w.von), e = p(w.nach);
    const r = Math.atan2(e.y - a.y, e.x - a.x), g = B / 40;
    c.beginPath();
    c.moveTo(e.x, e.y);
    c.lineTo(e.x - g * Math.cos(r - 0.45), e.y - g * Math.sin(r - 0.45));
    c.lineTo(e.x - g * Math.cos(r + 0.45), e.y - g * Math.sin(r + 0.45));
    c.closePath();
    c.fillStyle = farbe;
    c.fill();
  }
  c.globalAlpha = 1;

  const netz = () => {
    for (let x = 0; x <= 90; x += 3) linie([[x, 90, 14], [x, 90, 24]], '#ffffff55', strich(720, 0.08));
    for (let h = 14; h <= 24; h += 2.5) linie([[0, 90, h], [90, 90, h]], '#ffffff55', strich(720, 0.08));
    linie([[0, 90, 24], [90, 90, 24]], '#fff', strich(130, 0.7));
    for (const x of [-4, 94]) linie([[x, 90, 0], [x, 90, 26]], '#cfd2d8', strich(110, 0.9));
    for (const x of [0, 90]) linie([[x, 90, 24], [x, 90, 34]], '#e8321f', strich(200, 0.35));
  };

  // Alle Figuren auf dieselbe Form bringen: Gelenke in Feldkoordinaten und Blickrichtung
  const neigung = neigungVon(ansicht);
  const cos = Math.cos(blickwinkel), sin = Math.sin(blickwinkel);
  const achsen = [
    [cos, -sin, 0],
    [-sin * Math.sin(neigung), -cos * Math.sin(neigung), Math.cos(neigung)],
    [sin * Math.cos(neigung), cos * Math.cos(neigung), Math.sin(neigung)],
  ];
  const st = { c, p, breite: Math.min(B, H), dick: szene.technik ? 1 : 1.1 * gross, kopf: szene.technik ? 1.55 : 2.3 * gross };
  const figuren = z.spieler.map((f) => {
    if (f.skelett) return { ...f, gesicht: kopfRichtung(f.skelett.kopf, f.blick, f.vorn) };
    const { skelett: j, vorn, blickRichtung } = gelenkeWelt(f, gross);
    // Beim Laufen und am Boden schaut man nach vorn, sonst zum Ball oder Zielpunkt
    const ziel = f.laeuft < 0.5 && f.sk.boden < 0.5 ? f.blick : null;
    return { ...f, skelett: j, gesicht: kopfRichtung(j.kopf, ziel, vorn, blickRichtung) };
  });

  figuren.forEach((f) => zeichneSchatten(st, f.skelett));

  const bildJetzt = szene.technik ? 0 : Math.floor(((t % szene.bilder.length) + szene.bilder.length) % szene.bilder.length);
  for (const f of figuren) f.rolle = buchstabe(szene, f.id, bildJetzt, namen, f.x);
  const dinge = figuren.flatMap((f) => figurTeile(st, { ...f, rolle: f.rolle ?? f.buchstabe }, f.gesicht, achsen));
  // Fahrtstreifen hinter Sprintern
  for (const f of figuren) {
    if (f.gang?.art !== 'sprint' || f.laeuft <= 0.5) continue;
    const { becken, brust, schulterL, schulterR } = f.skelett;
    const hinten = mal([Math.cos(Math.atan2(f.y > NETZ ? -1 : 1, 0) + f.dreh), Math.sin(Math.atan2(f.y > NETZ ? -1 : 1, 0) + f.dreh), 0], -1);
    const streifen = [[schulterL, 8], [schulterR, 10], [[becken[0], becken[1], becken[2] / 2], 7]];
    dinge.push({
      tiefe: p(brust).tiefe + 1, y: f.y,
      malen: () => streifen.forEach(([q, lang]) => linie([plus(q, mal(hinten, 4 * gross)), plus(q, mal(hinten, (4 + lang) * gross))], '#ffffffaa', 0.45 * gross * p(q).s)),
    });
  }
  const baelle = [...(z.ball ? [{ ort: z.ball, deckkraft: z.deckkraft ?? 1 }] : []), ...(z.weitereBaelle ?? [])];
  for (const { ort, deckkraft: sicht } of baelle) {
    const radius = szene.technik ? 1.3 : 2.7;
    const [x, y] = ort;
    c.globalAlpha = sicht;
    flaeche(kreis(x, y, radius * 0.9, radius * 0.6), '#00000066');
    c.globalAlpha = 1;
    const s = p(ort);
    dinge.push({ tiefe: s.tiefe, y, malen: () => { c.globalAlpha = sicht; zeichneBall(c, s.x, s.y, radius * s.s, z.dreh); c.globalAlpha = 1; } });
  }

  // Von hinten nach vorn: erst die Seite hinter dem Netz, dann das Netz, dann die Seite davor
  const kameraUnten = Math.cos(blickwinkel) >= 0;
  dinge.sort((a, b) => b.tiefe - a.tiefe);
  const davor = (d) => (d.y > NETZ) === kameraUnten;
  dinge.filter((d) => !davor(d)).forEach((d) => d.malen());
  netz();
  dinge.filter(davor).forEach((d) => d.malen());

  // Positionsbuchstaben über den Köpfen, immer im Vordergrund, nur wo es einen Namen gibt
  const mass = Math.min(B, H); // Schilder passen auch ins Querformat
  const mitName = figuren.map((f) => ({ ...f, name: f.rolle ?? undefined }));
  const radius = mass / (mitName.filter((f) => f.name).length > 8 ? 40 : 32);
  c.font = `800 ${Math.round(radius * 1.35)}px Montserrat, "Segoe UI", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const orte = schilderOrte(mitName.map((f) => {
    const k = p(f.skelett.kopf);
    return { id: f.id, farbe: f.farbe, name: f.name, kopf: { x: k.x, y: k.y, r: st.kopf * k.s }, h: radius * 2, b: f.name ? Math.max(radius * 2, c.measureText(f.name).width + radius) : 0 };
  }), B, H);
  for (const s of orte) {
    const farbe = (FARBEN[s.farbe] ?? FARBEN.wir)[0];
    if (s.versetzt) {
      c.strokeStyle = farbe; c.lineWidth = Math.max(1, B / 360);
      c.beginPath(); c.moveTo(s.ort.x, s.ort.y); c.lineTo(s.kopf.x, s.kopf.y - s.kopf.r); c.stroke();
    }
    const innen = s.ort.b - 2 * radius;
    c.beginPath();
    c.arc(s.ort.x - innen / 2, s.ort.y, radius * 0.92, Math.PI / 2, Math.PI * 1.5);
    c.arc(s.ort.x + innen / 2, s.ort.y, radius * 0.92, -Math.PI / 2, Math.PI / 2);
    c.closePath();
    c.fillStyle = '#101014'; c.fill();
    c.strokeStyle = farbe; c.lineWidth = radius * 0.18; c.stroke();
    c.fillStyle = '#fff';
    c.fillText(s.name, s.ort.x, s.ort.y + radius * 0.08);
  }

  // Wo die Wiederholung nicht stetig schließt, wird kurz abgeblendet
  if (z.blende < 1) {
    c.globalAlpha = 1 - z.blende;
    c.fillStyle = '#141416';
    c.fillRect(0, 0, B, H);
    c.globalAlpha = 1;
  }

  c.textBaseline = 'alphabetic';
  c.fillStyle = '#fff';
  c.font = `800 ${Math.round(B / 22)}px Montserrat, "Segoe UI", sans-serif`;
  c.textAlign = 'center';
  c.fillText((z.text ?? '').toUpperCase(), B / 2, B / 10, B * 0.94);
}
