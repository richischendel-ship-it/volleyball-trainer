// Passt eine 3D-Szene an die Zahl der Anwesenden an: genau n Figuren, so verteilt wie in orga.js beschrieben.
// Kernfiguren und Ball bleiben unverändert. Zusatzfiguren heißen X1, X2 … (gelb) und x1, x2 … (rot).
// Jede Übung hat ein Rezept: eine Wunschliste in Reihenfolge der Wichtigkeit. Gesetzt wird ein Wunsch
// nur dort, wo niemand ineinander steht, niemand unter dem Netz durchläuft und kein Ball den Kopf trifft.
// rollen = Buchstabe über dem Kopf: S Zuspieler, A Außen, M Mitte, D Dia, L Libero, T Zuwerfer.
import { ORTE, beteiligung } from './orga.js';
import { UEBUNGEN } from './uebungen.js';
import { abschnitt, ballHalter, gelenkeWelt, laufAnteil, zeitleiste, zustand3d } from './drei_d.js';
import { ROLLEN } from './rollen.js';
import { NEBEN, NEBEN_PLAETZE } from './orga.js';
import { laufPunkt, LAUF_SCHRITT, LAUF_LAENGE } from './animationen.js';

const NETZ = 90;
export const ABSTAND = 8; // Mindestabstand zwischen zwei Figuren (80 cm)
export const GRUPPENABSTAND = 14; // Mindestabstand zwischen Figuren verschiedener Parallelgruppen (je mit eigenem Ball)
const PROBEN = 40; // Stichproben je Schritt
const auf = (a) => Math.ceil(a / 2);
const ab = (a) => Math.floor(a / 2);
const mal = (anzahl, f) => Array.from({ length: Math.max(0, anzahl) }, (_, i) => f(i));
const begrenzt = (v, g) => Math.max(-g, Math.min(g, v));
/** Zwei Listen abwechselnd zusammenlegen */
const abwechselnd = (...listen) => mal(Math.max(0, ...listen.map((l) => l.length)), (i) => listen.map((l) => l[i])).flat().filter(Boolean);

/* ---------- Wege über alle Schritte und Prüfung ---------- */

/** Orte je Stichprobe, passend zur Bewegung in drei_d.js. D = Sekunden je Schritt. */
function proben(spur, D) {
  const p = [];
  for (let k = 0; k < spur.length - 1; k++) {
    const [x, y, h] = spur[k], [x2, y2, h2] = spur[k + 1];
    const strecke = Math.hypot(x2 - x, y2 - y);
    for (let i = 0; i < PROBEN; i++) {
      const u = strecke > 0.01 ? laufAnteil(i / PROBEN, D[k], strecke, h, h2).weg : 0;
      p.push(x + (x2 - x) * u, y + (y2 - y) * u);
    }
  }
  p.push(spur.at(-1)[0], spur.at(-1)[1]);
  return p;
}

function ballProben(szene) {
  const p = [];
  for (let k = 0; k < szene.bilder.length - 1; k++) {
    for (let i = 0; i < PROBEN; i++) p.push(zustand3d(szene, k + i / PROBEN, true).ball);
  }
  p.push(szene.bilder.at(-1).ball);
  return p;
}

/** 0 = Platz ist gut, sonst wie schlimm. Bricht ab, sobald die Grenze erreicht ist. */
function strafe(p, belegt, ball, grenze = Infinity) {
  let s = 0;
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i], y = p[i + 1];
    if (x < -20 || x > 110) s += 1000; // neben dem Feld sind nur 2 m frei
    if (y < -34 || y > 214) s += 50;
    if (x > -6 && x < 96) {
      if (Math.abs(y - NETZ) < 5) s += 40;
      if (i && (y - NETZ) * (p[i - 1] - NETZ) < 0) s += 1000; // unter dem Netz durch
    }
    const b = ball[i / 2];
    if (b && b[2] < 28) {
      const d = Math.hypot(b[0] - x, b[1] - y);
      if (d < 6) s += 6 - d;
    }
    for (const q of belegt) {
      const dx = q[i] - x, dy = q[i + 1] - y;
      if (dx < ABSTAND && dx > -ABSTAND && dy < ABSTAND && dy > -ABSTAND) {
        const d = Math.hypot(dx, dy);
        if (d < ABSTAND) s += (ABSTAND - d) * 3;
      }
    }
    if (s >= grenze) return s;
  }
  return s;
}

/** Halten zwei Gruppen (Listen von Stichproben) zu jedem Zeitpunkt den Abstand ein? Über dem Netz genügt der normale Abstand. */
function getrennt(eine, andere, abstand = GRUPPENABSTAND) {
  for (const p of eine) for (const q of andere) {
    for (let i = 0; i < p.length; i += 2) {
      const dx = p[i] - q[i], dy = p[i + 1] - q[i + 1];
      if (dx < abstand && dx > -abstand && dy < abstand && dy > -abstand) {
        const netz = (p[i + 1] - NETZ) * (q[i + 1] - NETZ) < 0 && p[i] > -6 && p[i] < 96;
        if (Math.hypot(dx, dy) < (netz ? ABSTAND : abstand)) return false;
      }
    }
  }
  return true;
}

/* ---------- Positionsbuchstaben ---------- */

let variantenRollen = null; // gesetzt, solange eine VARIANTE mit eigenen Buchstaben verteilt wird
let keinZuwerfer = new Set(); // Figuren namens T oder t, die in der gerade verteilten Szene nicht nur zuwerfen

/**
 * Wer T oder t heißt, wirft nur an, wenn er nie schlägt oder springt und nicht im Wechsel mit anderen rotiert.
 * Sonst wäre das blaue T-Trikot falsch, sobald er abwehrt, zuspielt oder blockt.
 */
export function nurZuwerfer(szene, id) {
  if (!/^t$/i.test(id)) return false;
  if (szene.wechselIds?.includes(id)) return false;
  return !szene.bilder.some((b) => b.wer === id || b.spieler[id]?.[2] >= 3 || (b.hart && b.an === id));
}

/** Buchstabe einer Kernfigur laut rollen.js ('Z' heißt hier 'S'), reine Zuwerfer sind T */
export function kernRolle(uebung, figur) {
  const r = (variantenRollen ?? ROLLEN[uebung])?.[figur] ?? (/^t$/i.test(figur) && !keinZuwerfer.has(figur) ? 'T' : null);
  return r === 'Z' ? 'S' : r;
}

const als = (rolle, wunsch) => ({ ...wunsch, rolle });

/** Position nach dem Platz am Netz: links Außen, Mitte, rechts Dia */
const netzRolle = (x) => (x < 30 ? 'A' : x <= 62 ? 'M' : 'D');

/** Ein Team im 5:1, danach Libero und weitere Spieler */
const SECHSER = ['S', 'A', 'A', 'M', 'M', 'D', 'L', 'A', 'M', 'D', 'A', 'M', 'L'];

/** Welche noch fehlende Position passt am besten auf diesen Platz? */
function platzRolle([x, y], fehlt) {
  const vorn = Math.abs(y - NETZ) < 30;
  const wunsch = vorn ? [netzRolle(x), x > 62 ? 'S' : 'A', 'M'] : x > 62 ? ['D', 'S', 'A'] : x < 30 ? ['L', 'A', 'D'] : ['M', 'L', 'A'];
  const r = wunsch.find((p) => fehlt.includes(p)) ?? fehlt[0] ?? 'A';
  if (fehlt.includes(r)) fehlt.splice(fehlt.indexOf(r), 1);
  return r;
}

/** Vergibt die Buchstaben. Mit mannschaft (Anzahlen aus dem Plan) nur so viele, wie wirklich da sind. */
function buchstaben(uebung, kern, neu, mannschaft, draussen = [], springer = new Set()) {
  const rollen = {};
  for (const k of kern) { const r = kernRolle(uebung, k); if (r) rollen[k] = r; }
  // Wer nur neben dem Feld wartet (drittes Team), spielt gerade nicht zu
  for (const k of draussen) if (rollen[k] === 'S') delete rollen[k];
  // S und T tragen Zusatzfiguren nur, wenn sie wirklich zuspielen oder werfen (Gruppe mit eigenem Ball),
  // alle anderen sind Außen, Mitte oder Dia
  for (const z of neu) if ((z.rolle === 'S' || z.rolle === 'T') && !z.eigenerBall) z.rolle = null;
  const zahlen = { S: mannschaft?.zuspieler, ...mannschaft?.positionen };
  if (!Object.values(zahlen).some((v) => v > 0)) {
    for (const z of neu) if (z.rolle) rollen[z.name] = z.rolle;
    return rollen;
  }
  const frei = Object.fromEntries(['S', 'A', 'M', 'D', 'L'].map((p) => [p, Math.max(0, zahlen[p] ?? 0)]));
  const nimm = (p) => (frei[p] > 0 ? (frei[p]--, true) : false);
  for (const r of Object.values(rollen)) nimm(r);
  const offen = [];
  for (const z of neu) {
    if (z.rolle === 'T' || (z.rolle && nimm(z.rolle))) rollen[z.name] = z.rolle;
    else offen.push(z);
  }
  // Übrige Positionen: erst wer eine Rolle im Ablauf hat, dann Kern ohne Eintrag, dann Helfer
  const ohne = [...offen.filter((z) => z.rolle).map((z) => z.name), ...kern.filter((k) => !rollen[k]), ...offen.filter((z) => !z.rolle).map((z) => z.name)];
  for (const name of ohne) {
    // Der Libero greift nicht an und blockt nicht: wer am Netz springt, bekommt kein L
    const p = ['A', 'M', 'D', 'L'].filter((r) => r !== 'L' || !springer.has(name)).sort((a, b) => frei[b] - frei[a])[0];
    if (nimm(p)) rollen[name] = p;
  }
  return rollen;
}

/* ---------- Bausteine ---------- */

const RINGE = [[0, 0], ...[4, 8, 12, 17, 23].flatMap((r) => mal(12, (i) => {
  const w = (i * Math.PI) / 6;
  return [Math.round(r * Math.cos(w)), Math.round(r * Math.sin(w))];
}))];

function werkzeug(szene, uebung, D) {
  const K = szene.bilder.length;
  const L = Math.max(1, K - 1); // das letzte Bild gleicht dem ersten
  const kern = (id) => szene.bilder.map((b) => b.spieler[id]);
  const ball = szene.bilder.map((b) => b.ball);
  const ringsum = (f) => mal(K, (k) => f(k % L, k === K - 1 ? 0 : k));
  const spur = (f) => ringsum(f).map((s) => [...s]);

  /** Eine einzelne Person: bau(dx, dy) liefert den Weg, ausweichen darf sie im Umkreis. */
  const einzel = (bau, plaetze = [[0, 0]], ringe = RINGE) => ({
    groesse: 1,
    versuche: () => ringe.flatMap((r) => plaetze.map((p) => () => [bau(r[0] + p[0], r[1] + p[1])])),
  });

  /** Steht an ihrem Platz. art: Haltung, folgt = wie weit sie seitlich zum Ball rückt */
  const steh = (x, y, { pose = 'bereit', folgt = 0, zu } = {}) => einzel((dx, dy) => spur((k) => {
    const b = ball[k];
    const nahe = b && folgt && (b[1] - NETZ) * (y + dy - NETZ) > 0;
    const quer = b && folgt ? begrenzt((b[0] - x - dx) * 0.12, folgt) : 0;
    return [x + dx + quer, y + dy, 0, nahe || (pose === 'bereit' && k % 2) ? 'tief' : pose, ...(zu ? [{ zu }] : [])];
  }));

  /** Spieler im Feld: rückt zum Ball mit */
  const feld = (x, y, rolle = Math.abs(y - NETZ) < 30 ? netzRolle(x) : 'A') => als(rolle, steh(x, y, { folgt: 4 }));

  /** Reihe: wartet, rückt in der Mitte des Durchgangs auf und geht zurück */
  const reihe = (x, y, vor = [0, -6], pose = 'bereit') => ({ ...einzel((dx, dy) => spur((k) => {
    const nach = k >= 2 && k <= L - 2 ? 1 : 0;
    return [x + dx + nach * vor[0], y + dy + nach * vor[1], 0, pose];
  })), reihe: true });

  /** Ballholer: geht zum Ball, bückt sich und bringt ihn zurück */
  const holer = (x, y, sx, sy, versatz = 0) => einzel((dx, dy) => spur((k) => {
    const f = ((k + versatz) % L) / L;
    const u = f < 0.4 ? f / 0.4 : f < 0.6 ? 1 : (1 - f) / 0.4;
    return [x + dx + (sx - x) * u, y + dy + (sy - y) * u, 0, f >= 0.4 && f < 0.6 ? 'tief' : f >= 0.6 ? 'wurf' : 'bereit'];
  }));

  /** Aufschläger an der Grundlinie, der gleich dran ist: steht bereit, geht in die Knie und wartet auf den Ball (kein Schwung ohne Ball) */
  const aufschlag = (x, y, versatz = 0) => ({ ...einzel((dx, dy) => spur((k) => {
    const f = (k + versatz) % L;
    return [x + dx, y + dy, 0, f % 3 === 1 ? 'tief' : 'bereit'];
  })), reihe: true });

  /** Block am Netz: springt, wenn die Vorlage springt */
  const block = (x, y, vorlage) => als(netzRolle(x), einzel((dx, dy) => spur((k) => {
    const s = kern(vorlage)?.[k];
    return [x + dx, y + dy, s?.[2] ?? 0, s?.[2] ? 'block' : 'bereit'];
  }), [[0, 0]], RINGE.filter((r) => Math.abs(r[1]) <= 4)));

  /** Wartende neben dem Feld oder hinter der Grundlinie, mit ihrer Nebenaufgabe */
  const warte = (ort, i, art = '') => {
    const punkte = ORTE[ort || 'links'].punkte;
    const reiheNr = Math.floor(i / punkte.length);
    const [x0, y0] = punkte[i % punkte.length];
    const x = x0 + (ort === 'rechts' ? 12 : ort === 'hinten' ? 0 : -12) * reiheNr;
    const y = y0 + (ort === 'hinten' ? 13 * reiheNr : 0);
    return einzel((dx, dy) => spur((k) => {
      const f = (k + i * 2) % L;
      const zu = { zu: [45, 120] };
      if (art === 'baggern') return [x + dx, y + dy, 0, f % 2 ? 'baggern' : 'bereit', zu];
      if (art === 'anlauf') return f === 2 ? [x + dx, y + dy - 6, 6, 'ausholen'] : [x + dx, y + dy - (f === 3 ? 6 : 0), 0, 'bereit'];
      if (art === 'block') return f === 2 ? [x + dx, y + dy, 6, 'block'] : [x + dx, y + dy, 0, f === 1 ? 'tief' : 'bereit'];
      // Wartende stehen ruhig in Bereitschaft
      return [x + dx, y + dy, 0, 'bereit', zu];
    }));
  };
  /**
   * Statt zu warten: zu zweit längs der Seitenlinie üben, höchstens ein Paar mit Ball je Seite.
   * Was geübt wird, steht in NEBEN (orga.js), sonst wird gepritscht.
   */
  const nebenArt = NEBEN[uebung]?.art ?? 'pritschen';
  const haelften = { unten: ['unten'], oben: ['oben'], beide: ['unten', 'oben'] }[NEBEN[uebung]?.halb] ?? ['unten', 'oben'];
  const nebenpaar = (ort = 'links') => ({
    groesse: 2,
    versuche: () => {
      const seiten = ort === 'rechts' ? ['rechts', 'links'] : ['links', 'rechts'];
      return seiten.flatMap((seite) => haelften.map((halb) => () => {
        const [a, b] = NEBEN_PLAETZE[halb][seite];
        return Object.assign([[a, b], [b, a]].map(([[x, y], zu]) => spur(() => [x, y, 0, 'bereit', { zu }])), { paar: nebenArt, seite });
      }));
    },
  });
  /** Anlauf oder Blockschritte ohne Ball, längs der Seitenlinie */
  const nebenAllein = () => ({
    groesse: 1,
    versuche: () => ['links', 'rechts'].flatMap((seite) => ['unten', 'oben'].flatMap((halb) => NEBEN_PLAETZE[halb][seite].map(([x, y], i) => () => {
      const weg = i ? -9 : 9;
      return [spur((k) => {
        const f = (k + i * 2) % 4;
        const pose = f === 2 ? (nebenArt === 'block' ? 'block' : 'ausholen') : f === 1 ? 'tief' : 'bereit';
        return [x, y + (f >= 2 ? weg : 0), f === 2 ? 6 : 0, pose, { zu: [x, y + weg * 3] }];
      })];
    }))),
  });
  const wartende = (anzahl, ort, art) => [...mal(NEBEN[uebung] ? Math.floor(anzahl / 2) : 0, () => nebenpaar(ort)), ...mal(anzahl, (i) => warte(ort, i, art))];

  /** Kopie eines Kernweges. t: { sx, sy: spiegeln, dx, dy: verschieben, zeit: Schritte später } */
  const kopie = (id, t) => {
    const quelle = kern(id);
    return spur((k) => {
      const [x, y, h, pose] = quelle[(k + (t.zeit ?? 0)) % L];
      // Wer aus dem Stand schlägt, steht auch in der Kopie in Schrittstellung
      return [(t.sx ? 90 - x : x) + (t.dx ?? 0), (t.sy ? 180 - y : y) + (t.dy ?? 0), h, pose === 'schlag' && h < 3 ? 'standschlag' : pose];
    });
  };

  /**
   * Tauschen in der Vorlage zwei Personen die Plätze, liefen sie durcheinander.
   * Dann bekommt jede Kopie eine eigene Spur ein Stück daneben.
   */
  const spuren = (ids) => {
    const gewaehlt = [];
    return ids.map((id) => {
      const frei = ([dx, dy]) => {
        const p = proben(kopie(id, { dx, dy }), D);
        return gewaehlt.every((q) => { for (let i = 0; i < p.length; i += 2) if (Math.hypot(p[i] - q[i], p[i + 1] - q[i + 1]) < ABSTAND) return false; return true; });
      };
      const v = [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9], [18, 0], [-18, 0], [0, 18], [0, -18], [9, 14], [-9, 14], [27, 0], [0, 27]].find(frei) ?? [0, 0];
      gewaehlt.push(proben(kopie(id, { dx: v[0], dy: v[1] }), D));
      return v;
    });
  };

  /** Ganze Gruppe wie die Vorlage an einem freien Ort. lagen = bevorzugte Lagen, dann Suche. */
  const gruppe = (ids, lagen, suche = true, daneben = spuren(ids), mitMatten = false) => ({
    groesse: ids.length,
    mitMatten,
    vorlage: ids,
    rolle: ids.map((i) => kernRolle(uebung, i)),
    versuche: () => {
      // Erst nebeneinander (andere Bahn), erst zuletzt hintereinander
      const raster = !suche ? [] : [0, 20, -20, 38, -38, 56, -56, 10, -10, 29, -29, 47, -47, 70, -70].flatMap((dy) => [0, -30, 30, -15, 15, -42, 42, -52, 52]
        .flatMap((dx) => [{ dx, dy }, { sy: true, dx, dy }]));
      // beim Spiegeln wird auch die Verschiebung daneben gespiegelt
      return [...lagen, ...raster].map((t) => () => Object.assign(ids.map((id, i) => kopie(id, {
        ...t, dx: (t.dx ?? 0) + (t.sx ? -1 : 1) * daneben[i][0], dy: (t.dy ?? 0) + (t.sy ? -1 : 1) * daneben[i][1],
      })), { lage: t }));
    },
  });

  return { uebung, K, L, D, kern, ball, spur, einzel, steh, feld, reihe, holer, aufschlag, block, warte, wartende, nebenpaar, nebenAllein, nebenArt, kopie, gruppe };
}

/* ---------- Rezepte ---------- */

/** Übungen in Kleingruppen: erst ganze Gruppen, Überzählige stellen sich bei einer Gruppe dazu */
function kleingruppen(w, c, ids, lagen, hinter, mitMatten = false, suche = true) {
  const extra = c.n - c.kern.length;
  return [
    ...mal(Math.floor(extra / ids.length), () => w.gruppe(ids, lagen, suche, undefined, mitMatten)),
    ...mal(c.n, (i) => hinter[i % hinter.length]).map(([x, y], i) => als(kernRolle(w.uebung, ids[i % ids.length]), w.reihe(x + 10 * Math.floor(i / hinter.length), y, [0, 0]))),
  ];
}

// Plätze eines Teams auf unserer Hälfte: 6 Positionen, dann zusätzliche Verteidiger
const PLAETZE = [[75, 145], [75, 101], [45, 101], [15, 101], [15, 145], [45, 164], [30, 130], [60, 130], [45, 140], [28, 172], [64, 172], [6, 122], [84, 122]];
const gegenueber = ([x, y]) => [x, 180 - y];

/** Füllt beide Teams auf ihre Sollstärke: jeweils die freiesten Positionen zuerst */
function teams(w, c, wir, sie) {
  const liste = (soll, seite, spiegel) => {
    const ids = c.kern.filter((id) => c.farben[id] === seite);
    const da = ids.map((id) => c.szene.bilder[0].spieler[id]);
    const frei = (p) => Math.min(99, ...da.map(([x, y]) => Math.hypot(x - p[0], y - p[1])));
    const plaetze = PLAETZE.map((p) => (spiegel ? gegenueber(p) : p));
    // erst die freien Grundpositionen, dann die Zusatzplätze
    const sortiert = [...plaetze.slice(0, 6).sort((a, b) => frei(b) - frei(a)), ...plaetze.slice(6).sort((a, b) => frei(b) - frei(a))];
    const fehlt = [...SECHSER];
    for (const id of ids) { const i = fehlt.indexOf(kernRolle(w.uebung, id)); if (i >= 0) fehlt.splice(i, 1); }
    const dran = fehlt.slice(0, Math.max(0, soll - da.length));
    return mal(soll - da.length, (i) => {
      const p = sortiert[i % sortiert.length];
      return w.feld(...p, platzRolle(p, dran));
    });
  };
  return abwechselnd(liste(wir, 'wir', false), liste(sie, 'sie', true));
}

/** Wartende, die als Nächste ins Feld kommen: stehen in einer Reihe neben dem Feld und tauschen mit dem Team, das den Ballwechsel verliert */
function anstehen(w, anzahl, ort = 'links') {
  const punkte = ORTE[ort].punkte;
  return mal(anzahl, (i) => {
    const reiheNr = Math.floor(i / punkte.length);
    const [x0, y0] = punkte[i % punkte.length];
    const nach = ort === 'rechts' ? -1 : 1;
    return w.reihe(x0 - nach * 12 * reiheNr, y0, [nach * 8, 0]);
  });
}

/** Spielformen: volle Teams, bei ungerader Zahl eine neutrale Person, Rest wartet (mit Wechsel, wenn anstellen) */
function spiel(w, c, stark, anstellen = false) {
  if (c.neutral) {
    const je = (c.n - 1) / 2;
    return [als('S', w.steh(62, 112)), ...teams(w, c, Math.floor(je), Math.floor(je))];
  }
  const [wir, sie] = stark(c.a);
  return [...teams(w, c, wir, sie), ...(anstellen ? anstehen(w, c.n - c.a, c.ort || 'links') : w.wartende(c.n - c.a, c.ort))];
}

const sechs = (a) => (a >= 12 ? [6, 6] : [auf(a), ab(a)]);

/** Ballholer verteilt hinter den Grundlinien */
const HOLER_SIE = [[10, -14, 22, 28], [80, -14, 68, 30], [55, -16, 55, 14], [30, -16, 32, 42], [96, 10, 74, 52], [-10, 18, 14, 55], [96, 45, 78, 20], [-12, 50, 6, 30]];
const HOLER_WIR = [[8, 196, 14, 170], [82, 196, 76, 166], [30, 198, 30, 178], [60, 198, 62, 180], [100, 160, 82, 150], [-12, 150, 8, 158], [100, 125, 84, 130], [45, 200, 45, 184]];
const holerListe = (w, anzahl, ...seiten) => {
  const alle = abwechselnd(...seiten);
  return mal(anzahl, (i) => w.holer(...alle[i % alle.length], i * 2));
};
const aufschlagListe = (w, anzahl, y, xs = [20, 70, 33, 58, 8, 82, 45]) => mal(anzahl, (i) => {
  const reiheNr = Math.floor(i / xs.length);
  return w.aufschlag(xs[i % xs.length], y + (y < NETZ ? -12 : 12) * reiheNr, i * 2 + 1);
});
/** Angriffsreihe hinter dem Startplatz, rückt nach */
const schlange = (w, anzahl, x, y, dy = 13, seitlich = -11) => mal(anzahl, (i) => {
  const platz = Math.max(1, Math.floor((214 - 8 - y) / dy) + 1);
  return als(netzRolle(x), w.reihe(x + seitlich * Math.floor(i / platz), y + dy * (i % platz), [0, -dy * 0.4]));
});

const REZEPTE = {
  w01: (w, c) => {
    // Alle laufen auf derselben Runde um das Feld, gleichmäßig verteilt (A, B, C bilden den Anfang der Schlange)
    const frei = c.n - c.kern.length;
    const platz = (LAUF_LAENGE - 60) / (frei + 1);
    return mal(frei, (i) => w.einzel((dx, dy) => w.spur((k) => {
      const [x, y] = laufPunkt(43 + platz * (i + 1) + k * LAUF_SCHRITT);
      return [x + dx, y + dy, 0, 'bereit'];
    }), [[0, 0]], RINGE.filter((r) => Math.hypot(...r) <= 4)));
  },
  w02: (w, c) => paare(w, c),
  w03: (w, c) => paare(w, c),
  w04: (w, c) => teams(w, c, auf(c.n), ab(c.n)),
  w05: (w, c) => kleingruppen(w, c, ['A', 'B', 'C'], [{ dx: -30 }, { dx: 30 }, { sy: true }, { sy: true, dx: -30 }, { sy: true, dx: 30 }],
    [[56, 175], [26, 175], [86, 175], [56, 5], [26, 5], [86, 5]]),
  w06: (w, c) => {
    const unten = auf(c.a) - 3, oben = c.a - 3 - Math.max(0, unten);
    const drueben = ['A', 'B', 'C'].map((id) => als('M', w.einzel((dx, dy) => w.kopie(id, { sx: true, sy: true, dx, dy, zeit: 2 }))));
    const schlangeOben = mal(oben - 3, (i) => als('M', w.reihe(15 + 11 * Math.floor(i / 3), 35 - 13 * (i % 3), [0, 5])));
    return [
      ...abwechselnd(schlange(w, unten, 75, 145, 14).map((v) => als('M', v)), [...drueben.slice(0, Math.max(0, oben)), ...schlangeOben]),
      ...w.wartende(c.n - c.a, 'hinten', 'block'),
    ];
  },
  w07: (w, c) => {
    // Je Matte (1,8 m breit) bis zu drei Personen: neben der Kernperson an beiden Mattenkanten; ab 10 Personen kommen drei Matten gegenüber dazu
    const reihenfolge = [[{ dx: 8.5 }], [{ dx: -8.5 }], [{ sy: true }], [{ sy: true, dx: 8.5 }], [{ sy: true, dx: -8.5 }]];
    if (c.n > 9) c.matten.push(...c.szene.matten.map(gegenueber));
    return mal(c.n - c.kern.length, (i) => {
      const id = c.kern[i % c.kern.length] ?? 'A';
      const runde = Math.floor(i / c.kern.length);
      return {
        groesse: 1,
        versuche: () => [...(reihenfolge[runde] ?? []), ...reihenfolge.flat(), { dy: 14 }, { dy: -14 }, { sy: true, dy: 14 }, { sy: true, dy: -14 }, { dx: 22 }, { dx: -22 }].map((t) => () => [w.kopie(id, t)]),
      };
    });
  },
  w08: (w, c) => {
    if (c.n > 6) c.matten.push(...c.szene.matten.map(gegenueber));
    // Zweite Station auf der anderen Hälfte: dieselbe Gruppe mit eigenem Ball und eigener Matte
    const drueben = c.a - c.kern.length >= 3 ? [w.gruppe(['T', 'A', 'B'], [{ sy: true }], false)] : [];
    const unten = [[30, 165], [60, 165], [30, 180], [60, 180]].map(([x, y]) => w.reihe(x, y, [0, -4]));
    const oben = [[30, 15], [60, 15], [30, 1], [60, 1]].map(([x, y]) => w.reihe(x, y, [0, 4]));
    const aktiv = [...drueben, ...abwechselnd(unten, oben)];
    return [...aktiv.slice(0, Math.max(0, c.a - c.kern.length - 3 * drueben.length) + drueben.length), ...w.wartende(c.n - c.a, 'rechts')];
  },
  w09: (w, c) => {
    // Ab zehn Personen ein zweiter Kreis auf der anderen Hälfte, ebenfalls mit eigenem Ball; wer übrig ist, steht im ersten Kreis
    const kreise = c.n >= 10 ? [w.gruppe(c.kern, [{ sy: true }], false)] : [];
    const rest = c.n - c.kern.length * (1 + kreise.length);
    const dazu = [[45, 168], [64, 108], [26, 108], [76, 145], [14, 145], [45, 148]];
    return [...kreise, ...dazu.slice(0, rest).map(([x, y]) => w.steh(x, y, { zu: [45, 135] }))];
  },
  w10: (w, c) => {
    const spiegel = c.kern.slice(0, Math.max(0, Math.min(6, c.a - 6)))
      .map((id) => als(kernRolle('w10', id), w.einzel((dx, dy) => w.kopie(id, { sx: true, sy: true, dx, dy }))));
    const mit = mal(c.n - c.a, (i) => als(kernRolle('w10', c.kern[i % c.kern.length]), w.einzel((dx, dy) => {
      const quelle = w.kern(c.kern[i % c.kern.length]);
      const [x, y] = ORTE.links.punkte[i % 6];
      return w.spur((k) => [x - 8 - 14 * Math.floor(i / 6) + dx + (quelle[k][0] - quelle[0][0]) * 0.12, y + dy + (quelle[k][1] - quelle[0][1]) * 0.12, 0, 'bereit']);
    })));
    return [...spiegel, ...mit];
  },
  w14: (w, c) => {
    // Ab elf Personen schlägt eine zweite Reihe auf unserer Hälfte von der anderen Seite ein: eigener Zuspieler, Zuwerfer und Ball,
    // die Schritte einen halben Durchgang später, damit nie beide Bälle gleichzeitig über das Netz fliegen
    const halb = Math.round((w.L / 3) / 2);
    const zweite = c.n >= 11 ? [w.gruppe(c.kern, [{ sx: true, zeit: halb, ball: true }, { sx: true, dx: 4, zeit: halb, ball: true }], false)] : [];
    const rest = c.n - c.kern.length * (1 + zweite.length);
    // Keine Reihe wird länger als vier, der Rest sammelt Bälle
    const warten = Math.min(auf(rest), 1);
    return [...zweite, ...abwechselnd(schlange(w, warten, 10, 193, 12, 12), holerListe(w, rest - warten, HOLER_SIE, HOLER_WIR))];
  },

  a01: (w, c) => {
    const schlaeger = auf(c.n) - 2, sammler = c.n - c.kern.length - Math.max(0, schlaeger);
    return abwechselnd(holerListe(w, sammler, HOLER_SIE), aufschlagListe(w, schlaeger, 184, [15, 60, 30, 87, 3]));
  },
  a02: (w, c) => {
    const rest = c.n - c.kern.length;
    const drueben = [20, 45, 70].map((x, i) => w.aufschlag(x, -4, i * 3 + 1));
    return [...holerListe(w, 1, HOLER_SIE), ...abwechselnd(drueben, holerListe(w, rest, HOLER_SIE.slice(1), HOLER_WIR)),
      ...aufschlagListe(w, rest, 197, [32, 58, 8, 82])];
  },
  a03: (w, c) => {
    // Jedes weitere Paar übt in einer eigenen Bahn mit eigenem Ball: Aufschläger hinten, Partner gegenüber
    const bahnen = [18, -18, 36, -36, 54, -54, 72, -72].map((dx) => ({ dx }));
    return [...mal(Math.floor((c.n - c.kern.length) / 2), () => w.gruppe(['A', 'c'], bahnen)), ...aufschlagListe(w, c.n, 197, [30, 60, 5, 85, 45])];
  },
  a04: (w, c) => {
    const s = auf(c.a - 4) - 1, h = ab(c.a - 4);
    return [...abwechselnd(holerListe(w, h, HOLER_SIE.slice(0, 2), HOLER_WIR), aufschlagListe(w, s, -4, [20, 45, 8, 33, 85])), ...w.wartende(c.n - c.a, 'rechts')];
  },
  a07: (w, c) => {
    const rest = c.n - c.kern.length;
    return abwechselnd(aufschlagListe(w, auf(rest), -4, [45, 84, 5, 57, 33]), holerListe(w, ab(rest), HOLER_WIR, HOLER_SIE));
  },
  a08: (w, c) => {
    const lagen = [-24, -12, 12, 24].map((dx) => ({ dx })).concat([-24, -12, 0, 12, 24].map((dx) => ({ dx, dy: 14, zeit: 2 })));
    return kleingruppen(w, c, ['A', 's'], lagen, [[80, 196], [5, 2], [92, 180], [-6, 20]]);
  },

  n01: (w, c) => {
    const zweite = c.n - c.kern.length >= 4 ? [w.gruppe(['s', 'A', 'B', 'Z'], [{ sy: true, zeit: 3 }, { sy: true, zeit: 5 }, { sy: true, dx: 20, zeit: 3 }], false)] : [];
    return [...zweite, ...abwechselnd(aufschlagListe(w, c.n, -5, [30, 62, 14, 78]),
      [[16, 168], [74, 168], [80, 100], [45, 178]].map(([x, y]) => w.reihe(x, y, [0, -4])), holerListe(w, 4, HOLER_WIR))];
  },
  n02: (w, c) => {
    const s = auf(c.a - 4) - 2, h = ab(c.a - 4);
    return [...abwechselnd(holerListe(w, h, HOLER_SIE.slice(2), HOLER_WIR), aufschlagListe(w, s, -5, [33, 58, 8, 82])),
      ...w.wartende(c.n - c.a, 'links', 'baggern')];
  },
  n03: (w, c) => {
    const s = auf(c.a - 5) - 1, h = ab(c.a - 5);
    return [...abwechselnd(holerListe(w, h, HOLER_SIE, HOLER_WIR.slice(0, 2)), aufschlagListe(w, s, -4, [25, 65, 10, 80])), ...w.wartende(c.n - c.a, 'links')];
  },
  // Die Wege gehen rund um das Netz: nur eine gespiegelte zweite Station mit eigener Matte (eine halbe Runde später, damit sich
  // beide Gruppen nie in derselben Gasse begegnen), die übrigen stehen in Reihen dahinter
  n04: (w, c) => kleingruppen(w, c, ['t', 'A', 'B'], [3, 9, 2, 4, 6, 1].map((zeit) => ({ sy: true, zeit, ball: true })), [[10, 182], [88, 182], [45, 188], [10, -4], [88, -4], [45, -8]], true, false),
  n05: (w, c) => kleingruppen(w, c, ['A', 'B', 'C'], [{ dy: -28 }, { dy: 28 }, { sy: true }, { sy: true, dy: -28 }, { sy: true, dy: 28 }],
    [[3, 192], [60, 192], [30, -12], [87, -12], [33, 192], [90, 192]]),
  n06: (w, c) => {
    const rest = c.n - c.kern.length;
    return abwechselnd(aufschlagListe(w, auf(rest), -6, [12, 80, 34, 56, 2, 90]),
      holerListe(w, ab(rest), [[12, 196, 12, 172], [80, 196, 80, 172], [36, 196, 34, 178], [56, 196, 56, 178]], [[-10, 30, 8, 55], [100, 30, 82, 55], [45, -18, 45, 30]]));
  },
  n07: (w, c) => {
    const rest = c.n - c.kern.length;
    return abwechselnd(aufschlagListe(w, auf(rest), -4, [18, 72, 5, 85, 32, 58]),
      [w.steh(-10, 120, { zu: [45, 140] }), ...holerListe(w, ab(rest), HOLER_WIR, HOLER_SIE.slice(2))]);
  },

  z01: (w, c) => trio(w, c, ['A', 'Z', 'C']),
  z02: (w, c) => {
    // Eine Gruppe: Anwerfer hinter B, Fänger hinter C. Ab 10 eine zweite Gruppe auf der anderen Hälfte, mit eigenem Ball (Z, B, C und D).
    const zwei = c.a >= 10;
    const erste = zwei ? auf(c.a) : c.a;
    const dazu = (spiegel) => [[45, 164], [12, 120], [45, 178], [12, 134], [28, 170], [12, 148], [62, 176], [28, 130]]
      .map((p) => (spiegel ? [90 - p[0], 180 - p[1]] : p)).map(([x, y], i) => als(i % 2 ? 'A' : 'T', w.reihe(x, y, [0, spiegel ? 5 : -5], 'wurf')));
    const zweite = zwei ? [w.gruppe(['Z', 'B', 'C', 'D'], [{ sx: true, sy: true }, { sy: true }], false), ...dazu(true).slice(0, Math.max(0, ab(c.a) - 4))] : [];
    return [...zweite, ...dazu(false).slice(0, Math.max(0, erste - 4)), ...w.wartende(c.n - c.a, 'hinten')];
  },
  z03: (w, c) => trio(w, c, ['A', 'Z', 'C'], true),
  z04: (w, c) => {
    const rest = c.a - 3;
    return [...abwechselnd(mal(auf(rest), (i) => als('M', w.reihe(15 - 11 * Math.floor(i / 4), 132 + 14 * (i % 4), [3, -4]))), holerListe(w, ab(rest), HOLER_SIE)),
      ...w.wartende(c.n - c.a, 'rechts', 'anlauf')];
  },
  z05: (w, c) => {
    const abwehr = [[20, 40, 'L'], [70, 40, 'A'], [45, 22, 'D']].map(([x, y, r]) => w.feld(x, y, r));
    return [...[...abwehr, ...holerListe(w, c.a, HOLER_SIE)].slice(0, c.a - 5), ...w.wartende(c.n - c.a, 'links', 'anlauf')];
  },
  z06: (w, c) => trio(w, c, ['T', 'Z', 'C']),
  s05: (w, c) => trio(w, c, ['T', 'A', 'C']),

  g01: (w, c) => {
    const sammler = Math.max(1, Math.min(4, Math.floor((c.a - 2) / 3)));
    const angreifer = c.a - 2 - sammler - 2;
    return [
      ...abwechselnd(holerListe(w, sammler, HOLER_SIE), abwechselnd(schlange(w, auf(angreifer), 5, 145, 14), schlange(w, ab(angreifer), 85, 145, 14, 11))),
      ...w.wartende(c.n - c.a, 'hinten'),
    ];
  },
  // Paare in eigenen Bahnen nebeneinander (je Hälfte), wer übrig ist, steht in Reihen dahinter
  g02: (w, c) => kleingruppen(w, c, ['A', 'B'], [{ dx: 45 }, { sy: true }, { sy: true, dx: 45 }], [[15, 180], [75, 180], [15, 0], [75, 0]], false, false),
  g03: (w, c) => {
    const angreifer = auf(c.a - 2) - 2, sammler = ab(c.a - 2);
    return [...abwechselnd(holerListe(w, sammler, HOLER_SIE),
      mal(angreifer, (i) => als(i % 2 ? 'D' : 'A', w.reihe([68, 57, 91, 68, 33, 21, 9][i % 7], i % 7 < 3 ? 188 - (i % 7 === 2 ? 4 : 0) : 192, [4, -3])))),
    ...w.wartende(c.n - c.a, 'hinten')];
  },
  g04: (w, c) => {
    const bl = c.a >= 9 ? 3 : 2;
    const angreifer = c.a - 2 - bl - 1;
    const rechts = ab(c.a - 2 - bl);
    return [
      ...(bl > 2 ? [w.block(45, 82, 'c')] : []),
      ...abwechselnd(mal(rechts, (i) => als('D', i ? w.reihe(85, 130 + 14 * i, [0, -5]) : w.reihe(85, 130, [-3, -6]))), schlange(w, angreifer - rechts, 5, 145, 14)),
      ...w.wartende(c.n - c.a, 'rechts', 'block'),
    ];
  },
  g05: (w, c) => kleingruppen(w, c, ['A', 'B'], [{ dy: -20 }, { dy: 20 }, { dy: 40 }, { sy: true }, { sy: true, dy: -20 }, { sy: true, dy: 20 }, { sy: true, dy: 40 }, { dy: 58 }, { sy: true, dy: -58 }],
    [[5, 115], [85, 115], [5, 65], [85, 65]]),
  g06: (w, c) => {
    const rest = c.n - c.kern.length;
    const angriff = [als('D', w.reihe(82, 135, [-3, -8])), als('A', w.reihe(8, 150, [0, -5])), als('D', w.reihe(82, 150, [0, -5])), als('A', w.reihe(8, 164, [0, -5])), als('D', w.reihe(82, 164, [0, -5]))];
    const abwehr = [w.block(55, 82, 'b'), w.feld(18, 42, 'L'), w.feld(45, 18, 'A'), w.feld(78, 48, 'D')];
    return [...abwechselnd(angriff, abwehr), ...holerListe(w, rest, HOLER_SIE, HOLER_WIR)];
  },

  b01: (w, c) => {
    // Feste Paare in eigenen Bahnen am Netz, abwechselnd auf beiden Seiten, jedes mit eigenem Ball. Der Rest wartet mit Blockschritten.
    const bahnen = [{ dx: -36 }, { sy: true, dx: -36 }, { dx: 36 }, { sy: true, dx: 36 }, { sy: true }];
    const paare = Math.min(bahnen.length, Math.floor((c.a - 2) / 2));
    return [...mal(paare, () => w.gruppe(['T', 'A'], bahnen, true)), ...w.wartende(c.n - 2 - 2 * paare, 'hinten', 'block')];
  },
  b02: (w, c) => [
    ...mal(Math.floor((c.n - 2) / 2), (i) => spiegelPaar(w, i)),
    ...[[88, 100], [88, 80], [3, 112], [3, 68], [88, 118], [88, 62]].map(([x, y]) => als('M', w.reihe(x, y, [0, 0]))),
  ],
  b03: (w, c) => {
    // Kern: Mitte, Außen, Dia, zwei Angreifer. Wer übrig ist, sammelt Bälle oder wartet.
    const sammler = c.a - c.kern.length;
    return [
      ...holerListe(w, sammler, HOLER_WIR, HOLER_SIE),
      ...w.wartende(c.n - c.a, 'links', 'block'),
    ];
  },
  b04: (w, c) => {
    const an = c.a >= 9 ? 3 : 2;
    const abwehr = Math.min(3, c.a - 4 - an);
    return [
      ...(an > 2 ? [als('D', w.reihe(78, 70, [0, 7]))] : []),
      ...(abwehr > 2 ? [w.feld(45, 168, 'L')] : []),
      ...holerListe(w, c.a - 4 - an - abwehr, HOLER_WIR, HOLER_SIE),
      ...w.wartende(c.n - c.a, 'rechts'),
      ...(c.a < 8 ? [] : holerListe(w, c.n, HOLER_SIE)),
    ];
  },
  b05: (w, c) => kleingruppen(w, c, ['A', 'T', 'C'], [{ dy: 55 }, { sy: true, dy: -45 }, { dy: 80 }, { sy: true, dy: -70 }, { sy: true }],
    [[84, 130], [84, 50], [6, 130], [6, 50]]),
  b06: (w, c) => {
    const block = [w.block(75, 98, 'A'), als('D', w.reihe(76, 68, [0, 8]))];
    const sechsWir = [[20, 140, 'L'], [45, 168, 'A']].map(([x, y, r]) => w.feld(x, y, r));
    const sechsSie = [[18, 35, 'L'], [45, 18, 'M'], [74, 36, 'A']].map(([x, y, r]) => w.feld(x, y, r));
    return [...abwechselnd([block[0], ...sechsWir], [block[1], ...sechsSie]),
      ...abwechselnd(aufschlagListe(w, c.n, -10), holerListe(w, c.n, HOLER_WIR))];
  },

  d01: (w, c) => trio(w, c, ['T', 'A', 'Z']),
  d02: (w, c) => {
    const angreifer = auf(c.a - 3) - 2, h = ab(c.a - 3);
    return [...abwechselnd(holerListe(w, h, HOLER_WIR, HOLER_SIE),
      mal(angreifer, (i) => als(i % 2 ? 'D' : 'A', w.reihe([12, 78, 28, 62][i % 4], 55 - 16 * Math.floor(i / 4), [0, 8], 'wurf')))),
    ...w.wartende(c.n - c.a, 'links', 'baggern')];
  },
  d03: (w, c) => {
    const feld = Math.min(c.a, 12);
    return [...teams(w, c, auf(feld), ab(feld)), ...w.wartende(c.n - feld, 'links')];
  },
  d04: (w, c) => {
    const wir = Math.min(6, Math.max(4, c.a - 4));
    const bl = Math.max(1, Math.min(3, c.a - wir - 1));
    const zubringer = c.a - wir - bl;
    return [
      ...abwechselnd([[75, 130, 'D'], [60, 160, 'L']].slice(0, wir - 4).map(([x, y, r]) => w.feld(x, y, r)),
        [w.block(24, 82, 'b'), w.block(46, 82, 'b')].slice(0, bl - 1)),
      ...[als('T', w.steh(45, 45, { pose: 'wurf' })), ...holerListe(w, c.a, HOLER_SIE)].slice(0, zubringer),
      ...w.wartende(c.n - c.a, 'rechts'),
      ...holerListe(w, c.n, HOLER_WIR),
    ];
  },
  d05: (w, c) => kleingruppen(w, c, ['A', 'B'], [{ dx: -34 }, { dx: 34 }, { sy: true }, { sy: true, dx: -34 }, { sy: true, dx: 34 }],
    [[28, 182], [62, 182], [28, -2], [62, -2]]),
  d06: (w, c) => {
    const anreicher = [[12, 48], [78, 48], [45, 42], [12, 28], [78, 28], [45, 22]].map(([x, y]) => als(netzRolle(x), w.reihe(x, y, [0, 6], 'wurf')));
    return [...abwechselnd(anreicher, holerListe(w, c.n, HOLER_SIE, HOLER_WIR))];
  },
  d07: (w, c) => trio(w, c, ['A', 'B', 'Z']),

  s01: (w, c) => {
    const drueben = [[45, 80, 'M'], [15, 80, 'A'], [75, 80, 'D'], [25, 35, 'L'], [68, 35, 'A']].map(([x, y, r]) => w.feld(x, y, r));
    return [...drueben.slice(0, c.a - 7), ...w.wartende(c.n - c.a, 'links'), ...holerListe(w, c.n, HOLER_SIE)];
  },
  s02: (w, c) => {
    const block = [w.block(45, 98, 'A'), w.block(75, 98, 'A')];
    const drueben = [[45, 55, 'M'], [15, 62, 'A'], [75, 62, 'D'], [25, 30, 'L'], [65, 30, 'S']].map(([x, y, r]) => w.feld(x, y, r));
    return [...[...block, ...drueben, ...holerListe(w, c.n, HOLER_SIE)].slice(0, c.a - 3), ...w.wartende(c.n - c.a, 'rechts', 'block')];
  },
  s03: (w, c) => {
    const wir = Math.max(4, c.a >= 9 ? 6 : auf(c.a));
    return [...teams(w, c, wir, c.a - wir), ...w.wartende(c.n - c.a, 'links')];
  },
  s04: (w, c) => {
    const unten = [[45, 118, 'M'], [78, 106, 'D'], [70, 148, 'A'], [45, 165, 'L']].map(([x, y, r]) => w.feld(x, y, r));
    const oben = [[48, 62, 'M'], [14, 78, 'D'], [22, 34, 'A'], [45, 14, 'L']].map(([x, y, r]) => w.feld(x, y, r));
    // Mehr als zwei Sechser mit Zuwerfer: neben dem Feld die Zuspielerwege mitlaufen
    const mit = mal(c.n - 14, (i) => als('S', w.einzel((dx, dy) => w.kopie(i % 2 ? 'z' : 'Z', { dx: (i % 2 ? -34 : 35) + dx, dy: (i % 2 ? -1 : 1) * (14 * Math.floor(i / 2) + 4) + dy }))));
    return [...abwechselnd(unten, oben).slice(0, Math.min(c.n, 14) - c.kern.length), ...mit];
  },
  s06: (w, c) => {
    const drueben = [w.block(28, 82, 'M'), w.block(62, 82, 'M'), w.feld(20, 42, 'L'), w.feld(75, 45, 'A'), w.feld(45, 22, 'D')];
    return [...drueben, ...abwechselnd(aufschlagListe(w, c.n, 0, [50, 78, 36, 64]), holerListe(w, c.n, HOLER_SIE, HOLER_WIR))];
  },
  k01: (w, c) => {
    const feld = [w.feld(80, 112, 'D'), w.feld(20, 40, 'L'), w.feld(76, 44, 'A'), w.feld(45, 22, 'D'), w.block(64, 82, 'm')];
    return [...feld, ...abwechselnd(aufschlagListe(w, c.n, -4, [62, 28, 80, 10]), holerListe(w, c.n, HOLER_SIE, HOLER_WIR))];
  },

  p12: (w, c) => spiel(w, c, sechs),
  p10: (w, c) => spiel(w, c, sechs),
  p11: (w, c) => spiel(w, c, sechs),
  p04: (w, c) => spiel(w, c, sechs),
  // Sieger bleibt: die Wartenden stehen in einer Reihe und tauschen sichtbar mit dem Verlierer
  p03: (w, c) => spiel(w, c, sechs, true),
  p07: (w, c) => spiel(w, c, sechs),
  p08: (w, c) => spiel(w, c, (a) => (a >= 12 ? [6, 6] : [6, a - 6])),
  // Der neutrale Zuspieler Z zählt zum gelben Team: 5 + 1 gegen 5
  p05: (w, c) => spiel(w, c, (a) => (a >= 11 ? [6, 5] : [auf(a - 1) + 1, ab(a - 1)])),
  p06: (w, c) => {
    if (c.neutral) return spiel(w, c, sechs);
    const einspieler = c.a % 2 ? 1 : 2;
    const je = (c.a - einspieler) / 2;
    // Auf der Gegenseite spielt t die Dankebälle ein und zählt nicht zum Team
    return [...(einspieler > 1 ? [als('T', w.steh(76, 8, { pose: 'wurf' }))] : []), ...teams(w, c, je, je + 1), ...w.wartende(c.n - c.a, 'links')];
  },
  p01: (w, c) => {
    const imFeld = [[12, 128], [76, 46], [76, 134], [12, 52]].map(([x, y]) => w.feld(x, y));
    if (c.neutral && c.n < 13) return [als('S', w.steh(12, 112)), ...imFeld];
    if (c.neutral) return spiel(w, c, sechs);
    if (c.a < 8) return [...[imFeld[0], imFeld[3], imFeld[2]], ...w.wartende(c.n - c.a, 'hinten')];
    // Zweites Kurzfeld daneben
    const zweites = [[82, 118], [82, 62], [82, 150], [82, 30]].map(([x, y]) => w.feld(x, y));
    return [...zweites, ...w.wartende(c.n - c.a, 'hinten')];
  },
  p02: (w, c) => {
    if (c.neutral) return [als('S', w.steh(45, 112)), ...teams(w, c, ab(c.n - 1), ab(c.n - 1))];
    const zweites = [[6, 112], [6, 68], [84, 140], [84, 40], [8, 150], [8, 30]].map(([x, y]) => w.feld(x, y));
    return [...(c.a >= 12 ? zweites : []), ...anstehen(w, c.n - c.a, 'links')];
  },
  p09: (w, c) => {
    // Weitere kleine Felder links und rechts, ab 7 mit Partnern
    const kleine = [[10, 135, 45], [80, 135, 45], [28, 108, 72], [62, 168, 12]].flatMap(([x, unten, oben], i) => (i < 2
      ? [w.steh(x, unten, { folgt: 5 }), w.steh(x, oben, { folgt: 5 })]
      : [w.feld(x, unten), w.feld(x, oben)]));
    return [...kleine.slice(0, c.a - 2), ...w.wartende(c.n - 2, 'hinten')];
  },
};

function paare(w, c) {
  // Gassen quer zum Netz: erst unsere Hälfte, dann die andere. Jedes Paar übt mit eigenem Ball (Bälle haben A und B).
  const gassen = [[5, false], [45, false], [85, false], [25, true], [65, true], [5, true], [45, true], [85, true]];
  const paar = () => w.gruppe(['A', 'B'], gassen.map(([x, sy]) => ({ dx: x - 25, sy })));
  const extra = c.n - c.kern.length;
  return [
    ...mal(Math.floor(extra / 2), paar),
    ...[[25, 175], [65, 175], [25, 5], [65, 5], [45, 175], [45, 5]].map(([x, y]) => w.reihe(x, y, [0, 0])),
  ];
}

function trio(w, c, ids, mitMatten = false) {
  const lagen = [{ sy: true }, { sy: true, sx: true }, { sx: true }, { dx: -28 }, { dx: 28 }, { sy: true, dx: -28 }, { sy: true, dx: 28 }, { dy: 20, dx: 10 }, { sy: true, dy: 20, dx: 10 }];
  return kleingruppen(w, c, ids, lagen, [[30, 182], [62, 188], [30, -2], [62, -8], [80, 182], [10, -2]], mitMatten);
}

/** Blockschatten: weitere Paare üben dieselben Schritte weiter hinten, jede Person auf ihrer Seite */
function spiegelPaar(w, nr) {
  return {
    groesse: 2,
    rolle: ['M', 'M'],
    versuche: () => [nr, 0, 1, 2, 3, 4, 5].flatMap((i) => [0, -9, 9, 18, -14, 14].map((dx) => () => {
      const d = 14 * (i + 1);
      return [w.kopie('a', { dy: -Math.min(d, 76), dx }), w.kopie('B', { dy: Math.min(d, 90), dx })];
    })),
  };
}

/** Unbekannte Übung: gespiegelte zweite Gruppe, dann Wartende */
function allgemein(w, c) {
  return [...c.kern.map((id) => als(kernRolle(w.uebung, id), w.einzel((dx, dy) => w.kopie(id, { sx: true, sy: true, dx, dy })))), ...w.wartende(c.n, c.ort || 'links')];
}

/* ---------- Rezepte für VARIANTEN aus animationen.js ---------- */

const VARIANTEN_REZEPTE = {
  // Je Paar eine Bahn am Netz; wer übrig ist, wartet und macht Blockschritte
  b02: (w, c) => {
    const paare = Math.floor(c.n / 2) - 1;
    return [...mal(Math.min(paare, 4), () => w.gruppe(['a', 'B'], [29, 58, 87, -29].map((dx) => ({ dx })), false)), ...w.wartende(c.n - 2 * (1 + Math.min(paare, 4)), 'hinten', 'block')];
  },
  // Zwei längs geteilte Felder: das rechte ist das gespiegelte linke
  p02: (w, c) => [...(c.n >= 12 ? [w.gruppe(c.kern, [{ sx: true }], false)] : []), ...w.wartende(c.n - c.kern.length * (c.n >= 12 ? 2 : 1), 'links')],
  // Kreise aus sechs: zwei auf unserer Hälfte nebeneinander, einer gegenüber; wer übrig ist, wartet
  w09: (w, c) => {
    const lagen = [{ sy: true, dx: 23 }, { dx: 46 }, { sy: true, dx: -23 }, { sy: true, dx: 46 }];
    const kreise = mal(Math.min(2, Math.floor((c.n - c.kern.length) / c.kern.length)), () => w.gruppe(c.kern, lagen, false));
    return [...kreise, ...w.wartende(c.n - c.kern.length * (1 + kreise.length), 'hinten')];
  },
  // Dieselben zwei Reihen gespiegelt auf der anderen Netzseite
  w06: (w, c) => {
    const rest = c.n - c.kern.length;
    const drueben = rest >= c.kern.length ? [w.gruppe(c.kern, [{ sy: true }])] : [];
    return [...drueben, ...[[75, 152], [15, 152], [75, 28], [15, 28]].map(([x, y], i) => als('M', w.reihe(x, y, [0, i < 2 ? -10 : 10]))), ...w.wartende(rest, 'links', 'block')];
  },
  a04: (w, c) => REZEPTE.n06(w, c),
};

/* ---------- Zusammensetzen ---------- */

/** Wer hat den Ball, springt oder schlägt? Diese Figuren trägt der Ablauf. */
export function wesentliche(szene) {
  return Object.keys(szene.bilder[0].spieler).filter((id) => szene.bilder.some((b) => {
    const [x, y, h] = b.spieler[id];
    return h > 0 || b.wer === id || (b.ball && b.ball[2] >= 10 && Math.hypot(b.ball[0] - x, b.ball[1] - y) < 7.5);
  }));
}

/** Entbehrlich ist, wer nie am Ball ist: zuerst wer sich wenig bewegt. */
function kuerzen(szene, ids, n) {
  const fest = new Set(wesentliche(szene));
  const lauf = (id) => szene.bilder.slice(1).reduce((s, b, k) => s + Math.hypot(b.spieler[id][0] - szene.bilder[k].spieler[id][0], b.spieler[id][1] - szene.bilder[k].spieler[id][1]), 0);
  const raus = new Set(ids.filter((id) => !fest.has(id)).sort((a, b) => lauf(a) - lauf(b)).slice(0, Math.max(0, ids.length - n)));
  return ids.filter((id) => !raus.has(id));
}

/** Bildausschnitt wie rahmen() in szenen3d.js, mit etwas mehr Rand, weil außen Leute stehen */
function rahmen(bilder) {
  const punkte = bilder.flatMap((b) => [...Object.values(b.spieler), ...(b.ball ? [b.ball] : [])]);
  const kante = (i) => [Math.min(...punkte.map((p) => p[i]), i ? NETZ - 12 : 20), Math.max(...punkte.map((p) => p[i]), i ? NETZ + 12 : 70)];
  const [x1, x2] = kante(0), [y1, y2] = kante(1);
  return { mx: (x1 + x2) / 2, my: (y1 + y2) / 2, rx: Math.max(48, (x2 - x1) / 2 + 21), ry: Math.max(48, (y2 - y1) / 2 + 30) };
}

/**
 * Neue Szene mit genau n Figuren (weniger entfernen geht nur, soweit der Ablauf das zulässt).
 * mannschaft = { zuspieler, positionen: { A, M, D, L } } begrenzt die Positionsbuchstaben.
 */
export function verteilen(szene, id, n, mannschaft) {
  n = Math.max(1, Math.round(Number(n) || 0));
  if (!szene?.bilder || szene.technik || ['w11', 'w12', 'w13'].includes(id)) return szene; // Technik-Szenen zeigen eine Person
  variantenRollen = szene.kernRollen ?? null;
  keinZuwerfer = new Set(Object.keys(szene.bilder[0].spieler).filter((i) => /^t$/i.test(i) && !nurZuwerfer(szene, i)));
  try { return verteilt(szene, id, n, mannschaft); } finally { variantenRollen = null; keinZuwerfer = new Set(); }
}

function verteilt(szene, id, n, mannschaft) {
  const alle = Object.keys(szene.bilder[0].spieler);
  const kern = n < alle.length ? kuerzen(szene, alle, n) : alle;
  // Zusatzfiguren können einen Schritt verlängern, dann fliegt der Ball dort anders: neu verteilen
  let neu = verteileMit(szene, szene, id, n, kern, mannschaft);
  for (let i = 0; i < 3 && imBallweg(neu, kern); i++) neu = verteileMit(szene, neu, id, n, kern, mannschaft);
  const fertig = mitWechsel(neu, kern);
  // Tauschen Wartende mit Spielern, trägt am Ende keiner ein L, der springt (der Libero greift nicht an und blockt nicht)
  const rollen = Object.fromEntries(Object.entries(fertig.rollen ?? {}).filter(([i, r]) => r !== 'L' || !fertig.bilder.some((b) => b.spieler[i]?.[2] >= 3)));
  return fertig.rollen ? { ...fertig, rollen } : fertig;
}

/**
 * Wiederholt die Bilder, bis jeder Ring einmal durch ist. In Runde r übernimmt ring[j] die Aufgabe von ring[j + r].
 * Das letzte Bild (zurück zum Anfang) steht nur ganz am Ende; dazwischen laufen alle direkt auf ihren neuen Platz.
 */
export function rotiere(bilder, ringe) {
  const kgv = (a, b) => { let c = a; while (c % b) c += a; return c; };
  const runden = Math.min(6, ringe.reduce((n, r) => kgv(n, r.length), 1));
  const eine = bilder.slice(0, -1);
  const alle = [];
  for (let r = 0; r < runden; r++) {
    // wer = Person, die in dieser Runde die Aufgabe einer Figur hat
    const aufgabe = {}, wer = {};
    for (const ring of ringe) ring.forEach((id, j) => { const t = ring[(j + r) % ring.length]; aufgabe[id] = t; wer[t] = id; });
    for (const b of eine) {
      const spieler = Object.fromEntries(Object.keys(b.spieler).map((id) => [id, b.spieler[aufgabe[id] ?? id]]));
      const neu = { ...b, spieler };
      for (const k of ['an', 'wer']) if (b[k]) neu[k] = wer[b[k]] ?? b[k];
      alle.push(neu);
    }
  }
  alle.push({ ...alle[0], schritt: bilder.at(-1).schritt });
  // Beim Tausch weichen sich Entgegenkommende rechts aus
  for (let r = runden; r > 0; r--) {
    const k = r * eine.length;
    const vor = alle[k - 1], nach = alle[k];
    const spieler = Object.fromEntries(Object.entries(vor.spieler).map(([id, [x, y]]) => {
      const [x2, y2] = nach.spieler[id];
      const weit = Math.hypot(x2 - x, y2 - y);
      const seit = weit > 6 ? Math.min(7, weit / 3) / weit : 0;
      return [id, [(x + x2) / 2 + (y2 - y) * seit, (y + y2) / 2 - (x2 - x) * seit, 0, 'bereit']];
    }));
    const mitte = { ...vor, spieler };
    delete mitte.hart;
    delete mitte.wer;
    delete mitte.stand;
    delete mitte.kurz;
    delete mitte.frei;
    if (vor.an && vor.ball) mitte.ball = [spieler[vor.an][0], spieler[vor.an][1], 17];
    alle.splice(k, 0, mitte);
  }
  return alle;
}

/** Kommen sich beim Wechsel Figuren zu nah oder läuft jemand unter dem Netz durch? */
function gedraengt(szene, kern) {
  let vor = null;
  for (let t = 0; t <= szene.bilder.length - 1; t += 0.125) {
    const f = zustand3d(szene, t, true).spieler;
    for (let i = 0; i < f.length; i++) {
      if (vor && f[i].x > -5 && f[i].x < 95 && (vor[i].y - NETZ) * (f[i].y - NETZ) < 0) return true;
      for (let j = i + 1; j < f.length; j++) {
        const genug = kern.includes(f[i].id) && kern.includes(f[j].id) ? 5.2 : ABSTAND - 0.4;
        if (Math.hypot(f[i].x - f[j].x, f[i].y - f[j].y) < genug) return true;
      }
    }
    vor = f;
  }
  return false;
}

/** Wie der Test in test-verteilen.mjs: kommt der Ball einer Figur außerhalb des Kerns auf weniger als 50 cm an den Kopf? */
function ballAmKopf(szene, kern) {
  for (let t = 0; t <= szene.bilder.length - 1; t += 0.125) {
    const z = zustand3d(szene, t, true);
    if (z.ball && z.ball[2] < 27 && z.spieler.some((f) => !kern.includes(f.id) && Math.hypot(z.ball[0] - f.x, z.ball[1] - f.y) < 5)) return true;
  }
  return false;
}

/** Fliegt ein Ball durch Kopf oder Brust von jemandem, der ihn gar nicht spielt? (wie in test-physik.mjs) */
function ballDurchKoerper(szene) {
  const zl = zeitleiste(szene);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const teil of zl.plan.filter((x) => x.art === 'flug')) {
    const T = teil.an - teil.ab;
    for (let i = 1; i < 60; i++) {
      const sek = teil.ab + (T * i) / 60;
      if (sek < teil.ab + 0.06 || sek > teil.an - 0.06) continue;
      const k = Math.max(0, zl.T.findLastIndex((x) => x <= Math.min(sek, zl.gesamt - 1e-6)));
      const stelle = k + Math.min(0.999999, (Math.min(sek, zl.gesamt - 1e-6) - zl.T[k]) / zl.D[k]);
      // Erst grob ohne Skelett: nur wenn jemand in der Nähe steht, werden die Haltungen berechnet
      const grob = zustand3d(szene, stelle, true);
      const b = grob.ball;
      if (!b || !grob.spieler.some((f) => f.id !== teil.a.id && f.id !== teil.b.id && Math.hypot(f.x - b[0], f.y - b[1]) < 14)) continue;
      const z = zustand3d(szene, stelle);
      for (const f of z.spieler) {
        if (f.id === teil.a.id || f.id === teil.b.id || Math.hypot(f.x - b[0], f.y - b[1]) > 14) continue;
        const j = gelenkeWelt(f, zl.gross).skelett;
        if (dist(j.kopf, b) < 2.4 || dist(j.brust, b) < 2.4) return true;
      }
    }
  }
  return false;
}

/** Angestellt wird nicht nur zugesehen: Die vorderste Person übernimmt die Aufgabe, die abgelöste stellt sich hinten an. */
function mitWechsel(szene, kern) {
  const { reihen = [], ...ohne } = szene;
  // Parallelgruppen haben feste Spieler zum eigenen Ball, dort wird nicht reihum getauscht
  // Wo der Ablauf den Wechsel schon selbst zeigt, wird nicht noch einmal verlängert
  if (!reihen.length || ohne.gruppen || ohne.bilder.length > 40) return ohne;
  const start = ohne.bilder[0].spieler;
  const weit = (a, b) => Math.hypot(start[a][0] - start[b][0], start[a][1] - start[b][1]);
  // Je Kernfigur die Angestellten, die am nächsten auf derselben Seite stehen
  const schlangen = new Map();
  for (const r of reihen) {
    const [naechste] = kern.filter((k) => (start[k][1] - NETZ) * (start[r][1] - NETZ) > 0 && weit(k, r) < 75).sort((a, b) => weit(a, r) - weit(b, r));
    if (naechste) schlangen.set(naechste, [...(schlangen.get(naechste) ?? []), r]);
  }
  const ringe = [];
  let beste = ohne;
  let versuche = 0;
  for (const [k, leute] of [...schlangen].sort((a, b) => b[1].length - a[1].length)) {
    const nah = leute.sort((a, b) => weit(k, a) - weit(k, b));
    // erst die längere Schlange versuchen, dann einen Zweiertausch
    for (const anzahl of [...new Set([Math.min(2, nah.length), 1])]) {
      if (versuche >= 6) break;
      const ring = [k, ...nah.slice(0, anzahl).reverse()];
      if (ringe.length && ringe[0].length !== ring.length) continue;
      versuche++;
      // Ein Ablauf mit ausgeschriebenem Wechsel (reihum) wird als Ganzes wiederholt; seine Wechselbuchstaben gelten dann nur für die erste Runde
      const { ringe: _r, runde: _n, ...pur } = ohne;
      const probe = { ...pur, bilder: rotiere(ohne.bilder, [...ringe, ring]) };
      if (!gedraengt(probe, kern) && !ballAmKopf(probe, kern) && !(ohne.rotiert && ballDurchKoerper(probe))) { ringe.push(ring); beste = probe; break; }
    }
    if (ringe.length >= 3) break;
  }
  return beste;
}

/** Kommt der Ball einer Zusatzfigur an den Kopf? */
function imBallweg(szene, kern) {
  if (Object.keys(szene.bilder[0].spieler).length === kern.length) return false;
  for (let t = 0; t <= szene.bilder.length - 1; t += 1 / PROBEN * 5) {
    const z = zustand3d(szene, t, true);
    if (z.ball && z.ball[2] < 27 && z.spieler.some((f) => !kern.includes(f.id) && Math.hypot(z.ball[0] - f.x, z.ball[1] - f.y) < 5.2)) return true;
  }
  return false;
}

/** Verteilt die Zusatzfiguren; quelle liefert Schrittdauern und Ballweg. */
function verteileMit(szene, quelle, id, n, kern, mannschaft) {
  const alle = Object.keys(szene.bilder[0].spieler);
  const w = werkzeug(szene, id, zeitleiste(quelle).D);
  const neu = []; // { spur, rolle, name }
  const parallel = []; // Gruppen, die denselben Ablauf mit eigenem Ball üben
  const matten = [...(szene.matten ?? [])];

  if (n > kern.length) {
    const ex = UEBUNGEN.find((e) => e.id === id) ?? { id, block: id.startsWith('p') ? 'spiel' : 'technik' };
    const b = beteiligung(ex, n);
    const c = {
      szene, n, kern, farben: szene.farben, matten,
      a: b?.aktiv ?? n,
      ort: b?.info?.ort ?? '',
      neutral: !!b?.info?.rollen?.startsWith?.('Alle spielen'),
    };
    // Rezepte setzen den vollen Kern voraus
    const passt = kern.length === alle.length;
    let wuensche = [];
    if (passt) {
      // Eine Variante hat andere Figuren als das Rezept der Grundübung
      wuensche = ((szene.variante ? VARIANTEN_REZEPTE[id] : REZEPTE[id]) || allgemein)(w, c);
    }
    const belegt = kern.map((k) => proben(w.kern(k), w.D));
    const zuspielOrte = [...new Map(kern.filter((k) => kernRolle(id, k) === 'S').flatMap((k) => w.kern(k))
      .filter(([, y]) => Math.abs(y - NETZ) < 22).map(([x, y]) => [`${Math.round(x / 3)},${Math.round(y / 3)}`, [x, y]])).values()];
    const ball = ballProben(quelle);
    // Parallelgruppen: die Kernfiguren gelten als eine Gruppe, jede weitere Gruppe kommt dazu
    const gruppenFuss = [belegt.slice()];
    let offen = n - kern.length;
    const seiten = new Set();
    const setzen = (spuren, p, wunsch) => spuren.forEach((spur, i) => {
      const { rolle } = wunsch;
      belegt.push(p[i]);
      neu.push({ spur, rolle: (Array.isArray(rolle) ? rolle[i] : rolle) ?? null, reihe: wunsch.reihe, paar: spuren.paar });
      // höchstens ein Paar mit Ball je Seite
      if (spuren.paar) seiten.add(spuren.seite);
      offen--;
      // Eine zeitgleiche Kopie bekommt ihren eigenen Ball
      // Eine Gruppe mit Zielmatte bringt ihre eigene Matte mit (gleich verschoben und gespiegelt wie ihre Figuren)
      if (wunsch.mitMatten && spuren.lage && i === 0) {
        const t = spuren.lage;
        for (const [mx, my] of szene.matten ?? []) matten.push([(t.sx ? 90 - mx : mx) + (t.dx ?? 0), (t.sy ? 180 - my : my) + (t.dy ?? 0)]);
      }
      // (zeit mit ball: dieselben Schritte später, aber mit eigenem Ball)
      if (spuren.lage && (!spuren.lage.zeit || spuren.lage.ball) && i === spuren.length - 1) {
        const eintraege = neu.slice(-spuren.length);
        for (const z of eintraege) z.eigenerBall = true;
        parallel.push({ vorlage: wunsch.vorlage, eintraege, lage: spuren.lage });
      }
    });
    /** Erster guter Platz; sonst der am wenigsten schlechte, wenn er kaum stört */
    const versuchen = (wunsch) => {
      for (const versuch of wunsch.versuche()) {
        const spuren = versuch();
        if (spuren.paar && seiten.has(spuren.seite)) continue;
        const p = [];
        const gut = spuren.every((spur) => {
          const eigene = proben(spur, w.D);
          // Am Zuspielplatz steht niemand dazu, der wie ein zweiter Zuspieler wirkt
          if (!spuren.lage && eigene.some((x, i) => !(i % 2) && zuspielOrte.some((o) => Math.hypot(o[0] - x, o[1] - eigene[i + 1]) < 14))) return false;
          if (strafe(eigene, [...belegt, ...p], ball, 0.001) > 0) return false;
          p.push(eigene);
          return true;
        });
        if (!gut) continue;
        // Eine Gruppe mit eigenem Ball steht nicht in der Bahn einer anderen
        const parallelGruppe = spuren.lage && (!spuren.lage.zeit || spuren.lage.ball);
        if (parallelGruppe && !gruppenFuss.every((g) => getrennt(p, g, spuren.lage.zeit ? ABSTAND + 2 : GRUPPENABSTAND))) continue;
        if (parallelGruppe) gruppenFuss.push(p);
        setzen(spuren, p, wunsch);
        return true;
      }
      return false;
    };
    // Wo die Übung eine Nebenübung vorsieht, ist sie auch zu sehen
    // Dafür kommen nur die in Frage, die laut Organisation nicht gebraucht werden (n - a), nie die Spieler des Rezepts
    const neben = NEBEN[id];
    const uebrig = Math.max(0, n - c.a);
    if (neben && n >= neben.ab && uebrig) {
      const paar = neben.baelle > 0;
      const plaetze = mal(Math.min(2, Math.floor(uebrig / 2)), () => (paar ? w.nebenpaar() : null)).filter(Boolean);
      for (const wunsch of paar ? plaetze : mal(Math.min(4, uebrig), () => w.nebenAllein())) if (wunsch.groesse <= offen) versuchen(wunsch);
    }
    for (const wunsch of wuensche) {
      if (!offen) break;
      if (wunsch.groesse <= offen) versuchen(wunsch);
    }
    // Wer noch keinen Platz hat, übt zu zweit neben dem Feld
    while (NEBEN[id] && offen >= 2 && versuchen(w.nebenpaar(c.ort === 'rechts' ? 'rechts' : 'links')));
    // Auffüllen: warten am passenden Ort, dann rundherum
    const orte = [c.ort || 'links', 'links', 'rechts', 'hinten'];
    for (const ort of orte) for (let i = 0; i < 24 && offen; i++) versuchen(w.warte(ort, i));
    for (let y = -30; y <= 210 && offen; y += 10) for (const x of [-18, -10, 100, 108, 2, 88]) if (offen) versuchen(w.steh(x, y));
  }

  const namen = new Set(alle);
  const zusatz = {};
  const farben = Object.fromEntries(kern.map((k) => [k, szene.farben[k]]));
  let nr = 0;
  for (const z of neu) {
    const { spur } = z;
    const farbe = spur[0][1] < NETZ ? 'sie' : 'wir';
    let name;
    do name = `${farbe === 'wir' ? 'X' : 'x'}${++nr}`; while (namen.has(name));
    namen.add(name);
    farben[name] = farbe;
    zusatz[name] = spur;
    z.name = name;
  }
  // Im ersten und letzten Bild beginnt die Wiederholung: dort steht jeder am Boden
  for (const spur of Object.values(zusatz)) for (const k of [0, spur.length - 1]) if (spur[k][2] >= 3) spur[k] = [spur[k][0], spur[k][1], 0, 'bereit', ...spur[k].slice(4)];
  // Während einer Blockberührung bleibt keine Zeit zum Laufen
  for (const spur of Object.values(zusatz)) szene.bilder.forEach((b, k) => { if (b.kurz && k) spur[k] = spur[k - 1]; });
  const bilder = szene.bilder.map((b, k) => {
    const spieler = Object.fromEntries(kern.map((i) => [i, [...b.spieler[i]]]));
    for (const [name, spur] of Object.entries(zusatz)) {
      const [x, y, h, pose, extra] = spur[k];
      const rund = (v) => Math.round(v * 10) / 10;
      spieler[name] = extra ? [rund(x), rund(y), h, pose, extra] : [rund(x), rund(y), h, pose];
    }
    const bild = { ...b, spieler };
    if (b.wer && !spieler[b.wer]) delete bild.wer;
    return bild;
  });
  const nebenpaare = [];
  neu.filter((z) => z.paar).forEach((z, i) => (i % 2 ? nebenpaare.at(-1).push(z.name) : nebenpaare.push(Object.assign([z.name], { art: z.paar }))));
  // Eigener Ball nur, wenn die Gruppe alle kopiert, die in der Übung an den Ball kommen
  const amBall = ballHalter(szene.bilder);
  const gruppen = parallel.filter((g) => amBall.length && amBall.every((i) => g.eintraege[g.vorlage.indexOf(i)]))
    .map((g) => ({ ids: Object.fromEntries(g.vorlage.map((v, i) => [v, g.eintraege[i].name])), ...g.lage }));
  const reihen = neu.filter((z) => z.reihe).map((z) => z.name);
  // Gruppen aus dem Grundablauf (zweites Paar) gelten weiter, solange alle da sind
  gruppen.unshift(...(szene.gruppen ?? []).filter((g) => Object.values(g.ids).every((name) => name in bilder[0].spieler)));
  const { gruppen: _alt, ...rest } = szene;
  // Wandern die Aufgaben reihum, wandern sie auch in jeder Parallelgruppe (zeitversetzte tragen keine Wechselbuchstaben)
  const ringe = szene.ringe ? [...szene.ringe, ...gruppen.filter((g) => !g.zeit).flatMap((g) => szene.ringe.map((r) => r.map((i) => g.ids[i])).filter((r) => r.length === szene.ringe[0].length && r.every(Boolean)))] : null;
  return { ...rest, ...(ringe ? { ringe } : {}), farben, ...(matten.length ? { matten } : {}), ...(gruppen.length ? { gruppen } : {}), ...(nebenpaare.length ? { nebenpaare } : {}), reihen, bilder, voll: rahmen(bilder), rollen: buchstaben(id, kern, neu, mannschaft, kern.filter((k) => bilder.every((b) => b.spieler[k][0] < 0 || b.spieler[k][0] > 90) && !ballHalter(bilder).includes(k)), new Set(Object.keys(bilder[0].spieler).filter((i) => bilder.some((b) => b.spieler[i][2] >= 3)))) };
}
