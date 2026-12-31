'use client';
import { useEffect } from 'react';

// The shelf. How it moves and sounds is in public/site/games.js
const Arrow = ({ back }) => <svg viewBox="0 0 16 16" aria-hidden="true"><path d={back ? 'M13.5 8h-11M7 3.5 2.5 8 7 12.5' : 'M2.5 8h11M9 3.5 13.5 8 9 12.5'} /></svg>;
export default function Games({ games, sounds = [] }) {
  useEffect(() => { window.__shelf3d ||= import('./shelf3d'); for (const src of ['/site/click.js', '/site/games.js']) { if (document.querySelector(`script[src="${src}"]`)) continue; const s = document.createElement('script'); s.src = src; s.async = false; document.body.appendChild(s) } }, []);
  const real = games.filter(g => g.cover).length;
  const first = games[0];
  return (
    <main className="gm">
      <link rel="prefetch" href="/" />
      <nav id="nav" aria-label="Main"><a className="who" href="/" aria-label="Nate Goyco, home"><img src="/img/face.webp" alt="" /><span>{'Nate '}<span className="bl">Goyco</span></span></a><a className="lk" href="/#all">Work</a><a className="lk" href="/#services">Services</a><a className="lk" href="/#pricing">Pricing</a><a className="lk" href="/#about">About</a><a className="btn solid" href="/#contact">Start a project</a><button id="sound" aria-label="Click sounds" aria-pressed="true"><svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path className="on" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/><path className="off" d="M16 9.7l4.6 4.6M20.6 9.7L16 14.3"/></svg></button></nav>
      <div className="head"><a className="btn" id="g-about" href="/#about" aria-label="Back to About"><Arrow back />About</a><h1>{'My '}<span className="bl">games</span></h1><p>Pick one up and spin it.</p></div>
      <div className="bar"><div className="pick" id="g-list" role="group" aria-label="Games">{games.map((g, i) => <button type="button" key={g.key} data-i={i} aria-pressed={!i}>{g.title}</button>)}</div>
        <div className="views" role="group" aria-label="View"><button className="btn ic" type="button" id="v-flow" aria-label="Shelf" aria-pressed="true"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="2.5" width="6" height="11" rx="1" /><path d="M2 4.5v7M14 4.5v7" /></svg></button><button className="btn ic" type="button" id="v-time" aria-label="Timeline" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 13.8h13M2.5 11V8h3v3zM6.5 11V3h3v8zM10.5 11V6h3v5z" /></svg></button></div></div>
      <div id="shelf" tabIndex={0} role="group" data-sounds={JSON.stringify(sounds)} aria-roledescription="carousel" aria-label="Games. Use the left and right arrow keys to browse, and Enter to pick one up, open it and take out the disc."><canvas id="cases" aria-hidden="true" /><div id="axis" aria-hidden="true" /></div>
      <div className="dock">
        <div className="name"><button className="btn ic" type="button" id="g-prev" aria-label="Previous game"><Arrow back /></button><div aria-live="polite"><h2 id="g-name">{first.title}</h2><p id="g-on">{first.on}, {first.year}</p></div><button className="btn ic" type="button" id="g-next" aria-label="Next game"><Arrow /></button></div>
        <div className="acts"><button className="btn solid" type="button" id="g-open">Pick it up</button><button className="btn" type="button" id="g-book" hidden>Take out the manual</button><button className="btn" type="button" id="g-turn">Turn it over</button><button className="btn" type="button" id="g-back" hidden>Put it away</button>
          <div className="deck" hidden><button type="button" id="g-play" aria-label="Pause music"><svg viewBox="0 0 16 16" aria-hidden="true"><path className="go" d="M4.5 2.6v10.8L13.4 8z" /><path className="hold" d="M4 3h2.8v10H4zM9.2 3H12v10H9.2z" /></svg></button><canvas id="g-wave" aria-hidden="true" /><div><p id="g-song" /><p id="g-by" /></div></div></div>
      </div>
      <p className="src">{real < games.length ? 'Some covers are stand-ins for now. ' : ''}{'Cover scans from '}<a href="https://www.gametdb.com/">GameTDB</a>{' and '}<a href="https://www.thecoverproject.net/">The Cover Project</a>. Spider-Man 2 disc by starbreeze20. Artwork belongs to the respective publishers.</p>
      <script type="application/json" id="games" dangerouslySetInnerHTML={{ __html: JSON.stringify(games).replace(/</g, '\\u003c') }} />
    </main>
  );
}
