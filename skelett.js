// Gelenkfiguren für Technik-Animationen: Schlüsselbilder -> Gelenke in Feldkoordinaten.
// Feld 90 × 180, Netz bei y = 90, Netzkante z = 24, 10 Einheiten = 1 m. Zeit in Sekunden.
//
// Alle Orte einer Figur sind lokal: [seite (+ = rechts), vorn (+ = Blickrichtung), hoch]
// ab dem Standpunkt der Figur (ort) mit der Grundrichtung (vorn).

export const MASSE = {
  oberschenkel: 4.7, unterschenkel: 4.7, oberarm: 3.2, unterarm: 3.6, rumpf: 5.8,
  hueftBreit: 1.2, schulterBreit: 2.3, hals: 2.4, kopfRadius: 1.4, fuss: 1.4,
};

export const G = 98;
export const BLENDE = 0.35; // Sekunden zum Ab- und Einblenden beim Neustart

// Lockerer Stand. Jedes Schlüsselbild übernimmt alles, was es nicht neu setzt, vom vorigen.
export const STAND = {
  becken: [0, 0, 9.6],
  neigung: 5, // Oberkörper nach vorn in Grad, negativ = Bogenspannung, 90 = waagrecht
  kippen: 0, // Oberkörper zur rechten Seite in Grad
  drehung: 0, // Schultern gegen die Grundrichtung in Grad, positiv = rechte Schulter zurück
  hueftDrehung: 0,
  fussL: [-1.5, 0, 0.4], fussR: [1.5, 0, 0.4],
  zeheL: [0, 1, -0.2], zeheR: [0, 1, -0.2], // Richtung vom Knöchel zur Fußspitze
  knieL: [-0.2, 1, 0], knieR: [0.2, 1, 0], // Richtung, in die das Knie zeigt
  handL: [-3, 0.5, 9.2], handR: [3, 0.5, 9.2],
  ellL: [-1, -0.6, -0.2], ellR: [1, -0.6, -0.2], // Richtung, in die der Ellbogen zeigt
};

const plus = (a, b) => a.map((v, i) => v + b[i]);
const minus = (a, b) => a.map((v, i) => v - b[i]);
const mal = (a, f) => a.map((v) => v * f);
const punkt = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const laenge = (a) => Math.hypot(...a);
const eins = (a) => mal(a, 1 / (laenge(a) || 1));

/** Zwei Knochen: gibt Mittelgelenk und (auf Reichweite begrenztes) Ende zurück. pol = Knickrichtung. */
export function gelenk(von, ziel, l1, l2, pol) {
  const weg = minus(ziel, von);
  const d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, laenge(weg)));
  const r = laenge(weg) ? eins(weg) : [0, 0, -1];
  const ende = plus(von, mal(r, d));
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let q = minus(pol, mal(r, punkt(pol, r)));
  if (laenge(q) < 1e-6) q = minus([0, 0, 1], mal(r, r[2]));
  return { mitte: plus(plus(von, mal(r, a)), mal(eins(q), h)), ende };
}

const dreheHoch = ([s, v, h], grad) => { // um die Hochachse, positiv: rechte Seite nach hinten
  const w = (grad * Math.PI) / 180;
  return [s * Math.cos(w) + v * Math.sin(w), v * Math.cos(w) - s * Math.sin(w), h];
};

/** Alle Gelenke (lokal) zu einer vollständigen Haltung. */
export function skelettLokal(p) {
  const n = (p.neigung * Math.PI) / 180, k = (p.kippen * Math.PI) / 180;
  const rumpf = eins([Math.sin(k), Math.sin(n) * Math.cos(k), Math.cos(n) * Math.cos(k)]);
  const brust = plus(p.becken, mal(rumpf, MASSE.rumpf));
  // Querachse der Schultern: gedreht und senkrecht zum Rumpf
  let quer = dreheHoch([1, 0, 0], p.drehung);
  quer = eins(minus(quer, mal(rumpf, punkt(quer, rumpf))));
  const hq = dreheHoch([1, 0, 0], p.hueftDrehung);
  const aus = { becken: p.becken, brust, kopf: plus(brust, mal(eins(plus(rumpf, [0, 0, 0.35])), MASSE.hals)) };
  for (const [S, s] of [['L', -1], ['R', 1]]) {
    const huefte = plus(p.becken, mal(hq, s * MASSE.hueftBreit));
    const bein = gelenk(huefte, p[`fuss${S}`], MASSE.oberschenkel, MASSE.unterschenkel, p[`knie${S}`]);
    const schulter = plus(brust, mal(quer, s * MASSE.schulterBreit));
    const arm = gelenk(schulter, p[`hand${S}`], MASSE.oberarm, MASSE.unterarm, p[`ell${S}`]);
    Object.assign(aus, {
      [`huefte${S}`]: huefte, [`knie${S}`]: bein.mitte, [`fuss${S}`]: bein.ende,
      [`zehe${S}`]: plus(bein.ende, mal(eins(p[`zehe${S}`]), MASSE.fuss)),
      [`schulter${S}`]: schulter, [`ellbogen${S}`]: arm.mitte, [`hand${S}`]: arm.ende,
    });
  }
  return aus;
}

/** Lokal -> Feld. vorn = [x, y] Grundrichtung der Figur. */
export function welt([s, v, h], ort, vorn) {
  const [fx, fy] = eins(vorn);
  return [ort[0] - fy * s + fx * v, ort[1] + fx * s + fy * v, h];
}

/**
 * Weiche Kurve durch Stützstellen ohne Überschwingen (monoton, Fritsch-Carlson):
 * Was sich zwischen zwei Bildern nicht ändert, bleibt exakt stehen.
 */
export function kurve(zeiten, werte, t) {
  const n = zeiten.length;
  if (t <= zeiten[0]) return werte[0];
  if (t >= zeiten[n - 1]) return werte[n - 1];
  let i = 0;
  while (t > zeiten[i + 1]) i++;
  const steig = (j) => (werte[j + 1] - werte[j]) / (zeiten[j + 1] - zeiten[j]);
  const tangente = (j) => {
    if (j === 0 || j === n - 1) return 0;
    const a = steig(j - 1), b = steig(j);
    if (a * b <= 0) return 0;
    const w1 = 2 * (zeiten[j + 1] - zeiten[j]) + (zeiten[j] - zeiten[j - 1]);
    const w2 = (zeiten[j + 1] - zeiten[j]) + 2 * (zeiten[j] - zeiten[j - 1]);
    return (w1 + w2) / (w1 / a + w2 / b);
  };
  const h = zeiten[i + 1] - zeiten[i], u = (t - zeiten[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * werte[i] + (u3 - 2 * u2 + u) * h * tangente(i)
    + (-2 * u3 + 3 * u2) * werte[i + 1] + (u3 - u2) * h * tangente(i + 1);
}

/** Schlüsselbilder auffüllen: Nicht Gesetztes vom vorigen Bild übernehmen. */
function auffuellen(bilder) {
  let stand = STAND;
  return bilder.map((b) => (stand = { ...stand, ...b }));
}

function haltungBei(bilder, t) {
  const zeiten = bilder.map((b) => b.t);
  return Object.fromEntries(Object.keys(STAND).map((k) => {
    const w = STAND[k];
    return [k, Array.isArray(w)
      ? w.map((_, i) => kurve(zeiten, bilder.map((b) => b[k][i]), t))
      : kurve(zeiten, bilder.map((b) => b[k]), t)];
  }));
}

/**
 * Baut eine Technik-Szene.
 * figuren: [{ id, farbe: 'wir'|'sie', buchstabe?: 'A', ort: [x,y], vorn: [x,y], blick?: 'ball'|[x,y,z],
 *             bilder: [{ t, ...Haltung }] }]
 * ball: [{ t, ort: [x,y,z] } | { t, an: [figurId, 'handR'], versatz?: [x,y,z] }]
 *       Zwischen zwei Punkten fliegt der Ball als Wurfparabel; zweimal dieselbe Hand = Ball bleibt in der Hand.
 *       { ..., gerade: true } am Startpunkt = flacher, harter Flug ohne Parabel.
 * texte: [{ t, text }] Überschriften im Bild
 * kamera: { ziel: [x,y,z], breite: sichtbare Breite in Feldeinheiten, neigung: 0..1.2, winkel: Startwinkel }
 */
export function technikSzene({ figuren, ball = [], texte = [], dauer, kamera, matten = [] }) {
  const voll = figuren.map((f) => ({ ...f, bilder: auffuellen(f.bilder) }));
  const figurBei = (f, t) => {
    const lokal = skelettLokal(haltungBei(f.bilder, t));
    return Object.fromEntries(Object.entries(lokal).map(([k, p]) => [k, welt(p, f.ort, f.vorn)]));
  };
  const handOrt = (b, t) => plus(figurBei(voll.find((f) => f.id === b.an[0]), t)[b.an[1]], b.versatz ?? [0, 0, 0]);
  const ballPunkt = (b) => b.ort ?? handOrt(b, b.t);
  const ballBei = (t) => {
    if (!ball.length) return null;
    if (t < ball[0].t) return ballPunkt(ball[0]);
    let i = 0;
    while (i < ball.length - 1 && t >= ball[i + 1].t) i++;
    const a = ball[i], b = ball[i + 1];
    if (!b) return a.an ? handOrt(a, t) : a.ort;
    if (a.an && b.an && a.an[0] === b.an[0] && a.an[1] === b.an[1]) return handOrt(a, t);
    const T = b.t - a.t, s = t - a.t, p = ballPunkt(a), q = ballPunkt(b);
    const ort = p.map((v, j) => v + ((q[j] - v) * s) / T);
    if (!a.gerade) ort[2] += 0.5 * G * s * (T - s);
    return ort;
  };
  const zustand = (zeit) => {
    const t = ((zeit % dauer) + dauer) % dauer;
    const flug = ballBei(t);
    const spieler = voll.map((f) => {
      const skelett = figurBei(f, t);
      const blick = Array.isArray(f.blick) ? f.blick : f.blick === 'ball' && flug ? flug : welt([0, 30, 15], f.ort, f.vorn);
      return { id: f.id, farbe: f.farbe, x: skelett.becken[0], y: skelett.becken[1], skelett, blick, vorn: [...eins(f.vorn), 0] };
    });
    // Ende und Anfang passen nicht aneinander: kurz ab- und einblenden
    const blende = Math.min(1, t / BLENDE, (dauer - t) / BLENDE);
    return { spieler, ball: flug, blende, dreh: t * 4, text: [...texte].reverse().find((x) => t >= x.t)?.text ?? '' };
  };
  const rollen = Object.fromEntries(figuren.filter((f) => f.buchstabe).map((f) => [f.id, f.buchstabe]));
  return {
    technik: true, farben: Object.fromEntries(figuren.map((f) => [f.id, f.farbe])), rollen, matten, dauer, kamera, zustand,
    bilder: [], voll: false,
  };
}
