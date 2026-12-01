// Wer macht mit, wer wartet wo? Ziel: möglichst viele gleichzeitig beteiligt.
// platz = so viele haben gleichzeitig eine Rolle (1 Feld, 10 Bälle)
// ort   = wo die Übrigen warten: links, rechts (neben dem Feld) oder hinten (Grundlinie)
// Übungen ohne Eintrag laufen in Gruppen, dort wartet niemand.

export const ORTE = {
  links: { text: 'Links neben dem Feld', punkte: [[-8, 108], [-8, 123], [-8, 138], [-8, 153], [-8, 168], [-8, 183]] },
  rechts: { text: 'Rechts neben dem Feld', punkte: [[98, 108], [98, 123], [98, 138], [98, 153], [98, 168], [98, 183]] },
  hinten: { text: 'Hinter der Grundlinie', punkte: [[8, 190], [23, 190], [38, 190], [53, 190], [68, 190], [83, 190]] },
};

const o = (platz, rollen, ort = '', warten = '') => ({ platz, rollen, ort, warten });

export const ORGA = {
  w01: o(18, 'Alle gleichzeitig um das Feld.'),
  w04: o(18, 'Zwei gleich große Teams, alle auf dem Feld.'),
  w06: o(12, 'Je 6 auf jeder Netzseite, versetzt zueinander.', 'hinten', 'Stellen sich an und rücken nach jedem Durchgang auf.'),
  w07: o(18, 'Alle gleichzeitig, jede Matte für 2 bis 3 Personen.'),
  w08: o(12, 'Drei bis vier Reihen an den Matten, parallel auf beiden Feldhälften.', 'rechts', 'Werfen als Nächste die Bälle an, dann Wechsel.'),
  w10: o(12, 'Zwei Sechser gleichzeitig, einer je Feldhälfte.', 'links', 'Gehen neben dem Feld die Wege ihrer Position mit, Wechsel nach 2 Rotationen.'),

  a01: o(18, 'Die Hälfte schlägt auf, die andere sammelt gegenüber. Nach 10 Bällen Wechsel.'),
  a02: o(18, 'Dreiergruppen an beiden Grundlinien, wer nicht dran ist holt Bälle.'),
  a04: o(11, '4 Aufschläger, 3 Annahme, 1 Ziel am Netz, 3 Ballholer und Zubringer.', 'rechts', 'Zählen mit und kommen alle 5 Bälle in die Annahme.'),

  n02: o(11, '3er-Riegel, Zuspielziel, 4 Aufschläger, 3 Ballholer.', 'links', 'Nächster Riegel, übt neben dem Feld zu zweit Baggern und tauscht nach 5 guten Annahmen.'),
  n03: o(11, '3 Aufschläger, 3 in der Annahme, Zuspieler, Mitte, 3 Ballholer.', 'links', 'Nächste Annahmespieler, rücken nach jedem Angriff nach.'),

  z02: o(12, 'Zwei Sechsergruppen, eine je Feldhälfte, Netz versetzt nutzen.', 'hinten', 'Lösen die Anwerfer nach 6 Bällen ab.'),
  z04: o(10, 'Zuspieler, Zuwerfer, Reihe aus Mittelangreifern, Rest sammelt gegenüber.', 'rechts', 'Üben den Anlauf ohne Ball.'),
  z05: o(11, 'Zuwerfer, Zuspieler, 3 Angreifer, gegenüber 6 in Abwehr und Ballsammeln.', 'links', 'Zweite Angriffsgruppe, Wechsel nach 5 Angriffen.'),

  g01: o(12, 'Zwei Angriffsreihen, Zuspieler, Zuwerfer, gegenüber 3 bis 4 Sammler.', 'hinten', 'Stellen sich in der kürzeren Reihe an.'),
  g03: o(11, 'Zuwerfer, Zuspieler, 5 Angreifer in Reihe, gegenüber 4 Sammler.', 'hinten', 'Nächste Angreifer, Wechsel mit den Sammlern alle 5 Minuten.'),
  g04: o(12, 'Zwei Angriffsreihen, 3 Blocker, Zuspieler, Zuwerfer, Ballsammler.', 'rechts', 'Lösen die Blocker nach 6 Angriffen ab.'),

  b01: o(14, 'Paare aus Zuwerfer und Blocker auf beiden Netzseiten, versetzt.', 'hinten', 'Üben ohne Ball die Blockschritte und tauschen nach 8 Sprüngen.'),
  b03: o(12, 'Mitte, Außen, Dia als Block, gegenüber Zuwerfer und Angreifer, Rest sammelt.', 'links', 'Zweiter Block, Wechsel nach 6 Aktionen.'),
  b04: o(12, 'Gegner mit Zuspieler und 3 Angreifern, 3 Blocker, 3 Abwehr, 2 Sammler.', 'rechts', 'Ansagen mit, wohin zugespielt wird, Wechsel nach 8 Bällen.'),

  d02: o(11, '3 Abwehrspieler, 4 Angreifer mit Ball, 4 Ballholer.', 'links', 'Nächstes Abwehrtrio, Wechsel nach 6 guten Aktionen.'),
  d03: o(13, 'Sechser gegen Sechser, Trainer streut die Bälle ein.', 'links', 'Wechseln nach jedem Ballwechsel auf Position 1 ein.'),
  d04: o(12, '6 greifen an und sichern, gegenüber 3 Blocker und 3 Zubringer.', 'rechts', 'Wechseln nach 4 Angriffen auf eine Sicherungsposition.'),

  s01: o(12, 'Annahme-Sechser, gegenüber 3 Aufschläger und 3 Abwehr.', 'links', 'Zweiter Sechser, übernimmt nach 2 Rotationen.'),
  s02: o(12, '3 Blocker und Zuspieler, Zuwerfer, gegenüber 7 zum Anwerfen und Abwehren.', 'rechts', 'Zweite Blockgruppe, Wechsel nach 5 Bällen.'),
  s03: o(12, 'Sechser gegen Block und Abwehr.', 'links', 'Lösen die Gegenseite ab, Wechsel alle 3 Minuten.'),

  p01: o(8, 'Zwei Kurzfelder nebeneinander, je 2 gegen 2.', 'hinten', 'Warten paarweise und kommen nach 3 Punkten aufs Feld.'),
  p02: o(12, 'Ab 12 Personen zwei Felder längs geteilt, sonst eines.', 'links', 'Nächstes Team, kommt nach 3 Punkten rein.'),
  p03: o(12, '4 gegen 4, ab 14 Personen 6 gegen 6.', 'links', 'Herausforderer-Team steht bereit, kurze Ballwechsel bis 3 Punkte.'),
  p04: o(12, '6 gegen 6.', 'links', 'Wechseln beim Aufschlagrecht ein, immer für dieselbe Position.'),
  p05: o(11, '5 gegen 5 plus neutraler Zuspieler.', 'links', 'Wechseln beim Aufschlagrecht ein.'),
  p06: o(13, '6 gegen 6, eine Person spielt die Dankebälle ein.', 'links', 'Wechseln nach jeder Rotation ein.'),
  p07: o(12, '4 gegen 4 bis 6 gegen 6.', 'links', 'Wechseln beim Aufschlagrecht ein.'),
  p08: o(12, '6 gegen 6.', 'rechts', 'Wechseln nach 5 Bällen auf der Gegenseite ein.'),
  p09: o(8, 'Zwei bis vier kleine Felder.', 'hinten', 'Schiedsen und kommen nach dem Satz rein.'),

  e01: o(18, 'Beide Teams komplett an den Grundlinien.'),
  e02: o(18, 'Alle gemeinsam.'),
  e03: o(18, 'Alle gleichzeitig.'),
  e04: o(12, '6 gegen 6.', 'links', 'Wechseln nach jedem Fehler ein.'),
};

/** Wie viele machen bei n Personen mit, wie viele warten? null = unbekannt (eigene Übung). */
export function beteiligung(ex, n) {
  const info = ORGA[ex.id];
  if (!info) return ex.id.startsWith('x') ? null : { aktiv: n, wartend: 0, info: null };
  const aktiv = Math.min(n, info.platz);
  return { aktiv, wartend: n - aktiv, info };
}
