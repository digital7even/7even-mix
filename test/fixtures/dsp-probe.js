'use strict';
// Reine Klang-Rechnungen (Filter, Prüfsummen, Zwischenspeicher-Format) mit festen Eingaben. Vergleich mit dsp.json.
function probeDsp() {
  const r9 = v => Math.round(v * 1e9) / 1e9;
  const sig = n => { const a = new Float32Array(n); let s = 5; for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; a[i] = Math.sin(i * 0.05) * 0.5 + (s / 2147483647 - 0.5) * 0.3; } return a; };
  const R = {};
  R.bq = [['hp', 190, 0.707, 0], ['hp', 180, 0.7, 0], ['pk', 2800, 1, 3], ['pk', 500, 2, -6]].map(([t, f, q, g]) => { const c = bq(t, f, q, g, 44100); return [c.b0, c.b1, c.b2, c.a1, c.a2].map(r9); });
  R.run = [['hp', 190, 0.707, 0], ['pk', 2800, 1, 3]].map(([t, f, q, g]) => { const x = sig(4000); bqRun(x, bq(t, f, q, g, 44100)); let s = 0, s2 = 0; for (const v of x) { s += v; s2 += v * v; } return [r9(s), r9(s2), r9(x[100]), r9(x[3999])]; });
  R.hash = [hashArr(Float64Array.from([0, 0.25, 0.5, 1.75])), hashArr(sig(10000)), hashArr(Float64Array.from([3]))];
  R.fnv = [fnvHex(''), fnvHex('7evenMIX'), fnvHex(JSON.stringify([1, 's', 'abc', [1, 2, 3]]))];
  const pk = wcPack([sig(300), sig(300).map(v => v * 3)], 44100); let ps = 0; for (let i = 0; i < pk.length; i++) ps = (ps * 31 + pk[i]) >>> 0;
  R.pack = [pk.length, ps, Array.from(pk.subarray(0, 20))];
  return R;
}
