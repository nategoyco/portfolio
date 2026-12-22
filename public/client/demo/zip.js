// One download that opens into a tidy folder. Files go in as they are, nothing is squeezed or changed.
const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0 };
// list: [{ path, blob }]. Returns a Blob
export async function zip(list, onStep) {
  const parts = [], dir = [], enc = new TextEncoder(), D = new Date(), time = D.getHours() << 11 | D.getMinutes() << 5 | D.getSeconds() >> 1, date = (D.getFullYear() - 1980) << 9 | (D.getMonth() + 1) << 5 | D.getDate(); let off = 0;
  for (let i = 0; i < list.length; i++) { const { path, blob } = list[i], name = enc.encode(path), c = crc(new Uint8Array(await blob.arrayBuffer())), h = new DataView(new ArrayBuffer(30)), e = new DataView(new ArrayBuffer(46)), S = blob.size;
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, c, true); h.setUint32(18, S, true); h.setUint32(22, S, true); h.setUint16(26, name.length, true);
    e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x0800, true); e.setUint16(12, time, true); e.setUint16(14, date, true); e.setUint32(16, c, true); e.setUint32(20, S, true); e.setUint32(24, S, true); e.setUint16(28, name.length, true); e.setUint32(42, off, true);
    parts.push(h.buffer, name, blob); dir.push(e.buffer, name); off += 30 + name.length + S; onStep?.((i + 1) / list.length) }
  const size = dir.reduce((a, b) => a + b.byteLength, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, list.length, true); z.setUint16(10, list.length, true); z.setUint32(12, size, true); z.setUint32(16, off, true);
  return new Blob([...parts, ...dir, z.buffer], { type: 'application/zip' });
}
