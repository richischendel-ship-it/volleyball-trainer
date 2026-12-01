// Aufwärm-Szenen (w11 bis w13) mit genau so vielen Figuren, wie zum Training kommen.
// Feld 90 × 180, Netz bei y = 90. Format wie in szenen3d.js.

const NETZ = 90;
const GRUNDLINIE = 3; // Start knapp vor der Grundlinie
const VOR_NETZ = 10; // 1 m Sicherheitsabstand zum Netz
const REIHE = 10; // mehr passen je Seite nicht nebeneinander, dann zwei Reihen

const namen = (n) => Array.from({ length: n }, (_, i) => `S${i + 1}`);
const runden = (v) => Math.round(v * 10) / 10;

/* ---------- w11 Netzläufe ---------- */

// [Überschrift, Gangart, Sekunden zum Netz, Schritt-Text, Blick zur Seite (-1 oder 1)]
const LAEUFE = [
  ['Locker laufen', 'lauf', 3, 'Locker zum Netz, rückwärts zurück zur Grundlinie.'],
  ['Kniehebelauf', 'kniehebe', 3.6, 'Kniehebelauf zum Netz, rückwärts zurück.'],
  ['Anfersen', 'anfersen', 3.6, 'Anfersen zum Netz, rückwärts zurück.'],
  ['Hopserlauf', 'hopser', 3.4, 'Hopserlauf zum Netz, rückwärts zurück.'],
  ['Side-Steps links', 'seit', 3.4, 'Side-Steps zum Netz, linke Schulter voraus, rückwärts zurück.', -1],
  ['Side-Steps rechts', 'seit', 3.4, 'Side-Steps zum Netz, rechte Schulter voraus, rückwärts zurück.', 1],
  ['Überkreuzschritte', 'kreuz', 3.6, 'Überkreuzschritte zum Netz, rückwärts zurück.', -1],
  ['Steigerungslauf', 'sprint', 2.4, 'Steigerungslauf zum Netz, vor dem Netz abbremsen, rückwärts zurück.'],
];

/** Startplätze auf beiden Grundlinien. Die erste Seite ist bei ungerader Zahl um eine Person stärker. */
function grundlinien(n) {
  return [0, 1].flatMap((s) => {
    const m = s ? Math.floor(n / 2) : Math.ceil(n / 2);
    const reihen = m > REIHE ? 2 : 1;
    return Array.from({ length: m }, (_, i) => {
      const tief = GRUNDLINIE + (i % reihen) * 14; // zweite Reihe versetzt davor
      return { x: runden((90 * (i + 0.5)) / m), tief, seite: s };
    });
  });
}

function netzlaeufe(n) {
  const ids = namen(n);
  const plaetze = grundlinien(n);
  // weg = 0 an der Grundlinie, 1 vor dem Netz. Alle laufen gleich weit, auch die zweite Reihe.
  const strecke = NETZ - VOR_NETZ - Math.max(GRUNDLINIE, ...plaetze.map((p) => p.tief));
  const bild = (text, schritt, weg, dauer, gang, blick) => ({
    text, schritt, dauer, ball: null,
    spieler: Object.fromEntries(ids.map((id, i) => {
      const { x, tief, seite } = plaetze[i];
      const y = tief + weg * strecke;
      const ort = [x, seite ? 2 * NETZ - y : y];
      const extra = gang ? { gang } : null;
      // Seitwärts: Blick quer zur Laufrichtung. Links und rechts gelten aus Sicht der laufenden Person.
      if (extra && blick) extra.zu = [x + (seite ? -blick : blick) * 1000, ort[1]];
      return [id, [...ort, 0, 'bereit', ...(extra ? [extra] : [])]];
    })),
  });
  const bilder = [];
  LAEUFE.forEach(([name, gang, dauer, , blick], k) => {
    const s = k + 1;
    bilder.push(bild(name, k ? s : 0, 0, dauer, gang, blick)); // Start, dann zum Netz
    bilder.push(bild(name, s, 1, 3.2, 'rueckwaerts')); // vor dem Netz, dann rückwärts
    bilder.push(bild(name, s, 0, 0.8)); // zurück an der Grundlinie, kurz sammeln
  });
  bilder.push(bild(LAEUFE.at(-1)[0], LAEUFE.length, 0, 0.8));
  return szene(ids, bilder, LAEUFE.map((l) => l[3]), { mx: 45, my: 90, rx: 58, ry: 100 });
}

/* ---------- Kreise für Kraft und Dehnen ---------- */

/** Ein Kreis bis 9 Personen, sonst je einer auf beiden Feldhälften. */
function kreise(n) {
  const gruppen = n > 9 ? [[Math.ceil(n / 2), 45], [Math.floor(n / 2), 135]] : [[n, 135]];
  return gruppen.flatMap(([m, my]) => {
    const radius = m < 3 ? 20 : m >= 9 ? 31 : Math.min(31, Math.max(28, 10 / Math.sin(Math.PI / m)));
    return Array.from({ length: m }, (_, i) => {
      // Halb versetzt, damit niemand direkt vor der Kreismitte die anderen verdeckt
      const w = ((i + 0.5) / m) * 2 * Math.PI;
      return { ort: [runden(45 + radius * Math.sin(w)), runden(my + radius * Math.cos(w))], mitte: [45, my] };
    });
  });
}

/**
 * uebungen: [[Überschrift, Schritt-Text, [[Pose, Sprunghöhe, Sekunden bis zu diesem Bild, Überschrift?], ...]], ...]
 * Jedes Bild bekommt als `dauer` die Zeit bis zum nächsten.
 */
function imKreis(n, uebungen) {
  const ids = namen(n);
  const plaetze = kreise(n);
  const folge = [['', 0, 'bereit', 0, 0]];
  uebungen.forEach(([name, , stufen], k) => {
    for (const [pose, h, sekunden, titel = name, spiegel = false] of stufen) folge.push([titel, k + 1, pose, h, sekunden, spiegel]);
  });
  folge.push(['', uebungen.length, 'bereit', 0, 1]);
  folge[0][0] = uebungen[0][0];
  folge.at(-1)[0] = folge.at(-2)[0];
  const bilder = folge.map(([text, schritt, pose, h, , spiegel], i) => ({
    text, schritt, ball: null, dauer: folge[i + 1]?.[4] ?? 1,
    spieler: Object.fromEntries(ids.map((id, j) => [id, [...plaetze[j].ort, h, pose, { zu: [...plaetze[j].mitte], ...(spiegel ? { spiegel: true } : {}) }]])),
  }));
  const voll = n > 9 ? { mx: 45, my: 90, rx: 58, ry: 100 } : { mx: 45, my: 118, rx: 50, ry: 58 };
  return szene(ids, bilder, uebungen.map((u) => u[1]), voll);
}

// Wiederholungen: runter in die Haltung, wieder hoch
const wdh = (mal, pose, zurueck = 'bereit', runter = 1, hoch = 0.9) =>
  Array.from({ length: mal }, () => [[pose, 0, runter], [zurueck, 0, hoch]]).flat();

const KRAFT = [
  ['Kniebeugen', 'Kniebeugen: tief gehen und wieder hoch.', wdh(3, 'kniebeuge')],
  ['Ausfallschritte', 'Ausfallschritte: großer Schritt, tief, zurück.', wdh(3, 'ausfallschritt', 'bereit', 1.1, 1)],
  ['Liegestütze', 'Liegestütze: Körper gestreckt, ab und auf.', [['liegestuetz', 0, 1.5], ...wdh(3, 'unterarmstuetz', 'liegestuetz')]],
  ['Unterarmstütz', 'Unterarmstütz: Körper gerade halten.', [['unterarmstuetz', 0, 1.2], ['unterarmstuetz', 0, 3]]],
  ['Seitstütz', 'Seitstütz: Hüfte hoch halten, dann Seitenwechsel.', [['seitstuetz', 0, 1.2], ['seitstuetz', 0, 2.5], ['unterarmstuetz', 0, 1], ['seitstuetz', 0, 1, 'Seitstütz', true], ['seitstuetz', 0, 2.5, 'Seitstütz', true]]],
  ['Sprünge', 'Beidbeinige Sprünge, weich landen.', [['bereit', 0, 1.5], ...Array.from({ length: 3 }, () => [['strecken', 9, 1.3], ['landung', 0, 1]]).flat(), ['bereit', 0, 0.8]]],
];

// Halten mit leichtem Nachgeben
const halten = (pose, titel, spiegel = false) => [[pose, 1.2], [pose, 1.8], ['bereit', 0.8], [pose, 0.8], [pose, 1.8]].map(([p, s]) => [p, 0, s, titel, spiegel]);
const beideSeiten = (name, pose) => [...halten(pose, `${name}: 1. Seite`), ['bereit', 0, 1, `${name}: Wechsel`], ...halten(pose, `${name}: 2. Seite`, true)];

const DEHNEN = [
  ['Schultern kreisen', 'Arme zur Seite und große Kreise.', [...wdh(3, 'armkreisen', 'strecken', 0.9, 0.9), ['armkreisen', 0, 0.9]]],
  ['Arm: 1. Seite', 'Arm quer vor die Brust, beide Seiten.', beideSeiten('Arm', 'schulterdehnen')],
  ['Hüftbeuger: 1. Seite', 'Tiefer Ausfallschritt, Hüfte nach vorn, beide Seiten.', beideSeiten('Hüftbeuger', 'hueftbeuger')],
  ['Beinrückseite: 1. Seite', 'Ein Bein gestreckt vor, Oberkörper nach vorn, beide Seiten.', beideSeiten('Beinrückseite', 'beinrueckseite')],
  ['Adduktoren: 1. Seite', 'Breite Grätsche, Gewicht zur Seite, beide Seiten.', beideSeiten('Adduktoren', 'adduktoren')],
  ['Waden: 1. Seite', 'Schrittstellung, hinteres Bein gestreckt, beide Seiten.', beideSeiten('Waden', 'wade')],
];

function szene(ids, bilder, schritte, voll) {
  return { farben: Object.fromEntries(ids.map((id) => [id, 'wir'])), voll, ruecksprung: true, schritte: [...schritte], bilder };
}

/** Szene für w11, w12 oder w13 mit genau n Figuren, sonst null. */
export function aufwaermSzene(id, n) {
  const anzahl = Math.max(1, Math.round(n) || 1);
  if (id === 'w11') return netzlaeufe(anzahl);
  if (id === 'w12') return imKreis(anzahl, KRAFT);
  if (id === 'w13') return imKreis(anzahl, DEHNEN);
  return null;
}
