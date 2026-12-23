'use strict';
// SmartSync: zwei Geräte (PC und Handy) mit gezielt ausgewählten Playlists abgleichen
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE = path.join(__dirname, '..', 'src', 'core');
const ctx = vm.createContext({ console });
vm.runInContext(fs.readFileSync(path.join(CORE, 'smartsync.js'), 'utf8') + '\nthis.SS = { ssRecords, ssPlan, ssApply, ssRemove, ssAdopt, ssFromList, ssPrepare, ssBase, ssSummary, ssTok };', ctx);
const SS = ctx.SS;
const J = x => JSON.parse(JSON.stringify(x));

// Abgleich wie ihn das Handy (A) mit dem PC (B) ausführt: Datensätze des PCs holen, planen, übernehmen, Änderungen an den PC schicken
function sync(A, B, sel, base, pick) {
  const list = [...SS.ssRecords(B, sel)].map(([k, r]) => [k, J(r.rec), r.mt]);
  const { L, R, plan } = SS.ssPrepare(A, list, base, sel);
  for (const k of plan.take) SS.ssApply(A, k, J(R.get(k).rec), sel);
  for (const k of plan.delLocal) SS.ssRemove(A, k, sel);
  const put = [], del = plan.delRemote.slice();
  for (const k of plan.send) put.push([k, J(L.get(k).rec)]);
  for (const k of plan.conflicts) { const w = pick ? pick(k) : 'b'; if (w === 'a') put.push([k, J(L.get(k).rec)]); else SS.ssApply(A, k, J(R.get(k).rec), sel); }
  for (const [k, rec] of put) SS.ssApply(B, k, rec, sel); for (const k of del) SS.ssRemove(B, k, sel); /* am PC */
  const baseA = SS.ssBase(SS.ssRecords(A, sel)), baseB = SS.ssBase(SS.ssRecords(B, sel));
  assert.deepStrictEqual(J(baseA), J(baseB), 'nach dem Abgleich sind beide Seiten gleich');
  return { plan, base: baseA };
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
  assert.strictEqual(r.plan.take.length, 6, 'erster Abgleich: auch die Einstellungen kommen vom PC'); assert.deepStrictEqual(J(r.plan.conflicts), []); assert.strictEqual(A.mixes.length, 1); assert.strictEqual(A.tracks.length, 2);
  assert.ok(A.tracks.every(t => t.ssLocal && t.ssLocal.needAudio), 'Audio wird nachgeladen');
  assert.strictEqual(A.set.dj, 'Digital7even'); assert.strictEqual(A.set.lufs, -9);
  const A2 = phone(); A2.set.dj = 'Nur am Handy'; const B2 = pc(); delete B2.set.dj; sync(A2, B2, ['hs'], null);
  assert.strictEqual(B2.set.dj, 'Nur am Handy', 'erster Abgleich: was nur am Handy gesetzt ist, bleibt und geht an den PC');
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
  assert.strictEqual(B.tracks.filter(t => t.file === 'a.mp3').length, 1, 'auch am PC kein Doppel');
  assert.deepStrictEqual(A.tracks.map(t => t.id).sort(), ['a', 'b'], 'Handy übernimmt die IDs des PCs');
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

test('Podcasts gehen nie mit', () => {
  const B = pc(); B.folders.push({ id: 'ep', name: 'Folge 1', kind: 'episode' }); B.tracks[0].folders.push('ep'); B.mixes.push({ id: 'm9', name: 'Folge 1', pl: 'ep', ep: true, items: [{ u: 'p1', tid: 'a', mult: 1 }], trans: [] });
  B.mixes.push({ id: 'm8', name: 'Ep im Set', pl: 'hs', ep: true, items: [], trans: [] });
  const keys = [...SS.ssRecords(B, ['hs', 'ep']).keys()];
  assert.ok(!keys.includes('f:ep') && !keys.includes('m:m9') && !keys.includes('m:m8'));
});

test('Zweiter Abgleich ohne Änderungen überträgt nichts, auch nicht nach einer Änderung in beide Richtungen', () => {
  const A = phone(), B = pc(); let { base } = sync(A, B, ['hs'], null);
  A.set.dj = 'Neu'; A.set.mt = 1; base = sync(A, B, ['hs'], base).base; assert.strictEqual(B.set.dj, 'Neu');
  const r = sync(A, B, ['hs'], base); assert.strictEqual(r.plan.send.length + r.plan.take.length + r.plan.conflicts.length, 0);
});
