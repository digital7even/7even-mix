'use strict';
// Tags schreiben (src/core/tagedit.js) und wieder lesen (src/core/tags.js): Audio bleibt unverändert, fremde Angaben bleiben erhalten
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const CORE = path.join(__dirname, '..', 'src', 'core');
const ctx = vm.createContext({ Blob, TextDecoder, TextEncoder, console, Uint8Array });
vm.runInContext(['tags.js', 'id3.js', 'tagedit.js'].map(f => fs.readFileSync(path.join(CORE, f), 'utf8')).join('\n') + '\nthis.tagWrite = tagWrite; this.readTags = readTags; this.id3Tag = id3Tag; this.tagFormat = tagFormat;', ctx);
const F = { title: 'Neon Skyline (Extended Mix)', artist: 'Kairo Vale', album: 'Neon Skyline EP', genre: 'Hardstyle', year: '2026', bpm: '150', key: 'Am', comment: 'Starker Drop', label: 'Skyline Records', rating: 4 };
const PIC = { mime: 'image/png', data: new Uint8Array(400).map((_, i) => (i * 7) & 255) };
const audio = new Uint8Array(5000).map((_, i) => (i * 13 + 5) & 255);
const cat = (...a) => Buffer.concat(a.map(x => Buffer.from(x)));
const le32 = v => Buffer.from([v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24 & 255]), be32 = v => Buffer.from([v >>> 24 & 255, v >> 16 & 255, v >> 8 & 255, v & 255]);
const read = async u8 => JSON.parse(JSON.stringify(await ctx.readTags(new Blob([u8])), (k, v) => k === 'pic' ? { mime: v.mime, n: v.data.length } : v));
const check = (got, pic) => { for (const k of ['title', 'artist', 'album', 'genre', 'year', 'key', 'comment', 'label']) assert.strictEqual(got[k], F[k], k); assert.strictEqual(+got.bpm, 150); assert.strictEqual(got.rating, 4); if (pic) assert.deepStrictEqual(got.pic, { mime: 'image/png', n: 400 }); };
const tail = (u8, n) => Buffer.from(u8.subarray(u8.length - n));

test('MP3 mit vorhandenem ID3: neue Angaben, fremder Frame bleibt, Audio unverändert', async () => {
  const old = ctx.id3Tag({ title: 'Alt', artist: 'Alt' }), mp3 = cat(old, [0xFF, 0xFB, 0x90, 0x00], audio);
  const out = ctx.tagWrite(new Uint8Array(mp3), F, PIC); check(await read(out), true);
  assert.deepStrictEqual(tail(out, audio.length + 4), cat([0xFF, 0xFB, 0x90, 0x00], audio));
  assert.ok(Buffer.from(out).includes(Buffer.from('TPE2')), 'TPE2 aus dem alten Tag bleibt');
  const again = ctx.tagWrite(out, { ...F, title: 'Neu' }, undefined), g = await read(again); assert.strictEqual(g.title, 'Neu'); assert.deepStrictEqual(g.pic, { mime: 'image/png', n: 400 }, 'Cover bleibt');
  const nop = ctx.tagWrite(again, F, null); assert.strictEqual((await read(nop)).pic, undefined, 'Cover entfernt');
});
test('MP3 ohne ID3 bekommt einen Tag vorne', async () => {
  const mp3 = cat([0xFF, 0xFB, 0x90, 0x00], audio), out = ctx.tagWrite(new Uint8Array(mp3), F, PIC);
  check(await read(out), true); assert.deepStrictEqual(tail(out, mp3.length), mp3);
});
test('FLAC: Vorbis-Kommentar und Bild, andere Kommentare bleiben', async () => {
  const si = Buffer.alloc(34, 1), vendor = Buffer.from('ref'), c1 = Buffer.from('TITLE=Alt'), c2 = Buffer.from('REPLAYGAIN_TRACK_GAIN=-6.0 dB');
  const vc = cat(le32(vendor.length), vendor, le32(2), le32(c1.length), c1, le32(c2.length), c2);
  const flac = cat('fLaC', [0, 0, 0, 34], si, [0x84, vc.length >> 16, vc.length >> 8 & 255, vc.length & 255], vc, audio);
  const out = ctx.tagWrite(new Uint8Array(flac), F, PIC); check(await read(out), true);
  assert.deepStrictEqual(tail(out, audio.length), Buffer.from(audio)); assert.ok(Buffer.from(out).includes(c2), 'ReplayGain bleibt');
});
test('WAV und AIFF: ID3-Chunk, Größe im Kopf stimmt', async () => {
  const fmt = cat('fmt ', le32(16), Buffer.alloc(16, 2)), data = cat('data', le32(audio.length), audio), body = cat('WAVE', fmt, data);
  const wav = ctx.tagWrite(new Uint8Array(cat('RIFF', le32(body.length), body)), F, PIC); check(await read(wav), true);
  assert.strictEqual(Buffer.from(wav).readUInt32LE(4), wav.length - 8); assert.ok(Buffer.from(wav).includes(data));
  const comm = cat('COMM', be32(18), Buffer.alloc(18, 3)), ssnd = cat('SSND', be32(audio.length), audio), ab = cat('AIFF', comm, ssnd);
  const aif = ctx.tagWrite(new Uint8Array(cat('FORM', be32(ab.length), ab)), F, PIC); check(await read(aif), true);
  assert.strictEqual(Buffer.from(aif).readUInt32BE(4), aif.length - 8); assert.ok(Buffer.from(aif).includes(ssnd));
});
test('M4A wird nicht verändert', () => { assert.strictEqual(ctx.tagWrite(new Uint8Array(cat(be32(24), 'ftypM4A ', Buffer.alloc(12))), F, PIC), null); });
