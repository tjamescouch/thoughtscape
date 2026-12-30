# world-contract

the rules and small shared modules that let engine parts be built apart and run together in one world.

## state

- the world clock, the seed, which parts are on, and how much simulated time was dropped

## capabilities

- run any set of parts in one world, and turn each on or off while it runs
- show a part in a bare page with a light, a sky colour and a camera that drags, pans, zooms and flies by keys [not-implemented: only the kite page has a camera]
- offer a settings button and panel that any page can fill with on and off switches; see [island-world](island-world.md) for how it looks [not-implemented: no panel yet]
- turn a part's `.sel` file into its browser module and shader text with one developer command; the results are committed, so a user builds nothing

## interfaces

exposes:
- `engine/world.mjs`: `createWorld({ seed, dt, maxSteps, ground })` gives `{ seed, dt, t, dropped, add(name, part, { visual }), set(name, on), isOn(name), setDrawn(name, on), isDrawn(name), advance(seconds), draw(view), dispose() }`. `t` and `dropped` are in seconds. parts start on and drawn. `advance` takes as many whole steps as fit, at most `maxSteps`, `5` unless set, and drops the rest; `Infinity` runs ahead with no picture. `set` is the person's switch. `setDrawn` stops drawing a part; a part added as `visual`, which nothing that decides an outcome depends on, then stops stepping too, and any other part keeps stepping. `ground` is the world's ground, which is never off and is not itself a part; a world with water needs it
- a world part is `{ phase, step(t, dt), draw(view), setOn(on), setDrawn(on), dispose() }`. `t` is the time at the start of the step. `view` is `{ t, blend, camera }`: `t` is the world time reached, and `blend`, from `0` to `1`, is how far the waiting time has gone towards the next step, so a part may smooth between its last two. the page passes `{ camera }` and the world adds the rest. `setDrawn(false)` hides whatever the part put in the scene and keeps its state. after `setOn(true)` the world calls `setDrawn` again with whether the part is drawn. a part with no picture leaves out `draw` and `setDrawn`; `add` refuses a part that lacks any of the rest
- order, decided in review: `phase` is one of `view`, `terrain`, `air`, `water`, `flight`, `effects`, and parts step, and are drawn, in that order, so the camera is first. a part sees one from an earlier phase as of this step, and one from a later phase as of the last. within a phase parts go by the plain order of their names, so one sees an earlier name as of this step and a later name as of the last. adding parts in any order gives identical results. names settle it because the alternative, showing every reader the last step, would mean each part keeping two copies of its state
- off means absent, decided in review: while a part takes no step, because it is off or is a `visual` one set aside, or once the world is disposed of, each function it hands out gives this instead, never its last value: `surface` the bare `ground.height`, `depth` `0`, `flow` `[0, 0]`, `isWet` `false`, `wind` `[0, 0, 0]`, `rise` `0`, `shade` `0`, `sun` a fixed daylight, `DAYLIGHT`, `sight` null, `shakeOffset` `[0, 0, 0]`, and the tunnel's `drag`, `lift` and `shedding` `0`. the world does this itself, by replacing those functions on the part when it is added, so add a part before handing its functions on. a new function that parts hand each other gets its line here and in `engine/world.mjs` first
- random numbers, decided in review: `add` takes a part, or a function that is handed the part's own random numbers and gives the part, as in `add("smoke", (random) => makeEffects(stage, { wind, ground, random }))`. its `stream(name)` is `makeRandom(seed).stream(partName + "/" + name)`, so two parts that both ask for `puffs` get different ones. a part's name has no `/`. there is no `world.random`, which two parts could have shared
- these give world parts: `makeSwellSea`, `makeFlow`, `makeFlowPicture`, `makeWaves`, `makeTerrainView`, `makeWaterView`, `makeClouds`, `makeSky`, `makeGrass`, `makeStreamers`, `makeEffects`, `makeCameras` and `makeTunnel`. their phases are `water` for the first four and `makeWaterView`, `terrain` for `makeTerrainView`, `view` for `makeCameras`, `effects` for `makeEffects`, and `air` for the rest. everything else named `make…` or `create…` gives plain functions or data that the caller uses itself [not-implemented: planned]
- `engine/random.mjs`: `makeRandom(seed, stream)` gives `{ next(), range(a, b), stream(name) }`, the same numbers in every browser. `next` is from `0` up to but never `1`. `stream(name)` starts afresh at each call and does not depend on what was drawn before it, so take each stream once and keep it. an option called `random` is one of these, and a part takes a named stream from it for each effect, so turning one off does not change another
- `engine/gpu.mjs`: `createGpu(gl)` gives `{ floatTargets, program(source), target(width, height), run(program, target, inputs), dispose() }` [not-implemented: planned]
- `engine/stage.mjs`: `createStage(canvas)` gives `{ gl, scene, camera, renderer, frame(callback), dispose() }` [not-implemented: planned]
- `engine/biomes.mjs`: `biome(name)` gives `{ grass, leaf, rock, sand, snow, fog, sky, sea }`, each `[r, g, b]` from `0` to `1`, for hair trigger's six biomes. terrain, water and sky all colour from it. an option called `biome` is this object, not its name [not-implemented: planned]
- `engine/settings-panel.mjs`: `createSettingsPanel([{ group, name, on, change(on) }])` [not-implemented: planned]
- `engine/tools/compile_sel.py part`: reads `engine/sel/part.sel` and writes `engine/gen/part.mjs`, `engine/gen/part.glsl.mjs` and, where the `.sel` has a line `-- compile: wgsl`, `engine/gen/part.wgsl.mjs`. each names the hash of its `.sel` and the version of both compilers at the top. it runs the finished JavaScript in node, and writes nothing unless `sel` agrees with every function within `1e-9` of the value, however small, at a few points, at least one of which has a value. a line `-- compile: range x from to` says where to try the parameter `x`, in every function that has one; without it values up to `100` either way are tried. `part` is small letters, digits and single `_`, and does not begin with the word `gl` or `webgl`, which shaders keep
- what it compiles: every function whose parameters and result are single numbers, and every named number. a choice `name = @[...] ...` is left out, and so is what a line `-- compile: skip name other` names; anything else it cannot compile stops it, by name, and so does a function that chooses, a whole power above `64`, which shaders cannot take of a negative number, or a slip in the `.sel`
- the generated modules: `part.mjs` exports each function and number under its own name. `part.glsl.mjs` exports `glsl`, and `part.wgsl.mjs` exports `wgsl`: objects from the same names to shader text, where the function is called `part_name` so that two parts can share a shader. each text stands alone, so a shader takes only those it uses. GLSL needs `precision highp float`
- it finds `sel` at `$SEL_PYTHON_SRC`, else as an installed python package, else at `../selection-calculus/sel/src` or `~/dev/selection-calculus/sel/src`; and `sel2metal` at `$SEL2METAL_BIN`, else on the path, else at `../sel2metal/build/sel2metal` or `~/dev/sel2metal/build/sel2metal`. if either is missing it names both variables and writes nothing. a variable that is set is the only place looked

what parts hand each other, as plain functions and data and never as imports. each shape has one owner:
- ground, from [terrain](terrain.md): `height(x, z)` in metres, `gradX(x, z)` and `gradZ(x, z)` as rise over run, `version`, a number that changes when the ground does [not-implemented: planned]
- sea bed, from [terrain](terrain.md): `{ size, cells, heights, version, refresh() }`, `heights` being a `Float32Array` of ground heights at the centres of `cells x cells` squares, `x` fastest, over a square `size` metres wide about the origin [not-implemented: planned]
- air, from [air-and-sky](air-and-sky.md): `wind(x, y, z, t, out)` fills `out` with `[wx, wy, wz]` in m/s [not-implemented: planned]
- sun, from [air-and-sky](air-and-sky.md): `sun(t, out)` fills `out` with a unit vector pointing at the sun; its `y` is below `0` at night. a page with no sky gives a fixed one [not-implemented: planned]
- cloud shade, from [air-and-sky](air-and-sky.md): `shade(x, z)` from `0`, clear, to `1`, fully shaded [not-implemented: planned]
- water, from [water](water.md): `surface(x, z)` in metres, `depth(x, z)` in metres, `flow(x, z, out)` fills `out` with `[u, w]` in m/s, `isWet(x, z)`, all as of the last step [not-implemented: planned]
- sight, from [view](view.md): `{ range, bearing, crosswind }` in metres, radians and m/s, the crosswind positive when it blows to the right of the line of sight [not-implemented: planned]
- a recipe, for a worker, which cannot be sent functions: `{ module, make, options }`, the address of a module, the name of its `make…` function and plain settings. the worker loads the module and rebuilds the ground or the wind from it; a wind is handed the rebuilt ground [not-implemented: planned]

depends on:
- `sel` and `sel2metal`, only for a developer who changes a `.sel` file. the generated modules are committed, so players and builders of drawings, games and examples never need either
- Three.js, pinned at `0.160.0`, only in files that draw: `engine/stage.mjs`, `engine/xr.mjs`, `engine/materials.mjs` and the `-draw`, `clouds` and `grass` modules [not-implemented: planned]

## invariants

- lengths are metres, times are seconds, speeds are m/s, masses are kg and angles are radians. `y` is up and the axes are right-handed. still sea level is `y = 0` unless a world says otherwise [not-implemented: planned]
- a bearing is measured from `+x` toward `+z`, and an elevation up from level, as in hair trigger [not-implemented: planned]
- arguments go position first (`x, y, z`, or an array `[x, y, z]`), then `t`, then `dt`, then other parameters, then `out` [not-implemented: planned]
- everything that moves advances by `dt`, `1/60 s` unless the world sets another. a part that needs a shorter step divides `dt` evenly [not-implemented: planned]
- when a machine is too slow, the world drops simulated time, counts it in `dropped`, and never takes a longer step
- no part reads the clock, the frame rate or `Math.random`. the same seed, switches and inputs give the same state after the same number of steps, bit for bit, in one browser on one machine [not-implemented: planned]
- between browsers, functions such as sine may differ in the last digit. a part says which of its results survive that [not-implemented: planned]
- nothing that decides an outcome is read back from the graphics card. where a card steps a picture of the same thing, it starts from the plain version's equations, is compared with it, and is allowed to differ by a stated amount [not-implemented: planned]
- simulation on the card uses the page's own WebGL2 context directly, and where float targets are missing the plain version is drawn instead. the one exception is the [wind tunnel](wind-tunnel.md), which uses WebGPU and has no plain version to fall back on [not-implemented: planned]
- a step on the card is a visual-only simulation part, separate from drawing. drawing only samples its result, and Three.js steps nothing [not-implemented: planned]
- a part that is off takes no step, draws nothing and holds no card memory [not-implemented: planned]
- every generated JavaScript function agrees with `sel` within `1e-9` relative error, and generated shader text within `1e-5` in the range the part states [partial: `node engine/check-sample.mjs` shows the first for the sample and for every part in `engine/gen/`, or for the one named after the python; no check of shader text yet]
- a check that needs neither compiler fails when a generated file's hash does not match its `.sel`: `engine/test/gen.test.mjs` finds every file in `engine/gen/`
- each part's core runs in Node with no graphics card and no page [partial: the world does; the other parts do not exist yet]
- adding these parts changes no file the kite reads, and the kite gives the same numbers as before [not-implemented: no parts yet]
