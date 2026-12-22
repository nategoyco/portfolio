// Final folders for a project. They live in Nate's Dropbox when it's connected, and in the portal's own storage when it isn't.
const dbx = require('./dropbox');
const safe = (s, n = 80) => String(s || '').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[ .]+|[ .]+$/g, '').slice(0, n).trim() || 'Untitled';
const okPath = p => typeof p === 'string' && p.length < 900 && !!p && !p.startsWith('/') && !p.split('/').some(x => !x || x === '.' || x === '..');
// everything in a Dropbox folder, as paths inside it. null when the folder isn't there
async function listDir(rt, dir) {
  let r; try { r = await dbx.rpc(rt, 'files/list_folder', { path: dir, recursive: true, limit: 2000 }) } catch (e) { if (e.missing) return null; throw e }
  const out = []; for (let i = 0; i < 20; i++) { r.entries.forEach(e => { if (e['.tag'] === 'file' && !/(^|\/)(\.|Thumbs\.db|desktop\.ini)/i.test(e.path_display.slice(dir.length + 1))) out.push({ path: e.path_display.slice(dir.length + 1), size: e.size || 0, rev: e.rev }) }); if (!r.has_more) break; r = await dbx.rpc(rt, 'files/list_folder/continue', { cursor: r.cursor }) }
  return out;
}
const sum = L => ({ n: L.length, size: L.reduce((a, f) => a + (f.size || 0), 0), dirs: new Set(L.map(f => f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : '').filter(Boolean)).size });

// ---- one download that opens into a tidy folder, streamed straight through so nothing is held in memory
const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
async function streamZip(res, name, list, open) {
  res.setHeader('Content-Type', 'application/zip'); res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('Content-Disposition', `attachment; filename="${name.replace(/[^\x20-\x7e]|"/g, '')}.zip"; filename*=UTF-8''${encodeURIComponent(name)}.zip`);
  const D = new Date(), time = D.getHours() << 11 | D.getMinutes() << 5 | D.getSeconds() >> 1, date = (D.getFullYear() - 1980) << 9 | (D.getMonth() + 1) << 5 | D.getDate(), dir = []; let off = 0, dead = false; res.on('close', () => { dead = !res.writableEnded });
  const w = async b => { off += b.length; if (!res.write(b)) await new Promise(y => { const d = () => { res.off('drain', d); res.off('close', d); y() }; res.once('drain', d); res.once('close', d) }) };
  for (const f of list) {
    if (dead) return; const nm = Buffer.from(`${name}/${f.path}`), at = off, r = (await open(f)).getReader(), h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0808, 6); h.writeUInt16LE(time, 10); h.writeUInt16LE(date, 12); h.writeUInt32LE(f.size >>> 0, 18); h.writeUInt32LE(f.size >>> 0, 22); h.writeUInt16LE(nm.length, 26); await w(h); await w(nm);
    let c = 0xffffffff, n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; if (dead) { r.cancel().catch(() => {}); return } for (let i = 0; i < value.length; i++) c = T[(c ^ value[i]) & 255] ^ (c >>> 8); n += value.length; await w(Buffer.from(value.buffer, value.byteOffset, value.length)) } c = (c ^ 0xffffffff) >>> 0;
    const d = Buffer.alloc(16); d.writeUInt32LE(0x08074b50, 0); d.writeUInt32LE(c, 4); d.writeUInt32LE(n, 8); d.writeUInt32LE(n, 12); await w(d);
    const e = Buffer.alloc(46); e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(20, 4); e.writeUInt16LE(20, 6); e.writeUInt16LE(0x0808, 8); e.writeUInt16LE(time, 12); e.writeUInt16LE(date, 14); e.writeUInt32LE(c, 16); e.writeUInt32LE(n, 20); e.writeUInt32LE(n, 24); e.writeUInt16LE(nm.length, 28); e.writeUInt32LE(at, 42); dir.push(e, nm);
  }
  const start = off, cd = Buffer.concat(dir); await w(cd); const z = Buffer.alloc(22); z.writeUInt32LE(0x06054b50, 0); z.writeUInt16LE(list.length, 8); z.writeUInt16LE(list.length, 10); z.writeUInt32LE(cd.length, 12); z.writeUInt32LE(start, 16); res.end(z);
}
module.exports = { safe, okPath, listDir, sum, streamZip };
