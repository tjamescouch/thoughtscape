# view

how a world is looked at: cameras, binoculars, vr, building surfaces, and a governor that keeps it smooth.

## state

- camera place, aim and mode [not-implemented: planned]
- which effects the governor has set aside [not-implemented: planned]
- the last `30 s` of frame times, readable by code and not shown [not-implemented: planned]

## capabilities

- orbit with weight, pan, zoom, and fly by keys, mouse and touch [not-implemented: moves from hair trigger]
- follow, chase, ride a drone, walk at eye height, take a side view with a clear line of sight, or let a director choose [not-implemented: moves from hair trigger]
- zoom like binoculars and give range, bearing and crosswind to what is in the middle [not-implemented: moves from hair trigger]
- enter vr, steer by two hands or by pinching, and leave by touching index fingertips together [not-implemented: moves from hair trigger]
- set costly effects aside when frames run slow, and bring them back when there is room [not-implemented: hair trigger never brings them back]
- dress a building in concrete, block, corrugated sheet, plate or glass [not-implemented: moves from hair trigger]
- draw soft shadows and sharper pixels on request [not-implemented: moves from hair trigger]

## interfaces

exposes:
- `engine/view.mjs`: `makeCameras(stage, { ground, water, wind, random, shake })` with `mode(name, target)`, and `sight(t)`, which gives a sight for what is in the middle of the view, or null when that is sky. `shake(out)` is optional and is the effects' `shakeOffset`; it is added only while drawing [not-implemented: planned]
- `engine/governor.mjs`: `makeGovernor(world, names)` with `frame(milliseconds)` and `stats()`. `names` lists parts, first to go first. it uses only `world.setDrawn`, and never `world.set` [not-implemented: planned]
- `engine/xr.mjs`: `makeVr(stage, cameras)` with `supported()`, `enter()`, `leave()` [not-implemented: planned]
- `engine/materials.mjs` and `engine/sel/materials.sel`: `buildingSurface(stage, kind, seed)` [not-implemented: planned]
- `engine/check-view.mjs` and `examples/cameras/`, a few dressed blocks that the director films [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), any ground, and the water that outcomes follow [not-implemented: planned]

## invariants

- the camera is never below the drawn ground or the drawn water [not-implemented: hair trigger checks the wrong surface when flowing water is on]
- range is right within `1 m` out to `5 km`, craters included [not-implemented: hair trigger's can be `37 m` out]
- the crosswind in a sight is the wind halfway along the line, across it [not-implemented: planned]
- the governor counts every frame, however long, and may set aside anything that costs time, clouds first [not-implemented: planned]
- what the governor or vr set aside comes back by itself, and a switch the person turned off stays off [not-implemented: planned]
- the governor and the cameras never change what is decided. a part that decides something keeps stepping and only its drawing stops; a visual part stops both [not-implemented: planned]
