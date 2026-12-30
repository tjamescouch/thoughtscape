# constraints

mathematical-source, architecture, dependency, and verification rules for thoughtscape.

## single mathematical source in `.sel`

> write ground height, terrain slopes, wind, clouds, water, motion, and `@` optimal choices once in `.sel`; derive browser modules directly from those `.sel` definitions so visuals, audio, and rules read the exact same numbers.

- keep every function in `engine/field.mjs` and `examples/kite/kite.mjs` annotated with the exact `.sel` line it lowers [partial: the notes on `wy`, `wmag` and `cloud` abbreviate the line, and the one on `CLOUD_BASE` says `85` where the sel and the code say `104`] and verified against `sel` (`engine/check.mjs`, `examples/kite/check.mjs`)
- reserve `.sel` for continuous physical fields, analytical derivatives, and `@` optimization; implement turns, scores, keyboard input, camera controls, and UI bookkeeping in ordinary JavaScript
- ensure games and examples read from `engine/` while `engine/` never imports or depends on any game or example

## deterministic runtime and zero build step

- advance everything that moves by one fixed time step, whatever the display's frame rate [not-implemented: the kite page steps by the time since the last frame, at most `0.05 s`, so the same keys on two displays give flights that are close but not equal]
- run approved worlds deterministically in modern browsers from plain static ES modules (`index.html` + `.mjs`) with zero bundler step, zero local storage side effects, and zero LLM present at play time
- restrict external browser rendering dependencies in `examples/kite/` to Three.js (`0.160.0`) used strictly for `3`D drawing, never for physical field or `@` solver state
- keep model hosting and weight training outside the engine; the engine defines only player slots that a person, script, or model may occupy

## verification and licensing

- verify deterministic flight bounds, tether and ground-clearance constraints, slope-following wind boundary conditions, and non-negative cloud density via `cd examples/kite && npm test`
- verify [field parity](components/physical-field-engine.md#invariants) and [choice quality](components/kite-selection-world.md#invariants) against upstream `sel` via `node engine/check.mjs` and `cd examples/kite && npm run check`, on any machine with `sel` installed [partial: both look for `sel` at one fixed path on the author's machine]
- license all `.sel` programs, JavaScript modules, example worlds, and specifications under MIT (`LICENSE`)
