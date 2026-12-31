// The picture that shows when a portal or invite link is shared (iMessage, Slack, email and the rest).
import { ImageResponse } from 'next/og';
import fs from 'node:fs/promises';
import path from 'node:path';
import portal from '../../../lib/api/portal';

export const runtime = 'nodejs';
const file = n => fs.readFile(path.join(process.cwd(), 'lib/og', n));
// the made-up clients at /client/demo
const DEMO = { north: { name: 'Northside Church', demo: 'demo-north.png' }, harbor: { name: 'Harbor City' }, ever: { name: 'Evergreen Music' } };

// a logo ready for the dark picture: dark one-colour marks on a clear background turn white, anything solid gets rounded corners
async function ready(buf, type) {
  try {
    const sharp = (await import('sharp')).default, img = sharp(buf, /svg/.test(type) ? { density: 300 } : {}).resize({ width: 760, height: 220, fit: 'inside' }).ensureAlpha();
    const { data, info } = await img.raw().toBuffer({ resolveWithObject: true }); let clear = 0, n = 0, lum = 0, sat = 0;
    for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 40) { clear++; continue } n++; lum += data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11; sat += Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) }
    const solid = clear / (data.length / 4) < .06;
    if (!solid && n && lum / n < 80 && sat / n < 90) for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255;
    const png = await sharp(data, { raw: info }).png().toBuffer(), k = Math.min(380 / info.width, (solid ? 110 : 84) / info.height);
    return { src: `data:image/png;base64,${png.toString('base64')}`, w: Math.round(info.width * k), h: Math.round(info.height * k), solid };
  } catch (e) { console.error('og logo', e.message); return /png|jpe?g|svg|gif/.test(type) ? { src: `data:${type};base64,${buf.toString('base64')}`, w: 104, h: 104, tile: true } : null }
}

export async function GET(req) {
  const q = new URL(req.url).searchParams, invite = q.get('i') === '1', demo = DEMO[q.get('d')];
  const c = demo ? { ...demo, name: String(q.get('nm') || demo.name).slice(0, 40) } : await portal.shareInfo(String(q.get('c') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60));
  const [arealRegular, arealBold, face, bg] = await Promise.all([file('ABCAreal-Regular.ttf'), file('ABCAreal-Bold.ttf'), file('face.png'), file('bg.jpg')]);
  let logo = null;
  if (demo?.demo) logo = await ready(await file(demo.demo), 'image/png');
  else if (c?.logo) { const l = await portal.logoBytes(c.logo); if (l) logo = await ready(l.buf, l.type) }
  const name = c?.name || 'Nate Goyco', big = name.length > 24 ? 62 : name.length > 16 ? 74 : 86;

  const pic = new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 68px', background: '#0b0b0a', fontFamily: 'ABC Areal', color: '#fff', position: 'relative' }}>
      <img src={`data:image/jpeg;base64,${bg.toString('base64')}`} width={1200} height={630} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div style={{ display: 'flex', height: 110, alignItems: 'center' }}>
        {logo ? <div style={{ display: 'flex', ...(logo.tile ? { background: '#fff', borderRadius: 28, padding: 12 } : {}) }}><img src={logo.src} width={logo.w} height={logo.h} style={{ objectFit: 'contain', borderRadius: logo.solid ? 24 : 0 }} /></div>
          : <div style={{ width: 100, height: 100, borderRadius: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: '#0b0b0a', fontSize: 52, fontWeight: 700 }}>{name[0].toUpperCase()}</div>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', width: 570 }}>
        <div style={{ display: 'flex', fontSize: big, textWrap: 'balance', fontWeight: 700, letterSpacing: big * -.045, lineHeight: .98 }}>{invite ? `${name} portal is ready.` : `${name} client portal.`}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <img src={`data:image/png;base64,${face.toString('base64')}`} width={64} height={64} style={{ borderRadius: 32 }} />
        <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 18 }}>
          <div style={{ fontSize: 27, fontWeight: 700, letterSpacing: -.6 }}>Nate Goyco</div>
          <div style={{ fontSize: 25, color: 'rgba(255,255,255,.7)', letterSpacing: -.4 }}>{invite ? 'Tap to set up your login' : 'Projects, files and approvals'}</div>
        </div>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: 'ABC Areal', data: arealRegular, weight: 400 }, { name: 'ABC Areal', data: arealBold, weight: 700 }] }
  );
  // a small JPEG, so every message app is happy to show it
  const png = Buffer.from(await pic.arrayBuffer()), H = { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' };
  try { const sharp = (await import('sharp')).default; return new Response(await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toBuffer(), { headers: { ...H, 'Content-Type': 'image/jpeg' } }) } catch { return new Response(png, { headers: { ...H, 'Content-Type': 'image/png' } }) }
}
