'use strict';
// 7evenMIX – Hauptprozess (Fenster, Dateizugriff, Speichern-Dialoge, Updates)
const { app, BrowserWindow, ipcMain, dialog, protocol, net, shell, Menu, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, 'app');
const AUDIO_EXT = /\.(mp3|wav|flac|aiff?|m4a|aac|ogg|opus)$/i;

// Eigenes Schema: feste Herkunft für IndexedDB, Worker und fetch
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

// AppImage unter neueren Ubuntu-Versionen: Chromiums SUID-Sandbox ist dort nicht einrichtbar
if (process.platform === 'linux' && process.env.APPIMAGE) app.commandLine.appendSwitch('no-sandbox');

if (!app.requestSingleInstanceLock()) app.quit();

let win = null;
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
      spellcheck: false
    }
  });
  win.once('ready-to-show', () => win.show());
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

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  // Namen der Audio-Ausgabegeräte für die Einstellungen freigeben (kein Mikrofonzugriff)
  session.defaultSession.setPermissionCheckHandler((_wc, perm) => perm === 'media' || perm === 'speaker-selection');
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb, details) => cb(perm === 'speaker-selection' || (perm === 'media' && details && details.mediaTypes && !details.mediaTypes.length)));
  protocol.handle('app', req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return new Response('Nicht erlaubt', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
  setTimeout(() => checkUpdate(false), 4000);
  setInterval(() => checkUpdate(false), 4 * 3600 * 1000);
});
app.on('window-all-closed', () => app.quit());

/* ---------- Dateizugriff für die Oberfläche ---------- */
ipcMain.handle('app-version', () => app.getVersion());

ipcMain.handle('read-file', async (_e, p) => {
  if (typeof p !== 'string' || !AUDIO_EXT.test(p)) throw new Error('Kein unterstütztes Audioformat');
  return fs.promises.readFile(p);
});

ipcMain.handle('show-in-folder', (_e, p) => { if (typeof p === 'string') shell.showItemInFolder(p); });

const FILTERS = {
  mp3: [{ name: 'MP3-Audio', extensions: ['mp3'] }],
  wav: [{ name: 'WAV-Audio', extensions: ['wav'] }],
  txt: [{ name: 'Textdatei', extensions: ['txt'] }]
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
ipcMain.handle('pick-folder', async (_e, cur) => {
  const r = await dialog.showOpenDialog(win, { title: 'Speicherort für Mixe wählen', defaultPath: okDir(cur) ? cur : app.getPath('music'), properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths.length ? null : r.filePaths[0];
});
ipcMain.handle('save-open', async (_e, name, kind, dir) => {
  let file;
  if (okDir(dir)) file = freePath(dir, safeName(name));
  else {
    const r = await dialog.showSaveDialog(win, { title: 'Mix speichern', defaultPath: path.join(app.getPath('music'), safeName(name)), filters: FILTERS[kind] || [] });
    if (r.canceled || !r.filePath) return null; file = r.filePath;
  }
  const id = nextId++;
  streams.set(id, { fd: fs.openSync(file, 'w'), path: file });
  return { id, path: file };
});

ipcMain.handle('save-write', (_e, id, data) => {
  const s = streams.get(id);
  if (!s) throw new Error('Datei ist nicht geöffnet');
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
function send(s) { upd = Object.assign({}, upd, s); if (win && !win.isDestroyed()) win.webContents.send('update', upd); }
function getUpdater() {
  if (updater || !app.isPackaged || PORTABLE) return updater;
  if (process.platform === 'linux' && !process.env.APPIMAGE && !fs.existsSync(path.join(process.resourcesPath, 'package-type'))) return null;
  try { updater = require('electron-updater').autoUpdater; } catch { return null; }
  updater.autoDownload = false; updater.autoInstallOnAppQuit = true; updater.allowPrerelease = false;
  updater.on('update-available', i => send({ state: 'available', version: i.version }));

  updater.on('download-progress', p => send({ state: 'downloading', percent: Math.round(p.percent) }));
  updater.on('update-downloaded', () => { send({ state: 'installing' }); setTimeout(() => updater.quitAndInstall(true, true), 1200); });
  // Fehler nur melden, wenn gerade geladen/installiert wird – eine stille Prüfung soll nicht stören
  updater.on('error', e => { if (upd.state === 'downloading' || upd.state === 'installing') send({ state: 'error', error: String(e && e.message || e).slice(0, 300) }); });
  return updater;
}
const ghHeaders = { 'User-Agent': '7evenMIX', Accept: 'application/vnd.github+json' };
const newer = (a, b) => { const x = String(a).replace(/^v/, '').split('.').map(Number), y = String(b).replace(/^v/, '').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; };
async function releases() {
  const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases?per_page=20`, { headers: ghHeaders });
  if (!r.ok) throw new Error('GitHub antwortet nicht (' + r.status + ')');
  return (await r.json()).filter(x => !x.draft && !x.prerelease).map(x => ({ version: x.tag_name.replace(/^v/, ''), name: x.name, notes: x.body || '', date: x.published_at, url: x.html_url, assets: x.assets.map(a => ({ name: a.name, url: a.browser_download_url, size: a.size })) }));
}
async function checkUpdate(manual) {
  if (!app.isPackaged) { if (manual) send({ state: 'none' }); return upd; }
  if (upd.state === 'downloading' || upd.state === 'installing') return upd;
  send({ state: 'checking' });
  try {
    const list = await releases(), latest = list[0];
    if (!latest || !newer(latest.version, app.getVersion())) { send({ state: 'none', latest: latest && latest.version }); return upd; }
    send({ state: 'available', version: latest.version, url: latest.url });
    const u = getUpdater(); if (u) u.checkForUpdates().catch(() => {});
  } catch (e) { send({ state: manual ? 'error' : 'idle', error: String(e.message || e) }); }
  return upd;
}
async function downloadPortable() {
  const rel = (await releases())[0], a = rel && rel.assets.find(x => /-portable\.exe$/i.test(x.name));
  if (!a) throw new Error('Keine portable Version im neuesten Release gefunden');
  const dest = path.join(path.dirname(PORTABLE), a.name), tmp = dest + '.download';
  const r = await net.fetch(a.url); if (!r.ok || !r.body) throw new Error('Download fehlgeschlagen (' + r.status + ')');
  const total = +r.headers.get('content-length') || a.size || 0, out = fs.createWriteStream(tmp), rd = r.body.getReader(); let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; if (!out.write(Buffer.from(value))) await new Promise(res => out.once('drain', res)); if (total) send({ state: 'downloading', percent: Math.round(got / total * 100) }); }
  await new Promise(res => out.end(res)); fs.renameSync(tmp, dest); portableFile = dest;
  send({ state: 'installing', portable: dest });
  setTimeout(() => { require('child_process').spawn(dest, [], { detached: true, stdio: 'ignore' }).unref(); app.quit(); }, 1500);
}
ipcMain.handle('update-state', () => upd);
ipcMain.handle('update-check', () => checkUpdate(true));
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
ipcMain.handle('open-url', (_e, url) => { if (/^https:\/\//.test(String(url))) shell.openExternal(url); });
