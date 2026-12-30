# kite-selection-world

playable 3d hilltop kite world (`examples/kite/`) demonstrating a constrained selection calculus `@` objective solved every frame over the engine's terrain, 3d wind, and cloud fields.

the question it exists to answer: can changing one english word change the maths, and show on screen, without anyone reading sel? it is right when a person changes "strongest" to "calmest", approves it, and sees the kite go somewhere else [partial: a key or button switches the two; editing the sentence and approving it wait on the [authoring loop](owl-to-sel-authoring-loop.md)]

## state

- player hand state: ground-clamped `3`D position `[hx, ground(hx, hz) + 1.7, hz]` walked across the hill and string length `len`, `36 m` at the start and `8..70 m` in play
- kite state: `3`D air position `pos`, sail orientation frame (`face` into local wind vector, `up` along string vector), `225`-vertex wind-pressured cloth ripple mesh, and scalar preference `want` (`+1` for strongest wind, `-1` for calmest wind)
- `3`D visual world state: `260 x 260` height-mapped turf hill mesh, wind-advected `3`D air streamers, wind-leaning grass blades, moving cloud deck at nine heights, every `9 m` from `74 m` to `146 m`, string sagging under its own weight [partial: drawn as half a sine wave, deepest at `3.5%` of the string's length however taut it is, not as a catenary], orbit camera with yellow azimuth and blue elevation drag-arc guides, and plain-English status HUD

## capabilities

- solve the constrained `3`D selection `kite(hx, hy, hz, len, t, want) = @[p: [3]] -want * wmag(p[0], p[1], p[2], t)` subject to `||p - hand||^2 <= len^2` and `p[1] - ground(p[0], p[2]) >= 12` every frame (`examples/kite/kite.sel`, `examples/kite/kite.mjs`), breaking exact ties in favor of the candidate nearest the kite's current position
- switch what the kite wants between strongest wind (`want = +1`, climbing into `~10 m/s` windward ridge lift) and calmest wind (`want = -1`, dropping into `~5 m/s` leeward shelter) with one keypress (`S`) or button click
- trail the kite smoothly toward its chosen `@` target at no more than its `11 m/s` flight speed within the limits below
- walk the player hand across the hill (`Arrow` keys, `22 m/s` along each axis, stopping at the edges of the field) and let out or reel in the string (`[` and `]`, `22 m/s`), pulling the kite along when tether tension demands it
- render the `3`D hill, `3`D wind streamers (air following the wind's direction at `3.4` times its speed, brighter where it is faster), grass that all leans with the wind `1 m` above the hand (`2.7 m` above the ground), the cloud field, backlit `225`-point rippling cloth sail, drag-arc camera guides (allowing views from anywhere at least `0.6 m` above the hill, including underneath the sail, with the wheel zooming between `6 m` and `340 m`), and a live plain-English sentence restating what the kite is doing

## interfaces

exposes:
- `examples/kite/kite.sel` - two-line constrained `@` objective over [physical-field-engine](physical-field-engine.md)
- `examples/kite/kite.mjs` - pure ES module exporting `SPEED`, `CLEAR`, `hold`, `kite`, `fly`, `ripple`, and `frame`
- `examples/kite/index.html` - zero-build Three.js browser page playable via any static HTTP server (`cd examples/kite && npm start`)
- `examples/kite/test/kite.test.mjs` and `examples/kite/check.mjs` - invariant unit suite and `sel` L-BFGS parity checker

depends on:
- [physical-field-engine](physical-field-engine.md) (`engine/field.mjs` and `engine/sel/field.sel`)
- Three.js `0.160.0` (loaded via browser import map strictly for `3`D rendering)

## invariants

- the kite is never farther from the hand than `len` (`||pos - hand|| <= len + 1e-9`) [partial: a point under the clearance floor is lifted straight up after the string limit is applied, and may end up beyond it. at the starting hand and string, standing still and seeking the strongest wind, it goes over by `2.4 m`; across random hands on a `36 m` string, `28%` of choices are over, by up to `14 m`]
- the kite is never within `12 m` of the hill when `len` permits (`pos[1] - ground(pos[0], pos[2]) >= 12 - 1e-6`), which is from `10.3 m` of string up, since straight above the hand is always open; on a shorter string it is `len` straight above the hand [partial: near rising ground the floor is out of reach where the kite is, and it stays there, too low, instead of moving to where the floor can be reached: `4%` of choices on a `36 m` string, `16%` on `20 m`]
- per-step kite displacement never exceeds `11 m/s * dt` plus the distance the player hand walked during that step [partial: the same lift to the clearance floor can move it several meters in one step, `3.1 m` where `0.18 m` is allowed with the hand still]
- given the same starting position, inputs and time steps, the flight trajectory is bit-for-bit identical across runs
- the hill drawn is the engine's height map; the land past the field, the haze, the turf's grain and the sky are only drawing
- the wind that reaches each part of the sail lifts that part [partial: the whole sail ripples by one wind speed, the one at the kite's middle]
- how the sail ripples and how many blades of grass there are are drawing choices. the wind they follow is the engine's
- flipping `want` from `+1` (`strongest`) to `-1` (`calmest`) moves the kite by `> 10 m` into calmer air (`> 1 m/s` lower wind speed)
- the browser's constrained `@` search finds wind at least as good (within `1e-3 m/s`) as `sel run ... via lbfgs seeds 0..9` on all five configurations of `check.mjs`, both answers within the string and clear of the ground [partial: the check never tests the browser's answer against those limits, and passes a case when `sel`'s own answer breaks them. in one of the five the browser finds `11.81 m/s` to `sel`'s `11.70` only by stretching a `50 m` string by `7.3 m`]
- the page holds `60` frames a second on a laptop [unclear: which laptop? choosing the kite's point takes about `1.5 ms` of the `16.7`, and nobody has measured a whole frame]
