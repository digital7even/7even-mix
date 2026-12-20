'use strict';
// Ruft die Funktionen des Datenmodells mit festen Eingaben auf. Das Ergebnis wird mit model.json verglichen,
// damit ein Umbau am Kern nichts an Übergängen, Presets oder alten Mixen verändert.
// Läuft im Browser (gebaute App) und in Node (src/core) mit denselben globalen Namen.
function probe() {
  const R = {};
  const vals = [undefined, -1, 0, .05, .3, .5, .75, 1, 1.2];
  R.genLane = LANES.map(l => MODES.filter(m => m.m !== 'man').map(md => vals.map(v => genLane(l.k, v === undefined ? { m: md.m } : { m: md.m, v }))));
  R.builtin = JSON.parse(JSON.stringify(BUILTIN));
  R.builtinHs = JSON.parse(JSON.stringify(BUILTIN_HS));
  const base = { vol: { A: [[0, 1], [.3, .8, .2], [1, 0, .5]], B: [[0, 0], [1, 1]] } };
  R.fromModes = [lanesFromModes({ vol: MD('man'), bass: MD('swap', .4) }, base), lanesFromModes({ vol: MD('man') }), lanesFromModes({})];
  const user = { id: 'u1', name: 'Eigenes', modes: { vol: MD('cf', .6), bass: MD('man') }, lanes: { bass: { A: [[0, .5], [1, 0, .3]], B: [[0, 0], [1, .5]] } }, bars: 32, fx: { echo: { on: true, at: .6, len: .5, fb: .4 }, tail: { len: 8, cv: 'soft' } } };
  R.apply = BUILTIN.concat(BUILTIN_HS, [user, { id: 'leer', name: 'Leer' }]).map(p => { const t = { bars: 16, out: null, in: 0 }; applyPreset(t, p); return t; });
  R.ramp = ['lin', 'smooth', 'steps'].map(sh => [16, 64, 128].map(b => { const f = rampShape(sh, b); return Array.from({ length: 21 }, (_, i) => f(i / 20)); }));
  R.tail = [tailOf(null), tailOf({}), tailOf({ fx: {} }), tailOf({ fx: { tail: { len: -1, cv: 'hard' } } })];
  R.fixTrans = [fixTrans({ lanes: { vol: { A: [[0, 1], [1, 0]], B: [[0, 0], [1, 1]] } } }), fixTrans({ lanes: {}, modes: { vol: MD('cf', 1) }, ramp: { pos: 'out', bars: 8 }, fx: FX0() })];
  const old = { bpm: 150, items: [{ tid: 'a', u: 'x' }, { tid: 'b', u: 'y', mult: 2 }], trans: [{ drops: [{ at: 1, draft: true }, { at: 2, hide: true }] }, {}] };
  const nw = { tempo: { mode: 'track', bpm: 155 }, keylock: false, items: [{ tid: 'c', u: 'z' }], trans: [] };
  fixMix(old); fixMix(nw); R.fixMix = [old, nw];
  return JSON.parse(JSON.stringify(R, (k, v) => v === undefined ? null : v));
}
if (typeof module !== 'undefined') module.exports = probe;
