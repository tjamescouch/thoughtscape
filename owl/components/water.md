# water

a sea with swell, and shallow water that floods, drains and pushes against ground that can change under it.

## state

- swell: a wind and a sea level, and nothing else [not-implemented: planned]
- flowing water: depth and flow on a square grid, the sea level at its open edges, and a volume ledger [not-implemented: planned]

## capabilities

- give the height and slope of open-sea swell at any place and time [not-implemented: moves from hair trigger]
- step shallow water that wets and dries, over ground read afresh every step [not-implemented: moves from hair trigger, where the ground is swapped rarely]
- raise and lower the sea at chosen edges, as a tide [not-implemented: hair trigger's tide only moves the drawn sea]
- add, remove or strike water at a place [not-implemented: moves from hair trigger]
- answer whether a place is wet, how deep, and how fast it flows, from memory and without solving anything [not-implemented: hair trigger's flow lives on the graphics card only]
- carry a swimmer or a boat by the same current that is drawn [not-implemented: hair trigger's swimmer reads a current of its own]
- draw waves near the shore by the wave equation, as a cheaper choice than flowing water [not-implemented: moves from hair trigger]
- draw the sea with depth colour, sea bed, caustics, glints, foam, and ribbons that follow the flow [not-implemented: moves from hair trigger]

## interfaces

exposes:
- `engine/sel/water.sel` and its generated modules [not-implemented: planned]
- `engine/water.mjs`: `swell(x, z, t, w0, wz0)` in metres, `swellGradX`, `swellGradZ` with the same arguments, `drift(water, x, z, t, out)` in m/s [not-implemented: planned]
- `engine/water-flow.mjs`: `makeFlow({ size, cells, ground, level })` gives a water: `surface`, `depth`, `flow`, `isWet`, plus `step(dt)`, `setEdgeLevel(edge, metres)`, `add(x, z, radius, volume)`, `strike(x, z, radius, push)`, `ledger()` and `state()` [not-implemented: planned]
- `engine/water-gpu.mjs`: the same `makeFlow` arguments, for pictures at `256` or `512` cells a side, and `makeWaves` for the wave equation [not-implemented: planned]
- `engine/water-draw.mjs`: `makeWaterView(stage, water, options)` with switches for flow, waves, foam, ribbons and caustics [not-implemented: planned]
- `engine/check-water.mjs` and `examples/shore-water/`, a bare beach where a tide comes and goes over a mound [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), and any ground. it may be handed `wind` to push the surface [not-implemented: planned]

## invariants

- the plain JavaScript flow is the one that decides anything. the graphics-card flow is a picture [not-implemented: planned]
- the flow uses only add, subtract, multiply, divide, square root and comparison. given the same starting ground array, inputs and number of steps, it gives the same bits in every browser [not-implemented: planned; not yet shown across browsers]
- a starting ground made with sine or exponential may differ between browsers in the last digit. a game that must match across browsers ships its starting ground as numbers [not-implemented: planned]
- water is accounted for: volume now equals volume at the start, plus tide in, less tide out, plus added, less removed, within `1e-12` of the total in a closed pool [not-implemented: hair trigger's reference meets this without a tide]
- raising or lowering ground under water moves the surface and never makes or loses water [not-implemented: planned]
- a lake at rest over any ground stays at rest: no speed above `1e-9 m/s` after `2,000` steps [not-implemented: planned]
- depth is never negative [not-implemented: planned]
- a breaking dam matches Ritter's exact answer within `0.5%` mean depth error at `400` cells [not-implemented: hair trigger's reference gives `0.25%`]
- the card's flow stays within `1 mm` of the plain flow after `30` steps from the same start [not-implemented: hair trigger measured `0.06 mm` on one machine]
- on the author's machine the plain flow steps `96 x 96` cells of `0.25 m` in real time, using at most `6 ms` of each `16.7 ms` frame [not-implemented: unproven; hair trigger's unhurried reference is more than ten times too slow]
- the camera, swimmers and boats meet the surface that is drawn, whichever kind is on [not-implemented: hair trigger's camera uses the swell even when flowing water is drawn]
