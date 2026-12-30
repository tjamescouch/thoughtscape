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
- play back a slower, finer run made beforehand, labelled "recording" the whole time it plays [not-implemented: no such run exists]

## interfaces

exposes:
- `engine/tunnel-gpu.mjs`: `makeTunnel(device, { cells, reynolds, spin, dimples })` with `step(count)`, `drag()`, `lift()` and `shedding()` as plain ratios, and `smoke` to draw [not-implemented: planned]
- `examples/wind-tunnel/`: the ball, the smoke, and the few words the invariants below require [not-implemented: planned]

depends on:
- [world-contract](world-contract.md), and WebGPU [not-implemented: planned]

## invariants

- the page always shows the Reynolds number of the air it is solving, and that a real drive is near `200,000` [not-implemented: planned]
- the page says in plain words that this is real turbulence far below driving speed [not-implemented: planned]
- nothing here steers a ball: [spin-flight](spin-flight.md) never reads the tunnel [not-implemented: planned]
- without WebGPU the page says "this page needs WebGPU, which this browser does not have" and starts nothing [not-implemented: planned]
- for each grid it offers, the part publishes a table: cells across the ball, across a dimple's width and in its depth, the drag error against published figures, the shedding error, and the frame time [not-implemented: planned; the cells are worked out in the port plan, the rest is unmeasured]
- with a smooth ball held still, at `48` or more cells across it, drag is within `5%` of `1.09` at `Re = 100` and of `0.656` at `Re = 300`, and shedding at `Re = 300` is within `5%` of a Strouhal number of `0.137` [not-implemented: planned]
- the ball blocks at most `5%` of the stream, or the drag is corrected for it and the page says so [not-implemented: planned]
- a Reynolds number is offered live only if the grid passed a published figure at that number. any other is marked as untested on the page [not-implemented: planned]
- a dimpled and a smooth ball are compared at the same Reynolds number on the same grid. they differ only if their mean drag differs by more than both the change from the next coarser grid and three times the scatter of the mean [not-implemented: planned]
- where they do not differ, the page says "the dimples are too fine for this grid" [not-implemented: expected on every live grid: at `64` cells across the ball a dimple is `0.3` to `1` cell deep]
- live, no grid is known to show what dimples do to drag [unclear: is a labelled recording at `Re = 110,000` wanted? it needs a long offline run and is the cheapest honest way found; see [the port plan](../../docs/hair-trigger-port.md#dimples-and-grids)]

## perceptions

- the smoke looks like air streaming past a ball. [not-implemented: nothing to judge yet]
  - judges: 20 people who have not seen the page
  - asked: "what is happening here?", with no title shown
  - passes: 16 or more say air, wind or smoke is flowing past a ball
