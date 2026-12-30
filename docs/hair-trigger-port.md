# moving hair trigger's graphics and physics into the engine

What hair trigger can draw and simulate, what moves here, and how the work is split so several people or agents can build it at once. The requirements are in [`owl/`](../owl/product.md); this file holds the inventory, the reasons and the build plan.

Source: [hair-trigger](https://github.com/tjamescouch/hair-trigger) at commit `6a80b2c`, by the same author, MIT. Everything below was read in that code, not taken from its spec. A fault marked **measured** was run in Node against that commit. A fault marked *read* follows from the code or from arithmetic and was not run. Nothing was timed on a graphics card or a headset.

`page` means `files/avatar/index.html`; the number after it is the line.

## inventory

Verdicts: **move** (to the engine), **there** (the engine already has it), **game** (stays in hair trigger), **out** (not graphics or physics, or excluded by the request).

### ground

| # | feature | where | how it works | default | faults not to copy | verdict | part |
|---|---|---|---|---|---|---|---|
| 1 | Seeded island | `hair_trigger_ballistics.sel` `terrain_seeded` | sum of smooth hills, ridges and ripples from a seed and three shape numbers | on | map seed comes from `Math.random` (*read*) | move | terrain |
| 2 | Slopes by derivative, checked against `sel` | same, `terrain_grad_x`, `terrain_grad_z` | `'[x]` and `'[z]` of the height | on | none | there | - |
| 3 | Craters in the rules | `browser-arena.mjs` `integratePureSel3dArc` | bowl `depth * exp(-d^2 / 0.65 r^2)`, cut at `2r` | on | hand-written, not in `.sel` | move | terrain |
| 4 | Craters in the drawn ground | `progressive-heightmap.mjs` `evalCraterDipAndGrad` | wider bowl with a raised rim | on | a different hole from the rules' one. **Measured**, radius 4.6 m, depth 2.4 m: 3.4 m deep at the centre against 2.4 m, and at 8 m out 1.8 m against 0.02 m. It ends in a 0.25 m step. Removing a crater can leave old normals (*read*) | move, as one shape for both | terrain |
| 5 | Crater dressing | page 10094 `syncHairTrigger3dCraterMeshes` | bowl, berm, newest six smoulder | on | none | move | effects |
| 6 | Climb limits | page 6216 `stepUnitWithTerrainGradient` | a step is refused or turned along the contour above a slope limit | on | the limits per unit are rules. Resource placement reads `.slope`, which does not exist, so that test never fails anything (*read*) | move the test, not the limits | terrain |
| 7 | Progressive mesh | `progressive-heightmap.mjs` | 65, 129, 257, 385 points a side, finest near the island's middle, built in 4.5 ms slices | on, to 129 | sliced by wall clock; hand-written | move | terrain |
| 8 | Smooth bicubic NURBS ground | same, `evalBicubicNurbsHeightAndGrad` | rational cubic B-spline over a 129 x 129 net | off | does not pass through its heights. **Measured** on one island: off by 1.1 m on average and by 7.2 to 7.7 m at worst, over two sets of samples, so things float or sink | move, passing through the heights | terrain |
| 9 | Sea bed for the water | same, bathymetry 256 x 256 | heights sampled for the ocean shaders | on | sampled at corners, read at cell centres: shifted up to about 6.6 m at the edge (*read*) | move | terrain |
| 10 | Ground shadows and soft occlusion | page 4072 `htOccRebuild` | sun march and 16-tap occlusion over the height map | on | none | move | terrain |
| 11 | Ground material | page 4591, 7535 | rock strata, ripples, wet shore, caustics, detail textures | on | none | move | terrain |
| 12 | Six biomes | page 6706 `HT_BIOME_STYLES` | colours, fog and plants per biome | on | none | move | terrain |
| 13 | Trees and boulders | page 5405 `populateBiomeScenicTrees` | instanced, placed by seed | on | none | move | terrain |

### water

| # | feature | where | how it works | default | faults not to copy | verdict | part |
|---|---|---|---|---|---|---|---|
| 14 | Dispersive swell | `ballistics.sel` `water`, `water_grad_x/z` | seven wave trains with Stokes terms, exact slopes | on | none | move | water |
| 15 | Wave equation near the shore | `ballistics.sel` `pde_wave_step`; page 7832 | 256 x 256 height field, speed from depth, splashes | off | speed depends on the display's frame rate; bed read from an 8-bit texture in 1.25 m steps; depth clamped at 22 m (*read*) | move | water |
| 16 | Shallow water with wetting and drying | `ballistics.sel` `swe_*`, `swe2_*`; page 8004 | second-order finite volume, 256 or 512 a side, on the graphics card | off | drops simulated time when slow without saying so; comments give other limits than the code (4.5 m/s and 6%); drawn only, nothing in the rules reads it | move | water |
| 17 | Shallow water in plain JavaScript | `src/training/swe_checks.mjs` | the same kernels on 64-bit numbers, as a reference | tests only | **measured** 17.7 to 21.6 ms for one step at 64 x 64 on an M3 Ultra, about 4.3 to 5.3 us a cell, too slow to play with as written | move, made faster | water |
| 18 | Foam | page 8004-8700 | made at breaking and shore, carried, fades | with 16 | none | move | water |
| 19 | Impacts and splashes | page `htSweImpact`, `triggerHairTriggerOceanPdeSplash` | pushes water down and lets it go | with 15, 16 | sizes are named after game events | move | water |
| 20 | Ocean surface | page 8790 | graded 26 km mesh, Fresnel, absorption by depth, sea bed seen through it, glints, foam | on | many factors chosen by eye; ripples drift 3.4 times too fast | move | water |
| 21 | Tide | `browser-arena.mjs` `hairTriggerTideOffset`; page 4520 | sea level up and down 0.6 m with the time of day | on | none | move | water |
| 22 | Currents far from shore | page 4241 `HT_OCEAN_FARFIELD_GLSL` | tide and wind drift drawn by the ocean | on | hand-written; not the current a swimmer feels (*read*) | move, as one current | water |
| 23 | Ocean streamlines | page 9125 | 2,200 ribbons that follow the solved flow | with 16 | shows 92 s of travel in 6.5 s | move, with its time scale stated | water |
| 24 | Swimming and drift | page 20234 `htEvalOceanCurrentAndWaveAt`; `hairTriggerWalkCommander` | walker floats, bobs and is carried | on | reads a current of its own | move | water |

### air and sky

| # | feature | where | how it works | default | faults not to copy | verdict | part |
|---|---|---|---|---|---|---|---|
| 25 | Sheared, swirling 3D wind | `ballistics.sel` `wx`, `wy`, `wz` | wind that grows with height plus swirl | on | does not vary with time, and blows through hills: **measured** as much as 71 to 76 m/s into the ground on one island, over two sets of samples. Shear has no top: 6 m/s of wind is 51 m/s at 440 m and 109 m/s at 980 m (**measured**) | move, corrected; the plain form stays available | air |
| 26 | Air rising over slopes | page 19153, inside the drone only | wind along the slope, fading with height | drone only | written in the page, so shells, grass and clouds do not feel it | there at kite scale; becomes the shared wind | - |
| 27 | Wind streamlines | page `hmWindLines` | 1,100 threads carried by the wind | off | 5.4 times too fast; frame-time step; unseeded | move | air |
| 28 | Four-layer cloud tensor | page 4785 | vapour, water and motion on 128 x 128 x 4, carried by wind | on, off in VR | 8-bit storage rounds the slow terms to nothing; steps by frame time; its own wind; lift comes from a fixed spot at the origin, not the hills (*read*) | move | air |
| 29 | Volumetric cloud deck | page 4956 | 14 samples through the layer, 7 on a headset | on | distortion grows without limit over time; ends 5.6 km out (*read*) | move | air |
| 30 | Cloud shadows | page 7535 | clouds darken ground and sea | on | none | move | air |
| 31 | Sky | page 4690, 5149 | gradient, cumulus, cirrus, aurora; a cheap canvas sky for headsets | on | none | move | air |
| 32 | Day and night | page 4520 `htDnUpdate` | sun, moon, 900 stars, a day of 120, 360 or 900 s | on | none | move | air |
| 33 | Horizon, mist and fog | page 6305, 6525 | far mountains, mist, haze by biome | on | none | move | air |
| 34 | Grass in the wind | page 5225 | 7,200 instanced tufts | off | one uniform wind for every tuft | move | air |

### flight

| # | feature | where | how it works | default | faults not to copy | verdict | part |
|---|---|---|---|---|---|---|---|
| 35 | Shell flight with drag and wind | `integratePureSel3dArc`; `ballistics.sel` | point mass, simple drag, step 0.058 s | on | drawn over a fixed 5.2 s whatever the real flight time | move, unchanged | flight |
| 36 | Aim solver | `hair_trigger_aim.sel`; `solvePureSelArgminAim`; `aim-worker.mjs` | `@` over elevation, bearing and speed; grid, then pattern search, in a worker | on | none | move | flight |
| 37 | Fragments in the wind | page 21043; `simulateAbmInterceptShrapnelFallout` | pieces fall and drift | on | rules and picture use different numbers and different counts, so the drawn pieces are not the scored ones. The drawn ones settle at 11.25 times the wind speed (**measured**) with gravity 26.5 | move, one version with real drag | flight |
| 38 | Drone flight | page 19153 `stepFpvDronePhysics` | thrust, drag, wind, gusts, slope lift | on | thrust grows with height; clock time in the gusts | move | flight |
| 39 | Tumbling debris | page `_htDebrisPool` | 96 pieces that bounce on the ground | off | gravity 22; a quarter of one uniform wind; unseeded | move | flight |

### effects

| # | feature | where | how it works | default | faults not to copy | verdict | part |
|---|---|---|---|---|---|---|---|
| 40 | Blast | page `hmBlastMesh`, `htSalvoBlast` | flash, ring, light, brief exposure pulse, pool of 12 | on | none | move | effects |
| 41 | Flash rings and streaks from a burst | page `spawnAbmInterceptShrapnel` | 14 rings, streaks behind pieces | on | unseeded | move | effects |
| 42 | Mushroom cloud | page 10271 | flash, shock ring, stem, cap, embers, 9.5 s | on an event | its trigger is a game rule | move | effects |
| 43 | Steam | page 10471 | plumes that lean with the wind | on | none | move | effects |
| 44 | Smoke | page 11513 | puffs from wrecks and craters | on | none | move | effects |
| 45 | Trails | page 10827 | 24 missile trails, 640 points | on | none | move | effects |
| 46 | Beams and tracers | page 11276 `htSetLaserBeam` | pooled glowing lines | on | none | move | effects |
| 47 | Bow-shock glow and nose-along-path pose | page 10604 `htPointAlong`, `htPoseMissileRig` | model turned along the arc, glow at speed | on | none | move | effects |
| 48 | Camera shake | page `hmCamShake` | random offset that dies away | on | added to the camera and never taken off, so the camera wanders; depends on frame rate (*read*) | move, as an offset that is removed | effects |
| 49 | Rotor that turns into the wind | page 10192 | yaw to the wind, tip-speed ratio 6 | on | none | move the motion, not the turbine | effects |

### view

| # | feature | where | how it works | default | faults not to copy | verdict | part |
|---|---|---|---|---|---|---|---|
| 50 | Heavy orbit camera and free flight by keys | page 2481, 21625 | drag, pan, zoom with inertia; `W A S D`, arrows | on | none | move | view |
| 51 | Camera modes | page 9836 `setHairTriggerCameraPreset` | wide, drone, chase, side views with a clear line of sight, walk, and an automatic director | on | none | move, without the game's sides | view |
| 52 | Camera stays above ground and waves | page 19895 | checks the centre and four points around it | on | uses the plain swell even when solved water is drawn (*read*) | move | view |
| 53 | Binoculars with range | page 22016 | zoom to `0.28` of the view, range, bearing, crosswind | key `B` | range is only as fine as its 37 m step and ignores craters (*read*) | move | view |
| 54 | VR | page 19035 `toggleMetaQuestVR` | immersive view, lean settings for a headset | button | turns effects off on entry and does not bring them back | move | view |
| 55 | Hand tracking | page 19412 | two-hand steering, pinches, fingertips together to leave | in VR | none | move | view |
| 56 | Frame-time governor | page 3770 | sheds effects after 45 slow frames | on | never restores; ignores frames over 240 ms; keeps the clouds, which cost a lot (*read*) | move | view |
| 57 | Frame meter | page 3745 | median, 95th percentile and worst over 30 s | on | none | move, read by code, not shown | view |
| 58 | Soft shadows and sharper pixels | page 2140 | tone mapping, pixel-ratio cap, soft shadow maps | off | none | move | view |
| 59 | StrataWeave building surfaces | page 2247 `htBakeSurface` | concrete, block, corrugated, plate and glass baked once, laid from three sides | on, off on a headset | none | move | view |

### stays in the game

| # | feature | why | verdict |
|---|---|---|---|
| 60 | City, skyline, city rings and their building shapes | game models | game |
| 61 | Silos, launchers, missile, interceptor, turbine, reactor, refinery, harvester, flag and tank models | game models | game |
| 62 | Drone swarm, decoys, recon speed, strikes and lock-on | rules | game |
| 63 | Interceptor success, blast damage, crater counts, walk speed and unit slope limits | rules and scores | game |
| 64 | Wrecks that stay | rules and models | game |
| 65 | Selection rings, aim lines, manual barrel, mode toasts, in-headset panel, range read-out | game interface | game |
| 66 | Biome and seed picker, drone key layouts | game interface | game |

### out of scope

| # | feature | verdict |
|---|---|---|
| 67 | Language and vision models, prompts, tokenizers, training | out |
| 68 | Pictures and pixel bridge for AI players | out |
| 69 | Avatars, including their ragdoll and honey-like motion | out |
| 70 | Speech, music, sound and the delay of distant sound | out |

Bloom and other post-processing, rain, snow and lightning were looked for and are not in hair trigger.

Of 70 rows, 57 move, 2 are already there, 7 stay in the game and 4 are out of scope.

The author's own checkout holds no graphics or physics feature that is missing from hair trigger's main branch.

## how the parts fit

The rules every part follows are in [world-contract](../owl/components/world-contract.md). The two that matter most to a builder:

- **Parts do not import each other.** A part is handed plain functions such as `height(x, z)` or `wind(x, y, z, t, out)`. A test, a small world or a game can hand it anything with the same shape.
- **The core of a part lands before its drawing.** Each core is plain JavaScript, needs no graphics card, and is a pull request of its own. Games start on cores.

| order | part | core, first | drawing, after |
|---|---|---|---|
| 0 | [world contract](../owl/components/world-contract.md) | `engine/world.mjs`, `engine/random.mjs`, `engine/tools/compile_sel.py` | `engine/stage.mjs`, `engine/biomes.mjs`, `engine/gpu.mjs`, `engine/settings-panel.mjs` |
| 1 | [terrain](../owl/components/terrain.md) | `engine/sel/terrain.sel`, `engine/terrain.mjs`, `engine/ground-edit.mjs` | `engine/terrain-draw.mjs` |
| 1 | [water](../owl/components/water.md) | `engine/sel/water.sel`, `engine/water.mjs`, `engine/water-flow.mjs` | `engine/water-gpu.mjs`, `engine/water-draw.mjs` |
| 1 | [air and sky](../owl/components/air-and-sky.md) | `engine/sel/air.sel`, `engine/air.mjs` | `engine/clouds.mjs`, `engine/sky-draw.mjs`, `engine/grass.mjs` |
| 1 | [flight and effects](../owl/components/flight-and-effects.md) | `engine/sel/flight.sel`, `engine/flight.mjs`, `engine/glide.mjs`, `engine/aim-worker.mjs` | `engine/effects-draw.mjs` |
| 1 | [view](../owl/components/view.md) | `engine/view.mjs`, `engine/governor.mjs` | `engine/xr.mjs`, `engine/materials.mjs`, `engine/sel/materials.sel` |
| 1 | [spin flight](../owl/components/spin-flight.md), an addition | `engine/sel/spin.sel`, `engine/spin-ball.mjs`, `engine/rigid-flight.mjs` | none |
| 2 | [island world](../owl/components/island-world.md) | `examples/island/` | |
| after spin flight is merged | [wind tunnel](../owl/components/wind-tunnel.md) | `engine/sel/tunnel.sel`, `engine/tunnel-gpu.mjs`, `examples/wind-tunnel/` | |

Order 0 has one owner and is small. It moves hair trigger's compile script; on the author's machine both compilers are under `~/dev` and not on the path, and the script looks there. Its output is committed, so only someone who changes a `.sel` file needs them. The six parts of order 1 share no file, so six builders can work at the same time. Each also owns `engine/gen/<part>.mjs`, `engine/gen/<part>.glsl.mjs`, `engine/check-<part>.mjs`, `engine/test/<part>.test.mjs` and its own folder in `examples/`. The readmes and `owl/product.md` are left to the island world, so no two builders meet there. Nobody edits `engine/field.mjs`, `engine/sel/field.sel`, `engine/check.mjs` or `examples/kite/`.

## what the two chosen games need

| game | smallest set | not needed |
|---|---|---|
| Sandcastle | world contract; terrain core with `ground-edit.mjs`; water core with `water-flow.mjs`; then `terrain-draw.mjs` and `water-draw.mjs` | air, flight, view, `water-gpu.mjs`, the swell |
| Glider | world contract; terrain core without editing; air core, then `grass.mjs` and `clouds.mjs`; `glide.mjs` from flight | water, effects, view beyond the orbit camera in `stage.mjs`, spin flight |

Sandcastle waits on one risk: a fast enough flow stepper. Build `water-flow.mjs` first and time it.

## the demo's one button

The author asked for "the usual settings button". In hair trigger (page 1661-2000) that is:

- a small dark button fixed 12 px from the left and bottom edges: a gear and the word "Settings", 11.5 px monospace, rounded 8 px, thin grey border
- a panel that opens just above it: 338 px wide, at most 84% of the window's height and scrolling inside, nearly black, thin teal border, rounded 12 px, a title row with a close cross, small capital section headings, and rows with the name on the left and a checkbox on the right
- the button, the cross, a click outside or `Escape` closes it

Only its graphics and physics rows carry over. Hair trigger remembers them between visits; the engine stores nothing, so the demo starts the same each time.

## published figures the spin and tunnel parts use

Read for this plan in the papers of Choi, Muto, Crabill, Sakamoto and arXiv 1604.01814, and in Morrison's note. Anything else is second-hand and says whose words it is in. The code uses only figures someone has read, and says which paper they were read in.

| what | figure | source |
|---|---|---|
| smooth sphere, drag against Reynolds number | `24/Re + 2.6(Re/5)/(1+(Re/5)^1.52) + 0.411(Re/263000)^-7.94/(1+(Re/263000)^-8) + 0.25(Re/10^6)/(1+Re/10^6)`: `0.42` at `2 x 10^5`, `0.17` at `3 x 10^5` | F. A. Morrison, *An Introduction to Fluid Mechanics*, 2013, eq. 8.83, and her [data correlation note](https://pages.mtu.edu/~fmorriso/cm310/DataCorrelationsforExaminations2013.pdf). The note prints `236,000` in the second place where a course note at Penn State prints `2.63 x 10^5`; settle it from the book |
| dimpled sphere, no spin | drag falls by more than half and stays nearly level above `0.9 x 10^5` (dimple depth `0.004` of the diameter) and above `0.6 x 10^5` (depth `0.009`) | Choi, Jeon and Choi, *Physics of Fluids* 18, 041702, 2006; Bearman and Harvey, *Aeronautical Quarterly* 27, 112-122, 1976, as quoted by Choi |
| drag near `Re = 1.1 x 10^5` | about `0.21` (depth `0.004`), `0.25` (depth `0.009`) and `0.51` smooth | read off Choi's figure 1, which plots Bearman and Harvey's ball and Achenbach's smooth one. Achenbach's drag stays near `0.5` to `3 x 10^5` and falls near `3.6 x 10^5`, higher and later than Morrison's curve; choose one for the smooth ball and say which |
| golf ball with spin | drag `0.24 + 0.18 S + 0.06 sin(pi (Re - 90000)/200000)`, lift constant `0.54`, spin decay constant `0.00002`; for `Re` from `70,000` to about `200,000` and `S` from `0.08` to `0.2` | Smits and Smith, *Science and Golf II*, 340-347, 1994. The constants were seen only in later patents. **The power of `S` in the lift (`0.4`) was not confirmed**; it must come from the paper |
| golf ball at `S = 0.15` | drag about `0.28`, lift about `0.18` | Bearman and Harvey, as read off by Crabill |
| smooth sphere with spin `S = 0.2` | lift `+0.17` at `Re = 10^4`, `-0.25` at `2 x 10^5`, `+0.18` at `1.14 x 10^6` | Muto, Tsubokura and Oshima, *Physics of Fluids* 24, 014102, 2012, table I |
| sphere at `Re = 300` | drag `0.656`, Strouhal number `0.137`; other solvers `0.655` to `0.683` and `0.134` to `0.137` | Johnson and Patel, *Journal of Fluid Mechanics* 378, 19-70, 1999, as tabulated in [arXiv 1604.01814](https://arxiv.org/abs/1604.01814) |
| sphere at `Re = 100` and `250` | drag `1.09` to `1.13`, and about `0.70` | the same table |
| sphere at `Re = 3,700`, turbulent wake | drag `0.389` and `0.393`; Strouhal number `0.215`. A coarser method gave `0.355` | table 6 and section 5 of [arXiv 1604.01814](https://arxiv.org/abs/1604.01814), which quotes Rodriguez and others for the second drag and the Strouhal number |
| steady wake gives way to shedding | about `Re = 300` | Sakamoto and Haniu, *Journal of Fluids Engineering* 112, 386-392, 1990 |

`S` is surface speed over air speed, `omega r / V`. `Re` is `V d / nu`.

Two things follow that surprise people.

- **A spinning smooth ball can curve the wrong way.** Near `Re = 2 x 10^5` its lift was reported negative at a spin ratio of `0.2`. The drive tried below has a ratio near `0.09`, where the sign is not settled here.
- **Dimples need speed.** For deep dimples the drop in drag starts between about `4 x 10^4` and `5 x 10^4`: Choi's figure 1 plots Bearman and Harvey's ball at about `0.49` near `4 x 10^4` and `0.35` near `4.7 x 10^4`, where a smooth ball has about `0.49`. For Choi's shallower dimples it starts near `6 x 10^4`. No figure found shows it below `4 x 10^4`, so a slow tunnel is not expected to show it however fine its grid.

A trial with these figures (70 m/s, 11 degrees, 2,700 rpm, still air, the unconfirmed power taken as `0.4`) carried the dimpled ball about 213 m and a smooth ball without lift about 99 m. It is a guide for the builder, not a result.

### dimples and grids

Cells across one dimple, for a ball `N` cells wide on an even grid:

| N | depth, shallow (`0.004 d`) | depth, deep (`0.015 d`) | width (`0.07` to `0.087 d`) |
|---|---|---|---|
| 32 | 0.13 | 0.48 | 2.2 to 2.8 |
| 48 | 0.19 | 0.72 | 3.4 to 4.2 |
| 64 | 0.26 | 0.96 | 4.5 to 5.5 |
| 96 | 0.38 | 1.4 | 6.7 to 8.3 |
| 128 | 0.51 | 1.9 | 9.0 to 11 |
| 256 | 1.0 | 3.8 | 18 to 22 |
| 1000 | 4.0 | 15 | 70 to 87 |

The shallow figures are Choi's ball, the deep ones Crabill's. Real balls lie between.

What it took others to show the effect: about 1.5 million elements fitted to the surface at `Re = 1.1 x 10^5` (Li and others, 2015, as quoted by Crabill), 30 million at `1.5 x 10^5` (Crabill), and 61 million to 1.2 billion points ([Smith and others](https://arxiv.org/abs/0811.0653)). An even grid fine enough for four cells in a shallow dimple needs about 160 million cells for a skin only a twentieth of the ball thick, so refining an even grid near the surface does not make it live.

The cheapest honest route is therefore **a long run made beforehand, saved, and labelled as a recording**: layers fitted to the surface, a model for the smallest eddies, `Re` near `1.1 x 10^5`, one smooth and one dimpled ball with the same grid and the same settings, not spun. Deep dimples start their effect at a lower speed, which lowers the cost. The author has asked for this as the tunnel's last step. A short trial comes first and gives the author the grid, memory, disk space and hours. None of this has been tried here.

### turbulence, live

At `Re = 300` the wake sheds loops in a steady rhythm. That is a swirl and not turbulence. The turbulent check at `Re = 3,700` is the aim, and it is a hard one: the solution with drag `0.389` used about 230 cells across the ball, and one with about 110 near the surface came out some 10% low. An even grid that fine, wide enough for the ball to block 5% of the stream, has over a hundred million cells even at 110 across. Finer cells near the ball and in the wake are the likely way. If no live grid passes, the page says "swirling wake" and offers no turbulent setting.
