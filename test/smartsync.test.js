'use strict';
// SmartSync: zwei Geräte (PC und Handy) mit gezielt ausgewählten Playlists abgleichen
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE = path.join(__dirname, '..', 'src', 'core');
const ctx = vm.createContext({ console });
vm.runInContext(fs.readFileSync(path.join(CORE, 'smartsync.js'), 'utf8') + '\nthis.SS = { ssRecords, ssPlan, ssApply, ssRemove, ssMatch, ssRemap, ssBase, ssSummary, ssTok };', ctx);
const SS = ctx.SS;
const J = x => JSON.parse(JSON.stringify(x));

// Abgleich wie ihn die Apps ausführen: Pläne beider Seiten, Übernahme, neuer gemeinsamer Stand
function sync(A, B, sel, base, pick) {
  const LA = SS.ssRecords(A, sel), LB = SS.ssRecords(B, sel), map = SS.ssMatch(A.tracks, LB);
  const RB = new Map([...LB].map(([k, r]) => { const rec = SS.ssRemap(k, r.rec, map), k2 = k[0] === 't' && map[r.rec.id] ? 't:' + map[r.rec.id] : k; return [k2, Object.assign({}, r, { rec, tok: SS.ssTok(rec) })]; }));
  const plan = SS.ssPlan(LA, RB, base);
  for (const k of plan.take) SS.ssApply(A, k, J(RB.get(k).rec), sel);
  for (const k of plan.send) SS.ssApply(B, k, J(LA.get(k).rec), sel);
  for (const k of plan.delLocal) SS.ssRemove(A, k, sel);
  for (const k of plan.delRemote) SS.ssRemove(B, k, sel);
  for (const k of plan.conflicts) { const w = pick ? pick(k) : base ? 'a' : 'b'; /* erster Abgleich: Stand des PCs gilt */ if (w === 'a') SS.ssApply(B, k, J(LA.get(k).rec), sel); else SS.ssApply(A, k, J(RB.get(k).rec), sel); }
  return { plan, base: SS.ssBase(SS.ssRecords(A, sel)) };
}
const tr = (id, file, pls, extra) => Object.assign({ id, file, size: 1000 + file.length, title: file, artist: 'X', bpm: 150, t0: 0.1, key: '8A', folders: pls, added: 1 }, extra || {});
function pc() { return {
  folders: [{ id: 'hs', name: 'Hardstyle Set', kind: 'dj' }, { id: 'old', name: 'Archiv', kind: 'dj' }],
  tracks: [tr('a', 'a.mp3', ['hs'], { path: 'C:/Musik/a.mp3', wave: { pk: [1, 2] } }), tr('b', 'b.mp3', ['hs', 'old']), tr('c', 'c.mp3', ['old'])],
  mixes: [{ id: 'm1', name: 'Hardstyle Set', pl: 'hs', items: [{ u: 'u1', tid: 'a', mult: 1 }, { u: 'u2', tid: 'b', mult: 1 }], trans: [{ key: 'u1>u2', bars: 16, preset: 'my1' }], pod: { intro: 'intro.mp3' } },
          { id: 'm2', name: 'Archiv', pl: 'old', items: [{ u: 'u3', tid: 'c', mult: 1 }], trans: [] }],
  presets: [{ id: 'my1', name: 'Mein Swap' }, { id: 'my2', name: 'Unbenutzt' }], set: { lufs: -9, bpmLo: 140, bpmHi: 220, aPre: 'b-swap', aBars: 16, dj: 'Digital7even', latMs: 40, vdPre: [] } }; }
const phone = () => ({ folders: [], tracks: [], mixes: [], presets: [], set: { lufs: -11, bpmLo: 140, bpmHi: 220 } });

test('Nur ausgewählte Playlists, ohne Podcast und ohne Gerätedaten', () => {
  const R = SS.ssRecords(pc(), ['hs']), keys = [...R.keys()].sort();
  assert.deepStrictEqual(keys, ['f:hs', 'm:m1', 'p:my1', 's:shared', 't:a', 't:b']);
  assert.strictEqual(R.get('m:m1').rec.pod, undefined, 'Podcast darf nicht mit');
  assert.strictEqual(R.get('t:a').rec.path, undefined); assert.strictEqual(R.get('t:a').rec.wave, undefined);
  assert.deepStrictEqual(J(R.get('t:b').rec.pls), ['hs'], 'nicht gesyncte Playlist bleibt privat');
  assert.strictEqual(R.get('s:shared').rec.latMs, undefined, 'Gerätewerte bleiben lokal');
});

test('Erster Abgleich PC → Handy, danach ist alles gleich', () => {
  const A = phone(), B = pc(); const r = sync(A, B, ['hs'], null);
  assert.strictEqual(r.plan.take.length, 5); assert.deepStrictEqual(J(r.plan.conflicts), ['s:shared']); assert.strictEqual(A.mixes.length, 1); assert.strictEqual(A.tracks.length, 2);
  assert.ok(A.tracks.every(t => t.ssLocal && t.ssLocal.needAudio), 'Audio wird nachgeladen');
  assert.strictEqual(A.set.dj, 'Digital7even'); assert.strictEqual(A.set.lufs, -9);
  const again = sync(A, B, ['hs'], r.base); assert.strictEqual(again.plan.send.length + again.plan.take.length + again.plan.conflicts.length, 0);
});

test('Mix am Handy bearbeitet → PC übernimmt, Podcast am PC bleibt', () => {
  const A = phone(), B = pc(); let { base } = sync(A, B, ['hs'], null);
  A.mixes[0].trans[0].bars = 32;
  const r = sync(A, B, ['hs'], base);
  assert.deepStrictEqual(J(r.plan.send), ['m:m1']);
  assert.strictEqual(B.mixes[0].trans[0].bars, 32); assert.deepStrictEqual(J(B.mixes[0].pod), { intro: 'intro.mp3' });
});

test('Neuer Track am Handy kommt mit, Mitgliedschaft in anderen Playlists bleibt', () => {
  const A = phone(), B = pc(); let { base } = sync(A, B, ['hs'], null);
  A.tracks.push(tr('n', 'neu.mp3', ['hs'], { mt: 5 })); A.mixes[0].items.push({ u: 'u9', tid: 'n', mult: 1 });
  A.tracks.find(t => t.id === 'b').folders = []; // b am Handy aus der Playlist genommen
  const r = sync(A, B, ['hs'], base);
  assert.ok(r.plan.send.includes('t:n') && r.plan.send.includes('m:m1'));
  const bN = B.tracks.find(t => t.id === 'n'); assert.ok(bN && bN.folders.includes('hs'));
  assert.deepStrictEqual(J(B.tracks.find(t => t.id === 'b').folders), ['old'], 'Archiv bleibt, Hardstyle Set entfernt');
  assert.ok(B.tracks.find(t => t.id === 'b'), 'nie aus der Bibliothek löschen');
});

test('Gleicher Mix auf beiden Seiten geändert → Rückfrage', () => {
  const A = phone(), B = pc(); let { base } = sync(A, B, ['hs'], null);
  A.mixes[0].name = 'Handy-Fassung'; B.mixes[0].name = 'PC-Fassung';
  const r = sync(A, B, ['hs'], base, () => 'b');
  assert.deepStrictEqual(J(r.plan.conflicts), ['m:m1']); assert.strictEqual(A.mixes[0].name, 'PC-Fassung');
});

test('Gleiche Datei getrennt importiert → eine ID, Mix zeigt auf den vorhandenen Track', () => {
  const A = { folders: [{ id: 'hs', name: 'Hardstyle Set', kind: 'dj' }], tracks: [tr('x1', 'a.mp3', ['hs'])], mixes: [], presets: [], set: {} }, B = pc();
  sync(A, B, ['hs'], null);
  assert.strictEqual(A.tracks.filter(t => t.file === 'a.mp3').length, 1, 'kein Doppel');
  assert.deepStrictEqual(A.mixes[0].items.map(i => i.tid), ['x1', 'b']);
});

test('Mix am Handy gelöscht → am PC gelöscht, Tracks bleiben', () => {
  const A = phone(), B = pc(); let { base } = sync(A, B, ['hs'], null);
  A.mixes.splice(0, 1); const r = sync(A, B, ['hs'], base);
  assert.deepStrictEqual(J(r.plan.delRemote).filter(k => k[0] === 'm'), ['m:m1']); assert.ok(B.presets.some(p => p.id === 'my1'), 'Vorlagen werden nie gelöscht'); assert.ok(!B.mixes.some(m => m.id === 'm1')); assert.strictEqual(B.tracks.length, 3);
});

test('Nicht ausgewählte Playlists bleiben unberührt', () => {
  const A = phone(), B = pc(); sync(A, B, ['hs'], null);
  assert.ok(!A.folders.some(f => f.id === 'old')); assert.ok(!A.tracks.some(t => t.id === 'c')); assert.ok(!A.presets.some(p => p.id === 'my2'));
});
