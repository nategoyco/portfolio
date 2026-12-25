import Doc from '../components/Doc';
export const metadata = { title: 'Page not found, Nate Goyco', robots: { index: false } };
export default function NotFound() {
  return <Doc title="That page isn’t here" center><p>The link might be old, or there’s a typo in it.</p><p className="acts"><a className="btn solid" href="/">Go to the home page</a><a className="btn" href="/client?signin=1">Client portal</a></p></Doc>;
}
