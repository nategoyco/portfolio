'use client';
export default function GlobalError({ reset }) {
  return <html lang="en"><head><link rel="stylesheet" href="/fonts/areal.css"/></head><body style={{ font: '18px/1.5 ABC Areal,system-ui,sans-serif', minHeight: '100vh', margin: 0, display: 'grid', placeContent: 'center', textAlign: 'center', padding: 24 }}><h1>Something broke</h1><p>That’s on my end. Try again in a moment.</p><button style={{ font: 'inherit', padding: '12px 20px', borderRadius: 14, border: 0, background: '#0d0d0c', color: '#fff' }} onClick={() => reset()}>Try again</button></body></html>;
}
