import Character from './Character';

export default function Contact() {
  return (
    <section className="stop txt" tabIndex={0} id="contact" data-label="Contact" aria-label="Contact">
      <div className="page">
        <footer className="signoff">
          <div className="signature"><strong>Nate Goyco</strong><span>New Jersey, USA</span></div>
          <div className="invitation">
            <Character name="Nate" />
            <Character name="Flash" />
            <h2><button data-ask="">Let’s talk<span aria-hidden="true">↗</span></button></h2>
          </div>
          <div className="choices">
            <button data-ask="">Start a project ↗</button>
            <a href="#book" data-book="">Book a call ↗</a>
          </div>
          <div className="directory">
            <div><button data-to="all">Work</button><button data-to="services">Services</button>
              <button data-to="pricing">Pricing</button><button data-to="about">About</button>
            </div>
            <div><a href="https://instagram.com/nategoyco">Instagram ↗</a>
              <a href="/client">Client portal ↗</a><button id="keep">Keep me posted</button>
            </div>
            <div className="friends"><Character name="Pulse" /><Character name="Play" /></div>
          </div>
          <div className="fineprint">
            <span>© {new Date().getFullYear()} Nate Goyco</span>
            <a href="/privacy">Privacy</a><a href="/terms">Terms</a>
            <button data-to="home" aria-label="Back to top"><span>Back to top </span>↑</button>
          </div>
        </footer>
      </div>
    </section>
  );
}
