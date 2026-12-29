# kite

a windy hill, a kite and a string you hold. the first world built the thoughtscape way: every sentence here that is maths lives in `wind.sel`, and the page runs what that file says.

the question it exists to answer: can changing one english word change the maths, and show on screen, without anyone reading sel?

## state

- hill: a fixed shape, higher towards the north east
- wind: stronger near the top of the hill, and it drifts over time
- hand: where you stand, and how long the string is
- kite: where it flies, and whether it is looking for the strongest or the calmest wind

## capabilities

- walk the hand around the hill with the arrow keys or by dragging
- let out or pull in the string
- switch what the kite wants between strongest and calmest wind, and watch it move
- show the wind as arrows, longer where it is stronger
- say in plain english what the kite is doing, in the words of this spec

## flow

1. you move, or change what the kite wants.
2. the kite picks the point within the string's reach where the wind best matches what it wants.
3. it flies towards that point, never faster than its own speed, so it trails rather than teleports.
4. the string stays straight from the hand to the kite.

## failure modes

- the string is shorter than nothing to reach: the kite sits above the hand
- the best point and the kite's position are the same: the kite holds still
- the wind is flat everywhere nearby: the kite holds its last choice rather than jittering
- several points are equally good, as when you stand on the very top and want the calmest wind: any of them is right, so the kite takes the one nearest where it already is

## interfaces

exposes:
- `wind.sel` - the hill, the wind and the kite's choice, in sel
- `index.html` - the page. static files, no build step

depends on:
- `sel.mjs` - the same maths for the browser, written from `wind.sel` and checked against it

## invariants

- `wind.sel` is the only place the maths is written. the browser copy is derived from it and never edited on its own.
- every function in the browser copy names the sel line it came from
- the kite is never further from the hand than the string is long
- what you see is what the maths chose: the arrows, the kite and the words all read the same numbers
- the same start and the same inputs give the same flight every time
- no network, nothing stored

## constraints

- plain javascript modules, no dependencies to install
- the browser copy must agree with sel within 0.01 m on the checked cases
- the wind field and the choice are sel. drawing, keys, the clock and the choice between equally good points are ordinary code.
