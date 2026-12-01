import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POSEN, GANGARTEN, gangSkelett, gelenkeWelt, figurGroesse, kopfRichtung, schilderOrte, zeichne3d, zustand3d, schrittSekunden, wege3d, projizieren } from './drei_d.js';
import { technikSzene } from './skelett.js';
import { aufwaermSzene } from './aufwaermen3d.js';
import { szene3d } from './szenen3d.js';

const NEU = ['kniebeuge', 'ausfallschritt', 'liegestuetz', 'unterarmstuetz', 'seitstuetz', 'armkreisen', 'schulterdehnen', 'hueftbeuger', 'beinrueckseite', 'adduktoren', 'wade'];
const bild = (x, y, pose = 'bereit', extra, mehr = {}) => ({ text: '', ball: null, spieler: { A: [x, y, 0, pose, ...(extra ? [extra] : [])] }, ...mehr });
const szene = (...bilder) => ({ farben: { A: 'wir' }, bilder });
const lauf = (gang, von = 160, nach = 100) => szene(bild(45, von, 'bereit', { gang }), bild(45, nach), bild(45, nach));
// Blickwinkel des Körpers in Feldkoordinaten
const blick = (f) => { const [x, y] = gelenkeWelt(f).vorn; return Math.atan2(y, x); };
const gleich = (a, b) => Math.cos(a - b) > 0.99;
const abtasten = (s, von = 0.2, bis = 0.8) => Array.from({ length: 121 }, (_, i) => zustand3d(s, von + ((bis - von) * i) / 120).spieler[0]);

test('Alle neuen Posen gibt es, nichts liegt unter dem Boden', () => {
  for (const name of NEU) assert.ok(POSEN[name], name);
  for (const name of Object.keys(POSEN)) {
    for (const spiegel of [false, true]) {
      const f = zustand3d(szene(bild(45, 130, name, { spiegel }), bild(45, 130, name, { spiegel })), 0.5).spieler[0];
      for (const [k, [x, y, z]] of Object.entries(gelenkeWelt(f, 1.3).skelett)) {
        assert.ok([x, y, z].every(Number.isFinite) && z >= 0.3, `${name} ${k} ${z}`);
      }
      if (POSEN[name].sk) for (const k of ['lf', 'rf', 'l', 'r', 'lk', 'rk', 'le', 're']) assert.ok(f.sk[k][2] >= 0, `${name} ${k}`);
    }
  }
});

test('Bodenposen sind waagrecht, Hände oder Unterarme und Füße am Boden', () => {
  for (const name of ['liegestuetz', 'unterarmstuetz', 'seitstuetz']) {
    const { sk } = POSEN[name];
    const laenge = Math.hypot(sk.K[0] - sk.rf[0], sk.K[1] - sk.rf[1]);
    assert.ok(laenge > 15 && sk.K[2] - sk.rf[2] < 8, name);
    assert.ok(sk.rf[2] < 1 && sk.r[2] < 1, name);
  }
  assert.ok(POSEN.unterarmstuetz.sk.re[2] < 1 && POSEN.seitstuetz.sk.re[2] < 1);
  assert.ok(POSEN.seitstuetz.sk.l[2] > 14, 'freier Arm zeigt hoch');
  assert.ok(POSEN.hueftbeuger.sk.lk[2] < 1 && POSEN.ausfallschritt.sk.lk[2] > 1, 'Knie am Boden nur beim Hüftbeuger');
});

test('Spiegeln tauscht linke und rechte Seite', () => {
  const nimm = (spiegel) => zustand3d(szene(bild(45, 130, 'ausfallschritt', { spiegel }), bild(45, 130, 'ausfallschritt', { spiegel })), 0.5).spieler[0].sk;
  assert.ok(nimm(false).rf[1] > 0 && nimm(true).lf[1] > 0);
  assert.equal(nimm(true).lf[0], -nimm(false).rf[0]);
});

test('Gangarten sind an ihrer Beinarbeit erkennbar', () => {
  const hoechstes = (s, wert) => Math.max(...abtasten(s).map(wert));
  // Kniehebelauf: Knie bis Hüfthöhe, Arme gegengleich
  assert.ok(hoechstes(lauf('kniehebe'), (f) => f.sk.rk[2] - f.sk.H[2]) > 0);
  assert.ok(hoechstes(lauf('lauf'), (f) => f.sk.rk[2] - f.sk.H[2]) < -2);
  const hoch = gangSkelett('kniehebe', Math.PI); // rechtes Bein oben
  assert.ok(hoch.rk[2] >= hoch.H[2] && hoch.l[1] > hoch.r[1], 'linker Arm vorn, wenn rechtes Knie oben');
  // Anfersen: Ferse auf Gesäßhöhe, hinter dem Körper, Oberschenkel bleibt unten
  const fersen = gangSkelett('anfersen', Math.PI);
  assert.ok(fersen.rf[2] >= fersen.H[2] && fersen.rf[1] < -2 && fersen.rk[2] < fersen.H[2] - 3);
  // Hopser: beide Füße in der Luft
  assert.ok(hoechstes(lauf('hopser'), (f) => Math.min(f.sk.lf[2], f.sk.rf[2])) > 2);
  // Seitschritt öffnet und schließt, Überkreuzschritt kreuzt vorn und hinten
  const breite = abtasten(lauf('seit')).map((f) => f.sk.rf[0] - f.sk.lf[0]);
  assert.ok(Math.max(...breite) > 10 && Math.min(...breite) < 5 && Math.min(...breite) > 0);
  const kreuz = abtasten(lauf('kreuz')).map((f) => f.sk.rf[0] - f.sk.lf[0]);
  assert.ok(Math.min(...kreuz) < -4 && Math.max(...kreuz) > 4);
  // Sprint: deutlich mehr Vorlage und längere Schritte
  assert.ok(gangSkelett('sprint', 0).S[1] > gangSkelett('lauf', 0).S[1] + 1.5);
  assert.ok(GANGARTEN.sprint.schritt > GANGARTEN.lauf.schritt);
});

test('Blick: vorwärts in Laufrichtung, rückwärts zum Netz, seitwärts quer', () => {
  const weg = -Math.PI / 2; // zum Netz (kleineres y)
  for (const gang of ['lauf', 'kniehebe', 'anfersen', 'hopser', 'sprint']) assert.ok(gleich(blick(abtasten(lauf(gang), 0.5, 0.5)[0]), weg), gang);
  assert.ok(gleich(blick(zustand3d(lauf('rueckwaerts', 100, 160), 0.5).spieler[0]), weg), 'rückwärts bleibt der Blick zum Netz');
  for (const gang of ['seit', 'kreuz']) assert.ok(Math.abs(Math.cos(blick(zustand3d(lauf(gang), 0.5).spieler[0]) - weg)) < 0.01, gang);
});

test('extra.zu dreht die Person zum Punkt, auch beim Seitschritt', () => {
  const mitte = [45, 135];
  for (const [x, y] of [[20, 135], [70, 135], [45, 160], [45, 110]]) {
    const f = zustand3d(szene(bild(x, y, 'bereit', { zu: mitte }), bild(x, y, 'bereit', { zu: mitte })), 0.5).spieler[0];
    assert.ok(gleich(blick(f), Math.atan2(135 - y, 45 - x)), `${x},${y}`);
  }
  const s = szene(bild(45, 160, 'bereit', { gang: 'seit', zu: [900, 160] }), bild(45, 100), bild(45, 100));
  assert.ok(gleich(blick(zustand3d(s, 0.5).spieler[0]), 0));
});

test('Dauer: vorgegeben gilt, sonst nach Gangart; Schritte hängen an der Strecke', () => {
  const s = lauf('lauf');
  s.bilder[0].dauer = 5.5;
  assert.equal(schrittSekunden(s, 0.4), 5.5);
  assert.ok(schrittSekunden(lauf('kniehebe'), 0.4) > schrittSekunden(lauf('sprint'), 0.4));
  const phase = (gang) => zustand3d(lauf(gang), 0.999).spieler[0].gang.phase;
  assert.ok(phase('kniehebe') > phase('sprint') * 2);
  assert.equal(zustand3d(lauf('kniehebe'), 1.5).spieler[0].gang.staerke, 0);
});

test('Gleiche Gangart über mehrere Schritte läuft ohne Halt durch', () => {
  const g = { gang: 'lauf' };
  const s = szene(bild(20, 170, 'bereit', g), bild(20, 140, 'bereit', g), bild(20, 110), bild(20, 110));
  assert.equal(zustand3d(s, 1).spieler[0].gang.staerke, 1);
});

test('Gesicht dreht sich höchstens 80 Grad vom Körper weg', () => {
  for (let w = 0; w < 6.3; w += 0.3) {
    const d = kopfRichtung([0, 0, 18], [30 * Math.cos(w), 30 * Math.sin(w), 10], [1, 0, 0]);
    assert.ok(Math.abs(Math.atan2(d[1], d[0])) <= 1.4001 && Math.abs(Math.hypot(...d) - 1) < 1e-9);
  }
  assert.ok(kopfRichtung([0, 0, 18], [0.5, 0.5, 60], [1, 0, 0])[1] < 0.2, 'Ball senkrecht darüber dreht den Kopf kaum');
});

test('Buchstaben überdecken sich nicht, auch bei 18 dicht stehenden Figuren', () => {
  const figuren = Array.from({ length: 18 }, (_, i) => ({ id: `S${i}`, name: 'ZAMDL'[i % 5], kopf: { x: 200 + (i % 9) * 26, y: 400 + Math.floor(i / 9) * 30, r: 12 }, b: 36, h: 36 }));
  const orte = schilderOrte(figuren, 720, 900);
  assert.equal(orte.length, 18);
  for (const [i, a] of orte.entries()) {
    assert.ok(a.ort.x >= 18 && a.ort.x <= 702 && a.ort.y >= 18);
    for (const b of orte.slice(i + 1)) assert.ok(Math.abs(a.ort.x - b.ort.x) >= 36 || Math.abs(a.ort.y - b.ort.y) >= 36, `${a.id} ${b.id}`);
  }
});

const technik = () => technikSzene({
  dauer: 2, kamera: { ziel: [45, 110, 12], breite: 35, neigung: 0.3, winkel: 0.5 },
  figuren: [{ id: 'A', farbe: 'wir', buchstabe: 'Z', ort: [45, 110], vorn: [0, -1], blick: 'ball', bilder: [{ t: 0 }, { t: 1, handR: [2, 3, 16] }] }],
  ball: [{ t: 0, an: ['A', 'handR'] }, { t: 1, ort: [45, 70, 2] }],
});

test('Technik-Szenen werden durchgereicht, Kamera zielt in die Bildmitte', () => {
  const s = technik();
  assert.deepEqual(zustand3d(s, 0.7), s.zustand(0.7));
  assert.equal(schrittSekunden(s, 3.2), 1);
  assert.deepEqual(wege3d(s, 0.3), []);
  assert.equal(figurGroesse(s), 1);
  for (const winkel of [0, 1.7, 4]) {
    const m = projizieren(s.kamera.ziel, winkel, 720, 900, s.kamera);
    assert.deepEqual([m.x, m.y], [360, 450]);
    assert.ok(Math.abs(m.s - 720 / 35) < 1e-9);
  }
});

// Zeichenfläche ohne Browser: zählt Texte und prüft, dass nie ungültige Zahlen gezeichnet werden
function leinwand() {
  const texte = [];
  const c = new Proxy({}, {
    get: (ziel, name) => {
      if (name in ziel) return ziel[name];
      if (name === 'measureText') return (t) => ({ width: t.length * 10 });
      if (name === 'createRadialGradient') return () => ({ addColorStop() {} });
      return (...werte) => {
        if (name === 'fillText') texte.push(werte[0]);
        for (const w of werte) if (typeof w === 'number') assert.ok(Number.isFinite(w), String(name));
      };
    },
  });
  return { width: 720, height: 900, getContext: () => c, texte };
}

test('Zeichnen läuft für alle Szenenarten, Z wird als S angezeigt', () => {
  const szenen = [szene3d('b03'), szene3d('a08'), szene3d('p12'), aufwaermSzene('w11', 18), aufwaermSzene('w12', 18), aufwaermSzene('w13', 7), technik()];
  for (const s of szenen) {
    for (let t = 0; t < Math.min(s.bilder.length || 2, 60); t += 0.37) for (const w of [0.35, 3.5]) zeichne3d(leinwand(), s, t, w);
  }
  const l = leinwand();
  zeichne3d(l, technik(), 0.2);
  assert.ok(l.texte.includes('S') && !l.texte.includes('Z'));
  const m = leinwand();
  zeichne3d(m, szene3d('b03'), 0, 0.75, null, { M: 'M', A: 'Z', a: 'T' });
  // Rückennummern sind Zahlen, geprüft werden hier nur die Buchstaben über den Köpfen
  assert.deepEqual(m.texte.filter((t) => /^[A-Z]$/.test(t)).slice(-3).sort(), ['M', 'S', 'T']);
});
