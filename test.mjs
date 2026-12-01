import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { UEBUNGEN, SCHWERPUNKTE, BLOECKE } from './uebungen.js';
import * as L from './logik.js';
import { szene3d } from './szenen3d.js';
import { ROLLEN, POSITIONEN } from './rollen.js';
import { SZENEN3D, POSEN, zustand3d, projizieren } from './drei_d.js';
import { ORGA, ORTE, beteiligung } from './orga.js';
import { ANIMATIONEN, aufbauen, zustand, svg, pfeile } from './animationen.js';

// Fester Zufall, damit Tests wiederholbar sind
const zufall = () => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
const basis = (o = {}) => ({ spieler: 12, zuspieler: 2, fokus: ['annahme', 'block'], verlauf: [], bewertung: {}, eigene: [], ...o });
const ex = (id) => UEBUNGEN.find((e) => e.id === id);

test('Sammlung: eindeutige IDs und gültige Angaben', () => {
  assert.equal(new Set(UEBUNGEN.map((e) => e.id)).size, UEBUNGEN.length);
  assert.ok(UEBUNGEN.length >= 50);
  for (const e of UEBUNGEN) {
    assert.ok(e.min <= e.max && e.min >= 4 && e.max <= 18, e.id);
    assert.ok(e.f.every((f) => SCHWERPUNKTE[f]), e.id);
    assert.ok(e.text.length > 20, e.id);
  }
});

test('Jede Spielerzahl und jeder Schwerpunkt ergibt einen vollen, passenden Plan', () => {
  for (let spieler = 4; spieler <= 18; spieler++) {
    for (let zuspieler = 0; zuspieler <= 3; zuspieler++) {
      for (const f of Object.keys(SCHWERPUNKTE)) {
        const s = basis({ spieler, zuspieler, fokus: [f] });
        const p = L.planen(s, zufall());
        const ids = p.bloecke.flatMap((b) => b.ids);
        assert.equal(new Set(ids).size, ids.length);
        assert.ok(p.bloecke.every((b) => b.ids.length), `${spieler}/${zuspieler}/${f}`);
        assert.ok(ids.every((id) => L.passt(ex(id), s)));
      }
    }
  }
});

test('Standardaufbau dauert 120 Minuten', () => {
  assert.equal(BLOECKE.reduce((n, b) => n + b.minuten, 0), 120);
});

test('Technikblöcke treffen den Schwerpunkt', () => {
  const p = L.planen(basis(), zufall());
  assert.ok(p.bloecke[1].ids.every((id) => ex(id).f.includes('annahme')));
  assert.ok(p.bloecke[2].ids.every((id) => ex(id).f.includes('block')));
});

test('6 gegen 6 bei 12 Leuten mit 2 Zuspielern', () => {
  assert.ok(L.planen(basis({ fokus: ['system'] }), zufall()).bloecke[3].ids.includes('p04'));
});

test('"nicht mehr" wird nie eingeplant, kürzlich Gespieltes gemieden', () => {
  const erst = L.planen(basis(), zufall()).bloecke[1].ids;
  const weg = L.planen(basis({ bewertung: { [erst[0]]: 'weg' } }), zufall());
  assert.ok(!weg.bloecke.flatMap((b) => b.ids).includes(erst[0]));
  const spaeter = L.planen(basis({ verlauf: [{ fokus: [], uebungen: erst }] }), zufall());
  assert.ok(!spaeter.bloecke[1].ids.includes(erst[0]));
});

test('Anzahl runter und wieder hoch stellt den Plan wieder her', () => {
  for (const f of Object.keys(SCHWERPUNKTE)) {
    const alt = L.planen(basis({ fokus: [f] }), zufall());
    let p = alt;
    for (const [spieler, zuspieler] of [[11, 2], [7, 1], [4, 0], [16, 3], [12, 1], [12, 2]]) {
      p = L.anpassen(p, basis({ spieler, zuspieler }));
      assert.ok(p.bloecke.every((b) => b.ids.every((id) => L.passt(ex(id), { spieler, zuspieler }))));
    }
    assert.deepEqual(p.bloecke.map((b) => b.ids), alt.bloecke.map((b) => b.ids));
  }
});

test('Eigener Tausch überlebt spätere Anzahl-Änderungen', () => {
  const p = L.anpassen(L.planen(basis(), zufall()), basis({ spieler: 11 }));
  L.blockAendern(p.bloecke[1], 0, 'n04');
  const q = L.anpassen(p, basis());
  assert.equal(q.bloecke[1].ids[0], 'n04');
  assert.ok(q.bloecke[3].ids.length);
  assert.ok(!('soll' in L.teilLesen(L.teilCode(q)).plan.bloecke[0]));
});

test('Vor Aufschlag und Angriff gibt es Schulter-Aufwärmen', () => {
  for (const fokus of [['aufschlag'], ['angriff'], ['block', 'angriff']]) {
    for (let spieler = 4; spieler <= 18; spieler++) {
      const p = L.planen(basis({ spieler, fokus }));
      assert.ok(p.bloecke[0].ids.some((id) => L.SCHULTER.includes(id)), `${spieler} ${fokus}`);
      assert.equal(new Set(p.bloecke[0].ids).size, p.bloecke[0].ids.length);
    }
  }
});

test('Timer verlängern, auch pausiert und abgelaufen', () => {
  const t = L.timerStart(L.timerNeu(10), 0);
  assert.equal(L.timerRest(L.timerAendern(t, 300000, 60000), 60000), 840000);
  assert.equal(L.timerRest(L.timerAendern(t, 300000, 999999), 999999), 300000);
  assert.deepEqual(L.timerAendern(L.timerNeu(10), -300000, 5), { rest: 300000, ende: null });
});

test('Anzahl ändern behält Passendes und ersetzt den Rest', () => {
  const alt = L.planen(basis(), zufall());
  const neu = L.anpassen(alt, basis({ spieler: 9, zuspieler: 1 }), zufall());
  const s = { spieler: 9, zuspieler: 1 };
  assert.ok(neu.bloecke.every((b) => b.ids.length && b.ids.every((id) => L.passt(ex(id), s))));
  for (const [i, b] of alt.bloecke.entries()) {
    for (const id of b.ids.filter((id) => L.passt(ex(id), s))) assert.ok(neu.bloecke[i].ids.includes(id));
  }
  assert.deepEqual(neu.bloecke.map((b) => b.minuten), alt.bloecke.map((b) => b.minuten));
});

test('Schwerpunktvorschlag: am längsten nicht dran', () => {
  const alle = Object.keys(SCHWERPUNKTE);
  const verlauf = alle.map((f) => ({ fokus: [f], uebungen: [] }));
  assert.deepEqual(L.fokusVorschlag(verlauf), alle.slice(0, 2));
  assert.deepEqual(L.fokusVorschlag([{ fokus: alle.slice(0, 2), uebungen: [] }]), alle.slice(2, 4));
});

test('Gruppen gehen immer auf', () => {
  for (let n = 4; n <= 18; n++) {
    for (const g of [2, 3, 4, 6]) {
      const t = L.gruppenText({ g }, n);
      const paare = [...t.matchAll(/(\d+) × (\d+)/g)];
      if (paare.length) assert.equal(paare.reduce((s, m) => s + m[1] * m[2], 0), n, `${n}/${g}: ${t}`);
    }
  }
});

test('Timer stimmt auch nach Pause und Sperrbildschirm', () => {
  let t = L.timerStart(L.timerNeu(2), 1000);
  t = L.timerPause(t, 31000);
  assert.equal(L.timerRest(t, 999999), 90000);
  t = L.timerStart(t, 100000);
  assert.equal(L.timerRest(t, 500000), 0);
  assert.equal(L.uhr(90000), '1:30');
});

test('Link teilen: hin und zurück, auch mit eigener Übung', () => {
  const eigene = [{ id: 'xabc', block: 'ende', name: 'Grüße <b>', f: [], min: 4, max: 18, z: 0, g: 0, text: 'ä ö ü', material: '' }];
  const plan = L.planen(basis(), zufall());
  plan.bloecke[4].ids = ['xabc'];
  const zurueck = L.teilLesen(L.teilCode(plan, eigene));
  assert.deepEqual(zurueck.plan, plan);
  assert.deepEqual(zurueck.eigene, eigene);
});

test('Kaputte oder fremde Links werden abgelehnt', () => {
  assert.equal(L.teilLesen('quatsch'), null);
  assert.equal(L.teilLesen(btoa('{"v":1,"bloecke":[{"typ":"<x>"}]}')), null);
});

test('Nächstes Training ist Montag oder Mittwoch', () => {
  assert.equal(L.naechstesTraining(new Date(2026, 11, 1)), '2026-12-02');
  assert.equal(L.naechstesTraining(new Date(2026, 11, 2)), '2026-12-07');
});

test('Alle Offline-Dateien existieren', () => {
  const sw = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
  const liste = JSON.parse(sw.match(/DATEIEN = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  for (const d of liste.filter((d) => d !== './')) assert.ok(existsSync(new URL(d, import.meta.url)), d);
});

test('Jede Übung hat eine gültige Animation', () => {
  assert.deepEqual(Object.keys(ANIMATIONEN).sort(), UEBUNGEN.map((e) => e.id).sort());
  for (const [id, a] of Object.entries(ANIMATIONEN)) {
    const szene = aufbauen(a);
    for (let t = 0; t < szene.bilder.length; t += 0.25) {
      const z = zustand(szene, t);
      for (const p of [...z.spieler.map((s) => s.xy), ...(z.ball ? [z.ball.xy] : [])]) {
        assert.ok(p.length === 2 && p[0] >= -8 && p[0] <= 98 && p[1] >= -12 && p[1] <= 192, `${id}: ${p}`);
      }
    }
    for (const s of a.schritte) {
      for (const t of s.split(' ')) {
        const wer = t.startsWith('*') ? (t.includes(',') ? null : t.slice(1)) : t.split(/[>^]/)[0];
        if (wer) assert.ok(wer in szene.bilder[0].pos, `${id}: ${t}`);
      }
    }
    assert.ok(svg(szene, id).includes('<svg'));
  }
});

test('Wer warten kann, hat Warteort und Aufgabe', () => {
  for (const e of UEBUNGEN) {
    if (!e.g) assert.ok(ORGA[e.id], e.id);
    const o = ORGA[e.id];
    if (o && o.platz < e.max) assert.ok(ORTE[o.ort] && o.warten.length > 10, e.id);
  }
  assert.ok(Object.keys(ORGA).every((id) => ex(id)));
});

test('Bei 12 Leuten machen in jeder geplanten Übung mindestens 8 mit', () => {
  for (const f of Object.keys(SCHWERPUNKTE)) {
    const p = L.planen(basis({ fokus: [f] }));
    for (const id of p.bloecke.flatMap((b) => b.ids)) assert.ok(beteiligung(ex(id), 12).aktiv >= 8, `${f} ${id}`);
  }
});

test('Gruppen werden gleichmäßig geteilt', () => {
  assert.equal(L.gruppenText({ g: 3 }, 7), '1 × 3 und 1 × 4 Personen');
  assert.equal(L.gruppenText({ g: 6 }, 11), '1 × 5 und 1 × 6 Personen');
  assert.equal(L.gruppenText({ g: 2 }, 5), '1 × 2 und 1 × 3 Personen');
});

test('3D-Szenen: gültige Posen und alles bleibt im Bild', () => {
  for (const [id, szene] of UEBUNGEN.map((e) => [e.id, szene3d(e.id)])) {
    assert.ok(ex(id), id);
    for (const b of szene.bilder) assert.ok(Object.values(b.spieler).every((s) => POSEN[s[3]]), b.text);
    for (let t = 0; t < szene.bilder.length; t += 0.2) {
      const z = zustand3d(szene, t);
      for (const winkel of [0, 0.75, 1.6, 3.1, 4.7]) {
        for (const punkt of [...(z.ball ? [z.ball] : []), ...z.spieler.map((s) => [s.x, s.y, s.h + 24])]) {
          const q = projizieren(punkt, winkel, 720, 900, szene.voll);
          assert.ok(q.x > 0 && q.x < 720 && q.y > 0 && q.y < 900, `${id} t=${t} w=${winkel}: ${q.x} ${q.y}`);
        }
      }
    }
  }
});

test('Positionen passen zu Spielern der Animation', () => {
  for (const [id, rollen] of Object.entries(ROLLEN)) {
    const pos = aufbauen(ANIMATIONEN[id]).bilder[0].pos;
    for (const [spieler, rolle] of Object.entries(rollen)) assert.ok(spieler in pos && POSITIONEN[rolle], `${id}: ${spieler}`);
  }
  assert.ok(svg(aufbauen(ANIMATIONEN.z05), 'x', null, ROLLEN.z05).includes('>Dia<'));
});

test('Pfeile zeigen den nächsten Schritt, nicht den Rücksprung', () => {
  const szene = aufbauen({ spieler: 'A:10,10 B:50,50', start: 'A', schritte: ['*B A>10,60'], matten: '' });
  assert.equal(pfeile(szene, 0).length, 2);
  assert.equal(pfeile(szene, 0).filter((p) => p.ball).length, 1);
  assert.equal(pfeile(szene, 1.5).length, 0);
  for (const a of Object.values(ANIMATIONEN)) assert.ok(!svg(aufbauen(a), 'x').includes('NaN'));
});

test('Der Ball fliegt immer über das Netz, nie hindurch', () => {
  for (const e of UEBUNGEN) {
    const szene = szene3d(e.id);
    for (let k = 0; k < szene.bilder.length - 2; k++) {
      let vorher = zustand3d(szene, k).ball;
      for (let t = k + 0.02; t < k + 1; t += 0.02) {
        const ball = zustand3d(szene, t).ball;
        if (ball && (vorher[1] - 90) * (ball[1] - 90) < 0) assert.ok(ball[2] > 24, `${e.id} Schritt ${k}: Höhe ${ball[2].toFixed(1)}`);
        vorher = ball;
      }
    }
  }
});
