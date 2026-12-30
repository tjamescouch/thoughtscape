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
- `engine/view.mjs`: `makeCameras(stage, { ground, surface })` with `mode(name, target)` and `step(dt)`; `rangeAt(camera, ground)` in metres [not-implemented: planned]
- `engine/governor.mjs`: `makeGovernor(world, order)` with `frame(milliseconds)` and `stats()` [not-implemented: planned]
- `engine/xr.mjs`: `makeVr(stage, cameras)` with `supported()`, `enter()`, `leave()` [not-implemented: planned]
- `engine/materials.mjs` and `engine/sel/materials.sel`: `buildingSurface(stage, kind, seed)` [not-implemented: planned]
- `engine/check-view.mjs` and `examples/cameras/`, a few dressed blocks that the director films [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), any ground, and `surface` from whichever water is drawn [not-implemented: planned]

## invariants

- the camera is never below the drawn ground or the drawn water [not-implemented: hair trigger checks the wrong surface when flowing water is on]
- range is right within `1 m` out to `5 km`, craters included [not-implemented: hair trigger's can be `37 m` out]
- the governor counts every frame, however long, and may set aside anything that costs time, clouds first [not-implemented: planned]
- what the governor or vr set aside comes back by itself, and a switch the person turned off stays off [not-implemented: planned]
- the governor and the cameras never change what is simulated or decided. where a part it set aside decides something, that part keeps stepping and only its drawing stops [not-implemented: planned]
