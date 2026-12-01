// Positionen im 5:1 je Übung: Spieler-Kürzel aus der Animation -> Position.
// Nur dort, wo die Position für die Übung zählt.

export const POSITIONEN = { Z: 'Zuspieler', A: 'Außen', M: 'Mitte', D: 'Dia', L: 'Libero', T: 'Zuwurf' };

const r = (text) => Object.fromEntries(text.split(' ').map((t) => t.split(':')));

export const ROLLEN = {
  w10: r('Z:Z B:D C:M D:A E:M F:A'),
  n02: r('Z:Z L:L A:A C:A D:A E:A'),
  n03: r('Z:Z M:M A:A B:A L:L'),
  z01: r('Z:Z C:A A:T'),
  z02: r('Z:Z C:A B:T D:M'),
  z04: r('Z:Z M:M N:M'),
  z05: r('Z:Z A:A M:M D:D B:A C:M E:D'),
  g01: r('Z:Z A:A D:D'),
  g03: r('Z:Z'),
  g04: r('Z:Z A:A E:A b:M'),
  b03: r('M:M A:A D:D'),
  a07: r('L:L A:A C:A Z:Z'),
  n07: r('L:L A:A C:A Z:Z D:A E:A'),
  k01: r('Z:Z A:D M:M L:M B:A C:A m:M'),
  g06: r('Z:Z A:A E:A'),
  b06: r('z:Z a:A M:M N:M A:A Z:Z L:L'),
  d06: r('M:M A:A Z:Z'),
  s06: r('Z:Z A:D M:M L:M B:A C:A'),
  p10: r('Z:Z A:A M:M L:L B:A C:D z:Z a:A m:M'),
  p11: r('Z:Z A:A M:M z:Z a:A'),
  b04: r('z:Z a:A m:M M:M A:A D:D'),
  d03: r('Z:Z A:A'),
  d04: r('Z:Z A:A'),
  s01: r('Z:Z A:D M:M B:A L:M C:A'),
  s02: r('Z:Z A:A N:A a:A'),
  s03: r('Z:Z A:A M:M D:D'),
  p12: r('Z:Z A:A M:M B:D C:M D:A z:Z a:A m:M b:D c:M e:A'),
  w14: r('Z:Z T:T A:A B:A C:A'),
  p04: r('Z:Z A:A M:M B:D C:M D:A z:Z a:A m:M b:D c:M e:A'),
  p05: r('Z:Z A:A M:M B:D a:A m:M b:D'),
  p06: r('Z:Z A:A B:A z:Z'),
  p08: r('Z:Z A:A B:A M:M a:A m:M'),
  s04: r('Z:Z z:Z'),
  p02: r('C:Z a:Z'),
  p03: r('A:Z a:Z'),
  p07: r('A:Z a:Z'),
};
