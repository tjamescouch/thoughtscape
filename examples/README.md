# examples

Each example is one small world that shows a single thing the engine can do. They are not projects:
they exist to be read beside their spec, and to be the proof that the spec is true.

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

## cameras — ways to look at a world

What it shows: **a camera that never goes under, never jumps and never decides anything.** A director
films a drone, a cart and a few blocks on an island, each for some seconds. A cut melts from one picture
into the next, and with reduced motion the camera stands still while things go by.

[Its spec](../owl/components/view.md) · [run it](#running-one)

![Four views of one place: six blocks on a sandy island from above, a red cart from behind, a drone over the shore, and the blocks from the eyes of somebody who stands in the sand](images/04_cameras.jpg)

*The keys 2, 4, 3 and 6: orbit, chase, follow and walk.*

![The same six blocks in concrete, block, plate and glass with soft shadows on the sand, and next to that a riveted plate wall through binoculars, with 143 m, bearing 235° and wind 5.8 m/s to the right written under a ring](images/05_surfaces.jpg)

## running one

```bash
cd examples/kite && npm start
```

Then open http://localhost:5393/examples/kite/. Walk with the arrow keys, change the string with
`[` and `]`, drag to look around, and press `S` to switch what the kite wants.

The same server has the island at http://localhost:5393/examples/island-terrain/. Drag to look around
and fly with `WASD` or the arrow keys. Add `?biome=` and one of `beach`, `desert`, `jungle`,
`volcanic`, `arctic` or `martian`, or `?seed=` and a number for another island.

And the cameras at http://localhost:5393/examples/cameras/. Keys `1` to `7` are the director, orbit,
follow, chase, the drone's own view, walk and a side view. `C` looks straight ahead again and `B` takes up binoculars, but not beside what moves.

To see whether your machine draws the kite smoothly, open http://localhost:5393/examples/kite/?speed and
wait about 25 seconds.

- `npm test` — the invariants of its spec.
- `npm run check` — solves the same choices with sel itself and compares. It needs sel:
  `pip install selection-calculus`, or `SEL_PYTHON_SRC` set to a checkout of it.
