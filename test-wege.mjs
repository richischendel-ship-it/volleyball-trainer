import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMATIONEN } from './animationen.js';
import { szene3d } from './szenen3d.js';
import { zustand3d } from './drei_d.js';

test('Laufwege: niemand läuft ineinander, steht im Netz oder läuft darunter durch', () => {
  const schlecht = new Set();
  for (const id of Object.keys(ANIMATIONEN).filter((x) => !/^w1[1-3]$/.test(x))) {
    for (const n of [undefined, 12, 18]) {
      const s = szene3d(id, n);
      let vor = null;
      for (let t = 0; t < s.bilder.length - 0.01; t += 0.05) {
        const z = zustand3d(s, t, true).spieler;
        z.forEach((a, i) => {
          const zwischen = a.x > -4 && a.x < 94; // zwischen den Pfosten
          if (zwischen && Math.abs(a.y - 90) < 2) schlecht.add(`${id}/${n} ${a.id} im Netz`);
          if (zwischen && vor && (vor[i].y - 90) * (a.y - 90) < 0) schlecht.add(`${id}/${n} ${a.id} unter dem Netz`);
          for (const b of z.slice(i + 1)) if (Math.hypot(a.x - b.x, a.y - b.y) < 5) schlecht.add(`${id}/${n} ${a.id} in ${b.id}`);
        });
        vor = z;
      }
    }
  }
  assert.deepEqual([...schlecht], []);
});
