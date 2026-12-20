'use strict';
// Reihenfolge (Tonart, Tempo, Energie) und Podcast-Ablauf mit festen Eingaben. Vergleich mit order.json.
// A liefert die Funktionen (Browser: über die Oberfläche, Node: über den Kern).
function probeOrder(A) {
  const r6 = v => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v;
  const deep = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? r6(v) : v));
  const TR = [['a', 150, 9, true, 6], ['b', 152, 4, false, 7], ['c', 155, 2, true, 5], ['d', 78, 2, false, 8], ['e', 160, null, false, 9], ['f', 150.02, 9, false, 4], ['g', 145, 11, true, 3], ['h', 158, 6, true, 7]]
    .map(([id, bpm, key, minor, energy]) => ({ id, bpm, key, minor, energy, t0: 0.1, dur: 200 }));
  const byId = Object.fromEntries(TR.map(t => [t.id, t]));
  const items = TR.map((t, k) => ({ tid: t.id, u: 'u' + k, mult: t.id === 'd' ? 2 : 1 }));
  const R = {};
  R.bpm = items.map(it => r6(A.bpm(it, byId)));
  R.cost = items.map(a => items.map(b => r6(A.cost(a, b, byId))));
  R.arrange = ['tempo', 'key', 'auto', 'x'].map(md => A.arrange(items.slice().reverse(), md, byId).map(it => it.u));
  R.arrange2 = ['auto', 'key'].map(md => A.arrange([items[2], items[0], items[7], items[5]], md, byId).map(it => it.u));
  // Podcast
  const PT = [{ id: 'p1', bpm: 128, t0: 0.2, dur: 180, parts: [{ b: 0, type: 'intro' }, { b: 64, type: 'climax' }, { b: 300, type: 'outro' }] }, { id: 'p2', bpm: 126, t0: 0.4, dur: 210, parts: [{ b: 0, type: 'intro' }, { b: 96, type: 'climax' }, { b: 380, type: 'break' }] }];
  const pById = Object.fromEntries(PT.map(t => [t.id, t]));
  const ln = () => ({ A: [[0, 1], [1, 0]], B: [[0, 0], [1, 1]] }); const lanes = () => ({ vol: ln(), bass: ln(), low: ln(), mid: ln(), high: ln(), filter: ln() });
  const tr = { bars: 16, out: null, in: 0, nudge: 0, ramp: { pos: 'in', bars: 16 }, lanes: lanes(), fx: { echo: { on: false } } };
  const clip = { id: 'v3', at: 50, dur: 6, se: 5.2, vol: 0.9, name: 'Clip' };
  const pods = [
    { intro: { id: 'v1', dur: 10, se: 8.5, name: 'Intro' }, outro: { id: 'v2', dur: 12, se: 10, name: 'Outro' }, clips: [clip] },
    { bed: -20, duck: -10, intro: { id: 'v1', dur: 10, se: 8.5, lead: 4, build: 3, vol: 0.8 }, outro: { id: 'v2', dur: 12, se: 10, fade: 3, shift: -2 }, clips: [clip, Object.assign({}, clip, { at: 200 })] },
    { intro: { id: 'v1', dur: 10, se: 8.5, on: false }, outro: { id: 'v2', dur: 30, se: 28 } },
    {}
  ];
  R.pod = [];
  for (const [k, P] of pods.entries()) for (const on of [true, false]) for (const ep of [false, true]) {
    const m = { tempo: { mode: 'track' }, items: [{ tid: 'p1', u: 'x', mult: 1 }, { tid: 'p2', u: 'y', mult: 1 }], trans: [JSON.parse(JSON.stringify(tr))], pod: P, ep };
    const L = A.layout(m, pById); R.pod.push({ k, on, ep, plan: deep(A.pod(m, L, on)) });
  }
  const pts = [[0, 0.0001], [2, 0.1], [8, 0.1], [14, 1]];
  R.env = [-1, 0, 1, 2, 5, 9, 14, 20].map(T => [r6(A.envAt(pts, T, 1, false)), r6(A.envAt(pts, T, 1, true)), r6(A.envAt([], T, 0.5, false))]);
  R.dbLin = [-60, -16, 0, 6].map(d => r6(A.dbLin(d)));
  return R;
}
