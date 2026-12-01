// Positionen im 5:1 je Übung: Spieler-Kürzel aus der Animation -> Position.
// Nur dort, wo die Position für die Übung zählt.

export const POSITIONEN = { Z: 'Zuspieler', A: 'Außen', M: 'Mitte', D: 'Dia', L: 'Libero', T: 'Zuwurf' };

const r = (text) => Object.fromEntries(text.split(' ').map((t) => t.split(':')));

export const ROLLEN = {
  w10: r('Z:Z B:D C:M D:A E:M F:A'),
  n02: r('Z:Z L:L A:A C:A'),
  n03: r('Z:Z M:M A:A B:A'),
  z01: r('Z:Z C:A A:T'),
  z02: r('Z:Z C:A B:T'),
  z04: r('Z:Z M:M'),
  z05: r('Z:Z A:A M:M D:D'),
  g01: r('Z:Z A:A D:D'),
  g03: r('Z:Z'),
  g04: r('Z:Z A:A b:M'),
  b03: r('M:M A:A'),
  b04: r('z:Z a:A m:M M:M A:A D:D'),
  d03: r('Z:Z A:A'),
  d04: r('Z:Z A:A'),
  s01: r('Z:Z A:A M:M B:A L:L C:D'),
  s02: r('Z:Z A:A'),
  s03: r('Z:Z A:A M:M'),
  p04: r('Z:Z A:A M:M B:D C:M D:A z:Z a:A m:M b:D c:M e:A'),
  p05: r('Z:Z A:A M:M B:D a:A m:M b:D'),
  p06: r('Z:Z A:A B:A z:Z'),
  p08: r('Z:Z A:A B:A M:M a:A m:M'),
};
