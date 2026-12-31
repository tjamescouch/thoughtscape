# Thoughtscape

A game engine where you describe a world in plain English and it becomes Selection Calculus (`.sel`) mathematics that runs live at 60 FPS in the browser.

![Playable Thoughtscape volcanic archipelago: a ridge-soaring glider flying between sunlit green headlands over a turquoise coastal lagoon, with the live Math and .sel Physics Law Bar below](examples/images/04_island_archipelago.jpg)

You write [owl](https://github.com/tjamescouch/owl). Thoughtscape lowers continuous physical laws and `@` optimal choices into [sel](https://github.com/tjamescouch/sel), compiles them into zero-dependency JavaScript and GPU shaders (`engine/tools/compile_sel.py`), and cross-checks every kernel against independent analytical and Python `sel` oracles.

```math
w_{\text{ridge}}(\mathbf{u}_h, \nabla b, z_{\text{agl}}) = e^{-\max(z_{\text{agl}} - 1, 0)/78}\,(\mathbf{u}_h \cdot \nabla b), \qquad \partial_t h + \nabla \cdot (h\mathbf{u}) = 0, \qquad E(y, V, g) = y + \frac{V^2}{2g}
```
```sel
ridge_updraft(ux, uz, gx, gz, agl) = air_follow(agl) * (ux * gx + uz * gz)
swe_flux_h(hl, ul, hr, ur, a) = 0.5 * (hl * ul + hr * ur) - 0.5 * a * (hr - hl)
energy_height(y, airspeed, g) = y + airspeed^2 / (2.0 * max(g, 0.1))
```

## Playable Worlds

- **[Play the Island Archipelago (`examples/island/`)](https://tjamescouch.github.io/thoughtscape/examples/island/)** — instant-boot (`< 300 ms`), zero-download 60 FPS flagship multi-physics showcase: pilot a ridge-soaring sailplane through 3D terrain-deflected wind, blast craters through a coastal barrier sandbar and watch the `.sel` shallow-water solver flood the sunken caldera in real time, drop Archimedes-buoyant skiffs into the currents, and switch or edit live `.sel` planetary laws (`Earth Coastal Ridge`, `Low-G Titan Methane Sea`, `Tsunami Breach`, `Storm Updraft`).
- **[Fly the Kite (`examples/kite/`)](https://tjamescouch.github.io/thoughtscape/examples/kite/)** — constrained per-frame `@` selection over a 3D wind and cloud field (`strongest` vs. `calmest` wind).

## Architecture & Specifications

- [owl/](owl/product.md) — full OWL specification of Thoughtscape and its world contract
- [engine/](engine/) — `.sel` terrain, shallow water, 3D wind, volumetric clouds, flight, and WebGL2 stage modules
- [examples/](examples/README.md) — playable showcase worlds and focused single-part examples

## Quick Start & Dual-Oracle Verification

```bash
cd examples/island && npm start
# Open http://127.0.0.1:5393/examples/island/
```

Run the unit, analytical-oracle, headless Chrome WebGL2, and Python `sel` parity suites:

```bash
node --test "engine/**/*.test.mjs" "examples/**/*.test.mjs"
node engine/check.mjs && node examples/kite/check.mjs && node examples/island/check.mjs
```

## License

MIT.
