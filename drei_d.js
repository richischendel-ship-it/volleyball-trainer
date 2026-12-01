// 3D-Darstellung ohne Bibliothek. Feld 90 × 180 (10 Einheiten = 1 m), Netz bei y = 90, z = Höhe.
// Hier die Kamera, das Zeichnen und die handgebaute Szene b03. Alle anderen Szenen baut szenen3d.js.

// Handhaltung relativ zur Schulter: [seitlich, nach vorn, nach oben]
export const POSEN = {
  bereit: { l: [3, 4, 0], r: [3, 4, 0], knie: 1.5 },
  tief: { l: [2.5, 3, -3], r: [2.5, 3, -3], knie: 3.5 },
  wurf: { l: [1.5, 4, 5], r: [1.5, 4, 5], knie: 0.5 },
  ausholen: { l: [2, 4, 6], r: [4, -3, 6], knie: 0 },
  schlag: { l: [3, 3, -4], r: [1, 5, 7], knie: 0 },
  block: { l: [2.2, 6, 8], r: [2.2, 6, 8], knie: 0 },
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
    const p = POSEN[pose], q = POSEN[pose2];
    return {
      id, farbe: szene.farben[id], x: mix(x, x2, u), y: mix(y, y2, u), h: mix(h, h2, u),
      l: mixListe(p.l, q.l, u), r: mixListe(p.r, q.r, u), knie: mix(p.knie, q.knie, u),
    };
  });
  let ball = null;
  if (a.ball) {
    ball = mixListe(a.ball, b.ball, u);
    const c = a.netz;
    if (c === undefined) ball[2] += Math.sin(Math.PI * u) * (a.bogen || 0);
    else if (u < c) ball[2] = a.ball[2] + (a.hoehe - a.ball[2]) * Math.sin((Math.PI / 2) * (u / c));
    else ball[2] = b.ball[2] + (a.hoehe - b.ball[2]) * Math.cos((Math.PI / 2) * ((u - c) / (1 - c)));
  }
  return { spieler, ball, text: (r < 0.5 ? a : b).text };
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

const FARBEN = { wir: ['#ffef08', '#fff9a8'], sie: ['#e8321f', '#ff8a7a'] };
const kreis = (x, y, rx, ry) => Array.from({ length: 13 }, (_, i) => [x + rx * Math.cos((i * Math.PI) / 6), y + ry * Math.sin((i * Math.PI) / 6), 0]);

/** Zeichnet ein Bild auf die Leinwand. */
export function zeichne3d(leinwand, szene, t, winkel, warte = null, namen = {}) {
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
    const o = (seite, vorn, hoch) => [f.x + seite * gross, f.y + vorn * v * gross, f.h + hoch * gross];
    const huefte = 9 - f.knie;
    const schulter = 15.5 - f.knie;
    // Der Schatten zeigt, wie hoch jemand springt
    flaeche(kreis(f.x, f.y, 4.5, 3), '#00000055');
    c.globalAlpha = 0.93;
    const dick = (punkte, d) => linie(punkte, voll, d * gross * p(o(0, 0, schulter)).s);
    for (const s of [-1, 1]) dick([o(s * 2.6, 0, 0), o(s * 2.2, f.knie * 1.1, huefte / 2), o(s * 1.4, -f.knie * 0.4, huefte)], 1.9);
    flaeche([o(-1.7, -f.knie * 0.4, huefte), o(1.7, -f.knie * 0.4, huefte), o(2.9, 0.5, schulter), o(-2.9, 0.5, schulter)], voll);
    dick([o(0, -f.knie * 0.4, huefte), o(0, 0.5, schulter - 0.5)], 3.4);
    for (const [s, hand] of [[-1, f.l], [1, f.r]]) {
      const ende = o(s * hand[0], hand[1], schulter + hand[2]);
      const ellbogen = o((s * (hand[0] + 3.2)) / 2 + s * 0.6, hand[1] * 0.45, schulter + hand[2] * 0.5);
      dick([o(s * 2.8, 0.5, schulter), ellbogen, ende], 1.5);
      const h = p(ende);
      c.beginPath(); c.arc(h.x, h.y, 1.2 * gross * h.s, 0, 7); c.fillStyle = hell; c.fill();
    }
    const kopf = p(o(0, 0.8, schulter + 3.6));
    c.beginPath(); c.arc(kopf.x, kopf.y, 2.3 * gross * kopf.s, 0, 7); c.fillStyle = voll; c.fill();
    c.globalAlpha = 1;
  };

  const ball = () => {
    const [x, y] = z.ball;
    flaeche(kreis(x, y, 2, 1.4), '#00000066');
    const s = p(z.ball);
    c.beginPath(); c.arc(s.x, s.y, 2 * s.s, 0, 7); c.fillStyle = '#fff'; c.fill();
    c.strokeStyle = '#14365c'; c.lineWidth = 0.5 * s.s; c.stroke();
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
