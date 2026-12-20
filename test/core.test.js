'use strict';
// Prüft den gemeinsamen Kern (src/core): Das Datenmodell muss genau die Ergebnisse liefern,
// die vor dem Umbau aus der Oberfläche kamen (test/fixtures/model.json).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE = path.join(__dirname, '..', 'src', 'core');
const load = files => { const ctx = vm.createContext({}); vm.runInContext(files.map(f => fs.readFileSync(path.join(CORE, f), 'utf8')).join('\n'), ctx); return ctx; };

test('Datenmodell liefert dieselben Ergebnisse wie vor dem Umbau', () => {
  const ctx = load(['util.js', 'model.js', 'layout.js']);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'fixtures', 'model-probe.js'), 'utf8').replace(/if \(typeof module[^\n]*/, ''), ctx);
  const got = JSON.parse(vm.runInContext('JSON.stringify(probe())', ctx)); // als JSON übergeben: Objekte aus dem vm-Kontext haben einen anderen Prototyp
  const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'model.json'), 'utf8'));
  for (const k of Object.keys(want)) assert.deepStrictEqual(got[k], want[k], k);
});

test('Zeitlinie, Tempo, Kurven und Vocal-Drops bleiben gleich', () => {
  const ctx = load(['util.js', 'model.js', 'layout.js']);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'fixtures', 'layout-probe.js'), 'utf8'), ctx);
  const got = JSON.parse(vm.runInContext('JSON.stringify(probeLayout((m, byId) => mixLayout(m, id => byId[id])))', ctx));
  const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'layout.json'), 'utf8'));
  for (const k of Object.keys(want)) assert.deepStrictEqual(got[k], want[k], k);
});

test('Kern-Dateien greifen nicht auf Oberfläche oder Zustand zu', () => {
  for (const f of fs.readdirSync(CORE)) {
    const t = fs.readFileSync(path.join(CORE, f), 'utf8').replace(/\/\/[^\n]*/g, '');
    assert.ok(!/\b(document|window|localStorage|NATIVE)\b|\bS\.(set|mixes|tracks|presets|folders)\b/.test(t), f + ' nutzt DOM oder App-Zustand');
  }
});
