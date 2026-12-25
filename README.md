# nategoyco.com

Nate Goyco's portfolio, plus the client portal. Next.js on Vercel. Pushing to `main` publishes it.

## Where things are

| | |
|---|---|
| `app/`, `components/` | The main site, privacy, terms, and the not found page |
| `public/site/`, `public/work.js` | How the main site moves, and the list of work (edited at `/admin`) |
| `public/portal/` | The page at `/client` that shows what the portal does |
| `public/client/` | The portal itself |
| `lib/api/portal.js` | Everything the portal saves and who may see it |
| `lib/api/_guard.js` | Limits on repeated tries, error tracking, daily backups |
| `test/` | The tests, with made up people and pretend storage |

Client data lives in a private Vercel Blob store: `portal/clients.json`, one `board.json` per client, and their files. Never put it in this repo, which is public.

## Work on it

```
npm install
npm run dev                          the site
node test/server.js                  the portal with made up clients, at 127.0.0.1:4100/client
npm test                             server rules
npm run build && npm start           then, in another window:
SITE=http://127.0.0.1:3000 npm run test:browser
SITE=https://nategoyco.com npm run smoke
```

Every branch gets its own preview from Vercel. The portal on a preview uses a copy of the data and never emails clients, so it's the place to try things first.

## Settings in Vercel

`CMS_PASSWORD` signs in to `/admin` and the portal. `GITHUB_TOKEN` lets `/admin` save. `BLOB_READ_WRITE_TOKEN` is the storage. `PORTAL_SECRET` signs portal sessions. `RESEND_API_KEY`, `PORTAL_FROM` and `NATE_EMAIL` are for email. `DROPBOX_APP_KEY` and `DROPBOX_APP_SECRET` are for final folders. `CRON_SECRET` is optional and locks the daily backup to Vercel.

If a key ever leaks: make a new one where it came from, replace it in Vercel, redeploy, then delete the old one.

## When something goes wrong

- **A bad update went live.** In Vercel, open Deployments, find the last good one and choose Instant Rollback. Then undo the change in Git with `git revert`, or the next push brings it back.
- **Something was deleted or changed by mistake in the portal.** Settings, Backup, Go back to a day. Backups run daily and last 30 days. They hold clients, projects, messages and settings, not the artwork files.
- **The site is down.** GitHub's Uptime check runs hourly and emails when it fails. `/api/health` says whether storage is working.
- **Errors.** Each new one is emailed once a day at most, and listed in the portal under Settings, Site health.
