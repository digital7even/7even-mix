'use strict';
// Schmale Brücke zwischen Oberfläche und Betriebssystem: nur diese Funktionen sind erreichbar.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('native', {
  platform: process.platform,
  version: () => ipcRenderer.invoke('app-version'),
  lang: { get: () => ipcRenderer.invoke('lang-get'), set: v => ipcRenderer.invoke('lang-set', v) },
  fileStat: p => ipcRenderer.invoke('file-stat', p),
  wcache: { get: k => ipcRenderer.invoke('wcache', 'get', k), put: (k, d) => ipcRenderer.invoke('wcache', 'put', k, d), stat: () => ipcRenderer.invoke('wcache', 'stat'), clear: () => ipcRenderer.invoke('wcache', 'clear') },
  pathFor: file => { try { return webUtils.getPathForFile(file) || ''; } catch { return ''; } },
  readFile: async p => {
    const u8 = await ipcRenderer.invoke('read-file', p);
    return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  },
  writeAudio: (p, u8) => ipcRenderer.invoke('write-audio', p, u8),
  tagFile: (p, fields, pic) => ipcRenderer.invoke('tag-file', p, fields, pic),
  saveOpen: (name, kind, dir) => ipcRenderer.invoke('save-open', name, kind, dir),
  pickFolder: (cur, title) => ipcRenderer.invoke('pick-folder', cur, title),
  saveWrite: (id, u8) => ipcRenderer.invoke('save-write', id, u8),
  saveClose: id => ipcRenderer.invoke('save-close', id),
  saveAbort: id => ipcRenderer.invoke('save-abort', id),
  saveFile: (name, u8, dir) => ipcRenderer.invoke('save-file', name, u8, dir),
  showInFolder: p => ipcRenderer.invoke('show-in-folder', p),
  update: {
    state: () => ipcRenderer.invoke('update-state'),
    check: () => ipcRenderer.invoke('update-check'),
    releases: () => ipcRenderer.invoke('update-releases'),
    install: () => ipcRenderer.invoke('update-install'),
    channel: keys => ipcRenderer.invoke('update-channel', keys),
    onChange: fn => ipcRenderer.on('update', (_e, s) => fn(s))
  },
  sync: (op, dir, rel, data) => ipcRenderer.invoke('sync', op, dir, rel, data),
  d7: (op, rel, data) => ipcRenderer.invoke('d7', op, rel, data),
  audio: (op, mode, dir, rel, local, size) => ipcRenderer.invoke('audio', op, mode, dir, rel, local, size),
  onAudioProg: fn => ipcRenderer.on('audio-prog', (_e, p) => fn(p)),
  resetApp: () => ipcRenderer.invoke('reset-app'),
  relaunch: () => ipcRenderer.invoke('relaunch'),
  lic: { check: (key, fresh) => ipcRenderer.invoke('lic-check', key, !!fresh) },
  openUrl: url => ipcRenderer.invoke('open-url', url),
  diag: () => ipcRenderer.invoke('diag'),
  ss: {
    state: () => ipcRenderer.invoke('ss', 'state'), pair: () => ipcRenderer.invoke('ss', 'pair'), pairStop: () => ipcRenderer.invoke('ss', 'pairStop'), unpair: () => ipcRenderer.invoke('ss', 'unpair'),
    onReq: fn => ipcRenderer.on('ss-req', async (_e, r) => { let res; try { res = await fn(r.op, r.data); } catch (e) { res = { error: String(e && e.message || e) }; } ipcRenderer.invoke('ss-res', r.id, res); }),
    onEvt: fn => ipcRenderer.on('ss-evt', (_e, d) => fn(d))
  },
  closeSync: on => ipcRenderer.invoke('close-sync', on),
  closeNow: () => ipcRenderer.invoke('close-now'),
  closeKeep: () => ipcRenderer.invoke('close-keep'),
  onClosing: fn => ipcRenderer.on('closing', () => fn())
});
