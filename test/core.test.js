'use strict';
// Prüft den gemeinsamen Kern (src/core): Das Datenmodell muss genau die Ergebnisse liefern,
// die vor dem Umbau aus der Oberfläche kamen (test/fixtures/model.json).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE = path.join(__dirname, '..', 'src', 'core');
const ALL = ['util.js', 'model.js', 'layout.js', 'order.js', 'podcast.js', 'tags.js', 'dsp.js', 'engine.js', 'store.js', 'library.js', 'id3.js', 'tagedit.js', 'smartsync.js'];
const load = files => { const ctx = vm.createContext({ Blob, TextDecoder, TextEncoder, setTimeout, console }); vm.runInContext(files.map(f => fs.readFileSync(path.join(CORE, f), 'utf8')).join('\n'), ctx); return ctx; };

test('Datenmodell liefert dieselben Ergebnisse wie vor dem Umbau', () => {
  const ctx = load(ALL);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'fixtures', 'model-probe.js'), 'utf8').replace(/if \(typeof module[^\n]*/, ''), ctx);
  const got = JSON.parse(vm.runInContext('JSON.stringify(probe())', ctx)); // als JSON übergeben: Objekte aus dem vm-Kontext haben einen anderen Prototyp
  const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'model.json'), 'utf8'));
  for (const k of Object.keys(want)) assert.deepStrictEqual(got[k], want[k], k);
});

test('Zeitlinie, Tempo, Kurven und Vocal-Drops bleiben gleich', () => {
  const ctx = load(ALL);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'fixtures', 'layout-probe.js'), 'utf8'), ctx);
  const got = JSON.parse(vm.runInContext('JSON.stringify(probeLayout((m, byId) => mixLayout(m, id => byId[id])))', ctx));
  const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'layout.json'), 'utf8'));
  for (const k of Object.keys(want)) assert.deepStrictEqual(got[k], want[k], k);
});

test('Reihenfolge und Podcast-Ablauf bleiben gleich', () => {
  const ctx = load(ALL);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'fixtures', 'order-probe.js'), 'utf8'), ctx);
  const got = JSON.parse(vm.runInContext(`JSON.stringify(probeOrder({
    bpm: (it, b) => makeOrder(id => b[id]).itBpm(it), cost: (a, c, b) => makeOrder(id => b[id]).orderCost(a, c),
    arrange: (it, md, b) => makeOrder(id => b[id]).arrange(it, md), layout: (m, b) => mixLayout(m, id => b[id]),
    pod: planPodcast, envAt, dbLin }))`, ctx));
  const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'order.json'), 'utf8'));
  for (const k of Object.keys(want)) assert.deepStrictEqual(got[k], want[k], k);
});

test('Tags lesen bleibt gleich', async () => {
  const ctx = load(ALL);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'fixtures', 'tags-probe.js'), 'utf8'), ctx);
  const got = JSON.parse(await vm.runInContext('probeTags().then(r => JSON.stringify(r))', ctx));
  const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'tags.json'), 'utf8'));
  for (const k of Object.keys(want)) assert.deepStrictEqual(got[k], want[k], k);
});

test('Klang-Rechnungen bleiben gleich', () => {
  const ctx = load(ALL);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'fixtures', 'dsp-probe.js'), 'utf8'), ctx);
  const got = JSON.parse(vm.runInContext('JSON.stringify(probeDsp())', ctx));
  const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'dsp.json'), 'utf8'));
  for (const k of Object.keys(want)) assert.deepStrictEqual(got[k], want[k], k);
});

test('Audio-Engine: Kurven für den Audio-Thread und CRC bleiben gleich', () => {
  const ctx = load(ALL);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'fixtures', 'engine-probe.js'), 'utf8'), ctx);
  const got = JSON.parse(vm.runInContext('JSON.stringify(probeEngine())', ctx));
  const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'engine.json'), 'utf8'));
  for (const k of Object.keys(want)) assert.deepStrictEqual(got[k], want[k], k);
  assert.strictEqual(want.crc[0], 'cbf43926'); // Prüfwert der CRC-32 für „123456789“
});

test('Sanft-Begrenzer: bis −1 dB unverändert, darüber weich bis höchstens 1', () => {
  const ctx = load(ALL);
  const v = JSON.parse(vm.runInContext('JSON.stringify([0, 0.5, -0.891, 0.95, 1.5, -4, 100].map(softClip))', ctx));
  assert.deepStrictEqual(v.slice(0, 3), [0, 0.5, -0.891]);
  for (const x of v.slice(3)) assert.ok(Math.abs(x) > 0.891 && Math.abs(x) <= 1);
});

test('Datenbank: läuft ohne IndexedDB im Arbeitsspeicher und meldet Änderungen', async () => {
  const ctx = load(ALL);
  const r = JSON.parse(await vm.runInContext(`(async () => {
    let n = 0; const db = makeStore(() => n++); await db.open();
    const t = { id: 't1', title: 'A' }; await db.put('tracks', t); const c1 = n;
    await db.put('tracks', { id: 't2' }, true); const c2 = n;
    await db.put('kv', { id: 'mixes', v: [] }); await db.put('kv', { id: 'ui', v: 1 }); const c3 = n;
    const all = (await db.all('tracks')).map(x => x.id), got = await db.get('tracks', 't1');
    await db.del('tracks', 't1'); const c4 = n; db.close();
    return JSON.stringify({ c: [c1, c2, c3, c4], all, title: got.title, mt: typeof t.mt, left: (await db.all('tracks')).map(x => x.id), miss: await db.get('blobs', 'x') === undefined });
  })()`, ctx));
  assert.deepStrictEqual(r, { c: [1, 1, 2, 3], all: ['t1', 't2'], title: 'A', mt: 'number', left: ['t2'], miss: true });
});

test('Analyse-Ergebnis wird je nach Art vollständig, nur Abschnitte oder nur Wellenform übernommen', () => {
  const ctx = load(ALL);
  const r = JSON.parse(vm.runInContext(`(() => {
    const res = { parts: [1], partsCheck: true, dur: 200, bpm: 150, t0: .1, gm: null, sec: [2], key: 9, minor: true, keyConf: .8, lufs: -9, peak: -.3, energy: 7, wave: { w: 1 } };
    const full = applyAnalysis({ id: 'a', gridOk: true }, res, 'full', 44100, 2);
    const parts = applyAnalysis({ id: 'b', bpm: 140 }, res, 'parts');
    const wave = applyAnalysis({ id: 'c', bpm: 140 }, res, 'wave');
    return JSON.stringify({ full, parts, wave, opt: [analysisOpts({ bpmLo: 140, bpmHi: 0 }, { bpm: 150, t0: .2, gm: null }, true), analysisOpts({ bpmLo: 100, bpmHi: 180 }, {}, false)] });
  })()`, ctx));
  assert.deepStrictEqual(r.full, { id: 'a', gridOk: true, av: 9, parts: [1], partsCheck: true, partsOk: false, dur: 200, bpm: 150, bpmA: 150, t0: .1, t0A: .1, gm: null, gmA: null, sec: [2], key: 9, minor: true, keyConf: .8, lufs: -9, peak: -.3, energy: 7, wave: { w: 1 }, sr: 44100, ch: 2, status: 'fertig' });
  assert.deepStrictEqual(r.parts, { id: 'b', bpm: 140, av: 9, parts: [1], partsCheck: true, wave: { w: 1 } });
  assert.deepStrictEqual(r.wave, { id: 'c', bpm: 140, wave: { w: 1 } });
  assert.deepStrictEqual(r.opt, [{ bpmLo: 140, bpmHi: 280, grid: { bpm: 150, t0: .2, gm: null } }, { bpmLo: 100, bpmHi: 180, grid: null }]);
});

test('Kern-Dateien greifen nicht auf Oberfläche oder Zustand zu', () => {
  for (const f of ALL) { // Analyse-Worker und Worklet laufen in eigenen Threads und prüfen ihre Umgebung selbst
    const t = fs.readFileSync(path.join(CORE, f), 'utf8').replace(/\/\/[^\n]*/g, '');
    assert.ok(!/\b(document|window|localStorage|NATIVE)\b|\bS\.(set|mixes|tracks|presets|folders)\b/.test(t), f + ' nutzt DOM oder App-Zustand');
  }
});

test('ID3-Tag mit Kapiteln wird von der eigenen Tag-Erkennung gelesen', async () => {
  const ctx = load(ALL);
  const out = await vm.runInContext(`(async () => { const tag = id3Tag({ title: 'Mix Ä', artist: 'DJ Ü', album: 'A', genre: 'Hardstyle', year: '2026', comment: 'Liste',
    chapters: tagChaptersOf({ list: [{ at: 0, artist: 'X', title: 'Eins' }, { at: 30, artist: '', title: 'Zwei' }], dur: 60 }) });
    const r = await readTags(new Blob([tag, new Uint8Array(4096)])); const txt = new TextDecoder('latin1').decode(tag);
    return JSON.stringify({ title: r.title, artist: r.artist, chap: (txt.match(/CHAP/g) || []).length, toc: txt.includes('CTOC') }); })()`, ctx);
  assert.deepStrictEqual(JSON.parse(out), { title: 'Mix Ä', artist: 'DJ Ü', chap: 2, toc: true });
});

