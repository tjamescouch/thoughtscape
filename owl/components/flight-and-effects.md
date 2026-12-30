# flight-and-effects

things that fly through the shared wind, from a shell to a glider, and the light, smoke and debris they make.

## state

- each flying thing: position, velocity, and heading where it has one
- pools of effects, each with a fixed size. no puff of smoke is taken away before the last tenth of its life, when it is nearly gone: while a pool is full, no more are made

## capabilities

- fly a shell with simple drag and wind, by hair trigger's own formula and step, for games that want it cheap. it stops at the first ground it meets, where hair trigger's can go through a hill
- choose elevation, bearing and speed to land on a target, by `@`, without stalling the page
- break something into pieces that fall and settle at the speed of the wind around them. drag grows as the square of the slip. a piece bounces at the moment it meets the ground, with the speed it has then, and flies on for the rest of the step; it lies still once it comes off slower than `0.5 m/s`
- fly a drone with thrust, drag, wind and gusts. in a steady wind it flies as hair trigger's does near the ground. three things differ: its thrust does not grow with height, its gusts and slope lift are the shared wind's and not its own, and it has no edge of the map or ceiling
- fly a glider on wind alone, with lift, drag and a sinking speed that depend on its airspeed and bank. it takes on a new airspeed at `3 m/s²` and a new bank at `0.8 rad/s`; speeding up costs height and slowing down gives it back
- choose a glider's next bank and airspeed by `@`, every frame, to have the most energy height a few seconds later [partial: it runs every frame, but see the invariants for how close it comes and how long it takes]
- draw blasts, flash rings, streaks, debris that bounces, craters that smoke, steam, a mushroom cloud, trails, beams, tracers, a glow at high speed, a rotor that turns into the wind, and a camera shake. they are drawn anew after hair trigger's, not copied, and are softer: no light is added to the scene and the exposure never changes [partial: a tracer has no function of its own, only a trail or a beam; and nobody has yet judged by eye how they look beside hair trigger's]

## interfaces

exposes:
- `engine/sel/flight.sel`, `engine/sel/glide.sel`, `engine/sel/effects.sel` and their generated modules
- `engine/flight.mjs`: `flyShell(start, t, { elevation, bearing, speed }, wind, ground)` gives `{ hit, hitTime, path }`: `hit` is `[x, y, z]`, or null after `120 s` in the air, `hitTime` is in world time, and `path` is a `Float64Array` of rows `t, x, y, z`, one every `0.058 s`, the last the hit, which may come sooner. `shellAt(path, t, out)` gives where on it the shell is at a world time
- also: `aimShell(start, t, target, wind, ground)` gives `{ elevation, bearing, speed, miss }`, `miss` in metres on the level. the shell lands on the ground, so the target's height is not used
- also: `stepPieces(pieces, t, dt, wind, ground)` changes `pieces` in place: `{ count, position, velocity, dragPerMass, bounce, landed }`, flat arrays with three numbers a piece for the first two and one for the rest. `dragPerMass` is in 1/m, half the air's density times drag area over mass; `bounce` is the share of its speed into the ground it comes back with; `landed` is `0` or `1`
- also: `stepDrone(drone, t, dt, { pitch, roll, yaw, throttle }, wind, ground)` changes `drone` in place: `{ position, velocity, heading, pitch, roll }`. what it is told goes from `-1` to `1`: pitch above `0` lifts the nose and drives it back, roll and yaw above `0` go right, throttle above `0` goes up
- `engine/glide.mjs`: `sinkRate(airspeed, bank)` in m/s; `stepGlider(glider, t, dt, { bank, airspeed }, wind, ground)` changes `glider` in place: `{ position, heading, bank, airspeed }`; `bestGlide(glider, t, wind, ground)` gives `{ bank, airspeed, energyHeight, clearance }`. bank above `0` turns right. one that meets the ground lies there with an airspeed of `0`. also `lookAhead(glider, t, bank, airspeed, wind, ground)` and `better(a, b)`, which `bestGlide` compares choices by. it needs no other flight file
- `engine/aim-worker.mjs`: `aimInWorker({ start, t, target, ground, wind, windOn })` gives a promise of what `aimShell` gives. `ground` and `wind` are recipes, as the [world contract](world-contract.md) describes; no function is sent. the page says `windOn: false` while the wind's part is off, and the worker then aims for still air, so the aim matches what flies
- `engine/effects-draw.mjs`: `makeEffects(stage, { wind, ground, random, calm })`, with places as `[x, y, z]`, sizes in metres and times in seconds. `calm` is for a person who asked for reduced motion: fires have less than a third of the light, there are no sparks and no shake, smoke is thinner, and a rotor turns at `0.4` of its speed
- its short effects: `blast(at, size)`, `burst(at, size)` for rings and streaks, `mushroom(at, size)`, `beam(from, to, seconds)`, `shake(at, strength)`
- its lasting effects, each returning a handle with `stop()`: `steam(at, rate)`, `smoke(at, size, seconds)`, `trail(position, seconds)`, `showPieces(pieces)`, `dressCrater(x, z, radius, depth)`, `glow(object, velocity)`, `rotor(object, at, radius)`. arrays such as `position` are read afresh every step. `pieces` may also have `size`, in metres, one a piece
- also: `pointAlong(object, velocity)`, `shakeOffset(out)` in metres, and `setEffect(name, on)` for each of the above. the page adds the offset to the picture and never to the camera's own place
- `engine/check-flight.mjs`, and `examples/hills.mjs`, a small ground and wind for examples and tests, `makeHills` and `makeBreeze`
- `examples/shell-and-blast/`, where one seeded shell flies and bursts over and over, and `examples/glide/`, where the `@` glider flies alone over bare hills. the glider follows `bestGlide`'s pick, made anew every frame, smoothed over `0.3 s` for bank and `1 s` for airspeed, twice: the raw pick jumps between choices that are nearly as good, about 25 times a second, and flown as it is the glider shivers by `0.1 m` a step

depends on:
- [world-contract](world-contract.md), and any ground and wind

## invariants

- the simple shell lands within `1 mm` of hair trigger's present answer for the same shot, wind and ground wherever hair trigger's own path does not go through ground, compared before hair trigger rounds its path to `1 cm`; elsewhere it stops at the ground
- a shell stops at the first ground it meets, from the start on. it looks at the ground every `0.5 m` along its path, or every eighth of its height above the ground if that is more, and at the end of every step. what it can still miss: anything it would be inside for less than `0.5 m` of its path, such as the last `2 m` of a crest with sides of 8 to 1, and, from higher up, ground that rises more steeply than 8 to 1, such as a pillar or a thin wall
- a muzzle may be just above a slope or up to `1 m` inside it: over the first `10 m` of its first six steps a shell passes through ground less than `1 m` above it. one that starts deeper lands where it starts
- the shell's drag grows with the slip and not its square, and its step is `0.058 s`, so it is about `2 to 3 m` off the exact curve of its own formula after `8 s`. that is by design, as hair trigger does
- in still air a piece never gains energy, for any `bounce` from `0` to `0.9`, and all come to rest: dropped from up to `28 m` without drag, within `45 s`. thrown up at `50 m/s` with a `dragPerMass` of `0.02`, a piece is after `5 s` within `5 mm` of where steps a hundred times finer put it. pieces look at the ground at the end of each step, so a fast one can go through something thinner than its step
- a shell is drawn where and when it was computed to be, in world time; hair trigger always draws it over `5.2 s`
- the pieces drawn are the pieces that land: same count, same places, within `0.1 mm` once they lie still
- in steady wind a falling piece ends up moving level at the speed of the wind, and every piece falls under `9.81 m/s²`
- `aimShell` misses by no more than `1 cm` beyond `sel`'s own best miss, on every shot of the stated test set, both taken before any rounding. the set is the 48 shots of `engine/test/shots.mjs`: 60 to 900 m or into a crater, on the level and over hills, in still air, steady wind and gusts, all within the shell's reach. it misses by at most `0.1 mm` on all of them, so no answer of `sel`'s could beat it by `1 cm`; `check-flight.mjs` has `sel` solve four
- `bestGlide` picks the bank and airspeed that, held for the next `4 s`, end with the most energy height `h + v² / (2g)`, `v` being airspeed, while staying at least `15 m` above the ground all the way. bank is within `45` degrees and airspeed within the glider's own limits. if nothing stays that clear, it picks what stays clearest. it judges by eight steps of half a second; flown at `1/60 s`, the clearance has come out up to `1.5 m` different [partial: the picks are not always the best; see the next line]
- on every test case, the change in energy height it wins over those `4 s` is within `1%`, or `1 cm` if that is more, of the best found by trying `201 x 201` evenly spaced choices with the same step; where nothing stays `15 m` clear, the clearance is compared instead, within `1 cm` [partial: it holds on the 16 cases of `engine/test/glide.test.mjs`, over smooth hills. on other random cases, against 101 x 101 choices, it was short on none of 120 over such hills, but on 6 of 40 over the real island of `terrain` in the real wind of `air-and-sky`, by up to 0.7 m of energy height]
- `bestGlide` takes at most `2 ms` on the author's machine [partial: 0.7 ms at the median and 1.0 ms at the 95th percentile over small hills, but 1.5 and 2.6 ms over the real island in the real wind, whose wind costs about 4 µs a call; the first calls, before the browser has compiled them, take up to 13 ms]
- in still air a glider loses exactly its `sinkRate`, and it gains height only where the air rises faster than that
- a glider's total energy grows only by work the wind does on it. its energy is its energy height, which counts airspeed and not speed over the ground, so that work is the rising of the air it is in
- camera shake is an offset that returns to zero; when it ends the camera is where it would have been, exactly
- no area of `1024` pixels or more flashes more than twice in any second, or once with `calm`, however many effects go at once and however close they are. a flash is a change in relative luminance of `0.1` or more there and back, whose darker end is below `0.8`, over squares of 16 pixels. a second fire within `1 s` of the last is drawn as a little smoke with hardly any light, and lasting smoke is many thin puffs, since a few thick ones darken what is behind them in turn. measured frame by frame with `engine/test/flashes.mjs`: a storm of every effect in one place, four blasts a second, has `1` a second from `60 m`, `1.5` from close by and `1` with `calm`; with the limit taken out and abrupt light it has `4.5`. over the drawn water of `examples/shore-water/`, close by, the two together have `1.5`, and `0.5` with `calm`. the shell's page has at most `2` in `40 s`, and `1` with reduced motion; the glider's at most `1` [partial: measured on one mac's graphics card with the camera still; a machine with no card, such as CI, films the storm small and for 5 s, but the pages for half a second or less, which shows only that they draw]
- the brightness of the whole picture never changes by more than `0.15` of full white in half a second; the storm from close by reaches `0.08`
- an effect at rest costs nothing: no draw call, and under `1 µs` a step and a picture. switched off with its part, effects hold nothing on the graphics card
- with everything on, the median picture of either page takes at most `16.7 ms` at `1440 x 900` on the author's machine. it took `4.1 ms` on the shell's page, `0.4 ms` of it for effects, and `1.5 ms` on the glider's
- the same seed and the same calls give the same picture, however the frames fall
