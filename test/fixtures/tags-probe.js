'use strict';
// Tags lesen (ID3v2.3/2.4, FLAC, MP4, WAV, AIFF) aus selbst gebauten Dateien. Vergleich mit tags.json.
async function probeTags() {
  const enc = s => Array.from(new TextEncoder().encode(s)), lat = s => Array.from(s, c => c.charCodeAt(0) & 255);
  const be32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], le32 = n => [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255];
  const syn = n => [n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127];
  const img = (k, n) => Array.from({ length: n }, (_, i) => (i * 7 + k) & 255);
  const u16 = s => { const o = [0xff, 0xfe]; for (const c of s) o.push(c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8); return o; };
  const frame = (v, id, body) => lat(id).concat(v === 4 ? syn(body.length) : be32(body.length), [0, 0], body);
  const id3 = (v, frames, ext) => { const body = [].concat(...frames); const e = ext ? (v === 4 ? syn(6).concat([1, 0]) : be32(6).concat([0, 0, 0, 0, 0, 0])) : []; const all = e.concat(body, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); return lat('ID3').concat([v, 0, ext ? 0x40 : 0], syn(all.length), all); };
  const apic = (v, encB, mime, type, desc, data) => frame(v, 'APIC', [encB].concat(lat(mime), [0, type], encB === 1 ? u16(desc).concat([0, 0]) : lat(desc).concat([0]), data));
  const F = {};
  F.id3v3 = id3(3, [frame(3, 'TIT2', [0].concat(lat('Café Titel'))), frame(3, 'TPE1', [1].concat(u16('Künstler'))), apic(3, 0, 'image/png', 0, 'x', img(1, 300)), apic(3, 0, 'image/jpeg', 3, 'front', img(2, 400))]);
  F.id3v4 = id3(4, [frame(4, 'TIT2', [3].concat(enc('Ünïcode ✓'))), frame(4, 'TPE1', [3].concat(enc('Artist'), [0])), apic(4, 1, 'image/jpeg', 3, 'Cover', img(3, 500))], true);
  F.id3v3ext = id3(3, [frame(3, 'TIT2', [0].concat(lat('Ext')))], true);
  F.id3bad = lat('ID3').concat([3, 0, 0], syn(20), lat('ab12'), [0, 0, 0, 1], [0, 0], [0, 65]);
  const vc = enc('ref'); const com = c => le32(enc(c).length).concat(enc(c));
  const vorbis = le32(vc.length).concat(vc, le32(3), com('TITLE=Flac Titel'), com('artist=Flac Künstler'), com('GENRE=x'));
  const pict = be32(3).concat(be32(9), lat('image/png'), be32(0), be32(10), be32(10), be32(24), be32(0), be32(200), img(4, 200));
  const blk = (last, type, b) => [(last ? 128 : 0) | type, b.length >> 16 & 255, b.length >> 8 & 255, b.length & 255].concat(b);
  F.flac = lat('fLaC').concat(blk(0, 0, new Array(34).fill(0)), blk(0, 4, vorbis), blk(1, 6, pict), [1, 2, 3]);
  const atom = (ty, body) => be32(8 + body.length).concat(lat(ty), body);
  const data = (flag, b) => atom('data', [0, 0, 0, flag, 0, 0, 0, 0].concat(b));
  const ilst = atom('ilst', [].concat(atom('©nam', data(1, enc('M4A Titel'))), atom('©ART', data(1, enc('M4A Artist'))), atom('covr', data(14, img(5, 250)))));
  F.mp4 = atom('ftyp', lat('M4A ')).concat(atom('mdat', new Array(40).fill(9)), atom('moov', atom('udta', atom('meta', [0, 0, 0, 0].concat(ilst)))));
  const inner = id3(3, [frame(3, 'TIT2', [0].concat(lat('Wav Titel')))]);
  F.wav = lat('RIFF').concat(le32(0), lat('WAVE'), lat('fmt '), le32(16), new Array(16).fill(0), lat('data'), le32(5), [1, 2, 3, 4, 5, 0], lat('id3 '), le32(inner.length), inner);
  const innerA = id3(4, [frame(4, 'TPE1', [3].concat(enc('Aiff Artist')))]);
  F.aiff = lat('FORM').concat(be32(0), lat('AIFF'), lat('COMM'), be32(18), new Array(18).fill(0), lat('ID3 '), be32(innerA.length), innerA);
  F.none = lat('OggS').concat(new Array(30).fill(0));
  F.empty = [];
  const sum = r => JSON.parse(JSON.stringify(Object.assign({}, r, r.pic ? { pic: { mime: r.pic.mime, n: r.pic.data.length, head: Array.from(r.pic.data.subarray(0, 6)) } } : {})));
  const R = {};
  for (const [k, a] of Object.entries(F)) {
    const u = new Uint8Array(a); R[k] = { tags: sum(await readTags(new Blob([u]))) };
    if (k.startsWith('id3')) R[k].direct = sum(parseID3(u));
  }
  R.u32 = [u32(new Uint8Array([1, 2, 3, 4]), 0), u32le(new Uint8Array([1, 2, 3, 4]), 0), u32(new Uint8Array([255, 255, 255, 255]), 0)];
  return R;
}
