// Technik-Animationen Annahme und Abwehr: Annahme unten (Bagger), Annahme oben, einarmig, Dive.
// Jede Figur wird aus Spuren (Stützstellen je Körperteil) berechnet und dicht abgetastet.
// Lokale Orte wie in skelett.js: [seite (+ = rechts), vorn, hoch].

import { STAND, G, MASSE, skelettLokal, welt, kurve, technikSzene } from './skelett.js';

const TAKT = 0.02; // Abstand der Zwischenbilder in Sekunden

const plus = (a, b) => a.map((v, i) => v + b[i]);
const minus = (a, b) => a.map((v, i) => v - b[i]);
const mal = (a, f) => a.map((v) => v * f);
const punkt = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const eins = (a) => mal(a, 1 / (Math.hypot(...a) || 1));
const misch = (a, b, w) => a.map((v, i) => v + (b[i] - v) * w);
const rund = (t) => Math.round(t * 1000) / 1000;
const ARM = MASSE.oberarm + MASSE.unterarm - 0.01; // gestreckter Arm

/** Wert einer Spur [[t, wert], ...] zur Zeit t, weich und ohne Überschwingen. */
function wert(spur, t) {
  const zeiten = spur.map((s) => s[0]);
  return Array.isArray(spur[0][1])
    ? spur[0][1].map((_, i) => kurve(zeiten, spur.map((s) => s[1][i]), t))
    : kurve(zeiten, spur.map((s) => s[1]), t);
}

/**
 * Schritte eines Fußes: [von, bis, ziel, hub] nacheinander. Zwischen den Schritten steht der Fuß still.
 * Erst abheben, dann nach vorn, am Ende von oben aufsetzen.
 */
function tritte(start, liste) {
  const spur = [[0, start]];
  let alt = start;
  for (const [von, bis, ziel, hub = 1.2] of liste) {
    const d = bis - von;
    const bei = (u, w, h) => [rund(von + d * u), [...misch(alt, ziel, w).slice(0, 2), alt[2] + (ziel[2] - alt[2]) * w + h]];
    spur.push([von, alt], bei(0.2, 0.08, hub * 0.6), bei(0.5, 0.5, hub), bei(0.8, 0.92, hub * 0.6), [bis, ziel]);
    alt = ziel;
  }
  return spur.filter((s, i) => i === 0 || s[0] > spur[i - 1][0]);
}

/** Haltungsfunktion t -> vollständige Haltung. nach(haltung, t) darf Hände usw. nachrechnen. */
function haltung(spuren, nach) {
  return (t) => {
    const p = { ...STAND };
    for (const [k, s] of Object.entries(spuren)) p[k] = typeof s === 'function' ? s(t) : wert(s, t);
    return nach ? nach(p, t) : p;
  };
}

/** Brettstellung beim Baggern: beide Arme gestreckt, Hände zusammen. winkel = Grad unter der Waagrechten. */
function brett(p, winkel, richtung = p.drehung) {
  const s = skelettLokal(p);
  const mitte = mal(plus(s.schulterL, s.schulterR), 0.5);
  const quer = eins(minus(s.schulterR, s.schulterL));
  const w = (winkel * Math.PI) / 180, r = (richtung * Math.PI) / 180;
  let weg = [Math.sin(r) * Math.cos(w), Math.cos(r) * Math.cos(w), -Math.sin(w)];
  weg = eins(minus(weg, mal(quer, punkt(weg, quer))));
  const halb = 0.22, lang = Math.sqrt(ARM ** 2 - (MASSE.schulterBreit - halb) ** 2);
  const hand = plus(mitte, mal(weg, lang));
  return [plus(hand, mal(quer, -halb)), plus(hand, mal(quer, halb))];
}

/** Arme gehen nach Gewicht (Spur 0..1) in die Brettstellung. */
const mitBrett = (gewicht, winkel) => (p, t) => {
  const w = wert(gewicht, t);
  if (w <= 0) return p;
  const [l, r] = brett(p, wert(winkel, t));
  return {
    ...p, handL: misch(p.handL, l, w), handR: misch(p.handR, r, w),
    ellL: misch(p.ellL, [0.3, 0, -1], w), ellR: misch(p.ellR, [-0.3, 0, -1], w),
  };
};

/** Körbchen über der Stirn: Hände relativ zum Brustpunkt (Spur [halbe Breite, vorn, hoch]). */
const mitKorb = (gewicht, korb) => (p, t) => {
  const w = wert(gewicht, t);
  if (w <= 0) return p;
  const { brust } = skelettLokal(p);
  const [b, v, h] = wert(korb, t);
  return {
    ...p, handL: misch(p.handL, plus(brust, [-b, v, h]), w), handR: misch(p.handR, plus(brust, [b, v, h]), w),
    ellL: misch(p.ellL, [-1, 0.35, -0.45], w), ellR: misch(p.ellR, [1, 0.35, -0.45], w),
  };
};

/** Figur aus einer Haltungsfunktion: dicht abgetastete Schlüsselbilder. */
function figur(id, farbe, buchstabe, ort, vorn, form, dauer) {
  const bilder = [];
  for (let i = 0; i <= Math.round(dauer / TAKT); i++) {
    const t = rund(i * TAKT);
    bilder.push({ t, ...form(t) });
  }
  return { id, farbe, buchstabe, ort, vorn, blick: 'ball', bilder, form };
}

const richtung = (von, nach) => eins([nach[0] - von[0], nach[1] - von[1]]);

/** Gelenke einer Figur in Feldkoordinaten zur Zeit t. */
function gelenke(f, t) {
  return Object.fromEntries(Object.entries(skelettLokal(f.form(t))).map(([k, p]) => [k, welt(p, f.ort, f.vorn)]));
}
const versetzt = (f, p, [s, v, h]) => plus(p, minus(welt([s, v, h], f.ort, f.vorn), welt([0, 0, 0], f.ort, f.vorn)));

/** Ballmitte auf dem Spielbrett (kurz vor den Handgelenken). */
function aufBrett(f, t) {
  const g = gelenke(f, t);
  const auf = (S) => misch(g[`ellbogen${S}`], g[`hand${S}`], 0.65);
  const p = mal(plus(auf('L'), auf('R')), 0.5);
  const arm = eins(minus(mal(plus(g.handL, g.handR), 0.5), mal(plus(g.schulterL, g.schulterR), 0.5)));
  // senkrecht zum Arm nach oben
  const oben = eins(minus([0, 0, 1], mal(arm, arm[2])));
  return plus(p, mal(oben, 1.75));
}
const inHaenden = (f, t) => {
  const g = gelenke(f, t);
  return versetzt(f, mal(plus(g.handL, g.handR), 0.5), [0, 0.5, 1.1]);
};
/** Ball bleibt für einen kurzen Kontakt zwischen den Händen. */
function korbKontakt(f, von, bis) {
  const punkte = [];
  for (let t = von; t < bis - 1e-6; t = rund(t + TAKT)) punkte.push({ t, ort: inHaenden(f, t), gerade: true });
  return [...punkte, { t: bis, ort: inHaenden(f, bis) }];
}

// ---------------------------------------------------------------- Nebenfiguren

/** Flatteraufschlag aus dem Stand, Treffpunkt bei t = treff. */
function aufschlaeger(ort, ziel, treff, dauer) {
  const t = (d) => rund(treff + d);
  const form = haltung({
    becken: [[0, [0, -0.5, 9]], [t(-0.55), [0, -0.9, 8.7]], [t(-0.1), [0, 0.4, 9.1]], [t(0.12), [0, 1.2, 9.2]], [t(0.8), [0, 1.2, 9.2]]],
    neigung: [[0, 8], [t(-0.35), 0], [t(-0.12), -4], [t(0.1), 8], [t(0.9), 6]],
    drehung: [[0, 8], [t(-0.35), 30], [t(-0.12), 28], [t(0), -2], [t(0.15), -6], [t(0.8), 0]],
    hueftDrehung: [[0, 5], [t(-0.35), 15], [t(0), 0]],
    fussL: tritte([-1.4, 0.4, 0.4], [[t(-0.4), t(-0.15), [-1.4, 2.8, 0.4], 0.7]]),
    fussR: [[0, [1.5, -1.8, 0.4]]],
    handL: [[0, [-1, 4.2, 13]], [t(-0.6), [-0.8, 4.4, 12.4]], [t(-0.36), [-0.2, 4.4, 18]], [t(-0.2), [-0.8, 4.4, 20]], [t(0.15), [-3, 2.5, 13]], [t(0.8), [-3, 1.5, 10]]],
    ellL: [[0, [-1, -0.2, -0.8]]],
    handR: [[0, [2, 3.6, 13]], [t(-0.6), [2.6, 2, 13.5]], [t(-0.3), [3.6, -1.6, 18.2]], [t(-0.12), [3.4, -1.4, 18.8]], [t(0), [1.3, 3.6, 21]], [t(0.1), [1.2, 4.4, 20.4]], [t(0.4), [2.4, 4.4, 15]], [t(0.9), [3.2, 1.5, 10]]],
    ellR: [[0, [1, -0.3, -0.5]], [t(-0.3), [1, -0.2, 0.15]], [t(0), [1, -0.4, 0]], [t(0.6), [1, -0.6, -0.4]]],
  });
  const f = figur('V', 'sie', 'A', ort, richtung(ort, ziel), form, dauer);
  const los = t(-0.36), ab = versetzt(f, gelenke(f, los).handL, [0, 0.4, 1.7]);
  const schlag = versetzt(f, gelenke(f, treff).handR, [-0.1, 1.75, 0.4]);
  const ball = [
    { t: 0, ort: versetzt(f, gelenke(f, 0).handL, [0, 0.4, 1.7]), gerade: true },
  ];
  for (let u = TAKT; u < los - 1e-6; u = rund(u + TAKT)) ball.push({ t: u, ort: versetzt(f, gelenke(f, u).handL, [0, 0.4, 1.7]), gerade: true });
  ball.push({ t: los, ort: ab }, { t: treff, ort: schlag });
  return { f, ball };
}

/** Zuspieler am Netz: stellt sich unter den Ball und pritscht ihn nach außen. */
function zuspieler(ort, blickNach, treff, dauer, weg = [0, 0]) {
  const t = (d) => rund(treff + d);
  const [s, v] = weg, geht = Math.hypot(s, v) > 0.5;
  const nach = (x) => [x[0] + s, x[1] + v, x[2]];
  const start = rund(Math.max(0.1, treff - 1.35));
  const L = [-1.8, -0.6, 0.4], R = [1.8, 1.2, 0.4];
  const form = haltung({
    becken: [[0, [0, 0, 9]], [start, [0, 0, 8.8]], [t(-0.75), [s * 0.5, v * 0.5, 8.7]], [t(-0.35), nach([0, 0, 8.4])], [t(-0.05), nach([0, 0, 8])], [t(0.08), nach([0, 0.1, 8])], [t(0.35), nach([0, 0.8, 9.6])], [t(0.9), nach([0, 0.6, 9.2])]],
    neigung: [[0, 12], [t(-0.35), 3], [t(0.35), 8]],
    fussL: tritte(L, geht ? [[start, t(-0.75), nach(L)]] : []),
    fussR: tritte(R, geht ? [[t(-0.75), t(-0.38), nach(R)]] : []),
    handL: [[0, [-2.4, 3, 10]], [start, [-2.4, 3, 10]], [t(-0.6), nach([-2.6, 2.8, 11])], [t(0.7), nach([-2.5, 3, 15])], [t(1.1), nach([-3, 1, 10])]],
    handR: [[0, [2.4, 3, 10]], [start, [2.4, 3, 10]], [t(-0.6), nach([2.6, 2.8, 11])], [t(0.7), nach([2.5, 3, 15])], [t(1.1), nach([3, 1, 10])]],
  }, mitKorb(
    [[0, 0], [t(-0.65), 0], [t(-0.3), 1], [t(0.45), 1], [t(0.9), 0]],
    [[0, [1.35, 2.7, 4.2]], [t(-0.05), [1.4, 2.6, 4.2]], [t(0.04), [1.45, 2.3, 3.9]], [t(0.12), [1.35, 2.8, 4.6]], [t(0.3), [1, 3.5, 5.3]]],
  ));
  return figur('S', 'wir', 'S', ort, richtung(ort, blickNach), form, dauer);
}

/** Pass des Zuspielers zur Außenposition. */
const stellen = (s, treff, ziel, flug) => {
  const los = rund(treff + 0.12), von = inHaenden(s, los);
  // Dieselbe Parabel weiter bis zum Boden (niemand fängt, also schwebt auch nichts)
  const v = (ziel[2] - von[2]) / flug + (G * flug) / 2;
  const T = rund((v + Math.sqrt(v * v + 2 * G * (von[2] - 1.8))) / G);
  const boden = [...misch(von, ziel, T / flug).slice(0, 2), 1.8];
  const weg = [(ziel[0] - von[0]) / flug, (ziel[1] - von[1]) / flug];
  const nach = (s2, z) => [boden[0] + weg[0] * s2 * 0.25, boden[1] + weg[1] * s2 * 0.25, z];
  return [...korbKontakt(s, treff, los), { t: rund(los + T), ort: boden }, { t: rund(los + T + 0.4), ort: nach(0.4, 1.8), gerade: true }, { t: rund(los + T + 2), ort: nach(0.8, 1.8) }];
};

// ---------------------------------------------------------------- Annahme unten

function annahmeUnten() {
  const dauer = 5.2, schlag = 1.2, treff = 2.26, zu = 3.42;
  const ort = [57, 136], server = [36, 58];
  const form = haltung({
    becken: [[0, [0, -0.2, 8]], [0.6, [0, 0, 7.7]], [1.1, [0, 0.1, 8]], [1.28, [0.2, 0.2, 7.1]], [1.44, [1.6, 0.4, 7.4]], [1.62, [3.2, 0.7, 7.2]], [1.84, [4.8, 1, 7]], [2.04, [4.9, 1, 6.7]], [2.26, [4.9, 1.2, 6.9]], [2.5, [4.9, 1.9, 7.9]], [2.85, [4.9, 2, 8]], [3.5, [4.9, 1.6, 8.8]]],
    neigung: [[0, 32], [1.28, 36], [1.9, 34], [2.26, 32], [2.5, 27], [2.85, 26], [3.5, 12]],
    drehung: [[0, 0], [1.8, 0], [2.15, 12], [2.9, 14], [3.5, 6]],
    fussL: tritte([-3.1, 0, 0.4], [[1.52, 1.74, [1.3, 0.3, 0.4], 0.8]]),
    fussR: tritte([3.1, 0.8, 0.4], [[1.28, 1.5, [6.4, 1.7, 0.4], 0.9], [1.76, 1.96, [8.6, 2.8, 0.4], 0.7]]),
    zeheL: [[0, [-0.25, 1, -0.2]]], zeheR: [[0, [0.25, 1, -0.2]]],
    knieL: [[0, [-0.2, 1, 0]]], knieR: [[0, [0.2, 1, 0]]],
    handL: [[0, [-2.2, 5.4, 9]], [1.2, [-2.2, 5.4, 8.8]], [1.6, [0.6, 5.6, 8.6]], [2.9, [2.4, 6.4, 8.4]], [3.2, [2, 5.6, 9]], [4, [1.8, 3, 9.4]]],
    handR: [[0, [2.2, 5.4, 9]], [1.2, [2.2, 5.4, 8.8]], [1.6, [7.6, 5.6, 8.6]], [2.9, [7.8, 6.4, 8.4]], [3.2, [8, 5.6, 9]], [4, [8, 3, 9.4]]],
    ellL: [[0, [-1, -0.4, -0.5]]], ellR: [[0, [1, -0.4, -0.5]]],
  }, mitBrett(
    [[0, 0], [1.55, 0], [1.98, 1], [2.85, 1], [3.3, 0]],
    [[0, 44], [1.9, 44], [2.1, 42], [2.26, 38], [2.45, 30], [2.9, 28]],
  ));
  const l = figur('L', 'wir', 'L', ort, richtung(ort, server), form, dauer);
  const v = aufschlaeger(server, ort, schlag, dauer);
  const s = zuspieler([62, 98], [12, 99], zu, dauer);
  const ball = [...v.ball, { t: treff, ort: aufBrett(l, treff) }, ...stellen(s, zu, [13, 99, 25], 1.05)];
  return {
    dauer, figuren: [v.f, l, s], ball,
    kontakte: [
      { t: schlag, figur: 'V', art: 'handR' }, { t: treff, figur: 'L', art: 'brett' }, { t: zu, figur: 'S', art: 'haende' },
    ],
    texte: [{ t: 0, text: 'Tief und breit warten' }, { t: 1.28, text: 'Mit Schritten hinter den Ball' }, { t: 1.9, text: 'Brett früh stellen' }, { t: 2.26, text: 'Aus den Beinen spielen' }, { t: 2.9, text: 'Ball zum Zuspieler' }],
    kamera: { ziel: [52, 115, 11], breite: 56, neigung: 0.26, winkel: 1.3 },
  };
}

// ---------------------------------------------------------------- Annahme oben

function annahmeOben() {
  const dauer = 5.2, schlag = 1.2, treff = 2.36, los = rund(treff + 0.14), zu = 3.56;
  const ort = [54, 129], server = [34, 58];
  const form = haltung({
    becken: [[0, [0, -0.2, 8]], [0.6, [0, 0, 7.7]], [1.1, [0, 0.1, 8]], [1.28, [0, -0.1, 7.5]], [1.46, [0.8, -1.4, 8.2]], [1.66, [1.8, -3, 8.2]], [1.9, [2.4, -3.8, 8.1]], [2.2, [2.4, -3.8, 7.6]], [2.36, [2.4, -3.6, 7.5]], [2.5, [2.4, -3.3, 8.2]], [2.75, [2.4, -2.5, 9.5]], [3.1, [2.4, -2.5, 9.4]], [3.7, [2.4, -2.7, 9]]],
    neigung: [[0, 30], [1.3, 24], [1.9, 8], [2.3, 4], [2.5, 7], [2.75, 12], [3.7, 10]],
    fussL: tritte([-3, -0.2, 0.4], [[1.5, 1.74, [0.2, -4.9, 0.4]]]),
    fussR: tritte([3, 0.6, 0.4], [[1.28, 1.52, [4.4, -4.4, 0.4]], [1.76, 1.98, [4.8, -2.4, 0.4], 0.8]]),
    zeheL: [[0, [-0.2, 1, -0.2]]], zeheR: [[0, [0.15, 1, -0.2]]],
    handL: [[0, [-2.2, 5.4, 9]], [1.2, [-2.2, 5.4, 9]], [1.6, [-2, 1.4, 11.5]], [3, [0.2, 1, 17]], [3.5, [0, 0.5, 12]], [4.2, [-0.6, -1.4, 9.6]]],
    handR: [[0, [2.2, 5.4, 9]], [1.2, [2.2, 5.4, 9]], [1.6, [5.4, 1.4, 11.5]], [3, [4.6, 1, 17]], [3.5, [4.8, 0.5, 12]], [4.2, [5.4, -1.4, 9.6]]],
    ellL: [[0, [-1, -0.4, -0.5]]], ellR: [[0, [1, -0.4, -0.5]]],
  }, mitKorb(
    [[0, 0], [1.55, 0], [2.04, 1], [2.9, 1], [3.45, 0]],
    [[0, [1.35, 2.7, 4.6]], [2.3, [1.35, 2.7, 4.65]], [2.42, [1.45, 2.3, 4.25]], [2.5, [1.35, 2.9, 5.0]], [2.7, [1, 3.6, 5.3]]],
  ));
  const a = figur('A', 'wir', 'A', ort, richtung(ort, server), form, dauer);
  const v = aufschlaeger(server, ort, schlag, dauer);
  const s = zuspieler([60, 98], [12, 99], zu, dauer);
  const ball = [...v.ball, ...korbKontakt(a, treff, los), ...stellen(s, zu, [13, 99, 25], 1.05)];
  return {
    dauer, figuren: [v.f, a, s], ball,
    kontakte: [
      { t: schlag, figur: 'V', art: 'handR' }, { t: treff, figur: 'A', art: 'haende' }, { t: los, figur: 'A', art: 'haende' }, { t: zu, figur: 'S', art: 'haende' },
    ],
    texte: [{ t: 0, text: 'Bereit zum Start' }, { t: 1.28, text: 'Früh unter den Ball' }, { t: 1.95, text: 'Körbchen über der Stirn' }, { t: 2.36, text: 'Stabil, Beine und Arme strecken' }, { t: 3, text: 'Ball zum Zuspieler' }],
    kamera: { ziel: [51, 112, 13], breite: 58, neigung: 0.24, winkel: 1.3 },
  };
}

// ---------------------------------------------------------------- Einarmig

/** Angreifer schlägt aus dem Sprung (Anspiel für die Abwehr). */
function schlagmann(ort, ziel, treff, dauer) {
  const t = (d) => rund(treff + d);
  const ab = t(-0.38), auf = t(0.42), hoch = 8.4;
  const sprung = (u) => { const x = (u - ab) / (auf - ab); return u > ab && u < auf ? 4 * hoch * x * (1 - x) : 0; };
  const basis = [[0, [0, -1, 8.8]], [t(-0.75), [0, -0.8, 8.8]], [t(-0.55), [0, 0, 7]], [ab, [0, 0.4, 9.4]], [auf, [0, 2, 9.4]], [t(0.62), [0, 2.4, 7.6]], [t(1.1), [0, 2.4, 9.2]]];
  const fuss = (x) => {
    const stand = [x, 0, 0.4], lande = [x, 2.2, 0.4];
    return (u) => {
      if (u <= ab) return stand;
      if (u >= auf) return lande;
      const w = (u - ab) / (auf - ab), h = sprung(u);
      return [x, 2.2 * w - 1.6 * Math.sin(Math.PI * w), 0.4 + h * 1.05];
    };
  };
  const becken = (u) => plus(wert(basis, u), [0, 0, sprung(u)]);
  // Hände relativ zum Becken, damit sie den Sprung mitmachen
  const am = (liste) => (u) => plus(becken(u), wert(liste, u));
  const form = haltung({
    becken,
    neigung: [[0, 8], [t(-0.55), 22], [ab, 4], [t(-0.14), -14], [t(0), 4], [t(0.2), 24], [auf, 10], [t(0.62), 22], [t(1.1), 8]],
    drehung: [[0, 0], [ab, 10], [t(-0.14), 35], [t(0), -5], [t(0.2), -20], [t(0.8), 0]],
    fussL: fuss(-1.6), fussR: fuss(1.6),
    handL: am([[0, [-1.2, 4.8, 4.6]], [t(-0.75), [-1.2, 5.2, 5.4]], [t(-0.56), [-4, 1.6, 1]], [t(-0.47), [-4.4, 3.4, 2]], [ab, [-3.4, 4.8, 5.6]], [t(-0.18), [-1.9, 3.6, 11]], [t(0), [-3, 4, 8]], [t(0.2), [-3, 3, 5]], [auf, [-3.6, 3, 1.4]], [t(1.1), [-3, 1.5, 0.2]]]),
    ellL: [[0, [-1, -0.2, -0.6]]],
    handR: am([[0, [2.8, 1.8, 0.4]], [t(-0.75), [3, 1.6, 0.6]], [t(-0.56), [4, -2.4, 1.6]], [t(-0.47), [5, 0.6, 1.4]], [ab, [4.4, 4.2, 4.4]], [t(-0.27), [4.4, 2.4, 9]], [t(-0.16), [4, -1.8, 10.2]], [t(0), [1.6, 3.4, 11.6]], [t(0.12), [0.8, 5.8, 6]], [t(0.3), [-1.2, 3.8, 2.4]], [auf, [1.4, 3.6, 1.2]], [t(1.1), [3, 1.5, 0.2]]]),
    ellR: [[0, [1, -0.5, -0.3]], [t(-0.16), [1, -0.3, 0.2]], [t(0), [1, -0.5, 0]], [t(0.8), [1, -0.6, -0.4]]],
  });
  const f = figur('V', 'sie', 'A', ort, richtung(ort, ziel), form, dauer);
  // Ball oben vor der Schlaghand
  const hit = versetzt(f, gelenke(f, treff).handR, [-0.1, 1.75, 0.4]);
  const los = t(-0.72), start = (u) => versetzt(f, gelenke(f, u).handL, [0.2, 0.4, 1.7]);
  const ball = [{ t: 0, ort: start(0), gerade: true }];
  for (let u = TAKT; u < los - 1e-6; u = rund(u + TAKT)) ball.push({ t: u, ort: start(u), gerade: true });
  ball.push({ t: los, ort: start(los) }, { t: treff, ort: hit });
  return { f, ball };
}

function einarmig() {
  const dauer = 5.4, schlag = 1.3, treff = 1.84, zu = 3.3;
  const ort = [52, 134], gegner = [36, 79];
  const form = haltung({
    becken: [[0, [0, -0.2, 8]], [0.7, [0, 0, 7.6]], [1.16, [0, 0.1, 8]], [1.34, [0, 0.2, 7]], [1.5, [2.2, 0.5, 6.4]], [1.68, [4.9, 0.8, 5.1]], [1.84, [6.1, 0.9, 4.6]], [2.0, [6.5, 0.9, 4.5]], [2.25, [6.1, 0.9, 5]], [2.55, [5, 0.8, 7]], [2.9, [4.4, 0.6, 8.2]], [3.5, [4.4, 0.5, 8.2]]],
    neigung: [[0, 32], [1.34, 36], [1.68, 33], [1.84, 34], [2.1, 30], [2.55, 28], [3.5, 22]],
    kippen: [[0, 0], [1.34, 0], [1.68, 20], [1.84, 27], [2.05, 24], [2.55, 6], [2.9, 0]],
    drehung: [[0, 0], [1.34, 0], [1.76, -14], [2.1, -14], [2.7, 0]],
    fussL: tritte([-3, 0, 0.4], [[2.5, 2.8, [1, -0.2, 0.4], 0.7]]),
    fussR: tritte([3, 0.6, 0.4], [[1.36, 1.7, [12, 2.2, 0.4], 1.5], [2.28, 2.54, [8.2, 1.2, 0.4], 0.8]]),
    zeheL: [[0, [-0.2, 1, -0.2]], [1.4, [-0.2, 1, -0.2]], [1.7, [0.3, 1, -0.2]], [2.5, [0.1, 1, -0.2]]],
    zeheR: [[0, [0.2, 1, -0.2]], [1.4, [0.2, 1, -0.2]], [1.68, [0.8, 0.6, -0.2]], [2.54, [0.25, 1, -0.2]]],
    knieL: [[0, [-0.2, 1, 0]], [1.7, [-0.2, 1, -0.35]], [2.7, [-0.2, 1, 0]]],
    knieR: [[0, [0.2, 1, 0]], [1.7, [0.75, 0.75, 0]], [2.7, [0.2, 1, 0]]],
    handL: [[0, [-2.2, 5.4, 9]], [1.34, [-2.2, 5.4, 8.4]], [1.72, [1.4, 5.4, 6.8]], [2.1, [1.7, 5.4, 6.8]], [2.6, [1.6, 5.4, 9]], [3.4, [2.2, 4.8, 9]]],
    handR: [[0, [2.2, 5.4, 9]], [1.34, [2.2, 5.4, 8.4]], [1.54, [8.4, 3.2, 6.4]], [1.72, [14.3, 3.8, 3.6]], [1.84, [14.8, 4, 3.2]], [1.94, [14.5, 4.4, 4.6]], [2.15, [13.2, 4.4, 6]], [2.6, [8.6, 4.4, 8.6]], [3.4, [7, 4.8, 9]]],
    ellL: [[0, [-1, -0.4, -0.5]]], ellR: [[0, [1, -0.4, -0.5]], [1.72, [0.2, -0.2, -1]], [2.6, [1, -0.4, -0.5]]],
  });
  const l = figur('L', 'wir', 'L', ort, richtung(ort, gegner), form, dauer);
  // Treffpunkt: Unterarm kurz vor dem Handgelenk, Ball liegt oben auf
  const g = gelenke(l, treff);
  const p = misch(g.ellbogenR, g.handR, 0.75);
  const achse = eins(minus(g.handR, g.ellbogenR));
  const kontakt = plus(p, mal(eins(minus([0, 0, 1], mal(achse, achse[2]))), 1.75));
  const v = schlagmann(gegner, kontakt, schlag, dauer);
  const s = zuspieler([66, 96], [12, 99], zu, dauer, [-5, 7]);
  const ball = [...v.ball, { t: treff, ort: kontakt }, ...stellen(s, zu, [13, 99, 25], 1.1)];
  return {
    dauer, figuren: [v.f, l, s], ball,
    kontakte: [
      { t: schlag, figur: 'V', art: 'handR' }, { t: treff, figur: 'L', art: 'unterarmR' }, { t: zu, figur: 'S', art: 'haende' },
    ],
    texte: [{ t: 0, text: 'Tief auf den Angriff warten' }, { t: 1.36, text: 'Langer Schritt zur Seite' }, { t: 1.76, text: 'Arm gestreckt unter den Ball' }, { t: 2.15, text: 'Steil hoch und wieder aufstehen' }],
    kamera: { ziel: [52, 112, 14], breite: 58, neigung: 0.38, winkel: 0.35 },
  };
}

// ---------------------------------------------------------------- Dive

function dive() {
  const dauer = 5.6, wurf = 0.62, treff = 1.64, zu = 3.18;
  const ab = 1.36, auf = 1.84, flug = auf - ab; // Absprung und Landung der Brust
  const ort = [50, 156], werfer = [30, 104];
  // Flug: Wurfparabel des Beckens vom Absprung bis zur Landung
  const z0 = 5.3, z1 = 1.75, vz = (z1 - z0 + 0.5 * G * flug * flug) / flug;
  const boden = [
    [0, [0, -0.2, 7.8]], [0.5, [0, 0, 7.4]], [0.76, [0, 0.8, 7.1]], [0.96, [0, 4.2, 6.7]], [1.14, [0, 7.8, 5.7]], [1.26, [0, 10.6, 5]], [ab, [0, 13.4, z0]],
  ];
  const nachher = [
    [auf, [0, 26.2, z1]], [1.94, [0, 28.4, 1.35]], [2.08, [0, 30.4, 1.3]], [2.28, [0, 31.7, 1.3]], [2.46, [0, 32, 1.35]],
    [2.78, [0, 30.8, 3.9]], [3.1, [0, 30.8, 4.6]], [3.38, [0, 31.2, 5.3]], [3.8, [0, 34.4, 7.6]], [4.25, [0, 35, 9.1]], [dauer, [0, 35, 9.1]],
  ];
  const becken = (t) => {
    if (t <= ab) {
      // Anlauf: Geschwindigkeit geht ohne Knick in den Flug über
      return wert([...boden, [rund(ab + 0.08), [0, 15.6, z0 + 0.7]]], t);
    }
    if (t < auf) {
      const u = t - ab;
      return [0, 13.4 + (12.8 * u) / flug, z0 + vz * u - 0.5 * G * u * u];
    }
    return wert([[rund(auf - 0.08), [0, 24.1, z1 + 0.9]], ...nachher], t);
  };
  // Orte: relativ zum Becken (Flug, Gleiten) oder mit 'welt' fest am Boden
  const amBecken = (liste) => (t) => wert(liste.map(([u, p, art]) => [u, art === 'welt' ? p : plus(becken(u), p)]), t);
  // Beine: am Boden Schritte, in der Luft und beim Gleiten hinter dem Becken, dann Aufstehen
  const bein = (tritt, losAb, hinten, schritte) => {
    const weg = amBecken([[losAb, wert(tritt, losAb), 'welt'], ...hinten]);
    const ende = schritte[0][0];
    const stehen = tritte(weg(ende), schritte);
    return (t) => (t <= losAb ? wert(tritt, t) : t < ende ? weg(t) : wert(stehen, t));
  };
  // Linker Fuß: letzter langer Schritt und Absprung. Rechter Fuß: vorletzter Schritt.
  const linksBoden = tritte([-2.8, -0.4, 0.4], [[0.94, 1.18, [-1.5, 12.4, 0.4], 1.1]]);
  const rechtsBoden = tritte([2.8, 0.9, 0.4], [[0.74, 0.94, [2, 6.4, 0.4], 1]]);
  // Beim Aufstehen setzt zuerst der rechte Fuß unter dem Körper auf, die linke Fußspitze stützt solange
  const fussL = bein(linksBoden, ab, [
    [1.52, [-1.5, -8.4, -0.2]], [1.7, [-1.5, -7.6, 2.4]], [auf, [-1.6, -6.6, 4]], [2.08, [-1.7, -6.2, 4.4]], [2.46, [-1.8, -7.8, 3]],
    [2.6, [-2, -8.2, 2.4]], [2.88, [-2, 22.8, 1.45], 'welt'], [3.38, [-2, 22.8, 1.45], 'welt'],
  ], [[3.38, 3.84, [-2.2, 34, 0.4], 1.4]]);
  const fussR = bein(rechtsBoden, 1.18, [
    [1.28, [1.8, -7, -1.4]], [ab, [1.7, -8.2, -0.2]], [1.52, [1.6, -8.2, 0.8]], [1.7, [1.6, -7, 3.2]], [auf, [1.7, -6, 4.6]], [2.08, [1.8, -5.8, 4.8]], [2.46, [1.8, -7.8, 3]],
    [2.6, [2.1, -8.2, 2.4]], [2.86, [2.1, 23, 1.45], 'welt'], [2.94, [2.1, 23, 1.45], 'welt'],
  ], [[2.94, 3.36, [2.4, 35.2, 0.4], 1.6]]);

  // Hände: erst Anlauf, dann Ball spielen, abfangen, durchziehen, abdrücken
  const w = 'welt';
  const handR = amBecken([
    [0, [2, 5, 1]], [0.5, [2, 5, 1.2]], [0.76, [2.8, 3.4, 1.4]], [0.96, [3.2, -1.2, 1.6]], [1.14, [3, 1, 0.2]], [1.26, [2.6, 5, -0.4]], [ab, [2, 8.4, -0.6]], [1.5, [1.4, 11.2, -1.6]],
    [treff, [1, 32.4, 3.4], w], [1.72, [1.8, 34.5, 3.1], w], [1.86, [3.4, 35.6, 0.5], w], [2.2, [3.5, 35.6, 0.5], w], [2.46, [3.6, 35.6, 0.5], w], [2.98, [3.6, 35.6, 0.5], w], [3.1, [3.6, 35.6, 1.1], w], [3.28, [3.6, 36, 2.6], w],
    [3.6, [3.8, 37.2, 5.6], w], [4.25, [3, 36.6, 9], w], [dauer, [3, 36.6, 9], w],
  ]);
  const handL = amBecken([
    [0, [-2, 5, 1]], [0.5, [-2, 5, 1.2]], [0.76, [-2.8, 3.4, 1.4]], [0.96, [-3.2, 3.6, 1.4]], [1.14, [-3.2, -0.4, 1]], [1.26, [-2.8, 4, 0]], [ab, [-2.6, 7.6, -0.8]],
    [1.5, [-3, 10.4, -2.4]], [treff, [-3.1, 10.8, -2.8]], [1.72, [-3.3, 33.8, 1.6], w], [1.8, [-3.4, 35, 0.5], w], [2.2, [-3.5, 35.2, 0.5], w], [2.46, [-3.6, 35.2, 0.5], w], [2.98, [-3.6, 35.4, 0.5], w], [3.1, [-3.6, 35.5, 1.1], w], [3.28, [-3.6, 35.8, 2.6], w],
    [3.8, [-3.6, 37, 7.2], w], [4.25, [-3, 36.6, 9], w], [dauer, [-3, 36.6, 9], w],
  ]);
  const form = haltung({
    becken,
    neigung: [[0, 34], [0.76, 38], [1.14, 50], [ab, 62], [1.5, 76], [treff, 85], [1.76, 94], [auf, 97], [1.94, 92.5], [2.1, 89], [2.46, 87], [2.78, 70], [3.1, 62], [3.45, 46], [3.8, 24], [4.25, 6]],
    fussL, fussR,
    zeheL: [[0, [-0.2, 1, -0.2]], [1.2, [0, 1, -0.25]], [ab, [0, 1, -0.25]], [1.55, [0, -0.7, -0.7]], [1.75, [0, -1, 0.2]], [2.46, [0, -1, 0.1]], [2.7, [0, 0.1, -1]], [3.5, [0, 0.1, -1]], [3.68, [-0.2, 1, -0.2]]],
    zeheR: [[0, [0.2, 1, -0.2]], [1.18, [0, 1, -0.25]], [1.36, [0, 0, -1]], [1.55, [0, -0.8, -0.5]], [1.75, [0, -1, 0.2]], [2.46, [0, -1, 0.1]], [2.8, [0, 0.4, -0.9]], [3.2, [0.2, 1, -0.2]]],
    knieL: [[0, [-0.25, 1, 0]], [1.2, [-0.15, 1, 0]], [1.5, [-0.15, 0.5, -1]], [1.75, [-0.2, 0, -1]], [2.5, [-0.6, 0, -1]], [2.78, [-0.4, 0.2, -1]], [3.4, [-0.2, 0.7, -0.7]], [3.8, [-0.2, 1, 0]]],
    knieR: [[0, [0.25, 1, 0]], [1.14, [0.15, 1, 0]], [1.4, [0.15, 0.8, -0.6]], [1.75, [0.2, 0, -1]], [2.5, [0.6, 0, -1]], [2.76, [0.4, 0.2, -1]], [3.1, [0.5, 1, 0.1]], [3.8, [0.2, 1, 0]]],
    handL, handR,
    ellL: [[0, [-1, -0.4, -0.5]], [ab, [-1, -0.4, -0.5]], [1.7, [-1, -0.3, 0.1]], [2.1, [-1, -0.2, 0.6]], [2.46, [-0.8, -0.6, 0.5]], [3.45, [-0.7, -0.8, 0]], [4.2, [-1, -0.6, -0.2]]],
    ellR: [[0, [1, -0.4, -0.5]], [ab, [1, -0.4, -0.5]], [treff, [0.4, 0, -1]], [1.86, [1, -0.3, 0.1]], [2.1, [1, -0.2, 0.6]], [2.46, [0.8, -0.6, 0.5]], [3.3, [0.7, -0.8, 0]], [4.2, [1, -0.6, -0.2]]],
  });
  const l = figur('D', 'wir', 'D', ort, richtung(ort, [45, 104]), form, dauer);

  // Zuwerfer: Ball von unten kurz vor die Abwehr legen
  const werf = haltung({
    becken: [[0, [0, 0, 8.8]], [0.3, [0, -0.4, 8]], [wurf, [0, 0.8, 8.8]], [1.1, [0, 0.8, 9.2]]],
    neigung: [[0, 16], [0.3, 28], [wurf, 14], [1.1, 8]],
    fussL: [[0, [-1.6, 1.8, 0.4]]], fussR: [[0, [1.6, -1.4, 0.4]]],
    handR: [[0, [1.4, 3.6, 9]], [0.3, [1.8, -0.6, 7.6]], [wurf, [1.2, 5.6, 11.6]], [0.84, [1.2, 5.4, 15.4]], [1.3, [2.8, 2, 10]]],
    handL: [[0, [-0.4, 3.8, 9]], [0.3, [-2.8, 2, 9]], [1.3, [-3, 1, 9.4]]],
  });
  const t = figur('T', 'sie', 'T', werfer, richtung(werfer, [50, 130]), werf, dauer);
  const s = zuspieler([64, 97], [12, 99], zu, dauer, [-4, 6]);
  const inHand = (u) => versetzt(t, gelenke(t, u).handR, [0, 0.5, 1.7]);
  const ball = [];
  for (let u = 0; u < wurf - 1e-6; u = rund(u + TAKT)) ball.push({ t: u, ort: inHand(u), gerade: true });
  const g = gelenke(l, treff);
  const kontakt = plus(g.handR, [0, 0, 1.75]);
  ball.push({ t: wurf, ort: inHand(wurf) }, { t: treff, ort: kontakt }, ...stellen(s, zu, [13, 99, 25], 1.1));
  return {
    dauer, figuren: [t, l, s], ball,
    kontakte: [{ t: treff, figur: 'D', art: 'handR' }, { t: zu, figur: 'S', art: 'haende' }],
    texte: [{ t: 0, text: 'Tiefe Bereitschaft' }, { t: 0.76, text: 'Anlauf, letzter Schritt lang' }, { t: ab, text: 'Flach abspringen' }, { t: treff, text: 'Ball hoch unterspielen' }, { t: auf, text: 'Hände fangen, Brust gleitet' }, { t: 2.6, text: 'Abdrücken und aufstehen' }],
    kamera: { ziel: [50, 125, 10], breite: 74, neigung: 0.32, winkel: 1.35 },
  };
}

// ---------------------------------------------------------------- Zusammenbau

const BAU = { 't-annahme-unten': annahmeUnten, 't-annahme-oben': annahmeOben, 't-einarmig': einarmig, 't-dive': dive };

/** Aufbau je Technik (Figuren mit Haltungsfunktion, Ball, Kontaktzeiten) für die Tests. */
export const AUFBAU = Object.fromEntries(Object.entries(BAU).map(([id, bau]) => [id, bau()]));

function szene(id) {
  const { dauer, figuren, ball, texte, kamera } = AUFBAU[id];
  return technikSzene({ dauer, figuren: figuren.map(({ form, ...f }) => f), ball, texte, kamera });
}

export const TECHNIKEN = [
  {
    id: 't-annahme-unten', name: 'Annahme unten (Bagger)',
    text: 'Der Aufschläger spielt einen Flatterball, der Libero bewegt sich mit Seitschritten dahinter und baggert ihn zum Zuspieler.',
    punkte: ['Tief und breit warten, Gewicht auf den Vorderfüßen', 'Erst mit Schritten zum Ball, dann stehen', 'Arme gestreckt, Hände zusammen, Daumen parallel', 'Spielbrett früh zum Ziel stellen', 'Die Bewegung kommt aus den Beinen, die Arme schwingen kaum'],
    szene: szene('t-annahme-unten'),
  },
  {
    id: 't-annahme-oben', name: 'Annahme oben (Pritschen)',
    text: 'Der Aufschläger spielt einen hohen Flatterball, der Annahmespieler läuft früh darunter und pritscht ihn zum Zuspieler.',
    punkte: ['Den Flatterball früh lesen und hinter den Ball laufen', 'Vor dem Kontakt stehen, ein Fuß leicht vorn', 'Hände als Körbchen über der Stirn, Ellbogen nach vorn außen', 'Finger und Handgelenke fest, nicht nachgeben', 'Beine und Arme gemeinsam zum Ziel strecken'],
    szene: szene('t-annahme-oben'),
  },
  {
    id: 't-einarmig', name: 'Abwehr einarmig',
    text: 'Der Angreifer schlägt neben den Abwehrspieler, der mit einem Ausfallschritt den Ball einarmig hoch rettet; der Zuspieler läuft darunter.',
    punkte: ['Nur einarmig, wenn beide Arme nicht mehr reichen', 'Langer Schritt zur Seite, Schwerpunkt tief', 'Arm gestreckt, Treffpunkt Unterarm oder Handballen', 'Ball steil und hoch in die Feldmitte', 'Sofort über das Ausfallbein wieder aufstehen'],
    szene: szene('t-einarmig'),
  },
  {
    id: 't-dive', name: 'Dive',
    text: 'Der Zuwerfer legt den Ball kurz vor die Abwehr, der Spieler hechtet flach nach vorn, spielt ihn hoch und gleitet auf Brust und Bauch aus.',
    punkte: ['Aus tiefer Bereitschaft anlaufen, letzter Schritt lang und flach', 'Flach nach vorn abspringen, nicht nach oben', 'Ball mit dem Handrücken oder Unterarm steil hoch spielen', 'Hände fangen den Körper ab, Brust vor Bauch aufsetzen', 'Kinn oben, Knie angewinkelt, nicht auf den Knien landen', 'Mit den Händen abdrücken und sofort aufstehen'],
    szene: szene('t-dive'),
  },
];
