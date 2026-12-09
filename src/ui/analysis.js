// 7evenMix Analyse-Engine (läuft im Web Worker)
// Onset-Funktion (Spectral Flux) -> Autokorrelation -> konstantes Beatgrid (Phasen-Histogramm)
// Downbeat über Energie-Neuheit pro Takt, Key über Chroma + Krumhansl-Profile, LUFS nach ITU-R BS.1770
const FFTC = {};
function fftTables(n) {
  if (FFTC[n]) return FFTC[n];
  const rev = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n; i++) { let r = 0, x = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
  const cos = new Float32Array(n / 2), sin = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(-2 * Math.PI * i / n); sin[i] = Math.sin(-2 * Math.PI * i / n); }
  return (FFTC[n] = { rev, cos, sin });
}
function fft(re, im) {
  const n = re.length, { rev, cos, sin } = fftTables(n);
  for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let j = 0, k = 0; j < half; j++, k += step) {
        const a = i + j, b = a + half, c = cos[k], s = sin[k];
        const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  }
}
function hann(n) { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); return w; }

function biq(type, f, fs, q, g) {
  const w0 = 2 * Math.PI * f / fs, c = Math.cos(w0), al = Math.sin(w0) / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'hs') {
    const A = Math.pow(10, g / 40), s = 2 * Math.sqrt(A) * al;
    b0 = A * ((A + 1) + (A - 1) * c + s); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - s);
    a0 = (A + 1) - (A - 1) * c + s; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - s;
  } else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function loudness(chs, fs) {
  const seg = Math.round(fs * 0.1), nseg = Math.floor(chs[0].length / seg);
  const pw = new Float64Array(nseg);
  const k1 = biq('hs', 1681.97, fs, 0.7072, 3.9998), k2 = biq('hp', 38.135, fs, 0.5003);
  let peak = 0;
  for (const x of chs) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, w1 = 0, w2 = 0;
    const n = nseg * seg;
    for (let i = 0; i < n; i++) {
      const v = x[i]; const av = v < 0 ? -v : v; if (av > peak) peak = av;
      const y = k1[0] * v + k1[1] * x1 + k1[2] * x2 - k1[3] * y1 - k1[4] * y2; x2 = x1; x1 = v; y2 = y1; y1 = y;
      const z = k2[0] * y + k2[1] * z1 + k2[2] * z2 - k2[3] * w1 - k2[4] * w2; z2 = z1; z1 = y; w2 = w1; w1 = z;
      pw[(i / seg) | 0] += z * z;
    }
  }
  const blocks = [];
  for (let i = 0; i + 4 <= nseg; i++) blocks.push((pw[i] + pw[i + 1] + pw[i + 2] + pw[i + 3]) / (4 * seg));
  const L = p => -0.691 + 10 * Math.log10(p + 1e-12);
  let g1 = blocks.filter(p => L(p) > -70);
  if (!g1.length) return { lufs: -70, peak: 20 * Math.log10(peak + 1e-9) };
  const m1 = g1.reduce((a, b) => a + b, 0) / g1.length, thr = L(m1) - 10;
  const g2 = g1.filter(p => L(p) > thr), m2 = g2.reduce((a, b) => a + b, 0) / Math.max(1, g2.length);
  return { lufs: L(m2), peak: 20 * Math.log10(peak + 1e-9) };
}

const KMAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KMIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function corr(a, b) {
  const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
  let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; s += x * y; sa += x * x; sb += y * y; }
  return s / Math.sqrt(sa * sb + 1e-12);
}

function analyze(chs, sr, opt, progress) {
  opt = opt || {}; progress = progress || (() => {});
  const lo = opt.bpmLo || 80, hi = lo * 2;
  const n = chs[0].length, dur = n / sr;
  progress(0.05);
  const loud = loudness(chs, sr);
  progress(0.2);
  const mono = new Float32Array(n);
  for (const c of chs) for (let i = 0; i < n; i++) mono[i] += c[i] / chs.length;
  const f = Math.max(1, Math.round(sr / 11025)), sr2 = sr / f, m = Math.floor(n / f);
  const x = new Float32Array(m);
  for (let i = 0; i < m; i++) { let s = 0; const o = i * f; for (let j = 0; j < f; j++) s += mono[o + j]; x[i] = s / f; }
  // Kurzzeit-Spektrum
  const N = 1024, H = 128, fr = sr2 / H;
  const nf = Math.max(1, Math.floor((m - N) / H) + 1);
  const win = hann(N), re = new Float32Array(N), im = new Float32Array(N);
  const prev = new Float32Array(N / 2);
  const fluxA = new Float32Array(nf), fluxL = new Float32Array(nf);
  const eL = new Float32Array(nf), eM = new Float32Array(nf), eH = new Float32Array(nf), pk = new Float32Array(nf);
  const bL = Math.max(2, Math.round(150 * N / sr2)), bM = Math.round(2000 * N / sr2);
  for (let t = 0; t < nf; t++) {
    const o = t * H;
    for (let i = 0; i < N; i++) { re[i] = x[o + i] * win[i]; im[i] = 0; }
    fft(re, im);
    let fa = 0, fl = 0, l = 0, mi = 0, h = 0;
    for (let k = 1; k < N / 2; k++) {
      const p = re[k] * re[k] + im[k] * im[k], lm = Math.log(1 + 100 * Math.sqrt(p));
      const d = lm - prev[k]; prev[k] = lm;
      if (d > 0) { fa += d; if (k < bL) fl += d; }
      if (k < bL) l += p; else if (k < bM) mi += p; else h += p;
    }
    fluxA[t] = fa; fluxL[t] = fl; eL[t] = l; eM[t] = mi; eH[t] = h;
    // Peak im Original (für die Wellenform)
    let mx = 0; const s0 = o * f, s1 = Math.min(n, (o + H) * f);
    for (let i = s0; i < s1; i++) { const v = mono[i] < 0 ? -mono[i] : mono[i]; if (v > mx) mx = v; }
    pk[t] = mx;
    if ((t & 1023) === 0) progress(0.2 + 0.45 * t / nf);
  }
  const rect = (a, w) => { // lokale Mittelwertbefreiung
    const o = new Float32Array(a.length); let s = 0; const q = [];
    const cs = new Float64Array(a.length + 1); for (let i = 0; i < a.length; i++) cs[i + 1] = cs[i] + a[i];
    for (let i = 0; i < a.length; i++) { const i0 = Math.max(0, i - w), i1 = Math.min(a.length, i + w + 1); const mu = (cs[i1] - cs[i0]) / (i1 - i0); o[i] = Math.max(0, a[i] - mu); }
    let mean = 0; for (const v of o) mean += v; mean = mean / o.length || 1; for (let i = 0; i < o.length; i++) o[i] /= mean;
    return o;
  };
  const OA = rect(fluxA, 16), OL = rect(fluxL, 16);
  const O = new Float32Array(nf); for (let i = 0; i < nf; i++) O[i] = OA[i] + OL[i];
  // Tempo: Autokorrelation + Kammfilter
  const maxLag = Math.min(nf - 1, Math.ceil(fr * 60 / 50) * 4 + 2);
  const ac = new Float32Array(maxLag + 1);
  for (let L = 1; L <= maxLag; L++) { let s = 0; for (let i = 0; i + L < nf; i++) s += O[i] * O[i + L]; ac[L] = s / (nf - L); }
  const aci = v => { const i = Math.floor(v), fr2 = v - i; if (i + 1 > maxLag) return 0; return ac[i] * (1 - fr2) + ac[i + 1] * fr2; };
  let best = 120, bs = -1;
  for (let b = lo; b < hi; b += 0.05) {
    const L = fr * 60 / b; let s = 0;
    for (let k = 1; k <= 4; k++) s += aci(k * L);
    if (s > bs) { bs = s; best = b; }
  }
  progress(0.75);
  // Grid-Fit: Tempo und Phase so wählen, dass Onsets (v.a. Bass/Kick) maximal auf dem Raster liegen
  const OP = new Float32Array(nf); for (let i = 0; i < nf; i++) OP[i] = OA[i] + 2 * OL[i];
  const B = 240, hist = new Float64Array(B);
  const phaseFit = bpm => {
    const L = fr * 60 / bpm; hist.fill(0);
    for (let i = 0; i < nf; i++) { const v = OP[i]; if (v > 0) { const ph = (i / L) % 1; hist[(ph * B) | 0] += v; } }
    // Glättung über eine Framebreite, sonst bevorzugt die Frame-Quantisierung krumme Tempi
    const w = Math.max(1, Math.round(B / L / 2));
    let mx = -1, mi = 0;
    for (let i = 0; i < B; i++) { let s = 0; for (let d = -w; d <= w; d++) s += hist[(i + d + B) % B] * (w + 1 - Math.abs(d)); if (s > mx) { mx = s; mi = i; } }
    return { score: mx, idx: mi };
  };
  let fb = best, fs = -1;
  for (let b = best - 0.6; b <= best + 0.6; b += 0.01) { const r = phaseFit(b); if (r.score > fs) { fs = r.score; fb = b; } }
  for (let b = fb - 0.012; b <= fb + 0.012; b += 0.001) { const r = phaseFit(b); if (r.score > fs) { fs = r.score; fb = b; } }
  // Ganzzahlige / glatte BPM bevorzugen, wenn sie praktisch gleich gut passen
  const rnd = Math.round(fb * 100) / 100;
  const cands = [Math.round(fb), Math.round(fb * 2) / 2, Math.round(fb * 10) / 10, rnd];
  for (const c of cands) { const r = phaseFit(c); if (r.score >= fs * 0.985) { fb = c; break; } }
  const pf = phaseFit(fb);
  // Zirkulärer Mittelwert um das Maximum
  let sx = 0, sy = 0;
  for (let d = -8; d <= 8; d++) { const i = (pf.idx + d + B) % B, a = 2 * Math.PI * (pf.idx + d + 0.5) / B; sx += hist[i] * Math.cos(a); sy += hist[i] * Math.sin(a); }
  let ph = Math.atan2(sy, sx) / (2 * Math.PI); if (ph < 0) ph += 1;
  const P = 60 / fb, Lf = fr * 60 / fb;
  const C = (N / 2) / sr2 - 0.5 * H / sr2 + 0.0365 + (opt.lat || 0); // Latenz-Kompensation der Onset-Funktion
  let tb = ph * Lf / fr + C; tb = ((tb % P) + P) % P;
  // Downbeat: Energie-Neuheit pro Schlag, Phase 0..3
  const nb = Math.floor((dur - tb) / P);
  const SH = Math.round(N / 2 / H); // Spektralframes sind um N/2 vorausschauend
  const be = [];
  for (let b = 0; b < nb; b++) {
    const a0 = Math.max(0, Math.floor((tb + b * P) * fr) - SH + 2), a1 = Math.min(nf, Math.floor((tb + (b + 1) * P) * fr) - SH - 2); let l = 0, mm = 0, h = 0;
    for (let i = a0; i < a1; i++) { l += eL[i]; mm += eM[i]; h += eH[i]; }
    const c = Math.max(1, a1 - a0); be.push([Math.log(1e-6 + l / c), Math.log(1e-6 + mm / c), Math.log(1e-6 + h / c)]);
  }
  for (let q = 0; q < 3; q++) { // Stille nicht überbewerten
    const srt = be.map(v => v[q]).sort((a, b) => a - b), fl = (srt[srt.length >> 1] || 0) - 3;
    for (const v of be) v[q] = Math.max(v[q], fl);
  }
  const ds = [0, 0, 0, 0], med4 = a => { const q = a.slice().sort((x, y) => x - y); return (q[1] + q[2]) / 2; };
  for (let b = 4; b + 8 <= nb; b++) {
    let d = 0, acc = 0;
    for (let q = 0; q < 3; q++) {
      const u = [], v = []; for (let j = 0; j < 4; j++) { u.push(be[b + j][q]); v.push(be[b - 4 + j][q]); }
      d += Math.abs(med4(u) - med4(v));
      acc += Math.max(0, be[b][q] - Math.max(be[b - 1][q], be[b + 1][q]));
    }
    ds[b % 4] += d * d + acc;
  }
  let dp = 0; for (let p = 1; p < 4; p++) if (ds[p] > ds[dp]) dp = p;
  let t0 = tb + dp * P; while (t0 - 4 * P >= -0.0005) t0 -= 4 * P;
  const bars = Math.floor((dur - t0) / (4 * P));
  progress(0.82);
  // Key: Chroma über große FFT
  const N2 = 8192, H2 = 4096, chroma = new Float64Array(12);
  const re2 = new Float32Array(N2), im2 = new Float32Array(N2), w2 = hann(N2);
  const pcOf = new Int8Array(N2 / 2).fill(-1);
  for (let k = 1; k < N2 / 2; k++) { const fq = k * sr2 / N2; if (fq < 90 || fq > 2200) continue; const mid = 12 * Math.log2(fq / 440) + 69; pcOf[k] = ((Math.round(mid) % 12) + 12) % 12; }
  const fc = new Float64Array(12), mg = new Float32Array(N2 / 2 + 64);
  const kLo = Math.ceil(90 * N2 / sr2), kHi = Math.min(N2 / 2 - 60, Math.floor(2200 * N2 / sr2));
  for (let o = 0; o + N2 <= m; o += H2) {
    for (let i = 0; i < N2; i++) { re2[i] = x[o + i] * w2[i]; im2[i] = 0; }
    fft(re2, im2); fc.fill(0);
    for (let k = 1; k < kHi + 40; k++) mg[k] = Math.sqrt(re2[k] * re2[k] + im2[k] * im2[k]);
    // Spektral-Whitening: nur tonale Spitzen über dem lokalen Mittel zählen (Kicks/Rauschen fallen raus)
    for (let k = kLo; k < kHi; k++) {
      if (pcOf[k] < 0 || mg[k] < mg[k - 1] || mg[k] < mg[k + 1]) continue;
      const w = Math.max(3, Math.round(k * 0.06)); let a = 0; for (let j = k - w; j <= k + w; j++) a += mg[j]; a /= 2 * w + 1;
      const v = mg[k] - 1.5 * a; if (v > 0) fc[pcOf[k]] += v;
    }
    let nrm = 0; for (const v of fc) nrm += v * v; nrm = Math.sqrt(nrm);
    if (nrm > 1e-3) for (let p = 0; p < 12; p++) chroma[p] += fc[p] / nrm;
  }
  const sc = [];
  for (let r = 0; r < 12; r++) {
    const rot = Array.from({ length: 12 }, (_, i) => chroma[(i + r) % 12]);
    sc.push(corr(rot, KMAJ));
  }
  for (let r = 0; r < 12; r++) { const rot = Array.from({ length: 12 }, (_, i) => chroma[(i + r) % 12]); sc.push(corr(rot, KMIN)); }
  let ki = 0; for (let i = 1; i < 24; i++) if (sc[i] > sc[ki]) ki = i;
  const srt = sc.slice().sort((a, b) => b - a);
  progress(0.92);
  // Energie (Schätzung 1–10) aus Lautheit, Onset-Dichte und Helligkeit
  let sl = 0, sm = 0, sh = 0; for (let i = 0; i < nf; i++) { sl += eL[i]; sm += eM[i]; sh += eH[i]; }
  let od = 0; for (let i = 0; i < nf; i++) od += fluxA[i]; od /= nf;
  const cl = v => Math.max(0, Math.min(1, v));
  const en = 1 + 9 * (0.5 * cl((loud.lufs + 20) / 14) + 0.3 * cl((od - 20) / 60) + 0.2 * cl((sh / (sl + sm + sh + 1e-9)) / 0.12));
  // Wellenform-Daten (8 bit)
  let mE = 1e-12; for (let i = 0; i < nf; i++) mE = Math.max(mE, Math.sqrt(eL[i]), Math.sqrt(eM[i]) * 1.6, Math.sqrt(eH[i]) * 3);
  let mP = 1e-9; for (let i = 0; i < nf; i++) mP = Math.max(mP, pk[i]);
  const q8 = (a, s) => { const o = new Uint8Array(nf); for (let i = 0; i < nf; i++) o[i] = Math.min(255, Math.round(255 * a(i) / s)); return o; };
  const wave = {
    fr, pk: q8(i => pk[i], mP),
    lo: q8(i => Math.sqrt(eL[Math.max(0, i - 4)]), mE), mi: q8(i => Math.sqrt(eM[Math.max(0, i - 4)]) * 1.6, mE), hi: q8(i => Math.sqrt(eH[Math.max(0, i - 4)]) * 3, mE)
  };
  progress(1);
  return {
    dur, bpm: Math.round(fb * 1000) / 1000, t0, key: ki % 12, minor: ki >= 12, keyConf: srt[0] - srt[1],
    lufs: loud.lufs, peak: loud.peak, energy: Math.round(en * 10) / 10, bars, wave
  };
}
if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof module === 'undefined') {
  self.onmessage = e => {
    const { id, chs, sr, opt } = e.data;
    try {
      const r = analyze(chs, sr, opt, p => self.postMessage({ id, progress: p }));
      self.postMessage({ id, result: r });
    } catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
  };
}
if (typeof module !== 'undefined') module.exports = { analyze };
