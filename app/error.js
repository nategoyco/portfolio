'use client';
import { useEffect } from 'react';
import Doc from '../components/Doc';
export default function Problem({ error, reset }) {
  useEffect(() => { try { navigator.sendBeacon('/api/oops', new Blob([JSON.stringify({ msg: error?.message, stack: String(error?.stack || '').slice(0, 1500), path: location.pathname })], { type: 'application/json' })) } catch {} }, [error]);
  return <Doc title="Something broke" center><p>That’s on my end. Give it another try.</p><p className="acts"><button className="btn solid" onClick={() => reset()}>Try again</button><a className="btn" href="/">Go to the home page</a></p></Doc>;
}
