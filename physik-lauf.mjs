// Gemeinsame Prüfung für test-physik-lauf-*.mjs: Übungen Bild für Bild (30 je Sekunde).
// Stichproben: mit 12 Personen zwei Drittel der Übungen, mit 7 und 18 je jede sechste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMATIONEN } from './animationen.js';
import { szene3d } from './szenen3d.js';
import { zustand3d, zeitleiste, gelenkeWelt } from './drei_d.js';

const BILD = 1 / 30;
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Jede `teiler`-te Übung ab `rest`; die Läufe liegen in eigenen Dateien und laufen gleichzeitig. */
export function pruefeLauf(n, teiler = 1, rest = 0) {
  test(`Figuren bei ${n} Personen (Teil ${rest + 1} von ${teiler}): kein Gelenksprung (auch beim Neustart), höchstens 6 m/s, Anfahren, Bremsen, Drehen begrenzt, niemand steht die ganze Schleife still`, () => {
    const spruenge = [], lauf = [], still = [];
    const ids = Object.keys(ANIMATIONEN).filter((_, i) => i % teiler === rest);
    for (const id of ids) {
      const szene = szene3d(id, n);
      const zl = zeitleiste(szene);
      const name = `${id}/${n}`;
      const erst = new Map(), bewegt = new Set(), drinnen = new Set();
      let vor = null, vorvor = null;
      // eine Runde und der Anfang der nächsten
      for (let s = 0; s < zl.gesamt + 0.5; s += BILD) {
        const x = s % zl.gesamt;
        const k = Math.max(0, zl.T.findLastIndex((t) => t <= x));
        const z = zustand3d(szene, k + Math.min(0.999999, (x - zl.T[k]) / zl.D[k]));
        const jetzt = z.spieler.map((f) => ({ id: f.id, x: f.x, y: f.y, w: f.dreh + (f.y > 90 ? -1 : 1) * Math.PI / 2, j: gelenkeWelt(f, zl.gross).skelett }));
        jetzt.forEach((f, i) => {
          if (!erst.has(f.id)) erst.set(f.id, f.j);
          else if (!bewegt.has(f.id) && Object.keys(f.j).some((g) => abstand(f.j[g], erst.get(f.id)[g]) > 1.5)) bewegt.add(f.id);
          if (f.x > -2 && f.x < 92 && f.y > -2 && f.y < 182) drinnen.add(f.id); // Wartende außerhalb des Felds dürfen still stehen
          if (!vor) return;
          if (z.blende > 0.2 && vor.blende > 0.2 && spruenge.length < 30) {
            for (const g of Object.keys(f.j)) {
              const d = abstand(f.j[g], vor.f[i].j[g]);
              if (d > 7) { spruenge.push(`${name} bei ${s.toFixed(2)}: ${f.id} ${g} ${d.toFixed(1)}`); break; }
            }
          }
          // Tempo nur innerhalb der Runde, beim Neustart wird geblendet oder die Schleife ist stetig
          if (s >= zl.gesamt - 1e-6 || lauf.length >= 30) return;
          const v = Math.hypot(f.x - vor.f[i].x, f.y - vor.f[i].y) / BILD;
          const dreh = Math.abs(Math.atan2(Math.sin(f.w - vor.f[i].w), Math.cos(f.w - vor.f[i].w))) / BILD;
          if (v > 61) lauf.push(`${name} ${f.id} Tempo ${(v / 10).toFixed(1)} bei ${s.toFixed(2)}`);
          if (dreh > 8.5) lauf.push(`${name} ${f.id} dreht ${dreh.toFixed(1)} rad/s bei ${s.toFixed(2)}`);
          if (vorvor && Math.abs(v - Math.hypot(vor.f[i].x - vorvor.f[i].x, vor.f[i].y - vorvor.f[i].y) / BILD) / BILD > 120) lauf.push(`${name} ${f.id} Ruck beim Laufen bei ${s.toFixed(2)}`);
        });
        vorvor = vor?.f ? vor : null;
        vor = { f: jetzt, blende: z.blende };
      }
      for (const wer of erst.keys()) if (!bewegt.has(wer) && drinnen.has(wer)) still.push(`${name} ${wer}`);
    }
    assert.deepEqual({ spruenge, lauf, still }, { spruenge: [], lauf: [], still: [] });
  });
}
