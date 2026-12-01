// Baut aus den Abläufen in animationen.js automatisch 3D-Szenen.
// Handgebaute Szenen aus drei_d.js haben Vorrang.
// Jedes Bild ist ein Zeitpunkt. Wer den Ball in der Luft spielt, tut das am höchsten Punkt seines Sprungs;
// wann das ist, rechnet die Zeitleiste in drei_d.js aus Flugbahn, Laufweg und Sprung.
import * as ABLAEUFE from './animationen.js';
import { SZENEN3D } from './drei_d.js';
import { aufwaermSzene } from './aufwaermen3d.js';
import { verteilen, rotiere } from './verteilen3d.js';

const { ANIMATIONEN, aufbauen } = ABLAEUFE;

const NETZ = 90;
const amNetz = (y) => Math.abs(y - NETZ) < 22;
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const seite = (y) => Math.sign(y - NETZ);
const KONTAKT = 40.5; // Treffhöhe beim Sprung: gestreckte Hand der Figur
const hinterGrund = (y) => y > 180 || y < 0;

const zielPunkt = (b, ball = b.ball) => (ball === null ? null : b.pos[ball] ?? ball.split(',').map(Number));
const springt = (b, id) => !!b && b.sprung.includes(id);
const schlaegt = (b, id) => !!b?.schlag?.includes(id); // "A!" in animationen.js: A schlägt den Ball in diesem Schritt

/**
 * Macht aus den Schritten die Zeitpunkte der 3D-Szene:
 * - Wer mit dem Ball abspringt (Sprungaufschlag, Anwurf und Schlag), bekommt davor ein eigenes Bild am Höchstpunkt.
 * - Geht ein Angriff am Block vorbei zurück oder wird er oben abgewehrt, folgt ein kurzes Bild mit der Blockberührung.
 */
export function zeitpunkte(a) {
  const { bilder, matten } = aufbauen(a);
  const liste = [{ ...bilder[0], sprung: [], schritt: 0 }];
  const letzte = bilder.length - 1;
  for (let k = 1; k <= letzte; k++) {
    const b = { ...bilder[k], schritt: k };
    let vor = liste.at(-1);
    const s = vor.ball;
    // Wer den Ball hat und in diesem Schritt abspringt, spielt ihn oben weg
    if (s && vor.pos[s] && b.sprung.includes(s) && b.ball !== s) {
      const rest = b.sprung.filter((id) => id !== s);
      if (!springt(vor, s)) {
        const angekommen = liste.length > 1 && liste.at(-2).ball !== s && !hinterGrund(vor.pos[s][1]);
        const gegner = rest.filter((id) => seite(b.pos[id][1]) !== seite(b.pos[s][1]) && amNetz(b.pos[id][1]));
        const pos = { ...vor.pos, [s]: b.pos[s] };
        for (const id of gegner) pos[id] = b.pos[id];
        // Sprungaufschlag: Anlauf von weiter hinten
        const [x, y] = b.pos[s];
        if (!angekommen && hinterGrund(y) && abstand(vor.pos[s], b.pos[s]) <= 4.5) liste[liste.length - 1] = { ...vor, pos: { ...vor.pos, [s]: [x, y + (y > NETZ ? 12 : -12)] } };
        if (angekommen) liste[liste.length - 1] = { ...vor, pos, sprung: [...new Set([...vor.sprung, s, ...gegner])] };
        else liste.push({ pos, ball: s, sprung: [s, ...gegner], schritt: k });
        b.sprung = rest.filter((id) => !gegner.includes(id));
      } else b.sprung = rest;
      vor = liste.at(-1);
    }
    // Block: Der Ball aus der Luft trifft auf einen Blocker, der gerade oben ist
    if (s && vor.pos[s] && springt(vor, s) && b.ball !== s) {
      const von = vor.pos[s];
      const blocker = vor.sprung.filter((id) => id !== s && seite(vor.pos[id][1]) !== seite(von[1]) && amNetz(vor.pos[id][1]));
      const nach = zielPunkt(b);
      if (nach && blocker.includes(b.ball) && b.sprung.includes(b.ball)) {
        liste.push({ pos: vor.pos, ball: b.ball, sprung: vor.sprung, schritt: k, kurz: true });
        // Landen und Laufen folgen mit dem nächsten Schritt
        continue;
      }
      if (nach && !b.pos[b.ball] && seite(nach[1]) === seite(von[1]) && amNetz(von[1])) {
        const nah = blocker.filter((id) => Math.abs(vor.pos[id][0] - von[0]) < 22).sort((p, q) => abstand(vor.pos[p], von) - abstand(vor.pos[q], von))[0];
        if (nah) liste.push({ pos: vor.pos, ball: nah, sprung: vor.sprung, schritt: k, kurz: true });
      }
    }
    liste.push(b);
  }
  // Das letzte Bild gleicht wieder dem ersten
  liste[liste.length - 1] = { ...liste[0], schritt: letzte };
  return { liste, matten };
}

/** Wozu springt jemand im Bild k? schlag, zuspiel, block, strecken */
export function sprungArt(id, k, liste) {
  const b = liste[k], vor = liste[k - 1] ?? b, dann = liste[k + 1] ?? b;
  const ich = b.pos[id];
  if (b.ball === id && schlaegt(dann, id)) return 'schlag';
  const vonDrueben = vor.ball !== null && vor.ball !== id && seite(zielPunkt(vor)[1]) !== seite(ich[1]);
  if (b.ball !== id) {
    if (!amNetz(ich[1])) return 'strecken';
    // Trifft der Ball von drüben auf einen springenden Blocker, blocken alle, die am Netz mitspringen
    const halter = b.ball !== null && b.pos[b.ball] ? b.ball : null;
    if (halter && springt(b, halter) && vor.ball !== null && vor.ball !== halter && seite(zielPunkt(vor)[1]) !== seite(b.pos[halter][1]) && amNetz(b.pos[halter][1])) return 'block';
    // Liegt der Ball auf der eigenen Seite, ist es ein Scheinangreifer: Angriffsbewegung statt Block
    return b.ball !== null && seite(zielPunkt(b)[1]) === seite(ich[1]) ? 'schlag' : 'block';
  }
  if (vonDrueben && amNetz(ich[1])) return 'block';
  if (dann.ball === id || dann.ball === null) return 'strecken'; // gefangen
  const ziel = zielPunkt(dann);
  return seite(ziel[1]) !== seite(ich[1]) || !dann.pos[dann.ball] ? 'schlag' : 'zuspiel';
}

const SPRUNGPOSE = { schlag: 'ausholen', zuspiel: 'zuspiel', block: 'block', strecken: 'strecken' };

// Haltung am Boden: Wer hat den Ball oder bekommt ihn gleich?
function haltung(id, k, liste) {
  const b = liste[k], vor = liste[k - 1], dann = liste[k + 1];
  const [, y] = b.pos[id];
  if (b.sprung.includes(id)) return SPRUNGPOSE[sprungArt(id, k, liste)];
  const spielen = amNetz(y) ? 'zuspiel' : 'baggern'; // Am Netz wird gepritscht, hinten gebaggert
  // T wirft nur an, solange T in dieser Übung nicht selbst schlägt
  const werfer = /^t$/i.test(id) && !liste.some((x) => schlaegt(x, id));
  if (b.ball === id) {
    if (schlaegt(dann, id)) return 'schlag';
    if (!dann || dann.ball === id) return 'wurf'; // hält den Ball
    if (hinterGrund(y) && seite(zielPunkt(dann)?.[1] ?? y) !== seite(y)) return 'schlag'; // Aufschlag aus dem Stand
    if (werfer || !vor || vor.ball === id) return 'wurf';
    return ueberKopf(b, vor, dann, id) ? 'zuspiel' : spielen;
  }
  if (dann?.sprung.includes(id) && amNetz(y)) return 'tief';
  if (dann?.ball === id) return werfer ? 'wurf' : spielen;
  return 'bereit';
}

/** Der Ball kommt von der einen und geht zur anderen Seite weiter: das spielt man über Kopf. */
function ueberKopf(b, vor, dann, id) {
  const von = zielPunkt(vor), nach = zielPunkt(dann), ich = b.pos[id];
  if (!von || !nach) return false;
  const a = [von[0] - ich[0], von[1] - ich[1]], z = [nach[0] - ich[0], nach[1] - ich[1]];
  const la = Math.hypot(...a), lz = Math.hypot(...z);
  return la > 15 && lz > 15 && (a[0] * z[0] + a[1] * z[1]) / la / lz < -0.9;
}

// Treffpunkt: über und leicht vor dem Schlagarm
const trefferOrt = ([x, y]) => { const v = y > NETZ ? -1 : 1; return [x + 0.8 * v, y + 4.5 * v, KONTAKT]; };

function ballOrt(b) {
  if (b.ball === null) return null;
  const p = b.pos[b.ball];
  if (!p) return [...b.ball.split(',').map(Number), 2]; // Ziel am Boden
  if (b.sprung.includes(b.ball)) return trefferOrt(p);
  return [p[0] + 3, p[1] + (p[1] > NETZ ? -4 : 4), 17];
}

/** Bildausschnitt: alles, was sich in der Szene bewegt, plus etwas Rand und immer ein Stück Netz. */
function rahmen(bilder) {
  // Ein Ball am Boden springt noch ein Stück weiter
  const ball = ([x, y, z]) => (z > 3 ? [[x, y]] : [[x - 14, y - 14], [x + 14, y + 14]]);
  const punkte = bilder.flatMap((b) => [...Object.values(b.spieler), ...(b.ball ? ball(b.ball) : [])]);
  const kante = (i) => [Math.min(...punkte.map((p) => p[i]), i ? NETZ - 12 : 20), Math.max(...punkte.map((p) => p[i]), i ? NETZ + 12 : 70)];
  const [x1, x2] = kante(0), [y1, y2] = kante(1);
  return { mx: (x1 + x2) / 2, my: (y1 + y2) / 2, rx: Math.max(48, (x2 - x1) / 2 + 16), ry: Math.max(48, (y2 - y1) / 2 + 18) };
}

/** Geschlagen: auf "A!", aus der Luft übers Netz oder auf den Boden, Aufschlag von hinter der Grundlinie. */
function geschlagen(liste, k) {
  const b = liste[k], dann = liste[k + 1];
  const wer = b.ball;
  if (!dann || wer === null || !b.pos[wer] || dann.ball === wer || dann.ball === null) return false;
  if (schlaegt(dann, wer)) return true;
  const [, y] = b.pos[wer];
  const drueben = seite(zielPunkt(dann)[1]) !== seite(y);
  return b.sprung.includes(wer) ? drueben || !dann.pos[dann.ball] : hinterGrund(y) && drueben;
}

/** Gegen einen harten Ball läuft niemand mehr: wer ihn annimmt, steht schon beim Schlag dort. */
function frueherStellen(liste) {
  for (let k = 0; k < liste.length - 2; k++) {
    const b = liste[k], dann = liste[k + 1];
    if (!geschlagen(liste, k) || dann.kurz || b.kurz) continue;
    const pos = { ...b.pos };
    for (const id of Object.keys(pos)) if (id !== b.ball && !springt(b, id) && !springt(dann, id)) pos[id] = dann.pos[id];
    liste[k] = { ...b, pos };
  }
  liste[liste.length - 1] = { ...liste[0], schritt: liste.at(-1).schritt };
  return liste;
}

/** Abstand eines Punktes zur Strecke p-q (von oben) und wie weit entlang. */
function neben([x, y], p, q) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const u = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1)));
  return { u, quer: x - (p[0] + dx * u), weit: Math.hypot(x - p[0] - dx * u, y - p[1] - dy * u) };
}

/** Kein Ball durch einen Kopf: Der Block rückt neben die Flugbahn, ein Abpraller landet neben dem Angreifer. */
function ballwegFrei(bilder) {
  bilder.forEach((bild, k) => {
    const dann = bilder[k + 1];
    if (!dann || !bild.ball || !dann.ball || !(bild.hart || bild.kurz)) return;
    for (const [id, s] of Object.entries(bild.spieler)) {
      if (s[2] < 3 || id === bild.an || id === dann.an) continue;
      const { u, quer, weit } = neben(s, bild.ball, dann.ball);
      if (weit >= 5.5 || u < 0.03 || u > 0.97) continue;
      const richtung = quer > 0 ? 1 : quer < 0 ? -1 : s[0] < 45 ? 1 : -1;
      if (bild.kurz) dann.ball = [dann.ball[0] + (s[0] < 45 ? 9 : -9), dann.ball[1], dann.ball[2]];
      else for (const b of [bild, dann]) b.spieler[id] = [s[0] + richtung * (6 - weit), ...b.spieler[id].slice(1)];
    }
  });
  return bilder;
}

/**
 * Sind die Durchgänge mit reihum getauschten Personen ausgeschrieben, wandern die Positionsbuchstaben mit.
 * Handgeschriebene Rotationen (der Zuspieler bleibt Zuspieler) erkennt man daran, dass das Muster nicht passt.
 */
function aufgabenWandern(a, bilder) {
  const ringe = a.wechsel;
  if (!ringe?.length) return {};
  const ggt = (x, y) => (y ? ggt(y, x % y) : x);
  const anzahl = ringe.reduce((n, r) => (n * r.length) / ggt(n, r.length), 1);
  const lang = a.schritte.length / anzahl;
  if (!Number.isInteger(lang)) return {};
  const wer = (id, r) => {
    for (const ring of ringe) {
      const i = ring.indexOf(id);
      if (i >= 0) return ring[(((i - r) % ring.length) + ring.length) % ring.length];
    }
    return id;
  };
  const nurWer = (schritt, r) => schritt.split(' ').map((t) => t.replace(/^(\*?)([A-Za-z]+)(.*)$/, (_, stern, id, rest) => stern + wer(id, r) + rest.replace(/>.*/, '>'))).map((t) => t.replace(/^\*[-\d].*/, '*')).sort().join(' ');
  const passt = Array.from({ length: anzahl }, (_, r) => a.schritte.slice(0, lang).every((s, i) => nurWer(s, r) === nurWer(a.schritte[r * lang + i], 0))).every(Boolean);
  return passt ? { ringe, runde: bilder.map((b) => Math.floor(Math.max(0, (b.schritt ?? 0) - 1) / lang) % anzahl) } : {};
}

export function bauen3d(a, wechsel) {
  const { liste: roh, matten } = zeitpunkte(a);
  const liste = frueherStellen(roh);
  const ids = Object.keys(liste[0].pos);
  const farben = Object.fromEntries(ids.map((id) => [id, id === id.toUpperCase() ? 'wir' : 'sie']));
  const bilder = liste.map((b, k) => {
    const wie = k === liste.length - 1 ? 0 : k;
    const spieler = Object.fromEntries(ids.map((id) => [id, [...b.pos[id], b.sprung.includes(id) ? 9 : 0, haltung(id, wie, liste)]]));
    const bild = { text: '', ball: ballOrt(b), spieler, schritt: b.schritt };
    if (b.ball !== null && b.pos[b.ball]) bild.an = b.ball;
    if (b.kurz) bild.kurz = true;
    return bild;
  });
  bilder.forEach((bild, k) => {
    if (!geschlagen(liste, k)) return;
    // stand = aus dem Stand geschlagen, wer = Sprungschlag
    Object.assign(bild, liste[k].sprung.includes(bild.an) ? { hart: true, wer: bild.an } : { hart: true, stand: true });
  });
  ballwegFrei(bilder);
  // WECHSEL in animationen.js: Nach jeder Runde tauschen diese Personen reihum die Aufgabe
  const runden = wechsel?.length ? rotiere(bilder, wechsel) : bilder;
  // ruecksprung: Das letzte Bild führt nur zum Anfang zurück
  const ringe = wechsel?.length ? wechsel : a.wechsel;
  return { farben, matten, bilder: runden, voll: rahmen(runden), ruecksprung: true, ...(ringe?.length ? { rotiert: true, wechselIds: [...new Set(ringe.flat())] } : {}), ...aufgabenWandern(a, runden) };
}

/** VARIANTEN in animationen.js: ab so vielen Personen gilt eine andere Organisation als Grundablauf */
export function grundSzene(id, n, varianten = ABLAEUFE.VARIANTEN) {
  const v = varianten?.[id];
  if (v && n >= v.ab) {
    const szene = bauen3d({ matten: '', ...ANIMATIONEN[id], wechsel: undefined, ...v }, ABLAEUFE.WECHSEL?.[id]);
    return { ...szene, variante: true, ...(v.rollen ? { kernRollen: v.rollen } : {}), ...(v.dritte ? { dritte: v.dritte } : {}) };
  }
  const szene = SZENEN3D[id] ?? (ANIMATIONEN[id] ? bauen3d(ANIMATIONEN[id], ABLAEUFE.WECHSEL?.[id]) : null);
  if (id === 'w02' || id === 'w03') return zweitesPaar(szene);
  if (id === 'w08') return hechtrollen(szene);
  return id === 'w07' ? stationen(szene) : szene;
}

/** Hechtbagger und Rolle: Wer auf der Matte den Ball gespielt hat (zweites Bild je Wurf), gleitet auf Brust und Unterarmen aus. */
function hechtrollen(szene) {
  const bilder = szene.bilder.map((b, k) => {
    if (!szene.bilder[k + 1] || b.an === undefined) return b;
    const gleitet = Object.entries(b.spieler).filter(([, [x, y, , pose]]) => y > 140 && y < 144 && x < 35 && (pose === 'baggern' || pose === 'wurf')).map(([id]) => id);
    if (!gleitet.length) return b;
    return { ...b, spieler: Object.fromEntries(Object.entries(b.spieler).map(([id, f]) => [id, gleitet.includes(id) ? [f[0], f[1], f[2], 'unterarmstuetz'] : f])) };
  });
  return { ...szene, bilder };
}

/** Das zweite Paar (C, D) übt dasselbe wie A und B, mit eigenem Ball. */
function zweitesPaar(szene) {
  const start = szene.bilder[0].spieler;
  const dx = start.C[0] - start.A[0];
  const bilder = szene.bilder.map((b) => {
    const kopie = ([x, ...rest]) => [x + dx, ...rest];
    return { ...b, spieler: { ...b.spieler, C: kopie(b.spieler.A), D: kopie(b.spieler.B) } };
  });
  return { ...szene, bilder, voll: rahmen(bilder), gruppen: [{ ids: { A: 'C', B: 'D' }, dx }] };
}

/** Auf den Matten: vor jeder Sprungserie erst Unterarmstütz, Seitstütz links und rechts, dann Ausfallschritt (wie im Text). */
function stationen(szene) {
  const bilder = szene.bilder.flatMap((b, k) => {
    const dann = szene.bilder[k + 1];
    if (!dann || !Object.values(dann.spieler).some((s) => s[2] >= 3)) return [b];
    const halten = (pose, dauer, spiegel = false) => ({ ...b, dauer, spieler: Object.fromEntries(Object.entries(b.spieler).map(([id, [x, y]]) => [id, [x, y, 0, pose, ...(spiegel ? [{ spiegel: true }] : [])]])) });
    return [b, halten('unterarmstuetz', 1.4), halten('unterarmstuetz', 2), halten('seitstuetz', 1.8), halten('seitstuetz', 1.8, true), halten('bereit', 1.2), halten('ausfallschritt', 1.4), halten('bereit', 1)];
  });
  return { ...szene, bilder, voll: rahmen(bilder) };
}

/** Mit n zeigt die Szene genau die Anwesenden, mannschaft = { zuspieler, positionen } für die Buchstaben. */
export function szene3d(id, n, mannschaft) {
  if (!n) return grundSzene(id);
  const warm = aufwaermSzene(id, n);
  if (warm) return warm;
  const szene = grundSzene(id, n);
  return szene && verteilen(szene, id, n, mannschaft);
}
