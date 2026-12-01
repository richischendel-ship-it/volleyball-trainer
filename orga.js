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
  w11: o(18, (a) => `${auf(a)} und ${ab(a)} auf die beiden Grundlinien, alle laufen gleichzeitig.`),
  w12: o(18, (a) => (a > 9 ? `Zwei Kreise (${auf(a)} und ${ab(a)}), einer je Feldhälfte, alle gleichzeitig.` : 'Alle gleichzeitig in einem Kreis.')),
  w13: o(18, (a) => (a > 9 ? `Zwei Kreise (${auf(a)} und ${ab(a)}), einer je Feldhälfte, alle gleichzeitig.` : 'Alle gleichzeitig in einem Kreis.')),
  w14: o(18, (a) => (a >= 11 ? 'Zwei Angriffsreihen auf 4 und 2, jede mit Zuspieler, Zuwerfer und Ball, abwechselnd schlagen. Höchstens 4 je Reihe, der Rest sammelt gegenüber.' : 'Ein Zuspieler, ein Zuwerfer, alle anderen in der Angriffsreihe und beim Ballholen.')),
  w01: o(18, 'Alle gleichzeitig um das Feld.'),
  w04: o(18, 'Zwei gleich große Teams, alle auf dem Feld.'),
  w06: o((n) => (n >= 13 ? 18 : 12), (a) => (a >= 13 ? 'Je Netzseite zwei Reihen (Position 2 und 4), beide laufen zur Mitte und blocken zusammen.' : `${auf(a)} und ${ab(a)} auf die beiden Netzseiten, versetzt zueinander.`), 'hinten', 'Stellen sich an und rücken nach jedem Durchgang auf.'),
  w07: o(18, 'Alle gleichzeitig, jede Matte für 2 bis 3 Personen.'),
  w08: o(12, 'Drei bis vier Reihen an den Matten, parallel auf beiden Feldhälften.', 'rechts', 'Werfen als Nächste die Bälle an, dann Wechsel.'),
  w10: o(12, (a) => (a >= 12 ? 'Zwei Sechser gleichzeitig, einer je Feldhälfte.' : a === 6 ? 'Ein Sechser läuft alle Rotationen.' : `Ein Sechser läuft die Rotationen, ${a - 6} spiegeln auf der anderen Feldhälfte.`), 'links', 'Gehen neben dem Feld die Wege ihrer Position mit, Wechsel nach 2 Rotationen.'),

  a01: o(18, 'Die Hälfte schlägt auf, die andere sammelt gegenüber. Nach 10 Bällen Wechsel.'),
  a02: o(18, 'Dreiergruppen an beiden Grundlinien, wer nicht dran ist holt Bälle.'),
  a04: o((n) => (n >= 12 ? 18 : 11), (a) => (a >= 12 ? `Zwei Duelle in Längsbahnen: je Bahn Aufschlag von gegenüber, 2 Annahme, 1 Ziel. Die übrigen ${a - 8} schlagen mit auf und sammeln.` : `${auf(a - 4)} Aufschläger, 3 Annahme, 1 Ziel am Netz, ${holer(ab(a - 4))} und Zubringer.`), 'rechts', 'Zählen mit und kommen alle 5 Bälle in die Annahme.'),

  n02: o(11, (a) => `3er-Riegel, Zuspielziel, ${auf(a - 4)} Aufschläger, ${holer(ab(a - 4))}.`, 'links', 'Nächster Riegel steht bereit und wechselt nach 5 guten Annahmen.'),
  n03: o(11, (a) => `${auf(a - 5)} Aufschläger, 3 in der Annahme, Zuspieler, Mitte, ${holer(ab(a - 5))}.`, 'links', 'Nächste Annahmespieler, rücken nach jedem Angriff nach.'),

  n06: o(18, (a) => `Zwei Bahnen (${auf(a)} und ${ab(a)}): je 2 Annahme und 1 Ziel, die übrigen teilen sich in Aufschlag und Ballholen.`),
  s04: o(18, (a) => `Je Seite ein Sechser und ein Zuwerfer${a > 14 ? `, ${a - 14} laufen die Zuspielerwege daneben mit` : ''}.`),

  z02: o(12, (a) => (a >= 10 ? `Zwei Gruppen (${auf(a)} und ${ab(a)}), eine je Feldhälfte, Netz versetzt nutzen.` : `Eine Gruppe: Zuspieler, ${a - 1} zum Anwerfen und Fangen.`), 'hinten', 'Lösen die Anwerfer nach 6 Bällen ab.'),
  z04: o(10, 'Zuspieler, Zuwerfer, Reihe aus Mittelangreifern, Rest sammelt gegenüber.', 'rechts', 'Üben den Anlauf ohne Ball.'),
  z05: o(11, (a) => `Zuwerfer, Zuspieler, 3 Angreifer, gegenüber ${a - 5} in Abwehr und Ballsammeln.`, 'links', 'Zweite Angriffsgruppe, Wechsel nach 5 Angriffen.'),

  g01: o(14, (a) => { const s = Math.max(1, Math.min(4, Math.floor((a - 2) / 3))); return `Zwei Angriffsreihen mit zusammen ${a - 2 - s} Leuten, Zuspieler, Zuwerfer, ${s} sammeln gegenüber.`; }, 'hinten', 'Stellen sich in der kürzeren Reihe an.'),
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

  a07: o(18, 'Dreier-Riegel und Zielperson gegenüber, alle anderen schlagen im Wechsel auf oder sichern die Bälle.'),
  n07: o(18, 'Dreier-Riegel, Zielperson, Aufschläger an der Grundlinie, wer übrig ist zählt Quote und reicht Bälle an.'),
  k01: o(18, 'Ein Sechser spielt K1, gegenüber Doppelblock und Abwehr, dahinter Aufschläger und Ballkette.'),
  g06: o(18, 'Zwei Angriffsgruppen mit Zuwerfer, gegenüber Block, Abwehr und Ballkette.'),
  b06: o(18, 'Blocksechser gegen Angriffssechser, alle anderen reichen neue Bälle an und lösen nach 8 Bällen ab.'),
  d06: o(18, 'Abwehrsechser gegen Angreifer auf drei Positionen, alle anderen reichen an und wechseln nach 8 Bällen hinein.'),
  s06: o(18, 'Annahmesechser gegen Aufschläger, Block und Abwehr, dahinter Ballkette.'),
  p10: o(12, '6 gegen 6.', 'links', 'Wechseln zu Satzbeginn oder in der Auszeit ein.'),
  p11: o(12, '6 gegen 6.', 'links', 'Wechseln beim Aufschlagrecht ein.'),

  p12: o(12, '6 gegen 6.', 'links', 'Wechseln beim eigenen Aufschlagrecht ein.'),
  p01: o(8, (a) => (a >= 8 ? 'Zwei Kurzfelder nebeneinander, je 2 gegen 2.' : `Ein Kurzfeld, ${gegen(a)}.`), 'hinten', 'Warten paarweise und kommen nach 3 Punkten aufs Feld.'),
  p02: o(6, () => 'Ein Feld, 3 gegen 3.', 'links', 'Ein neutraler Spieler wechselt zwischen den Teams.'),
  p03: o((n) => (n >= 14 ? 12 : 8), (a) => (a >= 12 ? '6 gegen 6.' : '4 gegen 4.'), 'links', 'Wartende stehen bereit. Nach jedem Game (bis 15) rotieren 1 bis 2 von ihnen ein.'),
  p04: o(12, '6 gegen 6.', 'links', 'Wechseln beim Aufschlagrecht ein, immer für dieselbe Position.'),
  p05: o(11, '5 gegen 5 plus neutraler Zuspieler.', 'links', 'Wechseln beim Aufschlagrecht ein.'),
  p06: o(13, (a) => `${gegen(a - (a % 2 ? 1 : 2))}, ${a % 2 ? 'eine Person spielt' : 'zwei spielen'} die Dankebälle ein.`, 'links', 'Wechseln nach jeder Rotation ein.'),
  p07: o(12, (a) => `${gegen(a)}.`, 'links', 'Wechseln beim Aufschlagrecht ein.'),
  p08: o(12, (a) => (a >= 12 ? '6 gegen 6.' : `Annahme-Sechser gegen ${a - 6} auf der Gegenseite.`), 'rechts', 'Wechseln nach 5 Bällen auf der Gegenseite ein.'),
  p09: o(8, 'Zwei bis vier kleine Felder.', 'hinten', 'Schiedsen und kommen nach dem Satz rein.'),
};

export const NEBENSTATION = 'Ab 4 Wartenden zusätzlich eine Station neben dem Feld: Rumpfstütz und leise Landungen auf Matten, Stützhalten am Barren.';

// Nebenübung auf den 2 m neben dem Feld (x -20..0 und 90..110), wenn es ab `ab` Personen voll wird.
// Geübt wird immer längs der Seitenlinie, nie zum Feld hin. baelle = Bälle je Seite (höchstens ein Paar je Seite mit Ball).
const NEBENARTEN = {
  baggern: { baelle: 1, kurz: 'Seitlich: zu zweit längs baggern', text: 'Zu zweit längs der Seitenlinie baggern, ein Ball je Paar.' },
  pritschen: { baelle: 1, kurz: 'Seitlich: zu zweit längs pritschen', text: 'Zu zweit längs der Seitenlinie pritschen, ein Ball je Paar.' },
  abwehr: { baelle: 1, kurz: 'Seitlich: kurz anwerfen, tief abwehren', text: 'Zu zweit längs: kurz anwerfen, tief hoch zurückbaggern, ein Ball je Paar.' },
  wurf: { baelle: 1, kurz: 'Seitlich: Aufschlagwurf üben, ohne Schlag', text: 'Aufschlagwurf üben und selbst fangen, ohne zu schlagen.' },
  anlauf: { baelle: 0, kurz: 'Seitlich: Anlauf und Armzug ohne Ball', text: 'Anlauf und Armzug ohne Ball, längs der Seitenlinie, leise landen.' },
  block: { baelle: 0, kurz: 'Seitlich: Blockschritte ohne Ball', text: 'Zu zweit gegenüber längs: Blockschritte und Sprung ohne Ball, leise landen.' },
};
// Plätze je Seite und Feldhälfte: zwei Personen eines Paares stehen sich längs gegenüber
export const NEBEN_PLAETZE = {
  unten: { links: [[-10, 110], [-10, 145]], rechts: [[100, 110], [100, 145]] },
  oben: { links: [[-10, 35], [-10, 70]], rechts: [[100, 35], [100, 70]] },
};
export const NEBEN_REGEL = 'Nur längs der Seitenlinie. Rollt ein Ball Richtung Feld: „Ball!“ rufen, alle stoppen.';
const neben = (art, ab, halb, wechsel) => ({ art, ab, halb, ...NEBENARTEN[art], wechsel: `Wechsel ins Feld ${wechsel}.` });
// Keine Nebenübungen auf den 2 m neben dem Feld
export const NEBEN = {};

// 6 gegen 6 mit vielen: drei Teams statt einzelner Wechsler (Animation: VARIANTEN in animationen.js)
export const DREI_TEAMS = { ab: 15, ids: ['p04', 'p06', 'p07', 'p08', 'p10', 'p11', 'p12'] };
function dreiText(id, n) {
  const teams = [0, 1, 2].map((i) => Math.floor((n + i) / 3)).reverse();
  const zuspieler = id === 'p04' ? 'Je Team ein Zuspieler.' : 'Jedes Team braucht einen Zuspieler, fehlt der dritte, bleibt er beim neuen Team.';
  return `Drei Teams (${teams.join(', ')}): Zwei spielen ein Game bis 15, das dritte wartet links. Danach geht ein Team raus (meist der Verlierer) und das wartende kommt rein und schlägt auf. Die Wartenden holen Bälle. ${zuspieler}`;
}

/** Spielform bei ungerader Anzahl: alle auf dem Feld. */
function neutralText(n) {
  const je = (n - 1) / 2;
  if (n < 13) return `Alle spielen: Eine Person spielt neutral auf einem Feld mit, immer für die Seite am Ball. Seitenwechsel nur bei totem Ball.`;
  return `Alle spielen: ${je} gegen ${je} plus eine neutrale Person, die für die Seite am Ball zuspielt und nur bei totem Ball wechselt.${je > 6 ? ` Je Seite ${je - 6 === 1 ? 'verteidigt eine Person' : `verteidigen ${je - 6} Personen`} zusätzlich im Hinterfeld und rotiert durch alle Positionen mit.` : ''}`;
}

/** Wie viele machen bei n Personen mit, wie viele warten? null = unbekannt (eigene Übung). */
export function beteiligung(ex, n) {
  const info = ORGA[ex.id];
  if (!info) return ex.id.startsWith('x') ? null : { aktiv: n, wartend: 0, info: null };
  const aktiv = Math.min(n, typeof info.platz === 'function' ? info.platz(n) : info.platz);
  if (DREI_TEAMS.ids.includes(ex.id) && n >= DREI_TEAMS.ab) return { aktiv: n, wartend: 0, info: { ...info, rollen: dreiText(ex.id, n), ort: '', warten: '' } };
  // Ungerade Anzahl beim Spielen: niemand sitzt draußen, eine Person spielt neutral mit
  const wartend = n - aktiv;
  if (ex.block === 'spiel' && n % 2 && wartend && (wartend === 1 || (n >= 13 && wartend <= 5))) {
    return { aktiv: n, wartend: 0, info: { ...info, rollen: neutralText(n), ort: '', warten: '' } };
  }
  let rollen = typeof info.rollen === 'function' ? info.rollen(aktiv) : info.rollen;
  let { warten } = info;
  const seite = NEBEN[ex.id] && n >= NEBEN[ex.id].ab ? NEBEN[ex.id] : null;
  if (seite) {
    const satz = `Neben dem Feld: ${seite.text} ${seite.wechsel} ${NEBEN_REGEL}`;
    if (wartend) warten = satz;
    else rollen = `${rollen} Wer gerade übrig ist, übt neben dem Feld: ${seite.text} ${NEBEN_REGEL}`;
  }
  return { aktiv, wartend, info: { ...info, rollen, warten, ...(seite ? { neben: seite } : {}) } };
}
