// Schematische Animationen von oben. Feld 90 × 180, Netz bei y = 90.
// Spieler:  "A:45,150"  Großbuchstabe = gelb, Kleinbuchstabe = rot (Gegenseite)
// Schritt:  "*A" Ball zu A · "*45,80" Ball zum Punkt · "A>45,100" A läuft · "A^" A springt
// start:    Wer oder wo der Ball am Anfang ist ('' = ohne Ball)

import { POSITIONEN } from './rollen.js';

const d = (spieler, start, schritte, matten = '') => ({ spieler, start, schritte, matten });

export const ANIMATIONEN = {
  // Aufwärmen
  w01: d('A:3,175 B:3,160 C:3,145', '', ['A>3,5 B>3,20 C>3,35', 'A>87,5 B>72,5 C>57,5', 'A>87,175 B>87,160 C>87,145', 'A>3,175 B>18,175 C>33,175']),
  w02: d('A:25,115 B:25,160 C:65,115 D:65,160', 'A', ['*B', 'A^', '*A', 'C^', '*B A>25,105 B>25,170', '*A']),
  w03: d('A:25,115 B:25,155 C:65,115 D:65,155', 'A', ['*B', '*A', '*B A^', '*A']),
  w04: d('A:20,120 B:60,140 C:45,105 a:25,60 b:70,40 c:45,75', 'B', ['*A A>20,110', '*C C^', '*b b>60,45', '*c', '*a a^', '*B']),
  w05: d('A:45,105 B:45,135 C:45,165', 'A', ['*B', '*C A>45,135 B>45,105', '*B', '*A C>45,135 B>45,165']),
  w06: d('A:75,98 B:75,115 C:75,130', '', ['A>45,98 B>75,98', 'A^', 'A>15,98 B>45,98 C>75,98', 'A^ B^', 'A>15,130 B>15,98 C>45,98']),
  w07: d('A:20,125 B:45,150 C:70,125', '', ['A^', 'B^', 'C^', 'A>45,150 B>70,125 C>20,125'], '20,125 45,150 70,125'),
  w08: d('A:30,150 B:60,150 T:45,105', 'T', ['*30,135 A>30,137', '*T A>30,150', '*60,135 B>60,137', '*T B>60,150'], '30,135 60,135'),
  w09: d('A:45,105 B:68,125 C:60,155 D:30,155 E:22,125', 'A', ['*C', '*E', '*B', '*D', '*A']),
  w10: d('Z:75,150 B:15,100 C:45,100 D:15,150 E:45,160 F:75,100', '', ['Z>65,96 D>20,135', 'Z>75,100 F>45,100 C>15,100 B>15,150 E>75,150 D>45,160', 'Z>75,150 C>20,115 B>40,150']),

  // Aufschlag
  a01: d('A:75,184 B:45,184 s:60,20', 'A', ['*75,25 A^', '*B', '*15,25 B^', '*A', '*45,20 A^', '*A'], '15,25 45,20 75,25'),
  a02: d('A:20,184 B:45,184 C:70,184', 'A', ['*20,40 A^', '*B', '*45,40 B^', '*C', '*70,40 C^', '*A']),
  a03: d('A:30,184 B:60,184 c:30,20 d:60,20', 'A', ['A>30,160', '*c A^', 'A>30,184 d>60,30', '*B', '*d B^ B>60,160']),
  a04: d('s:70,-4 A:20,150 B:45,160 C:70,150 Z:62,98', 's', ['*B s^ s>70,-4', '*Z B>45,150', '*70,100', '*s s>70,-4']),

  // Annahme
  n01: d('s:45,-4 A:28,150 B:62,150 Z:62,98', 's', ['*A s^', '*Z A>30,145', '*s', '*B s^', '*Z B>60,145', '*s']),
  n02: d('s:20,-4 t:70,-4 A:18,145 L:45,155 C:72,145 Z:65,96', 's', ['*L s^', '*Z L>45,148', '*t', '*A t^', '*Z A>20,138', '*s']),
  n03: d('s:45,-4 A:20,145 B:60,150 Z:65,97 M:45,125', 's', ['*B s^', '*Z M>48,100 A>8,125', '*12,98 A>12,103', '*30,45 A^', '*s']),
  n04: d('t:45,60 A:30,155 B:60,165', 't', ['*A', '*65,98 A>30,145', '*t A>75,160 B>30,155', '*B', '*65,98'], '65,98'),

  // Zuspiel
  z01: d('A:45,160 Z:60,100 C:12,105', 'A', ['*Z', '*C Z^', 'C>45,160 A>60,100 Z>12,105', '*A']),
  z02: d('Z:75,150 B:45,150 C:12,105', 'B', ['Z>63,97', '*Z', '*C Z^', '*B', 'Z>75,150', 'Z>63,97 *Z', '*45,100 Z^']),
  z03: d('A:45,145 Z:55,102 C:12,108', 'A', ['*Z', '*12,96 Z^', '*C', '*A'], '12,96'),
  z04: d('T:45,150 Z:62,97 M:45,125', 'T', ['*Z M>50,108', '*54,95 M>52,100 M^', '*45,50', '*T M>45,125']),
  z05: d('T:45,160 Z:62,97 A:5,130 M:40,125 D:88,130', 'T', ['*Z A>10,112 M>50,108 D>82,112', 'M>55,100 M^ A>12,104 D>80,104', '*12,95 A^', '*20,40']),

  // Angriff
  g01: d('A:5,130 D:85,130 Z:55,98', 'A', ['*Z', '*12,97 A>12,105 Z^', '*10,30 A^', '*D A>5,130', '*Z', '*78,97 D>78,105', '*80,30 D^']),
  g02: d('A:15,135 B:60,120', 'B', ['A>15,115', '*14,98 A>15,108', '*30,50 A^', '*B A>15,135']),
  g03: d('T:45,140 Z:60,98 A:45,175 B:80,175', 'T', ['*Z A>45,150', '*45,118 A>45,128', '*20,20 A^', '*T A>80,175 B>45,175'], '20,20 70,20'),
  g04: d('T:40,150 Z:55,98 A:5,130 b:30,82 c:60,82', 'T', ['*Z A>12,115 b>14,84', '*12,97 A>12,104', 'A^ b^ *5,60', '*T A>5,130 b>30,82']),

  // Block
  b01: d('T:60,75 A:45,100', 'T', ['*45,90', 'A^ *45,102', '*T', '*T']),
  b02: d('a:45,80 B:45,100', '', ['a>15,80 B>15,100', 'a^ B^', 'a>70,80 B>70,100', 'a^ B^', 'a>45,80 B>45,100']),
  b03: d('M:45,98 A:12,98 t:15,65 s:75,65', 't', ['*14,84 M>25,98', 'A^ M^', '*s M>45,98', '*76,84 M>62,98', 'M^']),
  b04: d('z:60,83 a:10,70 m:40,70 M:45,98 A:15,98 D:75,98 E:30,150 F:65,150', 'z', ['*z', '*12,84 a>12,80', 'M>25,98 A^ M^ a^', 'E>20,135 *E', '*z M>45,98']),

  // Abwehr
  d01: d('T:45,100 A:45,160 Z:70,125', 'T', ['*A T^', '*Z A>45,150', '*T Z^', '*A T^']),
  d02: d('a:12,75 b:78,75 A:15,140 B:45,165 C:75,140', 'a', ['a^', '*C', '*b', 'b^ A>20,135', '*A', '*a']),
  d03: d('t:45,40 Z:60,98 A:15,110 B:45,150 C:75,150', 't', ['*B B>45,135', '*Z A>5,125', '*12,97 A>12,105', '*30,40 A^', '*t']),
  d04: d('Z:55,115 A:12,105 B:25,125 C:5,140 b:12,82', 'Z', ['*12,98', 'A^ b^ B>22,110 C>8,120', '*B', '*Z', '*45,100']),

  // 5:1
  s01: d('s:45,-4 Z:75,150 A:15,100 M:45,100 B:20,145 L:45,155 C:70,140', 's', ['*L s^ Z>62,97', '*Z A>8,118 M>48,108', '*12,96 A>12,104', 'A^ *25,30', '*s']),
  s02: d('A:15,98 Z:75,140 T:45,160', 'T', ['A^ Z^', 'A>8,125 Z>62,98', '*Z', '*12,96 A>12,105', '*20,40 A^']),
  s03: d('Z:75,98 A:12,100 M:45,100 T:45,155', 'T', ['*Z', '*12,96', '*30,40 A^', '*T Z>75,150', 'Z>60,97 *Z', '*45,96 M^']),

  // Alle gleichzeitig
  n05: d('A:15,135 B:45,135 C:75,135', 'A', ['*B', '*C B>45,140', '*A B>45,135']),
  n06: d('s:22,-4 u:68,-4 A:12,150 B:32,150 E:22,98 C:58,150 D:78,150 F:68,98', 's', ['*A s^', '*E', '*s', '*C u^', '*F', '*u']),
  g05: d('A:20,125 B:70,125', 'A', ['*45,125', '*B', '*45,125', '*A']),
  b05: d('A:45,100 T:45,70 C:15,100', 'T', ['A>68,100', 'A>45,100', 'A^ *45,78', '*T']),
  d05: d('A:45,105 B:45,150', 'A', ['*B', '*A B>25,150', '*B', '*A B>65,150', '*B B>45,150']),
  s04: d('Z:65,115 A:15,110 B:30,150 T:45,98 z:25,65 a:75,70 b:60,30 t:45,82', 'T', ['*B Z>63,97', '*Z A>12,118 a>78,62 z>27,83', '*14,100 A>12,104 A^', '*A a>75,76 a^', '*T A>15,110 Z>65,115 z>25,65 a>75,70']),
  s05: d('T:45,140 A:75,160 C:15,100', 'T', ['A>60,100', '*A', '*C A^', '*T A>75,160']),

  // Spielformen
  p01: d('A:30,145 B:60,120 a:30,35 b:60,60', 'a', ['*A', '*B', '*A A>45,110', 'A^ *b', '*a', '*B']),
  p02: d('A:20,115 B:70,115 C:45,155 a:20,65 b:70,65 c:45,-4', 'c', ['*C c>45,25', 'B>55,96 *B', '*A', 'A^ *c', '*b', '*a']),
  p03: d('A:45,100 B:15,125 C:75,125 D:45,160 a:45,80 b:15,55 c:75,55 e:45,-4', 'e', ['*D e>45,20', '*A', '*B', 'B^ *c', '*a', '*b']),
  p04: d('Z:75,100 A:15,100 M:45,100 B:15,150 C:45,160 D:75,150 z:15,80 a:75,80 m:45,80 b:75,30 c:45,20 e:15,-4', 'e', ['*C e>15,30', '*Z', '*A', 'A^ m>65,82 a^ *e', '*z', '*m m^', '*D']),
  p05: d('Z:60,90 A:15,115 M:45,140 B:70,150 a:15,65 m:45,40 b:70,30', 'B', ['*Z', '*A', 'A^ *m', '*Z', '*a', 'a^ *M']),
  p06: d('s:70,-4 t:45,10 A:20,145 B:60,150 Z:65,98 a:20,40 z:30,82 b:70,45', 's', ['*B s^', '*Z', '*A A>12,105', 'A^ *a', '*z', '*b b^', '*t', '*B']),
  p07: d('A:20,105 B:70,105 C:45,150 a:20,75 b:70,75 c:45,-4', 'c', ['*C c>45,30', '*A', '*B', 'B^ a^ *45,45', '*c']),
  p08: d('s:45,-4 A:20,145 B:60,150 Z:65,98 M:45,108 a:15,80 m:45,80 b:45,30', 's', ['*B s^', '*Z A>8,122', '*12,96 A>12,104', 'A^ m>18,82 a^ m^ *25,40', '*b']),
  p09: d('A:45,135 a:45,45', 'A', ['*45,30 a>45,35', '*a', '*25,150 A>28,145', '*A', '*70,55 a>65,55']),

  // Abschluss
  e01: d('A:25,184 B:65,184', 'A', ['*20,25 A^', '*B', '*70,25 B^', '*A', '*45,40 A^'], '20,25 45,40 70,25'),
  e02: d('A:5,175 B:5,160', '', ['A>5,5 B>5,20', 'A>85,5 B>70,5', 'A>60,120 B>30,120', 'A^ B^']),
  e03: d('A:25,130 B:65,130 C:45,155', '', ['A^ B^', 'C^', 'A^ B^', 'C^'], '25,130 65,130 45,155'),
  e04: d('A:25,120 B:60,150 a:60,60 b:30,-4', 'b', ['*B b>30,30', '*A', 'A^ *a', '*b', 'b^ *B']),
};

const punkt = (s) => s.split(',').map(Number);

/** Wandelt die Kurzschrift in Zustände je Schritt um. */
export function aufbauen(a) {
  let pos = Object.fromEntries(a.spieler.split(' ').map((t) => {
    const [id, xy] = t.split(':');
    return [id, punkt(xy)];
  }));
  let ball = a.start || null;
  const bilder = [{ pos, ball, sprung: [] }];
  for (const schritt of a.schritte) {
    pos = { ...pos };
    const sprung = [];
    for (const t of schritt.split(' ')) {
      if (t.startsWith('*')) ball = t.slice(1);
      else if (t.endsWith('^')) sprung.push(t.slice(0, -1));
      else {
        const [id, xy] = t.split('>');
        pos[id] = punkt(xy);
      }
    }
    bilder.push({ pos, ball, sprung });
  }
  // Zurück zum Anfang, damit die Wiederholung nicht springt
  bilder.push({ ...bilder[0], sprung: [] });
  return { bilder, matten: a.matten ? a.matten.split(' ').map(punkt) : [] };
}

// Der Ball liegt neben der Person, die ihn hat
const ballOrt = (ball, pos) => (pos[ball] ? [pos[ball][0] + 5, pos[ball][1] - 5] : punkt(ball));
const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

/** Zustand zum Zeitpunkt t (in Schritten, läuft endlos). */
export function zustand(szene, t) {
  const n = szene.bilder.length - 1;
  const z = ((t % n) + n) % n;
  const k = Math.floor(z);
  const r = z - k;
  const u = r * r * (3 - 2 * r);
  const a = szene.bilder[k];
  const b = szene.bilder[k + 1];
  const spieler = Object.keys(a.pos).map((id) => ({
    id, xy: mix(a.pos[id], b.pos[id], u), hoch: b.sprung.includes(id) ? Math.sin(Math.PI * r) : 0,
  }));
  const ball = a.ball === null ? null : {
    xy: mix(ballOrt(a.ball, a.pos), ballOrt(b.ball, b.pos), u),
    hoch: a.ball === b.ball ? 0 : Math.sin(Math.PI * r),
  };
  return { spieler, ball };
}

export const amStart = (szene, t) => t % (szene.bilder.length - 1) < 0.35;

/** Wege im kommenden Schritt. Der Rücksprung zum Anfang bekommt keine Pfeile. */
export function pfeile(szene, t) {
  const n = szene.bilder.length - 1;
  const k = Math.floor(((t % n) + n) % n);
  if (k === n - 1) return [];
  const a = szene.bilder[k];
  const b = szene.bilder[k + 1];
  const liste = Object.keys(a.pos).map((id) => ({ von: a.pos[id], nach: b.pos[id], ball: false }));
  if (a.ball !== null && a.ball !== b.ball) liste.push({ von: ballOrt(a.ball, a.pos), nach: ballOrt(b.ball, b.pos), ball: true });
  return liste.filter((p) => Math.hypot(p.nach[0] - p.von[0], p.nach[1] - p.von[1]) > 9);
}

// Anfang und Ende etwas kürzen, damit die Spitze nicht unter dem Kreis liegt
function pfeilPfad({ von, nach, ball }) {
  const winkel = Math.atan2(nach[1] - von[1], nach[0] - von[0]);
  const ab = (p, d, w = winkel) => `${(p[0] + d * Math.cos(w)).toFixed(1)},${(p[1] + d * Math.sin(w)).toFixed(1)}`;
  const spitze = [nach[0] - (ball ? 4 : 7) * Math.cos(winkel), nach[1] - (ball ? 4 : 7) * Math.sin(winkel)];
  return `<path class="weg ${ball ? 'ballweg' : ''}" d="M${ab(von, ball ? 4 : 7)}L${ab(spitze, 0)}"/>
    <path class="spitze ${ball ? 'ballweg' : ''}" d="M${ab(spitze, 2)}L${ab(spitze, -4, winkel - 0.5)}L${ab(spitze, -4, winkel + 0.5)}Z"/>`;
}

/** Grundgerüst als SVG. Bewegt werden danach nur die Attribute. */
export function svg(szene, titel, warte = null, rollen = {}) {
  const start = zustand(szene, 0);
  return `<svg class="feld start" viewBox="-14 -14 118 214" role="img" aria-label="Animierte Skizze: ${titel}">
    <rect class="boden" x="0" y="0" width="90" height="180"/>
    <path class="linie" d="M0 60H90M0 120H90"/>
    <path class="netz" d="M-6 90H96"/>
    ${warte ? warte.punkte.slice(0, warte.anzahl).map(([x, y], i, a) => `<g class="warte" transform="translate(${x},${y})"><circle r="5.5"/><text y="2.5">${i === a.length - 1 && warte.anzahl > a.length ? `+${warte.anzahl - a.length + 1}` : 'W'}</text></g>`).join('') : ''}
    ${szene.matten.map(([x, y]) => `<rect class="matte" x="${x - 9}" y="${y - 6}" width="18" height="12" rx="2"/>`).join('')}
    <g class="pfeile">${pfeile(szene, 0).map(pfeilPfad).join('')}</g>
    ${start.spieler.map((s) => `<g data-id="${s.id}" class="${s.id === s.id.toUpperCase() ? 'wir' : 'sie'}" transform="translate(${s.xy})"><circle r="6.5"/><text y="2.8">${rollen[s.id] ?? ('Tt'.includes(s.id) ? 'T' : '')}</text>${rollen[s.id] ? `<text class="name" y="${s.id === s.id.toUpperCase() ? 14 : -9.5}">${POSITIONEN[rollen[s.id]]}</text>` : ''}</g>`).join('')}
    ${start.ball ? `<circle class="ball" r="3.6" cx="${start.ball.xy[0]}" cy="${start.ball.xy[1]}"/>` : ''}
  </svg>`;
}

/** Setzt ein vorhandenes SVG auf den Zeitpunkt t. */
export function bewegen(el, szene, t) {
  const z = zustand(szene, t);
  // Ausgeschriebene Positionen nur in der Startaufstellung
  el.classList.toggle('start', amStart(szene, t));
  // Pfeile nur neu setzen, wenn ein neuer Schritt beginnt
  const wege = el.querySelector('.pfeile');
  const schritt = String(Math.floor(t));
  if (wege.dataset.schritt !== schritt) {
    wege.dataset.schritt = schritt;
    wege.innerHTML = pfeile(szene, t).map(pfeilPfad).join('');
  }
  for (const s of z.spieler) {
    el.querySelector(`[data-id="${s.id}"]`).setAttribute('transform', `translate(${s.xy}) scale(${1 + s.hoch * 0.45})`);
  }
  const ball = el.querySelector('.ball');
  if (ball && z.ball) {
    ball.setAttribute('cx', z.ball.xy[0]);
    ball.setAttribute('cy', z.ball.xy[1]);
    ball.setAttribute('r', 3.6 + z.ball.hoch * 2.4);
  }
}
