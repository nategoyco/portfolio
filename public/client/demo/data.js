// A made-up client with real artwork, so every screen has something in it. Same shape as a real board.
const D = '/client/demo/img/', G = '/img/';
const f = (src, label, w, h, name) => ({ src, label, w, h, name });
export const client = { name: 'Northside Church', me: 'Jess Rivera', initials: 'JR' };
export const cards = () => [
  { id: 'summer', title: 'Summer Nights', status: 'review', ver: 2, blurb: 'Version 2 is here. Nate took out the extra line so the title hits harder.',
    versions: { 1: [f(D + 'summer-v1.webp', 'Main slide', 1920, 1080)], 2: [f(G + 'summer-l.webp', 'Main slide', 1920, 1080, 'Summer Nights main.webp'), f(D + 'summer-square.webp', 'Square post', 1200, 1200, 'Summer Nights square.webp'), f(D + 'summer-story.webp', 'Story', 1080, 1920, 'Summer Nights story.webp')] },
    pins: [{ v: 2, file: 0, x: .68, y: .83, by: 'Nate', text: 'Took out the extra line so the title hits harder.' }, { v: 1, file: 0, x: .5, y: .88, by: 'You', text: 'Can we lose this line? It gets lost from the back row.' }] },
  { id: 'grad', title: 'Graduation Sunday', status: 'review', ver: 1, blurb: 'First look. Loud on purpose, so the seniors feel it when they walk in.',
    versions: { 1: [f(G + 'grad-l.webp', 'Main slide', 1920, 1080, 'Graduation Sunday.webp')] }, pins: [{ v: 1, file: 0, x: .17, y: .74, by: 'Nate', text: 'Caps are real cutouts, so they can drop in one by one on screen.' }] },
  { id: 'glory', title: 'Glory', status: 'review', ver: 1, blurb: 'Cover art for the live single. Sized for every streaming app.',
    versions: { 1: [f(G + 'glory-l.webp', 'Cover art', 2000, 2000, 'Glory cover.webp')] }, pins: [{ v: 1, file: 0, x: .74, y: .24, by: 'Nate', text: 'Kept the blur here so the title stays the sharpest thing.' }] },
  { id: 'next', title: 'See You Next Sunday', status: 'doing', step: 2, due: 'Jan 4', versions: { 1: [f(G + 'next-l.webp', 'In progress', 1920, 1080)] }, pins: [] },
  { id: 'hs', title: 'HS Thursdays', status: 'doing', step: 2, due: 'Jan 7', versions: { 1: [f(G + 'hs-l.webp', 'In progress', 1920, 1080)] }, pins: [] },
  { id: 'noche', title: 'Noche de Adoración', status: 'req', step: 1, due: 'Jan 9', versions: { 1: [f(G + 'noche-l.webp', 'Last year’s version', 1920, 1080)] }, pins: [] },
  { id: 'tee', title: 'Beautiful Life tee', status: 'req', step: 1, due: 'Jan 15', versions: { 1: [f(G + 't_beautiful-l.webp', 'Reference', 1096, 890)] }, pins: [] },
  { id: 'crew', title: 'Crew hoodie', status: 'done', versions: { 1: [f(G + 't_crew-l.webp', 'Mockup', 1529, 806, 'Crew hoodie.webp')] }, pins: [] },
  { id: 'journal', title: 'Journal Entries', status: 'done', versions: { 1: [f(G + 'journal-l.webp', 'Cover art', 2000, 2000, 'Journal Entries.webp')] }, pins: [] },
  { id: 'hosting', title: 'Hosting Workshop', status: 'done', versions: { 1: [f(G + 'hosting-l.webp', 'Main slide', 1920, 1080, 'Hosting Workshop.webp')] }, pins: [] },
];
export const inbox = () => [
  { id: 'summer', text: 'shared version 2 of Summer Nights', when: '20 minutes ago', unread: true },
  { id: 'grad', text: 'shared Graduation Sunday', when: '2 hours ago', unread: true },
  { id: 'glory', text: 'shared Glory', when: 'Yesterday' },
  { id: 'next', text: 'started on See You Next Sunday', when: 'Yesterday' },
];
export const types = [['Social', 'next'], ['Slides', 'hs'], ['Print', 'increase'], ['Video', 'stories'], ['Branding', 't_crew'], ['Web', 'hosting'], ['Merch', 't_beautiful'], ['Other', 'journal']].map(([n, i]) => [n, `/img/${i}.webp`]);
