import { BLOECKE, SCHWERPUNKTE } from './uebungen.js';
import * as L from './logik.js';
import { POSITIONEN, ROLLEN } from './rollen.js';
import { zeichne3d, schrittDauer, BAELLE } from './drei_d.js';
import { szene3d } from './szenen3d.js';
import { ORTE, NEBENSTATION, beteiligung } from './orga.js';
import { ANIMATIONEN } from './animationen.js';

const KEY = 'volleyball-trainer';
const leer = { plan: null, eigene: [], verlauf: [], bewertung: {}, timer: null };
let st = { ...leer };
try { st = { ...leer, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const speichern = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { alert('Speichern auf diesem Gerät klappt nicht.'); } };

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const karte = (extra = []) => new Map(L.alleUebungen([...st.eigene, ...extra]).map((e) => [e.id, e]));
const info = (typ) => BLOECKE.find((b) => b.typ === typ);
const datumText = (d) => (d ? new Date(d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }) : '');
const fokusText = (f) => f.map((x) => SCHWERPUNKTE[x]).join(' + ') || 'frei';

let seite = 'plan'; // plan | uebungen | verlauf
let modus = null; // null | neu | beenden | form
let wahl = null; // { typ, i } offene Auswahlliste (i = null: hinzufügen)
let entwurf = null;
let bearbeiten = null;
let urteil = {};
let gespielt = new Set(); // Blöcke, die beim Bewerten angehakt sind
let geteilt = null;
const offen = new Set();

const bedingung = (p) => ({ ...p, verlauf: st.verlauf, bewertung: st.bewertung, eigene: st.eigene });

function neuerEntwurf() {
  const p = st.plan;
  const letzte = p ?? st.letzte ?? {};
  entwurf = {
    datum: L.naechstesTraining(), spieler: letzte.spieler ?? 12, zuspieler: letzte.zuspieler ?? 2,
    positionen: { ...L.LEERE_POSITIONEN, ...letzte.positionen }, dauer: letzte.dauer ?? L.DAUER.normal,
    fokus: L.fokusVorschlag(st.verlauf),
  };
}

const zaehler = (name, wert, label) => `<div class="zaehler"><span>${label}</span><div>
  <button data-a="zahl" data-n="${name}" data-d="-1" aria-label="${label} weniger">−</button><b>${wert}</b>
  <button data-a="zahl" data-n="${name}" data-d="1" aria-label="${label} mehr">+</button></div></div>`;

// Zähler für Spieler, Positionen und Dauer
function mannschaft(s) {
  const pos = { ...L.LEERE_POSITIONEN, ...s.positionen };
  const frei = s.spieler - s.zuspieler - Object.values(pos).reduce((a, b) => a + b, 0);
  return `${zaehler('zuspieler', s.zuspieler, 'Zuspieler')}
    ${Object.entries(L.POSITIONEN_FELD).map(([k, n]) => zaehler(k, pos[k], n)).join('')}
    <p class="klein">Ohne feste Position: ${frei}</p>`;
}
const dauerZaehler = (s) => zaehler('dauer', s.dauer ?? L.DAUER.normal, 'Dauer in Minuten');

function formNeu() {
  const e = entwurf;
  return `<section class="karte">
    <h2>Neue Einheit</h2>
    <label>Datum <input type="date" id="datum" value="${esc(e.datum)}"></label>
    ${dauerZaehler(e)}${zaehler('spieler', e.spieler, 'Spieler')}
    <fieldset class="positionen"><legend>Davon je Position</legend>${mannschaft(e)}</fieldset>
    <p class="klein">Schwerpunkt (1 bis 2), vorausgewählt ist, was am längsten nicht dran war:</p>
    <div class="chips">${Object.entries(SCHWERPUNKTE).map(([k, n]) =>
      `<button data-a="fokus" data-f="${k}" class="chip ${e.fokus.includes(k) ? 'an' : ''}" aria-pressed="${e.fokus.includes(k)}">${n}${e.fokus.indexOf(k) >= 0 ? ` ${e.fokus.indexOf(k) + 1}` : ''}</button>`).join('')}</div>
    <button class="haupt" data-a="bauen" ${e.fokus.length ? '' : 'disabled'}>Einheit bauen</button>
    ${st.plan ? '<button data-a="abbrechen">Abbrechen</button>' : ''}
  </section>${linkFeld}`;
}

// Es läuft immer nur eine Animation
let film = null; // { k, szene, t, pause }
let bild = 0;

function warteSkizze(ex, n) {
  const b = beteiligung(ex, n);
  return b?.wartend && b.info.ort ? { punkte: ORTE[b.info.ort].punkte, anzahl: b.wartend } : null;
}

function orgaHtml(ex, n) {
  const b = beteiligung(ex, n);
  if (!b) return `<p class="klein">${esc(L.gruppenText(ex, n))}</p>`;
  if (!b.info) {
    return `<p class="orga"><b>Alle ${n} dabei:</b> ${esc(L.gruppenText(ex, n))}${L.stationenKnapp(ex, n) ? `. Mehr als ${ex.stationen} Stationen haben keinen Platz, in den Gruppen abwechseln.` : ''}</p>`;
  }
  return `<p class="orga"><b>${b.wartend ? `${b.aktiv} aktiv, ${b.wartend} warten` : `Alle ${n} aktiv`}:</b> ${esc(b.info.rollen)}</p>
    ${b.wartend ? `<p class="orga wartet"><b>W · ${ORTE[b.info.ort].text}:</b> ${esc(b.info.warten)}${b.wartend >= 4 && ex.block !== 'warm' ? ` ${NEBENSTATION}` : ''}</p>` : ''}`;
}

function film3dHtml(ex, n) {
  const w = warteSkizze(ex, n);
  return `<canvas class="feld3d" width="720" height="900" data-warte="${w?.anzahl ?? 0}" role="img" aria-label="3D-Animation: ${esc(ex.name)}"></canvas>
    <p class="klein">Gelb und Rot sind die zwei Seiten, Z Zuspieler, A Außen, M Mitte, D Dia, L Libero, T Zuwerfer. Pfeile zeigen den nächsten Lauf- und Ballweg, weiße Kreise Warteplätze. Wischen dreht, Tippen hält an. Schema mit wenigen Personen.</p>
    <div class="reihe ballwahl"><span>Ball:</span>${Object.entries(BAELLE).map(([k, b]) =>
      `<button data-a="ball" data-ball="${k}" class="${(st.ball ?? 'blaugelb') === k ? 'an' : ''}" aria-pressed="${(st.ball ?? 'blaugelb') === k}">${b.name}</button>`).join('')}</div>`;
}

// Wer steht beim Start wo
function startHtml(ex) {
  const rollen = Object.values(ROLLEN[ex.id] ?? {});
  if (!rollen.length) return '';
  return `<p class="start-info"><b>Startaufstellung:</b> ${Object.entries(POSITIONEN).filter(([k]) => rollen.includes(k)).map(([k, name]) => `<span><i>${k}</i> ${name}</span>`).join(' ')}</p>`;
}

function filmHtml(ex, k, n) {
  if (!ANIMATIONEN[ex.id]) return '';
  const an = film?.k === k;
  return `${startHtml(ex)}<button class="film" data-a="film" data-k="${k}" data-id="${ex.id}" aria-expanded="${an}">${an ? '■ Animation schließen' : '▶ Animation zeigen'}</button>
    ${an ? film3dHtml(ex, n) : ''}`;
}

// Beim Start ausgeschriebene Positionen, danach nur die Buchstaben, damit nichts verdeckt
function schilder(f) {
  const rollen = ROLLEN[f.id] ?? {};
  const amStart = !f.szene.voll || f.t % f.szene.bilder.length < 0.35;
  const namen = Object.fromEntries(Object.entries(rollen).map(([k, v]) => [k, amStart ? POSITIONEN[v] : v]));
  if (f.id === 'b03') namen.a = 'Angriff';
  for (const k of Object.keys(f.szene.bilder[0].spieler)) if (!namen[k] && /^t$/i.test(k)) namen[k] = amStart ? 'Zuwurf' : 'T';
  return namen;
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
    if (!film.pause) { if (film.halt > 0) film.halt -= dauer; else film.t += dauer / (1400 * schrittDauer(film.szene, film.t)); }
    vorher = jetzt;
    const anzahl = Number(el.dataset.warte);
    zeichne3d(el, film.szene, film.t, film.winkel,
      anzahl ? { punkte: [[-9, 104], [-9, 117], [-9, 130], [-9, 143], [-9, 156], [-9, 169]], anzahl } : null,
      schilder(film), st.ball);
    bild = requestAnimationFrame(schritt);
  };
  bild = requestAnimationFrame(schritt);
}

function uebungHtml(ex, spieler, k) {
  return `<p>${esc(ex.text)}</p>${ex.achtung ? `<p class="achtung"><b>Achtung:</b> ${esc(ex.achtung)}</p>` : ''}${orgaHtml(ex, spieler)}${ex.material ? `<p class="klein">Material: ${esc(ex.material)}</p>` : ''}${filmHtml(ex, k, spieler)}`;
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

function teamsHtml(p) {
  if (!Object.values(p.positionen ?? {}).some(Boolean) || p.spieler < 8) return '';
  const t = L.aufteilung(p);
  return `<p class="orga teams"><b>Vorschlag Teams</b><br>Team 1: ${t.a}<br>Team 2: ${t.b}${t.wechsel ? `<br>Wechsler: ${t.wechsel}` : ''}</p>`;
}

function planHtml() {
  const p = st.plan;
  const m = karte();
  const gesamt = p.bloecke.reduce((n, b) => n + b.minuten, 0);
  const fehlen = BLOECKE.filter((x) => !p.bloecke.some((b) => b.typ === x.typ));
  return `<section class="kopf">
    <h2>${datumText(p.datum)} · ${esc(fokusText(p.fokus))}</h2>
    ${zaehler('spieler', p.spieler, 'Spieler')}
    <details data-k="positionen" ${offen.has('positionen') ? 'open' : ''}><summary>Positionen: ${p.zuspieler} Zuspieler${Object.entries(L.POSITIONEN_FELD).filter(([k]) => p.positionen?.[k]).map(([k, n]) => `, ${p.positionen[k]} ${n}`).join('')}</summary>${mannschaft(p)}</details>
    ${dauerZaehler(p)}
    <p class="klein">Blöcke zusammen: ${gesamt} Minuten</p>
    <button data-a="testton">Testton</button>
    <p class="klein">Beim Training: Ton laut, Bildschirm anlassen. Bei gesperrtem Handy kommt kein Alarm.</p>
  </section>
  ${p.bloecke.map((b, bi) => {
    const art = info(b.typ).art;
    const f = L.blockFokus(b.typ, p.fokus);
    const daneben = art === 'technik' && !b.ids.some((id) => m.get(id)?.f.some((x) => f.includes(x)));
    return `<section class="karte" data-typ="${b.typ}">
      <header><h3>${info(b.typ).name}${b.gespielt ? ' ✓' : ''}</h3><button class="start" data-a="timer">▶ ${b.minuten} Min</button></header>
      ${daneben ? `<p class="hinweis">Zu ${esc(fokusText(f))} passt bei dieser Anzahl nichts. Ersatz:</p>` : ''}
      ${b.ids.map((id, i) => {
        const ex = m.get(id);
        if (!ex) return '';
        const k = `${b.typ}/${id}`;
        return `<details data-k="${k}" ${offen.has(k) ? 'open' : ''}><summary>${esc(ex.name)} <small>ca. ${Math.round(b.minuten / b.ids.length)} Min</small></summary>
          ${uebungHtml(ex, p.spieler, k)}
          <div class="reihe"><button data-a="tauschen" data-i="${i}">Tauschen</button><button data-a="raus" data-i="${i}">Entfernen</button></div>
        </details>${wahl && wahl.typ === b.typ && wahl.i === i ? auswahlHtml(b) : ''}`;
      }).join('')}
      ${wahl && wahl.typ === b.typ && wahl.i === null ? auswahlHtml(b) : ''}
      ${b.typ === 'spiel' ? teamsHtml(p) : ''}
      <div class="reihe werkzeug">
        <button data-a="min" data-d="-5">−5 Min</button><button data-a="min" data-d="5">+5 Min</button>
        <button data-a="dazu">+ Übung</button>
        <button data-a="hoch" aria-label="Block nach oben" ${bi ? '' : 'disabled'}>↑</button>
        <button data-a="weg" aria-label="Block streichen">✕</button>
      </div>
    </section>`;
  }).join('')}
  ${fehlen.length ? `<div class="reihe">${fehlen.map((x) => `<button data-a="blockdazu" data-t="${x.typ}">+ ${x.name}</button>`).join('')}</div>` : ''}
  <button class="haupt" data-a="beenden">Training beenden und bewerten</button>
  <div class="reihe"><button data-a="teilen">Einheit teilen</button><button data-a="neu">Neue Einheit</button></div>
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

function uebungenHtml() {
  const arten = { warm: 'Aufwärmen', technik: 'Technik und Taktik', spiel: 'Spielformen', ende: 'Abschluss' };
  const alle = L.alleUebungen(st.eigene);
  return `<div class="suchbereich"><button class="haupt" data-a="form">+ Eigene Übung</button>${suchfeld}
  ${Object.entries(arten).map(([a, name]) => `<div class="gruppe"><h2>${name}</h2>${alle.filter((e) => e.block === a).map((e) => {
    const w = st.bewertung[e.id];
    return `<details data-text="${suchtext(e)}" data-k="u/${e.id}" ${offen.has('u/' + e.id) ? 'open' : ''} class="${w === 'weg' ? 'aus' : ''}"><summary>${esc(e.name)} ${w === 'gut' ? '👍' : ''}${w === 'weg' ? '(nicht mehr)' : ''}</summary>
      ${uebungHtml(e, st.plan?.spieler ?? 12, 'u/' + e.id)}<p class="klein">${e.min}–${e.max} Spieler · Zuspieler ab ${e.z}</p>
      <div class="reihe">${w === 'weg' ? `<button data-a="zurueck" data-id="${e.id}">Wieder nutzen</button>` : `<button data-a="streichen" data-id="${e.id}">Streichen</button>`}
      ${e.id.startsWith('x') ? `<button data-a="form" data-id="${e.id}">Ändern</button><button data-a="loeschen" data-id="${e.id}">Löschen</button>` : ''}</div></details>`;
  }).join('')}</div>`).join('')}</div>`;
}

function formHtml() {
  const e = bearbeiten || { block: 'technik', name: '', f: [], min: 4, max: 18, z: 0, g: 0, text: '' };
  const opt = (v, n) => `<option value="${v}" ${e.block === v ? 'selected' : ''}>${n}</option>`;
  return `<form class="karte" id="uform"><h2>${bearbeiten ? 'Übung ändern' : 'Eigene Übung'}</h2>
    <label>Name <input name="name" required maxlength="80" value="${esc(e.name)}"></label>
    <label>Block <select name="block">${opt('warm', 'Aufwärmen')}${opt('technik', 'Technik / Taktik')}${opt('spiel', 'Spielform')}${opt('ende', 'Abschluss')}</select></label>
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
    <p class="klein">${v.spieler} Spieler</p><ul>${v.uebungen.map((id) => `<li>${esc(m.get(id)?.name || 'gelöschte Übung')}</li>`).join('')}</ul>
    <button data-a="verlaufweg" data-i="${i}">Eintrag löschen</button></section>`).reverse().join('')
    : '<p>Noch nichts gespeichert. Nach dem Training auf "Training beenden" tippen.</p>';
  return `${eintraege}<section class="karte"><h3>Sicherung</h3>
    <p class="klein">Alles liegt nur auf diesem Handy. Speichere ab und zu eine Datei mit Plan, Verlauf, Bewertungen und eigenen Übungen.</p>
    <button data-a="backup">Sicherung speichern</button>
    <label>Sicherung laden <input type="file" id="ladedatei" accept=".json,application/json"></label></section>`;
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
    : modus === 'neu' || !st.plan ? formNeu()
    : modus === 'beenden' ? beendenHtml() : planHtml();
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('an', b.dataset.s === seite));
  timerZeichnen();
  abspielen();
  zurueckMerken();
}

/* ---------- Zurück-Taste: erst zur Einheit, dann aus der App ---------- */
const tief = () => !!geteilt || seite !== 'plan' || !!wahl || modus === 'beenden' || (modus === 'neu' && !!st.plan);
function zurueckMerken() {
  if (tief() && !history.state?.tief) history.pushState({ tief: true }, '');
  else if (!tief() && history.state?.tief) history.back();
}
addEventListener('popstate', () => {
  if (!tief()) return;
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
  const k = el.querySelector('button');
  k.textContent = knopf;
  k.onclick = (ev) => { ev.stopPropagation(); el.hidden = true; tun(); };
  if (knopf === 'Rückgängig') meldungWeg = setTimeout(() => { el.hidden = true; }, 12000);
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
  $('#tpause').textContent = laeuft ? 'Pause' : 'Weiter';
  $('#tpause').hidden = rest === 0;
  const bi = st.plan?.bloecke.findIndex((b) => b.typ === t.typ) ?? -1;
  $('#tnext').hidden = !(bi >= 0 && st.plan.bloecke[bi + 1]);
  wachHalten(true); // bis "Stopp", auch bei Pause und Alarm
  uebungZeigen(t, rest);
  if (rest === 0 && bi >= 0 && !st.plan.bloecke[bi].gespielt) {
    st.plan.bloecke[bi].gespielt = true;
    speichern();
    if (seite === 'plan' && !modus && !geteilt) setTimeout(zeichnen);
  }
  if (rest === 0 && !alarm) {
    const los = () => { piep(); navigator.vibrate?.([300, 150, 300]); };
    los();
    alarm = setInterval(los, 2500); // bis "Stopp" oder "Nächster Block"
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
  const a = L.abschnitt(b.minuten, b.ids.length, rest);
  const name = karte().get(b.ids[a.i])?.name ?? '';
  el.textContent = `${b.ids.length > 1 ? `${a.i + 1}/${b.ids.length} ` : ''}${name}${a.wechsel === null ? '' : ` · Wechsel in ${L.uhr(a.wechsel)}`}`;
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
  speichern();
  zeichnen();
}
setInterval(() => { if (st.timer) timerZeichnen(); }, 250);
document.addEventListener('visibilitychange', () => { if (!document.hidden && st.timer) timerZeichnen(); });

/* ---------- Aktionen ---------- */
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
  if (d.s) { seite = d.s; modus = null; wahl = null; film = null; zeichnen(); return; }
  if (!d.a) return;
  const typ = k.closest('[data-typ]')?.dataset.typ;
  const p = st.plan;
  const b = p?.bloecke.find((x) => x.typ === typ);
  switch (d.a) {
    case 'zahl': {
      const neu = modus === 'neu' || !p;
      const ziel = neu ? entwurf : p;
      if (d.n === 'dauer') {
        const alt = ziel.dauer ?? L.DAUER.normal;
        const dauer = Math.min(L.DAUER.max, Math.max(L.DAUER.min, alt + Number(d.d) * L.DAUER.schritt));
        if (dauer === alt) return;
        if (neu) entwurf.dauer = dauer;
        else {
          st.plan = L.dauerAendern(p, dauer);
          const laeuft = st.plan.bloecke.find((x) => x.typ === st.timer?.typ);
          const vorher = p.bloecke.find((x) => x.typ === st.timer?.typ);
          if (laeuft) st.timer.t = L.timerAendern(st.timer.t, (laeuft.minuten - vorher.minuten) * 60000, Date.now());
        }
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
    case 'bauen':
      if (p && !confirm('Deine aktuelle Einheit wird ersetzt. Weiter?')) return;
      if (p) merken('Neue Einheit gebaut');
      st.plan = L.planen(bedingung(entwurf));
      st.letzte = { spieler: entwurf.spieler, zuspieler: entwurf.zuspieler, positionen: entwurf.positionen, dauer: entwurf.dauer };
      st.timer = null; modus = null; entwurf = null; offen.clear();
      scrollTo(0, 0);
      break;
    case 'neu': neuerEntwurf(); modus = 'neu'; scrollTo(0, 0); break;
    case 'abbrechen': modus = null; entwurf = null; bearbeiten = null; break;
    case 'timer': timerStarten(typ); return;
    case 'testton': piep(); navigator.vibrate?.(300); return;
    case 'ball': st.ball = d.ball; break;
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
      if (st.timer?.typ === typ) st.timer.t = L.timerAendern(st.timer.t, (b.minuten - alt) * 60000, Date.now());
      break;
    }
    case 'dazu': wahl = { typ, i: null }; break;
    case 'film': {
      if (film?.k === d.k) { film = null; break; }
      const szene = szene3d(d.id);
      film = { k: d.k, id: d.id, szene, t: 0, halt: 2000, pause: false, winkel: szene.voll ? 0.35 : 0.75 };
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
      wahl = { typ: x.typ, i: null };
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
    case 'tnext': timerStarten(p.bloecke[p.bloecke.findIndex((x) => x.typ === st.timer.typ) + 1].typ); return;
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
  if (ev.target.dataset.gespielt) gespielt[ev.target.checked ? 'add' : 'delete'](ev.target.dataset.gespielt);
  if (ev.target.id === 'ladedatei' && ev.target.files[0]) laden(ev.target.files[0]);
});

// Suche blendet nur aus, damit das Feld beim Tippen den Fokus behält
document.addEventListener('input', (ev) => {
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
  if (!confirm(`Sicherung laden? Sie ersetzt Plan, Verlauf (${d.verlauf.length} Trainings), Bewertungen und eigene Übungen auf diesem Handy.`)) return;
  merken('Sicherung geladen');
  st = { ...leer, ...d };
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
