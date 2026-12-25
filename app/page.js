import fs from 'node:fs';
import path from 'node:path';
import Nav from '../components/Nav';
import Main from '../components/Main';
import Ask from '../components/Ask';
import Rail from '../components/Rail';
import SiteScripts from '../components/SiteScripts';

export const metadata = { alternates: { canonical: '/' } };

// The hero's covers, read from work.js when the site builds (every /admin publish rebuilds),
// so the browser starts downloading them before any script runs.
function fanCovers() {
  try { const w = {}; new Function('window', fs.readFileSync(path.join(process.cwd(), 'public/work.js'), 'utf8'))(w); const W = w.WORK || {}, all = (W.groups || []).flatMap(g => g.items);
    return (W.fan || []).filter(k => all.find(i => i.key === k)?.src === 'here').slice(0, 9) } catch { return [] }
}

// what search engines and AI assistants read. Only things the page itself says
const area = { '@type': 'PostalAddress', addressRegion: 'NJ', addressCountry: 'US' }, U = 'https://nategoyco.com/';
const about = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', '@id': U + '#site', url: U, name: 'Nate Goyco', publisher: { '@id': U + '#nate' } },
  { '@type': 'Person', '@id': U + '#nate', name: 'Nate Goyco', jobTitle: 'Creative director and designer', url: U, sameAs: ['https://instagram.com/nategoyco'], address: area },
  { '@type': 'ProfessionalService', '@id': U + '#studio', name: 'Nate Goyco Creative', url: U, image: U + 'og.jpg', founder: { '@id': U + '#nate' }, address: area, description: 'Design for churches and artists. Sermon series, social, merch, print and screens, for one project or every month.',
    makesOffer: [['One project', 350, 'A single graphic, shirt or cover. Exact price before we start.'], ['Monthly', 2500, 'Unlimited requests and revisions, 2 active at a time.'], ['Monthly plus', 4000, 'Everything in Monthly, 3 active at a time.']].map(([name, price, description], i) => ({ '@type': 'Offer', name, description, priceSpecification: { '@type': 'UnitPriceSpecification', priceCurrency: 'USD', ...(i ? { price, unitText: 'month' } : { minPrice: price }) } })) }
] };

export default function Page() {
  return (
    <>
      {fanCovers().map(k => <link key={k} rel="preload" as="image" href={`/img/${k}.webp`} fetchPriority="high"/>)}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replace(/</g, '\\u003c') }} />
      <Nav />
      <Main />
      <Ask />
      <Rail />
      <SiteScripts />
    </>
  );
}
