# terrain

a seeded island with exact slopes that can be cratered, dug and piled, and a mesh that sharpens while you watch.

## state

- the seed and shape of the island
- craters: position, radius, depth
- for editable ground: a square grid of heights, and how much sand has been added, taken and carried away

## capabilities

- give height and exact slope anywhere on a seeded island
- make a crater, and undo it
- say whether a step from one place to another is too steep, and turn it along the slope
- dig, pile and flatten ground while the world runs, and let sand steeper than its resting angle slide
- let fast shallow water pick sand up, carry it and drop it where the water slows
- draw the ground at once with `65 x 65` points and refine it to `129`, `257` or `385` a side without a visible stall. each rung is worked out over many steps and replaces the last in a step when it is whole and holds every change so far, which comes even if craters land or sand is dug in every step. while more changes in every step than a step may work out, the mesh drawn now stays, and refining goes on when the changes ease [partial: it does, and a step stays short; nobody has yet judged whether it shows]
- draw the ground as one smooth curved surface that passes through the true heights and slopes at the mesh points
- draw rock layers, wet shore, sun shadows, soft occlusion, six biomes, trees and boulders. a tree or boulder whose ground moves by more than `0.5 m` is gone until that is undone. nothing grows where the biome's leaves are red, and there are more boulders; a jungle has `8` times hair trigger's trees. black sand is lightened until shapes show in it. ground just above the water shines as wet ground does; under water it does not, since that shine is the water's own to draw. for a person who asked for reduced motion the light under water holds still [partial: all are drawn, each changes the picture and the six biomes differ; nobody has yet judged how they look]

## interfaces

exposes:
- `engine/sel/terrain.sel` and its generated modules
- `engine/terrain.mjs`: `makeIsland({ seed, c0, c1, c2, craters })` gives a ground, plus `addCrater(x, z, radius, depth)`, which returns an id, and `removeCrater(id)`, which says whether there was one, and `craters()`. a crater is hair trigger's bowl, `depth` deep in the middle, brought smoothly to nothing at two radii
- also in `engine/terrain.mjs`: `slopeStep(x, z, dx, dz, maxSlope, ground, out)` fills `out` with the `[dx, dz]` allowed, and `seaBed(ground, { size, cells })` gives a sea bed, whose `refresh()` samples the ground again if its `version` changed; the water view calls it before drawing
- `engine/ground-edit.mjs`: `makeEditableGround({ size, cells, heights })` gives a ground, plus `heights` as a `Float64Array`, `dig(x, z, radius, volume)`, `pile(x, z, radius, volume)`, `slump(dt, restingSlope)`, `wash(dt, water, strength)` and `ledger()` in cubic metres. `dig` and `pile` return the volume really moved. `flatten(x, z, radius, amount)` pushes sand from high to low within the place, none coming or going. the starting `heights` may be sampled from any ground. a game calls `slump` and `wash` itself, once a step, before the water steps
- `engine/terrain-draw.mjs`: `makeTerrainView(stage, ground, { biome, sun, shade, water })` with `setEffect(name, on)` for `refine`, `smooth`, `shadows`, `material` and `plants`. it also shows `side`, the mesh points a side now drawn, and `plants`, how many trees and boulders stand. a biome's name is not needed: what grows and how the ground is grained follow from its colours
- `engine/check-terrain.mjs` and `examples/island-terrain/`, a bare island that is cratered every few seconds, or, with reduced motion, has six craters from the start and gets no more, with a flat stand-in sea so that it has a shore
- both grounds also give `size`, the metres a side worth drawing, and `changedSince(version)`, the squares `[x0, z0, x1, z1]` that changed after that version. editable ground goes on level beyond its edge, so a change there reaches to infinity. a ground without them is drawn `3400 m` wide and read whole at each change

depends on:
- [world-contract](world-contract.md). the drawing may be handed `water` for the wet shore, and `sun` and `shade`; without them it draws dry ground under a fixed sun

## invariants

- drawn ground, walked ground and ground a shell hits are the same ground: at every mesh point they agree within `1 cm`, craters included, from the step after a change on. between mesh points, `5 m` apart in the middle of the finest island mesh, a smaller crater may not show; a change to more than `4225` points of an island, or `16641` of loose sand, takes several steps to be drawn. so the first mesh, of `4225` points, is right even while the whole island changes in every step, and a finer one that is then drawn trails, by at most `36` steps for an island and `9` for sand
- a crater meets the ground around it with no step in height or slope
- slopes agree with `sel`'s derivative within `1e-9`
- sand is accounted for: ground now equals ground at the start, plus piled, less dug, less what the water is carrying or has carried off the edge, within `1e-9` of the total
- after `slump` settles, no slope of loose sand is steeper than the resting slope by more than `1%`
- an edit changes `version`, and the water reads the new ground on its next step [partial: the sea bed's `refresh()` takes up what changed; there is no water yet to call it]
- how much finished mesh is built in a step is a count, not a time, so two machines build it in the same order. it is `770` mesh points; what changed since is worked out too, and with it a step's most is `4225` for an island and `16641` for loose sand. each mesh worked on in the step ends with a whole row, so it may pass that by a row of each
- loose sand moves by adding, multiplying, dividing and square roots alone, so every browser moves the same grains from the same start; an island's heights use sines and exponentials, so between browsers they may differ in the last digit
