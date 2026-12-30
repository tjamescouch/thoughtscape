# island-world

one island with every engine effect on at once, to hold beside hair trigger.

built last, from [terrain](terrain.md), [water](water.md), [air-and-sky](air-and-sky.md), [flight-and-effects](flight-and-effects.md) and [view](view.md).

## capabilities

- show the island, sea, sky, wind, grass and clouds together in `examples/island/` [not-implemented: the parts do not exist yet]
- fly a shell from the seed every `12 s` that bursts, craters the ground or strikes the water, drops pieces, smokes and shakes the camera, with nobody pressing anything [not-implemented: planned]

## invariants

the author's requirement: "for the demo game in the engine just have the usual settings button bottom lhs to toggle effects y nada mas".

- the only thing on screen besides the world is one settings button at the bottom left. it opens a panel of on and off switches for the effects. there is no read-out, score, help text, title, other button or game rule [not-implemented: planned]
- button and panel look and behave like hair trigger's, [described here](../../docs/hair-trigger-port.md#the-demos-one-button), with only the graphics and physics switches [not-implemented: planned]

how the agents that wrote this read it, open to the author's correction:

- moving the camera by mouse, touch and keys still works, since it draws nothing [not-implemented: planned]
- things that would need a trigger are switches in the same panel: "moving camera" lets the director tour every camera mode, "binoculars" zooms in, and "vr" is there only where the browser has it. the shell flies by itself, and its flight and each of its effects have switches. zoomed or in vr, no numbers are drawn [not-implemented: planned]
- the small example worlds are as bare: the same button where there is something to switch, and nothing where there is not. the [wind tunnel](wind-tunnel.md) also shows the few words it must [not-implemented: planned]

and what follows from it:

- every effect that moves from hair trigger and can be seen has a switch [not-implemented: planned]
- switching an effect off stops its work as well as hiding it: with all of them off, a frame costs no more than bare ground, still sea and plain sky [not-implemented: planned]
- the panel opens, closes and switches by keyboard, and fits a screen `375 px` wide [not-implemented: planned]
- nothing is remembered between visits [not-implemented: planned]
- with everything on, the median frame on the author's machine is at most `16.7 ms` at `1440 x 900` [not-implemented: planned]

## perceptions

- the island looks as good as hair trigger. [not-implemented: nothing to judge yet]
  - judges: 40 people who play games in a browser and have seen neither
  - asked: "which looks better?", beside hair trigger at commit `6a80b2c` with the same island, hour and camera path, its effects on and its interface hidden, sides shuffled, names hidden
  - passes: 20 or more choose ours
  - a vision model may stand in once it has matched people's answers on pairs it was not tuned on; its result is marked `by proxy`
