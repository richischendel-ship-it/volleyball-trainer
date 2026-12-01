// Schematische Animationen von oben. Feld 90 × 180, Netz bei y = 90.
// Spieler:  "A:45,150"  Großbuchstabe = gelb, Kleinbuchstabe = rot (Gegenseite)
// Schritt:  "*A" Ball zu A · "*45,80" Ball zum Punkt · "A>45,100" A läuft · "A^" A springt
// start:    Wer oder wo der Ball am Anfang ist ('' = ohne Ball)
//           "A!" A schlägt in diesem Schritt (Anwurf, Armschwung, harter Ball), im selben Schritt wie das Ziel.
//           Mit "A^" im selben Schritt: Sprungschlag oder Sprungaufschlag. Werfen und Pässe bekommen kein "!".
// Angriff:  Anlauf, Pass und Sprung in EINEM Schritt ("A>12,103 *A A^"), im nächsten Schritt der Schlag.
//           So kommt der Ball oben zum Angreifer, nie erst am Boden. Genauso Block mit Ballkontakt und Fangen im Sprung.
// Ball zu einem Punkt (am Boden) nur, wenn er dort wirklich landet (Punkt, Zielmatte, Aufsetzer).
// Aufschläger stehen hinter der Grundlinie (y < 0 oder y > 180).

import { POSITIONEN } from './rollen.js';

const d = (spieler, start, schritte, matten = '') => ({ spieler, start, schritte, matten });

// Wechsel: ringe = [['A','B','C']] heißt A übernimmt den Platz von B, B den von C, C den von A.
// Die Schritte beschreiben einen Durchgang samt Wechsel; sie werden so oft mit getauschten Personen wiederholt,
// bis alle wieder am Start stehen. Der letzte Schritt gibt den Ball an den nächsten Anfangenden.
// Die Wege (um die Pfosten, nie unter dem Netz) stehen damit sichtbar im Ablauf.
// spiegel: in jedem zweiten Durchgang liegen die Plätze auf der anderen Netzseite (Rollentausch über das Netz).
const mitWechsel = (wechsel, a) => ({ ...a, wechsel });
const ggt = (a, b) => (b ? ggt(b, a % b) : a);
function reihum(wechsel, a, spiegel = false) {
  const runden = wechsel.reduce((n, ring) => (n * ring.length) / ggt(n, ring.length), spiegel ? 2 : 1);
  const schritte = [];
  for (let r = 0; r < runden; r++) {
    const tausch = {};
    for (const ring of wechsel) ring.forEach((id, i) => { tausch[id] = ring[(((i - r) % ring.length) + ring.length) % ring.length]; });
    const wer = (id) => tausch[id] ?? id;
    const ort = (xy) => { const [x, y] = xy.split(',').map(Number); return `${x},${spiegel && r % 2 ? 180 - y : y}`; };
    for (const schritt of a.schritte) {
      schritte.push(schritt.split(' ').map((t) => {
        if (t.startsWith('*')) return `*${t.includes(',') ? ort(t.slice(1)) : wer(t.slice(1))}`;
        const [, id, rest] = t.match(/^([A-Za-z]+)(.*)$/);
        return wer(id) + (rest.startsWith('>') ? `>${ort(rest.slice(1))}` : rest);
      }).join(' '));
    }
  }
  return mitWechsel(wechsel, { ...a, schritte });
}


// Laufrunde um das Feld (w01): Rechteck knapp neben den Linien, links nach oben, oben nach rechts, rechts nach unten, unten nach links.
// laufPunkt(s) liefert den Ort nach s Einheiten Weg; verteilen3d.js setzt weitere Läufer auf dieselbe Runde.
const LAUF_ECKEN = [[-8, 188], [-8, -8], [98, -8], [98, 188]];
export const LAUF_LAENGE = 604;
export const LAUF_SCHRITT = LAUF_LAENGE / 12; // zwölf Schritte je Runde, so schneidet niemand eine Ecke weit ab
export function laufPunkt(s) {
  let rest = ((s % LAUF_LAENGE) + LAUF_LAENGE) % LAUF_LAENGE;
  for (let i = 0; i < 4; i++) {
    const [x, y] = LAUF_ECKEN[i], [x2, y2] = LAUF_ECKEN[(i + 1) % 4];
    const l = Math.abs(x2 - x) + Math.abs(y2 - y);
    if (rest <= l) return [Math.round(x + ((x2 - x) * rest) / l), Math.round(y + ((y2 - y) * rest) / l)];
    rest -= l;
  }
  return LAUF_ECKEN[0];
}
const LAUF_ABSTAND = [13, 28, 43]; // A, B, C an der linken Seitenlinie
const LAUF_START = ['A', 'B', 'C'].map((id, i) => `${id}:${laufPunkt(LAUF_ABSTAND[i])}`).join(' ');
const LAUF_SCHRITTE = Array.from({ length: 11 }, (_, k) => ['A', 'B', 'C'].map((id, i) => `${id}>${laufPunkt(LAUF_ABSTAND[i] + (k + 1) * LAUF_SCHRITT)}`).reverse().join(' '));

/** m Personen im Kreis um (cx, cy): "A:x,y B:x,y …", beginnend oben */
const kreisStart = (cx, cy, r, m) => Array.from({ length: m }, (_, i) => {
  const w = -Math.PI / 2 + (2 * Math.PI * i) / m;
  return `${String.fromCharCode(65 + i)}:${Math.round(cx + r * Math.cos(w))},${Math.round(cy + r * Math.sin(w))}`;
}).join(' ');

// Eine Seite um 180 Grad drehen (Spieler gelb <-> rot, Punkte (x, y) -> (90 - x, 180 - y)): gleiche Folge für die Gegenseite
const drehPunkt = (xy) => { const [x, y] = xy.split(',').map(Number); return `${90 - x},${180 - y}`; };
const tauschId = (id) => (id === id.toUpperCase() ? id.toLowerCase() : id.toUpperCase());
const drehen = (schritt) => schritt.split(' ').map((t) => {
  if (t.startsWith('*')) return `*${t.includes(',') ? drehPunkt(t.slice(1)) : tauschId(t.slice(1))}`;
  const [, id, rest] = t.match(/^([A-Za-z]+)(.*)$/);
  return tauschId(id) + (rest.startsWith('>') ? `>${drehPunkt(rest.slice(1))}` : rest);
}).join(' ');
const S04_GELB = ['*B Z>63,97', '*Z A>10,122', 'A>13,103 *A A^', 'A>13,112', '*T A>15,110 Z>65,115'];

export const ANIMATIONEN = {
  // Aufwärmen
  w01: d(LAUF_START, '', LAUF_SCHRITTE),
  w02: d('A:25,115 B:25,160 C:65,115 D:65,160', 'A', ['*B', '*A', '*25,138 A!', '*B', '*A A>25,103 B>25,176', '*B A!', '*A B! A>25,115 B>25,160']),
  w03: d('A:25,108 B:25,165 C:65,108 D:65,165', 'A', ['*B', '*A', '*B', '*A A^', '*B A! A^', '*A']),
  w04: d('A:20,120 B:60,140 C:45,105 a:25,60 b:70,40 c:45,75', 'B', ['*A A>20,110', '*C C^', '*b b>60,45', '*c', '*a a^', '*B']),
  w05: d('A:45,105 B:45,135 C:45,165', 'A', ['*B', '*C A>57,135 B>33,105', '*A A>45,135 B>45,105', '*B C>57,135 A>33,165', '*C C>45,135 A>45,165', '*A B>57,135 C>33,105', '*B B>45,135 C>45,105', '*C A>57,135 B>33,165', '*A A>45,135 B>45,165', '*B C>57,135 A>33,105', '*C C>45,135 A>45,105', '*A B>57,135 C>33,165']),
  w06: d('A:75,98 B:75,115 C:75,130', '', ['A^', 'A>45,98 B>75,98 C>75,115', 'A^ B^', 'A>15,98 B>45,98 C>75,98', 'A^ B^ C^', 'A>8,125 B>15,98 C>45,98', 'A>30,145 B^ C^', 'A>62,135 B>8,125 C>15,98', 'A>75,98 B>30,145 C^', 'B>75,115 C>8,125', 'C>75,130']),
  w07: d('A:20,125 B:45,150 C:70,125', '', ['A^ B^ C^', 'A>45,150 B>70,125 C>20,125', 'A^ B^ C^', 'A>70,125 B>20,125 C>45,150', 'A^ B^ C^', 'A>20,125 B>45,150 C>70,125'], '20,125 45,150 70,125'),
  w08: reihum([['A', 'T', 'B']], d('A:30,150 B:60,150 T:45,105', 'T', ['*A A>30,136', '*T A>30,142', '*A A>45,105 T>60,150 B>30,150'], '30,135 60,135')),
  w09: d('A:45,105 B:68,125 C:60,155 D:30,155 E:22,125', 'A', ['*C', '*E', '*B', '*D', '*A']),
  w10: mitWechsel([['F', 'Z', 'E', 'D', 'B', 'C']], d('Z:75,150 B:15,100 C:45,100 D:15,150 E:45,160 F:75,100', '', ['Z>62,98 B>12,134 C>42,134 F>80,134', 'B>12,113 B^ C>42,113 C^ F>80,113 F^', 'Z>75,150 B>15,100 C>45,100 F>75,100', 'F>75,150 C>75,100 B>45,100 D>15,100 E>15,150 Z>45,160', 'Z>62,98 D>12,134 B>42,134 C>80,134', 'D>12,113 D^ B>42,113 B^ C>80,113 C^', 'Z>45,160 D>15,100 B>45,100 C>75,100', 'C>75,150 B>75,100 D>45,100 E>15,100 Z>15,150 F>45,160', 'Z>62,98', 'E>12,134 D>42,134 B>80,134', 'E>12,113 E^ D>42,113 D^ B>80,113 B^', 'E>15,100 D>45,100 B>75,100', 'Z>15,150', 'B>75,150 D>75,100 E>45,100 Z>15,100 F>15,150 C>45,160', 'Z>62,98 E>42,134 D>80,134', 'E>42,113 E^ D>80,113 D^', 'Z>15,100 E>45,100 D>75,100', 'D>75,150 E>75,100 Z>45,100 F>15,100 C>15,150 B>45,160', 'Z>62,98 F>12,134 E>80,134', 'F>12,113 F^ E>80,113 E^', 'Z>45,100 F>15,100 E>75,100', 'E>75,150 Z>75,100 F>45,100 C>15,100 B>15,150 D>45,160', 'Z>62,98 C>12,134 F>42,134', 'C>12,113 C^ F>42,113 F^', 'Z>75,100 C>15,100 F>45,100', 'Z>75,150 F>75,100 C>45,100 B>15,100 D>15,150 E>45,160'])),

  // Standard-Aufwärmen
  w11: d('A:12,170 B:12,155 C:12,140 D:12,125', '', ['A>12,98 B>12,112 C>12,126 D>12,140', 'A>78,98 B>64,98 C>50,98 D>36,98', 'A>80,170 B>80,155 C>80,140 D>80,125', 'A>12,170 B>12,155 C>12,140 D>12,125']),
  w12: d('A:45,115 B:68,128 C:68,155 D:45,168 E:22,155 F:22,128', '', ['A^ C^ E^', 'B^ D^ F^', 'A>45,122 D>45,161', 'A>45,115 D>45,168']),
  w13: d('A:45,115 B:68,128 C:68,155 D:45,168 E:22,155 F:22,128', '', ['A>45,119', 'A>45,115 C>63,152', 'C>68,155 E>27,152', 'E>22,155']),
  w14: reihum([['A', 'C', 'B']], d('T:34,150 Z:60,98 A:10,140 B:10,160 C:10,178', 'T', ['*Z A>10,128', 'A>12,103 *A A^', '*60,38 A! A^', 'A>-6,106 B>10,140 C>10,160', 'A>-6,70', 'A>52,42 *A', '*T A>-6,75', 'A>-6,140', 'A>-6,176', 'A>10,178'])),

  // Aufschlag
  a01: d('A:75,184 s:60,20', 'A', ['*75,25 A! A^', 's>70,30 *s', '*A s>60,20', '*15,25 A! A^', 's>22,30 *s', '*A s>60,20'], '15,25 45,20 75,25'),
  a02: d('A:20,184 B:45,184 C:70,184 s:45,25', 'A', ['*20,40 A! A^', 's>22,45 *s', '*B', '*45,40 B! B^', 's>45,48 *s', '*C', '*70,40 C! C^', 's>68,45 *s', '*A s>45,25']),
  a03: d('A:30,186 c:30,15', 'A', ['A>30,181 *A A^', 'A>30,186', 'A>30,181 A^', '*c A! A^', '*A A>30,186']),
  a04: reihum([['s', 'A']], d('s:70,-4 A:20,150 B:45,160 C:70,150 Z:62,98', 's', ['*B s! s^', '*Z B>45,148', 'A>-6,150 s>96,50', 'A>-6,40 s>96,150', '*A s>70,186 A>30,-6', 's>20,150 A>70,-4 B>45,160'])),

  // Annahme
  n01: reihum([['s', 'A', 'B', 'Z']], d('s:45,-4 A:28,150 B:62,150 Z:62,98', 's', ['*A s! s^', '*Z A>30,145', '*45,-8 s>-6,50 Z>96,104 A>45,142', 's>-6,130 Z>96,50 A>62,150 B>62,98', '*Z s>28,150 Z>45,-4'])),
  n02: reihum([['A', 'D'], ['C', 'E']], d('s:20,-4 t:70,-4 A:18,145 L:45,155 C:72,145 Z:65,96 D:-6,125 E:96,125', 's', ['*L s! s^', '*Z L>45,148', '*t', '*A t! t^', '*Z A>20,138', '*s A>5,165 C>85,165', 'A>-6,125 D>18,145 C>96,125 E>72,145 L>45,155'])),
  n03: reihum([['s', 'B']], d('s:45,-4 A:20,145 B:60,150 L:45,163 Z:65,97 M:45,125', 's', ['*A s! s^', '*Z A>8,126 M>48,118', 'M>46,104 M^ A>12,103 *A A^', '*30,45 A! A^', '*s A>20,145 M>45,125', 's>-5,50 B>96,150', '*80,25 s>-5,181 B>96,50', 's>75,183 B>80,25', '*B s>60,150 B>45,-4'])),
  n04: reihum([['t', 'A', 'B']], d('t:45,75 A:30,155 B:60,165', 't', ['*A', '*65,98', 'B>68,108 *B', '*45,70 t>-6,78 B>96,108 A>45,160', 't>-6,125 B>96,76 A>60,165', '*B t>30,155 B>45,75'], '65,98')),

  // Zuspiel
  z01: mitWechsel([['A', 'Z', 'C']], d('A:45,160 Z:60,100 C:12,105', 'A', ['*Z', '*C', 'A>60,100 C>45,160 Z>12,105', '*A', '*Z', 'C>60,100 Z>45,160 A>12,105', '*C', '*A', 'Z>60,100 A>45,160 C>12,105'])),
  z02: reihum([['B', 'C']], d('Z:75,150 B:45,150 C:12,105 D:40,102', 'B', ['*Z Z>63,97', '*C', '*B Z>75,150', 'Z>63,97 *Z', '*D', '*B Z>75,150', 'B>25,150 C>20,115', '*C B>12,105 C>45,150'])),
  z03: reihum([['A', 'Z', 'C']], d('A:45,145 Z:60,100 C:12,115', 'A', ['*Z', '*12,99', 'C>12,106 *C', '*A C>12,115', '*C A>60,100 Z>12,115 C>45,145'], '12,99')),
  z04: reihum([['M', 'N']], d('T:45,150 Z:62,97 M:45,125 N:25,145', 'T', ['*Z M>50,115', 'M>52,102 *M M^ Z^', '*45,50 M! M^', '*T M>45,125', '*Z M>70,115', 'M>72,102 *M M^ Z^', '*55,45 M! M^', '*T M>45,125', 'M>15,125', 'M>25,145 N>45,125'])),
  z05: reihum([['A', 'B'], ['M', 'C'], ['D', 'E']], d('T:45,160 Z:62,97 A:5,130 M:40,125 D:88,130 B:-6,150 C:-6,175 E:96,150', 'T', ['*Z A>10,120 M>46,114 D>84,120', 'M>52,103 M^ D>80,103 D^ A>12,103 *A A^', '*28,45 A! A^', '*T A>5,130 M>40,125 D>88,130', 'A>25,176 M>45,150 D>70,176', '*Z A>10,120 M>46,114 D>84,120', 'A>12,103 A^ D>80,103 D^ M>52,103 *M M^', '*45,45 M! M^', '*T A>5,130 M>40,125 D>88,130', 'A>25,176 M>45,150 D>70,176', 'B>5,130 C>40,125 E>88,130', 'A>-6,150 M>-6,175 D>96,150'])),

  // Angriff
  g01: reihum([['A', 'D']], d('A:5,130 D:85,130 Z:60,98 T:45,140', 'T', ['*Z A>8,120', 'A>12,103 *A A^', '*10,30 A! A^', '*T A>5,130', '*Z D>84,120', 'D>78,103 *D D^', '*80,30 D! D^', '*T D>85,130', 'A>30,175 D>62,122', 'A>85,130 D>5,130'])),
  g02: reihum([['A', 'B']], d('A:15,135 B:45,110', 'B', ['A>15,115', 'A>15,105 A^', 'A>15,135', 'A>15,104 *A A^', '*30,50 A! A^', '*B A>15,135', '*A A>35,140', 'A>45,110 B>15,135'])),
  g03: reihum([['A', 'c']], d('T:28,140 Z:60,98 A:45,175 B:80,175 c:30,30', 'T', ['*Z A>45,150', 'A>45,126 *A A^', '*20,20 A! A^', '*T A>45,175', '*Z B>76,150', 'B>74,126 *B B^', '*70,20 B! B^', '*T B>80,175', 'A>96,160 c>-6,35', 'A>96,45 c>-6,160', 'A>30,30 c>45,175'], '20,20 70,20')),
  g04: reihum([['A', 'E']], d('T:40,150 Z:60,98 A:5,130 b:30,82 c:60,82 E:8,170', 'T', ['*Z A>12,118 b>13,83', 'A>12,102 *A A^ b>13,82 b^', '*5,60 A! A^', '*T A>5,130', '*Z A>12,118 c>25,83', 'A>12,102 *A A^ b^ c>25,82 c^', '*5,60 A! A^', 'A>-6,104 b>30,82 c>60,82', 'A>-6,70', 'A>2,64 *A', '*T A>-6,75', 'A>-6,140 E>22,150', 'A>8,170 E>5,130'])),

  // Block
  b01: d('T:60,75 A:45,98', 'T', ['*A A^', '*50,77', 'T>52,77 *T', '*A T>60,75']),
  b02: reihum([['a', 'B']], d('a:45,80 B:45,100', '', ['a>15,80', 'B>15,100', 'a^', 'B^', 'a>70,80', 'B>70,100', 'a^', 'B^', 'a>45,80', 'B>45,100']), true),
  b03: d('M:45,98 A:12,98 D:78,98 t:15,65 s:75,65', 't', ['*t M>25,98', 'A^ M^ t^', '*s t! t^ M>45,98', '*76,84 M>62,98', 'M^']),
  b04: reihum([['A', 'E']], d('z:60,83 a:10,66 m:40,66 M:45,98 A:15,98 D:75,98 E:30,150 F:65,150', 'm', ['*z E>25,145 a>10,70', '*a a>12,80 a^ m>40,78 m^ M>25,98 M^ A^', '*E a! a^ E>20,135', '*z M>45,98 E>30,150 a>10,66 m>40,66', '*m m>40,82 m^ M>45,98 M^ D>66,98 D^ a>12,80 a^', '*F m! m^ F>52,140', '*z m>40,66 a>10,66 M>45,98 D>75,98 F>65,150', 'A>5,120', 'A>30,150 E>15,98 *m'])),

  // Abwehr
  d01: reihum([['T', 'A', 'Z']], d('T:45,105 A:45,160 Z:70,108', 'T', ['T^', '*A T! T^', '*Z A>45,155', '*T T^', '*A T! T^', '*Z', 'T>25,135 Z>45,105 A>70,125', 'T>45,160 A>70,108'])),
  d02: reihum([['C', 'D']], d('a:12,75 b:78,75 A:15,140 B:45,165 C:75,140 D:96,170', 'a', ['a>12,82 a^', '*C a! a^', '*45,122', '*b', 'b>78,82 b^', '*B b! b^', '*45,122', '*a A>15,140', 'C>85,120', 'C>96,170 D>75,140 a>12,75 b>78,75'])),
  d03: reihum([['C', 'E']], d('t:45,40 Z:60,98 A:15,110 B:45,150 C:75,150 E:96,175', 't', ['*B B>45,135', '*Z A>8,122', 'A>12,102 *A A^', '*30,40 A! A^', '*t A>15,110 B>45,150', 'C>85,125', 'C>96,175 E>75,150'])),
  d04: reihum([['A', 'B', 'C']], d('Z:62,98 A:12,118 B:25,125 C:5,140 b:12,82', 'Z', ['*A A>12,102 A^ b^ B>24,118 C>6,124', '*b A! A^ b^', '*B', '*Z A>12,120', 'A>12,102 *A A^ b^', '*40,45 A! A^', '*Z A>12,118 B>25,125 C>5,140', 'A>25,125 B>5,140 C>12,118'])),

  // 5:1
  s01: mitWechsel([['C', 'Z', 'L', 'B', 'A', 'M']], d('s:45,-4 Z:75,150 A:12,110 M:36,112 B:20,145 L:45,164 C:78,116', 's', ['*L s! s^ Z>62,97', '*Z A>8,122 M>48,118', 'M>48,104 M^ A>12,103 *A A^', '*25,40 A! A^', '*s A>12,110 M>36,112', 'C>75,150 M>78,116 A>36,112 B>12,110 L>20,145 Z>45,164', '*L s! s^ Z>62,97', '*Z B>8,122 A>48,118', 'A>48,104 A^ B>12,103 *B B^', '*25,40 B! B^', '*s B>12,110 A>36,112', 'M>75,150 A>78,116 C>45,164', 'B>36,112 L>12,110 Z>20,145', '*C s! s^ Z>62,97', '*Z L>8,122 B>48,118', 'B>48,104 B^ L>12,103 *L L^', '*25,40 L! L^', '*s L>12,110 B>36,112', 'Z>12,99', 'A>75,150 C>20,145 M>45,164', 'B>78,116 L>36,112 Z>12,110', '*M s! s^ Z>62,97', '*Z L>8,122 B>48,118', 'B>48,104 B^ L>12,103 *L L^', '*25,40 L! L^', '*s L>36,112 B>78,116', 'B>75,150 L>78,116 Z>36,112 C>12,110 M>20,145 A>45,164', '*A s! s^ Z>62,97', '*Z C>8,122 L>48,118', 'L>48,104 L^ C>12,103 *C C^', '*25,40 C! C^', '*s C>12,110 L>78,116', 'L>75,150 Z>78,116 C>36,112 M>12,110 A>20,145 B>45,164', '*B s! s^ Z>62,97', '*Z M>8,122 C>48,118', 'C>48,104 C^ M>12,103 *M M^', '*25,40 M! M^', '*s M>12,110 C>36,112', 'Z>75,150 C>78,116 M>36,112 A>12,110 B>20,145 L>45,164'])),
  s02: reihum([['A', 'N']], d('A:15,98 Z:75,140 T:45,160 a:15,75 N:-6,140', 'a', ['a>15,81 a^ A^', '*30,70 a! a^ A>10,122 Z>62,98', '*T a>15,75', '*Z', 'A>12,103 *A A^', '*20,40 A! A^', '*a A>15,98 Z>75,140', 'N>5,135', 'A>-8,118', 'A>-6,140 N>15,98'])),
  s03: d('Z:75,98 A:12,100 M:45,100 D:80,150 T:45,155', 'T', ['*Z A>8,120', 'A>12,103 *A A^', '*30,40 A! A^', '*T A>12,100 Z>66,150 D>84,118', 'Z>62,98 *Z M>47,115', 'M>47,103 *M M^ D>82,103 D^', '*55,35 M! M^', '*T Z>75,98 M>45,100 D>80,150']),

  // Alle gleichzeitig
  n05: reihum([['A', 'B', 'C']], d('A:10,140 B:70,140 C:42,110', 'A', ['*B A! B>66,138', '*C', '*A B>70,140', '*C A>70,140 B>42,110 C>10,140'])),
  n06: reihum([['A', 'B', 'E'], ['C', 'D', 'F']], d('s:22,-4 u:68,-4 A:12,150 B:32,150 E:22,98 C:58,150 D:78,150 F:68,98', 's', ['*A s! s^', '*E', '*u', '*C u! u^', '*F', '*s', 'A>32,150 B>22,98 E>12,150 C>78,150 D>68,98 F>58,150'])),
  g05: d('A:20,125 B:70,125', 'A', ['*45,125 A!', '*B', '*45,125 B!', '*A', 'A>30,125 *A A^', '*47,125 A! A^', '*B A>20,125', 'B>60,125 *B B^', '*43,125 B! B^', '*A B>70,125']),
  b05: reihum([['C', 'A', 'T']], d('A:45,100 T:45,70 C:15,100', 'T', ['A>68,100', '*A A^', '*55,76', 'T>52,74 *T', '*60,62 A>96,100 T>-6,74 C>45,108', 'A>96,72 T>-6,102', '*A A>45,70 T>15,100 C>45,100'])),
  d05: reihum([['A', 'B']], d('A:45,105 B:45,150', 'A', ['*B A! B>25,150', '*A', '*B A! B>65,150', '*A', '*B A! B>45,130', '*A', '*B A! B>45,165', '*A B>45,150', 'A>25,128 B>65,128', '*B A>45,150 B>45,105'])),
  // Beide Sechser spielen nacheinander dieselbe Folge, der zweite um 180 Grad gedreht und mit eigenem Zuwerfer
  s04: d('Z:65,115 A:15,110 B:30,150 T:45,108 z:25,65 a:75,70 b:60,30 t:45,62', 'T', [...S04_GELB, '*t', ...S04_GELB.map(drehen)]),
  s05: reihum([['T', 'A', 'C']], d('T:45,140 A:75,160 C:15,100', 'T', ['A>62,99 *A', '*C', '*C T>75,160 A>15,100 C>45,140'])),

  // Spielformen
  p01: d('A:30,145 B:60,120 a:30,35 b:60,60', 'a', ['*A', '*B B>55,110', 'A>45,104 *A A^', '*b A! A^', '*a a>38,74', 'b>55,78 *b b^', '*45,145 b! b^', '*a a>30,35 b>60,60 A>30,145 B>60,120']),
  p02: d('A:20,115 B:70,115 C:45,155 a:20,65 b:70,65 c:45,-4', 'c', ['*A c! c^', '*C C>55,98 c>45,25 B>78,120', 'B>74,103 *B B^', '*b B! B^', '*a a>35,80 c>45,45', 'c>45,72 *c c^', '*C c! c^ C>55,115', '*c c>45,-4 C>45,155 B>70,115 a>20,65']),
  p03: d('A:45,100 B:15,125 C:75,125 D:45,160 a:45,80 b:15,55 c:75,55 e:45,-4', 'e', ['*D e! e^', '*A e>45,20 B>15,118', 'B>18,103 *B B^', '*c B! B^', '*a', 'b>18,77 *b b^', '*45,150 b! b^', '*D', '*e e>45,-4 B>15,125 b>15,55']),
  p12: d('Z:75,100 A:15,100 M:45,100 B:15,150 C:45,160 D:75,150 z:15,80 a:75,80 m:45,80 b:75,30 c:45,20 e:15,-4', 'e', ['*C e! e^', '*Z e>15,30 A>10,118', 'A>12,103 *A A^ M>45,103 M^ m>27,82 m^ z>15,82 z^', '*e A! A^', '*z z>25,80 m>45,70', 'm>45,77 *m m^', '*D m! m^', '*e e>15,-4 A>15,100 M>45,100 z>15,80 m>45,80']),
  p04: d('Z:75,100 A:15,100 M:45,100 B:15,150 C:45,160 D:75,150 z:15,80 a:75,80 m:45,80 b:75,30 c:45,20 e:15,-4', 'e', ['*C e! e^', '*Z e>15,30 A>10,118', 'A>12,103 *A A^ M>45,103 M^ m>27,82 m^ z>15,82 z^', '*e A! A^', '*z z>25,80 m>45,70', 'm>45,77 *m m^', '*D m! m^', '*e e>15,-4 A>15,100 M>45,100 z>15,80 m>45,80']),
  // Der neutrale Zuspieler Z spielt für beide Seiten: nach dem Angriff (toter Ball) geht er außen um den Pfosten auf die andere Seite
  p05: d('Z:60,96 A:15,115 M:45,140 B:70,150 a:15,65 m:45,40 b:70,30', 'B', ['*Z', 'A>12,103 *A A^', '*m A! A^ A>15,115', 'Z>98,92', 'Z>98,80', 'Z>60,84 *Z', 'a>12,77 *a a^', '*M a! a^ a>15,65 M>45,135', '*B M>45,140 Z>98,80', 'Z>98,92', 'Z>60,96']),
  // Rot gewinnt den Ballwechsel (Angriff auf den Boden), der Dankeball geht an Rot, Rot baut noch einmal auf
  p06: d('s:70,-4 t:45,10 A:20,145 B:60,150 Z:65,98 a:20,40 z:30,82 b:70,45', 's', ['*B s! s^ A>12,120', '*Z', 'A>12,103 *A A^', '*a A! A^', '*z a>20,60', 'b>66,76 *b b^', '*45,145 b! b^', '*t b>70,45', '*a', '*z a>20,40', 'b>66,76 *b b^', '*B b! b^ A>20,145', '*s b>70,45']),
  p07: d('A:20,105 B:70,105 C:45,150 a:20,75 b:70,75 c:45,-4', 'c', ['*C c! c^', '*A c>45,30 B>72,120', 'B>72,103 *B B^ b>72,82 b^', '*45,45 B! B^', '*c c>45,-4 B>70,105 b>70,75']),
  p08: d('s:45,-4 A:20,145 B:60,150 Z:65,98 M:45,108 a:15,80 m:45,80 b:45,30', 's', ['*B s! s^', '*Z A>8,122 M>46,116', 'M>46,103 M^ A>12,103 *A A^ m>25,82 m^ a^', '*b A! A^', '*s A>20,145 M>45,108 m>45,80']),
  p09: d('A:45,135 a:45,45', 'A', ['*a a>45,35', '*A A>28,145', '*a a>65,55', '*A A>45,135 a>45,45']),

  // Für starke Mannschaften
  a07: d('s:70,-4 t:20,-4 A:20,145 L:45,158 C:70,145 Z:62,98', 's', ['*L s! s^', '*Z L>45,148', '*t', '*A t! t^', '*Z A>20,138', '*s']),
  a08: reihum([['A', 's']], d('A:30,185 s:60,15', 'A', ['A>30,181 *A A^', '*55,35 A! A^', 's>55,18 *s', 'A>60,165 s>30,-5']), true),
  n07: reihum([['A', 'D'], ['C', 'E']], d('s:45,-4 A:18,145 L:45,155 C:72,145 Z:65,96 D:-6,125 E:96,125', 's', ['*L s! s^', '*Z L>45,146', '*s', '*C s! s^', '*Z C>70,140', '*s A>5,165 C>85,165', 'A>-6,125 D>18,145 C>96,125 E>72,145 L>45,155'])),
  k01: mitWechsel([['C', 'Z', 'L', 'B', 'A', 'M']], d('s:45,-4 Z:75,150 A:12,110 M:36,112 B:20,145 L:45,164 C:78,116 b:15,80 m:45,80', 's', ['*L s! s^ Z>62,97 b>12,82 m>24,82', '*Z A>8,122 M>48,118', 'M>48,104 M^ A>12,103 *A A^ b^ m^', '*25,40 A! A^', '*s A>12,110 M>36,112 b>15,80 m>45,80', 'C>75,150 M>78,116 A>36,112 B>12,110 L>20,145 Z>45,164', '*L s! s^ Z>62,97 b>12,82 m>24,82', '*Z B>8,122 A>48,118', 'A>48,104 A^ B>12,103 *B B^ b^ m^', '*25,40 B! B^', '*s B>12,110 A>36,112 b>15,80 m>45,80', 'M>75,150 A>78,116 C>45,164', 'B>36,112 L>12,110 Z>20,145', '*C s! s^ Z>62,97 b>12,82 m>24,82', '*Z L>8,122 B>48,118', 'B>48,104 B^ L>12,103 *L L^ b^ m^', '*25,40 L! L^', '*s L>12,110 B>36,112 b>15,80 m>45,80', 'Z>12,99', 'A>75,150 C>20,145 M>45,164', 'B>78,116 L>36,112 Z>12,110', '*M s! s^ Z>62,97 b>12,82 m>24,82', '*Z L>8,122 B>48,118', 'B>48,104 B^ L>12,103 *L L^ b^ m^', '*25,40 L! L^', '*s L>36,112 B>78,116 b>15,80 m>45,80', 'B>75,150 L>78,116 Z>36,112 C>12,110 M>20,145 A>45,164', '*A s! s^ Z>62,97 b>12,82 m>24,82', '*Z C>8,122 L>48,118', 'L>48,104 L^ C>12,103 *C C^ b^ m^', '*25,40 C! C^', '*s C>12,110 L>78,116 b>15,80 m>45,80', 'L>75,150 Z>78,116 C>36,112 M>12,110 A>20,145 B>45,164', '*B s! s^ Z>62,97 b>12,82 m>24,82', '*Z M>8,122 C>48,118', 'C>48,104 C^ M>12,103 *M M^ b^ m^', '*25,40 M! M^', '*s M>12,110 C>36,112 b>15,80 m>45,80', 'Z>75,150 C>78,116 M>36,112 A>12,110 B>20,145 L>45,164'])),
  g06: reihum([['A', 'E']], d('T:60,160 Z:60,125 A:8,135 b:15,82 m:35,82 c:60,40 E:8,170', 'T', ['*Z A>8,130 b>12,83 m>25,83', 'A>13,104 *A A^ b^ m^', '*70,20 A! A^', '*c', '*T A>8,135 b>15,82 m>35,82', 'A>26,148', 'A>8,170 E>8,135'])),
  b06: reihum([['M', 'N']], d('z:60,83 a:10,66 m:40,70 M:45,98 A:15,98 Z:75,150 L:30,150 N:-6,135', 'm', ['*z a>10,70', '*a a>12,80 a^ M>25,98 M^ A^', '*L a! a^ L>30,145 M>35,122 A>10,115', '*Z Z>62,99', 'M>42,103 *M M^', '*45,40 M! M^', '*z M>45,98 A>15,98 Z>75,150 L>30,150 a>10,66', 'M>45,128', 'N>45,98 M>10,140', 'M>-6,135 *m'])),
  d06: reihum([['D', 'E']], d('a:15,76 m:45,70 b:75,76 M:45,98 A:15,98 B:20,140 C:45,168 D:75,145 Z:68,115 E:96,170', 'a', ['a>15,82 a^ M>25,98 M^ A^', '*C a! a^', '*Z Z>62,98 A>10,120', 'A>12,102 *A A^', '*75,50 A! A^ Z>55,115', '*b', 'b>75,82 b^ M>72,98 M^', '*D b! b^', '*m', 'm>45,82 *m m^ M>45,98 M^', '*B m! m^', '*a M>45,98 A>15,98 Z>68,115 a>15,76 b>75,76 m>45,70', 'D>88,128', 'D>96,170 E>75,145'])),
  z06: reihum([['T', 'Z', 'C']], d('T:45,160 Z:62,100 C:12,120', 'T', ['*Z', 'C>14,104 *C C^ Z^', 'C>12,110', '*T C>12,120', '*C T>62,100 Z>12,120 C>45,160'])),
  d07: reihum([['A', 'B', 'Z']], d('A:45,100 B:45,145 Z:65,108', 'A', ['A^', '*B A! A^', '*Z B>45,148', '*A A^', '*B A! A^', '*Z B>45,145', 'A>25,125 Z>45,100 B>68,128', 'A>45,145 B>65,108'])),
  s06: mitWechsel([['C', 'Z', 'L', 'B', 'A', 'M']], d('s:20,-4 Z:75,150 A:12,110 M:36,112 B:20,145 L:45,164 C:78,116', 's', ['*L s! s^ Z>62,97', '*Z A>8,122 M>48,118', 'M>48,104 M^ A>12,103 *A A^', '*25,40 A! A^', '*s A>12,110 M>36,112', 'C>75,150 M>78,116 A>36,112 B>12,110 L>20,145 Z>45,164', '*L s! s^ Z>62,97', '*Z B>8,122 A>48,118', 'A>48,104 A^ B>12,103 *B B^', '*25,40 B! B^', '*s B>12,110 A>36,112', 'M>75,150 A>78,116 C>45,164', 'B>36,112 L>12,110 Z>20,145', '*C s! s^ Z>62,97', '*Z L>8,122 B>48,118', 'B>48,104 B^ L>12,103 *L L^', '*25,40 L! L^', '*s L>12,110 B>36,112', 'Z>12,99', 'A>75,150 C>20,145 M>45,164', 'B>78,116 L>36,112 Z>12,110', '*M s! s^ Z>62,97', '*Z L>8,122 B>48,118', 'B>48,104 B^ L>12,103 *L L^', '*25,40 L! L^', '*s L>36,112 B>78,116', 'B>75,150 L>78,116 Z>36,112 C>12,110 M>20,145 A>45,164', '*A s! s^ Z>62,97', '*Z C>8,122 L>48,118', 'L>48,104 L^ C>12,103 *C C^', '*25,40 C! C^', '*s C>12,110 L>78,116', 'L>75,150 Z>78,116 C>36,112 M>12,110 A>20,145 B>45,164', '*B s! s^ Z>62,97', '*Z M>8,122 C>48,118', 'C>48,104 C^ M>12,103 *M M^', '*25,40 M! M^', '*s M>12,110 C>36,112', 'Z>75,150 C>78,116 M>36,112 A>12,110 B>20,145 L>45,164'])),

  // Spielformen für starke Mannschaften
  p10: d('s:75,-4 Z:75,100 A:15,100 M:45,100 B:20,145 L:45,158 C:72,140 a:75,80 m:45,80 b:20,35 z:60,82', 's', ['*L s! s^', '*Z M>46,118', 'M>47,103 *M M^ m>46,82 m^', '*b M! M^', '*z', 'a>75,78 *a a^', '*B a! a^', '*s M>45,100 a>75,80']),
  p11: d('S:45,184 Z:75,100 A:15,100 M:45,100 c:45,30 d:20,35 z:70,80 a:15,70', 'S', ['*c S! S^', '*z', 'a>14,78 *a a^ A>13,98 A^ M>25,98 M^', '*18,64 a! a^', '*a', '*S M>45,100 A>15,100 a>15,70']),
};

// Große Gruppen im 6 gegen 6: drei Teams. Gewinner bleibt, das wartende Team (links) kommt sofort
// für das Verliererteam rein und eröffnet mit dem Aufschlag.
const DREI_TEAMS = { ab: 15, dritte: ['f', 'g', 'h', 'i', 'j', 'k'], rollen: { Z: 'Z', A: 'A', M: 'M', B: 'D', C: 'M', D: 'A', z: 'Z', a: 'A', m: 'M', b: 'D', c: 'M', e: 'A', f: 'Z', g: 'A', h: 'M', i: 'D', j: 'M', k: 'A' },
  ...reihum([['e', 'k'], ['z', 'f'], ['a', 'g'], ['m', 'h'], ['b', 'i'], ['c', 'j']], d('Z:75,100 A:15,100 M:45,100 B:15,150 C:45,160 D:75,150 z:15,80 a:75,80 m:45,80 b:75,30 c:45,20 e:15,-4 f:-7,74 g:-7,60 h:-7,46 i:-7,32 j:-7,18 k:-7,4', 'e', ['*C e! e^', '*Z e>15,30 A>10,118', 'A>12,103 *A A^ M>45,103 M^ m>27,82 m^ z>15,82 z^', '*e A! A^', '*z z>25,80 m>45,70', 'm>45,77 *m m^', '*96,125 m! m^', '*k A>15,100 M>45,100 z>21,84 a>54,75 m>35,71 b>61,27 c>31,20 e>15,20 f>-8,78 g>5,72 h>9,51 i>14,32 j>13,11 k>-2,2', 'z>8,83 a>34,70 m>17,66 b>30,22 c>14,22 e>2,19 f>10,72 g>28,79 h>25,57 i>34,31 j>19,13 k>4,0', 'z>-1,77 a>14,65 m>0,55 b>13,26 c>7,19 e>1,8 f>14,78 g>62,67 h>36,66 i>54,30 j>30,17 k>10,-2', 'z>-7,74 a>-7,60 m>-7,46 b>-7,32 c>-7,18 e>-7,4 f>15,80 g>75,80 h>45,80 i>75,30 j>45,20 k>15,-4'])) };

// Große Gruppen: ab `ab` Personen gilt dieser Ablauf statt des Grundablaufs (gleiches Kurzformat).
// Kernfiguren stehen hier, alle weiteren verteilt verteilen3d.js (Reihen, Ballsammler).
export const VARIANTEN = {
  // Blockschritte am Netz: je Paar eine eigene Bahn von zwei Metern, mehrere Paare nebeneinander (kein Ball)
  b02: { ab: 6, ...d('a:8,80 B:8,100', '', ['a>28,80 B>28,100', 'a^ B^', 'a>8,80 B>8,100', 'a^ B^']) },
  // Baggern und Pritschen im Kreis: ab 12 je ein Kreis aus sechs, jeder mit eigenem Ball (drei Kreise ab 18)
  w09: { ab: 12, ...d(kreisStart(22, 138, 16, 6), 'A', ['*C', '*E', '*B', '*D', '*F', '*A']) },
  // Block-Beinarbeit: je eine Reihe auf 2 und 4, in der Mitte wird daraus ein Doppelblock
  w06: { ab: 13, rollen: { A: 'M', B: 'M', C: 'M', D: 'M', E: 'M', F: 'M' }, ...reihum([['C', 'B', 'A'], ['F', 'E', 'D']], d('A:75,98 B:75,118 C:75,134 D:15,98 E:15,118 F:15,134', '', ['A^ D^', 'A>53,98 D>37,98', 'A^ D^', 'A>58,118 D>32,118', 'A>60,150 D>30,150 B>75,98 C>75,118 E>15,98 F>15,118', 'A>75,134 D>15,134'])) },
  // Aufschlag gegen Annahme: zwei Duelle in Längsbahnen, Ablauf wie n06
  a04: { ab: 12, ...ANIMATIONEN.n06 },
  p04: DREI_TEAMS, p06: DREI_TEAMS, p07: DREI_TEAMS, p08: DREI_TEAMS, p10: DREI_TEAMS, p11: DREI_TEAMS, p12: DREI_TEAMS,
};

/** Wechselringe der Übungen, deren Durchgänge oben schon ausgeschrieben sind (siehe reihum).
 *  Bewusst nicht WECHSEL: das wendet szenen3d.js selbst auf einen einzelnen Durchgang an. */
export const RINGE = Object.fromEntries(Object.entries(ANIMATIONEN).filter(([, a]) => a.wechsel).map(([id, a]) => [id, a.wechsel]));

const punkt = (s) => s.split(',').map(Number);

/** Wandelt die Kurzschrift in Zustände je Schritt um. */
export function aufbauen(a) {
  let pos = Object.fromEntries(a.spieler.split(' ').map((t) => {
    const [id, xy] = t.split(':');
    return [id, punkt(xy)];
  }));
  let ball = a.start || null;
  const bilder = [{ pos, ball, sprung: [], schlag: [] }];
  for (const schritt of a.schritte) {
    pos = { ...pos };
    const sprung = [];
    const schlag = [];
    for (const t of schritt.split(' ')) {
      if (t.startsWith('*')) ball = t.slice(1);
      else if (t.endsWith('^')) sprung.push(t.slice(0, -1));
      else if (t.endsWith('!')) schlag.push(t.slice(0, -1));
      else {
        const [id, xy] = t.split('>');
        pos[id] = punkt(xy);
      }
    }
    bilder.push({ pos, ball, sprung, schlag });
  }
  // Zurück zum Anfang, damit die Wiederholung nicht springt
  bilder.push({ ...bilder[0], sprung: [], schlag: [] });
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

/** Beschreibt jeden Schritt der Animation in Worten. namen: Spieler-Buchstabe -> Position */
export function schritteText(a, namen = {}) {
  const { bilder } = aufbauen(a);
  const start = bilder[0].pos;
  const ohne = { S: 'Aufschläger', T: 'Zuwerfer' }; // ohne feste Position
  const grund = (id) => `${id === id.toUpperCase() ? '' : 'Gegner-'}${namen[id] ?? ohne[id.toUpperCase()] ?? `Spieler ${id.toUpperCase()}`}`;
  const wer = (id) => {
    const gleiche = Object.keys(start).filter((x) => grund(x) === grund(id));
    return gleiche.length < 2 ? grund(id) : `${grund(id)} ${gleiche.sort((x, y) => start[x][0] - start[y][0]).indexOf(id) + 1}`;
  };
  const ort = ([x, y], eigen) => {
    const hinten = Math.abs(y - 90) > 45;
    const seite = x < 30 ? 'links' : x > 60 ? 'rechts' : 'in der Mitte';
    const draussen = x < 0 || x > 90 || y < 0 || y > 180;
    if (draussen) return 'neben das Feld';
    if (Math.abs(y - 90) < 15) return `ans Netz ${seite}`;
    return `${hinten ? 'nach hinten' : 'nach vorn'} ${seite}${eigen === false ? ' im anderen Feld' : ''}`;
  };
  return bilder.slice(1).map((b, i) => {
    const vor = bilder[i];
    const teile = [];
    const sprung = b.sprung.filter((id) => !vor.sprung.includes(id));
    if (sprung.length) teile.push(`${sprung.map(wer).join(', ').replace(/, ([^,]*)$/, ' und $1')} ${sprung.length > 1 ? 'springen' : 'springt'} ab.`);
    if (b.schlag.length) teile.push(`${b.schlag.map(wer).join(' und ')} ${b.schlag.length > 1 ? 'schlagen' : 'schlägt'}.`);
    if (b.ball !== vor.ball && b.ball !== null) {
      const von = vor.ball in start ? ` von ${wer(vor.ball)}` : '';
      if (b.ball in start) teile.push(`Ball${von} zu ${wer(b.ball)}.`);
      else {
        const ziel = b.ball.split(',').map(Number);
        const y = vor.pos[vor.ball]?.[1];
        teile.push(`Ball${von} ${ort(ziel, y === undefined ? true : (y - 90) * (ziel[1] - 90) > 0)}.`);
      }
    }
    for (const id of Object.keys(start)) {
      const [x0, y0] = vor.pos[id], [x1, y1] = b.pos[id];
      if (Math.hypot(x1 - x0, y1 - y0) > 4) teile.push(`${wer(id)} läuft ${ort([x1, y1])}.`);
    }
    return teile.join(' ') || 'Kurz warten, Blick zum Ball.';
  });
}
