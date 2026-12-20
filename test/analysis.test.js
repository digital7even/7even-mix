'use strict';
// Prüft die Analyse mit synthetischen Tracks: Tempo, Beatgrid, Downbeat und Tonart.
const test = require('node:test');
const assert = require('node:assert');
const { analyze, stretch, sections } = require('../src/core/analysis.js');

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

const fast = [140, 150, 174, 190, 200, 218].map((bpm, i) => ({ bpm, t0: [0.2, 0.3, 1.2, 0.1, 0.6, 0.15][i], root: 9, minor: true, fast: true }));

for (const c of cases.concat(fast)) {
  test(`${c.bpm} BPM, Downbeat ${c.t0} s${c.fast ? ' (Bereich 140–220)' : ''}`, () => {
    const r = analyze(synth(c.bpm, c.t0, c.fast ? 96 : 64, c.root, c.minor), 44100, c.fast ? { bpmLo: 140, bpmHi: 220 } : { bpmLo: 80 });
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

test('Keylock: Tempo ändert sich, Tonhöhe bleibt', () => {
  const sr = 44100, n = sr * 8, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = Math.sin(2 * Math.PI * 440 * i / sr);
  for (const r of [0.9, 1.06, 1.15]) {
    const [y] = stretch([x], r);
    assert.ok(Math.abs(y.length - n / r) < 2, 'Länge');
    let zc = 0; for (let i = sr; i < y.length - sr; i++) if (y[i - 1] < 0 && y[i] >= 0) zc++;
    const f = zc / ((y.length - 2 * sr) / sr);
    assert.ok(Math.abs(f - 440) < 3, `Tonhöhe ${f.toFixed(1)} Hz bei Rate ${r}`);
  }
});

test('Flex-Grid: Tempo-Range 150 → 153 BPM wird erkannt und genau abgebildet', () => {
  const sr = 44100, fn = b => b < 160 ? 150 : b < 288 ? 150 + 3 * (b - 160) / 128 : 153, beats = [];
  let t = 0.1; for (let b = 0; b < 480; b++) { beats.push(t); t += 60 / fn(b); }
  const n = Math.ceil((t + 2) * sr), L = new Float32Array(n);
  let seed = 3; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
  for (const bt of beats) { const s = Math.floor(bt * sr); for (let i = 0; i < 0.3 * sr && s + i < n; i++) { const x = i / sr; L[s + i] += Math.sin(2 * Math.PI * (50 * x + 120 * (1 - Math.exp(-x * 25)) / 25)) * Math.exp(-x * 7) * 0.8 + (i < 60 ? rnd() * 0.6 : 0); } }
  const r = analyze([L, L], sr, { bpmLo: 140, bpmHi: 220 });
  assert.ok(r.gm && r.gm.length >= 2, 'kein Flex-Grid erkannt');
  const g = r.gm, bt = b => { let i = 0; while (i < g.length - 2 && b > g[i + 1].b) i++; const a = g[i], c = g[i + 1]; return a.t + (b - a.b) * (c.t - a.t) / (c.b - a.b); };
  // Schlagnummer 0 des Rasters dem passenden echten Schlag zuordnen
  const base = beats.findIndex(x => Math.abs(x - bt(0)) < 0.1);
  let mx = 0; for (let k = base + 8; k < beats.length - 20; k++) mx = Math.max(mx, Math.abs(bt(k - base) - beats[k]));
  assert.ok(mx < 0.006, `max. Abweichung ${(mx * 1000).toFixed(1)} ms`);
});

test('Festes Tempo bleibt festes Raster (kein Flex-Grid)', () => {
  const r = analyze(synth(155, 0.2, 96, 9, true), 44100, { bpmLo: 140, bpmHi: 220 });
  assert.strictEqual(r.gm, null);
  assert.ok(Array.isArray(r.sec) && r.sec.length >= 1);
});

test('Abschnitte: Intro, Break, Climax, Midintro, Break, Climax', () => {
  // Merkmale je Takt (dB relativ, Flachheit der Mitten, Kick-Faltung, Melodie-Korrelation)
  const K = { lo: -12, md: -4, rms: -7, flat: 0.3, kick: 3, mel: 0.6 }, B = { lo: -35, md: -8, rms: -13, flat: 0.04, kick: 1.1, mel: 0.8 }, C = { lo: 0, md: 0, rms: 0, flat: 0.3, kick: 1.2, mel: 0.8 };
  const f = [].concat(Array(16).fill(K), Array(16).fill(B), Array(16).fill(C), Array(8).fill(K), Array(8).fill(B), Array(16).fill(C));
  const r = sections(f.map(x => Object.assign({}, x)));
  assert.deepStrictEqual(r.parts.map(p => p.type), ['intro', 'break', 'climax', 'midintro', 'break', 'climax']);
  assert.deepStrictEqual(r.parts.map(p => p.b / 4), [0, 16, 32, 48, 56, 64]);
  assert.strictEqual(r.check, false);
});

test('Abschnitte: ruhiger Kick-Teil am Ende wird Outro', () => {
  const K = { lo: -12, md: -4, rms: -8, flat: 0.3, kick: 3, mel: 0.6 }, B = { lo: -35, md: -8, rms: -13, flat: 0.04, kick: 1.1, mel: 0.8 }, C = { lo: 0, md: 0, rms: 0, flat: 0.3, kick: 1.2, mel: 0.8 };
  const r = sections([].concat(Array(16).fill(K), Array(16).fill(B), Array(24).fill(C), Array(16).fill(K)).map(x => Object.assign({}, x)));
  assert.deepStrictEqual(r.parts.map(p => p.type), ['intro', 'break', 'climax', 'outro']);
});

test('Stille am Anfang: Takt 1 liegt auf dem ersten Kick', () => {
  for (const t0 of [0.11, 0.3, 2.3, 5.05]) {
    const r = analyze(synth(155, t0, 64, 9, true), 44100, { bpmLo: 140, bpmHi: 220 });
    assert.ok(Math.abs(r.t0 - t0) < 0.01, `Takt 1 bei ${r.t0.toFixed(3)} s statt ${t0} s`);
    assert.strictEqual(r.bpm, 155);
  }
});

test('Tempo: bis 0,20 neben einer ganzen Zahl runden, sonst unverändert', () => {
  for (const [bpm, want] of [[157.8, 158], [158.2, 158], [150.85, 151], [157.5, null], [156.6, null]]) {
    const r = analyze(synth(bpm, 0.3, 64, 9, true), 44100, { bpmLo: 140, bpmHi: 220 });
    if (want) assert.strictEqual(r.bpm, want, `${bpm} → ${r.bpm}`);
    else { assert.ok(Math.abs(r.bpm - bpm) < 0.03, `${bpm} → ${r.bpm}`); assert.notStrictEqual(r.bpm, Math.round(r.bpm)); }
  }
});

test('Downbeat bei Kick, deren Körper erst nach dem Anschlag laut wird (stark limitiert)', () => {
  // Kurzer Klick am Anschlag, danach schwillt der tiefe Körper über ~70 ms an; dazu ein durchgehender Teppich
  const sr = 44100, bpm = 150, P = 60 / bpm, t0 = 0.44, beats = 400, n = Math.ceil((t0 + beats * P + 1) * sr), L = new Float32Array(n);
  let seed = 5; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) L[i] = 0.25 * Math.sin(2 * Math.PI * 61 * i / sr) + 0.15 * rnd();
  for (let b = 0; b < beats; b++) { const s = Math.floor((t0 + b * P) * sr);
    for (let i = 0; i < 0.35 * sr && s + i < n; i++) { const x = i / sr, body = Math.min(1, x / 0.075) * Math.exp(-Math.max(0, x - 0.09) * 6);
      L[s + i] += Math.sin(2 * Math.PI * (48 * x + 140 * (1 - Math.exp(-x * 20)) / 20)) * body * 1.4 + (i < 90 ? rnd() * 1.2 * (1 - i / 90) : 0); } }
  for (let i = 0; i < n; i++) L[i] = Math.tanh(2.5 * L[i]) * 0.9; // Limiter
  const r = analyze([L, L], sr, { bpmLo: 140, bpmHi: 220 });
  let err = ((r.t0 - t0) % P + P) % P; if (err > P / 2) err -= P;
  assert.ok(Math.abs(r.bpm - bpm) < 0.01, `BPM ${r.bpm}`);
  assert.ok(Math.abs(err) < 0.008, `Grid-Abweichung ${(err * 1000).toFixed(1)} ms`);
});

test('Downbeat bei rollendem Bass direkt nach der Kick (steiler Bass-Einsatz nach dem Anschlag)', () => {
  const sr = 44100, bpm = 150, P = 60 / bpm, t0 = 0.226, beats = 400, n = Math.ceil((t0 + beats * P + 1) * sr), L = new Float32Array(n);
  let seed = 9; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) L[i] = 0.05 * rnd();
  for (let b = 0; b < beats; b++) { const s = Math.floor((t0 + b * P) * sr);
    for (let i = 0; i < 0.13 * sr && s + i < n; i++) { const x = i / sr; L[s + i] += Math.sin(2 * Math.PI * (55 * x + 160 * (1 - Math.exp(-x * 30)) / 30)) * Math.exp(-x * 14) * 0.7 + (i < 80 ? rnd() * 0.9 * (1 - i / 80) : 0); }
    const bs = s + Math.floor(0.34 * P * sr); // lauter, rechteckiger Rollbass setzt hart nach der Kick ein
    for (let i = 0; i < 0.62 * P * sr && bs + i < n; i++) L[bs + i] += (Math.sin(2 * Math.PI * 62 * i / sr) > 0 ? 1 : -1) * 0.9; }
  for (let i = 0; i < n; i++) L[i] = Math.tanh(1.8 * L[i]) * 0.9;
  const r = analyze([L, L], sr, { bpmLo: 140, bpmHi: 220 });
  let err = ((r.t0 - t0) % P + P) % P; if (err > P / 2) err -= P;
  assert.ok(Math.abs(r.bpm - bpm) < 0.01, `BPM ${r.bpm}`);
  assert.ok(Math.abs(err) < 0.008, `Grid-Abweichung ${(err * 1000).toFixed(1)} ms`);
});

test('Laute Offbeat-Hi-Hats verschieben das Raster nicht auf den Offbeat', () => {
  const sr = 44100, bpm = 160, P = 60 / bpm, t0 = 0.31, beats = 400, n = Math.ceil((t0 + beats * P + 1) * sr), L = new Float32Array(n);
  let seed = 11; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
  for (let b = 0; b < beats; b++) { const s = Math.floor((t0 + b * P) * sr);
    for (let i = 0; i < 0.3 * sr && s + i < n; i++) { const x = i / sr; L[s + i] += Math.sin(2 * Math.PI * (50 * x + 130 * (1 - Math.exp(-x * 28)) / 28)) * Math.exp(-x * 6) * 0.9; }
    const hs = s + Math.floor(P / 2 * sr); let prev = 0;
    for (let i = 0; i < 0.05 * sr && hs + i < n; i++) { const w = rnd(); L[hs + i] += (w - prev) * 0.8 * Math.exp(-i / sr * 70); prev = w; } } // sehr helle, laute Hi-Hat
  const r = analyze([L, L], sr, { bpmLo: 140, bpmHi: 220 });
  let err = ((r.t0 - t0) % P + P) % P; if (err > P / 2) err -= P;
  assert.ok(Math.abs(err) < 0.008, `Grid-Abweichung ${(err * 1000).toFixed(1)} ms`);
});

test('Lauter Bass genau auf dem Offbeat: Raster bleibt auf der Kick', () => {
  const sr = 44100, bpm = 150, P = 60 / bpm, t0 = 0.12, beats = 400, n = Math.ceil((t0 + beats * P + 1) * sr), L = new Float32Array(n);
  let seed = 13; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
  for (let b = 0; b < beats; b++) { const s = Math.floor((t0 + b * P) * sr);
    // Kick mit hellem, verzerrtem Anschlag und schnell fallender Tonhöhe
    for (let i = 0; i < 0.18 * sr && s + i < n; i++) { const x = i / sr; L[s + i] += Math.tanh(4 * Math.sin(2 * Math.PI * (60 * x + 1500 * (1 - Math.exp(-x * 40)) / 40))) * Math.exp(-x * 9) * 0.6 + (i < 120 ? rnd() * 0.8 * (1 - i / 120) : 0); }
    const bs = s + Math.floor(0.5 * P * sr); // lauter Bass setzt hart auf dem Offbeat ein
    for (let i = 0; i < 0.46 * P * sr && bs + i < n; i++) L[bs + i] += Math.sin(2 * Math.PI * 55 * i / sr) * 1.1; }
  for (let i = 0; i < n; i++) L[i] = Math.tanh(1.6 * L[i]) * 0.9;
  const r = analyze([L, L], sr, { bpmLo: 140, bpmHi: 220 });
  let err = ((r.t0 - t0) % P + P) % P; if (err > P / 2) err -= P;
  assert.ok(Math.abs(err) < 0.01, `Grid-Abweichung ${(err * 1000).toFixed(1)} ms`);
});

test('Flex-Grid: Sprung 150 → 160 BPM nach Break und zurück (mit Versatz) wird erkannt', () => {
  // 150 BPM, 16 Takte Break ohne Kick, dann 160 BPM mit neuer Phase, wieder Break, zurück auf 150
  const sr = 44100, beats = []; let t = 0.25;
  const plan = [[150, 256, true], [150, 32, false], [160, 128, true], [160, 32, false], [150, 192, true]];
  for (const [bpm, n, kick] of plan) { for (let i = 0; i < n; i++) { if (kick) beats.push(t); t += 60 / bpm; } if (!kick) t += 0.11; }
  const n = Math.ceil((t + 2) * sr), L = new Float32Array(n);
  for (const bt of beats) { const s = Math.floor(bt * sr); for (let i = 0; i < 0.3 * sr && s + i < n; i++) { const x = i / sr; L[s + i] += Math.sin(2 * Math.PI * (50 * x + 120 * (1 - Math.exp(-x * 25)) / 25)) * Math.exp(-x * 8) * 0.8; } }
  let seed = 5; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) L[i] += rnd() * 0.01;
  const r = analyze([L, L], sr, { bpmLo: 140, bpmHi: 220 });
  assert.ok(r.gm && r.gm.length >= 2, 'kein Flex-Grid erkannt');
  const g = r.gm, bt = b => { let i = 0; while (i < g.length - 2 && b > g[i + 1].b) i++; const a = g[i], c = g[i + 1]; return a.t + (b - a.b) * (c.t - a.t) / (c.b - a.b); };
  // jede echte Kick muss auf einer Schlaglinie liegen
  const ba = s => { let i = 0; while (i < g.length - 2 && s > g[i + 1].t) i++; const a = g[i], c = g[i + 1]; return a.b + (s - a.t) * (c.b - a.b) / (c.t - a.t); };
  let mx = 0; for (const k of beats) { const b = Math.round(ba(k)); mx = Math.max(mx, Math.abs(bt(b) - k)); }
  assert.ok(mx < 0.006, `max. Abweichung ${(mx * 1000).toFixed(1)} ms`);
});

test('Flex-Grid: gleiches Tempo, Kick nach dem Break 25 ms später – Versatz wird im Break ausgeglichen', () => {
  const sr = 44100, P = 60 / 150, beats = []; let t = 0.3;
  for (let i = 0; i < 192; i++) { beats.push(t); t += P; }
  t += 32 * P + 0.025; // 8 Takte Break ohne Kick, danach versetzt
  for (let i = 0; i < 256; i++) { beats.push(t); t += P; }
  const n = Math.ceil((t + 2) * sr), L = new Float32Array(n);
  for (const bt of beats) { const s = Math.floor(bt * sr); for (let i = 0; i < 0.3 * sr && s + i < n; i++) { const x = i / sr; L[s + i] += Math.sin(2 * Math.PI * (50 * x + 120 * (1 - Math.exp(-x * 25)) / 25)) * Math.exp(-x * 8) * 0.8; } }
  let seed = 7; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < n; i++) L[i] += rnd() * 0.01;
  const r = analyze([L, L], sr, { bpmLo: 140, bpmHi: 220 });
  assert.ok(r.gm && r.gm.length >= 2, 'Versatz nicht erkannt');
  const g = r.gm, bt = b => { let i = 0; while (i < g.length - 2 && b > g[i + 1].b) i++; const a = g[i], c = g[i + 1]; return a.t + (b - a.b) * (c.t - a.t) / (c.b - a.b); };
  const ba = s => { let i = 0; while (i < g.length - 2 && s > g[i + 1].t) i++; const a = g[i], c = g[i + 1]; return a.b + (s - a.t) * (c.b - a.b) / (c.t - a.t); };
  let mx = 0; for (const k of beats) mx = Math.max(mx, Math.abs(bt(Math.round(ba(k))) - k));
  assert.ok(mx < 0.006, `max. Abweichung ${(mx * 1000).toFixed(1)} ms`);
});
