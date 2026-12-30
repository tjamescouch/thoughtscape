# thoughtscape

game engine where worlds described in plain-english owl specifications become selection calculus (`.sel`) physical fields and frame-rate `@` behaviors running deterministically in the browser.

## components

- [physical-field-engine](components/physical-field-engine.md) - stateless `.sel` terrain heightfield, analytical ground slopes, terrain-deflected 3d wind vector field, and wind-advected cloud field
- [kite-selection-world](components/kite-selection-world.md) - playable 3d hilltop kite world proving one-word owl-to-`.sel` behavioral switching (`strongest` vs. `calmest` wind) over a constrained `@` selection
- [owl-to-sel-authoring-loop](components/owl-to-sel-authoring-loop.md) - interactive plain-english specification compiler, moving restatement preview, and approval ledger

## behaviors

- [frame-selection-and-differential-check](behaviors/frame-selection-and-differential-check.md) - walking the hill, solving constrained `@` kite selection per frame, rendering field-truth streamers and clouds, and checking browser parity against `sel`

## constraints

see [constraints.md](constraints.md)

`owl/` is the source of truth for the engine and its examples. `product.md` at the root, in `engine/` and in `examples/kite/` are each one line pointing here, and the readmes link here [not-implemented: the three files are still older specs, and the readmes still link to them]
