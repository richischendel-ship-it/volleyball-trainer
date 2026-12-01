// Vereinstrikot: Farben je Mannschaft und Rolle, feste Nummern, Vorder- und Rückseite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kleidung, trikotNummer, zeichne3d, TRIKOTS } from './drei_d.js';
import { szene3d } from './szenen3d.js';
import { TECHNIKEN } from './technik-angriff.js';

test('Wir schwarz, Gegenseite hell, Libero mit Kontrast, Zuwerfer im blauen Shirt ohne Aufdruck', () => {
  assert.equal(kleidung('wir', 'A'), TRIKOTS.wir);
  assert.equal(kleidung('sie', 'S'), TRIKOTS.sie);
  assert.notEqual(kleidung('wir', 'L').trikot, TRIKOTS.wir.trikot);
  assert.notEqual(kleidung('sie', 'L').trikot, kleidung('wir', 'L').trikot);
  assert.equal(kleidung('wir', 'T').akzent, undefined);
});

test('Jede Figur hat eine feste Nummer von 1 bis 30', () => {
  for (const id of ['A', 'b', 'X12', 'x3']) {
    assert.equal(trikotNummer(id), trikotNummer(id));
    assert.ok(trikotNummer(id) >= 1 && trikotNummer(id) <= 30);
  }
});

/** Leinwand, die nur mitschreibt, was gemalt wird. */
function leinwand(breite) {
  const texte = [], farben = new Set();
  const c = new Proxy({}, {
    get: (z, name) => {
      if (name in z) return z[name];
      if (name === 'measureText') return (t) => ({ width: t.length * 8 });
      if (name === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (name === 'fillText') return (t) => texte.push(t);
      if (name === 'fill') return () => farben.add(z.fillStyle);
      return () => {};
    },
  });
  return { texte, farben, width: breite, height: Math.round(breite * 1.25), getContext: () => c };
}

test('Zeichnen: Nummern in der Technik-Nahaufnahme, Wappen nur von vorn, auch schmal ohne Fehler', () => {
  const szene = TECHNIKEN[0].szene;
  const wappen = new Set();
  let nummern = 0;
  for (let i = 0; i < 8; i++) {
    const l = leinwand(720);
    zeichne3d(l, szene, 1, (i * Math.PI) / 4);
    nummern += l.texte.includes(String(trikotNummer(szene.zustand(1).spieler[0].id))) ? 1 : 0;
    wappen.add(l.farben.has('#f4c81f'));
  }
  assert.ok(nummern >= 4, String(nummern));
  assert.deepEqual([...wappen].sort(), [false, true]);
  for (const breite of [375, 720]) zeichne3d(leinwand(breite), szene3d('p12', 18), 2, 0.6);
});
