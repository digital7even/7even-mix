'use strict';
// Prüft den gemeinsamen Kern (src/core): Das Datenmodell muss genau die Ergebnisse liefern,
// die vor dem Umbau aus der Oberfläche kamen (test/fixtures/model.json).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE = path.join(__dirname, '..', 'src', 'core');
const ALL = ['util.js', 'model.js', 'layout.js', 'order.js', 'podcast.js', 'tags.js', 'dsp.js'];
const load = files => { const ctx = vm.createContext({ Blob, TextDecoder, TextEncoder }); vm.runInContext(files.map(f => fs.readFileSync(path.join(CORE, f), 'utf8')).join('\n'), ctx); return ctx; };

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

test('Kern-Dateien greifen nicht auf Oberfläche oder Zustand zu', () => {
  for (const f of ALL) { // Analyse-Worker und Worklet laufen in eigenen Threads und prüfen ihre Umgebung selbst
    const t = fs.readFileSync(path.join(CORE, f), 'utf8').replace(/\/\/[^\n]*/g, '');
    assert.ok(!/\b(document|window|localStorage|NATIVE)\b|\bS\.(set|mixes|tracks|presets|folders)\b/.test(t), f + ' nutzt DOM oder App-Zustand');
  }
});
