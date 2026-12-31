# examples

Each example is a self-contained static ES-module world read alongside its [OWL specification](../owl/product.md) and verified against upstream `sel` and independent analytical physics oracles.

## island — playable 60 FPS coupled multi-physics archipelago

What it shows: **coupled `.sel` terrain, shallow water, 3D ridge-lift wind, polar soaring, ballistics, and Archimedes buoyancy running together at 60 FPS with zero download wait (`< 300 ms` boot) and a live `.sel` physics law bar.**

[Its spec](island/product.md) · [the sel](island/island.sel) · [run it](#running-one)

| | |
| :---: | :---: |
| ![A white-and-coral sailplane soaring at 60 FPS in +4.8 m/s ridge lift between emerald headlands over a turquoise lagoon, with the live Math and .sel Physics Law Bar below](images/04_island_archipelago.jpg) | ![Orbit view of a newly carved crater breach through the golden coastal barrier sandbar, with white foaming turquoise lagoon water rushing into the sunken caldera basin and bobbing skiffs](images/05_island_lagoon_breach.jpg) |
| **Ridge soaring & live `.sel` laws.** Pilot with `WASD` / `Arrows` (or toggle `@` Auto-Soar with `G`) in 3D wind deflected up the volcanic amphitheatre, and switch planetary laws (`Earth`, `Low-G Titan`, `Tsunami`, `Storm`) or edit `.sel` parameters live. | **Real-time crater carving & shallow-water flooding.** Click or press `Space` to blast a `C^1` crater through the `+1.55 m` barrier sandbar and watch the `.sel` Audusse–Rusanov shallow-water solver surge into the `-8 m` caldera while conserving volume to `1e-16`. |

```math
\Delta b(r) = D \exp\!\left(-\frac{r^2}{0.65\,R^2}\right)\max\!\left(0,\; 1 - \left(\frac{r}{2R}\right)^8\right)^2, \qquad F_q = \frac{1}{2}\!\left(h_L u_L^2 + \tfrac{1}{2}g h_L^2 + h_R u_R^2 + \tfrac{1}{2}g h_R^2\right) - \frac{a}{2}(h_R u_R - h_L u_L)
```
```sel
crater_delta(ox, oz, radius, depth) = depth * exp(-(ox^2 + oz^2) / (0.65 * radius^2)) * max(0.0, 1.0 - ((ox^2 + oz^2) / (4.0 * radius^2))^4)^2
swe_flux_q(hl, ul, hr, ur, a, g) = 0.5 * (hl * ul * ul + 0.5 * g * hl * hl + hr * ur * ur + 0.5 * g * hr * hr) - 0.5 * a * (hr * ur - hl * ul)
```

## kite — a selection in the loop

What it shows: **a sel selection used as a character's behaviour, solved every frame.** The kite is
nothing but an `argmin` over the engine's wind field, with the string and the ground as its
constraints. Change one English word in the spec and the sign in the sel flips, and the kite goes
somewhere else. It also shows the engine's three fields together: the height map under it, the 3D
wind it reads, and the cloud field overhead.

[Its spec](../owl/components/kite-selection-world.md) · [the sel](kite/kite.sel) · [run it](#running-one)

| | |
| :---: | :---: |
| ![A kite over the crest of a grassy hill, wind streamers running across the sky, rolling hills in haze behind](images/01_kite_ridge_lift.jpg) | ![The whole grassy hill in sunlight, a figure standing on the slope, the kite low behind it with its shadow on the grass](images/02_kite_lee_calm.jpg) |
| **Strongest wind.** The kite climbs into the lift over the crest, where the air is pushed up the slope: 10.2 m/s, 17 m above the hill. | **Calmest wind.** One word changed, and it drops into the lee behind the hill, out of the flow: 5.1 m/s. |

The streamers are the wind field itself: each one is a parcel of air carried by `wx`, `wy` and `wz`.
They climb the windward face because the engine turns air that blows at a slope upwards. The grass
leans the same way, for the same reason: it reads the engine's wind where you are standing.

Drag to swing the view around, and the two arcs you are turning along are drawn while you drag: the
yellow ring you circle on, the blue bow you rise and dive along. The view goes anywhere above the
ground, underneath the kite included.

![Looking up at the sail from below, sunlight coming through the cloth, folds running along it against a blue sky](images/03_sail_from_below.jpg)

*From underneath, a few metres away.* The sail is a cloth of 225 points, each standing out of the
sail's own plane by how hard the wind hits it there, and thin enough for the sun to come through it.
Nothing stops the view going here.

## island-terrain — ground you can change

What it shows: **the ground you see is the ground you walk on.** One seeded island is drawn at once
from a coarse mesh and sharpens while you watch. Every few seconds a crater lands in it, and the
height, the slope and the picture change together. The sea is a flat stand-in, there only to give
the island a shore.

[Its spec](../owl/components/terrain.md) · [run it](#running-one)

## running one

```bash
cd examples/island && npm start
```

Then open http://127.0.0.1:5393/examples/island/ for the playable archipelago showcase (`WASD` / `Arrows` fly, `Space` / click carve crater, `X` / `Shift`+click raise dam, `B` drop buoy, `G` `@` Auto-Soar, `C` cycle camera), or http://127.0.0.1:5393/examples/kite/ for the hilltop kite (`Arrow` keys walk, `[` and `]` reel string, `S` switch goal).

The same server also hosts the focused single-part pages at `/examples/island-terrain/`, `/examples/shore-water/`, and `/examples/wind-and-cloud/`.

- `npm test` — runs the invariant, dual-oracle analytical physics, doc-compliance, and headless Chrome WebGL2 suites.
- `npm run check` — evaluates and solves the `.sel` laws directly with Python `sel` (`pip install selection-calculus` or `SEL_PYTHON_SRC`).
