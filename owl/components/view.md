# view

how a world is looked at: cameras, binoculars, vr, building surfaces, and a governor that keeps it smooth.

## state

- camera place, aim and mode
- which parts the governor has set aside
- the last `30 s` of frame times, readable by code and not shown

## capabilities

- orbit with weight, pan, zoom, and fly by keys, mouse and touch. with reduced motion a drag has no weight: the view stops when the hand does
- follow, chase, ride a drone, walk at eye height, take a side view with a clear line of sight, or let a director choose. the director films each thing for `6` to `11 s`, those that move first, and gives way for `8 s` to whoever takes hold of the picture
- give range, bearing and crosswind to what is in the middle of the view
- zoom like binoculars, and show those three [not-implemented: moves from hair trigger]
- enter vr, steer by two hands or by pinching, and leave by touching index fingertips together [not-implemented: moves from hair trigger]
- set costly effects aside when frames run slow, and bring them back when there is room. slow is over half of the last second's frames above `26.3 ms`; room is `6 s` of frames under `20.8 ms`, and twice as long each time a part that came back proved too much, up to `5 minutes`
- dress a building in concrete, block, corrugated sheet, plate or glass [not-implemented: moves from hair trigger]
- draw soft shadows and sharper pixels on request [not-implemented: moves from hair trigger]

## interfaces

exposes:
- `engine/view.mjs`: `makeCameras(stage, { ground, water, wind, random, shake })` with `mode(name, target)`, and `sight(t)`, which gives a sight for what is in the middle of the view, or null when that is sky. `shake(out)` is optional and is the effects' `shakeOffset`; it is added only while drawing, `0.25 m` of it at most. the modes are `orbit`, `follow`, `chase`, `drone`, `walk`, `side` and `director`. a target is `[x, y, z]`, or `at(t, out)`, which may give a bearing as a fourth number, or `{ at, size }`, `size` being the metres from its middle to its edge; the director takes a list of them. `ground` is whatever a camera must keep out of and see past, so a page with buildings hands it one whose height is their roofs
- `engine/governor.mjs`: `makeGovernor(world, names)` with `frame(milliseconds)` and `stats()`. `names` lists parts, first to go first. it uses only `world.setDrawn`, and never `world.set`
- `engine/xr.mjs`: `makeVr(stage, cameras)` with `supported()`, `enter()`, `leave()` [not-implemented: planned]
- `engine/materials.mjs` and `engine/sel/materials.sel`: `buildingSurface(stage, kind, seed)` [not-implemented: planned]
- `engine/check-view.mjs` and `examples/cameras/`, a few dressed blocks that the director films [partial: the blocks are painted, not dressed in the surfaces below]

depends on:
- [world-contract](world-contract.md), any ground, and the water that outcomes follow

## invariants

- the camera is never below the drawn ground or the drawn water. it keeps `1.45 m` clear, or stands at `1.6 m` on foot. a slope lifts it; a wall, which is a step of over `2 m`, stops it
- range is right within `1 m` out to `5 km`, craters included. an edge that the line cuts by less than `1 m` may be missed
- the crosswind in a sight is the wind halfway along the line, across it
- the governor counts every frame, however long, and may set aside anything that costs time, clouds first
- what the governor or vr set aside comes back by itself, and a switch the person turned off stays off [partial: so with the governor; there is no vr yet]
- the governor and the cameras never change what is decided. a part that decides something keeps stepping and only its drawing stops; a visual part stops both
- between cuts a camera that goes with something turns at most `1 rad/s`, and `0.4 rad/s` up and down behind it, and never jumps
- a cut melts over `0.7 s` from the very picture that was shown, and cuts are at least `1.1 s` apart, however often one is asked for
- with reduced motion there is no shake, and a camera that films something that moves stands still while it goes by, then cuts
- `examples/cameras/` flashes at most `2` times in any second over any joined hundredth of the picture while a camera moves or cuts, and at most `1` with reduced motion, as `engine/test/flashes.mjs` counts them. what passes close can pass `2` over less: the largest seen was `0.7%` of the picture [partial: tests film `14 s` of the page's own cameras; a hand that whirls the view, or another world, may do worse]
