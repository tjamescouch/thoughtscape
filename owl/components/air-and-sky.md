# air-and-sky

one wind that rises over hills, and the clouds, grass, streamers and sky that show it.

## state

- the prevailing wind, its gusts and its swirl, from the seed
- cloud layers at `305`, `390`, `475` and `560 m`: vapour and cloud water on a grid of `128 x 128` cells over `9600 m`, which meets itself at its edges, stepped every `2 s` a little in each of the world's steps
- the time of day: an hour from `0` to `24`, and how many seconds a day takes

## capabilities

- give the full three-part wind anywhere and at any time over any ground, rising where it meets a slope and sinking behind it. over the sea it is level at the water, except near a shore: there it follows the slope of the bed, wholly at the water's edge, by `61%` where the water is `1 m` deep and by less than `1%` where it is `10 m`
- warm sunlit slopes so that air rises above them, fastest `90 m` up, and not over slopes in their own shade or at night
- grow, carry and thin four layers of cloud by that wind and by the lift of the hills under them. within `1200 m` of the grid's edge the wind that carries them turns into the layer's mean, so that the edges meet
- draw clouds with depth, their shadows on ground and sea, a sky with sun, moon, stars and aurora, day and night, far mountains and mist. the far sea and the feet of the mountains go over into the colour of the horizon. nights are paler blue than hair trigger's [partial: built and tested; nobody has yet judged how it looks]
- bend each tuft of grass by the wind at that tuft. each asks it anew every `24` steps and bends smoothly in between, within `0.05 m/s` of the wind there [partial: built and tested; nobody has yet judged how it looks]
- grow grass by the biome: green ones are full of it, the arctic has `52%` as many tufts, dry ones `30%`, and where the biome's leaves are red there is none. so Mars is bare, a wanted difference from hair trigger, which has scrub there. a tuft is several thin blades, about `1 m` tall
- draw streamers that move at the speed of the air. each asks the wind anew every `4` steps; on average they go within `0.2%` of its speed, where hair trigger's go `5.4` times too fast

## interfaces

exposes:
- `engine/sel/air.sel` and its generated modules
- `engine/air.mjs`: `makeAir({ seed, ground, w0, wz0, swirl, hour, dayLength })` gives a world part, phase `air`, with `wind(x, y, z, t, out)`, `rise(x, y, z, t)`, the upward part in m/s, and `setHour(hour)`. all its options but `ground` are plain numbers, so a worker can rebuild it. `hour` and `dayLength` say where the sun is that warms the slopes, so give a sky the same; it does not ask the sky, which a person may switch off; `plainWind(x, y, z, w0, wz0, swirl, out)` is hair trigger's present wind, unchanged
- also in `engine/air.mjs`: `sunAt(hour, out)`, the sun's direction at an hour from `0` to `24`; `makeDay({ hour, dayLength })` gives `hourAt(t)` and `set(hour, t)`. `dayLength` is in seconds, and `Infinity`, the default, holds the sun still
- `engine/clouds.mjs`: `makeClouds(stage, { wind, ground, sun, random, cover })` with `shade(x, z)` and `setEffect(name, on)` for `layers`, the clouds themselves, `depth`, without which they are four flat sheets, and `shadows`. `cover`, from `0` to `1`, is how much of the sky they take. they are drawn in the light and background the stage has
- `engine/cloud-grid.mjs`: `makeCloudGrid({ wind, ground, random, cover, grow })`, the same clouds with no page
- `engine/sky-draw.mjs`: `makeSky(stage, { biome, hour, dayLength })` with `sun(t, out)`, `setHour(hour)` and `setEffect(name, on)` for `day`, `stars`, `aurora` and `haze`, which is the mist, the far mountains and the scene's fog. only the arctic has an aurora. it takes over the stage's lights, `scene.background` and `scene.fog`. with `day` off the sun stands at `DAYLIGHT`
- `engine/grass.mjs`: `makeGrass(stage, { ground, wind, biome, count, random, shade, area })` and `makeStreamers(stage, { wind, ground, count, random, area })`. `shade`, if given, darkens each tuft; `area` is `[width, depth]` in metres about the origin
- `engine/check-air.mjs` and `examples/wind-and-cloud/`, bare hills with grass, streamers and clouds

depends on:
- [world-contract](world-contract.md), and any ground

## invariants

- wind never blows into the ground: `5 cm` above it the upward part is at least the level wind times the slope
- wind grows with height up to `200 m` above the ground or the sea, and then stays level. what grows is the prevailing wind; gusts fade out by the same height, and eddies are the same all the way up from there
- everything that shows or feels wind reads the same `wind`: at one place and time, grass, streamers, clouds, smoke, a shell and a glider get the same numbers [partial: grass, streamers and clouds do; smoke, shells and gliders do not exist yet]
- cloud water is never negative, and with growth and thinning off its total stays within `0.1%` over `10 min`
- clouds step by the world's `dt` and look no different after an hour than after a minute: the mean, spread, cover and sharpness of each layer stay within a third
- on open ground, from noon to midnight the light dims evenly, and no hour is darker than midnight, within `2` of `255` in every biome. the moon stands lowest just after sunset, so the sky's light makes up for what it does not give, a wanted difference from hair trigger, whose twilight is darkest
- air and sky that are told the same hour together agree on it from then on, even if one was off or hidden
- nothing in the sky flashes
