# water

a sea with swell, and shallow water that floods, drains and pushes against ground that can change under it.

## state

- swell: a wind, a sea level and the time, and nothing else
- flowing water: depth and flow on a square grid, the sea level at its open edges, and a volume ledger

## capabilities

- give the height and slope of open-sea swell at any place and time
- step shallow water that wets and dries, over ground read afresh every step
- raise and lower the sea at chosen edges, as a tide
- add, remove or strike water at a place
- answer whether a place is wet, how deep, and how fast it flows, from memory and without solving anything
- carry a swimmer or a boat by the same current that is drawn: both, and the ribbons, read `flow`
- draw waves near the shore by the wave equation, as a cheaper choice than flowing water
- draw the sea with depth colour, sea bed, caustics, glints, foam, and ribbons that follow the flow

## interfaces

exposes:
- `engine/sel/water.sel` and its generated modules. the swell, its slopes, the wave equation and the flow give hair trigger's own numbers to the last few digits; its swell stood about `-8.5 m`, and this one about `0`
- `engine/water.mjs`: `swell(x, z, t, w0, wz0)` in metres, `swellGradX`, `swellGradZ` with the same arguments, `drift(x, z, t, water, out)` in m/s, where `water` is a swell sea or its `{ ground, level, w0, wz0 }`. the drift is a steady stream, a tide that turns every `180 s`, and `5.6%` to `6%` of the wind. over a bed less than `14 m` down it loses up to `92%` of its part into the shore and runs up to `35%` faster
- also in `engine/water.mjs`: `makeSwellSea({ ground, level, w0, wz0 })` gives a water that is only swell and drift. its `flow` is the drift, and its surface is the swell, times `d / (d + 3)` where the still sea is `d` metres deep, so that it lies still at the shore. it is enough for `makeWaterView`, and needs neither flow nor a graphics card
- `engine/water-flow.mjs`: `makeFlow({ size, cells, ground, level, wind, drag })` gives a water, plus `step(t, dt)`, `setEdgeLevel(edge, metres)` with `edge` one of `-x`, `+x`, `-z`, `+z`, `add(x, z, radius, volume)`, `strike(x, z, radius, push)`, `ledger()` in cubic metres and `state()`. `level` is `0`, `wind` none and `drag` `0.0025` unless given
- an edge is a wall until `setEdgeLevel` opens it to a still sea of that level, which lets waves out and does not send them back
- `add` pours in `volume` cubic metres, or takes them out if it is below `0`, and gives what really came or went: less where the place reaches past the edge or there is not enough water. `strike` presses the middle down by `push` metres, at most to the bed, and the ring around it, to twice the radius, takes that water
- `ledger()` gives `{ start, tideIn, tideOut, added, removed, now }`. `state()` gives a copy of `{ size, cells, depth, flowX, flowZ, heights }`, `x` fastest, the flows being depth times speed
- between the centres of the squares the water's level runs straight, and a dry square counts as the level of the wet ones beside it, or as its own ground if that is lower. the shore is where that level meets the ground. where it is dry `surface` is the ground, and beyond the edge it is as at the edge. water less than `1 mm` deep is not wet and does not flow
- `engine/water-flow.mjs` also gives what a picture needs to repeat it: `steps`, `edgeLevels()`, and `since(seen)`, the additions and strikes after the first `seen` of them, or null when more than `32` ago
- `engine/water-gpu.mjs`: `makeFlowPicture(gpu, flow, { cells })`, at `256` or `512` cells a side, `256` unless given. it starts from the plain `flow` and repeats its ground, edge levels, additions, strikes and drag, but not its `wind`. it takes the plain flow again after a pause. in any square where the two surfaces come to differ by more than `2.5 cm` it eases back to the plain flow, the harder the nearer to `5 cm`, and does not snap
- also in `engine/water-gpu.mjs`: `makeWaves(gpu, { sea, size, cells })`, waves by the wave equation over `size` metres about the origin. the swell of `sea` comes in at the edge, slows over the shallows and dies on the shore
- each gives `before` and `after`, its last two steps as textures to draw, and no `surface`, `depth`, `flow` or `isWet`, so nothing can depend on it. turned off, it holds no memory on the card. turned on, waves go on from where they were, and a flow's picture from the plain flow
- `engine/water-draw.mjs`: `makeWaterView(stage, water, { bed, picture, biome, sun, shade })` with `setEffect(name, on)` for `foam`, `ribbons`, `caustics` and `glints`, all on at first. `biome` is needed, and so is `bed` for a swell sea. `picture` is optional finer detail from `engine/water-gpu.mjs`. beyond a flow's edge the sea is drawn out to the horizon, and coloured as if it deepened
- a ribbon's head goes where `flow` takes it, and its trail is where it has been. over water wider than `250 m` it goes faster than the water, by the width over `250 m` and at most `14` times, or it would seem to stand still
- foam comes where the plain flow is steep, fast for its depth, or was added to or struck. the flow carries it, and it fades over `5 s`
- the pattern of a flow's foam and ripples goes by the way the water has come, added up step by step, so it does not jump when a wave turns the flow. each of its two copies starts afresh while it is not seen. ripples and foam detail that would pass a place several times a second are evened out, and fast water close to the camera has fainter foam, glints, bed light and ribbons
- for a person who asked for reduced motion the view holds the ripples, the foam's pattern and the light on the bed still. the water's own surface still moves, and foam still comes, goes and is carried with it. ribbons and glints are the page's to turn off
- `engine/check-water.mjs` and `examples/shore-water/`, a bare beach where a tide comes and goes over a mound. with reduced motion it has no waves, a slower tide, and only foam of the four effects, its pattern still

depends on:
- [world-contract](world-contract.md), and any ground. `makeFlow` may be handed `wind` to push the surface, which it reads `10 m` up at the middle of every `8 x 8` squares

## invariants

- swimmers, boats, the camera, `isWet` and every other outcome follow the plain flow, or the swell where there is no flow. the plain flow steps whenever anything depends on it, whatever is drawn [partial: the plain flow and the swell answer; the swimmers, boats and camera that ask are planned]
- a flow or wave step on the graphics card is a visual-only simulation part and never feeds an outcome
- the flow uses only add, subtract, multiply, divide, square root and comparison. given the same starting ground array, inputs and number of steps, it gives the same bits in every browser [partial: `2,000` steps end on the same bits in Chrome's engine and Safari's, by `engine/test/water-flow.test.mjs`; not yet shown in Firefox]. a `wind` made with sine or exponential breaks this
- a starting ground made with sine or exponential may differ between browsers in the last digit. a game that must match across browsers ships its starting ground as numbers
- water is accounted for: volume now equals volume at the start, plus tide in, less tide out, plus added, less removed, within `1e-12` of the total in a closed pool, and as closely with a tide
- raising or lowering ground under water moves the surface and never makes or loses water
- a lake at rest over any ground stays at rest: no speed above `1e-9 m/s` after `2,000` steps
- depth is never negative. a square that would be overdrawn within a step gives each neighbour less instead
- a breaking dam matches Ritter's exact answer within `0.5%` mean depth error at `400` cells, with no drag; it measures `0.25%`
- the card's flow stays within `1 mm` of the plain flow after `30` steps from the same start, at `256` cells. it measures `0.34 mm` on a moving tide with an addition and a strike
- on the author's machine the plain flow steps `96 x 96` cells of `0.25 m` in real time, using at most `6 ms` of each `16.7 ms` frame. it takes `2.1` to `2.6 ms` over water up to `3 m` deep and `4.5` to `5.4 ms` over `6 m`, in Chrome's engine and in Safari's, each at low priority on a busy machine. deeper water is faster, so it takes more short steps
- a frame of `examples/shore-water/` at `1280 x 800`, stepping and drawing with the picture on, takes about `7 ms` at the median and `8 ms` at the 95th of 100 on the author's machine while it was busy
- the water does not flash over an area that could harm: `examples/shore-water/` at `1280 x 800` has at most `3` flashes in any second over any joined `1,024` pixels, and at most `1.5` with reduced motion, as `engine/test/flashes.mjs` counts them, and the page's own view at most `2` and `0.5`. where a near view passes `2`, the joined area that does is under `15,000` pixels, and where it passes `3` under `1,500`; wcag's limit is `3` a second over `21,824`. it held for `40 s` in each of five views: the page's own, two from about `2 m` above the water, one low over the waterline and one toward the sun. `engine/test/water-draw.test.mjs` repeats two near ones for `2.5 s` at half the size. [partial: measured on one mac's graphics card, with the camera still]
- the drawn surface is within `5 cm` of the surface that swimmers, boats and the camera meet, whichever kind is drawn [partial: held for flowing water, with and without its picture, and for a swell sea, with and without waves, to `150 m` from the camera. further off the open sea's mesh is coarser: `0.12 m` at `300 m` and `0.66 m` at `2 km`, always less than `0.0005` of the distance, about half a pixel. nor is it held at the waterline of a steep, uneven shore, where the open sea's `2 m` squares are too wide: up to `0.19 m` on the island of [terrain](terrain.md) with the camera right there, where the ground slopes by `0.8`, and over `5 cm` in under `1%` of the water within `15 m` of that shore]
