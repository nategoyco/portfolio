// A quiet page for words: privacy, terms, and when something goes wrong
export default function Doc({ title, children, center }) {
  return (
    <main className={center ? 'doc mid' : 'doc'}>
      <a className="who" href="/"><img src="/img/face.webp" alt="" /><span>{'Nate '}<span className="bl">Goyco</span></span></a>
      <h1>{title}</h1>
      {children}
    </main>
  );
}
