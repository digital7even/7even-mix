'use strict';
// Baut die Oberfläche: fügt Analyse-Worker und Icon ein und legt alles unter src/app/ ab.
const fs = require('fs');
const path = require('path');
const I18N = require('./i18n');

const R = path.join(__dirname, '..');
const UI = path.join(R, 'src', 'ui');
const APP = path.join(R, 'src', 'app');

// Rechen-Worker (Analyse, Zeitverzerrung) und Audio-Worklet gehören zum gemeinsamen Kern
const CORE = path.join(R, 'src', 'core');
const vendor = fs.readFileSync(path.join(CORE, 'vendor', 'signalsmith-stretch.js'), 'utf8');
const ana = fs.readFileSync(path.join(CORE, 'analysis.js'), 'utf8');
const worklet = fs.readFileSync(path.join(CORE, 'worklet.js'), 'utf8');
// Gemeinsamer Kern (src/core): reine Logik, die Desktop und Mobil teilen. Wird an /*CORE*/ in den Oberflächen-Code eingefügt.
const CORE_FILES = ['util.js', 'model.js', 'layout.js', 'order.js', 'podcast.js', 'tags.js', 'dsp.js', 'engine.js', 'store.js', 'library.js', 'id3.js', 'tagedit.js', 'smartsync.js'];
const core = CORE_FILES.map(f => { const t = fs.readFileSync(path.join(CORE, f), 'utf8'); if (t.includes('</script')) throw new Error('src/core/' + f + ' darf kein </script enthalten'); return '// ===== src/core/' + f + ' =====\n' + t; }).join('\n');
const src0 = fs.readFileSync(path.join(UI, 'index.src.html'), 'utf8');
if (src0.split('/*CORE*/').length !== 2) throw new Error('index.src.html braucht genau eine Stelle /*CORE*/');
const src = src0.replace('/*CORE*/', () => core);
for (const [n, t] of [['analysis.js', ana], ['worklet.js', worklet]]) if (t.includes('</script')) throw new Error(n + ' darf kein </script enthalten');
const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(R, 'assets', 'icon-white-256.png')).toString('base64');

// Wörterbuch für die englische Oberfläche: Zeilen „Deutsch<TAB>English“, beides so, wie es im Quelltext steht (\n bleibt \n)
const dict = {};
for (const l of fs.readFileSync(path.join(UI, 'lang', 'en.tsv'), 'utf8').split(/\r?\n/)) { if (!l || l.startsWith('#')) continue; const i = l.indexOf('\t'); if (i > 0) dict[l.slice(0, i)] = l.slice(i + 1); }
const missing = new Set();
const en = (t, kind) => I18N.translate(t, kind, dict, missing, x => x.replace(/“/g, '”').replace(/„/g, '“'));
const page = (html, w, wl) => html.replace('/*WORKER*/', () => vendor + '\n' + w).replace('/*WORKLET*/', () => wl).split('/*ICON*/').join(icon);
const html = page(src, ana, worklet);
const SRC_LANG = "const UI_LANG = 'de';";
if (!src.includes(SRC_LANG)) throw new Error('UI_LANG fehlt in index.src.html');
const htmlEn = page(en(src.replace(SRC_LANG, "const UI_LANG = 'en';"), 'html'), en(ana, 'js'), en(worklet, 'js')).replace('<html lang="de">', '<html lang="en">');

fs.rmSync(APP, { recursive: true, force: true });
fs.mkdirSync(path.join(APP, 'fonts'), { recursive: true });
fs.mkdirSync(path.join(APP, 'vendor'), { recursive: true });
// Jede Fassung muss gültiges JavaScript ergeben – eine Übersetzung mit falschem Anführungszeichen legt sonst die ganze Oberfläche lahm
{ const vm = require('vm');
  for (const [name, h] of [['index.html', html], ['index.en.html', htmlEn]]) {
    const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g; let mm, k = 0;
    while ((mm = re.exec(h))) { k++;
      try { new vm.Script(mm[2], { filename: name + ' #' + k }); } catch (e) { console.error(`Fehler: ${name}, Skript ${k}: ${e.message}`); process.exit(1); } }
  } }
fs.writeFileSync(path.join(APP, 'index.html'), html);
fs.writeFileSync(path.join(APP, 'index.en.html'), htmlEn);
for (const f of fs.readdirSync(path.join(R, 'assets', 'fonts'))) fs.copyFileSync(path.join(R, 'assets', 'fonts', f), path.join(APP, 'fonts', f));
fs.copyFileSync(path.join(R, 'assets', 'app-tile.png'), path.join(APP, 'icon.png'));

// MP3-Encoder lokal mitliefern, damit der Export offline funktioniert
const lame = path.join(R, 'node_modules', 'lamejs', 'lame.min.js');
if (fs.existsSync(lame)) fs.copyFileSync(lame, path.join(APP, 'vendor', 'lame.min.js'));
else console.warn('Hinweis: lamejs nicht installiert – MP3-Export lädt den Encoder dann aus dem Netz.');

if (missing.size) console.warn(`Hinweis: ${missing.size} Texte ohne englische Übersetzung (npm run i18n:check zeigt sie)`);
if (process.argv.includes('--missing') || process.argv.includes('--strict')) for (const t of missing) console.log('  ' + t);
// Beim Bauen auf GitHub: fehlende Übersetzungen sind ein Fehler, damit keine halb deutsche englische Oberfläche erscheint
if (process.argv.includes('--strict') && missing.size) { console.error(`Fehler: ${missing.size} Texte ohne englische Übersetzung (src/ui/lang/en.tsv ergänzen)`); process.exit(1); }
console.log('Oberfläche gebaut:', path.relative(R, path.join(APP, 'index.html')), (html.length / 1024).toFixed(0) + ' KB');
