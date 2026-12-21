// The picture that shows when a portal or invite link is shared (iMessage, Slack, email and the rest).
import { ImageResponse } from 'next/og';
import fs from 'node:fs/promises';
import path from 'node:path';
import portal from '../../../lib/api/portal';

export const runtime = 'nodejs';
const file = n => fs.readFile(path.join(process.cwd(), 'lib/og', n));
const INK = '#0d0d0c', EMBER = '#ff4a14', PAPER = '#f6f5f2';

export async function GET(req) {
  const q = new URL(req.url).searchParams, invite = q.get('i') === '1';
  const c = await portal.shareInfo(String(q.get('c') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60));
  const [inter4, inter5, respira, face, bg] = await Promise.all([file('inter-400.woff'), file('inter-500.woff'), file('respira.otf'), file('face.png'), file('bg.png')]);
  let logo = null;
  if (c?.logo) { const l = await portal.logoBytes(c.logo); if (l && /png|jpe?g|svg|gif/.test(l.type)) logo = `data:${l.type};base64,${l.buf.toString('base64')}` }
  const col = c?.color || INK, n = parseInt(col.slice(1), 16), lum = (0.2126 * (n >> 16) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255;
  const initials = (c?.name || 'NG').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const name = c?.name || 'Your';
  const big = name.length > 22 ? 76 : 92;

  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: PAPER, fontFamily: 'Inter', color: INK, position: 'relative' }}>
      <img src={`data:image/png;base64,${bg.toString('base64')}`} width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        <div style={{ width: 96, height: 96, borderRadius: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', background: logo ? '#fff' : col, color: lum > .62 ? INK : '#fff', fontSize: 38, fontWeight: 500, boxShadow: '0 10px 30px rgba(13,13,12,.12)', overflow: 'hidden' }}>
          {logo ? <img src={logo} width={80} height={80} style={{ objectFit: 'contain' }} /> : initials}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 22, letterSpacing: 3, color: EMBER, fontWeight: 500 }}>{invite ? 'YOU’RE INVITED' : 'CLIENT PORTAL'}</div>
          <div style={{ fontSize: 28, color: '#6b6b66', marginTop: 4 }}>with Nate Goyco</div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: big, fontWeight: 500, letterSpacing: -3.5, lineHeight: 1.02, maxWidth: 1040 }}>{c ? name : 'Nate Goyco'}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', fontSize: big, fontWeight: 500, letterSpacing: -3.5, lineHeight: 1.1 }}>
          <span>{invite ? 'portal is ' : 'client '}</span><span style={{ fontFamily: 'Respira', color: EMBER, letterSpacing: 0, marginLeft: 18 }}>{invite ? 'ready.' : 'portal.'}</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img src={`data:image/png;base64,${face.toString('base64')}`} width={56} height={56} style={{ borderRadius: 28 }} />
          <div style={{ display: 'flex', fontSize: 28, alignItems: 'baseline' }}><span>Nate</span><span style={{ fontFamily: 'Respira', marginLeft: 10, fontSize: 32 }}>Goyco</span></div>
        </div>
        <div style={{ fontSize: 26, color: '#6b6b66' }}>{invite ? 'Tap to set up your login' : 'nategoyco.com/client'}</div>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: 'Inter', data: inter4, weight: 400 }, { name: 'Inter', data: inter5, weight: 500 }, { name: 'Respira', data: respira, weight: 400 }],
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } }
  );
}
