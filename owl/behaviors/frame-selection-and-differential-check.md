# frame-selection-and-differential-check

end-to-end runtime and verification flow from player movement and behavioral switching on the windy hill to per-frame constrained `@` solving, 3d rendering, and differential `sel` parity checks.

## flow

1. player opens `examples/kite/index.html`, walks across the `100 m x 100 m` hill with arrow keys, adjusts string length with `[` and `]`, or toggles the kite's goal between `strongest` (`want = +1`) and `calmest` (`want = -1`) wind via `S` or the top-right button.
2. on each animation step `dt`, [physical-field-engine](../components/physical-field-engine.md) evaluates `ground(x, z)` under the player's hand and provides `wmag(x, y, z, t)`, `windVec(x, y, z, t)`, and `cloud(x, y, z, t)` across the `3`D scene.
3. [kite-selection-world](../components/kite-selection-world.md) solves the constrained `@` objective from `examples/kite/kite.sel` within the string's reach and the `12 m` clearance, preferring the nearest point to the kite's current position when multiple points score equally.
4. [kite-selection-world](../components/kite-selection-world.md) advances the kite toward the selected target capped at `11 m/s * dt` (plus any tether pull from hand movement), turns the `225`-point cloth sail into the local wind vector, ripples the cloth by local wind speed, sags the string, moves the wind streamers and the clouds, bends grass blades, and updates the plain-English HUD caption.
5. offline verification (`node engine/check.mjs`, `cd examples/kite && npm test`, and `cd examples/kite && npm run check`) evaluates `engine/sel/field.sel` and `examples/kite/kite.sel` directly in Python `sel` (`lbfgs seeds 0..9`) and asserts the [field](../components/physical-field-engine.md#invariants) and [kite](../components/kite-selection-world.md#invariants) invariants.

## failure modes

- string length is too short to reach `12 m` above steep ground: `hold` places the kite as high above the hand as the string length permits (`min(ground + 12, handY + len)`) without stretching the string [partial: see the string and clearance [invariants](../components/kite-selection-world.md#invariants)].
- wind speed is locally flat or multiple points tie in score (such as standing on the hilltop crest while seeking calmest wind): distance tie-breaking (`1e-9 * ||p - from||`) keeps the kite anchored near its current position rather than jittering across symmetric minima.
- `engine/field.mjs` drifts from `engine/sel/field.sel` by `> 1e-9` or `examples/kite/kite.mjs` finds worse wind than `sel`: `check.mjs` prints the offending point and exits with status `1`.
