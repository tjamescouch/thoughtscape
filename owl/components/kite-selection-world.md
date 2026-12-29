# kite-selection-world

playable 3d hilltop kite world (`examples/kite/`) demonstrating a constrained selection calculus `@` objective solved every frame over the engine's terrain, 3d wind, and cloud fields.

## state

- player hand state: ground-clamped `3`D position `[hx, ground(hx, hz) + 1.7, hz]` walked across the hill and adjustable string length `len`
- kite state: `3`D air position `pos`, sail orientation frame (`face` into local wind vector, `up` along string vector), `225`-vertex wind-pressured cloth ripple mesh, and scalar preference `want` (`+1` for strongest wind, `-1` for calmest wind)
- `3`D visual world state: `260 x 260` height-mapped turf hill mesh, wind-advected `3`D air streamers, wind-leaning grass blades, four-altitude moving cloud deck, catenary-sagging string, orbit camera with yellow azimuth and blue elevation drag-arc guides, and plain-English status HUD

## capabilities

- solve the constrained `3`D selection `kite(hx, hy, hz, len, t, want) = @[p: [3]] -want * wmag(p[0], p[1], p[2], t)` subject to `||p - hand||^2 <= len^2` and `p[1] - ground(p[0], p[2]) >= 12` every frame (`examples/kite/kite.sel`, `examples/kite/kite.mjs`), breaking exact ties in favor of the candidate nearest the kite's current position
- switch what the kite wants between strongest wind (`want = +1`, climbing into `~10 m/s` windward ridge lift) and calmest wind (`want = -1`, dropping into `~5 m/s` leeward shelter) with one keypress (`S`) or button click
- trail the kite smoothly toward its chosen `@` target at no more than its `11 m/s` flight speed while keeping it strictly inside the unstretched string sphere and at least `12 m` clear of the ground (unless string length above hand cannot reach `12 m`, where it holds maximum vertical reach)
- walk the player hand across the hill (`Arrow` keys) and let out or reel in the string (`[` and `]`), pulling the kite along when tether tension demands it
- render the `3`D hill, `3`D wind streamers, wind-bent grass, four-layer cloud field, backlit `225`-point rippling cloth sail, drag-arc camera guides (allowing views anywhere above ground, including underneath the sail), and a live plain-English sentence restating what the kite is doing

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

- the kite is never farther from the hand than `len` (`||pos - hand|| <= len + 1e-9`) and never within `12 m` of the hill when `len` permits (`pos[1] - ground(pos[0], pos[2]) >= 12 - 1e-6`)
- per-step kite displacement never exceeds `11 m/s * dt` plus the distance the player hand walked during that step
- given the same starting position and inputs, the flight trajectory is bit-for-bit identical across runs
- flipping `want` from `+1` (`strongest`) to `-1` (`calmest`) moves the kite by `> 10 m` into calmer air (`> 1 m/s` lower wind speed)
- the browser's constrained `@` search finds wind at least as good (within `1e-3 m/s`) as `sel run ... via lbfgs seeds 0..9` across all benchmark configurations
