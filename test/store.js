// A pretend version of the storage and email services, so tests never touch anything real. All people and churches here are made up.
const crypto = require('crypto'), path = require('path');
Object.assign(process.env, { BLOB_READ_WRITE_TOKEN: 'test', PORTAL_SECRET: 'test-secret', CMS_PASSWORD: 'studio-pass', RESEND_API_KEY: 'test', NATE_EMAIL: 'studio@example.com' });
for (const k of ['VERCEL_ENV', 'PORTAL_SANDBOX', 'GITHUB_TOKEN', 'CRON_SECRET', 'DROPBOX_APP_KEY', 'DROPBOX_APP_SECRET', 'PORTAL_ADMIN_PASSWORD']) delete process.env[k];
const files = new Map(), mail = [], etag = b => crypto.createHash('md5').update(b).digest('hex'); let down = false;
const id = require.resolve('@vercel/blob'); require(id);
require.cache[id].exports = {
  get: async p => { if (down) throw new Error('storage is down'); const f = files.get(p); return f ? { statusCode: 200, stream: new Response(f.b).body, blob: { etag: etag(f.b), contentType: f.t, size: f.b.length } } : null },
  put: async (p, d, o = {}) => { if (down) throw new Error('storage is down'); if (o.ifMatch && etag(files.get(p)?.b || '') !== o.ifMatch) throw new Error('precondition failed'); if (o.allowOverwrite === false && files.has(p)) throw new Error('already exists'); files.set(p, { b: Buffer.from(d), t: o.contentType || '', at: Date.now() }); return { pathname: p } },
  list: async ({ prefix }) => ({ blobs: [...files].filter(([k]) => k.startsWith(prefix)).map(([k, f]) => ({ url: k, pathname: k, uploadedAt: new Date(f.at || Date.now()) })), hasMore: false }),
  del: async u => { [u].flat().forEach(x => files.delete(x)) }
};
const real = global.fetch; global.fetch = async (u, o = {}) => { if (String(u).startsWith('https://api.resend.com/')) { mail.push(JSON.parse(o.body)); return new Response('{}') } if (/^http:\/\/127\.0\.0\.1/.test(String(u))) return real(u, o); throw new Error('Tests can’t reach the internet: ' + u) };
const json = (p, d) => files.set(p, { b: Buffer.from(JSON.stringify(d)), t: 'application/json', at: Date.now() }), read = p => files.has(p) ? JSON.parse(files.get(p).b) : null;
const user = (email, name, password) => ({ email, name, salt: 'salt', hash: crypto.scryptSync(password, 'salt', 32).toString('base64url'), onboarded: 1, look: 1 });
const now = Date.now(), day = n => new Date(now + n * 864e5).toISOString().slice(0, 10);
const card = (id, title, status, o = {}) => ({ id, title, body: '', type: 'social', status, due: day(7), priority: 'normal', items: [], round: 0, ver: 0, created: now - 1e7 + (o.n || 0), updated: now, by: 'Alex Example', files: [], cover: null, comments: [], ...o });
function reset() {
  files.clear(); mail.length = 0; down = false;
  json('portal/clients.json', { clients: [{ id: 'one', slug: 'first-example', name: 'First Example', color: '#1f6f5c', logo: null, created: now, users: [user('alex@example.com', 'Alex Example', 'alex-password'), user('sam@example.com', 'Sam Example', 'sam-password')] }, { id: 'two', slug: 'second-example', name: 'Second Example', color: '#884422', logo: null, created: now, users: [user('kim@example.com', 'Kim Example', 'kim-password')] }] });
  json('portal/c/one/board.json', { cards: [card('a1', 'Spring series', 'req', { n: 1, items: [{ id: 'i1', text: 'Main slide', done: false }], files: [{ p: 'portal/c/one/f/ref.webp', name: 'ref.webp', type: 'image/webp', size: 9, by: 'Alex Example', at: now }] }), card('a2', 'Summer shirts', 'doing', { n: 2 }), card('a3', 'Welcome cards', 'review', { n: 3, ver: 1, files: [{ p: 'portal/c/one/f/art.webp', name: 'art.webp', type: 'image/webp', size: 9, by: 'Nate', at: now, work: true, v: 1 }], comments: [{ id: 'm1', by: 'Alex Example', e: 'alex@example.com', text: 'Love it', files: [], at: now }, { id: 'm2', by: 'Sam Example', e: 'sam@example.com', text: 'Me too', files: [], at: now }] })], kit: {} });
  json('portal/c/two/board.json', { cards: [card('b1', 'Private project', 'doing', { by: 'Kim Example' })], kit: {} }); json('portal/settings.json', {});
  const pic = require('fs').readFileSync(path.join(__dirname, '../public/img/next.webp')); for (const n of ['ref', 'art']) files.set(`portal/c/one/f/${n}.webp`, { b: pic, t: 'image/webp' });
}
module.exports = { files, mail, json, read, reset, setDown: v => down = v };
