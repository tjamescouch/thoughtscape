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
- choose a glider's next bank and airspeed by `@`, every frame [not-implemented: new; the glider game needs it]
- draw blasts, flash rings, streaks, debris that bounces, craters that smoke, steam, a mushroom cloud, trails, beams, tracers, a glow at high speed, a rotor that turns into the wind, and a camera shake [not-implemented: moves from hair trigger]

## interfaces

exposes:
- `engine/sel/flight.sel` and its generated modules [not-implemented: planned]
- `engine/flight.mjs`: `flyShell(start, elevation, bearing, speed, wind, ground)`, `aimShell(start, target, wind, ground)`, `stepPieces(pieces, wind, ground, dt)`, `stepDrone(drone, controls, wind, ground, t, dt)` [not-implemented: planned]
- `engine/glide.mjs`: `sinkRate(airspeed, bank)` in m/s, `stepGlider(glider, bank, airspeed, wind, ground, t, dt)`, `bestGlide(glider, wind, ground, t)` gives `[bank, airspeed]`. it needs no other flight file [not-implemented: planned]
- `engine/aim-worker.mjs`: `aimShell` off the main thread [not-implemented: planned]
- `engine/effects-draw.mjs`: `makeEffects(stage, { wind, ground, random })` with `blast`, `burst`, `trail`, `beam`, `steam`, `smoke`, `mushroom` and `shake(out)`, each with its own switch [not-implemented: planned]
- `engine/check-flight.mjs`, `examples/shell-and-blast/`, where one seeded shell flies and bursts over and over, and `examples/glide/`, where the `@` glider flies alone over bare hills [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), and any ground and wind [not-implemented: planned]

## invariants

- the simple shell lands within `1 mm` of hair trigger's present answer for the same shot, when given hair trigger's wind and ground [not-implemented: planned]
- a shell is drawn where and when it was computed to be [not-implemented: hair trigger always draws it over 5.2 s]
- the pieces drawn are the pieces that land: same count, same places [not-implemented: hair trigger's differ]
- in steady wind a falling piece ends up moving level at the speed of the wind, and every piece falls under `9.81 m/s²` [not-implemented: planned]
- `aimShell` and `bestGlide` are never worse than `sel`'s own answer by more than `1%` on the stated test set [not-implemented: planned]
- `bestGlide` takes at most `2 ms` on the author's machine [not-implemented: planned]
- in still air a glider loses exactly its `sinkRate`, and it gains height only where the air rises faster than that [not-implemented: planned]
- a glider's total energy grows only by work the wind does on it [not-implemented: planned]
- camera shake is an offset that returns to zero; when it ends the camera is where it would have been [not-implemented: hair trigger's camera wanders]
