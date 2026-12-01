import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skelettLokal } from './skelett.js';
import { TECHNIKEN, AUFBAU } from './technik-abwehr.js';

const abstand = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const zeiten = (dauer, schritt = 0.01) => Array.from({ length: Math.round(dauer / schritt) }, (_, i) => i * schritt);
const ids = ['t-annahme-unten', 't-annahme-oben', 't-einarmig', 't-dive'];

// Mindesthöhe je Gelenk (Körperdicke)
const DICKE = { becken: 1.15, brust: 0.95, kopf: 1.5, huefte: 1.15, knie: 0.6, fuss: 0.38, zehe: 0, schulter: 0.9, ellbogen: 0.4, hand: 0.4 };

test('Vier Techniken mit Text, Punkten und Rollen', () => {
  assert.deepEqual(TECHNIKEN.map((t) => t.id).sort(), [...ids].sort());
  for (const t of TECHNIKEN) {
    assert.ok(t.name && t.text, t.id);
    assert.ok(t.punkte.length >= 3 && t.punkte.length <= 6, t.id);
    assert.equal(Object.keys(t.szene.rollen).length, Object.keys(t.szene.farben).length, t.id);
  }
});

test('Szenen laufen ohne NaN, nichts unter dem Boden', () => {
  for (const { id, szene } of TECHNIKEN) {
    for (const t of zeiten(szene.dauer + 0.5)) {
      const z = szene.zustand(t);
      assert.ok(z.ball.every(Number.isFinite), `${id} Ball ${t}`);
      assert.ok(z.ball[2] >= 1, `${id} Ball unter dem Boden bei ${t.toFixed(2)}: ${z.ball[2].toFixed(2)}`);
      for (const f of z.spieler) {
        for (const [name, p] of Object.entries(f.skelett)) {
          assert.ok(p.every(Number.isFinite), `${id} ${f.id} ${name} ${t}`);
          const min = DICKE[name.replace(/[LR]$/, '')];
          assert.ok(p[2] >= min - 0.02, `${id} ${f.id} ${name} bei ${t.toFixed(2)}: z = ${p[2].toFixed(2)} < ${min}`);
        }
      }
    }
  }
});

test('Hände und Füße sind in Reichweite der Knochen', () => {
  for (const id of ids) {
    for (const f of AUFBAU[id].figuren) {
      for (const t of zeiten(AUFBAU[id].dauer)) {
        const p = f.form(t), s = skelettLokal(p);
        for (const k of ['handL', 'handR', 'fussL', 'fussR']) {
          const d = abstand(s[k], p[k]);
          assert.ok(d < 0.12, `${id} ${f.id} ${k} bei ${t.toFixed(2)}: ${d.toFixed(2)} außer Reichweite`);
        }
      }
    }
  }
});

test('Gelenke springen nicht', () => {
  for (const { id, szene } of TECHNIKEN) {
    let vorher;
    for (const t of zeiten(szene.dauer)) {
      const z = szene.zustand(t);
      if (vorher) {
        z.spieler.forEach((f, i) => {
          for (const [name, p] of Object.entries(f.skelett)) {
            const d = abstand(p, vorher.spieler[i].skelett[name]);
            assert.ok(d < 1.3, `${id} ${f.id} ${name} springt bei ${t.toFixed(2)}: ${d.toFixed(2)}`);
          }
        });
      }
      vorher = z;
    }
  }
});

test('Füße am Boden rutschen nicht', () => {
  for (const { id, szene } of TECHNIKEN) {
    let vorher;
    for (const t of zeiten(szene.dauer)) {
      const z = szene.zustand(t);
      if (vorher) {
        z.spieler.forEach((f, i) => {
          for (const k of ['fussL', 'fussR']) {
            const a = vorher.spieler[i].skelett[k], b = f.skelett[k];
            if (a[2] > 0.405 || b[2] > 0.405) continue;
            const weg = Math.hypot(a[0] - b[0], a[1] - b[1]);
            assert.ok(weg < 0.03, `${id} ${f.id} ${k} rutscht bei ${t.toFixed(2)}: ${weg.toFixed(3)}`);
          }
        });
      }
      vorher = z;
    }
  }
});

/** Abstand eines Punktes zur Strecke a-b. */
function zurStrecke(p, a, b) {
  const ab = b.map((v, i) => v - a[i]);
  const u = Math.max(0, Math.min(1, ab.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / ab.reduce((s, v) => s + v * v, 0)));
  return abstand(p, a.map((v, i) => v + ab[i] * u));
}

test('Ball trifft genau Arm oder Hand', () => {
  for (const { id, szene } of TECHNIKEN) {
    for (const k of AUFBAU[id].kontakte) {
      const z = szene.zustand(k.t), s = z.spieler.find((f) => f.id === k.figur).skelett;
      const unterarm = (S) => zurStrecke(z.ball, s[`ellbogen${S}`], s[`hand${S}`]);
      const hand = (S) => abstand(z.ball, s[`hand${S}`]);
      const werte = {
        handR: [hand('R')], unterarmR: [unterarm('R')], brett: [unterarm('L'), unterarm('R')], haende: [hand('L'), hand('R')],
      }[k.art];
      for (const d of werte) assert.ok(d >= 1.6 && d <= 2.15, `${id} ${k.figur} ${k.art} bei ${k.t}: Abstand ${d.toFixed(2)}`);
    }
  }
});

test('Der Ball geht vor dem Kontakt durch keinen anderen Körper', () => {
  for (const { id, szene } of TECHNIKEN) {
    for (const t of zeiten(szene.dauer)) {
      const z = szene.zustand(t);
      for (const f of z.spieler) {
        for (const name of ['brust', 'kopf', 'becken']) assert.ok(abstand(z.ball, f.skelett[name]) > 2.2, `${id} Ball in ${f.id} ${name} bei ${t.toFixed(2)}`);
      }
    }
  }
});

test('Bagger: Arme gestreckt und Hände zusammen beim Kontakt', () => {
  const { szene } = TECHNIKEN.find((t) => t.id === 't-annahme-unten');
  const s = szene.zustand(2.26).spieler.find((f) => f.id === 'L').skelett;
  assert.ok(abstand(s.handL, s.handR) < 0.6);
  for (const S of ['L', 'R']) assert.ok(abstand(s[`schulter${S}`], s[`hand${S}`]) > 6.7);
});

test('Annahme oben: Hände beim Kontakt über der Stirn', () => {
  const { szene } = TECHNIKEN.find((t) => t.id === 't-annahme-oben');
  const s = szene.zustand(2.36).spieler.find((f) => f.id === 'A').skelett;
  for (const S of ['L', 'R']) assert.ok(s[`hand${S}`][2] > s.kopf[2] + 1);
});

test('Der Ball fliegt über das Netz', () => {
  for (const { id, szene } of TECHNIKEN) {
    let vorher;
    for (const t of zeiten(szene.dauer)) {
      const b = szene.zustand(t).ball;
      if (vorher && (vorher[1] - 90) * (b[1] - 90) < 0) assert.ok(b[2] > 25, `${id} Ball im Netz bei ${t.toFixed(2)}: ${b[2].toFixed(1)}`);
      vorher = b;
    }
  }
});

test('Dive: flach gleiten, Knie schlagen nicht auf, Hände zuerst, am Ende Stand', () => {
  const { szene } = TECHNIKEN.find((t) => t.id === 't-dive');
  const d = (t) => szene.zustand(t).spieler.find((f) => f.id === 'D').skelett;
  const gleiten = d(2.2);
  assert.ok(gleiten.brust[2] < 1.6 && gleiten.becken[2] < 1.6);
  for (let t = 1.84; t <= 2.5; t += 0.02) assert.ok(Math.min(d(t).knieL[2], d(t).knieR[2]) >= 0.9);
  assert.ok(d(1.86).handL[2] < 0.7 && d(1.86).handR[2] < 0.7);
  assert.ok(d(5).becken[2] > 8.5);
});
