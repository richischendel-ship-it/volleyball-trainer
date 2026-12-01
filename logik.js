// Reine Logik ohne Browser, getestet in test.mjs.
import { BLOECKE, SCHWERPUNKTE, UEBUNGEN } from './uebungen.js';
import { beteiligung } from './orga.js';

const ANZAHL = { warm: 2, technik: 2, spiel: 2, ende: 1 };

export const passt = (ex, s) => s.spieler >= ex.min && s.spieler <= ex.max && s.zuspieler >= ex.z;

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

function fuellen(typ, art, fokus, s, schon, zufall, anzahl) {
  const ids = [];
  const bf = blockFokus(typ, fokus);
  // Aufwärmen beginnt immer allgemein
  if (typ === 'warm' && !schon.includes('w01') && s.bewertung?.w01 !== 'weg') ids.push('w01');
  while (ids.length < anzahl) {
    let liste = kandidaten(art, bf, s, [...schon, ...ids], zufall);
    // In Technikblöcken nur beim Schwerpunkt bleiben, solange es dafür etwas gibt
    if (art === 'technik') {
      const treffer = liste.filter((ex) => bf.some((f) => ex.f.includes(f)));
      if (treffer.length) liste = treffer;
      else if (ids.length) break;
    }
    if (!liste.length) break;
    ids.push(liste[0].id);
  }
  return ids;
}

// Vor Aufschlag und Angriff müssen die Schultern mit Ball warm sein
export const SCHULTER = ['w02', 'w03'];

function schulterSichern(bloecke, s, zufall) {
  const warm = bloecke.find((b) => b.typ === 'warm');
  if (!warm || warm.ids.some((id) => SCHULTER.includes(id))) return;
  const karte = new Map(alleUebungen(s.eigene).map((ex) => [ex.id, ex]));
  const technik = bloecke.filter((b) => b.typ.startsWith('technik')).flatMap((b) => b.ids.flatMap((id) => karte.get(id).f));
  if (![...s.fokus, ...technik].some((f) => f === 'aufschlag' || f === 'angriff')) return;
  const wahl = kandidaten('warm', s.fokus, s, warm.ids, zufall).find((ex) => SCHULTER.includes(ex.id));
  if (!wahl) return;
  if (warm.ids.length < ANZAHL.warm) warm.ids.push(wahl.id);
  else warm.ids[warm.ids.length - 1] = wahl.id;
}

export function planen(s, zufall = Math.random) {
  const schon = [];
  const bloecke = BLOECKE.map((b) => {
    const ids = fuellen(b.typ, b.art, s.fokus, s, schon, zufall, ANZAHL[b.art]);
    schon.push(...ids);
    return { typ: b.typ, minuten: b.minuten, ids };
  });
  schulterSichern(bloecke, s, zufall);
  return { datum: s.datum || '', spieler: s.spieler, zuspieler: s.zuspieler, fokus: [...s.fokus], bloecke };
}

/**
 * Anzahl ändern. Jeder Block merkt sich in "soll", was ursprünglich geplant war.
 * Ersetzt wird immer von dort aus und ohne Zufall: Passt es wieder, kommt es zurück.
 */
export function anpassen(plan, s) {
  const neu = { ...plan, spieler: s.spieler, zuspieler: s.zuspieler };
  const karte = new Map(alleUebungen(s.eigene).map((ex) => [ex.id, ex]));
  const bleibt = (id) => karte.has(id) && passt(karte.get(id), neu);
  const lage = { ...s, ...neu };
  const ohne = () => 0;
  const schon = plan.bloecke.flatMap((b) => b.soll ?? b.ids).filter(bleibt);
  neu.bloecke = plan.bloecke.map((b) => {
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

export function gruppenText(ex, spieler) {
  if (!ex.g) return `Alle ${spieler} zusammen`;
  if (spieler <= ex.g) return `Eine Gruppe mit ${spieler}`;
  let n = Math.round(spieler / ex.g);
  if (Math.floor(spieler / n) < 2) n--;
  const klein = Math.floor(spieler / n);
  const mehr = spieler % n;
  if (!mehr) return `${n} × ${klein} Personen`;
  return `${n - mehr} × ${klein} und ${mehr} × ${klein + 1} Personen`;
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

/** Prüft fremde Daten. Gibt null zurück, wenn der Link unbrauchbar ist. */
export function teilLesen(code) {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (d.v !== 1 || !Array.isArray(d.bloecke)) return null;
    const eigene = (d.eigene || []).slice(0, 20).filter((e) => /^x[a-z0-9]+$/.test(e.id)).map((e) => ({
      id: e.id,
      block: BLOECKE.some((b) => b.art === e.block) ? e.block : 'technik',
      name: text(e.name, 80),
      f: (e.f || []).filter((f) => Object.hasOwn(SCHWERPUNKTE, f)),
      min: zahl(e.min, 4, 18), max: zahl(e.max, 4, 18), z: zahl(e.z, 0, 3), g: zahl(e.g, 0, 18),
      text: text(e.text, 600), material: text(e.material, 80),
    }));
    const bekannt = new Set(alleUebungen(eigene).map((e) => e.id));
    const bloecke = d.bloecke.slice(0, 8)
      .filter((b) => BLOECKE.some((x) => x.typ === b.typ))
      .map((b) => ({ typ: b.typ, minuten: zahl(b.minuten, 5, 120), ids: (b.ids || []).filter((i) => bekannt.has(i)).slice(0, 8) }));
    if (!bloecke.length) return null;
    return {
      plan: {
        datum: /^\d{4}-\d\d-\d\d$/.test(d.datum) ? d.datum : '',
        spieler: zahl(d.spieler, 4, 18), zuspieler: zahl(d.zuspieler, 0, 3),
        fokus: (d.fokus || []).filter((f) => Object.hasOwn(SCHWERPUNKTE, f)).slice(0, 2),
        bloecke,
      },
      eigene,
    };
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
