'use strict';
// 7evenMIX – Hauptprozess (Fenster, Dateizugriff, Speichern-Dialoge)
const { app, BrowserWindow, ipcMain, dialog, protocol, net, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, 'app');
const AUDIO_EXT = /\.(mp3|wav|flac|aiff?|m4a|aac|ogg|opus)$/i;

// Eigenes Schema: feste Herkunft für IndexedDB, Worker und fetch
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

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
  protocol.handle('app', req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return new Response('Nicht erlaubt', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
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

ipcMain.handle('save-open', async (_e, name, kind) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Mix speichern',
    defaultPath: path.join(app.getPath('music'), safeName(name)),
    filters: FILTERS[kind] || []
  });
  if (r.canceled || !r.filePath) return null;
  const id = nextId++;
  streams.set(id, { fd: fs.openSync(r.filePath, 'w'), path: r.filePath });
  return { id, path: r.filePath };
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

ipcMain.handle('save-file', async (_e, name, data) => {
  const ext = path.extname(name).slice(1).toLowerCase();
  const r = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), safeName(name)),
    filters: FILTERS[ext] || []
  });
  if (r.canceled || !r.filePath) return null;
  await fs.promises.writeFile(r.filePath, Buffer.from(data.buffer, data.byteOffset, data.byteLength));
  return r.filePath;
});
