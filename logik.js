// Reine Logik ohne Browser, getestet in test.mjs.
import { BLOECKE, SCHWERPUNKTE, UEBUNGEN } from './uebungen.js';
import { beteiligung } from './orga.js';

const ANZAHL = { warm: 3, technik: 2, spiel: 2, ende: 2 };

// Vom Einfachen zum Komplexen: so werden die Technikübungen eines Blocks sortiert
const STUFEN = 's05 g05 b05 d05 n05 a03 a01 a02 a04 n04 n06 n01 n02 n03 z01 z03 z02 z04 z05 g02 g01 g03 g04 b02 b01 b03 b04 d01 d02 d03 d04 s04 s03 s01 s02'.split(' ');
const stufe = (id) => (STUFEN.includes(id) ? STUFEN.indexOf(id) : STUFEN.length);

// Feste Positionen neben den Zuspielern
export const POSITIONEN_FELD = { A: 'Außen', M: 'Mitte', D: 'Dia', L: 'Libero' };
export const LEERE_POSITIONEN = { A: 0, M: 0, D: 0, L: 0 };
// Übungen, die eine bestimmte Position brauchen (zählt nur, wenn Positionen eingetragen sind)
const BRAUCHT = { z04: { M: 1 }, b03: { M: 1 }, z05: { A: 1, M: 1, D: 1 } };

const summe = (s) => s.zuspieler + Object.values(s.positionen ?? {}).reduce((a, b) => a + b, 0);

function positionenReichen(ex, s) {
  const brauch = BRAUCHT[ex.id];
  const fest = summe(s) - s.zuspieler;
  if (!brauch || !fest) return true;
  const fehlen = Object.entries(brauch).reduce((n, [k, v]) => n + Math.max(0, v - (s.positionen[k] ?? 0)), 0);
  return fehlen <= s.spieler - summe(s);
}

// Außer beim Spielen warten höchstens zwei. "Letzter Ball" ist ein Spiel.
export const MAX_WARTEND = 2;
export const istSpiel = (ex) => ex.block === 'spiel' || ex.id === 'e04';
const alleBeschaeftigt = (ex, n) => istSpiel(ex) || (beteiligung(ex, n)?.wartend ?? 0) <= MAX_WARTEND;

export const passt = (ex, s) => s.spieler >= ex.min && s.spieler <= ex.max && s.zuspieler >= ex.z
  && alleBeschaeftigt(ex, s.spieler) && positionenReichen(ex, s);

/**
 * Einen Zähler ändern (spieler, zuspieler, A, M, D, L). Mehr Positionen als Spieler gibt es nie:
 * eine neue Position erhöht notfalls die Spielerzahl, weniger Spieler kürzen die größte Position.
 */
export function zaehlerAendern(stand, name, d) {
  const neu = { spieler: stand.spieler, zuspieler: stand.zuspieler, positionen: { ...LEERE_POSITIONEN, ...stand.positionen } };
  if (name === 'spieler') {
    neu.spieler = Math.min(18, Math.max(4, neu.spieler + d));
    while (summe(neu) > neu.spieler) {
      const [k, v] = Object.entries(neu.positionen).sort((a, b) => b[1] - a[1])[0];
      if (v >= neu.zuspieler && v > 0) neu.positionen[k]--;
      else neu.zuspieler--;
    }
    return neu;
  }
  if (name === 'zuspieler') neu.zuspieler = Math.max(0, neu.zuspieler + d);
  else neu.positionen[name] = Math.max(0, neu.positionen[name] + d);
  if (summe(neu) > neu.spieler) {
    if (summe(neu) > 18) return { ...stand, positionen: { ...LEERE_POSITIONEN, ...stand.positionen } };
    neu.spieler = summe(neu);
  }
  return neu;
}

/** Verteilt die Positionen auf zwei Teams zu höchstens sechs, der Rest wechselt ein. */
export function aufteilung(s) {
  const frei = s.spieler - summe(s);
  const leute = [['Zuspieler', s.zuspieler], ...['M', 'A', 'D', 'L'].map((k) => [POSITIONEN_FELD[k], s.positionen?.[k] ?? 0]), ['ohne Position', frei]];
  const teams = [{}, {}, {}]; // zwei Teams und die Wechsler
  const gross = (t) => Object.values(t).reduce((a, b) => a + b, 0);
  const proTeam = Math.min(6, Math.floor(s.spieler / 2) + (s.spieler % 2));
  for (const [name, anzahl] of leute) {
    for (let i = 0; i < anzahl; i++) {
      const offen = [teams[0], teams[1]].filter((t) => gross(t) < proTeam);
      offen.sort((a, b) => (a[name] ?? 0) - (b[name] ?? 0) || gross(a) - gross(b));
      const ziel = offen[0] ?? teams[2];
      ziel[name] = (ziel[name] ?? 0) + 1;
    }
  }
  const text = (t) => Object.entries(t).map(([n, v]) => `${v} ${n}`).join(', ');
  return { a: text(teams[0]), b: text(teams[1]), wechsel: text(teams[2]) };
}

/* ---------- Trainingsdauer ---------- */
export const DAUER = { min: 60, max: 180, schritt: 15, normal: 120 };
const fuenf = (v) => Math.max(5, Math.round(v / 5) * 5);

// Rundungsreste gleicht die Spielform aus, notfalls der längste Block
function ausgleichen(bloecke, ziel) {
  let rest = ziel - bloecke.reduce((n, b) => n + b.minuten, 0);
  while (rest && bloecke.length) {
    const d = Math.sign(rest) * 5;
    const spiel = bloecke.find((b) => b.typ === 'spiel');
    const b = spiel && spiel.minuten + d >= 5 ? spiel : [...bloecke].sort((x, y) => y.minuten - x.minuten)[0];
    if (b.minuten + d < 5 || Math.abs(rest) < 5) break;
    b.minuten += d;
    rest -= d;
  }
  return bloecke;
}

export const blockZeiten = (dauer) => ausgleichen(
  BLOECKE.map((b) => ({ ...b, minuten: fuenf((b.minuten * dauer) / DAUER.normal) })), dauer);

/** Neue Gesamtdauer: gespielte Blöcke bleiben, die übrigen werden gestreckt oder gekürzt. */
export function dauerAendern(plan, dauer) {
  const neu = { ...plan, dauer, bloecke: plan.bloecke.map((b) => ({ ...b })) };
  const offene = neu.bloecke.filter((b) => !b.gespielt);
  const vorbei = neu.bloecke.reduce((n, b) => n + (b.gespielt ? b.minuten : 0), 0);
  const bisher = offene.reduce((n, b) => n + b.minuten, 0);
  const ziel = Math.max(offene.length * 5, dauer - vorbei);
  for (const b of offene) b.minuten = fuenf((b.minuten * ziel) / bisher);
  ausgleichen(offene, ziel);
  return neu;
}

/** Wie viele Übungen in die Blockzeit passen. */
function uebungsZahl(art, minuten) {
  const je = { warm: 5, technik: 10, spiel: 15, ende: 5 }[art];
  return Math.max(art === 'warm' ? 2 : 1, Math.min(ANZAHL[art], Math.floor(minuten / je)));
}

export function alleUebungen(eigene = []) {
  return [...UEBUNGEN, ...eigene];
}

function punkte(ex, fokus, s, zufall) {
  let p = 0;
  if (fokus.some((f) => ex.f.includes(f))) p += 100;
  // Bei gleichem Schwerpunkt lieber die gezieltere Übung
  if (ex.block !== 'spiel') p -= ex.f.length * 2;
  const verlauf = s.verlauf || [];
  for (let i = 0; i < 3; i++) {
    if (verlauf[verlauf.length - 1 - i]?.uebungen.includes(ex.id)) { p -= 60 - i * 20; break; }
  }
  if (s.bewertung?.[ex.id] === 'gut') p += 15;
  // Spielformen: lieber die, die möglichst viele gleichzeitig beschäftigt
  if (ex.block === 'spiel') p += ex.min * 5 + ex.z * 5;
  // Je mehr gleichzeitig mitmachen, desto besser
  p += ((beteiligung(ex, s.spieler)?.aktiv ?? s.spieler) / s.spieler) * 60;
  return p + zufall() * 12;
}

/** Passende Übungen für einen Block, beste zuerst. */
export function kandidaten(art, fokus, s, schon = [], zufall = Math.random) {
  return alleUebungen(s.eigene)
    .filter((ex) => ex.block === art && passt(ex, s) && !schon.includes(ex.id) && s.bewertung?.[ex.id] !== 'weg')
    .map((ex) => [punkte(ex, fokus, s, zufall), ex])
    .sort((a, b) => b[0] - a[0])
    .map((x) => x[1]);
}

export function blockFokus(typ, fokus) {
  if (typ === 'technik1') return fokus.slice(0, 1);
  if (typ === 'technik2') return fokus.slice(1, 2).length ? fokus.slice(1, 2) : fokus.slice(0, 1);
  return fokus;
}

// Vor Aufschlag und Angriff müssen die Schultern mit Ball warm sein. Beides kommt in jeder Spielform vor.
export const SCHULTER = ['w02', 'w03'];
export const DEHNEN = 'e02';

function fuellen(typ, art, fokus, s, schon, zufall, anzahl) {
  const ids = [];
  const bf = blockFokus(typ, fokus);
  const frei = (id) => !schon.includes(id) && s.bewertung?.[id] !== 'weg';
  // Aufwärmen: erst allgemein, dann die Schultern, dann zum Schwerpunkt
  if (typ === 'warm') {
    if (frei('w01')) ids.push('w01');
    const schulter = kandidaten(art, bf, s, [...schon, ...ids], zufall).find((ex) => SCHULTER.includes(ex.id));
    if (schulter && ids.length < anzahl) ids.push(schulter.id);
  }
  // Am Ende wird immer ausgelaufen und gedehnt
  const schluss = typ === 'ende' && frei(DEHNEN) ? [DEHNEN] : [];
  while (ids.length < anzahl - schluss.length) {
    let liste = kandidaten(art, bf, s, [...schon, ...ids, ...schluss], zufall);
    // In Technikblöcken nur beim Schwerpunkt bleiben, solange es dafür etwas gibt
    if (art === 'technik') {
      const treffer = liste.filter((ex) => bf.some((f) => ex.f.includes(f)));
      if (treffer.length) liste = treffer;
      else if (ids.length) break;
    }
    if (!liste.length) break;
    ids.push(liste[0].id);
  }
  if (art === 'technik') ids.sort((a, b) => stufe(a) - stufe(b));
  return [...ids, ...schluss];
}

export function planen(s, zufall = Math.random) {
  const schon = [];
  const dauer = s.dauer || DAUER.normal;
  const bloecke = blockZeiten(dauer).map((b) => {
    const ids = fuellen(b.typ, b.art, s.fokus, s, schon, zufall, uebungsZahl(b.art, b.minuten));
    schon.push(...ids);
    return { typ: b.typ, minuten: b.minuten, ids };
  });
  return {
    datum: s.datum || '', spieler: s.spieler, zuspieler: s.zuspieler, positionen: { ...LEERE_POSITIONEN, ...s.positionen },
    dauer, fokus: [...s.fokus], bloecke,
  };
}

/**
 * Anzahl ändern. Jeder Block merkt sich in "soll", was ursprünglich geplant war.
 * Ersetzt wird immer von dort aus und ohne Zufall: Passt es wieder, kommt es zurück.
 */
export function anpassen(plan, s) {
  const neu = { ...plan, spieler: s.spieler, zuspieler: s.zuspieler, ...(s.positionen && { positionen: s.positionen }) };
  const karte = new Map(alleUebungen(s.eigene).map((ex) => [ex.id, ex]));
  const bleibt = (id) => karte.has(id) && passt(karte.get(id), neu);
  const lage = { ...s, ...neu };
  const ohne = () => 0;
  const schon = plan.bloecke.flatMap((b) => b.soll ?? b.ids).filter(bleibt);
  neu.bloecke = plan.bloecke.map((b) => {
    // Was schon gespielt wurde, bleibt wie es war
    if (b.gespielt) return b;
    const art = BLOECKE.find((x) => x.typ === b.typ).art;
    const soll = [...(b.soll ?? b.ids)];
    const ids = [];
    for (const id of soll) {
      if (bleibt(id)) { ids.push(id); continue; }
      let liste = kandidaten(art, blockFokus(b.typ, plan.fokus), lage, schon, ohne);
      // Schulterprogramm bevorzugt durch Schulterprogramm ersetzen
      if (SCHULTER.includes(id)) liste = [...liste.filter((x) => SCHULTER.includes(x.id)), ...liste];
      if (liste.length) { ids.push(liste[0].id); schon.push(liste[0].id); }
    }
    if (!ids.length && soll.length) {
      ids.push(...fuellen(b.typ, art, plan.fokus, lage, schon, ohne, 1));
      schon.push(...ids);
    }
    return { ...b, soll, ids };
  });
  return neu;
}

/** Eigene Änderung an Platz i (null = anhängen, id null = entfernen), auch im gemerkten Plan. */
export function blockAendern(block, i, id) {
  const gleich = block.soll?.length === block.ids.length;
  for (const liste of gleich ? [block.ids, block.soll] : [block.ids]) {
    if (id === null) liste.splice(i, 1);
    else if (i === null) liste.push(id);
    else liste[i] = id;
  }
  if (!gleich) delete block.soll;
}

/** Die zwei Schwerpunkte, die am längsten nicht dran waren. */
export function fokusVorschlag(verlauf = []) {
  const zuletzt = (f) => verlauf.reduce((i, e, n) => (e.fokus.includes(f) ? n : i), -1);
  return Object.keys(SCHWERPUNKTE).sort((a, b) => zuletzt(a) - zuletzt(b)).slice(0, 2);
}

/** Wie viele Gruppen entstehen. Bei Paaren und Dreiern wird nie eine kleiner als geplant. */
function gruppenZahl(ex, spieler) {
  let n = ex.g <= 3 ? Math.floor(spieler / ex.g) : Math.round(spieler / ex.g);
  if (Math.floor(spieler / n) < 2) n--;
  return Math.max(1, ex.stationen ? Math.min(n, ex.stationen) : n);
}

/** true, wenn der Platz am Netz nicht für alle Gruppen reicht. */
export const stationenKnapp = (ex, spieler) => !!ex.stationen && Math.floor(spieler / ex.g) > ex.stationen;

export function gruppenText(ex, spieler) {
  if (!ex.g) return `Alle ${spieler} zusammen`;
  const n = spieler <= ex.g ? 1 : gruppenZahl(ex, spieler);
  if (n === 1) return `Eine Gruppe mit ${spieler}`;
  const klein = Math.floor(spieler / n);
  const mehr = spieler % n;
  if (!mehr) return `${n} × ${klein} Personen`;
  return `${n - mehr} × ${klein} und ${mehr} × ${klein + 1} Personen`;
}

/** Die Blockzeit wird gleich auf die Übungen verteilt. Welche ist dran, wann wird gewechselt? */
export function abschnitt(minuten, anzahl, rest) {
  if (anzahl < 2) return { i: 0, wechsel: null };
  const gesamt = minuten * 60000;
  const teil = gesamt / anzahl;
  const vorbei = Math.max(0, gesamt - rest);
  const i = Math.min(anzahl - 1, Math.floor(vorbei / teil));
  return { i, wechsel: i === anzahl - 1 ? null : (i + 1) * teil - vorbei };
}

/** Neuen Block an seiner Standardstelle einfügen, ohne die eigene Reihenfolge anzutasten. */
export function blockEinfuegen(bloecke, neu) {
  const rang = (b) => BLOECKE.findIndex((x) => x.typ === b.typ);
  const i = bloecke.findIndex((b) => rang(b) > rang(neu));
  bloecke.splice(i < 0 ? bloecke.length : i, 0, neu);
}

// Timer rechnet mit Zeitstempeln, damit er auch nach gesperrtem Bildschirm stimmt.
export const timerNeu = (minuten) => ({ rest: minuten * 60000, ende: null });
export const timerRest = (t, jetzt) => Math.max(0, t.ende === null ? t.rest : t.ende - jetzt);
export const timerStart = (t, jetzt) => ({ rest: t.rest, ende: jetzt + t.rest });
export const timerPause = (t, jetzt) => ({ rest: timerRest(t, jetzt), ende: null });
/** Laufenden oder pausierten Timer verlängern oder kürzen. Nach dem Ablauf läuft er wieder los. */
export const timerAendern = (t, ms, jetzt) => {
  const rest = Math.max(0, timerRest(t, jetzt) + ms);
  return { rest, ende: t.ende === null ? null : jetzt + rest };
};
export const uhr = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Teilen per Link: der Plan steckt hinter dem # und wird an keinen Server geschickt.
export function teilCode(plan, eigene = []) {
  const benutzt = new Set(plan.bloecke.flatMap((b) => b.ids));
  const bloecke = plan.bloecke.map(({ typ, minuten, ids }) => ({ typ, minuten, ids }));
  const daten = { v: 1, ...plan, bloecke, eigene: eigene.filter((e) => benutzt.has(e.id)) };
  const bytes = new TextEncoder().encode(JSON.stringify(daten));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const zahl = (v, min, max) => Math.min(max, Math.max(min, Math.round(Number(v)) || min));
const text = (v, n) => String(v ?? '').slice(0, n);

/** Holt den Code aus einem eingefügten Link oder Nachrichtentext. */
export const linkCode = (eingabe) => String(eingabe ?? '').match(/#p=([A-Za-z0-9_-]+)/)?.[1] ?? null;

const liste = (v) => (Array.isArray(v) ? v : []);
const datum = (v) => (/^\d{4}-\d\d-\d\d$/.test(v) ? v : '');
const fokusLesen = (v) => liste(v).filter((f) => Object.hasOwn(SCHWERPUNKTE, f)).slice(0, 2);

const eigeneLesen = (v, anzahl) => liste(v).slice(0, anzahl)
  .filter((e) => /^x[a-z0-9]+$/.test(e?.id)).map((e) => ({
    id: e.id,
    block: BLOECKE.some((b) => b.art === e.block) ? e.block : 'technik',
    name: text(e.name, 80),
    f: liste(e.f).filter((f) => Object.hasOwn(SCHWERPUNKTE, f)),
    min: zahl(e.min, 4, 18), max: zahl(e.max, 4, 18), z: zahl(e.z, 0, 18), g: zahl(e.g, 0, 18),
    text: text(e.text, 600), material: text(e.material, 80),
  }));

function planLesen(d, bekannt) {
  const bloecke = liste(d?.bloecke).slice(0, 8)
    .filter((b) => BLOECKE.some((x) => x.typ === b?.typ))
    .map((b) => ({
      typ: b.typ, minuten: zahl(b.minuten, 5, 120),
      ids: liste(b.ids).filter((i) => bekannt.has(i)).slice(0, 8),
      ...(b.gespielt === true ? { gespielt: true } : {}),
    }));
  if (!bloecke.length) return null;
  return {
    datum: datum(d.datum),
    spieler: zahl(d.spieler, 4, 18), zuspieler: Math.min(zahl(d.zuspieler, 0, 18), zahl(d.spieler, 4, 18)),
    ...(d.positionen ? { positionen: Object.fromEntries(Object.keys(LEERE_POSITIONEN).map((k) => [k, zahl(d.positionen[k], 0, 18)])) } : {}),
    ...(d.dauer ? { dauer: zahl(d.dauer, DAUER.min, DAUER.max) } : {}),
    fokus: fokusLesen(d.fokus),
    bloecke,
  };
}

export const backupText = ({ plan, eigene, verlauf, bewertung }) =>
  JSON.stringify({ app: 'volleyball-trainer', v: 1, plan, eigene, verlauf, bewertung }, null, 1);

/** Liest eine Sicherungsdatei. Gibt null zurück, wenn sie unbrauchbar ist. */
export function backupLesen(inhalt) {
  try {
    const d = JSON.parse(inhalt);
    if (d.app !== 'volleyball-trainer' || d.v !== 1) return null;
    const eigene = eigeneLesen(d.eigene, 500);
    const bekannt = new Set(alleUebungen(eigene).map((e) => e.id));
    return {
      plan: d.plan ? planLesen(d.plan, bekannt) : null,
      eigene,
      verlauf: liste(d.verlauf).map((v) => ({
        datum: datum(v?.datum), spieler: zahl(v?.spieler, 4, 18), fokus: fokusLesen(v?.fokus),
        uebungen: liste(v?.uebungen).filter((i) => /^[a-z0-9]+$/.test(i)),
      })),
      bewertung: Object.fromEntries(Object.entries(d.bewertung ?? {})
        .filter(([k, w]) => /^[a-z0-9]+$/.test(k) && (w === 'gut' || w === 'weg'))),
    };
  } catch {
    return null;
  }
}

/** Prüft fremde Daten. Gibt null zurück, wenn der Link unbrauchbar ist. */
export function teilLesen(code) {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (d.v !== 1 || !Array.isArray(d.bloecke)) return null;
    const eigene = eigeneLesen(d.eigene, 20);
    const plan = planLesen(d, new Set(alleUebungen(eigene).map((e) => e.id)));
    if (!plan) return null;
    plan.bloecke.forEach((b) => delete b.gespielt);
    return { plan, eigene };
  } catch {
    return null;
  }
}

/** Nächster Montag oder Mittwoch ab morgen (Trainingstage). */
export function naechstesTraining(heute = new Date()) {
  const d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + 1);
  while (d.getDay() !== 1 && d.getDay() !== 3) d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
