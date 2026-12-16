'use strict';
// Baut die Oberfläche: fügt Analyse-Worker und Icon ein und legt alles unter src/app/ ab.
const fs = require('fs');
const path = require('path');

const R = path.join(__dirname, '..');
const UI = path.join(R, 'src', 'ui');
const APP = path.join(R, 'src', 'app');

const worker = fs.readFileSync(path.join(UI, 'vendor', 'signalsmith-stretch.js'), 'utf8') + '\n' + fs.readFileSync(path.join(UI, 'analysis.js'), 'utf8');
if (worker.includes('</script')) throw new Error('analysis.js darf kein </script enthalten');
const worklet = fs.readFileSync(path.join(UI, 'worklet.js'), 'utf8');
if (worklet.includes('</script')) throw new Error('worklet.js darf kein </script enthalten');
const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(R, 'assets', 'icon-white-256.png')).toString('base64');
const html = fs.readFileSync(path.join(UI, 'index.src.html'), 'utf8')
  .replace('/*WORKER*/', () => worker)
  .replace('/*WORKLET*/', () => worklet)
  .split('/*ICON*/').join(icon);

fs.rmSync(APP, { recursive: true, force: true });
fs.mkdirSync(path.join(APP, 'fonts'), { recursive: true });
fs.mkdirSync(path.join(APP, 'vendor'), { recursive: true });
fs.writeFileSync(path.join(APP, 'index.html'), html);
for (const f of fs.readdirSync(path.join(R, 'assets', 'fonts'))) fs.copyFileSync(path.join(R, 'assets', 'fonts', f), path.join(APP, 'fonts', f));
fs.copyFileSync(path.join(R, 'assets', 'app-tile.png'), path.join(APP, 'icon.png'));

// MP3-Encoder lokal mitliefern, damit der Export offline funktioniert
const lame = path.join(R, 'node_modules', 'lamejs', 'lame.min.js');
if (fs.existsSync(lame)) fs.copyFileSync(lame, path.join(APP, 'vendor', 'lame.min.js'));
else console.warn('Hinweis: lamejs nicht installiert – MP3-Export lädt den Encoder dann aus dem Netz.');

console.log('Oberfläche gebaut:', path.relative(R, path.join(APP, 'index.html')), (html.length / 1024).toFixed(0) + ' KB');
