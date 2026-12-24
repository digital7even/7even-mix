'use strict';
// SmartSync im Hauptprozess: Koppeln, Verschlüsselung, Schutz gegen wiederholte Nachrichten, Audio vom Handy
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { webcrypto: wc } = require('crypto');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ss-')), music = path.join(dir, 'Musik');
const H = {}, asked = [], ipcMain = { handle: (ch, fn) => { H[ch] = fn; } };
const win = { isDestroyed: () => false, webContents: { send: (ch, d) => { if (ch === 'ss-req') { asked.push(d); setImmediate(() => H['ss-res'](null, d.id, d.op === 'upDir' ? null : { ok: true, op: d.op })); } } } };
const SSM = require('../src/smartsync-main.js')({ ipcMain, safeStorage: null, dataDir: dir, musicDir: music, getWin: () => win, log: () => { }, version: 'test' });
const b64 = u => Buffer.from(u).toString('base64'), unb64 = s => new Uint8Array(Buffer.from(s, 'base64'));
let port = 0;
const post = async (url, body) => { const r = await fetch(`http://127.0.0.1:${port}${url}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, j: await r.json().catch(() => ({})) }; };
// Handy-Seite des Koppelns, wie in der App (WebCrypto)
async function pair(secret, qr, devId) {
  const enc = new TextEncoder(), kp = await wc.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']), pub = new Uint8Array(await wc.subtle.exportKey('raw', kp.publicKey));
  const r1 = await post('/ss/pair1', { pub: b64(pub), dev: { id: devId, name: 'Testhandy' }, qr }); if (r1.status !== 200) return { status: r1.status };
  const pcPub = unb64(r1.j.pub), pk = await wc.subtle.importKey('raw', pcPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = await wc.subtle.deriveBits({ name: 'ECDH', public: pk }, kp.privateKey, 256);
  const salt = new Uint8Array(await wc.subtle.digest('SHA-256', enc.encode('7evenMIX SmartSync ' + secret))), info = new Uint8Array([...enc.encode('7evenMIX SmartSync 1|'), ...pub, ...pcPub]);
  const raw = new Uint8Array(await wc.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await wc.subtle.importKey('raw', shared, 'HKDF', false, ['deriveBits']), 256));
  const hm = await wc.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), mac = async s => b64(new Uint8Array(await wc.subtle.sign('HMAC', hm, enc.encode(s))));
  const r2 = await post('/ss/pair2', { sid: r1.j.sid, mac: await mac('phone') });
  return { status: r2.status, ok: r2.status === 200 && r2.j.mac === await mac('pc'), key: await wc.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
async function box(key, devId, msg) { const enc = new TextEncoder(), iv = wc.getRandomValues(new Uint8Array(12)); return { id: devId, iv: b64(iv), ct: b64(new Uint8Array(await wc.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(devId) }, key, enc.encode(JSON.stringify(msg))))) }; }
async function unbox(key, devId, r) { return JSON.parse(new TextDecoder().decode(await wc.subtle.decrypt({ name: 'AES-GCM', iv: unb64(r.iv), additionalData: new TextEncoder().encode(devId) }, key, unb64(r.ct)))); }

test('Koppeln, Nachrichten, Wiederholungen und Audio', async t => {
  const st = H.ss(null, 'pair'); port = st.port; await new Promise(r => setTimeout(r, 200));
  await t.test('Falscher Code wird abgelehnt', async () => { const r = await pair('000000' === st.pairing.code ? '111111' : '000000', false, 'h1'); assert.strictEqual(r.status, 401); });
  const P = await pair(st.pairing.code, false, 'h1');
  await t.test('Richtiger Code koppelt, beide bestätigen den Schlüssel', () => { assert.ok(P.ok); assert.ok(H.ss(null, 'state').phone); assert.strictEqual(H.ss(null, 'state').pairing, null, 'Koppeln danach geschlossen'); });
  await t.test('Nach dem Koppeln kein weiteres Gerät ohne neues Koppeln', async () => { const r = await pair(st.pairing.code, false, 'h2'); assert.strictEqual(r.status, 403); });
  await t.test('Antwort enthält den Einmalwert der Anfrage', async () => {
    const m = { op: 'info', d: {}, ts: Date.now(), n: 'n1' }, r = await post('/ss/x', await box(P.key, 'h1', m)); assert.strictEqual(r.status, 200);
    const o = await unbox(P.key, 'h1', r.j); assert.strictEqual(o.n, 'n1'); assert.strictEqual(o.d.op, 'info'); });
  await t.test('Dieselbe Nachricht ein zweites Mal wird abgelehnt', async () => {
    const b = await box(P.key, 'h1', { op: 'info', d: {}, ts: Date.now(), n: 'n2' }); assert.strictEqual((await post('/ss/x', b)).status, 200); assert.strictEqual((await post('/ss/x', b)).status, 401); });
  await t.test('Deutlich ältere Nachricht wird abgelehnt', async () => {
    const r = await post('/ss/x', await box(P.key, 'h1', { op: 'info', d: {}, ts: Date.now() - 20 * 6e4, n: 'n3' })); assert.strictEqual(r.status, 401); });
  await t.test('Falscher Schlüssel wird abgelehnt', async () => {
    const k = await wc.subtle.importKey('raw', wc.getRandomValues(new Uint8Array(32)), 'AES-GCM', false, ['encrypt']); assert.strictEqual((await post('/ss/x', await box(k, 'h1', { op: 'info', ts: Date.now(), n: 'n4' }))).status, 401); });
  await t.test('Audio vom Handy: stückweise, fortsetzbar, landet im Musikordner', async () => {
    const data = new Uint8Array(2500).map((_, i) => i % 251), send = async (op, d, n) => unbox(P.key, 'h1', (await post('/ss/x', await box(P.key, 'h1', { op, d, ts: Date.now(), n }))).j);
    let r = await send('up', { id: 'tr1', name: '../Mein Track.mp3', total: 2500, off: 0, data: b64(data.subarray(0, 1000)) }, 'u1'); assert.strictEqual(r.d.off, 1000);
    r = await send('upState', { id: 'tr1' }, 'u2'); assert.strictEqual(r.d.off, 1000, 'Abbruch: es geht bei 1000 weiter');
    r = await send('up', { id: 'tr1', name: '../Mein Track.mp3', total: 2500, off: 0, data: b64(data.subarray(0, 1000)) }, 'u3'); assert.strictEqual(r.d.off, 1000, 'doppelt geschicktes Stück wird nicht angehängt');
    r = await send('up', { id: 'tr1', name: '../Mein Track.mp3', total: 2500, off: 1000, data: b64(data.subarray(1000)) }, 'u4'); assert.ok(r.d.done);
    const f = path.join(music, '7evenMIX SmartSync', '.._Mein Track.mp3'); assert.ok(fs.existsSync(f) || fs.existsSync(path.join(music, '7evenMIX SmartSync', '_Mein Track.mp3')), 'Name ohne Pfad');
    const file = fs.readdirSync(path.join(music, '7evenMIX SmartSync')).filter(x => !x.startsWith('.'))[0]; assert.deepStrictEqual(new Uint8Array(fs.readFileSync(path.join(music, '7evenMIX SmartSync', file))), data);
    assert.ok(asked.some(a => a.op === 'gotAudio' && a.data.id === 'tr1'), 'Oberfläche wurde benachrichtigt'); });
  await t.test('Entkoppeln vom Handy aus', async () => { const r = await post('/ss/x', await box(P.key, 'h1', { op: 'unpair', d: {}, ts: Date.now(), n: 'z' })); assert.strictEqual(r.status, 200); assert.strictEqual(H.ss(null, 'state').phone, null);
    assert.strictEqual((await post('/ss/x', await box(P.key, 'h1', { op: 'info', ts: Date.now(), n: 'z2' }))).status, 410); });
  SSM.stop();
});
