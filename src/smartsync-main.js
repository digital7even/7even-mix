'use strict';
// SmartSync im Hauptprozess: kleiner Server im WLAN, Koppeln mit dem Handy, Verschlüsselung.
// Die Inhalte (Playlists, Mixe, Tracks) verarbeitet die Oberfläche; hier wird nur entschlüsselt, weitergereicht und verschlüsselt geantwortet.
// Koppeln: beide Seiten erzeugen ein ECDH-Schlüsselpaar (P-256). Aus dem gemeinsamen Geheimnis und dem Code (QR: zusätzlich ein Zufallswert)
// entsteht der Schlüssel; beide bestätigen ihn per HMAC. Danach ist jede Nachricht mit AES-256-GCM verschlüsselt.
const http = require('http');
const dgram = require('dgram');
const crypto = require('crypto');
const os = require('os');
const fs = require('fs');
const path = require('path');
const qrMatrix = require('./qr');

const PORT = 47860, DPORT = 47861, VER = 1, PAIR_MS = 5 * 60 * 1000, MAX_TRIES = 5;
const b64 = b => Buffer.from(b).toString('base64'), unb64 = s => Buffer.from(String(s || ''), 'base64');
const hkdf = (ikm, salt, info) => Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, 32));
const hmac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);

// Schlüssel aus dem Koppeln: identisch zur Handy-Seite (WebCrypto)
function pairKey(shared, secret, pubPhone, pubPc) {
  const salt = crypto.createHash('sha256').update('7evenMIX SmartSync ' + secret).digest();
  return hkdf(shared, salt, Buffer.concat([Buffer.from('7evenMIX SmartSync 1|'), pubPhone, pubPc]));
}
function seal(key, id, obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); c.setAAD(Buffer.from(id));
  const ct = Buffer.concat([c.update(Buffer.from(JSON.stringify(obj))), c.final(), c.getAuthTag()]);
  return { iv: b64(iv), ct: b64(ct) };
}
function open(key, id, box) {
  const iv = unb64(box.iv), all = unb64(box.ct); if (iv.length !== 12 || all.length < 17) throw new Error('kaputt');
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv); d.setAAD(Buffer.from(id)); d.setAuthTag(all.subarray(all.length - 16));
  return JSON.parse(Buffer.concat([d.update(all.subarray(0, all.length - 16)), d.final()]).toString());
}
// Adressen im lokalen Netz (für den QR-Code)
function lanIps() {
  const out = [];
  for (const [name, l] of Object.entries(os.networkInterfaces())) for (const a of l || [])
    if (a.family === 'IPv4' && !a.internal && !/^169\.254\./.test(a.address) && !/vbox|vmnet|docker|veth|virtual|wsl|hyper-v/i.test(name)) out.push(a.address);
  return out.slice(0, 3);
}

module.exports = function smartSync({ ipcMain, safeStorage, dataDir, musicDir, getWin, log, version }) {
  const FILE = path.join(dataDir, 'smartsync.json');
  let st = { pcId: '', phone: null };
  try { st = Object.assign(st, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch { }
  if (!st.pcId) st.pcId = crypto.randomBytes(8).toString('hex');
  const save = () => { try { fs.writeFileSync(FILE, JSON.stringify(st)); } catch (e) { log('SmartSync', 'Speichern fehlgeschlagen: ' + e.message); } };
  save();
  const name = () => { const h = os.hostname().replace(/\.local$/i, ''); return h || 'PC'; };
  // Schlüssel des Handys: mit dem Schlüsselbund des Systems verschlüsselt abgelegt
  const keyOf = () => { const p = st.phone; if (!p || !p.key) return null;
    try { return p.enc ? unb64(safeStorage.decryptString(unb64(p.key))) : unb64(p.key); } catch { return null; } };
  const keySave = k => { const enc = !!(safeStorage && safeStorage.isEncryptionAvailable && safeStorage.isEncryptionAvailable());
    return { key: enc ? b64(safeStorage.encryptString(b64(k))) : b64(k), enc }; };

  let pairing = null, server = null, udp = null, lastSeen = 0, port = PORT;
  const seen = new Map(); // Einmalwerte der letzten Nachrichten (gegen Wiederholen)
  const send = (ch, d) => { const w = getWin(); if (w && !w.isDestroyed()) w.webContents.send(ch, d); };
  const evt = (type, extra) => send('ss-evt', Object.assign({ type }, extra || {}));

  // Anfragen an die Oberfläche weiterreichen und auf die Antwort warten
  let rid = 0; const waiting = new Map();
  ipcMain.handle('ss-res', (_e, id, res) => { const w = waiting.get(id); if (w) { waiting.delete(id); clearTimeout(w.t); w.ok(res); } return true; });
  const ask = (op, data) => new Promise((ok, no) => {
    const w = getWin(); if (!w || w.isDestroyed()) return no(new Error('7evenMIX ist nicht bereit'));
    const id = ++rid, t = setTimeout(() => { waiting.delete(id); no(new Error('Zeitüberschreitung')); }, 120000);
    waiting.set(id, { ok, t }); w.webContents.send('ss-req', { id, op, data });
  });

  const info = () => ({ app: '7evenMIX', v: VER, ver: version, name: name(), id: st.pcId, port, pairing: !!(pairing && pairing.exp > Date.now()), paired: !!st.phone });
  async function handle(url, body) {
    if (url === '/ss/hello') return info();
    if (url === '/ss/pair1') {
      if (!pairing || pairing.exp < Date.now()) throw Object.assign(new Error('Koppeln ist am PC nicht geöffnet'), { code: 403 });
      const pub = unb64(body.pub); if (pub.length !== 65 || !body.dev || !body.dev.id) throw Object.assign(new Error('Ungültige Anfrage'), { code: 400 });
      const shared = pairing.ecdh.computeSecret(pub), secret = body.qr ? pairing.pt : pairing.code;
      const sid = crypto.randomBytes(8).toString('hex'); if (pairing.sess.size >= 20) pairing.sess.delete(pairing.sess.keys().next().value); // nicht beliebig viele offene Versuche
      pairing.sess.set(sid, { key: pairKey(shared, secret, pub, pairing.pub), dev: { id: String(body.dev.id).slice(0, 40), name: String(body.dev.name || 'Handy').slice(0, 60) } });
      return { sid, pub: b64(pairing.pub) };
    }
    if (url === '/ss/pair2') {
      const s = pairing && pairing.sess.get(body.sid); if (!s || pairing.exp < Date.now()) throw Object.assign(new Error('Koppeln abgelaufen'), { code: 403 });
      if (!same(unb64(body.mac), hmac(s.key, 'phone'))) {
        pairing.sess.delete(body.sid);
        if (++pairing.tries >= MAX_TRIES) { pairing = null; evt('pairing', { open: false, why: 'tries' }); }
        throw Object.assign(new Error('Code falsch'), { code: 401 });
      }
      st.phone = Object.assign({ id: s.dev.id, name: s.dev.name, at: Date.now() }, keySave(s.key)); save();
      pairing = null; lastSeen = Date.now(); log('SmartSync', 'Handy gekoppelt: ' + s.dev.name);
      evt('paired', { phone: { id: st.phone.id, name: st.phone.name } });
      return { mac: b64(hmac(s.key, 'pc')), id: st.pcId, name: name() };
    }
    if (url === '/ss/x') {
      const p = st.phone, key = keyOf();
      if (!p || !key || body.id !== p.id) throw Object.assign(new Error('Nicht gekoppelt'), { code: 410 });
      let msg; try { msg = open(key, p.id, body); } catch { throw Object.assign(new Error('Nicht lesbar'), { code: 401 }); }
      // Schutz gegen wiederholte (mitgeschnittene) Nachrichten: jeder Einmalwert nur einmal, und nichts, was deutlich älter ist als die neueste Nachricht
      const now = Date.now(), ts = +msg.ts || 0; for (const [n, t] of seen) if (now - t > 30 * 6e4) seen.delete(n);
      if (!msg.n || seen.has(msg.n) || Math.abs(now - ts) > 864e5 || ts < (p.maxTs || 0) - 10 * 6e4) throw Object.assign(new Error('Veraltet'), { code: 401 });
      seen.set(msg.n, now); lastSeen = now; evt('seen', { at: now, op: msg.op, pg: msg.pg && typeof msg.pg === 'object' ? msg.pg : null }); // Fortschritt des Handys für die Anzeige
      if (ts > (p.maxTs || 0)) { const was = p.maxTs || 0; p.maxTs = ts; if (ts - was > 6e4) save(); }
      let res;
      if (msg.op === 'unpair') { st.phone = null; save(); evt('unpaired', { by: 'phone' }); res = { ok: true }; }
      else if (msg.op === 'upState' || msg.op === 'up') res = await upload(msg.op, msg.d || {});
      else res = await ask(msg.op, msg.d);
      return seal(key, p.id, { ok: true, n: msg.n, d: res }); // Einmalwert zurück: das Handy nimmt nur die Antwort auf genau diese Anfrage an
    }
    throw Object.assign(new Error('Unbekannt'), { code: 404 });
  }

  // Audio vom Handy: stückweise in eine Zwischendatei schreiben (fortsetzbar), am Ende umbenennen und der Oberfläche melden
  const safeName = n => String(n || 'Track').replace(/[\\/:*?"<>|\x00-\x1f]+/g, '_').replace(/^\.+/, '').slice(0, 150) || 'Track';
  async function upDir() { let d = null; try { d = await ask('upDir', {}); } catch { } d = typeof d === 'string' && path.isAbsolute(d) ? d : path.join(musicDir || dataDir, '7evenMIX SmartSync'); fs.mkdirSync(d, { recursive: true }); return d; }
  async function upload(op, d) {
    const id = String(d.id || '').replace(/[^\w-]/g, ''); if (!id) throw new Error('ID fehlt');
    const dir = await upDir(), part = path.join(dir, '.' + id + '.part');
    const have = fs.existsSync(part) ? fs.statSync(part).size : 0;
    if (op === 'upState') return { off: have };
    const off = +d.off || 0, total = +d.total || 0, buf = Buffer.from(String(d.data || ''), 'base64');
    if (off !== have) return { off: have }; // Lücke oder Wiederholung: Handy setzt an der richtigen Stelle fort
    fs.appendFileSync(part, buf);
    const now = have + buf.length; if (now < total) return { off: now };
    if (now > total) { fs.rmSync(part, { force: true }); throw new Error('Datei beschädigt'); }
    const ext = path.extname(safeName(d.name)), stem = path.basename(safeName(d.name), ext); let dest = path.join(dir, stem + ext), k = 2;
    while (fs.existsSync(dest)) { if (fs.statSync(dest).size === total) { fs.rmSync(part, { force: true }); break; } dest = path.join(dir, `${stem} (${k++})${ext}`); }
    if (fs.existsSync(part)) fs.renameSync(part, dest);
    log('SmartSync', 'Track vom Handy empfangen'); await ask('gotAudio', { id, path: dest });
    return { off: now, done: true };
  }

  function start() {
    if (server) return;
    server = http.createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', 'content-type'); res.setHeader('Cache-Control', 'no-store');
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
      if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
      let n = 0; const ch = [];
      req.on('data', c => { n += c.length; if (n > 64 << 20) { req.destroy(); return; } ch.push(c); });
      req.on('end', async () => {
        let body = {}; try { body = JSON.parse(Buffer.concat(ch).toString() || '{}'); } catch { res.writeHead(400); return res.end(); }
        try { const out = await handle(req.url.split('?')[0], body); res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(out)); }
        catch (e) { res.writeHead(e.code || 500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: e.message })); }
      });
    });
    server.on('error', e => { log('SmartSync', 'Server: ' + e.message); if (e.code === 'EADDRINUSE' && port < PORT + 5) { port++; server.listen(port, '0.0.0.0'); } });
    server.listen(port, '0.0.0.0');
    // Suche im WLAN: das Handy ruft per Broadcast, der PC antwortet mit Name und Port
    try {
      udp = dgram.createSocket({ type: 'udp4', reuseAddr: true });
      udp.on('message', (m, r) => { if (String(m).startsWith('7evenMIX?')) { const b = Buffer.from(JSON.stringify(info())); udp.send(b, r.port, r.address); } });
      udp.on('error', e => log('SmartSync', 'Suche: ' + e.message));
      udp.bind(DPORT);
    } catch (e) { log('SmartSync', 'Suche: ' + e.message); }
  }
  function stop() { try { server && server.close(); } catch { } try { udp && udp.close(); } catch { } server = null; udp = null; }
  const need = () => { if (st.phone || pairing) start(); else stop(); };
  need();

  const pub = () => ({ pcId: st.pcId, name: name(), port, ips: lanIps(), phone: st.phone ? { id: st.phone.id, name: st.phone.name, at: st.phone.at } : null, lastSeen,
    pairing: pairing && pairing.exp > Date.now() ? { code: pairing.code, exp: pairing.exp, qr: pairing.qr } : null });
  ipcMain.handle('ss', (_e, op) => {
    if (op === 'state') return pub();
    if (op === 'pair') {
      const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
      const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0'), pt = crypto.randomBytes(16).toString('base64url');
      start();
      const txt = `7evenmix:ss?h=${lanIps().join(',')}&p=${port}&t=${pt}&c=${code}&i=${st.pcId}&n=${encodeURIComponent(name())}`;
      pairing = { ecdh, pub: ecdh.getPublicKey(), code, pt, exp: Date.now() + PAIR_MS, tries: 0, sess: new Map(), qr: qrMatrix(txt) };
      log('SmartSync', 'Koppeln geöffnet'); return pub();
    }
    if (op === 'pairStop') { pairing = null; need(); return pub(); }
    if (op === 'unpair') { st.phone = null; save(); pairing = null; need(); log('SmartSync', 'Handy entkoppelt'); return pub(); }
    return null;
  });
  return { stop, state: pub };
};
// Für Tests
module.exports.pairKey = pairKey; module.exports.seal = seal; module.exports.open = open;
