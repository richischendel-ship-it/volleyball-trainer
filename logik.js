// Reine Logik ohne Browser, getestet in test.mjs.
import { BLOECKE, HOECHSTENS, SCHWERPUNKTE, UEBUNGEN, schwierigkeit } from './uebungen.js';
import { beteiligung } from './orga.js';

const ANZAHL = { warm: 3, technik: 3, spiel: 3, ende: 0 };

// Niveau der Gruppe 1 bis 5 (passt zur Schwierigkeit der Übungen); unsere Liga-Gruppe startet bei 4
export const NIVEAUS = { 1: 'Einsteiger', 2: 'Freizeit', 3: 'Fortgeschritten', 4: 'Liga', 5: 'Leistung' };
export const NIVEAU = 4;
const niveauVon = (s) => s?.niveau ?? NIVEAU;
// Leichte und schwere Übungen nach Schwierigkeit (Vorschläge in uebungen.js SCHWER): leichte kommen nur, wenn nichts Anspruchsvolleres passt
export const BASIS = UEBUNGEN.filter((e) => e.block !== 'warm' && schwierigkeit(e) <= 2).map((e) => e.id);
export const PROFI = UEBUNGEN.filter((e) => e.block !== 'warm' && schwierigkeit(e) >= 4).map((e) => e.id);
/** Namen früherer Abschlussübungen, damit alte Trainings im Verlauf lesbar bleiben. */
export const ALTE_NAMEN = { e01: 'Aufschlag-Finale', e02: 'Auslaufen und Dehnen', e03: 'Schulter- und Rumpfkraft', e04: 'Letzter Ball' };

// Vom Einfachen zum Komplexen: so werden die Technikübungen eines Blocks sortiert
const STUFEN = 'w14 s05 g05 b05 d05 n05 a03 a01 a08 a02 a07 a04 n04 n06 n01 n02 n07 n03 z01 z06 z03 z02 z04 z05 g02 g01 g03 g04 g06 b02 b01 b03 b04 d01 d07 d02 d03 d04 s04 s03 s01 s02 s06 k01 b06 d06'.split(' ');
const stufe = (id) => (STUFEN.includes(id) ? STUFEN.indexOf(id) : STUFEN.length);

// Außer beim Spielen wartet niemand: Wer nicht mitmacht, macht die Übung nicht möglich.
export const MAX_WARTEND = 0;
export const istSpiel = (ex) => ex.block === 'spiel';
// locker: Notlösung, wenn sonst zu wenige anspruchsvolle Übungen übrig bleiben (dann warten höchstens zwei)
const alleBeschaeftigt = (ex, n, locker = false) => {
  const wartend = beteiligung(ex, n)?.wartend ?? 0;
  const erlaubt = locker ? 2 : MAX_WARTEND;
  if (!(n % 2)) return istSpiel(ex) || wartend <= erlaubt;
  // Ungerade: niemand wartet, auch nicht, weil nicht genug Stationen da sind
  return wartend <= erlaubt && !(ex.stationen && Math.ceil(n / ex.stationen) > ex.g + 1);
};

// Mehr Personen heißt zu lange Pausen: Solche Übungen plant die App dann nicht (selbst wählen geht weiter)
export const zuVoll = (ex, spieler) => spieler > (HOECHSTENS[ex.id] ?? Infinity);
export const passt = (ex, s, locker = false) => s.spieler >= ex.min && s.spieler <= ex.max && s.zuspieler >= ex.z
  && !zuVoll(ex, s.spieler) && alleBeschaeftigt(ex, s.spieler, locker);

/** Einen Zähler ändern (spieler, zuspieler oder niveau). Mehr Zuspieler als Spieler gibt es nie. */
export function zaehlerAendern(stand, name, d) {
  const neu = { spieler: stand.spieler, zuspieler: stand.zuspieler, niveau: niveauVon(stand) };
  if (name === 'niveau') {
    neu.niveau = Math.min(5, Math.max(1, neu.niveau + d));
  } else if (name === 'spieler') {
    neu.spieler = Math.min(18, Math.max(4, neu.spieler + d));
    neu.zuspieler = Math.min(neu.zuspieler, neu.spieler);
  } else {
    neu.zuspieler = Math.max(0, neu.zuspieler + d);
    neu.spieler = Math.min(18, Math.max(neu.spieler, neu.zuspieler));
    neu.zuspieler = Math.min(neu.zuspieler, neu.spieler);
  }
  return neu;
}

/* ---------- Trainingsdauer ---------- */
export const DAUER = { min: 30, max: 240, schritt: 15, normal: 120 };

/** Liest "90", "90 min", "1,5 h", "2 Std", "1:30" oder "1 h 30". Zahlen bis 4 ohne Einheit sind Stunden. */
export function dauerLesen(eingabe) {
  const t = String(eingabe ?? '').trim().toLowerCase().replace(',', '.');
  let m = t.match(/^(\d+)\s*(?::|h|std\.?|stunden?)\s*(\d{1,2})\s*(?:m|min\.?|minuten)?$/);
  let min = null;
  if (m) min = +m[1] * 60 + +m[2];
  else if ((m = t.match(/^(\d+(?:\.\d+)?)\s*(h|std\.?|stunden?|m|min\.?|minuten)?$/))) {
    const stunden = m[2] ? /^(h|s)/.test(m[2]) : +m[1] <= DAUER.max / 60;
    min = +m[1] * (stunden ? 60 : 1);
  }
  if (!min) return null;
  return Math.min(DAUER.max, Math.max(DAUER.min, Math.round(min / 5) * 5));
}

export function dauerText(min) {
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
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
  for (const b of offene) { b.minuten = fuenf((b.minuten * ziel) / bisher); delete b.zeit; }
  ausgleichen(offene, ziel);
  return neu;
}

/** Wie viele Übungen in die Blockzeit passen. Lieber mehrere kurze als eine lange. */
function uebungsZahl(art, minuten) {
  if (art === 'ende') return 0;
  const je = { warm: 5, technik: 8, spiel: 12 }[art];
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
  // Anspruchsvolles bevorzugen, Leichtes nur im Notfall
  if (ex.block !== 'warm') {
    const abstand = schwierigkeit(ex, s.schwer) - niveauVon(s);
    p -= abstand < 0 ? -abstand * 50 : abstand * 25; // zu leicht stört mehr als etwas zu schwer
  }
  // Je mehr gleichzeitig mitmachen, desto besser
  p += ((beteiligung(ex, s.spieler)?.aktiv ?? s.spieler) / s.spieler) * 60;
  return p + zufall() * 12;
}

/** Passende Übungen für einen Block, beste zuerst. */
// stufe 0: nur Übungen nahe am Niveau (eins darunter bis eins darüber), alle beschäftigt. 1: dazu höchstens zwei Wartende. 2: alles, alle beschäftigt (Auswahlliste).
export function kandidaten(art, fokus, s, schon = [], zufall = Math.random, stufe = 2) {
  return alleUebungen(s.eigene)
    .filter((ex) => ex.block === art && passt(ex, s, stufe === 1) && !schon.includes(ex.id) && s.bewertung?.[ex.id] !== 'weg'
      && (stufe === 2 || ex.block === 'warm' || Math.abs(schwierigkeit(ex, s.schwer) - niveauVon(s)) <= 1))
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
// So wärmt sich die Mannschaft immer auf. Die Zahlen sind die Minuten bei 20 Minuten Aufwärmen.
export const AUFWAERMEN = { w11: 8, w12: 6, w13: 6 };
export const EINSCHLAGEN = 'w14'; // beginnt Technik 1, damit die Schulter warm wird; frei austauschbar
export const FREIES_SPIEL = 'p12'; // ab 12 Personen wird einfach 6 gegen 6 gespielt

function fuellen(typ, art, fokus, s, schon, zufall, anzahl) {
  const ids = [];
  const bf = blockFokus(typ, fokus);
  const frei = (id) => !schon.includes(id) && s.bewertung?.[id] !== 'weg';
  if (typ === 'warm') {
    const standard = Object.keys(AUFWAERMEN).filter(frei);
    if (standard.length) return standard;
  }
  if (art === 'spiel' && s.spieler >= 12 && frei(FREIES_SPIEL)) return [FREIES_SPIEL];
  const einschlagen = typ === 'technik1' && frei(EINSCHLAGEN) && passt(alleUebungen().find((ex) => ex.id === EINSCHLAGEN), s);
  if (einschlagen) { ids.push(EINSCHLAGEN); anzahl = Math.max(2, anzahl); }
  // Lieber mehrere kurze Übungen als zwei lange: erst anspruchsvoll, dann mit Wartenden, zuletzt auch leichte
  const wahl = (stufe) => {
    // Einschlagen steht nur am Anfang von Technik 1
    let liste = kandidaten(art, bf, s, [...schon, ...ids, EINSCHLAGEN], zufall, stufe);
    // In Technikblöcken nur beim Schwerpunkt bleiben, solange es dafür etwas gibt
    if (art === 'technik') {
      const treffer = liste.filter((ex) => bf.some((f) => ex.f.includes(f)));
      if (treffer.length) liste = treffer;
    }
    return liste[0];
  };
  while (ids.length < anzahl) {
    const ex = wahl(0) ?? wahl(1) ?? wahl(2);
    if (!ex) break;
    ids.push(ex.id);
  }
  if (art === 'technik') ids.sort((a, b) => stufe(a) - stufe(b));
  return ids;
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
    datum: s.datum || '', spieler: s.spieler, zuspieler: s.zuspieler, niveau: niveauVon(s),
    dauer, fokus: [...s.fokus], bloecke,
    start: startLesen(s.start) ?? START,
  };
}

/**
 * Anzahl ändern. Jeder Block merkt sich in "soll", was ursprünglich geplant war.
 * Ersetzt wird immer von dort aus und ohne Zufall: Passt es wieder, kommt es zurück.
 */
export function anpassen(plan, s) {
  const neu = { ...plan, spieler: s.spieler, zuspieler: s.zuspieler, niveau: niveauVon({ ...plan, ...s }) };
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
      let liste = [];
      for (const stufe of [0, 1, 2]) { liste = kandidaten(art, blockFokus(b.typ, plan.fokus), lage, schon, ohne, stufe); if (liste.length) break; }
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

/* ---------- Uhrzeiten ---------- */
export const START = '19:00';
export const startLesen = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null);
export function spaeter(zeit, minuten) {
  const [h, m] = zeit.split(':').map(Number);
  const g = (h * 60 + m + minuten) % 1440;
  return `${String(Math.floor(g / 60)).padStart(2, '0')}:${String(g % 60).padStart(2, '0')}`;
}
/** Von wann bis wann jeder Block läuft, in der Reihenfolge des Plans. */
export function uhrzeiten(plan) {
  let von = startLesen(plan.start) ?? START;
  return plan.bloecke.map((b) => {
    const bis = spaeter(von, b.minuten);
    const z = { von, bis };
    von = bis;
    return z;
  });
}

/* ---------- Terminliste ---------- */
export const nachDatum = (a, b) => String(a.datum).localeCompare(String(b.datum));

/** Der nächste Trainingstag, an dem noch nichts geplant ist. */
export function freierTermin(belegt, heute = new Date()) {
  let d = naechstesTraining(heute);
  while (belegt.includes(d)) d = naechstesTraining(new Date(d + 'T12:00'));
  return d;
}

/** Verlauf plus alles, was vor diesem Datum geplant ist: damit sich Planungen abwechseln. */
export function planVerlauf(verlauf, geplant, datum) {
  const davor = geplant.filter((p) => p && p.datum < datum).sort(nachDatum)
    .map((p) => ({ datum: p.datum, spieler: p.spieler, fokus: p.fokus, uebungen: p.bloecke.flatMap((b) => b.ids) }));
  return [...verlauf, ...davor];
}

/** Einen Termin öffnen. Die bisher offene Einheit wandert in die Liste. */
export function terminOeffnen(offen, termine, i) {
  const rest = termine.filter((_, k) => k !== i);
  if (offen) rest.push(offen);
  return { plan: termine[i], termine: rest.sort(nachDatum) };
}

/** Wie viele Gruppen entstehen. Bei Paaren und Dreiern wird nie eine kleiner als geplant. */
function gruppenZahl(ex, spieler) {
  let n = ex.g <= 3 ? Math.floor(spieler / ex.g) : Math.round(spieler / ex.g);
  if (Math.floor(spieler / n) < 2) n--;
  return Math.max(1, ex.stationen ? Math.min(n, ex.stationen) : n);
}

/** Was macht die übrige Person, wenn die Gruppen nicht aufgehen? */
export function restText(ex, spieler) {
  if (ex.g < 2 || spieler <= ex.g || !(spieler % ex.g)) return '';
  if (ex.g === 2) return 'Die Dreiergruppe spielt im Dreieck: reihum, jede Person ist bei jedem dritten Ball dran, niemand schaut zu.';
  if (ex.g === 3) return 'In der Vierergruppe wird nachgelaufen: Zwei teilen sich eine Position und wechseln nach jedem Ball, alle bleiben in Bewegung.';
  return 'Größere Gruppen spielen mit einer Person mehr auf dem Feld.';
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

/** Minuten je Übung: selbst eingestellte bleiben, der Rest des Blocks wird gleich verteilt. */
export function zeiten(block) {
  const n = block.ids.length;
  if (!n) return [];
  const fest = block.ids.map((id) => block.zeit?.[id]);
  const offen = fest.filter((v) => !v).length;
  const rest = block.minuten - fest.reduce((a, v) => a + (v || 0), 0);
  const gewicht = (id) => AUFWAERMEN[id] ?? 1;
  // Ganze Minuten nach Gewicht, jede Übung mindestens eine
  const teilen = (summe, ids) => {
    const alle = ids.reduce((a, id) => a + gewicht(id), 0);
    const genau = ids.map((id) => 1 + ((summe - ids.length) * gewicht(id)) / alle);
    const aus = genau.map(Math.floor);
    const reihe = genau.map((v, i) => i).sort((a, b) => (genau[b] - aus[b]) - (genau[a] - aus[a]) || a - b);
    for (let k = 0, fehlt = summe - aus.reduce((a, b) => a + b, 0); k < fehlt; k++) aus[reihe[k]]++;
    return aus;
  };
  if (offen && rest >= offen) { const t = teilen(rest, block.ids.filter((_, i) => !fest[i])); let i = 0; return fest.map((v) => v || t[i++]); }
  if (!offen && !rest) return fest;
  return teilen(block.minuten, block.ids);
}

/** Eine Übung länger oder kürzer machen, der Block wächst oder schrumpft mit. */
export function zeitAendern(block, i, d) {
  const z = zeiten(block);
  z[i] = Math.min(60, Math.max(1, z[i] + d));
  block.zeit = Object.fromEntries(block.ids.map((id, k) => [id, z[k]]));
  block.minuten = z.reduce((a, b) => a + b, 0);
}

/** Welche Übung ist dran, wann wird gewechselt? minuten = Liste je Übung, rest = Restzeit in ms. */
export function abschnitt(minuten, rest) {
  if (minuten.length < 2) return { i: 0, wechsel: null };
  const vorbei = Math.max(0, minuten.reduce((a, b) => a + b, 0) * 60000 - rest);
  let bis = 0;
  for (let i = 0; i < minuten.length - 1; i++) {
    bis += minuten[i] * 60000;
    if (vorbei < bis) return { i, wechsel: bis - vorbei };
  }
  return { i: minuten.length - 1, wechsel: null };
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
  const bloecke = plan.bloecke.map(({ typ, minuten, ids, zeit }) => ({ typ, minuten, ids, ...(zeit && { zeit }) }));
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
      typ: b.typ, minuten: zahl(b.minuten, 1, 120),
      ids: liste(b.ids).filter((i) => bekannt.has(i)).slice(0, 8),
      ...(b.zeit ? { zeit: Object.fromEntries(Object.entries(b.zeit).filter(([i]) => bekannt.has(i)).map(([i, m]) => [i, zahl(m, 1, 60)])) } : {}),
      ...(b.gespielt === true ? { gespielt: true } : {}),
    }));
  if (!bloecke.length) return null;
  return {
    datum: datum(d.datum),
    spieler: zahl(d.spieler, 4, 18), zuspieler: Math.min(zahl(d.zuspieler, 0, 18), zahl(d.spieler, 4, 18)),
    ...(d.niveau ? { niveau: zahl(d.niveau, 1, 5) } : {}),
    ...(d.dauer ? { dauer: zahl(d.dauer, DAUER.min, DAUER.max) } : {}),
    ...(startLesen(d.start) ? { start: d.start } : {}),
    fokus: fokusLesen(d.fokus),
    bloecke,
  };
}

export const backupText = ({ plan, termine = [], eigene, verlauf, bewertung, schwer }) =>
  JSON.stringify({ app: 'volleyball-trainer', v: 1, plan, termine, eigene, verlauf, bewertung, schwer }, null, 1);

/** Liest eine Sicherungsdatei. Gibt null zurück, wenn sie unbrauchbar ist. */
export function backupLesen(inhalt) {
  try {
    const d = JSON.parse(inhalt);
    if (d.app !== 'volleyball-trainer' || d.v !== 1) return null;
    const eigene = eigeneLesen(d.eigene, 500);
    const bekannt = new Set(alleUebungen(eigene).map((e) => e.id));
    return {
      plan: d.plan ? planLesen(d.plan, bekannt) : null,
      termine: liste(d.termine).map((t) => planLesen(t, bekannt)).filter(Boolean),
      eigene,
      verlauf: liste(d.verlauf).map((v) => ({
        datum: datum(v?.datum), spieler: zahl(v?.spieler, 4, 18), fokus: fokusLesen(v?.fokus),
        uebungen: liste(v?.uebungen).filter((i) => /^[a-z0-9]+$/.test(i)),
      })),
      schwer: Object.fromEntries(Object.entries(d.schwer ?? {}).filter(([k, v]) => /^[a-z0-9]+$/.test(k) && v >= 1 && v <= 5).map(([k, v]) => [k, Math.round(v)])),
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
