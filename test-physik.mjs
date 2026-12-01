// Physik aller Animationen in Echtzeit, bei 7, 12 und 18 Personen.
// Die Bild-für-Bild-Prüfung der Figuren läuft je Personenzahl in test-physik-lauf-*.mjs (parallel, spart Zeit).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMATIONEN } from './animationen.js';
import { szene3d, bauen3d } from './szenen3d.js';
import { zustand3d, zeitleiste, schrittSekunden, gelenkeWelt, laufAnteil, G } from './drei_d.js';
import { TECHNIKEN as ANGRIFF } from './technik-angriff.js';
import { TECHNIKEN as ABWEHR } from './technik-abwehr.js';

const ZAHLEN = [7, 12, 18];
const BILD = 1 / 30;
const abstand = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const SZENEN = ZAHLEN.flatMap((n) => Object.keys(ANIMATIONEN).map((id) => ({ name: `${id}/${n}`, szene: szene3d(id, n) })));

/** Figur und Ball zur Sekunde s. */
function bei(szene, s) {
  const zl = zeitleiste(szene);
  let k = 0;
  while (k < zl.T.length - 1 && s >= zl.T[k + 1]) k++;
  return zustand3d(szene, k + Math.min(0.999999, Math.max(0, (s - zl.T[k]) / zl.D[k])));
}
const gelenke = (szene, z, id) => gelenkeWelt(z.spieler.find((f) => f.id === id), zeitleiste(szene).gross).skelett;
const fluege = (szene) => zeitleiste(szene).ball.filter((a) => a.art === 'flug');

test('Ball im Flug: immer Erdbeschleunigung, Scheitel höchstens rund 7 m, nie durch den Boden', () => {
  const schlecht = [];
  for (const { name, szene } of SZENEN) {
    for (const a of fluege(szene)) {
      const T = a.bis - a.von;
      for (let i = 1; i < 10; i++) {
        const s = a.von + (T * i) / 10, d = T / 20;
        const [p, q, r] = [s - d, s, s + d].map((x) => a.ort(x));
        const g = -(r[2] - 2 * q[2] + p[2]) / d / d;
        if (Math.abs(g - G) > 0.5 || Math.hypot(r[0] - 2 * q[0] + p[0], r[1] - 2 * q[1] + p[1]) > 1e-6 || q[2] > 75 || q[2] < 1.5) {
          schlecht.push(`${name} bei ${s.toFixed(2)}: g ${g.toFixed(0)}, Höhe ${q[2].toFixed(1)}`);
          break;
        }
      }
    }
  }
  assert.deepEqual(schlecht, []);
});

test('Ball: lückenlos, ohne Sprung und nie wartend in der Luft', () => {
  const schlecht = [];
  for (const { name, szene } of SZENEN) {
    const liste = zeitleiste(szene).ball;
    for (let i = 1; i < liste.length; i++) {
      const a = liste[i - 1], b = liste[i];
      if (Math.abs(a.bis - b.von) > 1e-6) schlecht.push(`${name} Lücke bei ${a.bis.toFixed(2)}`);
      else if (!a.blendeAus && abstand(a.ort(a.bis - 1e-6), b.ort(b.von)) > 1.5) schlecht.push(`${name} ${a.art}>${b.art} bei ${b.von.toFixed(2)}: ${abstand(a.ort(a.bis - 1e-6), b.ort(b.von)).toFixed(1)}`);
    }
    // Ruht der Ball ohne Hand, dann am Boden (Blockberührung: nur ein Wimpernschlag)
    for (const a of liste) {
      if (a.art === 'block' && a.bis - a.von > 0.02) schlecht.push(`${name} Ball hängt in der Luft bei ${a.von.toFixed(2)}`);
      if (a.art === 'boden' && a.ort(a.bis - 1e-6)[2] > 40) schlecht.push(`${name} Ball hoch in "boden" bei ${a.von.toFixed(2)}`);
    }
  }
  assert.deepEqual(schlecht, []);
});

test('Ball: Abflug und Ankunft genau an den Händen, in der Hand nur dort, wo Hände sind', () => {
  const schlecht = [];
  for (const { name, szene } of SZENEN) {
    const zl = zeitleiste(szene);
    for (const a of zl.ball) {
      if (a.art !== 'hand') continue;
      for (const s of [a.von + 1e-4, (a.von + a.bis) / 2, a.bis - 1e-4]) {
        const z = bei(szene, s);
        const j = gelenke(szene, z, a.id);
        const d = Math.min(abstand(j.handL, a.ort(s)), abstand(j.handR, a.ort(s)));
        if (d > 6 * zl.gross) { schlecht.push(`${name} ${a.id} bei ${s.toFixed(2)}: ${d.toFixed(1)}`); break; }
      }
    }
  }
  assert.deepEqual(schlecht, []);
});

test('Ball geht über das Netz und durch keinen Körper', () => {
  const schlecht = [];
  for (const { name, szene } of SZENEN) {
    const zl = zeitleiste(szene);
    for (const teil of zl.plan.filter((x) => x.art === 'flug')) {
      const T = teil.an - teil.ab;
      let vor = null;
      for (let i = 0; i <= 60; i++) {
        const s = teil.ab + (T * i) / 60;
        const k = Math.max(0, zl.T.findLastIndex((x) => x <= Math.min(s, zl.gesamt - 1e-6)));
        const stelle = k + Math.min(0.999999, (Math.min(s, zl.gesamt - 1e-6) - zl.T[k]) / zl.D[k]);
        const b = zustand3d(szene, stelle, true).ball;
        if (!b) continue;
        if (vor && (vor[1] - 90) * (b[1] - 90) < 0 && b[0] > -4 && b[0] < 94 && b[2] < 25.5) schlecht.push(`${name} Netz bei ${s.toFixed(2)}: ${b[2].toFixed(1)}`);
        vor = b;
        if (s < teil.ab + 0.06 || s > teil.an - 0.06) continue;
        // Haltungen nur berechnen, wenn jemand überhaupt in der Nähe steht
        if (!zustand3d(szene, stelle, true).spieler.some((f) => f.id !== teil.a.id && f.id !== teil.b.id && Math.hypot(f.x - b[0], f.y - b[1]) < 14)) continue;
        const treffer = bei(szene, Math.min(s, zl.gesamt - 1e-6)).spieler.find((f) => f.id !== teil.a.id && f.id !== teil.b.id && (() => {
          const j = gelenkeWelt(f, zl.gross).skelett;
          return abstand(j.kopf, b) < 2.4 || abstand(j.brust, b) < 2.4;
        })());
        if (treffer) { schlecht.push(`${name} durch ${treffer.id} bei ${s.toFixed(2)}`); break; }
      }
    }
  }
  assert.deepEqual(schlecht, []);
});

test('Ball in der Luft spielen: Sprung und Ball treffen sich am höchsten Punkt, Hand am Ball', () => {
  const schlecht = [];
  let zahl = 0;
  for (const { name, szene } of SZENEN) {
    const zl = zeitleiste(szene);
    for (const teil of zl.plan.filter((x) => x.art === 'flug')) {
      for (const [wer, s, ball] of [[teil.a, teil.ab, teil.p], [teil.b, teil.an, teil.q]]) {
        if (!wer?.luft) continue;
        zahl++;
        const j = zl.spruenge[wer.id].find((x) => Math.abs(x.t - s) < x.tr);
        const z = bei(szene, Math.min(s, zl.gesamt - 1e-6));
        const f = z.spieler.find((x) => x.id === wer.id);
        const hand = gelenke(szene, z, wer.id);
        if (!j || f.h < 0.75 * j.h) schlecht.push(`${name} ${wer.id} nicht oben bei ${s.toFixed(2)}: ${f.h.toFixed(1)}`);
        else if (Math.min(abstand(hand.handL, ball), abstand(hand.handR, ball)) > 5 * zl.gross || ball[2] < 27) schlecht.push(`${name} ${wer.id} Ball unten oder neben der Hand bei ${s.toFixed(2)}: ${ball[2].toFixed(1)}`);
      }
    }
  }
  assert.ok(zahl > 100, String(zahl));
  assert.deepEqual(schlecht, []);
});

test('Sprünge fallen frei: Flugzeit passt zur Höhe, danach steht man', () => {
  for (const { name, szene } of SZENEN) {
    const zl = zeitleiste(szene);
    for (const id of zl.ids) {
      for (const j of zl.spruenge[id]) {
        assert.ok(Math.abs(j.tr - Math.sqrt((2 * j.h) / G)) < 1e-9, name);
        assert.ok(j.t - j.tr > 0 && j.t + j.tr < zl.gesamt, `${name} ${id}: Sprung über den Neustart`);
        for (const d of [-0.7, 0, 0.5]) {
          const h = bei(szene, j.t + d * j.tr).spieler.find((f) => f.id === id).h;
          assert.ok(Math.abs(h - (j.h - (G / 2) * (d * j.tr) ** 2)) < 0.01, `${name} ${id} bei ${j.t.toFixed(2)}: ${h}`);
        }
      }
      zl.spruenge[id].slice(1).forEach((j, i) => {
        const davor = zl.spruenge[id][i];
        assert.ok(j.t - j.tr > davor.t + davor.tr + 0.1, `${name} ${id}: neuer Sprung vor der Landung bei ${j.t.toFixed(2)}`);
      });
    }
  }
});

test('Kurze Wege: erst stehen, dann rechtzeitig und in natürlichem Tempo da sein', () => {
  assert.equal(laufAnteil(0.2, 4, 20).tempo, 0);
  assert.equal(laufAnteil(0.95, 4, 20).weg, 1);
  assert.ok(laufAnteil(0.6, 4, 20, 0, 9).weg === 1, 'vor dem Absprung angekommen');
  assert.equal(laufAnteil(0.3, 2, 20, 9, 0).weg, 0, 'erst landen, dann laufen');
});

const ablauf = (schritte, spieler = 'A:45,150 B:45,40', start = 'A') => ({ spieler, start, schritte, matten: '' });

test('Schlag aus dem Stand: kleiner Anwurf aus der linken Hand, Treffpunkt hoch, harter Flug', () => {
  const szene = bauen3d(ablauf(['*B A!', '*A']));
  const zl = zeitleiste(szene);
  const k = szene.bilder.findIndex((b) => b.stand);
  assert.ok(k >= 0 && szene.bilder[k].hart);
  const hart = zl.plan.find((x) => x.k === k);
  const wurf = zl.ball.find((a) => a.art === 'flug' && Math.abs(a.bis - hart.ab) < 1e-6);
  assert.ok(wurf, 'Anwurf vor dem Schlag');
  const start = gelenke(szene, bei(szene, wurf.von), 'A');
  assert.ok(abstand(start.handL, wurf.p) < abstand(start.handR, wurf.p), 'aus der linken Hand');
  const hoch = Math.max(...Array.from({ length: 50 }, (_, i) => wurf.ort(wurf.von + ((wurf.bis - wurf.von) * i) / 50)[2]));
  assert.ok(hoch > wurf.q[2] + 3 && hoch < wurf.q[2] + 8, `Anwurf ${hoch} über Treffpunkt ${wurf.q[2]}`);
  const j = gelenke(szene, bei(szene, hart.ab), 'A');
  assert.ok(j.handR[2] > j.kopf[2] + 1.5 && abstand(j.handR, hart.p) < 3.5, 'oben vor der Schlagschulter');
  assert.ok((j.fussL[1] - j.fussR[1]) < -3, 'Schrittstellung, linker Fuß vorn');
  const tempo = Math.hypot(hart.q[0] - hart.p[0], hart.q[1] - hart.p[1]) / (hart.an - hart.ab) / 10;
  assert.ok(tempo > 12 && tempo < 21, `${tempo} m/s`);
});

test('Aufschlag von hinten: Anwurf und Schlag, mit Sprung höherer Anwurf, Anlauf und Treffpunkt oben', () => {
  const stand = bauen3d(ablauf(['*B', '*A'], 'A:45,186 B:45,40'));
  assert.ok(stand.bilder.some((b) => b.stand), 'auch ohne "!" erkannt');
  const sprung = bauen3d(ablauf(['*B A^ A!', '*A'], 'A:45,184 B:45,40'));
  const zl = zeitleiste(sprung);
  const k = sprung.bilder.findIndex((b) => b.wer === 'A');
  const hart = zl.plan.find((x) => x.k === k), wurf = zl.plan.find((x) => x.k === k - 1);
  assert.ok(wurf.art === 'flug' && wurf.an - wurf.ab >= 1.1, 'hoher Anwurf');
  assert.ok(sprung.bilder[k - 1].spieler.A[1] > sprung.bilder[k].spieler.A[1] + 8, 'Anlauf');
  assert.ok(hart.p[2] > 36 && bei(sprung, hart.ab).spieler.find((f) => f.id === 'A').h > 8.9, 'Treffpunkt oben');
});

test('Sprungschlag am Netz: schnell und hart nach unten ins Feld', () => {
  const szene = bauen3d(ablauf(['A>45,103 *A A^', '*45,40 A!', '*A'], 'A:45,125 B:75,100', 'B'));
  const zl = zeitleiste(szene);
  const teil = zl.plan.find((x) => x.art === 'flug' && x.a.luft);
  const T = teil.an - teil.ab;
  assert.ok(Math.hypot(teil.q[0] - teil.p[0], teil.q[1] - teil.p[1]) / T > 100, 'schnell');
  assert.ok(teil.q[2] - teil.p[2] < -30 && (teil.q[2] - teil.p[2]) / T + (G / 2) * T < 5, 'steigt nicht erst hoch');
});

test('Technik: Ball immer als Wurfparabel oder in der Hand, Neustart weich', () => {
  for (const { id, szene } of [...ANGRIFF, ...ABWEHR]) {
    assert.ok(szene.zustand(0).blende < 0.01 && szene.zustand(szene.dauer - 0.001).blende < 0.01 && szene.zustand(1).blende === 1, id);
    let vor = null;
    for (let s = 0; s < szene.dauer; s += BILD) {
      const z = szene.zustand(s);
      if (vor && z.blende > 0.2 && vor.blende > 0.2) {
        z.spieler.forEach((f, i) => {
          for (const [k, p] of Object.entries(f.skelett)) assert.ok(abstand(p, vor.spieler[i].skelett[k]) < 7, `${id} ${f.id} ${k} bei ${s.toFixed(2)}`);
          assert.ok(Math.hypot(f.x - vor.spieler[i].x, f.y - vor.spieler[i].y) / BILD < 61, `${id} ${f.id} Tempo bei ${s.toFixed(2)}`);
        });
        if (z.ball) assert.ok(abstand(z.ball, vor.ball) / BILD < 250, `${id} Ball bei ${s.toFixed(2)}`);
      }
      // Frei in der Luft (weit weg von allen Händen) fällt der Ball mit g
      const d = 0.01;
      const [a, b, c] = [s - d, s, s + d].map((x) => szene.zustand(Math.max(0, x)));
      if (b.ball && s > d && b.ball[2] > 6 && [a, b, c].every((q) => q.spieler.every((f) => Math.min(abstand(f.skelett.handL, q.ball), abstand(f.skelett.handR, q.ball)) > 7))) {
        const g = -(c.ball[2] - 2 * b.ball[2] + a.ball[2]) / d / d;
        assert.ok(Math.abs(g - G) < 2, `${id} bei ${s.toFixed(2)}: g ${g.toFixed(1)}`);
      }
      vor = z;
    }
    assert.equal(schrittSekunden(szene, 1), 1);
  }
});
