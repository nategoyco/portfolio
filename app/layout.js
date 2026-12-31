import './globals.css';

// The page shell. Each page adds its own title and description.
export const viewport = { themeColor: '#ffffff' };
export const metadata = {
  metadataBase: new URL('https://nategoyco.com'),
  title: 'Nate Goyco, creative director for artists and churches',
  description: 'Design for churches and artists. Sermon series, social, merch, print and screens, for one project or every month.',
  openGraph: { title: 'Nate Goyco', description: 'Creative director for artists and churches. One project or every month.', type: 'website', url: 'https://nategoyco.com/', images: [{ url: 'https://nategoyco.com/og.jpg', width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image' }
};

// errors in someone's browser get reported, without who it was
const oops = `(function(){var n=0;function s(e){var m=String(e&&e.message||e||'').slice(0,300);if(!m||n++>4||/ResizeObserver|AbortError|Script error|Load failed|Failed to fetch|NetworkError/i.test(m+(e&&e.name||'')))return;try{navigator.sendBeacon('/api/oops',new Blob([JSON.stringify({msg:m,stack:String(e&&e.stack||'').slice(0,1500),path:location.pathname})],{type:'application/json'}))}catch(x){}}addEventListener('error',function(e){e.error&&s(e.error)});addEventListener('unhandledrejection',function(e){s(e.reason)})})()`;

// coming back from the games page, hold the first paint until the spines are standing where they were
const back = `try{if(location.pathname=='/'&&sessionStorage.getItem('ng-back')){var d=document.documentElement.classList;d.add('arriving');document.documentElement.style.setProperty('--tray',sessionStorage.getItem('ng-tray')||'none');setTimeout(function(){d.remove('arriving')},4000)}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="light home" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="only light"/>
        <link rel="icon" type="image/png" sizes="192x192" href="/img/icon.png"/>
        <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='32'/%3E%3Cpath d='M22 44V20l20 24V20' fill='none' stroke='%23fff' stroke-width='5.5' stroke-linejoin='round' stroke-linecap='round'/%3E%3C/svg%3E"/>
        <link href="/fonts/areal.css" rel="stylesheet"/>
        <script dangerouslySetInnerHTML={{ __html: 'window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}' }} />
        <script dangerouslySetInnerHTML={{ __html: back }} />
        <script dangerouslySetInnerHTML={{ __html: oops }} />
        <script defer src="/_vercel/insights/script.js" />
        <script defer src="/_vercel/speed-insights/script.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
