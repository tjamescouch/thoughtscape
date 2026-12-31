# thoughtscape

game engine where worlds described in plain-english owl specifications become selection calculus (`.sel`) physical fields and frame-rate `@` behaviors running deterministically in the browser.

## components

- [physical-field-engine](components/physical-field-engine.md) - stateless `.sel` terrain heightfield, analytical ground slopes, terrain-deflected 3d wind vector field, and wind-advected cloud field
- [kite-selection-world](components/kite-selection-world.md) - playable 3d hilltop kite world proving one-word owl-to-`.sel` behavioral switching (`strongest` vs. `calmest` wind) over a constrained `@` selection
- [owl-to-sel-authoring-loop](components/owl-to-sel-authoring-loop.md) - interactive plain-english specification compiler, moving restatement preview, and approval ledger
- [world-contract](components/world-contract.md) - the units, fixed step, seeding and shared shapes that let engine parts be built apart and run together [partial: the shared modules and the first part, terrain, are built]
- [terrain](components/terrain.md) - seeded island, craters, ground that can be dug and piled, and its mesh [partial: built; people have yet to judge its looks, and there is no water to read it]
- [water](components/water.md) - swell, and shallow water that floods and drains over changing ground [not-implemented: planned]
- [air-and-sky](components/air-and-sky.md) - one wind over the hills, and the clouds, grass and sky that show it [not-implemented: planned]
- [flight-and-effects](components/flight-and-effects.md) - shells, pieces, drones and gliders in that wind, with blasts, smoke and trails [not-implemented: planned]
- [view](components/view.md) - cameras, binoculars, vr, building surfaces and the frame governor [not-implemented: planned]
- [spin-flight](components/spin-flight.md) - dimpled and smooth balls, and shells from smooth and rifled bores [not-implemented: planned]
- [wind-tunnel](components/wind-tunnel.md) - live air around one golf ball in a stream [not-implemented: planned]
- [island-world](components/island-world.md) - playable 60 fps volcanic archipelago and coastal lagoon showcase (`examples/island/`) uniting terrain crater carving, shallow-water flooding, 3d ridge soaring, buoyant craft, and live `.sel` law editing

terrain, water, air-and-sky, flight-and-effects, view and island-world bring over the graphics and physics of [hair trigger](https://github.com/tjamescouch/hair-trigger), by the same author, MIT. what moves, what stays and in what order is in [the port plan](../docs/hair-trigger-port.md) [partial: terrain has moved, the rest has not]

## behaviors

- [frame-selection-and-differential-check](behaviors/frame-selection-and-differential-check.md) - walking the hill, solving constrained `@` kite selection per frame, rendering field-truth streamers and clouds, and checking browser parity against `sel`

## constraints

see [constraints.md](constraints.md)

`owl/` is the source of truth for the engine and its examples. `product.md` at the root, in `engine/` and in `examples/kite/` are each one line pointing here, and the readmes link here.
