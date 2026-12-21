import './globals.css';
import fs from 'node:fs';
import path from 'node:path';

// The hero's covers, read from work.js when the site builds (every /admin publish rebuilds),
// so the browser starts downloading them before any script runs.
function fanCovers() {
  try { const w = {}; new Function('window', fs.readFileSync(path.join(process.cwd(), 'public/work.js'), 'utf8'))(w); const W = w.WORK || {}, all = (W.groups || []).flatMap(g => g.items);
    return (W.fan || []).filter(k => all.find(i => i.key === k)?.src === 'here').slice(0, 9) } catch { return [] }
}

// The page shell. Head tags are the same ones the old index.html had.
export default function RootLayout({ children }) {
  return (
    <html lang="en" className="light home" suppressHydrationWarning>
      <head>
        {fanCovers().map(k => <link key={k} rel="preload" as="image" href={`/img/${k}.webp`} fetchPriority="high"/>)}
                <meta name="theme-color" content="#ffffff"/>
        <meta name="color-scheme" content="only light"/>
        <title>{"Nate Goyco, creative director for artists and churches"}</title>
        <meta property="og:title" content="Nate Goyco"/>
        <meta property="og:description" content="Creative director for artists and churches. One project or every month."/>
        <meta property="og:type" content="website"/>
        <meta property="og:url" content="https://nategoyco-site.vercel.app/"/>
        <meta property="og:image" content="https://nategoyco-site.vercel.app/og.jpg"/>
        <meta property="og:image:width" content="1200"/>
        <meta property="og:image:height" content="630"/>
        <meta name="twitter:card" content="summary_large_image"/>
        <meta name="description" content="Design for churches and artists. Sermon series, social, merch, print and screens, for one project or every month."/>
        <link rel="icon" type="image/png" sizes="192x192" href="/img/icon.png"/>
        <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='32'/%3E%3Cpath d='M22 44V20l20 24V20' fill='none' stroke='%23fff' stroke-width='5.5' stroke-linejoin='round' stroke-linecap='round'/%3E%3C/svg%3E"/>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin=""/>
        <link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400;14..32,500&display=swap" rel="stylesheet"/>
        <script dangerouslySetInnerHTML={{ __html: 'window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}' }} />
        <script defer src="/_vercel/insights/script.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
