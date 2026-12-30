# constraints

mathematical-source, architecture, dependency, and verification rules for thoughtscape.

## single mathematical source in `.sel`

> write ground height, terrain slopes, wind, clouds, water, motion, and `@` optimal choices once in `.sel`; derive browser modules directly from those `.sel` definitions so visuals, audio, and rules read the exact same numbers.

- keep every function in `engine/field.mjs` and `examples/kite/kite.mjs` annotated with the exact `.sel` line it lowers [partial: the notes on `wy`, `wmag` and `cloud` abbreviate the line, and the one on `CLOUD_BASE` says `85` where the sel and the code say `104`] and verified against `sel` (`engine/check.mjs`, `examples/kite/check.mjs`)
- reserve `.sel` for continuous physical fields, analytical derivatives, and `@` optimization; implement turns, scores, keyboard input, camera controls, and UI bookkeeping in ordinary JavaScript
- never edit a browser copy on its own: change the `.sel`, then match it
- the engine's field is adapted from hair trigger's `src/sel/hair_trigger_ballistics.sel`, by the same author, MIT
- hair trigger keeps working after each part is moved out of it into the engine
- pitch dark and hair trigger are games made with the engine, not part of it. `examples/` holds small worlds, one for each thing the engine can do, and they are not projects of their own
- what is drawn is what happened: drawing samples the field and never solves or changes it
  - clarified in review: a water step on the graphics card is a visual-only simulation part, separate from drawing. drawing only samples its result, and it never feeds an outcome; see [world-contract](components/world-contract.md#invariants) [not-implemented: no such part yet]
- ensure games and examples read from `engine/` while `engine/` never imports or depends on any game or example

## deterministic runtime and zero build step

- advance everything that moves by one fixed time step, whatever the display's frame rate [not-implemented: the kite page steps by the time since the last frame, at most `0.05 s`, so the same keys on two displays give flights that are close but not equal]
- run approved worlds deterministically in modern browsers from plain static ES modules (`index.html` + `.mjs`) with zero bundler step, nothing stored, nothing sent, no network beyond the page's own files and Three.js, and zero LLM present at play time
- restrict external browser rendering dependencies in `examples/kite/` to Three.js (`0.160.0`) used strictly for `3`D drawing, never for physical field or `@` solver state
- keep model hosting and weight training outside the engine; the engine defines only player slots that a person, script, or model may occupy

## verification and licensing

- verify deterministic flight bounds, tether and ground-clearance constraints, slope-following wind boundary conditions, and non-negative cloud density via `cd examples/kite && npm test`
- verify [field parity](components/physical-field-engine.md#invariants) (`< 1e-9` relative error) and [choice quality](components/kite-selection-world.md#invariants) against upstream `sel` via `node engine/check.mjs` and `cd examples/kite && npm run check`, on any machine with `sel` installed [partial: both look for `sel` at one fixed path on the author's machine, and `engine/check.mjs` measures values below `1` absolutely]
- license all `.sel` programs, JavaScript modules, example worlds, and specifications under MIT (`LICENSE`)
