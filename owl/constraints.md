# constraints

mathematical-source, architecture, dependency, and verification rules for thoughtscape.

## single mathematical source in `.sel`

> write ground height, terrain slopes, wind, clouds, water, motion, and `@` optimal choices once in `.sel`; derive browser modules directly from those `.sel` definitions so visuals, audio, and rules read the exact same numbers.

- keep every function in `engine/field.mjs` and `examples/kite/kite.mjs` annotated with the exact `.sel` line it lowers and verified against `sel` (`engine/check.mjs`, `examples/kite/check.mjs`)
- reserve `.sel` for continuous physical fields, analytical derivatives, and `@` optimization; implement turns, scores, keyboard input, camera controls, and UI bookkeeping in ordinary JavaScript
- ensure games and examples read from `engine/` while `engine/` never imports or depends on any game or example

## deterministic runtime and zero build step

- run approved worlds deterministically in modern browsers from plain static ES modules (`index.html` + `.mjs`) with zero bundler step, zero local storage side effects, and zero LLM present at play time
- restrict external browser rendering dependencies in `examples/kite/` to Three.js (`0.160.0`) used strictly for `3`D drawing, never for physical field or `@` solver state
- keep model hosting and weight training outside the engine; the engine defines only player slots that a person, script, or model may occupy

## verification and licensing

- verify deterministic flight bounds, tether and ground-clearance constraints, slope-following wind boundary conditions, and non-negative cloud density via `cd examples/kite && npm test`
- verify floating-point parity (`< 1e-9` relative difference across `engine/field.mjs` functions and `>=` wind objective quality on `examples/kite/kite.mjs`) against upstream `sel` via `node engine/check.mjs` and `cd examples/kite && npm run check`
- license all `.sel` programs, JavaScript modules, example worlds, and specifications under MIT (`LICENSE`)
