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
- zoom four times like binoculars, by a melting cut, and show those three. only a camera that goes along with nothing has them: orbit, walk, and follow with a target that stays put. beside something that moves, what is behind it would flash by
- enter vr, steer by two hands or by pinching, and leave by touching index fingertips together for `0.5 s`. a pinch is a stick: the left hand's moves, the right hand's turns, lifts and lowers. two hands held up for `0.4 s` are wings. sticks do the same, and where the headset knows no floor the eyes are at `1.6 m` [partial: tried with a stand-in headset only; a real one, and people, have yet to judge its comfort and speed]
- set costly effects aside when frames run slow, and bring them back when there is room. slow is over half of the last second's frames above `26.3 ms`; room is `6 s` of frames under `20.8 ms`, and twice as long each time a part that came back proved too much, up to `5 minutes`
- dress a building in concrete, block, corrugated sheet, plate or glass, laid in metres along its own axes, so that walls of any size match. each kind and seed is worked out once, at `1024` px, and shared
- draw soft shadows and sharper pixels on request, both off at first. shadows reach `80` to `640 m` from what is looked at, and end there; sharper is `1.5` times the screen's own pixels, `3` at most

## interfaces

exposes:
- `engine/view.mjs`: `makeCameras(stage, { ground, water, wind, random, shake })` with `mode(name, target)`, `magnify(times)`, `1` to `20`, `power`, how many times nearer it is now, `wear(gear)` for a headset, and `sight(t)`, which gives a sight for what is in the middle of the view, or null when that is sky. `shake(out)` is optional and is the effects' `shakeOffset`; it is added only while drawing, `0.25 m` of it at most. the modes are `orbit`, `follow`, `chase`, `drone`, `walk`, `side` and `director`. a target is `[x, y, z]`, or `at(t, out)`, which may give a bearing as a fourth number, or `{ at, size }`, `size` being the metres from its middle to its edge; the director takes a list of them. `ground` is whatever a camera must keep out of and see past, so a page with buildings hands it one whose height is their roofs
- `engine/governor.mjs`: `makeGovernor(world, names)` with `frame(milliseconds)` and `stats()`. `names` lists parts, first to go first. it uses only `world.setDrawn`, and never `world.set`
- `engine/binoculars.mjs`: `makeBinoculars(stage, cameras, { changed })`, a visual world part with `up(is)` and `isUp`. key `B` takes them up and puts them down, `Escape` puts them down
- `engine/xr.mjs`: `makeVr(stage, cameras, { world, aside, changed })` with `on`, `supported()`, which asks nobody, `enter()`, which may ask the person and so is called from their click or key, `leave()` and `dispose()`. `aside` names parts that are not drawn while it is worn, and soft shadows and sharper pixels are off then too
- `engine/materials.mjs` and `engine/sel/materials.sel`: `buildingSurface(stage, kind, seed)`, a Three.js material to dispose of, for the kinds in `SURFACES`
- `engine/check-view.mjs` and `examples/cameras/`, a few dressed blocks that the director films, with a switch for a headset only where there is one

depends on:
- [world-contract](world-contract.md), any ground, and the water that outcomes follow

## invariants

- the camera is never below the drawn ground or the drawn water. it keeps `1.45 m` clear, or stands at `1.6 m` on foot. a slope lifts it; a wall, which is a step of over `2 m`, stops it
- range is right within `1 m` out to `5 km`, craters included. an edge that the line cuts by less than `1 m` may be missed
- the crosswind in a sight is the wind halfway along the line, across it
- the governor counts every frame, however long, and may set aside anything that costs time, clouds first
- what the governor or vr set aside comes back by itself, and a switch the person turned off stays off
- the governor and the cameras never change what is decided. a part that decides something keeps stepping and only its drawing stops; a visual part stops both
- between cuts a camera that goes with something turns at most `1 rad/s`, and `0.4 rad/s` up and down behind it, and never jumps
- a cut melts over `0.7 s` from the very picture that was shown, and cuts are at least `1.1 s` apart, however often one is asked for
- in a headset the horizon is level and nothing shakes. it goes at half its height a second, from `3` to `25 m/s`, turns at most `0.6 rad/s`, round the head, and starts and stops slowly. the ground lifts it at once and lets it down at `0.3 m/s`, so waves do not rock it. with reduced motion it goes at `0.4` of that and turns by `30°` steps `1 s` apart. a head that walks into a wall by itself is not stopped
- with reduced motion there is no shake, and a camera that films something that moves stands still while it goes by, then cuts
- `examples/cameras/` flashes at most `2` times in any second over any joined hundredth of the picture while a camera moves or cuts, and at most `1` with reduced motion, as `engine/test/flashes.mjs` counts them. what passes close can pass `2` over less: the largest seen was `0.7%` of the picture [partial: tests film `14 s` of the page's own cameras. a hand can do worse: flying sideways past the blocks reached `2.5` over `1.6%`. through binoculars flying is so slow that it stayed at `1`]
