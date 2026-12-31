'use strict';
// 7evenMIX – Hauptprozess (Fenster, Dateizugriff, Speichern-Dialoge, Updates)
const { app, BrowserWindow, ipcMain, dialog, protocol, net, shell, Menu, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, 'app');
const AUDIO_EXT = /\.(mp3|wav|flac|aiff?|m4a|aac|ogg|opus)$/i;

// Sprache der Oberfläche: beim ersten Start oder in den Einstellungen gewählt, gilt ab dem nächsten Start
const langFile = () => path.join(app.getPath('userData'), 'lang.json');
let LANG = null; // null = noch nicht gewählt
function langLoad() { try { const v = JSON.parse(fs.readFileSync(langFile(), 'utf8')).lang; LANG = v === 'en' || v === 'de' ? v : null; } catch { LANG = null; } }
langLoad();
const EN_MAIN = require('./lang-main');
const T = s => (LANG === 'en' && EN_MAIN[s]) || s;

// Eigenes Schema: feste Herkunft für IndexedDB, Worker und fetch
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

// AppImage unter neueren Ubuntu-Versionen: Chromiums SUID-Sandbox ist dort nicht einrichtbar
if (process.platform === 'linux' && process.env.APPIMAGE) app.commandLine.appendSwitch('no-sandbox');

if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
let closeSync = false, closeOk = false, closing = false;
function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#0e0e0e',
    title: '7evenMIX',
    icon: path.join(ROOT, 'icon.png'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false // minimiert oder verdeckt weiterrechnen: sonst werden die nächsten Tracks zu spät vorbereitet
    }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); }); // immer maximiert starten
  // Beim Schließen erst noch synchronisieren, wenn die Oberfläche das wünscht (Einstellung „Beim Beenden“ o. ä.)
  win.on('close', e => {
    if (closeOk || !closeSync) return;
    e.preventDefault(); if (closing) return; closing = true;
    win.webContents.send('closing');
    armClose();
  });
  // Links nach außen im Standardbrowser öffnen, nie im App-Fenster
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) {
      e.preventDefault();
      if (/^https:\/\//.test(url)) shell.openExternal(url);
    }
  });
  win.loadURL('app://7evenmix/index.html');
}

app.on('second-instance', () => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});


/* ---------- Freischalt-Keys (Funktionen freischalten) ----------
   Ein Key ist „7MIX-“ + Inhalt + „.“ + Signatur (Ed25519). Die App kennt nur den öffentlichen Schlüssel:
   sie kann Keys prüfen, aber keine erzeugen. Gesperrte Key-Nummern stehen in docs/revoked.json im Repo. */
const crypto = require('crypto');
const LIC_PUB = crypto.createPublicKey({ key: Buffer.from('MCowBQYDK2VwAyEAMcY5lRn50hpr/Cv+bukKoOu0ptfOBAwZAYVITZJDuhY=', 'base64'), format: 'der', type: 'spki' });
const REV_URL = 'https://raw.githubusercontent.com/digital7even/7even-mix/main/docs/revoked.json';
const revFile = () => path.join(app.getPath('userData'), 'revoked.json');
let REVOKED = null;
function revLoad() { if (REVOKED) return REVOKED; try { REVOKED = new Set(JSON.parse(fs.readFileSync(revFile(), 'utf8')).revoked || []); } catch { REVOKED = new Set(); } return REVOKED; }
async function revRefresh() {
  try { const r = await net.fetch(REV_URL + '?t=' + Date.now(), { headers: { 'User-Agent': '7evenMIX' } }); if (!r.ok) return; const j = await r.json(); if (!Array.isArray(j.revoked)) return; REVOKED = new Set(j.revoked.map(String)); fs.writeFileSync(revFile(), JSON.stringify({ revoked: [...REVOKED] })); } catch { }
}
const b64u = s => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
function licCheck(key) {
  const k = String(key || '').replace(/\s+/g, '');
  const m = /^7MIX-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(k); if (!m) return { ok: false, reason: 'format' };
  const body = b64u(m[1]), sig = b64u(m[2]);
  let good = false; try { good = sig.length === 64 && crypto.verify(null, body, LIC_PUB, sig); } catch { }
  if (!good) return { ok: false, reason: 'sig' };
  let d; try { d = JSON.parse(body.toString('utf8')); } catch { return { ok: false, reason: 'format' }; }
  if (revLoad().has(String(d.i))) return { ok: false, reason: 'revoked', data: d };
  if (d.x && new Date(d.x + 'T23:59:59') < new Date()) return { ok: false, reason: 'expired', data: d };
  return { ok: true, data: d };
}
ipcMain.handle('lic-check', async (_e, key, fresh) => { if (fresh) await revRefresh(); return licCheck(key); });

let SSM = null;
app.whenReady().then(() => {
  revRefresh(); // Sperrliste still im Hintergrund aktualisieren
  Menu.setApplicationMenu(null);
  // Namen der Audio-Ausgabegeräte für die Einstellungen freigeben (kein Mikrofonzugriff)
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => perm === 'media' || perm === 'speaker-selection');
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb, details) => cb(perm === 'speaker-selection' || (perm === 'media' && details && details.mediaTypes && !details.mediaTypes.length)));
  protocol.handle('app', req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') p = '/index.html';
    if (p === '/index.html' && LANG === 'en') p = '/index.en.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return new Response('Nicht erlaubt', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
  // SmartSync: direkter Abgleich mit dem Handy im selben WLAN
  try { SSM = require('./smartsync-main')({ ipcMain, safeStorage: require('electron').safeStorage, dataDir: app.getPath('userData'), musicDir: app.getPath('music'), getWin: () => win, log: (k, m) => mlog(k, m), version: app.getVersion() }); } catch (e) { mlog('SmartSync', e.message); }
  setTimeout(() => checkUpdate(false), 4000);
  setInterval(() => checkUpdate(false), 4 * 3600 * 1000);
});
app.on('window-all-closed', () => app.quit());
ipcMain.handle('close-sync', (_e, on) => { closeSync = !!on; return true; });
// Neustart (z. B. nach Wechsel der Audio-Engine) – läuft über das normale Schließen, damit „Beim Beenden“-Sync greift
ipcMain.handle('relaunch', () => { app.relaunch(process.env.APPIMAGE ? { execPath: process.env.APPIMAGE } : undefined); if (win && !win.isDestroyed()) win.close(); else app.quit(); return true; });
// Spätestens 45 s nach dem letzten Lebenszeichen der Oberfläche trotzdem schließen (z. B. wenn sie hängt); laufende Uploads melden sich regelmäßig
let closeTimer = null;
function armClose() { clearTimeout(closeTimer); closeTimer = setTimeout(() => { closeOk = true; if (win && !win.isDestroyed()) win.close(); }, 45000); }
ipcMain.handle('close-keep', () => { if (closing && !closeOk) armClose(); return true; });
ipcMain.handle('close-now', () => { closeOk = true; if (win && !win.isDestroyed()) win.close(); return true; });

/* ---------- Dateizugriff für die Oberfläche ---------- */
ipcMain.handle('app-version', () => app.getVersion());
ipcMain.handle('lang-get', () => LANG);
ipcMain.handle('lang-set', (_e, v) => { if (v !== 'de' && v !== 'en') return false; try { fs.writeFileSync(langFile(), JSON.stringify({ lang: v })); return true; } catch { return false; } });

ipcMain.handle('read-file', async (_e, p) => {
  if (typeof p !== 'string' || !AUDIO_EXT.test(p)) throw new Error(T('Kein unterstütztes Audioformat'));
  return fs.promises.readFile(p);
});

// Tags direkt hier im Hintergrundprozess schreiben: die Datei wandert nicht mehr komplett zum Fenster und zurück
let TAGW = null;
function tagWriter() {
  if (TAGW) return TAGW; const vm = require('vm'), ctx = vm.createContext({ TextEncoder, TextDecoder, Uint8Array });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'core', 'tagedit.js'), 'utf8') + '\nthis.tagWrite = tagWrite;', ctx); return (TAGW = ctx.tagWrite);
}
// Ersetzen mit Wiederholung: Windows sperrt Dateien, die ein Player oder Virenscanner gerade offen hat
async function replaceFile(tmp, p) {
  for (let i = 0; ; i++) {
    try { await fs.promises.rename(tmp, p); return; }
    catch (e) { if (!['EBUSY', 'EPERM', 'EACCES'].includes(e.code) || i >= 7) throw e; await new Promise(r => setTimeout(r, 250 * (i + 1))); }
  }
}
ipcMain.handle('tag-file', async (_e, p, fields, pic) => {
  if (typeof p !== 'string' || !AUDIO_EXT.test(p) || !fs.existsSync(p)) return { res: 'none' };
  const d = new Uint8Array(await fs.promises.readFile(p)), out = tagWriter()(d, fields || {}, pic === undefined ? undefined : pic && { mime: String(pic.mime || 'image/jpeg'), data: new Uint8Array(pic.data) });
  if (!out) return { res: 'fmt' };
  const tmp = path.join(path.dirname(p), '.' + path.basename(p) + '.7evenmix-' + process.pid + '.tmp');
  try { await fs.promises.writeFile(tmp, out); await replaceFile(tmp, p); }
  catch (e) { try { await fs.promises.rm(tmp, { force: true }); } catch { } return { res: ['EBUSY', 'EPERM', 'EACCES'].includes(e.code) ? 'locked' : e.code === 'ENOSPC' ? 'full' : 'err', msg: e.message }; }
  return { res: 'ok' };
});

// Tags bearbeiten: neue Fassung einer vorhandenen Audiodatei schreiben. Erst eine Kopie daneben, dann ersetzen –
// bricht das Schreiben ab, bleibt das Original unberührt.
ipcMain.handle('write-audio', async (_e, p, data) => {
  if (typeof p !== 'string' || !AUDIO_EXT.test(p) || !fs.existsSync(p)) throw new Error(T('Datei nicht gefunden.'));
  const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength); if (buf.length < 1024) throw new Error(T('Datei nicht gefunden.'));
  const tmp = path.join(path.dirname(p), '.' + path.basename(p) + '.7evenmix-' + process.pid + '.tmp');
  try { await fs.promises.writeFile(tmp, buf); await replaceFile(tmp, p); } catch (e) { try { await fs.promises.rm(tmp, { force: true }); } catch { } throw e; }
  return true;
});

// Größe und Änderungszeit einer Audiodatei – Teil des Fingerabdrucks im Zwischenspeicher (ersetzte Datei → neu berechnen)
ipcMain.handle('file-stat', async (_e, p) => {
  if (typeof p !== 'string' || !AUDIO_EXT.test(p)) return null;
  try { const s = await fs.promises.stat(p); return { size: s.size, mtime: Math.round(s.mtimeMs) }; } catch { return null; }
});

/* ---------- Zwischenspeicher für fertig berechnete Tracks (Tempo und Keylock) ----------
   Ein Eintrag je Fingerabdruck (aus Datei, Beatgrid, Tempoverlauf, Keylock und Verfahren). Ändert sich etwas davon,
   entsteht ein neuer Fingerabdruck; alte Einträge werden nie mehr gelesen und beim Aufräumen entfernt (zuletzt benutzte bleiben). */
const WC_MAX = 2 * 1024 ** 3;
const wcDir = () => path.join(app.getPath('userData'), 'render-cache');
const wcFile = k => { if (typeof k !== 'string' || !/^[0-9a-f]{16,64}$/.test(k)) throw new Error(T('Ungültiger Pfad')); return path.join(wcDir(), k + '.pcm'); };
async function wcList() {
  let names = []; try { names = await fs.promises.readdir(wcDir()); } catch { return []; }
  const out = [];
  for (const n of names) { if (!n.endsWith('.pcm')) continue; try { const s = await fs.promises.stat(path.join(wcDir(), n)); out.push({ p: path.join(wcDir(), n), size: s.size, t: s.mtimeMs }); } catch { } }
  return out;
}
async function wcPrune() {
  const l = (await wcList()).sort((a, b) => a.t - b.t); let sum = l.reduce((a, x) => a + x.size, 0);
  for (const x of l) { if (sum <= WC_MAX * 0.9) break; try { await fs.promises.rm(x.p, { force: true }); sum -= x.size; } catch { } }
}
ipcMain.handle('wcache', async (_e, op, key, data) => {
  if (op === 'get') {
    const f = wcFile(key); try { const b = await fs.promises.readFile(f); const now = new Date(); fs.promises.utimes(f, now, now).catch(() => { }); return b; } catch { return null; }
  }
  if (op === 'put') {
    if (!(data instanceof Uint8Array) || data.length > WC_MAX / 4) return false;
    const f = wcFile(key), tmp = f + '.tmp';
    try { await fs.promises.mkdir(wcDir(), { recursive: true }); await fs.promises.writeFile(tmp, data); await fs.promises.rename(tmp, f); } catch (e) { try { fs.rmSync(tmp, { force: true }); } catch { } return false; }
    wcPrune().catch(() => { }); return true;
  }
  if (op === 'stat') { const l = await wcList(); return { files: l.length, bytes: l.reduce((a, x) => a + x.size, 0), max: WC_MAX }; }
  if (op === 'clear') { try { await fs.promises.rm(wcDir(), { recursive: true, force: true }); } catch { } return true; }
  return null;
});

ipcMain.handle('show-in-folder', (_e, p) => { if (typeof p !== 'string' || !fs.existsSync(p)) return false; shell.showItemInFolder(p); return true; });

const FILTERS = {
  mp3: [{ name: T('MP3-Audio'), extensions: ['mp3'] }],
  wav: [{ name: T('WAV-Audio'), extensions: ['wav'] }],
  txt: [{ name: T('Textdatei'), extensions: ['txt'] }],
  json: [{ name: T('JSON-Datei'), extensions: ['json'] }]
};
const safeName = n => String(n || 'Datei').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').slice(0, 180);

const streams = new Map();
let nextId = 1;

// Fester Speicherordner aus den Einstellungen: ohne Dialog speichern, vorhandene Dateien nie überschreiben
function freePath(dir, name) {
  const ext = path.extname(name), base = name.slice(0, name.length - ext.length); let p = path.join(dir, name), n = 2;
  while (fs.existsSync(p)) p = path.join(dir, `${base} (${n++})${ext}`);
  return p;
}
const okDir = d => typeof d === 'string' && d && fs.existsSync(d) && fs.statSync(d).isDirectory();
ipcMain.handle('pick-folder', async (_e, cur, title) => {
  const r = await dialog.showOpenDialog(win, { title: typeof title === 'string' && title ? title : T('Speicherort für Mixe wählen'), defaultPath: okDir(cur) ? cur : app.getPath('music'), properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths.length ? null : r.filePaths[0];
});
ipcMain.handle('save-open', async (_e, name, kind, dir) => {
  let file;
  if (okDir(dir)) file = freePath(dir, safeName(name));
  else {
    const r = await dialog.showSaveDialog(win, { title: T('Mix speichern'), defaultPath: path.join(app.getPath('music'), safeName(name)), filters: FILTERS[kind] || [] });
    if (r.canceled || !r.filePath) return null; file = r.filePath;
  }
  const id = nextId++;
  streams.set(id, { fd: fs.openSync(file, 'w'), path: file });
  return { id, path: file };
});

ipcMain.handle('save-write', (_e, id, data) => {
  const s = streams.get(id);
  if (!s) throw new Error(T('Datei ist nicht geöffnet'));
  const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  let off = 0;
  while (off < buf.length) off += fs.writeSync(s.fd, buf, off, buf.length - off);
});

ipcMain.handle('save-close', (_e, id) => {
  const s = streams.get(id);
  if (s) { fs.closeSync(s.fd); streams.delete(id); }
});

ipcMain.handle('save-abort', (_e, id) => {
  const s = streams.get(id);
  if (!s) return;
  try { fs.closeSync(s.fd); fs.unlinkSync(s.path); } catch { /* bereits weg */ }
  streams.delete(id);
});

ipcMain.handle('save-file', async (_e, name, data, dir) => {
  const ext = path.extname(name).slice(1).toLowerCase(); let file;
  if (okDir(dir)) file = freePath(dir, safeName(name));
  else {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), safeName(name)), filters: FILTERS[ext] || [] });
    if (r.canceled || !r.filePath) return null; file = r.filePath;
  }
  await fs.promises.writeFile(file, Buffer.from(data.buffer, data.byteOffset, data.byteLength));
  return file;
});

/* ---------- Updates über GitHub-Releases ----------
   Installer (Windows) und AppImage/deb (Linux): electron-updater lädt herunter und installiert.
   Portable Windows-Version: neue Datei wird neben die alte geladen und von dort gestartet.
   Die Bibliothek liegt im Benutzerprofil und bleibt bei jedem Update erhalten. */
const REPO = 'digital7even/7even-mix';
const PORTABLE = process.env.PORTABLE_EXECUTABLE_FILE || '';
let updater = null, upd = { state: 'idle' }, portableFile = null;
// Beta-Kanal: nur mit gültigem Key, der „beta“ freischaltet – dann kommen auch Vorabversionen (Pre-Releases)
let BETA = false;
function send(s) { upd = Object.assign({}, upd, s); if (win && !win.isDestroyed()) win.webContents.send('update', upd); }
function getUpdater() {
  if (updater || !app.isPackaged || PORTABLE) return updater;
  if (process.platform === 'linux' && !process.env.APPIMAGE && !fs.existsSync(path.join(process.resourcesPath, 'package-type'))) return null;
  try { updater = require('electron-updater').autoUpdater; } catch { return null; }
  updater.autoDownload = false; updater.autoInstallOnAppQuit = true; updater.allowPrerelease = BETA;
  updater.on('update-available', i => send({ state: 'available', version: i.version }));

  updater.on('download-progress', p => send({ state: 'downloading', percent: Math.round(p.percent) }));
  updater.on('update-downloaded', () => { send({ state: 'installing' }); closeOk = true; setTimeout(() => updater.quitAndInstall(true, true), 1200); });
  // Fehler nur melden, wenn gerade geladen/installiert wird – eine stille Prüfung soll nicht stören
  updater.on('error', e => { mlog('Update-Fehler', e && e.stack || e); if (upd.state === 'downloading' || upd.state === 'installing') send({ state: 'error', error: String(e && e.message || e).slice(0, 300) }); });
  return updater;
}
const ghHeaders = { 'User-Agent': '7evenMIX', Accept: 'application/vnd.github+json' };
const newer = (a, b) => { const x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; };
async function releases() {
  const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases?per_page=20`, { headers: ghHeaders });
  if (!r.ok) throw new Error(T('GitHub antwortet nicht') + ' (' + r.status + ')');
  return (await r.json()).filter(x => !x.draft && (BETA || !x.prerelease)).map(x => ({ version: x.tag_name.replace(/^v/, ''), pre: !!x.prerelease, name: x.name, notes: x.body || '', date: x.published_at, url: x.html_url, assets: x.assets.map(a => ({ name: a.name, url: a.browser_download_url, size: a.size })) }));
}
async function checkUpdate(manual) {
  if (!app.isPackaged) { if (manual) send({ state: 'none' }); return upd; }
  if (upd.state === 'downloading' || upd.state === 'installing') return upd;
  send({ state: 'checking' });
  try {
    const list = await releases(), latest = list[0];
    if (!latest || !newer(latest.version, app.getVersion())) { send({ state: 'none', latest: latest && latest.version }); return upd; }
    send({ state: 'available', version: latest.version, url: latest.url, pre: latest.pre });
    const u = getUpdater(); if (u) u.checkForUpdates().catch(() => {});
  } catch (e) { send({ state: manual ? 'error' : 'idle', error: String(e.message || e) }); }
  return upd;
}
async function downloadPortable() {
  const rel = (await releases())[0], a = rel && rel.assets.find(x => /-portable\.exe$/i.test(x.name));
  if (!a) throw new Error(T('Keine portable Version im neuesten Release gefunden'));
  const dest = path.join(path.dirname(PORTABLE), a.name), tmp = dest + '.download';
  const r = await net.fetch(a.url); if (!r.ok || !r.body) throw new Error(T('Download fehlgeschlagen') + ' (' + r.status + ')');
  const total = +r.headers.get('content-length') || a.size || 0, out = fs.createWriteStream(tmp), rd = r.body.getReader(); let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; if (!out.write(Buffer.from(value))) await new Promise(res => out.once('drain', res)); if (total) send({ state: 'downloading', percent: Math.round(got / total * 100) }); }
  await new Promise(res => out.end(res)); fs.renameSync(tmp, dest); portableFile = dest;
  send({ state: 'installing', portable: dest });
  setTimeout(() => { require('child_process').spawn(dest, [], { detached: true, stdio: 'ignore' }).unref(); closeOk = true; app.quit(); }, 1500);
}
ipcMain.handle('update-state', () => upd);
ipcMain.handle('update-check', () => checkUpdate(true));
ipcMain.handle('update-channel', (_e, keys) => {
  const on = (Array.isArray(keys) ? keys : []).some(k => { const r = licCheck(k); return r.ok && r.data && Array.isArray(r.data.f) && r.data.f.includes('beta'); });
  if (on !== BETA) { BETA = on; if (updater) updater.allowPrerelease = on; mlog('Update-Kanal', on ? 'Beta' : 'Stabil'); if (upd.state !== 'downloading' && upd.state !== 'installing') checkUpdate(false); }
  return BETA;
});
ipcMain.handle('update-releases', () => releases());
ipcMain.handle('update-install', async () => {
  try {
    if (PORTABLE) return await downloadPortable();
    const u = getUpdater();
    if (!u) { if (upd.url) shell.openExternal(upd.url); return; }
    send({ state: 'downloading', percent: 0 });
    await u.checkForUpdates(); await u.downloadUpdate();
  } catch (e) { send({ state: 'error', error: String(e.message || e).slice(0, 300) }); }
});
/* ---------- Fehlerbericht: Systemdaten ----------
   Sammelt Hardware, Betriebssystem, Grafik und Audio-Geräte für den exportierbaren Fehlerbericht. */
const os = require('os');

/* ---------- 7evenCloud (freischaltbar) ----------
   Direkte Anbindung an die 7evenCloud (Synology File Station). Abgeglichen wird im Home-Ordner des angemeldeten
   Nutzers („Eigene Dateien“) im Unterordner „7evenMix“. Zugangsdaten werden nur mit der Verschlüsselung des
   Betriebssystems gespeichert (Windows: an das Benutzerkonto gebunden). */
const { safeStorage } = require('electron');
const D7 = { base: 'https://d7-cloud.de', entry: '/webapi/entry.cgi', root: '/home/7evenMix', sid: null, account: '', did: '', variant: 0, variantOk: false };
const d7File = () => path.join(app.getPath('userData'), 'd7.json');
function d7Load() { try { return JSON.parse(fs.readFileSync(d7File(), 'utf8')); } catch { return null; } }
function d7Save(o) { try { if (o) fs.writeFileSync(d7File(), JSON.stringify(o)); else fs.rmSync(d7File(), { force: true }); } catch { } }
function d7AuthMsg(c) {
  return ({ 400: T('Benutzername oder Passwort falsch.'), 401: T('Dieses Konto ist deaktiviert.'), 402: T('Keine Berechtigung für dieses Konto – bitte den Administrator fragen.'), 403: T('Bitte den 2-Faktor-Code eingeben.'), 404: T('2-Faktor-Code ist falsch.'), 406: T('Die 2-Faktor-Anmeldung muss zuerst eingerichtet werden – bitte den Administrator fragen.'), 407: T('Deine IP-Adresse wurde gesperrt (zu viele Fehlversuche).'), 408: T('Passwort abgelaufen – bitte den Administrator fragen.'), 409: T('Passwort abgelaufen – bitte den Administrator fragen.'), 410: T('Passwort abgelaufen – bitte den Administrator fragen.') })[c] || d7ErrMsg(c);
}
function d7ErrMsg(c) {
  return ({ 105: T('Keine Berechtigung in der 7evenCloud.'), 106: T('Sitzung abgelaufen.'), 107: T('Sitzung wurde durch eine andere Anmeldung beendet.'), 119: T('Sitzung ungültig.'), 402: T('Der Server ist gerade ausgelastet.'), 407: T('Keine Berechtigung für den Ordner „7evenMix“.'), 408: T('Datei nicht gefunden.'), 415: T('Dein Speicherkontingent in der 7evenCloud ist aufgebraucht.'), 416: T('In der 7evenCloud ist kein Speicherplatz mehr frei.'), 417: T('Lese- oder Schreibfehler in der 7evenCloud.') })[c] || T('Fehler in der 7evenCloud (Code {0}).').replace('{0}', c);
}
class D7Err extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const d7Expired = c => c === 106 || c === 107 || c === 119;
async function d7Post(params, auth) {
  const body = new URLSearchParams({ ...params, ...(D7.sid && !auth ? { _sid: D7.sid } : {}) }).toString();
  let r; try { r = await net.fetch(D7.base + D7.entry, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': '7evenMIX' }, body }); }
  catch (e) { throw new D7Err(-1, T('7evenCloud ist nicht erreichbar – Internetverbindung prüfen.')); }
  let j; try { j = await r.json(); } catch { throw new D7Err(-2, T('Unerwartete Antwort von der 7evenCloud.')); }
  if (j.success) return j.data || {};
  let c = (j.error && j.error.code) || 100; const inner = j.error && j.error.errors; if (Array.isArray(inner) && inner[0] && inner[0].code) c = inner[0].code;
  throw new D7Err(c, auth ? d7AuthMsg(c) : d7ErrMsg(c));
}
async function d7Login(account, password, otp) {
  const p = { api: 'SYNO.API.Auth', version: '6', method: 'login', account, passwd: password, session: 'FileStation', format: 'sid' };
  if (otp) Object.assign(p, { otp_code: otp, enable_device_token: 'yes', device_name: '7evenMIX' });
  if (D7.did && account === D7.account) p.device_id = D7.did;
  const d = await d7Post(p, true); if (!d.sid) throw new D7Err(-2, T('Anmeldung fehlgeschlagen.'));
  D7.sid = d.sid; D7.account = account; if (d.did) D7.did = d.did;
  try { await d7Post({ api: 'SYNO.FileStation.CreateFolder', version: '2', method: 'create', folder_path: JSON.stringify(['/home']), name: JSON.stringify(['7evenMix']), force_parent: 'true' }); }
  catch (e) { if (e.code !== 414 && e.code !== 1100) throw new D7Err(e.code, e.code === 408 || e.code === 407 ? T('Dein Home-Ordner („Eigene Dateien“) ist in der 7evenCloud nicht verfügbar – bitte den Administrator fragen.') : e.message); }
}
async function d7Resume() { // gespeicherte Anmeldung wieder aufnehmen (z. B. nach Neustart oder abgelaufener Sitzung)
  const s = d7Load(); if (!s || !s.pass || !safeStorage.isEncryptionAvailable()) return false;
  D7.did = s.did || ''; D7.account = s.account;
  try { await d7Login(s.account, safeStorage.decryptString(Buffer.from(s.pass, 'base64'))); return true; } catch (e) { mlog('7evenCloud', e.message); if (e.code === 400 || e.code === 401) d7Save({ account: s.account }); return false; }
}
async function d7Call(params) {
  if (!D7.sid && !(await d7Resume())) throw new D7Err(119, T('Nicht bei der 7evenCloud angemeldet.'));
  try { return await d7Post(params); }
  catch (e) { if (!d7Expired(e.code)) throw e; D7.sid = null; if (!(await d7Resume())) throw new D7Err(119, T('Anmeldung bei der 7evenCloud abgelaufen – bitte neu anmelden.')); return d7Post(params); }
}
function d7Path(rel) { const r = String(rel || ''); if (r.split('/').some(x => x === '..')) throw new D7Err(-3, T('Ungültiger Pfad')); return r ? D7.root + '/' + r : D7.root; }
const d7Parent = p => p.slice(0, p.lastIndexOf('/'));
async function d7Download(p) {
  for (let i = 0; i < 3; i++) {
    const v = (D7.variant + i) % 3, q = new URLSearchParams({ api: 'SYNO.FileStation.Download', version: '2', method: 'download', path: v < 2 ? JSON.stringify([p]) : p, mode: v === 0 ? JSON.stringify('open') : 'open', _sid: D7.sid || '' });
    let r; try { r = await net.fetch(`${D7.base}${D7.entry}?${q}`, { headers: { 'User-Agent': '7evenMIX' } }); } catch { throw new D7Err(-1, T('7evenCloud ist nicht erreichbar.')); }
    const txt = await r.text(); let j = null; if (txt.startsWith('{"error"') || /^\{\s*"(error|success)"/.test(txt)) { try { j = JSON.parse(txt); } catch { } }
    if (j && j.success === false) { let c = (j.error && j.error.code) || 100; const inner = j.error && j.error.errors; if (Array.isArray(inner) && inner[0] && inner[0].code) c = inner[0].code; if (d7Expired(c) || c === 408 || D7.variantOk) throw new D7Err(c, d7ErrMsg(c)); continue; } // anderes Parameter-Format probieren
    if (r.status === 404) throw new D7Err(408, d7ErrMsg(408)); // nicht vorhandene Dateien beantwortet DSM mit HTTP 404
    if (!r.ok) throw new D7Err(-1, T('7evenCloud antwortet mit HTTP {0}.').replace('{0}', r.status));
    D7.variant = v; D7.variantOk = true; return txt;
  }
  throw new D7Err(-2, T('Datei konnte nicht von der 7evenCloud geladen werden.'));
}
async function d7Upload(p, text) {
  const dir = d7Parent(p), name = p.slice(dir.length + 1), b = '----7evenMIX' + crypto.randomBytes(8).toString('hex');
  const part = (k, v) => `--${b}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
  const body = Buffer.concat([Buffer.from(part('path', dir) + part('create_parents', 'true') + part('overwrite', 'true') + `--${b}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: application/json\r\n\r\n`), Buffer.from(String(text), 'utf8'), Buffer.from(`\r\n--${b}--\r\n`)]);
  const q = new URLSearchParams({ api: 'SYNO.FileStation.Upload', version: '2', method: 'upload', _sid: D7.sid || '' });
  let r; try { r = await net.fetch(`${D7.base}${D7.entry}?${q}`, { method: 'POST', headers: { 'Content-Type': 'multipart/form-data; boundary=' + b, 'User-Agent': '7evenMIX' }, body }); } catch { throw new D7Err(-1, T('7evenCloud ist nicht erreichbar.')); }
  let j; try { j = await r.json(); } catch { throw new D7Err(-2, T('Unerwartete Antwort beim Hochladen.')); }
  if (!j.success) { const c = (j.error && j.error.code) || 100; throw new D7Err(c, d7ErrMsg(c)); }
}
async function d7Retry(fn) { // Sitzung abgelaufen → einmal neu anmelden und wiederholen
  if (!D7.sid && !(await d7Resume())) throw new D7Err(119, T('Nicht bei der 7evenCloud angemeldet.'));
  try { return await fn(); } catch (e) { if (!d7Expired(e.code)) throw e; D7.sid = null; if (!(await d7Resume())) throw new D7Err(119, T('Anmeldung bei der 7evenCloud abgelaufen – bitte neu anmelden.')); return fn(); }
}
ipcMain.handle('d7', async (_e, op, rel, data) => {
  try {
    if (op === 'status') { const s = d7Load(); return { account: D7.sid ? D7.account : (s && s.pass ? s.account : ''), online: !!D7.sid, saved: !!(s && s.pass), user: s ? s.account : '' }; }
    if (op === 'login') {
      const { account, password, otp, remember } = data || {}; await d7Login(String(account || '').trim(), String(password || ''), String(otp || '').trim());
      const enc = remember && safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(String(password)).toString('base64') : null;
      d7Save({ account: D7.account, did: D7.did, ...(enc ? { pass: enc } : {}) }); return { ok: true, account: D7.account };
    }
    if (op === 'logout') { try { if (D7.sid) await d7Post({ api: 'SYNO.API.Auth', version: '6', method: 'logout', session: 'FileStation' }); } catch { } D7.sid = null; const s = d7Load(); d7Save(s ? { account: s.account } : null); return true; }
    if (op === 'resume') return D7.sid ? true : await d7Resume();
    const p = d7Path(rel);
    if (op === 'read') { try { return await d7Retry(() => d7Download(p)); } catch (e) { if (e.code === 408) return null; throw e; } }
    if (op === 'write') { await d7Retry(() => d7Upload(p, data)); return true; }
    if (op === 'stat') { try { const d = await d7Call({ api: 'SYNO.FileStation.List', version: '2', method: 'getinfo', path: JSON.stringify([p]), additional: JSON.stringify(['time', 'size']) }); const f = d.files && d.files[0]; if (!f || f.code) return null; const a = f.additional || {}; return `${a.time ? a.time.mtime : ''}:${a.size}`; } catch (e) { if (e.code === 408) return null; throw e; } }
    if (op === 'list') { try { const d = await d7Call({ api: 'SYNO.FileStation.List', version: '2', method: 'list', folder_path: p, limit: '2000' }); return (d.files || []).map(f => f.name); } catch (e) { if (e.code === 408) return []; throw e; } }
    if (op === 'del') {
      const st = await d7Call({ api: 'SYNO.FileStation.Delete', version: '2', method: 'start', path: JSON.stringify([p]), recursive: 'true' });
      for (let i = 0; st.taskid && i < 40; i++) { await new Promise(r => setTimeout(r, 300)); const s = await d7Call({ api: 'SYNO.FileStation.Delete', version: '2', method: 'status', taskid: JSON.stringify(st.taskid) }); if (s.finished) break; }
      return true;
    }
  } catch (e) { mlog('7evenCloud', `${op} ${rel || ''}: ${e.message}`); return { error: e.message || String(e), code: e.code }; }
  return null;
});

/* ---------- Audiodateien abgleichen (Sync-Ordner und 7evenCloud) ----------
   Dateien werden direkt von der Platte gestreamt – nie komplett in den Speicher geladen. Fortschritt geht als 'audio-prog' ans Fenster. */
const https = require('https'), http = require('http');
const aProg = (rel, done, total) => { if (win && !win.isDestroyed()) win.webContents.send('audio-prog', { rel, done, total }); };
const trackName = n => String(n || 'Track').replace(/[\\/:*?"<>|\x00-\x1f]+/g, '_').replace(/^\.+/, '').slice(0, 180) || 'Track';
async function uniqueDest(dir, name, size) { // vorhandene gleiche Datei wiederverwenden, sonst „Name (2).mp3“
  await fs.promises.mkdir(dir, { recursive: true });
  const ext = path.extname(name), base = name.slice(0, name.length - ext.length);
  for (let i = 1; i < 1000; i++) { const p = path.join(dir, i === 1 ? name : `${base} (${i})${ext}`); try { const st = await fs.promises.stat(p); if (size && st.size === size) return { p, have: true }; } catch { return { p, have: false }; } }
  return { p: path.join(dir, `${base} (${Date.now()})${ext}`), have: false };
}
function d7UploadFile(remote, local, rel) {
  return new Promise(async (res, rej) => {
    let size; try { size = (await fs.promises.stat(local)).size; } catch { return rej(new D7Err(-4, T('Datei auf diesem Computer nicht gefunden.'))); }
    const dir = d7Parent(remote), name = remote.slice(dir.length + 1), b = '----7evenMIX' + crypto.randomBytes(8).toString('hex');
    const part = (k, v) => `--${b}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
    const pre = Buffer.from(part('path', dir) + part('create_parents', 'true') + part('overwrite', 'true') + `--${b}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: application/octet-stream\r\n\r\n`, 'utf8'), post = Buffer.from(`\r\n--${b}--\r\n`);
    const u = new URL(`${D7.base}${D7.entry}?${new URLSearchParams({ api: 'SYNO.FileStation.Upload', version: '2', method: 'upload', _sid: D7.sid || '' })}`);
    const req = (u.protocol === 'https:' ? https : http).request(u, { method: 'POST', headers: { 'Content-Type': 'multipart/form-data; boundary=' + b, 'Content-Length': pre.length + size + post.length, 'User-Agent': '7evenMIX' } }, r => {
      let d = ''; r.setEncoding('utf8'); r.on('data', c => d += c);
      r.on('end', () => { let j; try { j = JSON.parse(d); } catch { return rej(new D7Err(-2, T('Unerwartete Antwort beim Hochladen.'))); } if (j.success) return res(size); const c = (j.error && j.error.code) || 100; rej(new D7Err(c, d7ErrMsg(c))); });
    });
    req.on('error', () => rej(new D7Err(-1, T('7evenCloud ist nicht erreichbar.'))));
    req.write(pre); const rs = fs.createReadStream(local); let sent = 0, last = 0;
    rs.on('data', c => { sent += c.length; const now = Date.now(); if (now - last > 250) { last = now; aProg(rel, sent, size); } if (!req.write(c)) { rs.pause(); req.once('drain', () => rs.resume()); } });
    rs.on('end', () => { aProg(rel, size, size); req.end(post); });
    rs.on('error', () => { req.destroy(); rej(new D7Err(-4, T('Datei konnte nicht gelesen werden.'))); });
  });
}
function d7DownloadFile(remote, tmp, rel) {
  const tryV = v => new Promise((res, rej) => {
    const u = new URL(`${D7.base}${D7.entry}?${new URLSearchParams({ api: 'SYNO.FileStation.Download', version: '2', method: 'download', path: v < 2 ? JSON.stringify([remote]) : remote, mode: v === 0 ? JSON.stringify('download') : 'download', _sid: D7.sid || '' })}`);
    (u.protocol === 'https:' ? https : http).get(u, { headers: { 'User-Agent': '7evenMIX' } }, r => {
      const total = +r.headers['content-length'] || 0, ct = String(r.headers['content-type'] || '');
      if (/json/.test(ct) || r.statusCode !== 200) { let d = ''; r.setEncoding('utf8'); r.on('data', c => { if (d.length < 8192) d += c; }); r.on('end', () => { let c = -2; try { const j = JSON.parse(d); c = (j.error && ((j.error.errors && j.error.errors[0] && j.error.errors[0].code) || j.error.code)) || 100; } catch { } rej(r.statusCode === 404 ? new D7Err(408, d7ErrMsg(408)) : new D7Err(c, r.statusCode !== 200 ? T('7evenCloud antwortet mit HTTP {0}.').replace('{0}', r.statusCode) : d7ErrMsg(c))); }); return; }
      const ws = fs.createWriteStream(tmp); let got = 0, last = 0;
      r.on('data', c => { got += c.length; const now = Date.now(); if (now - last > 250) { last = now; aProg(rel, got, total); } });
      r.pipe(ws); ws.on('finish', () => { aProg(rel, got, total || got); res(got); }); ws.on('error', () => rej(new D7Err(-4, T('Datei konnte auf diesem Computer nicht gespeichert werden.')))); r.on('error', () => rej(new D7Err(-1, 'Download abgebrochen.')));
    }).on('error', () => rej(new D7Err(-1, T('7evenCloud ist nicht erreichbar.'))));
  });
  return (async () => { let last; for (let i = 0; i < 3; i++) { const v = (D7.variant + i) % 3; try { const n = await tryV(v); D7.variant = v; D7.variantOk = true; return n; } catch (e) { last = e; if (d7Expired(e.code) || e.code === 408 || e.code === -1 || e.code === -4 || D7.variantOk) throw e; } } throw last; })();
}
ipcMain.handle('audio', async (_e, op, mode, dir, rel, local, size) => {
  try {
    if (op === 'musicdir') return path.join(app.getPath('music'), '7evenMIX');
    if (op === 'up') {
      if (mode === 'cloud7') { await d7Retry(() => d7UploadFile(d7Path(rel), local, rel)); return true; }
      const p = syncPath(dir, rel); await fs.promises.mkdir(path.dirname(p), { recursive: true }); const tmp = p + '.' + process.pid + '.tmp';
      await fs.promises.copyFile(local, tmp); await fs.promises.rename(tmp, p); return true;
    }
    if (op === 'down') { // local = Zielordner, rel = Pfad in der Cloud; Rückgabe = Pfad der Datei auf diesem Computer
      const { p, have } = await uniqueDest(local, trackName(rel.split('/').pop()), size); if (have) return p;
      const tmp = p + '.7mix-download';
      try { if (mode === 'cloud7') await d7Retry(() => d7DownloadFile(d7Path(rel), tmp, rel)); else { const src = syncPath(dir, rel); if (!fs.existsSync(src)) throw new D7Err(408, T('Datei ist im Sync-Ordner noch nicht angekommen.')); await fs.promises.copyFile(src, tmp); } await fs.promises.rename(tmp, p); }
      catch (e) { try { fs.rmSync(tmp, { force: true }); } catch { } throw e; }
      return p;
    }
  } catch (e) { mlog('Audio', `${op} ${rel || ''}: ${e.message}`); return { error: e.message || String(e), code: e.code }; }
  return null;
});

/* ---------- Anwendung zurücksetzen: alle Daten und Einstellungen löschen und neu starten ---------- */
ipcMain.handle('reset-app', async () => {
  try { await session.defaultSession.clearStorageData(); await session.defaultSession.clearCache(); } catch (e) { mlog('Zurücksetzen', e.message); }
  try { SSM && SSM.stop(); } catch { }
  for (const f of ['revoked.json', 'd7.json', 'lang.json', 'smartsync.json']) { try { fs.rmSync(path.join(app.getPath('userData'), f), { force: true }); } catch { } }
  try { fs.rmSync(wcDir(), { recursive: true, force: true }); } catch { }
  D7.sid = null; closeOk = true; app.relaunch(); app.exit(0); return true;
});

/* ---------- Sync-Ordner ----------
   7evenMIX legt im gewählten Ordner einen Unterordner „7evenMIX-Sync“ an und schreibt dort seinen Stand als JSON-Dateien.
   Den Abgleich zwischen den Computern übernimmt der Cloud-Client (Dropbox, OneDrive, Google Drive, Nextcloud …). */
const SYNC_SUB = '7evenMIX-Sync';
function syncPath(dir, rel) {
  if (typeof dir !== 'string' || !path.isAbsolute(dir)) throw new Error(T('Ungültiger Sync-Ordner'));
  const base = path.join(dir, SYNC_SUB), p = path.resolve(base, String(rel || '.'));
  if (p !== base && !p.startsWith(base + path.sep)) throw new Error(T('Pfad außerhalb des Sync-Ordners'));
  return p;
}
ipcMain.handle('sync', async (_e, op, dir, rel, data) => {
  try {
    if (op === 'host') return os.hostname();
    if (op === 'ok') return typeof dir === 'string' && fs.existsSync(dir) && fs.statSync(dir).isDirectory();
    if (op === 'resolve') return syncResolve(rel || [], data || []);
    const p = syncPath(dir, rel);
    if (op === 'read') return fs.existsSync(p) ? await fs.promises.readFile(p, 'utf8') : null;
    if (op === 'stat') { try { return (await fs.promises.stat(p)).mtimeMs; } catch { return null; } }
    if (op === 'list') { try { return await fs.promises.readdir(p); } catch { return []; } }
    if (op === 'del') { try { await fs.promises.rm(p, { recursive: true, force: true }); } catch { } return true; }
    if (op === 'write') { // erst in eine Temp-Datei, dann umbenennen – der Cloud-Client sieht nie eine halbe Datei
      await fs.promises.mkdir(path.dirname(p), { recursive: true });
      const tmp = p + '.' + process.pid + '.tmp'; await fs.promises.writeFile(tmp, String(data)); await fs.promises.rename(tmp, p); return true;
    }
  } catch (e) { mlog('Sync', e && e.message || e); return { error: String(e && e.message || e) }; }
  return null;
});
// Audiodatei auf diesem Computer finden: gleicher Pfad, sonst unter einem der Musikordner mit möglichst langem gleichem Pfad-Ende
function syncResolve(paths, roots) {
  return paths.map(p => {
    if (!p) return null; if (fs.existsSync(p)) return p;
    const seg = String(p).split(/[\\/]+/).filter(Boolean);
    for (const r of roots) for (let k = seg.length - 1; k >= 1; k--) { const c = path.join(r, ...seg.slice(-k)); if (fs.existsSync(c)) return c; }
    return null;
  });
}
const { execFile } = require('child_process');
const MLOG = [];
function mlog(k, m) { MLOG.push({ t: new Date().toISOString(), k, m: String(m).slice(0, 2000) }); if (MLOG.length > 200) MLOG.shift(); }
process.on('uncaughtException', e => mlog('Fehler (Hauptprozess)', e && e.stack || e));
process.on('unhandledRejection', e => mlog('Fehler (Hauptprozess)', e && e.stack || e));
app.on('render-process-gone', (_e, _w, d) => mlog('Oberfläche abgestürzt', JSON.stringify(d)));
app.on('child-process-gone', (_e, d) => mlog('Unterprozess beendet', JSON.stringify(d)));
const run = (cmd, args, ms = 5000) => new Promise(res => { try { execFile(cmd, args, { timeout: ms, windowsHide: true, maxBuffer: 1 << 20 }, (err, out) => res(err ? '' : String(out || '').trim())); } catch { res(''); } });
async function sysAudio() {
  if (process.platform === 'win32') {
    const ps = "$ErrorActionPreference='SilentlyContinue';" +
      "$s=Get-CimInstance Win32_SoundDevice|Select-Object Name,Manufacturer,Status;" +
      "$d=Get-CimInstance Win32_PnPSignedDriver|Where-Object {$_.DeviceClass -eq 'MEDIA' -or $_.DeviceClass -eq 'AudioEndpoint'}|Select-Object DeviceName,DriverVersion,@{n='DriverDate';e={if($_.DriverDate){$_.DriverDate.ToString('yyyy-MM-dd')}}},DriverProviderName;" +
      "$g=Get-CimInstance Win32_VideoController|Select-Object Name,DriverVersion,CurrentHorizontalResolution,CurrentVerticalResolution,CurrentRefreshRate;" +
      "$c=Get-CimInstance Win32_ComputerSystem|Select-Object Manufacturer,Model;" +
      "$b=Get-CimInstance Win32_BaseBoard|Select-Object Manufacturer,Product;" +
      "$o=Get-CimInstance Win32_OperatingSystem|Select-Object Caption,Version,BuildNumber,OSArchitecture;" +
      "@{sound=@($s);drivers=@($d);gpu=@($g);system=$c;board=$b;os=$o}|ConvertTo-Json -Depth 3 -Compress";
    const out = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], 12000);
    try { return JSON.parse(out); } catch { return { hinweis: 'Windows-Systemabfrage nicht möglich' }; }
  }
  const rd = f => fs.promises.readFile(f, 'utf8').then(x => x.trim()).catch(() => '');
  const osr = await rd('/etc/os-release'), name = (osr.match(/PRETTY_NAME="?([^"\n]+)/) || [])[1] || '';
  return {
    distribution: name, desktop: process.env.XDG_CURRENT_DESKTOP || '', sitzung: process.env.XDG_SESSION_TYPE || '', appimage: !!process.env.APPIMAGE,
    soundkarten: await rd('/proc/asound/cards'),
    soundserver: (await run('pactl', ['info'])).split('\n').filter(l => /Server Name|Server Version|Default Sink|Default Sample/.test(l)).join('\n'),
    pipewire: await run('pipewire', ['--version']),
    geraet: [await rd('/sys/class/dmi/id/sys_vendor'), await rd('/sys/class/dmi/id/product_name')].filter(Boolean).join(' '),
    grafik: (await run('lspci', [])).split('\n').filter(l => /VGA|3D|Audio/i.test(l)).join('\n')
  };
}
ipcMain.handle('diag', async () => {
  const cpus = os.cpus() || [];
  let gpu = null; try { gpu = await app.getGPUInfo('basic'); } catch { }
  let disp = []; try { const { screen } = require('electron'); disp = screen.getAllDisplays().map(d => ({ groesse: `${d.size.width}×${d.size.height}`, skalierung: d.scaleFactor, hz: d.displayFrequency, primaer: d.id === screen.getPrimaryDisplay().id })); } catch { }
  const metrics = app.getAppMetrics().map(m => ({ typ: m.type, cpu: +(m.cpu.percentCPUUsage || 0).toFixed(1), speicherMB: Math.round((m.memory.workingSetSize || 0) / 1024) }));
  return {
    app: { version: app.getVersion(), paket: app.isPackaged, portable: !!PORTABLE, sprache: app.getLocale(), laufzeitMin: Math.round(process.uptime() / 60) },
    laufzeit: { electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node },
    system: { plattform: process.platform, version: typeof os.version === 'function' ? os.version() : '', release: os.release(), arch: process.arch, cpu: cpus[0] ? cpus[0].model.trim() : '', kerne: cpus.length, mhz: cpus[0] ? cpus[0].speed : 0, ramGB: +(os.totalmem() / 1073741824).toFixed(1), ramFreiGB: +(os.freemem() / 1073741824).toFixed(1), betriebszeitStd: Math.round(os.uptime() / 3600) },
    grafik: { status: app.getGPUFeatureStatus(), geraete: gpu && gpu.gpuDevice ? gpu.gpuDevice.map(g => ({ vendor: '0x' + (g.vendorId || 0).toString(16), device: '0x' + (g.deviceId || 0).toString(16), aktiv: g.active, treiber: g.driverVersion || '' })) : [] },
    bildschirme: disp, prozesse: metrics, audioSystem: await sysAudio(), hauptprozessLog: MLOG, home: os.homedir()
  };
});
ipcMain.handle('open-url', (_e, url) => { if (/^https:\/\//.test(String(url))) shell.openExternal(url); });
