// Startsammlung. Alle Übungen sind ungeprüft: in der Halle testen, mit "nicht mehr" aussortieren.
// block: warm = Aufwärmen, technik = Technik/Taktik, spiel = Spielform
// min/max = Spielerzahl, z = nötige Zuspieler, g = Gruppengröße (0 = alle zusammen)
import { DREI_TEAMS, NEBEN } from './orga.js';

export const BLOECKE = [
  { typ: 'warm', name: 'Aufwärmen', minuten: 20, art: 'warm' },
  { typ: 'technik1', name: 'Technik 1', minuten: 25, art: 'technik' },
  { typ: 'technik2', name: 'Technik 2 / Taktik', minuten: 25, art: 'technik' },
  { typ: 'spiel', name: 'Spielform', minuten: 40, art: 'spiel' },
  { typ: 'ende', name: 'Ausdehnen und Abbauen', minuten: 10, art: 'ende' }, // ohne Übung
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
  w11: '1 m vor dem Netz stoppen, nie darunter durch. Beim Rückwärtslaufen Abstand halten. Keine Bälle im Feld.', w12: 'Sauber vor schnell, bei Schmerzen abbrechen.', w13: 'Nicht wippen oder reißen, nur bis zum leichten Zug.',
  w14: 'Erst werfen, dann schlagen. Erst anwerfen, wenn Anlauf und Landung frei von Bällen sind.', p12: FELD,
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
  a07: SAMMELN, a08: SAMMELN, n07: SAMMELN, k01: `${ANGRIFF} ${NETZ}`, g06: `${ANGRIFF} ${NETZ}`,
  b06: NETZ, d06: `${FELD} ${NETZ}`, z06: ABSTAND, d07: ABSTAND, s06: FELD, p10: FELD, p11: FELD,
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
  u('w05', 'warm', 'Dreier-Ping-Pong mit Positionswechsel', 'zuspiel annahme', 6, 18, 0, 3, 'Zu dritt in einer Linie, die Mitte spielt über Kopf weiter. Wer von außen gespielt hat, rückt in die Mitte, die Mitte übernimmt den freien Platz außen.'),
  u('w06', 'warm', 'Block-Beinarbeit am Netz', 'block', 4, 18, 0, 0, 'In Reihe am Netz: Side-Step, Kreuzschritt, 3er-Schritt mit Blocksprung an Position 2, 3 und 4. Beide Netzseiten nutzen.'),
  u('w07', 'warm', 'Stabi und Sprungvorbereitung auf Matten', 'angriff block', 4, 18, 0, 0, 'Zirkel: Unterarmstütz, Seitstütz, Ausfallschritte, beidbeinige Landungen sauber abfedern. 3 Runden, 30 s Arbeit, 15 s Pause.', 'Matten'),
  u('w08', 'warm', 'Abwehr-Rollen und Hechten', 'abwehr', 4, 18, 0, 0, 'Technik auf Matten: Japanrolle und Hechtbagger erst ohne, dann mit zugeworfenem Ball.', 'Matten'),
  u('w09', 'warm', 'Ball halten im Kreis', 'annahme zuspiel abwehr', 5, 18, 0, 6, 'Kreise zu 5 bis 6, Ball hochhalten, niemand spielt zweimal hintereinander. Wettkampf: welcher Kreis schafft mehr?'),
  u('w10', 'warm', 'Läuferweg-Walkthrough', 'system', 6, 18, 1, 0, 'Locker eingelaufen, dann alle 6 Rotationen im 5:1 ohne Ball abgehen: Annahmeaufstellung, Weg des Zuspielers, Anläufe. Wer draußen steht, spiegelt auf der anderen Seite.'),

  // Standard-Aufwärmen, immer in dieser Reihenfolge
  u('w11', 'warm', 'Netzläufe mit Variationen', '', 4, 18, 0, 0, 'Alle verteilen sich auf beide Grundlinien, laufen gleichzeitig zum Netz und rückwärts zurück. Jede Bahn eine Variation: locker, Kniehebelauf, Anfersen, Hopserlauf, Side-Steps beide Seiten, Überkreuzschritte, Steigerungslauf.'),
  u('w12', 'warm', 'Kurzer Kraftkreis', '', 4, 18, 0, 0, 'Alle im Kreis, Blick zur Mitte, und alle machen gleichzeitig dieselbe Übung: Kniebeugen, Ausfallschritte, Liegestütze, Unterarmstütz, Seitstütz, beidbeinige Sprünge. 30 s Arbeit, 10 s Pause.'),
  u('w13', 'warm', 'Dehnkreis', '', 4, 18, 0, 0, 'Alle im Kreis, eine Person sagt an. Aktiv und mit Bewegung von oben nach unten: Schultern, Arm, Hüftbeuger, Beinrückseite, Adduktoren, Waden. Einseitige Übungen auf beiden Seiten.'),
  u('w14', 'technik', 'Einschlagen', 'angriff', 4, 18, 0, 0, 'Zuerst 2 Min Ball zu zweit zum Einwerfen der Schulter. Dann Einschlagen am Netz: Reihe auf Position 4, später auf 2, Anwurf zum Zuspieler, Angriff. Locker beginnen und steigern. Wer geschlagen hat, holt den Ball.'),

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
  u('b05', 'technik', 'Blockschritte an der Linie', 'block', 4, 18, 0, 3, 'An einer Bodenlinie oder am Netz: Eine Person zeigt die Seite an, eine läuft die Blockschritte und springt, eine wirft ihr von gegenüber den Ball über Kopfhöhe zum Zurückdrücken. Nach 8 Sprüngen wechseln.'),
  u('d05', 'technik', 'Reaktionsabwehr zu zweit', 'abwehr', 4, 18, 0, 2, 'Partner wirft oder schlägt aus 4 m kurz, lang, links und rechts. Die Abwehr spielt hoch zurück. Nach 10 Bällen wechseln.'),
  u('s04', 'technik', '5:1-Läuferwege in zwei Sechsern', 'system', 14, 18, 2, 0, 'Ein Sechser je Feldhälfte, ein eigener Zuwerfer am Netz. Annahme, Zuspieler läuft, alle laufen an, der Angriff wird im Sprung gefangen. Nach 3 Bällen weiterdrehen.'),
  u('s05', 'technik', 'Zuspieler-Läuferweg zu dritt', 'system zuspiel', 4, 18, 0, 3, 'Eine Person wirft an, eine startet von „Position 1“, läuft ans Netz (Linie) und spielt zur dritten. Nach 5 Läufen wechseln.'),

  // Für starke Mannschaften
  u('a07', 'technik', 'Taktischer Aufschlag unter Druck', 'aufschlag', 8, 18, 0, 0, 'Jeder Aufschlag mit Ansage (Zone, Naht oder Annahmespieler). Gegenüber nimmt ein Dreier-Riegel an. 2 Punkte, wenn kein Schnellangriff möglich ist, 1 Punkt Abzug bei Fehler. Bis 15.'),
  u('a08', 'technik', 'Sprungaufschlag-Serie zu zweit', 'aufschlag', 4, 18, 0, 2, '5er-Serien mit vollem Risiko, dann Wechsel mit dem Partner, der gegenüber Zone und Quote ansagt. Ziel: 4 von 5 im Feld.'),
  u('n07', 'technik', 'Annahme-Quote mit Libero', 'annahme aufschlag', 8, 18, 0, 0, 'Dreier-Riegel gegen Sprung- und Flatteraufschläge. Jede Annahme wird mit 3, 2, 1 oder 0 bewertet. Riegel bleibt, bis er im Schnitt 2,2 aus 10 Bällen hat.'),
  u('k01', 'technik', 'K1-Serie gegen Doppelblock', 'annahme angriff zuspiel system', 10, 18, 1, 0, 'Aufschlag, Annahme, Zuspiel mit Mitte und Außen, Angriff gegen Doppelblock. Der Sechser dreht erst weiter, wenn 3 Side-Outs in Folge gelingen.'),
  u('g06', 'technik', 'Angriff aus der Not gegen Doppelblock', 'angriff zuspiel', 8, 18, 0, 0, 'Absichtlich schlechte Annahme wird eingeworfen, Notpass hoch nach außen. Angreifer löst mit Block-Out, Lob auf die Linie oder hartem Ball über den Block.'),
  u('b06', 'technik', 'Block lesen und umschalten', 'block system angriff', 10, 18, 1, 0, 'Gegner-Zuspieler verteilt schnell. Mitte liest und schließt, nach der Landung sofort vom Netz lösen und den zweiten Ball selbst angreifen.'),
  u('d06', 'technik', 'Block-Feldabwehr-Komplex', 'abwehr block system', 10, 18, 1, 0, 'Block und Abwehr gegen Angriffe von drei Positionen. Nach jeder Abwehr folgt der Gegenangriff. Punkt zählt nur mit verwertetem Gegenangriff.'),
  u('z06', 'technik', 'Zuspiel auf Tempo zu dritt', 'zuspiel', 4, 18, 0, 3, 'Anwurf mit wechselnder Qualität, Sprungzuspiel nach außen oder rückwärts, der Dritte fängt im höchsten Punkt. Nach 10 Bällen rotieren.'),
  u('d07', 'technik', 'Pepper auf Tempo zu dritt', 'abwehr zuspiel angriff', 4, 18, 0, 3, 'Angriff, Abwehr, Zuspiel im Dauerlauf, hart geschlagen, mit Positionswechsel auf Zuruf. Ziel: 20 Kontakte ohne Bodenberührung.'),
  u('s06', 'technik', 'Side-Out-Ziel je Rotation', 'system annahme', 10, 18, 1, 0, 'Jede 5:1-Rotation bekommt 5 Aufschläge, 4 Side-Outs sind das Ziel. Verfehlt, bleibt die Rotation stehen. Gegenseite schlägt mit Auftrag auf.'),

  // Spielformen
  u('p12', 'spiel', '6 gegen 6: freies Spiel', 'system angriff block annahme abwehr aufschlag zuspiel', 12, 18, 0, 0, 'Normales Spiel 6 gegen 6, Sätze bis 25. Wer zusätzlich da ist, wechselt beim eigenen Aufschlagrecht ein.'),
  u('p10', 'spiel', '6 gegen 6: Satzende ab 20:20', 'aufschlag annahme angriff block abwehr system', 12, 18, 2, 0, 'Jeder Satz beginnt bei 20:20 und läuft bis 25. Auszeit und Wechsel erlaubt. Nach jedem Satz dreht ein Team zwei Rotationen weiter.'),
  u('p11', 'spiel', '6 gegen 6: Breakpunkte zählen doppelt', 'aufschlag block abwehr', 12, 18, 2, 0, 'Normales 5:1-Spiel bis 21. Punkte bei eigenem Aufschlag zählen doppelt, damit Aufschlagdruck, Block und Gegenangriff belohnt werden.'),

  u('p01', 'spiel', '2 gegen 2 im Kurzfeld', 'abwehr zuspiel', 4, 9, 0, 2, 'Zwei Kurzfelder nebeneinander, drei Kontakte Pflicht. Wechsel nach 3 Punkten.'),
  u('p02', 'spiel', '3 gegen 3 mit Läufer', 'zuspiel angriff abwehr', 6, 7, 0, 3, 'Wer hinten steht, läuft zum Zuspiel. Sieger bleibt, nächstes Team kommt. Ab 8 Personen wird 4 gegen 4 gespielt.'),
  u('p03', 'spiel', 'Königsfeld 4 gegen 4', 'annahme angriff abwehr', 8, 18, 0, 4, 'Ein Game bis 15, die Königsseite bleibt bei Punktgewinn, Herausforderer starten mit Aufschlag. Nach dem Game rotieren 1 bis 2 Wartende ein, bei drei vollen Teams wechselt ein ganzes Team. Ab 14 Personen 6 gegen 6. Hinterfeldangriff erlaubt.'),
  u('p04', 'spiel', '6 gegen 6 mit zwei Zuspielern', 'system angriff block annahme abwehr aufschlag zuspiel', 12, 18, 2, 0, 'Beide Teams im 5:1. Sätze bis 15, Auswechslung beim Aufschlagrecht, wenn mehr als 12 da sind.'),
  u('p05', 'spiel', '6 gegen 6 mit neutralem Zuspieler', 'system angriff zuspiel', 11, 15, 1, 0, 'Teams zu fünft plus ein neutraler Zuspieler. Er spielt für eine Seite und wechselt nur zwischen den Ballwechseln, nie unter dem Netz im laufenden Ball.'),
  u('p06', 'spiel', 'Wash-Drill: Aufschlag plus Dankeball', 'system annahme aufschlag', 10, 18, 1, 0, 'Punkt nur, wenn ein Team den Ballwechsel und den folgenden Dankeball gewinnt. Dann rotieren.'),
  u('p07', 'spiel', 'Bonuspunkt-Spiel zum Schwerpunkt', 'aufschlag annahme zuspiel angriff block abwehr', 8, 18, 0, 0, 'Normales Spiel in passender Teamgröße. Der Schwerpunkt zählt doppelt, zum Beispiel Blockpunkt, Ass oder perfekte Annahme.'),
  u('p08', 'spiel', 'K1 gegen K2', 'system annahme angriff block abwehr', 9, 18, 1, 0, 'Sechser mit Zuspieler spielt Annahme-Angriff, der Rest blockt, wehrt ab und schlägt auf. Nach 10 Bällen drehen.'),
  u('p09', 'spiel', '1 gegen 1 und 2 gegen 2 Turnier', 'abwehr zuspiel angriff', 4, 7, 0, 0, 'Kleine Felder, kurze Sätze bis 7, Partner wechseln. Für Abende mit wenig Leuten.'),
];

// Ausführliche Erklärung je Übung: [Ablauf Schritt für Schritt, Darauf achten, Wechsel]. Ungeprüft wie die Sammlung.
const d = (ablauf, achten, wechsel) => ({ ablauf: ablauf.split(' | '), achten: achten.split(' | '), wechsel });

export const DETAILS = {
  w11: d('Je die Hälfte stellt sich auf eine Grundlinie, nebeneinander über die Breite verteilt. | Alle starten gleichzeitig zum Netz, stoppen 1 m davor und laufen rückwärts zurück. | Reihenfolge: locker, Kniehebelauf, Anfersen, Hopserlauf, Side-Steps (linke, dann rechte Schulter voraus), Überkreuzschritte. | Zum Schluss ein Steigerungslauf, vor dem Netz sauber abbremsen.', 'Aufrechter Oberkörper, auf dem Vorfuß laufen. | Beim Rückwärtslaufen über die Schulter schauen.', 'Eine Person sagt die nächste Variation an, wenn alle wieder an der Grundlinie sind.'),
  w12: d('Alle stellen sich mit Blick zur Mitte im Kreis auf, bei großen Gruppen ein Kreis je Feldhälfte. | Eine Person sagt an, alle machen gleichzeitig mit. | Reihenfolge: Kniebeugen, Ausfallschritte, Liegestütze, Unterarmstütz, Seitstütz beide Seiten, beidbeinige Sprünge. | Je 30 Sekunden Arbeit, 10 Sekunden Pause.', 'Rumpf gespannt, Knie über den Füßen. | Sauber ausführen, nicht auf Zeit hetzen.', 'Nach jeder Übung sagt die nächste Person im Kreis an.'),
  w13: d('Alle stehen mit Blick zur Mitte im Kreis, mit Platz zum Nachbarn, bei großen Gruppen ein Kreis je Feldhälfte. | Eine Person führt, alle machen gleichzeitig mit. | Von oben nach unten: Schultern kreisen, Arm vor der Brust, Hüftbeuger, Beinrückseite, Adduktoren, Waden. | Jede Seite 15 bis 20 Sekunden mit leichter Bewegung.', 'Ruhig weiteratmen. | Vor dem Spiel nur kurz und aktiv dehnen.', 'Eine Person führt, jedes Training eine andere.'),
  w14: d('Paare werfen und schlagen sich 2 Minuten ein. | Reihe auf Position 4, ein Zuspieler am Netz, Zuwurf zum Zuspieler. | Erst locker, dann voll schlagen. | Nach der Hälfte Wechsel auf Position 2.', 'Schulter langsam steigern. | Voller Anlauf, Treffpunkt hoch. | Nicht unter dem Netz durchlaufen.', 'Schlagen, Ball holen, hinten anstellen.'),
  p12: d('Zwei Sechser aufstellen. | Normales Spiel mit Rotation, Sätze bis 25. | Nach jedem Satz Seiten wechseln. | Teams bei klarem Ergebnis neu mischen.', 'Laut ansagen, jeden Ball spielen. | Das Geübte aus der Technik anwenden.', 'Beim eigenen Aufschlagrecht.'),
  w01: d('5 Minuten locker um das Feld laufen, Tempo langsam steigern. | Lauf-ABC an der Seitenlinie: Anfersen, Kniehebelauf, Side-Steps, Überkreuzschritte. | Mobilisieren: Schulterkreisen, Ausfallschritt mit Rumpfdrehung, Sprunggelenke kreisen. | 3 Serien lockere Sprünge, jede etwas höher.', 'Beim Seitschritt tief bleiben, Füße nicht zusammenschlagen. | Leise landen, Knie zeigen über die Fußspitzen.', 'Alle gleichzeitig, eine Person gibt die Übungen vor.'),
  w02: d('Paare stehen sich mit 6 m Abstand quer zum Netz gegenüber. | 10 beidhändige Würfe über Kopf, dann 10 einhändige mit Schlagarm. | 10 Schläge in den Boden, so dass der Ball zum Partner springt. | 10 Schläge direkt zum Partner, Abstand auf 9 m vergrößern.', 'Ellbogen beim Ausholen auf Schulterhöhe oder höher. | Gegenarm zeigt zum Ball, die Hüfte dreht vor der Schulter. | Handgelenk klappt über dem Ball ab.', 'Beide werfen abwechselnd.'),
  w03: d('Paare mit 6 m Abstand quer zum Netz. | 2 Minuten Pritschen, dann 2 Minuten Baggern. | Danach Angriff, Abwehr, Zuspiel: Wer schlägt, wehrt den nächsten Ball ab. | Zum Schluss Wettkampf: 15 Kontakte ohne Fehler.', 'Vor dem Ball stehen, Spielbrett zum Partner. | Beim Baggern Arme gestreckt, Bewegung aus den Beinen.', 'Partnerwechsel nach 5 Minuten möglich.'),
  w04: d('Zwei Teams, eines je Feldhälfte. | Der Ball wird über das Netz geworfen und gefangen, höchstens drei Kontakte. | Abspielen nur im Sprung oder aus tiefer Position. | Steigerung: Der zweite Kontakt wird gepritscht.', 'Jeden Ball laut ansagen. | Nach dem eigenen Kontakt sofort neu positionieren.', 'Bis 15 Punkte, dann Seitenwechsel.'),
  w05: d('Drei Personen in einer Linie, die mittlere schaut zur ersten. | Die erste spielt zur Mitte, die Mitte über Kopf zur dritten. | Wer von außen gespielt hat, läuft in die Mitte, die Mitte übernimmt den freien Platz außen. | Ziel: 30 Kontakte ohne Fehler.', 'Beim Zuspiel über Kopf Hüfte nach vorn, Blick zum Ball. | Ball hoch genug spielen, damit der Laufweg klappt.', 'Läuft von selbst durch den Platzwechsel.'),
  w06: d('Reihe an Position 2, beide Netzseiten nutzen. | Blocksprung, dann Side-Step zur Mitte und wieder Blocksprung. | Kreuzschritt zur Position 4, Blocksprung. | Vom Netz weg, hinter den anderen zurück und wieder anstellen.', 'Hände vor dem Gesicht, Absprung beidbeinig. | Schultern bleiben parallel zum Netz. | Kein Netzkontakt bei der Landung.', 'Die nächste Person startet, sobald die vordere Position frei ist.'),
  w07: d('Stationen auf den Matten verteilen. | Unterarmstütz, dann Seitstütz links und rechts. | Ausfallschritte, danach beidbeinige Sprünge mit weicher Landung. | 3 Runden mit je 30 s Arbeit und 15 s Pause.', 'Rumpf gerade, Becken nicht durchhängen lassen. | Landung auf dem ganzen Fuß, Knie nicht nach innen.', 'Alle wechseln gleichzeitig zur nächsten Station.'),
  w08: d('Japanrolle erst ohne Ball, je 5 Mal pro Seite. | Hechtbagger aus der Hocke auf die Matte. | Dann mit zugeworfenem Ball kurz vor die Person. | Zum Schluss seitlich zugeworfen mit Rolle.', 'Brust und Bauch rutschen, Kinn bleibt oben. | Erst den Ball spielen, dann abrollen.', 'Wer abgewehrt hat, wirft als Nächstes an.'),
  w09: d('Kreise mit 5 bis 6 Personen. | Ball hochhalten, niemand spielt zweimal hintereinander. | Die Kreise zählen laut mit. | Wettkampf: Welcher Kreis schafft in 2 Minuten die längste Serie?', 'Ball hoch in die Kreismitte spielen. | Wer spielt, ruft früh.', 'Alle sind ständig dran.'),
  w10: d('Ein Sechser stellt sich in Rotation 1 auf. | Annahmeaufstellung zeigen, Zuspieler läuft seinen Weg ans Netz. | Alle laufen ihren Anlauf ohne Ball. | Im Uhrzeigersinn drehen, alle 6 Rotationen.', 'Reihenfolge beim Aufschlag beachten (Stellungsfehler). | Jede Person sagt ihre Aufgabe laut.', 'Wer draußen ist, spiegelt die Wege und tauscht nach 2 Rotationen.'),

  a01: d('Matten als Ziele in Zone 1, 5 und 6 legen. | Aufschläger sagt die Zone an und schlägt auf. | Treffer zählen, 10 pro Zone sammeln. | Gegenseite sammelt und rollt Bälle zurück.', 'Gleicher Anwurf bei jeder Zone. | Schlagschulter und Fußstellung zeigen zum Ziel.', 'Nach 10 Aufschlägen Seitenwechsel.'),
  a02: d('Dreiergruppen an den Grundlinien. | Die Gruppe braucht 8 Aufschläge in Folge ins Feld. | Bei einem Fehler zählt sie wieder bei 0. | Zweite Runde mit Zonenvorgabe.', 'Eigenen Ablauf einhalten: Ball prellen, atmen, schlagen. | Risiko trotz Druck nicht komplett herausnehmen.', 'Innerhalb der Gruppe reihum.'),
  a03: d('Station 1: nur Anwurf, 10 Mal an die gleiche Stelle. | Station 2: Anwurf mit Anlauf, Ball fangen im höchsten Punkt. | Station 3: voller Aufschlag. | Der Partner sagt nach jedem Versuch eine Sache.', 'Anwurf mit der Schlaghand nach vorn ins Feld. | Treffpunkt hoch und vor der Schulter. | Flatterball: Handgelenk fest, kurzer Stopp nach dem Treffer.', 'Nach 8 Versuchen tauschen.'),
  a04: d('Eine Seite schlägt auf, gegenüber drei Annahmespieler und eine Zielperson. | Perfekte Annahme (Zuspieler kann alle Angreifer nutzen): Punkt für die Annahme. | Sonst Punkt für den Aufschlag. | Bis 10 Punkte.', 'Aufschläger wählen ein Ziel: Naht, schwächste Person, kurz. | Annahme sagt „ich“ früh an.', 'Bei 10 Aufgaben tauschen.'),
  a07: d('Dreier-Riegel und Zielperson auf der Annahmeseite. | Vor jedem Aufschlag Zone, Naht oder Person ansagen. | 2 Punkte, wenn kein Schnellangriff möglich ist. | 1 Punkt Abzug bei Fehler, Satz bis 15.', 'Vollen Druck auf das Ziel, nicht einfach nur ins Feld. | Nach Fehlern gleiche Routine, nicht langsamer schlagen.', 'Aufschläger reihum, Riegel wechselt nach jedem Satz.'),
  a08: d('Paare auf gegenüberliegenden Grundlinien. | 5 Sprungaufschläge mit vollem Risiko. | Der Partner nennt Zone und zählt Treffer. | Ziel: 4 von 5 im Feld.', 'Anwurf weit genug ins Feld. | Letzte zwei Schritte schnell, beidbeinig abspringen. | Treffpunkt am gestreckten Arm.', 'Nach jeder 5er-Serie Rollen tauschen.'),

  n01: d('Aufschläger gegenüber, zwei Annahmespieler, ein Fänger am Netz. | Aufschlag, wer den Ball nimmt, ruft laut. | Annahme hoch zum Fänger an Position 2/3. | Nach 8 Annahmen eine Position weiter.', 'Nahtbälle vorher absprechen. | Plattform früh zeigen, aus den Beinen arbeiten.', 'Rotation: Aufschlag, Annahme links, Annahme rechts, Fänger.'),
  n02: d('Dreier-Riegel mit Libero, Zielperson am Netz. | Aufschläge abwechselnd von zwei Positionen. | Jede gute Annahme zählt. | Nach 5 guten Annahmen kommt der nächste Riegel.', 'Nach der Aufschlagrichtung ausrichten. | Libero nimmt so viel Raum wie möglich.', 'Wartende üben daneben Baggern zu zweit.'),
  n03: d('Aufschlag auf den Dreier-Riegel. | Annahme zum Zuspieler. | Zuspiel nach außen oder Mitte, Angriff. | Annehmende laufen selbst mit an.', 'Erst annehmen, dann lösen und anlaufen. | Zuspieler entscheidet nach Annahmequalität.', 'Aufschläger rücken in die Annahme nach.'),
  n04: d('Zuwerfer steht gegenüber am Netz. | Wurf über das Netz auf die Annahme. | Annahme auf die Zielmatte an Position 2/3. | 10 Bälle, Treffer zählen.', 'Winkel der Arme zeigt zum Ziel, nicht schwingen. | Hinter den Ball laufen, Hüfte zum Ziel.', 'Nach 10 Bällen rotieren: Wurf, Annahme, Ballholen.'),
  n05: d('Dreiergruppen quer über das Feld. | Aus 6 m wird geschlagen oder geworfen. | Annahme zur dritten Person als Zuspielziel. | Nach 8 Bällen weiterrotieren.', 'Ball steht hoch beim Ziel. | Vor jedem Ball in die Bereitschaftsstellung.', 'Schlag, Annahme, Ziel, dann von vorn.'),
  n06: d('Feld längs in zwei Bahnen teilen. | Aufschlag von gegenüber in die eigene Bahn. | Zwei Annahmespieler spielen zum Ziel am Netz. | Übrige sammeln und reichen an.', 'Naht zwischen den zwei Annahmespielern klären. | Aufschläger zielen abwechselnd kurz und lang.', 'Nach 8 Aufschlägen eine Aufgabe weiter.'),
  n07: d('Dreier-Riegel mit Libero gegen Sprung- und Flatteraufschläge. | Jede Annahme bewerten: 3 perfekt, 2 gut, 1 spielbar, 0 Fehler. | Nach 10 Bällen Schnitt ausrechnen. | Ab 2,2 kommt der nächste Riegel.', 'Flatterball spät und vor dem Körper annehmen. | Gegen Sprungaufschlag tiefer und stabil stehen.', 'Wer zählt, reicht gleichzeitig Bälle an.'),

  z01: d('Dreieck aus Anwerfer, Zuspieler und Fänger. | Anwurf zum Zuspieler. | Zuspiel auf Position 4 oder 2, dort fangen. | Dem eigenen Ball folgen und Platz wechseln.', 'Unter den Ball laufen, vor dem Zuspiel stehen. | Stirn unter dem Ball, Ellbogen leicht außen.', 'Rotation nach jedem Durchgang.'),
  z02: d('Zuspieler startet an Position 1. | Mit dem Anwurf ans Netz laufen. | Zuspiel auf 4, 3 oder 2. | Die Fänger werfen den nächsten Ball an.', 'Erst laufen, dann bremsen, dann spielen. | Rechter Fuß vorn beim Stoppen, Schulter zu Position 4.', 'Anwerfer nach 6 Bällen tauschen.'),
  z03: d('Matte als Zielzone an der Antenne. | Anwurf zum Zuspieler. | Hohes Zuspiel auf die Matte. | Auch Nicht-Zuspieler üben den Notball aus dem Hinterfeld.', 'Ball hoch und 1 m vom Netz weg. | Beim Baggerzuspiel Arme ruhig halten.', 'Nach 10 Bällen tauschen.'),
  z04: d('Ball wird als Annahme zum Zuspieler geworfen. | Mittelangreifer läuft den Schnellangriff. | Zuspieler spielt, wenn der Angreifer in der Luft ist. | Erst vorn, dann hinter dem Kopf.', 'Angreifer ist beim Abspiel schon abgesprungen. | Zuspieler spielt im Sprung für mehr Tempo.', 'Angreiferreihe durchwechseln.'),
  z05: d('Außen, Mitte und Dia stehen angriffsbereit. | Annahme zum Zuspieler. | Alle drei laufen gleichzeitig an. | Zuspieler wählt nach Qualität der Annahme.', 'Jeder Angreifer läuft immer voll an. | Zuspieler hält die Handhaltung neutral.', 'Nach 5 Angriffen nächste Gruppe.'),
  z06: d('Anwurf mit wechselnder Qualität zum Zuspieler. | Sprungzuspiel nach außen oder rückwärts. | Der Dritte fängt den Ball im höchsten Punkt. | Nach 10 Bällen rotieren.', 'So spät wie möglich abspringen, oben spielen. | Gleiche Körperhaltung für vorwärts und rückwärts.', 'Anwurf, Zuspiel, Fänger.'),

  g01: d('Zwei Reihen an Position 4 und 2. | Anwurf zum Zuspieler. | Angriff mit Vorgabe: Linie, Diagonale oder Lob. | Ball holen, in der anderen Reihe anstellen.', 'Anlauf erst starten, wenn der Pass steigt. | Letzte zwei Schritte lang und schnell. | Schlagarm trifft oben und vorn.', 'Reihen wechseln nach jedem Angriff.'),
  g02: d('Stemmschritt ohne Ball, 10 Mal. | Partner wirft, im Sprung schlagen. | Anlauf auf angeworfenen Ball am Netz. | Jeder 10 Angriffe.', 'Beide Arme schwingen mit nach oben. | Bogenspannung, Ellbogen hoch hinter dem Kopf. | Nach dem Schlag quer am Körper durchschwingen.', 'Nach 10 Bällen tauschen.'),
  g03: d('Anwurf zum Zuspieler. | Angriff aus Position 6 oder 1. | Absprung hinter der 3-m-Linie, Landung davor erlaubt. | Ziel sind die Matten tief im Gegenfeld.', 'Vorwärts springen, nicht nur hoch. | Ball mit viel Vorwärtsdrall schlagen.', 'Angreifer und Sammler alle 5 Minuten tauschen.'),
  g04: d('Anwurf, Zuspiel, Angriff gegen Block. | Erst Einerblock, dann Doppelblock. | Auftrag je Ball: Block anschlagen, vorbei oder drüber legen. | Wer geschlagen hat, holt den Ball.', 'Block im Augenwinkel sehen. | Hohe Hände für Block-Out nach außen nutzen.', 'Blocker nach 6 Angriffen wechseln.'),
  g05: d('Paare quer zum Feld. | Selbst anwerfen und über den Boden zum Partner schlagen. | Erst im Stand, dann mit zwei Schritten Anlauf. | Je 15 Schläge.', 'Treffpunkt hoch, Handgelenk abklappen. | Gegenarm zeigt zum Ball.', 'Abwechselnd.'),
  g06: d('Eine schlechte Annahme wird eingeworfen. | Notpass hoch nach außen. | Angreifer löst: Block-Out, Lob auf die Linie oder hart über den Block. | Gegenseite blockt doppelt und wehrt ab.', 'Hinter dem Ball anlaufen, auch wenn der Pass weit vom Netz ist. | Entscheidung erst nach Blick auf den Block.', 'Angriffsgruppen im Wechsel.'),

  b01: d('Zuwerfer und Blocker gegenüber am Netz. | Kurzer Wurf an die Netzoberkante. | Block springt, greift über und drückt den Ball nach unten. | 8 Sprünge, dann tauschen.', 'Hände gespreizt und fest, Daumen oben. | Schultern nach vorn über das Netz.', 'Nach 8 Sprüngen tauschen, Wartende üben Schritte.'),
  b02: d('Paare gegenüber am Netz. | Eine Person läuft und springt, die andere spiegelt. | Wechsel zwischen Side-Step und Kreuzschritt. | Je 10 Aktionen.', 'Auf die Hüfte des Gegenübers schauen. | Hände bleiben während der Schritte oben.', 'Nach 10 Aktionen Rollen tauschen.'),
  b03: d('Mitte startet in der Netzmitte, Außen an der Antenne. | Gegenseite wirft sich den Ball an. | Mitte läuft mit Kreuzschritt zum Außenblocker. | Gemeinsam abspringen, Lücke schließen, landen.', 'Außenblocker bestimmt den Platz. | Hände über das Netz, keine Lücke zwischen den Armen.', 'Nach 6 Aktionen zweiter Block.'),
  b04: d('Gegner-Zuspieler verteilt auf drei Angreifer. | Block wartet, bis der Ball die Hände verlässt. | Dann laufen und zu zweit blocken. | Dahinter wehren 2 bis 3 Spieler ab.', 'Reihenfolge der Blicke: Ball, Zuspieler, Ball, Angreifer. | Mitte bleibt tief und sprungbereit.', 'Blocker nach 8 Bällen wechseln.'),
  b05: d('An einer Bodenlinie oder am Netz, drei Personen. | Eine zeigt die Seite an. | Blockschritte laufen und springen. | Ball von gegenüber über Kopfhöhe zurückdrücken.', 'Erster Schritt schnell und in Laufrichtung. | Vor dem Absprung Hüfte zum Netz drehen.', 'Nach 8 Sprüngen weiterrotieren.'),
  b06: d('Gegner-Zuspieler verteilt schnell. | Mitte liest und schließt den Block. | Nach der Landung sofort vom Netz lösen. | Zweiter Ball kommt, Mitte greift selbst an.', 'Erst landen, dann drehen, Ball im Blick. | Anlaufweg schon beim Lösen wählen.', 'Nach 8 Bällen wechseln die Anreicher hinein.'),

  d01: d('Drei Personen: Angriff, Abwehr, Zuspiel. | Kontrollierter Schlag auf die Abwehr. | Abwehr hoch zum Zuspiel, Pass zurück zum Angriff. | Nach 10 Schlägen rotieren.', 'Tief und ruhig stehen, bevor geschlagen wird. | Abwehr nach vorn oben, nicht zum Angreifer.', 'Angriff, Abwehr, Zuspiel im Kreis.'),
  d02: d('Drei Abwehrspieler im Feld. | Angriffe von Position 4 und 2 aus eigenem Anwurf. | Abwehr spielt in die Feldmitte. | Nach 6 guten Aktionen wechseln.', 'Vor dem Schlag stehen, Gewicht vorn. | Position nach dem Angreifer ausrichten.', 'Trios und Angreifer tauschen.'),
  d03: d('Team in Grundaufstellung. | Lobs und Dankebälle werden eingeworfen. | Laut ansagen, sauber annehmen. | Aufbauen und angreifen.', 'Zuspieler früh auf seiner Position. | Angreifer lösen sofort vom Netz.', 'Nach jedem Ballwechsel über Position 1 einwechseln.'),
  d04: d('Anwurf, Zuspiel, Angriff gegen Block. | Eigene Spieler sichern im 3-2-Riegel. | Abpraller hoch spielen. | Ball neu aufbauen und erneut angreifen.', 'Sicherung tief, Blick auf die Blockhände. | Angreifer ist nach der Landung wieder bereit.', 'Nach 4 Angriffen Positionen wechseln.'),
  d05: d('Paare mit 4 m Abstand. | Würfe oder Schläge kurz, lang, links, rechts. | Abwehr spielt hoch zurück. | 10 Bälle.', 'Aus der tiefen Stellung zum Ball schieben. | Arme erst spät zusammenführen.', 'Nach 10 Bällen tauschen.'),
  d06: d('Abwehrsechser gegen Angriffe von drei Positionen. | Block stellt sich zum Angreifer. | Abwehr nimmt den freien Raum. | Nach jeder Abwehr Gegenangriff, nur der zählt.', 'Abwehr richtet sich am Block aus. | Nach der Abwehr sofort umschalten.', 'Anreicher wechseln nach 8 Bällen hinein.'),
  d07: d('Dreiergruppe, hart geschlagenes Pepper. | Angriff, Abwehr, Zuspiel ohne Pause. | Auf Zuruf wechseln die Positionen. | Ziel: 20 Kontakte ohne Bodenberührung.', 'Härte steigern, aber spielbar bleiben. | Nach jedem Kontakt neu tief stellen.', 'Wechsel auf Zuruf.'),

  s01: d('Annahme-Sechser in Rotation 1. | 4 Aufschläge: Annahme, Läuferweg, Angriff. | Nach 2 sauberen Angriffen weiterdrehen. | Alle 6 Rotationen.', 'Überschneidungsregel beim Aufschlag einhalten. | Zuspielerweg ohne Kreuzen der Annahme.', 'Zweiter Sechser nach 2 Rotationen.'),
  s02: d('Blocksprung am Netz. | Landen und vom Netz lösen. | Ball wird eingeworfen, Zuspieler läuft aus der Abwehr. | Sofort Angriff.', 'Beim Lösen den Ball nicht aus den Augen lassen. | Voller Anlauf auch nach dem Block.', 'Blockgruppe nach 5 Bällen wechseln.'),
  s03: d('Rotation mit Zuspieler vorn: zwei Angreifer vorn. | Danach Zuspieler hinten: drei Angreifer vorn. | Annahme, Zuspiel, Angriff. | Kurz besprechen, welche Lösung passte.', 'Läuferweg früh beginnen. | Dia und Außen passen ihre Wege an.', 'Alle 3 Minuten Seiten tauschen.'),
  s04: d('Je Feldhälfte ein Sechser mit Zuwerfer. | Annahme, Zuspieler läuft, alle laufen an. | Angriff im Sprung fangen. | Nach 3 Bällen weiterdrehen.', 'Anläufe zeitlich versetzt. | Zuspieler ruft die Ansage.', 'Zusätzliche Spieler laufen die Zuspielerwege mit.'),
  s05: d('Anwerfer, Läufer und Ziel. | Start auf „Position 1“. | Zum Netz (Linie) laufen und zur dritten Person spielen. | Nach 5 Läufen wechseln.', 'Kurze, schnelle letzte Schritte. | Beim Spielen still stehen.', 'Anwurf, Lauf, Ziel.'),
  s06: d('Jede Rotation bekommt 5 Aufschläge. | Annahme, Zuspiel, Angriff gegen Block und Abwehr. | 4 Side-Outs sind das Ziel. | Verfehlt: Die Rotation bleibt stehen.', 'Pro Rotation eine feste erste Lösung. | Nach Fehlern kurz absprechen, nicht diskutieren.', 'Gegenseite schlägt mit Auftrag auf.'),
  k01: d('Gegenseite schlägt auf. | Annahme und Zuspiel auf Mitte oder Außen. | Angriff gegen Doppelblock. | Nach 3 Side-Outs in Folge weiterdrehen.', 'Mitte läuft immer mit, auch als Finte. | Angriffssicherung nicht vergessen.', 'Aufschläger und Ballkette im Wechsel.'),

  p01: d('Zwei Kurzfelder nebeneinander. | 2 gegen 2, drei Kontakte Pflicht. | Aufschlag von unten oder Einwurf. | Wechsel nach 3 Punkten.', 'Wer nicht annimmt, geht ans Netz. | Immer ansagen.', 'Wechsel nach 3 Punkten.'),
  p02: d('3 gegen 3. | Wer hinten steht, läuft zum Zuspiel. | Angriff nach drei Kontakten. | Sieger bleibt.', 'Läufer startet mit dem Aufschlag. | Nach dem Angriff sofort zurück.', 'Nach 3 Punkten nächstes Team.'),
  p03: d('Königsseite gegen Herausforderer. | Herausforderer schlagen auf. | Ein Game bis 15, die Königsseite bleibt bei Punktgewinn. | Nach dem Game rotieren 1 bis 2 Wartende ein (bei drei Teams ein ganzes Team).', 'Kurze Pausen, Ball sofort neu ins Spiel. | Hinterfeldangriff nutzen.', 'Nach jedem Game.'),
  p04: d('Beide Teams im 5:1. | Sätze bis 15. | Auszeiten wie im Spiel. | Danach Rotationen oder Teams tauschen.', 'Läuferwege wie geübt. | Schwerpunkt vor jedem Satz ansagen.', 'Beim Aufschlagrecht.'),
  p05: d('Zwei Teams plus ein neutraler Zuspieler. | Er spielt für die Seite, die den Ball annimmt oder aufbaut. | Seitenwechsel nur bei totem Ball. | Sätze bis 15.', 'Zuspieler läuft nie unter dem Netz im Ballwechsel. | Annahme zielt auf seine Seite.', 'Beim Aufschlagrecht.'),
  p06: d('Aufschlag und Ballwechsel. | Der Sieger bekommt sofort einen Dankeball. | Nur wer beides gewinnt, punktet. | Danach dreht das Team.', 'Dankeball perfekt verwerten. | Konzentration nach dem ersten Ball halten.', 'Nach jeder Rotation.'),
  p07: d('Normales Spiel in passender Teamgröße. | Vor Beginn den Bonus festlegen. | Bonusaktionen zählen doppelt. | Sätze bis 21.', 'Bonus laut ansagen, wenn er fällt. | Risiko beim Schwerpunkt erhöhen.', 'Beim Aufschlagrecht.'),
  p08: d('Sechser mit Zuspieler spielt Annahme-Angriff (K1). | Andere Seite schlägt auf, blockt, wehrt ab (K2). | Nach 10 Bällen Punkte vergleichen. | Rotation drehen.', 'K1: erste Aktion ohne Fehler. | K2: Block und Abwehr vorher absprechen.', 'Nach 10 Bällen.'),
  p09: d('Kleine Felder aufbauen. | Sätze bis 7. | 1 gegen 1, dann 2 gegen 2. | Partner nach jedem Satz neu mischen.', 'Nach jedem Kontakt zurück zur Feldmitte. | Gegner beobachten.', 'Nach jedem Satz.'),
  p10: d('Jeder Satz beginnt bei 20:20. | Gespielt wird bis 25 mit 2 Punkten Abstand. | Auszeit und Wechsel erlaubt. | Danach dreht ein Team zwei Rotationen.', 'Aufschläge mit Plan statt nur sicher. | Vor jedem Ball kurze Absprache zum Block.', 'Zu Satzbeginn oder in der Auszeit.'),
  p11: d('Normales 5:1-Spiel bis 21. | Punkte bei eigenem Aufschlag zählen doppelt. | Aufschlagdruck, Block und Gegenangriff entscheiden. | Nach dem Satz Seiten tauschen.', 'Aufschlagziel ansagen. | Nach der Abwehr sofort angreifen.', 'Beim Aufschlagrecht.'),
};

// Kurzansage für die Halle: in 10 Sekunden lesen und der Gruppe ansagen. Aufbau, Ablauf und was der Trainer kontrolliert.
const a = (aufbau, ablauf, achten) => ({ aufbau, ablauf, achten });

export const ANSAGE = {
  w11: a('Alle verteilt auf beide Grundlinien', ['Zum Netz laufen, rückwärts zurück', 'Variation wechselt jede Bahn'], ['1 m vor dem Netz stoppen', 'Rückwärts: Blick über die Schulter']),
  w12: a('Kreis mit Blick zur Mitte, große Gruppe zwei Kreise', ['Eine Person sagt an, alle machen mit', '30 s Arbeit, 10 s Pause'], ['Rumpf gespannt', 'Knie über den Füßen']),
  w13: a('Kreis mit Platz zum Nachbarn, große Gruppe zwei Kreise', ['Von den Schultern bis zu den Waden', 'Jede Seite 15 bis 20 s'], ['Ruhig weiteratmen', 'Nicht wippen oder reißen']),
  w14: a('Zuspieler am Netz, Zuwerfer, Angriffsreihe auf 4', ['Erst zu zweit 2 Min Schulter einwerfen', 'Anwurf, Zuspiel, Angriff, locker steigern', 'Ball holen, anstellen. Halbzeit: auf 2'], ['Treffpunkt hoch, voller Anlauf', 'Nicht unter dem Netz durch']),
  w01: a('Alle an der Seitenlinie rund ums Feld', ['5 Min locker laufen, dann Lauf-ABC', 'Mobilisieren und 3 Sprungserien'], ['Beim Seitschritt tief bleiben', 'Leise landen']),
  w02: a('Paare quer zum Netz, 6 m Abstand', ['10 Würfe beidhändig, 10 mit Schlagarm', '10 Bodenschläge, dann zum Partner'], ['Ellbogen hoch', 'Handgelenk klappt ab']),
  w03: a('Paare quer zum Netz, 6 m Abstand', ['2 Min pritschen, 2 Min baggern', 'Dann Angriff, Abwehr, Zuspiel', 'Ziel: 15 Kontakte ohne Fehler'], ['Vor dem Ball stehen', 'Beim Baggern Arme gestreckt']),
  w04: a('Zwei Teams, eines je Feldhälfte', ['Werfen und fangen, höchstens 3 Kontakte', 'Abspielen nur im Sprung oder tief'], ['Jeder sagt den Ball an', 'Nach dem Kontakt neu stellen']),
  w05: a('Zu dritt in einer Linie, Ball außen', ['Außen zur Mitte, Mitte über Kopf weiter', 'Wer außen spielt, rückt in die Mitte', 'Mitte geht auf den freien Platz außen'], ['Ball hoch genug', 'Hüfte nach vorn beim Überkopfball']),
  w06: a('Reihe am Netz auf Position 2, beide Seiten', ['Block, Side-Step zur Mitte, Block', 'Kreuzschritt zur 4, Block', 'Hinten zurück anstellen'], ['Beidbeinig, kein Netzkontakt', 'Schultern parallel zum Netz']),
  w07: a('Kleine Gruppen an den Matten', ['Stütz, Seitstütz, Ausfallschritt, Sprünge', '3 Runden: 30 s Arbeit, 15 s Pause'], ['Becken nicht durchhängen', 'Knie bei Landung nicht nach innen']),
  w08: a('Reihen an den Matten, Zuwerfer davor', ['Erst Rolle und Hechtbagger ohne Ball', 'Dann mit zugeworfenem Ball', 'Wer abgewehrt hat, wirft als Nächstes'], ['Kinn bleibt oben', 'Erst Ball spielen, dann rollen']),
  w09: a('Kreise zu 5 bis 6 Personen', ['Ball hochhalten, nie zweimal hintereinander', 'Wettkampf: längste Serie in 2 Min'], ['Ball hoch in die Mitte', 'Früh rufen']),
  w10: a('Sechser in Rotation 1, Rest geht außen mit', ['Annahme zeigen, Zuspieler läuft ans Netz', 'Alle laufen ihren Anlauf ohne Ball', 'Drehen, alle 6 Rotationen'], ['Richtige Aufstellung vor Aufschlag', 'Jeder sagt seine Aufgabe laut']),
  a01: a('Aufschläger hinten, Sammler gegenüber, 3 Matten', ['Zone ansagen, dann aufschlagen', '10 Treffer je Zone sammeln', 'Nach 10 Bällen Seitenwechsel'], ['Anwurf immer gleich', 'Schulter und Fuß zeigen zum Ziel']),
  a02: a('Dreiergruppen an den Grundlinien', ['Reihum: 8 Aufschläge in Folge ins Feld', 'Fehler: zurück auf 0', 'Runde 2 mit Zonenvorgabe'], ['Gleiche Routine vor jedem Ball', 'Trotz Druck mit Risiko']),
  a03: a('Paare: Aufschläger hinten, Partner gegenüber', ['Erst Anwurf, dann mit Anlauf fangen', 'Dann voller Aufschlag', 'Eine Rückmeldung, nach 8 tauschen'], ['Anwurf nach vorn ins Feld', 'Treffpunkt hoch vor der Schulter']),
  a04: a('Aufschläger gegen 3 Annahme und 1 Ziel am Netz', ['Perfekte Annahme: Punkt Annahme', 'Sonst Punkt Aufschlag', 'Bei 10 Wechsel'], ['Aufschlag mit Ziel', 'Annahme ruft früh „ich“']),
  n01: a('Aufschläger gegenüber, 2 Annahme, Fänger am Netz', ['Aufschlag, Annahme hoch zum Fänger', 'Nach 8 Annahmen eine Position weiter'], ['Nahtbälle ansagen', 'Plattform früh, Beine arbeiten']),
  n02: a('3er-Riegel mit Libero, Ziel am Netz', ['Aufschläge abwechselnd von zwei Stellen', 'Nach 5 guten Annahmen neuer Riegel'], ['Zum Aufschläger ausrichten', 'Libero nimmt viel Raum']),
  n03: a('Aufschläger gegen 3er-Annahme, Zuspieler, Mitte', ['Aufschlag, Annahme, Zuspiel', 'Angriff über Außen, Mitte läuft mit', 'Aufschläger rücken in die Annahme nach'], ['Erst annehmen, dann anlaufen', 'Zuspiel passt zur Annahme']),
  n04: a('Zuwerfer am Netz gegenüber, Matte auf 2/3', ['Wurf übers Netz, Annahme auf die Matte', '10 Bälle zählen, dann rotieren'], ['Armwinkel zum Ziel, nicht schwingen', 'Hinter den Ball laufen']),
  n05: a('Dreier quer übers Feld: Schläger, Abwehr, Ziel', ['Aus 6 m schlagen, Annahme zum Ziel', 'Nach 8 Bällen weiterrotieren'], ['Annahme steht hoch beim Ziel', 'Vor jedem Ball bereit']),
  n06: a('Zwei Längsbahnen: je Aufschlag, 2 Annahme, 1 Ziel', ['Aufschlag in die eigene Bahn', 'Übrige sammeln und reichen an', 'Nach 8 Aufschlägen eine Aufgabe weiter'], ['Naht abgesprochen', 'Aufschlag mal kurz, mal lang']),
  n07: a('3er-Riegel mit Libero gegen harte Aufschläge', ['Jede Annahme 3, 2, 1 oder 0 Punkte', '10 Bälle, ab Schnitt 2,2 neuer Riegel'], ['Flatterball vor dem Körper', 'Tief und stabil stehen']),
  z01: a('Dreieck: Anwerfer, Zuspieler am Netz, Fänger', ['Anwurf, Zuspiel auf 4 oder 2, fangen', 'Dem eigenen Ball nachlaufen'], ['Vor dem Zuspiel stehen', 'Stirn unter dem Ball']),
  z02: a('Zuspieler auf 1, Anwerfer hinten, Fänger am Netz', ['Anwurf, Zuspieler läuft ans Netz', 'Verteilen auf 4, 3 oder 2, zurückwerfen', 'Anwerfer nach 6 Bällen tauschen'], ['Erst bremsen, dann spielen', 'Schulter zeigt zur Position 4']),
  z03: a('Anwerfer, Zuspieler, Matte an der Antenne', ['Anwurf, hohes Zuspiel auf die Matte', 'Alle üben auch den Notball', 'Nach 10 Bällen tauschen'], ['Ball hoch, 1 m vom Netz', 'Ruhige Arme']),
  z04: a('Zuwerfer, Zuspieler am Netz, Reihe Mittelblocker', ['Anwurf, Mitte läuft Schnellangriff', 'Erst vor, dann hinter dem Kopf', 'Reihe wechselt durch'], ['Absprung vor dem Zuspiel', 'Zuspiel im Sprung']),
  z05: a('Zuwerfer, Zuspieler, Außen, Mitte, Dia', ['Annahme werfen, alle drei laufen an', 'Zuspieler entscheidet', 'Nach 5 Angriffen nächste Gruppe'], ['Jeder läuft voll an', 'Hände verraten nichts']),
  z06: a('Dreier: Anwerfer, Zuspieler, Fänger außen', ['Anwurf, Sprungzuspiel vor oder zurück', 'Dritter fängt im Sprung', 'Nach 10 Bällen rotieren'], ['Spät springen, oben spielen', 'Gleiche Haltung vor und zurück']),
  g01: a('Reihen auf 4 und 2, Zuspieler, Zuwerfer', ['Anwurf, Zuspiel, Angriff', 'Vorgabe: Linie, Diagonale oder Lob', 'Ball holen, andere Reihe'], ['Anlauf erst, wenn der Pass steigt', 'Treffpunkt oben vor der Schulter']),
  g02: a('Paare: Angreifer und Anwerfer am Netz', ['10-mal Stemmschritt ohne Ball', 'Dann angeworfenen Ball im Sprung', 'Nach 10 Bällen tauschen'], ['Beide Arme schwingen mit', 'Ellbogen hoch hinter dem Kopf']),
  g03: a('Zuwerfer, Zuspieler, Angreifer hinten', ['Anwurf, Zuspiel, Angriff aus 6 oder 1', 'Ziel: Matten tief im Feld'], ['Absprung hinter der 3-m-Linie', 'Vorwärts springen']),
  g04: a('Angriff auf 4 und 2 gegen Block am Netz', ['Anwurf, Zuspiel, Angriff gegen Block', 'Erst Einer-, dann Doppelblock', 'Blocker nach 6 Angriffen wechseln'], ['Block anschlagen, vorbei, drüber', 'Kein Fuß über die Mittellinie']),
  g05: a('Paare quer zum Feld', ['Selbst anwerfen, über den Boden schlagen', 'Erst im Stand, dann mit 2 Schritten'], ['Treffpunkt hoch, Handgelenk', 'Gegenarm zeigt zum Ball']),
  g06: a('Zwei Angriffsgruppen gegen Block und Abwehr', ['Schlechter Ball, Notpass hoch nach außen', 'Block-Out, Lob oder hart drüber'], ['Anlauf hinter dem Ball', 'Erst auf den Block schauen']),
  b01: a('Paare am Netz: Zuwerfer und Blocker', ['Ball kurz an die Netzkante werfen', 'Block drückt ihn nach unten', 'Nach 8 Sprüngen tauschen'], ['Hände fest und gespreizt', 'Über das Netz greifen']),
  b02: a('Paare gegenüber am Netz', ['Einer führt, der andere spiegelt', 'Side-Step und Kreuzschritt mit Sprung', 'Nach 10 Aktionen tauschen'], ['Auf die Hüfte schauen', 'Hände bleiben oben']),
  b03: a('Mitte, Außenblock, Angreifer gegenüber', ['Angreifer wirft an, legt oder schlägt locker', 'Mitte schließt zum Außenblock', 'Nach 6 Aktionen nächster Block'], ['Gemeinsam abspringen', 'Keine Lücke zwischen den Händen']),
  b04: a('Zuspieler und Angreifer gegen Block und Abwehr', ['Block wartet auf das Zuspiel', 'Dann zu zweit blocken, hinten abwehren', 'Blocker nach 8 Bällen wechseln'], ['Blick: Ball, Zuspieler, Angreifer', 'Mitte bleibt sprungbereit']),
  b05: a('Dreier an Linie oder Netz: Zeiger, Block, Werfer', ['Seite anzeigen, Blockschritte, Sprung', 'Zugeworfenen Ball zurückdrücken', 'Nach 8 Sprüngen wechseln'], ['Erster Schritt schnell', 'Hüfte vor Absprung zum Netz']),
  b06: a('Angreifer gegen Block, dahinter Abwehr und Zuspiel', ['Block, landen, vom Netz lösen', 'Mitte greift den nächsten Ball an', 'Nach 8 Bällen wechseln'], ['Erst landen, dann lösen', 'Ball im Blick behalten']),
  d01: a('Dreier: Angriff, Zuspiel, Abwehr', ['Kontrolliert schlagen, abwehren, zuspielen', 'Nach 10 Schlägen rotieren'], ['Abwehr steht vor dem Schlag', 'Ball hoch nach vorn']),
  d02: a('3 Abwehr, Angreifer auf 4 und 2 mit Ball', ['Selbst anwerfen und angreifen', 'Abwehr in die Feldmitte', 'Nach 6 guten Aktionen neues Trio'], ['Beim Schlag stehen', 'Zum Angreifer ausrichten']),
  d03: a('Team auf dem Feld, Trainer streut Bälle ein', ['Lob oder Dankeball annehmen', 'Aufbauen und angreifen', 'Nach jedem Ballwechsel einwechseln'], ['Laut ansagen', 'Angreifer lösen vom Netz']),
  d04: a('Angriff mit Sicherung gegen Block', ['Angreifen, alle sichern 3-2', 'Abpraller hochspielen, neu angreifen', 'Nach 4 Angriffen Positionen wechseln'], ['Sicherung tief', 'Blick auf die Blockhände']),
  d05: a('Paare mit 4 m Abstand', ['Kurz, lang, links, rechts anspielen', 'Abwehr spielt hoch zurück', 'Nach 10 Bällen tauschen'], ['Tief zum Ball schieben', 'Arme spät zusammen']),
  d06: a('Block und Abwehr gegen Angreifer auf 3 Positionen', ['Abwehren, sofort Gegenangriff', 'Nur verwerteter Gegenangriff zählt'], ['Abwehr richtet sich am Block aus', 'Schnell umschalten']),
  d07: a('Dreier: Angriff, Abwehr, Zuspiel', ['Hartes Pepper ohne Pause', 'Auf Zuruf Positionen wechseln', 'Ziel: 20 Kontakte'], ['Nach jedem Kontakt tief', 'Hart, aber spielbar']),
  s01: a('Annahme-Sechser, gegenüber Aufschläger', ['4 Aufschläge je Rotation', 'Annahme, Läuferweg, Angriff', '2 saubere Angriffe: weiterdrehen'], ['Keine Stellungsfehler', 'Zuspieler kreuzt keine Annahme']),
  s02: a('Blocker am Netz, Zuspieler hinten, Zuwerfer', ['Blocken, landen, vom Netz lösen', 'Eingeworfenen Ball sofort angreifen', 'Blockgruppe nach 5 Bällen wechseln'], ['Ball beim Lösen ansehen', 'Voller Anlauf']),
  s03: a('Team mit Zuspieler gegen Block und Abwehr', ['Abwechselnd Zuspieler vorn und hinten', 'Annahme, Zuspiel, Angriff', 'Alle 3 Min Seiten tauschen'], ['Läuferweg früh starten', 'Wege von Außen und Dia passen']),
  s04: a('Je Feldhälfte ein Sechser mit Zuwerfer', ['Annahme, Zuspieler läuft, alle laufen an', 'Angriff im Sprung fangen', 'Nach 3 Bällen weiterdrehen'], ['Anläufe versetzt', 'Zuspieler sagt an']),
  s05: a('Dreier: Anwerfer, Läufer auf „1“, Ziel am Netz', ['Anlaufen, Ball zur dritten Person spielen', 'Nach 5 Läufen wechseln'], ['Kurze letzte Schritte', 'Beim Spielen still stehen']),
  s06: a('Annahme-Sechser gegen Aufschlag, Block, Abwehr', ['5 Aufschläge je Rotation', '4 Side-Outs: weiterdrehen'], ['Feste erste Lösung', 'Nach Fehlern kurz absprechen']),
  a07: a('3er-Riegel mit Ziel am Netz, Aufschläger hinten', ['Zone, Naht oder Person ansagen', 'Kein Schnellangriff: 2, Fehler: minus 1', 'Bis 15'], ['Voller Druck aufs Ziel', 'Gleiche Routine nach Fehlern']),
  a08: a('Paare auf gegenüberliegenden Grundlinien', ['5 Sprungaufschläge mit vollem Risiko', 'Partner sagt Zone, zählt, dann Wechsel'], ['Anwurf weit ins Feld', 'Treffpunkt am gestreckten Arm']),
  k01: a('Sechser gegen Aufschlag und Doppelblock', ['Annahme, Zuspiel über Mitte oder Außen', '3 Side-Outs in Folge: weiterdrehen'], ['Mitte läuft immer mit', 'Angriff wird gesichert']),
  p12: a('Zwei Sechser, Wechsler neben dem Feld', ['Normales Spiel, Sätze bis 25', 'Wechsel beim eigenen Aufschlagrecht'], ['Jeder Ball wird angesagt', 'Geübtes aus der Technik anwenden']),
  p10: a('Zwei Sechser, Spielstand 20:20', ['Satz bis 25, 2 Punkte Abstand', 'Danach ein Team 2 Rotationen weiter'], ['Aufschlag mit Plan', 'Block vorher abgesprochen']),
  p11: a('Zwei Teams im 5:1', ['Satz bis 21', 'Punkt bei eigenem Aufschlag zählt doppelt'], ['Aufschlagziel angesagt', 'Nach Abwehr sofort Gegenangriff']),
  p01: a('Kleine Teams auf Kurzfeldern', ['Drei Kontakte sind Pflicht', 'Wechsel nach 3 Punkten'], ['Wer nicht annimmt, geht ans Netz', 'Immer ansagen']),
  p02: a('Zwei Dreierteams', ['Hinterer läuft zum Zuspiel', 'Sieger bleibt, Wechsel nach 3 Punkten'], ['Läufer startet mit dem Aufschlag', 'Nach dem Angriff sofort zurück']),
  p03: a('Königsseite gegen Herausforderer', ['Herausforderer schlagen auf, Game bis 15', 'Danach rotieren 1 bis 2 Wartende ein'], ['Ball schnell wieder im Spiel', 'Hinterfeldangriff nutzen']),
  p04: a('Zwei Teams im 5:1, Wechsler außen', ['Sätze bis 15', 'Einwechseln beim Aufschlagrecht'], ['Läuferwege wie geübt', 'Schwerpunkt vor dem Satz ansagen']),
  p05: a('Zwei Teams plus neutraler Zuspieler', ['Er spielt für die Seite am Aufbau', 'Seitenwechsel nur bei totem Ball'], ['Nie unter dem Netz durch', 'Annahme zielt auf seine Seite']),
  p06: a('Zwei Teams, Dankeball-Geber am Rand', ['Aufschlag und Ballwechsel, dann Dankeball', 'Punkt nur, wer beides gewinnt'], ['Dankeball sauber verwerten', 'Konzentriert bleiben']),
  p07: a('Zwei passend große Teams', ['Bonus vorher festlegen, zählt doppelt', 'Sätze bis 21'], ['Bonuspunkt laut ansagen', 'Mehr Risiko beim Schwerpunkt']),
  p08: a('Annahme-Sechser gegen Block und Abwehr', ['K1 greift an, K2 schlägt auf und wehrt ab', 'Nach 10 Bällen drehen'], ['K1: erste Aktion ohne Fehler', 'K2: Block und Abwehr abgesprochen']),
  p09: a('Mehrere kleine Felder', ['1 gegen 1, dann 2 gegen 2, bis 7', 'Partner nach jedem Satz mischen'], ['Zurück zur Feldmitte', 'Gegner beobachten']),
};

// Große Gruppen: ab `ab` Personen zeigt die App diesen Aufbau und Ablauf statt des Grundtexts
const VIELE = {
  w06: { ab: 13, aufbau: 'Je Netzseite zwei Reihen: auf Position 2 und auf 4', ablauf: ['Außen blocken, beide zur Mitte', 'Zusammen Doppelblock, hinten anstellen'] },
  w09: { ab: 12, aufbau: 'Kreise zu sechst, jeder mit eigenem Ball', ablauf: ['Jeder Kreis zählt seine Serie', 'Ab 18 drei Kreise'] },
  b02: { ab: 6, aufbau: 'Je Paar eine eigene Netzbahn, bis zu vier Paare', ablauf: ['Jedes Paar bleibt in seiner Bahn', 'Wer übrig ist, wartet mit Blockschritten'] },
  p03: { ab: 10, aufbau: 'Königsfeld, Herausforderer stehen seitlich bereit', ablauf: ['Game bis 15, dann rotieren 1-2 Wartende ein', 'Ab 14 Personen 6 gegen 6'] },
  w08: { ab: 13, aufbau: 'Vier Matten, je ein Werfer und eine kurze Reihe', ablauf: ['Nach der Aktion selbst werfen', 'Beide Feldhälften nutzen'] },
  w10: { ab: 13, aufbau: 'Ein Sechser im Feld, Rest spiegelt auf der anderen Hälfte', ablauf: ['Jede Rotation gemeinsam ansagen', 'Nach 2 Rotationen tauschen'] },
  w14: { ab: 11, aufbau: 'Zwei Reihen auf 4 und 2, je Zuspieler, Zuwerfer, Ball', ablauf: ['Abwechselnd schlagen, erst links, dann rechts', 'Höchstens 4 je Reihe, Rest sammelt', 'Ball holen, wieder anstellen'] },
  a01: { ab: 13, aufbau: 'Halbe Gruppe schlägt in zwei Wellen, Rest sammelt', ablauf: ['Welle 1 schlägt, Welle 2 macht sich bereit', 'Nach 10 Bällen Seitenwechsel'] },
  a04: { ab: 12, aufbau: 'Zwei Duelle in Längsbahnen: je Aufschlag, 2 Annahme, Ziel', ablauf: ['Aufschlag nur in die eigene Bahn', 'Perfekte Annahme: Punkt Annahme', 'Nach 8 Aufschlägen weiterrotieren'] },
  a07: { ab: 14, aufbau: 'Zwei Aufschlagpositionen, dahinter je eine kurze Reihe', ablauf: ['Abwechselnd aufschlagen, Rest sichert Bälle', 'Riegel nach 8 Bällen tauschen'] },
  n02: { ab: 13, aufbau: 'Zwei Annahmeriegel im Wechsel, einer wartet links', ablauf: ['Wechsel schon nach 3 guten Annahmen', 'Wartende baggern zu zweit'] },
  n03: { ab: 14, aufbau: 'Zwei Annahmegruppen im fliegenden Wechsel', ablauf: ['Nach jedem Angriff kommt die nächste Gruppe', 'Aufschläger rücken in die Annahme nach'] },
  n07: { ab: 14, aufbau: 'Zwei Riegel im Wechsel, Rest schlägt auf und zählt', ablauf: ['Riegel tauscht nach 5 Bällen', 'Quote je Riegel laut mitzählen'] },
  z02: { ab: 13, aufbau: 'Zwei Gruppen, je eine pro Feldhälfte, Netz versetzt', ablauf: ['In jeder Gruppe zwei Zuspieler abwechselnd', 'Nach 6 Bällen Anwerfer ablösen'] },
  z05: { ab: 14, aufbau: 'Zwei Angriffsgruppen im Wechsel', ablauf: ['Nach jedem Angriff läuft die andere Gruppe an', 'Gegenseite wehrt ab und sammelt'] },
  g03: { ab: 12, aufbau: 'Zwei Reihen hinten: auf Position 6 und 1', ablauf: ['Abwechselnd anlaufen', 'Tausch mit den Sammlern alle 5 Min'] },
  g04: { ab: 15, aufbau: 'Zwei Blockgruppen, zwei Angriffsreihen', ablauf: ['Block wechselt nach 4 Angriffen', 'Wer geschlagen hat, holt den Ball'] },
  g06: { ab: 15, aufbau: 'Zwei Angriffsgruppen im Wechsel, Rest Ballkette', ablauf: ['Nach jedem Angriff wechselt die Gruppe', 'Block nach 8 Bällen tauschen'] },
  b04: { ab: 15, aufbau: 'Zwei Blockreihen im Wechsel', ablauf: ['Neuer Block nach jedem Ball', 'Wartende sagen den Pass an'] },
  b06: { ab: 15, aufbau: 'Zwei Blockgruppen, Rest reicht Bälle an', ablauf: ['Block wechselt nach 4 Bällen', 'Ballkette hält 2 Bälle bereit'] },
  d02: { ab: 14, aufbau: 'Zwei Abwehrtrios im fliegenden Wechsel', ablauf: ['Wechsel nach 3 guten Aktionen', 'Angreifer abwechselnd von 4 und 2'] },
  d03: { ab: 16, aufbau: '6 gegen 6, Wartende rotieren auf Position 1 ein', ablauf: ['Nach jedem Ballwechsel eine Person tauschen', 'Trainer wirft sofort neu ein'] },
  d04: { ab: 15, aufbau: 'Zwei Angriffsgruppen im Wechsel', ablauf: ['Nach 2 Angriffen wechselt die Gruppe', 'Wartende bringen Bälle zu'] },
  d06: { ab: 15, aufbau: 'Abwehrsechser gegen Angreifer, Rest in zwei Wellen', ablauf: ['Wechsel nach 5 Bällen', 'Ballkette reicht sofort an'] },
  s01: { ab: 15, aufbau: 'Annahme-Sechser, Aufschläger in einer kurzen Reihe', ablauf: ['Gegenüber Block und Abwehr fest besetzen', 'Zweiter Sechser nach 1 Rotation'] },
  s02: { ab: 15, aufbau: 'Zwei Blockgruppen im Wechsel', ablauf: ['Nach jedem Ball wechselt die Gruppe', 'Gegenüber wirft an und wehrt ab'] },
  s06: { ab: 15, aufbau: 'Annahmesechser gegen Aufschläger, Rest Ballkette', ablauf: ['Aufschläger nach 5 Bällen tauschen', 'Wechsler nach jeder Rotation einsetzen'] },
  k01: { ab: 15, aufbau: 'K1-Sechser gegen Block und Abwehr, Rest Ballkette', ablauf: ['Aufschläger abwechselnd', 'Mit der Ballkette nach 8 Bällen tauschen'] },
  p05: { ab: 13, aufbau: 'Zwei Teams auf dem Feld, Wartende links daneben', ablauf: ['Wartende nach spätestens 3 Punkten rein', 'Reihum, niemand bleibt lange draußen'] },
};
for (const id of DREI_TEAMS.ids) {
  VIELE[id] = { ab: DREI_TEAMS.ab, aufbau: 'Drei Teams: zwei spielen, eines wartet links', ablauf: ['Ein Game bis 15', 'Dann ein Team raus, das wartende rein', 'Wartende holen bis dahin die Bälle'] };
}
for (const [id, viele] of Object.entries(VIELE)) {
  // Mit Nebenübung neben dem Feld (orga.js) kommt sie als letzter Punkt in die Ansage
  const seite = NEBEN[id];
  ANSAGE[id].viele = seite ? { ...viele, ablauf: [...viele.ablauf.slice(0, 2), seite.kurz] } : viele;
}

// Mehr Personen sind nicht sinnvoll: ein Ballweg mit Anstehen, zu lange Pausen (Vorschlag, in der Halle prüfen)
export const HOECHSTENS = {
  w04: 16, w10: 16,
  n02: 14, n03: 14, n07: 16,
  z05: 14,
  g01: 14, g03: 12, g04: 14, g06: 14,
  b04: 14, b06: 14,
  d02: 14, d03: 15, d04: 14,
  s01: 14, s02: 14, k01: 14,
  // Gruppen mit Schlange hinter dem Ball: Mehr als vier Dreiergruppen stehen zu lange an
  z01: 12, z03: 12, z06: 12, d01: 12, d05: 12, d07: 15, n04: 12, n05: 12, b02: 12, b05: 12, g02: 12, s05: 12,
};

// Schwierigkeit 1 (leicht) bis 5 (sehr anspruchsvoll), eingeschätzt für ein starkes Ligateam (Vorschlag, in der App je Übung änderbar)
export const SCHWER = {
  w14: 3,
  a01: 2, a02: 3, a03: 3, a04: 4, a07: 4, a08: 4,
  n01: 2, n02: 3, n03: 4, n04: 2, n05: 2, n06: 3, n07: 4,
  z01: 2, z02: 4, z03: 3, z04: 4, z05: 5, z06: 4,
  g01: 3, g02: 1, g03: 4, g04: 4, g05: 2, g06: 5,
  b01: 2, b02: 2, b03: 3, b04: 4, b05: 1, b06: 5,
  d01: 3, d02: 3, d03: 4, d04: 4, d05: 2, d06: 5, d07: 4,
  s01: 4, s02: 4, s03: 3, s04: 4, s05: 2, s06: 5, k01: 5,
  p01: 2, p02: 3, p03: 3, p04: 4, p05: 3, p06: 4, p07: 3, p08: 4, p09: 2, p10: 5, p11: 4, p12: 3,
};
/** Eigene Einstellung (eigen = { id: 1..5 }) vor Vorschlag; Aufwärmen ist immer leicht, eigene Übungen mittel. */
export const schwierigkeit = (ex, eigen) => eigen?.[ex.id] ?? SCHWER[ex.id] ?? (ex.block === 'warm' ? 1 : 3);
