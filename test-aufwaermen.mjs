import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aufwaermSzene } from './aufwaermen3d.js';
import { ORGA, beteiligung } from './orga.js';
import { UEBUNGEN } from './uebungen.js';

const IDS = ['w11', 'w12', 'w13'];
const ANZAHLEN = Array.from({ length: 24 }, (_, i) => i + 1);
const orte = (bild) => Object.values(bild.spieler);
const kleinsterAbstand = (punkte) => Math.min(Infinity, ...punkte.flatMap(([x, y], i) => punkte.slice(i + 1).map(([x2, y2]) => Math.hypot(x2 - x, y2 - y))));

test('Aufwärmen: nur w11 bis w13', () => {
  assert.equal(aufwaermSzene('w14', 12), null);
  assert.equal(aufwaermSzene('b03', 12), null);
});

test('Aufwärmen: genau n Figuren, alle im Feld, Format passt', () => {
  for (const id of IDS) {
    for (const n of ANZAHLEN) {
      const s = aufwaermSzene(id, n);
      const wer = Object.keys(s.farben);
      assert.equal(wer.length, n, `${id} ${n}`);
      assert.ok(Object.values(s.farben).every((f) => f === 'wir'));
      assert.equal(s.bilder[0].schritt, 0);
      for (const [i, b] of s.bilder.entries()) {
        assert.deepEqual(Object.keys(b.spieler), wer);
        assert.ok(b.text && b.dauer > 0 && b.ball === null, `${id} ${n} Bild ${i}`);
        assert.ok(Number.isInteger(b.schritt) && b.schritt >= 0 && b.schritt <= s.schritte.length);
        if (i) assert.ok(b.schritt >= 1 && b.schritt >= s.bilder[i - 1].schritt);
        for (const [x, y, h] of orte(b)) assert.ok(x >= 0 && x <= 90 && y >= 0 && y <= 180 && h >= 0, `${id} ${n}: ${x},${y}`);
      }
      assert.equal(new Set(s.bilder.map((b) => b.schritt)).size, s.schritte.length + 1);
      assert.deepEqual(s.bilder.at(-1).spieler.S1.slice(0, 2), s.bilder[0].spieler.S1.slice(0, 2));
    }
  }
});

test('Aufwärmen: niemand wechselt die Netzseite, Abstände reichen', () => {
  for (const id of IDS) {
    for (const n of ANZAHLEN) {
      const s = aufwaermSzene(id, n);
      for (const b of s.bilder) {
        for (const [k, [, y]] of Object.entries(b.spieler)) {
          assert.ok((y - 90) * (s.bilder[0].spieler[k][1] - 90) > 0, `${id} ${n} ${k}`);
          assert.ok(Math.abs(y - 90) >= 10, `${id} ${n} ${k} zu nah am Netz`);
        }
        const soll = id === 'w11' ? (n <= 18 ? 9.9 : 8) : (n <= 18 ? 15 : 12);
        assert.ok(kleinsterAbstand(orte(b)) >= soll, `${id} ${n}: ${kleinsterAbstand(orte(b))}`);
      }
    }
  }
});

test('Netzläufe: Start auf beiden Grundlinien, hin zum Netz, rückwärts zurück', () => {
  for (const n of ANZAHLEN) {
    const s = aufwaermSzene('w11', n);
    const start = orte(s.bilder[0]);
    const unten = start.filter(([, y]) => y < 90), oben = start.filter(([, y]) => y > 90);
    assert.deepEqual([unten.length, oben.length], [Math.ceil(n / 2), Math.floor(n / 2)]);
    if (n <= 18) assert.ok(unten.every(([, y]) => y <= 5) && oben.every(([, y]) => y >= 175), `${n}`);
    else assert.ok(start.every(([, y]) => y <= 20 || y >= 160), `${n}`);
    const gaenge = [];
    s.bilder.forEach((b, i) => {
      const gang = b.spieler.S1[4]?.gang;
      if (!gang) return;
      assert.ok(orte(b).every((p) => p[4].gang === gang), 'alle gleichzeitig gleich');
      if (gang !== 'rueckwaerts') {
        gaenge.push(gang);
        // hin, dann sofort rückwärts an den Ausgangsplatz
        const ziel = s.bilder[i + 1], zurueck = s.bilder[i + 2];
        assert.equal(ziel.spieler.S1[4].gang, 'rueckwaerts');
        assert.ok(Math.abs(ziel.spieler.S1[1] - 90) < Math.abs(b.spieler.S1[1] - 90));
        for (const k of Object.keys(b.spieler)) assert.deepEqual(zurueck.spieler[k].slice(0, 2), b.spieler[k].slice(0, 2));
      }
    });
    assert.deepEqual(gaenge, ['lauf', 'kniehebe', 'anfersen', 'hopser', 'seit', 'seit', 'kreuz', 'sprint']);
    // Die vordersten kommen bis kurz vor das Netz
    assert.ok(Math.min(...s.bilder.flatMap((b) => orte(b).map(([, y]) => Math.abs(y - 90)))) <= 12);
  }
});

test('Netzläufe: Side-Steps schauen quer, einmal je Seite', () => {
  const s = aufwaermSzene('w11', 12);
  const blicke = s.bilder.filter((b) => b.spieler.S1[4]?.gang === 'seit').map((b) => Math.sign(b.spieler.S1[4].zu[0] - b.spieler.S1[0]));
  // unten läuft man nach +y: linke Schulter voraus heißt Blick nach -x
  assert.deepEqual(blicke, [-1, 1]);
});

test('Kreise: Blick zur Mitte, Übungen in fester Reihenfolge', () => {
  const folge = (s) => [...new Set(s.bilder.flatMap((b) => orte(b).map((p) => p[3])))];
  for (const n of [4, 9, 10, 18]) {
    for (const id of ['w12', 'w13']) {
      const s = aufwaermSzene(id, n);
      for (const [x, y, , , extra] of orte(s.bilder[0])) assert.deepEqual(extra.zu, [45, n > 9 && y < 90 ? 45 : 135], `${id} ${n} ${x}`);
      for (const b of s.bilder) assert.deepEqual(orte(b).map((p) => p.slice(0, 2)), orte(s.bilder[0]).map((p) => p.slice(0, 2)));
    }
  }
  for (const pose of ['kniebeuge', 'ausfallschritt', 'liegestuetz', 'unterarmstuetz', 'seitstuetz', 'strecken']) assert.ok(folge(aufwaermSzene('w12', 8)).includes(pose), pose);
  assert.deepEqual(folge(aufwaermSzene('w13', 8)).filter((p) => !['bereit', 'strecken'].includes(p)),
    ['armkreisen', 'schulterdehnen', 'hueftbeuger', 'beinrueckseite', 'adduktoren', 'wade']);
});

test('Aufwärmen: Organisation passt zu jeder Anzahl', () => {
  for (const id of IDS) {
    for (let n = 4; n <= 18; n++) {
      const b = beteiligung(UEBUNGEN.find((e) => e.id === id), n);
      assert.equal(b.wartend, 0);
      assert.ok(ORGA[id] && b.info.rollen && !/undefined|NaN/.test(b.info.rollen));
    }
  }
});
