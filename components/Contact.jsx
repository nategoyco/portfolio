import Character from './Character';

export default function Contact() {
  return (
    <section className="stop txt" tabIndex={0} id="contact" data-label="Contact" aria-label="Contact">
      <div className="page">
        <footer className="signoff">
          <div className="invitation">
            <h2><button data-ask="">Let’s make something ↗</button></h2>
          </div>
          <div className="directory">
            <div><Character name="Nate" />
              <button data-to="all">Work</button><button data-to="services">Services</button>
              <button data-to="pricing">Pricing</button><button data-to="about">About</button>
            </div>
            <div><Character name="Play" />
              <a href="#book" data-book="">Book a call ↗</a>
              <a href="/client">Client portal ↗</a>
            </div>
            <div><Character name="Pulse" />
              <a href="https://instagram.com/nategoyco">Instagram ↗</a>
              <button id="keep">Keep me posted</button>
            </div>
            <div><Character name="Flash" />
              <button data-to="home" aria-label="Back to top">Back to top ↑</button>
            </div>
          </div>
          <div className="fineprint"><span>© {new Date().getFullYear()} Nate Goyco · New Jersey, USA</span>
            <a href="/privacy">Privacy</a><a href="/terms">Terms</a>
          </div>
        </footer>
      </div>
    </section>
  );
}
