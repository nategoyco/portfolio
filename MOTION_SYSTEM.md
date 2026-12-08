# Motion system

Everything follows the scroll position. Nothing slides in on its own, and nothing bounces. Settings are in `MOTION` in index.html.

- Screens blur (36px, less on phones) and tilt (5deg at 512px perspective) by how far they are from the middle.
- glide 6: the pace of a wheel flick, key press or nav click. Starts from still, eases in to the next section. Lower is slower.
- calm 750: the shortest time, in ms, between two section changes from the wheel.
- settle: a spring with no bounce, for the ruler.
- On touch, the page follows the finger between sections and settles softly. Inside a long section the phone scrolls as usual. Wheel and trackpad move one screen per flick. A section taller than the screen stops at its bottom and waits for a fresh flick before moving on.

Pull to refresh settings are in `PULL`. Reduced motion turns all of this off.

## Buttons

Labels roll one letter at a time on hover. The old label tips up 6px, turns 80deg and blurs 4px while the next one comes in from below. Letters start .01s apart (fade .02s), and the new label starts .1s later. Pressing shrinks the text slightly. Change the second label with `data-next` on a button.

## My work grid

Switching type blurs the new set into focus. A tapped piece grows out of its place and returns to it when closed (520ms out, 440ms back, cubic-bezier(.32,.72,0,1)). The page fades with it. Rows are worked out so nothing is cropped and every row fills the width. The types are in `KINDS`.
