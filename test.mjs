import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { UEBUNGEN, SCHWERPUNKTE, BLOECKE } from './uebungen.js';
import * as L from './logik.js';
import { szene3d, sprungArt } from './szenen3d.js';
import { ROLLEN, POSITIONEN } from './rollen.js';
import { SZENEN3D, POSEN, zustand3d, projizieren, gangArt, schrittSekunden, laufAnteil, wurfOrt, flugDauer, BALL } from './drei_d.js';
import { ORGA, ORTE, beteiligung } from './orga.js';
import { ANIMATIONEN, aufbauen, zustand, svg, pfeile, schritteText } from './animationen.js';
import { DETAILS } from './uebungen.js';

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
    for (let zuspieler = 0; zuspieler <= spieler; zuspieler++) {
      for (const f of Object.keys(SCHWERPUNKTE)) {
        const s = basis({ spieler, zuspieler, fokus: [f] });
        const p = L.planen(s, zufall());
        const ids = p.bloecke.flatMap((b) => b.ids);
        assert.equal(new Set(ids).size, ids.length);
        assert.ok(p.bloecke.every((b) => b.ids.length || b.typ === 'ende'), `${spieler}/${zuspieler}/${f}`);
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
  assert.ok(p.bloecke[1].ids.filter((id) => id !== 'w14').every((id) => ex(id).f.includes('annahme')));
  assert.ok(p.bloecke[2].ids.every((id) => ex(id).f.includes('block')));
});

test('6 gegen 6 bei 12 Leuten mit 2 Zuspielern', () => {
  assert.deepEqual(L.planen(basis({ fokus: ['system'] }), zufall()).bloecke[3].ids, ['p12']);
});

test('"nicht mehr" wird nie eingeplant, kürzlich Gespieltes gemieden', () => {
  const erst = L.planen(basis(), zufall()).bloecke[1].ids.slice(1); // ohne das feste Einschlagen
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
      assert.equal(p.bloecke[1].ids[0], 'w14', `${spieler} ${fokus}`); // direkt nach dem Aufwärmen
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
  assert.ok(neu.bloecke.every((b) => (b.ids.length || b.typ === 'ende') && b.ids.every((id) => L.passt(ex(id), s))));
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
  plan.bloecke[4].zeit = { xabc: 10 };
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
        const wer = t.startsWith('*') ? (t.includes(',') ? null : t.slice(1)) : t.split(/[>^!]/)[0];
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
    const wartet = o && Array.from({ length: e.max - e.min + 1 }, (_, i) => e.min + i).some((n) => beteiligung(e, n).wartend);
    if (wartet) assert.ok(ORTE[o.ort] && o.warten.length > 10, e.id);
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
        const { ball, deckkraft } = zustand3d(szene, t);
        // Beim Ballwechsel (alter Ball weg, neuer in der Hand) ist er kurz unsichtbar
        if (ball && vorher && deckkraft > 0.1 && (vorher[1] - 90) * (ball[1] - 90) < 0) assert.ok(ball[2] > 24, `${e.id} Schritt ${k}: Höhe ${ball[2].toFixed(1)}`);
        vorher = deckkraft > 0.1 ? ball : null;
      }
    }
  }
});

const spanne = (e) => Array.from({ length: e.max - e.min + 1 }, (_, i) => e.min + i);

test('Jeder Plan wärmt die Schultern auf und endet ohne Übung mit Ausdehnen', () => {
  const z = zufall();
  for (let spieler = 4; spieler <= 18; spieler++) {
    for (const f of Object.keys(SCHWERPUNKTE)) {
      const p = L.planen(basis({ spieler, fokus: [f] }), z);
      assert.deepEqual(p.bloecke[0].ids, ['w11', 'w12', 'w13'], `${spieler} ${f}`);
      assert.equal(p.bloecke[1].ids[0], 'w14', `${spieler} ${f}`);
      assert.ok(p.bloecke[1].ids.length >= 2 && !p.bloecke[2].ids.includes('w14'), `${spieler} ${f}`);
      assert.deepEqual([p.bloecke.at(-1).typ, p.bloecke.at(-1).ids], ['ende', []]);
    }
  }
});

test('Organisationstexte passen zur Anzahl', () => {
  for (const e of UEBUNGEN) {
    for (const n of spanne(e)) {
      const b = beteiligung(e, n);
      if (!b.info) continue;
      const t = b.info.rollen;
      assert.ok(!/NaN|undefined|(^|\s)-\d|(^|\s)0 /.test(t), `${e.id} ${n}: ${t}`);
      if (b.aktiv < 12) assert.ok(!/6 gegen 6|Zwei Sechser/.test(t), `${e.id} ${n}: ${t}`);
      for (const m of t.matchAll(/(\d+) gegen (\d+)/g)) if (!/je \d+ gegen/.test(t)) assert.ok(+m[1] + +m[2] <= b.aktiv, `${e.id} ${n}: ${t}`);
    }
  }
});

test('Dreiergruppen haben nie nur zwei, Netzstationen reichen aus', () => {
  for (const e of UEBUNGEN.filter((e) => e.g === 3)) {
    for (const n of spanne(e)) assert.ok(!/× 2 /.test(L.gruppenText(e, n)), `${e.id} ${n}`);
  }
  assert.equal(L.gruppenText(ex('z01'), 18), '2 × 4 und 2 × 5 Personen');
  assert.ok(L.stationenKnapp(ex('z01'), 18) && !L.stationenKnapp(ex('z01'), 12));
});

test('Technik kommt vor dem Komplexen', () => {
  const z = zufall();
  for (let i = 0; i < 200; i++) {
    for (const b of L.planen(basis({ fokus: ['angriff'] }), z).bloecke) {
      if (b.ids.includes('g01') && b.ids.includes('g02')) assert.ok(b.ids.indexOf('g02') < b.ids.indexOf('g01'));
    }
  }
});

test('Gespielte Blöcke ändern sich bei neuer Anzahl nicht', () => {
  const p = L.planen(basis({ fokus: ['system'] }), zufall());
  p.bloecke[3].gespielt = true;
  const q = L.anpassen(p, basis({ spieler: 8, zuspieler: 1 }));
  assert.deepEqual(q.bloecke[3], p.bloecke[3]);
  assert.ok(!L.teilLesen(L.teilCode(q)).plan.bloecke[3].gespielt);
});

test('Blockzeit wird auf die Übungen verteilt, einzeln änderbar', () => {
  assert.deepEqual(L.abschnitt([20, 20], 40 * 60000), { i: 0, wechsel: 20 * 60000 });
  assert.deepEqual(L.abschnitt([5, 25, 10], 34 * 60000), { i: 1, wechsel: 24 * 60000 });
  assert.deepEqual(L.abschnitt([20, 20], 0), { i: 1, wechsel: null });
  assert.deepEqual(L.abschnitt([10], 5), { i: 0, wechsel: null });
  const b = { minuten: 25, ids: ['a', 'b', 'c'] };
  assert.deepEqual(L.zeiten(b), [9, 8, 8]);
  L.zeitAendern(b, 0, -4);
  assert.deepEqual([L.zeiten(b), b.minuten], [[5, 8, 8], 21]);
  b.ids[1] = 'neu';
  assert.equal(L.zeiten(b).reduce((x, y) => x + y), 21);
});

test('Dauer in Minuten oder Stunden eingeben', () => {
  for (const [ein, min] of [['90', 90], ['90 min', 90], ['1,5 h', 90], ['2', 120], ['2h', 120], ['1:30', 90], ['1 Std 45', 105], ['10', 30], ['999', 240]]) assert.equal(L.dauerLesen(ein), min, ein);
  assert.equal(L.dauerLesen('lange'), null);
  assert.equal(L.dauerText(105), '1 h 45 min');
});

test('Übungen sind kurz und es gibt Übungen für starke Teams', () => {
  const z = zufall();
  let profi = 0;
  for (const f of Object.keys(SCHWERPUNKTE)) {
    const p = L.planen(basis({ spieler: 14, fokus: [f] }), z);
    for (const b of p.bloecke.filter((x) => x.typ !== 'spiel')) assert.ok(L.zeiten(b).every((m) => m <= 20), `${f} ${b.typ} ${L.zeiten(b)}`);
    const ids = p.bloecke.flatMap((b) => b.ids);
    profi += ids.filter((id) => L.PROFI.includes(id)).length;
    assert.ok(ids.filter((id) => L.BASIS.includes(id)).length <= 2, `${f} ${ids}`); // wer nicht beteiligt wäre, macht die Übung unmöglich: dann bleibt manchmal nur Grundlagen
  }
  assert.ok(profi >= 10, String(profi));
});

test('Schlag: der Ball sitzt an der gestreckten Hand', () => {
  const szene = szene3d('a08');
  const k = szene.bilder.findIndex((b) => b.hart);
  const bild = szene.bilder[k];
  const [x, y, h] = bild.spieler[bild.wer];
  assert.ok(Math.abs(bild.ball[2] - (h + (15.5 + POSEN.schlag.r[2]) * 1.3)) < 2);
  assert.ok(Math.hypot(bild.ball[0] - x, bild.ball[1] - y) < 6);
  assert.ok(POSEN.schlag.r[2] > POSEN.schlag.l[2] + 5, 'Schlagarm oben, Gegenarm unten');
});

test('Physik: Wurfparabel und Flugzeit', () => {
  const a = [0, 120, 10], b = [40, 120, 10];
  assert.equal(wurfOrt(a, b, 1, 0.5)[2], 10 + 98 / 8);
  assert.equal(wurfOrt(a, b, 1, 0.25)[0], 10);
  assert.deepEqual(wurfOrt(a, b, 1, 1), b);
  assert.ok(flugDauer(a, b, true) <= 0.31 && flugDauer(a, b) > 0.8, 'geschlagen schnell, gepasst im Bogen');
});

test('Eingefügter Link und Backup werden gelesen', () => {
  assert.equal(L.linkCode('Schau mal: https://x.de/app/#p=Ab_c-1 bis dann'), 'Ab_c-1');
  assert.equal(L.linkCode('nichts'), null);
  const stand = { plan: L.planen(basis(), zufall()), termine: [], eigene: [], verlauf: [{ datum: '2026-12-01', spieler: 12, fokus: ['block'], uebungen: ['b01'] }], bewertung: { b01: 'gut' }, schwer: { b01: 4 } };
  assert.deepEqual(L.backupLesen(L.backupText(stand)), stand);
  assert.equal(L.backupLesen('{"v":1}'), null);
  assert.equal(L.backupLesen('kaputt'), null);
});

test('Offline: startet aus dem Speicher und löscht nur eigene alte Speicher', async () => {
  const hoerer = {};
  const speicher = new Map([['v10', new Map()], ['volleyball-v9', new Map()], ['andere-app', new Map()]]);
  const schluessel = (r) => new URL(r.url, 'https://x.de/app/').href;
  const caches = {
    open: async (n) => {
      if (!speicher.has(n)) speicher.set(n, new Map());
      const c = speicher.get(n);
      return { addAll: async (l) => l.forEach((r) => c.set(schluessel(r), 'gespeichert')), match: async (r) => c.get(schluessel(r)) };
    },
    keys: async () => [...speicher.keys()],
    delete: async (n) => speicher.delete(n),
  };
  const self = { addEventListener: (n, f) => { hoerer[n] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  class Anfrage { constructor(url) { this.url = url; this.method = 'GET'; } }
  const netz = async () => { throw new Error('kein Netz'); };
  new Function('self', 'caches', 'fetch', 'Request', readFileSync(new URL('./sw.js', import.meta.url), 'utf8'))(self, caches, netz, Anfrage);
  const lauf = (name, extra = {}) => { let p; hoerer[name]({ ...extra, waitUntil: (x) => { p = x; }, respondWith: (x) => { p = x; } }); return p; };
  await lauf('install');
  await lauf('activate');
  const namen = [...speicher.keys()];
  assert.equal(namen.length, 2);
  assert.ok(namen.includes('andere-app'));
  for (const url of ['./', 'app.js', 'szenen3d.js']) assert.equal(await lauf('fetch', { request: new Anfrage(url) }), 'gespeichert');
});

test('Sprung: erst Armschwung am Boden, dann freier Fall um den Höchstpunkt, weiche Landung', () => {
  const bild = (h, pose) => ({ text: '', ball: null, spieler: { A: [45, 130, h, pose] } });
  const szene = { farben: { A: 'wir' }, bilder: [bild(0, 'bereit'), bild(9, 'ausholen'), bild(0, 'bereit')] };
  const T = schrittSekunden(szene, 0), tr = Math.sqrt(18 / 98);
  const bei = (s) => zustand3d(szene, s < T ? s / T : 1 + (s - T) / schrittSekunden(szene, 1)).spieler[0];
  assert.equal(bei(T - tr - 0.2).h, 0);
  assert.ok(bei(T - tr - 0.2).sk.r[1] < -3, 'Arme schwingen vorher nach hinten');
  for (const d of [-0.3, -0.1, 0, 0.2, 0.35]) assert.ok(Math.abs(bei(T + d).h - (9 - 49 * d * d)) < 0.01, String(d));
  assert.ok(bei(T).sk.r[2] > bei(T).sk.S[2] + 7, 'oben mit gestrecktem Arm');
  assert.equal(bei(T + tr + 0.05).h, 0);
  assert.ok(bei(T + tr + 0.1).sk.H[2] < 7, 'federt ab');
});

test('Laufen: Schritte nur beim Bewegen am Boden, Seitschritt am Netz', () => {
  const bild = (x, y, h = 0) => ({ spieler: { A: [x, y, h, 'bereit'] }, ball: null, text: '' });
  const szene = { farben: { A: 'wir' }, bilder: [bild(10, 150), bild(70, 150), bild(70, 150), bild(70, 150)] };
  const mitte = zustand3d(szene, 0.5).spieler[0];
  assert.ok(mitte.gang.staerke > 0.9 && Math.abs(mitte.dreh) > 1, 'läuft und schaut in Laufrichtung');
  assert.equal(zustand3d(szene, 0).spieler[0].gang.staerke, 0);
  assert.equal(zustand3d(szene, 1.5).spieler[0].gang.staerke, 0);
  assert.notEqual(zustand3d(szene, 0.4).spieler[0].gang.phase, mitte.gang.phase);
  assert.ok(schrittSekunden(szene, 0.5) > 1.4 && schrittSekunden(szene, 1.5) === 0.5, 'Dauer folgt dem Laufweg');
  assert.equal(laufAnteil(0, 3, 10).weg, 0);
  assert.equal(laufAnteil(0.3, 3, 10).tempo, 0, 'kurze Wege: erst stehen, dann rechtzeitig laufen');
  assert.ok(gangArt([48, 98], [25, 98]).seit && !gangArt([48, 98], [25, 98]).dreh);
});

test('Jeder geschlagene Ball verlässt die Hand oben beim Schläger', () => {
  let schlaege = 0;
  for (const e of UEBUNGEN) {
    for (const b of szene3d(e.id).bilder) {
      if (!b.hart || b.stand) continue;
      schlaege++;
      const [x, y, h] = b.spieler[b.wer];
      assert.ok(h >= 6 && b.ball[2] > 28 && Math.hypot(b.ball[0] - x, b.ball[1] - y) < 6, `${e.id} ${b.wer}`);
    }
  }
  assert.ok(schlaege > 25, String(schlaege));
  const stand = (ball, sprung = []) => ({ pos: { Z: [60, 98], C: [12, 100] }, ball, sprung });
  assert.equal(sprungArt('Z', 1, [stand('C'), stand('Z', ['Z']), stand('C')]), 'zuspiel');
});

test('Außer beim Spielen wartet niemand, auch nach Anzahl-Änderung', () => {
  const z = zufall();
  const pruefen = (p, wo) => {
    for (const b of p.bloecke) {
      assert.ok(b.ids.length || b.typ === 'ende', `${wo} ${b.typ} leer`);
      for (const id of b.ids.filter((id) => !L.istSpiel(ex(id)))) {
        assert.ok((beteiligung(ex(id), p.spieler)?.wartend ?? 0) <= 2, `${wo} ${id}`);
      }
    }
  };
  for (let spieler = 4; spieler <= 18; spieler++) {
    for (const f of Object.keys(SCHWERPUNKTE)) {
      for (const zuspieler of [0, 1, 2]) {
        const p = L.planen(basis({ spieler, zuspieler, fokus: [f] }), z);
        pruefen(p, `${spieler} ${f}`);
        // Technik trifft den Schwerpunkt auch bei großer Gruppe
        // Gibt es Übungen zum Schwerpunkt, ist mindestens eine im Block; der Rest darf anderes Anspruchsvolles sein
        const da = L.kandidaten('technik', [f], basis({ spieler, zuspieler }), ['w14'], () => 0, 0).filter((e) => e.f.includes(f));
        assert.ok(!da.length || p.bloecke[1].ids.some((id) => id !== 'w14' && ex(id).f.includes(f)) || zuspieler === 0, `${spieler}/${zuspieler} ${f}: ${p.bloecke[1].ids}`);
        pruefen(L.anpassen(p, basis({ spieler: 18, zuspieler })), `${spieler}->18 ${f}`);
      }
    }
  }
});

test('Zähler: Zuspieler und Spieler passen immer zusammen, auch viele Zuspieler', () => {
  let s = { spieler: 6, zuspieler: 2 };
  for (let i = 0; i < 5; i++) s = L.zaehlerAendern(s, 'zuspieler', 1);
  assert.deepEqual([s.spieler, s.zuspieler], [7, 7]);
  s = L.zaehlerAendern(s, 'spieler', -3);
  assert.deepEqual([s.spieler, s.zuspieler], [4, 4]);
  assert.equal(L.teilLesen(L.teilCode(L.planen(basis({ spieler: 12, zuspieler: 8 })))).plan.zuspieler, 8);
});

test('Trainingsdauer bestimmt die Blockzeiten', () => {
  for (let dauer = L.DAUER.min; dauer <= L.DAUER.max; dauer += L.DAUER.schritt) {
    const p = L.planen(basis({ dauer }), zufall());
    assert.equal(p.bloecke.reduce((n, b) => n + b.minuten, 0), dauer, String(dauer));
    assert.ok(p.bloecke.every((b) => b.minuten >= 5 && (b.ids.length || b.typ === 'ende')));
  }
  assert.equal(L.planen(basis({ dauer: 60 }), zufall()).bloecke[1].ids.length, 2); // Einschlagen plus eine Übung
  const p = L.planen(basis(), zufall());
  p.bloecke[0].gespielt = true;
  const q = L.dauerAendern(p, 90);
  assert.equal(q.bloecke[0].minuten, 20);
  assert.equal(q.bloecke.reduce((n, b) => n + b.minuten, 0), 90);
});

test('Ball: Molten-Farben, dreht sich nur im Flug', () => {
  assert.deepEqual([BALL.grund, ...BALL.felder], ['#f6f5f0', '#17874b', '#d52f27', '#17874b']);
  const szene = szene3d('a01');
  assert.ok(zustand3d(szene, 1.6).dreh > zustand3d(szene, 1.2).dreh);
  const still = { farben: {}, bilder: [0, 1].map(() => ({ spieler: {}, ball: [1, 1, 1], text: '' })) };
  assert.equal(zustand3d(still, 0.2).dreh, zustand3d(still, 0.8).dreh);
});

test('Terminliste: freie Tage, Abwechslung, Öffnen und Sicherung', () => {
  const heute = new Date('2026-12-01T12:00');
  assert.equal(L.freierTermin([], heute), '2026-12-02');
  assert.equal(L.freierTermin(['2026-12-02', '2026-12-07'], heute), '2026-12-09');
  const z = zufall();
  const a = { ...L.planen(basis({ fokus: ['block', 'abwehr'] }), z), datum: '2026-12-02' };
  const b = { ...L.planen(basis({ fokus: ['angriff'] }), z), datum: '2026-12-09' };
  assert.equal(L.planVerlauf([], [null, b, a], '2026-12-07').length, 1);
  assert.ok(!L.fokusVorschlag(L.planVerlauf([], [a], '2026-12-07')).includes('block'));
  const neu = L.terminOeffnen(b, [a], 0);
  assert.deepEqual([neu.plan.datum, neu.termine.map((t) => t.datum)], ['2026-12-02', ['2026-12-09']]);
  const d = L.backupLesen(L.backupText({ plan: a, termine: [b], eigene: [], verlauf: [], bewertung: {} }));
  assert.deepEqual([d.termine.length, d.termine[0].datum], [1, '2026-12-09']);
  assert.deepEqual(L.backupLesen(JSON.stringify({ app: 'volleyball-trainer', v: 1 })).termine, []);
});

test('Ungerade Anzahl: niemand wartet', () => {
  const z = zufall();
  for (let spieler = 5; spieler <= 17; spieler += 2) {
    for (const f of Object.keys(SCHWERPUNKTE)) {
      const p = L.planen(basis({ spieler, fokus: [f] }), z);
      for (const b of p.bloecke) {
        assert.ok(b.ids.length || b.typ === 'ende', `${spieler} ${f} ${b.typ} leer`);
        for (const id of b.ids) {
          assert.equal(beteiligung(ex(id), spieler)?.wartend ?? 0, 0, `${spieler} ${id}`);
          if (ex(id).stationen) assert.ok(Math.ceil(spieler / ex(id).stationen) <= ex(id).g + 1, `${spieler} ${id} Stationen`);
        }
      }
    }
  }
  assert.ok(beteiligung(ex('p10'), 13).info.rollen.includes('6 gegen 6 plus eine neutrale'));
  assert.ok(L.restText(ex('w03'), 13).includes('Dreieck'));
  assert.equal(L.restText(ex('w03'), 12), '');
});

test('Jede Übung ist ausführlich erklärt, jede Animation Schritt für Schritt', () => {
  for (const e of UEBUNGEN) {
    const d = DETAILS[e.id];
    assert.ok(d && d.ablauf.length >= 3 && d.achten.length >= 2 && d.wechsel, e.id);
    const szene = szene3d(e.id);
    const texte = schritteText(ANIMATIONEN[e.id]);
    assert.ok(texte.length && texte.every((t) => t && !t.includes('undefined') && !t.includes('NaN')), e.id);
    if (e.id !== 'b03') assert.ok(szene.bilder.every((b) => b.schritt >= 0 && b.schritt <= texte.length), e.id);
  }
  assert.deepEqual(Object.keys(DETAILS).filter((id) => !ex(id)), []);
});

test('Startzeit: Uhrzeiten je Block, Standard-Aufwärmen endet nach 20 Minuten', () => {
  const p = L.planen(basis({ start: '19:00' }), zufall());
  const z = L.uhrzeiten(p);
  assert.deepEqual([z[0].von, z[0].bis, z.at(-1).bis], ['19:00', '19:20', '21:00']);
  assert.deepEqual(L.zeiten(p.bloecke[0]), [8, 6, 6]);
  assert.equal(L.spaeter('23:50', 20), '00:10');
  assert.equal(L.teilLesen(L.teilCode({ ...p, start: '18:30' })).plan.start, '18:30');
  assert.equal(L.planen(basis({ start: 'kaputt' }), zufall()).start, '19:00');
  assert.deepEqual(L.uhrzeiten({ bloecke: [{ minuten: 10 }] }), [{ von: '19:00', bis: '19:10' }]);
  assert.deepEqual(L.planen(basis({ spieler: 8, zuspieler: 1 }), zufall()).bloecke[3].ids.includes('p12'), false);
});

test('Alle Skripte sind fehlerfrei lesbar, auch die Oberfläche', async () => {
  const { execFileSync } = await import('node:child_process');
  for (const datei of ['app.js', 'sw.js', 'server.js', 'logik.js', 'drei_d.js', 'szenen3d.js']) execFileSync(process.execPath, ['--check', new URL(datei, import.meta.url).pathname.replace(/^\/(\w:)/, '$1')]);
});

test('Zu volle Übungen werden nicht geplant, auch nicht beim Anpassen', () => {
  const s = { spieler: 18, zuspieler: 2, fokus: ['angriff', 'annahme'] };
  assert.ok(L.zuVoll(ex('g03'), 13) && !L.zuVoll(ex('g03'), 12));
  for (let i = 0; i < 20; i++) {
    const p = L.planen(s);
    assert.ok(p.bloecke.every((b) => b.ids.every((id) => !L.zuVoll(ex(id), 18))));
    assert.ok(p.bloecke.every((b) => b.ids.length || b.typ === 'ende'));
    const klein = L.planen({ ...s, spieler: 12 });
    const gross = L.anpassen(klein, s);
    assert.ok(gross.bloecke.every((b) => b.ids.every((id) => !L.zuVoll(ex(id), 18))));
  }
});
