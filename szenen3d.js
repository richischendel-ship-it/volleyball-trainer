// Baut aus den Abläufen in animationen.js automatisch 3D-Szenen.
// Handgebaute Szenen aus drei_d.js haben Vorrang.
import { ANIMATIONEN, aufbauen } from './animationen.js';
import { SZENEN3D } from './drei_d.js';

const NETZ = 90;
const amNetz = (y) => Math.abs(y - NETZ) < 22;
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const seite = (y) => Math.sign(y - NETZ);
const KONTAKT = 33; // Treffhöhe beim Sprung

const zielPunkt = (b, ball = b.ball) => (ball === null ? null : b.pos[ball] ?? ball.split(',').map(Number));

/**
 * Was macht jemand beim Sprung?
 * schlag = schlägt den Ball jetzt weg, anlauf = Ball kommt zu ihm, zuspiel, block, finte, strecken
 */
export function sprungArt(id, k, bilder) {
  const b = bilder[k], vor = bilder[k - 1] ?? b;
  const ich = b.pos[id];
  const von = zielPunkt(vor), nach = zielPunkt(b);
  if (!nach) return amNetz(ich[1]) ? 'block' : 'strecken';
  const nahBeiMir = b.ball === id || (!b.pos[b.ball] && abstand(nach, ich) < 16);
  if (von && vor.ball !== b.ball && seite(von[1]) * seite(ich[1]) >= 0) {
    if (seite(nach[1]) * seite(ich[1]) < 0) return 'schlag'; // Ball verlässt mich übers Netz
    if (vor.ball === id && b.ball !== id) return 'zuspiel';
  }
  if (nahBeiMir) return 'anlauf';
  if (!amNetz(ich[1])) return 'strecken';
  return seite(nach[1]) * seite(ich[1]) < 0 || (von && seite(von[1]) * seite(ich[1]) < 0) ? 'block' : 'finte';
}

const SPRUNGPOSE = { schlag: 'ausholen', anlauf: 'ausholen', finte: 'ausholen', zuspiel: 'zuspiel', block: 'block', strecken: 'strecken' };

// Haltung am Boden aus der Situation: Wer hat den Ball oder bekommt ihn gleich?
function haltung(id, k, bilder) {
  const b = bilder[k];
  const naechstes = bilder[k + 1];
  const [, y] = b.pos[id];
  if (b.sprung.includes(id)) return SPRUNGPOSE[sprungArt(id, k, bilder)];
  if (naechstes?.sprung.includes(id) && amNetz(y)) return 'tief';
  if (b.ball === id) return amNetz(y) ? 'zuspiel' : 'tief';
  if (naechstes?.ball === id) return amNetz(y) ? 'zuspiel' : 'tief';
  return 'bereit';
}

// Treffpunkt: über und leicht vor dem Schlagarm
const trefferOrt = ([x, y]) => [x + 1.3, y + (y > NETZ ? -4 : 4), KONTAKT];

function ballOrt(b) {
  if (b.ball === null) return null;
  const p = b.pos[b.ball];
  if (!p) return [...b.ball.split(',').map(Number), 2]; // Ziel am Boden
  if (b.sprung.includes(b.ball)) return trefferOrt(p);
  return [p[0] + 3, p[1] + (p[1] > NETZ ? -4 : 4), 17];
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
  const fertig = [];
  bilder.forEach((b, k) => {
    const spieler = Object.fromEntries(ids.map((id) => [id, [...b.pos[id], b.sprung.includes(id) ? 9 : 0, haltung(id, k, bilder)]]));
    const art = Object.fromEntries(b.sprung.map((id) => [id, sprungArt(id, k, bilder)]));
    const schlaeger = b.sprung.find((id) => art[id] === 'schlag');
    const treffer = b.sprung.find((id) => art[id] === 'anlauf');
    if (schlaeger) {
      // Erst Absprung bis zum Treffpunkt, dann fliegt der Ball und alle landen
      fertig.push({ text: '', ball: trefferOrt(b.pos[schlaeger]), spieler, hart: true, wer: schlaeger });
      const gelandet = Object.fromEntries(ids.map((id) => [id, [...b.pos[id], 0, b.sprung.includes(id) ? 'bereit' : spieler[id][3]]]));
      fertig.push({ text: '', ball: ballOrt({ ...b, sprung: [] }), spieler: gelandet });
    } else if (treffer) {
      fertig.push({ text: '', ball: trefferOrt(b.pos[treffer]), spieler, hart: true, wer: treffer });
    } else {
      fertig.push({ text: '', ball: ballOrt(b), spieler });
    }
  });
  fertig.forEach((b, k) => {
    const n = fertig[k + 1];
    if (n && b.ball && n.ball && abstand(b.ball, n.ball) > 0.5) Object.assign(b, flug(b.ball, n.ball));
    else b.hart = false;
  });
  // ruecksprung: Das letzte Bild führt nur zum Anfang zurück
  return { farben, matten, bilder: fertig, voll: true, ruecksprung: true };
}

export const szene3d = (id) => SZENEN3D[id] ?? (ANIMATIONEN[id] ? bauen3d(ANIMATIONEN[id]) : null);
