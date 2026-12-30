# wind-tunnel

live air in three dimensions around one golf ball held in a stream, with smoke that shows its wake.

starts once [spin-flight](spin-flight.md) is merged.

> must be able to simulate one golf ball in a stream

that line is the author's requirement. the agents that wrote this read it so: the stream is air, the ball may be held still or spun, and "golf ball" means the dimples are part of the simulated shape and not only painted on.

## state

- air speed and density on a grid, the smoke, the ball's spin, and the Reynolds number [not-implemented: planned]

## capabilities

- hold one dimpled golf ball in a steady stream and solve the air around it live, in three dimensions. this is the first thing the part must pass [not-implemented: starts after spin-flight]
- spin the ball, or hold it still [not-implemented: starts after spin-flight]
- swap the dimpled ball for a smooth one in the same stream [not-implemented: starts after spin-flight]
- show the swirling wake with smoke [not-implemented: starts after spin-flight]
- solve the wake at `Re = 3,700`, where it is turbulent, well enough to pass its check [not-implemented: unproven live; the published solutions found put `110` to `230` cells or more across the ball]
- as the last step, play back a long, finer run made beforehand, of a dimpled and a smooth ball at the same Reynolds number near `110,000`. the author asked for this [not-implemented: no such run exists]

## interfaces

exposes:
- `engine/sel/tunnel.sel`: how the air in one cell moves and meets the ball, with its shader text made by `engine/tools/compile_sel.py` [not-implemented: not yet shown that `sel` can say this and `sel2metal` can lower it. if it cannot, the author is asked before any of it is written by hand]
- `engine/tunnel-gpu.mjs`: `makeTunnel(device, { cells, reynolds, spin, dimples })` with `drag()`, `lift()` and `shedding()` as plain ratios, and `smoke` to draw. it is a world part. its hand-written code only moves data between cells and calls the generated text [not-implemented: planned]
- `examples/wind-tunnel/`: the ball, the smoke, and the few words the invariants below require [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), and WebGPU [not-implemented: planned]

## invariants

- the page always shows the Reynolds number of the air it is solving, and that a real drive is near `200,000` [not-implemented: planned]
- the page calls the air "turbulence" only at a Reynolds number where the grid passed a turbulent check, and "swirling wake" anywhere else. either way it says this is far below driving speed [not-implemented: planned]
- the turbulent check is a smooth ball held still at `Re = 3,700`: mean drag within `5%` of `0.39`, shedding within `5%` of a Strouhal number of `0.215`, and side forces that never settle into a repeating cycle [not-implemented: planned]
- nothing here steers a ball: [spin-flight](spin-flight.md) never reads the tunnel [not-implemented: planned]
- without WebGPU the page says "this page needs WebGPU, which this browser does not have" and starts nothing [not-implemented: planned]
- for each grid it offers, the part publishes a table: cells across the ball, across a dimple's width and in its depth, the drag error against published figures, the shedding error, and the frame time [not-implemented: planned; the cells are worked out in the port plan, the rest is unmeasured]
- with a smooth ball held still, at `48` or more cells across it, drag is within `5%` of `1.09` at `Re = 100` and of `0.656` at `Re = 300`, and shedding at `Re = 300` is within `5%` of a Strouhal number of `0.137` [not-implemented: planned]
- the ball blocks at most `5%` of the stream, or the drag is corrected for it and the page says so [not-implemented: planned]
- a setting is offered only if its grid passed a published check at that Reynolds number. one that has not passed is not on the page [not-implemented: planned]
- a dimpled and a smooth ball are compared at the same Reynolds number on the same grid. they differ only if their mean drag differs by more than both the change from the next coarser grid and three times the scatter of the mean [not-implemented: planned]
- where they do not differ, the page says "the dimples are too fine for this grid" [not-implemented: expected on every live grid: at `64` cells across the ball a dimple is `0.3` to `1` cell deep]
- no live grid is known to show what dimples do to drag, and the page does not claim one [not-implemented: planned]

the recording, the part's last step. nothing else depends on it:

- a short trial on the author's machine first gives the grid, memory, disk space and expected hours, or says plainly that the run is not feasible there. the long run starts only after the author has seen those numbers and agreed [not-implemented: planned]
- the dimpled and the smooth ball use the same grid, settings and Reynolds number [not-implemented: planned]
- before it is shown, the drag of each is compared with published figures at that Reynolds number: about `0.21` dimpled and `0.51` smooth in Choi, Jeon and Choi's figure 1. it passes if each is within `10%` [not-implemented: planned]
- while it plays, the page says that it was computed earlier, and gives its grid and Reynolds number [not-implemented: planned]
- if the run does not reproduce the difference in drag, the page says so and does not show it as a success [not-implemented: planned]

## perceptions

- the smoke looks like air streaming past a ball. [not-implemented: nothing to judge yet]
  - judges: 20 people who have not seen the page
  - asked: "what is happening here?", with no title shown
  - passes: 16 or more say air, wind or smoke is flowing past a ball
