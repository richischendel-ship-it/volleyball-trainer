// Regeln für die Übungsbilder, die der Trainer aufgestellt hat (Libero, Parallelgruppen, Wechsel, Nebenübungen, T-Trikot).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMATIONEN } from './animationen.js';
import { szene3d, grundSzene } from './szenen3d.js';
import { zustand3d, buchstabe } from './drei_d.js';
import { ROLLEN } from './rollen.js';
import { NEBEN } from './orga.js';
import { GRUPPENABSTAND, ABSTAND, nurZuwerfer } from './verteilen3d.js';

const IDS = Object.keys(ANIMATIONEN).filter((id) => !/^w1[1-3]$/.test(id));
const ZAHLEN = [7, 12, 18];
const MANNSCHAFT = { zuspieler: 2, positionen: { A: 5, M: 4, D: 2, L: 2 } };
const merker = new Map();
const szene = (id, n) => {
  const k = `${id}/${n}`;
  if (!merker.has(k)) merker.set(k, szene3d(id, n, MANNSCHAFT));
  return merker.get(k);
};
const SPRUNG_POSEN = ['block', 'ausholen', 'schlag', 'hochschwung', 'durchschwung', 'strecken'];

test('Der Libero greift nie am Netz an, springt nie und blockt nicht', () => {
  const schlecht = [];
  for (const id of IDS) {
    for (const n of ZAHLEN) {
      const s = szene(id, n);
      const namen = { ...ROLLEN[id], ...s.rollen };
      s.bilder.forEach((b, k) => {
        for (const [fig, f] of Object.entries(b.spieler)) {
          if (buchstabe(s, fig, k, namen, f[0]) !== 'L') continue;
          if (f[2] >= 3 || (Math.abs(f[1] - 90) < 30 && SPRUNG_POSEN.includes(f[3]))) schlecht.push(`${id}/${n} Bild ${k}: ${fig} ${f[3]}`);
        }
      });
    }
  }
  assert.deepEqual([...new Set(schlecht)].slice(0, 20), []);
});

test('Parallelgruppen mit eigenem Ball stehen nie in der Bahn einer anderen Gruppe', () => {
  const schlecht = [];
  for (const id of IDS) {
    for (const n of ZAHLEN) {
      const s = szene(id, n);
      const gruppen = (s.gruppen ?? []).filter((g) => !g.zeit);
      if (!gruppen.length) continue;
      // Zeitversetzte Gruppen (zeit) spielen später und dürfen sich im selben Raum bewegen; die anderen gelten mit dem Kern als eine Gruppe je Ball
      const von = new Map();
      // Der Kern gilt als eine Gruppe; Reihen, Wartende und Nebenpaare sind keine Parallelgruppen
      Object.keys(grundSzene(id, n).bilder[0].spieler).filter((f) => f in s.farben).forEach((f) => von.set(f, 0));
      gruppen.forEach((g, i) => Object.values(g.ids).forEach((f) => von.set(f, i + 1)));
      for (const g of (s.gruppen ?? []).filter((x) => x.zeit)) Object.values(g.ids).forEach((f) => von.delete(f));
      let nah = Infinity, wer = '';
      for (let t = 0; t <= s.bilder.length - 1; t += 0.25) {
        const f = zustand3d(s, t, true).spieler.filter((x) => von.has(x.id));
        for (let i = 0; i < f.length; i++) {
          for (let j = i + 1; j < f.length; j++) {
            if (von.get(f[i].id) === von.get(f[j].id)) continue;
            // über dem Netz gilt der normale Abstand
            const netz = (f[i].y - 90) * (f[j].y - 90) < 0 && f[i].x > -6 && f[i].x < 96;
            const d = Math.hypot(f[i].x - f[j].x, f[i].y - f[j].y) - (netz ? ABSTAND : GRUPPENABSTAND);
            if (d < nah) { nah = d; wer = `${f[i].id}/${f[j].id}`; }
          }
        }
      }
      if (nah < -0.6) schlecht.push(`${id}/${n}: ${wer} ${nah.toFixed(1)}`);
    }
  }
  assert.deepEqual(schlecht, []);
});

test('Nebenpaare mit Ball gibt es nur bei Übungen mit Nebenübung (NEBEN)', () => {
  const schlecht = [];
  for (const id of IDS) for (const n of ZAHLEN) if (szene(id, n).nebenpaare?.length && !NEBEN[id]) schlecht.push(`${id}/${n}`);
  assert.deepEqual(schlecht, []);
});

test('T-Trikot und T nur für Figuren, die nur zuwerfen', () => {
  const schlecht = [];
  for (const id of IDS) {
    for (const n of ZAHLEN) {
      const s = szene(id, n);
      for (const fig of Object.keys(s.bilder[0].spieler)) {
        if (!/^t$/i.test(fig) || ROLLEN[id]?.[fig] || nurZuwerfer(s, fig)) continue;
        if (s.rollen?.[fig] === 'T') schlecht.push(`${id}/${n}: ${fig}`);
      }
    }
  }
  assert.deepEqual(schlecht, []);
});

test('Einlaufen: alle laufen auf derselben Runde um das Feld', () => {
  for (const n of [4, 12, 18]) {
    const s = szene('w01', n);
    assert.equal(Object.keys(s.bilder[0].spieler).length, n);
    for (const b of s.bilder) {
      for (const [fig, [x, y]] of Object.entries(b.spieler)) {
        const aussen = Math.min(Math.abs(x + 8), Math.abs(x - 98), Math.abs(y + 8), Math.abs(y - 188));
        assert.ok(aussen < 2.5, `w01/${n} ${fig}: ${x}, ${y}`);
      }
    }
  }
});

test('Doppelblock: auch Dia wird gezeigt, Dia springt nie ohne Angreifer', () => {
  const s = szene('b03', 12);
  const springt = (id) => s.bilder.filter((b) => b.spieler[id][2] >= 3).map((b) => b.schritt);
  assert.ok(springt('D').length && springt('b').length, 'zweite Folge zu Dia');
  // Wer blockt, hat in diesem Bild einen Angreifer gegenüber, der gerade ausholt
  s.bilder.forEach((b, k) => {
    for (const [dia, ang] of [['A', 'a'], ['D', 'b']]) if (b.spieler[dia][2] >= 3) assert.ok(b.spieler[ang][2] >= 3, `Bild ${k}: ${dia} springt ohne ${ang}`);
  });
});

test('Sieger bleibt: die Wartenden bei p03 kommen ins Spiel', () => {
  for (const n of [12, 14, 16]) {
    const s = szene('p03', n);
    const kern = new Set(Object.keys(szene3d('p03').bilder[0].spieler));
    const imSpiel = Object.keys(s.bilder[0].spieler).filter((f) => !kern.has(f) && s.bilder.some((b) => b.spieler[f][2] >= 3 || b.an === f));
    assert.ok(imSpiel.length >= 1, `p03/${n}`);
  }
});

test('Einschlagen: zwei Reihen auf unserer Hälfte, zeitlich versetzt, jede mit eigenem Ball', () => {
  const s = szene('w14', 12);
  assert.equal(s.gruppen?.length, 1);
  assert.ok(s.gruppen[0].zeit > 0 && s.gruppen[0].ball);
  const unten = Object.values(s.bilder[0].spieler).filter(([x, y]) => y > 90 && x > -20).length;
  assert.ok(unten >= 8, `auf unserer Hälfte: ${unten}`);
});
