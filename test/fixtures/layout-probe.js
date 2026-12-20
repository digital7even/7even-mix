'use strict';
// Rechnet mit festen Test-Tracks und -Mixen Zeitlinie, Tempo, Kurven und Vocal-Drops durch.
// Das Ergebnis wird mit layout.json verglichen, damit ein Umbau am Kern nichts am Mix verändert.
// L(m, tracks) liefert das Layout eines Mixes (Browser: über die Oberfläche, Node: über den Kern).
function probeLayout(L) {
  const r6 = v => Math.round(v * 1e6) / 1e6;
  const num = v => typeof v === 'number' ? r6(v) : v;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ka = (bpm, t0, dur) => { const R = 100, n = Math.floor(dur * R), a = new Array(n).fill(0).map(() => rnd() * 0.1); for (let t = t0; t < dur; t += 60 / bpm) { const k = Math.round(t * R); for (let o = 0; o < 4 && k + o < n; o++) a[k + o] += 1 - o * 0.2; } return a; };
  const mk = (id, bpm, t0, dur, ex) => Object.assign({ id, bpm, t0, dur, key: 9, minor: true, wave: { ka: ka(bpm, t0, dur), hr: 100 } }, ex || {});
  const TR = [
    mk('a', 150, 0.12, 190, { parts: [{ b: 0, type: 'intro' }, { b: 64, type: 'climax' }, { b: 320, type: 'break' }, { b: 384, type: 'climax' }] }),
    mk('b', 152, 0.31, 200, { key: 4, minor: false }),
    mk('c', 155, 0.05, 185, { gm: [{ b: 0, t: 0.05 }, { b: 200, t: 0.05 + 200 * 60 / 155 }, { b: 400, t: 0.05 + 200 * 60 / 155 + 200 * 60 / 158 }], parts: [{ b: 0, type: 'intro' }, { b: 128, type: 'climax' }] }),
    mk('d', 78, 0.4, 210, { key: 2 }),
    mk('e', 160, 0.2, 175, { key: null })
  ];
  const byId = Object.fromEntries(TR.map(t => [t.id, t]));
  const ln = (A, B) => ({ A, B });
  const lanes = () => ({ vol: ln([[0, 1], [.4, 1], [1, 0, .55]], [[0, 0], [.6, 1, -.55], [1, 1]]), bass: ln([[0, .5], [.5, .5], [.503, 0], [1, 0]], [[0, 0], [.5, 0], [.503, .5], [1, .5]]), low: ln([[0, .5], [1, .5]], [[0, .5], [1, .5]]), mid: ln([[0, .5], [1, .3, .2]], [[0, .5], [1, .5]]), high: ln([[0, .5], [1, .5]], [[0, .5], [1, .5]]), filter: ln([[0, .5], [1, .9, .3]], [[0, .1], [1, .5]]) });
  const tr = (ex) => Object.assign({ bars: 16, out: null, in: 0, nudge: 0, ramp: { pos: 'in', bars: 16 }, lanes: lanes(), fx: { echo: { on: false, at: .75, len: .75, fb: .45 } } }, ex || {});
  const items = ids => ids.map((id, k) => ({ tid: id.replace('*', ''), u: 'u' + k, mult: id.endsWith('*') ? 2 : 1 }));
  const drop = { at: -4, src: 32, len: 8, gain: 1, vf: true, echo: false, vol: { on: true, db: -18, fi: 5, fo: 40, cv: 'lin' }, flt: { on: true, amt: 0.7, fi: 0.5, fo: 1, cv: 'soft' } };
  const M = [
    { tempo: { mode: 'track' }, items: items(['a', 'b', 'c']), trans: [tr(), tr({ bars: 8, ramp: { pos: 'before', bars: 8, shape: 'smooth' } })] },
    { tempo: { mode: 'fixed', bpm: 154 }, items: items(['b', 'a', 'e']), trans: [tr({ out: 256, in: 16, nudge: 12 }), tr({ bars: 32, fx: { echo: { on: true, at: .6, len: .5, fb: .5 }, tail: { len: 8, cv: 'soft' } } })] },
    { tempo: { mode: 'track' }, items: items(['c', 'd*', 'a', 'b']), trans: [tr({ ramp: { pos: 'after', bars: 8, shape: 'steps' } }), tr({ ramp: { pos: 'custom', a: -16, b: 40 }, drops: [drop, Object.assign({}, drop, { at: 20, len: 4, vol: { on: false }, flt: { on: true, amt: 1, fi: 0, fo: 0, cv: 'steep' } })] }), tr({ fx: { echo: { on: false }, tail: { len: -1 } } })] },
    { tempo: { mode: 'track' }, items: items(['a', 'b']), trans: [tr({ out: 10 })] },
    { tempo: { mode: 'track' }, items: items(['a', 'x']), trans: [tr()] }
  ];
  const lanesK = ['vol', 'bass', 'low', 'mid', 'high', 'filter'];
  const out = { mixes: [] };
  for (const m of M) {
    const Lm = L(m, byId), o = { ok: Lm.ok, total: num(Lm.total), Bm: num(Lm.Bm), Pm: num(Lm.Pm), fixed: Lm.fixed };
    if (!Lm.ok) { out.mixes.push(o); continue; }
    o.X = Lm.X.map(x => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, num(v)])));
    o.T = Lm.T.map(e => { const mp = e.map(); const sm = a => Array.from(a).filter((_, k) => k % 40 === 0).map(r6);
      return { i: e.i, mult: e.mult, off: num(e.off), bS: num(e.bS), bE: num(e.bE), S: num(e.S), E: num(e.E), rMin: num(e.rMin), rMax: num(e.rMax), mapT: sm(mp.mapT), mapS: sm(mp.mapS), n: mp.mapT.length,
        tau: [0.3, 0.5, 0.7].map(f => num(e.tauAt(e.S + (e.E - e.S) * f))), rate: [0.1, 0.5, 0.9].map(f => num(e.rateAt(e.S + (e.E - e.S) * f))) }; });
    const ts = Array.from({ length: 60 }, (_, k) => Lm.total * k / 59);
    o.tempo = ts.map(t => num(Lm.tempoAt(Lm.bOfT(t)))); o.bOfT = ts.map(t => num(Lm.bOfT(t))); o.tOfB = ts.map(t => num(Lm.tOfB(Lm.bOfT(t))));
    o.lane = Lm.T.map((_, i) => lanesK.map(k => ts.map(t => num(laneVal(m, Lm, i, k, t)))));
    const DG = dropGeo(m, Lm);
    o.drops = DG.map(g => ({ i: g.i, j: g.j, P0: num(g.P0), P1: num(g.P1), T0: num(g.T0), T1: num(g.T1), bl: num(g.bl), pre: num(g.pre), post: num(g.post) }));
    o.laneD = Lm.T.map((_, i) => ['vol', 'filterHP', 'bass'].map(k => ts.map(t => num(laneValD(m, Lm, i, k, t, DG)))));
    o.segs = Lm.T.map((_, i) => trackSegs(Lm, i, DG).map(s => s.map(num)));
    o.echo = Lm.X.map(x => num(echoTail(Lm, x, { len: .75, fb: .5 })));
    out.mixes.push(o);
  }
  out.grid = TR.map(t => { const g = gridOf(t, 1), g2 = gridOf(t, 2); const c = gridConf(t); return { conf: c && { s: num(c.s), n: c.n, ok: c.ok, few: !!c.few }, unsure: gridUnsure(t), bt: [0, 17.5, 100, 333].map(b => num(g.bt(b))), bAt: [1, 50, 120].map(s => num(g.bAt(s))), bpmAt: [0, 250, 450].map(b => num(g.bpmAt(b))), bt2: num(g2.bt(100)), flex: g.flex }; });
  out.parts = TR.map(t => partsOf(t, 1).concat(partsOf(t, 2)));
  out.compat = TR.map(a => TR.map(b => compat(a, b)));
  out.autoOut = TR.map(t => num(autoOut(gridOf(t), t.dur, 0, 64, t, 1)));
  out.curve = [[[0, 0], [1, 1, .5]], [[0, 1], [.5, .2, -.4], [1, 0]]].map(p => Array.from({ length: 11 }, (_, k) => num(curveVal(p, k / 10))));
  out.duck = Array.from({ length: 21 }, (_, k) => ['lin', 'soft', 'steep'].map(cv => num(duckW(k * 0.1, 0.5, 1.5, 0.2, 0.4, cv))));
  out.db = [0, .01, .2, .5, .7, 1].map(v => [num(dbOf(v)), num(lpF(v)), num(hpF(v))]);
  out.median = [median([3, 1, 2]), median([])];
  out.dropDef = DROP_DEF();
  return JSON.parse(JSON.stringify(out));
}
