# examples

Each example is one small world that shows a single thing the engine can do. They are not projects:
they exist to be read beside their spec, and to be the proof that the spec is true.

## kite — a selection in the loop

What it shows: **a sel selection used as a character's behaviour, solved every frame.** The kite is
nothing but an `argmin` over the engine's wind field, with the string and the ground as its
constraints. Change one English word in the spec and the sign in the sel flips, and the kite goes
somewhere else. It also shows the engine's three fields together: the height map under it, the 3D
wind it reads, and the cloud field overhead.

[Its spec](kite/product.md) · [the sel](kite/kite.sel) · [run it](#running-one)

| | |
| :---: | :---: |
| ![A kite over the crest of a grassy hill, wind streamers running across the sky, cloud bands above](images/01_kite_ridge_lift.jpg) | ![The same hill from the shaded side, the kite hanging in still air behind it, its shadow on the grass](images/02_kite_lee_calm.jpg) |
| **Strongest wind.** The kite climbs into the lift over the crest, where the air is pushed up the slope: 9.4 m/s, 12 m above the hill. | **Calmest wind.** One word changed, and it drops into the lee behind the hill, out of the flow: 4.4 m/s. |

The streamers are the wind field itself: each one is a parcel of air carried by `wx`, `wy` and `wz`.
They climb the windward face because the engine turns air that blows at a slope upwards. The grass
leans the same way, for the same reason: it reads the engine's wind where you are standing.

Drag to swing the view around, and the two arcs you are turning along are drawn while you drag: the
yellow ring you circle on, the blue bow you rise and dive along. The view goes anywhere above the
ground, underneath the kite included.

![Looking up at the underside of the sail from below, the cloth rippling in folds against a blue sky](images/03_sail_from_below.jpg)

*From underneath, a few metres away.* The sail is a cloth of 225 points, each one standing out of
the sail's own plane by how hard the wind is hitting it there. Nothing stops the view going here.

## running one

```bash
cd examples/kite && npm start
```

Then open http://localhost:5393/examples/kite/. Walk with the arrow keys, change the string with
`[` and `]`, drag to look around, and press `S` to switch what the kite wants.

- `npm test` — the invariants of its spec.
- `npm run check` — solves the same choices with sel itself and compares.
