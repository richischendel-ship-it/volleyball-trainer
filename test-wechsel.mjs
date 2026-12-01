// Wechsel sichtbar, niemand steht nur herum.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMATIONEN } from './animationen.js';
import { szene3d, bauen3d, grundSzene } from './szenen3d.js';
import { rotiere } from './verteilen3d.js';
import { zustand3d, zeitleiste } from './drei_d.js';

const SZENEN = Object.keys(ANIMATIONEN).map((id) => ({ id, szene: szene3d(id, 12) }));

test('Wartereihen wechseln hinein: Plätze werden getauscht und die Schleife schließt', () => {
  // entweder steht der Wechsel schon in den Übungsdaten oder die Verteilung hängt ihn an
  const mit = SZENEN.filter(({ id, szene }) => !/^w1[1-3]$/.test(id) && (ANIMATIONEN[id].wechsel || szene.bilder.length > szene3d(id).bilder.length));
  assert.ok(mit.length >= 8, String(mit.length));
  for (const { id, szene } of mit) {
    assert.deepEqual(szene.bilder.at(-1).spieler, szene.bilder[0].spieler, id);
    assert.ok(zeitleiste(szene).schleife, id);
  }
});

test('Parallelgruppen spielen ihren eigenen Ball in den Händen', () => {
  const mit = SZENEN.filter(({ szene }) => szene.gruppen);
  assert.ok(mit.length >= 8, String(mit.length));
  for (const { id, szene } of mit) {
    const zl = zeitleiste(szene);
    assert.equal(zl.weitere.length, szene.gruppen.length + (szene.nebenpaare?.length ?? 0), id);
    for (const { ball } of zl.weitere) {
      for (const a of ball.filter((x) => x.art === 'flug')) {
        const T = a.bis - a.von, d = T / 20;
        const [p, q, r] = [-d, 0, d].map((x) => a.ort(a.von + T / 2 + x)[2]);
        assert.ok(Math.abs((r - 2 * q + p) / d / d + 98) < 0.5, id);
      }
    }
    assert.equal(zustand3d(szene, 0.5).weitereBaelle.length, zl.weitere.length, id);
  }
});

test('Ringtausch aus WECHSEL: Aufgaben wandern reihum', () => {
  const szene = bauen3d({ spieler: 'A:20,120 B:45,150 C:70,120', start: 'A', schritte: ['*B', '*C', '*A'], matten: '' }, [['A', 'B', 'C']]);
  const runde = 5; // Start, drei Schritte und der Weg auf den neuen Platz
  assert.deepEqual(szene.bilder[runde].spieler.A.slice(0, 2), [45, 150]);
  assert.equal(szene.bilder[runde].an, 'C', 'C hat jetzt die Aufgabe mit dem Ball');
  assert.deepEqual(szene.bilder.at(-1).spieler, szene.bilder[0].spieler);
  assert.equal(rotiere(szene.bilder, [['A', 'B']]).length > szene.bilder.length, true);
});

test('Einschlagen läuft ab elf Personen über zwei Seiten mit zweitem Ball', () => {
  assert.equal(szene3d('w14', 10).gruppen, undefined);
  for (const n of [11, 14, 18]) {
    const s = szene3d('w14', n);
    if (s.variante) continue; // dann bringt die Variante ihre Aufstellung selbst mit
    assert.equal(s.gruppen?.length, 1, String(n));
    assert.equal(Object.keys(s.bilder[0].spieler).length, n);
  }
});

test('VARIANTEN gelten ab ihrer Schwelle als Grundablauf', () => {
  const v = { w02: { ab: 8, spieler: 'A:20,120 B:60,120', start: 'A', schritte: ['*B', '*A'] } };
  assert.equal(grundSzene('w02', 7, v).variante, undefined);
  const s = grundSzene('w02', 8, v);
  assert.ok(s.variante);
  assert.deepEqual(Object.keys(s.bilder[0].spieler), ['A', 'B']);
});
