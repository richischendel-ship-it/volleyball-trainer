import { BLOECKE, SCHWERPUNKTE } from './uebungen.js';
import * as L from './logik.js';
import { POSITIONEN, ROLLEN } from './rollen.js';
import { SZENEN3D, zeichne3d } from './drei_d.js';
import { ORTE, beteiligung } from './orga.js';
import { ANIMATIONEN, aufbauen, svg, bewegen } from './animationen.js';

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
let geteilt = null;
const offen = new Set();

const bedingung = (p) => ({ ...p, verlauf: st.verlauf, bewertung: st.bewertung, eigene: st.eigene });

function neuerEntwurf() {
  const p = st.plan;
  entwurf = { datum: L.naechstesTraining(), spieler: p?.spieler ?? 12, zuspieler: p?.zuspieler ?? 2, fokus: L.fokusVorschlag(st.verlauf) };
}

const zaehler = (name, wert, label) => `<div class="zaehler"><span>${label}</span><div>
  <button data-a="zahl" data-n="${name}" data-d="-1" aria-label="${label} weniger">−</button><b>${wert}</b>
  <button data-a="zahl" data-n="${name}" data-d="1" aria-label="${label} mehr">+</button></div></div>`;

function formNeu() {
  const e = entwurf;
  return `<section class="karte">
    <h2>Neue Einheit</h2>
    <label>Datum <input type="date" id="datum" value="${esc(e.datum)}"></label>
    ${zaehler('spieler', e.spieler, 'Spieler')}${zaehler('zuspieler', e.zuspieler, 'davon Zuspieler')}
    <p class="klein">Schwerpunkt (1 bis 2), vorausgewählt ist, was am längsten nicht dran war:</p>
    <div class="chips">${Object.entries(SCHWERPUNKTE).map(([k, n]) =>
      `<button data-a="fokus" data-f="${k}" class="chip ${e.fokus.includes(k) ? 'an' : ''}" aria-pressed="${e.fokus.includes(k)}">${n}${e.fokus.indexOf(k) >= 0 ? ` ${e.fokus.indexOf(k) + 1}` : ''}</button>`).join('')}</div>
    <button class="haupt" data-a="bauen" ${e.fokus.length ? '' : 'disabled'}>Einheit bauen</button>
    ${st.plan ? '<button data-a="abbrechen">Abbrechen</button>' : ''}
  </section>`;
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
  if (!b.info) return `<p class="orga"><b>Alle ${n} aktiv:</b> ${esc(L.gruppenText(ex, n))}</p>`;
  return `<p class="orga"><b>${b.wartend ? `${b.aktiv} aktiv, ${b.wartend} warten` : `Alle ${n} aktiv`}:</b> ${esc(b.info.rollen)}</p>
    ${b.wartend ? `<p class="orga wartet"><b>W · ${ORTE[b.info.ort].text}:</b> ${esc(b.info.warten)}</p>` : ''}`;
}

function film3dHtml(ex, n) {
  const w = warteSkizze(ex, n);
  return `<canvas class="feld3d" width="720" height="900" data-warte="${w?.anzahl ?? 0}" role="img" aria-label="3D-Animation: ${esc(ex.name)}"></canvas>
    <p class="klein">Gelb blockt, Rot greift an. Wischen dreht die Ansicht, Tippen hält an. Weiße Kreise sind Warteplätze. Pfeile zeigen den nächsten Lauf- und Ballweg.</p>`;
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
    ${an && film.drei ? film3dHtml(ex, n) : ''}
    ${an && !film.drei ? `<div data-a="halt">${svg(film.szene, esc(ex.name), warteSkizze(ex, n), ROLLEN[ex.id])}</div><p class="klein">Gelb und Rot sind die zwei Seiten, Z Zuspieler, A Außen, M Mitte, D Dia, L Libero, T Zuwerfer, gestrichelt W Warteposition. Pfeile zeigen den nächsten Schritt: schwarz Laufweg, weiß Ball. Schema mit wenigen Personen. Tippen hält an.</p>` : ''}`;
}

function abspielen() {
  cancelAnimationFrame(bild);
  if (!film) return;
  if (!$('.feld, .feld3d')) { film = null; return; }
  let vorher = performance.now();
  const schritt = (jetzt) => {
    const el = $('.feld, .feld3d');
    if (!el || !film) return;
    const dauer = Math.max(0, jetzt - vorher);
    // Die Startaufstellung steht kurz still, bevor es losgeht
    if (!film.pause) { if (film.halt > 0) film.halt -= dauer; else film.t += dauer / 1200; }
    vorher = jetzt;
    if (film.drei) {
      const anzahl = Number(el.dataset.warte);
      zeichne3d(el, film.szene, film.t, film.winkel, anzahl ? { punkte: [[-9, 104], [-9, 117], [-9, 130], [-9, 143], [-9, 156], [-9, 169]], anzahl } : null,
        Object.fromEntries(Object.entries({ ...ROLLEN[film.id], a: 'Angriff' }).map(([k, v]) => [k, POSITIONEN[v] ?? v])));
    } else bewegen(el, film.szene, film.t);
    bild = requestAnimationFrame(schritt);
  };
  bild = requestAnimationFrame(schritt);
}

function uebungHtml(ex, spieler, k) {
  return `${filmHtml(ex, k, spieler)}<p>${esc(ex.text)}</p>${orgaHtml(ex, spieler)}${ex.material ? `<p class="klein">Material: ${esc(ex.material)}</p>` : ''}`;
}

function auswahlHtml(b) {
  const p = st.plan;
  const schon = p.bloecke.flatMap((x) => x.ids);
  const liste = L.kandidaten(info(b.typ).art, L.blockFokus(b.typ, p.fokus), bedingung(p), schon, () => 0);
  return `<div class="auswahl">${liste.map((ex) =>
    `<button data-a="nehmen" data-id="${ex.id}"><b>${esc(ex.name)}</b><span>${ex.f.map((f) => SCHWERPUNKTE[f]).join(', ') || 'allgemein'}</span></button>`).join('')
    || '<p class="klein">Keine weitere passende Übung.</p>'}<button data-a="zu">Schließen</button></div>`;
}

function planHtml() {
  const p = st.plan;
  const m = karte();
  const gesamt = p.bloecke.reduce((n, b) => n + b.minuten, 0);
  const fehlen = BLOECKE.filter((x) => !p.bloecke.some((b) => b.typ === x.typ));
  return `<section class="kopf">
    <h2>${datumText(p.datum)} · ${esc(fokusText(p.fokus))}</h2>
    ${zaehler('spieler', p.spieler, 'Spieler')}${zaehler('zuspieler', p.zuspieler, 'davon Zuspieler')}
    <p class="klein">Gesamt: ${gesamt} Minuten</p>
    <button data-a="testton">Testton</button>
  </section>
  ${p.bloecke.map((b, bi) => {
    const art = info(b.typ).art;
    const f = L.blockFokus(b.typ, p.fokus);
    const daneben = art === 'technik' && !b.ids.some((id) => m.get(id)?.f.some((x) => f.includes(x)));
    return `<section class="karte" data-typ="${b.typ}">
      <header><h3>${info(b.typ).name}</h3><button class="start" data-a="timer">▶ ${b.minuten} Min</button></header>
      ${daneben ? `<p class="hinweis">Zu ${esc(fokusText(f))} passt bei dieser Anzahl nichts. Ersatz:</p>` : ''}
      ${b.ids.map((id, i) => {
        const ex = m.get(id);
        if (!ex) return '';
        const k = `${b.typ}/${id}`;
        return `<details data-k="${k}" ${offen.has(k) ? 'open' : ''}><summary>${esc(ex.name)}</summary>
          ${uebungHtml(ex, p.spieler, k)}
          <div class="reihe"><button data-a="tauschen" data-i="${i}">Tauschen</button><button data-a="raus" data-i="${i}">Entfernen</button></div>
        </details>${wahl && wahl.typ === b.typ && wahl.i === i ? auswahlHtml(b) : ''}`;
      }).join('')}
      ${wahl && wahl.typ === b.typ && wahl.i === null ? auswahlHtml(b) : ''}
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
  <div class="reihe"><button data-a="teilen">Einheit teilen</button><button data-a="neu">Neue Einheit</button></div>`;
}

function beendenHtml() {
  const m = karte();
  return `<section class="karte"><h2>Wie war’s?</h2><p class="klein">Tippen ist freiwillig. "Nicht mehr" wird nie wieder eingeplant.</p>
    ${st.plan.bloecke.flatMap((b) => b.ids).map((id) => `<div class="urteil"><span>${esc(m.get(id)?.name)}</span>
      <button data-a="urteil" data-id="${id}" data-w="gut" class="${urteil[id] === 'gut' ? 'an' : ''}">Gut</button>
      <button data-a="urteil" data-id="${id}" data-w="weg" class="${urteil[id] === 'weg' ? 'an' : ''}">Nicht mehr</button></div>`).join('')}
    <button class="haupt" data-a="fertig">Speichern</button><button data-a="abbrechen">Abbrechen</button></section>`;
}

function uebungenHtml() {
  const arten = { warm: 'Aufwärmen', technik: 'Technik und Taktik', spiel: 'Spielformen', ende: 'Abschluss' };
  const alle = L.alleUebungen(st.eigene);
  return `<button class="haupt" data-a="form">+ Eigene Übung</button>
  ${Object.entries(arten).map(([a, name]) => `<h2>${name}</h2>${alle.filter((e) => e.block === a).map((e) => {
    const w = st.bewertung[e.id];
    return `<details data-k="u/${e.id}" ${offen.has('u/' + e.id) ? 'open' : ''} class="${w === 'weg' ? 'aus' : ''}"><summary>${esc(e.name)} ${w === 'gut' ? '👍' : ''}${w === 'weg' ? '(nicht mehr)' : ''}</summary>
      ${filmHtml(e, 'u/' + e.id, st.plan?.spieler ?? 12)}<p>${esc(e.text)}</p>${orgaHtml(e, st.plan?.spieler ?? 12)}<p class="klein">${e.min}–${e.max} Spieler · Zuspieler ab ${e.z}</p>
      <div class="reihe">${w === 'weg' ? `<button data-a="zurueck" data-id="${e.id}">Wieder nutzen</button>` : `<button data-a="streichen" data-id="${e.id}">Streichen</button>`}
      ${e.id.startsWith('x') ? `<button data-a="form" data-id="${e.id}">Ändern</button><button data-a="loeschen" data-id="${e.id}">Löschen</button>` : ''}</div></details>`;
  }).join('')}`).join('')}`;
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
    <label>Zuspieler ab <input type="number" name="z" min="0" max="3" value="${e.z}"></label>
    <label>Gruppengröße (0 = alle) <input type="number" name="g" min="0" max="18" value="${e.g}"></label></div>
    <label>Beschreibung <textarea name="text" rows="4" maxlength="600">${esc(e.text)}</textarea></label>
    <button class="haupt">Speichern</button><button type="button" data-a="abbrechen">Abbrechen</button></form>`;
}

function verlaufHtml() {
  const m = karte();
  return st.verlauf.length ? [...st.verlauf].reverse().map((v) => `<section class="karte"><h3>${datumText(v.datum)} · ${esc(fokusText(v.fokus))}</h3>
    <p class="klein">${v.spieler} Spieler</p><ul>${v.uebungen.map((id) => `<li>${esc(m.get(id)?.name || 'gelöschte Übung')}</li>`).join('')}</ul></section>`).join('')
    : '<p>Noch nichts gespeichert. Nach dem Training auf "Training beenden" tippen.</p>';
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
function piep() {
  if (!ton) return;
  ton.resume().catch(() => {});
  for (let i = 0; i < 3; i++) {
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
  if (!t) { el.className = ''; alarmAus(); wachHalten(false); return; }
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
  if (rest === 0 && !alarm) {
    const los = () => { piep(); navigator.vibrate?.([300, 150, 300]); };
    los();
    alarm = setInterval(los, 2500); // bis "Stopp" oder "Nächster Block"
  }
  if (rest > 0) alarmAus();
}
function timerStarten(typ) {
  tonBereit();
  alarmAus();
  const b = st.plan.bloecke.find((x) => x.typ === typ);
  st.timer = { typ, t: L.timerStart(L.timerNeu(b.minuten), Date.now()) };
  speichern();
  timerZeichnen();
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
  if (film && ev.target.closest('[data-a=halt]')) { film.pause = !film.pause; return; }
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
      const ziel = modus === 'neu' || !p ? entwurf : { spieler: p.spieler, zuspieler: p.zuspieler };
      const [min, max] = d.n === 'spieler' ? [4, 18] : [0, 3];
      const wert = Math.min(max, Math.max(min, ziel[d.n] + Number(d.d)));
      if (wert === ziel[d.n]) return;
      ziel[d.n] = wert;
      if (ziel !== entwurf) { st.plan = L.anpassen(p, bedingung({ ...p, ...ziel })); wahl = null; film = null; }
      break;
    }
    case 'fokus': {
      const f = d.f;
      entwurf.fokus = entwurf.fokus.includes(f) ? entwurf.fokus.filter((x) => x !== f) : [...entwurf.fokus, f].slice(-2);
      break;
    }
    case 'bauen':
      if (p && !confirm('Deine aktuelle Einheit wird ersetzt. Weiter?')) return;
      st.plan = L.planen(bedingung(entwurf));
      st.timer = null; modus = null; entwurf = null; offen.clear();
      scrollTo(0, 0);
      break;
    case 'neu': neuerEntwurf(); modus = 'neu'; scrollTo(0, 0); break;
    case 'abbrechen': modus = null; entwurf = null; bearbeiten = null; break;
    case 'timer': timerStarten(typ); return;
    case 'testton': piep(); navigator.vibrate?.(300); return;
    case 'min': {
      const alt = b.minuten;
      b.minuten = Math.min(120, Math.max(5, alt + Number(d.d)));
      if (st.timer?.typ === typ) st.timer.t = L.timerAendern(st.timer.t, (b.minuten - alt) * 60000, Date.now());
      break;
    }
    case 'dazu': wahl = { typ, i: null }; break;
    case 'film': {
      const drei = SZENEN3D[d.id];
      film = film?.k === d.k ? null
        : { k: d.k, id: d.id, drei: !!drei, szene: drei || aufbauen(ANIMATIONEN[d.id]), t: 0, halt: 2000, pause: false, winkel: 0.75 };
      break;
    }
    case 'tauschen': wahl = { typ, i: Number(d.i) }; break;
    case 'zu': wahl = null; break;
    case 'nehmen':
      L.blockAendern(b, wahl.i, d.id);
      wahl = null;
      break;
    case 'raus': L.blockAendern(b, Number(d.i), null); wahl = null; break;
    case 'hoch': {
      const i = p.bloecke.indexOf(b);
      [p.bloecke[i - 1], p.bloecke[i]] = [b, p.bloecke[i - 1]];
      break;
    }
    case 'weg':
      if (!confirm(`Block "${info(typ).name}" streichen?`)) return;
      p.bloecke = p.bloecke.filter((x) => x !== b);
      if (st.timer?.typ === typ) st.timer = null;
      break;
    case 'blockdazu': {
      const x = info(d.t);
      p.bloecke.push({ typ: x.typ, minuten: x.minuten, ids: [] });
      p.bloecke.sort((a, c) => BLOECKE.indexOf(info(a.typ)) - BLOECKE.indexOf(info(c.typ)));
      wahl = { typ: x.typ, i: null };
      break;
    }
    case 'beenden': modus = 'beenden'; urteil = {}; scrollTo(0, 0); break;
    case 'urteil': urteil[d.id] = urteil[d.id] === d.w ? undefined : d.w; break;
    case 'fertig':
      for (const [id, w] of Object.entries(urteil)) if (w) st.bewertung[id] = w;
      st.verlauf.push({ datum: p.datum, spieler: p.spieler, fokus: p.fokus, uebungen: p.bloecke.flatMap((x) => x.ids) });
      st.plan = null; st.timer = null; modus = null; seite = 'verlauf'; scrollTo(0, 0);
      break;
    case 'teilen': teilen(); return;
    case 'form': bearbeiten = st.eigene.find((e) => e.id === d.id) || null; modus = 'form'; scrollTo(0, 0); break;
    case 'streichen': st.bewertung[d.id] = 'weg'; break;
    case 'zurueck': delete st.bewertung[d.id]; break;
    case 'loeschen':
      if (!confirm('Eigene Übung endgültig löschen?')) return;
      st.eigene = st.eigene.filter((e) => e.id !== d.id);
      if (p) p.bloecke.forEach((x) => { x.ids = x.ids.filter((i) => i !== d.id); delete x.soll; });
      break;
    case 'annehmen':
      if (p && !confirm('Deine aktuelle Einheit wird ersetzt. Weiter?')) return;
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
    case 'tstop': st.timer = null; break;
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
});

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
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
