import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verteilen, wesentliche, kernRolle, ABSTAND } from './verteilen3d.js';
import { szene3d } from './szenen3d.js';
import { POSEN, zustand3d, projizieren } from './drei_d.js';
import { UEBUNGEN } from './uebungen.js';

const AUFWAERMEN = ['w11', 'w12', 'w13']; // macht aufwaermen3d.js
const IDS = UEBUNGEN.map((e) => e.id).filter((id) => !AUFWAERMEN.includes(id));
// Stichproben rund um die Schwellen, ab denen sich die Organisation ändert
const ZAHLEN = [4, 7, 12, 15, 18];
const original = new Map(IDS.map((id) => [id, szene3d(id)]));
const vorher = new Map(IDS.map((id) => [id, JSON.stringify(original.get(id))]));
const merker = new Map();
const neu = (id, n) => {
  const k = `${id}/${n}`;
  if (!merker.has(k)) merker.set(k, verteilen(original.get(id), id, n));
  return merker.get(k);
};
const figuren = (szene) => Object.keys(szene.bilder[0].spieler);

/** Ausnahmen: So viele Figuren braucht der Ablauf mindestens (Ball, Sprung, Schlag). */
const mindestens = (id) => wesentliche(original.get(id)).length;

test('Genau n Figuren; mehr nur dort, wo der Ablauf mehr braucht', () => {
  for (const id of IDS) {
    for (const n of ZAHLEN) {
      const soll = Math.max(n, Math.min(mindestens(id), figuren(original.get(id)).length));
      assert.equal(figuren(neu(id, n)).length, soll, `${id} bei ${n}`);
    }
  }
});

test('Ausnahmen gibt es nur unterhalb der Mindestzahl der Übung', () => {
  for (const e of UEBUNGEN.filter((x) => IDS.includes(x.id))) {
    // w14: der ausgeschriebene Wechsel braucht fünf Personen, die alle an den Ball kommen
    for (const n of ZAHLEN.filter((x) => x >= Math.max(e.min, e.id === 'w14' ? 5 : 0))) assert.equal(figuren(neu(e.id, n)).length, n, `${e.id} bei ${n}`);
  }
});

test('Auch 1 bis 3 und 19 bis 24 Personen gehen', () => {
  for (const id of IDS) {
    for (const n of [1, 3, 19, 24]) {
      const anzahl = figuren(neu(id, n)).length;
      assert.ok(n >= 19 ? anzahl === n : anzahl >= n && anzahl <= Math.max(n, mindestens(id)), `${id} bei ${n}: ${anzahl}`);
    }
  }
});

test('Alle Bilder: gleiche Figuren, gültige Posen, Farbe passt zum Namen', () => {
  for (const id of IDS) {
    for (const n of ZAHLEN) {
      const s = neu(id, n);
      const ids = figuren(s).sort();
      assert.deepEqual(Object.keys(s.farben).sort(), ids, `${id}/${n}`);
      for (const i of ids) assert.equal(s.farben[i], i === i.toUpperCase() ? 'wir' : 'sie', `${id}/${n} ${i}`);
      for (const b of s.bilder) {
        assert.deepEqual(Object.keys(b.spieler).sort(), ids, `${id}/${n}`);
        for (const f of Object.values(b.spieler)) {
          assert.ok([f[0], f[1], f[2]].every(Number.isFinite) && POSEN[f[3]], `${id}/${n}: ${f}`);
        }
        if (b.wer) assert.ok(b.wer in b.spieler);
      }
    }
  }
});

test('Ball, Texte und Kernfiguren bleiben unverändert', () => {
  for (const id of IDS) {
    const alt = original.get(id);
    for (const n of ZAHLEN) {
      const s = neu(id, n);
      // Mit Wechsel wiederholt sich der Ablauf; verglichen wird die erste Runde
      const runde = alt.bilder.length - 1;
      assert.ok(s.bilder.length === alt.bilder.length || s.bilder.length > runde + 1, `${id}/${n}`);
      alt.bilder.slice(0, s.bilder.length === alt.bilder.length ? runde + 1 : runde).forEach((original, k) => {
        const b = s.bilder[k];
        const { spieler: a, ...rest } = original;
        const { spieler: z, ...jetzt } = b;
        assert.deepEqual(jetzt, rest, `${id}/${n} Bild ${k}`);
        for (const i of figuren(alt)) if (i in z) assert.deepEqual(z[i], a[i], `${id}/${n} ${i}`);
      });
      for (const i of wesentliche(alt)) assert.ok(i in s.farben, `${id}/${n}: ${i} fehlt`);
      if (n >= figuren(alt).length) assert.ok(figuren(alt).every((i) => i in s.farben), `${id}/${n}`);
    }
  }
});

test('Die Ausgangsszene wird nicht verändert und das Ergebnis ist wiederholbar', () => {
  for (const id of IDS) {
    for (const n of [4, 12, 18]) neu(id, n);
    assert.equal(JSON.stringify(original.get(id)), vorher.get(id), id);
    assert.deepEqual(verteilen(original.get(id), id, 17), neu(id, 17), id);
  }
});

test('Niemand steht in jemandem, auch nicht beim Laufen', () => {
  const schlecht = [];
  for (const id of IDS) {
    const kern = new Set(figuren(original.get(id)));
    for (const n of ZAHLEN) {
      const s = neu(id, n);
      let nah = Infinity;
      for (let t = 0; t <= s.bilder.length - 1; t += 0.125) {
        const f = zustand3d(s, t, true).spieler;
        for (let i = 0; i < f.length; i++) {
          for (let j = i + 1; j < f.length; j++) {
            if (kern.has(f[i].id) && kern.has(f[j].id)) continue; // Kernablauf gehört animationen.js
            nah = Math.min(nah, Math.hypot(f[i].x - f[j].x, f[i].y - f[j].y));
          }
        }
      }
      if (nah < ABSTAND - 0.5) schlecht.push(`${id}/${n}: ${nah.toFixed(1)}`);
    }
  }
  assert.deepEqual(schlecht, []);
});

test('Zusatzfiguren laufen nicht unter dem Netz durch und stehen nicht in Kopfnähe der Flugbahn', () => {
  const schlecht = [];
  for (const id of IDS) {
    const kern = new Set(figuren(original.get(id)));
    for (const n of ZAHLEN) {
      const s = neu(id, n);
      const zuletzt = new Map();
      for (let t = 0; t <= s.bilder.length - 1; t += 0.125) {
        const z = zustand3d(s, t, true);
        for (const f of z.spieler) {
          if (kern.has(f.id)) continue;
          const alt = zuletzt.get(f.id);
          if (alt !== undefined && (alt - 90) * (f.y - 90) < 0 && f.x > -5 && f.x < 95) schlecht.push(`${id}/${n} ${f.id} Netz`);
          zuletzt.set(f.id, f.y);
          if (z.ball && z.ball[2] < 27 && Math.hypot(z.ball[0] - f.x, z.ball[1] - f.y) < 5) schlecht.push(`${id}/${n} ${f.id} Ball t=${t}`);
        }
      }
    }
  }
  assert.deepEqual(schlecht, []);
});

test('Alle Figuren sind im Bild', () => {
  for (const id of IDS) {
    for (const n of [4, 12, 18]) {
      const s = neu(id, n);
      for (let t = 0; t < s.bilder.length; t += 0.5) {
        for (const f of zustand3d(s, t, true).spieler) {
          for (const winkel of [0, 0.35, 1.2, 2.5, 4]) {
            for (const hoch of [0, f.h + 20]) {
              const q = projizieren([f.x, f.y, hoch], winkel, 720, 900, s.voll);
              assert.ok(q.x >= 0 && q.x <= 720 && q.y >= 0 && q.y <= 900, `${id}/${n} ${f.id} ${winkel}: ${q.x}, ${q.y}`);
            }
          }
        }
      }
    }
  }
});

test('Verteilung folgt dem Organisationstext', () => {
  const zusatz = (id, n) => { const s = neu(id, n); return figuren(s).filter((i) => !(i in original.get(id).farben)).map((i) => s.bilder[0].spieler[i]); };
  const seiten = (id, n) => { const s = neu(id, n); const f = Object.values(s.bilder[0].spieler).filter(([x]) => x >= 0 && x <= 90); return [f.filter((p) => p[1] > 90).length, f.filter((p) => p[1] < 90).length]; };
  assert.deepEqual(seiten('p12', 12), [6, 6]);
  // Ab 15 gibt es drei Teams: zwei spielen, eines wartet links
  assert.equal(Object.values(szene3d('p12', 18).bilder[0].spieler).filter(([x]) => x < 0).length, 6, 'drittes Team wartet links');
  assert.deepEqual(seiten('w04', 18), [9, 9]);
  assert.deepEqual(seiten('w06', 12), [6, 6]);
  // Ab 13 gilt für w06 die Variante: Reihen auf 2 und 4, auf beiden Netzseiten
  const w06 = Object.values(szene3d('w06', 18).bilder[0].spieler);
  assert.equal(w06.length, 18);
  assert.ok(w06.filter(([, y]) => y < 90).length >= 7 && w06.every(([x]) => x >= -20 && x <= 110));
  assert.ok(zusatz('n02', 18).filter(([x]) => x < 0).length >= 3, 'nächster Riegel und Nebenübung links');
  assert.equal(neu('w07', 18).matten.length, 6);
});

test('Positionsbuchstaben: Kern laut rollen.js, mit Mannschaft nicht mehr als vorhanden', () => {
  assert.equal(kernRolle('p12', 'Z'), 'S');
  const frei = neu('p12', 12).rollen;
  assert.equal(frei.Z, 'S');
  assert.equal(frei.z, 'S');
  assert.equal(neu('b03', 12).rollen.M, 'M');
  // Zusatzfiguren sind nie Zuspieler oder Werfer, wenn sie keinen eigenen Ball spielen
  const b03 = neu('b03', 12);
  assert.ok(Object.entries(b03.rollen).every(([i, r]) => i in original.get('b03').farben || !'ST'.includes(r)));
  const mannschaft = { zuspieler: 2, positionen: { A: 4, M: 3, D: 2, L: 1 } };
  for (const id of IDS) {
    for (const n of [7, 12, 18]) {
      const s = verteilen(original.get(id), id, n, mannschaft);
      const kern = figuren(original.get(id));
      assert.ok(Object.entries(s.rollen).every(([i, r]) => i in s.farben && 'SAMDLT'.includes(r)), id);
      for (const [p, max] of Object.entries({ S: 2, ...mannschaft.positionen })) {
        const imKern = kern.filter((k) => s.rollen[k] === p && kernRolle(id, k) === p).length;
        const gesamt = Object.values(s.rollen).filter((r) => r === p).length;
        assert.ok(gesamt <= Math.max(max, imKern), `${id}/${n} ${p}: ${gesamt}`);
      }
    }
  }
  // Zwölf Leute, alle mit Position: jede bekommt einen Buchstaben
  // S bekommt nur, wer wirklich zuspielt: ohne Zuspiel bleiben die zwei Zuspieler ohne Buchstaben
  assert.equal(Object.keys(verteilen(original.get('w01'), 'w01', 12, mannschaft).rollen).length, 10);
  // Ohne Position im Ablauf und ohne Mannschaft: kein Buchstabe
  assert.deepEqual(neu('w01', 12).rollen, {});
});

test('Standard-Aufwärmen bleibt unberührt', () => {
  const s = szene3d('w12');
  assert.equal(verteilen(s, 'w12', 12), s);
  const technik = { technik: true };
  assert.equal(verteilen(technik, 't', 12), technik);
});
