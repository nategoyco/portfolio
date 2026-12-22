// Face ID, Touch ID, Windows Hello and the rest. The device keeps the private half; only a public key is saved here.
const W = () => import('@simplewebauthn/server');
const host = req => String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
const rp = req => host(req).replace(/:\d+$/, '').replace(/^www\./, '');
const origin = req => (/^localhost(:|$)/.test(host(req)) && process.env.NODE_ENV !== 'production' ? 'http://' : 'https://') + host(req);
module.exports = {
  async createOptions(req, { id, name, label, have }) {
    return (await W()).generateRegistrationOptions({ rpName: 'Nate Goyco client portal', rpID: rp(req), userID: new TextEncoder().encode(id), userName: name, userDisplayName: label, attestationType: 'none', excludeCredentials: have.map(k => ({ id: k.id, transports: k.tr })), authenticatorSelection: { residentKey: 'required', userVerification: 'required' } });
  },
  async created(req, response, challenge) {
    const v = await (await W()).verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: origin(req), expectedRPID: rp(req), requireUserVerification: true }).catch(() => ({})); if (!v.verified) return null;
    const c = v.registrationInfo.credential; return { id: c.id, pk: Buffer.from(c.publicKey).toString('base64url'), n: c.counter, tr: (c.transports || []).slice(0, 6), at: Date.now() };
  },
  async loginOptions(req) { return (await W()).generateAuthenticationOptions({ rpID: rp(req), userVerification: 'required' }) },
  // the new counter when it checks out, or null
  async check(req, response, challenge, k) {
    const v = await (await W()).verifyAuthenticationResponse({ response, expectedChallenge: challenge, expectedOrigin: origin(req), expectedRPID: rp(req), requireUserVerification: true, credential: { id: k.id, publicKey: new Uint8Array(Buffer.from(k.pk, 'base64url')), counter: k.n || 0, transports: k.tr } }).catch(() => ({})); return v.verified ? v.authenticationInfo.newCounter : null;
  },
};
