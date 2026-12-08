# Motion system

One idiom: work leaves by tilting back and losing focus, and arrives by snapping sharp. Everything that moves is a spring.

Settings are in `MOTION` in index.html. Springs are [stiffness, damping]. Lower damping bounces more.

- page: how the screen tilts and focuses behind your swipe
- pop: the title sliding out from behind the card, and the stretch at the end of a gallery
- trail: the dots, neighbouring cards and ruler that follow a beat later
- glide 13, kick 8: how a flick lands. Fast out, then eases in, about half a second
- tilt 9deg, blur 34px (about half on phones), sideTilt 16deg

Neighbouring projects lean in so their colour glows at the top and bottom edge.
Touch uses the phone's own scrolling. Wheel and trackpad move one screen per flick.

## Pull to refresh

Settings are in `PULL`. Past 60%, letting go sends a 950ms wave over the page and replays the intro.

Reduced motion turns all of this off.
