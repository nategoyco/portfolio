# Motion system

One idiom: work leaves by tilting back and losing focus, and arrives by snapping sharp.

Settings are in `MOTION` at the top of the script in index.html.

- tilt 9deg, perspective 900px: how far a screen leans as it leaves
- blur 34px (half on phones): follows distance to the power 2.2
- follow 0.2: how closely the tilt tracks the scroll. Lower is looser
- sideTilt 16deg: gallery pieces turning as they slide
- Main ease: cubic-bezier(.16, 1, .3, 1). Hover spring: cubic-bezier(.3, 1.7, .5, 1)
- Reduced motion: no tilt, blur or entrance animation

## Pull to refresh

Settings are in `PULL`. Pull down on the first screen: the content drops up to 74px and blurs while light comes in from the top. Past 60%, letting go sends a 950ms wave over the page and replays the intro. Off under reduced motion.
