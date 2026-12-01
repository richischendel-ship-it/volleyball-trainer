// 3D-Darstellung ohne Bibliothek. Feld 90 × 180 (10 Einheiten = 1 m), Netz bei y = 90, z = Höhe.
// Hier die Kamera, das Zeichnen und die handgebaute Szene b03. Alle anderen Szenen baut szenen3d.js.

// Haltung: Hände relativ zur Schulter [seitlich, nach vorn, nach oben],
// knie = wie tief, lehnen = Oberkörper nach vorn (+) oder Bogenspannung nach hinten (-)
export const POSEN = {
  bereit: { l: [3, 4, 0], r: [3, 4, 0], knie: 1.5, lehnen: 0.4 },
  tief: { l: [2.5, 3, -3], r: [2.5, 3, -3], knie: 3.5, lehnen: 1.2 },
  wurf: { l: [1.5, 4, 5], r: [1.5, 4, 5], knie: 0.5, lehnen: 0 },
  zuspiel: { l: [1.2, 2.5, 7], r: [1.2, 2.5, 7], knie: 0.5, lehnen: -0.3 },
  // Armschwung: tief in die Knie, beide Arme weit nach hinten
  schwung: { l: [3.5, -5, -3.5], r: [3.5, -5, -3.5], knie: 4.2, lehnen: 2.2 },
  // Bogenspannung: linke Hand zeigt zum Ball, rechte Hand hinter dem Kopf
  ausholen: { l: [2, 4, 7], r: [4.2, -4, 4.5], knie: 0, lehnen: -1.8 },
  schlag: { l: [3, 3, -2], r: [1, 3, 8.5], knie: 0, lehnen: 0.3 },
  durchschwung: { l: [3, 1, -5], r: [-1.5, 5, -4], knie: 0.3, lehnen: 1.8 },
  block: { l: [2.2, 6, 8], r: [2.2, 6, 8], knie: 0, lehnen: 0.2 },
  strecken: { l: [2.5, 0.5, 8.5], r: [2.5, 0.5, 8.5], knie: 0, lehnen: -0.4 },
  landung: { l: [4, 3.5, -3], r: [4, 3.5, -3], knie: 3.8, lehnen: 1.3 },
};

// Je Spieler: [x, y, Sprunghöhe, Pose]. Blickrichtung zeigt immer zum Netz.
const bild = (text, M, A, a, ball) => ({ text, spieler: { M, A, a }, ball });

export const SZENEN3D = {
  b03: {
    farben: { M: 'wir', A: 'wir', a: 'sie' },
    bilder: [
      bild('Mitte wartet in der Netzmitte', [48, 98, 0, 'bereit'], [12, 98, 0, 'bereit'], [14, 70, 0, 'wurf'], [17, 68, 17]),
      bild('Angreifer wirft sich den Ball an', [46, 98, 0, 'bereit'], [13, 98, 0, 'bereit'], [14, 72, 0, 'wurf'], [15, 80, 34]),
      bild('Mitte schließt mit Kreuzschritt', [30, 98, 0, 'tief'], [14, 98, 0, 'tief'], [14, 76, 0, 'tief'], [15, 83, 39]),
      bild('Gemeinsam abspringen', [23, 97, 1, 'tief'], [13, 97, 1, 'tief'], [14, 80, 6, 'ausholen'], [16, 83, 34]),
      bild('Hände hoch und über das Netz', [23, 96, 10, 'block'], [13, 96, 10, 'block'], [15, 82, 9, 'schlag'], [18, 87, 28]),
      bild('Der Block nimmt das Feld weg', [23, 96, 8, 'block'], [13, 96, 8, 'block'], [15, 82, 4, 'schlag'], [20, 76, 12]),
      bild('Sauber landen, kein Netzkontakt', [24, 98, 0, 'tief'], [13, 98, 0, 'tief'], [14, 78, 0, 'tief'], [24, 62, 2]),
    ],
  },
};

const mix = (a, b, u) => a + (b - a) * u;
const mixListe = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
const grenze = (v) => Math.min(1, Math.max(0, v));
/** Anteil von r zwischen von und bis, weich anfahrend und bremsend. */
const stueck = (r, von, bis) => { const x = grenze((r - von) / (bis - von)); return x * x * (3 - 2 * x); };
const NETZ = 90;
const SCHRITT = 12; // Länge eines Laufschritts (1,2 m)

const mischPose = (a, b, u) => ({
  l: mixListe(a.l, b.l, u), r: mixListe(a.r, b.r, u), knie: mix(a.knie, b.knie, u), lehnen: mix(a.lehnen, b.lehnen, u),
});

/** Nacheinander durch mehrere Haltungen: [[ab wann, Haltung], ...] */
function ablauf(r, stufen) {
  let jetzt = stufen[0][1];
  for (let i = 1; i < stufen.length; i++) {
    const [bis, pose, von = stufen[i - 1][0]] = stufen[i];
    jetzt = mischPose(jetzt, pose, stueck(r, von, bis));
  }
  return jetzt;
}

/**
 * Bewegung eines Spielers in einem Schritt (r = 0..1).
 * weg = Anteil der Strecke am Boden, h = Höhe, pose = Haltung.
 */
export function bewegung(h0, h1, pose0, pose1, r) {
  const a = POSEN[pose0], b = POSEN[pose1];
  const hoch0 = h0 >= 3, hoch1 = h1 >= 3;
  if (!hoch0 && hoch1) {
    // Anlauf, Stemmschritt mit Armschwung, dann Flugbahn: unten schnell, oben kurz hängen
    const flug = grenze((r - 0.6) / 0.4);
    const oben = pose1 === 'schlag' ? POSEN.ausholen : b;
    return {
      weg: 0.85 * stueck(r, 0, 0.52) + 0.15 * flug,
      h: h0 * (1 - stueck(r, 0, 0.3)) + (flug ? h1 * (1 - (1 - flug) ** 2) : 0),
      pose: ablauf(r, [[0, a], [0.5, POSEN.schwung, 0.28], [0.9, oben, 0.62], [1, b, 0.9]]),
    };
  }
  if (hoch0 && !hoch1) {
    // Oben schlagen oder blocken, fallen, auf beiden Beinen abfedern, aufrichten
    const fall = grenze((r - 0.22) / 0.34);
    const angriff = pose0 === 'ausholen' || pose0 === 'schlag';
    const stufen = angriff
      ? [[0, a], [0.1, POSEN.schlag], [0.32, POSEN.durchschwung], [0.56, POSEN.landung, 0.4], [1, b, 0.74]]
      : [[0, a], [0.56, POSEN.landung, 0.3], [1, b, 0.74]];
    return {
      weg: 0.15 * stueck(r, 0, 0.56) + 0.85 * stueck(r, 0.72, 1),
      h: r < 0.56 ? h0 * (1 - fall ** 2) : h1 * stueck(r, 0.74, 1),
      pose: ablauf(r, stufen),
    };
  }
  const u = stueck(r, 0, 1);
  return { weg: u, h: mix(h0, h1, u), pose: mischPose(a, b, u) };
}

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

/** Wie lange der laufende Schritt dauert: lange Laufwege brauchen mehr Zeit (1 = normal). */
export function schrittDauer(szene, t) {
  const n = szene.bilder.length;
  const k = Math.floor(((t % n) + n) % n);
  const a = szene.bilder[k], b = szene.bilder[Math.min(k + 1, n - 1)];
  const weit = Math.max(...Object.entries(a.spieler).map(([id, [x, y]]) => Math.hypot(b.spieler[id][0] - x, b.spieler[id][1] - y)));
  return Math.min(4, Math.max(1, weit / 35));
}

/** Zustand zum Zeitpunkt t (in Schritten, läuft endlos). Das letzte Bild bleibt kurz stehen. */
export function zustand3d(szene, t) {
  const n = szene.bilder.length;
  const z = ((t % n) + n) % n;
  const k = Math.floor(z);
  const r = k === n - 1 ? 0 : z - k;
  const u = r * r * (3 - 2 * r);
  const a = szene.bilder[k];
  const b = szene.bilder[Math.min(k + 1, n - 1)];
  const spieler = Object.entries(a.spieler).map(([id, [x, y, h, pose]]) => {
    const [x2, y2, h2, pose2] = b.spieler[id];
    const m = bewegung(h, h2, pose, pose2, r);
    const g = gangArt([x, y], [x2, y2]);
    // Schritte hängen an der Strecke, nicht an der Uhr: wer steht, steht still
    let bisher = 0;
    for (let i = 0; i < k; i++) {
      const p = szene.bilder[i].spieler[id], q = szene.bilder[i + 1].spieler[id];
      bisher += Math.hypot(q[0] - p[0], q[1] - p[1]);
    }
    const boden = grenze(1 - m.h / 2);
    const laeuft = g.strecke > 3 ? grenze(Math.min(m.weg, 1 - m.weg) * 6) * boden : 0;
    return {
      id, farbe: szene.farben[id], x: mix(x, x2, m.weg), y: mix(y, y2, m.weg), h: m.h, ...m.pose,
      gang: { phase: ((bisher + m.weg * g.strecke) / SCHRITT) * Math.PI, staerke: laeuft, seit: g.seit },
      dreh: g.dreh * grenze(Math.min(m.weg, 1 - m.weg) * 5),
    };
  });
  let ball = null;
  if (a.ball) {
    // Geschlagene Bälle bleiben kurz an der Hand und fliegen dann schnell
    const w = a.hart ? grenze((r - 0.1) / 0.65) : u;
    ball = mixListe(a.ball, b.ball, w);
    const c = a.netz;
    if (c === undefined) ball[2] += Math.sin(Math.PI * w) * (a.bogen || 0);
    else if (w < c) ball[2] = a.ball[2] + (a.hoehe - a.ball[2]) * Math.sin((Math.PI / 2) * (w / c));
    else ball[2] = b.ball[2] + (a.hoehe - b.ball[2]) * Math.cos((Math.PI / 2) * ((w - c) / (1 - c)));
  }
  // Der Ball dreht sich so weit, wie er geflogen ist
  let flugweg = 0;
  for (let i = 0; i < k; i++) {
    const p = szene.bilder[i].ball, q = szene.bilder[i + 1].ball;
    if (p && q) flugweg += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  }
  if (ball) flugweg += Math.hypot(ball[0] - a.ball[0], ball[1] - a.ball[1], ball[2] - a.ball[2]);
  return { spieler, ball, dreh: flugweg / 6, text: (r < 0.5 ? a : b).text };
}

/** Wege im kommenden Schritt, für Spieler am Boden, für den Ball in der Luft. */
export function wege3d(szene, t) {
  const n = szene.bilder.length;
  const k = Math.floor(((t % n) + n) % n);
  if (k >= n - (szene.ruecksprung ? 2 : 1)) return [];
  const a = szene.bilder[k], b = szene.bilder[k + 1];
  const liste = Object.entries(a.spieler).map(([id, [x, y]]) => ({ von: [x, y, 0], nach: [b.spieler[id][0], b.spieler[id][1], 0], farbe: szene.farben[id] }));
  if (a.ball) liste.push({ von: a.ball, nach: b.ball, farbe: 'ball' });
  return liste.filter((w) => Math.hypot(...w.nach.map((v, i) => v - w.von[i])) > 5);
}

/**
 * Perspektive: Die Kamera kreist um das Feld. Gibt Bildschirmpunkt, Maßstab und Tiefe zurück.
 * voll = ganzes Feld im Bild, sonst nah am Netz (Doppelblock).
 */
export function projizieren([x, y, z], winkel, breite, hoehe, voll = false) {
  const dx = x - (voll ? 45 : 22), dy = y - 90, dz = z - 14;
  const cos = Math.cos(winkel), sin = Math.sin(winkel);
  const quer = dx * cos - dy * sin;
  const nah = dx * sin + dy * cos;
  const neigung = voll ? 0.66 : 0.34;
  const abstand = voll ? 420 : 250;
  const tiefe = abstand - (nah * Math.cos(neigung) + dz * Math.sin(neigung));
  const oben = dz * Math.cos(neigung) - nah * Math.sin(neigung);
  let zoom = breite * 2.7;
  if (voll) {
    // So groß wie möglich, dass das gedrehte Feld in Breite und Höhe passt
    const halbBreit = Math.abs(cos) * 62 + Math.abs(sin) * 108;
    const halbHoch = (Math.abs(cos) * 108 + Math.abs(sin) * 62) * Math.sin(neigung) + 22;
    zoom = Math.min((breite * 0.47) / halbBreit, (hoehe * 0.45) / halbHoch) * abstand * 1.12;
  }
  const s = zoom / tiefe;
  return { x: breite / 2 + quer * s, y: hoehe * (voll ? 0.53 : 0.52) - oben * s, s, tiefe };
}

// Zwei Ball-Looks, selbst gezeichnet: Grundfarbe und die Farben der geschwungenen Felder
export const BAELLE = {
  blaugelb: { name: 'Blau-gelb', grund: '#ffd21c', felder: ['#1c4fb4', '#1c4fb4', '#1c4fb4'] },
  gruenrot: { name: 'Grün-rot-weiß', grund: '#f6f5f0', felder: ['#17874b', '#d52f27', '#17874b'] },
};

/** Volleyball mit drei geschwungenen Bahnen aus je zwei Streifen, dreht sich mit dem Flug. */
export function zeichneBall(c, x, y, radius, drehung, art = 'blaugelb') {
  const { grund, felder } = BAELLE[art] ?? BAELLE.blaugelb;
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

const FARBEN = { wir: ['#ffef08', '#fff9a8'], sie: ['#e8321f', '#ff8a7a'] };
const kreis = (x, y, rx, ry) => Array.from({ length: 13 }, (_, i) => [x + rx * Math.cos((i * Math.PI) / 6), y + ry * Math.sin((i * Math.PI) / 6), 0]);

/** Zeichnet ein Bild auf die Leinwand. */
export function zeichne3d(leinwand, szene, t, winkel, warte = null, namen = {}, ballArt = 'blaugelb') {
  const c = leinwand.getContext('2d');
  const B = leinwand.width, H = leinwand.height;
  const p = (punkt) => projizieren(punkt, winkel, B, H, szene.voll);
  const gross = szene.voll ? 1.3 : 1; // Figuren in der Gesamtansicht etwas größer
  const z = zustand3d(szene, t);
  const pfad = (punkte) => {
    c.beginPath();
    punkte.forEach((q, i) => { const s = p(q); c[i ? 'lineTo' : 'moveTo'](s.x, s.y); });
  };
  const flaeche = (punkte, farbe) => { pfad(punkte); c.closePath(); c.fillStyle = farbe; c.fill(); };
  const linie = (punkte, farbe, dicke) => { pfad(punkte); c.strokeStyle = farbe; c.lineWidth = dicke; c.stroke(); };
  const rechteck = (y1, y2) => [[0, y1, 0], [90, y1, 0], [90, y2, 0], [0, y2, 0]];

  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.fillStyle = '#141416';
  c.fillRect(0, 0, B, H);
  // Kariertes Gitter wie auf einer Taktiktafel
  c.strokeStyle = '#ffffff12';
  c.lineWidth = 1;
  for (let i = 0; i <= B; i += B / 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); }
  for (let i = 0; i <= H; i += B / 14) { c.beginPath(); c.moveTo(0, i); c.lineTo(B, i); c.stroke(); }

  flaeche(rechteck(0, 60), '#f2a088');
  flaeche(rechteck(60, 120), '#d9603a');
  flaeche(rechteck(120, 180), '#f2a088');
  for (const y of [0, 60, 90, 120, 180]) linie([[0, y, 0], [90, y, 0]], '#fff', B / 300);
  for (const x of [0, 90]) linie([[x, 0, 0], [x, 180, 0]], '#fff', B / 300);

  for (const [x, y] of szene.matten ?? []) flaeche([[x - 9, y - 6, 0], [x + 9, y - 6, 0], [x + 9, y + 6, 0], [x - 9, y + 6, 0]], '#2f6fb5');

  // Warteplätze neben dem Feld
  if (warte) {
    c.setLineDash([B / 100, B / 130]);
    warte.punkte.slice(0, warte.anzahl).forEach(([x, y]) => linie(kreis(x, y, 5, 5), '#fff', B / 280));
    c.setLineDash([]);
  }

  // Pfeile für den nächsten Schritt
  for (const w of wege3d(szene, t)) {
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

  const netz = () => {
    for (let x = 0; x <= 90; x += 3) linie([[x, 90, 14], [x, 90, 24]], '#ffffff55', 1);
    for (let h = 14; h <= 24; h += 2.5) linie([[0, 90, h], [90, 90, h]], '#ffffff55', 1);
    linie([[0, 90, 24], [90, 90, 24]], '#fff', B / 130);
    for (const x of [-4, 94]) linie([[x, 90, 0], [x, 90, 26]], '#cfd2d8', B / 110);
    for (const x of [0, 90]) linie([[x, 90, 24], [x, 90, 34]], '#e8321f', B / 200);
  };

  const figur = (f) => {
    const [voll, hell] = FARBEN[f.farbe];
    const v = f.y > 90 ? -1 : 1; // Richtung zum Netz
    const cos = Math.cos(f.dreh), sin = Math.sin(f.dreh);
    const { phase, staerke, seit } = f.gang;
    const wippen = Math.abs(Math.cos(phase)) * 0.9 * staerke;
    // Punkt am Körper: seitlich, nach vorn (Blickrichtung), nach oben
    const o = (seite, vorn, hoch) => {
      const lx = seite * gross, ly = vorn * v * gross;
      return [f.x + lx * cos - ly * sin, f.y + lx * sin + ly * cos, f.h + hoch * gross];
    };
    const luft = grenze(f.h / 8); // in der Luft Beine leicht anwinkeln
    // In der Luft und beim Laufen sind die Beine gestreckter
    const knie = f.knie * (1 - 0.8 * luft) * (1 - 0.6 * staerke);
    const huefte = 9 - knie + wippen;
    const schulter = 15.5 - knie + wippen;
    const lehnen = f.lehnen + (seit ? 0 : 1.4 * staerke);
    // Der Schatten zeigt, wie hoch jemand springt
    flaeche(kreis(f.x, f.y, 4.5 - 1.5 * luft, 3 - luft), '#00000055');
    c.globalAlpha = 0.93;
    const dick = (punkte, d) => linie(punkte, voll, d * gross * p(o(0, 0, schulter)).s);
    for (const s of [-1, 1]) {
      const takt = phase + (s > 0 ? Math.PI : 0);
      const vor = (seit ? 0 : Math.sin(takt) * 4.6 * staerke) - 2.4 * luft;
      const quer = seit ? Math.sin(takt) * 2.4 * staerke : 0;
      const heben = Math.max(0, Math.cos(takt)) * 3.2 * staerke + 2.2 * luft;
      const fuss = o(s * 2.6 + quer, vor, heben);
      const gelenk = o(s * 2.2 + quer / 2, knie * 0.75 + vor * 0.5 + heben * 0.6 + luft, huefte / 2 + heben * 0.6);
      dick([fuss, gelenk, o(s * 1.4, -knie * 0.5, huefte)], 1.9);
      const sohle = p(fuss);
      c.beginPath(); c.arc(sohle.x, sohle.y, 1.1 * gross * sohle.s, 0, 7); c.fillStyle = hell; c.fill();
    }
    flaeche([o(-1.7, -knie * 0.5, huefte), o(1.7, -knie * 0.5, huefte), o(2.9, lehnen, schulter), o(-2.9, lehnen, schulter)], voll);
    dick([o(0, -knie * 0.5, huefte), o(0, lehnen, schulter - 0.5)], 3.4);
    for (const [s, pose] of [[-1, f.l], [1, f.r]]) {
      // Beim Laufen schwingen die Arme gegen die Beine, beim Seitschritt bleiben die Hände oben
      const takt = phase + (s > 0 ? Math.PI : 0);
      const lauf = [3.2, -Math.sin(takt) * 5, -3.5 + Math.max(0, -Math.sin(takt)) * 2];
      const hand = mixListe(pose, lauf, seit ? 0 : staerke * 0.9);
      const ende = o(s * hand[0], lehnen + hand[1], schulter + hand[2]);
      const ellbogen = o((s * (hand[0] + 3.2)) / 2 + s * 0.8, lehnen + hand[1] * 0.35 - 0.8, schulter + hand[2] * 0.4 - 0.6);
      dick([o(s * 2.8, lehnen, schulter), ellbogen, ende], 1.5);
      const h = p(ende);
      c.beginPath(); c.arc(h.x, h.y, 1.2 * gross * h.s, 0, 7); c.fillStyle = hell; c.fill();
    }
    const kopf = p(o(0, lehnen + 0.4, schulter + 3.6));
    c.beginPath(); c.arc(kopf.x, kopf.y, 2.3 * gross * kopf.s, 0, 7); c.fillStyle = voll; c.fill();
    c.globalAlpha = 1;
  };

  const ball = () => {
    const [x, y] = z.ball;
    flaeche(kreis(x, y, 2.4, 1.6), '#00000066');
    const s = p(z.ball);
    zeichneBall(c, s.x, s.y, 2.7 * s.s, z.dreh, ballArt);
  };

  // Von hinten nach vorn: erst die Seite hinter dem Netz, dann das Netz, dann die Seite davor
  const kameraUnten = Math.cos(winkel) >= 0;
  const dinge = [
    ...z.spieler.map((f) => ({ y: f.y, tiefe: p([f.x, f.y, 10]).tiefe, malen: () => figur(f) })),
    ...(z.ball ? [{ y: z.ball[1], tiefe: p(z.ball).tiefe, malen: ball }] : []),
  ].sort((a, b) => b.tiefe - a.tiefe);
  const davor = (d) => (d.y > 90) === kameraUnten;
  dinge.filter((d) => !davor(d)).forEach((d) => d.malen());
  netz();
  dinge.filter(davor).forEach((d) => d.malen());

  // Positionsschilder über den Köpfen, immer im Vordergrund
  c.font = `800 ${Math.round(B / 28)}px Montserrat, "Segoe UI", sans-serif`;
  c.textAlign = 'center';
  const belegt = [];
  for (const f of [...z.spieler].sort((a, b) => a.x - b.x)) {
    if (!namen[f.id]) continue;
    const kopf = p([f.x, f.y, f.h + 27 * gross - f.knie]);
    const breit = c.measureText(namen[f.id]).width + B / 40, hoch = B / 19;
    let y = kopf.y;
    // Schilder nicht übereinander legen
    while (belegt.some((s) => Math.abs(s.x - kopf.x) < (s.breit + breit) / 2 && Math.abs(s.y - y) < hoch)) y -= hoch;
    belegt.push({ x: kopf.x, y, breit });
    const ziel = p([f.x, f.y, f.h + 22 * gross - f.knie]);
    c.strokeStyle = FARBEN[f.farbe][0];
    c.lineWidth = B / 300;
    c.beginPath(); c.moveTo(kopf.x, y); c.lineTo(ziel.x, ziel.y); c.stroke();
    c.fillStyle = '#000c';
    c.fillRect(kopf.x - breit / 2, y - hoch * 0.7, breit, hoch);
    c.fillStyle = '#fff';
    c.fillText(namen[f.id], kopf.x, y);
  }

  c.fillStyle = '#fff';
  c.font = `800 ${Math.round(B / 22)}px Montserrat, "Segoe UI", sans-serif`;
  c.textAlign = 'center';
  c.fillText(z.text.toUpperCase(), B / 2, B / 10, B * 0.94);
}
