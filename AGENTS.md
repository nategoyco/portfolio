# Instructions for AI tools working on this site

Read README.md first. It says where everything is and how to run it.

The owner, Nate, is a designer, not a developer. Explain changes in plain words and keep it short.

## Never

- Never push to `main`. It publishes to the live site, which real clients use. Work on a new branch, open a pull request, and let Nate merge it.
- Never put client names, emails, messages, files, passwords or keys in this repo. It is public.
- Never read, change or test with real client data. Tests use the made up people in `test/`.
- Never ask Nate to paste a key or password in a chat. They only go in Vercel.
- Never put Nate's email address in a page or link. Contact links go to `/#contact`.
- Never send an email or message to a client.

## How to work

1. Start from the latest `main`. Another AI tool also works on this site, so pull first, and keep each branch to one change.
2. Change only what was asked. Leave the rest of the design and wording alone.
3. Run `npm test` and `npm run build`. If anything on screen changed, also run `npm run test:browser` and look at it on a phone size and a laptop size.
4. If you fix a bug, add a test that fails without the fix.
5. Open a pull request that says what changed and how to check it. Vercel adds a preview link. The portal on a preview uses a copy of the data.

If a change touches how data is saved (`lib/api/`), it must keep working with everything already saved. Don't rename, move or delete saved fields or files.

## Design

- Match what is already there. Reuse the colors, sizes and spacing in `app/globals.css` and `public/client/portal.css`.
- The main site uses ABC Areal with the gothic display font (`Goth`) for accents. The portal at `/client` uses ABC Areal only. Don't add fonts, and never use Anton.
- Regular and bold weights only.
- No AI generated images. Use Nate's own work, Unsplash photos or gradients.
- No borders around everything, no divider lines, no tiny helper text under controls, no complex line art.
- Don't add new animation unless Nate asks.
- Copy is short and plain, in a normal voice. No em dashes or en dashes.
- Everything has to work with a keyboard and a screen reader, fit a 320 px wide phone, and respect reduced motion.
