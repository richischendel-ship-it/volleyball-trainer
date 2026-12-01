// Baut aus den Abläufen in animationen.js automatisch 3D-Szenen.
// Handgebaute Szenen aus drei_d.js haben Vorrang.
import { ANIMATIONEN, aufbauen } from './animationen.js';
import { SZENEN3D } from './drei_d.js';

const NETZ = 90;
const amNetz = (y) => Math.abs(y - NETZ) < 22;
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Haltung aus der Situation: Wer springt, hat oder gleich bekommt den Ball?
function haltung(id, k, bilder) {
  const b = bilder[k];
  const naechstes = bilder[k + 1];
  const [, y] = b.pos[id];
  const springt = b.sprung.includes(id);
  const hatBall = b.ball === id;
  if (springt) {
    if (!amNetz(y)) return 'schlag';
    if (hatBall || naechstes?.ball === id) return 'ausholen';
    // Am Netz ohne Ball: Block, wenn die andere Seite den Ball hat, sonst Angriff
    const ballY = b.pos[b.ball]?.[1] ?? (b.ball ? Number(b.ball.split(',')[1]) : y);
    return (ballY > NETZ) !== (y > NETZ) || abstand(b.pos[id], b.pos[b.ball] ?? [0, 999]) > 40 ? 'block' : 'schlag';
  }
  if (naechstes?.sprung.includes(id) && amNetz(y)) return 'tief';
  if (hatBall) return amNetz(y) ? 'wurf' : 'tief';
  if (naechstes?.ball === id) return amNetz(y) ? 'wurf' : 'tief';
  return 'bereit';
}

function ballOrt(b) {
  if (b.ball === null) return null;
  const p = b.pos[b.ball];
  if (!p) return [...b.ball.split(',').map(Number), 2]; // Ziel am Boden
  const hoch = b.sprung.includes(b.ball) ? 31 : 17;
  return [p[0] + 3, p[1] + (p[1] > NETZ ? -4 : 4), hoch];
}

// Wie der Ball fliegt. Über das Netz geht er immer durch einen Punkt oberhalb der Kante.
function flug(von, nach) {
  if (!von || !nach) return {};
  if ((von[1] - NETZ) * (nach[1] - NETZ) < 0) {
    return { netz: (NETZ - von[1]) / (nach[1] - von[1]), hoehe: Math.max(35, von[2], nach[2]) };
  }
  const weit = abstand(von, nach);
  return { bogen: weit < 6 ? 0 : Math.min(22, weit * 0.22) };
}

export function bauen3d(a) {
  const { bilder, matten } = aufbauen(a);
  const ids = Object.keys(bilder[0].pos);
  const farben = Object.fromEntries(ids.map((id) => [id, id === id.toUpperCase() ? 'wir' : 'sie']));
  const fertig = bilder.map((b, k) => ({
    text: '',
    ball: ballOrt(b),
    spieler: Object.fromEntries(ids.map((id) => [id, [...b.pos[id], b.sprung.includes(id) ? 8 : 0, haltung(id, k, bilder)]])),
  }));
  fertig.forEach((b, k) => {
    if (k + 1 < bilder.length && bilder[k].ball !== bilder[k + 1].ball) Object.assign(b, flug(b.ball, fertig[k + 1].ball));
  });
  // ruecksprung: Das letzte Bild führt nur zum Anfang zurück
  return { farben, matten, bilder: fertig, voll: true, ruecksprung: true };
}

export const szene3d = (id) => SZENEN3D[id] ?? (ANIMATIONEN[id] ? bauen3d(ANIMATIONEN[id]) : null);
