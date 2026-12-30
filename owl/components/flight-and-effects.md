# flight-and-effects

things that fly through the shared wind, from a shell to a glider, and the light, smoke and debris they make.

## state

- each flying thing: position, velocity, and heading where it has one [not-implemented: planned]
- pools of effects, each with a fixed size [not-implemented: planned]

## capabilities

- fly a shell with simple drag and wind, exactly as hair trigger does now, for games that want it cheap [not-implemented: moves from hair trigger]
- choose elevation, bearing and speed to land on a target, by `@`, without stalling the page [not-implemented: moves from hair trigger]
- break something into pieces that fall and settle at the speed of the wind around them [not-implemented: hair trigger's drift 11 times faster than the wind]
- fly a drone with thrust, drag, wind and gusts [not-implemented: moves from hair trigger]
- fly a glider on wind alone, with lift, drag and a sinking speed that depend on its airspeed and bank [not-implemented: new; the glider game needs it]
- choose a glider's next bank and airspeed by `@`, every frame, to have the most energy height a few seconds later [not-implemented: new; the glider game needs it]
- draw blasts, flash rings, streaks, debris that bounces, craters that smoke, steam, a mushroom cloud, trails, beams, tracers, a glow at high speed, a rotor that turns into the wind, and a camera shake [not-implemented: moves from hair trigger]

## interfaces

exposes:
- `engine/sel/flight.sel` and its generated modules [not-implemented: planned]
- `engine/flight.mjs`: `flyShell(start, t, { elevation, bearing, speed }, wind, ground)` gives `{ hit, hitTime, path }`: `hit` is `[x, y, z]`, or null after `120 s` in the air, `hitTime` is in world time, and `path` is a `Float64Array` of rows `t, x, y, z` [not-implemented: planned]
- also: `aimShell(start, t, target, wind, ground)` gives `{ elevation, bearing, speed, miss }`, `miss` in metres [not-implemented: planned]
- also: `stepPieces(pieces, t, dt, wind, ground)` changes `pieces` in place: `{ count, position, velocity, dragPerMass, bounce, landed }`, flat arrays with three numbers a piece for the first two and one for the rest [not-implemented: planned]
- also: `stepDrone(drone, t, dt, { pitch, roll, yaw, throttle }, wind, ground)` changes `drone` in place: `{ position, velocity, heading, pitch, roll }` [not-implemented: planned]
- `engine/glide.mjs`: `sinkRate(airspeed, bank)` in m/s; `stepGlider(glider, t, dt, { bank, airspeed }, wind, ground)` changes `glider` in place: `{ position, heading, bank, airspeed }`; `bestGlide(glider, t, wind, ground)` gives `{ bank, airspeed, energyHeight, clearance }`. it needs no other flight file [not-implemented: planned]
- `engine/aim-worker.mjs`: `aimInWorker({ start, t, target, ground, wind })` gives a promise of what `aimShell` gives. `ground` and `wind` are recipes, as the [world contract](world-contract.md) describes; no function is sent [not-implemented: planned]
- `engine/effects-draw.mjs`: `makeEffects(stage, { wind, ground, random })`, with places as `[x, y, z]`, sizes in metres and times in seconds [not-implemented: planned]
- its short effects: `blast(at, size)`, `burst(at, size)` for rings and streaks, `mushroom(at, size)`, `beam(from, to, seconds)`, `shake(at, strength)` [not-implemented: planned]
- its lasting effects, each returning a handle with `stop()`: `steam(at, rate)`, `smoke(at, size, seconds)`, `trail(position, seconds)`, `showPieces(pieces)`, `dressCrater(x, z, radius, depth)`, `glow(object, velocity)`, `rotor(object, at, radius)`. arrays such as `position` are read afresh every step [not-implemented: planned]
- also: `pointAlong(object, velocity)`, `shakeOffset(out)` in metres, and `setEffect(name, on)` for each of the above [not-implemented: planned]
- `engine/check-flight.mjs`, `examples/shell-and-blast/`, where one seeded shell flies and bursts over and over, and `examples/glide/`, where the `@` glider flies alone over bare hills [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), and any ground and wind [not-implemented: planned]

## invariants

- the simple shell lands within `1 mm` of hair trigger's present answer for the same shot, wind and ground, compared before hair trigger rounds its path to `1 cm` [not-implemented: planned]
- a shell is drawn where and when it was computed to be [not-implemented: hair trigger always draws it over 5.2 s]
- the pieces drawn are the pieces that land: same count, same places [not-implemented: hair trigger's differ]
- in steady wind a falling piece ends up moving level at the speed of the wind, and every piece falls under `9.81 m/s²` [not-implemented: planned]
- `aimShell` misses by no more than `1 cm` beyond `sel`'s own best miss, on every shot of the stated test set, both taken before any rounding [not-implemented: planned]
- `bestGlide` picks the bank and airspeed that, held for the next `4 s`, end with the most energy height `h + v² / (2g)`, `v` being airspeed, while staying at least `15 m` above the ground all the way. bank is within `45` degrees and airspeed within the glider's own limits. if nothing stays that clear, it picks what stays clearest [not-implemented: planned]
- on every test case, the change in energy height it wins over those `4 s` is within `1%`, or `1 cm` if that is more, of the best found by trying `201 x 201` evenly spaced choices with the same step; where nothing stays `15 m` clear, the clearance is compared instead, within `1 cm` [not-implemented: planned]
- `bestGlide` takes at most `2 ms` on the author's machine [not-implemented: planned]
- in still air a glider loses exactly its `sinkRate`, and it gains height only where the air rises faster than that [not-implemented: planned]
- a glider's total energy grows only by work the wind does on it [not-implemented: planned]
- camera shake is an offset that returns to zero; when it ends the camera is where it would have been [not-implemented: hair trigger's camera wanders]
