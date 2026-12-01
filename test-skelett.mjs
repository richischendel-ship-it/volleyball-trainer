import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MASSE, STAND, gelenk, skelettLokal, welt, kurve, technikSzene } from './skelett.js';

const abstand = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('Knochen behalten ihre Länge, Ziele außer Reichweite werden begrenzt', () => {
  const s = skelettLokal({ ...STAND, handR: [40, 0, 30], neigung: 40, drehung: 30 });
  assert.ok(Math.abs(abstand(s.schulterR, s.ellbogenR) - MASSE.oberarm) < 0.01);
  assert.ok(Math.abs(abstand(s.ellbogenR, s.handR) - MASSE.unterarm) < 0.01);
  assert.ok(Math.abs(abstand(s.huefteL, s.knieL) - MASSE.oberschenkel) < 0.01);
  assert.ok(gelenk([0, 0, 0], [0, 0, -4], 3, 3, [0, 1, 0]).mitte[1] > 0);
});

test('Rechts ist rechts, in beide Blickrichtungen', () => {
  assert.deepEqual(welt([1, 0, 0], [45, 120], [0, 1]).map(Math.round), [44, 120, 0]);
  assert.deepEqual(welt([1, 0, 0], [45, 60], [0, -1]).map(Math.round), [46, 60, 0]);
});

test('Kurve schwingt nicht über und hält Stehendes still', () => {
  const z = [0, 1, 2, 3], w = [0, 5, 5, 10];
  for (let t = 1; t <= 2; t += 0.1) assert.ok(Math.abs(kurve(z, w, t) - 5) < 1e-9);
  for (let t = 0; t <= 3; t += 0.05) assert.ok(kurve(z, w, t) >= 0 && kurve(z, w, t) <= 10);
});

test('Szene: Ball folgt der Hand und fliegt dann als Parabel', () => {
  const s = technikSzene({
    dauer: 2.5,
    figuren: [{ id: 'A', farbe: 'wir', ort: [45, 120], vorn: [0, -1], blick: 'ball', bilder: [{ t: 0 }, { t: 1, handR: [2, 3, 16] }] }],
    ball: [{ t: 0, an: ['A', 'handR'] }, { t: 1, an: ['A', 'handR'] }, { t: 2, ort: [45, 70, 2] }],
  });
  assert.deepEqual(s.zustand(0.5).ball, s.zustand(0.5).spieler[0].skelett.handR);
  const start = s.zustand(1).ball, mitte = s.zustand(1.5).ball;
  assert.ok(mitte[2] > (start[2] + 2) / 2 + 1);
});
