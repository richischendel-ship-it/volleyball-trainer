import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, MASSE } from './skelett.js';
import { TECHNIKEN, ANGRIFF_PRUEFUNG } from './technik-angriff.js';

const abstand = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const figur = (sz, id, t) => sz.zustand(t).spieler.find((f) => f.id === id).skelett;
const zeiten = (dauer, schritt = 1 / 120) => Array.from({ length: Math.floor((dauer - 0.001) / schritt) }, (_, i) => i * schritt);

test('Fünf Techniken mit festen IDs, Text und 3 bis 6 Punkten', () => {
  assert.deepEqual(TECHNIKEN.map((t) => t.id), ['t-anlauf', 't-schlag-boden', 't-schlag-luft', 't-set', 't-jumpset']);
  for (const t of TECHNIKEN) {
    assert.ok(t.name && t.text);
    assert.ok(t.punkte.length >= 3 && t.punkte.length <= 6, t.id);
    assert.ok(t.szene.technik && t.szene.dauer > 2);
  }
});

for (const T of TECHNIKEN) {
  const sz = T.szene, P = ANGRIFF_PRUEFUNG[T.id];

  test(`${T.id}: läuft ohne NaN, nichts unter dem Boden, niemand über der Mittellinie`, () => {
    for (const t of zeiten(sz.dauer, 1 / 60)) {
      const z = sz.zustand(t);
      if (z.ball) assert.ok(z.ball.every(Number.isFinite) && z.ball[2] >= 1, `Ball bei ${t}: ${z.ball}`);
      for (const f of z.spieler) {
        for (const [name, p] of Object.entries(f.skelett)) {
          assert.ok(p.every(Number.isFinite), `${f.id} ${name} bei ${t}`);
          assert.ok(p[2] >= 0, `${f.id} ${name} unter dem Boden bei ${t}: ${p[2]}`);
          assert.ok(p[1] > 90.5, `${f.id} ${name} am Netz oder drüber bei ${t.toFixed(2)}: y = ${p[1]}`);
        }
      }
    }
  });

  test(`${T.id}: stehende Füße rutschen nicht und sind in Reichweite`, () => {
    for (const s of P.stand) {
      const von = s.von + 0.002, bis = Math.min(s.bis, sz.dauer) - 0.002;
      const erst = figur(sz, s.id, von)[`zehe${s.fuss}`];
      for (let t = von; t <= bis; t += 1 / 120) {
        const k = figur(sz, s.id, t);
        const zehe = k[`zehe${s.fuss}`];
        // Fußspitze bleibt am selben Fleck (ein Ziel außer Reichweite zöge sie weg)
        assert.ok(abstand(zehe, erst) < 0.25, `${s.id} ${s.fuss} rutscht bei ${t.toFixed(3)} (Phase ab ${s.von.toFixed(2)}): ${abstand(zehe, erst).toFixed(2)}`);
        assert.ok(zehe[2] < 0.4, `${s.id} ${s.fuss} hebt ab bei ${t.toFixed(3)}: ${zehe[2].toFixed(2)}`);
        assert.ok(abstand(k[`huefte${s.fuss}`], k[`fuss${s.fuss}`]) < MASSE.oberschenkel + MASSE.unterschenkel - 0.002, `${s.id} ${s.fuss} überstreckt bei ${t.toFixed(3)}`);
      }
    }
  });

  test(`${T.id}: keine Gelenksprünge`, () => {
    const alle = zeiten(sz.dauer);
    // Höchsttempo in Einheiten je Sekunde (10 = 1 m)
    const grenze = { hand: 230, ellbogen: 150, knie: 120, fuss: 120, zehe: 130, becken: 70, kopf: 90 };
    let vorher = sz.zustand(0);
    for (const t of alle.slice(1)) {
      const z = sz.zustand(t);
      z.spieler.forEach((f, i) => {
        for (const [name, p] of Object.entries(f.skelett)) {
          const art = name.replace(/[LR]$/, '');
          if (!grenze[art]) continue;
          const tempo = abstand(p, vorher.spieler[i].skelett[name]) * 120;
          assert.ok(tempo < grenze[art], `${f.id} ${name} bei ${t.toFixed(3)}: ${tempo.toFixed(0)}`);
        }
      });
      vorher = z;
    }
  });

  test(`${T.id}: Ball trifft die Hände`, () => {
    for (const k of P.kontakte) {
      const t = Math.min(k.t, sz.dauer - 0.001);
      const d = abstand(sz.zustand(t).ball, figur(sz, k.id, t)[k.hand]);
      assert.ok(d > 0.9 && d < 1.9, `${k.id} ${k.hand} bei ${t.toFixed(3)}: ${d.toFixed(2)}`);
    }
  });

  test(`${T.id}: Sprünge sind Wurfparabeln mit Bodenfreiheit`, () => {
    for (const j of P.spruenge) {
      const dt = 0.05;
      for (let t = j.ab + 0.01; t + 2 * dt < j.land - 0.01; t += dt) {
        const [a, b, c] = [t, t + dt, t + 2 * dt].map((x) => figur(sz, j.id, x).becken);
        const g = (a[2] - 2 * b[2] + c[2]) / (dt * dt);
        assert.ok(Math.abs(g + G) < 6, `Beschleunigung bei ${t.toFixed(2)}: ${g.toFixed(1)}`);
        assert.ok(Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1]) < 0.1, 'waagrecht gleichförmig');
      }
      const mitte = figur(sz, j.id, (j.ab + j.land) / 2);
      assert.ok(mitte.fussL[2] > 2 && mitte.fussR[2] > 2);
    }
  });

  if (P.netz.length) {
    test(`${T.id}: geschlagener Ball geht über die Netzkante`, () => {
      for (const [von, bis] of P.netz) {
        let drueber = false;
        for (let t = von; t < bis; t += 0.002) {
          const b = sz.zustand(t).ball;
          if (Math.abs(b[1] - 90) < 1.5) { assert.ok(b[2] > 25.1, `Höhe am Netz ${b[2].toFixed(2)}`); drueber = true; }
        }
        assert.ok(drueber);
      }
    });
  }
}

test('Angriff in der Luft: Treffpunkt hoch, vor der Schulter, Arm gestreckt, nahe am Scheitel', () => {
  const sz = TECHNIKEN[2].szene, P = ANGRIFF_PRUEFUNG['t-schlag-luft'];
  const t = P.kontakte.at(-1).t, k = figur(sz, 'A', t), ball = sz.zustand(t).ball;
  assert.ok(abstand(k.schulterR, k.handR) > 6.6);
  assert.ok(ball[2] > 29 && ball[1] < k.schulterR[1] - 1.5);
  const { ab, land } = P.spruenge[0];
  const hoch = Math.max(...zeiten(land - ab, 0.01).map((x) => figur(sz, 'A', ab + x).becken[2]));
  assert.ok(hoch - k.becken[2] < 0.1);
});

test('Ball über den ganzen Ablauf ohne Teleport', () => {
  for (const T of TECHNIKEN) {
    let vorher = T.szene.zustand(0).ball;
    if (!vorher) continue;
    for (const t of zeiten(T.szene.dauer).slice(1)) {
      const ball = T.szene.zustand(t).ball;
      assert.ok(abstand(ball, vorher) * 120 < 260, `${T.id} bei ${t.toFixed(3)}: ${(abstand(ball, vorher) * 120).toFixed(0)}`);
      vorher = ball;
    }
  }
});
