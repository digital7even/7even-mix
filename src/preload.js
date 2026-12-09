'use strict';
// Schmale Brücke zwischen Oberfläche und Windows: nur diese Funktionen sind erreichbar.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('native', {
  platform: process.platform,
  version: () => ipcRenderer.invoke('app-version'),
  pathFor: file => { try { return webUtils.getPathForFile(file) || ''; } catch { return ''; } },
  readFile: async p => {
    const u8 = await ipcRenderer.invoke('read-file', p);
    return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  },
  saveOpen: (name, kind) => ipcRenderer.invoke('save-open', name, kind),
  saveWrite: (id, u8) => ipcRenderer.invoke('save-write', id, u8),
  saveClose: id => ipcRenderer.invoke('save-close', id),
  saveAbort: id => ipcRenderer.invoke('save-abort', id),
  saveFile: (name, u8) => ipcRenderer.invoke('save-file', name, u8),
  showInFolder: p => ipcRenderer.invoke('show-in-folder', p)
});
