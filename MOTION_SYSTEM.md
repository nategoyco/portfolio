# Motion system

Everything follows the scroll position. Nothing slides in on its own, and nothing bounces or trails.

Settings are in `MOTION` in index.html.

- Screens blur (36px, less on phones) and tilt (5deg at 512px perspective) by how far they are from the middle.
- The dots stay still. The card leans towards the middle of the screen, so it glides over them and uncovers them as it lands. That lean also lets neighbouring projects glow at the edges.
- glide 13, kick 8: how a wheel flick, key press or nav click lands. Fast out, then eases in.
- settle: a spring with no bounce, for the ruler and the stretch at the end of a gallery.
- Touch uses the phone's own scrolling. Wheel and trackpad move one screen per flick.

Pull to refresh settings are in `PULL`. Reduced motion turns all of this off.

## Buttons

Labels roll one letter at a time on hover. The old label tips up 6px, turns 80deg and blurs 4px while the next one comes in from below. Letters start .01s apart (fade .02s), and the new label starts .1s later. Pressing shrinks the text slightly. Change the second label with `data-next` on a button.

## My work grid

Switching type blurs the new set into focus. A tapped piece grows out of its place in the grid and returns to it when closed. Rows are worked out so nothing is cropped and every row fills the width. The types are in `KINDS`.
