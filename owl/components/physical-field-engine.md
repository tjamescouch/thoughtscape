# physical-field-engine

stateless selection calculus physical world (`engine/sel/field.sel` and `engine/field.mjs`) providing seeded terrain height, analytical ground gradients, terrain-deflected 3d wind, and semi-lagrangian cloud water at any point and time.

## state

- world clock `t` in seconds since world start (the sole time parameter advancing the stateless physical field)
- domain constants: `100 m x 100 m` hilltop field with a `60 m` seeded domain-warped hill centered near `(40, 30)` and cloud base altitude at `104 m`

## capabilities

- evaluate continuous seeded ground elevation `ground(x, z)` and exact analytical partial derivatives `ground_gx(x, z) = '[x] ground(x, z)` and `ground_gz(x, z) = '[z] ground(x, z)`
- evaluate the `3`D time-varying wind vector `[wx, wy, wz]` and wind speed `wmag(x, y, z, t)` combining slowly veering prevailing flow, altitude wind shear, `3`D turbulent swirl, terrain-following upward slope deflection (`u . grad h` decaying exponentially over `45 m`), and sunlit hilltop thermal lift
- evaluate non-negative `3`D cloud water density `cloud(x, y, z, t)` (`>= 0`) advected by semi-Lagrangian back-tracing along the prevailing wind and thickened by orographic lift over the hill crest
- verify browser ES module evaluations (`engine/field.mjs`) against upstream Python `sel` (`engine/eval_sel.py`) across `17` `4`D space-time probe points (`136` function evaluations) to `< 1e-9` relative error (`engine/check.mjs`)
- lower `engine/sel/field.sel` automatically into WebGPU WGSL shaders and JavaScript ES modules on file change so browser copies never require manual transcription [not-implemented: automatic .sel-to-WGSL/ESM field lowering compiler pass]
- step shallow-water ocean currents, shoreline wave dispersion, and `C^2` NURBS terrain refinement inside the shared engine field [not-implemented: shallow-water ocean and C^2 NURBS terrain field modules]
- propagate spatialized `3`D headphone audio and speed-of-sound arrival delay across world entities from shared `.sel` wind and medium fields [not-implemented: spatialized 3D Web Audio headphone propagation in engine]

## interfaces

exposes:
- `engine/sel/field.sel` - authoritative Selection Calculus definitions for `hill`, `ground`, `ground_gx`, `ground_gz`, `u0`, `v0`, `lift`, `swirl`, `wx`, `wy`, `wz`, `wmag`, `cloud_pattern`, `cloud_base`, and `cloud`
- `engine/field.mjs` - zero-dependency ES module exporting `hill`, `ground`, `ground_gx`, `ground_gz`, `u0`, `v0`, `lift`, `swirl`, `wx`, `wy`, `wz`, `wmag`, `windVec`, `cloud_pattern`, `CLOUD_BASE`, and `cloud`
- `engine/check.mjs` and `engine/eval_sel.py` - differential `.sel`-vs-JavaScript parity verifier

depends on:
- Python `sel` (`selection-calculus`) only when running `engine/check.mjs` offline verification

## invariants

- `engine/sel/field.sel` is the single mathematical source; every function in `engine/field.mjs` agrees with `sel` within `1e-9` relative error, analytical gradients included
- wind never blows into the ground: `wy(x, ground(x, z) + 0.05, z, t)` is always at least `wx * dh/dx + wz * dh/dz`
- cloud water `cloud(x, y, z, t)` is everywhere non-negative (`>= 0`) and reaches positive visible density (`> 0.2`) inside the cloud deck
- the physical field is purely functional and stateless: identical `(x, y, z, t)` queries always return identical values regardless of call history
