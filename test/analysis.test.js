'use strict';
// Prüft die Analyse mit synthetischen Tracks: Tempo, Beatgrid, Downbeat und Tonart.
const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('../src/ui/analysis.js');

function synth(bpm, t0, bars, root, minor, sr = 44100) {
  const P = 60 / bpm, dur = t0 + bars * 4 * P + 2, n = Math.floor(dur * sr);
  const L = new Float32Array(n), R = new Float32Array(n);
  const add = (t, fn, len) => {
    const s = Math.floor(t * sr);
    for (let i = 0; i < len * sr && s + i < n; i++) { if (s + i < 0) continue; const v = fn(i / sr); L[s + i] += v; R[s + i] += v; }
  };
  let seed = 1; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
  const chord = minor ? [0, 3, 7] : [0, 4, 7];
  for (let b = 0; b < bars * 4; b++) {
    const t = t0 + b * P, bar = Math.floor(b / 4);
    add(t, x => Math.sin(2 * Math.PI * (45 * x + 105 * (1 - Math.exp(-x * 30)) / 30)) * Math.exp(-x * 9) * 0.9, 0.4);
    if (bar >= 8 && bar < bars - 8) add(t + P / 2, x => rnd() * Math.exp(-x * 60) * 0.2, 0.06);
    if (bar >= 16 && bar < bars - 16) { const f = 440 * Math.pow(2, (root + 36 - 69) / 12); add(t + P / 2, x => Math.sin(2 * Math.PI * f * x) * 0.35 * Math.exp(-x * 6), P / 2); }
    if (bar >= 24 && bar < bars - 24 && b % 4 === 0) for (const iv of chord) { const f = 440 * Math.pow(2, (root + 60 + iv - 69) / 12); add(t, x => Math.sin(2 * Math.PI * f * x) * 0.12 * Math.exp(-x * 1.5), 4 * P); }
  }
  for (let bar = 0; bar < bars; bar += 8) add(t0 + bar * 4 * P, x => rnd() * Math.exp(-x * 4) * 0.15, 1);
  return [L, R];
}

const cases = [
  { bpm: 124, t0: 0.37, root: 9, minor: true },
  { bpm: 128, t0: 0.05, root: 4, minor: true },
  { bpm: 122.5, t0: 0.8, root: 7, minor: false }
];

for (const c of cases) {
  test(`${c.bpm} BPM, Downbeat ${c.t0} s`, () => {
    const r = analyze(synth(c.bpm, c.t0, 64, c.root, c.minor), 44100, { bpmLo: 80 });
    assert.ok(Math.abs(r.bpm - c.bpm) < 0.02, `BPM ${r.bpm}`);
    const P = 60 / c.bpm;
    let err = ((r.t0 - c.t0) % P + P) % P; if (err > P / 2) err -= P;
    assert.ok(Math.abs(err) < 0.006, `Grid-Abweichung ${(err * 1000).toFixed(1)} ms`);
    const bars = (r.t0 - c.t0) / (4 * P);
    assert.ok(Math.abs(bars - Math.round(bars)) < 0.05, 'Downbeat liegt nicht auf dem Taktanfang');
    assert.strictEqual(r.key, c.root); assert.strictEqual(r.minor, c.minor);
    assert.ok(r.lufs < -5 && r.lufs > -30);
    assert.strictEqual(r.wave.pk.length, r.wave.lo.length);
  });
}
