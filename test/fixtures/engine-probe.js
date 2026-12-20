'use strict';
// Reine Teile der Audio-Engine: Kurven für den Audio-Thread und CRC. Vergleich mit engine.json.
function probeEngine() {
  const r9 = v => Math.round(v * 1e9) / 1e9;
  const fn = T => 0.5 + 0.4 * Math.sin(T * 1.3);
  const segs = [[1, 3, 120], [2.5, 2.6, 1000], [5, 7.2, 120]];
  const c1 = wlCurve(fn, v => v, 0, 8, segs), c2 = wlCurve(fn, v => 20 * Math.log10(Math.max(v, 1e-3)), 1.5, 6, segs.slice(0, 1));
  const sm = c => ({ n: c.t.length, i: c.i, t: Array.from(c.t).filter((_, k) => k % 17 === 0).map(r9), v: Array.from(c.v).filter((_, k) => k % 17 === 0).map(r9) });
  const crc = s => ((crcUp(0xFFFFFFFF, new TextEncoder().encode(s)) ^ 0xFFFFFFFF) >>> 0).toString(16);
  return { curves: [sm(c1), sm(c2)], crc: [crc('123456789'), crc('7evenMIX'), crc('')], table: [CRC[0], CRC[1], CRC[128], CRC[255]] };
}
