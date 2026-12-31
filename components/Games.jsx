'use client';
import { useEffect } from 'react';

// The shelf. How it moves and sounds is in public/site/games.js
export default function Games({ games, sounds = [] }) {
  useEffect(() => { window.__shelf3d ||= import('./shelf3d'); for (const src of ['/site/click.js', '/site/games.js']) { if (document.querySelector(`script[src="${src}"]`)) continue; const s = document.createElement('script'); s.src = src; s.async = false; document.body.appendChild(s) } }, []);
  const real = games.filter(g => g.cover).length;
  return (
    <main className="gm">
      <header><a className="who" href="/"><img src="/img/face.webp" alt="" /><span>{'Nate '}<span className="bl">Goyco</span></span></a><a className="lk" href="/#about">About</a><button className="lk" id="tune" type="button" aria-pressed="false">Play music</button></header>
      <h1>Games that stuck with me</h1>
      <div id="shelf" tabIndex={0} role="group" data-sounds={JSON.stringify(sounds)} aria-roledescription="carousel" aria-label="Games. Use the left and right arrow keys to browse, and Enter to pick one up, open it and take out the disc."><canvas id="cases" aria-hidden="true" /></div>
      <div className="what"><div aria-live="polite"><h2 id="g-name">{games[3].title}</h2><p id="g-on">{games[3].on}, {games[3].year}</p><p id="g-song" /></div><p id="g-say" /><div className="do"><button type="button" id="g-open">Pick it up</button><button type="button" id="g-turn">Turn it over</button><button type="button" id="g-back" hidden>Put it away</button><button type="button" id="g-prev" aria-label="Previous game">←</button><button type="button" id="g-next" aria-label="Next game">→</button></div></div>
      <p className="src">{real < games.length ? 'Some covers are stand-ins for now. ' : ''}{'Cover scans from '}<a href="https://www.gametdb.com/">GameTDB</a>{' and '}<a href="https://www.thecoverproject.net/">The Cover Project</a>. Spider-Man 2 disc by starbreeze20. Artwork belongs to its publishers.</p>
      <ul className="hid">{games.map(g => <li key={g.key}>{g.title}, {g.on}, {g.year}</li>)}</ul>
      <script type="application/json" id="games" dangerouslySetInnerHTML={{ __html: JSON.stringify(games).replace(/</g, '\\u003c') }} />
    </main>
  );
}
