import { BLOECKE, SCHWERPUNKTE, DETAILS, ANSAGE, HOECHSTENS, schwierigkeit } from './uebungen.js';
import * as L from './logik.js';
import { POSITIONEN, ROLLEN } from './rollen.js';
import { zeichne3d, schrittSekunden } from './drei_d.js';
import { szene3d } from './szenen3d.js';
import { nurZuwerfer } from './verteilen3d.js';
import { ORTE, NEBENSTATION, beteiligung } from './orga.js';
import { ANIMATIONEN } from './animationen.js';
import { TECHNIKEN as ANGRIFF } from './technik-angriff.js';
import { TECHNIKEN as ABWEHR } from './technik-abwehr.js';

const KEY = 'volleyball-trainer';
const leer = { plan: null, termine: [], eigene: [], verlauf: [], bewertung: {}, schwer: {}, timer: null };
let st = { ...leer };
try { st = { ...leer, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
// Frühere Abschlussübungen gibt es nicht mehr: der letzte Block ist nur Ausdehnen und Abbauen
for (const b of st.plan?.bloecke ?? []) if (b.typ === 'ende') b.ids = b.ids.filter((id) => !L.ALTE_NAMEN[id]);
const speichern = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { alert('Speichern auf diesem Gerät klappt nicht.'); } };

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const karte = (extra = []) => new Map(L.alleUebungen([...st.eigene, ...extra]).map((e) => [e.id, e]));
const info = (typ) => BLOECKE.find((b) => b.typ === typ);
const datumText = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }) : '');
const fokusText = (f) => f.map((x) => SCHWERPUNKTE[x]).join(' + ') || 'frei';

let seite = 'plan'; // plan | planen | uebungen | verlauf | einstellungen
let modus = null; // null | neu | planen | beenden | form
const imFormular = () => modus === 'neu' || modus === 'planen';
let wahl = null; // { typ, i } offene Auswahlliste (i = null: hinzufügen)
let entwurf = null;
let bearbeiten = null;
let urteil = {};
let gespielt = new Set(); // Blöcke, die beim Bewerten angehakt sind
let geteilt = null;
const offen = new Set();

const bedingung = (p) => ({ ...p, verlauf: st.verlauf, bewertung: st.bewertung, schwer: st.schwer, eigene: st.eigene });
const stufeText = (ex) => { const n = schwierigkeit(ex, st.schwer); return `${'●'.repeat(n)}${'○'.repeat(5 - n)}`; };

function neuerEntwurf(datum = L.naechstesTraining()) {
  const p = st.plan;
  const letzte = p ?? st.letzte ?? {};
  entwurf = {
    datum, start: letzte.start ?? L.START, spieler: letzte.spieler ?? 12, zuspieler: letzte.zuspieler ?? 2,
    dauer: letzte.dauer ?? L.DAUER.normal, niveau: letzte.niveau ?? L.NIVEAU,
    fokus: L.fokusVorschlag(L.planVerlauf(st.verlauf, [st.plan, ...st.termine], datum)),
  };
}

const zaehler = (name, wert, label) => `<div class="zaehler"><span>${label}</span><div>
  <button data-a="zahl" data-n="${name}" data-d="-1" aria-label="${label} weniger">−</button><b>${wert}</b>
  <button data-a="zahl" data-n="${name}" data-d="1" aria-label="${label} mehr">+</button></div></div>`;

// Zähler für Spieler, Zuspieler und Dauer
const mannschaft = (s) => zaehler('zuspieler', s.zuspieler, 'Zuspieler');
const dauerZaehler = (s) => `${zaehler('dauer', L.dauerText(s.dauer ?? L.DAUER.normal), 'Dauer')}
  <input id="dauerregler" class="regler" type="range" min="${L.DAUER.min}" max="${L.DAUER.max}" step="5" value="${s.dauer ?? L.DAUER.normal}" aria-label="Dauer ziehen">
  <label class="dauerfeld">Dauer eintippen (z. B. 90, 1:30 oder 1,5 h)
  <input id="dauer" type="text" autocomplete="off" value="${s.dauer ?? L.DAUER.normal}"></label>`;

function formNeu() {
  const e = entwurf;
  const planen = modus === 'planen';
  const naechster = !planen && !st.plan ? st.termine.findIndex((t) => t.datum >= new Date().toLocaleDateString('sv')) : -1;
  return `${naechster >= 0 ? `<section class="karte"><h3>Geplant: ${datumText(st.termine[naechster].datum)} · ${esc(fokusText(st.termine[naechster].fokus))}</h3>
    <button class="haupt" data-a="terminauf" data-i="${naechster}">Geplantes Training öffnen</button></section>` : ''}<section class="karte">
    <h2>${planen ? 'Training planen' : 'Neue Einheit'}</h2>
    <label>Datum <input type="date" id="datum" value="${esc(e.datum)}"></label>
    <label>Beginn <input type="time" id="startzeit" value="${esc(e.start)}"></label>
    ${dauerZaehler(e)}${zaehler('spieler', e.spieler, 'Spieler')}${zaehler('niveau', L.NIVEAUS[e.niveau ?? L.NIVEAU], 'Niveau')}
    ${mannschaft(e)}
    <p class="klein">Schwerpunkt (1 bis 2), vorausgewählt ist, was am längsten nicht dran war:</p>
    <div class="chips">${Object.entries(SCHWERPUNKTE).map(([k, n]) =>
      `<button data-a="fokus" data-f="${k}" class="chip ${e.fokus.includes(k) ? 'an' : ''}" aria-pressed="${e.fokus.includes(k)}">${n}${e.fokus.indexOf(k) >= 0 ? ` ${e.fokus.indexOf(k) + 1}` : ''}</button>`).join('')}</div>
    <button class="haupt" data-a="bauen" ${e.fokus.length ? '' : 'disabled'}>${planen ? 'Termin speichern' : 'Einheit bauen'}</button>
    ${planen || st.plan ? '<button data-a="abbrechen">Abbrechen</button>' : ''}
  </section>${planen ? '' : linkFeld}`;
}

// Es läuft immer nur eine Animation
let film = null; // { k, szene, t, pause }
let bild = 0;

// Technik-Schule: einzelne Bewegungen in Nahaufnahme
const TECHNIK = new Map([...ANGRIFF, ...ABWEHR].map((t) => [t.id, t]));
const besetzung = () => ({ zuspieler: st.plan?.zuspieler ?? 2, positionen: {} });

/** Neue Animation: Übung mit n Anwesenden oder eine Technik. */
function neuerFilm(k, id, n, halt) {
  const szene = TECHNIK.get(id)?.szene ?? szene3d(id, n, besetzung());
  const winkel = szene.kamera?.winkel ?? (id === 'w11' ? 0.15 : szene.voll ? 0.35 : 0.75);
  return { k, id, n, szene, t: 0, halt, pause: false, winkel };
}

function orgaHtml(ex, n) {
  const b = beteiligung(ex, n);
  const rest = L.restText(ex, n);
  const restHtml = rest ? `<p class="orga">${rest}</p>` : '';
  if (!b) return `<p class="klein">${esc(L.gruppenText(ex, n))}</p>${restHtml}`;
  if (!b.info) {
    return `<p class="orga"><b>Alle ${n} dabei:</b> ${esc(L.gruppenText(ex, n))}${L.stationenKnapp(ex, n) ? `. Mehr als ${ex.stationen} Stationen haben keinen Platz, in den Gruppen abwechseln.` : ''}</p>${restHtml}`;
  }
  return `<p class="orga"><b>${b.wartend ? `${b.aktiv} aktiv, ${b.wartend} warten` : `Alle ${n} aktiv`}:</b> ${esc(b.info.rollen)}</p>
    ${b.wartend ? `<p class="orga wartet"><b>Warten · ${ORTE[b.info.ort].text}:</b> ${esc(b.info.warten)}${b.wartend >= 4 && ex.block !== 'warm' && !b.info.neben ? ` ${NEBENSTATION}` : ''}</p>` : ''}`;
}

function film3dHtml(ex, n) {
  const figuren = Object.keys(film.szene.bilder[0]?.spieler ?? {}).length;
  return `<canvas class="feld3d" width="720" height="900" role="img" aria-label="3D-Animation: ${esc(ex.name)}"></canvas>
    <p class="klein">S Setter, A Außen, M Mitte, D Dia, L Libero, T Zuwerfer. Wischen dreht, Tippen hält an.${n && figuren > n ? ` Diese Übung braucht mindestens ${figuren} Personen.` : ''}</p>
    <div class="reihe"><button data-a="zeitlupe" class="${st.zeitlupe ? 'an' : ''}" aria-pressed="${!!st.zeitlupe}">Zeitlupe</button><button data-a="vonvorn">Von vorn</button></div>`;
}

// Wer steht beim Start wo
function startHtml(ex) {
  const rollen = Object.values(ROLLEN[ex.id] ?? {});
  if (!rollen.length) return '';
  return `<p class="start-info"><b>Startaufstellung:</b> ${Object.entries(POSITIONEN).filter(([k]) => rollen.includes(k)).map(([k, name]) => `<span><i>${k === 'Z' ? 'S' : k}</i> ${k === 'Z' ? 'Setter' : name}</span>`).join(' ')}</p>`;
}

function filmHtml(ex, k, n) {
  if (!ANIMATIONEN[ex.id]) return '';
  const an = film?.k === k;
  return `${startHtml(ex)}<button class="film" data-a="film" data-k="${k}" data-id="${ex.id}" data-n="${n}" aria-expanded="${an}">${an ? '■ Animation schließen' : '▶ Animation zeigen'}</button>
    ${an ? film3dHtml(ex, n) : ''}`;
}

// Über den Köpfen schwebt der Buchstabe der Position
function schilder(f) {
  const namen = { ...ROLLEN[f.id], ...f.szene.rollen };
  if (f.id === 'b03') namen.a ??= 'A';
  for (const k of Object.keys(f.szene.bilder[0]?.spieler ?? {})) if (!namen[k] && nurZuwerfer(f.szene, k)) namen[k] = 'T';
  return Object.fromEntries(Object.entries(namen).map(([k, v]) => [k, v === 'Z' ? 'S' : v]));
}

function abspielen() {
  cancelAnimationFrame(bild);
  if (!film) return;
  if (!$('.feld3d')) { film = null; return; }
  let vorher = performance.now();
  const schritt = (jetzt) => {
    const el = $('.feld3d');
    if (!el || !film) return;
    const dauer = Math.max(0, jetzt - vorher);
    // Die Startaufstellung steht kurz still, bevor es losgeht
    if (!film.pause) { if (film.halt > 0) film.halt -= dauer; else film.t += (dauer / (1000 * schrittSekunden(film.szene, film.t))) * (st.zeitlupe ? 0.4 : 1); }
    vorher = jetzt;
    zeichne3d(el, film.szene, film.t, film.winkel, null, schilder(film));
    bild = requestAnimationFrame(schritt);
  };
  bild = requestAnimationFrame(schritt);
}

// Ausführliche Erklärung: Ablauf, worauf achten, Wechsel
function detailHtml(ex) {
  const a = DETAILS[ex.id];
  const liste = (x) => x.map((t) => `<li>${esc(t)}</li>`).join('');
  return a ? `<h4>Ablauf</h4><ol>${liste(a.ablauf)}</ol><h4>Darauf achten</h4><ul>${liste(a.achten)}</ul><h4>Wechsel</h4><p>${esc(a.wechsel)}</p>` : '';
}

function uebungHtml(ex, spieler, k) {
  return `${filmHtml(ex, k, spieler)}<p>${esc(ex.text)}</p>${ex.achtung ? `<p class="achtung"><b>Achtung:</b> ${esc(ex.achtung)}</p>` : ''}${orgaHtml(ex, spieler)}${ex.material ? `<p class="klein">Material: ${esc(ex.material)}</p>` : ''}${detailHtml(ex)}`;
}

const suchfeld = '<input type="search" class="suche" placeholder="Suchen: Name oder Schwerpunkt" aria-label="Übungen durchsuchen" autocomplete="off">';
const suchtext = (ex) => esc(`${ex.name} ${ex.f.map((f) => SCHWERPUNKTE[f]).join(' ')}`.toLowerCase());

function auswahlHtml(b) {
  const p = st.plan;
  const schon = p.bloecke.flatMap((x) => x.ids);
  const liste = L.kandidaten(info(b.typ).art, L.blockFokus(b.typ, p.fokus), bedingung(p), schon, () => 0);
  return `<div class="auswahl suchbereich">${liste.length > 6 ? suchfeld : ''}${liste.map((ex) =>
    `<button data-a="nehmen" data-id="${ex.id}" data-text="${suchtext(ex)}"><b>${esc(ex.name)}</b><span>${ex.f.map((f) => SCHWERPUNKTE[f]).join(', ') || 'allgemein'}</span></button>`).join('')
    || '<p class="klein">Keine weitere passende Übung.</p>'}<button data-a="zu">Schließen</button></div>`;
}

/* ---------- Laufendes Training: oben die Animation, darunter der Timer ---------- */
let planZeigen = false; // während des Trainings zum Plan gewechselt
let gezeigt = null; // Übung, die in der Live-Ansicht gerade zu sehen ist
const liveAn = () => !!st.timer && !!st.plan?.bloecke.some((b) => b.typ === st.timer.typ) && !planZeigen && seite === 'plan' && !modus && !geteilt;

// Rest der Zeit für die Übungsfolge: Mit "Weiter" vorgezogene Zeit zählt als vorbei
const uebungsRest = (t, rest = L.timerRest(t.t, Date.now())) => rest - (t.vor ?? 0);

function liveUebung() {
  const b = st.plan.bloecke.find((x) => x.typ === st.timer.typ);
  const i = L.abschnitt(L.zeiten(b), uebungsRest(st.timer)).i;
  return { b, i, id: b.ids[i] ?? null, k: `live/${b.typ}/${b.ids[i] ?? ''}` };
}

/** Was kommt nach der laufenden Übung? Nächste im Block, sonst der nächste Block. */
function naechstes() {
  const { b, i } = liveUebung();
  const rest = L.timerRest(st.timer.t, Date.now());
  const imBlock = rest > 0 && b.ids[i + 1];
  if (imBlock) return { typ: b.typ, id: imBlock, block: false };
  const nach = st.plan.bloecke[st.plan.bloecke.indexOf(b) + 1];
  return nach ? { typ: nach.typ, id: nach.ids[0] ?? null, block: true } : null;
}

const ENDE_TEXT = 'Gemeinsam ausdehnen (Schultern, Hüfte, Oberschenkel, Waden), kurze Runde „Was lief gut?“, dann abbauen.';

// Die Ansage: in zehn Sekunden lesen, ansagen, dann zuschauen
function ansageHtml(ex, n) {
  const e = ANSAGE[ex.id];
  const a = e?.viele && n >= e.viele.ab ? { ...e, ...e.viele } : e;
  const punkte = (x) => x.map((t) => `<li>${esc(t)}</li>`).join('');
  return `<div class="ansage">${a ? `<p class="aufbau">${esc(a.aufbau)}</p><ol>${punkte(a.ablauf)}</ol>
    <div class="kontrolle"><h3>Beim Zuschauen</h3><ul>${punkte(a.achten)}</ul></div>` : `<p class="aufbau">${esc(ex.text)}</p>`}
    ${ex.achtung ? `<p class="achtung"><b>Achtung:</b> ${esc(ex.achtung)}</p>` : ''}
    ${L.zuVoll(ex, n) ? `<p class="achtung"><b>Zu voll:</b> Ab ${HOECHSTENS[ex.id] + 1} Personen wird hier lange gewartet.</p>` : ''}</div>`;
}

function vorschauHtml() {
  const w = naechstes();
  if (!w) return '';
  const ex = w.id ? karte().get(w.id) : null;
  const k = 'live/vorschau';
  return `<details class="vorschau" data-k="${k}" ${offen.has(k) ? 'open' : ''}><summary>Als Nächstes: <b>${esc(ex?.name ?? info(w.typ).name)}</b></summary>
    ${ex ? ansageHtml(ex, st.plan.spieler) : `<p>${ENDE_TEXT}</p>`}</details>`;
}

function liveHtml() {
  const { b, i, id, k } = liveUebung();
  const ex = id ? karte().get(id) : null;
  const n = st.plan.spieler;
  gezeigt = k;
  const mitBild = !!ex && !!ANIMATIONEN[ex.id];
  if (!mitBild) film = null;
  else if (film?.k !== k || film.n !== n) film = neuerFilm(k, ex.id, n, 1500);
  const mehr = 'live/mehr';
  return `<section class="live" data-typ="${b.typ}">
    <div class="livekopf"><div><p class="klein">${info(b.typ).name}${b.ids.length > 1 ? ` · Übung ${i + 1} von ${b.ids.length}` : ''}</p><h2>${esc(ex?.name ?? info(b.typ).name)}</h2></div><button data-a="planzeigen">Zum Plan</button></div>
    ${ex ? ansageHtml(ex, n) : `<p class="livetext">${ENDE_TEXT}</p>`}
    ${mitBild ? `<canvas class="feld3d" width="720" height="900" role="img" aria-label="3D-Animation: ${esc(ex.name)}"></canvas>
    <div class="reihe"><button data-a="zeitlupe" class="${st.zeitlupe ? 'an' : ''}" aria-pressed="${!!st.zeitlupe}">Zeitlupe</button><button data-a="vonvorn">Von vorn</button></div>` : ''}
    ${vorschauHtml()}
    ${ex ? `<details class="erklaerung" data-k="${mehr}" ${offen.has(mehr) ? 'open' : ''}><summary>Ausführliche Erklärung</summary><p>${esc(ex.text)}</p>${orgaHtml(ex, n)}${detailHtml(ex)}</details>` : ''}
  </section>`;
}

/** Die Zeichenfläche füllt den Platz zwischen Überschrift und Timer. */
function liveGroesse() {
  const el = $('.live .feld3d');
  if (!el) return;
  const breit = el.parentElement.clientWidth;
  // Über dem Bild steht die Ansage: Das Bild bekommt gut die Hälfte des Platzes über dem Timer
  const frei = innerHeight - $('#timer').offsetHeight;
  const hoch = Math.round(Math.max(240, Math.min(frei * 0.65, breit * 1.15)));
  const mass = 720 / Math.min(breit, hoch);
  el.style.height = `${hoch}px`;
  el.width = Math.round(breit * mass);
  el.height = Math.round(hoch * mass);
}
addEventListener('resize', () => liveGroesse());

// Ein großer Knopf startet das Training oder macht beim nächsten offenen Block weiter
function losHtml(p) {
  const b = p.bloecke.find((x) => !x.gespielt);
  const loeschen = '<button class="neustart" data-a="loeschen">Neues Training starten</button>';
  if (st.timer) return `<button class="haupt losgehts" data-a="animation">▶ Zur Animation</button>${loeschen}`;
  if (!b) return loeschen;
  const weiter = p.bloecke.some((x) => x.gespielt);
  return `<button class="haupt losgehts" data-a="los" data-t="${b.typ}">▶ ${weiter ? 'Weiter mit' : 'Training starten:'} ${info(b.typ).name}</button>${loeschen}`;
}

function planHtml() {
  const p = st.plan;
  const m = karte();
  const gesamt = p.bloecke.reduce((n, b) => n + b.minuten, 0);
  const fehlen = BLOECKE.filter((x) => !p.bloecke.some((b) => b.typ === x.typ));
  return `<section class="kopf">
    <h2>${datumText(p.datum)} · ${esc(fokusText(p.fokus))}</h2>
    ${losHtml(p)}
    <label>Beginn <input type="time" id="startzeit" value="${esc(p.start ?? L.START)}"></label>
    <p class="klein">Ende um ${L.uhrzeiten(p).at(-1)?.bis} Uhr</p>
    ${zaehler('spieler', p.spieler, 'Spieler')}
    ${zaehler('niveau', L.NIVEAUS[p.niveau ?? L.NIVEAU], 'Niveau')}
    ${mannschaft(p)}
    ${dauerZaehler(p)}
    <p class="klein">Blöcke zusammen: ${L.dauerText(gesamt)} (${gesamt} Minuten)</p>
    <button data-a="testton">Testton</button>
    <p class="klein">Beim Training: Ton laut, Bildschirm anlassen. Bei gesperrtem Handy kommt kein Alarm.</p>
  </section>
  ${p.bloecke.map((b, bi) => {
    const art = info(b.typ).art;
    const f = L.blockFokus(b.typ, p.fokus);
    const daneben = art === 'technik' && !b.ids.some((id) => m.get(id)?.f.some((x) => f.includes(x)));
    return `<section class="karte" data-typ="${b.typ}">
      <header><h3>${info(b.typ).name}${b.gespielt ? ' ✓' : ''}<span class="uhrzeit">${L.uhrzeiten(p)[bi].von}–${L.uhrzeiten(p)[bi].bis} Uhr</span></h3>${st.timer?.typ === b.typ ? `<button class="start" disabled>Läuft · ${b.minuten} Min</button>` : `<button class="start" data-a="timer">▶ Start · ${b.minuten} Min</button>`}</header>
      ${daneben ? `<p class="hinweis">Zu ${esc(fokusText(f))} passt bei dieser Anzahl nichts. Ersatz:</p>` : ''}
      ${art === 'ende' && !b.ids.length ? '<p>Gemeinsam ausdehnen (Schultern, Hüfte, Oberschenkel, Waden), kurze Runde „Was lief gut?“, dann abbauen.</p>' : ''}
      ${b.ids.map((id, i) => {
        const ex = m.get(id);
        if (!ex) return '';
        const k = `${b.typ}/${id}`;
        return `<details data-k="${k}" ${offen.has(k) ? 'open' : ''}><summary>${esc(ex.name)} <span class="stufe" title="Schwierigkeit ${schwierigkeit(ex, st.schwer)} von 5">${stufeText(ex)}</span> <small>${L.zeiten(b)[i]} Min · bis ${L.spaeter(L.uhrzeiten(p)[bi].von, L.zeiten(b).slice(0, i + 1).reduce((a, c) => a + c, 0))}</small></summary>
          <div class="zeitwahl"><span>Dauer dieser Übung</span><button data-a="uzeit" data-i="${i}" data-d="-1" aria-label="Übung eine Minute kürzer">−</button><b>${L.zeiten(b)[i]} Min</b><button data-a="uzeit" data-i="${i}" data-d="1" aria-label="Übung eine Minute länger">+</button></div>
          ${uebungHtml(ex, p.spieler, k)}
          <div class="reihe"><button data-a="tauschen" data-i="${i}">Tauschen</button><button data-a="raus" data-i="${i}">Entfernen</button></div>
        </details>${wahl && wahl.typ === b.typ && wahl.i === i ? auswahlHtml(b) : ''}`;
      }).join('')}
      ${wahl && wahl.typ === b.typ && wahl.i === null ? auswahlHtml(b) : ''}
      <div class="reihe werkzeug">
        <button data-a="min" data-d="-5">−5 Min</button><button data-a="min" data-d="5">+5 Min</button>
        ${art === 'ende' ? '' : '<button data-a="dazu">+ Übung</button>'}
        <button data-a="hoch" aria-label="Block nach oben" ${bi ? '' : 'disabled'}>↑</button>
        <button data-a="weg" aria-label="Block streichen">✕</button>
      </div>
    </section>`;
  }).join('')}
  ${fehlen.length ? `<div class="reihe">${fehlen.map((x) => `<button data-a="blockdazu" data-t="${x.typ}">+ ${x.name}</button>`).join('')}</div>` : ''}
  <button class="haupt" data-a="beenden">Training beenden und bewerten</button>
  <div class="reihe"><button data-a="teilen">Einheit teilen</button><button data-a="loeschen">Neues Training starten</button></div>
  ${linkFeld}`;
}

const linkFeld = `<details class="karte linkfeld"><summary>Geteilten Link einfügen</summary>
  <label>Link <input id="link" type="url" inputmode="url" autocomplete="off" placeholder="https://…#p=…"></label>
  <button data-a="linkoeffnen">Einheit öffnen</button></details>`;

function beendenHtml() {
  const m = karte();
  return `<section class="karte"><h2>Wie war’s?</h2><p class="klein">Haken weg bei Blöcken, die ausgefallen sind. Bewerten ist freiwillig, "Nicht mehr" wird nie wieder eingeplant.</p>
    ${st.plan.bloecke.filter((b) => b.ids.length).map((b) => `<label class="haken block"><input type="checkbox" data-gespielt="${b.typ}" ${gespielt.has(b.typ) ? 'checked' : ''}> ${info(b.typ).name} gespielt</label>
    ${b.ids.map((id) => `<div class="urteil"><span>${esc(m.get(id)?.name)}</span>
      <button data-a="urteil" data-id="${id}" data-w="gut" class="${urteil[id] === 'gut' ? 'an' : ''}">Gut</button>
      <button data-a="urteil" data-id="${id}" data-w="weg" class="${urteil[id] === 'weg' ? 'an' : ''}">Nicht mehr</button></div>`).join('')}`).join('')}
    <button class="haupt" data-a="fertig">Speichern</button><button data-a="abbrechen">Abbrechen</button></section>`;
}

function technikHtml() {
  return `<div class="gruppe"><h2>Technik-Schule</h2>${[...TECHNIK.values()].map((t) => {
    const k = `t/${t.id}`;
    return `<details data-text="${esc(`${t.name} technik`.toLowerCase())}" data-k="${k}" ${offen.has(k) ? 'open' : ''}><summary>${esc(t.name)}</summary>
      <button class="film" data-a="film" data-k="${k}" data-id="${t.id}" aria-expanded="${film?.k === k}">${film?.k === k ? '■ Animation schließen' : '▶ Animation zeigen'}</button>
      ${film?.k === k ? film3dHtml(t) : ''}<p>${esc(t.text)}</p><h4>Darauf achten</h4><ul>${t.punkte.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  }).join('')}</div>`;
}

function uebungenHtml() {
  const arten = { warm: 'Aufwärmen', technik: 'Technik und Taktik', spiel: 'Spielformen' };
  const alle = L.alleUebungen(st.eigene);
  return `<div class="suchbereich"><button class="haupt" data-a="form">+ Eigene Übung</button>${suchfeld}
  ${technikHtml()}${Object.entries(arten).map(([a, name]) => `<div class="gruppe"><h2>${name}</h2>${alle.filter((e) => e.block === a).map((e) => {
    const w = st.bewertung[e.id];
    return `<details data-text="${suchtext(e)}" data-k="u/${e.id}" ${offen.has('u/' + e.id) ? 'open' : ''} class="${w === 'weg' ? 'aus' : ''}"><summary>${esc(e.name)} <span class="stufe" title="Schwierigkeit ${schwierigkeit(e, st.schwer)} von 5">${stufeText(e)}</span> ${w === 'gut' ? '👍' : ''}${w === 'weg' ? '(nicht mehr)' : ''}</summary>
      ${uebungHtml(e, st.plan?.spieler ?? 12, 'u/' + e.id)}<p class="klein">${e.min}–${e.max} Spieler · Zuspieler ab ${e.z}</p>
      <div class="reihe schwer"><span>Schwierigkeit</span>${[1, 2, 3, 4, 5].map((n) => `<button data-a="schwer" data-id="${e.id}" data-n="${n}" class="${schwierigkeit(e, st.schwer) === n ? 'an' : ''}" aria-pressed="${schwierigkeit(e, st.schwer) === n}">${n}</button>`).join('')}</div>
      <div class="reihe">${w === 'weg' ? `<button data-a="zurueck" data-id="${e.id}">Wieder nutzen</button>` : `<button data-a="streichen" data-id="${e.id}">Streichen</button>`}
      ${e.id.startsWith('x') ? `<button data-a="form" data-id="${e.id}">Ändern</button><button data-a="loeschen" data-id="${e.id}">Löschen</button>` : ''}</div></details>`;
  }).join('')}</div>`).join('')}</div>`;
}

function formHtml() {
  const e = bearbeiten || { block: 'technik', name: '', f: [], min: 4, max: 18, z: 0, g: 0, text: '' };
  const opt = (v, n) => `<option value="${v}" ${e.block === v ? 'selected' : ''}>${n}</option>`;
  return `<form class="karte" id="uform"><h2>${bearbeiten ? 'Übung ändern' : 'Eigene Übung'}</h2>
    <label>Name <input name="name" required maxlength="80" value="${esc(e.name)}"></label>
    <label>Block <select name="block">${opt('warm', 'Aufwärmen')}${opt('technik', 'Technik / Taktik')}${opt('spiel', 'Spielform')}</select></label>
    <fieldset><legend>Schwerpunkte</legend>${Object.entries(SCHWERPUNKTE).map(([k, n]) =>
      `<label class="haken"><input type="checkbox" name="f" value="${k}" ${e.f.includes(k) ? 'checked' : ''}> ${n}</label>`).join('')}</fieldset>
    <div class="felder"><label>Spieler ab <input type="number" name="min" min="4" max="18" value="${e.min}"></label>
    <label>bis <input type="number" name="max" min="4" max="18" value="${e.max}"></label>
    <label>Zuspieler ab <input type="number" name="z" min="0" max="18" value="${e.z}"></label>
    <label>Gruppengröße (0 = alle) <input type="number" name="g" min="0" max="18" value="${e.g}"></label></div>
    <label>Beschreibung <textarea name="text" rows="4" maxlength="600">${esc(e.text)}</textarea></label>
    <button class="haupt">Speichern</button><button type="button" data-a="abbrechen">Abbrechen</button></form>`;
}

function verlaufHtml() {
  const m = karte();
  const eintraege = st.verlauf.length ? st.verlauf.map((v, i) => `<section class="karte"><h3>${datumText(v.datum)} · ${esc(fokusText(v.fokus))}</h3>
    <p class="klein">${v.spieler} Spieler</p><ul>${v.uebungen.map((id) => `<li>${esc(m.get(id)?.name || L.ALTE_NAMEN[id] || 'gelöschte Übung')}</li>`).join('')}</ul>
    <button data-a="verlaufweg" data-i="${i}">Eintrag löschen</button></section>`).reverse().join('')
    : '<p>Noch nichts gespeichert. Nach dem Training auf "Training beenden" tippen.</p>';
  return `${eintraege}<section class="karte"><h3>Sicherung</h3>
    <p class="klein">Alles liegt nur auf diesem Handy. Speichere ab und zu eine Datei mit Plan, Verlauf, Bewertungen und eigenen Übungen.</p>
    <button data-a="backup">Sicherung speichern</button>
    <label>Sicherung laden <input type="file" id="ladedatei" accept=".json,application/json"></label></section>`;
}

function terminKarte(p, i) {
  const m = karte();
  const k = `termin/${i}/${p.datum}`;
  const heute = new Date().toLocaleDateString('sv');
  return `<section class="karte"><h3>${datumText(p.datum)} · ${esc(fokusText(p.fokus))}</h3>
    <p class="klein">${p.start ?? L.START} Uhr · ${p.spieler} Spieler · ${L.dauerText(p.bloecke.reduce((n, b) => n + b.minuten, 0))}${i === 'offen' ? ' · gerade geöffnet' : ''}${p.datum < heute ? ' · Datum vorbei' : ''}</p>
    <details data-k="${k}" ${offen.has(k) ? 'open' : ''}><summary>Übungen und Datum</summary>
      <ul>${p.bloecke.flatMap((b) => b.ids).map((id) => `<li>${esc(m.get(id)?.name || 'gelöschte Übung')}</li>`).join('')}</ul>
      <label>Datum <input type="date" data-termin="${i}" value="${esc(p.datum)}"></label></details>
    <div class="reihe"><button data-a="terminauf" data-i="${i}">${i === 'offen' ? 'Ansehen' : 'Öffnen und ändern'}</button>${i === 'offen' ? '' : `<button data-a="terminweg" data-i="${i}">Löschen</button>`}</div></section>`;
}

function planenHtml() {
  const alle = [...st.termine.map((p, i) => ({ p, i })), ...(st.plan ? [{ p: st.plan, i: 'offen' }] : [])].sort((a, b) => L.nachDatum(a.p, b.p));
  return `<button class="haupt" data-a="planneu">+ Training planen</button>
    ${alle.length ? alle.map(({ p, i }) => terminKarte(p, i)).join('') : '<p>Noch nichts geplant. Tippe auf "+ Training planen", Montag und Mittwoch sind vorausgewählt.</p>'}`;
}

// Am PC wählbar: breite Ansicht oder so schmal wie auf dem Handy
const DESIGNS = { c: 'Ruhig', b: 'Dunkle Arena', f: 'Taktiktafel', h: 'Zeitachse' };
const design = () => (DESIGNS[st.design] ? st.design : 'c');

function einstellungenHtml() {
  const jetzt = st.ansicht ?? 'laptop';
  return `<section class="karte"><h2>Design</h2><div class="designs">${Object.entries(DESIGNS).map(([k, name]) =>
    `<button data-a="design" data-w="${k}" class="${design() === k ? 'an' : ''}" aria-pressed="${design() === k}">${name}</button>`).join('')}</div>
    <p class="klein">Jederzeit änderbar, gilt nur auf diesem Gerät.</p></section>
  <section class="karte nurpc"><h2>Ansicht am PC</h2>
    <div class="chips">${[['laptop', 'Laptop'], ['handy', 'Handy']].map(([k, n]) =>
      `<button data-a="ansicht" data-w="${k}" class="chip ${jetzt === k ? 'an' : ''}" aria-pressed="${jetzt === k}">${n}</button>`).join('')}</div>
    <p class="klein">Auf dem Handy selbst ändert sich nichts.</p></section>`;
}

function geteiltHtml() {
  const { plan: p, eigene } = geteilt;
  const m = karte(eigene);
  return `<section class="karte"><h2>Geteilte Einheit</h2><p>${datumText(p.datum)} · ${esc(fokusText(p.fokus))} · ${p.spieler} Spieler</p>
    ${p.bloecke.map((b) => `<h3>${info(b.typ).name} (${b.minuten} Min)</h3><ul>${b.ids.map((id) => `<li>${esc(m.get(id).name)}</li>`).join('')}</ul>`).join('')}
    <button class="haupt" data-a="annehmen">Übernehmen</button><button data-a="ablehnen">Verwerfen</button></section>`;
}

function zeichnen() {
  if (seite === 'plan' && !st.plan && !entwurf) neuerEntwurf();
  $('main').innerHTML = geteilt ? geteiltHtml()
    : seite === 'uebungen' ? (modus === 'form' ? formHtml() : uebungenHtml())
    : seite === 'verlauf' ? verlaufHtml()
    : seite === 'einstellungen' ? einstellungenHtml()
    : seite === 'planen' ? (modus === 'planen' ? formNeu() : planenHtml())
    : modus === 'neu' || !st.plan ? formNeu()
    : modus === 'beenden' ? beendenHtml() : liveAn() ? liveHtml() : planHtml();
  document.body.classList.toggle('live', liveAn());
  document.body.classList.toggle('handy', st.ansicht === 'handy');
  document.body.dataset.design = design();
  $('meta[name="theme-color"]').content = { c: '#b0190e', b: '#7c0f08', f: '#b0190e', h: '#ffffff' }[design()];
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('an', b.dataset.s === seite));
  document.body.style.setProperty('--kopfhoehe', `${$('.marke').offsetHeight}px`);
  timerZeichnen();
  liveGroesse();
  abspielen();
  zurueckMerken();
}

/* ---------- Zahnrad: auf, und beim zweiten Tippen genau dorthin zurück ---------- */
let davor = null;
function einstellungenUmschalten() {
  if (seite === 'einstellungen') {
    const z = davor ?? { seite: 'plan', modus: null, wahl: null, entwurf: null, film: null, planZeigen: false, offen: [], y: 0 };
    davor = null;
    ({ seite, modus, wahl, entwurf, film, planZeigen } = z);
    zeichnen();
    document.querySelectorAll('main details').forEach((el, i) => { if (z.offen[i] !== undefined) el.open = z.offen[i]; });
    scrollTo(0, z.y);
    return;
  }
  const offen = [...document.querySelectorAll('main details')].map((el) => el.open);
  davor = { seite, modus, wahl, entwurf, film, planZeigen, offen, y: scrollY };
  seite = 'einstellungen'; modus = null; wahl = null; entwurf = null; film = null; planZeigen = false;
  zeichnen();
  scrollTo(0, 0);
}

/* ---------- Zurück-Taste: erst zur Einheit, dann aus der App ---------- */
const tief = () => !!geteilt || seite !== 'plan' || !!wahl || modus === 'beenden' || modus === 'planen' || (modus === 'neu' && !!st.plan);
history.scrollRestoration = 'manual'; // sonst überschreibt history.back() die gemerkte Stelle
function zurueckMerken() {
  if (tief() && !history.state?.tief) history.pushState({ tief: true }, '');
  else if (!tief() && history.state?.tief) history.back();
}
addEventListener('popstate', () => {
  if (!tief()) return;
  if (seite === 'einstellungen') { einstellungenUmschalten(); return; }
  if (wahl) wahl = null;
  else { seite = 'plan'; modus = null; geteilt = null; bearbeiten = null; entwurf = null; film = null; }
  zeichnen();
});

/* ---------- Rückgängig ---------- */
let vorher = null;
function merken(was) {
  vorher = JSON.stringify(st);
  melden(`${was}.`, 'Rückgängig', () => {
    const { timer } = st;
    st = JSON.parse(vorher);
    st.timer = timer && st.plan?.bloecke.some((b) => b.typ === timer.typ) ? timer : st.timer;
    wahl = null; film = null; modus = null; entwurf = null;
    speichern();
    zeichnen();
  });
}
let meldungWeg = null;
function melden(text, knopf, tun) {
  const el = $('#meldung');
  clearTimeout(meldungWeg);
  el.hidden = false;
  el.querySelector('span').textContent = text;
  // Tipp auf die Meldung oder das ✕ räumt sie weg
  el.onclick = (ev) => { ev.stopPropagation(); clearTimeout(meldungWeg); el.hidden = true; };
  const k = el.querySelector('.tun');
  k.textContent = knopf;
  k.onclick = (ev) => { ev.stopPropagation(); el.hidden = true; tun(); };
  if (knopf === 'Rückgängig') meldungWeg = setTimeout(() => { el.hidden = true; }, 6000);
}

/* ---------- 3D drehen: waagrecht wischen, kurz tippen hält an ---------- */
let zug = null;
document.addEventListener('pointerdown', (ev) => {
  if (film && ev.target.matches('.feld3d')) {
    zug = { x: ev.clientX, winkel: film.winkel, bewegt: false };
    ev.target.setPointerCapture?.(ev.pointerId);
  }
});
document.addEventListener('pointermove', (ev) => {
  if (!zug || !film) return;
  const dx = ev.clientX - zug.x;
  if (Math.abs(dx) > 6) zug.bewegt = true;
  if (zug.bewegt) film.winkel = zug.winkel - dx * 0.012;
});
document.addEventListener('pointerup', () => {
  if (zug && film && !zug.bewegt) film.pause = !film.pause;
  zug = null;
});
document.addEventListener('pointercancel', () => { zug = null; }); // senkrechtes Scrollen

/* ---------- Timer ---------- */
let ton = null;
let wach = null;
let alarm = null;
let wachWird = false;

function tonBereit() {
  try { ton ??= new AudioContext(); ton.resume(); } catch {}
}
function piep(anzahl = 3) {
  if (!ton) return;
  // iPhone ab iOS 17: Alarm auch bei Stummschalter, danach darf Musik wieder normal laufen
  if (navigator.audioSession) {
    navigator.audioSession.type = 'playback';
    setTimeout(() => { navigator.audioSession.type = 'auto'; }, 1800);
  }
  ton.resume().catch(() => {});
  for (let i = 0; i < anzahl; i++) {
    const o = ton.createOscillator();
    const g = ton.createGain();
    const t = ton.currentTime + i * 0.35;
    o.type = 'square';
    o.frequency.value = i === 2 ? 1320 : 990;
    g.gain.setValueAtTime(0.6, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(ton.destination);
    o.start(t);
    o.stop(t + 0.3);
  }
}
async function wachHalten(an) {
  if (an && (wach || wachWird || document.hidden)) return;
  wachWird = an;
  try {
    if (an) {
      wach = await navigator.wakeLock?.request('screen');
      wach?.addEventListener('release', () => { wach = null; });
    } else if (wach) { await wach.release(); wach = null; }
  } catch {}
  wachWird = false;
}
function alarmAus() {
  clearInterval(alarm);
  alarm = null;
}
function timerZeichnen() {
  const el = $('#timer');
  // Ein vergessener Timer vom letzten Training soll nicht wieder Alarm schlagen
  if (st.timer?.t.ende && Date.now() - st.timer.t.ende > 3600000) { st.timer = null; speichern(); }
  const t = st.timer;
  el.hidden = !t;
  document.body.classList.toggle('mit-timer', !!t);
  if (!t) { el.className = ''; alarmAus(); wachHalten(false); stand = null; return; }
  const rest = L.timerRest(t.t, Date.now());
  const laeuft = t.t.ende !== null && rest > 0;
  el.className = rest === 0 ? 'ende' : rest <= 60000 ? 'bald' : '';
  $('#tname').textContent = rest === 0 ? `${info(t.typ).name}: Zeit um!` : info(t.typ).name;
  $('#tzeit').textContent = L.uhr(rest);
  $('#tpause').textContent = laeuft ? 'Pause' : 'Fortsetzen';
  $('#tpause').hidden = rest === 0;
  const bi = st.plan?.bloecke.findIndex((b) => b.typ === t.typ) ?? -1;
  const w = bi >= 0 ? naechstes() : null;
  $('#tweiter').hidden = !w;
  if (w) $('#tweiter').textContent = `Weiter: ${(!w.block && karte().get(w.id)?.name) || info(w.typ).name} ›`;
  wachHalten(true); // bis "Stopp", auch bei Pause und Alarm
  uebungZeigen(t, rest);
  $('#tminus').disabled = rest <= 120000;
  // Nächste Übung ist dran: Animation mitwechseln
  if (rest > 0 && liveAn() && gezeigt !== liveUebung().k) { gezeigt = liveUebung().k; setTimeout(zeichnen); }
  if (rest === 0 && bi >= 0 && !st.plan.bloecke[bi].gespielt) {
    st.plan.bloecke[bi].gespielt = true;
    speichern();
    if (seite === 'plan' && !modus && !geteilt) setTimeout(zeichnen);
  }
  if (rest === 0 && !alarm) {
    const los = () => { piep(); navigator.vibrate?.([300, 150, 300]); };
    los();
    alarm = setInterval(los, 2500); // bis "Stopp" oder "Weiter"
  }
  if (rest > 0) alarmAus();
}
// Welche Übung ist im laufenden Block dran? Beim Wechsel ein einzelner Ton.
let stand = null;
function uebungZeigen(t, rest) {
  const b = st.plan?.bloecke.find((x) => x.typ === t.typ);
  const el = $('#tuebung');
  el.hidden = !b?.ids.length || rest === 0;
  if (el.hidden) return;
  const a = L.abschnitt(L.zeiten(b), uebungsRest(t, rest));
  const name = karte().get(b.ids[a.i])?.name ?? '';
  const bisUhr = L.uhrzeiten(st.plan)[st.plan.bloecke.indexOf(b)].bis;
  // In der Live-Ansicht steht der Name schon oben
  const wer = liveAn() ? '' : `${b.ids.length > 1 ? `${a.i + 1}/${b.ids.length} ` : ''}${name} · `;
  el.textContent = `${wer}${a.wechsel === null ? '' : `Wechsel in ${L.uhr(a.wechsel)} · `}laut Plan bis ${bisUhr}`;
  const jetzt = `${t.typ}/${a.i}`;
  if (stand?.startsWith(`${t.typ}/`) && stand !== jetzt && t.t.ende !== null) { piep(1); navigator.vibrate?.(300); }
  stand = jetzt;
}

function timerStarten(typ) {
  tonBereit();
  alarmAus();
  // Ein Wechsel zum nächsten Block heißt: der vorige wurde gespielt
  const alt = st.plan.bloecke.find((x) => x.typ === st.timer?.typ);
  if (alt && alt.typ !== typ) alt.gespielt = true;
  stand = null;
  const b = st.plan.bloecke.find((x) => x.typ === typ);
  st.timer = { typ, t: L.timerStart(L.timerNeu(b.minuten), Date.now()) };
  planZeigen = false;
  speichern();
  zeichnen();
  scrollTo(0, 0);
}
setInterval(() => { if (st.timer) timerZeichnen(); }, 250);
document.addEventListener('visibilitychange', () => { if (!document.hidden && st.timer) timerZeichnen(); });

/* ---------- Aktionen ---------- */
function dauerSetzen(dauer) {
  const p = st.plan;
  if (imFormular() || !p) { entwurf.dauer = dauer; return; }
  const vorher = p.bloecke.find((x) => x.typ === st.timer?.typ);
  st.plan = L.dauerAendern(p, dauer);
  const laeuft = st.plan.bloecke.find((x) => x.typ === st.timer?.typ);
  if (laeuft) st.timer.t = L.timerAendern(st.timer.t, (laeuft.minuten - vorher.minuten) * 60000, Date.now());
}

async function teilen() {
  const url = `${location.origin}${location.pathname}#p=${L.teilCode(st.plan, st.eigene)}`;
  try {
    if (navigator.share) await navigator.share({ title: `Training ${datumText(st.plan.datum)}`, url });
    else { await navigator.clipboard.writeText(url); alert('Link kopiert.'); }
  } catch (err) {
    if (err.name !== 'AbortError') prompt('Link zum Kopieren:', url);
  }
}

document.addEventListener('click', (ev) => {
  tonBereit(); // Ton ist erst nach einem Tipp erlaubt
  const k = ev.target.closest('button');
  if (!k) return;
  const d = k.dataset;
  if (d.s === 'einstellungen') { einstellungenUmschalten(); return; }
  if (d.s) { planZeigen = false; entwurf = null; seite = d.s; modus = null; wahl = null; film = null; zeichnen(); return; }
  if (!d.a) return;
  const typ = k.closest('[data-typ]')?.dataset.typ;
  const p = st.plan;
  const b = p?.bloecke.find((x) => x.typ === typ);
  switch (d.a) {
    case 'zahl': {
      const neu = imFormular() || !p;
      const ziel = neu ? entwurf : p;
      if (d.n === 'dauer') {
        const alt = ziel.dauer ?? L.DAUER.normal;
        const dauer = Math.min(L.DAUER.max, Math.max(L.DAUER.min, alt + Number(d.d) * L.DAUER.schritt));
        if (dauer === alt) return;
        dauerSetzen(dauer);
        break;
      }
      const stand = L.zaehlerAendern(ziel, d.n, Number(d.d));
      if (JSON.stringify(stand) === JSON.stringify(L.zaehlerAendern(ziel, 'spieler', 0))) return;
      if (neu) Object.assign(entwurf, stand);
      else { st.plan = L.anpassen(p, bedingung({ ...p, ...stand })); wahl = null; film = null; }
      break;
    }
    case 'fokus': {
      const f = d.f;
      entwurf.fokus = entwurf.fokus.includes(f) ? entwurf.fokus.filter((x) => x !== f) : [...entwurf.fokus, f].slice(-2);
      break;
    }
    case 'planneu':
      neuerEntwurf(L.freierTermin([st.plan, ...st.termine].map((x) => x?.datum)));
      modus = 'planen'; scrollTo(0, 0); break;
    case 'terminauf': {
      if (d.i !== 'offen') {
        if (st.timer && !confirm('Der laufende Timer wird gestoppt. Weiter?')) return;
        Object.assign(st, L.terminOeffnen(st.plan, st.termine, Number(d.i)));
        st.timer = null; offen.clear();
      }
      seite = 'plan'; modus = null; entwurf = null; wahl = null; film = null; scrollTo(0, 0);
      break;
    }
    case 'terminweg': merken('Termin gelöscht'); st.termine.splice(Number(d.i), 1); break;
    case 'bauen':
      if (modus === 'planen') {
        const verlauf = L.planVerlauf(st.verlauf, [st.plan, ...st.termine], entwurf.datum);
        st.termine = [...st.termine, L.planen({ ...bedingung(entwurf), verlauf })].sort(L.nachDatum);
        modus = null; entwurf = null; scrollTo(0, 0);
        break;
      }
      if (p && !confirm('Deine aktuelle Einheit wird ersetzt. Weiter?')) return;
      if (p) merken('Neue Einheit gebaut');
      st.plan = L.planen(bedingung(entwurf));
      st.letzte = { start: entwurf.start, spieler: entwurf.spieler, zuspieler: entwurf.zuspieler, dauer: entwurf.dauer, niveau: entwurf.niveau };
      st.timer = null; modus = null; entwurf = null; offen.clear();
      scrollTo(0, 0);
      break;
    case 'loeschen':
      // Ohne Bewertung und ohne Eintrag im Verlauf, "Rückgängig" holt das Training zurück
      merken('Training gelöscht');
      neuerEntwurf();
      st.plan = null; st.timer = null; modus = null; wahl = null; film = null; offen.clear();
      scrollTo(0, 0);
      break;
    case 'los': timerStarten(d.t); return;
    case 'ansicht': st.ansicht = d.w; break;
    case 'design': st.design = d.w; break;
    case 'planzeigen': planZeigen = true; scrollTo(0, 0); break;
    case 'animation': planZeigen = false; scrollTo(0, 0); break;
    case 'tminus':
      if (L.timerRest(st.timer.t, Date.now()) <= 120000) return;
      st.timer.t = L.timerAendern(st.timer.t, -120000, Date.now());
      break;
    case 'abbrechen': modus = null; entwurf = null; bearbeiten = null; break;
    case 'timer': timerStarten(typ); return;
    case 'testton': piep(); navigator.vibrate?.(300); return;
    case 'zeitlupe': st.zeitlupe = !st.zeitlupe; break;
    case 'vonvorn': film.t = 0; film.halt = 800; film.pause = false; return;
    case 'uzeit': {
      const alt = b.minuten;
      L.zeitAendern(b, Number(d.i), Number(d.d));
      if (st.timer?.typ === typ) st.timer.t = L.timerAendern(st.timer.t, (b.minuten - alt) * 60000, Date.now());
      break;
    }
    case 'tplus': st.timer.t = L.timerAendern(st.timer.t, 120000, Date.now()); alarmAus(); break;
    case 'linkoeffnen': {
      const code = L.linkCode($('#link').value);
      geteilt = code && L.teilLesen(code);
      if (!geteilt) { alert('Das ist kein vollständiger Link zu einer Einheit.'); return; }
      seite = 'plan'; scrollTo(0, 0);
      break;
    }
    case 'verlaufweg': merken('Eintrag gelöscht'); st.verlauf.splice(Number(d.i), 1); break;
    case 'backup': sichern(); return;
    case 'min': {
      const alt = b.minuten;
      b.minuten = Math.min(120, Math.max(5, alt + Number(d.d)));
      delete b.zeit;
      if (st.timer?.typ === typ) st.timer.t = L.timerAendern(st.timer.t, (b.minuten - alt) * 60000, Date.now());
      break;
    }
    case 'dazu': wahl = { typ, i: null }; break;
    case 'film': {
      if (film?.k === d.k) { film = null; break; }
      film = neuerFilm(d.k, d.id, Number(d.n) || undefined, 2000);
      break;
    }
    case 'tauschen': wahl = { typ, i: Number(d.i) }; break;
    case 'zu': wahl = null; break;
    case 'nehmen':
      L.blockAendern(b, wahl.i, d.id);
      wahl = null;
      break;
    case 'raus': merken('Übung entfernt'); L.blockAendern(b, Number(d.i), null); wahl = null; break;
    case 'hoch': {
      const i = p.bloecke.indexOf(b);
      [p.bloecke[i - 1], p.bloecke[i]] = [b, p.bloecke[i - 1]];
      break;
    }
    case 'weg':
      if (!confirm(`Block "${info(typ).name}" streichen?`)) return;
      merken('Block gestrichen');
      p.bloecke = p.bloecke.filter((x) => x !== b);
      if (st.timer?.typ === typ) st.timer = null;
      break;
    case 'blockdazu': {
      const x = info(d.t);
      L.blockEinfuegen(p.bloecke, { typ: x.typ, minuten: x.minuten, ids: [] });
      wahl = x.art === 'ende' ? null : { typ: x.typ, i: null };
      break;
    }
    case 'beenden': {
      modus = 'beenden'; urteil = {}; scrollTo(0, 0);
      // Ohne Timer gilt alles als gespielt, sonst die gelaufenen Blöcke
      const gelaufen = p.bloecke.filter((x) => x.gespielt || st.timer?.typ === x.typ);
      gespielt = new Set((gelaufen.length ? gelaufen : p.bloecke).map((x) => x.typ));
      break;
    }
    case 'urteil': urteil[d.id] = urteil[d.id] === d.w ? undefined : d.w; break;
    case 'fertig':
      merken('Training gespeichert');
      for (const [id, w] of Object.entries(urteil)) if (w) st.bewertung[id] = w;
      st.verlauf.push({ datum: p.datum, spieler: p.spieler, fokus: p.fokus, uebungen: p.bloecke.filter((x) => gespielt.has(x.typ)).flatMap((x) => x.ids) });
      st.plan = null; st.timer = null; modus = null; seite = 'verlauf'; scrollTo(0, 0);
      break;
    case 'teilen': teilen(); return;
    case 'form': bearbeiten = st.eigene.find((e) => e.id === d.id) || null; modus = 'form'; scrollTo(0, 0); break;
    case 'schwer': {
      const e = karte().get(d.id);
      st.schwer ??= {};
      if (e && schwierigkeit(e, {}) === Number(d.n)) delete st.schwer[d.id]; else st.schwer[d.id] = Number(d.n);
      break;
    }
    case 'streichen': st.bewertung[d.id] = 'weg'; break;
    case 'zurueck': delete st.bewertung[d.id]; break;
    case 'loeschen':
      if (!confirm('Eigene Übung löschen?')) return;
      merken('Übung gelöscht');
      st.eigene = st.eigene.filter((e) => e.id !== d.id);
      if (p) p.bloecke.forEach((x) => { x.ids = x.ids.filter((i) => i !== d.id); delete x.soll; });
      break;
    case 'annehmen':
      if (p && !confirm('Deine aktuelle Einheit wird ersetzt. Weiter?')) return;
      if (p) merken('Geteilte Einheit übernommen');
      for (const e of geteilt.eigene) if (!st.eigene.some((x) => x.id === e.id)) st.eigene.push(e);
      st.plan = geteilt.plan; st.timer = null; geteilt = null; modus = null; seite = 'plan';
      break;
    case 'ablehnen': geteilt = null; break;
    case 'tpause': {
      tonBereit();
      const t = st.timer.t;
      st.timer.t = t.ende === null ? L.timerStart(t, Date.now()) : L.timerPause(t, Date.now());
      break;
    }
    case 'tstop': {
      const rest = L.timerRest(st.timer.t, Date.now());
      if (rest > 0 && !confirm(`Timer stoppen? Es sind noch ${L.uhr(rest)} übrig.`)) return;
      st.timer = null;
      break;
    }
    case 'tweiter': {
      const w = naechstes();
      if (!w) return;
      offen.delete('live/vorschau');
      if (w.block) { timerStarten(w.typ); return; }
      // Nächste Übung sofort: Die Blockzeit läuft weiter, die gesparte Zeit bekommt die letzte Übung
      const block = p.bloecke.find((x) => x.typ === st.timer.typ);
      st.timer.vor = (st.timer.vor ?? 0) + L.abschnitt(L.zeiten(block), uebungsRest(st.timer)).wechsel;
      stand = null;
      planZeigen = false;
      speichern();
      zeichnen();
      scrollTo(0, 0);
      return;
    }
    default: return;
  }
  speichern();
  zeichnen();
});

document.addEventListener('toggle', (ev) => {
  const k = ev.target.dataset?.k;
  if (k) offen[ev.target.open ? 'add' : 'delete'](k);
  if (!ev.target.open && film?.k === k) { film = null; zeichnen(); }
}, true);

document.addEventListener('change', (ev) => {
  if (ev.target.id === 'datum') entwurf.datum = ev.target.value;
  if (ev.target.id === 'startzeit' && L.startLesen(ev.target.value)) {
    if (imFormular() || !st.plan) entwurf.start = ev.target.value;
    else st.plan.start = ev.target.value;
    speichern();
    // Beim Tippen der Uhrzeit nicht dazwischen neu zeichnen
    ev.target.addEventListener('blur', () => setTimeout(zeichnen, 150), { once: true });
    return;
  }
  if (ev.target.dataset.termin && ev.target.value) {
    const t = ev.target.dataset.termin;
    (t === 'offen' ? st.plan : st.termine[Number(t)]).datum = ev.target.value;
    st.termine.sort(L.nachDatum);
    speichern();
    setTimeout(zeichnen, 150);
    return;
  }
  if (ev.target.id === 'dauerregler') {
    dauerSetzen(Number(ev.target.value));
    speichern();
    zeichnen();
    return;
  }
  if (ev.target.id === 'dauer') {
    const dauer = L.dauerLesen(ev.target.value);
    if (dauer) dauerSetzen(dauer);
    else alert('Bitte so eingeben: 90, 1:30 oder 1,5 h.');
    speichern();
    // Erst nach dem Antippen neu zeichnen, damit z. B. "Einheit bauen" nicht ins Leere geht
    setTimeout(zeichnen, 150);
  }
  if (ev.target.dataset.gespielt) gespielt[ev.target.checked ? 'add' : 'delete'](ev.target.dataset.gespielt);
  if (ev.target.id === 'ladedatei' && ev.target.files[0]) laden(ev.target.files[0]);
});

// Suche blendet nur aus, damit das Feld beim Tippen den Fokus behält
document.addEventListener('input', (ev) => {
  // Beim Ziehen nur die Zahl mitlaufen lassen, neu gezeichnet wird erst beim Loslassen
  if (ev.target.id === 'dauerregler') ev.target.previousElementSibling.querySelector('b').textContent = L.dauerText(Number(ev.target.value));
  if (!ev.target.matches('.suche')) return;
  const woerter = ev.target.value.toLowerCase().split(/\s+/).filter(Boolean);
  const bereich = ev.target.closest('.suchbereich');
  bereich.querySelectorAll('[data-text]').forEach((el) => { el.hidden = !woerter.every((w) => el.dataset.text.includes(w)); });
  bereich.querySelectorAll('.gruppe').forEach((g) => { g.hidden = !g.querySelector('[data-text]:not([hidden])'); });
});

/* ---------- Sicherung ---------- */
async function sichern() {
  const name = `volleyball-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
  const datei = new File([L.backupText(st)], name, { type: 'application/json' });
  // Auf dem Handy über "Teilen", sonst als Download
  if (navigator.canShare?.({ files: [datei] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [datei] }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(datei);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function laden(datei) {
  const d = L.backupLesen(await datei.text());
  if (!d) { alert('Diese Datei ist keine Sicherung dieser App.'); return; }
  if (!confirm(`Sicherung laden? Sie ersetzt Plan, Termine, Verlauf (${d.verlauf.length} Trainings), Bewertungen und eigene Übungen auf diesem Handy.`)) return;
  merken('Sicherung geladen');
  st = { ...leer, ...d, schwer: d.schwer ?? {} };
  speichern();
  zeichnen();
}

document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const n = (k) => Number(f.get(k)) || 0;
  const min = Math.min(18, Math.max(4, n('min')));
  const e = {
    id: bearbeiten?.id || 'x' + Date.now().toString(36),
    block: f.get('block'), name: f.get('name').trim(), f: f.getAll('f'),
    min, max: Math.min(18, Math.max(min, n('max'))), z: n('z'), g: n('g'),
    text: f.get('text').trim(), material: bearbeiten?.material || '',
  };
  if (!e.name) return;
  st.eigene = [...st.eigene.filter((x) => x.id !== e.id), e];
  bearbeiten = null; modus = null;
  speichern();
  zeichnen();
});

function linkLesen() {
  if (!location.hash.startsWith('#p=')) return;
  geteilt = L.teilLesen(location.hash.slice(3));
  history.replaceState(null, '', location.pathname);
  if (!geteilt) alert('Der Link ist unvollständig oder kaputt.');
}
addEventListener('hashchange', () => { linkLesen(); zeichnen(); });

linkLesen();
zeichnen();
if ('serviceWorker' in navigator) {
  // Beim ersten Besuch gibt es noch keine alte Version, dann kein Hinweis
  const hatte = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hatte) melden('Neue Version ist da.', 'Neu laden', () => location.reload());
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
}
