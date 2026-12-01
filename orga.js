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

// rollen und platz dürfen von der Anzahl abhängen. a = wie viele gleichzeitig mitmachen
const auf = (a) => Math.ceil(a / 2);
const ab = (a) => Math.floor(a / 2);
const gegen = (a) => (a >= 12 ? '6 gegen 6' : `${auf(a)} gegen ${ab(a)}`);
const holer = (n) => (n === 1 ? '1 Ballholer' : `${n} Ballholer`);

export const ORGA = {
  w01: o(18, 'Alle gleichzeitig um das Feld.'),
  w04: o(18, 'Zwei gleich große Teams, alle auf dem Feld.'),
  w06: o(12, (a) => `${auf(a)} und ${ab(a)} auf die beiden Netzseiten, versetzt zueinander.`, 'hinten', 'Stellen sich an und rücken nach jedem Durchgang auf.'),
  w07: o(18, 'Alle gleichzeitig, jede Matte für 2 bis 3 Personen.'),
  w08: o(12, 'Drei bis vier Reihen an den Matten, parallel auf beiden Feldhälften.', 'rechts', 'Werfen als Nächste die Bälle an, dann Wechsel.'),
  w10: o(12, (a) => (a >= 12 ? 'Zwei Sechser gleichzeitig, einer je Feldhälfte.' : a === 6 ? 'Ein Sechser läuft alle Rotationen.' : `Ein Sechser läuft die Rotationen, ${a - 6} spiegeln auf der anderen Feldhälfte.`), 'links', 'Gehen neben dem Feld die Wege ihrer Position mit, Wechsel nach 2 Rotationen.'),

  a01: o(18, 'Die Hälfte schlägt auf, die andere sammelt gegenüber. Nach 10 Bällen Wechsel.'),
  a02: o(18, 'Dreiergruppen an beiden Grundlinien, wer nicht dran ist holt Bälle.'),
  a04: o(11, (a) => `${auf(a - 4)} Aufschläger, 3 Annahme, 1 Ziel am Netz, ${holer(ab(a - 4))} und Zubringer.`, 'rechts', 'Zählen mit und kommen alle 5 Bälle in die Annahme.'),

  n02: o(11, (a) => `3er-Riegel, Zuspielziel, ${auf(a - 4)} Aufschläger, ${holer(ab(a - 4))}.`, 'links', 'Nächster Riegel, übt neben dem Feld zu zweit Baggern und tauscht nach 5 guten Annahmen.'),
  n03: o(11, (a) => `${auf(a - 5)} Aufschläger, 3 in der Annahme, Zuspieler, Mitte, ${holer(ab(a - 5))}.`, 'links', 'Nächste Annahmespieler, rücken nach jedem Angriff nach.'),

  n06: o(18, (a) => `Zwei Bahnen (${auf(a)} und ${ab(a)}): je 2 Annahme und 1 Ziel, die übrigen teilen sich in Aufschlag und Ballholen.`),
  s04: o(18, (a) => `Je Seite ein Sechser und ein Zuwerfer${a > 14 ? `, ${a - 14} laufen die Zuspielerwege daneben mit` : ''}.`),

  z02: o(12, (a) => (a >= 10 ? `Zwei Gruppen (${auf(a)} und ${ab(a)}), eine je Feldhälfte, Netz versetzt nutzen.` : `Eine Gruppe: Zuspieler, ${a - 1} zum Anwerfen und Fangen.`), 'hinten', 'Lösen die Anwerfer nach 6 Bällen ab.'),
  z04: o(10, 'Zuspieler, Zuwerfer, Reihe aus Mittelangreifern, Rest sammelt gegenüber.', 'rechts', 'Üben den Anlauf ohne Ball.'),
  z05: o(11, (a) => `Zuwerfer, Zuspieler, 3 Angreifer, gegenüber ${a - 5} in Abwehr und Ballsammeln.`, 'links', 'Zweite Angriffsgruppe, Wechsel nach 5 Angriffen.'),

  g01: o(12, (a) => { const s = Math.max(1, Math.min(4, Math.floor((a - 2) / 3))); return `Zwei Angriffsreihen mit zusammen ${a - 2 - s} Leuten, Zuspieler, Zuwerfer, ${s} sammeln gegenüber.`; }, 'hinten', 'Stellen sich in der kürzeren Reihe an.'),
  g03: o(11, (a) => `Zuwerfer, Zuspieler, ${auf(a - 2)} Angreifer in Reihe, gegenüber ${ab(a - 2)} zum Sammeln.`, 'hinten', 'Nächste Angreifer, Wechsel mit den Sammlern alle 5 Minuten.'),
  g04: o(12, (a) => { const bl = a >= 9 ? 3 : 2; return `Zuwerfer, Zuspieler, ${bl} Blocker, ${a - 2 - bl} in zwei Angriffsreihen. Wer geschlagen hat, holt den Ball.`; }, 'rechts', 'Lösen die Blocker nach 6 Angriffen ab.'),

  b01: o(14, 'Paare aus Zuwerfer und Blocker auf beiden Netzseiten, versetzt.', 'hinten', 'Üben ohne Ball die Blockschritte und tauschen nach 8 Sprüngen.'),
  b03: o(12, 'Mitte, Außen, Dia als Block, gegenüber Zuwerfer und Angreifer, Rest sammelt.', 'links', 'Zweiter Block, Wechsel nach 6 Aktionen.'),
  b04: o(12, (a) => { const an = a >= 9 ? 3 : 2; const abw = Math.min(3, a - 4 - an); const s = a - 4 - an - abw; return `Gegner mit Zuspieler und ${an} Angreifern, 3 Blocker, ${abw} Abwehr${s ? `, ${s} sammeln` : ''}.`; }, 'rechts', 'Ansagen mit, wohin zugespielt wird, Wechsel nach 8 Bällen.'),

  d02: o(11, (a) => `3 Abwehrspieler, ${auf(a - 3)} Angreifer mit Ball, ${holer(ab(a - 3))}.`, 'links', 'Nächstes Abwehrtrio, Wechsel nach 6 guten Aktionen.'),
  d03: o(13, (a) => `${gegen(a)}, Trainer streut die Bälle ein.`, 'links', 'Wechseln nach jedem Ballwechsel auf Position 1 ein.'),
  d04: o(12, (a) => { const wir = Math.min(6, Math.max(4, a - 4)); const bl = Math.min(3, a - wir - 1); return `${wir} greifen an und sichern, gegenüber ${bl} Blocker und ${a - wir - bl} zum Zubringen.`; }, 'rechts', 'Wechseln nach 4 Angriffen auf eine Sicherungsposition.'),

  s01: o(12, (a) => `Annahme-Sechser, gegenüber ${a - 6} zum Aufschlagen und Abwehren.`, 'links', 'Zweiter Sechser, übernimmt nach 2 Rotationen.'),
  s02: o(12, (a) => `3 Blocker und Zuspieler, Zuwerfer, gegenüber ${a - 5} zum Anwerfen und Abwehren.`, 'rechts', 'Zweite Blockgruppe, Wechsel nach 5 Bällen.'),
  s03: o(12, (a) => (a >= 9 ? `Sechser mit Zuspieler gegen ${a - 6} in Block und Abwehr.` : `${auf(a)} mit Zuspieler in der Rotation, ${ab(a)} in Block und Abwehr.`), 'links', 'Lösen die Gegenseite ab, Wechsel alle 3 Minuten.'),

  p01: o(8, (a) => (a >= 8 ? 'Zwei Kurzfelder nebeneinander, je 2 gegen 2.' : `Ein Kurzfeld, ${gegen(a)}.`), 'hinten', 'Warten paarweise und kommen nach 3 Punkten aufs Feld.'),
  p02: o((n) => (n >= 12 ? 12 : 6), (a) => (a >= 12 ? 'Zwei Felder längs geteilt, je 3 gegen 3.' : 'Ein Feld, 3 gegen 3.'), 'links', 'Nächstes Team, kommt nach 3 Punkten rein.'),
  p03: o((n) => (n >= 14 ? 12 : 8), (a) => (a >= 12 ? '6 gegen 6.' : '4 gegen 4.'), 'links', 'Herausforderer-Team steht bereit, kurze Ballwechsel bis 3 Punkte.'),
  p04: o(12, '6 gegen 6.', 'links', 'Wechseln beim Aufschlagrecht ein, immer für dieselbe Position.'),
  p05: o(11, '5 gegen 5 plus neutraler Zuspieler.', 'links', 'Wechseln beim Aufschlagrecht ein.'),
  p06: o(13, (a) => `${gegen(a - (a % 2 ? 1 : 2))}, ${a % 2 ? 'eine Person spielt' : 'zwei spielen'} die Dankebälle ein.`, 'links', 'Wechseln nach jeder Rotation ein.'),
  p07: o(12, (a) => `${gegen(a)}.`, 'links', 'Wechseln beim Aufschlagrecht ein.'),
  p08: o(12, (a) => (a >= 12 ? '6 gegen 6.' : `Annahme-Sechser gegen ${a - 6} auf der Gegenseite.`), 'rechts', 'Wechseln nach 5 Bällen auf der Gegenseite ein.'),
  p09: o(8, 'Zwei bis vier kleine Felder.', 'hinten', 'Schiedsen und kommen nach dem Satz rein.'),

  e01: o(18, 'Beide Teams komplett an den Grundlinien.'),
  e02: o(18, 'Alle gemeinsam.'),
  e03: o(18, 'Alle gleichzeitig.'),
  e04: o(12, (a) => `${gegen(a)}.`, 'links', 'Wechseln nach jedem Fehler ein.'),
};

export const NEBENSTATION = 'Ab 4 Wartenden zusätzlich eine Station neben dem Feld: Rumpfstütz und leise Landungen auf Matten, Stützhalten am Barren.';

/** Wie viele machen bei n Personen mit, wie viele warten? null = unbekannt (eigene Übung). */
export function beteiligung(ex, n) {
  const info = ORGA[ex.id];
  if (!info) return ex.id.startsWith('x') ? null : { aktiv: n, wartend: 0, info: null };
  const aktiv = Math.min(n, typeof info.platz === 'function' ? info.platz(n) : info.platz);
  const rollen = typeof info.rollen === 'function' ? info.rollen(aktiv) : info.rollen;
  return { aktiv, wartend: n - aktiv, info: { ...info, rollen } };
}
