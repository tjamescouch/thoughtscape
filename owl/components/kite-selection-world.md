# kite-selection-world

playable 3d hilltop kite world (`examples/kite/`) demonstrating a constrained selection calculus `@` objective solved every frame over the engine's terrain, 3d wind, and cloud fields.

the question it exists to answer: can changing one english word change the maths, and show on screen, without anyone reading sel? it is right when a person changes "strongest" to "calmest", approves it, and sees the kite go somewhere else [partial: a key or button switches the two; editing the sentence and approving it wait on the [authoring loop](owl-to-sel-authoring-loop.md)]

## state

- player hand state: ground-clamped `3`D position `[hx, ground(hx, hz) + 1.7, hz]` walked across the hill and string length `len`, `36 m` at the start and `8..70 m` in play
- kite state: `3`D air position `pos`, sail orientation frame (`face` into local wind vector, `up` along string vector), `225`-vertex wind-pressured cloth ripple mesh, and scalar preference `want` (`+1` for strongest wind, `-1` for calmest wind)
- `3`D visual world state: `260 x 260` height-mapped turf hill mesh, wind-advected `3`D air streamers, wind-leaning grass blades, moving cloud deck at nine heights, every `9 m` from `74 m` to `146 m`, string hanging under its own weight as a catenary `len` long, straight when taut, and lying on the grass where it would hang lower, where less of it is drawn than is out: about `31` of `36 m`, or `54` of `70`, with the kite close, orbit camera with yellow azimuth and blue elevation drag-arc guides, and plain-English status HUD

## capabilities

- solve the constrained `3`D selection `kite(hx, hy, hz, len, t, want) = @[p: [3]] -want * wmag(p[0], p[1], p[2], t)` subject to `||p - hand||^2 <= len^2` and `p[1] - ground(p[0], p[2]) >= 12` every frame (`examples/kite/kite.sel`, `examples/kite/kite.mjs`), breaking exact ties in favor of the candidate nearest the kite's current position [partial: the search is local, and can settle on a lesser wind: of `150` random hands, a random sample found wind better by over `0.1 m/s` for `8` on a `36 m` string and `33` on `70 m`]
- switch what the kite wants between strongest wind (`want = +1`, climbing into `~10 m/s` windward ridge lift) and calmest wind (`want = -1`, dropping into `~5 m/s` leeward shelter) with one keypress (`S`) or button click
- trail the kite smoothly toward its chosen `@` target at no more than its `11 m/s` flight speed within the limits below
- walk the player hand across the hill (`Arrow` keys, `22 m/s` along each axis unless the kite would be pulled into the hill, stopping at the edges of the field) and let out or reel in the string (`[` and `]`, `22 m/s` where the kite can follow), pulling the kite along when tether tension demands it
- render the `3`D hill, `3`D wind streamers (air following the wind's direction at `3.4` times its speed, brighter where it is faster), grass that all leans with the wind `1 m` above the hand (`2.7 m` above the ground), the cloud field, backlit `225`-point rippling cloth sail, drag-arc camera guides (allowing views from anywhere at least `0.6 m` above the hill, including underneath the sail, with the wheel zooming between `6 m` and `340 m`), and a live plain-English sentence restating what the kite is doing
- test the page's speed at a link ending in `?speed`, with nothing to press: after `3 s` of warming up it flies the kite by itself for `20 s` with everything drawn, then shows one line to read aloud, such as `Smooth: 60 frames a second`, and under it the share of late frames, the slowest frame, the window's size and the graphics' name if the browser gives one. a steady `30` a second is named as perhaps the screen's or a low-power mode's limit, or a page too slow for the machine. a tab hidden meanwhile says so and starts again. nothing is stored or sent

## interfaces

exposes:
- `examples/kite/kite.sel` - two-line constrained `@` objective over [physical-field-engine](physical-field-engine.md)
- `examples/kite/kite.mjs` - pure ES module exporting `SPEED`, `CLEAR`, `LOW`, `hold`, `kite`, `pull`, `fly`, `ripple`, `frame`, and `string`
- `examples/kite/flight.mjs` - pure ES module exporting `STEP`, `FIELD`, `start`, `step`, `waitsForKite`, and `clock`: the page's world and the fixed step that moves it
- `examples/kite/speed.mjs` - pure ES module exporting `WARM`, `RUN`, `autopilot`, `wants`, `judge`, `words`, and `speedTest`
- `examples/kite/index.html` - zero-build Three.js browser page playable via any static HTTP server (`cd examples/kite && npm start`)
- `examples/kite/test/` and `examples/kite/check.mjs` - invariant unit suite and `sel` L-BFGS parity checker

depends on:
- [physical-field-engine](physical-field-engine.md) (`engine/field.mjs` and `engine/sel/field.sel`)
- Three.js `0.160.0` (loaded via browser import map strictly for `3`D rendering)

## invariants

- the kite is never farther from the hand than `len` (`||pos - hand|| <= len + 1e-9`)
- the kite is never within `12 m` of the hill when `len` permits (`pos[1] - ground(pos[0], pos[2]) >= 12 - 1e-6`), which is from `10.3 m` of string up, since straight above the hand is always open; on a shorter string it is `len` straight above the hand. where walking raises the hill faster than the kite can climb within the step limit below, this clearance gives way: the kite goes as clear as it can and climbs back (decided in review)
- the kite is never within `9.5 m` of the hill at all, so never under the ground: where walking on would bring it nearer, the hand slows. holding a walking key and reeling, over `256` plans, the hand slowed on `0.8%` of steps and the kite was under `12 m` for at most `1.4 s` at a time
- the sail stands about `5 m` above and below the kite's middle, and stays off the hill [partial: on the steepest slopes a corner can brush the grass, by up to `0.4 m` in `4` of the `256` plans]
- per-step kite displacement never exceeds `11 m/s * dt` plus the distance the player hand walked during that step. the string runs only as fast as the kite can fly with it: a taut one reels in at `11 m/s`, and one let out from under `10.3 m` waits for the kite to climb
- the string can stop dead while its key is held, for as long as the kite cannot follow: when letting out near `10.3 m` while walking (for up to `4.4 s` in trials from an `8 m` string), and when reeling in while walking (for up to `1.5 s`). after `0.3 s` of that the sentence on screen adds "waiting for the kite" to the string's length, until the string moves or the key is let go. a string already at `8 m` or `70 m` is not waiting
- given the same starting position, inputs and time steps, the flight trajectory is bit-for-bit identical across runs
- the hill drawn is the engine's height map; the land past the field, the haze, the turf's grain and the sky are only drawing
- the wind that reaches each part of the sail lifts that part [partial: the whole sail ripples by one wind speed, the one at the kite's middle]
- how the sail ripples and how many blades of grass there are are drawing choices. the wind they follow is the engine's
- flipping `want` from `+1` (`strongest`) to `-1` (`calmest`) moves the kite by `> 10 m` into calmer air (`> 1 m/s` lower wind speed)
- the browser's constrained `@` search finds wind at least as good (within `1e-3 m/s`) as `sel run ... via lbfgs seeds 0..9` on all five configurations of `check.mjs`, both answers within the string and clear of the ground to `1e-6 m`
- the page is smooth on a laptop, the author's own MacBook Air, tested at <https://tjamescouch.github.io/thoughtscape/examples/kite/?speed> [partial: not yet measured there, and its model is not yet known. the author's desktop, an M3 Ultra, holds `60` in headless Chrome at `1280 x 800`, and draws about `170` with the display's limit lifted]. smooth is `58` frames a second or more, `60` on most screens, with no more than `1%` of frames over `33 ms` and none over `250 ms`, warming up aside (the `250 ms` was decided in review)
