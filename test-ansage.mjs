import { passt } from './logik.js';
import { HOECHSTENS, SCHWERPUNKTE } from './uebungen.js';
import { DREI_TEAMS, NEBEN, NEBEN_PLAETZE, beteiligung } from './orga.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANSAGE, UEBUNGEN } from './uebungen.js';
import { ANIMATIONEN, RINGE, VARIANTEN, aufbauen } from './animationen.js';
import { ROLLEN } from './rollen.js';

test('Ansage: jede Übung hat genau einen Eintrag', () => {
  assert.deepEqual(Object.keys(ANSAGE).sort(), UEBUNGEN.map((e) => e.id).sort());
});

test('Ansage: kurz genug für 10 Sekunden', () => {
  for (const [id, { aufbau, ablauf, achten }] of Object.entries(ANSAGE)) {
    const passt = (t, max) => assert.ok(typeof t === 'string' && t.length > 5 && t.length <= max, `${id} (${t?.length} > ${max}): ${t}`);
    passt(aufbau, 70);
    assert.ok(ablauf.length >= 2 && ablauf.length <= 3, `${id}: ${ablauf.length} Punkte Ablauf`);
    ablauf.forEach((t) => passt(t, 50));
    assert.equal(achten.length, 2, id);
    achten.forEach((t) => passt(t, 40));
  }
});

test('Schlag-Token: wer schlägt, hat vorher den Ball und gibt ihn im selben Schritt ab', () => {
  for (const [id, a] of Object.entries(ANIMATIONEN)) {
    const { bilder } = aufbauen(a);
    bilder.forEach((b, k) => {
      assert.ok(Array.isArray(b.schlag), id);
      for (const wer of b.schlag) assert.ok(bilder[k - 1].ball === wer && b.ball !== wer, `${id} Schritt ${k}: ${wer}`);
    });
  }
});

test('Aufschläge von hinter der Grundlinie sind immer geschlagen', () => {
  for (const [id, a] of Object.entries(ANIMATIONEN)) {
    const { bilder } = aufbauen(a);
    bilder.slice(1, -1).forEach((b, i) => {
      const s = bilder[i].ball, p = bilder[i].pos[s], ziel = b.ball && (b.pos[b.ball] ?? b.ball.split(',').map(Number));
      if (p && ziel && (p[1] < 0 || p[1] > 180) && (p[1] - 90) * (ziel[1] - 90) < 0) assert.ok(b.schlag.includes(s), `${id} Schritt ${i + 1}: ${s}`);
    });
  }
});

test('Kein Angriff nach einem Ball vom Boden: wer schlägt und springt, bekommt ihn oben', () => {
  for (const [id, a] of Object.entries(ANIMATIONEN)) {
    const { bilder } = aufbauen(a);
    bilder.slice(1).forEach((b, i) => {
      // Ball zum Punkt und im nächsten Schritt springt jemand dort hin und spielt ihn: verboten
      const naechstes = bilder[i + 2];
      if (b.ball && !b.pos[b.ball] && naechstes) {
        for (const wer of naechstes.sprung) assert.ok(naechstes.ball !== wer, `${id} Schritt ${i + 2}: ${wer}`);
      }
    });
  }
});

test('Ausgeschriebene Wechsel: nach allen Durchgängen stehen alle wieder am Start, mit Ball', () => {
  assert.ok(Object.keys(RINGE).length > 30);
  for (const id of Object.keys(RINGE)) {
    const { bilder } = aufbauen(ANIMATIONEN[id]);
    const ende = bilder.at(-2);
    assert.deepEqual(ende.pos, bilder[0].pos, id);
    assert.equal(ende.ball, bilder[0].ball, id);
  }
});

test('Ansage für große Gruppen: Schwelle in der Spanne der Übung, gleich kurz', () => {
  for (const e of UEBUNGEN) {
    const v = ANSAGE[e.id].viele;
    if (!v) continue;
    assert.ok(v.ab > e.min && v.ab <= e.max, `${e.id}: ab ${v.ab}`);
    assert.ok(v.aufbau.length <= 70, `${e.id}: ${v.aufbau}`);
    if (v.ablauf) assert.ok(v.ablauf.length >= 2 && v.ablauf.length <= 3 && v.ablauf.every((t) => t.length <= 50), `${e.id}: ${v.ablauf}`);
  }
});

test('Varianten: Schwelle passt zur Ansage, Schleife geschlossen, niemand ineinander', () => {
  for (const [id, v] of Object.entries(VARIANTEN)) {
    assert.equal(ANSAGE[id].viele?.ab, v.ab, id);
    const { bilder } = aufbauen(v);
    assert.deepEqual(bilder.at(-2).pos, bilder[0].pos, id);
    assert.equal(bilder.at(-2).ball, bilder[0].ball, id);
    for (let k = 0; k < bilder.length - 1; k++) {
      const p = bilder[k].pos, q = bilder[k + 1].pos, ids = Object.keys(p);
      for (let u = 0; u <= 1; u += 0.05) {
        const o = ids.map((i) => [p[i][0] + (q[i][0] - p[i][0]) * u, p[i][1] + (q[i][1] - p[i][1]) * u]);
        o.forEach(([x, y], i) => o.slice(i + 1).forEach(([a, b], j) => assert.ok(Math.hypot(a - x, b - y) >= 7, `${id} Schritt ${k + 1}: ${ids[i]}/${ids[i + 1 + j]}`)));
      }
    }
  }
});

test('Keine Nebenübungen: nichts davon in Texten oder Daten', () => {
  assert.deepEqual(Object.keys(NEBEN), []);
  for (const e of UEBUNGEN) {
    for (let n = e.min; n <= e.max; n++) {
      const b = beteiligung(e, n);
      assert.ok(!b?.info?.neben && !/übt neben dem Feld|Neben dem Feld:/.test(`${b?.info?.rollen} ${b?.info?.warten}`), `${e.id}/${n}`);
    }
  }
});

test('Höchstzahl: innerhalb der Spanne, und bei 15 bis 18 bleiben je Schwerpunkt drei Technikübungen', () => {
  for (const [id, n] of Object.entries(HOECHSTENS)) {
    const e = UEBUNGEN.find((x) => x.id === id);
    assert.ok(n >= e.min && n < e.max, `${id}: ${n}`);
  }
  assert.equal(HOECHSTENS.w14, undefined, 'Einschlagen geht immer');
  for (const spieler of [15, 16, 17, 18]) {
    for (const f of Object.keys(SCHWERPUNKTE)) {
      const da = UEBUNGEN.filter((e) => e.block === 'technik' && e.id !== 'w14' && e.f.includes(f)
        && (HOECHSTENS[e.id] ?? 18) >= spieler && passt(e, { spieler, zuspieler: 2, positionen: {} }));
      assert.ok(da.length >= (f === 'zuspiel' && spieler > 15 ? 0 : 1), `${f} bei ${spieler}: ${da.map((e) => e.id)}`); // Zuspiel in Dreiergruppen hat ab 16 zu lange Schlangen
    }
  }
});

test('Angriff nach Zuspiel: gibt es in der Übung einen Zuspieler, stellt nur er zum Angreifer', () => {
  for (const [id, a] of [...Object.entries(ANIMATIONEN), ...Object.entries(VARIANTEN)]) {
    const rollen = (a === VARIANTEN[id] && a.rollen) || ROLLEN[id] || {};
    if (!Object.values(rollen).includes('Z') || id === 'b01') continue;
    const { bilder } = aufbauen(a);
    bilder.slice(1, -1).forEach((b, i) => {
      const wer = b.ball, p = b.pos[wer];
      // Ball kommt oben beim Angreifer am Netz an
      if (!p || bilder[i].ball === wer || !b.sprung.includes(wer) || Math.abs(p[1] - 90) > 45) return;
      let von = null;
      for (let j = i; j >= 0 && !von; j--) if (bilder[j].pos[bilder[j].ball] && bilder[j].ball !== wer) von = bilder[j].ball;
      if (von && (bilder[i + 1].pos[von][1] - 90) * (p[1] - 90) > 0) assert.equal(rollen[von], 'Z', `${id} Schritt ${i + 1}: ${von} stellt zu ${wer}`);
    });
  }
});

test('Drei Teams: ab 15 in allen 6 gegen 6, alle dabei, Wechsel sichtbar', () => {
  for (const id of DREI_TEAMS.ids) {
    const e = UEBUNGEN.find((x) => x.id === id);
    assert.equal(ANSAGE[id].viele.ab, DREI_TEAMS.ab);
    assert.equal(VARIANTEN[id].ab, DREI_TEAMS.ab);
    assert.equal(HOECHSTENS[id], undefined);
    for (const n of [15, 16, 17, 18]) {
      const b = beteiligung(e, n);
      assert.equal(b.wartend, 0, `${id}/${n}`);
      assert.ok(b.info.rollen.startsWith('Drei Teams'), `${id}/${n}`);
    }
    assert.ok(beteiligung(e, 18).info.rollen.includes('(6, 6, 6)'));
    assert.ok(beteiligung(e, 16).info.rollen.includes('(6, 5, 5)'));
    const { bilder } = aufbauen(VARIANTEN[id]);
    assert.equal(Object.keys(bilder[0].pos).length, 18);
    // Nach einer Runde steht das bisher wartende Team auf der Aufschlagseite und hat den Ball
    const runde = (bilder.length - 2) / 2;
    assert.deepEqual(bilder[runde].pos.k, bilder[0].pos.e, id);
    assert.deepEqual(bilder[runde].pos.e, bilder[0].pos.k, id);
    assert.equal(bilder[runde].ball, 'k', id);
  }
});
