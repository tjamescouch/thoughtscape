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
- carry a swimmer or a boat by the same current that is drawn [partial: a swimmer and a boat read `flow`, the one current there is; the ribbons that draw it are planned]
- draw waves near the shore by the wave equation, as a cheaper choice than flowing water [not-implemented: moves from hair trigger]
- draw the sea with depth colour, sea bed, caustics, glints, foam, and ribbons that follow the flow [not-implemented: moves from hair trigger]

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
- `engine/water-gpu.mjs`: `makeFlowPicture(gpu, flow, { cells })`, at `256` or `512` cells a side, which starts from the plain `flow`, repeats its ground, edge levels, additions and strikes, and starts again from it after a pause or when the two surfaces differ by more than `5 cm`; and `makeWaves(gpu, options)` for the wave equation. each gives textures to draw and no `surface`, `depth`, `flow` or `isWet`, so nothing can depend on it [not-implemented: planned]
- `engine/water-draw.mjs`: `makeWaterView(stage, water, { bed, picture, biome, sun, shade })` with `setEffect(name, on)` for `foam`, `ribbons`, `caustics` and `glints`. `picture` is optional finer detail from `engine/water-gpu.mjs` [not-implemented: planned]
- `engine/check-water.mjs` and `examples/shore-water/`, a bare beach where a tide comes and goes over a mound [partial: `engine/check-water.mjs` is there; the page is planned]

depends on:
- [world-contract](world-contract.md), and any ground. `makeFlow` may be handed `wind` to push the surface, which it reads `10 m` up at the middle of every `8 x 8` squares

## invariants

- swimmers, boats, the camera, `isWet` and every other outcome follow the plain flow, or the swell where there is no flow. the plain flow steps whenever anything depends on it, whatever is drawn [partial: the plain flow and the swell answer; the swimmers, boats and camera that ask are planned]
- a flow or wave step on the graphics card is a visual-only simulation part and never feeds an outcome [not-implemented: planned]
- the flow uses only add, subtract, multiply, divide, square root and comparison. given the same starting ground array, inputs and number of steps, it gives the same bits in every browser [partial: `2,000` steps end on the same bits in Chrome's engine and Safari's, by `engine/test/water-flow.test.mjs`; not yet shown in Firefox]. a `wind` made with sine or exponential breaks this
- a starting ground made with sine or exponential may differ between browsers in the last digit. a game that must match across browsers ships its starting ground as numbers
- water is accounted for: volume now equals volume at the start, plus tide in, less tide out, plus added, less removed, within `1e-12` of the total in a closed pool, and as closely with a tide
- raising or lowering ground under water moves the surface and never makes or loses water
- a lake at rest over any ground stays at rest: no speed above `1e-9 m/s` after `2,000` steps
- depth is never negative. a square that would be overdrawn within a step gives each neighbour less instead
- a breaking dam matches Ritter's exact answer within `0.5%` mean depth error at `400` cells, with no drag; it measures `0.25%`
- the card's flow stays within `1 mm` of the plain flow after `30` steps from the same start [not-implemented: hair trigger measured `0.06 mm` on one machine]
- on the author's machine the plain flow steps `96 x 96` cells of `0.25 m` in real time, using at most `6 ms` of each `16.7 ms` frame. it takes `2.1` to `2.6 ms` over water up to `3 m` deep and `4.5` to `5.4 ms` over `6 m`, in Chrome's engine and in Safari's, each at low priority on a busy machine. deeper water is faster, so it takes more short steps
- the drawn surface is within `5 cm` of the surface that swimmers, boats and the camera meet, whichever kind is drawn [not-implemented: hair trigger's camera uses the swell even when flowing water is drawn]
