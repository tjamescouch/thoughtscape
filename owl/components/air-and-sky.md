# air-and-sky

one wind that rises over hills, and the clouds, grass, streamers and sky that show it.

## state

- the prevailing wind, its gusts and its swirl, from the seed [not-implemented: planned]
- cloud layers: vapour, cloud water and motion on a grid [not-implemented: planned]
- the time of day [not-implemented: planned]

## capabilities

- give the full three-part wind anywhere and at any time over any ground, rising where it meets a slope and sinking behind it [not-implemented: the kite's field does this for one hill; hair trigger's wind blows through hills]
- warm sunlit slopes so that air rises above them [not-implemented: the kite's field does this at its one hilltop]
- grow, carry and thin four layers of cloud by that wind and by the lift of the hills under them [not-implemented: hair trigger's clouds use a wind of their own]
- draw clouds with depth, their shadows on ground and sea, a sky with sun, moon, stars and aurora, day and night, far mountains and mist [not-implemented: moves from hair trigger]
- bend each tuft of grass by the wind at that tuft [not-implemented: hair trigger bends all grass alike]
- draw streamers that move at the speed of the air [not-implemented: hair trigger's move 5.4 times too fast]

## interfaces

exposes:
- `engine/sel/air.sel` and its generated modules [not-implemented: planned]
- `engine/air.mjs`: `makeAir({ seed, ground, w0, wz0, swirl })` gives a world part, phase `air`, with `wind(x, y, z, t, out)` and `rise(x, y, z, t)`, the upward part in m/s; `plainWind(x, y, z, w0, wz0, swirl, out)` is hair trigger's present wind, unchanged [not-implemented: planned]
- also in `engine/air.mjs`: `sunAt(hour, out)`, the sun's direction at an hour from `0` to `24` [not-implemented: planned]
- `engine/clouds.mjs`: `makeClouds(stage, { wind, ground, sun, random })` with `shade(x, z)` and `setEffect(name, on)` for `layers`, `depth` and `shadows` [not-implemented: planned]
- `engine/sky-draw.mjs`: `makeSky(stage, { biome, hour, dayLength })` with `sun(t, out)`, `setHour(hour)` and `setEffect(name, on)` for `day`, `stars`, `aurora` and `haze` [not-implemented: planned]
- `engine/grass.mjs`: `makeGrass(stage, { ground, wind, biome, count, random })` and `makeStreamers(stage, { wind, ground, count, random })` [not-implemented: planned]
- `engine/check-air.mjs` and `examples/wind-and-cloud/`, bare hills with grass, streamers and clouds [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), and any ground [not-implemented: planned]

## invariants

- wind never blows into the ground: `5 cm` above it the upward part is at least the level wind times the slope [not-implemented: hair trigger's reaches tens of m/s into a hill]
- wind grows with height up to a stated height and then stays level [not-implemented: hair trigger's grows without limit]
- everything that shows or feels wind reads the same `wind`: at one place and time, grass, streamers, clouds, smoke, a shell and a glider get the same numbers [not-implemented: planned]
- cloud water is never negative, and with growth and thinning off its total stays within `0.1%` over `10 min` [not-implemented: hair trigger's rounds slow changes away]
- clouds step by the world's `dt` and look no different after an hour than after a minute [not-implemented: planned]
