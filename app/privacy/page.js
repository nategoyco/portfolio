import Doc from '../../components/Doc';
export const metadata = { title: 'Privacy, Nate Goyco', description: 'What nategoyco.com and the client portal keep, why, and how to remove it.', alternates: { canonical: '/privacy' } };
export default function Privacy() {
  return (
    <Doc title="Privacy">
      <p>Last updated December 25, 2026.</p>
      <p>This covers nategoyco.com and the client portal. I don’t sell your information, and there are no ads or ad trackers here.</p>
      <h2>When you visit the site</h2>
      <p>I count visits with Vercel Web Analytics, which doesn’t use cookies. It tells me things like which pages get opened and what country visits come from, not who you are.</p>
      <p>If a page breaks, a short error report is sent to me with the page and the error. Email addresses and private links are taken out of it.</p>
      <h2>When you get in touch</h2>
      <p>The project forms run on Tally and the calendar runs on Cal.com. What you type goes to them and then to me, so I can reply. They have their own privacy policies and may set their own cookies.</p>
      <h2>In the client portal</h2>
      <p>The portal keeps your name, your email, a scrambled version of your password, and the requests, messages and files you add. If you turn on alerts, it also keeps an address for each device. Your team and I can see your projects.</p>
      <p>It uses one cookie, to keep you signed in. Your browser also remembers small choices like light or dark. Neither one follows you around the web, which is why there’s no cookie pop-up.</p>
      <p>To slow down password guessing, repeated wrong tries are counted for a short time using a scrambled version of the connection they came from.</p>
      <h2>When I send you a proposal</h2>
      <p>Your proposal, agreement and invoices live on a private page that only opens with your link. When you sign, it keeps the name you typed, the time, and the connection and browser you used, so we both have a record. Stripe handles card and bank payments. I never see your card number.</p>
      <h2>Who helps run it</h2>
      <p>Vercel hosts the site and stores portal files. Resend sends the emails. Dropbox may hold final files. Google Fonts supplies the lettering.</p>
      <h2>How long things stay</h2>
      <p>Projects stay so you can come back for your files. Daily backups are kept for about 30 days. Error reports go after 30 days.</p>
      <h2>Getting a copy, or removing it</h2>
      <p>In the portal, open Settings to download your data or delete your login. Deleting it removes your email, alerts and devices, and takes your name off your messages. Copies in backups clear out within about 30 days. To remove your team’s projects and files too, reach out to me.</p>
      <h2>Questions</h2>
      <p><a href="/#contact">Get in touch</a> and I’ll help.</p>
    </Doc>
  );
}
