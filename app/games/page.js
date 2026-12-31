import fs from 'node:fs';
import path from 'node:path';
import { GAMES } from '../../lib/games';
import Games from '../../components/Games';
export const metadata = { title: 'Games, Nate Goyco', description: 'A shelf of the games that stuck with me.', alternates: { canonical: '/games' } };
// pictures are used as soon as they are there: public/games/halo-3.jpg for the sleeve, halo-3-disc.png for the disc, and public/games/sounds for noises
const files = d => { try { return fs.readdirSync(path.join(process.cwd(), 'public/games', d)).filter(n => /\.\w+$/.test(n)) } catch { return [] } };
const base = n => n.replace(/\.\w+$/, '');
export default function Page() { const f = files('.').filter(n => /\.(jpe?g|png|webp|avif)$/i.test(n)); return <Games sounds={files('sounds')} games={GAMES.map(g => ({ ...g, cover: f.find(n => base(n) === g.key), disc: f.find(n => base(n) === g.key + '-disc'), inside: f.find(n => base(n) === g.key + '-inside'), manual: f.find(n => base(n) === g.key + '-manual') }))} /> }
