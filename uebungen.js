// Startsammlung. Alle Übungen sind ungeprüft: in der Halle testen, mit "nicht mehr" aussortieren.
// block: warm = Aufwärmen, technik = Technik/Taktik, spiel = Spielform, ende = Abschluss
// min/max = Spielerzahl, z = nötige Zuspieler, g = Gruppengröße (0 = alle zusammen)

export const BLOECKE = [
  { typ: 'warm', name: 'Aufwärmen', minuten: 20, art: 'warm' },
  { typ: 'technik1', name: 'Technik 1', minuten: 25, art: 'technik' },
  { typ: 'technik2', name: 'Technik 2 / Taktik', minuten: 25, art: 'technik' },
  { typ: 'spiel', name: 'Spielform', minuten: 40, art: 'spiel' },
  { typ: 'ende', name: 'Abschluss und Abbau', minuten: 10, art: 'ende' },
];

export const SCHWERPUNKTE = {
  aufschlag: 'Aufschlag',
  annahme: 'Annahme',
  zuspiel: 'Zuspiel',
  angriff: 'Angriff',
  block: 'Block',
  abwehr: 'Abwehr',
  system: '5:1-Läuferwege',
};

// Sicherheitshinweise, ebenfalls ungeprüft
const SAMMELN = 'Keine Bälle im Zielfeld liegen lassen. Wer sammelt, behält die Aufschläger im Blick.';
const NETZ = 'Kein Fuß über die Mittellinie. Bälle unter dem Netz sofort wegrollen.';
const ANGRIFF = 'Erst anwerfen, wenn Anlauf und Landung frei von Bällen sind. Sammler stehen mit Blick zum Angriff.';
const FELD = 'Rollt ein Ball ins Feld, sofort „Stopp“ rufen.';
const ZIELMATTE = 'Matten nur dort, wo niemand anläuft, springt oder landet.';
const ABSTAND = 'Genug Abstand zwischen den Feldern.';
const ACHTUNG = {
  w02: 'Locker beginnen, erst nach und nach härter und weiter.',
  w04: FELD,
  w06: 'Versetzt zur anderen Netzseite stehen, Abstand zum Vordermann halten.',
  w07: 'Beidbeinig und leise landen, Matten dürfen nicht rutschen.',
  w08: 'Erst nach Einlaufen und Schultern. Matten dicht und rutschfest, keine Bälle im Landebereich.',
  a01: `${SAMMELN} ${ZIELMATTE}`, a02: SAMMELN, a03: SAMMELN, a04: SAMMELN,
  n01: SAMMELN, n02: SAMMELN, n03: ANGRIFF, n04: ZIELMATTE,
  z03: ZIELMATTE, z04: ANGRIFF, z05: ANGRIFF,
  g01: ANGRIFF, g02: ANGRIFF, g03: `${ANGRIFF} ${ZIELMATTE}`, g04: `${ANGRIFF} ${NETZ}`,
  b01: `Zuwerfer bleibt eine Armlänge vom Netz weg. ${NETZ}`, b02: NETZ,
  b03: `${NETZ} Außen und Mitte sprechen ab, wer wo landet.`, b04: NETZ,
  d02: 'Angreifer schlagen erst, wenn die Abwehr bereit ist.', d03: FELD, d04: NETZ,
  s01: FELD, s02: NETZ, s03: FELD,
  p01: `${ABSTAND} ${FELD}`, p02: FELD, p03: FELD, p04: FELD,
  p05: `Der neutrale Zuspieler wechselt nur bei totem Ball die Seite. ${FELD}`, p06: FELD, p07: FELD, p08: FELD,
  p09: `${ABSTAND} ${FELD}`,
  n05: 'Alle Bahnen schlagen in dieselbe Richtung, 3 m Abstand halten.',
  n06: `Nur in der eigenen Bahn aufschlagen. ${SAMMELN}`,
  g05: 'Quer zum Feld mit 2 m Abstand, alle schlagen in dieselbe Richtung.',
  b05: 'Abstand zu den Nachbargruppen, Würfe bleiben in der eigenen Bahn.',
  d05: 'Quer zum Feld mit 2 m Abstand, erst werfen, wenn die Abwehr bereit ist.',
  s04: 'Angriffe werden im Sprung gefangen, nicht über das Netz geschlagen.',
  s05: 'Laufwege der Gruppen kreuzen sich nicht.',
  e01: `${SAMMELN} ${ZIELMATTE}`, e03: 'Sauber vor schnell, bei Schulterschmerz aufhören.', e04: FELD,
};
// So viele Gruppen haben gleichzeitig Platz (Netzpositionen oder Zielmatten)
const STATIONEN = { z01: 4, z03: 4, n04: 4, g02: 6, n05: 6, s05: 6 };

const u = (id, block, name, f, min, max, z, g, text, material = '') =>
  ({ id, block, name, f: f ? f.split(' ') : [], min, max, z, g, text, material, achtung: ACHTUNG[id] ?? '', stationen: STATIONEN[id] ?? 0 });

export const UEBUNGEN = [
  // Aufwärmen
  u('w01', 'warm', 'Einlaufen und Mobilisation', '', 4, 18, 0, 0, '5 Min locker um das Feld, Lauf-ABC an der Seitenlinie. Dann Schultern, Hüfte, Sprunggelenke mobilisieren und 3 lockere Sprungserien.'),
  u('w02', 'warm', 'Schulterprogramm mit Ball', 'aufschlag angriff', 4, 18, 0, 2, 'Paarweise: beidhändige Würfe über Kopf, einhändige Würfe, Schlag in den Boden, Schlag zum Partner. Distanz langsam steigern.'),
  u('w03', 'warm', 'Einspielen zu zweit', 'annahme abwehr zuspiel', 4, 18, 0, 2, 'Pritschen, Baggern, dann Angriff-Abwehr-Zuspiel. Ziel: 15 Kontakte ohne Fehler.'),
  u('w04', 'warm', 'Parteiball über das Netz', '', 6, 18, 0, 0, 'Zwei Teams, Ball werfen und fangen, drei Kontakte, nur im Sprung oder tief gefangen abspielen. Steigerung: zweiter Kontakt wird gepritscht.'),
  u('w05', 'warm', 'Dreier-Ping-Pong mit Positionswechsel', 'zuspiel annahme', 6, 18, 0, 3, 'Zu dritt in einer Linie, die Mitte spielt über Kopf weiter. Nach jedem Kontakt dem Ball hinterherlaufen.'),
  u('w06', 'warm', 'Block-Beinarbeit am Netz', 'block', 4, 18, 0, 0, 'In Reihe am Netz: Side-Step, Kreuzschritt, 3er-Schritt mit Blocksprung an Position 4, 3 und 2. Beide Netzseiten nutzen.'),
  u('w07', 'warm', 'Stabi und Sprungvorbereitung auf Matten', 'angriff block', 4, 18, 0, 0, 'Zirkel: Unterarmstütz, Seitstütz, Ausfallschritte, beidbeinige Landungen sauber abfedern. 3 Runden, 30 s Arbeit, 15 s Pause.', 'Matten'),
  u('w08', 'warm', 'Abwehr-Rollen und Hechten', 'abwehr', 4, 18, 0, 0, 'Technik auf Matten: Japanrolle und Hechtbagger erst ohne, dann mit zugeworfenem Ball.', 'Matten'),
  u('w09', 'warm', 'Ball halten im Kreis', 'annahme zuspiel abwehr', 5, 18, 0, 6, 'Kreise zu 5 bis 6, Ball hochhalten, niemand spielt zweimal hintereinander. Wettkampf: welcher Kreis schafft mehr?'),
  u('w10', 'warm', 'Läuferweg-Walkthrough', 'system', 6, 18, 1, 0, 'Locker eingelaufen, dann alle 6 Rotationen im 5:1 ohne Ball abgehen: Annahmeaufstellung, Weg des Zuspielers, Anläufe. Wer draußen steht, spiegelt auf der anderen Seite.'),

  // Aufschlag
  u('a01', 'technik', 'Aufschlag auf Zonen', 'aufschlag', 4, 18, 0, 0, 'Matten als Ziele in Zone 1, 5 und 6. Ansage vor dem Schlag, 10 Treffer pro Zone sammeln. Gegenseite sammelt Bälle.', 'Matten'),
  u('a02', 'technik', 'Aufschlagserie mit Druck', 'aufschlag', 4, 18, 0, 3, 'Gruppe braucht 8 Aufschläge hintereinander ins Feld, bei Fehler zurück auf 0. Danach mit Zonenvorgabe.'),
  u('a03', 'technik', 'Sprung- und Flatteraufschlag Technikstationen', 'aufschlag', 4, 14, 0, 2, 'Erst Wurf allein, dann Anlauf, dann voller Aufschlag. Partner gibt eine Rückmeldung pro Versuch (Wurf, Treffpunkt, Handgelenk).'),
  u('a04', 'technik', 'Aufschlag gegen Annahme-Duell', 'aufschlag annahme', 6, 18, 0, 0, 'Eine Seite schlägt auf, drei nehmen an, Zielperson am Netz. Punkt für Annahme bei perfektem Ball, sonst für Aufschlag. Wechsel bei 10.'),

  // Annahme
  u('n01', 'technik', 'Annahme zu dritt', 'annahme', 4, 11, 0, 4, 'Aufschläger, zwei Annahmespieler, ein Fänger am Netz. Nahtbälle ansagen. Nach 8 Annahmen rotieren.'),
  u('n02', 'technik', 'Dreier-Riegel gegen Aufschlag', 'annahme system', 8, 18, 0, 0, '3er-Annahme mit Libero, Aufschläge von zwei Positionen. 5 gute Annahmen, dann nächster Riegel.'),
  u('n03', 'technik', 'Annahme plus Angriff', 'annahme angriff', 7, 18, 1, 0, 'Aufschlag, Annahme, Zuspiel, Angriff über Außen oder Mitte. Annehmende laufen selbst an. Aufschläger rücken nach.'),
  u('n04', 'technik', 'Annahme-Winkel auf Matte', 'annahme', 4, 18, 0, 3, 'Zuwerfer übers Netz, Annahme auf eine Zielmatte an Position 2/3. Treffer zählen, nach 10 Bällen wechseln.', 'Matten'),

  // Zuspiel
  u('z01', 'technik', 'Zuspiel-Dreieck', 'zuspiel', 4, 18, 0, 3, 'Anwurf, Zuspiel auf Position 4 oder 2, fangen, weiterrotieren. Steigerung: aus der Bewegung und nach Berühren der Linie.'),
  u('z02', 'technik', 'Zuspieler läuft aus Position 1', 'zuspiel system', 5, 14, 1, 0, 'Zuspieler startet hinten, läuft nach dem Anwurf ans Netz und verteilt auf 4, 3, 2. Die anderen fangen und werfen an.'),
  u('z03', 'technik', 'Zuspielstation mit Zielen', 'zuspiel', 4, 18, 0, 3, 'Zuspiel in Zielzone an der Antenne, gemessen mit einer Matte am Boden. Auch Nicht-Zuspieler üben den Notball hoch nach außen.', 'Matten'),
  u('z04', 'technik', 'Mitte-Timing', 'zuspiel angriff', 4, 12, 1, 0, 'Annahmeball geworfen, Mittelangreifer läuft Schnellangriff, Zuspieler passt. Erst vorne, dann hinter dem Kopf.'),
  u('z05', 'technik', 'Kombinationsangriff', 'zuspiel angriff system', 8, 18, 1, 0, 'Außen, Mitte und Dia laufen gleichzeitig an, Zuspieler entscheidet nach Annahmequalität. Gegenseite sammelt Bälle.'),

  // Angriff
  u('g01', 'technik', 'Angriff von Außen und Dia', 'angriff', 5, 18, 1, 0, 'Zwei Reihen auf 4 und 2, Anwurf zum Zuspieler. Vorgabe wechseln: Linie, Diagonale, Lob.'),
  u('g02', 'technik', 'Anlauf und Armzug', 'angriff', 4, 18, 0, 2, 'Erst Stemmschritt ohne Ball, dann Ball vom Partner im Sprung schlagen, dann Anlauf auf angeworfenen Ball am Netz.'),
  u('g03', 'technik', 'Hinterfeldangriff', 'angriff', 5, 14, 1, 0, 'Angriff aus Position 6 und 1, Absprung hinter der 3-m-Linie. Zielmatten tief im Gegenfeld.', 'Matten'),
  u('g04', 'technik', 'Angriff gegen Block', 'angriff block', 7, 18, 1, 0, 'Angreifer gegen Einer-, dann Doppelblock. Auftrag: Block anschlagen, vorbei oder drüber legen.'),

  // Block
  u('b01', 'technik', 'Blockhände gegen Anwurf', 'block', 4, 14, 0, 0, 'Zuwerfer wirft aus kurzer Distanz an die Netzkante, Block springt, greift über und drückt den Ball nach unten. Beide Netzseiten nutzen.'),
  u('b02', 'technik', 'Blockschatten', 'block', 4, 18, 0, 2, 'Partner gegenüber am Netz gibt Position und Absprung vor, Block spiegelt mit richtiger Schrittfolge.'),
  u('b03', 'technik', 'Doppelblock schließen', 'block', 6, 18, 0, 0, 'Mitte läuft zu Außen oder Dia nach Zeichen. Gegenseite wirft sich den Ball an und legt oder schlägt locker.'),
  u('b04', 'technik', 'Block lesen', 'block abwehr', 8, 18, 1, 0, 'Gegner-Zuspieler verteilt, Block entscheidet erst nach dem Zuspiel. Dahinter 2 bis 3 Abwehrspieler.'),

  // Abwehr
  u('d01', 'technik', 'Abwehr zu zweit mit Zuspiel', 'abwehr', 4, 18, 0, 3, 'Eine Person schlägt, eine wehrt ab, eine spielt zu. Nach 10 Schlägen rotieren.'),
  u('d02', 'technik', 'Feldabwehr gegen Angriffe von oben', 'abwehr', 6, 18, 0, 0, 'Drei Abwehrspieler, Angriffe von 4 und 2 aus eigenem Anwurf. 6 gute Abwehraktionen, dann Wechsel.'),
  u('d03', 'technik', 'Freeball und Lob sichern', 'abwehr system', 7, 18, 1, 0, '6er- oder Teilfeld: Trainer streut Lobs und Dankebälle ein, Team ruft an, baut auf und greift an.'),
  u('d04', 'technik', 'Angriffssicherung', 'abwehr angriff system', 7, 18, 1, 0, 'Angriff gegen Block, die eigenen Spieler sichern im 3-2-Riegel. Abpraller wird neu aufgebaut.'),

  // 5:1
  u('s01', 'technik', 'Alle 6 Rotationen mit Aufschlag', 'system annahme', 7, 18, 1, 0, 'Pro Rotation 4 Aufschläge: Annahme, Läuferweg, Angriff. Erst weiterdrehen, wenn 2 Angriffe sauber waren.'),
  u('s02', 'technik', 'Transition Block zu Angriff', 'system block angriff', 8, 18, 1, 0, 'Blocksprung, vom Netz lösen, Ball wird eingeworfen, sofort Angriff. Zuspieler übt den Weg aus der Abwehr.'),
  u('s03', 'technik', 'Zuspieler vorn und hinten', 'system zuspiel', 6, 12, 1, 0, 'Abwechselnd Rotation mit Zuspieler vorn (2 Angreifer) und hinten (3 Angreifer). Lösungen kurz besprechen.'),

  // Alle gleichzeitig, auch bei großer Gruppe
  u('n05', 'technik', 'Annahme zu dritt in Querbahnen', 'annahme', 4, 18, 0, 3, 'Quer über das Feld: Eine Person schlägt oder wirft aus 6 m, eine nimmt an, eine fängt als Zuspielziel. Nach 8 Bällen weiterrotieren.'),
  u('n06', 'technik', 'Annahme in zwei Längsbahnen', 'annahme aufschlag', 12, 18, 0, 0, 'Feld längs teilen. Je Bahn Aufschlag von gegenüber, zwei in der Annahme, ein Ziel am Netz. Alle anderen sammeln und reichen an. Nach 8 Aufschlägen rotieren.'),
  u('g05', 'technik', 'Schlagtechnik zu zweit', 'angriff', 4, 18, 0, 2, 'Ball selbst anwerfen und über den Boden zum Partner schlagen. Erst im Stand, dann mit zwei Schritten Anlauf. Auf Handgelenk und hohen Treffpunkt achten.'),
  u('b05', 'technik', 'Blockschritte an der Linie', 'block', 4, 18, 0, 3, 'An einer Bodenlinie: Eine Person zeigt die Seite an, eine läuft die Blockschritte und springt, eine wirft ihr von gegenüber den Ball über Kopfhöhe zum Zurückdrücken. Nach 8 Sprüngen wechseln.'),
  u('d05', 'technik', 'Reaktionsabwehr zu zweit', 'abwehr', 4, 18, 0, 2, 'Partner wirft oder schlägt aus 4 m kurz, lang, links und rechts. Die Abwehr spielt hoch zurück. Nach 10 Bällen wechseln.'),
  u('s04', 'technik', '5:1-Läuferwege in zwei Sechsern', 'system', 14, 18, 2, 0, 'Ein Sechser je Feldhälfte, ein eigener Zuwerfer am Netz. Annahme, Zuspieler läuft, alle laufen an, der Angriff wird im Sprung gefangen. Nach 3 Bällen weiterdrehen.'),
  u('s05', 'technik', 'Zuspieler-Läuferweg zu dritt', 'system zuspiel', 4, 18, 0, 3, 'Eine Person wirft an, eine startet von „Position 1“, läuft ans Netz (Linie) und spielt zur dritten. Nach 5 Läufen wechseln.'),

  // Spielformen
  u('p01', 'spiel', '2 gegen 2 im Kurzfeld', 'abwehr zuspiel', 4, 9, 0, 2, 'Zwei Kurzfelder nebeneinander, drei Kontakte Pflicht. Wechsel nach 3 Punkten.'),
  u('p02', 'spiel', '3 gegen 3 mit Läufer', 'zuspiel angriff abwehr', 6, 12, 0, 3, 'Wer hinten steht, läuft zum Zuspiel. Ab 12 Personen auf zwei längs geteilten Feldern. Sieger bleibt, nächstes Team kommt.'),
  u('p03', 'spiel', 'Königsfeld 4 gegen 4', 'annahme angriff abwehr', 8, 18, 0, 4, 'Königsseite bleibt bei Punktgewinn, Herausforderer starten mit Aufschlag. Ab 14 Personen 6 gegen 6. Hinterfeldangriff erlaubt.'),
  u('p04', 'spiel', '6 gegen 6 mit zwei Zuspielern', 'system angriff block annahme abwehr aufschlag zuspiel', 12, 18, 2, 0, 'Beide Teams im 5:1. Sätze bis 15, Auswechslung beim Aufschlagrecht, wenn mehr als 12 da sind.'),
  u('p05', 'spiel', '6 gegen 6 mit neutralem Zuspieler', 'system angriff zuspiel', 11, 15, 1, 0, 'Teams zu fünft plus ein neutraler Zuspieler. Er spielt für eine Seite und wechselt nur zwischen den Ballwechseln, nie unter dem Netz im laufenden Ball.'),
  u('p06', 'spiel', 'Wash-Drill: Aufschlag plus Dankeball', 'system annahme aufschlag', 10, 18, 1, 0, 'Punkt nur, wenn ein Team den Ballwechsel und den folgenden Dankeball gewinnt. Dann rotieren.'),
  u('p07', 'spiel', 'Bonuspunkt-Spiel zum Schwerpunkt', 'aufschlag annahme zuspiel angriff block abwehr', 8, 18, 0, 0, 'Normales Spiel in passender Teamgröße. Der Schwerpunkt zählt doppelt, zum Beispiel Blockpunkt, Ass oder perfekte Annahme.'),
  u('p08', 'spiel', 'K1 gegen K2', 'system annahme angriff block abwehr', 9, 18, 1, 0, 'Sechser mit Zuspieler spielt Annahme-Angriff, der Rest blockt, wehrt ab und schlägt auf. Nach 10 Bällen drehen.'),
  u('p09', 'spiel', '1 gegen 1 und 2 gegen 2 Turnier', 'abwehr zuspiel angriff', 4, 7, 0, 0, 'Kleine Felder, kurze Sätze bis 7, Partner wechseln. Für Abende mit wenig Leuten.'),

  // Abschluss
  u('e01', 'ende', 'Aufschlag-Finale', 'aufschlag', 4, 18, 0, 0, 'Zwei Teams, wer trifft zuerst alle Matten? Danach gemeinsam abbauen.', 'Matten'),
  u('e02', 'ende', 'Auslaufen und Dehnen', '', 4, 18, 0, 0, 'Locker auslaufen, Schultern, Hüfte, Waden dehnen. Kurze Runde: was lief gut? Abbauen.'),
  u('e03', 'ende', 'Schulter- und Rumpfkraft', '', 4, 18, 0, 0, '2 Runden Rumpf und Außenrotatoren auf Matten, dann abbauen.', 'Matten'),
  u('e04', 'ende', 'Letzter Ball', '', 6, 18, 0, 0, 'Beide Teams brauchen 3 perfekte Ballwechsel in Folge, dann ist Schluss. Abbauen.'),
];
