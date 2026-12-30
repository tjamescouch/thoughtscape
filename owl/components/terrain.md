# terrain

a seeded island with exact slopes that can be cratered, dug and piled, and a mesh that sharpens while you watch.

## state

- the seed and shape of the island [not-implemented: planned]
- craters: position, radius, depth [not-implemented: planned]
- for editable ground: a square grid of heights, and how much sand has been added, taken and carried away [not-implemented: planned]

## capabilities

- give height and exact slope anywhere on a seeded island [not-implemented: moves from hair trigger]
- make a crater, and undo it [not-implemented: moves from hair trigger]
- say whether a step from one place to another is too steep, and turn it along the slope [not-implemented: moves from hair trigger]
- dig, pile and flatten ground while the world runs, and let sand steeper than its resting angle slide [not-implemented: new; the sandcastle game needs it]
- let fast shallow water pick sand up, carry it and drop it where the water slows [not-implemented: new; the sandcastle game needs it]
- draw the ground at once with `65 x 65` points and refine it to `129`, `257` or `385` a side without a visible stall [not-implemented: moves from hair trigger]
- draw the ground as one smooth curved surface that passes through the true heights [not-implemented: hair trigger's version misses them by up to 7 m]
- draw rock layers, wet shore, sun shadows, soft occlusion, six biomes, trees and boulders [not-implemented: moves from hair trigger]

## interfaces

exposes:
- `engine/sel/terrain.sel` and its generated modules [not-implemented: planned]
- `engine/terrain.mjs`: `makeIsland({ seed, c0, c1, c2, craters })` gives a ground, plus `addCrater(x, z, radius, depth)`, which returns an id, and `removeCrater(id)` [not-implemented: planned]
- also in `engine/terrain.mjs`: `slopeStep(x, z, dx, dz, maxSlope, ground, out)` fills `out` with the `[dx, dz]` allowed, and `seaBed(ground, { size, cells })` gives a sea bed, whose `refresh()` samples the ground again if its `version` changed; the water view calls it before drawing [not-implemented: planned]
- `engine/ground-edit.mjs`: `makeEditableGround({ size, cells, heights })` gives a ground, plus `heights` as a `Float64Array`, `dig(x, z, radius, volume)`, `pile(x, z, radius, volume)`, `slump(dt, restingSlope)`, `wash(dt, water, strength)` and `ledger()` in cubic metres. `dig` and `pile` return the volume really moved. the starting `heights` may be sampled from any ground. a game calls `slump` and `wash` itself, once a step, before the water steps [not-implemented: planned]
- `engine/terrain-draw.mjs`: `makeTerrainView(stage, ground, { biome, sun, shade, water })` with `setEffect(name, on)` for `refine`, `smooth`, `shadows`, `material` and `plants` [not-implemented: planned]
- `engine/check-terrain.mjs` and `examples/island-terrain/`, a bare island that is cratered every few seconds [not-implemented: planned]

depends on:
- [world-contract](world-contract.md). the drawing may be handed `water` for the wet shore, and `sun` and `shade`; without them it draws dry ground under a fixed sun [not-implemented: planned]

## invariants

- drawn ground, walked ground and ground a shell hits are the same ground: at every mesh point they agree within `1 cm`, craters included [not-implemented: hair trigger draws a wider, deeper crater than its rules use]
- a crater meets the ground around it with no step in height or slope [not-implemented: hair trigger's ends in a step]
- slopes agree with `sel`'s derivative within `1e-9` [not-implemented: planned]
- sand is accounted for: ground now equals ground at the start, plus piled, less dug, less what the water is carrying or has carried off the edge, within `1e-9` of the total [not-implemented: planned]
- after `slump` settles, no slope of loose sand is steeper than the resting slope by more than `1%` [not-implemented: planned]
- an edit changes `version`, and the water reads the new ground on its next step [not-implemented: planned]
- how much finished mesh is built in a step is a count, not a time, so two machines build it in the same order [not-implemented: hair trigger slices by the clock]
