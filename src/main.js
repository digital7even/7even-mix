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
  win.once('ready-to-show', () => { win.maximize(); win.show(); }); // immer maximiert starten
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

ipcMain.handle('show-in-folder', (_e, p) => { if (typeof p !== 'string' || !fs.existsSync(p)) return false; shell.showItemInFolder(p); return true; });

const FILTERS = {
  mp3: [{ name: 'MP3-Audio', extensions: ['mp3'] }],
  wav: [{ name: 'WAV-Audio', extensions: ['wav'] }],
  txt: [{ name: 'Textdatei', extensions: ['txt'] }],
  json: [{ name: 'JSON-Datei', extensions: ['json'] }]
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
  updater.on('error', e => { mlog('Update-Fehler', e && e.stack || e); if (upd.state === 'downloading' || upd.state === 'installing') send({ state: 'error', error: String(e && e.message || e).slice(0, 300) }); });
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
/* ---------- Fehlerbericht: Systemdaten ----------
   Sammelt Hardware, Betriebssystem, Grafik und Audio-Geräte für den exportierbaren Fehlerbericht. */
const os = require('os');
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
