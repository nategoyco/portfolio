import fs from 'node:fs';
import path from 'node:path';
import { GAMES } from '../../lib/games';
import Games from '../../components/Games';
export const metadata = { title: 'Games, Nate Goyco', description: 'A shelf of the games that stuck with me.', alternates: { canonical: '/games' } };
// a cover is used as soon as there is a picture with the game's name on it
const files = () => { try { return fs.readdirSync(path.join(process.cwd(), 'public/games')) } catch { return [] } };
export default function Page() { const f = files(); return <Games games={GAMES.map(g => ({ ...g, cover: f.find(n => n.replace(/\.(jpe?g|png|webp|avif)$/i, '') === g.key && /\.\w+$/.test(n)) }))} /> }
