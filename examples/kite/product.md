# kite

a windy hill, a kite and a string you hold, in three dimensions. the first world built the thoughtscape way: the hill, the wind and the clouds are the [engine](../../engine/product.md)'s, and the only maths of the kite's own lives in `kite.sel`.

the question it exists to answer: can changing one english word change the maths, and show on screen, without anyone reading sel?

## state

- hand: where you stand on the hill, and how long the string is
- kite: where it flies in the air, which way the sail is turned, and whether it is looking for the strongest or the calmest wind
- the hill, the wind and the clouds: the engine's, not this world's

## capabilities

- walk the hand over the hill with the arrow keys, keeping to the ground
- let out or pull in the string
- switch what the kite wants between strongest and calmest wind, and watch it move
- show the wind as streamers of air that follow it in three dimensions, brighter where it is faster
- show the grass leaning the way the engine's wind blows
- draw the two arcs you are turning the view along, while you are dragging, and let the view go anywhere above the ground
- show the clouds as the cloud field itself, at four heights, moving as the field moves
- show the sail rippling: the wind that reaches each part of it lifts that part
- turn the view with the mouse, and zoom with the wheel
- say in plain english what the kite is doing, in the words of this spec

## flow

1. you move, or change what the kite wants.
2. the kite picks the point within the string's reach, and 12 m clear of the ground, where the wind best matches what it wants.
3. it flies towards that point, never faster than its own speed, so it trails rather than teleports. walking pulls it along on the string, which can move it faster than it flies.
4. the kite turns to face the wind, and leans away from the string.
5. the sail ripples: the wind that reaches each part of it lifts that part.
6. the string hangs from the hand to the kite, sagging a little under its own weight.

## failure modes

- the string is too short to reach clear air: the kite sits as high above the hand as the string allows
- the best point and the kite's position are the same: the kite holds still
- the wind is flat everywhere nearby: the kite holds its last choice rather than jittering
- several points are equally good, as when you stand on the very top and want the calmest wind: any of them is right, so the kite takes the one nearest where it already is

## interfaces

exposes:
- `kite.sel` - the kite's choice, in sel. read together with the engine's `field.sel`.
- `index.html` - the page. static files, no build step

depends on:
- [engine](../../engine/product.md) - the hill, the wind and the clouds
- `kite.mjs` - the browser's copy of `kite.sel`, and the flying and rippling rules of this spec
- three.js 0.160.0, from unpkg, for drawing only

## invariants

- the sel is the only place the maths is written. the browser copies are derived from it and never edited on their own.
- every function in a browser copy names the sel line it came from
- the browser's search for the kite's point is never worse than sel's own, measured in the wind it finds
- the kite is never further from the hand than the string is long, and never within 12 m of the ground
- the kite flies at no more than its own speed. only the string, when you walk, moves it faster than that.
- what you see is what the maths chose: the streamers, the clouds, the sail and the words all read the same numbers
- the same start and the same inputs give the same flight every time
- no network, nothing stored

## constraints

- plain javascript modules, no build step. three.js from unpkg, for drawing only.
- the wind field, the clouds and the choice are sel. drawing, keys, the clock, the ripple and the choice between equally good points are ordinary code.
- the demo holds 60 frames a second on a laptop, so the field is sampled in the picture, never solved there [unclear: measured only as work per frame, 3 ms; no one has watched the frame rate on a real laptop]
- how many blades of grass, and how the sail ripples, are drawing choices. the wind they follow is the engine's.
- the land past the field, the haze, the turf's grain and the sky's light are drawing. the hill itself is the engine's height map, point for point.
