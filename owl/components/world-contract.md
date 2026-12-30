# world-contract

the rules and small shared modules that let engine parts be built apart and run together in one world.

## state

- the world clock, the seed, which parts are on, and how much simulated time was dropped [not-implemented: planned]

## capabilities

- run any set of parts in one world, and turn each on or off while it runs [not-implemented: no shared world loop yet]
- show a part in a bare page with a light, a sky colour and a camera that drags, pans, zooms and flies by keys [not-implemented: only the kite page has a camera]
- offer a settings button and panel that any page can fill with on and off switches; see [island-world](island-world.md) for how it looks [not-implemented: no panel yet]
- turn a part's `.sel` file into its browser module and shader text with one developer command; the results are committed, so a user builds nothing [not-implemented: hair trigger's `compile_sel_to_webgl.py` has not been moved]

## interfaces

exposes:
- `engine/world.mjs`: `createWorld({ seed, dt })` gives `{ t, dropped, add(part), set(name, on), isOn(name), advance(seconds), draw(view), dispose() }` [not-implemented: planned]
- a part is `{ name, step(t, dt), draw(view), setOn(on), dispose() }`; `draw` is optional [not-implemented: planned]
- `engine/random.mjs`: `makeRandom(seed, stream)` gives `{ next(), range(a, b) }`; each part and each effect has its own `stream` name, so turning one off does not change another [not-implemented: planned]
- `engine/gpu.mjs`: `createGpu(gl)` gives `{ floatTargets, program(source), target(width, height), run(program, target, inputs), dispose() }` [not-implemented: planned]
- `engine/stage.mjs`: `createStage(canvas)` gives `{ gl, scene, camera, renderer, frame(callback), dispose() }` [not-implemented: planned]
- `engine/settings-panel.mjs`: `createSettingsPanel([{ group, name, on, change(on) }])` [not-implemented: planned]
- `engine/tools/compile_sel.py part`: writes `engine/gen/part.mjs` and `engine/gen/part.glsl.mjs` [not-implemented: planned]

what parts hand each other, as plain functions and never as imports:
- ground: `height(x, z)` in metres, `gradX(x, z)` and `gradZ(x, z)` as rise over run, `version`, a number that changes when the ground does [not-implemented: planned]
- air: `wind(x, y, z, t, out)` fills `out` with `[wx, wy, wz]` in m/s [not-implemented: planned]
- water: `surface(x, z)` in metres, `depth(x, z)` in metres, `flow(x, z, out)` fills `out` with `[u, w]` in m/s, `isWet(x, z)` [not-implemented: planned]

depends on:
- `sel` and `sel2metal`, only for a developer who changes a `.sel` file [not-implemented: planned]
- Three.js, only in files that draw: `engine/stage.mjs`, `engine/xr.mjs`, `engine/materials.mjs` and the `-draw`, `clouds` and `grass` modules [not-implemented: planned]

## invariants

- lengths are metres, times are seconds, speeds are m/s, masses are kg and angles are radians. `y` is up and the axes are right-handed. still sea level is `y = 0` unless a world says otherwise [not-implemented: planned]
- arguments go position first (`x, y, z`), then `t`, then parameters, then `out` [not-implemented: planned]
- everything that moves advances by `dt`, `1/60 s` unless the world sets another. a part that needs a shorter step divides `dt` evenly [not-implemented: planned]
- when a machine is too slow, the world drops simulated time, counts it in `dropped`, and never takes a longer step [not-implemented: planned]
- no part reads the clock, the frame rate or `Math.random`. the same seed, switches and inputs give the same state after the same number of steps, bit for bit, in one browser on one machine [not-implemented: planned]
- between browsers, functions such as sine may differ in the last digit. a part says which of its results survive that [not-implemented: planned]
- nothing that decides an outcome is read back from the graphics card. where a card steps a picture of the same thing, it starts from the plain version's equations, is compared with it, and is allowed to differ by a stated amount [not-implemented: planned]
- simulation on the card uses the page's own WebGL2 context directly. Three.js draws the result and steps nothing. where float targets are missing, the plain version is drawn instead [not-implemented: planned]
- a part that is off takes no step, draws nothing and holds no card memory [not-implemented: planned]
- every generated function agrees with `sel` within `1e-9` relative error, and a check fails when a generated file is older than its `.sel` [not-implemented: planned]
- each part's core runs in Node with no graphics card and no page [not-implemented: planned]
- adding these parts changes no file the kite reads, and the kite gives the same numbers as before [not-implemented: no parts yet]
